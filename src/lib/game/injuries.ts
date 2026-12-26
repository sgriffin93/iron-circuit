import { addMark } from "./biography";
import { pushMail } from "./mail";
import { chance, clamp, irand, pick, uid } from "./rng";
import { staffWithRole } from "./staff";
import { pruneUnits } from "./teams";
import type {
  GameSave,
  Injury,
  InjuryGrade,
  InjuryKind,
  InjuryPart,
  Show,
  Segment,
  StatKey,
  Wrestler,
} from "./types";

function moneyLine(n: number) {
  return `$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}

function rosterHere(s: GameSave, promotionId = s.companyId) {
  return Object.values(s.wrestlers).filter((w) => w.contract.promotionId === promotionId && !w.dead);
}

export const GRADE_LABEL: Record<InjuryGrade, string> = {
  niggle: "Niggle",
  minor: "Minor",
  moderate: "Moderate",
  serious: "Serious",
  severe: "Severe",
  career: "Career-threatening",
};

export const GRADE_BLURB: Record<InjuryGrade, string> = {
  niggle: "Minor. They can still wrestle.",
  minor: "A few weeks. Angles maybe. Do not book them in a match.",
  moderate: "Months, not weeks. Surgery can shorten it.",
  serious: "Long layoff. Fans will notice they are gone.",
  severe: "Up to a year. Lasting effects.",
  career: "Doctors say this can end the career.",
};

export const PART_LABEL: Record<InjuryPart, string> = {
  head: "Head",
  neck: "Neck",
  back: "Back",
  shoulder: "Shoulder",
  arm: "Arm",
  elbow: "Elbow",
  wrist: "Wrist",
  hand: "Hand",
  ribs: "Ribs",
  body: "Body",
  knee: "Knee",
  leg: "Leg",
  ankle: "Ankle",
  foot: "Foot",
  groin: "Groin",
};

export const INJURY_KINDS: InjuryKind[] = [
  { id: "stinger", name: "Stinger", part: "neck", grade: "niggle", minDays: 3, maxDays: 10, surgery: false, surgeryRisk: 0, canWork: true, canAngle: true, careerChance: 0 },
  { id: "laceration", name: "Bad laceration", part: "head", grade: "niggle", minDays: 3, maxDays: 8, surgery: false, surgeryRisk: 0, canWork: true, canAngle: true, careerChance: 0 },
  { id: "jammed-thumb", name: "Jammed thumb", part: "hand", grade: "niggle", minDays: 5, maxDays: 12, surgery: false, surgeryRisk: 0, canWork: true, canAngle: true, careerChance: 0 },
  { id: "hip-pointer", name: "Hip pointer", part: "body", grade: "niggle", minDays: 7, maxDays: 14, surgery: false, surgeryRisk: 0, canWork: true, canAngle: true, careerChance: 0 },
  { id: "bruised-ribs", name: "Bruised ribs", part: "ribs", grade: "niggle", minDays: 7, maxDays: 16, surgery: false, surgeryRisk: 0, canWork: true, canAngle: true, careerChance: 0 },

  { id: "ankle-sprain", name: "Sprained ankle", part: "ankle", grade: "minor", minDays: 14, maxDays: 28, surgery: false, surgeryRisk: 0, canWork: false, canAngle: true, careerChance: 0 },
  { id: "concussion-mild", name: "Concussion", part: "head", grade: "minor", minDays: 10, maxDays: 21, surgery: false, surgeryRisk: 0, canWork: false, canAngle: false, careerChance: 0.01 },
  { id: "shoulder-strain", name: "Shoulder strain", part: "shoulder", grade: "minor", minDays: 14, maxDays: 28, surgery: false, surgeryRisk: 0, canWork: false, canAngle: true, careerChance: 0 },
  { id: "wrist-sprain", name: "Sprained wrist", part: "wrist", grade: "minor", minDays: 14, maxDays: 28, surgery: false, surgeryRisk: 0, canWork: true, canAngle: true, careerChance: 0 },
  { id: "mcl-sprain", name: "Sprained MCL", part: "knee", grade: "minor", minDays: 16, maxDays: 32, surgery: false, surgeryRisk: 0, canWork: false, canAngle: true, careerChance: 0 },
  { id: "broken-nose", name: "Broken nose", part: "head", grade: "minor", minDays: 21, maxDays: 35, surgery: true, surgeryRisk: 12, canWork: false, canAngle: true, careerChance: 0 },
  { id: "dislocated-finger", name: "Dislocated finger", part: "hand", grade: "minor", minDays: 14, maxDays: 21, surgery: false, surgeryRisk: 0, canWork: true, canAngle: true, careerChance: 0 },

  { id: "broken-hand", name: "Broken hand", part: "hand", grade: "moderate", minDays: 42, maxDays: 70, surgery: true, surgeryRisk: 18, canWork: false, canAngle: true, careerChance: 0 },
  { id: "separated-shoulder", name: "Separated shoulder", part: "shoulder", grade: "moderate", minDays: 42, maxDays: 84, surgery: true, surgeryRisk: 22, canWork: false, canAngle: true, careerChance: 0 },
  { id: "torn-meniscus", name: "Torn meniscus", part: "knee", grade: "moderate", minDays: 42, maxDays: 90, surgery: true, surgeryRisk: 20, canWork: false, canAngle: true, careerChance: 0.01 },
  { id: "broken-orbital", name: "Broken orbital", part: "head", grade: "moderate", minDays: 28, maxDays: 56, surgery: true, surgeryRisk: 25, canWork: false, canAngle: false, careerChance: 0 },
  { id: "broken-ribs", name: "Broken ribs", part: "ribs", grade: "moderate", minDays: 35, maxDays: 63, surgery: false, surgeryRisk: 0, canWork: false, canAngle: true, careerChance: 0 },
  { id: "hernia", name: "Sports hernia", part: "groin", grade: "moderate", minDays: 42, maxDays: 84, surgery: true, surgeryRisk: 16, canWork: false, canAngle: true, careerChance: 0 },
  { id: "high-ankle", name: "High ankle sprain", part: "ankle", grade: "moderate", minDays: 42, maxDays: 70, surgery: false, surgeryRisk: 0, canWork: false, canAngle: true, careerChance: 0 },

  { id: "torn-biceps", name: "Torn biceps", part: "arm", grade: "serious", minDays: 90, maxDays: 150, surgery: true, surgeryRisk: 22, canWork: false, canAngle: true, careerChance: 0.02 },
  { id: "broken-arm", name: "Broken arm", part: "arm", grade: "serious", minDays: 84, maxDays: 140, surgery: true, surgeryRisk: 18, canWork: false, canAngle: true, careerChance: 0 },
  { id: "rotator", name: "Torn rotator cuff", part: "shoulder", grade: "serious", minDays: 120, maxDays: 180, surgery: true, surgeryRisk: 24, canWork: false, canAngle: true, careerChance: 0.02 },
  { id: "herniated-disc", name: "Herniated disc", part: "back", grade: "serious", minDays: 90, maxDays: 180, surgery: true, surgeryRisk: 32, canWork: false, canAngle: true, careerChance: 0.05 },
  { id: "broken-fibula", name: "Broken fibula", part: "leg", grade: "serious", minDays: 84, maxDays: 140, surgery: true, surgeryRisk: 20, canWork: false, canAngle: true, careerChance: 0.01 },
  { id: "elbow-ucl", name: "Torn UCL", part: "elbow", grade: "serious", minDays: 120, maxDays: 180, surgery: true, surgeryRisk: 26, canWork: false, canAngle: true, careerChance: 0.01 },

  { id: "acl", name: "Torn ACL", part: "knee", grade: "severe", minDays: 180, maxDays: 300, surgery: true, surgeryRisk: 22, canWork: false, canAngle: true, careerChance: 0.04 },
  { id: "achilles", name: "Ruptured Achilles", part: "ankle", grade: "severe", minDays: 210, maxDays: 300, surgery: true, surgeryRisk: 24, canWork: false, canAngle: true, careerChance: 0.06 },
  { id: "torn-pec", name: "Torn pectoral", part: "body", grade: "severe", minDays: 150, maxDays: 240, surgery: true, surgeryRisk: 22, canWork: false, canAngle: true, careerChance: 0.02 },
  { id: "compound-leg", name: "Compound fracture of the leg", part: "leg", grade: "severe", minDays: 180, maxDays: 270, surgery: true, surgeryRisk: 30, canWork: false, canAngle: true, careerChance: 0.1 },
  { id: "cervical", name: "Cervical injury", part: "neck", grade: "severe", minDays: 180, maxDays: 365, surgery: true, surgeryRisk: 38, canWork: false, canAngle: false, careerChance: 0.22 },

  { id: "neck-career", name: "Career-threatening neck injury", part: "neck", grade: "career", minDays: 270, maxDays: 720, surgery: true, surgeryRisk: 42, canWork: false, canAngle: false, careerChance: 0.62 },
  { id: "spine-career", name: "Spinal injury", part: "back", grade: "career", minDays: 300, maxDays: 730, surgery: true, surgeryRisk: 45, canWork: false, canAngle: false, careerChance: 0.55 },
  { id: "concussion-career", name: "Post-concussion syndrome", part: "head", grade: "career", minDays: 180, maxDays: 540, surgery: false, surgeryRisk: 0, canWork: false, canAngle: false, careerChance: 0.5 },
  { id: "knee-destroyed", name: "Destroyed knee", part: "knee", grade: "career", minDays: 270, maxDays: 540, surgery: true, surgeryRisk: 35, canWork: false, canAngle: true, careerChance: 0.42 },
];

const GRADE_WEIGHT: Record<InjuryGrade, number> = {
  niggle: 38,
  minor: 30,
  moderate: 18,
  serious: 9,
  severe: 4,
  career: 0.55,
};

export function daysLine(n: number) {
  const d = Math.max(0, Math.round(n));
  if (d <= 11) return `${d} day${d === 1 ? "" : "s"}`;
  const w = Math.max(1, Math.round(d / 7));
  if (w < 9) return `${w} week${w === 1 ? "" : "s"}`;
  const m = Math.max(1, Math.round(d / 30));
  return `${m} month${m === 1 ? "" : "s"}`;
}

export function activeInjury(w: Wrestler | null | undefined) {
  const inj = w?.injury;
  if (!inj || inj.status === "healed") return null;
  return inj;
}

export function isRetired(w: Wrestler) {
  return Boolean(w.retired) || w.injury?.status === "retired";
}

export function canBookMatch(w: Wrestler) {
  if (w.dead || isRetired(w)) return false;
  if ((w.awayDays ?? 0) > 0) return false;
  if ((w.combat?.campDays ?? 0) > 0 && !w.combat?.canWork) return false;
  if ((w.mediaOutDays ?? 0) > 0 && !w.mediaCanWork) return false;
  const inj = activeInjury(w);
  if (!inj) return true;
  return inj.canWork;
}

export function canBookAngle(w: Wrestler) {
  if (w.dead || isRetired(w)) return false;
  if ((w.awayDays ?? 0) > 0) return false;
  if ((w.combat?.campDays ?? 0) > 0 && !w.combat?.canWork && !w.combat?.canAngle) return false;
  if ((w.mediaOutDays ?? 0) > 0 && !w.mediaCanWork && !w.mediaCanAngle) return false;
  const inj = activeInjury(w);
  if (!inj) return true;
  return inj.canWork || inj.canAngle;
}

export function isOnShelf(w: Wrestler) {
  if (w.dead || isRetired(w)) return true;
  if ((w.awayDays ?? 0) > 0) return true;
  if ((w.combat?.campDays ?? 0) > 0 && !w.combat?.canWork) return true;
  if ((w.mediaOutDays ?? 0) > 0 && !w.mediaCanWork) return true;
  const inj = activeInjury(w);
  return Boolean(inj && !inj.canWork);
}

export function rustOf(w: Wrestler) {
  return clamp(w.ringRust ?? 0, 0, 100);
}

export function rustMult(w: Wrestler) {
  const n = rustOf(w);
  if (n < 12) return 1;
  return clamp(1 - n / 240, 0.58, 1);
}

export function hurtMult(w: Wrestler) {
  const inj = activeInjury(w);
  if (!inj || !inj.canWork) return 1;
  if (inj.grade === "minor") return 0.9;
  return 0.94;
}

export function absencesOf(s: GameSave, promotionId = s.companyId) {
  return rosterHere(s, promotionId).filter(
    (w) => isOnShelf(w) || isRetired(w) || activeInjury(w) || (w.mediaOutDays ?? 0) > 0 || (w.combat?.campDays ?? 0) > 0 || (w.awayDays ?? 0) > 0,
  );
}

export function surgeryCost(inj: Injury, size: string) {
  const base =
    inj.grade === "minor"
      ? 2800
      : inj.grade === "moderate"
        ? 8200
        : inj.grade === "serious"
          ? 18500
          : inj.grade === "severe"
            ? 36000
            : inj.grade === "career"
              ? 62000
              : 0;
  const scale = size === "global" ? 1.4 : size === "national" ? 1.15 : size === "regional" ? 1 : 0.7;
  return Math.round(base * scale);
}

export function canOperate(s: GameSave, w: Wrestler) {
  const inj = activeInjury(w);
  if (!inj || inj.surgeryDone || !inj.surgeryOffered) return false;
  if (inj.status === "retired" || w.retired) return false;
  if (inj.daysLeft < 21) return false;
  return true;
}

export function doctorOf(s: GameSave, promoId = s.companyId) {
  return staffWithRole(s, promoId, "doctor") ?? null;
}

export function surgeryRiskOf(s: GameSave, inj: Injury, promoId = s.companyId) {
  let n = inj.surgeryRisk;
  const doc = doctorOf(s, promoId);
  if (!doc) n += 16;
  else {
    const promo = s.promotions[promoId];
    if (promo?.size === "national" || promo?.size === "global") n -= 10;
    else if (promo?.size === "regional") n -= 5;
    else n -= 2;
  }
  return clamp(n, 6, 72);
}

export function syncInjuredWeeks(w: Wrestler) {
  const inj = activeInjury(w);
  if (w.dead || isRetired(w)) {
    w.injuredWeeks = 99;
    return;
  }
  if (!inj) {
    w.injuredWeeks = 0;
    return;
  }
  if (inj.canWork) {
    w.injuredWeeks = 0;
    return;
  }
  w.injuredWeeks = Math.max(1, Math.ceil(inj.daysLeft / 7));
}

function kindByGrade(grade: InjuryGrade, rng: () => number) {
  const pool = INJURY_KINDS.filter((k) => k.grade === grade);
  return pick(rng, pool);
}

function rollGrade(rng: () => number, hardness: number, toughness: number, age: number) {
  const weights = { ...GRADE_WEIGHT };
  if (hardness > 0) {
    weights.niggle *= 0.7;
    weights.minor *= 0.85;
    weights.moderate *= 1.2;
    weights.serious *= 1.35 + hardness;
    weights.severe *= 1.4 + hardness;
    weights.career *= 1.2 + hardness * 0.4;
  }
  if (toughness >= 72) {
    weights.serious *= 0.7;
    weights.severe *= 0.6;
    weights.career *= 0.55;
  } else if (toughness < 38) {
    weights.moderate *= 1.15;
    weights.serious *= 1.25;
    weights.severe *= 1.2;
  }
  if (age >= 38) {
    weights.serious *= 1.2;
    weights.severe *= 1.25;
    weights.career *= 1.35;
  }
  const total = Object.values(weights).reduce((n, v) => n + v, 0);
  let r = rng() * total;
  for (const g of Object.keys(weights) as InjuryGrade[]) {
    r -= weights[g];
    if (r <= 0) return g;
  }
  return "minor" as InjuryGrade;
}

function rollVariance(rng: () => number): Injury["variance"] {
  const n = rng();
  if (n < 0.18) return "fast";
  if (n < 0.78) return "on-time";
  return "slow";
}

function applyVariance(days: number, variance: Injury["variance"], rng: () => number) {
  if (variance === "fast") return Math.max(3, Math.round(days * (0.62 + rng() * 0.2)));
  if (variance === "slow") return Math.round(days * (1.18 + rng() * 0.28));
  return days;
}

export function hydrateWrestlerHealth(w: Wrestler) {
  if (w.ringRust === undefined) w.ringRust = 0;
  if (w.idleDays === undefined) w.idleDays = 0;
  if (w.retired === undefined) w.retired = false;
  if (w.injury === undefined) w.injury = null;
  if (!Array.isArray(w.injuryLog)) w.injuryLog = [];
  syncInjuredWeeks(w);
}

function archiveInjury(w: Wrestler, inj: Injury) {
  if (!w.injuryLog) w.injuryLog = [];
  w.injuryLog.unshift({ ...inj });
  w.injuryLog = w.injuryLog.slice(0, 10);
}

export function vacateIfHeld(s: GameSave, w: Wrestler) {
  for (const t of Object.values(s.titles)) {
    if (t.holderId !== w.id && t.partnerId !== w.id) continue;
    t.holderId = null;
    t.partnerId = null;
    t.weeksHeld = 0;
  }
}

function retireInRing(s: GameSave, w: Wrestler, inj: Injury, rng: () => number, note?: string) {
  w.retired = true;
  inj.status = "retired";
  inj.retired = true;
  inj.careerEnding = true;
  inj.daysLeft = 0;
  w.injury = inj;
  archiveInjury(w, inj);
  syncInjuredWeeks(w);
  vacateIfHeld(s, w);
  pruneUnits(s, rng);
  w.morale = clamp(w.morale - 18, 8, 100);
  addMark(w, s.year, s.month, "injury", `Career ended on a ${inj.name.toLowerCase()}.`, s.promotions);
  if (w.contract.promotionId === s.companyId) {
    s.news.unshift({
      id: uid("inj", rng),
      week: s.week,
      year: s.year,
      headline: `${w.ringName} career is over`,
      body:
        note ??
        `Doctors will not clear ${w.ringName}. ${inj.name}. Career-ending injury.`,
      kind: "injury",
      source: "Medical",
      desk: "business",
    });
    s.halt = {
      kind: "injury",
      title: `${w.ringName} career is over`,
      body: `${inj.name}. They will not wrestle again.`,
      wrestlerId: w.id,
    };
  }
}

function returnPop(grade: InjuryGrade, career: boolean) {
  if (career) return { pop: 16, mom: 28 };
  if (grade === "severe") return { pop: 8, mom: 16 };
  if (grade === "serious") return { pop: 5, mom: 12 };
  if (grade === "moderate") return { pop: 3, mom: 8 };
  if (grade === "minor") return { pop: 1, mom: 3 };
  return { pop: 0, mom: 0 };
}

function healInjury(s: GameSave, w: Wrestler, inj: Injury, rng: () => number) {
  const career = inj.careerEnding || inj.grade === "career";
  if (career) {
    const miracle = chance(rng, inj.surgeryOutcome === "success" ? 0.22 : 0.12);
    if (!miracle) {
      retireInRing(s, w, inj, rng);
      return;
    }
  }
  inj.status = "healed";
  inj.daysLeft = 0;
  archiveInjury(w, inj);
  w.injury = null;
  const bump = returnPop(inj.grade, career);
  if (bump.pop) {
    w.popularity = clamp(w.popularity + bump.pop + (career ? irand(rng, 0, 6) : 0), 1, 99);
    w.momentum = clamp(w.momentum + bump.mom, 0, 100);
    w.morale = clamp(w.morale + (career ? 22 : 8), 10, 100);
  }
  w.condition = clamp(w.condition + 18, 20, 100);
  syncInjuredWeeks(w);
  if (career) {
    addMark(
      w,
      s.year,
      s.month,
      "injury",
      `Came back from a career-threatening ${inj.name.toLowerCase()}.`,
      s.promotions,
    );
  } else if (inj.grade === "serious" || inj.grade === "severe" || inj.grade === "moderate") {
    addMark(w, s.year, s.month, "injury", `Returned from a ${inj.name.toLowerCase()}.`, s.promotions);
  }
  if (w.contract.promotionId === s.companyId) {
    const rust = rustOf(w);
    const rustBit =
      rust >= 40
        ? ` Ring rust ${Math.round(rust)}.`
        : rust >= 18
          ? ` Some ring rust. It comes off if you book them.`
          : "";
    if (career) {
      s.news.unshift({
        id: uid("inj", rng),
        week: s.week,
        year: s.year,
        headline: `${w.ringName} is cleared`,
        body: `${w.ringName} is cleared after ${inj.name}. ${daysLine(inj.daysServed)} out. The crowd will react.${rustBit}`,
        kind: "injury",
        source: "The Circuit",
        desk: "results",
      });
      s.halt = {
        kind: "injury",
        title: `${w.ringName} is cleared`,
        body: `Career-threatening ${inj.name.toLowerCase()}. They are cleared.`,
        wrestlerId: w.id,
      };
    } else if (inj.grade === "moderate" || inj.grade === "serious" || inj.grade === "severe") {
      s.news.unshift({
        id: uid("inj", rng),
        week: s.week,
        year: s.year,
        headline: `${w.ringName} is cleared`,
        body: `${w.ringName} is back from injury. ${inj.name}. ${daysLine(inj.daysServed)} out.${rustBit}`,
        kind: "injury",
        source: "Medical",
        desk: "business",
      });
    }
  }
}

function decaySkills(w: Wrestler, inj: Injury, rng: () => number) {
  if (inj.daysServed < 56) return;
  if (inj.daysServed % 7 !== 0) return;
  const weeks = Math.floor(inj.daysServed / 7);
  const hit = (key: StatKey, every: number, amount = 1) => {
    if (weeks % every !== 0) return;
    if (!chance(rng, 0.72)) return;
    w.stats[key] = clamp(w.stats[key] - amount, 8, 99);
  };
  hit("aerial", 2);
  hit("stamina", 3);
  hit("power", 4);
  hit("technical", 5);
  if (inj.daysServed >= 84) hit("psychology", 8);
  if (inj.grade === "career" || inj.grade === "severe") hit("toughness", 10);
}

function tickRust(w: Wrestler, inj: Injury | null) {
  const rust = rustOf(w);
  if (inj && !inj.canWork) {
    if (inj.daysServed >= 84) w.ringRust = clamp(rust + (inj.daysServed % 7 === 0 ? 2 : 0), 0, 100);
    else if (inj.daysServed >= 28) w.ringRust = clamp(rust + (inj.daysServed % 7 === 0 ? 1 : 0), 0, 100);
    return;
  }
  const idle = w.idleDays ?? 0;
  if (idle >= 90 && idle % 7 === 0) w.ringRust = clamp(rust + 1, 0, 86);
}

export function workOffRust(w: Wrestler, minutes: number) {
  w.idleDays = 0;
  const burn = Math.max(3, Math.round(minutes * 0.7));
  w.ringRust = clamp(rustOf(w) - burn, 0, 100);
}

function buildInjury(s: GameSave, w: Wrestler, kind: InjuryKind, rng: () => number, show?: Show): Injury {
  const variance = rollVariance(rng);
  let days = irand(rng, kind.minDays, kind.maxDays);
  days = applyVariance(days, variance, rng);
  const careerEnding = kind.grade === "career" || chance(rng, kind.careerChance);
  return {
    id: uid("inj", rng),
    wrestlerId: w.id,
    kindId: kind.id,
    name: kind.name,
    part: kind.part,
    grade: kind.grade,
    daysTotal: days,
    daysLeft: days,
    daysServed: 0,
    canWork: Boolean(kind.canWork && (kind.grade === "niggle" || (kind.grade === "minor" && !careerEnding))),
    canAngle: kind.canAngle && kind.grade !== "career",
    surgeryOffered: kind.surgery && days >= 21,
    surgeryRisk: kind.surgeryRisk,
    surgeryDone: false,
    surgeryOutcome: "none",
    careerEnding,
    retired: false,
    variance,
    status: "out",
    sourceShowId: show?.id,
    sourceShowName: show?.name,
    startedYear: s.year,
    startedMonth: s.month,
    startedDay: s.day,
  };
}

export function inflictInjury(
  s: GameSave,
  w: Wrestler,
  rng: () => number,
  opts?: { show?: Show; kind?: InjuryKind; hardness?: number },
) {
  if (w.dead || isRetired(w)) return null;
  const current = activeInjury(w);
  if (current && !current.canWork) return null;
  const hardness = opts?.hardness ?? 0;
  const kind = opts?.kind ?? kindByGrade(rollGrade(rng, hardness, w.stats.toughness, w.age), rng);
  if (current && current.canWork) {
    current.daysLeft += irand(rng, 4, 14);
    current.daysTotal += 8;
    if (kind.grade !== "niggle" && GRADE_WEIGHT[kind.grade] <= GRADE_WEIGHT.moderate) {
      const next = buildInjury(s, w, kind, rng, opts?.show);
      archiveInjury(w, current);
      w.injury = next;
      syncInjuredWeeks(w);
      return next;
    }
    syncInjuredWeeks(w);
    return current;
  }
  const inj = buildInjury(s, w, kind, rng, opts?.show);
  if (inj.canWork) inj.status = "limited";
  w.injury = inj;
  w.condition = clamp(w.condition - (inj.grade === "niggle" ? 8 : inj.grade === "minor" ? 16 : 28), 8, 100);
  w.morale = clamp(w.morale - (inj.careerEnding ? 14 : inj.grade === "niggle" ? 2 : 6), 8, 100);
  syncInjuredWeeks(w);
  if (inj.careerEnding && chance(rng, 0.55)) {
    inj.daysLeft = irand(rng, 14, 28);
    inj.daysTotal = inj.daysLeft;
  }
  if (w.contract.promotionId === s.companyId) {
    const doc = doctorOf(s, s.companyId);
    const when = daysLine(inj.daysLeft);
    const pace =
      inj.variance === "fast"
        ? " Medical thinks they may return early."
        : inj.variance === "slow"
          ? " This type often runs long."
          : "";
    s.news.unshift({
      id: uid("inj", rng),
      week: s.week,
      year: s.year,
      headline: inj.careerEnding
        ? `${w.ringName} — career in question`
        : `${w.ringName} hurt${opts?.show ? ` at ${opts.show.name}` : ""}`,
      body: `${w.ringName}: ${inj.name}. ${GRADE_LABEL[inj.grade]}. ${
        inj.canWork ? "They can still work. Do not push it." : `Out ${when}.`
      }${inj.canAngle && !inj.canWork ? " Angles only." : ""}${
        inj.surgeryOffered ? ` Surgery is available.` : ""
      }${doc ? ` ${doc.name} has the report.` : ""}${pace}`,
      kind: "injury",
      source: "Medical",
      desk: "business",
    });
    if (inj.surgeryOffered) {
      pushMail(s, rng, {
        from: doc?.name ?? "Medical",
        title: `Surgery: ${w.ringName}`,
        preview: `${inj.name}. Risk ${surgeryRiskOf(s, inj)}%.`,
        body: `${w.ringName}. ${inj.name}. Surgery can cut the remaining time by up to three-quarters and can limit lasting damage. If it fails, they stay out longer and keep more of the damage. Risk is ${surgeryRiskOf(s, inj)} percent. Cost ${moneyLine(surgeryCost(inj, s.promotions[s.companyId]?.size ?? "indie"))}. Not available with less than three weeks left on the report.`,
        tone: "bad",
        kind: "office",
        wrestlerId: w.id,
      });
    }
    if (inj.careerEnding || inj.grade === "career") {
      s.halt = {
        kind: "injury",
        title: `${w.ringName} is in medical`,
        body: `${inj.name}. Career-threatening. Needs a decision today.`,
        wrestlerId: w.id,
      };
    }
  }
  return inj;
}

export function rollMatchInjury(
  s: GameSave,
  w: Wrestler,
  seg: Segment,
  show: Show,
  rng: () => number,
  others: Wrestler[],
) {
  if (w.dead || isRetired(w) || w.celebrity) return null;
  const hardcore = seg.matchAim === "hardcore" || /hardcore|no dq|cage|ladder|tables/i.test(seg.stipulation);
  const bloody = (seg.spots ?? []).includes("blood");
  let p =
    show.kind === "house"
      ? 0.018
      : show.kind === "tv"
        ? 0.032
        : 0.048;
  if (hardcore) p += show.kind === "house" ? 0.05 : 0.08;
  if (bloody) p += 0.02;
  if (seg.minutes >= 18) p += 0.01;
  if (w.condition < 36) p += 0.02;
  if (w.age >= 38) p += 0.012;
  if (w.age >= 44) p += 0.012;
  p *= clamp(1.15 - w.stats.toughness / 140, 0.45, 1.55);
  const unsafe = others.filter((o) => o.id !== w.id && o.stats.psychology < 36 && o.experience < 28);
  if (unsafe.length) p += 0.015;
  const working = activeInjury(w)?.canWork;
  if (working) p += 0.04;
  if (!chance(rng, p)) return null;
  return inflictInjury(s, w, rng, { show, hardness: (hardcore ? 1 : 0) + (bloody ? 0.35 : 0) });
}

export function authorizeSurgery(s: GameSave, wrestlerId: string, rng: () => number) {
  const w = s.wrestlers[wrestlerId];
  if (!w || !canOperate(s, w)) return false;
  const inj = w.injury!;
  const promo = s.promotions[s.companyId];
  if (!promo) return false;
  const cost = surgeryCost(inj, promo.size);
  if (s.role === "owner") {
    if (promo.money < cost) return false;
    promo.money -= cost;
    s.money = promo.money;
  } else {
    if (s.showBudget < cost) return false;
    s.showBudget -= cost;
  }
  const risk = surgeryRiskOf(s, inj);
  const doc = doctorOf(s);
  inj.surgeryDone = true;
  inj.status = "surgery";
  const fail = chance(rng, risk / 100);
  if (fail) {
    inj.surgeryOutcome = "fail";
    const add = Math.round(inj.daysLeft * (0.25 + rng() * 0.35));
    inj.daysLeft += add;
    inj.daysTotal += add;
    inj.variance = "slow";
    if (inj.grade === "serious" && chance(rng, 0.12)) inj.careerEnding = true;
    if (inj.grade === "severe" && chance(rng, 0.18)) inj.careerEnding = true;
    if (inj.grade === "career") inj.careerEnding = true;
    w.morale = clamp(w.morale - 10, 8, 100);
    if (w.contract.promotionId === s.companyId) {
      s.news.unshift({
        id: uid("inj", rng),
        week: s.week,
        year: s.year,
        headline: `${w.ringName} surgery went wrong`,
        body: `${doc?.name ?? "Medical"} operated on ${w.ringName}'s ${inj.name.toLowerCase()}. It failed. Time out is now ${daysLine(inj.daysLeft)}, not less.`,
        kind: "injury",
        source: "Medical",
        desk: "business",
      });
    }
  } else {
    inj.surgeryOutcome = "success";
    const cut = 0.25 + rng() * 0.5;
    inj.daysLeft = Math.max(14, Math.round(inj.daysLeft * (1 - cut)));
    inj.variance = inj.variance === "slow" ? "on-time" : "fast";
    w.morale = clamp(w.morale + 6, 10, 100);
    if (w.contract.promotionId === s.companyId) {
      s.news.unshift({
        id: uid("inj", rng),
        week: s.week,
        year: s.year,
        headline: `${w.ringName} surgery succeeded`,
        body: `${doc?.name ?? "Medical"} operated. It worked. ${w.ringName} is out ${daysLine(inj.daysLeft)} instead of the original report.`,
        kind: "injury",
        source: "Medical",
        desk: "business",
      });
    }
  }
  inj.status = "out";
  syncInjuredWeeks(w);
  return true;
}

