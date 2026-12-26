import { overall } from "./combat";
import { openHandshake, seedContract, stampContract } from "./contracts";
import { SHOW_NAMES, TRAINING } from "./data";
import { chance, clamp, irand, mulberry32, pick, uid } from "./rng";
import { bumpRelation, settleSpot } from "./scene";
import type {
  BookingOffer,
  GameSave,
  NewsItem,
  Promotion,
  StatKey,
  Stats,
  Title,
  Wrestler,
} from "./types";
import { playerOf } from "./world";

const LIVING = 85;

function weekRng(s: GameSave, salt = 0) {
  return mulberry32((s.seed + s.week * 9973 + salt * 131) >>> 0);
}

function pushNews(s: GameSave, item: Omit<NewsItem, "id" | "week" | "year">, rng: () => number) {
  s.news.unshift({
    id: uid("n", rng),
    week: s.week,
    year: s.year,
    ...item,
  });
  if (s.news.length > 60) s.news.length = 60;
}

function rating(w: Wrestler, rng: () => number) {
  return (
    w.popularity * 0.45 +
    overall(w) * 0.35 +
    w.momentum * 0.15 +
    w.condition * 0.08 +
    irand(rng, -8, 8) -
    w.injuredWeeks * 12
  );
}

function available(s: GameSave, promo: Promotion) {
  return Object.values(s.wrestlers).filter((w) => {
    if (w.isPlayer) return false;
    if (w.injuredWeeks > 0) return false;
    if (w.contract?.exclusive && w.contract.promotionId !== promo.id) return false;
    if (promo.size === "school") return promo.rosterIds.includes(w.id);
    if (promo.exclusive && w.contract?.promotionId === promo.id) return true;
    if (!promo.exclusive) {
      if (!w.contract?.exclusive) return w.popularity <= promo.prestige + 25;
    }
    return promo.rosterIds.includes(w.id);
  });
}

function simCard(s: GameSave, promo: Promotion, rng: () => number) {
  if (promo.size === "school") return;
  const pool = available(s, promo);
  if (pool.length < 2) return;
  const n = Math.min(pool.length, promo.size === "indie" ? 3 : promo.size === "global" ? 6 : 4);
  const used = new Set<string>();
  const show = pick(rng, SHOW_NAMES[promo.id] ?? ["Live"]);

  for (let i = 0; i < n; i++) {
    const free = pool.filter((w) => !used.has(w.id));
    if (free.length < 2) break;
    const a = pick(rng, free);
    const b = pick(rng, free.filter((w) => w.id !== a.id));
    used.add(a.id);
    used.add(b.id);
    const ra = rating(a, rng);
    const rb = rating(b, rng);
    const winner = ra >= rb ? a : b;
    const loser = winner.id === a.id ? b : a;
    winner.wins += 1;
    loser.losses += 1;
    const quality = clamp(40 + Math.abs(ra - rb) * -0.2 + overall(a) * 0.15 + overall(b) * 0.15, 30, 92);
    const popWin = clamp(1 + quality / 40 + (promo.prestige / 80) * 1.4, 0.5, 4);
    const popLose = clamp(quality / 70 - 0.4, -1.5, 1.2);
    winner.popularity = clamp(winner.popularity + popWin, 1, 99);
    loser.popularity = clamp(loser.popularity + popLose, 1, 96);
    winner.momentum = clamp(winner.momentum + 8, 0, 100);
    loser.momentum = clamp(loser.momentum - 6, 0, 100);
    if (chance(rng, 0.06)) {
      loser.injuredWeeks = irand(rng, 1, 3);
      pushNews(
        s,
        {
          kind: "injury",
          headline: `${loser.ringName} hurt in ${promo.shortName}`,
          body: `${loser.ringName} was helped to the back after a ${show} match against ${winner.ringName}.`,
        },
        rng,
      );
    }

    const title = Object.values(s.titles).find((t) => t.promotionId === promo.id);
    const isTitle =
      title &&
      (title.holderId === a.id || title.holderId === b.id) &&
      chance(rng, 0.28 + Math.abs(winner.popularity - loser.popularity) * 0.004);

    if (isTitle && title && title.holderId === loser.id) {
      title.holderId = winner.id;
      title.weeksHeld = 0;
      pushNews(
        s,
        {
          kind: "title",
          headline: `NEW CHAMPION: ${winner.ringName}`,
          body: `${winner.ringName} dethroned ${loser.ringName} for the ${title.name} at ${show}.`,
        },
        rng,
      );
    } else if (i === n - 1 && chance(rng, 0.55)) {
      pushNews(
        s,
        {
          kind: "match",
          headline: `${promo.shortName}: ${winner.ringName} over ${loser.ringName}`,
          body: `${show} main event went ${irand(rng, 9, 24)} minutes. ${winner.ringName} walks out hotter.`,
        },
        rng,
      );
    } else if (chance(rng, 0.12)) {
      pushNews(
        s,
        {
          kind: "rumor",
          headline: `${a.ringName} and ${b.ringName} shoved after ${show}`,
          body: "Parking-lot heat. The locker room is already picking sides.",
        },
        rng,
      );
    }
  }

  for (const t of Object.values(s.titles)) {
    if (t.promotionId === promo.id) t.weeksHeld += 1;
  }
}

