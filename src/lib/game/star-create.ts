import { PROMOTION_DEFS, STYLE_DEFAULTS } from "./data";
import { dressedSeedName } from "./ring-names";
import { clamp } from "./rng";
import { STAT_KEYS, type Alignment, type Gender, type LookId, type StatKey, type Stats, type Style } from "./types";
import { WORLD_SEEDS } from "./world-roster";

export type StarBackgroundId =
  | "no-name"
  | "high-school"
  | "college"
  | "indy-kid"
  | "catch"
  | "lucha-kid"
  | "second-gen"
  | "nepo";

export interface StarBackground {
  id: StarBackgroundId;
  label: string;
  blurb: string;
  mods: Partial<Stats>;
  pop: number;
  money: number;
  experience: number;
  wins: number;
  losses: number;
}

export const BACKGROUNDS: StarBackground[] = [
  {
    id: "no-name",
    label: "No name",
    blurb: "Nobody booked you. Nobody owes you. The gym is the whole world.",
    mods: {},
    pop: 4,
    money: 160,
    experience: 0,
    wins: 0,
    losses: 0,
  },
  {
    id: "high-school",
    label: "High school athlete",
    blurb: "Football, wrestling, or track. The body showed up before the gimmick did.",
    mods: { power: 8, toughness: 8, stamina: 6 },
    pop: 8,
    money: 240,
    experience: 1,
    wins: 0,
    losses: 0,
  },
  {
    id: "college",
    label: "College athlete",
    blurb: "A scholarship and a trainer. You know how to be coached. You do not know a crowd.",
    mods: { power: 10, stamina: 10, toughness: 6, charisma: 4 },
    pop: 12,
    money: 480,
    experience: 3,
    wins: 0,
    losses: 0,
  },
  {
    id: "indy-kid",
    label: "Indie kid",
    blurb: "VFW halls already. You can go twelve. The name still dies at the county line.",
    mods: { psychology: 8, technical: 4, charisma: 4, stamina: 4 },
    pop: 16,
    money: 320,
    experience: 10,
    wins: 8,
    losses: 11,
  },
  {
    id: "catch",
    label: "Catch student",
    blurb: "Holds before breakfast. You can chain. You cannot talk yet.",
    mods: { technical: 12, psychology: 8, toughness: 4 },
    pop: 9,
    money: 200,
    experience: 4,
    wins: 2,
    losses: 2,
  },
  {
    id: "lucha-kid",
    label: "Lucha kid",
    blurb: "You learned the dive before the lockup. The knees will invoice you later.",
    mods: { aerial: 12, stamina: 6, charisma: 4 },
    pop: 11,
    money: 220,
    experience: 5,
    wins: 3,
    losses: 4,
  },
  {
    id: "second-gen",
    label: "Second generation",
    blurb: "A parent already works. Doors open that a no-name never sees. The room still has to believe you.",
    mods: { charisma: 10, psychology: 8, technical: 4 },
    pop: 18,
    money: 900,
    experience: 6,
    wins: 4,
    losses: 3,
  },
  {
    id: "nepo",
    label: "Nepo baby",
    blurb: "Money, a last name, and a soft landing. The wrestling is the part you skipped.",
    mods: { charisma: 14, power: -4, technical: -6, aerial: -4, psychology: 2 },
    pop: 26,
    money: 2800,
    experience: 1,
    wins: 1,
    losses: 0,
  },
];

export interface StartGym {
  id: string;
  name: string;
  city: string;
  promoId: string;
  blurb: string;
  open: StarBackgroundId[];
}

