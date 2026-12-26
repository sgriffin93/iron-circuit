import { chance, clamp, mulberry32 } from "./rng";
import { farmsOf } from "./affiliations";
import { vacateIfHeld } from "./injuries";
import { retireAgeFor } from "./career";
import {
  STAT_KEYS,
  heOf,
  hisOf,
  type GameSave,
  type LookId,
  type StatKey,
  type Stats,
  type Style,
  type Wrestler,
} from "./types";

function hashId(id: string) {
  let n = 2166136261;
  for (let i = 0; i < id.length; i++) n = Math.imul(n ^ id.charCodeAt(i), 16777619);
  return n >>> 0;
}

function rngFor(w: { id: string }) {
  return mulberry32(hashId(w.id) ^ 0x51edae);
}

/** Hidden. Never print this number in the office. */
export function peakAgeFor(
  w: Pick<Wrestler, "id" | "style" | "lookId" | "gender" | "background">,
): number {
  const rng = rngFor(w);
  let lo = 30;
  let hi = 34;
  if (w.lookId === "veteran") {
    lo = 34;
    hi = 38;
  } else if (w.style === "highflyer" || w.lookId === "highflyer" || w.lookId === "lucha") {
    lo = 26;
    hi = 30;
  } else if (w.style === "technician") {
    lo = 32;
    hi = 36;
  } else if (w.style === "powerhouse" || w.style === "brawler") {
    lo = 32;
    hi = 37;
  } else if (w.lookId === "monster") {
    lo = 30;
    hi = 35;
  }
  if (w.gender === "woman" && (w.style === "highflyer" || w.lookId === "lucha" || w.lookId === "highflyer")) {
    lo -= 1;
    hi -= 1;
  }
  const bg = (w.background ?? "").toLowerCase();
  if (/gymnast|tumbling|dive/.test(bg)) {
    lo -= 1;
    hi -= 1;
  }
  if (/catch|territory/.test(bg)) {
    lo += 1;
    hi += 2;
  }
  if (/football/.test(bg)) {
    lo += 1;
    hi += 1;
  }
  const peak = lo + Math.floor(rng() * Math.max(1, hi - lo + 1));
  return clamp(peak, 24, 42);
}

export function bornOn(w: Pick<Wrestler, "id">): { bornMonth: number; bornDay: number } {
  const rng = rngFor(w);
  rng();
  rng();
  return {
    bornMonth: 1 + Math.floor(rng() * 12),
    bornDay: 1 + Math.floor(rng() * 28),
  };
}

export function yearsPastPeak(w: Wrestler) {
  const peak = w.peakAge ?? peakAgeFor(w);
  return w.age - peak;
}

export function hydratePeaks(s: GameSave) {
  for (const w of Object.values(s.wrestlers ?? {})) {
    if (!w.peakAge) w.peakAge = peakAgeFor(w);
    if (!w.bornMonth || !w.bornDay) {
      const b = bornOn(w);
      if (!w.bornMonth) w.bornMonth = b.bornMonth;
      if (!w.bornDay) w.bornDay = b.bornDay;
    }
    if (w.peakDeclines == null) w.peakDeclines = 0;
  }
}

const FLOOR: Record<StatKey, number> = {
  power: 12,
  technical: 12,
  aerial: 8,
  charisma: 14,
  stamina: 12,
  psychology: 18,
  toughness: 14,
};

function dropStat(w: Wrestler, key: StatKey, n: number) {
  if (n <= 0) return 0;
  const before = w.stats[key];
  w.stats[key] = clamp(before - n, FLOOR[key], 99);
  return before - w.stats[key];
}

/** One birthday past peak. Slow. Aerial and stamina go first. Psychology holds. */
export function applyPeakDecline(w: Wrestler, rng: () => number): Partial<Stats> | null {
  const past = yearsPastPeak(w);
  if (past <= 0) {
    if (past === 0 && w.stats.psychology < 90 && chance(rng, 0.45)) {
      w.stats.psychology = clamp(w.stats.psychology + 1, 8, 99);
      return { psychology: -1 };
    }
    return null;
  }
  const flyer = w.style === "highflyer" || w.lookId === "highflyer" || w.lookId === "lucha";
  const dropped: Partial<Stats> = {};
  const take = (key: StatKey, n: number) => {
    const d = dropStat(w, key, n);
    if (d) dropped[key] = d;
  };

  take("aerial", flyer ? (chance(rng, 0.7) ? 2 : 1) : chance(rng, 0.55) ? 1 : 0);
  take("stamina", chance(rng, 0.62 + Math.min(0.25, past * 0.02)) ? 1 : 0);
  if (past >= 2 && chance(rng, 0.4)) take("power", 1);
  if (past >= 4 && chance(rng, 0.32)) take("toughness", 1);
  if (past >= 6 && chance(rng, 0.22)) take("technical", 1);
  if (past >= 8 && chance(rng, 0.16)) take("charisma", 1);
  if (past <= 5 && w.stats.psychology < 92 && chance(rng, 0.35)) {
    w.stats.psychology = clamp(w.stats.psychology + 1, 8, 99);
  } else if (past >= 12 && chance(rng, 0.2)) {
    take("psychology", 1);
  }

  if (!Object.keys(dropped).length) return null;
  w.peakDeclines = (w.peakDeclines ?? 0) + 1;
  return dropped;
}

