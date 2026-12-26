import { noteAward } from "./biography";
import { fileYearEnd } from "./press";
import { uid } from "./rng";
import type {
  AwardKind,
  AwardRecord,
  Feud,
  GameSave,
  Show,
  ShowReport,
  YearBook,
  YearWorker,
} from "./types";

export const AWARD_LABEL: Record<AwardKind, string> = {
  wrestler: "Wrestler of the Year",
  womens: "Women's Wrestler of the Year",
  match: "Match of the Year",
  feud: "Program of the Year",
  improved: "Most Improved",
  rookie: "Rookie of the Year",
  mic: "Mic of the Year",
};

export const AWARD_KINDS: AwardKind[] = [
  "wrestler",
  "womens",
  "match",
  "feud",
  "improved",
  "rookie",
  "mic",
];

export function emptyYearBook(year: number): YearBook {
  return { year, matches: [], workers: {} };
}

export function hydrateYearBook(s: GameSave) {
  if (!s.yearBook || !s.yearBook.year) s.yearBook = emptyYearBook(s.year);
  if (!s.yearBook.matches) s.yearBook.matches = [];
  if (!s.yearBook.workers) s.yearBook.workers = {};
  if (!Array.isArray(s.awards)) s.awards = [];
  const promo = s.promotions[s.companyId];
  if (!promo) return;
  for (const id of promo.rosterIds) {
    const w = s.wrestlers[id];
    if (!w) continue;
    if (!s.yearBook.workers[id]) {
      s.yearBook.workers[id] = {
        wrestlerId: id,
        startPop: w.popularity,
        appearances: 0,
        wins: 0,
        losses: 0,
        bestMatch: 0,
      };
    }
  }
}

function rowOf(book: YearBook, id: string, startPop: number): YearWorker {
  if (!book.workers[id]) {
    book.workers[id] = {
      wrestlerId: id,
      startPop,
      appearances: 0,
      wins: 0,
      losses: 0,
      bestMatch: 0,
    };
  }
  return book.workers[id]!;
}

export function recordShowYear(s: GameSave, show: Show, report: ShowReport) {
  hydrateYearBook(s);
  if (s.yearBook.year !== s.year) {
    s.yearBook = emptyYearBook(s.year);
  }
  for (const seg of report.segments) {
    if (seg.kind !== "match") continue;
    for (const id of seg.workerIds) {
      const w = s.wrestlers[id];
      if (!w) continue;
      const row = rowOf(s.yearBook, id, w.popularity);
      row.appearances += 1;
      if (id === seg.winnerId) row.wins += 1;
      else row.losses += 1;
      if (seg.rating > row.bestMatch) row.bestMatch = seg.rating;
    }
    if (show.kind !== "tv" && show.kind !== "event") continue;
    s.yearBook.matches.push({
      showId: show.id,
      showName: show.name,
      promotionId: show.promotionId,
      name: seg.name,
      rating: seg.rating,
      workerIds: [...seg.workerIds],
      winnerId: seg.winnerId,
      week: s.week,
      month: show.month,
      year: show.year,
      kind: show.kind,
    });
    const mine = s.yearBook.matches.filter((m) => m.promotionId === show.promotionId);
    if (mine.length > 320) {
      const drop = [...mine].sort((a, b) => a.rating - b.rating)[0];
      const idx = drop ? s.yearBook.matches.indexOf(drop) : -1;
      if (idx >= 0) s.yearBook.matches.splice(idx, 1);
    }
  }
}

export function awardsYearOf(s: GameSave) {
  return s.month === 1 ? s.year - 1 : s.year;
}

export function canPresentAwards(s: GameSave) {
  return s.month === 12 || s.month === 1;
}

export function hasAwards(s: GameSave, promoId: string, year: number) {
  return (s.awards ?? []).some((a) => a.promotionId === promoId && a.year === year);
}

