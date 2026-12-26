import { chance, clamp, irand, pick, uid } from "./rng";
import { staffWithRole } from "./staff";
import { rememberFeud } from "./legacy";
import type {
  AgentNote,
  Feud,
  FeudDraft,
  FeudMember,
  FeudOrigin,
  FeudShape,
  FeudSide,
  FeudTemp,
  GameSave,
  OwnerStyle,
  Promotion,
  PromotionSize,
  Show,
  ShowReport,
  Wrestler,
} from "./types";

export const SHAPE_LABEL: Record<FeudShape, string> = {
  singles: "Singles",
  tag: "Tag",
  trios: "Trios",
  womens: "Women's",
  mixed: "Mixed",
};

export const SHAPE_BLURB: Record<FeudShape, string> = {
  singles: "One versus one.",
  tag: "Two versus two.",
  trios: "Three versus three.",
  womens: "Women's program. Same rules.",
  mixed: "Mixed match. Only if the office books intergender.",
};

export const TEMP_LABEL: Record<FeudTemp, string> = {
  ice: "Ice cold",
  cold: "Cold",
  building: "Building",
  hot: "Hot",
  "white-hot": "White hot",
};

export const ORIGIN_LABEL: Record<FeudOrigin, string> = {
  booked: "Booked",
  organic: "Started in a match",
  pitch: "Talent asked",
  desk: "Creative pitched",
};

export function feudTemp(heat: number): FeudTemp {
  if (heat >= 75) return "white-hot";
  if (heat >= 55) return "hot";
  if (heat >= 38) return "building";
  if (heat >= 22) return "cold";
  return "ice";
}

export function sideNeed(shape: FeudShape) {
  if (shape === "tag") return 2;
  if (shape === "trios") return 3;
  return 1;
}

export function openFeudsOf(s: GameSave, promoId = s.companyId) {
  return (s.feuds ?? []).filter((f) => !f.ended && f.promotionId === promoId);
}

export function feudCap(size: PromotionSize) {
  if (size === "school") return 2;
  if (size === "indie") return 4;
  if (size === "regional") return 6;
  return 8;
}

export function strictNeed(size: PromotionSize, style: OwnerStyle) {
  const storyProduct = style === "entertainment" || style === "flashy" || style === "territory" || style === "sports";
  if (size === "school") return { count: 0, minHeat: 0, wants: false };
  if (size === "indie") return { count: storyProduct ? 1 : 0, minHeat: 35, wants: storyProduct };
  if (size === "regional") return { count: storyProduct ? 2 : 1, minHeat: 42, wants: true };
  if (size === "national") return { count: 3, minHeat: 50, wants: true };
  return { count: 3, minHeat: 55, wants: true };
}

export function nameSides(feud: Feud, wrestlers: Record<string, Wrestler>) {
  const label = (side: FeudSide) =>
    feud.members
      .filter((m) => m.side === side && m.role === "major")
      .map((m) => wrestlers[m.wrestlerId]?.ringName)
      .filter(Boolean)
      .join(" & ");
  return { a: label("a") || "Side A", b: label("b") || "Side B" };
}

export function autoName(sideA: Wrestler[], sideB: Wrestler[]) {
  const a = sideA.map((w) => w.ringName).join(" & ");
  const b = sideB.map((w) => w.ringName).join(" & ");
  return `${a} vs ${b}`;
}

export function mixedPeople(people: Wrestler[]) {
  if (people.length < 2) return false;
  return people.some((w) => w.gender !== people[0]!.gender);
}

export function legalFeudFor(promo: Promotion, shape: FeudShape, a: Wrestler[], b: Wrestler[]) {
  if (shape === "mixed" && !promo.intergender) return false;
  if (!promo.intergender && mixedPeople([...a, ...b])) return false;
  return true;
}

export function segmentAdvances(feud: Feud, workerIds: string[]) {
  const ids = new Set(workerIds.filter(Boolean));
  const present = feud.members.filter((m) => ids.has(m.wrestlerId));
  if (present.length < 2) return false;
  if (!present.some((m) => m.role === "major")) return false;
  return new Set(present.map((m) => m.side)).size >= 2;
}

