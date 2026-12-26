import { clamp } from "./rng";
import { applyMatchAim, aimOf, planOf } from "./match-aims";
import { feudForSegment, feudSwing, mainEventStoryPenalty } from "./feuds";
import { managerBoost, tagMatchBoost } from "./teams";
import { followedSpots } from "./match-spots";
import { activeInjury, hurtMult, rustMult, rustOf } from "./injuries";
import { ageWorkNote, yearsPastPeak } from "./peak";
import { readPop } from "./career";
import { ANGLE_AIM_META, angleAimOf, micOf } from "./promo";
import { plugBoost } from "./hollywood";
import { legacyMatchBoost } from "./legacy";
import type {
  AgentNote,
  Feud,
  GameSave,
  OwnerStyle,
  Promotion,
  PromotionSize,
  Segment,
  ShowIntent,
  ShowKind,
  Style,
  Wrestler,
} from "./types";

export interface WorkerPerf {
  id: string;
  name: string;
  performance: number;
  selling: number;
}

export interface RatedSegment {
  rating: number;
  crowd: number;
  inRing: number;
  popularity: number;
  notes: string;
  agentNotes: AgentNote[];
  workers: WorkerPerf[];
}

export type MatchFocus = "regular" | "spotlight" | "circus" | "ensemble";

const WORK_WEIGHT: Record<OwnerStyle, number> = {
  sports: 0.7,
  workrate: 0.72,
  territory: 0.55,
  cheap: 0.5,
  entertainment: 0.4,
  flashy: 0.35,
};

function note(text: string, tone: AgentNote["tone"]): AgentNote {
  return { text, tone };
}

export function sellingOf(w: Wrestler) {
  return (w.stats.toughness + w.stats.psychology) / 2;
}

function expOf(w: Wrestler) {
  return clamp(w.experience, 0, 99);
}

export function pairChem(a: Wrestler, b: Wrestler) {
  let c = 1;
  if (a.alignment !== b.alignment) c += 0.08;
  if (a.style !== b.style) c += 0.05;
  return c;
}

function styleRing(w: Wrestler) {
  const s = w.stats;
  const sell = sellingOf(w);
  const mix: Record<Style, number> = {
    technician: s.technical * 0.42 + s.psychology * 0.22 + s.power * 0.12 + s.aerial * 0.08 + sell * 0.16,
    highflyer: s.aerial * 0.42 + s.psychology * 0.18 + s.technical * 0.14 + s.power * 0.08 + sell * 0.18,
    powerhouse: s.power * 0.4 + s.toughness * 0.16 + s.psychology * 0.18 + s.technical * 0.1 + sell * 0.16,
    brawler: s.power * 0.38 + s.toughness * 0.22 + s.psychology * 0.16 + s.technical * 0.08 + sell * 0.16,
    allrounder: ((s.power + s.technical + s.aerial) / 3) * 0.5 + s.psychology * 0.22 + sell * 0.28,
  };
  return mix[w.style];
}

function psychNeeded(minutes: number) {
  if (minutes <= 6) return 22;
  if (minutes <= 8) return 28;
  if (minutes <= 10) return 34;
  if (minutes <= 12) return 38;
  if (minutes <= 15) return 46;
  if (minutes <= 18) return 54;
  if (minutes <= 25) return 62;
  if (minutes <= 35) return 70;
  if (minutes <= 50) return 76;
  return 80;
}

function staminaNeeded(minutes: number, tag: boolean) {
  let n = 18 + minutes * 1.55;
  if (tag) n *= 0.78;
  return n;
}

function workCap(minutes: number, style: OwnerStyle) {
  const threshold = style === "entertainment" || style === "flashy" ? 15 : 20;
  if (minutes >= threshold) return 99;
  const cap = 52 + minutes * 2;
  if (style === "entertainment" || style === "flashy") return clamp(cap + 6, 60, 96);
  if (style === "workrate" || style === "sports") return clamp(cap - 2, 56, 94);
  return clamp(cap, 58, 94);
}

export function sizeTier(size: PromotionSize): "small" | "medium" | "big" {
  if (size === "school" || size === "indie") return "small";
  if (size === "regional") return "medium";
  return "big";
}

