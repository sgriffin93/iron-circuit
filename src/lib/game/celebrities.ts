import { weekdayOf } from "./booking-data";
import { openHandshake, stampContract } from "./contracts";
import { BACKGROUNDS } from "./data";
import { clamp } from "./rng";
import type {
  CelebrityDealKind,
  CelebrityField,
  CelebrityState,
  CelebrityTier,
  GameSave,
  LookId,
  PromotionSize,
  Show,
  Style,
  Wrestler,
} from "./types";

export const TIER_LABEL: Record<CelebrityTier, string> = {
  A: "A-list",
  B: "B-list",
  C: "C-list",
  D: "D-list",
  Fad: "Fad",
};

export const FIELD_LABEL: Record<CelebrityField, string> = {
  action: "Action picture",
  music: "Recording artist",
  "combat-sports": "Combat sports",
  television: "Late night",
  internet: "Internet boxing",
  athlete: "Olympic athlete",
  radio: "Sports radio",
  influencer: "Influencer",
};

export const DEAL_LABEL: Record<CelebrityDealKind, string> = {
  "one-shot": "One-shot appearance",
  "guest-run": "Guest run",
  ambassador: "Ambassador",
  committed: "Full-time commitment",
};

export const DEAL_BLURB: Record<CelebrityDealKind, string> = {
  "one-shot": "One date. They fly in, they work, they leave.",
  "guest-run": "A handful of dates. You work around their calendar.",
  ambassador: "Semi-permanent. Monthly pay. They still have a real-world schedule.",
  committed: "They dropped the other career. They train, they tour, they get over like anybody else.",
};

const SIZE_RANK: Record<PromotionSize, number> = {
  school: 0,
  indie: 1,
  regional: 2,
  national: 3,
  global: 4,
};

const MIN_SIZE: Record<CelebrityTier, PromotionSize> = {
  A: "national",
  B: "regional",
  C: "indie",
  D: "school",
  Fad: "indie",
};

/** Per-appearance (one-shot / guest-run) and monthly (ambassador). */
const FEE: Record<CelebrityTier, { shot: number; guest: number; month: number }> = {
  A: { shot: 28000, guest: 14000, month: 42000 },
  B: { shot: 11000, guest: 5500, month: 16000 },
  C: { shot: 4200, guest: 2200, month: 7200 },
  D: { shot: 900, guest: 450, month: 1800 },
  Fad: { shot: 3600, guest: 1800, month: 5400 },
};

const GATE: Record<CelebrityTier, number> = {
  A: 0.35,
  B: 0.22,
  C: 0.12,
  D: 0.05,
  Fad: 0.08,
};

interface CelebSeed {
  id: string;
  name: string;
  ringName: string;
  hometown: string;
  gimmick: string;
  alignment: "face" | "heel" | "tweener";
  style: Style;
  lookId: LookId;
  gender: "man" | "woman";
  age: number;
  finisher: string;
  signature: string;
  stats: Wrestler["stats"];
  fame: number;
  tier: CelebrityTier;
  field: CelebrityField;
  blockedWeekdays: number[];
  canCommit: boolean;
}