export function tickInjuries(s: GameSave, rng: () => number) {
  for (const w of Object.values(s.wrestlers)) {
    hydrateWrestlerHealth(w);
    if (w.dead) continue;
    w.idleDays = (w.idleDays ?? 0) + 1;
    const inj = activeInjury(w);
    tickRust(w, inj);
    if (!inj) {
      if (!isRetired(w) && w.injuredWeeks > 0) w.injuredWeeks = Math.max(0, w.injuredWeeks - (s.day % 7 === 1 ? 1 : 0));
      continue;
    }
    if (inj.status === "retired") continue;
    decaySkills(w, inj, rng);
    if (inj.variance === "fast" && chance(rng, 0.04)) inj.daysLeft = Math.max(0, inj.daysLeft - 1);
    if (inj.variance === "slow" && chance(rng, 0.03)) inj.daysLeft += irand(rng, 1, 3);
    inj.daysLeft = Math.max(0, inj.daysLeft - 1);
    inj.daysServed += 1;
    if (inj.careerEnding && inj.daysTotal <= 45 && inj.daysServed >= 12) {
      retireInRing(s, w, inj, rng);
      continue;
    }
    if (inj.daysLeft <= 0) healInjury(s, w, inj, rng);
    else syncInjuredWeeks(w);
  }
}

