import { hasTrait } from "./personality";
import { pushMail } from "./mail";
import { inflictInjury, INJURY_KINDS } from "./injuries";
import { seedContract } from "./contracts";
import { assignMissingPortraits } from "./portrait";
import { dressRingNames } from "./ring-names";
import { chance, clamp, irand, pick, uid } from "./rng";
import { NEWS_CAP } from "./types";
import type {
  AthleticMark,
  AthleticSport,
  BoutMethod,
  CombatBout,
  CombatCard,
  CombatLevel,
  CombatOrg,
  CombatOrgKind,
  CombatSport,
  GameSave,
  GymKind,
  OwnerStyle,
  Promotion,
  WeightClass,
  Wrestler,
} from "./types";

export const SPORT_LABEL: Record<AthleticSport, string> = {
  mma: "MMA",
  boxing: "Boxing",
  kickboxing: "Kickboxing",
  "muay-thai": "Muay Thai",
  bjj: "Jiu-jitsu",
  judo: "Judo",
  freestyle: "Freestyle",
  greco: "Greco-Roman",
  folkstyle: "Folkstyle",
  "amateur-boxing": "Amateur boxing",
  football: "Football",
  gymnastics: "Gymnastics",
  softball: "Softball",
  track: "Track",
  lifting: "Lifting",
  cheer: "Cheer / tumbling",
};

export const LEVEL_LABEL: Record<CombatLevel, string> = {
  "high-school": "High school",
  college: "College",
  regional: "Regional",
  national: "National",
  games: "The Games",
  pro: "Pro",
};

export const WEIGHT_LABEL: Record<WeightClass, string> = {
  straw: "Straw",
  fly: "Fly",
  bantam: "Bantam",
  feather: "Feather",
  light: "Light",
  welter: "Welter",
  middle: "Middle",
  lhw: "Light heavy",
  hw: "Heavy",
};

export const WEIGHT_LBS: Record<WeightClass, { men: number; women: number }> = {
  straw: { men: 115, women: 115 },
  fly: { men: 125, women: 125 },
  bantam: { men: 135, women: 135 },
  feather: { men: 145, women: 145 },
  light: { men: 155, women: 145 },
  welter: { men: 170, women: 145 },
  middle: { men: 185, women: 145 },
  lhw: { men: 205, women: 145 },
  hw: { men: 265, women: 145 },
};

export function lbsOf(w: Wrestler, sport?: CombatSport | null) {
  const wt = legalWeight(sport ?? w.combat?.sport ?? "mma", w);
  return w.gender === "woman" ? WEIGHT_LBS[wt].women : WEIGHT_LBS[wt].men;
}

export function lbsLine(w: Wrestler) {
  const wt = w.combat?.weight ?? weightOf(w);
  return `${WEIGHT_LABEL[wt]} · ${lbsOf(w, w.combat?.sport)} lb`;
}

export const ORG_KIND_LABEL: Record<CombatOrgKind, string> = {
  mma: "MMA",
  boxing: "Boxing",
  kick: "Striking",
  amateur: "Amateur",
  games: "The Games",
  college: "Collegiate",
};

export const BOUT_PHASE_LABEL: Record<CombatBout["status"], string> = {
  offer: "Offer out",
  camp: "In camp",
  "weigh-in": "Weigh-in",
  fight: "Fight night",
  done: "In the books",
  declined: "Passed",
  "missed-weight": "Missed weight",
  cancelled: "Scratched",
};

export const COMBAT_ORGS: CombatOrg[] = [
  {
    id: "cagework",
    name: "Cagework",
    shortName: "Cagework",
    kind: "mma",
    city: "Las Vegas, NV",
    prestige: 92,
    notes: "Major MMA. Exclusive contracts.",
  },
  {
    id: "westgate",
    name: "Westgate Fighting",
    shortName: "Westgate",
    kind: "mma",
    city: "Albuquerque, NM",
    prestige: 58,
    notes: "Regional MMA. Small purses.",
  },
  {
    id: "crown-bell",
    name: "Crown & Bell",
    shortName: "Crown",
    kind: "boxing",
    city: "London",
    prestige: 78,
    notes: "Boxing. Twelve rounds.",
  },
  {
    id: "pacific-muay",
    name: "Pacific Muay",
    shortName: "Pacific",
    kind: "kick",
    city: "Long Beach, CA",
    prestige: 54,
    notes: "Muay Thai. Five rounds. Elbows are legal.",
  },
  {
    id: "summit",
    name: "Summit Games",
    shortName: "Summit",
    kind: "games",
    city: "Rotating",
    prestige: 96,
    notes: "Every four years. Age limits. Amateur rules for the mat sports. Boxing is looser.",
  },
  {
    id: "collegiate",
    name: "National Collegiate Wrestling",
    shortName: "Collegiate",
    kind: "college",
    city: "Des Moines, IA",
    prestige: 52,
    notes: "College wrestling. Eligibility and weight rules.",
  },
  {
    id: "harbor-judo",
    name: "Harbor Judo",
    shortName: "Harbor",
    kind: "amateur",
    city: "Seattle, WA",
    prestige: 44,
    notes: "Judo. They send people to the Games.",
  },
  {
    id: "catch-alliance",
    name: "Catch Alliance",
    shortName: "Catch",
    kind: "amateur",
    city: "Lancaster, PA",
    prestige: 48,
    notes: "Catch wrestling. It feeds MMA and the territory.",
  },
  {
    id: "circuit-worlds",
    name: "Circuit Worlds",
    shortName: "Worlds",
    kind: "amateur",
    city: "Rotating",
    prestige: 72,
    notes: "Every September. Amateur. Yearly worlds for folkstyle, freestyle, greco, judo, and amateur boxing. Not the Games.",
  },
];

const NAMED_MARKS: Record<string, AthleticMark[]> = {
  "cecillo-white": [{ sport: "freestyle", level: "games", title: "Summit gold, freestyle 74kg", year: 2024, medal: "gold" }],
  "travis-black": [{ sport: "folkstyle", level: "college", title: "All-American, 197", year: 2015, medal: null }],
  "chicken-tender": [{ sport: "folkstyle", level: "high-school", title: "State runner-up, 285", year: 2018, medal: "silver" }],
  "joe-kanazaki": [{ sport: "judo", level: "college", title: "Collegiate judo, -81kg", year: 2022, medal: null }],
  "leo-brandt": [{ sport: "kickboxing", level: "regional", title: "West coast kickboxing, 3-1", year: 2024, medal: null }],
  "lazarus-chokes": [
    { sport: "bjj", level: "national", title: "National jiu-jitsu, black belt", year: 2023, medal: "gold" },
    { sport: "mma", level: "pro", title: "Regional MMA 4-1", year: 2025, medal: null },
  ],
  "anika-shah": [{ sport: "muay-thai", level: "regional", title: "Muay Thai, 6-2", year: 2023, medal: null }],
  "mina-cruz": [{ sport: "judo", level: "national", title: "National judo, -57kg", year: 2021, medal: "silver" }],
  "kt-edwards": [{ sport: "folkstyle", level: "high-school", title: "State champion, 132", year: 2016, medal: "gold" }],
  "alex-jones": [{ sport: "greco", level: "national", title: "Swedish national greco", year: 2018, medal: "bronze" }],
  "brick-hollis": [{ sport: "folkstyle", level: "college", title: "College starter, 184", year: 2004, medal: null }],
  "hammer-nash": [{ sport: "amateur-boxing", level: "regional", title: "Golden gloves, heavy", year: 2012, medal: "gold" }],
  "rex-calder": [{ sport: "football", level: "college", title: "College football, starting linebacker", year: 2012, medal: null }],
  "cal-boone": [{ sport: "football", level: "high-school", title: "High-school football, all-conference", year: 2024, medal: null }],
  "dee-marks": [{ sport: "kickboxing", level: "regional", title: "Regional kickboxing, 4-1", year: 2024, medal: null }],
  "gia-west": [{ sport: "cheer", level: "college", title: "College tumbling", year: 2018, medal: null }],
  "dax-hollow": [
    { sport: "football", level: "college", title: "College football, starting tight end", year: 2018, medal: null },
    { sport: "lifting", level: "regional", title: "Amateur lifting", year: 2020, medal: null },
  ],
  "big-boi-bryce": [{ sport: "football", level: "college", title: "College football, starting tackle", year: 2006, medal: null }],
  "lark-bennett": [{ sport: "gymnastics", level: "college", title: "College gymnastics, vault", year: 2022, medal: null }],
  "holiday-mars": [{ sport: "cheer", level: "college", title: "College cheer, tumbling", year: 2012, medal: null }],
  "nico-hart": [{ sport: "kickboxing", level: "regional", title: "Regional kickboxing, 5-1", year: 2021, medal: null }],
  "cass-orion": [{ sport: "folkstyle", level: "college", title: "College wrestling, 133", year: 2021, medal: null }],
  "oren-vale": [{ sport: "track", level: "college", title: "College track, 400 hurdles", year: 2022, medal: null }],
  "solange-reed": [
    { sport: "softball", level: "college", title: "College softball, cleanup", year: 2014, medal: null },
    { sport: "lifting", level: "regional", title: "Amateur lifting", year: 2016, medal: null },
  ],
  "yara-flint": [{ sport: "folkstyle", level: "high-school", title: "State placer, 170", year: 2015, medal: "bronze" }],
};

