import { STYLE_DEFAULTS } from "./data";
import { dressRingNames } from "./ring-names";
import { LOCAL_POOL } from "./local-talent";
import { seedPersonality } from "./personality";
import { seedContract } from "./contracts";
import { chance, clamp, irand, pick, uid } from "./rng";
import type { GameSave, Gender, GymKind, LookId, Stats, Style, Wrestler } from "./types";

const MEN = [
  "Cal", "Ned", "Wes", "Kit", "Bo", "Ash", "Ren", "Sol", "Jude", "Pike",
  "Holt", "Nash", "Cruz", "Vale", "Reed", "Cole", "Finn", "Omar", "Theo", "Gus",
];
const WOMEN = [
  "Nia", "Rue", "Willa", "Tori", "Skye", "Lena", "Bess", "Margo", "Petra", "Noelle",
  "Kira", "June", "Rae", "Zia", "Hana", "Ivy", "Cora", "Ada", "Tess", "Della",
];
const LAST = [
  "Harlow", "Voss", "Pell", "Keene", "Briggs", "Ortiz", "Marsh", "Hale", "Frost", "Boone",
  "Lang", "Croft", "Nash", "Cole", "Ruiz", "Park", "Cho", "Shah", "Doyle", "Flint",
];
const TOWNS = [
  "Toledo, OH", "Dayton, OH", "Pittsburgh, PA", "Des Moines, IA", "Portland, OR",
  "Albuquerque, NM", "Memphis, TN", "Boston, MA", "Chicago, IL", "Long Beach, CA",
  "Nashville, TN", "Halifax, NS", "Youngstown, OH", "Tulsa, OK", "Fresno, CA",
];
const BACKGROUNDS = [
  "High-school football",
  "College gymnastics",
  "Amateur wrestling",
  "A catch gym",
  "A lucha camp",
  "MMA that didn't take",
  "Independent circuit",
  "A family that already wrestled",
  "Television extra who stayed",
  "Open mat until somebody booked them",
];

const KIND_LOOK: Record<GymKind, LookId[]> = {
  catch: ["technician", "veteran"],
  lucha: ["lucha", "highflyer"],
  "strong-style": ["striker", "brawler"],
  entertainment: ["striker", "powerhouse"],
  indie: ["brawler", "highflyer", "technician"],
  amateur: ["technician", "striker"],
};

const LOOK_STYLE: Record<LookId, Style> = {
  powerhouse: "powerhouse",
  technician: "technician",
  highflyer: "highflyer",
  lucha: "highflyer",
  striker: "allrounder",
  brawler: "brawler",
  monster: "powerhouse",
  veteran: "allrounder",
};

const FINISH: Record<Style, string[]> = {
  powerhouse: ["Sit-out powerbomb", "Running splash"],
  technician: ["Bridging suplex", "Crossface"],
  highflyer: ["Shooting star", "Cutter off the top"],
  brawler: ["Lariat", "Piledriver"],
  allrounder: ["Running knee", "Fisherman buster"],
};

export type AgeBand = "kid" | "young" | "changer" | "late";

function scaleStats(base: Stats, age: number, rng: () => number): Stats {
  const green = age < 20 ? 0.62 : age < 24 ? 0.78 : age < 34 ? 0.92 : 0.84;
  const jitter = () => irand(rng, -6, 8);
  const n = (v: number) => clamp(Math.round(v * green + jitter()), 12, 86);
  return {
    power: n(base.power),
    technical: n(base.technical),
    aerial: n(base.aerial),
    charisma: n(base.charisma),
    stamina: n(base.stamina),
    psychology: n(base.psychology),
    toughness: n(base.toughness),
  };
}

function unusedPortrait(s: GameSave) {
  const used = new Set(
    Object.values(s.wrestlers)
      .map((w) => w.portraitId || w.id)
      .filter(Boolean),
  );
  for (const row of LOCAL_POOL) {
    if (!used.has(row.id) && !s.wrestlers[row.id]) return row.id;
  }
  for (let i = 71; i <= 270; i += 1) {
    const id = `loc-${String(i).padStart(2, "0")}`;
    if (!used.has(id)) return id;
  }
  return null;
}

function bandFor(age: number): AgeBand {
  if (age <= 18) return "kid";
  if (age <= 24) return "young";
  if (age <= 33) return "changer";
  return "late";
}

function ageFor(band: AgeBand, rng: () => number) {
  if (band === "kid") return irand(rng, 16, 18);
  if (band === "young") return irand(rng, 19, 24);
  if (band === "changer") return irand(rng, 25, 33);
  return irand(rng, 34, 42);
}

function backgroundFor(band: AgeBand, rng: () => number) {
  if (band === "kid") return pick(rng, ["A catch gym", "Open mat until somebody booked them", "Amateur wrestling", "A family that already wrestled"]);
  if (band === "changer") return pick(rng, ["High-school football", "College gymnastics", "MMA that didn't take", "Television extra who stayed"]);
  if (band === "late") return pick(rng, ["Independent circuit", "A family that already wrestled", "A catch gym"]);
  return pick(rng, BACKGROUNDS);
}