const SEEDS: CelebSeed[] = [
  {
    id: "celeb-wilder",
    name: "Cole Wilder",
    ringName: "Cole Wilder",
    hometown: "Santa Monica, CA",
    gimmick: "The action lead who wants a real fight",
    alignment: "face",
    style: "brawler",
    lookId: "striker",
    gender: "man",
    age: 38,
    finisher: "Marquee Kick",
    signature: "Hero punch",
    stats: { power: 48, technical: 22, aerial: 24, charisma: 84, stamina: 40, psychology: 28, toughness: 44 },
    fame: 88,
    tier: "A",
    field: "action",
    blockedWeekdays: [1, 2, 3, 4],
    canCommit: false,
  },
  {
    id: "celeb-marlowe",
    name: "Lena Marlowe",
    ringName: "Lena Marlowe",
    hometown: "Nashville, TN",
    gimmick: "Arena pop, borrowed boots",
    alignment: "face",
    style: "allrounder",
    lookId: "highflyer",
    gender: "woman",
    age: 31,
    finisher: "Chorus Line",
    signature: "Hair whip into kick",
    stats: { power: 22, technical: 18, aerial: 36, charisma: 92, stamina: 38, psychology: 30, toughness: 20 },
    fame: 86,
    tier: "A",
    field: "music",
    blockedWeekdays: [1, 2, 3, 4],
    canCommit: false,
  },
  {
    id: "celeb-dash",
    name: "Rico Dash",
    ringName: "Rico Dash",
    hometown: "Albuquerque, NM",
    gimmick: "Cage credits, first-time rope work",
    alignment: "heel",
    style: "brawler",
    lookId: "brawler",
    gender: "man",
    age: 34,
    finisher: "Grounded",
    signature: "Sprawl and forearm",
    stats: { power: 62, technical: 34, aerial: 18, charisma: 52, stamina: 58, psychology: 28, toughness: 70 },
    fame: 64,
    tier: "B",
    field: "combat-sports",
    blockedWeekdays: [1, 2, 3],
    canCommit: false,
  },
  {
    id: "celeb-hartley",
    name: "Grant Hartley",
    ringName: "Grant Hartley",
    hometown: "Manhattan, NY",
    gimmick: "The desk, in boots",
    alignment: "tweener",
    style: "allrounder",
    lookId: "veteran",
    gender: "man",
    age: 47,
    finisher: "Monologue",
    signature: "Awkward punchline",
    stats: { power: 18, technical: 14, aerial: 10, charisma: 80, stamina: 22, psychology: 48, toughness: 16 },
    fame: 58,
    tier: "B",
    field: "television",
    blockedWeekdays: [1, 2, 3, 4],
    canCommit: false,
  },
  {
    id: "celeb-kj",
    name: "KJ Webb",
    ringName: "KJ Webb",
    hometown: "Cleveland, OH",
    gimmick: "The internet boxer who actually trained",
    alignment: "heel",
    style: "brawler",
    lookId: "striker",
    gender: "man",
    age: 28,
    finisher: "Livestream Right",
    signature: "Showboat jab",
    stats: { power: 86, technical: 84, aerial: 82, charisma: 88, stamina: 86, psychology: 18, toughness: 84 },
    fame: 62,
    tier: "C",
    field: "internet",
    blockedWeekdays: [2],
    canCommit: true,
  },
  {
    id: "celeb-april",
    name: "April Cho",
    ringName: "April Cho",
    hometown: "St. Paul, MN",
    gimmick: "Floor exercise, borrowed ring time",
    alignment: "face",
    style: "highflyer",
    lookId: "highflyer",
    gender: "woman",
    age: 24,
    finisher: "Vault",
    signature: "Springboard cartwheel",
    stats: { power: 28, technical: 40, aerial: 72, charisma: 58, stamina: 50, psychology: 26, toughness: 24 },
    fame: 44,
    tier: "C",
    field: "athlete",
    blockedWeekdays: [1, 3],
    canCommit: false,
  },
  {
    id: "celeb-tad",
    name: "Tad Milner",
    ringName: "Tad Milner",
    hometown: "Tulsa, OK",
    gimmick: "Hot take, cold boots",
    alignment: "heel",
    style: "brawler",
    lookId: "veteran",
    gender: "man",
    age: 52,
    finisher: "On Hold",
    signature: "Mic drop, then a punch",
    stats: { power: 24, technical: 12, aerial: 8, charisma: 48, stamina: 20, psychology: 22, toughness: 28 },
    fame: 22,
    tier: "D",
    field: "radio",
    blockedWeekdays: [],
    canCommit: false,
  },
  {
    id: "celeb-sky",
    name: "Sky Vellum",
    ringName: "Sky Vellum",
    hometown: "Austin, TX",
    gimmick: "The algorithm, in sequins",
    alignment: "face",
    style: "allrounder",
    lookId: "striker",
    gender: "woman",
    age: 23,
    finisher: "For You Page",
    signature: "Pose, then a kick",
    stats: { power: 20, technical: 16, aerial: 28, charisma: 72, stamina: 30, psychology: 18, toughness: 18 },
    fame: 48,
    tier: "Fad",
    field: "influencer",
    blockedWeekdays: [1],
    canCommit: false,
  },
  {
    id: "celeb-raven",
    name: "Raven Cole",
    ringName: "Raven Cole",
    hometown: "Los Angeles, CA",
    gimmick: "The prestige picture who wants a real bump",
    alignment: "face",
    style: "allrounder",
    lookId: "striker",
    gender: "woman",
    age: 36,
    finisher: "Red Carpet",
    signature: "Hero slap",
    stats: { power: 26, technical: 20, aerial: 22, charisma: 90, stamina: 32, psychology: 44, toughness: 24 },
    fame: 90,
    tier: "A",
    field: "action",
    blockedWeekdays: [1, 2, 3, 4],
    canCommit: false,
  },
  {
    id: "celeb-jax",
    name: "Jax Pender",
    ringName: "Jax Pender",
    hometown: "Atlanta, GA",
    gimmick: "Arena pop, borrowed boots",
    alignment: "heel",
    style: "brawler",
    lookId: "brawler",
    gender: "man",
    age: 33,
    finisher: "Dropped Verse",
    signature: "Crowd taunt into punch",
    stats: { power: 44, technical: 18, aerial: 26, charisma: 88, stamina: 42, psychology: 30, toughness: 40 },
    fame: 84,
    tier: "A",
    field: "music",
    blockedWeekdays: [1, 2, 3],
    canCommit: false,
  },
  {
    id: "celeb-bolt",
    name: "Marcus Bolt",
    ringName: "Marcus Bolt",
    hometown: "Columbus, OH",
    gimmick: "The football hire who didn't stay retired",
    alignment: "face",
    style: "powerhouse",
    lookId: "powerhouse",
    gender: "man",
    age: 37,
    finisher: "Goal Line",
    signature: "Spear",
    stats: { power: 78, technical: 22, aerial: 14, charisma: 70, stamina: 40, psychology: 20, toughness: 74 },
    fame: 66,
    tier: "B",
    field: "athlete",
    blockedWeekdays: [1, 2, 3, 4],
    canCommit: false,
  },
  {
    id: "celeb-iris",
    name: "Iris Denham",
    ringName: "Iris Denham",
    hometown: "Manhattan, NY",
    gimmick: "Soap heat, borrowed boots",
    alignment: "heel",
    style: "allrounder",
    lookId: "veteran",
    gender: "woman",
    age: 41,
    finisher: "Cliffhanger",
    signature: "Hair whip, then a slap",
    stats: { power: 18, technical: 16, aerial: 14, charisma: 82, stamina: 24, psychology: 52, toughness: 18 },
    fame: 60,
    tier: "B",
    field: "television",
    blockedWeekdays: [1, 2, 3, 4],
    canCommit: false,
  },
  {
    id: "celeb-loop",
    name: "Loop Cassidy",
    ringName: "Loop Cassidy",
    hometown: "Phoenix, AZ",
    gimmick: "The upload who trained",
    alignment: "tweener",
    style: "brawler",
    lookId: "striker",
    gender: "man",
    age: 26,
    finisher: "Subscribe",
    signature: "Showboat jab",
    stats: { power: 48, technical: 28, aerial: 36, charisma: 76, stamina: 44, psychology: 22, toughness: 40 },
    fame: 50,
    tier: "C",
    field: "internet",
    blockedWeekdays: [2],
    canCommit: true,
  },
  {
    id: "celeb-mira",
    name: "Mira Okoye",
    ringName: "Mira Okoye",
    hometown: "Minneapolis, MN",
    gimmick: "Olympic Greco, borrowed ring time",
    alignment: "face",
    style: "technician",
    lookId: "technician",
    gender: "woman",
    age: 29,
    finisher: "Gold Medal",
    signature: "High crotch takedown",
    stats: { power: 58, technical: 80, aerial: 22, charisma: 48, stamina: 70, psychology: 36, toughness: 62 },
    fame: 46,
    tier: "C",
    field: "athlete",
    blockedWeekdays: [1, 3],
    canCommit: true,
  },
  {
    id: "celeb-wally",
    name: "Wally Petch",
    ringName: "Wally Petch",
    hometown: "Omaha, NE",
    gimmick: "Local weather, colder boots",
    alignment: "face",
    style: "allrounder",
    lookId: "veteran",
    gender: "man",
    age: 58,
    finisher: "Doppler",
    signature: "Awkward punchline",
    stats: { power: 16, technical: 12, aerial: 8, charisma: 44, stamina: 18, psychology: 20, toughness: 22 },
    fame: 18,
    tier: "D",
    field: "radio",
    blockedWeekdays: [],
    canCommit: false,
  },
  {
    id: "celeb-zizi",
    name: "Zizi Spark",
    ringName: "Zizi Spark",
    hometown: "Miami, FL",
    gimmick: "The dance, in sequins",
    alignment: "face",
    style: "highflyer",
    lookId: "highflyer",
    gender: "woman",
    age: 22,
    finisher: "Spark Out",
    signature: "Pose, then a kick",
    stats: { power: 18, technical: 14, aerial: 42, charisma: 74, stamina: 34, psychology: 16, toughness: 16 },
    fame: 52,
    tier: "Fad",
    field: "influencer",
    blockedWeekdays: [1],
    canCommit: false,
  },
  {
    id: "celeb-knox",
    name: "Knox Adler",
    ringName: "Knox Adler",
    hometown: "Los Angeles, CA",
    gimmick: "The prestige lead who wants a real bump",
    alignment: "face",
    style: "brawler",
    lookId: "striker",
    gender: "man",
    age: 44,
    finisher: "Marquee Right",
    signature: "Hero punch",
    stats: { power: 50, technical: 20, aerial: 18, charisma: 88, stamina: 36, psychology: 40, toughness: 46 },
    fame: 86,
    tier: "A",
    field: "action",
    blockedWeekdays: [1, 2, 3, 4],
    canCommit: false,
  },
  {
    id: "celeb-vega",
    name: "Sable Vega",
    ringName: "Sable Vega",
    hometown: "San Juan",
    gimmick: "Arena pop, borrowed boots",
    alignment: "heel",
    style: "allrounder",
    lookId: "highflyer",
    gender: "woman",
    age: 31,
    finisher: "Dropped Verse",
    signature: "Pose, then a kick",
    stats: { power: 24, technical: 22, aerial: 40, charisma: 90, stamina: 38, psychology: 32, toughness: 22 },
    fame: 82,
    tier: "A",
    field: "music",
    blockedWeekdays: [1, 2, 3],
    canCommit: false,
  },
  {
    id: "celeb-hamm",
    name: "Titus Hamm",
    ringName: "Titus Hamm",
    hometown: "Albuquerque, NM",
    gimmick: "Cage lights, borrowed ring time",
    alignment: "tweener",
    style: "brawler",
    lookId: "striker",
    gender: "man",
    age: 34,
    finisher: "Grounded",
    signature: "Sprawl, then a punch",
    stats: { power: 70, technical: 36, aerial: 16, charisma: 58, stamina: 64, psychology: 28, toughness: 78 },
    fame: 64,
    tier: "B",
    field: "combat-sports",
    blockedWeekdays: [1, 2, 3],
    canCommit: false,
  },
  {
    id: "celeb-penny",
    name: "Penny Shore",
    ringName: "Penny Shore",
    hometown: "Chicago, IL",
    gimmick: "Late night, borrowed boots",
    alignment: "face",
    style: "allrounder",
    lookId: "veteran",
    gender: "woman",
    age: 39,
    finisher: "Desk Slam",
    signature: "Monologue slap",
    stats: { power: 18, technical: 16, aerial: 14, charisma: 80, stamina: 26, psychology: 50, toughness: 18 },
    fame: 58,
    tier: "B",
    field: "television",
    blockedWeekdays: [1, 2, 3, 4],
    canCommit: false,
  },
  {
    id: "celeb-dino",
    name: "Dino Voss",
    ringName: "Dino Voss",
    hometown: "Cleveland, OH",
    gimmick: "The upload who trained",
    alignment: "heel",
    style: "brawler",
    lookId: "brawler",
    gender: "man",
    age: 27,
    finisher: "Clip",
    signature: "Showboat jab",
    stats: { power: 52, technical: 24, aerial: 30, charisma: 72, stamina: 46, psychology: 20, toughness: 44 },
    fame: 46,
    tier: "C",
    field: "internet",
    blockedWeekdays: [2],
    canCommit: true,
  },
  {
    id: "celeb-gale",
    name: "Gale Orth",
    ringName: "Gale Orth",
    hometown: "Des Moines, IA",
    gimmick: "Local radio, colder boots",
    alignment: "face",
    style: "allrounder",
    lookId: "veteran",
    gender: "woman",
    age: 51,
    finisher: "Sign-off",
    signature: "Awkward punchline",
    stats: { power: 14, technical: 12, aerial: 8, charisma: 42, stamina: 18, psychology: 22, toughness: 16 },
    fame: 16,
    tier: "D",
    field: "radio",
    blockedWeekdays: [],
    canCommit: false,
  },
  {
    id: "celeb-nemo",
    name: "Nemo Park",
    ringName: "Nemo Park",
    hometown: "Eugene, OR",
    gimmick: "Olympic track, borrowed ring time",
    alignment: "face",
    style: "highflyer",
    lookId: "highflyer",
    gender: "woman",
    age: 25,
    finisher: "Gold Lap",
    signature: "Spear, then a kip-up",
    stats: { power: 40, technical: 28, aerial: 62, charisma: 52, stamina: 78, psychology: 24, toughness: 36 },
    fame: 44,
    tier: "C",
    field: "athlete",
    blockedWeekdays: [1, 3],
    canCommit: true,
  },
  {
    id: "celeb-fizz",
    name: "Fizz Arroyo",
    ringName: "Fizz Arroyo",
    hometown: "Las Vegas, NV",
    gimmick: "The dance, in sequins",
    alignment: "face",
    style: "highflyer",
    lookId: "striker",
    gender: "man",
    age: 24,
    finisher: "Fizz Out",
    signature: "Pose, then a kick",
    stats: { power: 22, technical: 16, aerial: 38, charisma: 70, stamina: 36, psychology: 16, toughness: 18 },
    fame: 50,
    tier: "Fad",
    field: "influencer",
    blockedWeekdays: [1],
    canCommit: false,
  },
];