export function awardsOf(s: GameSave, promoId: string, year?: number) {
  const list = (s.awards ?? []).filter((a) => a.promotionId === promoId);
  if (year != null) return list.filter((a) => a.year === year);
  const years = [...new Set(list.map((a) => a.year))].sort((a, b) => b - a);
  return years[0] != null ? list.filter((a) => a.year === years[0]) : [];
}

export interface AwardNominee {
  id: string;
  label: string;
  note: string;
}

export interface AwardSlate {
  kind: AwardKind;
  nominees: AwardNominee[];
}

function rosterIds(s: GameSave, promoId: string) {
  return s.promotions[promoId]?.rosterIds ?? [];
}

export function slateFor(s: GameSave, promoId: string): AwardSlate[] {
  hydrateYearBook(s);
  const ids = rosterIds(s, promoId);
  const people = ids.map((id) => s.wrestlers[id]).filter(Boolean);
  const book = s.yearBook;
  const men = people.filter((w) => w.gender === "man");
  const women = people.filter((w) => w.gender === "woman");
  const score = (id: string) => {
    const w = s.wrestlers[id];
    const row = book.workers[id];
    if (!w) return 0;
    return w.popularity * 0.55 + (row?.bestMatch ?? 0) * 0.25 + (row?.wins ?? 0) * 2 + (row?.appearances ?? 0);
  };
  const top = (pool: typeof people, n: number) =>
    [...pool].sort((a, b) => score(b.id) - score(a.id)).slice(0, n);

  const matches = book.matches
    .filter((m) => m.promotionId === promoId && (m.kind === "tv" || m.kind === "event" || m.kind == null))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 5);

  const feuds = (s.feuds ?? [])
    .filter((f) => f.promotionId === promoId)
    .sort((a, b) => b.heat - a.heat)
    .slice(0, 5);

  const improved = [...people]
    .map((w) => {
      const row = book.workers[w.id];
      const gain = w.popularity - (row?.startPop ?? w.popularity);
      return { w, gain };
    })
    .filter((x) => x.gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 5);

  const rookies = [...people]
    .filter((w) => w.experience <= 10 || w.age <= 24)
    .sort((a, b) => score(b.id) - score(a.id))
    .slice(0, 5);

  const mics = [...people]
    .sort((a, b) => {
      const ao = (a.catchphrase?.over ?? 0) + a.stats.charisma;
      const bo = (b.catchphrase?.over ?? 0) + b.stats.charisma;
      return bo - ao;
    })
    .slice(0, 5);

  const feudLabel = (f: Feud) => f.name;

  return [
    {
      kind: "wrestler",
      nominees: top(men.length ? men : people, 5).map((w) => ({
        id: w.id,
        label: w.ringName,
        note: `Pop ${w.popularity} · ${book.workers[w.id]?.wins ?? 0} wins on the year`,
      })),
    },
    {
      kind: "womens",
      nominees: top(women, 5).map((w) => ({
        id: w.id,
        label: w.ringName,
        note: `Pop ${w.popularity} · ${book.workers[w.id]?.wins ?? 0} wins on the year`,
      })),
    },
    {
      kind: "match",
      nominees: matches.map((m) => ({
        id: m.showId + ":" + m.name,
        label: `${m.name} (${m.rating})`,
        note: `${m.showName} · ${m.rating}`,
      })),
    },
    {
      kind: "feud",
      nominees: feuds.map((f) => ({
        id: f.id,
        label: feudLabel(f),
        note: `Heat ${f.heat}${f.ended ? " · closed" : ""}`,
      })),
    },
    {
      kind: "improved",
      nominees: improved.map((x) => ({
        id: x.w.id,
        label: x.w.ringName,
        note: `+${x.gain} pop on the year`,
      })),
    },
    {
      kind: "rookie",
      nominees: rookies.map((w) => ({
        id: w.id,
        label: w.ringName,
        note: `${w.experience} years in · pop ${w.popularity}`,
      })),
    },
    {
      kind: "mic",
      nominees: mics.map((w) => ({
        id: w.id,
        label: w.ringName,
        note: w.catchphrase
          ? `"${w.catchphrase.text}" · over ${w.catchphrase.over}`
          : `Charisma ${w.stats.charisma}`,
      })),
    },
  ];
}