export const START_GYMS: StartGym[] = [
  {
    id: "iva-catch",
    name: "Iron Valley Catch Club",
    city: "Toledo, OH",
    promoId: "iva",
    blurb: "Cinder block and Doc Crowe. The mic in this room is yours.",
    open: ["no-name", "high-school", "college", "indy-kid", "catch", "lucha-kid", "second-gen", "nepo"],
  },
  {
    id: "hartland-catch",
    name: "Hartland Catch Club",
    city: "Des Moines, IA",
    promoId: "hwa",
    blurb: "Fairground mornings. Heartland already knows the door.",
    open: ["no-name", "high-school", "catch", "second-gen"],
  },
  {
    id: "forge-gym",
    name: "Forge Wrestling Gym",
    city: "Pittsburgh, PA",
    promoId: "steel",
    blurb: "Warehouse mornings. Stiff on purpose. Steel City will book you if you live.",
    open: ["no-name", "high-school", "indy-kid", "second-gen"],
  },
  {
    id: "dallas-shoot",
    name: "Dallas Shoot Club",
    city: "Dallas, TX",
    promoId: "frontier",
    blurb: "Texas mornings. The independents already know this door.",
    open: ["no-name", "high-school", "indy-kid", "second-gen"],
  },
  {
    id: "boston-amateur",
    name: "Boston Amateur Club",
    city: "Boston, MA",
    promoId: "ccw",
    blurb: "Catch in the morning. Commonwealth still scouts the room.",
    open: ["high-school", "college", "catch"],
  },
  {
    id: "brooklyn-catch",
    name: "Brooklyn Catch Room",
    city: "Brooklyn, NY",
    promoId: "ccw",
    blurb: "A room over a deli. Holds before breakfast.",
    open: ["college", "catch", "second-gen"],
  },
  {
    id: "pacific-spot",
    name: "Pacific High Spot Gym",
    city: "Portland, OR",
    promoId: "pacific",
    blurb: "Times the rotation. West-coast dates if the dive lands.",
    open: ["indy-kid", "lucha-kid", "college"],
  },
  {
    id: "oaxaca-camp",
    name: "Campamento del Sol",
    city: "Albuquerque, NM",
    promoId: "lucha",
    blurb: "Honor, then velocity. Lucha Libre del Sol trains in this building.",
    open: ["lucha-kid", "indy-kid"],
  },
  {
    id: "eastside-dojo",
    name: "Eastside Dojo",
    city: "Chicago, IL",
    promoId: "nexus",
    blurb: "Strong style without the hospital. National offices have a key.",
    open: ["college", "catch", "nepo"],
  },
  {
    id: "saloon-floor",
    name: "The Saloon School",
    city: "Long Beach, CA",
    promoId: "saloon",
    blurb: "Jet Set's bar with a ring in the back. They send a tape upstairs.",
    open: ["indy-kid", "second-gen", "nepo", "lucha-kid"],
  },
  {
    id: "memphis-tv",
    name: "Memphis Television School",
    city: "Memphis, TN",
    promoId: "aaw",
    blurb: "Camera-ready. All-American already calls this room.",
    open: ["nepo", "college"],
  },
  {
    id: "hollywood-lab",
    name: "Hollywood Performance Lab",
    city: "Hollywood, CA",
    promoId: "wwa",
    blurb: "The machine's finishing school. Stars, heat, the people at home.",
    open: ["nepo"],
  },
];

export const GYM_FOR_PROMO: Record<string, string> = {
  iva: "iva-catch",
  hwa: "hartland-catch",
  saloon: "saloon-floor",
  jsw: "saloon-floor",
  wwa: "hollywood-lab",
  aaw: "memphis-tv",
  nexus: "eastside-dojo",
  lucha: "oaxaca-camp",
  ccw: "boston-amateur",
  frontier: "dallas-shoot",
  pacific: "pacific-spot",
  steel: "forge-gym",
};

export interface FaceOption {
  id: string;
  gender: Gender;
  label: string;
  lookId: LookId;
  heightIn: number;
  weightLb: number;
}