const OPPONENTS = [
  "Ray Calderon",
  "Nico Prado",
  "Ellis Ward",
  "Jonah Pike",
  "Dario Voss",
  "Kenji Sato",
  "Omar Gentry",
  "Willis Crane",
  "Pavel Orlov",
  "Mateo Ruiz",
  "Sienna Park",
  "Inez Calder",
  "Ruth Keene",
  "Marisol Vega",
  "Quinn Harlow",
  "Tasha Boone",
];

export function orgUrl(id: string) {
  return `/orgs/${id}.jpg?v=1`;
}

export function orgsOf(s: GameSave): CombatOrg[] {
  return Object.values(s.combatOrgs ?? {}).sort((a, b) => b.prestige - a.prestige);
}

export function boutsOf(s: GameSave) {
  return s.combatBouts ?? [];
}

export function openFightOffers(s: GameSave, promoId = s.companyId) {
  return boutsOf(s).filter((b) => b.status === "offer" && b.promotionId === promoId);
}

export function campBouts(s: GameSave, promoId = s.companyId) {
  return boutsOf(s).filter(
    (b) => (b.status === "camp" || b.status === "weigh-in" || b.status === "fight") && b.promotionId === promoId,
  );
}

export function worldCamps(s: GameSave) {
  return boutsOf(s).filter((b) => b.status === "camp" || b.status === "weigh-in" || b.status === "fight");
}

export function isFighting(w: Wrestler) {
  return (w.combat?.campDays ?? 0) > 0;
}

export function fightLine(w: Wrestler) {
  if (!isFighting(w)) return "";
  const days = w.combat?.campDays ?? 0;
  if (w.combat?.canWork) return `In camp. Still bookable. ${days} day${days === 1 ? "" : "s"} out.`;
  if (w.combat?.canAngle) return `In camp. Angles only. Back in ${days} day${days === 1 ? "" : "s"}.`;
  return `In camp. Out. Back in ${days} day${days === 1 ? "" : "s"}.`;
}

export function athleticLine(w: Wrestler) {
  const marks = w.athletic ?? [];
  if (!marks.length) return "";
  return marks.map((m) => m.title).join(" · ");
}

export function desireLine(n: number) {
  if (n >= 80) return "They will leave for a fight unless you stop them.";
  if (n >= 55) return "They want a fight.";
  if (n >= 30) return "They will take a fight if the money is right.";
  return "They are not looking for a fight.";
}

export function recordLine(w: Wrestler) {
  const c = w.combat;
  if (!c) return "";
  const fights = c.wins + c.losses + c.draws;
  if (!fights) return athleticLine(w);
  return `${c.wins}-${c.losses}-${c.draws}${c.kos ? ` · ${c.kos} stoppages` : ""}`;
}

export function jumpersOf(s: GameSave) {
  return Object.values(s.wrestlers).filter((w) => w.athleteJump && !w.dead && !w.contract.promotionId);
}

function cardOf(w: Wrestler): CombatCard {
  if (w.combat) return w.combat;
  const card: CombatCard = {
    desire: 12,
    sport: null,
    orgId: null,
    weight: weightOf(w),
    wins: 0,
    losses: 0,
    draws: 0,
    kos: 0,
    campDays: 0,
    canWork: true,
    canAngle: true,
    amateur: true,
    gamesEligible: true,
    notes: "",
  };
  w.combat = card;
  return card;
}

export function weightOf(w: Wrestler): WeightClass {
  const woman = w.gender === "woman";
  if (w.lookId === "monster" || w.stats.power >= 88) return woman ? "feather" : "hw";
  if (w.lookId === "powerhouse" || w.stats.power >= 78) return woman ? "feather" : "lhw";
  if (w.lookId === "highflyer" || w.lookId === "lucha") return woman ? "straw" : "feather";
  if (w.stats.power >= 68) return woman ? "bantam" : "middle";
  if (w.stats.power >= 56) return woman ? "fly" : "welter";
  return woman ? "straw" : "light";
}

function legalWeight(sport: CombatSport, w: Wrestler): WeightClass {
  let wt = w.combat?.weight ?? weightOf(w);
  if (w.gender === "woman" && (sport === "mma" || sport === "boxing" || sport === "kickboxing" || sport === "muay-thai")) {
    if (wt === "hw" || wt === "lhw" || wt === "middle" || wt === "welter") wt = "feather";
    if (wt === "light") wt = "bantam";
  }
  return wt;
}

export function ageLegal(sport: CombatSport, level: CombatLevel, age: number) {
  if (level === "high-school") return age >= 16 && age <= 18;
  if (level === "college") return age >= 18 && age <= 24;
  if (level === "games") {
    if (sport === "amateur-boxing" || sport === "boxing") return age >= 19 && age <= 40;
    return age >= 18 && age <= 35;
  }
  if (sport === "mma") return age >= 18 && age <= 42;
  if (sport === "boxing") return age >= 18 && age <= 45;
  return age >= 18 && age <= 44;
}

function campShape(sport: CombatSport, level: CombatLevel, org?: CombatOrg) {
  if (level === "games") {
    const rounds = sport === "amateur-boxing" ? 3 : sport === "judo" ? 5 : 2;
    return { camp: 84, canWork: false, canAngle: false, rounds };
  }
  if (level === "college") return { camp: 21, canWork: false, canAngle: true, rounds: 2 };
  if (sport === "mma") {
    const title = (org?.prestige ?? 0) >= 80;
    return { camp: 49, canWork: false, canAngle: true, rounds: title ? 5 : 3 };
  }
  if (sport === "boxing") {
    const championship = (org?.prestige ?? 0) >= 75;
    return { camp: 63, canWork: false, canAngle: false, rounds: championship ? 12 : 10 };
  }
  if (sport === "kickboxing" || sport === "muay-thai") return { camp: 35, canWork: false, canAngle: true, rounds: 5 };
  if (sport === "judo") return { camp: 21, canWork: false, canAngle: true, rounds: 5 };
  if (sport === "amateur-boxing") return { camp: 21, canWork: false, canAngle: true, rounds: 3 };
  if (sport === "folkstyle" || sport === "freestyle" || sport === "greco" || sport === "bjj") {
    return { camp: 21, canWork: false, canAngle: true, rounds: 2 };
  }
  return { camp: 21, canWork: false, canAngle: true, rounds: 2 };
}

