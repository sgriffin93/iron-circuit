import { clamp } from "./rng";
import type { BookerHabit, Division, PromotionSize, Show, ShowKind, StatKey, Title, Wrestler } from "./types";

/** How over a worker can get in front of this company's audience. */
export function sizeCap(size: PromotionSize) {
  if (size === "school") return 42;
  if (size === "indie") return 58;
  if (size === "regional") return 72;
  if (size === "national") return 84;
  return 96;
}

export type Station = "unimportant" | "lower" | "mid" | "upper" | "main";

export const STATION_COPY: Record<Station, string> = {
  unimportant: "Not over",
  lower: "Lower card",
  mid: "Midcard",
  upper: "Upper card",
  main: "Main event",
};

export function stationCopy(w: Pick<Wrestler, "popularity" | "momentum" | "experience">) {
  return STATION_COPY[stationOf(w)];
}

/** Cities where the number is not the home number. Highest first. */
export function areaLine(holder: PopHolder) {
  const rows = Object.entries(holder.areaPop ?? {}).filter(([, n]) => n > 0);
  if (!rows.length) return null;
  rows.sort((a, b) => b[1] - a[1]);
  return rows
    .slice(0, 3)
    .map(([city, n]) => `${city} ${n}`)
    .join(" · ");
}

/** What the office planned for this reign. Null until a plan exists. */
export function reignCopy(title: Pick<Title, "weeksHeld" | "reignWeeks">) {
  const held = title.weeksHeld ?? 0;
  const plan = title.reignWeeks;
  if (plan == null || plan <= 0) return null;
  if (held >= plan) return `Held ${held} weeks. The reign is open.`;
  return `Held ${held} of ${plan} weeks. The pencil will not move it yet.`;
}

/** Where the crowd has them. Wins below this line do not make a name. */
export function stationOf(w: Pick<Wrestler, "popularity" | "momentum" | "experience">): Station {
  if (w.popularity < 22 && w.momentum < 42 && w.experience < 10) return "unimportant";
  if (w.popularity >= 74 || (w.popularity >= 62 && w.momentum >= 68)) return "main";
  if (w.popularity >= 56) return "upper";
  if (w.popularity >= 36) return "mid";
  return "lower";
}

type PopHolder = { popularity: number; areaPop?: Record<string, number> };

/** Home number, or the city a loop is in. Overseas starts under the home number. */
export function standingKey(show: Pick<Show, "abroad">) {
  const city = show.abroad?.trim();
  return city || null;
}

export function readPop(holder: PopHolder, key: string | null) {
  if (!key) return holder.popularity;
  return holder.areaPop?.[key] ?? Math.max(8, Math.round(holder.popularity * 0.45));
}

export function addPop(holder: PopHolder, key: string | null, delta: number) {
  if (!delta) return;
  if (!key) {
    holder.popularity = clamp(holder.popularity + delta, 1, 99);
    return;
  }
  if (!holder.areaPop) holder.areaPop = {};
  const cur = holder.areaPop[key] ?? Math.max(8, Math.round(holder.popularity * 0.45));
  holder.areaPop[key] = clamp(cur + delta, 1, 99);
}

export function popGain(
  w: Wrestler,
  here: number,
  rating: number,
  ctx: {
    size: PromotionSize;
    kind: ShowKind;
    viewers: number;
    wonFall: boolean;
    partner: boolean;
    titleWin: boolean;
    feudHot: boolean;
    main: boolean;
  },
) {
  if (w.celebrity || w.prospect || w.dead || w.retired) return 0;
  const cap = sizeCap(ctx.size);
  if (here >= cap) return 0;
  if (w.momentum < 24 && !ctx.titleWin) return 0;
  const station = stationOf(w);
  if (station === "unimportant" && !ctx.titleWin && !ctx.feudHot && rating < 86) return 0;
  if (ctx.kind !== "house" && ctx.viewers > 0 && ctx.viewers < 8000 && here >= 48 && !ctx.titleWin) return 0;
  if (w.momentum < 38 && !ctx.titleWin && !ctx.feudHot && rating < 88) return 0;
  if (ctx.partner && rating < 80 && !ctx.titleWin && !ctx.feudHot) return 0;
  if (ctx.titleWin) return 1;
  if (rating >= 92 && here < cap - 1 && w.momentum >= 55) return 1;
  if (rating >= 84 && here < Math.min(cap, 74) && w.momentum >= 45) return 1;
  if ((ctx.feudHot || ctx.main) && rating >= 76 && here < Math.min(cap, 64) && w.momentum >= 42) return 1;
  if (rating >= 74 && here < Math.min(cap, 52) && w.momentum >= 34) return 1;
  if (rating >= 62 && here < Math.min(cap, 34) && w.momentum >= 26) return 1;
  return 0;
}