export function generatedCount(s: GameSave) {
  return Object.values(s.wrestlers).filter((w) => w.id.startsWith("gen-")).length;
}

export function makeProspect(
  s: GameSave,
  rng: () => number,
  opts?: { gymId?: string; band?: AgeBand; gender?: Gender; kind?: GymKind },
): Wrestler | null {
  if (generatedCount(s) >= 80) return null;
  const gender = opts?.gender ?? (chance(rng, 0.38) ? "woman" : "man");
  const first = pick(rng, gender === "woman" ? WOMEN : MEN);
  const last = pick(rng, LAST);
  const name = `${first} ${last}`;
  const band = opts?.band ?? pick(rng, ["kid", "young", "young", "changer", "late"] as AgeBand[]);
  const age = ageFor(band, rng);
  const look = opts?.kind ? pick(rng, KIND_LOOK[opts.kind]) : pick(rng, ["brawler", "technician", "highflyer", "striker", "powerhouse"] as LookId[]);
  const style = LOOK_STYLE[look] ?? "allrounder";
  const stats = scaleStats(STYLE_DEFAULTS[style], age, rng);
  const pop = band === "kid" ? irand(rng, 2, 8) : band === "young" ? irand(rng, 6, 16) : band === "changer" ? irand(rng, 8, 22) : irand(rng, 10, 24);
  const seq = (s.nextProspect ?? 1);
  s.nextProspect = seq + 1;
  const id = `gen-${(s.seed >>> 0).toString(36)}-${seq}`;
  const pic = unusedPortrait(s);
  const gym = opts?.gymId ? s.gyms[opts.gymId] : null;
  const w: Wrestler = {
    id,
    name,
    ringName: name,
    hometown: gym?.city ?? pick(rng, TOWNS),
    gimmick: band === "kid" ? "Green. Learning the holds." : band === "changer" ? "Athlete who stayed in the gym." : "Another independent.",
    alignment: pick(rng, ["face", "heel", "tweener"]),
    style,
    lookId: look,
    hue: irand(rng, -24, 28),
    gender,
    tagPartnerId: null,
    portraitId: pic ?? id,
    stats,
    popularity: pop,
    momentum: 16,
    morale: 72,
    condition: 100,
    age,
    experience: Math.max(0, age - 18) * 6 + pop,
    background: backgroundFor(band, rng),
    finisher: pick(rng, FINISH[style] ?? FINISH.allrounder),
    signature: "Forearm",
    catchphrase: null,
    contract: seedContract({
      promotionId: null,
      exclusive: false,
      popularity: pop,
      week: s.week,
    }),
    injuredWeeks: 0,
    isPlayer: false,
    wins: 0,
    losses: 0,
    draws: 0,
    gymId: opts?.gymId ?? null,
    gymWeeks: opts?.gymId ? 0 : undefined,
    prospect: Boolean(opts?.gymId),
    sourceGymId: opts?.gymId ?? null,
  };
  seedPersonality(w, rng);
  if (band === "kid" && !w.personality?.includes("hard-worker") && chance(rng, 0.45)) {
    w.personality = ["hard-worker", w.personality?.[0] === "hard-worker" ? "humble" : (w.personality?.[0] ?? "humble")];
  }
  return w;
}

export function arrivalCopy(w: Wrestler, gymName?: string) {
  const band = bandFor(w.age);
  if (gymName) {
    if (band === "kid") return `${w.ringName}, ${w.age}, started showing up at ${gymName}. ${w.background}. Green.`;
    return `${w.ringName} is in at ${gymName}. ${w.age}. ${w.background}.`;
  }
  if (band === "kid") return `${w.ringName} is ${w.age}, out of ${w.hometown}. ${w.background}. Open mat, then somebody wrote the name down.`;
  if (band === "changer") return `${w.ringName} is ${w.age}, from ${w.hometown}. ${w.background}. They stayed in a gym long enough to have a finish.`;
  if (band === "late") return `${w.ringName}, ${w.age}, out of ${w.hometown}. Been around. The independents already know the name.`;
  return `${w.ringName} is ${w.age}, from ${w.hometown}. ${w.background}. Another independent looking for a card.`;
}

export function tickArrivals(s: GameSave, rng: () => number) {
  if (s.day % 7 !== 1 && !chance(rng, 0.08)) return;
  if (generatedCount(s) >= 80) return;
  if (!chance(rng, s.day % 7 === 1 ? 0.42 : 0.16)) return;
  const w = makeProspect(s, rng);
  if (!w) return;
  s.wrestlers[w.id] = w;
  dressRingNames(s.wrestlers);
  s.news.unshift({
    id: uid("arr", rng),
    week: s.week,
    year: s.year,
    headline: `${w.ringName} on the independents`,
    body: arrivalCopy(w),
    kind: "rumor",
    source: "The Circuit",
    desk: "rumor",
  });
}
