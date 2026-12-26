import type {
  Biography,
  CareerMark,
  CareerMarkKind,
  CareerStint,
  GameSave,
  Promotion,
  Title,
  Wrestler,
} from "./types";

function ensureBio(w: Wrestler): Biography {
  if (!w.biography) w.biography = { stints: [], marks: [], blurb: "" };
  return w.biography;
}

function promoName(promotions: Record<string, Promotion>, id: string, fallback?: string) {
  return promotions[id]?.name ?? fallback ?? "the independents";
}

export function rewriteBlurb(w: Wrestler, promotions: Record<string, Promotion>) {
  const bio = ensureBio(w);
  const current = bio.stints.find((s) => s.toYear == null);
  const past = bio.stints.filter((s) => s.toYear != null);
  const bits: string[] = [];
  bits.push(`${w.ringName} out of ${w.hometown}.`);
  if (w.background) bits.push(`${w.background}.`);
  if (past.length) {
    bits.push(
      `Came through ${past.map((s) => s.name).join(", then ")}.`,
    );
  }
  if (current) {
    bits.push(
      current.toYear == null
        ? `On the ${current.name} books since ${current.fromYear}.`
        : `Last run: ${current.name}.`,
    );
  } else if (!w.contract.promotionId) {
    bits.push("Currently unsigned.");
  }
  const titles = bio.marks.filter((m) => m.kind === "title").slice(0, 3);
  if (titles.length) bits.push(titles.map((m) => m.text.replace(/\.$/, "")).join(". ") + ".");
  const awards = bio.marks.filter((m) => m.kind === "award").slice(0, 2);
  if (awards.length) bits.push(awards.map((m) => m.text.replace(/\.$/, "")).join(". ") + ".");
  const record = `${w.wins}-${w.losses}${w.draws ? `-${w.draws}` : ""}`;
  const yearsIn = Math.min(Math.max(1, w.experience), Math.max(1, w.age - 16));
  bits.push(`${w.age} years old, ${yearsIn} years in. Record ${record}.`);
  bio.blurb = bits.join(" ");
  return bio.blurb;
}

export function addMark(
  w: Wrestler,
  year: number,
  month: number,
  kind: CareerMarkKind,
  text: string,
  promotions?: Record<string, Promotion>,
) {
  const bio = ensureBio(w);
  const last = bio.marks[0];
  if (last && last.kind === kind && last.text === text && last.year === year) return;
  bio.marks.unshift({ year, month, kind, text });
  bio.marks = bio.marks.slice(0, 24);
  if (promotions) rewriteBlurb(w, promotions);
}

export function openStint(
  w: Wrestler,
  promo: Promotion,
  year: number,
  note?: string,
  promotions?: Record<string, Promotion>,
) {
  const bio = ensureBio(w);
  const open = bio.stints.find((s) => s.toYear == null);
  if (open && open.promotionId === promo.id) return;
  if (open) open.toYear = year;
  bio.stints.push({
    promotionId: promo.id,
    name: promo.name,
    fromYear: year,
    toYear: null,
    note,
  });
  if (promotions) rewriteBlurb(w, promotions);
}

export function closeStint(w: Wrestler, year: number, promotions?: Record<string, Promotion>) {
  const bio = ensureBio(w);
  const open = bio.stints.find((s) => s.toYear == null);
  if (open) open.toYear = year;
  if (promotions) rewriteBlurb(w, promotions);
}

function schoolOf(promotions: Record<string, Promotion>, region?: string) {
  const all = Object.values(promotions).filter((p) => p.size === "school");
  return all.find((p) => p.region === region) ?? all[0] ?? null;
}

function indieOf(promotions: Record<string, Promotion>, region?: string, except?: string) {
  const all = Object.values(promotions).filter((p) => p.size === "indie" && p.id !== except);
  return all.find((p) => p.region === region) ?? all[0] ?? null;
}