export function feudForSegment(feuds: Feud[] | undefined, promoId: string, workerIds: string[]) {
  let best: Feud | null = null;
  let heat = -1;
  for (const f of feuds ?? []) {
    if (f.ended || f.promotionId !== promoId) continue;
    if (!segmentAdvances(f, workerIds)) continue;
    if (f.heat > heat) {
      best = f;
      heat = f.heat;
    }
  }
  return best;
}

function earned(feud: Feud, workerIds: string[]) {
  const ids = new Set(workerIds.filter(Boolean));
  const majors = feud.members.filter((m) => m.role === "major" && ids.has(m.wrestlerId) && m.segments >= 4);
  return majors.length >= 2 && new Set(majors.map((m) => m.side)).size >= 2;
}

export function feudSwing(
  feud: Feud,
  workerIds: string[],
): { delta: number; note: AgentNote } | null {
  if (!segmentAdvances(feud, workerIds)) return null;
  const temp = feudTemp(feud.heat);
  const paid = earned(feud, workerIds);
  const building = feud.advances < 4;

  if (building && !paid) {
    if (temp === "ice" || temp === "cold") {
      return {
        delta: 0,
        note: { text: `${feud.name} is still being built. Cold heat does not count yet.`, tone: "neutral" },
      };
    }
    if (temp === "building") {
      return {
        delta: 2,
        note: { text: `${feud.name} is building. Crowd interest is up.`, tone: "good" },
      };
    }
    return {
      delta: 4,
      note: { text: `${feud.name} opened hot for a new program.`, tone: "good" },
    };
  }

  if (!paid) {
    if (temp === "hot" || temp === "white-hot") {
      return {
        delta: 3,
        note: { text: `${feud.name} has heat, but the workers have not earned the full bump. Needs four segments.`, tone: "neutral" },
      };
    }
    return null;
  }

  if (temp === "white-hot") {
    return {
      delta: 16,
      note: { text: `${feud.name} is white hot. The crowd already cares.`, tone: "good" },
    };
  }
  if (temp === "hot") {
    return {
      delta: 9,
      note: { text: `${feud.name} is hot. The match meant more because of it.`, tone: "good" },
    };
  }
  if (temp === "building") {
    return {
      delta: 3,
      note: { text: `${feud.name} is building. Keep it on the card.`, tone: "good" },
    };
  }
  if (temp === "cold") {
    return {
      delta: -8,
      note: { text: `${feud.name} is cold. The crowd has lost interest.`, tone: "bad" },
    };
  }
  return {
    delta: -12,
    note: { text: `${feud.name} is ice cold. End it or restart it.`, tone: "bad" },
  };
}

export function mainEventStoryPenalty(
  promo: Promotion,
  people: Wrestler[],
  feuds: Feud[] | undefined,
  isMain: boolean,
): { delta: number; note: AgentNote } | null {
  if (!isMain || people.length < 2) return null;
  const need = strictNeed(promo.size, promo.ownerStyle);
  if (!need.wants) return null;
  const top = [...people].sort((a, b) => b.popularity - a.popularity);
  if ((top[0]?.popularity ?? 0) < 28 || (top[1]?.popularity ?? 0) < 28) return null;
  const covered = (feuds ?? []).some(
    (f) => !f.ended && f.promotionId === promo.id && segmentAdvances(f, people.map((w) => w.id)),
  );
  if (covered) return null;
  const delta = promo.ownerStyle === "entertainment" || promo.ownerStyle === "flashy" ? -10 : -6;
  return {
    delta,
    note: {
      text: "A main event with no storyline. Crowd interest is lower.",
      tone: "bad",
    },
  };
}

export function requirementLine(s: GameSave) {
  const promo = s.promotions[s.companyId];
  if (!promo) return "";
  const need = strictNeed(promo.size, promo.ownerStyle);
  const open = openFeudsOf(s).filter((f) => f.heat >= need.minHeat);
  if (!need.wants && need.count === 0) {
    return "This product does not require programs.";
  }
  if (open.length >= need.count) {
    return `${open.length} live programs. House wants ${need.count} at ${need.minHeat} heat. Requirement met.`;
  }
  return `House wants ${need.count} live program${need.count === 1 ? "" : "s"} at ${need.minHeat}+ heat. You have ${open.length}.`;
}

