import type {
  Alignment,
  BattleCommand,
  BattleSkill,
  CombatMove,
  CreateDraft,
  Division,
  Gender,
  LookId,
  PromotionSize,
  StatKey,
  Stats,
  Style,
  Wrestler,
} from "./types";
import { seedContract } from "./contracts";
import { phraseFor } from "./catchphrases";
import { clamp, irand, mixSeed, mulberry32, pick } from "./rng";
import { FA_SEEDS, LEGEND_SEEDS, WORLD_SEEDS } from "./world-roster";

export type RosterSeed = {
  id: string;
  name: string;
  ringName: string;
  hometown: string;
  gimmick: string;
  alignment: Alignment;
  style: Style;
  lookId: LookId;
  hue: number;
  stats: Stats;
  popularity: number;
  age: number;
  finisher: string;
  signature: string;
  promotionId: string;
  exclusive: boolean;
  gender?: Gender;
  tagPartnerId?: string | null;
  background?: string;
  /** Wrestling years. Green athletes stay low even if they're older. */
  experience?: number;
  /** Special attraction. Unsigned veterans the office can still book. */
  legend?: boolean;
};

export const LOOKS: { id: LookId; label: string; blurb: string }[] =



[
{ id: "powerhouse", label: "The Mountain", blurb: "A heavyweight in black trunks and boots." },
{ id: "technician", label: "The Classic", blurb: "White trunks, knee pads, chain-wrestling posture." },
{ id: "highflyer", label: "The Aerialist", blurb: "Lean, red-and-white tights, bounce in the knees." },
{ id: "lucha", label: "The Mask", blurb: "Blue-and-gold luchador, pride in every step." },
{ id: "striker", label: "The Striker", blurb: "Ponytail, black gear, crisp kicks and elbows." },
{ id: "brawler", label: "The Brawler", blurb: "Denim shorts, taped fists, bar-fight energy." },
{ id: "monster", label: "The Monster", blurb: "Face paint, spiked gear, a walking heat magnet." },
{ id: "veteran", label: "The Vet", blurb: "Grey at the temples, maroon trunks, nothing wasted." }];


export const STYLE_DEFAULTS: Record<Style, Stats> = {
  powerhouse: {
    power: 68,
    technical: 38,
    aerial: 22,
    charisma: 48,
    stamina: 54,
    psychology: 40,
    toughness: 66
  },
  technician: {
    power: 40,
    technical: 70,
    aerial: 38,
    charisma: 44,
    stamina: 52,
    psychology: 66,
    toughness: 44
  },
  highflyer: {
    power: 32,
    technical: 48,
    aerial: 74,
    charisma: 56,
    stamina: 46,
    psychology: 40,
    toughness: 34
  },
  brawler: {
    power: 62,
    technical: 34,
    aerial: 28,
    charisma: 50,
    stamina: 60,
    psychology: 34,
    toughness: 70
  },
  allrounder: {
    power: 50,
    technical: 52,
    aerial: 48,
    charisma: 50,
    stamina: 52,
    psychology: 50,
    toughness: 50
  }
};

export const STAT_LABELS: Record<StatKey, string> = {
  power: "Power",
  technical: "Technical",
  aerial: "Aerial",
  charisma: "Charisma",
  stamina: "Stamina",
  psychology: "Psychology",
  toughness: "Toughness"
};

export const TRAINING: {
  id: string;
  label: string;
  blurb: string;
  primary: StatKey;
  secondary: StatKey;
  school: number;
  risk: number;
}[] = [
{
  id: "power",
  label: "Iron Room",
  blurb: "Squats, rows, and slam drills until the plates rattle.",
  primary: "power",
  secondary: "toughness",
  school: 14,
  risk: 0.04
},
{
  id: "technical",
  label: "Chain Wrestling",
  blurb: "Holds, counters, and the ugly beautiful work in the middle.",
  primary: "technical",
  secondary: "psychology",
  school: 16,
  risk: 0.02
},
{
  id: "aerial",
  label: "High Spots",
  blurb: "Turnbuckle timing. The mat does not forgive a late rotation.",
  primary: "aerial",
  secondary: "stamina",
  school: 12,
  risk: 0.1
},
{
  id: "promo",
  label: "Promo Lab",
  blurb: "A handheld camera, a cheap curtain, and the truth.",
  primary: "charisma",
  secondary: "psychology",
  school: 13,
  risk: 0
},
{
  id: "roadwork",
  label: "Roadwork",
  blurb: "Dawn miles. The gas tank is a title in itself.",
  primary: "stamina",
  secondary: "toughness",
  school: 12,
  risk: 0.03
},
{
  id: "psych",
  label: "Ring Psychology",
  blurb: "When to rest, when to explode, when to let them hate you.",
  primary: "psychology",
  secondary: "charisma",
  school: 18,
  risk: 0
}];


export const FINISHERS: Record<Style, string[]> = {
  powerhouse: ["Iron Collapse", "Avalanche Bomb", "Blackout Slam", "Frontier Driver"],
  technician: ["Circuit Breaker", "Cross-Arm Orchid", "Figure Four Lock", "Bridging Cradle"],
  highflyer: ["Shooting Star Press", "450 Splash", "Moonsault", "Springboard Cutter"],
  brawler: ["Last Call", "Barbed Lariat", "Streetlight", "Drink Ticket"],
  allrounder: ["Main Event", "Circuit Cutter", "Sudden Death", "The Appointment"]
};

export const SIGNATURES: Record<Style, string[]> = {
  powerhouse: ["Falling powerslam", "Corner avalanche", "Big boot"],
  technician: ["Northern lights suplex", "Armbar takeover", "Dragon screw"],
  highflyer: ["Tope suicida", "Asai moonsault", "Hurricanrana"],
  brawler: ["Chair? No. Forearm storm", "Elbow smash", "Stomps in the corner"],
  allrounder: ["Suplex chain", "Dropkick", "Delayed vertical"]
};

export const GIMMICKS = [
"Honest worker",
"Southern Storm",
"Quiet technician",
"House-show worker",
"The Appointment",
"Midnight Circuit",
"Blue-collar heel",
"The Deacon",
"Paper Champion",
"No-Sell Nick",
"The Prodigy",
"Old Territory"];


export const HOMETOWNS = [
"Gary, IN",
"El Paso, TX",
"Portland, OR",
"Birmingham, AL",
"Queens, NY",
"Tulsa, OK",
"Fresno, CA",
"Halifax, NS",
"Osaka",
"Mexico City",
"Cardiff",
"Cleveland, OH",
"Savannah, GA",
"Winnipeg"];


export function emptyDraft(): CreateDraft {
  return {
    name: "",
    ringName: "",
    hometown: "Gary, IN",
    gimmick: "Honest worker",
    alignment: "face",
    style: "allrounder",
    lookId: "technician",
    finisher: "Circuit Cutter",
    signature: "Suplex chain",
    flex: {}
  };
}

export function mergedStats(style: Style, flex: Partial<Record<StatKey, number>> = {}): Stats {
  const base = { ...STYLE_DEFAULTS[style] };
  for (const key of Object.keys(flex) as StatKey[]) {
    const extra = flex[key] ?? 0;
    base[key] = Math.max(15, Math.min(90, base[key] + extra));
  }
  return base;
}

