import { SHOW_NAMES } from "./data";
import { activeAt, fallbackName, runsAt, womenFrom } from "./alumni";
import { clamp, irand, mulberry32, pick, uid } from "./rng";
import type {
  CompanyPast,
  GameSave,
  NewsItem,
  PastReign,
  PastTape,
  Promotion,
  Show,
  ShowReport,
  TagTeam,
  Wrestler,
} from "./types";
import { NEWS_CAP } from "./types";

export const FOUNDED: Record<string, number> = {
  iva: 1978,
  frontier: 2012,
  pacific: 2008,
  steel: 2006,
  ccw: 1984,
  hwa: 1972,
  lucha: 1966,
  nexus: 2002,
  aaw: 1995,
  wwa: 1963,
  jsw: 2023,
  saloon: 2023,
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type OutletId = "canvas" | "apron" | "wire" | "mic";

export const SHEET_NAME: Record<OutletId, string> = {
  canvas: "The Canvas",
  apron: "Apron Notes",
  wire: "Locker Wire",
  mic: "House Mic",
};

const SHEET_SET = new Set<string>(Object.values(SHEET_NAME));

export function isSheet(source?: string) {
  return Boolean(source && SHEET_SET.has(source));
}

export function foundedYear(id: string, now = 2026) {
  return FOUNDED[id] ?? now - 12;
}

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rngOf(s: GameSave, salt: number) {
  return mulberry32((s.seed + salt * 9973) >>> 0);
}

function workOf(w: Wrestler) {
  const st = w.stats;
  return (st.technical + st.psychology + st.stamina + st.aerial + st.power) / 5;
}

function recordOf(w: Wrestler) {
  const n = w.wins + w.losses;
  if (n < 8) return 46;
  return (w.wins / n) * 100;
}

function isChamp(s: GameSave, id: string) {
  return Object.values(s.titles).some((t) => t.holderId === id);
}

function notables(s: GameSave) {
  return Object.values(s.wrestlers).filter(
    (w) => !w.dead && !w.retired && !w.prospect && !w.celebrity && w.popularity >= 22,
  );
}

function voteOf(outlet: OutletId, w: Wrestler) {
  const noise = (hash(`${outlet}:vote:${w.id}`) % 17) - 8;
  if (outlet === "canvas") return w.popularity * 0.85 + (w.wins > w.losses ? 6 : 0) + noise;
  if (outlet === "apron") return workOf(w) * 0.62 + w.popularity * 0.22 + noise;
  if (outlet === "wire") return w.stats.charisma * 0.5 + w.popularity * 0.35 + noise;
  return workOf(w) * 0.35 + w.popularity * 0.35 + w.stats.charisma * 0.2 + noise;
}

function performerScore(outlet: OutletId, w: Wrestler, champ: boolean, best: number) {
  const pop = w.popularity;
  const record = recordOf(w);
  const work = workOf(w);
  const vote = voteOf(outlet, w);
  const belt = champ ? 10 : 0;
  const lean = (hash(`${outlet}:${w.id}`) % 9) - 4;
  if (outlet === "canvas") return pop * 0.34 + vote * 0.3 + record * 0.2 + work * 0.1 + belt + best * 0.04 + lean;
  return work * 0.46 + best * 0.16 + vote * 0.12 + record * 0.12 + pop * 0.06 + belt + lean;
}

type Take = "crown" | "like" | "cold" | "bury";

function takeOf(outlet: OutletId, s: GameSave, w: Wrestler): Take {
  const score = performerScore(outlet, w, isChamp(s, w.id), 0);
  if (score >= 74) return "crown";
  if (score >= 58) return "like";
  if (score >= 44) return "cold";
  return "bury";
}

export function starText(rating: number) {
  const raw = clamp(rating, 0, 100) / 20;
  const q = Math.round(raw * 4) / 4;
  const whole = Math.floor(q + 1e-6);
  const frac = Math.round((q - whole) * 4);
  const mark = frac === 1 ? "¼" : frac === 2 ? "½" : frac === 3 ? "¾" : "";
  if (whole >= 5) return "5";
  if (whole <= 0) return mark || "½";
  return `${whole}${mark}`;
}

function gradeOf(outlet: OutletId, rating: number, promo: Promotion) {
  let n = rating;
  if (outlet === "apron") {
    if (promo.ownerStyle === "entertainment" || promo.ownerStyle === "flashy") n -= 6;
    if (promo.ownerStyle === "workrate" || promo.ownerStyle === "sports") n += 4;
  } else if (outlet === "wire") {
    if (promo.size === "global" || promo.size === "national") n += 3;
  } else if (outlet === "mic") {
    n += promo.size === "school" ? -4 : 1;
  }
  return clamp(Math.round(n), 22, 99);
}

function item(
  s: GameSave,
  rng: () => number,
  outlet: OutletId,
  headline: string,
  body: string,
  kind: NewsItem["kind"],
  desk: NewsItem["desk"],
): NewsItem {
  return {
    id: uid("sheet", rng),
    week: s.week,
    year: s.year,
    headline,
    body,
    kind,
    source: SHEET_NAME[outlet],
    desk,
  };
}

function pushNews(s: GameSave, rows: NewsItem[]) {
  if (!rows.length) return;
  s.news.unshift(...rows);
  s.news = s.news.slice(0, NEWS_CAP);
}

function filedHas(s: GameSave, key: string) {
  return s.press?.filed.includes(key) ?? false;
}

function mark(s: GameSave, key: string) {
  if (!s.press) s.press = { filed: [], recordsApplied: false };
  if (s.press.filed.includes(key)) return false;
  s.press.filed.push(key);
  if (s.press.filed.length > 500) s.press.filed.splice(0, s.press.filed.length - 400);
  return true;
}

function rosterOf(s: GameSave, promoId: string) {
  const promo = s.promotions[promoId];
  if (!promo) return [];
  return promo.rosterIds
    .map((id) => s.wrestlers[id])
    .filter((w): w is Wrestler => Boolean(w) && !w.dead && !w.prospect && !w.celebrity);
}

function reignCap(age: number, size: Promotion["size"]) {
  if (age < 4) return 2;
  if (size === "school") return Math.min(6, Math.max(2, Math.floor(age / 10)));
  if (size === "indie") return Math.min(8, Math.max(3, Math.floor(age / 3)));
  if (size === "regional") return Math.min(12, Math.max(4, Math.floor(age / 4)));
  if (size === "national") return Math.min(14, Math.max(5, Math.floor(age / 3)));
  return Math.min(16, Math.max(2, Math.floor(age / 4)));
}

function lineCount(age: number, size: Promotion["size"]) {
  if (age < 4) return 1;
  if (size === "school") return Math.min(4, 2 + Math.floor(age / 16));
  if (size === "indie") return Math.min(5, 2 + Math.floor(age / 5));
  if (size === "regional") return Math.min(8, 3 + Math.floor(age / 8));
  if (size === "national") return Math.min(8, 4 + Math.floor(age / 6));
  return Math.min(10, 3 + Math.floor(age / 8));
}

function tapeCount(age: number, size: Promotion["size"]) {
  if (age < 4) return 2;
  if (size === "school") return Math.min(5, 2 + Math.floor(age / 14));
  if (size === "indie") return Math.min(6, 3 + Math.floor(age / 5));
  if (size === "regional") return Math.min(10, 4 + Math.floor(age / 7));
  if (size === "national") return Math.min(12, 5 + Math.floor(age / 4));
  return Math.min(14, 4 + Math.floor(age / 5));
}

function yearAt(i: number, n: number, start: number, end: number) {
  if (end <= start) return Math.max(start, end);
  if (n <= 1) return end;
  return start + Math.round((i * (end - start)) / (n - 1));
}

function buildCompany(s: GameSave, promo: Promotion, rng: () => number): CompanyPast {
  const founded = foundedYear(promo.id, s.year);
  const age = Math.max(0, s.year - founded);
  const roster = [...rosterOf(s, promo.id)].sort((a, b) => b.age - a.age || b.popularity - a.popularity);
  const couldWork = (w: Wrestler, year: number) => {
    const debut = s.year - Math.max(0, w.age - 18);
    return year >= debut && year <= s.year;
  };
  const nameFor = (year: number, women = false, salt = 0): { name: string; id: string | null } => {
    const alums = activeAt(promo.id, year, women);
    const living = roster.filter((w) => {
      if (!couldWork(w, year)) return false;
      if (women) return w.gender === "woman";
      return promo.intergender || w.gender !== "woman";
    });
    const recent = year >= s.year - 5;
    const famous = alums.filter((row) => row.alum.portraitId);
    let choice: { name: string; id: string | null } | null = null;
    if (!recent && famous.length && rng() < 0.55) {
      const row = pick(rng, famous);
      choice = { name: row.alum.name, id: s.wrestlers[row.alum.id] ? row.alum.id : null };
    } else if (alums.length && (!recent || !living.length || rng() < 0.35)) {
      const row = pick(rng, alums);
      choice = { name: row.alum.name, id: s.wrestlers[row.alum.id] ? row.alum.id : null };
    } else if (living.length) {
      const w = pick(rng, living);
      choice = { name: w.ringName, id: w.id };
    } else if (alums.length) {
      const row = pick(rng, alums);
      choice = { name: row.alum.name, id: s.wrestlers[row.alum.id] ? row.alum.id : null };
    }
    if (!choice) choice = { name: fallbackName(promo.id, year, women, salt), id: null };
    return choice;
  };
  const otherThan = (year: number, women: boolean, name: string) => {
    for (let salt = 1; salt < 8; salt++) {
      const who = nameFor(year, women, salt);
      if (who.name !== name) return who;
    }
    return { name: fallbackName(promo.id, year, women, name.length + 3), id: null as string | null };
  };
  const place = promo.region === "Worldwide" || promo.region === "National" ? "the circuit" : promo.region;
  const titles = Object.values(s.titles).filter((t) => t.promotionId === promo.id);
  const reigns = titles.flatMap((title) => {
    const live = title.holderId ? s.wrestlers[title.holderId] : null;
    const rows: PastReign[] = [];
    const womenTitle = title.division === "womens" || title.division === "womens-tag";
    const floor = womenTitle ? Math.max(founded + 1, womenFrom(promo.id, founded)) : founded + 1;
    let cursor = s.year;
    let guard = 0;
    const cap = reignCap(age, promo.size);
    while (cursor > floor && rows.length < cap && guard < cap + 4) {
      guard += 1;
      const room = cursor - floor;
      if (room < 1) break;
      const cover = Math.max(1, s.year - floor);
      const avg = Math.max(1, Math.round(cover / cap));
      const span = Math.min(room, Math.max(1, irand(rng, Math.max(1, avg - 1), avg + 1)));
      let from = cursor - span;
      if (from < floor) from = floor;
      if (from >= cursor) break;
      const who = nameFor(from, womenTitle);
      rows.push({
        titleId: title.id,
        titleName: title.name,
        holder: who.name,
        holderId: who.id,
        fromYear: from,
        toYear: cursor,
      });
      cursor = from;
    }
    if (live) {
      rows.unshift({
        titleId: title.id,
        titleName: title.name,
        holder: live.ringName,
        holderId: live.id,
        fromYear: s.year,
        toYear: null,
      });
    }
    return rows;
  });

  const lines = [];
  const programs = [
    (a: string, b: string) => `${a} and ${b} worked a program in ${place}. The title changed hands.`,
    (a: string, b: string) => `${a} would not job to ${b}. The office picked a winner after fourteen months.`,
    (a: string, b: string) => `${a} came in against house name ${b}. The crowd was slow.`,
  ];
  const programsN = lineCount(age, promo.size);
  const lineStart = Math.max(founded + 1, age > 40 ? founded + 2 : founded + 1);
  for (let i = 0; i < programsN; i++) {
    const year = yearAt(i, programsN, lineStart, Math.max(lineStart, s.year - 1));
    const women = i % 3 === 2;
    const left = nameFor(year, false);
    const right = otherThan(year, women, left.name);
    lines.push({
      year,
      headline: `${left.name} / ${right.name}`,
      body: programs[i % programs.length]!(left.name, right.name),
    });
  }

  const names = SHOW_NAMES[promo.id] ?? [`${promo.shortName} Anniversary`];
  const tapes: PastTape[] = [];
  const tapesN = tapeCount(age, promo.size);
  const pushTape = (year: number, rating: number) => {
    const month = irand(rng, 1, 12);
    const left = nameFor(year, false);
    const right = otherThan(year, false, left.name);
    const workers = [left.name, right.name];
    tapes.push({
      id: `tape-${promo.id}-${tapes.length}`,
      name: `${pick(rng, names)} '${String(year).slice(2)}`,
      year,
      month,
      rating,
      workers,
      blurb:
        rating >= 82
          ? `${workers[0]} and ${workers[1]} main evented. The finish is still talked about.`
          : rating >= 64
            ? `${workers[0]} went over ${workers[1]}. Good match.`
            : `${workers[0]} and ${workers[1]}. Ordinary match.`,
    });
  };
  for (let i = 0; i < tapesN; i++) {
    const year = yearAt(i, tapesN, founded + 1, Math.max(founded + 1, s.year - 1));
    let rating = clamp(Math.round(promo.prestige * 0.7 + irand(rng, -10, 12)), 48, 96);
    if (i === 0 && age >= 20) rating = Math.max(rating, 74);
    if (i === tapesN - 1 && promo.size !== "school" && age >= 2) rating = irand(rng, 84, 96);
    pushTape(year, rating);
  }

  return { promotionId: promo.id, founded, reigns, lines, tapes };
}

function applyCareerRecords(s: GameSave) {
  const rng = rngOf(s, 19);
  for (const w of Object.values(s.wrestlers)) {
    if (w.celebrity || w.prospect || w.dead || w.retired || w.isPlayer) continue;
    if (w.age < 24) continue;
    if (w.popularity < 18 && w.age < 32) continue;
    const years = Math.max(1, w.age - 19);
    const per = 8 + Math.round(w.popularity / 8);
    const bouts = years * per;
    const pct = clamp(0.32 + (w.popularity - 35) / 180 + (isChamp(s, w.id) ? 0.06 : 0), 0.3, 0.78);
    w.wins = Math.round(bouts * pct);
    w.losses = Math.max(1, bouts - w.wins);
    w.draws = years > 8 ? irand(rng, 0, 6) : irand(rng, 0, 2);
  }
  if (!s.press) s.press = { filed: [], recordsApplied: true };
  s.press.recordsApplied = true;
}

export function historyBrief(s: GameSave, promoId: string) {
  const promo = s.promotions[promoId];
  const founded = s.chronicle?.companies[promoId]?.founded ?? (promo ? foundedYear(promoId, s.year) : null);
  const co = s.chronicle?.companies[promoId];
  if (!founded) return [];
  const out: string[] = [`Opened ${founded}.`];
  const runs = runsAt(promoId);
  const head = runs.find((row) => row.alum.portraitId) ?? runs[0];
  if (head) out.push(`${head.alum.name}, ${head.from}–${head.to}. ${head.alum.note}`);
  const line = [...(co?.lines ?? [])].sort((a, b) => a.year - b.year)[0];
  if (line) out.push(`${line.year}. ${line.body}`);
  return out.slice(0, 3);
}

function bestOfYear(s: GameSave, year: number) {
  const book = s.yearBook;
  if (book?.year === year && book.matches?.length) {
    const pool = book.matches.filter((m) => m.kind === "tv" || m.kind === "event" || m.kind == null);
    const top = [...pool].sort((a, b) => b.rating - a.rating)[0];
    if (top) {
      const promo = s.promotions[top.promotionId];
      const where = promo ? `${top.showName}, ${promo.shortName}` : top.showName;
      return { label: top.name, where, rating: top.rating, kind: "match" as const };
    }
  }
  const tapes = Object.values(s.chronicle?.companies ?? {})
    .flatMap((c) => c.tapes)
    .filter((t) => t.year === year || t.year === year - 1);
  const top = [...tapes].sort((a, b) => b.rating - a.rating)[0];
  if (!top) return null;
  return { label: top.name, where: top.workers.slice(0, 2).join(" / "), rating: top.rating, kind: "show" as const };
}

function companyScore(s: GameSave, promo: Promotion, outlet: OutletId) {
  const people = rosterOf(s, promo.id);
  const meanPop = people.length ? people.reduce((n, w) => n + w.popularity, 0) / people.length : promo.popularity;
  const meanWork = people.length ? people.reduce((n, w) => n + workOf(w), 0) / people.length : 50;
  const tapes = s.chronicle?.companies[promo.id]?.tapes ?? [];
  const meanTape = tapes.length ? tapes.reduce((n, t) => n + t.rating, 0) / tapes.length : promo.prestige;
  if (outlet === "canvas") return promo.popularity * 0.45 + promo.prestige * 0.25 + meanPop * 0.3;
  return meanWork * 0.45 + meanTape * 0.25 + promo.prestige * 0.2 + promo.popularity * 0.1;
}

function tagScore(s: GameSave, team: TagTeam, outlet: OutletId) {
  const a = s.wrestlers[team.a];
  const b = s.wrestlers[team.b];
  if (!a || !b || !team.active) return -1;
  const pop = (a.popularity + b.popularity) / 2;
  const work = (workOf(a) + workOf(b)) / 2;
  const record = (recordOf(a) + recordOf(b)) / 2;
  const chem = team.chemistry;
  if (outlet === "canvas") return pop * 0.4 + record * 0.25 + chem * 0.25 + work * 0.1;
  return work * 0.4 + chem * 0.3 + record * 0.15 + pop * 0.15;
}

function topBy<T>(rows: T[], score: (row: T) => number) {
  let best: T | null = null;
  let n = -Infinity;
  for (const row of rows) {
    const s = score(row);
    if (s > n) {
      n = s;
      best = row;
    }
  }
  return best;
}

function awardBody(s: GameSave, outlet: OutletId, year: number, mid: boolean) {
  const people = notables(s).filter((w) => w.popularity >= 30 || isChamp(s, w.id));
  if (people.length < 3) return null;
  const bestMatch = (id: string) =>
    s.yearBook?.year === year ? (s.yearBook.workers[id]?.bestMatch ?? 0) : 0;
  const score = (w: Wrestler) => performerScore(outlet, w, isChamp(s, w.id), bestMatch(w.id));
  const performer = topBy(people, score);
  const vote = topBy(people, (w) => voteOf(outlet, w));
  if (!performer || !vote) return null;
  const women = topBy(
    people.filter((w) => w.gender === "woman"),
    score,
  );
  const companies = Object.values(s.promotions).filter((p) => p.size !== "school");
  const company = topBy(companies, (p) => companyScore(s, p, outlet));
  const tag = topBy(s.tagTeams ?? [], (t) => tagScore(s, t, outlet));
  const show = bestOfYear(s, mid ? year : year);
  const sheet = SHEET_NAME[outlet];
  const disagreed = vote.id !== performer.id;
  const lines = [
    mid
      ? `${sheet} mid-year notes, ${year}.`
      : `${sheet} year-end notes, ${year}.`,
    `Performer: ${performer.ringName}. ${
      disagreed
        ? `The ballot had ${vote.ringName}. Work, record, and popularity went the other way.`
        : "Ballot, record, and matches agreed."
    }`,
  ];
  if (women) lines.push(`Women's performer: ${women.ringName}.`);
  if (tag && tagScore(s, tag, outlet) > 0) {
    const a = s.wrestlers[tag.a]?.ringName;
    const b = s.wrestlers[tag.b]?.ringName;
    lines.push(`Tag: ${tag.name}${a && b ? ` (${a} and ${b})` : ""}.`);
  } else lines.push("Tag of the year: none. No team lasted.");
  if (company) {
    lines.push(
      `Company: ${company.name}. ${
        outlet === "canvas"
          ? "Attendance decided it."
          : "In-ring work decided it."
      }`,
    );
  }
  if (show) {
    const word = show.kind === "match" ? (mid ? "Match so far" : "Match") : "Show";
    lines.push(`${word}: ${show.label}${show.where ? ` — ${show.where}` : ""}. ${starText(show.rating)} stars.`);
  }
  lines.push(
    outlet === "canvas"
      ? "Scored on in-ring, wins and losses, popularity, and the reader ballot. Attendance counted most."
      : "Scored on in-ring first, then the record, popularity, and the reader ballot.",
  );
  return lines.join("\n\n");
}

function awardPiece(s: GameSave, rng: () => number, outlet: OutletId, year: number, mid: boolean) {
  const key = `award:${outlet}:${year}${mid ? ":mid" : ""}`;
  if (!mark(s, key)) return null;
  const body = awardBody(s, outlet, year, mid);
  if (!body) return null;
  const sheet = SHEET_NAME[outlet];
  return item(
    s,
    rng,
    outlet,
    mid ? `${sheet}, mid-year ${year}` : `${sheet} year-end, ${year}`,
    body,
    "awards",
    "awards",
  );
}

function tapePiece(s: GameSave, rng: () => number, tape: PastTape, promo: Promotion) {
  const key = `retro:${tape.id}:${s.year}`;
  if (!mark(s, key)) return null;
  const stars = starText(tape.rating);
  const held =
    tape.rating >= 84 ? "It still holds." : tape.rating >= 64 ? "It holds up." : "It does not hold up.";
  return item(
    s,
    rng,
    "mic",
    `House Mic pulls ${tape.name}`,
    `${MONTHS[tape.month - 1] ?? "Unknown"} ${tape.year}. ${promo.shortName}. ${tape.blurb} They graded the episode ${stars}. ${held}`,
    "event",
    "results",
  );
}

function freshTape(s: GameSave) {
  const rows: { tape: PastTape; promo: Promotion }[] = [];
  for (const promo of Object.values(s.promotions)) {
    const tapes = s.chronicle?.companies[promo.id]?.tapes ?? [];
    for (const tape of tapes) rows.push({ tape, promo });
  }
  return rows;
}

function opinionSentence(outlet: OutletId, s: GameSave, w: Wrestler) {
  const take = takeOf(outlet, s, w);
  const g = w.gimmick.replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "");
  const gimmick = g.length > 88 ? `${g.slice(0, 85)}…` : g;
  if (outlet === "canvas") {
    if (take === "crown") return `${w.ringName} is over. The record matches the crowd.`;
    if (take === "like") return `${w.ringName} is over enough.`;
    if (take === "cold") return `${w.ringName} has wins. The crowd is not there.`;
    return `${w.ringName} is not getting over.`;
  }
  if (outlet === "apron") {
    if (take === "crown") return `${w.ringName} is the best worker. The matches are strong.`;
    if (take === "like") return `${w.ringName} can work.`;
    if (take === "cold") return `${w.ringName} is placed right on the card. The work is weak.`;
    return `${w.ringName} is getting a push. The matches are weak.`;
  }
  if (outlet === "wire") {
    if (take === "crown" || take === "like") return `${w.ringName} is over. "${gimmick}" is getting over.`;
    if (take === "cold") return `Locker Wire is cold on ${w.ringName}. "${gimmick}" is not getting over.`;
    return `"${gimmick}" is not working for ${w.ringName}.`;
  }
  if (take === "crown" || take === "like") return `${w.ringName} is good television.`;
  if (take === "cold") return `${w.ringName} fills a segment.`;
  return `${w.ringName} is not good television.`;
}