export function seedBiography(
  w: Wrestler,
  promotions: Record<string, Promotion>,
  titles: Record<string, Title>,
  year: number,
) {
  if (w.biography && w.biography.stints.length) {
    rewriteBlurb(w, promotions);
    return w.biography;
  }
  const home = promotions[w.contract.promotionId];
  const yearsIn = Math.max(1, Math.round(w.experience / 3.5));
  const start = Math.max(year - Math.min(yearsIn, Math.max(1, w.age - 17)), year - 18);
  const stints: CareerStint[] = [];
  const marks: CareerMark[] = [];
  let cursor = start;

  if (w.celebrity) {
    if (home) {
      stints.push({
        promotionId: home.id,
        name: home.name,
        fromYear: year,
        toYear: null,
        note: "Celebrity guest run.",
      });
    }
    marks.push({
      year,
      month: 1,
      kind: "debut",
      text: `Came in as a ${w.celebrity.field.replace("-", " ")} name. Not a wrestler first.`,
    });
    w.biography = { stints, marks, blurb: "" };
    rewriteBlurb(w, promotions);
    return w.biography;
  }

  if (w.experience >= 8 && home && home.size !== "school") {
    const school = schoolOf(promotions, home.region);
    if (school && school.id !== home.id) {
      const to = Math.min(cursor + Math.min(3, Math.max(1, yearsIn - 4)), year - 1);
      stints.push({
        promotionId: school.id,
        name: school.name,
        fromYear: cursor,
        toYear: to,
        note: w.background ? `Came up ${w.background.toLowerCase()}.` : "Came up on the mats.",
      });
      marks.push({
        year: cursor,
        month: 3,
        kind: "debut",
        text: `Debuted at ${school.shortName} in ${cursor}.`,
      });
      cursor = to;
    }
  }

  if (w.experience >= 10 && home && home.size !== "indie" && home.size !== "school") {
    const indie = indieOf(promotions, home.region, home.id);
    if (indie) {
      const to = Math.min(cursor + Math.min(4, Math.max(1, yearsIn - 3)), year);
      stints.push({
        promotionId: indie.id,
        name: indie.name,
        fromYear: cursor,
        toYear: to === year && home ? to : to,
        note: "Paid dues on the house loop.",
      });
      cursor = to;
    }
  }

  if (home) {
    const from = stints.length ? Math.min(cursor, year) : start;
    stints.push({
      promotionId: home.id,
      name: home.name,
      fromYear: from,
      toYear: null,
    });
    if (!marks.some((m) => m.kind === "debut")) {
      marks.push({
        year: from,
        month: 1,
        kind: "debut",
        text: `First picture at ${home.shortName}, ${from}.`,
      });
    }
  }

  const held = Object.values(titles).filter((t) => t.holderId === w.id);
  for (const t of held) {
    const promo = promotions[t.promotionId];
    marks.unshift({
      year,
      month: 1,
      kind: "title",
      text: `${t.name}${promo ? ` (${promo.shortName})` : ""}. Reign sitting at ${t.weeksHeld} weeks.`,
    });
  }

  if (w.popularity >= 70 && home) {
    marks.push({
      year,
      month: 1,
      kind: "show",
      text: `Main-eventing at ${home.shortName}. Fans know the name.`,
    });
  } else if (w.popularity <= 14 && w.experience <= 8) {
    marks.push({
      year,
      month: 1,
      kind: "show",
      text: "Still making a name. The wrestling is ahead of the popularity.",
    });
  }

  w.biography = { stints, marks, blurb: "" };
  rewriteBlurb(w, promotions);
  return w.biography;
}

export function hydrateBiographies(s: GameSave) {
  for (const w of Object.values(s.wrestlers ?? {})) {
    seedBiography(w, s.promotions, s.titles, s.year);
  }
}

export function noteSigning(s: GameSave, w: Wrestler, promo: Promotion, fromId?: string) {
  const prev = fromId ? s.promotions[fromId] : undefined;
  openStint(w, promo, s.year, undefined, s.promotions);
  if (fromId === promo.id) {
    rewriteBlurb(w, s.promotions);
    return;
  }
  addMark(
    w,
    s.year,
    s.month,
    "signing",
    prev && prev.id !== promo.id
      ? `Signed with ${promo.name} out of ${prev.shortName}.`
      : `Signed with ${promo.name}.`,
    s.promotions,
  );
}

export function noteRelease(s: GameSave, w: Wrestler, promo: Promotion) {
  closeStint(w, s.year, s.promotions);
  addMark(w, s.year, s.month, "release", `Released by ${promo.name}.`, s.promotions);
}

export function noteTitleChange(s: GameSave, winner: Wrestler, title: Title, previous?: Wrestler | null) {
  const promo = s.promotions[title.promotionId];
  addMark(
    winner,
    s.year,
    s.month,
    "title",
    `Won the ${title.name}${promo ? ` (${promo.shortName})` : ""}.`,
    s.promotions,
  );
  if (previous && previous.id !== winner.id) {
    addMark(
      previous,
      s.year,
      s.month,
      "title",
      `Dropped the ${title.name}.`,
      s.promotions,
    );
  }
}

export function noteAward(s: GameSave, w: Wrestler, label: string) {
  addMark(w, s.year, s.month, "award", label, s.promotions);
}

export function noteCallUp(s: GameSave, w: Wrestler, from: Promotion, to: Promotion) {
  openStint(w, to, s.year, `Called up from ${from.shortName}.`, s.promotions);
  addMark(
    w,
    s.year,
    s.month,
    "signing",
    `Called up from ${from.name} to ${to.name}.`,
    s.promotions,
  );
}

export function currentStintLine(w: Wrestler, promotions: Record<string, Promotion>) {
  const open = w.biography?.stints.find((s) => s.toYear == null);
  if (open) return `${open.name} · ${open.fromYear}–`;
  const last = w.biography?.stints[w.biography.stints.length - 1];
  if (last) return `${last.name} · ${last.fromYear}–${last.toYear ?? ""}`;
  return promoName(promotions, w.contract.promotionId, "Free agent");
}