/** Popularity is overness. Skills are in-ring ability. Most people sit near their pop; some don't. */
export const BACKGROUNDS: Record<string, string> = {
  "doc-crowe": "Catch-as-catch-can",
  "riley-dunn": "Amateur gymnastics",
  "mara-vale": "Kickboxing",
  "jonah-pike": "Amateur lifting",
  "hammer-nash": "Warehouse circuit",
  "rio-vane": "Unmasked lucha",
  "sable-quinn": "Kickboxing",
  "el-sol": "Lucha lineage",
  "brick-hollis": "Shift work / amateur lifting",
  "vesper-kane": "Amateur wrestling",
  "cole-brennan": "The territories",
  "onyx-rhodes": "National television",
  "dante-crowe": "Bodybuilding",
  "kaito-mori": "Junior heavyweight dojo",
  "rex-calder": "College football",
  "nova-finch": "The independents",
  "lucky-stiles": "Territory heel",
  "yelena-volk": "Amateur lifting",
  "gage-harlan": "Country radio",
  "mercy-graves": "Amateur wrestling",
  "captain-redd": "Merchant marine",
  "priestess-vale": "Theater",
  "iron-mike-foley": "House-show circuit",
  "chris-lane": "Modeling",
  "kit-brennan": "Catch gym",
  "tess-harlan": "Family office, real work",
  "wren-cole": "The independents",
  "dana-rook": "Kickboxing",
  "marisol-peck": "The independents",
  "lila-lang": "Fairgrounds / tumbling",
  "annie-voss": "College softball",
  "rosa-sol": "Lucha lineage",
  "ivy-sane": "Dojo",
  "thea-quinn": "Amateur wrestling",
  "nia-cross": "The independents",
  "celeste-ash": "Pageants / television",
  "irina-volk": "Amateur lifting",
  "celeb-wilder": "Action pictures",
  "celeb-marlowe": "Recording artist",
  "celeb-dash": "MMA",
  "celeb-hartley": "Late night",
  "celeb-kj": "Internet boxing",
  "celeb-april": "NCAA gymnastics",
  "celeb-tad": "Talk radio",
  "celeb-sky": "Influencer",
  "celeb-raven": "Action pictures",
  "celeb-jax": "Recording artist",
  "celeb-bolt": "NFL",
  "celeb-iris": "Daytime television",
  "celeb-loop": "Internet boxing",
  "celeb-mira": "Olympic Greco-Roman",
  "celeb-wally": "Talk radio",
  "celeb-zizi": "Influencer",
  "celeb-knox": "Action pictures",
  "celeb-vega": "Recording artist",
  "celeb-hamm": "MMA",
  "celeb-penny": "Late night",
  "celeb-dino": "Internet boxing",
  "celeb-gale": "Talk radio",
  "celeb-nemo": "Olympic track",
  "celeb-fizz": "Influencer",
};

const STYLE_FOR_LOOK: Record<LookId, Style> = {
  powerhouse: "powerhouse",
  technician: "technician",
  highflyer: "highflyer",
  lucha: "highflyer",
  striker: "allrounder",
  brawler: "brawler",
  monster: "powerhouse",
  veteran: "allrounder",
};

const LOCAL_BACKGROUNDS: Record<LookId, string[]> = {
  powerhouse: ["College football", "Amateur lifting", "Strongman hobby"],
  technician: ["High school wrestling", "Catch club", "Amateur wrestling"],
  highflyer: ["Amateur gymnastics", "Cheer tumbling", "Dive team"],
  lucha: ["Family gym", "Lucha lineage"],
  striker: ["Kickboxing", "Karate", "College soccer"],
  brawler: ["Toughman contest", "Football bench", "Bar circuit"],
  monster: ["Bodybuilding", "Doorman"],
  veteran: ["Territory leftover", "House-show hand"],
};

function jitterStat(rng: () => number, n: number, d: number) {
  return clamp(Math.round(n + irand(rng, -d, d)), 12, 94);
}

/** Town extras. Pop is how over they are. Background decides the in-ring work. */
export function rollLocalIdentity(lookId: LookId, rng: () => number): {
  background: string;
  stats: Stats;
  gimmick: string;
  experience: number;
} {
  const background = pick(rng, LOCAL_BACKGROUNDS[lookId] ?? ["Town extra"]);
  const style = STYLE_FOR_LOOK[lookId] ?? "allrounder";
  const shape = STYLE_DEFAULTS[style];
  const kind = rng();
  const athletic: StatKey =
    /gymnast|tumbling|dive|lucha|family gym/i.test(background)
      ? "aerial"
      : /football|lifting|strongman|bodybuild|doorman/i.test(background)
        ? "power"
        : /wrestl|catch/i.test(background)
          ? "technical"
          : lookId === "highflyer" || lookId === "lucha"
            ? "aerial"
            : lookId === "technician"
              ? "technical"
              : "power";

  if (kind < 0.18) {
    const stats: Stats = {
      power: jitterStat(rng, 28, 8),
      technical: jitterStat(rng, 24, 8),
      aerial: jitterStat(rng, 22, 8),
      charisma: jitterStat(rng, 32, 8),
      stamina: jitterStat(rng, 36, 8),
      psychology: jitterStat(rng, 20, 6),
      toughness: jitterStat(rng, 34, 8),
    };
    stats[athletic] = jitterStat(rng, 70, 8);
    if (athletic === "power") stats.toughness = jitterStat(rng, 62, 8);
    return { background, stats, gimmick: background, experience: irand(rng, 4, 14) };
  }
  if (kind < 0.34) {
    const aerial = athletic === "aerial" ? jitterStat(rng, 66, 8) : jitterStat(rng, 18, 6);
    return {
      background,
      stats: {
        power: athletic === "power" ? jitterStat(rng, 66, 8) : jitterStat(rng, 36, 8),
        technical: athletic === "technical" ? jitterStat(rng, 62, 8) : jitterStat(rng, 22, 6),
        aerial,
        charisma: jitterStat(rng, 34, 10),
        stamina: jitterStat(rng, 58, 8),
        psychology: jitterStat(rng, 18, 6),
        toughness: jitterStat(rng, 58, 8),
      },
      gimmick: background,
      experience: irand(rng, 6, 16),
    };
  }
  if (kind < 0.46) {
    return {
      background,
      stats: {
        power: jitterStat(rng, 26, 8),
        technical: jitterStat(rng, 20, 6),
        aerial: jitterStat(rng, 16, 6),
        charisma: jitterStat(rng, 22, 8),
        stamina: jitterStat(rng, 28, 8),
        psychology: jitterStat(rng, 18, 6),
        toughness: jitterStat(rng, 48, 8),
      },
      gimmick: background,
      experience: lookId === "veteran" ? irand(rng, 36, 64) : irand(rng, 8, 22),
    };
  }
  const stats: Stats = {
    power: jitterStat(rng, shape.power * 0.55, 6),
    technical: jitterStat(rng, shape.technical * 0.55, 6),
    aerial: jitterStat(rng, shape.aerial * 0.55, 6),
    charisma: jitterStat(rng, shape.charisma * 0.5, 6),
    stamina: jitterStat(rng, shape.stamina * 0.55, 6),
    psychology: jitterStat(rng, shape.psychology * 0.42, 6),
    toughness: jitterStat(rng, shape.toughness * 0.55, 6),
  };
  return {
    background,
    stats,
    gimmick: background,
    experience: lookId === "veteran" ? irand(rng, 36, 70) : irand(rng, 6, 28),
  };
}