function purseOf(w: Wrestler, org: CombatOrg, sport: CombatSport) {
  const pop = w.popularity;
  const base = org.kind === "games" ? 0 : org.kind === "mma" ? 18000 + pop * 420 : org.kind === "boxing" ? 14000 + pop * 380 : 4000 + pop * 90;
  return Math.round(base * (0.7 + org.prestige / 220));
}

function wantFight(w: Wrestler, sport: CombatSport, rng: () => number) {
  const c = cardOf(w);
  if (c.desire < 28) return false;
  if (hasTrait(w, "family-first") && sport === "mma" && !chance(rng, 0.35)) return false;
  if (hasTrait(w, "company-man") && c.desire < 70 && !chance(rng, 0.4)) return false;
  if (hasTrait(w, "greedy") && sport === "mma") return true;
  return c.desire >= 40 || chance(rng, c.desire / 120);
}

function bumpStat(w: Wrestler, key: keyof Wrestler["stats"], n: number) {
  w.stats[key] = clamp(Math.round((w.stats[key] ?? 40) + n), 8, 96);
}

function applyMarkStats(w: Wrestler, mark: AthleticMark) {
  if (mark.level === "high-school") {
    bumpStat(w, "technical", 2);
    bumpStat(w, "toughness", 2);
    bumpStat(w, "stamina", 1);
  } else if (mark.level === "college") {
    bumpStat(w, "technical", 5);
    bumpStat(w, "toughness", 4);
    bumpStat(w, "stamina", 3);
    bumpStat(w, "psychology", 2);
  } else if (mark.level === "national") {
    bumpStat(w, "technical", 6);
    bumpStat(w, "toughness", 5);
    bumpStat(w, "power", 2);
  } else if (mark.level === "games") {
    const extra = mark.medal === "gold" ? 10 : mark.medal === "silver" ? 8 : 6;
    bumpStat(w, "technical", extra);
    bumpStat(w, "toughness", extra);
    bumpStat(w, "psychology", extra - 2);
    if (mark.medal === "gold") {
      bumpStat(w, "power", 3);
      w.popularity = clamp(w.popularity + 8, 2, 99);
    } else if (mark.medal === "silver") w.popularity = clamp(w.popularity + 5, 2, 99);
    else w.popularity = clamp(w.popularity + 3, 2, 99);
  } else if (mark.level === "pro") {
    if (mark.sport === "boxing" || mark.sport === "amateur-boxing") {
      bumpStat(w, "power", 4);
      bumpStat(w, "toughness", 4);
      bumpStat(w, "aerial", -2);
    } else if (mark.sport === "mma") {
      bumpStat(w, "power", 3);
      bumpStat(w, "toughness", 5);
      bumpStat(w, "technical", 3);
    }
  } else if (mark.level === "regional") {
    bumpStat(w, "toughness", 2);
    bumpStat(w, "stamina", 1);
  }
  if (mark.sport === "folkstyle" || mark.sport === "freestyle" || mark.sport === "greco") bumpStat(w, "technical", 2);
  if (mark.sport === "bjj" || mark.sport === "judo") bumpStat(w, "technical", 3);
  if (mark.sport === "muay-thai" || mark.sport === "kickboxing") {
    bumpStat(w, "power", 3);
    bumpStat(w, "stamina", 2);
  }
  if (mark.sport === "football") {
    bumpStat(w, "power", mark.level === "college" ? 5 : 3);
    bumpStat(w, "toughness", 3);
    bumpStat(w, "aerial", -1);
  }
  if (mark.sport === "gymnastics" || mark.sport === "cheer") {
    bumpStat(w, "aerial", mark.level === "college" ? 6 : 4);
    bumpStat(w, "stamina", 2);
  }
  if (mark.sport === "softball") {
    bumpStat(w, "stamina", 2);
    bumpStat(w, "power", 1);
  }
  if (mark.sport === "track") {
    bumpStat(w, "stamina", 4);
    bumpStat(w, "aerial", 2);
  }
  if (mark.sport === "lifting") {
    bumpStat(w, "power", 4);
    bumpStat(w, "toughness", 2);
    bumpStat(w, "aerial", -2);
  }
}

function desireFrom(w: Wrestler, marks: AthleticMark[]) {
  let n = 14;
  if (hasTrait(w, "hard-worker")) n += 16;
  if (hasTrait(w, "arrogant")) n += 10;
  if (hasTrait(w, "old-school")) n += 8;
  if (hasTrait(w, "greedy")) n += 8;
  if (hasTrait(w, "family-first")) n -= 14;
  if (hasTrait(w, "company-man")) n -= 10;
  if (hasTrait(w, "lazy")) n -= 16;
  if (hasTrait(w, "camera-hog")) n -= 6;
  if (w.age >= 18 && w.age <= 28) n += 12;
  else if (w.age <= 32) n += 6;
  else if (w.age >= 38) n -= 10;
  if (marks.some((m) => m.level === "games" || m.level === "college" || m.sport === "mma")) n += 18;
  return clamp(n, 4, 96);
}

export function maybeStampProspect(w: Wrestler, rng: () => number, gymKind?: GymKind) {
  if ((w.athletic ?? []).length) return;
  const amateurGym = gymKind === "amateur" || gymKind === "strong-style" || gymKind === "catch";
  if (!amateurGym && !chance(rng, 0.28)) {
    cardOf(w).seeded = true;
    cardOf(w).desire = desireFrom(w, []);
    cardOf(w).weight = weightOf(w);
    return;
  }
  const marks: AthleticMark[] = [];
  if (w.age <= 19) {
    marks.push({
      sport: "folkstyle",
      level: "high-school",
      title: chance(rng, 0.28) ? "State champion" : chance(rng, 0.5) ? "State placer" : "High-school wrestling",
      year: w.age >= 18 ? 2025 : 2026,
      medal: chance(rng, 0.28) ? "gold" : chance(rng, 0.4) ? "silver" : null,
    });
  } else if (w.age <= 24 && chance(rng, 0.55)) {
    marks.push({
      sport: pick(rng, ["folkstyle", "freestyle", "judo"] as CombatSport[]),
      level: "college",
      title: chance(rng, 0.18) ? "All-American" : "College starter",
      year: 2024,
      medal: chance(rng, 0.18) ? "gold" : null,
    });
  } else if (chance(rng, 0.28)) {
    const sport = pick(rng, ["mma", "boxing", "kickboxing", "bjj"] as CombatSport[]);
    marks.push({
      sport,
      level: "regional",
      title: `${SPORT_LABEL[sport]}, regional`,
      year: 2023 + irand(rng, 0, 2),
      medal: null,
    });
  }
  attachMarks(w, marks, true, rng);
}

function attachMarks(w: Wrestler, marks: AthleticMark[], applyStats: boolean, rng: () => number) {
  const c = cardOf(w);
  const incoming = marks.filter((m) => !(w.athletic ?? []).some((x) => x.title === m.title && x.sport === m.sport));
  w.athletic = [...(w.athletic ?? []), ...incoming];
  if (applyStats && !c.marksApplied && incoming.length) {
    for (const m of incoming) applyMarkStats(w, m);
    c.marksApplied = true;
  } else if (applyStats && !c.marksApplied && (w.athletic ?? []).length) {
    for (const m of w.athletic ?? []) applyMarkStats(w, m);
    c.marksApplied = true;
  }
  c.seeded = true;
  c.weight = weightOf(w);
  c.desire = desireFrom(w, w.athletic ?? []);
  c.amateur = !(w.athletic ?? []).some((m) => m.level === "pro" && (m.sport === "mma" || m.sport === "boxing"));
  const wrestlingPedigree = (w.athletic ?? []).some(
    (m) => m.sport === "freestyle" || m.sport === "greco" || m.sport === "folkstyle" || m.sport === "judo",
  );
  c.gamesEligible = ageLegal("freestyle", "games", w.age) && (c.amateur || wrestlingPedigree);
  if ((w.athletic ?? []).some((m) => m.level === "college")) c.collegeLeft = c.collegeLeft ?? (c.amateur ? irand(rng, 1, 4) : 0);
  if ((w.athletic ?? []).some((m) => m.sport === "mma" && m.level === "pro")) {
    c.sport = "mma";
    c.amateur = false;
    c.collegeLeft = 0;
    const rec = (w.athletic ?? []).find((m) => m.sport === "mma" && m.title.includes("-"));
    if (rec) {
      const hit = rec.title.match(/(\d+)-(\d+)/);
      if (hit) {
        c.wins = Number(hit[1]);
        c.losses = Number(hit[2]);
      }
    }
  }
  if (c.desire < 8) c.desire = irand(rng, 8, 18);
}