export const CELEB_IDS = SEEDS.map((s) => s.id);

function celebrityState(seed: CelebSeed): CelebrityState {
  return {
    tier: seed.tier,
    field: seed.field,
    dealKind: null,
    appearancesLeft: 0,
    blockedWeekdays: [...seed.blockedWeekdays],
    committed: false,
    canCommit: seed.canCommit,
    fame: seed.fame,
  };
}

export function seedCelebrities(): Wrestler[] {
  return SEEDS.map((seed) => ({
    id: seed.id,
    name: seed.name,
    ringName: seed.ringName,
    hometown: seed.hometown,
    gimmick: seed.gimmick,
    alignment: seed.alignment,
    style: seed.style,
    lookId: seed.lookId,
    hue: 0,
    gender: seed.gender,
    tagPartnerId: null,
    portraitId: seed.id,
    stats: { ...seed.stats },
    popularity: seed.fame,
    momentum: 20,
    morale: 70,
    condition: 100,
    age: seed.age,
    experience: seed.id === "celeb-kj" ? 22 : 4,
    background: BACKGROUNDS[seed.id],
    finisher: seed.finisher,
    signature: seed.signature,
    catchphrase: null,
    celebrity: celebrityState(seed),
    contract: openHandshake(seed.fame, 1),
    injuredWeeks: 0,
    isPlayer: false,
    wins: 0,
    losses: 0,
    draws: 0,
  }));
}