export function backgroundOf(id: string) {
  return BACKGROUNDS[id] ?? "Came up through the independents";
}

/** Restore designed skills. Named seeds keep their row. Town talent rolls from the save seed. */
export function applyIdentityPass(wrestlers: Record<string, Wrestler>, worldSeed = 1) {
  const named = new Map(ROSTER_SEEDS.map((s) => [s.id, s]));
  for (const w of Object.values(wrestlers)) {
    const seed = named.get(w.id);
    if (seed) {
      w.stats = { ...seed.stats };
      w.background = seed.background ?? BACKGROUNDS[seed.id] ?? w.background;
      if (seed.experience != null) w.experience = seed.experience;
      continue;
    }
    w.background = w.background ?? BACKGROUNDS[w.id] ?? w.background;
    if (w.celebrity || w.isPlayer || w.parentWorkerId) continue;
    if (w.id.startsWith("celeb-") || w.id.startsWith("gen-") || w.id.startsWith("you-")) continue;
    if (!w.id.startsWith("loc-")) continue;
    const ident = rollLocalIdentity(w.lookId, mulberry32(mixSeed(worldSeed, w.id)));
    w.stats = ident.stats;
    w.background = ident.background;
    w.experience = ident.experience;
    if (!w.gimmick || w.gimmick === "Local television") w.gimmick = ident.gimmick;
  }
}

export const PROMOTION_DEFS: {
  id: string;
  name: string;
  shortName: string;
  size: PromotionSize;
  prestige: number;
  identity: string;
  region: string;
  description: string;
  exclusive: boolean;
  payScale: number;
  intergender: boolean;
}[] =


[
{
  id: "iva",
  name: "Iron Valley Academy",
  shortName: "IVA",
  size: "school",
  prestige: 12,
  identity: "Old-school catch and respect",
  region: "Midwest",
  description:
  "A cinder-block gym off the interstate. Doc Crowe still tapes ankles himself.",
  exclusive: false,
  payScale: 0.2,
  intergender: false
},
{
  id: "frontier",
  name: "Frontier Grapple",
  shortName: "FG",
  size: "indie",
  prestige: 28,
  identity: "Dusty buildings, loud crowds, honest work",
  region: "Midwest",
  description: "Armories and VFW halls. If you can go twenty, they will book you again.",
  exclusive: false,
  payScale: 0.55,
  intergender: false
},
{
  id: "pacific",
  name: "Pacific Coast Wrestling",
  shortName: "PCW",
  size: "indie",
  prestige: 32,
  identity: "West-coast flash and lucha crossovers",
  region: "West",
  description: "Black box theaters and packed rec centers from San Diego to Seattle.",
  exclusive: false,
  payScale: 0.6,
  intergender: false
},
{
  id: "steel",
  name: "Steel City Pro",
  shortName: "SCP",
  size: "indie",
  prestige: 30,
  identity: "Industrial, stiff, a little mean",
  region: "Northeast",
  description: "Warehouse shows. The ropes are tight and the crowd drinks cheap beer.",
  exclusive: false,
  payScale: 0.58,
  intergender: false
},
{
  id: "ccw",
  name: "Commonwealth Championship Wrestling",
  shortName: "CCW",
  size: "regional",
  prestige: 48,
  identity: "Sports-like, titles matter",
  region: "Atlantic",
  description: "A proper regional with TV tapings and a crown that still means something.",
  exclusive: true,
  payScale: 1,
  intergender: false
},
{
  id: "hwa",
  name: "Heartland Wrestling Association",
  shortName: "HWA",
  size: "regional",
  prestige: 45,
  identity: "Family territories, babyfaces who sweat",
  region: "Midwest",
  description: "Fairgrounds in the summer, civic centers in the winter.",
  exclusive: true,
  payScale: 0.95,
  intergender: false
},
{
  id: "lucha",
  name: "Lucha Libre del Sol",
  shortName: "LLS",
  size: "regional",
  prestige: 50,
  identity: "Mask, honor, and velocity",
  region: "Southwest",
  description: "The building sings when a tope hits the floorboards.",
  exclusive: true,
  payScale: 1.05,
  intergender: false
},
{
  id: "nexus",
  name: "Nexus Pro",
  shortName: "NP",
  size: "national",
  prestige: 64,
  identity: "Workrate television, long matches",
  region: "National",
  description: "The 'smart' national. They will bury you for a botch and overpay a classic.",
  exclusive: true,
  payScale: 1.6,
  intergender: false
},
{
  id: "aaw",
  name: "All-American Wrestling",
  shortName: "AAW",
  size: "national",
  prestige: 72,
  identity: "Sports entertainment with a live crowd",
  region: "National",
  description: "Pyro, merch, and a main-event scene that eats independents alive.",
  exclusive: true,
  payScale: 1.85,
  intergender: false
},
{
  id: "wwa",
  name: "World Wrestling Alliance",
  shortName: "WWA",
  size: "global",
  prestige: 92,
  identity: "The big machine",
  region: "Worldwide",
  description: "If they call, your life changes. If they forget you, so does the world.",
  exclusive: true,
  payScale: 2.8,
  intergender: false
},
{
  id: "jsw",
  name: "Jet Set Wrestling",
  shortName: "JSW",
  size: "global",
  prestige: 88,
  identity: "The other world title",
  region: "Worldwide",
  description: "They book like they have something to prove. They do. Shorter contracts, louder rooms, and a roster the machine would not sign.",
  exclusive: true,
  payScale: 2.4,
  intergender: false
},
{
  id: "saloon",
  name: "The Saloon",
  shortName: "SLN",
  size: "school",
  prestige: 16,
  identity: "Call-ups, stiff nights, a bar that still has a ring",
  region: "West",
  description: "Jet Set's developmental. Long Beach. The ring is in the back. If you can go twenty, they send a tape upstairs.",
  exclusive: false,
  payScale: 0.22,
  intergender: false
}];