function vocalFloor(size: PromotionSize) {
  if (size === "school") return 16;
  if (size === "indie") return 22;
  if (size === "regional") return 34;
  if (size === "national") return 44;
  return 52;
}

function crowdFloors(size: PromotionSize, kind: ShowKind) {
  const tier = sizeTier(size);
  const dead =
    kind === "house"
      ? tier === "small"
        ? 16
        : tier === "medium"
          ? 20
          : 24
      : kind === "tv"
        ? tier === "small"
          ? 28
          : tier === "medium"
            ? 34
            : 40
        : tier === "small"
          ? 36
          : tier === "medium"
            ? 44
            : 52;
  const hot =
    kind === "house"
      ? tier === "small"
        ? 48
        : tier === "medium"
          ? 54
          : 60
      : kind === "tv"
        ? tier === "small"
          ? 58
          : tier === "medium"
            ? 64
            : 72
        : tier === "small"
          ? 66
          : tier === "medium"
            ? 72
            : 80;
  return { dead, hot };
}

function workerPerformance(w: Wrestler, minutes: number, tag: boolean, rng: () => number) {
  let perf = styleRing(w);
  const sell = sellingOf(w);

  if (w.stats.psychology + 12 < psychNeeded(minutes)) {
    const gap = (psychNeeded(minutes) - 12 - w.stats.psychology) / 240;
    perf *= 1 - Math.min(0.16, gap);
  } else if (w.stats.psychology > 74) perf *= 1 + Math.min(0.08, (w.stats.psychology - 74) / 320);

  if (w.stats.charisma >= 66) perf *= 1.03;

  if (expOf(w) <= 20) perf *= 1 - (20 - expOf(w)) / 90;

  const stamNeed = staminaNeeded(minutes, tag);
  if (w.stats.stamina < stamNeed) {
    const gap = (stamNeed - w.stats.stamina) / Math.max(24, stamNeed);
    const cover = expOf(w) >= 70 ? 0.45 : 1;
    perf *= 1 - Math.min(0.28, gap * 0.7 * cover);
  }

  if (w.morale < 34) perf *= 0.86;
  if (w.condition < 40) perf *= 0.9;
  perf *= hurtMult(w);
  perf *= rustMult(w);

  const consist = clamp(w.condition * 0.45 + 48, 30, 96);
  if (rng() * 100 > consist) {
    perf *= rng() * 100 > consist ? 0.78 : 0.9;
  }

  return { perf: clamp(perf, 8, 99), sell };
}

function teamChem(people: Wrestler[]) {
  if (people.length < 2) return 1;
  if (people.length < 3) return pairChem(people[0]!, people[1]!);
  const pairs = [
    pairChem(people[0]!, people[1]!),
    pairChem(people[0]!, people[2] ?? people[1]!),
    pairChem(people[1]!, people[3] ?? people[2] ?? people[0]!),
  ];
  if (people[3]) pairs.push(pairChem(people[2]!, people[3]));
  return pairs.reduce((n, c) => n + c, 0) / pairs.length;
}

function roadAgentScore(people: Wrestler[], roster: Wrestler[]) {
  const used = new Set(people.map((w) => w.id));
  const bench = roster.filter((w) => !used.has(w.id));
  const pool = bench.length ? bench : roster;
  if (!pool.length) return 48;
  let best = 0;
  for (const w of pool) {
    const score = (w.stats.psychology + expOf(w)) / 2;
    if (score > best) best = score;
  }
  return best;
}

function psychCap(inRing: number, psych: number) {
  if (inRing <= psych + 6) return inRing;
  const keep = psych >= 85 ? 0.85 : 0.5;
  return psych + (inRing - psych) * keep;
}

function pickNotes(cands: AgentNote[], rating: number, minutes: number) {
  const cap = minutes >= 12 || rating >= 68 || rating < 32 ? 3 : 2;
  const maxBad = rating >= 50 ? 1 : rating >= 40 ? 1 : 3;
  const minGood = rating >= 58 ? 2 : rating >= 40 ? 1 : 0;
  const minBad = rating < 32 ? 2 : rating < 40 ? 1 : 0;
  const out: AgentNote[] = [];
  const used = new Set<string>();
  let bads = 0;
  const take = (tone?: AgentNote["tone"], avoidBad = false) => {
    const hit = cands.find((c) => {
      if (used.has(c.text)) return false;
      if (tone && c.tone !== tone) return false;
      if ((avoidBad || bads >= maxBad) && c.tone === "bad") return false;
      return true;
    });
    if (!hit) return false;
    used.add(hit.text);
    if (hit.tone === "bad") bads += 1;
    out.push(hit);
    return true;
  };
  for (let i = 0; i < minGood; i += 1) take("good");
  for (let i = 0; i < minBad; i += 1) take("bad");
  while (out.length < cap) {
    if (take(undefined, rating >= 45)) continue;
    if (rating < 48 && take("bad")) continue;
    break;
  }
  if (!out.length) out.push(note("The match got through it.", "neutral"));
  return out;
}