function marksFromBackground(w: Wrestler, rng: () => number): AthleticMark[] {
  const bg = (w.background ?? "").toLowerCase();
  if (!bg) return [];
  const year = Math.max(2004, sYearFromAge(w));
  const college = w.age >= 21 && w.age <= 36;
  const hs = w.age <= 22;
  const push = (sport: AthleticSport, level: CombatLevel, title: string, medal: AthleticMark["medal"] = null): AthleticMark => ({
    sport,
    level,
    title,
    year,
    medal,
  });
  if (bg.includes("olymp") || bg.includes("the games") || bg.includes("summit")) {
    const sport: AthleticSport = bg.includes("judo") ? "judo" : bg.includes("box") ? "amateur-boxing" : "freestyle";
    return [push(sport, "games", `Summit ${chance(rng, 0.3) ? "bronze" : "team"}, ${SPORT_LABEL[sport]}`, chance(rng, 0.3) ? "bronze" : null)];
  }
  if (bg.includes("mma")) return [push("mma", w.age <= 24 ? "regional" : "pro", `Regional MMA ${irand(rng, 1, 6)}-${irand(rng, 0, 3)}`)];
  if (bg.includes("muay")) return [push("muay-thai", "regional", "Muay Thai, regional")];
  if (bg.includes("kickbox")) return [push("kickboxing", "regional", "Kickboxing, regional")];
  if (bg.includes("box")) {
    return [push("amateur-boxing", college ? "national" : "regional", college ? "National amateur boxing" : "Golden gloves")];
  }
  if (bg.includes("judo")) return [push("judo", college ? "college" : "regional", college ? "Collegiate judo" : "Judo, regional")];
  if (bg.includes("jiu") || bg.includes("bjj") || bg.includes("grappling")) return [push("bjj", "regional", "Jiu-jitsu, regional")];
  if (bg.includes("folk") || bg.includes("wrestling") || bg.includes("amateur wrest") || bg.includes("catch")) {
    if (hs && w.age <= 19) return [push("folkstyle", "high-school", chance(rng, 0.3) ? "State champion" : "High-school wrestling", chance(rng, 0.3) ? "gold" : null)];
    if (college) return [push("folkstyle", "college", chance(rng, 0.2) ? "All-American" : "College wrestling", chance(rng, 0.2) ? "gold" : null)];
    return [push("freestyle", "regional", "Amateur wrestling")];
  }
  if (bg.includes("football")) return [push("football", college && !hs ? "college" : "high-school", college ? "College football" : "High-school football")];
  if (bg.includes("gymnast")) return [push("gymnastics", college ? "college" : "high-school", college ? "College gymnastics" : "Amateur gymnastics")];
  if (bg.includes("softball")) return [push("softball", "college", "College softball")];
  if (bg.includes("cheer") || bg.includes("tumbling")) return [push("cheer", "college", "Cheer tumbling")];
  if (bg.includes("track") || bg.includes("dive")) return [push("track", "college", "College track")];
  if (bg.includes("lift") || bg.includes("strongman")) return [push("lifting", "regional", "Amateur lifting")];
  return [];
}

function sYearFromAge(w: Wrestler) {
  const leave = w.age <= 19 ? 18 : w.age <= 24 ? 22 : 22;
  return 2026 - Math.max(0, w.age - leave);
}

function stampWorker(w: Wrestler, rng: () => number, gymKind?: GymKind) {
  if (w.celebrity || w.dead) {
    cardOf(w).seeded = true;
    return;
  }
  const named = NAMED_MARKS[w.id];
  if (named) {
    attachMarks(w, named, true, rng);
    return;
  }
  const fromBg = marksFromBackground(w, rng);
  if (fromBg.length) {
    attachMarks(w, fromBg, true, rng);
    return;
  }
  if (w.prospect) {
    maybeStampProspect(w, rng, gymKind);
    return;
  }
  if (!w.combat?.seeded && w.age <= 34 && chance(rng, 0.16)) {
    maybeStampProspect(w, rng, gymKind);
    return;
  }
  const c = cardOf(w);
  c.seeded = true;
  c.desire = desireFrom(w, w.athletic ?? []);
  c.weight = weightOf(w);
  if ((w.athletic ?? []).length && !c.marksApplied) {
    for (const m of w.athletic ?? []) applyMarkStats(w, m);
    c.marksApplied = true;
  }
}

const FIRST = ["Cal", "Ned", "Ivy", "Nia", "Holt", "Rae", "Bo", "Tess", "Omar", "June", "Cruz", "Lena"];
const LAST = ["Voss", "Harlow", "Keene", "Ortiz", "Marsh", "Hale", "Park", "Shah", "Briggs", "Frost"];
const TOWNS = ["Toledo, OH", "Des Moines, IA", "Fresno, CA", "Tulsa, OK", "Halifax, NS", "Memphis, TN"];

function makeJumper(s: GameSave, rng: () => number, kind: "college" | "hs" | "boxer" | "mma" | "games" | "judo" | "football" | "gymnast") {
  const gender: Wrestler["gender"] = chance(rng, kind === "gymnast" ? 0.72 : 0.34) ? "woman" : "man";
  const name = `${pick(rng, FIRST)} ${pick(rng, LAST)}`;
  const age =
    kind === "hs"
      ? irand(rng, 17, 18)
      : kind === "college"
        ? irand(rng, 21, 24)
        : kind === "games"
          ? irand(rng, 26, 31)
          : kind === "football"
            ? irand(rng, 22, 25)
            : kind === "gymnast"
              ? irand(rng, 20, 23)
              : irand(rng, 22, 28);
  const seq = s.nextProspect ?? 1;
  s.nextProspect = seq + 1;
  const id = `ath-${s.year}-${seq}`;
  const look = kind === "boxer" ? "striker" : kind === "mma" ? "brawler" : kind === "football" ? "powerhouse" : kind === "gymnast" ? "highflyer" : "technician";
  const popularity = kind === "games" ? irand(rng, 18, 32) : irand(rng, 4, 14);
  const w: Wrestler = {
    id,
    name,
    ringName: name,
    hometown: pick(rng, TOWNS),
    gimmick: "Not a wrestler yet. From another sport.",
    alignment: pick(rng, ["face", "heel", "tweener"]),
    style: look === "technician" ? "technician" : look === "striker" ? "allrounder" : look === "highflyer" ? "highflyer" : look === "powerhouse" ? "powerhouse" : "brawler",
    lookId: look,
    hue: irand(rng, -18, 22),
    gender,
    tagPartnerId: null,
    stats: {
      power: kind === "football" ? irand(rng, 62, 86) : irand(rng, 48, 78),
      technical: irand(rng, 44, 82),
      aerial: kind === "gymnast" ? irand(rng, 62, 88) : irand(rng, 18, 42),
      charisma: irand(rng, 18, 44),
      stamina: irand(rng, 52, 84),
      psychology: irand(rng, 16, 40),
      toughness: kind === "football" ? irand(rng, 62, 88) : irand(rng, 54, 86),
    },
    popularity,
    momentum: 10,
    morale: 74,
    condition: 100,
    age,
    experience: 0,
    background:
      kind === "hs"
        ? "High-school wrestling"
        : kind === "college"
          ? "College wrestling"
          : kind === "boxer"
            ? "Amateur boxing"
            : kind === "games"
              ? "The Games"
              : kind === "judo"
                ? "Judo"
                : kind === "football"
                  ? "College football"
                  : kind === "gymnast"
                    ? "Amateur gymnastics"
                    : "Regional MMA",
    finisher: "Amateur tilt",
    signature: "Single leg",
    catchphrase: null,
    contract: seedContract({ promotionId: null, exclusive: false, popularity, week: s.week }),
    injuredWeeks: 0,
    isPlayer: false,
    wins: 0,
    losses: 0,
    draws: 0,
    athleteJump: true,
    prospect: false,
  };
  const marks: AthleticMark[] =
    kind === "hs"
      ? [{ sport: "folkstyle", level: "high-school", title: "State champion", year: 2025, medal: "gold" }]
      : kind === "college"
        ? [{ sport: "folkstyle", level: "college", title: chance(rng, 0.3) ? "All-American" : "College starter", year: 2025, medal: chance(rng, 0.3) ? "gold" : null }]
        : kind === "boxer"
          ? [{ sport: "amateur-boxing", level: "national", title: "National amateur boxing", year: 2024, medal: "silver" }]
          : kind === "games"
            ? [{ sport: "freestyle", level: "games", title: "Summit bronze, freestyle", year: 2024, medal: "bronze" }]
            : kind === "judo"
              ? [{ sport: "judo", level: "national", title: "National judo", year: 2024, medal: "silver" }]
              : kind === "football"
                ? [{ sport: "football", level: "college", title: "College football, starter", year: 2024, medal: null }]
                : kind === "gymnast"
                  ? [{ sport: "gymnastics", level: "college", title: "College gymnastics", year: 2024, medal: null }]
            : [{ sport: "mma", level: "pro", title: "Regional MMA 5-1", year: 2025, medal: null }];
  attachMarks(w, marks, true, rng);
  w.combat!.desire = clamp((w.combat?.desire ?? 50) + 12, 40, 94);
  s.wrestlers[w.id] = w;
  dressRingNames(s.wrestlers);
  return w;
}