export function isCelebrity(w: Wrestler | undefined | null): w is Wrestler & { celebrity: CelebrityState } {
  return Boolean(w?.celebrity);
}

export function celebOnDeal(w: Wrestler) {
  const c = w.celebrity;
  if (!c) return false;
  if (c.committed) return true;
  return Boolean(c.dealKind && c.appearancesLeft > 0);
}

export function minSizeFor(tier: CelebrityTier): PromotionSize {
  return MIN_SIZE[tier];
}

export function sizeAllowsCeleb(size: PromotionSize, tier: CelebrityTier) {
  return SIZE_RANK[size] >= SIZE_RANK[MIN_SIZE[tier]];
}

export function celebFee(tier: CelebrityTier, kind: CelebrityDealKind) {
  const row = FEE[tier];
  if (kind === "one-shot") return row.shot;
  if (kind === "guest-run") return row.guest;
  if (kind === "ambassador") return row.month;
  return Math.round(row.month * 1.4);
}

export function celebAppearanceFee(w: Wrestler) {
  const c = w.celebrity;
  if (!c || !c.dealKind || c.committed) return 0;
  if (c.dealKind === "ambassador") return 0;
  if (c.dealKind === "one-shot") return FEE[c.tier].shot;
  if (c.dealKind === "guest-run") return FEE[c.tier].guest;
  return 0;
}