function countableShow(show: Show) {
  if (show.kind === "house") return false;
  if (show.intent === "throwaway" || show.intent === "bshow") return false;
  return true;
}

function stampMembers(ids: string[], side: FeudSide, role: FeudMember["role"], segs = 0): FeudMember[] {
  return ids.filter(Boolean).map((wrestlerId) => ({ wrestlerId, role, side, segments: segs }));
}

export function startFeud(
  s: GameSave,
  draft: FeudDraft,
  origin: FeudOrigin,
  rng: () => number,
  extras?: { heat?: number; advances?: number; freshness?: number; segments?: number; promotionId?: string },
): Feud | null {
  if (!s.feuds) s.feuds = [];
  const promo = s.promotions[extras?.promotionId ?? s.companyId];
  if (!promo) return null;
  const a = draft.sideA.filter(Boolean);
  const b = draft.sideB.filter(Boolean);
  if (a.length < 1 || b.length < 1) return null;
  if (new Set([...a, ...b]).size < 2) return null;
  if (openFeudsOf(s, promo.id).length >= feudCap(promo.size)) return null;
  const peopleA = a.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
  const peopleB = b.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
  if (!peopleA.length || !peopleB.length) return null;
  if (!legalFeudFor(promo, draft.shape, peopleA, peopleB)) return null;
  const segs = extras?.segments ?? 0;
  const head = staffWithRole(s, promo.id, "head-booker");
  const agent = staffWithRole(s, promo.id, "senior-road-agent") ?? staffWithRole(s, promo.id, "road-agent");
  const feud: Feud = {
    id: uid("feud", rng),
    promotionId: promo.id,
    name: (draft.name.trim() || autoName(peopleA, peopleB)).slice(0, 64),
    blurb: ORIGIN_LABEL[origin],
    shape: draft.shape,
    origin,
    heat: clamp(extras?.heat ?? (origin === "organic" ? 52 : 40), 12, 88),
    freshness: clamp(extras?.freshness ?? (origin === "organic" ? 82 : origin === "pitch" || origin === "desk" ? 74 : 70), 20, 95),
    members: [...stampMembers(a, "a", "major", segs), ...stampMembers(b, "b", "major", segs)],
    titleId: draft.titleId,
    weekStarted: s.week,
    lastAdvanceWeek: origin === "organic" ? s.week : 0,
    showsSinceAdvance: 0,
    showsSinceHeatMove: 0,
    advances: extras?.advances ?? (origin === "organic" ? 1 : 0),
    winsA: 0,
    winsB: 0,
    ended: false,
    bookerId: head?.id ?? null,
    producerId: agent?.id ?? null,
    direction: null,
    minor: false,
  };
  s.feuds.unshift(feud);
  s.feuds = s.feuds.slice(0, 40);
  return feud;
}

export function endFeud(s: GameSave, feudId: string, note: string, rng: () => number) {
  const feud = (s.feuds ?? []).find((f) => f.id === feudId && !f.ended);
  if (!feud) return false;
  feud.ended = true;
  feud.endedWeek = s.week;
  feud.endNote = note;
  const temp = feudTemp(feud.heat);
  const booker = feud.bookerId ? s.staff[feud.bookerId] : undefined;
  if (booker) {
    if (temp === "hot" || temp === "white-hot") {
      booker.deskHot = (booker.deskHot ?? 0) + 1;
      booker.deskScore = clamp((booker.deskScore ?? 50) + 8, 8, 99);
    } else if (temp === "ice" || temp === "cold") {
      booker.deskCold = (booker.deskCold ?? 0) + 1;
      booker.deskScore = clamp((booker.deskScore ?? 50) - 10, 8, 99);
    }
  }
  for (const m of feud.members) {
    const w = s.wrestlers[m.wrestlerId];
    if (!w) continue;
    if (temp === "hot" || temp === "white-hot") {
      w.popularity = clamp(w.popularity + (m.role === "major" ? 2 : 1), 1, 99);
      w.morale = clamp(w.morale + 4, 10, 100);
    } else if (temp === "ice" || temp === "cold") {
      w.morale = clamp(w.morale - 3, 8, 100);
    }
  }
  const names = nameSides(feud, s.wrestlers);
  s.news.unshift({
    id: uid("feud", rng),
    week: s.week,
    year: s.year,
    headline: `${feud.name} is off the board`,
    body: `${names.a} vs ${names.b} is closed. ${note} Heat was ${feud.heat} (${TEMP_LABEL[temp].toLowerCase()}). ${feud.advances} segments.`,
    kind: "business",
    source: "Creative",
    desk: "business",
  });
  s.news = s.news.slice(0, 60);
  rememberFeud(s, feud, rng);
  return true;
}