function generateOffers(s: GameSave, rng: () => number) {
  const player = playerOf(s);
  if (!player || player.injuredWeeks > 0) {
    s.offers = [];
    return;
  }

  const offers: BookingOffer[] = [];

  if (s.phase === "school") {
    const students = s.promotions.iva!.rosterIds
      .map((id) => s.wrestlers[id])
      .filter((w): w is Wrestler => !!w && !w.isPlayer && w.id !== "doc-crowe" && w.injuredWeeks === 0);
    if (students.length) {
      const opp = pick(rng, students);
      offers.push({
        id: uid("off", rng),
        promotionId: "iva",
        showName: "Open Mat Spar",
        opponentId: opp.id,
        stipulation: "spar",
        titleId: null,
        payday: 0,
        week: s.week,
        prestige: 8,
        assigned: false,
      });
    }
    s.offers = offers;
    return;
  }

  if (s.phase === "contracted" && player.contract?.exclusive) {
    const promo = s.promotions[player.contract.promotionId];
    if (promo && chance(rng, 0.78)) {
      const pool = available(s, promo).filter((w) => Math.abs(w.popularity - player.popularity) < 28);
      const opp = pool.length ? pick(rng, pool) : pick(rng, available(s, promo));
      if (opp) {
        const title = Object.values(s.titles).find(
          (t) => t.promotionId === promo.id && (t.holderId === player.id || t.holderId === opp.id),
        );
        const stip = title && chance(rng, 0.4) ? "title" : "singles";
        offers.push({
          id: uid("off", rng),
          promotionId: promo.id,
          showName: pick(rng, SHOW_NAMES[promo.id] ?? [promo.shortName]),
          opponentId: opp.id,
          stipulation: stip,
          titleId: stip === "title" ? title!.id : null,
          payday: player.contract.weeklyPay,
          week: s.week,
          prestige: promo.prestige,
          assigned: true,
        });
      }
    }
    s.offers = offers;
    return;
  }

  const promos = Object.values(s.promotions).filter((p) => {
    if (p.size === "school") return false;
    if (p.size === "indie") return true;
    if (p.size === "regional") return player.popularity >= 18;
    if (p.size === "national") return player.popularity >= 38;
    if (p.size === "global") return player.popularity >= 58;
    return false;
  });

  for (const promo of promos) {
    const chanceBook =
      promo.size === "indie" ? 0.7 : promo.size === "regional" ? 0.45 : promo.size === "national" ? 0.32 : 0.22;
    if (!chance(rng, chanceBook)) continue;
    const pool = available(s, promo).filter((w) => Math.abs(w.popularity - player.popularity) < 32);
    const opp = (pool.length ? pick(rng, pool) : pick(rng, available(s, promo))) as Wrestler | undefined;
    if (!opp) continue;
    const title = Object.values(s.titles).find(
      (t) => t.promotionId === promo.id && (t.holderId === player.id || player.popularity > promo.prestige - 8),
    );
    const canTitle = title && chance(rng, player.popularity > promo.prestige ? 0.25 : 0.08);
    const payday = Math.round(
      40 + player.popularity * promo.payScale * 4.5 + promo.prestige * 0.8 + irand(rng, -15, 30),
    );
    offers.push({
      id: uid("off", rng),
      promotionId: promo.id,
      showName: pick(rng, SHOW_NAMES[promo.id] ?? [promo.shortName]),
      opponentId: opp.id,
      stipulation: canTitle ? "title" : "singles",
      titleId: canTitle ? title!.id : null,
      payday: Math.max(25, payday),
      week: s.week,
      prestige: promo.prestige,
      assigned: false,
    });
  }
  s.offers = offers.slice(0, 5);
}