export const FACES: FaceOption[] = [
  { id: "you-m-01", gender: "man", label: "Lean, fair", lookId: "highflyer", heightIn: 70, weightLb: 175 },
  { id: "you-m-02", gender: "man", label: "Heavy, fair", lookId: "powerhouse", heightIn: 76, weightLb: 310 },
  { id: "you-m-03", gender: "man", label: "Athletic, Black", lookId: "technician", heightIn: 73, weightLb: 215 },
  { id: "you-m-04", gender: "man", label: "Heavy, Black", lookId: "brawler", heightIn: 75, weightLb: 295 },
  { id: "you-m-05", gender: "man", label: "Lean, East Asian", lookId: "highflyer", heightIn: 69, weightLb: 165 },
  { id: "you-m-06", gender: "man", label: "Athletic, Latino", lookId: "striker", heightIn: 71, weightLb: 200 },
  { id: "you-m-07", gender: "man", label: "Medium, South Asian", lookId: "technician", heightIn: 70, weightLb: 195 },
  { id: "you-m-08", gender: "man", label: "Stocky, older", lookId: "veteran", heightIn: 68, weightLb: 230 },
  { id: "you-w-01", gender: "woman", label: "Lean, fair", lookId: "highflyer", heightIn: 65, weightLb: 130 },
  { id: "you-w-02", gender: "woman", label: "Powerful, fair", lookId: "powerhouse", heightIn: 71, weightLb: 185 },
  { id: "you-w-03", gender: "woman", label: "Athletic, Black", lookId: "technician", heightIn: 67, weightLb: 150 },
  { id: "you-w-04", gender: "woman", label: "Powerful, Black", lookId: "brawler", heightIn: 69, weightLb: 190 },
  { id: "you-w-05", gender: "woman", label: "Lean, East Asian", lookId: "highflyer", heightIn: 64, weightLb: 125 },
  { id: "you-w-06", gender: "woman", label: "Athletic, Latina", lookId: "striker", heightIn: 66, weightLb: 145 },
  { id: "you-w-07", gender: "woman", label: "Medium, South Asian", lookId: "technician", heightIn: 66, weightLb: 140 },
  { id: "you-w-08", gender: "woman", label: "Stocky, older", lookId: "veteran", heightIn: 65, weightLb: 165 },
];

const FIRST: Record<Gender, string[]> = {
  man: ["Marcus", "Darnell", "Luis", "Kenji", "Malik", "Owen", "Rafael", "Devon", "Hector", "Callum", "Andre", "Jonah", "Tomas", "Isaiah", "Nico", "Harlan"],
  woman: ["Mara", "Alicia", "Nia", "Hana", "Lucia", "Priya", "Camila", "Imani", "Noor", "Paola", "Renee", "Tasha", "Elena", "Keisha", "Marisol", "Dana"],
};

const LAST = ["Hale", "Boone", "Okonkwo", "Sato", "Reyes", "Shah", "Brennan", "Adeyemi", "Marlow", "Ibarra", "Nguyen", "Keller", "Dunn", "Vasquez", "Cho", "Ralston", "Pike", "Crowe"];

export interface NamedMove {
  move: string;
  style: Style;
  names: string[];
}