function applyAdvance(feud: Feud, workerIds: string[], rating: number, winnerId: string | null, storyAim: boolean) {
  const ids = new Set(workerIds.filter(Boolean));
  const before = feudTemp(feud.heat);
  for (const m of feud.members) {
    if (ids.has(m.wrestlerId)) m.segments += 1;
  }
  let moved: "open" | "up" | "down" | "hold" = "hold";
  if (feud.advances === 0) {
    feud.heat = clamp(rating, 18, 88);
    feud.showsSinceHeatMove = 0;
    moved = "open";
  } else {
    const gap = rating - feud.heat;
    if (Math.abs(gap) >= 5) {
      feud.heat = clamp(Math.round(feud.heat + gap * 0.38), 8, 96);
      feud.showsSinceHeatMove = 0;
      moved = gap > 0 ? "up" : "down";
    }
  }
  feud.advances += 1;
  feud.showsSinceAdvance = 0;
  feud.freshness = clamp(
    feud.freshness + Math.round((rating - 46) / 3) + (storyAim ? 6 : 0) - (feud.advances >= 8 ? 3 : 0),
    0,
    99,
  );
  if (winnerId) {
    const m = feud.members.find((x) => x.wrestlerId === winnerId);
    if (m?.side === "a") feud.winsA += 1;
    if (m?.side === "b") feud.winsB += 1;
  }
  const after = feudTemp(feud.heat);
  return { moved, before, after };
}

export function applyFeudsFromShow(s: GameSave, show: Show, report: ShowReport, rng: () => number) {
  if (!s.feuds) s.feuds = [];
  const promo = s.promotions[show.promotionId];
  if (!promo) return;
  const advanced = new Set<string>();
  const heatMoved = new Set<string>();
  const counts = countableShow(show);

  for (const row of report.segments) {
    const feud = feudForSegment(s.feuds, show.promotionId, row.workerIds);
    if (!feud) continue;
    const storyAim = row.kind === "match" && row.matchAim === "story";
    const tick = applyAdvance(feud, row.workerIds, row.rating, row.winnerId, storyAim);
    feud.lastAdvanceWeek = s.week;
    advanced.add(feud.id);
    if (tick.moved !== "hold") heatMoved.add(feud.id);
    if (show.promotionId === s.companyId) {
      if (tick.after !== tick.before && (tick.after === "hot" || tick.after === "white-hot" || tick.after === "ice")) {
        report.headlines.push(
          tick.after === "ice"
            ? `${feud.name} went ice cold (${feud.heat}).`
            : `${feud.name} is ${TEMP_LABEL[tick.after].toLowerCase()} (${feud.heat}).`,
        );
      }
    }
  }

  sparkOrganic(s, show, report, rng);

  for (const feud of s.feuds) {
    if (feud.ended || feud.promotionId !== show.promotionId) continue;
    if (!counts) continue;
    const hit = advanced.has(feud.id);
    if (!hit) feud.showsSinceAdvance += 1;
    if (!heatMoved.has(feud.id)) feud.showsSinceHeatMove += 1;

    if (feud.showsSinceAdvance > 2) {
      feud.heat = clamp(feud.heat - 6, 4, 96);
      feud.freshness = clamp(feud.freshness - 12, 0, 99);
    }
    if (feud.showsSinceHeatMove >= 5) {
      feud.heat = clamp(feud.heat - 4, 4, 96);
    }
    const onCard = show.segments.reduce((n, seg) => {
      return n + feud.members.filter((m) => seg.workerIds.includes(m.wrestlerId)).length;
    }, 0);
    if (onCard >= 3 && !hit) {
      feud.heat = clamp(feud.heat - 5, 4, 96);
      feud.freshness = clamp(feud.freshness - 8, 0, 99);
    }
    const totalWins = feud.winsA + feud.winsB;
    if (totalWins >= 4) {
      const share = Math.max(feud.winsA, feud.winsB) / totalWins;
      if (share >= 0.75) {
        feud.heat = clamp(feud.heat - 3, 4, 96);
        feud.freshness = clamp(feud.freshness - 6, 0, 99);
      }
    }
    if (feud.advances >= 7 && feud.freshness < 36) {
      feud.heat = clamp(feud.heat - 5, 4, 96);
    }
    if (feud.freshness < 16 && feud.advances >= 5 && feud.heat < 30) {
      endFeud(s, feud.id, "The crowd lost interest. The program is over.", rng);
    }
  }
}