function seedNamed(s: GameSave, rng: () => number) {
  for (const [id, marks] of Object.entries(NAMED_MARKS)) {
    const w = s.wrestlers[id];
    if (!w) continue;
    attachMarks(w, marks, true, rng);
  }
}

function seedJumpers(s: GameSave, rng: () => number) {
  if (jumpersOf(s).length >= 6) return;
  makeJumper(s, rng, "college");
  makeJumper(s, rng, "college");
  makeJumper(s, rng, "hs");
  makeJumper(s, rng, "hs");
  makeJumper(s, rng, "boxer");
  makeJumper(s, rng, "mma");
  makeJumper(s, rng, "mma");
  makeJumper(s, rng, "games");
  makeJumper(s, rng, "judo");
  makeJumper(s, rng, "football");
  makeJumper(s, rng, "gymnast");
}

function spawnJumper(s: GameSave, rng: () => number) {
  if (jumpersOf(s).length >= 12) return;
  const kind = pick(rng, ["college", "hs", "boxer", "mma", "games", "judo", "football", "gymnast"] as const);
  const w = makeJumper(s, rng, kind);
  s.news.unshift({
    id: uid("jmp", rng),
    week: s.week,
    year: s.year,
    headline: `${w.ringName} is available`,
    body: `${w.ringName}, ${w.age}, ${w.hometown}. ${athleticLine(w) || w.background}. Available to train.`,
    kind: "rumor",
    source: "The Circuit",
    desk: "life",
  });
}

function applyCamp(w: Wrestler, bout: CombatBout, org: CombatOrg) {
  const shape = campShape(bout.sport, org.kind === "games" ? "games" : org.kind === "college" ? "college" : "pro", org);
  const c = cardOf(w);
  c.campDays = Math.max(1, bout.campDaysLeft || shape.camp);
  c.canWork = shape.canWork;
  c.canAngle = shape.canAngle || shape.canWork;
  c.sport = bout.sport;
  c.orgId = bout.orgId;
}

function clearCamp(w: Wrestler) {
  const c = cardOf(w);
  c.campDays = 0;
  c.canWork = true;
  c.canAngle = true;
}

function syncCamps(s: GameSave) {
  const live = new Set(boutsOf(s).filter((b) => b.status === "camp" || b.status === "weigh-in" || b.status === "fight").map((b) => b.wrestlerId));
  for (const w of Object.values(s.wrestlers ?? {})) {
    if (!live.has(w.id) && (w.combat?.campDays ?? 0) > 0) clearCamp(w);
  }
  for (const b of boutsOf(s)) {
    if (b.status !== "camp" && b.status !== "weigh-in" && b.status !== "fight") continue;
    const w = s.wrestlers[b.wrestlerId];
    const org = s.combatOrgs[b.orgId];
    if (w && org) applyCamp(w, b, org);
  }
}

function cpuTakes(promo: Promotion, bout: CombatBout) {
  const style: OwnerStyle = promo.ownerStyle;
  const long = bout.campDaysLeft > 28;
  if (style === "sports" || style === "workrate") return true;
  if (style === "cheap") return bout.stipend >= 3000;
  if (style === "entertainment" || style === "flashy") return !long && bout.sport !== "mma";
  if (style === "territory") return bout.sport === "boxing" || sKindAmateur(bout);
  return !long;
}

function sKindAmateur(bout: CombatBout) {
  return bout.sport === "freestyle" || bout.sport === "greco" || bout.sport === "judo" || bout.sport === "folkstyle";
}

function eventName(org: CombatOrg, rng: () => number, sport: CombatSport) {
  if (org.id === "summit") return "Summit Games";
  if (org.id === "collegiate") return "Collegiate finals";
  if (org.kind === "mma") return pick(rng, [`${org.shortName} ${irand(rng, 18, 64)}`, `${org.shortName} Night`]);
  if (sport === "boxing") return pick(rng, ["Crown title night", "Bell twelve"]);
  return `${org.shortName} card`;
}

export function eligibleForFight(s: GameSave, w: Wrestler, sport: CombatSport, org: CombatOrg) {
  if (!w || w.dead || w.retired || w.celebrity || w.prospect) return false;
  if (isFighting(w) && !w.combat?.canWork) return false;
  const level: CombatLevel = org.kind === "games" ? "games" : org.kind === "college" ? "college" : "pro";
  if (!ageLegal(sport, level, w.age)) return false;
  if (org.kind === "games") {
    const c = cardOf(w);
    if (sport === "mma") return false;
    if (!ageLegal(sport, "games", w.age)) return false;
    if ((sport === "freestyle" || sport === "greco" || sport === "judo") && !c.gamesEligible) return false;
  }
  if (org.kind === "college") {
    if (w.age > 24) return false;
    const c = cardOf(w);
    if (!c.amateur) return false;
    if (c.collegeLeft !== undefined && c.collegeLeft <= 0) return false;
  }
  if (org.kind === "amateur") {
    if (!cardOf(w).amateur) return false;
  }
  const busy = boutsOf(s).some((b) => b.wrestlerId === w.id && (b.status === "offer" || b.status === "camp" || b.status === "weigh-in"));
  if (busy) return false;
  if ((w.mediaOutDays ?? 0) > 0 && !w.mediaCanWork) return false;
  return true;
}