export function grantPop(
  w: Wrestler,
  key: string | null,
  rating: number,
  ctx: {
    size: PromotionSize;
    kind: ShowKind;
    viewers: number;
    wonFall: boolean;
    partner: boolean;
    titleWin: boolean;
    feudHot: boolean;
    main: boolean;
  },
  week: number,
) {
  const here = readPop(w, key);
  const bump = popGain(w, here, rating, ctx);
  if (!bump) return 0;
  if (!ctx.titleWin && w.lastPopWeek != null && week - w.lastPopWeek < 3) return 0;
  addPop(w, key, bump);
  w.lastPopWeek = week;
  return bump;
}

export function touchMomentum(
  w: Wrestler,
  week: number,
  ctx: {
    wonFall: boolean;
    partnerWin: boolean;
    lost: boolean;
    squash: boolean;
    protect: boolean;
    rating: number;
    titleWin: boolean;
    feudHot: boolean;
    main: boolean;
    beatStar: boolean;
  },
) {
  if (w.celebrity || w.dead) return;
  const station = stationOf(w);
  if (ctx.wonFall || ctx.partnerWin) {
    let n = ctx.partnerWin ? 2 : ctx.squash ? 2 : 4;
    if (station === "unimportant") n = ctx.rating >= 82 || ctx.beatStar || ctx.titleWin ? 4 : 1;
    if (ctx.titleWin && ctx.wonFall) n += 5;
    if (ctx.feudHot) n += 3;
    if (ctx.main && ctx.wonFall) n += 2;
    w.momentum = clamp(w.momentum + n, 0, 100);
    if (ctx.titleWin || ctx.feudHot || ctx.rating >= 80 || (ctx.main && ctx.wonFall)) w.lastHeatWeek = week;
    return;
  }
  if (!ctx.lost) return;
  let n = station === "main" || station === "upper" ? 3 : 1;
  if (ctx.squash && w.popularity >= 48) n += 6;
  if (ctx.protect) n = Math.min(n, 1);
  w.momentum = clamp(w.momentum - n, 0, 100);
}

/** Nothing hot for a month. Momentum comes off. */
export function fadeMomentum(w: Wrestler, week: number) {
  if (w.dead || w.retired || w.celebrity) return;
  if (w.lastHeatWeek == null) w.lastHeatWeek = week;
  if (week - w.lastHeatWeek < 5) return;
  if (w.momentum <= 18) return;
  w.momentum = clamp(w.momentum - 2, 0, 100);
}

const LEARN: StatKey[] = ["technical", "psychology", "aerial", "stamina", "power", "charisma", "toughness"];

function styleKey(w: Wrestler): StatKey {
  if (w.style === "highflyer") return "aerial";
  if (w.style === "technician") return "technical";
  if (w.style === "powerhouse" || w.style === "brawler" || w.lookId === "striker") return "power";
  return "psychology";
}

function pastBest(w: Wrestler) {
  const line = w.peakAge ?? 34;
  return w.age > line;
}

export function learnFromWork(w: Wrestler, opponents: Wrestler[], kind: "match" | "angle", minutes: number, rating: number, roll: number) {
  if (w.celebrity || w.prospect || w.dead || w.retired) return;
  const unit = kind === "match" ? (minutes >= 8 ? 2 : 1) : minutes >= 3 ? 1 : 0;
  if (unit) {
    w.expBank = (w.expBank ?? 0) + unit;
    if (w.expBank >= 14) {
      w.experience = Math.min(80, w.experience + 1);
      w.expBank -= 14;
    }
  }
  const longEnough = kind === "match" ? minutes >= 5 : minutes >= 3;
  if (!longEnough || rating < 46) return;
  let p = w.age <= 27 ? 0.16 : w.age <= 32 ? 0.1 : 0.05;
  if (pastBest(w)) p *= 0.3;
  if (roll > p) return;
  const preferred = kind === "angle" ? ("charisma" as StatKey) : styleKey(w);
  const better = LEARN.find((key) => opponents.some((o) => o.stats[key] >= w.stats[key] + 4));
  const key = better ?? preferred;
  const ceiling = pastBest(w) ? 62 : w.age <= 28 ? 80 : 72;
  if (w.stats[key] >= ceiling) return;
  w.stats[key] = clamp(w.stats[key] + 1, 8, 99);
}