export const FINISH_MOVES: NamedMove[] = [
  { move: "Sit-out powerbomb", style: "powerhouse", names: ["Iron Collapse", "The Receipt", "County Due"] },
  { move: "Jackknife powerbomb", style: "powerhouse", names: ["Blackout", "The Silo", "Last Rent"] },
  { move: "Release powerbomb", style: "powerhouse", names: ["Avalanche", "Dropped Call", "The Invoice"] },
  { move: "Spinning side slam", style: "powerhouse", names: ["Frontier Driver", "The Turnout", "Mile Marker"] },
  { move: "Fireman's carry powerslam", style: "powerhouse", names: ["The Haul", "Overtime", "Shift End"] },
  { move: "Uranage", style: "powerhouse", names: ["The Throw", "Back Rent", "Flatline"] },
  { move: "Chokeslam", style: "powerhouse", names: ["Lights Out", "The Grip", "Black Handshake"] },
  { move: "Running powerslam", style: "powerhouse", names: ["Freight", "The Layoff", "Door Slam"] },
  { move: "Muscle-buster", style: "powerhouse", names: ["The Debt", "Stack", "No Vacancy"] },
  { move: "Fallaway slam", style: "powerhouse", names: ["The Drop", "Off the Books", "Last Stop"] },
  { move: "Piledriver", style: "powerhouse", names: ["The Nail", "Headfirst", "Closing Time"] },
  { move: "Torture-rack bomb", style: "powerhouse", names: ["The Stretch", "Confession", "Long Haul"] },
  { move: "Bridging German suplex", style: "technician", names: ["Circuit Breaker", "The Archive", "Full Count"] },
  { move: "Crossface", style: "technician", names: ["The Question", "Shut Up", "Paper Cut"] },
  { move: "Figure-four leglock", style: "technician", names: ["The Clause", "Interest", "Four Corners"] },
  { move: "Ankle lock", style: "technician", names: ["The Fine Print", "Mileage", "Toll"] },
  { move: "Cloverleaf", style: "technician", names: ["The Knot", "Tax Season", "Bound"] },
  { move: "Dragon sleeper", style: "technician", names: ["Quiet Hours", "The Whisper", "Lights Down"] },
  { move: "Armbar", style: "technician", names: ["The Signature Line", "Overextended", "Ink"] },
  { move: "Cattle-mutilation", style: "technician", names: ["The Brand", "Hooks", "No Exit"] },
  { move: "Omoplata", style: "technician", names: ["The Switch", "Wrong Arm", "Detour"] },
  { move: "Triangle choke", style: "technician", names: ["The Frame", "Closed Door", "Three Sides"] },
  { move: "Koji clutch", style: "technician", names: ["The Hold", "Stay Down", "After Hours"] },
  { move: "Rolling elbow", style: "technician", names: ["The Punctuation", "Last Word", "Margin"] },
  { move: "Shooting-star press", style: "highflyer", names: ["Night Sky", "The Dare", "Over the Rope"] },
  { move: "450 splash", style: "highflyer", names: ["Full Rotation", "The Ticket", "Don't Blink"] },
  { move: "Moonsault", style: "highflyer", names: ["Moonlight", "The Arc", "Back First"] },
  { move: "Corkscrew moonsault", style: "highflyer", names: ["Spiral", "The Twist", "One More Turn"] },
  { move: "Frog splash", style: "highflyer", names: ["The Leap", "House Light", "From the Buckle"] },
  { move: "Phoenix splash", style: "highflyer", names: ["Second Story", "The Fall", "Catch Me"] },
  { move: "Spanish fly", style: "highflyer", names: ["The Trade", "Over You", "Both Down"] },
  { move: "Springboard cutter", style: "highflyer", names: ["The Cut", "Ropes First", "Late"] },
  { move: "Diving elbow", style: "highflyer", names: ["The Point", "From Up High", "Elbow Check"] },
  { move: "630 senton", style: "highflyer", names: ["Too Much", "The Extra Spin", "Don't Try This"] },
  { move: "Asai moonsault", style: "highflyer", names: ["To the Floor", "Outside", "The Dive"] },
  { move: "Imploding 450", style: "highflyer", names: ["Inward", "The Fold", "Tight"] },
  { move: "Running lariat", style: "brawler", names: ["Last Call", "The Clothesline", "Across"] },
  { move: "Discus lariat", style: "brawler", names: ["The Windup", "Barbed", "Full Swing"] },
  { move: "Short-arm lariat", style: "brawler", names: ["Close Range", "The Jab", "No Room"] },
  { move: "Burning lariat", style: "brawler", names: ["Streetlight", "The Loop", "Around"] },
  { move: "Diving knee", style: "brawler", names: ["The Receipt", "Kneecap", "From the Middle"] },
  { move: "Forearm club", style: "brawler", names: ["The Hammer", "Pay Window", "One Shot"] },
  { move: "DDT", style: "brawler", names: ["Headfirst", "The Sidewalk", "Planted"] },
  { move: "Lifting DDT", style: "brawler", names: ["Up and Down", "The Drop", "Chin First"] },
  { move: "Pumphandle slam", style: "brawler", names: ["The Handle", "Wrung Out", "Turned"] },
  { move: "Death-valley driver", style: "brawler", names: ["The Valley", "Face First", "No Pad"] },
  { move: "Samoan driver", style: "brawler", names: ["The Driver", "Sit and Drop", "Back Seat"] },
  { move: "Jumping cutter", style: "allrounder", names: ["The Cut", "Out of Nowhere", "Late Hit"] },
  { move: "Three-quarter facelock driver", style: "allrounder", names: ["The Appointment", "Neck and Neck", "Booked"] },
  { move: "Superkick", style: "allrounder", names: ["The Receipt", "Sweet Chin", "Lights"] },
  { move: "Stunner", style: "allrounder", names: ["The Jaw", "Sit Down", "Goodnight"] },
  { move: "Double-underhook facebuster", style: "allrounder", names: ["The Clause", "Face the Music", "Hooks In"] },
  { move: "Cutter", style: "allrounder", names: ["Main Event", "The Slice", "Sudden"] },
  { move: "Gutwrench powerbomb", style: "allrounder", names: ["The Middle", "From the Waist", "Honest Work"] },
  { move: "Northern Lights bomb", style: "allrounder", names: ["The Bridge", "Over", "Full Nelson"] },
  { move: "Tiger driver", style: "allrounder", names: ["The Driver", "Double Under", "Planted"] },
  { move: "Package piledriver", style: "allrounder", names: ["Wrapped Up", "The Parcel", "Head Down"] },
  { move: "Canadian destroyer", style: "allrounder", names: ["The Flip", "Too Cute", "Both of Us"] },
  { move: "Shining wizard", style: "allrounder", names: ["The Knee", "Running Start", "Cornered"] },
];