export function spawnFightOffer(s: GameSave, rng: () => number, w: Wrestler, org: CombatOrg, sport: CombatSport) {
  if (!eligibleForFight(s, w, sport, org)) return null;
  if (!wantFight(w, sport, rng) && org.kind !== "games") return null;
  const shape = campShape(sport, org.kind === "games" ? "games" : org.kind === "college" ? "college" : "pro", org);
  const purse = purseOf(w, org, sport);
  const stipend = org.kind === "games" ? 0 : Math.round(purse * 0.16);
  const bout: CombatBout = {
    id: uid("bout", rng),
    orgId: org.id,
    eventName: eventName(org, rng, sport),
    sport,
    wrestlerId: w.id,
    opponentName: pick(rng, OPPONENTS),
    opponentId: null,
    promotionId: w.contract.promotionId,
    weight: legalWeight(sport, w),
    purse,
    stipend,
    status: "offer",
    offerDaysLeft: sport === "mma" || org.kind === "games" ? 10 : 8,
    campDaysLeft: shape.camp,
    rounds: shape.rounds,
    notes: `${org.name} wants ${w.ringName} at ${WEIGHT_LABEL[legalWeight(sport, w)].toLowerCase()}weight. ${SPORT_LABEL[sport]}.`,
  };
  s.combatBouts.unshift(bout);
  const promo = w.contract.promotionId ? s.promotions[w.contract.promotionId] : null;
  if (promo && promo.id === s.companyId) {
    pushMail(s, rng, {
      from: org.name,
      title: `${org.shortName} wants ${w.ringName}`,
      preview: `${SPORT_LABEL[sport]} · ${WEIGHT_LABEL[bout.weight]} · ${purse ? `purse ${purse.toLocaleString("en-US")}` : "the Games, no purse"}`,
      body: `${org.name}. ${w.ringName} vs ${bout.opponentName}, ${bout.eventName}. ${SPORT_LABEL[sport]}, ${WEIGHT_LABEL[bout.weight]}. Camp ${shape.camp} days. ${
        purse ? `Purse ${purse.toLocaleString("en-US")} to the worker. ${stipend.toLocaleString("en-US")} to ${promo.shortName}.` : "No purse."
      } ${bout.offerDaysLeft} days.`,
      tone: "neutral",
      kind: "offer",
      wrestlerId: w.id,
      boutId: bout.id,
    });
  }
  s.news.unshift({
    id: uid("cbt", rng),
    week: s.week,
    year: s.year,
    headline: `${org.shortName} wants ${w.ringName}`,
    body: `${SPORT_LABEL[sport]}. ${bout.eventName}. ${promo ? `${promo.shortName} has the paper.` : "They're unsigned."}`,
    kind: "rumor",
    source: org.shortName,
    desk: "life",
  });
  return bout;
}

function seedOpeningBouts(s: GameSave, rng: () => number) {
  if (boutsOf(s).length) return;
  const travis = s.wrestlers["travis-black"];
  const west = s.combatOrgs["westgate"];
  if (travis && west) spawnFightOffer(s, rng, travis, west, "mma");
  const leo = s.wrestlers["leo-brandt"];
  const muay = s.combatOrgs["pacific-muay"];
  if (leo && muay && !openFightOffers(s, leo.contract.promotionId ?? "").some((b) => b.wrestlerId === leo.id)) {
    spawnFightOffer(s, rng, leo, muay, "muay-thai");
  }
}

function seedHouseFights(s: GameSave, rng: () => number) {
  const ours = boutsOf(s).filter((b) => b.promotionId === s.companyId);
  if (ours.length) return;
  const org = s.combatOrgs["westgate"] ?? orgsOf(s)[0];
  if (!org) return;
  const pool = Object.values(s.wrestlers)
    .filter((w) => w.contract.promotionId === s.companyId && eligibleForFight(s, w, "mma", org) && (w.combat?.desire ?? 0) >= 40)
    .sort((a, b) => (b.combat?.desire ?? 0) - (a.combat?.desire ?? 0));
  if (pool[0]) spawnFightOffer(s, rng, pool[0], org, "mma");
}

export function hydrateCombat(s: GameSave, rng: () => number) {
  if (!s.combatOrgs) s.combatOrgs = {};
  if (!Array.isArray(s.combatBouts)) s.combatBouts = [];
  for (const row of COMBAT_ORGS) {
    if (!s.combatOrgs[row.id]) s.combatOrgs[row.id] = { ...row };
  }
  seedNamed(s, rng);
  for (const w of Object.values(s.wrestlers ?? {})) {
    stampWorker(w, rng, s.gyms[w.gymId ?? ""]?.kind);
  }
  seedJumpers(s, rng);
  assignMissingPortraits(s.wrestlers);
  seedOpeningBouts(s, rng);
  seedHouseFights(s, rng);
  syncCamps(s);
}

export function approveFight(s: GameSave, rng: () => number, boutId: string) {
  const bout = boutsOf(s).find((b) => b.id === boutId);
  if (!bout || bout.status !== "offer") return false;
  if (bout.promotionId && bout.promotionId !== s.companyId) return false;
  const w = s.wrestlers[bout.wrestlerId];
  const org = s.combatOrgs[bout.orgId];
  if (!w || !org) return false;
  bout.status = "camp";
  bout.offerDaysLeft = 0;
  const promo = bout.promotionId ? s.promotions[bout.promotionId] : null;
  if (promo) {
    promo.money += bout.stipend;
    if (promo.id === s.companyId) s.money = promo.money;
  }
  const c = cardOf(w);
  if (org.kind === "mma" || (org.kind === "boxing" && bout.sport === "boxing")) {
    c.amateur = false;
    c.collegeLeft = 0;
    if (bout.sport === "mma") c.gamesEligible = (w.athletic ?? []).some((m) => m.sport === "freestyle" || m.sport === "greco" || m.sport === "judo");
  }
  applyCamp(w, bout, org);
  w.morale = clamp(w.morale + (hasTrait(w, "hard-worker") || hasTrait(w, "greedy") ? 8 : 5), 20, 100);
  const champ = Object.values(s.titles).some((t) => t.holderId === w.id && t.promotionId === s.companyId);
  if (champ && s.role === "booker") s.ownerHappiness = clamp(s.ownerHappiness - 5, 0, 100);
  pushMail(s, rng, {
    from: org.name,
    title: `${w.ringName} is in camp`,
    preview: `${bout.eventName} · vs ${bout.opponentName}`,
    body: `You signed off. ${w.ringName} is in camp for ${bout.eventName}. ${SPORT_LABEL[bout.sport]}, ${WEIGHT_LABEL[bout.weight].toLowerCase()}weight, vs ${bout.opponentName}. ${bout.campDaysLeft} days. You cannot book them until the fight is over.`,
    tone: "good",
    kind: "office",
    wrestlerId: w.id,
    boutId: bout.id,
  });
  s.news.unshift({
    id: uid("cbt", rng),
    week: s.week,
    year: s.year,
    headline: `${w.ringName} takes ${org.shortName}`,
    body: `${bout.eventName}. ${promo ? `${promo.shortName} signed off.` : "They went themselves."}`,
    kind: "rumor",
    source: org.shortName,
    desk: "life",
  });
  return true;
}

export function declineFight(s: GameSave, rng: () => number, boutId: string) {
  const bout = boutsOf(s).find((b) => b.id === boutId);
  if (!bout || bout.status !== "offer") return false;
  if (bout.promotionId && bout.promotionId !== s.companyId) return false;
  const w = s.wrestlers[bout.wrestlerId];
  bout.status = "declined";
  bout.offerDaysLeft = 0;
  if (w) {
    const wanted = (w.combat?.desire ?? 0) >= 55 || hasTrait(w, "greedy") || hasTrait(w, "hard-worker");
    if (wanted) w.morale = clamp(w.morale - 10, 12, 100);
    else if (hasTrait(w, "company-man")) w.morale = clamp(w.morale + 2, 20, 100);
  }
  pushMail(s, rng, {
    from: s.combatOrgs[bout.orgId]?.name ?? "The commission",
    title: `Passed on ${bout.eventName}`,
    preview: w ? `${w.ringName} stays.` : "They'll call someone else.",
    body: w
      ? `You kept ${w.ringName}. ${bout.eventName} will book someone else. ${
          (w.combat?.desire ?? 0) >= 70 ? "They wanted the fight." : "The office had the say."
        }`
      : "Passed.",
    tone: (w?.combat?.desire ?? 0) >= 70 ? "bad" : "neutral",
    kind: "office",
    wrestlerId: w?.id,
    boutId: bout.id,
  });
  return true;
}