function tidbit(s: GameSave, rng: () => number) {
  const key = `day:${s.year}:${s.month}:${s.day}`;
  if (!mark(s, key)) return null;
  const slot = (s.year * 400 + s.month * 32 + s.day) % 4;
  const people = notables(s);
  if (!people.length) return null;
  if (slot === 3) {
    const tapes = freshTape(s).filter((row) => !filedHas(s, `retro:${row.tape.id}:${s.year}`));
    const row = tapes.length ? tapes[hash(`${s.seed}:${s.month}:${s.day}`) % tapes.length] : null;
    if (row) return tapePiece(s, rng, row.tape, row.promo);
  }
  const outlet: OutletId = slot === 0 ? "canvas" : slot === 1 ? "apron" : "wire";
  const w = people[hash(`${outlet}:${s.week}:${s.day}:${s.seed}`) % people.length]!;
  if (outlet === "canvas" && s.day % 7 === 1) {
    const five = [...people].sort((a, b) => voteOf("canvas", b) - voteOf("canvas", a)).slice(0, 5);
    return item(
      s,
      rng,
      "canvas",
      "The Canvas five",
      `This week's five, from the reader ballot and who is over: ${five
        .map((p, i) => `${i + 1}. ${p.ringName}`)
        .join(" · ")}.`,
      "rumor",
      "rumor",
    );
  }
  const home = Object.values(s.promotions).find((p) => p.rosterIds.includes(w.id));
  return item(
    s,
    rng,
    outlet,
    outlet === "wire" ? `Locker Wire on ${w.ringName}` : outlet === "apron" ? `Apron Notes on ${w.ringName}` : `The Canvas on ${w.ringName}`,
    `${opinionSentence(outlet, s, w)}${home ? ` ${home.shortName}.` : ""}`,
    "rumor",
    "rumor",
  );
}