export const TITLE_DEFS: {
  id: string;
  name: string;
  promotionId: string;
  prestige: number;
  division: Division;
}[] = [
{ id: "iva-title", name: "Iron Valley Championship", promotionId: "iva", prestige: 16, division: "singles" },
{ id: "fg-title", name: "Frontier Grapple Championship", promotionId: "frontier", prestige: 30, division: "singles" },
{ id: "fg-tag", name: "Frontier Tag Titles", promotionId: "frontier", prestige: 24, division: "tag" },
{ id: "fg-womens", name: "Frontier Women's Title", promotionId: "frontier", prestige: 26, division: "womens" },
{ id: "pcw-title", name: "Pacific Coast Title", promotionId: "pacific", prestige: 34, division: "singles" },
{ id: "pcw-tag", name: "Pacific Coast Tag", promotionId: "pacific", prestige: 28, division: "tag" },
{ id: "pcw-womens", name: "Pacific Women's Title", promotionId: "pacific", prestige: 30, division: "womens" },
{ id: "scp-title", name: "Steel City Championship", promotionId: "steel", prestige: 32, division: "singles" },
{ id: "scp-womens", name: "Steel City Women's Title", promotionId: "steel", prestige: 26, division: "womens" },
{ id: "ccw-crown", name: "Commonwealth Crown", promotionId: "ccw", prestige: 52, division: "singles" },
{ id: "ccw-tag", name: "Commonwealth Tag Titles", promotionId: "ccw", prestige: 44, division: "tag" },
{ id: "ccw-womens", name: "Atlantic Women's Title", promotionId: "ccw", prestige: 46, division: "womens" },
{ id: "hwa-hw", name: "Heartland Heavyweight Title", promotionId: "hwa", prestige: 48, division: "singles" },
{ id: "hwa-tag", name: "Heartland Tag Titles", promotionId: "hwa", prestige: 40, division: "tag" },
{ id: "hwa-womens", name: "Heartland Women's Title", promotionId: "hwa", prestige: 42, division: "womens" },
{ id: "lls-title", name: "Campeonato del Sol", promotionId: "lucha", prestige: 54, division: "singles" },
{ id: "lls-tag", name: "Campeonato de Parejas", promotionId: "lucha", prestige: 46, division: "tag" },
{ id: "lls-womens", name: "Campeonato Femenil", promotionId: "lucha", prestige: 48, division: "womens" },
{ id: "np-title", name: "Nexus Pro Championship", promotionId: "nexus", prestige: 68, division: "singles" },
{ id: "np-tag", name: "Nexus Tag Titles", promotionId: "nexus", prestige: 58, division: "tag" },
{ id: "np-womens", name: "Nexus Women's Title", promotionId: "nexus", prestige: 62, division: "womens" },
{ id: "aaw-world", name: "AAW World Title", promotionId: "aaw", prestige: 76, division: "singles" },
{ id: "aaw-tag", name: "AAW World Tag Titles", promotionId: "aaw", prestige: 64, division: "tag" },
{ id: "aaw-womens", name: "AAW Women's World Title", promotionId: "aaw", prestige: 70, division: "womens" },
{ id: "aaw-womens-tag", name: "AAW Women's Tag Titles", promotionId: "aaw", prestige: 58, division: "womens-tag" },
{ id: "wwa-world", name: "WWA World Heavyweight Championship", promotionId: "wwa", prestige: 98, division: "singles" },
{ id: "wwa-tag", name: "WWA World Tag Titles", promotionId: "wwa", prestige: 84, division: "tag" },
{ id: "wwa-womens", name: "WWA Women's World Title", promotionId: "wwa", prestige: 88, division: "womens" },
{ id: "wwa-womens-tag", name: "WWA Women's Tag Titles", promotionId: "wwa", prestige: 76, division: "womens-tag" },
{ id: "jsw-world", name: "Jet Set World Championship", promotionId: "jsw", prestige: 94, division: "singles" },
{ id: "jsw-tag", name: "Jet Set Tag Titles", promotionId: "jsw", prestige: 80, division: "tag" },
{ id: "jsw-womens", name: "Jet Set Women's Championship", promotionId: "jsw", prestige: 84, division: "womens" },
{ id: "jsw-womens-tag", name: "Jet Set Women's Tag Titles", promotionId: "jsw", prestige: 72, division: "womens-tag" },
{ id: "saloon-title", name: "The Saloon Championship", promotionId: "saloon", prestige: 18, division: "singles" }];