function fightSkill(w: Wrestler, sport: CombatSport) {
  let n = w.stats.power * 0.28 + w.stats.toughness * 0.3 + w.stats.technical * 0.24 + w.stats.stamina * 0.18;
  if (sport === "boxing" || sport === "kickboxing" || sport === "muay-thai") n = w.stats.power * 0.4 + w.stats.stamina * 0.25 + w.stats.toughness * 0.25 + w.stats.technical * 0.1;
  if (sport === "freestyle" || sport === "greco" || sport === "folkstyle" || sport === "judo" || sport === "bjj") {
    n = w.stats.technical * 0.42 + w.stats.stamina * 0.22 + w.stats.psychology * 0.18 + w.stats.toughness * 0.18;
  }
  const marks = w.athletic ?? [];
  if (marks.some((m) => m.sport === sport && m.level === "games")) n += 10;
  if (marks.some((m) => m.sport === sport && m.level === "college")) n += 5;
  if (hasTrait(w, "hard-worker")) n += 4;
  if (hasTrait(w, "lazy")) n -= 6;
  return clamp(n, 12, 96);
}

function resolveBout(s: GameSave, rng: () => number, bout: CombatBout) {
  const w = s.wrestlers[bout.wrestlerId];
  const org = s.combatOrgs[bout.orgId];
  if (!w || !org) return;
  const skill = fightSkill(w, bout.sport);
  const opp = 42 + org.prestige * 0.22 + irand(rng, -10, 12);
  const cut = w.condition < 70 ? -8 : 0;
  const roll = skill + cut + irand(rng, -12, 12);
  let result: CombatBout["result"] = "win";
  if (Math.abs(roll - opp) < 3) result = chance(rng, 0.35) ? "draw" : roll >= opp ? "win" : "loss";
  else result = roll >= opp ? "win" : "loss";
  const war = Math.abs(roll - opp) < 8;
  let method: BoutMethod = "decision";
  if (result === "draw") method = "draw";
  else if (bout.sport === "bjj" || bout.sport === "judo" || bout.sport === "mma") method = chance(rng, 0.38) ? "sub" : chance(rng, 0.3) ? "tko" : "decision";
  else if (bout.sport === "boxing" || bout.sport === "kickboxing" || bout.sport === "muay-thai") method = chance(rng, 0.34) ? "ko" : chance(rng, 0.28) ? "tko" : "decision";
  else method = chance(rng, 0.2) ? "sub" : "decision";
  if (result === "loss" && method === "sub") method = chance(rng, 0.5) ? "tko" : "decision";
  bout.result = result;
  bout.method = method;
  bout.performance = clamp(Math.round(skill + irand(rng, -8, 10)), 14, 96);
  bout.status = "done";
  const c = cardOf(w);
  if (result === "win") c.wins += 1;
  else if (result === "loss") c.losses += 1;
  else c.draws += 1;
  if (result === "win" && (method === "ko" || method === "tko" || method === "sub")) c.kos += 1;
  c.lastFightYear = s.year;
  if (org.kind === "mma" || bout.sport === "boxing") {
    c.amateur = false;
    c.collegeLeft = 0;
    if (bout.sport === "mma") {
      c.gamesEligible = (w.athletic ?? []).some((m) => m.sport === "freestyle" || m.sport === "greco" || m.sport === "judo");
    }
  }
  let delta = 0;
  if (result === "win" && org.prestige >= 70) delta = 5 + irand(rng, 0, 5);
  else if (result === "win") delta = 2 + irand(rng, 0, 3);
  else if (result === "loss" && method === "ko") delta = -(4 + irand(rng, 0, 4));
  else if (result === "loss") delta = -irand(rng, 0, 3);
  if (org.kind === "games") {
    if (result === "win") delta = 8 + irand(rng, 0, 6);
    else delta = -irand(rng, 0, 2);
  }
  bout.popDelta = delta;
  w.popularity = clamp(w.popularity + delta, 2, 99);
  w.morale = clamp(w.morale + (result === "win" ? 8 : result === "loss" ? -8 : 0), 12, 100);
  if (c.desire >= 40) {
    bumpStat(w, "toughness", result === "win" ? 2 : 1);
    bumpStat(w, "stamina", war ? 2 : 1);
    if (bout.sport === "mma" || bout.sport === "boxing") bumpStat(w, "power", 1);
    if (bout.sport === "freestyle" || bout.sport === "folkstyle" || bout.sport === "judo") bumpStat(w, "technical", 2);
    if (war) bumpStat(w, "aerial", -1);
  }
  const hurt = result === "loss" && chance(rng, 0.28) || war && chance(rng, 0.16);
  if (hurt) {
    const kind =
      INJURY_KINDS.find((k) => k.id === (chance(rng, 0.4) ? "broken-nose" : chance(rng, 0.5) ? "separated-shoulder" : "bruised-ribs")) ??
      INJURY_KINDS[0]!;
    inflictInjury(s, w, rng, { kind });
  }
  clearCamp(w);
  c.campDays = 7;
  c.canWork = false;
  c.canAngle = true;
  const methodLine =
    method === "ko" ? "knockout" : method === "tko" ? "stoppage" : method === "sub" ? "submission" : method === "draw" ? "a draw" : "decision";
  if (w.contract.promotionId === s.companyId) {
    const tone = result === "win" ? "good" : result === "loss" ? "bad" : "neutral";
    pushMail(s, rng, {
      from: org.name,
      title: `${bout.eventName} · ${w.ringName}`,
      preview: `${result === "win" ? "Win" : result === "loss" ? "Loss" : "Draw"} by ${methodLine}. ${delta >= 0 ? "+" : ""}${delta} on the name.`,
      body: `${w.ringName} ${result === "win" ? "beat" : result === "loss" ? "lost to" : "drew with"} ${bout.opponentName} at ${bout.eventName}. ${SPORT_LABEL[bout.sport]}. ${methodLine}. ${
        delta > 0
          ? `Popularity moved +${delta}.`
          : delta < 0
            ? `Popularity took ${delta}.`
            : "Popularity did not change."
      } ${c.desire >= 40 ? "They picked up something in the fight." : "They did not learn much from it."} They are out of matches for a week.`,
      tone,
      kind: "office",
      wrestlerId: w.id,
      boutId: bout.id,
    });
  }
  s.news.unshift({
    id: uid("cbt", rng),
    week: s.week,
    year: s.year,
    headline: `${w.ringName} ${result === "win" ? "beats" : result === "loss" ? "loses to" : "draws"} ${bout.opponentName}`,
    body: `${bout.eventName}. ${SPORT_LABEL[bout.sport]}. ${methodLine}. ${org.shortName}.`,
    kind: "rumor",
    source: org.shortName,
    desk: "life",
  });
}