function reviewOf(s: GameSave, rng: () => number, outlet: OutletId, show: Show, report: ShowReport) {
  const key = `show:${show.id}:${outlet}`;
  if (!mark(s, key)) return null;
  const promo = s.promotions[show.promotionId];
  if (!promo) return null;
  const stars = starText(gradeOf(outlet, report.rating, promo));
  const matches = report.segments.filter((row) => row.kind === "match");
  const best = [...matches].sort((a, b) => b.rating - a.rating)[0];
  const bestLine = best
    ? ` Best match: ${best.name} (${starText(gradeOf(outlet, best.rating, promo))}).`
    : "";
  const ids = best?.workerIds ?? [];
  const talked = ids.map((id) => s.wrestlers[id]).filter((w): w is Wrestler => Boolean(w));
  const voice = talked.length ? ` ${opinionSentence(outlet, s, talked[hash(show.id + outlet) % talked.length]!)}` : "";
  const kindWord = show.kind === "tv" ? "The episode" : show.finale ? "The finale" : "The show";
  return item(
    s,
    rng,
    outlet,
    `${SHEET_NAME[outlet]}: ${promo.shortName} ${show.name}, ${stars}`,
    `${kindWord} gets ${stars} stars.${bestLine}${voice}`,
    show.kind === "tv" ? "tv" : "event",
    "results",
  );
}