export function applyShowInjuries(s: GameSave, show: Show, segs: Segment[], rng: () => number) {
  const headlines: string[] = [];
  for (const seg of segs) {
    const people = seg.workerIds.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
    for (const w of people) {
      if (seg.kind === "match") workOffRust(w, seg.minutes);
      else workOffRust(w, Math.max(2, Math.round(seg.minutes * 0.35)));
      const dangerous = seg.kind === "match" || seg.angleType === "brawl";
      if (!dangerous) continue;
      const hit = rollMatchInjury(s, w, seg, show, rng, people);
      if (hit) {
        headlines.push(
          hit.careerEnding
            ? `${w.ringName} — ${hit.name}. Career in question.`
            : `${w.ringName} is hurt. ${hit.name}. ${daysLine(hit.daysLeft)}.`,
        );
      }
    }
  }
  return headlines;
}

export function seedOpeningInjuries(s: GameSave, rng: () => number) {
  if (Object.values(s.wrestlers).some((w) => activeInjury(w))) return;
  const hwa = s.promotions.hwa;
  if (hwa) {
    const local = hwa.rosterIds
      .map((id) => s.wrestlers[id])
      .filter((w): w is Wrestler => Boolean(w) && !w.dead && w.id.startsWith("loc-") && w.popularity < 22)
      .sort((a, b) => a.popularity - b.popularity)[0];
    if (local) {
      const kind = INJURY_KINDS.find((k) => k.id === "torn-meniscus") ?? INJURY_KINDS.find((k) => k.grade === "moderate")!;
      const inj = inflictInjury(s, local, rng, { kind });
      if (inj && local.contract.promotionId !== s.companyId) {
        s.news = s.news.filter((n) => n.headline.indexOf(local.ringName) === -1 || n.kind !== "injury");
        s.halt = s.halt?.wrestlerId === local.id ? null : s.halt;
        s.memos = (s.memos ?? []).filter((m) => m.wrestlerId !== local.id);
      }
    }
  }
}

export function hydrateInjuries(s: GameSave, rng: () => number) {
  for (const w of Object.values(s.wrestlers ?? {})) hydrateWrestlerHealth(w);
  const any = Object.values(s.wrestlers ?? {}).some((w) => activeInjury(w) || (w.injuryLog && w.injuryLog.length));
  if (!any) seedOpeningInjuries(s, rng);
}

export function injuryLine(w: Wrestler) {
  if (isRetired(w)) return "Retired from the ring";
  const inj = activeInjury(w);
  if (!inj) {
    const rust = rustOf(w);
    if (rust >= 40) return `Ring rust ${Math.round(rust)}`;
    return "";
  }
  const left = daysLine(inj.daysLeft);
  if (inj.canWork) return `${inj.name} · working through it · ${left}`;
  if (inj.status === "surgery") return `${inj.name} · post-op · ${left}`;
  return `${inj.name} · ${GRADE_LABEL[inj.grade]} · ${left} left`;
}

export function varianceLine(inj: Injury) {
  if (inj.variance === "fast") return "Ahead of the original report.";
  if (inj.variance === "slow") return "Behind the original report.";
  return "On the original timetable.";
}