export const SIGN_MOVES: NamedMove[] = [
  { move: "Falling powerslam", style: "powerhouse", names: ["The Warmup", "Early", "Down"] },
  { move: "Corner avalanche", style: "powerhouse", names: ["The Stack", "Buckle", "Again"] },
  { move: "Big boot", style: "powerhouse", names: ["The Boot", "Chin Music", "Halt"] },
  { move: "Military press drop", style: "powerhouse", names: ["The Press", "Overhead", "Dropped"] },
  { move: "Sidewalk slam", style: "powerhouse", names: ["The Curb", "Across", "Laid Out"] },
  { move: "Body slam", style: "powerhouse", names: ["The Basics", "Old School", "Over"] },
  { move: "Northern-lights suplex", style: "technician", names: ["The Bridge", "Lights", "Over the Head"] },
  { move: "Dragon screw", style: "technician", names: ["The Screw", "Knee", "Twisted"] },
  { move: "Arm-trap suplex", style: "technician", names: ["One Arm", "Trapped", "Over"] },
  { move: "Snap suplex", style: "technician", names: ["The Snap", "Short", "Quick"] },
  { move: "Exploder suplex", style: "technician", names: ["The Exploder", "Corner", "Into It"] },
  { move: "Octopus stretch", style: "technician", names: ["The Stretch", "Hold", "Stay"] },
  { move: "Tope suicida", style: "highflyer", names: ["To the Floor", "Suicida", "Outside"] },
  { move: "Hurricanrana", style: "highflyer", names: ["The Rana", "Headscissors", "Over"] },
  { move: "Springboard crossbody", style: "highflyer", names: ["Off the Ropes", "The Cross", "Flight"] },
  { move: "Handspring elbow", style: "highflyer", names: ["The Handspring", "Elbow", "Showoff"] },
  { move: "Somersault senton", style: "highflyer", names: ["The Senton", "Back First", "Flip"] },
  { move: "Cartwheel evasions into a dropkick", style: "highflyer", names: ["The Cartwheel", "Dodge", "Kick"] },
  { move: "Forearm smash", style: "brawler", names: ["The Forearm", "Across the Chest", "Again"] },
  { move: "Corner stomps", style: "brawler", names: ["The Stomp", "Stay Down", "Boot"] },
  { move: "European uppercut", style: "brawler", names: ["The Uppercut", "Chin", "Up"] },
  { move: "Back elbow", style: "brawler", names: ["The Elbow", "Behind", "Short"] },
  { move: "Knife-edge chop", style: "brawler", names: ["The Chop", "Chest", "Red"] },
  { move: "Running knee", style: "brawler", names: ["The Knee", "On the Way", "Meet"] },
  { move: "Suplex chain", style: "allrounder", names: ["The Chain", "Again", "And Again"] },
  { move: "Dropkick", style: "allrounder", names: ["The Dropkick", "Both Feet", "Classic"] },
  { move: "Delayed vertical suplex", style: "allrounder", names: ["The Hold-up", "Vertical", "Wait For It"] },
  { move: "Missile dropkick", style: "allrounder", names: ["From the Buckle", "Missile", "Both Feet"] },
  { move: "Neckbreaker", style: "allrounder", names: ["The Neck", "Snap", "Down"] },
  { move: "Floating DDT", style: "allrounder", names: ["The Float", "In the Air", "Down"] },
];