export const BASE_SEEDS: RosterSeed[] = [
{
  id: "doc-crowe",
  name: "Harlan Crowe",
  ringName: "Doc Crowe",
  hometown: "Toledo, OH",
  gimmick: "Veteran catch wrestler.",
  alignment: "tweener",
  style: "technician",
  lookId: "veteran",
  hue: 0,
  stats: {
    power: 55,
    technical: 88,
    aerial: 20,
    charisma: 62,
    stamina: 60,
    psychology: 92,
    toughness: 70
  },
  popularity: 38,
  age: 58,
  finisher: "Crowe Bar",
  signature: "Wristlock takeover",
  promotionId: "iva",
  exclusive: false
},
{
  id: "riley-dunn",
  name: "Riley Dunn",
  ringName: "Kid Flash Dunn",
  hometown: "Dayton, OH",
  gimmick: "Fast for this gym. Still green.",
  alignment: "face",
  style: "highflyer",
  lookId: "highflyer",
  hue: 0,
  stats: {
    power: 24,
    technical: 36,
    aerial: 74,
    charisma: 48,
    stamina: 44,
    psychology: 22,
    toughness: 26
  },
  popularity: 8,
  age: 21,
  experience: 6,
  finisher: "Flashpoint Press",
  signature: "Springboard dropkick",
  promotionId: "iva",
  exclusive: false
},
{
  id: "mara-vale",
  name: "Mara Vale",
  ringName: "Mara Vale",
  hometown: "Detroit, MI",
  gimmick: "Precise striker.",
  alignment: "heel",
  style: "allrounder",
  lookId: "striker",
  hue: 0,
  stats: {
    power: 44,
    technical: 50,
    aerial: 48,
    charisma: 46,
    stamina: 50,
    psychology: 44,
    toughness: 42
  },
  popularity: 10,
  age: 24,
  experience: 8,
  finisher: "Vale Kick",
  signature: "Roundhouse to the chest",
  promotionId: "iva",
  exclusive: false
},
{
  id: "jonah-pike",
  name: "Jonah Pike",
  ringName: "Anvil Pike",
  hometown: "Youngstown, OH",
  gimmick: "Foundry strongman",
  alignment: "face",
  style: "powerhouse",
  lookId: "powerhouse",
  hue: 0,
  stats: {
    power: 64,
    technical: 30,
    aerial: 18,
    charisma: 36,
    stamina: 48,
    psychology: 28,
    toughness: 60
  },
  popularity: 9,
  age: 26,
  experience: 10,
  finisher: "Anvil Drop",
  signature: "Fallaway slam",
  promotionId: "iva",
  exclusive: false
},
{
  id: "hammer-nash",
  name: "Marcus Nash",
  ringName: "Hammer Nash",
  hometown: "Des Moines, IA",
  gimmick: "Hired local power.",
  alignment: "heel",
  style: "powerhouse",
  lookId: "powerhouse",
  hue: 18,
  stats: {
    power: 78,
    technical: 44,
    aerial: 24,
    charisma: 58,
    stamina: 62,
    psychology: 50,
    toughness: 74
  },
  popularity: 42,
  age: 34,
  finisher: "Wrecking Hammer",
  signature: "Running powerslam",
  promotionId: "frontier",
  exclusive: false
},
{
  id: "rio-vane",
  name: "Rio Vane",
  ringName: "Rio Vane",
  hometown: "Albuquerque, NM",
  gimmick: "Unmasked luchador from the southwest.",
  alignment: "face",
  style: "highflyer",
  lookId: "highflyer",
  hue: -25,
  stats: {
    power: 40,
    technical: 58,
    aerial: 80,
    charisma: 66,
    stamina: 54,
    psychology: 52,
    toughness: 40
  },
  popularity: 40,
  age: 29,
  finisher: "Desert Press",
  signature: "Tope con giro",
  promotionId: "frontier",
  exclusive: false
},
{
  id: "sable-quinn",
  name: "Sable Quinn",
  ringName: "Sable Quinn",
  hometown: "Portland, OR",
  gimmick: "Cold-weather striker",
  alignment: "tweener",
  style: "brawler",
  lookId: "striker",
  hue: 200,
  stats: {
    power: 58,
    technical: 46,
    aerial: 44,
    charisma: 60,
    stamina: 64,
    psychology: 48,
    toughness: 62
  },
  popularity: 44,
  age: 31,
  finisher: "Black Ice",
  signature: "Elbow barrage",
  promotionId: "pacific",
  exclusive: false
},
{
  id: "el-sol",
  name: "Javier Rios",
  ringName: "El Sol Azul",
  hometown: "Guadalajara",
  gimmick: "Masked luchador.",
  alignment: "face",
  style: "highflyer",
  lookId: "lucha",
  hue: 0,
  stats: {
    power: 42,
    technical: 70,
    aerial: 86,
    charisma: 72,
    stamina: 60,
    psychology: 64,
    toughness: 46
  },
  popularity: 58,
  age: 33,
  finisher: "Sol Azul",
  signature: "Asai moonsault",
  promotionId: "lucha",
  exclusive: true
},
{
  id: "brick-hollis",
  name: "Brick Hollis",
  ringName: "Brick Hollis",
  hometown: "Pittsburgh, PA",
  gimmick: "Shift boss who learned to suplex",
  alignment: "heel",
  style: "brawler",
  lookId: "brawler",
  hue: 0,
  stats: {
    power: 72,
    technical: 36,
    aerial: 22,
    charisma: 50,
    stamina: 70,
    psychology: 40,
    toughness: 80
  },
  popularity: 36,
  age: 36,
  finisher: "Shift Change",
  signature: "Forearm in the ropes",
  promotionId: "steel",
  exclusive: false
},
{
  id: "vesper-kane",
  name: "Vesper Kane",
  ringName: "Vesper Kane",
  hometown: "Boston, MA",
  gimmick: "Technical heel.",
  alignment: "heel",
  style: "technician",
  lookId: "striker",
  hue: -30,
  stats: {
    power: 46,
    technical: 82,
    aerial: 40,
    charisma: 74,
    stamina: 58,
    psychology: 80,
    toughness: 48
  },
  popularity: 55,
  age: 32,
  finisher: "Kane's Cross",
  signature: "Octopus stretch",
  promotionId: "ccw",
  exclusive: true
},
{
  id: "cole-brennan",
  name: "Cole Brennan",
  ringName: "The Architect",
  hometown: "Chicago, IL",
  gimmick: "Calls the finish before the match.",
  alignment: "tweener",
  style: "technician",
  lookId: "technician",
  hue: 0,
  stats: {
    power: 58,
    technical: 90,
    aerial: 50,
    charisma: 78,
    stamina: 70,
    psychology: 94,
    toughness: 60
  },
  popularity: 82,
  age: 37,
  finisher: "Blueprint",
  signature: "Exploder suplex",
  promotionId: "wwa",
  exclusive: true
},
{
  id: "onyx-rhodes",
  name: "Onyx Rhodes",
  ringName: "Onyx Rhodes",
  hometown: "Atlanta, GA",
  gimmick: "National television star.",
  alignment: "face",
  style: "allrounder",
  lookId: "technician",
  hue: 25,
  stats: {
    power: 64,
    technical: 72,
    aerial: 60,
    charisma: 84,
    stamina: 72,
    psychology: 76,
    toughness: 64
  },
  popularity: 80,
  age: 34,
  finisher: "Rhodes Scholar",
  signature: "Fancy clothesline",
  promotionId: "aaw",
  exclusive: true
},
{
  id: "dante-crowe",
  name: "Dante Crowe",
  ringName: "Dante Crowe",
  hometown: "Toledo, OH",
  gimmick: "Doc's estranged son. Heat act.",
  alignment: "heel",
  style: "brawler",
  lookId: "monster",
  hue: 0,
  stats: {
    power: 84,
    technical: 32,
    aerial: 26,
    charisma: 80,
    stamina: 40,
    psychology: 24,
    toughness: 80
  },
  popularity: 61,
  age: 30,
  experience: 14,
  finisher: "Bloodline Bomb",
  signature: "Chokeslam tease",
  promotionId: "nexus",
  exclusive: true
},
{
  id: "kaito-mori",
  name: "Kaito Mori",
  ringName: "Kaito Mori",
  hometown: "Osaka",
  gimmick: "Junior heavyweight. Technical and flashy.",
  alignment: "face",
  style: "highflyer",
  lookId: "highflyer",
  hue: 40,
  stats: {
    power: 48,
    technical: 76,
    aerial: 88,
    charisma: 60,
    stamina: 74,
    psychology: 70,
    toughness: 50
  },
  popularity: 67,
  age: 28,
  finisher: "Mori-gatame",
  signature: "PK kick",
  promotionId: "nexus",
  exclusive: true
},
{
  id: "rex-calder",
  name: "Rex Calder",
  ringName: "Rex Calder",
  hometown: "Dallas, TX",
  gimmick: "Football hire. Spear and a slam. Short matches.",
  alignment: "heel",
  style: "powerhouse",
  lookId: "powerhouse",
  hue: 35,
  stats: {
    power: 88,
    technical: 24,
    aerial: 14,
    charisma: 80,
    stamina: 34,
    psychology: 18,
    toughness: 82
  },
  popularity: 74,
  age: 35,
  experience: 16,
  finisher: "Calder Crash",
  signature: "Boot to the face",
  promotionId: "aaw",
  exclusive: true
},
{
  id: "nova-finch",
  name: "Nova Finch",
  ringName: "Nova Finch",
  hometown: "Austin, TX",
  gimmick: "Independent name now on a national roster.",
  alignment: "face",
  style: "allrounder",
  lookId: "striker",
  hue: 15,
  stats: {
    power: 52,
    technical: 68,
    aerial: 72,
    charisma: 80,
    stamina: 66,
    psychology: 64,
    toughness: 50
  },
  popularity: 70,
  age: 27,
  finisher: "Supernova",
  signature: "Corkscrew senton",
  promotionId: "aaw",
  exclusive: true
},
{
  id: "lucky-stiles",
  name: "Lucky Stiles",
  ringName: "Lucky Stiles",
  hometown: "New Orleans, LA",
  gimmick: "Heel who smiles before the chair shot.",
  alignment: "heel",
  style: "brawler",
  lookId: "brawler",
  hue: 20,
  stats: {
    power: 60,
    technical: 50,
    aerial: 36,
    charisma: 76,
    stamina: 58,
    psychology: 62,
    toughness: 64
  },
  popularity: 48,
  age: 33,
  finisher: "Bad Beat",
  signature: "Thumb to the eye (hidden)",
  promotionId: "hwa",
  exclusive: true
},
{
  id: "yelena-volk",
  name: "Yelena Volk",
  ringName: "Yelena Volk",
  hometown: "Brooklyn, NY",
  gimmick: "Imported power wrestler.",
  alignment: "heel",
  style: "powerhouse",
  lookId: "monster",
  hue: 210,
  stats: {
    power: 86,
    technical: 52,
    aerial: 26,
    charisma: 58,
    stamina: 68,
    psychology: 56,
    toughness: 84
  },
  popularity: 66,
  age: 31,
  finisher: "Volkova",
  signature: "Release German",
  promotionId: "wwa",
  exclusive: true
},
{
  id: "gage-harlan",
  name: "Gage Harlan",
  ringName: "Gage Harlan",
  hometown: "Nashville, TN",
  gimmick: "Country-radio face. Can wrestle.",
  alignment: "face",
  style: "allrounder",
  lookId: "technician",
  hue: -18,
  stats: {
    power: 60,
    technical: 64,
    aerial: 54,
    charisma: 82,
    stamina: 62,
    psychology: 68,
    toughness: 58
  },
  popularity: 76,
  age: 29,
  finisher: "Last Song",
  signature: "Springboard lariat",
  promotionId: "wwa",
  exclusive: true
},
{
  id: "mercy-graves",
  name: "Mercy Graves",
  ringName: "Mercy Graves",
  hometown: "Memphis, TN",
  gimmick: "Heel who will not make the opponent look good.",
  alignment: "heel",
  style: "technician",
  lookId: "striker",
  hue: 40,
  stats: {
    power: 50,
    technical: 78,
    aerial: 46,
    charisma: 70,
    stamina: 60,
    psychology: 82,
    toughness: 54
  },
  popularity: 52,
  age: 30,
  finisher: "No Mercy",
  signature: "Bridging backcracker",
  promotionId: "ccw",
  exclusive: true
},
{
  id: "captain-redd",
  name: "Arthur Redd",
  ringName: "Captain Redd",
  hometown: "Halifax, NS",
  gimmick: "Sailor babyface. Has a real captain's license.",
  alignment: "face",
  style: "brawler",
  lookId: "veteran",
  hue: 12,
  stats: {
    power: 64,
    technical: 58,
    aerial: 28,
    charisma: 68,
    stamina: 62,
    psychology: 72,
    toughness: 70
  },
  popularity: 46,
  age: 41,
  finisher: "Anchor Drop",
  signature: "Uppercut on the apron",
  promotionId: "ccw",
  exclusive: true
},
{
  id: "priestess-vale",
  name: "Iris Vale",
  ringName: "Priestess Vale",
  hometown: "New Orleans, LA",
  gimmick: "Occult heel. Mostly theater.",
  alignment: "heel",
  style: "allrounder",
  lookId: "monster",
  hue: -40,
  stats: {
    power: 48,
    technical: 60,
    aerial: 58,
    charisma: 86,
    stamina: 52,
    psychology: 74,
    toughness: 44
  },
  popularity: 50,
  age: 28,
  finisher: "Last Rites",
  signature: "Wheelbarrow stunner",
  promotionId: "pacific",
  exclusive: false
},
{
  id: "iron-mike-foley",
  name: "Miles Calder",
  ringName: "Iron Miles",
  hometown: "Buffalo, NY",
  gimmick: "Reliable house-show worker.",
  alignment: "face",
  style: "powerhouse",
  lookId: "powerhouse",
  hue: -28,
  stats: {
    power: 70,
    technical: 50,
    aerial: 30,
    charisma: 54,
    stamina: 76,
    psychology: 60,
    toughness: 72
  },
  popularity: 34,
  age: 38,
  finisher: "Mileage Bomb",
  signature: "Falling headbutt",
  promotionId: "hwa",
  exclusive: true
},
{
  id: "chris-lane",
  name: "Chris Lane",
  ringName: "Pretty Lane",
  hometown: "Columbus, OH",
  gimmick: "Good-looking heel. Limited in the ring.",
  alignment: "heel",
  style: "technician",
  lookId: "technician",
  hue: 0,
  stats: {
    power: 34,
    technical: 48,
    aerial: 36,
    charisma: 58,
    stamina: 40,
    psychology: 38,
    toughness: 30
  },
  popularity: 7,
  age: 22,
  experience: 5,
  finisher: "Pretty End",
  signature: "Snap mare into kick",
  promotionId: "iva",
  exclusive: false
}];