/** Planned reign, in weeks. Hotshot shortens it. It does not end the reign next week. */
export function planSpan(division: Division, habit: BookerHabit, productReign: "long" | "hot" | "either", roll: number) {
  const tag = division === "tag" || division === "womens-tag";
  let weeks = tag ? 18 : division === "womens" ? 24 : 30;
  if (habit === "hotshot") weeks = Math.round(weeks * 0.62);
  else if (habit === "long-reigns") weeks = Math.round(weeks * 1.65);
  else if (habit === "safe" || habit === "stars") weeks = Math.round(weeks * 1.12);
  else if (habit === "fifty") weeks = Math.round(weeks * 0.85);
  if (productReign === "hot") weeks = Math.round(weeks * 0.8);
  else if (productReign === "long") weeks = Math.round(weeks * 1.25);
  weeks += Math.round((roll - 0.5) * 8);
  const min = habit === "hotshot" ? (tag ? 10 : 14) : 8;
  return clamp(weeks, min, 96);
}

function rollOf(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

export function ensureReign(title: Title, habit: BookerHabit, productReign: "long" | "hot" | "either") {
  if (title.reignWeeks != null && title.reignWeeks > 0) return;
  const span = planSpan(title.division, habit, productReign, rollOf(`${title.id}:${title.holderId ?? "vacant"}`));
  title.reignWeeks = (title.weeksHeld ?? 0) + span;
}

export function reignOpen(weeksHeld: number | null, plan: number | null) {
  if (plan == null || weeksHeld == null) return false;
  return weeksHeld >= plan;
}

export function prestigeOnChange(title: Title, weeksHeld: number, rating: number) {
  let n = title.prestige;
  if (weeksHeld < 6) n -= 2;
  else if (weeksHeld < 10) n -= 1;
  else if (weeksHeld >= 26 && rating >= 74) n += 1;
  else if (weeksHeld >= 16 && rating >= 82) n += 1;
  title.prestige = clamp(n, 8, 99);
}

export function prestigeOnDefense(title: Title, rating: number) {
  if (rating < 86) return;
  if ((title.weeksHeld ?? 0) < 8) return;
  if ((title.weeksHeld ?? 0) % 12 !== 0) return;
  title.prestige = clamp(title.prestige + 1, 8, 99);
}

/** Pay follows the number, one step per band. */
export function payForOverness(w: Wrestler) {
  if (w.celebrity || w.retired || !w.contract?.exclusive) return null;
  if (!w.contract.promotionId) return null;
  const band = w.popularity >= 85 ? 4 : w.popularity >= 70 ? 3 : w.popularity >= 55 ? 2 : w.popularity >= 40 ? 1 : 0;
  if (band <= (w.payBand ?? 0)) return null;
  w.payBand = band;
  const bump = 160 + band * 140;
  if (w.contract.monthlySalary > 0) w.contract.monthlySalary += bump;
  else w.contract.appearanceFee += Math.round(bump / 4);
  return `${w.ringName} costs more. Popularity is ${w.popularity}. Pay moved.`;
}

export function retireAgeFor(w: Wrestler) {
  let n = 50;
  if (w.style === "highflyer" || w.lookId === "highflyer" || w.lookId === "lucha") n = 44;
  else if (w.style === "technician") n = 54;
  else if (w.style === "powerhouse" || w.style === "brawler" || w.lookId === "monster") n = 52;
  if (w.lookId === "veteran") n += 3;
  const roll = Math.floor(rollOf(`${w.id}:retire`) * 4);
  n += roll;
  if (w.popularity >= 74) n += 3;
  if (w.popularity >= 88) n += 2;
  return n;
}