export function rateMatch(opts: {
  seg: Segment;
  people: Wrestler[];
  promo: Promotion;
  kind: ShowKind;
  intent?: ShowIntent;
  roster?: Wrestler[];
  titlePrestige?: number;
  rng?: () => number;
  crowdIn?: number;
  feuds?: Feud[];
  isMain?: boolean;
  save?: GameSave;
  /** City on an overseas swing. Null at home. Crowd numbers use this, not the home number. */
  place?: string | null;
}): RatedSegment {
  const { seg, people, promo, kind } = opts;
  const place = opts.place?.trim() || null;
  const seen = (w: Wrestler) => readPop(w, place);
  const roomPop = readPop(promo, place);
  const rng = opts.rng ?? (() => 0.5);
  const tag = people.length >= 3;
  const a = people[0]!;
  const b = people[1] ?? a;
  const minutes = Math.max(1, seg.minutes);
  const style = promo.ownerStyle;
  const workW = WORK_WEIGHT[style] ?? 0.5;
  const popW = 1 - workW;
  const cands: AgentNote[] = [];
  const add = (ok: boolean, text: string, tone: AgentNote["tone"]) => {
    if (ok && !cands.some((c) => c.text === text)) cands.push(note(text, tone));
  };

  const perfs = people.map((w) => {
    const p = workerPerformance(w, minutes, tag, rng);
    return { id: w.id, name: w.ringName, performance: p.perf, selling: p.sell };
  });

  let inRing = perfs.reduce((n, p) => n + p.performance, 0) / perfs.length;
  const maxPsych = Math.max(...people.map((w) => w.stats.psychology));
  const agent = roadAgentScore(people, opts.roster ?? people);
  const psychForMatch =
    agent > maxPsych ? maxPsych + Math.min(8, (agent - maxPsych) * 0.12) : maxPsych;

  inRing *= teamChem(people);
  if (opts.save) {
    const tagB = tagMatchBoost(opts.save, people);
    inRing *= tagB.mult;
    for (const n of tagB.notes) add(true, n.text, n.tone);
  }
  for (const w of people) {
    const inj = activeInjury(w);
    if (inj?.canWork) add(true, `${w.ringName} is working through a ${inj.name.toLowerCase()}.`, "bad");
    if (rustOf(w) >= 40) add(true, `${w.ringName} has ring rust. Time off showed.`, "bad");
    else if (rustOf(w) >= 22) add(true, `${w.ringName} is a little rusty.`, "neutral");
  }
  inRing = psychCap(inRing, psychForMatch);
  inRing = Math.min(inRing, workCap(minutes, style));

  let structureFail = false;
  if (agent < 26) {
    const cut = sizeTier(promo.size) === "small" ? 0.06 : 0.1 + (26 - agent) / 280;
    inRing *= 1 - Math.min(0.16, cut);
    add(true, "The match was not put together well.", "bad");
    structureFail = true;
  } else if (agent >= 78) {
    inRing *= 1.03;
  }

  const avgPop =
    people.reduce((n, w) => n + seen(w) * (1 + clamp((w.momentum - 50) / 250, -0.12, 0.12)), 0) /
    people.length;

  let rating = inRing * workW + avgPop * popW + 12;

  const needP = psychNeeded(minutes);
  if (psychForMatch < needP) {
    const gap = (needP - psychForMatch) / needP;
    rating *= 1 - Math.min(0.22, gap * 0.55);
    add(true, "It dragged in the middle. Nobody in there could hold a long match together.", "bad");
  }
  if (psychForMatch < 85 && psychForMatch + 8 < rating) {
    const gap = (rating - psychForMatch) / Math.max(20, rating);
    rating *= 1 - Math.min(0.18, gap * 0.4);
    add(true, "There was a lack of psychology. The match never told a story.", "bad");
  }

  const avgSell = perfs.reduce((n, p) => n + p.selling, 0) / perfs.length;
  const bestSell = Math.max(...perfs.map((p) => p.selling));
  if (avgSell + 10 < rating) {
    rating *= bestSell < 40 ? 0.9 : 0.95;
    const worst = [...people].sort((x, y) => sellingOf(x) - sellingOf(y))[0]!;
    add(true, `${worst.ringName} didn't sell a thing. The crowd stopped believing it.`, "bad");
  } else if (bestSell >= 62 && rating >= 45) {
    const seller = [...people].sort((x, y) => sellingOf(y) - sellingOf(x))[0]!;
    add(true, `${seller.ringName} is a good seller. The crowd believed it.`, "good");
  }

  const gassed = [...people].sort((x, y) => x.stats.stamina - y.stats.stamina)[0]!;
  if (gassed.stats.stamina < staminaNeeded(minutes, tag) - 6) {
    add(true, `${gassed.ringName} was gassed. The last few minutes were ugly.`, "bad");
  }

  const chem = teamChem(people);
  const ringGap = Math.max(...perfs.map((p) => p.performance)) - Math.min(...perfs.map((p) => p.performance));
  add(
    chem <= 1 && ringGap >= 36 && rating < 28,
    "These wrestlers are not a good match for each other.",
    "bad",
  );
  add(chem >= 1.08 && rating >= 48, `${a.ringName} and ${b.ringName} clicked in there.`, "good");

  if (opts.titlePrestige) {
    rating += Math.min(3, 1 + opts.titlePrestige / 40);
    add(rating >= 50, "The belt made it feel like a show.", "good");
    add(rating < 40, "A title match that didn't feel like one. Don't do that to the belt.", "bad");
  }

  if (minutes < 7 && kind !== "house") {
    const squashOk = people.some((w) => seen(w) >= 58 && w.stats.psychology < 30);
    if (!squashOk) {
      rating *= 0.9;
      add(true, "Too short. It felt like a squash even when it wasn't.", "bad");
    }
  }
  if (minutes >= 18 && rating < 48) {
    add(true, "Too long for what they had. The crowd checked out.", "bad");
  }

  const mixed = new Set(people.map((w) => w.gender)).size > 1;
  if (mixed && !promo.intergender) rating -= 8;

  const ranked = [...perfs].sort((x, y) => y.performance - x.performance);
  const star = ranked[0]!;
  const stiff = ranked[ranked.length - 1]!;
  add(star.performance >= rating + 6, `${star.name} looked good out there.`, "good");
  add(star.performance >= 48 && rating >= 36, `${star.name} did the heavy lifting.`, rating >= 52 ? "good" : "neutral");
  add(star.performance - stiff.performance >= 14 && star.id !== stiff.id, `${stiff.name} was along for the ride.`, "neutral");

  const lowMorale = [...people].sort((x, y) => x.morale - y.morale)[0]!;
  add(lowMorale.morale < 34, `${lowMorale.ringName} was phoning it in.`, "bad");
  const tired = [...people].sort((x, y) => x.condition - y.condition)[0]!;
  add(tired.condition < 40, `${tired.ringName} looked off their game. Don't book them this tired.`, "bad");
  for (const w of people) {
    const aged = ageWorkNote(w);
    add(Boolean(aged), aged ?? "", "neutral");
    if (yearsPastPeak(w) >= 10 && minutes >= 14) rating -= 1;
  }
  const rookie = [...people].sort((x, y) => expOf(x) - expOf(y))[0]!;
  add(expOf(rookie) <= 20 && rating < 45, `${rookie.ringName} isn't ready for this spot.`, "bad");
  add(expOf(rookie) <= 24 && rating >= 55, `${rookie.ringName} looked like they belonged.`, "good");

  const tier = sizeTier(promo.size);
  if (tier !== "small") {
    const known = people.some(
      (w) => seen(w) >= roomPop * 0.5 || seen(w) >= 28 || w.momentum >= 70,
    );
    if (!known) {
      rating *= 0.9;
      add(true, place ? `${place} does not know these people yet.` : "The crowd was not invested. They don't know these people yet.", "bad");
    }
  }
  if (place) {
    for (const w of people) {
      const local = seen(w);
      if (w.popularity >= 55 && local + 18 <= w.popularity) {
        add(true, `${w.ringName} is over at home. ${place} does not know them yet.`, "neutral");
      }
    }
  }

  const keySkill = (w: Wrestler) =>
    w.style === "technician"
      ? w.stats.technical
      : w.style === "highflyer"
        ? w.stats.aerial
        : w.stats.power;
  const floor = vocalFloor(promo.size);
  const weak = people.find((w) => keySkill(w) < floor);
  if (weak && rating >= 40) {
    rating *= tier === "small" ? 0.98 : 0.95;
    add(true, `The crowd got on ${weak.ringName}. The wrestling wasn't there.`, "bad");
  }

  if (tag && rating < 36) {
    add(true, "Four people and no structure. A tag match needs a plan.", "bad");
    structureFail = true;
  }
  add(tag && rating >= 55, "The hot tag saved it. That's how you book four people.", "good");
  add(inRing >= 58 && rating >= 50, "The wrestling was there. That's why they keep paying these people.", "good");
  add(rating >= 68, "That's the kind of match this office should be building around.", "good");
  add(agent >= 78 && rating >= 42 && !structureFail, "The match was put together well.", "good");
  add(kind === "house" && rating >= 40 && rating < 70, "A house-show match. The crowd got what they paid for.", "good");
  add(kind === "tv" && rating >= 54, "Solid television. That's a keep.", "good");
  add(rating >= 42 && rating < 54, "Nothing special. Nothing broken.", "neutral");
  add(rating < 32, "The lack of anything interesting happening was the problem.", "bad");

  const winnerW = seg.winnerId ? people.find((w) => w.id === seg.winnerId) : undefined;
  const loserW = winnerW ? people.find((w) => w.id !== winnerW.id) : undefined;
  const aimed = applyMatchAim({
    aim: aimOf(seg),
    plan: planOf(seg),
    people,
    minutes,
    inRing,
    rating,
    crowdIn: opts.crowdIn ?? 40,
    kind,
    winner: winnerW,
    loser: loserW,
  });
  inRing = aimed.inRing;
  rating = aimed.rating;
  for (const n of aimed.notes) add(true, n.text, n.tone);

  const pinned: AgentNote[] = [];
  for (const w of people) {
    if (seen(w) >= 58 && w.stats.psychology < 30) {
      if (minutes >= 10) {
        pinned.push(note(`${w.ringName} got over on the walkout. They don't have ten minutes in them.`, "bad"));
      } else if (minutes <= 8) {
        pinned.push(note(`${w.ringName} is a limited worker. Short and loud is the right call.`, "good"));
      }
    }
  }
  const hidden = people.find((w) => (w.stats.psychology >= 70 || w.stats.technical >= 72) && seen(w) <= 42);
  if (hidden && rating >= 48) {
    pinned.push(note(`${hidden.ringName} is better than this crowd knows. That's someone you could push.`, "good"));
  }
  const feud = feudForSegment(opts.feuds, promo.id, people.map((w) => w.id));
  if (feud) {
    const swing = feudSwing(feud, people.map((w) => w.id));
    if (swing) {
      rating += swing.delta;
      pinned.push(swing.note);
    }
  }
  const bookedSpots = seg.spots ?? [];
  if (bookedSpots.includes("stolen-finish")) {
    rating += 1.5;
    add(true, "They hit the other person's finish. The crowd noticed.", "good");
  }
  if (bookedSpots.includes("blood")) {
    if (aimOf(seg) === "comedy") {
      rating -= 2;
      add(true, "Color in a comedy match. That's the wrong note.", "bad");
    } else {
      rating += 1;
      add(true, "They juiced. The building saw it.", "good");
    }
  }
  const followed = followedSpots(feud?.direction?.spots, bookedSpots);
  if (followed === true) {
    rating += 1.5;
    add(true, "They hit the spots the writer asked for.", "good");
  } else if (followed === false) {
    add(true, "The writer asked for spots they didn't book.", "bad");
  }
  const storyDing = mainEventStoryPenalty(promo, people, opts.feuds, Boolean(opts.isMain));
  if (storyDing) {
    rating += storyDing.delta;
    pinned.push(storyDing.note);
  }
  if (opts.save) {
    const mgr = managerBoost(opts.save, people, false);
    rating += mgr.delta;
    for (const n of mgr.notes) pinned.push(note(n.text, n.tone));
  }

  rating += (promo.prestige - 36) * 0.05;
  const expect = showExpectation(promo.size, kind, roomPop);
  if (people.length >= 2 && rating < expect.bar && rating >= 22) {
    rating += (expect.bar - rating) * 0.35;
  }
  rating = clamp(Math.round(rating), 10, 99);
  inRing = clamp(Math.round(inRing), 8, 99);

  const floors = crowdFloors(promo.size, kind);
  const incoming = opts.crowdIn ?? 40;
  let crowd = incoming * 0.42 + inRing * 0.22 + avgPop * 0.16 + rating * 0.2;
  if (kind === "house") crowd -= 4;
  if (kind === "event") crowd += 5;
  crowd = clamp(Math.round(crowd), 12, 99);
  if (opts.save && people.length >= 2) {
    const memory = legacyMatchBoost(opts.save, promo.id, people, seg.minutes, kind, true);
    rating += memory.delta;
    crowd += memory.crowd;
    for (const text of memory.notes) pinned.push(note(text, text.includes("wanted more") ? "bad" : "good"));
  }
  rating = clamp(Math.round(rating), 10, 99);
  crowd = clamp(Math.round(crowd), 12, 99);
  add(crowd < floors.dead, "The crowd sat on their hands. Nothing here moved them.", "bad");
  add(crowd >= floors.hot, "The crowd was hot. They bought every nearfall.", "good");

  const vs = tag ? people.map((w) => w.ringName).join(" / ") : `${a.ringName} vs ${b.ringName}`;
  const winner = seg.winnerId ? people.find((w) => w.id === seg.winnerId) : undefined;
  const notes = winner ? `${vs}. ${winner.ringName} goes over.` : vs;

  return {
    rating,
    crowd,
    inRing,
    popularity: Math.round(avgPop),
    notes,
    agentNotes: [...pinned, ...pickNotes(cands, rating, minutes).filter((n) => !pinned.some((p) => p.text === n.text))],
    workers: perfs,
  };
}