export const WOMEN_IDS = new Set([
"mara-vale",
"sable-quinn",
"vesper-kane",
"nova-finch",
"yelena-volk",
"mercy-graves",
"priestess-vale",
"kit-brennan",
"tess-harlan",
"wren-cole",
"dana-rook",
"marisol-peck",
"lila-lang",
"annie-voss",
"rosa-sol",
"ivy-sane",
"thea-quinn",
"nia-cross",
"celeste-ash",
"irina-volk"]
);

export const TAG_PAIRS: Record<string, string> = {
  "rio-vane": "hammer-nash",
  "hammer-nash": "rio-vane",
  "sable-quinn": "nia-cross",
  "nia-cross": "sable-quinn",
  "ivy-sane": "thea-quinn",
  "thea-quinn": "ivy-sane",
  "lila-lang": "annie-voss",
  "annie-voss": "lila-lang",
  "kaito-mori": "dante-crowe",
  "dante-crowe": "kaito-mori",
  "yelena-volk": "irina-volk",
  "irina-volk": "yelena-volk",
  "nova-finch": "celeste-ash",
  "celeste-ash": "nova-finch",
  "millie-shaw": "fen-ortiz",
  "fen-ortiz": "millie-shaw",
  "calvin-lang": "billy-evers",
  "billy-evers": "calvin-lang",
  "jaguar-oro": "rayo-verde",
  "rayo-verde": "jaguar-oro",
  "flor-negra": "luna-roja",
  "luna-roja": "flor-negra",
  "yuki-hara": "hana-sato",
  "hana-sato": "yuki-hara",
  "vanessa-gold": "kiki-lane",
  "kiki-lane": "vanessa-gold",
  "atlas-kane": "hugo-brandt",
  "hugo-brandt": "atlas-kane",
  "seraphine-quinn": "isabella-march",
  "isabella-march": "seraphine-quinn",
  "holly-evers": "cassie-fair",
  "cassie-fair": "holly-evers",
  "chuck-sturgess": "kasey-sturgess",
  "kasey-sturgess": "chuck-sturgess",
  "allan-boughes": "bill-elwood",
  "bill-elwood": "allan-boughes",
  "sam-axe": "james-flemmi",
  "james-flemmi": "sam-axe",
  "joseph-star": "li-rock",
  "li-rock": "joseph-star",
};