export function fileShowReviews(s: GameSave, show: Show, report: ShowReport) {
  ensureCircuitHistory(s);
  const promo = s.promotions[show.promotionId];
  if (!promo) return;
  const yours = show.promotionId === s.companyId;
  let outlets: OutletId[] = [];
  if (show.kind === "event" || show.finale) outlets = ["apron", "wire", "mic"];
  else if (show.kind === "tv" && (yours || report.rating >= 68)) {
    outlets = [(["apron", "wire", "mic"] as const)[hash(show.id) % 3]!];
  } else if (yours && report.rating >= 78) outlets = ["apron"];
  if (!outlets.length) return;
  const rng = rngOf(s, s.day + show.name.length);
  const rows = outlets
    .map((outlet) => reviewOf(s, rng, outlet, show, report))
    .filter((row): row is NewsItem => Boolean(row));
  pushNews(s, rows);
}

export function fileYearEnd(s: GameSave, year: number) {
  ensureCircuitHistory(s);
  const rng = rngOf(s, year + 3);
  const rows = [awardPiece(s, rng, "canvas", year, false), awardPiece(s, rng, "apron", year, false)].filter(
    (row): row is NewsItem => Boolean(row),
  );
  pushNews(s, rows);
}

export function fileMidYear(s: GameSave) {
  ensureCircuitHistory(s);
  const rng = rngOf(s, s.year + 9);
  const rows = [awardPiece(s, rng, "canvas", s.year, true), awardPiece(s, rng, "apron", s.year, true)].filter(
    (row): row is NewsItem => Boolean(row),
  );
  pushNews(s, rows);
}