export function alreadyOpposed(s: GameSave, promoId: string, a: string, b: string) {
  return openFeudsOf(s, promoId).some((f) => {
    const ma = f.members.find((m) => m.wrestlerId === a);
    const mb = f.members.find((m) => m.wrestlerId === b);
    return ma && mb && ma.side !== mb.side;
  });
}

function sparkOrganic(s: GameSave, show: Show, report: ShowReport, rng: () => number) {
  const promo = s.promotions[show.promotionId];
  if (!promo) return;
  if (openFeudsOf(s, promo.id).length >= feudCap(promo.size)) return;
  for (const row of report.segments) {
    if (row.kind !== "match" && !(row.kind === "angle" && row.workerIds.length >= 2)) continue;
    const people = row.workerIds.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
    if (people.length < 2) continue;
    let left: Wrestler[];
    let right: Wrestler[];
    let shape: FeudShape = "singles";
    if (people.length >= 6) {
      left = people.slice(0, 3);
      right = people.slice(3, 6);
      shape = people.every((w) => w.gender === "woman") ? "womens" : "trios";
    } else if (people.length >= 4) {
      left = people.slice(0, 2);
      right = people.slice(2, 4);
      shape = people.every((w) => w.gender === "woman") ? "womens" : "tag";
    } else if (people.length === 3) {
      left = [people[0]!];
      right = people.slice(1);
      shape = people.every((w) => w.gender === "woman") ? "womens" : "singles";
    } else {
      left = [people[0]!];
      right = [people[1]!];
      const mixedPair = mixedPeople([...left, ...right]);
      if (mixedPair && !promo.intergender) continue;
      if (mixedPair) shape = "mixed";
      else if (left[0]!.gender === "woman") shape = "womens";
    }
    if (!promo.intergender && mixedPeople([...left, ...right])) continue;
    if (alreadyOpposed(s, promo.id, left[0]!.id, right[0]!.id)) continue;
    let p = 0.05;
    if (left[0]!.alignment !== right[0]!.alignment) p += 0.22;
    if (row.rating >= 62) p += 0.18;
    if (row.crowd >= 58) p += 0.1;
    if (row.titleId) p += 0.12;
    if (row.matchAim === "squash" && (left[0]!.popularity >= 30 || right[0]!.popularity >= 30)) p += 0.12;
    if (show.kind === "house") p *= 0.45;
    if (!chance(rng, Math.min(0.62, p))) continue;
    const feud = startFeud(
      s,
      {
        name: autoName(left, right),
        shape,
        sideA: left.map((w) => w.id),
        sideB: right.map((w) => w.id),
        titleId: row.titleId,
      },
      "organic",
      rng,
      { heat: clamp(row.rating - 4, 36, 72), advances: 1, freshness: 84, segments: 1, promotionId: promo.id },
    );
    if (!feud) continue;
    if (show.promotionId === s.companyId) {
      s.news.unshift({
        id: uid("spark", rng),
        week: s.week,
        year: s.year,
        headline: `${feud.name} started in a match`,
        body: `${feud.name} started at ${show.name}, not in a meeting. The crowd reacted. Heat opened at ${feud.heat}.`,
        kind: "rumor",
        source: "The Circuit",
        desk: "rumor",
      });
      report.headlines.push(`${feud.name} started at the show. Creative has not booked it yet.`);
    }
    s.news = s.news.slice(0, 60);
    break;
  }
}