export const EXTRA_SEEDS: RosterSeed[] = [
{
  id: "kit-brennan",
  name: "Kit Brennan",
  ringName: "Kit Brennan",
  hometown: "Toledo, OH",
  gimmick: "Doc's other child. Difficult to book.",
  alignment: "face",
  style: "technician",
  lookId: "striker",
  hue: -12,
  stats: { power: 36, technical: 58, aerial: 44, charisma: 48, stamina: 46, psychology: 42, toughness: 38 },
  popularity: 9,
  age: 23,
  experience: 8,
  finisher: "Kit Kick",
  signature: "Wristlock into dropkick",
  promotionId: "iva",
  exclusive: false,
  gender: "woman"
},
{
  id: "tess-harlan",
  name: "Tess Harlan",
  ringName: "Tess Harlan",
  hometown: "Des Moines, IA",
  gimmick: "The office's niece. Can wrestle.",
  alignment: "face",
  style: "allrounder",
  lookId: "technician",
  hue: 8,
  stats: { power: 48, technical: 56, aerial: 50, charisma: 62, stamina: 58, psychology: 52, toughness: 46 },
  popularity: 28,
  age: 26,
  finisher: "Armory",
  signature: "Running knee",
  promotionId: "frontier",
  exclusive: false,
  gender: "woman"
},
{
  id: "wren-cole",
  name: "Wren Cole",
  ringName: "Wren Cole",
  hometown: "Kansas City, MO",
  gimmick: "Babyface who works mean.",
  alignment: "tweener",
  style: "brawler",
  lookId: "brawler",
  hue: 200,
  stats: { power: 54, technical: 44, aerial: 40, charisma: 50, stamina: 60, psychology: 40, toughness: 58 },
  popularity: 22,
  age: 27,
  finisher: "Cole Cut",
  signature: "Elbow in the ropes",
  promotionId: "frontier",
  exclusive: false,
  gender: "woman"
},
{
  id: "dana-rook",
  name: "Dana Rook",
  ringName: "Rook",
  hometown: "Pittsburgh, PA",
  gimmick: "Warehouse striker, no smile",
  alignment: "heel",
  style: "brawler",
  lookId: "striker",
  hue: -8,
  stats: { power: 62, technical: 40, aerial: 28, charisma: 44, stamina: 64, psychology: 38, toughness: 70 },
  popularity: 24,
  age: 29,
  finisher: "Shift Kick",
  signature: "Forearm storm",
  promotionId: "steel",
  exclusive: false,
  gender: "woman"
},
{
  id: "marisol-peck",
  name: "Marisol Peck",
  ringName: "Peck",
  hometown: "Erie, PA",
  gimmick: "Quiet technician from the independents.",
  alignment: "tweener",
  style: "technician",
  lookId: "technician",
  hue: 16,
  stats: { power: 42, technical: 64, aerial: 48, charisma: 46, stamina: 52, psychology: 58, toughness: 44 },
  popularity: 20,
  age: 28,
  finisher: "Peck Lock",
  signature: "Dragon screw",
  promotionId: "steel",
  exclusive: false,
  gender: "woman"
},
{
  id: "lila-lang",
  name: "Lila Lang",
  ringName: "Lila Lang",
  hometown: "Des Moines, IA",
  gimmick: "Promoter's kid. Fairgrounds babyface.",
  alignment: "face",
  style: "allrounder",
  lookId: "highflyer",
  hue: 12,
  stats: { power: 46, technical: 58, aerial: 66, charisma: 70, stamina: 60, psychology: 54, toughness: 42 },
  popularity: 38,
  age: 25,
  finisher: "Heartland Press",
  signature: "Tope",
  promotionId: "hwa",
  exclusive: true,
  gender: "woman",
  tagPartnerId: "annie-voss"
},
{
  id: "annie-voss",
  name: "Annie Voss",
  ringName: "Annie Voss",
  hometown: "Omaha, NE",
  gimmick: "Power wrestler. Straightforward.",
  alignment: "face",
  style: "powerhouse",
  lookId: "powerhouse",
  hue: 22,
  stats: { power: 70, technical: 40, aerial: 24, charisma: 52, stamina: 62, psychology: 44, toughness: 68 },
  popularity: 34,
  age: 30,
  finisher: "Voss Driver",
  signature: "Falling powerslam",
  promotionId: "hwa",
  exclusive: true,
  gender: "woman",
  tagPartnerId: "lila-lang"
},
{
  id: "rosa-sol",
  name: "Rosa Delgado",
  ringName: "Rosa del Sol",
  hometown: "Mexico City",
  gimmick: "Second luchadora in the Sol act.",
  alignment: "face",
  style: "highflyer",
  lookId: "lucha",
  hue: 28,
  stats: { power: 40, technical: 68, aerial: 84, charisma: 74, stamina: 58, psychology: 60, toughness: 42 },
  popularity: 50,
  age: 27,
  finisher: "Rosa Azul",
  signature: "Asai moonsault",
  promotionId: "lucha",
  exclusive: true,
  gender: "woman"
},
{
  id: "ivy-sane",
  name: "Ivy Sane",
  ringName: "Ivy Sane",
  hometown: "Chicago, IL",
  gimmick: "Junior-style technician. Women's division.",
  alignment: "tweener",
  style: "technician",
  lookId: "technician",
  hue: -22,
  stats: { power: 48, technical: 80, aerial: 62, charisma: 64, stamina: 70, psychology: 78, toughness: 50 },
  popularity: 58,
  age: 29,
  finisher: "Sane-gatame",
  signature: "Exploder",
  promotionId: "nexus",
  exclusive: true,
  gender: "woman",
  tagPartnerId: "thea-quinn"
},
{
  id: "thea-quinn",
  name: "Thea Quinn",
  ringName: "Thea Quinn",
  hometown: "Minneapolis, MN",
  gimmick: "Efficient workrate wrestler.",
  alignment: "heel",
  style: "allrounder",
  lookId: "striker",
  hue: 200,
  stats: { power: 54, technical: 72, aerial: 58, charisma: 60, stamina: 68, psychology: 74, toughness: 56 },
  popularity: 54,
  age: 31,
  finisher: "Quiet Knife",
  signature: "PK kick",
  promotionId: "nexus",
  exclusive: true,
  gender: "woman",
  tagPartnerId: "ivy-sane"
},
{
  id: "nia-cross",
  name: "Nia Cross",
  ringName: "Nia Cross",
  hometown: "Oakland, CA",
  gimmick: "West-coast brawler.",
  alignment: "face",
  style: "brawler",
  lookId: "brawler",
  hue: -18,
  stats: { power: 60, technical: 42, aerial: 46, charisma: 64, stamina: 66, psychology: 44, toughness: 62 },
  popularity: 36,
  age: 28,
  finisher: "Crossroads",
  signature: "Elbow barrage",
  promotionId: "pacific",
  exclusive: false,
  gender: "woman",
  tagPartnerId: "sable-quinn"
},
{
  id: "celeste-ash",
  name: "Celeste Ash",
  ringName: "Celeste Ash",
  hometown: "Atlanta, GA",
  gimmick: "National television, practiced smile",
  alignment: "face",
  style: "allrounder",
  lookId: "technician",
  hue: 30,
  stats: { power: 50, technical: 66, aerial: 64, charisma: 82, stamina: 64, psychology: 70, toughness: 48 },
  popularity: 68,
  age: 29,
  finisher: "Ashfall",
  signature: "Springboard lariat",
  promotionId: "aaw",
  exclusive: true,
  gender: "woman",
  tagPartnerId: "nova-finch"
},
{
  id: "irina-volk",
  name: "Irina Volk",
  ringName: "Irina Volk",
  hometown: "Brooklyn, NY",
  gimmick: "Second imported power wrestler.",
  alignment: "heel",
  style: "powerhouse",
  lookId: "monster",
  hue: 200,
  stats: { power: 82, technical: 48, aerial: 24, charisma: 56, stamina: 66, psychology: 52, toughness: 80 },
  popularity: 60,
  age: 33,
  finisher: "Volkova II",
  signature: "Release German",
  promotionId: "wwa",
  exclusive: true,
  gender: "woman",
  tagPartnerId: "yelena-volk"
}];


export const ROSTER_SEEDS: RosterSeed[] = [...BASE_SEEDS, ...EXTRA_SEEDS, ...WORLD_SEEDS, ...FA_SEEDS, ...LEGEND_SEEDS];