export function ageWorkNote(w: Wrestler): string | null {
  const past = yearsPastPeak(w);
  const his = hisOf(w);
  if (past >= 10) return `${w.ringName} is starting to show ${his} age.`;
  if (past >= 4 && (w.style === "highflyer" || w.lookId === "highflyer" || w.lookId === "lucha")) {
    return `${w.ringName} is starting to pick ${his} spots. That's age.`;
  }
  if (past >= 6) return `${w.ringName} is starting to show ${his} age. The long matches are getting harder.`;
  return null;
}

function onOurPaper(s: GameSave, w: Wrestler) {
  const home = w.contract?.promotionId;
  if (home === s.companyId) return true;
  return farmsOf(s, s.companyId).some((f) => f.id === home);
}

function ageOut(s: GameSave, w: Wrestler, rng: () => number) {
  if (w.retired || w.dead || w.celebrity || w.prospect || w.legend || w.isPlayer) return;
  const at = retireAgeFor(w);
  if (w.age < at) return;
  const past = w.age - at;
  if (!chance(rng, Math.min(0.72, 0.22 + past * 0.1))) return;
  const ours = onOurPaper(s, w);
  const home = w.contract?.promotionId;
  w.retired = true;
  w.contract.exclusive = false;
  w.contract.weeksRemaining = 0;
  w.contract.monthsRemaining = 0;
  w.contract.monthlySalary = 0;
  w.contract.promotionId = "";
  vacateIfHeld(s, w);
  for (const promo of Object.values(s.promotions)) {
    if (!promo.rosterIds.includes(w.id)) continue;
    promo.rosterIds = promo.rosterIds.filter((id) => id !== w.id);
  }
  if (!ours && home !== s.companyId) return;
  s.news.unshift({
    id: `retire-${w.id}-${s.year}`,
    week: s.week,
    year: s.year,
    headline: `${w.ringName} retired`,
    body: `${w.ringName} is ${w.age}. The office took the name off the roster.`,
    kind: "rumor",
    source: "The Circuit",
    desk: "business",
  });
}

export function tickBirthdays(s: GameSave, rng: () => number) {
  hydratePeaks(s);
  for (const w of Object.values(s.wrestlers ?? {})) {
    if (w.dead) continue;
    if ((w.bornMonth ?? 0) !== s.month || (w.bornDay ?? 0) !== s.day) continue;
    w.age += 1;
    ageOut(s, w, rng);
    if (w.retired) continue;
    const dropped = applyPeakDecline(w, rng);
    if (!dropped || !onOurPaper(s, w)) continue;
    const aerial = dropped.aerial ?? 0;
    const stamina = dropped.stamina ?? 0;
    const total = STAT_KEYS.reduce((n, k) => n + (dropped[k] ?? 0), 0);
    if (total < 1) continue;
    if (w.popularity < 16 && aerial + stamina < 2) continue;
    s.news.unshift({
      id: `age-${w.id}-${s.year}`,
      week: s.week,
      year: s.year,
      headline:
        aerial >= 2
          ? `Is ${w.ringName} slowing down?`
          : `${w.ringName} turns ${w.age}`,
      body:
        aerial >= 1 || stamina >= 1
          ? `People around ${w.ringName} say ${heOf(w)}'s starting to show ${hisOf(w)} age. Nobody's calling it an injury. It's just time.`
          : `${w.ringName} turned ${w.age} today. Quiet one. No party, no announcement.`,
      kind: "rumor",
      source: "The Circuit",
      desk: "rumor",
    });
  }
}

export function stylePeakBand(style: Style, lookId: LookId) {
  if (lookId === "veteran") return [34, 38] as const;
  if (style === "highflyer" || lookId === "highflyer" || lookId === "lucha") return [26, 30] as const;
  if (style === "technician") return [32, 36] as const;
  if (style === "powerhouse" || style === "brawler") return [32, 37] as const;
  return [30, 34] as const;
}
