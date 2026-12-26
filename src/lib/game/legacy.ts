import { clamp, uid } from "./rng";
import type { Feud, GameSave, HistoryEvent, LegendMark, LegacyBook, RivalMemory, Show, ShowReport, Wrestler } from "./types";

const LEGEND_CAP = 16;
const RIVAL_CAP = 24;
const EVENT_SEED_CAP = 16;
const EVENT_CAP = 18;
const LEGACY_PASS = 5;

function order(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function legacyView(s: GameSave): LegacyBook {
  if (s.legacy?.seeded && s.legacy.pass === LEGACY_PASS) return s.legacy;
  return buildLegacy(s);
}

export function ensureLegacy(s: GameSave) {
  if (s.legacy?.seeded && s.legacy.pass === LEGACY_PASS) return s.legacy;
  const previous = s.legacy?.seeded ? s.legacy : null;
  const next = buildLegacy(s);
  if (previous) {
    for (const mark of previous.legends) {
      const hit = next.legends.find((row) => row.promotionId === mark.promotionId && row.wrestlerId === mark.wrestlerId);
      if (hit) {
        hit.score = Math.max(hit.score, mark.score);
        hit.peak = Math.max(hit.peak, mark.peak);
        if (mark.lastYear > hit.lastYear) {
          hit.lastYear = mark.lastYear;
          hit.note = mark.note;
        }
      } else if (mark.score >= 55) next.legends.push(mark);
    }
    for (const mem of previous.rivals) {
      const hit = next.rivals.find((row) => row.promotionId === mem.promotionId && row.a === mem.a && row.b === mem.b);
      if (hit) {
        hit.heat = Math.max(hit.heat, mem.heat);
        hit.best = Math.max(hit.best, mem.best);
        hit.matches = Math.max(hit.matches, mem.matches);
        if (mem.unfinished) hit.unfinished = true;
        if (mem.blowoff) {
          hit.blowoff = true;
          hit.unfinished = false;
        }
      } else next.rivals.push(mem);
    }
    const live = (previous.events ?? []).filter((ev) => !ev.id.startsWith("past-"));
    const ids = new Set((next.events ?? []).map((ev) => ev.id));
    next.events = [...(next.events ?? [])];
    for (const ev of live) {
      if (!ids.has(ev.id)) next.events.push(ev);
    }
    next.opened = previous.opened ?? s.year;
  }
  trimEvents(next);
  s.legacy = next;
  return s.legacy;
}

function rosterOf(s: GameSave, promoId: string) {
  const promo = s.promotions[promoId];
  if (!promo) return [];
  return promo.rosterIds
    .map((id) => s.wrestlers[id])
    .filter((w): w is Wrestler => Boolean(w) && !w.dead && !w.prospect && !w.celebrity);
}

function findByName(s: GameSave, name: string) {
  return Object.values(s.wrestlers).find((w) => w.ringName === name && !w.dead && !w.prospect && !w.celebrity);
}

function monthFrom(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (Math.abs(h) % 12) + 1;
}

function capEvents(rows: HistoryEvent[], _year: number, cap: number) {
  const byYear = (a: HistoryEvent, b: HistoryEvent) => b.year - a.year || b.month - a.month;
  if (rows.length <= cap) return [...rows].sort(byYear);
  const buckets = new Map<number, HistoryEvent[]>();
  for (const ev of rows) {
    const decade = Math.floor(ev.year / 10) * 10;
    const list = buckets.get(decade) ?? [];
    list.push(ev);
    buckets.set(decade, list);
  }
  const kept: HistoryEvent[] = [];
  const decades = [...buckets.keys()].sort((a, b) => a - b);
  for (const decade of decades) {
    const list = buckets.get(decade)!;
    list.sort((a, b) => a.year - b.year || b.heat - a.heat);
    const pick = list[0];
    if (pick) kept.push(pick);
  }
  if (kept.length > cap) {
    const head = kept[0]!;
    const tail = kept.slice(-(cap - 1)).filter((ev) => ev !== head);
    return [head, ...tail].sort(byYear);
  }
  const rest = rows.filter((ev) => !kept.includes(ev)).sort((a, b) => b.heat - a.heat || a.year - b.year);
  for (const ev of rest) {
    if (kept.length >= cap) break;
    kept.push(ev);
  }
  return kept.sort(byYear);
}

function seedEvents(s: GameSave, promoId: string): HistoryEvent[] {
  const past = s.chronicle?.companies?.[promoId];
  const rows: HistoryEvent[] = [];
  (past?.lines ?? []).forEach((line, i) => {
    const names = line.headline
      .split(" / ")
      .map((n) => n.trim())
      .filter(Boolean);
    rows.push({
      id: `past-${promoId}-line-${i}`,
      promotionId: promoId,
      year: line.year,
      month: monthFrom(`${promoId}|${line.headline}|${line.year}`),
      kind: "program",
      title: line.headline,
      body: line.body,
      heat: 60,
      names,
    });
  });
  const tapes = past?.tapes ?? [];
  const oldestTape = [...tapes].sort((a, b) => a.year - b.year || a.month - b.month)[0];
  for (const tape of tapes) {
    const oldest = oldestTape?.id === tape.id;
    if (tape.rating < 70 && !oldest && tape.year > s.year - 8) continue;
    let heat = clamp(tape.rating - 10, 36, 90);
    if (oldest && tape.year < s.year) heat = Math.max(heat, 56);
    rows.push({
      id: `past-${promoId}-${tape.id}`,
      promotionId: promoId,
      year: tape.year,
      month: tape.month,
      kind: "show",
      title: tape.name,
      body: tape.blurb,
      heat,
      names: tape.workers.slice(0, 4),
    });
  }
  const closed = (past?.reigns ?? []).filter((row) => row.toYear != null);
  const byTitle = new Map<string, typeof closed>();
  for (const row of closed) {
    const list = byTitle.get(row.titleId) ?? [];
    list.push(row);
    byTitle.set(row.titleId, list);
  }
  for (const [titleId, list] of byTitle) {
    const sorted = [...list].sort((a, b) => a.fromYear - b.fromYear);
    const picks = [];
    if (sorted[0]) picks.push(sorted[0]);
    for (const mark of [0.25, 0.5, 0.75, 1]) {
      const row = sorted[Math.min(sorted.length - 1, Math.round((sorted.length - 1) * mark))];
      if (row && !picks.includes(row)) picks.push(row);
    }
    for (const row of picks) {
      if (row.toYear == null) continue;
      const year = row.toYear < s.year ? row.toYear : row.fromYear;
      if (year >= s.year) continue;
      rows.push({
        id: `past-${promoId}-reign-${titleId}-${row.fromYear}`,
        promotionId: promoId,
        year,
        month: monthFrom(`${titleId}|${row.holder}|${row.fromYear}`),
        kind: "title",
        title: `${row.holder} — ${row.titleName}`,
        body: `${row.holder} held the ${row.titleName}, ${row.fromYear}–${row.toYear}.`,
        heat: 62,
        names: [row.holder],
      });
    }
  }
  return capEvents(rows, s.year, EVENT_SEED_CAP);
}

function trimEvents(book: LegacyBook) {
  const opened = book.opened ?? 9999;
  const grouped = new Map<string, HistoryEvent[]>();
  for (const ev of book.events ?? []) {
    const list = grouped.get(ev.promotionId) ?? [];
    list.push(ev);
    grouped.set(ev.promotionId, list);
  }
  const next: HistoryEvent[] = [];
  for (const list of grouped.values()) {
    if (list.length <= EVENT_CAP) {
      next.push(...list);
      continue;
    }
    const early = [...list].filter((ev) => ev.year < opened).sort((a, b) => a.year - b.year || a.month - b.month)[0];
    const live = list
      .filter((ev) => !ev.id.startsWith("past-") && ev !== early)
      .sort((a, b) => b.year - a.year || b.month - a.month || b.heat - a.heat);
    const rest = list
      .filter((ev) => ev.id.startsWith("past-") && ev !== early)
      .sort((a, b) => b.heat - a.heat || b.year - a.year);
    const kept: HistoryEvent[] = [];
    const push = (ev: HistoryEvent | undefined) => {
      if (!ev || kept.includes(ev) || kept.length >= EVENT_CAP) return;
      kept.push(ev);
    };
    push(early);
    for (const ev of live) push(ev);
    for (const ev of rest) push(ev);
    next.push(...kept);
  }
  book.events = next;
}

function fileEvent(book: LegacyBook, ev: HistoryEvent) {
  if (!book.events) book.events = [];
  book.events.unshift(ev);
}

function buildLegacy(s: GameSave): LegacyBook {
  const legends: LegendMark[] = [];
  const rivals: RivalMemory[] = [];
  const events: HistoryEvent[] = [];
  for (const promo of Object.values(s.promotions ?? {})) {
    events.push(...seedEvents(s, promo.id));
    const past = s.chronicle?.companies?.[promo.id];
    const roster = rosterOf(s, promo.id);
    const reigns = new Map<string, { n: number; title: string }>();
    for (const row of past?.reigns ?? []) {
      if (!row.holderId || !s.wrestlers[row.holderId]) continue;
      const cur = reigns.get(row.holderId) ?? { n: 0, title: row.titleName };
      cur.n += 1;
      reigns.set(row.holderId, cur);
    }
    const tapes = new Map<string, number>();
    for (const tape of past?.tapes ?? []) {
      if (tape.rating < 72) continue;
      for (const name of tape.workers) {
        const w = roster.find((row) => row.ringName === name) ?? findByName(s, name);
        if (!w) continue;
        tapes.set(w.id, (tapes.get(w.id) ?? 0) + (tape.rating >= 86 ? 2 : 1));
      }
    }
    const scores = new Map<string, number>();
    for (const [id, row] of reigns) scores.set(id, 40 + row.n * 8);
    for (const [id, hits] of tapes) scores.set(id, (scores.get(id) ?? 0) + hits * 12);
    const rankedRoster = [...roster].sort((a, b) => b.popularity - a.popularity);
    for (const w of rankedRoster) {
      const years = Math.max(0, w.age - 22);
      let n = scores.get(w.id) ?? 0;
      if (w.popularity >= 52) n += 18 + Math.round((w.popularity - 52) * 0.45);
      if (years >= 8 && w.popularity >= 46) n += 8;
      if (n > 0) scores.set(w.id, n);
    }
    if (![...scores.values()].some((n) => n >= 48) && rankedRoster[0] && rankedRoster[0].popularity >= 46) {
      scores.set(rankedRoster[0].id, 52);
    }
    const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    for (const [id, raw] of ranked) {
      const w = s.wrestlers[id];
      if (!w) continue;
      const score = clamp(Math.round(raw), 20, 90);
      if (score < 48) continue;
      const reign = reigns.get(id);
      const champ = Object.values(s.titles).find((t) => t.promotionId === promo.id && t.holderId === id);
      const note = champ ? `Held the ${champ.name}.` : reign ? `Held the ${reign.title}.` : tapes.get(id) ? "Main event on the old tapes." : "Name in the building.";
      legends.push({
        wrestlerId: id,
        promotionId: promo.id,
        score,
        peak: score,
        sinceYear: Math.max(promo.founded ?? s.year - 8, s.year - Math.min(18, Math.max(2, w.age - 23))),
        lastYear: s.year,
        note,
      });
    }
    const faces = roster.filter((w) => w.alignment === "face").sort((a, b) => b.popularity - a.popularity);
    const heels = roster.filter((w) => w.alignment === "heel").sort((a, b) => b.popularity - a.popularity);
    const face = faces[0] ?? rankedRoster[0];
    const heel = heels.find((w) => w.id !== face?.id) ?? rankedRoster.find((w) => w.id !== face?.id);
    if (face && heel && face.id !== heel.id && face.popularity >= 36 && heel.popularity >= 36) {
      const [a, b] = order(face.id, heel.id);
      const heat = clamp(Math.round((face.popularity + heel.popularity) / 2 - 6), 44, 76);
      rivals.push({
        id: `mem-${promo.id}-${a}-${b}`,
        promotionId: promo.id,
        a,
        b,
        heat,
        matches: 6,
        best: clamp(heat + 6, 52, 90),
        blowoff: false,
        unfinished: true,
        year: s.year - 1,
        week: 1,
        name: `${face.ringName} / ${heel.ringName}`,
      });
    }
    const hot = [...(past?.tapes ?? [])].sort((a, b) => b.rating - a.rating)[0];
    if (hot && hot.rating >= 82 && hot.workers.length >= 2) {
      const left = findByName(s, hot.workers[0] ?? "");
      const right = findByName(s, hot.workers[1] ?? "");
      if (left && right && left.id !== right.id) {
        const [a, b] = order(left.id, right.id);
        if (!rivals.some((row) => row.promotionId === promo.id && row.a === a && row.b === b)) {
          rivals.push({
            id: `mem-${promo.id}-${a}-${b}`,
            promotionId: promo.id,
            a,
            b,
            heat: clamp(hot.rating - 8, 52, 84),
            matches: 4,
            best: hot.rating,
            blowoff: true,
            unfinished: false,
            year: hot.year,
            week: 1,
            name: `${left.ringName} / ${right.ringName}`,
          });
        }
      }
    }
  }
  return { legends, rivals, events, seeded: true, pass: LEGACY_PASS, opened: s.year };
}

export function legendAt(s: GameSave, promotionId: string, wrestlerId: string) {
  return legacyView(s).legends.find((row) => row.promotionId === promotionId && row.wrestlerId === wrestlerId) ?? null;
}

export function memoryOf(s: GameSave, promotionId: string, left: string, right: string) {
  const [a, b] = order(left, right);
  return legacyView(s).rivals.find((row) => row.promotionId === promotionId && row.a === a && row.b === b) ?? null;
}

function openProgram(s: GameSave, promotionId: string, left: string, right: string) {
  for (const feud of s.feuds ?? []) {
    if (feud.ended || feud.promotionId !== promotionId) continue;
    const ma = feud.members.find((m) => m.wrestlerId === left);
    const mb = feud.members.find((m) => m.wrestlerId === right);
    if (ma && mb && ma.side !== mb.side) return true;
  }
  return false;
}

export function legacyGate(s: GameSave, show: Show) {
  const ids = [...new Set(show.segments.flatMap((seg) => seg.workerIds.filter(Boolean)))];
  let mult = 1;
  let best = 0;
  for (const id of ids) {
    const mark = legendAt(s, show.promotionId, id);
    if (mark && mark.score > best) best = mark.score;
  }
  if (best >= 72) mult += 0.1;
  else if (best >= 52) mult += 0.05;
  for (const seg of show.segments) {
    if (seg.kind !== "match") continue;
    const people = seg.workerIds.filter(Boolean);
    if (people.length < 2) continue;
    const pair = pairIds(people, seg.winnerId);
    if (!pair) continue;
    const mem = memoryOf(s, show.promotionId, pair[0], pair[1]);
    if (mem && mem.heat >= 55 && mem.unfinished && !openProgram(s, show.promotionId, pair[0], pair[1])) {
      mult += 0.06;
      break;
    }
  }
  const ann = anniversary(s, show.promotionId, show.month);
  if (ann) mult += ann.heat >= 75 ? 0.06 : 0.04;
  return clamp(mult, 1, 1.16);
}

function anniversary(s: GameSave, promotionId: string, month: number) {
  const book = legacyView(s);
  let best: HistoryEvent | null = null;
  for (const ev of book.events ?? []) {
    if (ev.promotionId !== promotionId || ev.month !== month || ev.year >= s.year || ev.heat < 55) continue;
    if (!best || ev.heat > best.heat) best = ev;
  }
  return best;
}

function pairIds(ids: string[], winnerId: string | null): [string, string] | null {
  const clean = ids.filter(Boolean);
  if (clean.length < 2) return null;
  if (clean.length >= 4) {
    const left = clean.slice(0, 2);
    const right = clean.slice(2, 4);
    const a = winnerId && left.includes(winnerId) ? winnerId : left[0]!;
    const b = winnerId && right.includes(winnerId) ? winnerId : right[0]!;
    if (a === b) return order(left[0]!, right[0]!);
    return order(a, b);
  }
  if (winnerId && clean.includes(winnerId)) {
    const foe = clean.find((id) => id !== winnerId);
    if (!foe) return null;
    return order(winnerId, foe);
  }
  return order(clean[0]!, clean[1]!);
}

export function legacyMatchBoost(
  s: GameSave,
  promotionId: string,
  people: Wrestler[],
  minutes: number,
  kind: string,
  match: boolean,
): { delta: number; crowd: number; notes: string[] } {
  const notes: string[] = [];
  let delta = 0;
  let crowd = 0;
  const ids = people.map((w) => w.id);
  const pair = ids.length >= 2 ? pairIds(ids, null) : null;
  if (pair && !openProgram(s, promotionId, pair[0], pair[1])) {
    const mem = memoryOf(s, promotionId, pair[0], pair[1]);
    if (mem && mem.heat >= 40) {
      const bump = mem.unfinished ? (mem.heat >= 70 ? 4 : 3) : mem.heat >= 72 ? 2 : 1;
      delta += kind === "house" ? Math.min(2, bump) : bump;
      crowd += mem.unfinished ? 12 : 7;
      const left = s.wrestlers[pair[0]]?.ringName ?? "One";
      const right = s.wrestlers[pair[1]]?.ringName ?? "the other";
      notes.push(
        mem.unfinished
          ? `${left} and ${right}. They never got the finish. The building is up.`
          : mem.blowoff
            ? `${left} and ${right}. The blowoff already happened. Some of them stood up.`
            : `${left} and ${right}. The building knows this one.`,
      );
    }
  }
  let top: { w: Wrestler; score: number } | null = null;
  for (const w of people) {
    const mark = legendAt(s, promotionId, w.id);
    if (!mark || mark.score < 52) continue;
    if (!top || mark.score > top.score) top = { w, score: mark.score };
  }
  if (top) {
    delta += top.score >= 72 ? 2 : 1;
    crowd += top.score >= 72 ? 8 : 5;
    if (match && kind !== "house" && minutes > 0 && minutes <= 5 && top.score >= 68) {
      delta -= 1;
      notes.push(`${top.w.ringName} got ${minutes} minutes. The building wanted more.`);
    } else {
      notes.push(`${top.w.ringName} is a name here.`);
    }
  }
  const book = legacyView(s);
  for (const w of people) {
    let hit: HistoryEvent | null = null;
    for (const ev of book.events ?? []) {
      if (ev.promotionId !== promotionId || ev.year >= s.year || ev.heat < 60) continue;
      if (!ev.names.includes(w.ringName)) continue;
      if (!hit || ev.heat > hit.heat) hit = ev;
    }
    if (!hit) continue;
    crowd += 4;
    notes.push(`${hit.year}. ${hit.title}.`);
    break;
  }
  return { delta: clamp(delta, -2, 5), crowd, notes };
}

export function legacyPreviewLine(s: GameSave, show: Show) {
  const bits: string[] = [];
  const ann = anniversary(s, show.promotionId, show.month);
  if (ann) bits.push(`${ann.year}. ${ann.title}. The building still brings it up.`);
  const seen = new Set<string>();
  for (const seg of show.segments) {
    const people = seg.workerIds.map((id) => s.wrestlers[id]).filter((w): w is Wrestler => Boolean(w));
    if (people.length < 1) continue;
    const boost = legacyMatchBoost(s, show.promotionId, people, seg.minutes, seg.kind === "match" ? show.kind : "angle", seg.kind === "match");
    for (const line of boost.notes) {
      if (seen.has(line)) continue;
      seen.add(line);
      bits.push(line);
      if (bits.length >= 2) return bits.join(" ");
    }
  }
  return bits.join(" ");
}

type Beat = {
  workerIds: string[];
  winnerId: string | null;
  rating: number;
  minutes: number;
  kind: string;
  titleId: string | null;
  matchAim?: string;
};

export function legacyShowImpact(s: GameSave, show: Show, segments: Beat[]) {
  const lines: string[] = [];
  let pop = 0;
  let jobbed = false;
  let returned = false;
  for (const row of segments) {
    if (row.kind !== "match" || !row.winnerId) continue;
    const winner = s.wrestlers[row.winnerId];
    if (!winner) continue;
    const ids = row.workerIds.filter(Boolean);
    const winIdx = ids.indexOf(row.winnerId);
    const winning = new Set<string>();
    if (row.winnerId) winning.add(row.winnerId);
    if (ids.length >= 4 && winIdx >= 0) {
      const mateIdx = winIdx < 2 ? 1 - winIdx : winIdx === 2 ? 3 : 2;
      if (ids[mateIdx]) winning.add(ids[mateIdx]);
    }
    for (const id of ids) {
      if (!id || winning.has(id)) continue;
      const loser = s.wrestlers[id];
      const mark = legendAt(s, show.promotionId, id);
      if (!loser || !mark || mark.score < 68 || jobbed) continue;
      const squash = row.matchAim === "squash";
      if (!squash && winner.popularity + 16 >= loser.popularity) continue;
      jobbed = true;
      pop -= 1;
      lines.push(`${loser.ringName} is a name here. ${winner.ringName} went over. The building sat down.`);
    }
    const back = legendAt(s, show.promotionId, winner.id);
    if (
      !returned &&
      back &&
      back.score >= 64 &&
      winner.contract.promotionId &&
      winner.contract.promotionId !== show.promotionId
    ) {
      returned = true;
      pop += 1;
      lines.push(`${winner.ringName} is back. The building knew the name.`);
    }
  }
  return { pop: clamp(pop, -1, 1), lines };
}

function touchLegend(book: LegacyBook, s: GameSave, promotionId: string, wrestlerId: string, delta: number, note?: string) {
  let row = book.legends.find((mark) => mark.promotionId === promotionId && mark.wrestlerId === wrestlerId);
  if (!row) {
    if (delta < 8) return;
    const w = s.wrestlers[wrestlerId];
    if (!w || w.celebrity || w.prospect) return;
    row = {
      wrestlerId,
      promotionId,
      score: 52,
      peak: 52,
      sinceYear: s.year,
      lastYear: s.year,
      note: note ?? "Name in the building.",
    };
    book.legends.push(row);
    delta -= 8;
  }
  row.score = clamp(row.score + delta, 12, 96);
  row.peak = Math.max(row.peak, row.score);
  row.lastYear = s.year;
  if (note) row.note = note;
  const grouped = new Map<string, LegendMark[]>();
  for (const mark of book.legends) {
    if (mark.score < 36) continue;
    const list = grouped.get(mark.promotionId) ?? [];
    list.push(mark);
    grouped.set(mark.promotionId, list);
  }
  book.legends = [];
  for (const list of grouped.values()) {
    list.sort((a, b) => b.score - a.score);
    book.legends.push(...list.slice(0, LEGEND_CAP));
  }
}

function upsertMemory(
  book: LegacyBook,
  s: GameSave,
  rng: () => number,
  promotionId: string,
  left: string,
  right: string,
  patch: Partial<Pick<RivalMemory, "heat" | "matches" | "best" | "blowoff" | "unfinished" | "name">> & { heat: number },
) {
  const [a, b] = order(left, right);
  let row = book.rivals.find((mem) => mem.promotionId === promotionId && mem.a === a && mem.b === b);
  if (!row) {
    const an = s.wrestlers[a]?.ringName ?? "One";
    const bn = s.wrestlers[b]?.ringName ?? "the other";
    row = {
      id: uid("mem", rng),
      promotionId,
      a,
      b,
      heat: patch.heat,
      matches: patch.matches ?? 1,
      best: patch.best ?? patch.heat,
      blowoff: patch.blowoff ?? false,
      unfinished: patch.unfinished ?? false,
      year: s.year,
      week: s.week,
      name: patch.name ?? `${an} / ${bn}`,
    };
    book.rivals.unshift(row);
  } else {
    row.heat = clamp(Math.max(row.heat, patch.heat), 8, 96);
    row.matches = Math.max(row.matches, patch.matches ?? row.matches);
    row.best = Math.max(row.best, patch.best ?? patch.heat);
    if (patch.blowoff) {
      row.blowoff = true;
      row.unfinished = false;
    } else if (patch.unfinished) row.unfinished = true;
    if (patch.name) row.name = patch.name;
    row.year = s.year;
    row.week = s.week;
  }
  const grouped = new Map<string, RivalMemory[]>();
  for (const mem of book.rivals) {
    if (mem.heat < 18 && !mem.unfinished) continue;
    const list = grouped.get(mem.promotionId) ?? [];
    list.push(mem);
    grouped.set(mem.promotionId, list);
  }
  book.rivals = [];
  for (const list of grouped.values()) {
    list.sort((a, b) => b.heat - a.heat);
    book.rivals.push(...list.slice(0, RIVAL_CAP));
  }
}

export function rememberFeud(s: GameSave, feud: Feud, rng: () => number) {
  if (feud.advances < 2 || feud.heat < 36) return;
  const book = ensureLegacy(s);
  const a = [...feud.members].filter((m) => m.side === "a" && m.role === "major").sort((x, y) => y.segments - x.segments)[0];
  const b = [...feud.members].filter((m) => m.side === "b" && m.role === "major").sort((x, y) => y.segments - x.segments)[0];
  if (!a || !b) return;
  const blowoff = feud.heat >= 58;
  upsertMemory(book, s, rng, feud.promotionId, a.wrestlerId, b.wrestlerId, {
    heat: feud.heat,
    matches: feud.advances,
    best: feud.heat,
    blowoff,
    unfinished: !blowoff,
    name: feud.name,
  });
}

export function commitLegacy(s: GameSave, show: Show, report: ShowReport, rng: () => number) {
  const book = ensureLegacy(s);
  let news: string | null = null;
  for (const row of report.segments) {
    if (row.kind !== "match") continue;
    const ids = row.workerIds.filter(Boolean);
    for (const id of ids) {
      const mark = book.legends.find((item) => item.promotionId === show.promotionId && item.wrestlerId === id);
      if (mark) mark.lastYear = s.year;
      if (row.rating >= 88) {
        const worker = s.wrestlers[id];
        if (worker && worker.popularity >= 68) touchLegend(book, s, show.promotionId, id, 8, "Main event.");
        else touchLegend(book, s, show.promotionId, id, 2);
      } else if (row.rating >= 80) touchLegend(book, s, show.promotionId, id, 2);
    }
    const pair = pairIds(ids, row.winnerId);
    if (pair && row.rating >= 74) {
      const prev = memoryOf(s, show.promotionId, pair[0], pair[1]);
      upsertMemory(book, s, rng, show.promotionId, pair[0], pair[1], {
        heat: clamp(row.rating - 6, 40, 92),
        matches: (prev?.matches ?? 0) + 1,
        best: row.rating,
        name: prev?.name,
      });
      if (row.rating >= 86) {
        const left = s.wrestlers[pair[0]]?.ringName ?? "One";
        const right = s.wrestlers[pair[1]]?.ringName ?? "the other";
        fileEvent(book, {
          id: uid("evt", rng),
          promotionId: show.promotionId,
          year: show.year,
          month: show.month,
          kind: "show",
          title: show.name,
          body: `${left} and ${right}. ${row.rating}.`,
          heat: clamp(row.rating - 8, 60, 92),
          names: [left, right],
        });
        if (!news) news = `${left} and ${right} on ${show.name}. ${row.rating}. The building will remember it.`;
      }
    }
    if (!row.winnerId) continue;
    const winner = s.wrestlers[row.winnerId];
    if (row.titleId && winner) {
      const title = s.titles[row.titleId];
      const holders = [title?.holderId, title?.partnerId].filter((id): id is string => Boolean(id));
      const champIn = holders.length > 0 && holders.every((id) => ids.includes(id));
      if (title && champIn && !holders.includes(winner.id)) {
        touchLegend(book, s, show.promotionId, winner.id, 8, `Won the ${title.name}.`);
        fileEvent(book, {
          id: uid("evt", rng),
          promotionId: show.promotionId,
          year: show.year,
          month: show.month,
          kind: "title",
          title: `${winner.ringName} — ${title.name}`,
          body: `${winner.ringName} won the ${title.name}.`,
          heat: 72,
          names: [winner.ringName],
        });
      }
    }
    for (const id of ids) {
      if (id === row.winnerId) continue;
      const mark = book.legends.find((item) => item.promotionId === show.promotionId && item.wrestlerId === id);
      const loser = s.wrestlers[id];
      if (!mark || !loser || !winner || mark.score < 68) continue;
      const squash = row.matchAim === "squash";
      if (!squash && winner.popularity + 16 >= loser.popularity) continue;
      mark.score = clamp(mark.score - 6, 18, 96);
      loser.morale = clamp(loser.morale - 8, 8, 100);
      if (!news) news = `${loser.ringName} is a name in ${s.promotions[show.promotionId]?.shortName ?? "the company"}. ${winner.ringName} went over. The building sat down.`;
    }
    if (winner && winner.contract.promotionId && winner.contract.promotionId !== show.promotionId) {
      const back = book.legends.find((item) => item.promotionId === show.promotionId && item.wrestlerId === winner.id);
      if (back && back.score >= 64) {
        back.score = clamp(back.score + 2, 12, 96);
        back.lastYear = s.year;
        winner.popularity = clamp(winner.popularity + 2, 1, 99);
        if (!news) news = `${winner.ringName} is back at ${s.promotions[show.promotionId]?.shortName ?? "the company"}. The building knew the name.`;
      }
    }
  }
  if (news && show.promotionId === s.companyId) {
    s.news.unshift({
      id: uid("legacy", rng),
      week: s.week,
      year: s.year,
      headline: news.split(". ")[0] ?? news,
      body: news,
      kind: "rumor",
      source: "The Circuit",
      desk: "results",
    });
  }
  trimEvents(book);
}

export function tickLegacy(s: GameSave) {
  const book = s.legacy;
  if (!book?.seeded) return;
  if (s.day !== 1) return;
  for (const mem of book.rivals) {
    const floor = mem.unfinished && mem.heat >= 48 ? 36 : mem.best >= 86 ? 28 : 14;
    mem.heat = Math.max(floor, mem.heat - 1);
  }
  if (s.month === 1) {
    for (const mark of book.legends) {
      if (mark.lastYear >= s.year - 1) continue;
      const floor = mark.peak >= 80 ? 44 : 22;
      mark.score = Math.max(floor, mark.score - 2);
    }
    const opened = book.opened ?? s.year;
    for (const ev of book.events ?? []) {
      const floor = ev.year < opened ? 32 : 18;
      ev.heat = Math.max(floor, ev.heat - 1);
    }
    book.events = (book.events ?? []).filter((ev) => ev.year < opened || ev.heat >= 16);
  }
  book.rivals = book.rivals.filter((mem) => mem.heat >= 16 || mem.unfinished);
  book.legends = book.legends.filter((mark) => mark.score >= 30);
}

export function legendFact(s: GameSave, wrestlerId: string) {
  const book = legacyView(s);
  const mark = book.legends
    .filter((row) => row.wrestlerId === wrestlerId && row.score >= 48)
    .sort((a, b) => b.score - a.score)[0];
  if (mark) {
    const promo = s.promotions[mark.promotionId];
    return `${promo?.shortName ?? "The company"}. ${mark.note} ${mark.score}.`;
  }
  const you = s.wrestlers[wrestlerId];
  const opened = book.opened ?? s.year;
  const ev = (book.events ?? [])
    .filter((row) => you && row.year < opened && row.names.includes(you.ringName))
    .sort((a, b) => b.heat - a.heat || a.year - b.year)[0];
  if (ev) return `${ev.year}. ${ev.title}.`;
  const mem = book.rivals
    .filter((row) => (row.a === wrestlerId || row.b === wrestlerId) && row.heat >= 40)
    .sort((a, b) => b.heat - a.heat)[0];
  if (!mem) return "";
  const otherId = mem.a === wrestlerId ? mem.b : mem.a;
  const name = s.wrestlers[otherId]?.ringName ?? "someone";
  return mem.unfinished ? `Program with ${name}. Never finished.` : `Program with ${name}. Paid off.`;
}

export function starCrowdLine(
  s: GameSave,
  promotionId: string,
  youId: string,
  oppId: string | undefined,
  won: boolean,
) {
  const lines: string[] = [];
  let delta = 0;
  const youMark = legendAt(s, promotionId, youId);
  if (youMark && youMark.score >= 62) {
    delta += youMark.score >= 78 ? 2 : 1;
    lines.push("You're a name in this building.");
  }
  if (oppId) {
    if (!openProgram(s, promotionId, youId, oppId)) {
      const mem = memoryOf(s, promotionId, youId, oppId);
      if (mem && mem.heat >= 40) {
        delta += mem.unfinished ? 3 : mem.heat >= 70 ? 2 : 1;
        lines.push(mem.unfinished ? "They never got the finish. The building is up." : "They remember this program.");
      }
    }
    const oppMark = legendAt(s, promotionId, oppId);
    const you = s.wrestlers[youId];
    const opp = s.wrestlers[oppId];
    if (won && oppMark && opp && you && oppMark.score >= 70 && you.popularity + 12 < opp.popularity) {
      delta -= 2;
      lines.push(`${opp.ringName} is a name here. The building wanted them over.`);
    }
  }
  return { delta: clamp(delta, -3, 4), line: lines[0] ?? "" };
}

export function recordStarPair(
  s: GameSave,
  rng: () => number,
  promotionId: string,
  youId: string,
  oppId: string | undefined,
  quality: number,
  won: boolean,
) {
  const book = ensureLegacy(s);
  const you = s.wrestlers[youId];
  if (you) {
    const mark = book.legends.find((row) => row.promotionId === promotionId && row.wrestlerId === youId);
    if (mark) mark.lastYear = s.year;
    if (quality >= 80) touchLegend(book, s, promotionId, youId, 2);
  }
  if (!oppId) return;
  if (quality >= 74) {
    const prev = memoryOf(s, promotionId, youId, oppId);
    upsertMemory(book, s, rng, promotionId, youId, oppId, {
      heat: clamp(quality - 8, 36, 90),
      matches: (prev?.matches ?? 0) + 1,
      best: quality,
    });
  }
  if (won) {
    const opp = s.wrestlers[oppId];
    const mark = book.legends.find((row) => row.promotionId === promotionId && row.wrestlerId === oppId);
    if (mark && opp && you && mark.score >= 68 && you.popularity + 12 < opp.popularity) {
      mark.score = clamp(mark.score - 4, 18, 96);
    }
  }
}