export function rateAngle(opts: {
  seg: Segment;
  people: Wrestler[];
  promo: Promotion;
  kind: ShowKind;
  feuds?: Feud[];
  save?: GameSave;
  place?: string | null;
}): RatedSegment {
  const { seg, people, promo, kind } = opts;
  const place = opts.place?.trim() || null;
  const seen = (w: Wrestler) => readPop(w, place);
  const star = people[0];
  if (!star) {
    return {
      rating: 18,
      crowd: 12,
      inRing: 12,
      popularity: 0,
      notes: "Empty segment.",
      agentNotes: [note("You sent out nobody. Don't do that.", "bad")],
      workers: [],
    };
  }
  const other = people[1];
  const type = seg.angleType ?? "promo";
  const aim = angleAimOf(seg);
  const mic = micOf(star);
  const typeBoost: Record<string, number> = { promo: 4, interview: 2, video: 1, brawl: 6, hype: 3, plug: 2 };
  const popW = promo.ownerStyle === "entertainment" || promo.ownerStyle === "flashy" ? 0.62 : 0.55;
  const talkW = type === "brawl" ? 0.22 : 0.45;
  let rating =
    mic * talkW +
    seen(star) * popW +
    (typeBoost[type] ?? 2) +
    Math.min(7, seg.minutes * 0.32);
  if (type === "brawl") {
    const body = (star.stats.power + star.stats.toughness + (other ? (other.stats.power + other.stats.toughness) / 2 : 40)) / (other ? 2.5 : 2);
    rating = rating * 0.55 + body * 0.45;
  }
  if (aim === "heat" && star.alignment === "heel") rating += 5;
  if (aim === "heat" && star.alignment === "face") rating -= 6;
  if (aim === "get-over") rating += Math.max(-8, (mic - 48) * 0.18);
  if (aim === "insult" && !other) rating -= 8;
  if (aim === "call-out" && !other) rating -= 3;
  if (aim === "challenge" && other) rating += 3;
  if (aim === "put-over" && other) rating += Math.min(6, seen(other) * 0.06);
  if (aim === "debut" && seen(star) > 40) rating -= 2;
  if (kind === "house") rating -= 4;
  rating = clamp(rating + (promo.prestige - 40) * 0.05, 12, 99);
  const crowd = clamp(Math.round(rating * 0.65 + seen(star) * 0.25 - (kind === "house" ? 6 : 0)), 12, 96);
  const agentNotes: AgentNote[] = [];
  if (mic >= 70 && rating >= 58) agentNotes.push(note(`${star.ringName} can talk. That's a weapon.`, "good"));
  else if (mic < 38) agentNotes.push(note(`${star.ringName} is not a talker. Book the segment around that.`, "bad"));
  else agentNotes.push(note(`${star.ringName} · ${ANGLE_AIM_META[aim].label.toLowerCase()}.`, "neutral"));
  if (seen(star) < 18 && sizeTier(promo.size) !== "small") {
    agentNotes.push(note(place ? `${place} does not know ${star.ringName} yet.` : "The crowd was not invested. They don't know this person yet.", "bad"));
  }
  if (place && star.popularity >= 55 && seen(star) + 18 <= star.popularity) {
    agentNotes.push(note(`${star.ringName} is over at home. ${place} does not know them yet.`, "neutral"));
  }
  if (rating < 40) agentNotes.push(note("The lack of anything interesting happening was the problem.", "bad"));
  if (other && rating >= 58) agentNotes.push(note(`${other.ringName} in the segment gave it a second voice.`, "good"));
  const feud = feudForSegment(opts.feuds, promo.id, people.map((w) => w.id));
  if (feud) {
    const swing = feudSwing(feud, people.map((w) => w.id));
    if (swing) {
      rating = clamp(rating + swing.delta, 12, 99);
      agentNotes.push(swing.note);
    }
    if (aim === "advance-feud") rating = clamp(rating + 3, 12, 99);
  } else if (aim === "advance-feud") {
    rating = clamp(rating - 5, 12, 99);
    agentNotes.push(note("Booked as a feud chapter with no program covering these people.", "bad"));
  }
  if (opts.save) {
    const tagB = tagMatchBoost(opts.save, people);
    rating = clamp(rating * (0.7 + tagB.mult * 0.3), 12, 99);
    for (const n of tagB.notes) agentNotes.push(note(n.text, n.tone));
    const mgr = managerBoost(opts.save, people, true);
    rating = clamp(rating + mgr.delta, 12, 99);
    for (const n of mgr.notes) agentNotes.push(note(n.text, n.tone));
    if (type === "plug") {
      const boost = plugBoost(opts.save, seg.plugId);
      rating = clamp(rating + boost.delta, 12, 99);
      if (boost.note) agentNotes.push(note(boost.note, boost.delta >= 0 ? "good" : "bad"));
    }
    if (people.length >= 2) {
      const memory = legacyMatchBoost(opts.save, promo.id, people, seg.minutes, kind, false);
      rating = clamp(rating + memory.delta, 12, 99);
      for (const text of memory.notes) agentNotes.push(note(text, "good"));
    }
  }
  return {
    rating: Math.round(rating),
    crowd,
    inRing: Math.round(mic),
    popularity: seen(star),
    notes: `${star.ringName} · ${ANGLE_AIM_META[aim].label.toLowerCase()}. The building ${rating > 60 ? "leaned in" : "waited"}.`,
    agentNotes,
    workers: people.map((w) => ({
      id: w.id,
      name: w.ringName,
      performance: micOf(w),
      selling: sellingOf(w),
    })),
  };
}