function announceBoot(s: GameSave) {
  if (!mark(s, "boot")) return;
  const rng = rngOf(s, 4);
  const year = s.year - 1;
  const rows: NewsItem[] = [];
  const canvas = awardPiece(s, rng, "canvas", year, false);
  const apron = awardPiece(s, rng, "apron", year, false);
  if (canvas) rows.push(canvas);
  if (apron) rows.push(apron);
  const tapes = freshTape(s).sort((a, b) => b.tape.rating - a.tape.rating);
  const older = tapes.filter((row) => row.tape.year <= s.year - 4);
  const lookback = older[0] ?? tapes[1] ?? tapes[0];
  if (lookback) {
    const retro = tapePiece(s, rng, lookback.tape, lookback.promo);
    if (retro) rows.push(retro);
  }
  const people = notables(s);
  if (people.length) {
    const loved = [...people].sort((a, b) => voteOf("wire", b) - voteOf("wire", a))[0]!;
    const cold = [...people].sort((a, b) => voteOf("wire", a) - voteOf("wire", b))[0]!;
    if (mark(s, "wire:boot") && loved.id !== cold.id) {
      rows.push(
        item(
          s,
          rng,
          "wire",
          "Locker Wire, opening the year",
          `They like ${loved.ringName}. They do not like ${cold.ringName}. ${opinionSentence("wire", s, loved)} ${opinionSentence("wire", s, cold)}`,
          "rumor",
          "rumor",
        ),
      );
    }
  }
  pushNews(s, rows);
}