export function celebrityGateBoost(s: GameSave, show: Show) {
  let boost = 0;
  const seen = new Set<string>();
  for (const seg of show.segments) {
    for (const id of seg.workerIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const w = s.wrestlers[id];
      const c = w?.celebrity;
      if (!c || !celebOnDeal(w!)) continue;
      boost += GATE[c.tier];
    }
  }
  return Math.min(0.55, boost);
}

export function celebAvailable(w: Wrestler, year: number, month: number, day: number) {
  const c = w.celebrity;
  if (!c) return true;
  if (c.committed) return w.injuredWeeks <= 0;
  if (!c.dealKind || c.appearancesLeft <= 0) return false;
  if (w.injuredWeeks > 0) return false;
  const wd = weekdayOf(year, month, day);
  if (c.blockedWeekdays.includes(wd)) return false;
  return true;
}

export function scheduleNote(w: Wrestler) {
  const c = w.celebrity;
  if (!c) return "";
  if (c.committed) return "Committed. They work the road like anybody else.";
  if (!c.dealKind) return `${TIER_LABEL[c.tier]} · ${FIELD_LABEL[c.field]}. One deal at a time.`;
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const blocked = c.blockedWeekdays.map((d) => days[d]).join(", ");
  if (c.dealKind === "ambassador") {
    return blocked
      ? `Ambassador. Monthly guarantee. Dark: ${blocked}.`
      : "Ambassador. Monthly guarantee. Calendar is open.";
  }
  if (c.dealKind === "one-shot") return "One date left. Then they go home.";
  return `${c.appearancesLeft} dates left${blocked ? ` · dark: ${blocked}` : ""}.`;
}