export function matchFocusFor(kind: ShowKind, style: OwnerStyle): MatchFocus {
  if ((style === "flashy" || style === "entertainment") && kind !== "house") return "spotlight";
  if (style === "workrate") return "ensemble";
  if (style === "territory" || kind === "house") return "circus";
  return "regular";
}

export function showExpectation(size: PromotionSize, kind: ShowKind, popularity: number) {
  const sizeFloor =
    size === "school" ? 22 : size === "indie" ? 30 : size === "regional" ? 44 : size === "national" ? 58 : 70;
  const kindAdj = kind === "house" ? -6 : kind === "event" ? 6 : 0;
  // Judge a cold town on the draw it has. A hot town is not graded under its size.
  const draw = Math.round(sizeFloor * 0.45 + popularity * 0.55);
  const base = clamp(Math.min(sizeFloor, Math.max(18, draw)), 18, 78);
  const limp = clamp(base + kindAdj - 10, 12, 62);
  const hot = clamp(base + kindAdj + 14, limp + 12, 92);
  const bar = clamp(base + kindAdj, limp + 3, hot - 4);
  return { bar, hot, limp };
}

export function rateCard(
  results: { kind: "match" | "angle"; rating: number; minutes: number }[],
  kind: ShowKind,
  style: OwnerStyle = "territory",
) {
  const matches = results.filter((r) => r.kind === "match");
  const angles = results.filter((r) => r.kind === "angle");
  const matchRatings = matches.map((m) => m.rating);
  const focus = matchFocusFor(kind, style);
  let matchScore: number;
  if (focus === "spotlight") matchScore = focusSpotlight(matchRatings);
  else if (focus === "ensemble") matchScore = focusEnsemble(matchRatings);
  else if (focus === "circus") matchScore = focusCircus(matchRatings);
  else matchScore = focusRegular(matchRatings);
  const angleScore = angleFocus(angles.map((a) => a.rating));
  const mMin = matches.reduce((n, r) => n + r.minutes, 0);
  const aMin = angles.reduce((n, r) => n + r.minutes, 0);
  const total = mMin + aMin;
  let rating = total ? (matchScore * mMin + angleScore * aMin) / total : 28;
  if (!angles.length) rating = matchScore;
  if (!matches.length) rating = angleScore;
  if (kind === "tv" && total < 40) rating -= 6;
  if (kind === "event" && total < 70) rating -= 4;
  if (kind === "house" && total < 24) rating -= 3;
  if (!results.length) rating = 22;
  return clamp(Math.round(rating), 12, 99);
}