function writeAward(
  s: GameSave,
  rng: () => number,
  promoId: string,
  year: number,
  kind: AwardKind,
  nominee: AwardNominee | undefined,
): AwardRecord {
  const rec: AwardRecord = {
    id: uid("award", rng),
    year,
    promotionId: promoId,
    kind,
    winnerId: nominee && !nominee.id.includes(":") && s.wrestlers[nominee.id] ? nominee.id : null,
    label: AWARD_LABEL[kind],
    note: nominee ? `${nominee.label}. ${nominee.note}` : "No nominee. The room skipped it.",
    matchName: kind === "match" ? nominee?.label : undefined,
  };
  s.awards.unshift(rec);
  if (rec.winnerId) {
    const w = s.wrestlers[rec.winnerId];
    const promo = s.promotions[promoId];
    if (w) noteAward(s, w, `${year} ${promo?.shortName ?? ""} ${AWARD_LABEL[kind]}`.replace(/\s+/g, " ").trim());
  }
  return rec;
}

export function presentAwards(
  s: GameSave,
  promoId: string,
  rng: () => number,
  picks?: Partial<Record<AwardKind, string>>,
) {
  const year = awardsYearOf(s);
  if (hasAwards(s, promoId, year)) return false;
  const promo = s.promotions[promoId];
  if (!promo) return false;
  const slate = slateFor(s, promoId);
  const made: AwardRecord[] = [];
  for (const row of slate) {
    const pickId = picks?.[row.kind];
    const nominee = (pickId ? row.nominees.find((n) => n.id === pickId) : null) ?? row.nominees[0];
    if (row.kind === "womens" && !row.nominees.length) continue;
    made.push(writeAward(s, rng, promoId, year, row.kind, nominee));
  }
  const head = made.find((a) => a.kind === "wrestler");
  const winner = head?.winnerId ? s.wrestlers[head.winnerId] : null;
  s.news.unshift({
    id: uid("awards", rng),
    week: s.week,
    year: s.year,
    headline: `${promo.shortName} year-end awards${winner ? `: ${winner.ringName}` : ""}`,
    body:
      made
        .map((a) => `${a.label}: ${a.note}`)
        .join(" ")
        .slice(0, 520) || `${promo.name} presented the year.`,
    kind: "awards",
    source: promo.shortName,
    desk: "awards",
  });
  s.awards = s.awards.slice(0, 120);
  s.news = s.news.slice(0, 60);
  return true;
}

export function autoPresentCircuit(s: GameSave, rng: () => number, year: number) {
  for (const promo of Object.values(s.promotions)) {
    if (promo.size === "school") continue;
    if (hasAwards(s, promo.id, year)) continue;
    presentAwardsForYear(s, promo.id, year, rng);
  }
}

function presentAwardsForYear(s: GameSave, promoId: string, year: number, rng: () => number) {
  const prevMonth = s.month;
  const prevYear = s.year;
  // awardsYearOf uses month===1 ? year-1 : year. Force the requested year.
  s.month = 12;
  s.year = year;
  presentAwards(s, promoId, rng);
  s.month = prevMonth;
  s.year = prevYear;
}

export function seedOpeningAwards(s: GameSave, rng: () => number) {
  if ((s.awards ?? []).length) return;
  const year = s.year - 1;
  for (const promo of Object.values(s.promotions)) {
    if (promo.id === s.companyId) continue;
    if (promo.size === "school") continue;
    presentAwardsForYear(s, promo.id, year, rng);
  }
}

export function onNewYear(s: GameSave, rng: () => number) {
  const closed = s.year - 1;
  fileYearEnd(s, closed);
  autoPresentCircuit(s, rng, closed);
  s.yearBook = emptyYearBook(s.year);
}