export interface ParentCard {
  id: string;
  name: string;
  ringName: string;
  promotionId: string;
  popularity: number;
  age: number;
}

export function backgroundById(id: StarBackgroundId) {
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0]!;
}

export function gymById(id: string) {
  return START_GYMS.find((g) => g.id === id) ?? START_GYMS[0]!;
}

export function faceById(id: string) {
  return FACES.find((f) => f.id === id) ?? FACES[0]!;
}

export function facesFor(gender: Gender) {
  return FACES.filter((f) => f.gender === gender);
}

export function promoShort(id: string) {
  return PROMOTION_DEFS.find((p) => p.id === id)?.shortName ?? id;
}

export function promoFull(id: string) {
  return PROMOTION_DEFS.find((p) => p.id === id)?.name ?? "The office";
}

export function gymsFor(background: StarBackgroundId, parentPromoId?: string | null) {
  const open = START_GYMS.filter((g) => g.open.includes(background));
  const parentGym = parentPromoId ? GYM_FOR_PROMO[parentPromoId] : null;
  if (parentGym && !open.some((g) => g.id === parentGym)) {
    const extra = START_GYMS.find((g) => g.id === parentGym);
    if (extra) return [extra, ...open];
  }
  return open;
}

export function parentCards(): ParentCard[] {
  return WORLD_SEEDS.filter((w) => w.age >= 34 && w.popularity >= 24 && Boolean(w.promotionId))
    .map((w) => ({
      id: w.id,
      name: w.name,
      ringName: dressedSeedName(w),
      promotionId: w.promotionId,
      popularity: w.popularity,
      age: w.age,
    }))
    .sort((a, b) => b.popularity - a.popularity);
}

export function draftRead(pop: number) {
  if (pop >= 70) return "The office already knows the last name. They might skip the class and put you on the roster.";
  if (pop >= 45) return "A real phone call. Not a promise. If they pass, the gym is still there.";
  return "A courtesy. They might hang up. You still have a gym.";
}

export function draftOdds(pop: number) {
  return clamp(0.22 + pop / 220, 0.28, 0.82);
}

export function startingShape(style: Style, backgroundId: StarBackgroundId) {
  const bg = backgroundById(backgroundId);
  const stats = { ...STYLE_DEFAULTS[style] };
  for (const key of STAT_KEYS) {
    const mod = bg.mods[key as StatKey] ?? 0;
    stats[key] = clamp(Math.round(stats[key] * 0.42 + 10 + mod), 12, 58);
  }
  return {
    stats,
    popularity: bg.pop,
    money: bg.money,
    experience: bg.experience,
    wins: bg.wins,
    losses: bg.losses,
    label: bg.label,
  };
}

export function heightLabel(inches: number) {
  const n = Math.round(inches);
  return `${Math.floor(n / 12)}'${n % 12}"`;
}

function pick<T>(list: T[], rng = Math.random) {
  return list[Math.floor(rng() * list.length)] ?? list[0]!;
}

export function rollRealName(gender: Gender, rng = Math.random) {
  return `${pick(FIRST[gender], rng)} ${pick(LAST, rng)}`;
}

const BILLED: Record<Gender, string[]> = {
  man: [
    "The Iron Kid",
    "Kid Flash",
    "The Butcher",
    "Captain Redd",
    "Doc Hollis",
    "The Hammer",
    "Mad Dog",
    "The Outlaw",
    "Hardway",
    "The Shooter",
    "The Anvil",
    "Sky High",
    "The Hook",
    "Cold Steel",
    "The Wrecker",
    "County Champ",
    "Pretty Lane",
    "The Comet",
  ],
  woman: [
    "The Iron Kid",
    "Kid Flash",
    "Pretty Lane",
    "The Butcher",
    "Captain Redd",
    "Doc Hollis",
    "The Hammer",
    "Mad Dog",
    "The Outlaw",
    "Hardway",
    "The Shooter",
    "Sky High",
    "The Hook",
    "Lady Luck",
    "The Wrecker",
    "County Champ",
    "Cold Steel",
    "The Comet",
  ],
};