export const SHOW_NAMES: Record<string, string[]> = {
  iva: ["Saturday School", "Open Mat", "Academy Showcase"],
  frontier: ["Armory Riot", "Friday Night Frontier", "Grapple House"],
  pacific: ["Coastal Collision", "Black Box Brawl", "Pier Six"],
  steel: ["Forge", "Shift Bell", "Warehouse War"],
  ccw: ["Crown Night", "Atlantic Sport", "Commonwealth Live"],
  hwa: ["Fairground Main", "Heartland Saturday", "Civic Center"],
  lucha: ["Noche del Sol", "Viernes Caliente", "Arena Libre"],
  nexus: ["Nexus Television", "Workrate", "Saturday Classic"],
  aaw: ["All-American Live", "Prime Time", "Sold Out"],
  wwa: ["Alliance", "World Stage", "Supercard"],
  jsw: ["Jet Set Live", "Midnight Card", "Runway"],
  saloon: ["Saloon Night", "Back Room", "Open Call"]
};

export const MOVES: Record<
  CombatMove,
  { label: string; hint: string; stamina: number; command: BattleCommand }
> =


{
  strike: { label: "Strike", hint: "Forearms, kicks, lariats. Fast damage.", stamina: 8, command: "fight" },
  grapple: { label: "Grapple", hint: "Suplexes and slams. Power vs technique.", stamina: 12, command: "fight" },
  highrisk: { label: "High Risk", hint: "Top rope. Huge pop or a crater.", stamina: 18, command: "skill" },
  hold: { label: "Rest Hold", hint: "Work a limb. Recover gas. Real psychology.", stamina: 4, command: "skill" },
  taunt: { label: "Promo", hint: "Play the crowd. Fill a little Momentum.", stamina: 5, command: "psych" },
  finisher: { label: "Finisher", hint: "Limit break. Spends all Momentum.", stamina: 16, command: "finish" },
  pin: { label: "Pin", hint: "Hook a leg. Pray they stay down.", stamina: 6, command: "finish" },
  submit: { label: "Submission", hint: "Crank it. Technical souls eat here.", stamina: 10, command: "finish" },
  draw: { label: "Draw", hint: "Time limit. Nobody goes over.", stamina: 4, command: "finish" }
};

export const COMMANDS: { id: BattleCommand; label: string; hint: string }[] = [
{ id: "fight", label: "Fight", hint: "Strikes and grapples" },
{ id: "skill", label: "Skill", hint: "Signature work and holds" },
{ id: "psych", label: "Psych", hint: "Promo the building" },
{ id: "finish", label: "Finish", hint: "Pin, tap, or Limit" }];


export function battleSkills(w: Wrestler): BattleSkill[] {
  const heel = w.alignment === "heel";
  return [
  {
    id: "strike",
    command: "fight",
    label: w.style === "brawler" ? "Forearms" : w.style === "highflyer" ? "Kicks" : "Strike",
    hint: MOVES.strike.hint,
    stamina: MOVES.strike.stamina
  },
  {
    id: "grapple",
    command: "fight",
    label: w.signature,
    hint: w.signatureMove || "Your signature work.",
    stamina: MOVES.grapple.stamina
  },
  {
    id: "highrisk",
    command: "skill",
    label: w.style === "highflyer" ? "Dive" : "High Risk",
    hint: MOVES.highrisk.hint,
    stamina: MOVES.highrisk.stamina
  },
  {
    id: "hold",
    command: "skill",
    label: w.style === "technician" ? "Chain hold" : "Rest Hold",
    hint: MOVES.hold.hint,
    stamina: MOVES.hold.stamina
  },
  {
    id: "taunt",
    command: "psych",
    label: heel ? "Heat" : "Promo",
    hint: heel ? "Make them hate you. Fill Momentum." : "Fire the building. Fill Momentum.",
    stamina: MOVES.taunt.stamina
  },
  {
    id: "pin",
    command: "finish",
    label: "Pin",
    hint: MOVES.pin.hint,
    stamina: MOVES.pin.stamina
  },
  {
    id: "submit",
    command: "finish",
    label: "Submission",
    hint: MOVES.submit.hint,
    stamina: MOVES.submit.stamina
  },
  {
    id: "finisher",
    command: "finish",
    label: w.finisher,
    hint: w.finisherMove ? `${w.finisherMove}. Limit.` : "Limit break. Needs a full Momentum gauge.",
    stamina: MOVES.finisher.stamina,
    needsMomentum: true
  }];

}

export function spriteUrl(lookId: string) {
  return `/sprites/overworld/walk-${lookId}.png`;
}

export const UNIQUE_WALKS: Record<string, string> = {
  "doc-crowe": "/sprites/overworld/walk-doc.png",
  "riley-dunn": "/sprites/overworld/walk-riley.png",
  "mara-vale": "/sprites/overworld/walk-mara.png",
  "jonah-pike": "/sprites/overworld/walk-jonah.png",
  "chris-lane": "/sprites/overworld/walk-lane.png"
};

export function walkSheetUrl(lookId: string, wrestlerId?: string) {
  if (wrestlerId && UNIQUE_WALKS[wrestlerId]) return UNIQUE_WALKS[wrestlerId];
  if (lookId === "doc") return "/sprites/overworld/walk-doc.png";
  return `/sprites/overworld/walk-${lookId}.png`;
}

export function locationBg(size: string) {
  if (size === "school") return "/sprites/bg/gym.jpg";
  if (size === "indie") return "/sprites/bg/indie.jpg";
  if (size === "global" || size === "national") return "/sprites/bg/arena.jpg";
  if (size === "title") return "/sprites/bg/title.jpg";
  return "/sprites/bg/ring.jpg";
}

export function seedToWrestler(seed: RosterSeed): Wrestler {
  const promo = PROMOTION_DEFS.find((p) => p.id === seed.promotionId);
  const gender = seed.gender ?? (WOMEN_IDS.has(seed.id) ? "woman" : "man");
  return {
    id: seed.id,
    name: seed.name,
    ringName: seed.ringName,
    hometown: seed.hometown,
    gimmick: seed.gimmick,
    alignment: seed.alignment,
    style: seed.style,
    lookId: seed.lookId,
    hue: seed.hue,
    gender,
    tagPartnerId: seed.tagPartnerId ?? TAG_PAIRS[seed.id] ?? null,
    portraitId: seed.id,
    stats: { ...seed.stats },
    popularity: seed.popularity,
    momentum: 40,
    morale: 70,
    condition: 100,
    age: seed.age,
    experience: seed.experience ?? Math.max(0, seed.age - 18) * 8 + seed.popularity,
    background: seed.background ?? BACKGROUNDS[seed.id],
    finisher: seed.finisher,
    signature: seed.signature,
    catchphrase: phraseFor(seed.id),
    contract: seedContract({
      promotionId: seed.promotionId,
      exclusive: seed.exclusive,
      popularity: seed.popularity,
      payScale: promo?.payScale,
      size: promo?.size,
      week: 1,
      developmental: promo?.size === "school"
    }),
    injuredWeeks: 0,
    injury: null,
    injuryLog: [],
    ringRust: 0,
    idleDays: 0,
    retired: false,
    legend: Boolean(seed.legend),
    isPlayer: false,
    wins: Math.floor(seed.popularity / 4),
    losses: Math.floor((100 - seed.popularity) / 8),
    draws: 0
  };
}