function tickBout(s: GameSave, rng: () => number, bout: CombatBout) {
  if (bout.status === "offer") {
    bout.offerDaysLeft = Math.max(0, bout.offerDaysLeft - 1);
    if (bout.offerDaysLeft > 0) return;
    if (bout.promotionId === s.companyId) {
      bout.status = "declined";
      const w = s.wrestlers[bout.wrestlerId];
      pushMail(s, rng, {
        from: s.combatOrgs[bout.orgId]?.name ?? "The commission",
        title: `Offer expired: ${bout.eventName}`,
        preview: "You didn't sign off in time.",
        body: `The fight on ${w?.ringName ?? "your wrestler"} for ${bout.eventName} expired. They booked someone else.`,
        tone: "bad",
        kind: "office",
        wrestlerId: w?.id,
        boutId: bout.id,
      });
      return;
    }
    const promo = bout.promotionId ? s.promotions[bout.promotionId] : null;
    const w = s.wrestlers[bout.wrestlerId];
    const org = s.combatOrgs[bout.orgId];
    if (promo && cpuTakes(promo, bout)) {
      bout.status = "camp";
      promo.money += bout.stipend;
      if (w && org) applyCamp(w, bout, org);
      s.news.unshift({
        id: uid("cbt", rng),
        week: s.week,
        year: s.year,
        headline: `${promo.shortName} sends ${w?.ringName ?? "a wrestler"} to ${bout.eventName}`,
        body: `${SPORT_LABEL[bout.sport]}. ${promo.ownerName} signed off.`,
        kind: "rumor",
        source: "The trades",
        desk: "life",
      });
    } else if (!promo) {
      bout.status = "camp";
      if (w && org) applyCamp(w, bout, org);
      s.news.unshift({
        id: uid("cbt", rng),
        week: s.week,
        year: s.year,
        headline: `${w?.ringName ?? "A wrestler"} takes ${bout.eventName}`,
        body: `Unsigned. They went themselves. ${SPORT_LABEL[bout.sport]}.`,
        kind: "rumor",
        source: org?.shortName ?? "The commission",
        desk: "life",
      });
    } else bout.status = "declined";
    return;
  }
  if (bout.status === "camp") {
    bout.campDaysLeft = Math.max(0, bout.campDaysLeft - 1);
    const w = s.wrestlers[bout.wrestlerId];
    if (w?.combat) {
      w.combat.campDays = Math.max(0, (w.combat.campDays ?? 1) - 1);
      if ((w.combat.desire ?? 0) >= 40 && chance(rng, 0.08)) {
        bumpStat(w, "stamina", 1);
        bumpStat(w, "toughness", chance(rng, 0.5) ? 1 : 0);
      }
      w.condition = clamp(w.condition - (chance(rng, 0.2) ? 1 : 0), 28, 100);
    }
    if (bout.campDaysLeft <= 1) bout.status = "weigh-in";
    return;
  }
  if (bout.status === "weigh-in") {
    const w = s.wrestlers[bout.wrestlerId];
    if (w && w.condition < 42 && chance(rng, 0.35)) {
      bout.status = "missed-weight";
      w.popularity = clamp(w.popularity - 2, 2, 99);
      w.morale = clamp(w.morale - 8, 12, 100);
      clearCamp(w);
      if (w.contract.promotionId === s.companyId) {
        pushMail(s, rng, {
          from: s.combatOrgs[bout.orgId]?.name ?? "Commission",
          title: `${w.ringName} missed weight`,
          preview: `${bout.eventName} is off.`,
          body: `${w.ringName} missed ${WEIGHT_LABEL[bout.weight].toLowerCase()}weight. The commission cancelled the fight.`,
          tone: "bad",
          kind: "office",
          wrestlerId: w.id,
          boutId: bout.id,
        });
      }
      return;
    }
    bout.status = "fight";
    return;
  }
  if (bout.status === "fight") resolveBout(s, rng, bout);
}

function spawnWeekly(s: GameSave, rng: () => number) {
  const open = boutsOf(s).filter((b) => b.status === "offer").length;
  if (open >= 6) return;
  const orgs = orgsOf(s).filter((o) => o.kind !== "college");
  if (!orgs.length) return;
  const org = pick(rng, orgs);
  const sport: CombatSport =
    org.kind === "mma"
      ? "mma"
      : org.kind === "boxing"
        ? "boxing"
        : org.kind === "kick"
          ? pick(rng, ["kickboxing", "muay-thai"] as CombatSport[])
          : org.kind === "games"
            ? pick(rng, ["freestyle", "greco", "judo", "amateur-boxing"] as CombatSport[])
            : org.id === "circuit-worlds"
              ? pick(rng, ["freestyle", "greco", "judo", "amateur-boxing", "folkstyle"] as CombatSport[])
              : pick(rng, ["judo", "folkstyle"] as CombatSport[]);
  const pool = Object.values(s.wrestlers).filter((w) => eligibleForFight(s, w, sport, org) && (w.combat?.desire ?? 0) >= 36);
  if (!pool.length) return;
  pool.sort((a, b) => (b.combat?.desire ?? 0) + b.stats.toughness - ((a.combat?.desire ?? 0) + a.stats.toughness));
  const w = chance(rng, 0.5) ? pool[0]! : pick(rng, pool.slice(0, Math.min(6, pool.length)));
  spawnFightOffer(s, rng, w, org, sport);
}

function maybeGames(s: GameSave, rng: () => number) {
  if (s.year % 4 !== 0) return;
  // Camp is ~84 days. Mid-April offer lands a July Games.
  if (!(s.month === 4 && s.day === 16)) return;
  const org = s.combatOrgs["summit"];
  if (!org) return;
  const sports: CombatSport[] = ["freestyle", "greco", "judo", "amateur-boxing"];
  for (const w of Object.values(s.wrestlers)) {
    if (w.dead || w.prospect || w.celebrity) continue;
    if ((w.combat?.desire ?? 0) < 48) continue;
    if (!ageLegal("freestyle", "games", w.age) && !ageLegal("amateur-boxing", "games", w.age)) continue;
    const sport = sports.find((sp) => eligibleForFight(s, w, sp, org) && ageLegal(sp, "games", w.age));
    if (!sport) continue;
    if (chance(rng, 0.5)) spawnFightOffer(s, rng, w, org, sport);
  }
}

function maybeWorlds(s: GameSave, rng: () => number) {
  if (s.year % 4 === 0) return;
  if (!(s.month === 9 && s.day === 2)) return;
  const org = s.combatOrgs["circuit-worlds"];
  if (!org) return;
  const sports: CombatSport[] = ["freestyle", "greco", "judo", "amateur-boxing", "folkstyle"];
  for (const w of Object.values(s.wrestlers)) {
    if (w.dead || w.prospect || w.celebrity) continue;
    if ((w.combat?.desire ?? 0) < 40) continue;
    if (w.combat?.amateur === false) continue;
    const sport = sports.find((sp) => eligibleForFight(s, w, sp, org) && ageLegal(sp, "national", w.age));
    if (!sport) continue;
    if (chance(rng, 0.45)) spawnFightOffer(s, rng, w, org, sport);
  }
}

export function tickCombat(s: GameSave, rng: () => number) {
  if (!s.combatOrgs) hydrateCombat(s, rng);
  for (const b of boutsOf(s)) tickBout(s, rng, b);
  for (const w of Object.values(s.wrestlers ?? {})) {
    if ((w.combat?.campDays ?? 0) > 0 && !worldCamps(s).some((b) => b.wrestlerId === w.id && b.status !== "done")) {
      w.combat!.campDays = Math.max(0, w.combat!.campDays - 1);
      if (w.combat!.campDays === 0) {
        w.combat!.canWork = true;
        w.combat!.canAngle = true;
      }
    }
  }
  if (s.day % 7 === 2) spawnWeekly(s, rng);
  else if (chance(rng, 0.06)) spawnWeekly(s, rng);
  if (s.day % 18 === 5) spawnJumper(s, rng);
  maybeGames(s, rng);
  maybeWorlds(s, rng);
  syncCamps(s);
  s.news = s.news.slice(0, NEWS_CAP);
}

export function daysLineFight(n: number) {
  if (n <= 0) return "now";
  if (n === 1) return "1 day";
  if (n < 14) return `${n} days`;
  const w = Math.round(n / 7);
  return `${w} week${w === 1 ? "" : "s"}`;
}

export function recentBouts(s: GameSave) {
  return boutsOf(s).filter((b) => b.status === "done" || b.status === "missed-weight" || b.status === "cancelled" || b.status === "declined").slice(0, 12);
}

export function combatHint(s: GameSave) {
  const offers = openFightOffers(s);
  if (offers.length) return `${offers.length} fight offer${offers.length === 1 ? "" : "s"}`;
  const camp = campBouts(s);
  if (camp.length) return `${camp.length} in camp`;
  const n = jumpersOf(s).length;
  if (n) return `${n} athlete${n === 1 ? "" : "s"} looking to jump`;
  return "Combat sports";
}