const HISTORY_REV = 3;

export function ensureCircuitHistory(s: GameSave, opts?: { applyRecords?: boolean; announce?: boolean }) {
  for (const promo of Object.values(s.promotions ?? {})) {
    promo.founded = foundedYear(promo.id, s.year);
  }
  if (!s.press) s.press = { filed: [], recordsApplied: false };
  if (!Array.isArray(s.press.filed)) s.press.filed = [];
  if (!s.chronicle?.companies || s.press.historyRev !== HISTORY_REV) {
    const companies: Record<string, CompanyPast> = {};
    for (const promo of Object.values(s.promotions)) {
      companies[promo.id] = buildCompany(s, promo, rngOf(s, hash(promo.id)));
    }
    s.chronicle = { companies };
    s.press.historyRev = HISTORY_REV;
  }
  if (opts?.applyRecords && !s.press.recordsApplied) applyCareerRecords(s);
  if (opts?.announce !== false) announceBoot(s);
}

export function openSheets(s: GameSave) {
  announceBoot(s);
}

export function tickPress(s: GameSave, rng: () => number) {
  ensureCircuitHistory(s);
  if (s.month === 1 && s.day === 1) fileYearEnd(s, s.year - 1);
  if (s.month === 7 && s.day === 1) fileMidYear(s);
  const bit = tidbit(s, rng);
  if (bit) pushNews(s, [bit]);
}

export function sheetsOf(s: GameSave, n = 6) {
  return s.news.filter((row) => isSheet(row.source)).slice(0, n);
}