export function seedOpeningFeuds(s: GameSave, rng: () => number) {
  const promo = s.promotions[s.companyId];
  if (!promo) return;
  const roster = promo.rosterIds.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
  const unused = new Set(roster.map((w) => w.id));
  const eligible = (w: Wrestler) => !w.dead && !w.retired && !w.celebrity && !w.prospect && unused.has(w.id);
  const takePair = (pool: Wrestler[]) => {
    const faces = pool.filter((w) => w.alignment === "face" && eligible(w)).sort((a, b) => b.popularity - a.popularity);
    const heels = pool.filter((w) => w.alignment !== "face" && eligible(w)).sort((a, b) => b.popularity - a.popularity);
    const facePool = faces.slice(0, 4);
    const heelPool = heels.slice(0, 4);
    if (!facePool.length || !heelPool.length) return null;
    const a = pick(rng, facePool);
    const b = pick(rng, heelPool);
    unused.delete(a.id);
    unused.delete(b.id);
    return [a, b] as const;
  };
  const beltFor = (a: Wrestler, b: Wrestler) =>
    Object.values(s.titles).find(
      (t) =>
        t.promotionId === s.companyId &&
        (t.holderId === a.id || t.holderId === b.id) &&
        t.division === (a.gender === "woman" ? "womens" : "singles"),
    )?.id ?? null;
  const men = takePair(roster.filter((w) => w.gender === "man"));
  if (men) {
    startFeud(
      s,
      {
        name: autoName([men[0]], [men[1]]),
        shape: "singles",
        sideA: [men[0].id],
        sideB: [men[1].id],
        titleId: beltFor(men[0], men[1]),
      },
      "booked",
      rng,
      {
        heat: irand(rng, 48, 74),
        advances: irand(rng, 2, 6),
        freshness: irand(rng, 62, 84),
        segments: irand(rng, 2, 6),
      },
    );
  }
  const women = takePair(roster.filter((w) => w.gender === "woman"));
  if (women) {
    startFeud(
      s,
      {
        name: autoName([women[0]], [women[1]]),
        shape: "womens",
        sideA: [women[0].id],
        sideB: [women[1].id],
        titleId: beltFor(women[0], women[1]),
      },
      "booked",
      rng,
      {
        heat: irand(rng, 36, 62),
        advances: irand(rng, 1, 4),
        freshness: irand(rng, 64, 86),
        segments: irand(rng, 1, 4),
      },
    );
  }
}

export function hottestFeud(s: GameSave) {
  return [...openFeudsOf(s)].sort((a, b) => b.heat - a.heat)[0] ?? null;
}

export function coldestFeud(s: GameSave) {
  const open = openFeudsOf(s).filter((f) => f.heat < 40 || f.freshness < 32);
  return [...open].sort((a, b) => a.heat - b.heat)[0] ?? null;
}

export function feudBlurb(feud: Feud, wrestlers: Record<string, Wrestler>) {
  const names = nameSides(feud, wrestlers);
  const temp = feudTemp(feud.heat);
  const stale = feud.showsSinceAdvance > 2 || (feud.advances >= 7 && feud.freshness < 36);
  const oneSide = feud.winsA + feud.winsB >= 4 && Math.max(feud.winsA, feud.winsB) / (feud.winsA + feud.winsB) >= 0.75;
  const bits = [
    `${names.a} vs ${names.b}.`,
    `${TEMP_LABEL[temp]}. Heat ${feud.heat}.`,
    `${feud.advances} segment${feud.advances === 1 ? "" : "s"}.`,
    ORIGIN_LABEL[feud.origin] + ".",
  ];
  if (stale) bits.push("Going stale. Needs a new segment or heat will drop.");
  if (oneSide) bits.push("One-sided. The crowd is losing interest.");
  if (feud.freshness < 28) bits.push("No new developments.");
  return bits.join(" ");
}