function maybeScout(s: GameSave, rng: () => number) {
  const player = playerOf(s);
  if (!player || s.pendingContract || player.contract?.exclusive || s.phase === "school") return;
  const targets = Object.values(s.promotions).filter((p) => p.exclusive && player.popularity >= p.prestige - 22);
  if (!targets.length || !chance(rng, 0.18 + player.popularity * 0.003)) return;
  const promo = [...targets].sort((a, b) => b.prestige - a.prestige)[0]!;
  const weeks = promo.size === "regional" ? 16 : promo.size === "national" ? 26 : 40;
  const pay = Math.round(120 + player.popularity * promo.payScale * 7);
  s.pendingContract = {
    promotionId: promo.id,
    exclusive: true,
    weeks,
    weeklyPay: pay,
  };
  pushNews(
    s,
    {
      kind: "signing",
      headline: `${promo.shortName} is circling ${player.ringName}`,
      body: `A ${weeks}-week exclusive is on the table at $${pay}/week. The independents will dry up if you sign.`,
    },
    rng,
  );
}

export function advanceWeek(s: GameSave, playerSummary: string, extras?: {
  moneyDelta?: number;
  popDelta?: number;
  statGains?: Partial<Stats>;
}) {
  const rng = weekRng(s, 7);
  const player = playerOf(s);
  const headlines: string[] = [];
  s.week += 1;
  if (s.week > 52) {
    s.week = 1;
    s.year += 1;
    if (player) player.age += 1;
    for (const w of Object.values(s.wrestlers)) {
      if (!w.isPlayer && s.week === 1) {
        /* ages tick on year wrap for player only to keep roster stable */
      }
    }
  }

  for (const w of Object.values(s.wrestlers)) {
    if (w.injuredWeeks > 0) w.injuredWeeks -= 1;
    w.condition = clamp(w.condition + 8, 20, 100);
    w.momentum = clamp(w.momentum - 2, 0, 100);
    if (w.contract?.exclusive && w.contract.weeksRemaining > 0) {
      w.contract.weeksRemaining -= 1;
      if (w.contract.weeksRemaining <= 0 && !w.isPlayer && chance(rng, 0.35)) {
        const old = w.contract.promotionId;
        w.contract = openHandshake(w.popularity, s.week);
        const promo = s.promotions[old];
        if (promo) promo.rosterIds = promo.rosterIds.filter((id) => id !== w.id);
        if (chance(rng, 0.5)) {
          const dest = pick(
            rng,
            Object.values(s.promotions).filter((p) => p.size !== "school"),
          );
          dest.rosterIds.push(w.id);
          w.contract = seedContract({
            promotionId: dest.id,
            exclusive: dest.exclusive,
            popularity: w.popularity,
            payScale: dest.payScale,
            size: dest.size,
            week: s.week,
          });
          pushNews(
            s,
            {
              kind: "signing",
              headline: `${w.ringName} lands in ${dest.shortName}`,
              body: `The ${dest.name} office confirmed a deal for ${w.ringName}.`,
            },
            rng,
          );
        }
      }
    }
  }

  if (player?.contract?.exclusive) {
    s.money += player.contract.weeklyPay;
  }
  s.money -= LIVING;
  if (player && s.money < 0) {
    player.morale = clamp(player.morale - 8, 10, 100);
    headlines.push("The rent bounced. Morale is taking the pin.");
  } else if (player) {
    player.morale = clamp(player.morale + 1, 10, 100);
  }

  for (const promo of Object.values(s.promotions)) {
    simCard(s, promo, weekRng(s, promo.prestige));
  }

  generateOffers(s, rng);
  maybeScout(s, rng);

  if (player && s.phase === "school" && s.schoolProgress >= 100 && !s.schoolGraduated) {
    headlines.push("Doc is standing in the office. He never stands unless it's a finish.");
  }

  if (player && chance(rng, 0.14) && player.popularity > 18) {
    const heels = Object.values(s.wrestlers).filter((w) => w.alignment === "heel" && !w.isPlayer && w.injuredWeeks === 0);
    if (heels.length) {
      const heel = pick(rng, heels);
      pushNews(
        s,
        {
          kind: "rumor",
          headline: `${heel.ringName} on ${player.ringName}: "house-show extra"`,
          body: "Said it in a parking lot. Said it loud enough.",
        },
        rng,
      );
    }
  }

  const moneyDelta = (extras?.moneyDelta ?? 0) + (player?.contract?.exclusive ? player.contract.weeklyPay : 0) - LIVING;
  s.report = {
    week: s.week,
    year: s.year,
    headlines: [...headlines, ...s.news.slice(0, 3).map((n) => n.headline)],
    playerSummary,
    moneyDelta,
    popDelta: extras?.popDelta ?? 0,
    statGains: extras?.statGains,
  };
  s.restStreak = playerSummary.toLowerCase().includes("rest") || playerSummary.toLowerCase().includes("ice")
    ? s.restStreak + 1
    : 0;
  settleSpot(s);
}