function focusCircus(ratings: number[]) {
  if (!ratings.length) return 28;
  if (ratings.length === 1) return ratings[0]!;
  const main = ratings[ratings.length - 1]!;
  const others = [...ratings.slice(0, -1)].sort((a, b) => b - a);
  const picked = [main, ...others.slice(0, 2)];
  return picked.reduce((n, x) => n + x, 0) / picked.length;
}

function focusEnsemble(ratings: number[]) {
  if (!ratings.length) return 28;
  if (ratings.length === 1) return ratings[0]!;
  const main = ratings[ratings.length - 1]!;
  const others = ratings.slice(0, -1);
  if (!others.length) return main;
  const best = Math.max(...others);
  const rest = others.filter((_, i) => i !== others.indexOf(best));
  let score = rest.length ? main * 0.4 + best * 0.4 + rest.reduce((n, x) => n + x, 0) / rest.length * 0.2 : main * 0.6 + best * 0.4;
  if (score >= 70) score += 2;
  return score;
}

function focusSpotlight(ratings: number[]) {
  if (!ratings.length) return 28;
  if (ratings.length === 1) return ratings[0]!;
  const main = ratings[ratings.length - 1]!;
  const rest = ratings.slice(0, -1);
  const avg = rest.reduce((n, x) => n + x, 0) / rest.length;
  let score = main * 0.9 + avg * 0.1;
  if (main < 40) score -= 4;
  return score;
}

function focusRegular(ratings: number[]) {
  if (!ratings.length) return 28;
  if (ratings.length === 1) return ratings[0]!;
  const main = ratings[ratings.length - 1]!;
  const others = ratings.slice(0, -1);
  if (!others.length) return main;
  const best = Math.max(...others);
  const rest = others.filter((_, i) => i !== others.indexOf(best));
  if (!rest.length) return main * 0.8 + best * 0.2;
  const restAvg = rest.reduce((n, x) => n + x, 0) / rest.length;
  return main * 0.7 + best * 0.2 + restAvg * 0.1;
}

function angleFocus(ratings: number[]) {
  if (!ratings.length) return 28;
  const sorted = [...ratings].sort((a, b) => b - a);
  if (sorted.length === 1) return sorted[0]!;
  if (sorted.length === 2) return sorted[0]! * 0.8 + sorted[1]! * 0.2;
  return sorted[0]! * 0.7 + sorted[1]! * 0.2 + sorted[2]! * 0.1;
}