export function canOfferCeleb(s: GameSave, wrestlerId: string, kind: CelebrityDealKind) {
  const w = s.wrestlers[wrestlerId];
  const promo = s.promotions[s.companyId];
  const c = w?.celebrity;
  if (!w || !promo || !c) return false;
  if (celebOnDeal(w) && w.contract.promotionId !== promo.id) return false;
  if (c.dealKind && c.appearancesLeft > 0 && w.contract.promotionId && w.contract.promotionId !== promo.id) return false;
  if (kind === "committed" && !c.canCommit) return false;
  if (!sizeAllowsCeleb(promo.size, c.tier)) return false;
  const fee = celebFee(c.tier, kind);
  const cash = s.role === "owner" ? promo.money : s.showBudget;
  if (kind === "ambassador" || kind === "committed") {
    return cash >= fee;
  }
  return cash >= fee;
}

function charge(s: GameSave, amount: number) {
  const promo = s.promotions[s.companyId];
  if (!promo) return false;
  if (s.role === "owner") {
    if (promo.money < amount) return false;
    promo.money -= amount;
    s.money = promo.money;
  } else {
    if (s.showBudget < amount) return false;
    s.showBudget -= amount;
  }
  return true;
}

export function offerCelebDeal(s: GameSave, wrestlerId: string, kind: CelebrityDealKind) {
  const w = s.wrestlers[wrestlerId];
  const promo = s.promotions[s.companyId];
  const c = w?.celebrity;
  if (!w || !promo || !c) return false;
  if (!canOfferCeleb(s, wrestlerId, kind)) return false;
  const fee = celebFee(c.tier, kind);
  if (kind === "one-shot" || kind === "guest-run") {
    if (!charge(s, fee)) return false;
  } else if (!charge(s, fee)) {
    return false;
  }

  for (const p of Object.values(s.promotions)) {
    p.rosterIds = p.rosterIds.filter((id) => id !== w.id);
  }

  const appearances = kind === "one-shot" ? 1 : kind === "guest-run" ? 4 : kind === "committed" ? 99 : 24;
  c.dealKind = kind;
  c.appearancesLeft = appearances;
  c.committed = kind === "committed";
  if (kind === "committed") c.blockedWeekdays = [];

  w.contract = stampContract({
    promotionId: promo.id,
    kind: kind === "committed" ? "written" : "handshake",
    appearanceFee: kind === "committed" ? 0 : kind === "ambassador" ? 0 : celebFee(c.tier, kind === "one-shot" ? "one-shot" : "guest-run"),
    monthlySalary: kind === "committed" ? Math.round(celebFee(c.tier, "committed") / 4) : kind === "ambassador" ? celebFee(c.tier, "ambassador") : 0,
    merchCut: c.tier === "A" || c.tier === "B" ? 18 : 10,
    perks: kind === "committed" || kind === "ambassador" ? ["private"] : [],
    monthsRemaining: kind === "committed" ? 12 : kind === "ambassador" ? 6 : 0,
    startWeek: s.week,
  });
  if (!promo.rosterIds.includes(w.id)) promo.rosterIds.push(w.id);
  w.morale = clamp(w.morale + (kind === "committed" ? 16 : 6), 10, 100);
  return true;
}