export function applyTraining(s: GameSave, trainId: string) {
  const player = playerOf(s);
  const spec = TRAINING.find((t) => t.id === trainId);
  if (!player || !spec) return "That class is empty.";
  const rng = weekRng(s, trainId.length + 3);
  const gains: Partial<Stats> = {};
  const bump = (key: StatKey, n: number) => {
    const next = clamp(player.stats[key] + n, 15, 99);
    gains[key] = next - player.stats[key];
    player.stats[key] = next;
  };
  bump(spec.primary, chance(rng, 0.85) ? 2 : 1);
  bump(spec.secondary, chance(rng, 0.55) ? 1 : 0);
  player.condition = clamp(player.condition - 8, 25, 100);
  player.experience += 2;
  if (s.phase === "school") {
    s.schoolProgress = clamp(s.schoolProgress + spec.school + irand(rng, -2, 3), 0, 100);
  }
  let note = `You spent the week on ${spec.label.toLowerCase()}.`;
  if (spec.risk > 0 && chance(rng, spec.risk)) {
    player.injuredWeeks = 1;
    player.condition = clamp(player.condition - 20, 15, 100);
    note = `A drill went wrong. You're dinged up for a week.`;
  }
  const money = s.phase === "school" ? 0 : -20;
  s.money += money;
  s.lastAct = { kind: "train", summary: note };
  advanceWeek(s, note, { moneyDelta: money, statGains: gains });
  return note;
}

export function applyRest(s: GameSave) {
  const player = playerOf(s);
  if (!player) return;
  player.condition = clamp(player.condition + 22, 20, 100);
  player.morale = clamp(player.morale + 6, 10, 100);
  player.injuredWeeks = Math.max(0, player.injuredWeeks - 1);
  const summary = "You took the week. Ice, sleep, leftover pasta.";
  s.lastAct = { kind: "rest", summary };
  advanceWeek(s, summary, { moneyDelta: 0 });
}

