import { SIZE_MONEY, SIZE_LABEL, VENUES, weekdayOf, daysInMonth } from "./booking-data";
import { isDarkDay } from "./calendar-us";
import { stampContract, enforceFarmPaper } from "./contracts";
import { pushMail } from "./mail";
import { clamp, uid } from "./rng";
import { noteCallUp } from "./biography";
import type {
  GameSave,
  GoalKind,
  JointStance,
  JointTalk,
  OwnerGoal,
  Promotion,
  PromotionSize,
  Segment,
  Show,
  Wrestler,
} from "./types";

const SIZE_RANK: Record<PromotionSize, number> = {
  school: 0,
  indie: 1,
  regional: 2,
  national: 3,
  global: 4,
};

export const JOINT_THRESHOLD = 55;

export function relationKey(a: string, b: string) {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export function relationOf(s: GameSave, a: string, b: string) {
  if (a === b) return 100;
  if (!s.promoRelations) s.promoRelations = {};
  const key = relationKey(a, b);
  if (s.promoRelations[key] == null) s.promoRelations[key] = 28;
  return s.promoRelations[key]!;
}

export function setRelation(s: GameSave, a: string, b: string, value: number) {
  if (!s.promoRelations) s.promoRelations = {};
  s.promoRelations[relationKey(a, b)] = clamp(value, 0, 100);
}

export function bumpRelation(s: GameSave, a: string, b: string, delta: number) {
  setRelation(s, a, b, relationOf(s, a, b) + delta);
}

export function parentOf(s: GameSave, promoId: string): Promotion | null {
  const p = s.promotions[promoId];
  if (!p?.parentId) return null;
  return s.promotions[p.parentId] ?? null;
}

export function farmsOf(s: GameSave, parentId = s.companyId): Promotion[] {
  return Object.values(s.promotions).filter((p) => p.parentId === parentId);
}

export function isFarmBooker(s: GameSave) {
  return Boolean(s.promotions[s.companyId]?.parentId);
}

export function sizeRank(size: PromotionSize) {
  return SIZE_RANK[size];
}

export function sizeGap(a: Promotion, b: Promotion) {
  return SIZE_RANK[a.size] - SIZE_RANK[b.size];
}

function seedPair(s: GameSave, a: string, b: string, n: number) {
  if (!s.promotions[a] || !s.promotions[b]) return;
  const key = relationKey(a, b);
  if (s.promoRelations[key] == null) s.promoRelations[key] = n;
}

export function seedRelations(s: GameSave) {
  if (!s.promoRelations) s.promoRelations = {};
  seedPair(s, "iva", "hwa", 78);
  seedPair(s, "frontier", "hwa", 58);
  seedPair(s, "frontier", "steel", 62);
  seedPair(s, "frontier", "pacific", 30);
  seedPair(s, "steel", "ccw", 44);
  seedPair(s, "steel", "hwa", 56);
  seedPair(s, "pacific", "lucha", 64);
  seedPair(s, "ccw", "hwa", 40);
  seedPair(s, "nexus", "aaw", 22);
  seedPair(s, "aaw", "wwa", 18);
  seedPair(s, "nexus", "wwa", 24);
  seedPair(s, "jsw", "wwa", 10);
  seedPair(s, "jsw", "aaw", 16);
  seedPair(s, "jsw", "nexus", 22);
  seedPair(s, "jsw", "pacific", 36);
  seedPair(s, "saloon", "jsw", 80);
  seedPair(s, "lucha", "aaw", 26);
  seedPair(s, "pacific", "nexus", 34);
  seedPair(s, "steel", "nexus", 28);
  for (const a of Object.keys(s.promotions)) {
    for (const b of Object.keys(s.promotions)) {
      if (a >= b) continue;
      const key = relationKey(a, b);
      if (s.promoRelations[key] != null) continue;
      const pa = s.promotions[a]!;
      const pb = s.promotions[b]!;
      let n = 24;
      if (pa.region === pb.region) n += 12;
      n -= Math.abs(SIZE_RANK[pa.size] - SIZE_RANK[pb.size]) * 4;
      s.promoRelations[key] = clamp(n, 8, 70);
    }
  }
}

export function seedIvaFarm(s: GameSave) {
  const iva = s.promotions.iva;
  const hwa = s.promotions.hwa;
  if (!iva || !hwa) return;
  iva.parentId = iva.parentId ?? "hwa";
  iva.stipendMonthly = iva.stipendMonthly ?? 800;
  iva.owned = hwa.id === s.companyId && s.role === "owner";
  if (!s.titles["iva-title"]) {
    const men = iva.rosterIds
      .map((id) => s.wrestlers[id])
      .filter((w): w is Wrestler => Boolean(w) && w.gender === "man")
      .sort((a, b) => b.popularity - a.popularity);
    s.titles["iva-title"] = {
      id: "iva-title",
      name: "Iron Valley Championship",
      promotionId: "iva",
      holderId: men[0]?.id ?? null,
      prestige: 16,
      weeksHeld: 8,
      division: "singles",
    };
  }
}

export function seedSaloonFarm(s: GameSave) {
  const farm = s.promotions.saloon;
  const parent = s.promotions.jsw;
  if (!farm || !parent) return;
  farm.parentId = farm.parentId ?? "jsw";
  farm.stipendMonthly = farm.stipendMonthly ?? 2400;
  farm.owned = parent.id === s.companyId && s.role === "owner";
  if (!s.titles["saloon-title"]) {
    const men = farm.rosterIds
      .map((id) => s.wrestlers[id])
      .filter((w): w is Wrestler => Boolean(w) && w.gender === "man")
      .sort((a, b) => b.popularity - a.popularity);
    s.titles["saloon-title"] = {
      id: "saloon-title",
      name: "The Saloon Championship",
      promotionId: "saloon",
      holderId: men[0]?.id ?? null,
      prestige: 18,
      weeksHeld: 6,
      division: "singles",
    };
  }
}

export function stipendOnMonth(s: GameSave, rng: () => number) {
  for (const farm of Object.values(s.promotions)) {
    if (!farm.parentId || !farm.stipendMonthly) continue;
    const parent = s.promotions[farm.parentId];
    if (!parent) continue;
    const pay = farm.stipendMonthly;
    if (parent.money >= pay) {
      parent.money -= pay;
      farm.money += pay;
      if (s.role === "owner" && s.companyId === parent.id) s.money = parent.money;
      if (s.role === "owner" && s.companyId === farm.id) s.money = farm.money;
    } else if (farm.id === s.companyId || parent.id === s.companyId) {
      pushMail(s, rng, {
        from: parent.ownerName,
        title: "Stipend missed",
        preview: `${parent.shortName} missed the ${farm.shortName} stipend.`,
        body: `${parent.name} missed the monthly stipend to ${farm.name}. Developmental still has to run shows.`,
        tone: "bad",
        kind: "office",
        promoId: farm.id,
      });
    }
  }
}

export function buyoutCost(target: Promotion) {
  return Math.round(SIZE_MONEY[target.size] * 0.65);
}

export function canBuy(s: GameSave, targetId: string) {
  if (s.role !== "owner") return false;
  const us = s.promotions[s.companyId];
  const them = s.promotions[targetId];
  if (!us || !them || them.id === us.id) return false;
  if (them.parentId) return false;
  if (SIZE_RANK[us.size] < 2) return false;
  if (SIZE_RANK[us.size] <= SIZE_RANK[them.size]) return false;
  if (us.money < buyoutCost(them)) return false;
  return true;
}

export function buyCompany(s: GameSave, targetId: string, rng: () => number) {
  if (!canBuy(s, targetId)) return false;
  const us = s.promotions[s.companyId]!;
  const them = s.promotions[targetId]!;
  const cost = buyoutCost(them);
  us.money -= cost;
  s.money = us.money;
  them.parentId = us.id;
  them.owned = true;
  them.stipendMonthly = them.size === "school" ? 800 : them.size === "indie" ? 2400 : 8000;
  setRelation(s, us.id, them.id, 70);
  enforceFarmPaper(s);
  s.news.unshift({
    id: uid("news", rng),
    week: s.week,
    year: s.year,
    headline: `${us.name} buys ${them.name}`,
    body: `${them.name} is now developmental for ${us.name}. Stipend is $${them.stipendMonthly}/mo.`,
    kind: "business",
    source: "Talent Relations",
    desk: "business",
  });
  pushMail(s, rng, {
    from: "Talent Relations",
    title: `${them.shortName} is yours`,
    preview: `${them.name} is now developmental. Stipend ${them.stipendMonthly}/mo.`,
    body: `${them.name} reports to this office. Write the developmental notes — who to push, who holds the title, who gets called up.`,
    tone: "good",
    kind: "office",
    promoId: them.id,
  });
  return true;
}

export function canCallUp(s: GameSave, wrestlerId: string) {
  const w = s.wrestlers[wrestlerId];
  if (!w) return false;
  const home = s.promotions[w.contract.promotionId];
  if (!home?.parentId) return false;
  const parent = s.promotions[home.parentId];
  if (!parent) return false;
  if (parent.rosterIds.includes(w.id)) return false;
  if (s.companyId === parent.id) return true;
  if (s.companyId === home.id) return w.popularity >= 22;
  return false;
}

export function callUpWorker(s: GameSave, wrestlerId: string, rng: () => number) {
  if (!canCallUp(s, wrestlerId)) return false;
  const w = s.wrestlers[wrestlerId]!;
  const farm = s.promotions[w.contract.promotionId]!;
  const parent = s.promotions[farm.parentId!]!;
  farm.rosterIds = farm.rosterIds.filter((id) => id !== w.id);
  if (!parent.rosterIds.includes(w.id)) parent.rosterIds.push(w.id);
  w.contract = stampContract({
    promotionId: parent.id,
    kind: parent.exclusive ? "written" : "exclusive-handshake",
    appearanceFee: parent.exclusive ? 0 : Math.max(80, w.popularity * 6),
    monthlySalary: parent.exclusive ? Math.round((280 + w.popularity * 24) * parent.payScale) : 0,
    merchCut: 10,
    perks: [],
    monthsRemaining: parent.exclusive ? 8 : 0,
    startWeek: s.week,
  });
  w.morale = clamp(w.morale + 14, 10, 100);
  noteCallUp(s, w, farm, parent);
  s.news.unshift({
    id: uid("news", rng),
    week: s.week,
    year: s.year,
    headline: `${w.ringName} called up to ${parent.shortName}`,
    body: `${w.ringName} is off the ${farm.shortName} books and on ${parent.name}.`,
    kind: "signing",
    source: "Talent Relations",
    desk: "business",
  });
  return true;
}

export function farmGoalsOf(s: GameSave, farmId: string) {
  return (s.goals ?? []).filter((g) => g.farmId === farmId || (g.source === "parent" && s.companyId === farmId && !g.farmId));
}

export function setFarmGoal(
  s: GameSave,
  farmId: string,
  kind: Extract<GoalKind, "push" | "protect" | "callup" | "title">,
  rng: () => number,
  opts?: { workerId?: string; titleId?: string },
) {
  const farm = s.promotions[farmId];
  const parent = farm ? parentOf(s, farmId) : null;
  if (!farm || !parent) return false;
  if (s.companyId !== parent.id && s.companyId !== farmId) return false;
  const w = opts?.workerId ? s.wrestlers[opts.workerId] : undefined;
  const title = opts?.titleId ? s.titles[opts.titleId] : Object.values(s.titles).find((t) => t.promotionId === farmId);
  let text = "";
  if (kind === "push" && w) text = `Get ${w.ringName} over. The main roster wants a name they can call up.`;
  else if (kind === "protect" && w) text = `Protect ${w.ringName}. No clean losses on developmental.`;
  else if (kind === "title" && w && title) text = `Put the ${title.name} on ${w.ringName}.`;
  else if (kind === "callup" && w) text = `Get ${w.ringName} ready for a call-up.`;
  else return false;

  const goal: OwnerGoal = {
    id: uid("goal", rng),
    kind,
    text,
    target: kind === "push" || kind === "callup" ? Math.min(99, (w?.popularity ?? 20) + 12) : 1,
    workerId: opts?.workerId,
    titleId: opts?.titleId ?? title?.id,
    farmId,
    source: "parent",
    deadlineMonth: Math.min(12, s.month + 3),
    progress: 0,
  };
  s.goals = (s.goals ?? []).filter((g) => !(g.farmId === farmId && g.kind === kind));
  s.goals.push(goal);
  if (s.companyId === parent.id) {
    pushMail(s, rng, {
      from: parent.ownerName,
      title: `Note to ${farm.shortName}`,
      preview: text,
      body: `From ${parent.shortName} to ${farm.name}: ${text}`,
      tone: "neutral",
      kind: "office",
      promoId: farmId,
    });
  }
  return true;
}

export function applyFarmDirective(s: GameSave, show: Show) {
  if (show.ran) return;
  if (s.companyId === show.promotionId) return;
  const farm = s.promotions[show.promotionId];
  if (!farm?.parentId) return;
  const goals = farmGoalsOf(s, farm.id);
  if (!goals.length) return;
  const push = goals.find((g) => g.kind === "push" || g.kind === "callup");
  const belt = goals.find((g) => g.kind === "title" || g.kind === "protect");
  const matches = show.segments.filter((seg) => seg.kind === "match");
  const main = matches[matches.length - 1];
  if (push?.workerId && main) {
    if (!main.workerIds.includes(push.workerId)) {
      main.workerIds[0] = push.workerId;
    }
    main.winnerId = push.workerId;
  }
  if (belt?.workerId && belt.titleId) {
    const titled = matches.find((seg) => seg.titleId === belt.titleId) ?? main;
    if (titled) {
      if (!titled.workerIds.includes(belt.workerId)) titled.workerIds[0] = belt.workerId;
      titled.winnerId = belt.workerId;
      titled.titleId = belt.titleId;
    }
  }
}

export function bookableRoster(s: GameSave, show: Show): Wrestler[] {
  const host = s.promotions[show.promotionId];
  const guest = show.partnerId ? s.promotions[show.partnerId] : null;
  const ids = [...(host?.rosterIds ?? []), ...(guest?.rosterIds ?? [])];
  for (const inv of s.titleInvites ?? []) {
    if (inv.showId === show.id && inv.championId) ids.push(inv.championId);
  }
  const seen = new Set<string>();
  const out: Wrestler[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const w = s.wrestlers[id];
    if (w && !w.dead) out.push(w);
  }
  return out;
}

export function workerHome(s: GameSave, wrestlerId: string, show: Show) {
  const host = s.promotions[show.promotionId];
  const guest = show.partnerId ? s.promotions[show.partnerId] : null;
  if (host?.rosterIds.includes(wrestlerId)) return "host" as const;
  if (guest?.rosterIds.includes(wrestlerId)) return "guest" as const;
  if ((s.titleInvites ?? []).some((i) => i.showId === show.id && i.championId === wrestlerId)) {
    return "guest" as const;
  }
  return "other" as const;
}

export function isMixedSegment(s: GameSave, show: Show, seg: Segment) {
  if (!show.partnerId || seg.kind !== "match") return false;
  let host = 0;
  let guest = 0;
  for (const id of seg.workerIds) {
    const side = workerHome(s, id, show);
    if (side === "host") host += 1;
    if (side === "guest") guest += 1;
  }
  return host > 0 && guest > 0;
}

function guestBookerName(s: GameSave, guestId: string) {
  const g = s.promotions[guestId];
  return g?.bookerName || g?.ownerName || "Their booker";
}

function talkLine(s: GameSave, talk: JointTalk, stance: JointStance | null) {
  const guest = guestBookerName(s, talk.guestPromoId);
  const star = talk.guestWants ? s.wrestlers[talk.guestWants]?.ringName : "our guy";
  const host = s.promotions[talk.hostPromoId];
  const other = s.promotions[talk.guestPromoId];
  const gap = host && other ? sizeGap(host, other) : 0;
  if (!stance) {
    return `${guest}: This is a co-promote. ${star} has to look strong. Do not bury them.`;
  }
  if (stance === "put-them-over") return `${guest}: Agreed. We will remember the win.`;
  if (stance === "split") return `${guest}: They go over but ${star} stays strong. Acceptable.`;
  if (stance === "walk") return `${guest}: Then there is no match. We are out.`;
  if (gap >= 2) return `${guest}: You are the bigger office. We will accept it this time.`;
  return `${guest}: You are burying our worker on a show with our name on it. That hurts the relationship.`;
}

export function syncJointTalks(s: GameSave, show: Show) {
  if (!s.jointTalks) s.jointTalks = [];
  if (!show.partnerId) return;
  const host = show.promotionId;
  const guest = show.partnerId;
  for (const seg of show.segments) {
    const mixed = isMixedSegment(s, show, seg);
    const existing = s.jointTalks.find((t) => t.showId === show.id && t.segmentId === seg.id);
    if (!mixed) {
      if (existing && !existing.resolved) {
        s.jointTalks = s.jointTalks.filter((t) => t.id !== existing.id);
      }
      continue;
    }
    const hostIds = seg.workerIds.filter((id) => workerHome(s, id, show) === "host");
    const guestIds = seg.workerIds.filter((id) => workerHome(s, id, show) === "guest");
    const guestStar = guestIds
      .map((id) => s.wrestlers[id])
      .filter((w): w is Wrestler => Boolean(w))
      .sort((a, b) => b.popularity - a.popularity)[0];
    if (existing) {
      existing.hostWorkerIds = hostIds;
      existing.guestWorkerIds = guestIds;
      existing.guestWants = guestStar?.id ?? existing.guestWants;
      if (!existing.resolved) existing.guestLine = talkLine(s, existing, existing.stance);
      continue;
    }
    const talk: JointTalk = {
      id: uid("talk", Math.random),
      showId: show.id,
      segmentId: seg.id,
      hostPromoId: host,
      guestPromoId: guest,
      hostWorkerIds: hostIds,
      guestWorkerIds: guestIds,
      guestWants: guestStar?.id ?? null,
      stance: null,
      resolved: false,
      guestLine: "",
    };
    talk.guestLine = talkLine(s, talk, null);
    s.jointTalks.push(talk);
  }
}

export function openTalksFor(s: GameSave, showId: string) {
  return (s.jointTalks ?? []).filter((t) => t.showId === showId && !t.resolved);
}

export function resolveJointTalk(s: GameSave, talkId: string, stance: JointStance) {
  const talk = (s.jointTalks ?? []).find((t) => t.id === talkId);
  if (!talk) return false;
  const show = s.shows.find((sh) => sh.id === talk.showId);
  const seg = show?.segments.find((x) => x.id === talk.segmentId);
  if (!show || !seg) return false;
  talk.stance = stance;
  talk.resolved = stance !== "walk" ? true : true;
  talk.guestLine = talkLine(s, talk, stance);

  const hostStar = talk.hostWorkerIds
    .map((id) => s.wrestlers[id])
    .filter((w): w is Wrestler => Boolean(w))
    .sort((a, b) => b.popularity - a.popularity)[0];
  const guestStar = talk.guestWants ? s.wrestlers[talk.guestWants] : undefined;

  if (stance === "put-them-over" && guestStar) {
    seg.winnerId = guestStar.id;
  } else if (stance === "insist" && hostStar) {
    seg.winnerId = hostStar.id;
  } else if (stance === "split" && hostStar) {
    seg.winnerId = hostStar.id;
    const plan = new Set(seg.agentPlan ?? []);
    plan.add("keep-strong");
    seg.agentPlan = [...plan];
  } else if (stance === "walk") {
    seg.workerIds = seg.workerIds.filter((id) => workerHome(s, id, show) !== "guest");
    if (seg.winnerId && !seg.workerIds.includes(seg.winnerId)) seg.winnerId = seg.workerIds[0] ?? null;
    talk.resolved = true;
  }
  return true;
}

export function applyJointRelations(s: GameSave, show: Show) {
  if (!show.partnerId) return;
  const host = s.promotions[show.promotionId];
  const guest = s.promotions[show.partnerId];
  if (!host || !guest) return;
  const talks = (s.jointTalks ?? []).filter((t) => t.showId === show.id && t.resolved);
  if (!talks.length) return;
  let hostGoes = 0;
  let guestGoes = 0;
  let walked = 0;
  for (const t of talks) {
    if (t.stance === "walk") {
      walked += 1;
      continue;
    }
    const seg = show.segments.find((x) => x.id === t.segmentId);
    if (!seg?.winnerId) continue;
    if (t.guestWorkerIds.includes(seg.winnerId)) guestGoes += 1;
    else hostGoes += 1;
  }
  const gap = sizeGap(host, guest);
  let delta = 0;
  if (walked && !hostGoes && !guestGoes) delta = -6;
  else if (hostGoes && !guestGoes) delta = gap >= 2 ? -1 : -10;
  else if (guestGoes && !hostGoes) delta = 4;
  else if (hostGoes > guestGoes) delta = gap >= 2 ? 0 : -5;
  else if (guestGoes > hostGoes) delta = 3;
  else delta = 2;
  bumpRelation(s, host.id, guest.id, delta);
}

export function canProposeJoint(s: GameSave, partnerId: string) {
  const us = s.promotions[s.companyId];
  const them = s.promotions[partnerId];
  if (!us || !them || them.id === us.id) return false;
  if (them.parentId === us.id || us.parentId === them.id) return false;
  if (SIZE_RANK[us.size] < 1 || SIZE_RANK[them.size] < 1) return false;
  if (SIZE_RANK[us.size] > 2 && SIZE_RANK[them.size] > 2) return false;
  if (SIZE_RANK[us.size] >= 4 || SIZE_RANK[them.size] >= 4) return false;
  return relationOf(s, us.id, them.id) >= JOINT_THRESHOLD;
}

function nextOpenSaturday(s: GameSave, leadDays: number) {
  let y = s.year;
  let m = s.month;
  let d = s.day + leadDays;
  while (d > daysInMonth(y, m)) {
    d -= daysInMonth(y, m);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  const occupied = (yy: number, mm: number, dd: number) =>
    s.shows.some(
      (sh) =>
        (sh.promotionId === s.companyId || sh.partnerId === s.companyId) &&
        !sh.ran &&
        sh.year === yy &&
        sh.month === mm &&
        sh.day === dd,
    );
  const bump = () => {
    d += 1;
    if (d > daysInMonth(y, m)) {
      d = 1;
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
  };
  for (let i = 0; i < 90; i++) {
    const wd = weekdayOf(y, m, d);
    if ((wd === 6 || wd === 5) && !isDarkDay(y, m, d) && !occupied(y, m, d)) {
      return { year: y, month: m, day: d };
    }
    bump();
  }
  return { year: y, month: m, day: d };
}

export function proposeJoint(s: GameSave, partnerId: string, rng: () => number) {
  if (!canProposeJoint(s, partnerId)) return null;
  const us = s.promotions[s.companyId]!;
  const them = s.promotions[partnerId]!;
  const when = nextOpenSaturday(s, 14);
  const venue = Object.values(s.venues).find((v) => v.region === us.region) ?? Object.values(s.venues)[0] ?? VENUES[0]!;
  const show: Show = {
    id: uid("show", rng),
    promotionId: us.id,
    partnerId: them.id,
    name: `${us.shortName}/${them.shortName} Joint`,
    kind: "event",
    intent: "regular",
    year: when.year,
    month: when.month,
    day: when.day,
    venueId: venue.id,
    dealId: null,
    recurringId: null,
    ticketPrice: Math.round(((us.ticketPrice + them.ticketPrice) / 2) * 1.1),
    segments: [],
    booked: false,
    announced: false,
    ran: false,
  };
  s.shows.push(show);
  bumpRelation(s, us.id, them.id, 2);
  s.news.unshift({
    id: uid("news", rng),
    week: s.week,
    year: s.year,
    headline: `${us.shortName} and ${them.shortName} working a joint date`,
    body: `Both companies booked a date together. Each booker writes their own matches. Mixed matches go to a meeting.`,
    kind: "rumor",
    source: "The Circuit",
    desk: "rumor",
  });
  pushMail(s, rng, {
    from: them.bookerName || them.ownerName,
    title: "Joint date",
    preview: `${them.shortName} is in for the co-promote. Mixed matches need both offices.`,
    body: `${them.name} books their half. You book yours. Mixed matches need both offices to agree who wins. Burying us on a joint show hurts the relationship, unless you are much bigger.`,
    tone: "neutral",
    kind: "office",
    promoId: them.id,
  });
  return show;
}

export function fillGuestHalf(s: GameSave, show: Show, rng: () => number) {
  if (!show.partnerId) return;
  const guest = s.promotions[show.partnerId];
  if (!guest) return;
  const roster = guest.rosterIds
    .map((id) => s.wrestlers[id])
    .filter((w): w is Wrestler => Boolean(w) && w.injuredWeeks <= 0)
    .sort((a, b) => b.popularity - a.popularity);
  if (roster.length < 2) return;
  const used = new Set(show.segments.flatMap((seg) => seg.workerIds));
  const take = () => {
    const w = roster.find((x) => !used.has(x.id));
    if (w) used.add(w.id);
    return w;
  };
  for (let i = 0; i < 2; i++) {
    const a = take();
    const b = take();
    if (!a || !b) break;
    const winner = a.popularity >= b.popularity ? a : b;
    show.segments.unshift({
      id: uid("seg", rng),
      kind: "match",
      name: `${a.ringName} vs ${b.ringName}`,
      workerIds: [a.id, b.id],
      minutes: 10,
      winnerId: winner.id,
      titleId: null,
      stipulation: "Singles",
      announced: false,
      division: a.gender === "woman" && b.gender === "woman" ? "womens" : "singles",
      matchAim: "regular",
      agentPlan: [],
    });
  }
}

export function seedOpeningFarmGoals(s: GameSave, rng: () => number) {
  seedIvaOpeningGoals(s, rng);
  seedSaloonOpeningGoals(s, rng);
}

function seedIvaOpeningGoals(s: GameSave, rng: () => number) {
  const farm = s.promotions.iva;
  if (!farm) return;
  const kids = farm.rosterIds
    .map((id) => s.wrestlers[id])
    .filter((w): w is Wrestler => Boolean(w) && !w.isPlayer)
    .sort((a, b) => b.popularity - a.popularity);
  const push = kids.find((w) => w.id !== "doc-crowe") ?? kids[0];
  const title = s.titles["iva-title"];
  const involved = s.companyId === "iva" || s.companyId === "hwa";
  if (!involved || !push) return;
  if (s.goals.some((g) => g.farmId === "iva" || (g.source === "parent" && s.companyId === "iva"))) return;
  if (s.companyId === "iva") {
    s.goals.push({
      id: uid("goal", rng),
      kind: "push",
      text: `Heartland wants ${push.ringName} over. Get them popular enough to call up.`,
      target: Math.min(40, push.popularity + 16),
      workerId: push.id,
      source: "parent",
      deadlineMonth: 4,
      progress: push.popularity,
    });
    if (title) {
      s.goals.push({
        id: uid("goal", rng),
        kind: "title",
        text: `Put the Iron Valley Championship on someone Heartland can bring up.`,
        target: 1,
        titleId: title.id,
        source: "parent",
        deadlineMonth: 3,
        progress: title.holderId ? 1 : 0,
      });
    }
  }
  if (s.companyId === "hwa") {
    s.goals.push({
      id: uid("goal", rng),
      kind: "callup",
      text: `Call ${push.ringName} up from Iron Valley when they're ready.`,
      target: 1,
      workerId: push.id,
      farmId: "iva",
      source: "owner",
      deadlineMonth: 5,
      progress: 0,
    });
  }
}

function seedSaloonOpeningGoals(s: GameSave, rng: () => number) {
  const farm = s.promotions.saloon;
  if (!farm) return;
  const kids = farm.rosterIds
    .map((id) => s.wrestlers[id])
    .filter((w): w is Wrestler => Boolean(w) && !w.isPlayer)
    .sort((a, b) => b.popularity - a.popularity);
  const push = kids.find((w) => w.id === "rj-all-day") ?? kids[0];
  const title = s.titles["saloon-title"];
  const involved = s.companyId === "saloon" || s.companyId === "jsw";
  if (!involved || !push) return;
  if (s.goals.some((g) => g.farmId === "saloon" || (g.source === "parent" && s.companyId === "saloon"))) return;
  if (s.companyId === "saloon") {
    s.goals.push({
      id: uid("goal", rng),
      kind: "push",
      text: `Jet Set wants ${push.ringName} over. Get them popular enough to call up.`,
      target: Math.min(40, push.popularity + 16),
      workerId: push.id,
      source: "parent",
      deadlineMonth: 4,
      progress: push.popularity,
    });
    if (title) {
      s.goals.push({
        id: uid("goal", rng),
        kind: "title",
        text: `Put The Saloon Championship on someone Jet Set can bring up.`,
        target: 1,
        titleId: title.id,
        source: "parent",
        deadlineMonth: 3,
        progress: title.holderId ? 1 : 0,
      });
    }
  }
  if (s.companyId === "jsw" && s.role === "owner") {
    s.goals.push({
      id: uid("goal", rng),
      kind: "callup",
      text: `Call ${push.ringName} up from The Saloon when they're ready.`,
      target: 1,
      workerId: push.id,
      farmId: "saloon",
      source: "owner",
      deadlineMonth: 5,
      progress: 0,
    });
  }
}

export function hydrateCircuit(s: GameSave) {
  if (!s.promoRelations) s.promoRelations = {};
  if (!s.jointTalks) s.jointTalks = [];
  for (const p of Object.values(s.promotions ?? {})) {
    if (p.parentId === undefined) p.parentId = p.id === "iva" ? "hwa" : p.id === "saloon" ? "jsw" : null;
    p.owned = Boolean(p.parentId && p.parentId === s.companyId && s.role === "owner");
    if (p.stipendMonthly === undefined) p.stipendMonthly = p.id === "iva" ? 800 : p.id === "saloon" ? 2400 : 0;
    if (p.id === "jsw") {
      if (p.ownerName === "Jack Mercer") p.ownerName = "Tex Stroganoff";
      if (p.bookerName === "Nell Park") p.bookerName = "Beef Stroganoff";
    }
  }
  for (const sh of s.shows ?? []) {
    if (sh.partnerId === undefined) sh.partnerId = null;
  }
  seedIvaFarm(s);
  seedSaloonFarm(s);
  seedRelations(s);
  enforceFarmPaper(s);
}

export function relationLabel(n: number) {
  if (n >= 75) return "Allied";
  if (n >= JOINT_THRESHOLD) return "Warm";
  if (n >= 40) return "Civil";
  if (n >= 22) return "Cool";
  return "Cold";
}

export function sizeName(size: PromotionSize) {
  return SIZE_LABEL[size];
}