export function dropCelebDeal(s: GameSave, wrestlerId: string) {
  const w = s.wrestlers[wrestlerId];
  const c = w?.celebrity;
  if (!w || !c) return false;
  for (const p of Object.values(s.promotions)) {
    p.rosterIds = p.rosterIds.filter((id) => id !== w.id);
  }
  c.dealKind = null;
  c.appearancesLeft = 0;
  c.committed = false;
  w.contract = openHandshake(c.fame, s.week);
  w.popularity = c.fame;
  return true;
}

export function freezeCelebPop(w: Wrestler) {
  const c = w.celebrity;
  if (!c || c.committed) return;
  w.popularity = c.fame;
}

export function tickCelebrities(s: GameSave) {
  for (const w of Object.values(s.wrestlers)) {
    const c = w.celebrity;
    if (!c) continue;
    if (c.tier === "Fad" && s.day % 7 === 1) {
      c.fame = clamp(c.fame - 2, 8, 99);
      if (!c.committed) w.popularity = c.fame;
    }
    if (c.committed) {
      c.fame = w.popularity;
      continue;
    }
    if (c.dealKind === "ambassador" && s.day === 1) {
      const home = s.promotions[w.contract.promotionId];
      const fee = celebFee(c.tier, "ambassador");
      if (home && home.money >= fee) {
        home.money -= fee;
        if (home.id === s.companyId && s.role === "owner") s.money = home.money;
      } else if (c.appearancesLeft > 0) {
        c.appearancesLeft = 0;
      }
    }
    if (c.dealKind && c.appearancesLeft <= 0 && !c.committed) {
      dropCelebDeal(s, w.id);
    }
  }
}

export function noteCelebAppearance(w: Wrestler) {
  const c = w.celebrity;
  if (!c || c.committed || c.dealKind === "ambassador") return;
  if (c.appearancesLeft > 0) c.appearancesLeft -= 1;
}

export function unsignedCelebs(s: GameSave) {
  return Object.values(s.wrestlers)
    .filter((w) => w.celebrity && !celebOnDeal(w))
    .sort((a, b) => (b.celebrity?.fame ?? 0) - (a.celebrity?.fame ?? 0));
}

export function signedCelebs(s: GameSave, promotionId = s.companyId) {
  return Object.values(s.wrestlers).filter(
    (w) => w.celebrity && celebOnDeal(w) && w.contract.promotionId === promotionId,
  );
}

export function injectCelebrities(s: GameSave) {
  for (const w of seedCelebrities()) {
    if (s.wrestlers[w.id]) {
      if (!s.wrestlers[w.id]!.celebrity) s.wrestlers[w.id]!.celebrity = w.celebrity;
      continue;
    }
    s.wrestlers[w.id] = w;
  }
}