export function applyHang(s: GameSave) {
  const player = playerOf(s);
  if (!player) return;
  const rng = weekRng(s, 31);
  player.morale = clamp(player.morale + 7, 10, 100);
  player.condition = clamp(player.condition - 4, 20, 100);
  player.popularity = clamp(player.popularity + 0.4, 1, 99);
  const cost = s.phase === "school" ? 8 : 15;
  s.money -= cost;
  const present = Object.keys(s.relations);
  if (present.length) bumpRelation(s, pick(rng, present), 2);
  else {
    const students = ["riley-dunn", "mara-vale", "jonah-pike", "chris-lane"].filter((id) => s.wrestlers[id]);
    if (students.length) bumpRelation(s, pick(rng, students), 2);
  }
  const summary = pick(rng, [
    "You were a person for a night. The gym can wait. It will not.",
    "A barstool, a story, a name they almost remember.",
    "You laughed. It felt like a foreign hold.",
  ]);
  s.lastAct = { kind: "hang", summary };
  advanceWeek(s, summary, { moneyDelta: -cost, popDelta: 0.4 });
}

export function applyMatchResult(s: GameSave) {
  const match = s.match;
  const player = playerOf(s);
  if (!match || !player || !match.over) return;
  const opp = s.wrestlers[match.opponent.wrestlerId];
  const won = match.winnerId === player.id;
  const draw = !match.winnerId;
  if (won) player.wins += 1;
  else if (draw) player.draws += 1;
  else player.losses += 1;
  if (opp) {
    if (won) opp.losses += 1;
    else if (draw) opp.draws += 1;
    else opp.wins += 1;
  }

  const quality = match.quality;
  let pop = (quality - 50) / 18;
  if (won) pop += 1.4 + (opp ? opp.popularity * 0.02 : 0);
  else pop += 0.2;
  if (match.stipulation === "title") pop += 1.5;
  if (match.stipulation === "spar") pop *= 0.25;
  pop = clamp(pop, -2, 6);
  const before = player.popularity;
  player.popularity = clamp(player.popularity + pop, 1, 99);
  player.momentum = clamp(player.momentum + (won ? 12 : -4) + match.crowd * 0.05, 0, 100);
  player.condition = clamp(match.player.health * 0.5 + 30, 15, 100);
  player.experience += 4 + Math.round(quality / 20);
  player.morale = clamp(player.morale + (won ? 8 : -5), 10, 100);
  s.money += match.payday;

  if (match.player.health < 18 && chance(weekRng(s, 21), 0.12)) {
    player.injuredWeeks = irand(weekRng(s, 22), 1, 3);
  }

  if (won && match.titleId && s.titles[match.titleId]) {
    const t = s.titles[match.titleId] as Title;
    t.holderId = player.id;
    t.weeksHeld = 0;
    pushNews(
      s,
      {
        kind: "title",
        headline: `${player.ringName} wins the ${t.name}`,
        body: `A ${matchRating(quality)} in front of a ${Math.round(match.crowd)} crowd.`,
      },
      weekRng(s, 4),
    );
  } else if (!won && match.titleId && s.titles[match.titleId]?.holderId === player.id) {
    const t = s.titles[match.titleId]!;
    t.holderId = match.opponent.wrestlerId;
    t.weeksHeld = 0;
  }

  if (s.phase === "school") {
    s.schoolProgress = clamp(s.schoolProgress + (won ? 18 : 10), 0, 100);
  }

  const summary = won
    ? `You beat ${opp?.ringName ?? "them"} via ${match.finish ?? "decision"}. ${matchRating(quality)}.`
    : `You lost to ${opp?.ringName ?? "them"}. The office still saw a good match.`;

  s.lastAct = {
    kind: "match",
    summary,
    opponentId: opp?.id,
    won,
  };
  if (opp) bumpRelation(s, opp.id, won ? 2 : 3);

  pushNews(
    s,
    {
      kind: "player",
      headline: won
        ? `${player.ringName} scores at ${match.showName}`
        : `${player.ringName} comes up short at ${match.showName}`,
      body: summary,
    },
    weekRng(s, 9),
  );

  s.match = null;
  advanceWeek(s, summary, {
    moneyDelta: match.payday,
    popDelta: player.popularity - before,
  });
}