const BILLED_LUCHA: Record<Gender, string[]> = {
  man: ["El Rayo", "Rey Fuego", "El Sombra", "Rey Trueno", "El Hierro", "Rey del Norte"],
  woman: ["La Sombra", "Reina del Sol", "La Fuego", "Reina Trueno", "La Hierro", "Reina del Norte"],
};

export function rollRingName(
  gender: Gender,
  rng = Math.random,
  opts?: { style?: Style; alignment?: Alignment; lookId?: LookId; realName?: string },
) {
  if (opts?.lookId === "lucha") return pick(BILLED_LUCHA[gender], rng);
  const billed = pick(BILLED[gender], rng);
  const last = opts?.realName?.trim().split(/\s+/).filter(Boolean).at(-1);
  if (last && rng() < 0.35) {
    if (billed === "Kid Flash" || billed === "The Iron Kid") return `The ${last} Kid`;
    if (billed.startsWith("Doc ") || billed.startsWith("Captain ") || billed.startsWith("Pretty ")) {
      return `${billed.split(" ")[0]} ${last}`;
    }
  }
  return billed;
}

export function howIStarted(input: {
  backgroundId: StarBackgroundId;
  ringName: string;
  realName: string;
  hometown: string;
  gymName: string;
  gymCity: string;
  parentRingName?: string | null;
}) {
  const ring = input.ringName.trim() || input.realName.trim() || "the new kid";
  const town = input.hometown.trim() || input.gymCity;
  const gym = input.gymName;
  const city = input.gymCity;
  const parent = input.parentRingName?.trim();
  const stories: Record<StarBackgroundId, { title: string; body: string }> = {
    "no-name": {
      title: "How I started",
      body: `Nobody had a tape of ${input.realName}. ${town} did not know the name. I paid ${gym} in cash and mopped after class. The first night they let me bump, the ring still felt rented. I walked in as ${ring}.`,
    },
    "high-school": {
      title: "How I started",
      body: `Friday nights were football, wrestling, or a track meet. The body showed up before the gimmick did. A coach told me the ring was the same sport with a crowd. I drove to ${city} and asked ${gym} for a tryout. They taped my ankles and called me ${ring}.`,
    },
    college: {
      title: "How I started",
      body: `I knew how to be coached. I did not know a crowd. The scholarship ended and the trainer said the next room was a wrestling school, not a weight room. ${gym} in ${city} took the call. I walked in as ${ring}, still waiting for somebody to tell me the finish.`,
    },
    "indy-kid": {
      title: "How I started",
      body: `VFW halls already. I could go twelve and the name still died at the county line. ${town} paid in gas money and a handshake. I came to ${gym} because the next town needed a worker who could sell and not miss the cue. The sheet says ${ring}.`,
    },
    catch: {
      title: "How I started",
      body: `Holds before breakfast. I could chain. I could not talk yet. ${gym} wanted the amateur base, then the bump. ${city} is where I learned a wristlock is not a match until somebody sells it. I walked in as ${ring}.`,
    },
    "lucha-kid": {
      title: "How I started",
      body: `I learned the dive before the lockup. The knees will invoice me later. ${gym} in ${city} trains honor, then velocity. They asked for a mask name. I gave them ${ring}. The first tope either lands or the floor collects.`,
    },
    "second-gen": {
      title: "How I started",
      body: `${parent || "A parent"} already works. Doors open that a no-name never sees. The room still has to believe me. I grew up backstage in ${town}, then asked ${gym} to treat me like anybody else who paid. The sheet says ${ring}. The last name is the part I have to earn.`,
    },
    nepo: {
      title: "How I started",
      body: `Money, a last name, and a soft landing. The wrestling is the part I skipped. Somebody paid ${gym} to take me. ${city} already knew the family. I walked in as ${ring} with a clean bag and no receipts. The locker room will check the work, not the check.`,
    },
  };
  return stories[input.backgroundId] ?? stories["no-name"];
}

export function rollMoveName(list: NamedMove[], move: string, rng = Math.random) {
  const row = list.find((m) => m.move === move);
  if (!row) return move;
  return pick(row.names, rng);
}