function matchRating(q: number) {
  if (q >= 88) return "Instant classic";
  if (q >= 78) return "Great match";
  if (q >= 68) return "Good wrestling";
  if (q >= 55) return "Solid outing";
  return "They'll forget the match, not the name";
}

export function graduate(s: GameSave) {
  const player = playerOf(s);
  if (!player || s.schoolGraduated) return;
  s.schoolGraduated = true;
  s.phase = "indie";
  s.schoolProgress = 100;
  player.contract = openHandshake(player.popularity, s.week);
  const iva = s.promotions.iva;
  if (iva) iva.rosterIds = iva.rosterIds.filter((id) => id !== player.id);
  player.popularity = clamp(player.popularity + 4, 1, 99);
  player.morale = clamp(player.morale + 10, 10, 100);
  const rng = weekRng(s, 90);
  pushNews(
    s,
    {
      kind: "player",
      headline: `${player.ringName} graduates Iron Valley`,
      body: "Doc Crowe shook your hand once. The independents already have your number.",
    },
    rng,
  );
  generateOffers(s, rng);
  s.lastAct = { kind: "graduate", summary: "Graduation night. The independents are open." };
  s.report = {
    week: s.week,
    year: s.year,
    headlines: ["You have a bag, a name, and a circuit."],
    playerSummary: "Graduation night. The independents are open.",
    moneyDelta: 0,
    popDelta: 4,
  };
  s.screen = "life";
  settleSpot(s);
}

export function signPending(s: GameSave) {
  const player = playerOf(s);
  const deal = s.pendingContract;
  if (!player || !deal) return;
  const promo = s.promotions[deal.promotionId];
  if (!promo) return;
  for (const p of Object.values(s.promotions)) {
    p.rosterIds = p.rosterIds.filter((id) => id !== player.id);
  }
  promo.rosterIds.push(player.id);
  player.contract = stampContract({
    promotionId: promo.id,
    kind: deal.exclusive ? "written" : "handshake",
    appearanceFee: deal.exclusive ? 0 : deal.weeklyPay,
    monthlySalary: deal.exclusive ? deal.weeklyPay * 4 : 0,
    merchCut: 8,
    perks: [],
    monthsRemaining: deal.exclusive ? Math.max(3, Math.round(deal.weeks / 4)) : 0,
    startWeek: s.week,
  });
  s.phase = "contracted";
  s.pendingContract = null;
  s.offers = [];
  const rng = weekRng(s, 44);
  pushNews(
    s,
    {
      kind: "signing",
      headline: `${player.ringName} signs with ${promo.shortName}`,
      body: `${deal.weeks} weeks exclusive. $${deal.weeklyPay} a week. The independents hang up.`,
    },
    rng,
  );
  generateOffers(s, rng);
  s.lastAct = {
    kind: "sign",
    summary: `${deal.weeks} weeks exclusive. $${deal.weeklyPay} a week. The independents hang up.`,
  };
}

export function declinePending(s: GameSave) {
  const deal = s.pendingContract;
  s.pendingContract = null;
  if (!deal) return;
  const promo = s.promotions[deal.promotionId];
  const rng = weekRng(s, 45);
  pushNews(
    s,
    {
      kind: "rumor",
      headline: `${promo?.shortName ?? "A company"} walks away`,
      body: "You kept the independents. The office will remember the snub.",
    },
    rng,
  );
}

export function weekLabel(year: number, week: number) {
  const d = new Date(Date.UTC(year, 0, 1 + (week - 1) * 7));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function formatMoney(n: number) {
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}

export function phaseLabel(s: GameSave) {
  if (s.phase === "school") return "Academy";
  if (s.phase === "indie") return "Independent";
  const p = playerOf(s)?.contract?.promotionId;
  return p ? s.promotions[p]?.shortName ?? "Contract" : "Contract";
}
