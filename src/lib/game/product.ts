import { clamp, uid } from "./rng";
import { ensureReign, reignOpen } from "./career";
import type {
  BookerHabit,
  GameSave,
  MatchAim,
  NewsItem,
  OwnerStyle,
  PencilMode,
  ProductId,
  Promotion,
  PromotionSize,
  Show,
  ShowKind,
  StarAsk,
  StarFeud,
  StarLine,
  StarStip,
  CardSlot,
  Wrestler,
  PromotionTentpole,
} from "./types";
import { NEWS_CAP } from "./types";

export const PRODUCT_ORDER: ProductId[] = [
  "territory",
  "sports",
  "entertainment",
  "workrate",
  "lucha",
  "strong",
  "hardcore",
  "comedy",
  "spectacle",
  "cinematic",
  "viral",
  "developmental",
];

export const HABIT_ORDER: BookerHabit[] = [
  "long-reigns",
  "hotshot",
  "underdogs",
  "safe",
  "stars",
  "workers",
  "fifty",
  "protect-faces",
  "heel-office",
  "prospects",
];

type WinnerLean = "star" | "underdog" | "worker" | "face" | "heel" | "young";

export interface ProductProfile {
  id: ProductId;
  label: string;
  audience: string;
  expects: string[];
  mainMinutes: [number, number];
  angleShare: number;
  winner: WinnerLean;
  reign: "long" | "hot" | "either";
  women: "feature" | "present" | "optional";
}

export const PRODUCTS: Record<ProductId, ProductProfile> = {
  territory: {
    id: "territory",
    label: "Old territory",
    audience: "Babyfaces win at home, so you can come back next month.",
    expects: [
      "Book a medium-length main event",
      "Keep the talking short",
      "Put the babyface over at home",
      "Keep title reigns long",
    ],
    mainMinutes: [12, 18],
    angleShare: 0.18,
    winner: "face",
    reign: "long",
    women: "present",
  },
  sports: {
    id: "sports",
    label: "Sporting contest",
    audience: "Book it like a contest. The title has to mean something.",
    expects: [
      "Book long matches",
      "Do not book skits",
      "Put the better worker over",
      "Long title reigns",
    ],
    mainMinutes: [14, 22],
    angleShare: 0.12,
    winner: "worker",
    reign: "long",
    women: "present",
  },
  entertainment: {
    id: "entertainment",
    label: "Sports entertainment",
    audience: "Stars and heat. The audience should care who wins.",
    expects: [
      "Do not book the main as a pure wrestling match",
      "Book talking as well as wrestling",
      "Put the star over",
      "Move the title when the story is hot",
    ],
    mainMinutes: [10, 16],
    angleShare: 0.34,
    winner: "star",
    reign: "either",
    women: "present",
  },
  workrate: {
    id: "workrate",
    label: "Workrate",
    audience: "The matches are the product. Do not bury a good worker.",
    expects: [
      "Book long matches, including the undercard",
      "Keep the talking short",
      "Put the worker over, not the star",
      "Make champions earn the reign in the ring",
    ],
    mainMinutes: [16, 26],
    angleShare: 0.1,
    winner: "worker",
    reign: "long",
    women: "feature",
  },
  lucha: {
    id: "lucha",
    label: "Lucha",
    audience: "Fast matches, dives, and masks.",
    expects: [
      "Book fast matches",
      "Keep the ceremony short, then wrestle",
      "Put the técnico over",
      "Make a mask match a big night, and titles can change",
    ],
    mainMinutes: [8, 14],
    angleShare: 0.16,
    winner: "face",
    reign: "hot",
    women: "present",
  },
  strong: {
    id: "strong",
    label: "Strong style",
    audience: "Stiff, serious, long matches. Keep title reigns long.",
    expects: [
      "Book a long main event",
      "Keep the talking short",
      "Put the worker over",
      "Use long title reigns and tournaments, not hotshots",
    ],
    mainMinutes: [16, 24],
    angleShare: 0.1,
    winner: "worker",
    reign: "long",
    women: "present",
  },
  hardcore: {
    id: "hardcore",
    label: "Hardcore",
    audience: "Brawls and stipulations.",
    expects: [
      "Book short, hard matches",
      "A promo can start the fight",
      "Put the star over",
      "Move the title often",
    ],
    mainMinutes: [8, 14],
    angleShare: 0.24,
    winner: "star",
    reign: "hot",
    women: "optional",
  },
  comedy: {
    id: "comedy",
    label: "Comedy",
    audience: "Characters first. Matches can be short.",
    expects: [
      "Book short matches",
      "Book a lot of talking and comedy",
      "Put the character over",
      "Treat the title as a joke until it matters",
    ],
    mainMinutes: [6, 12],
    angleShare: 0.45,
    winner: "star",
    reign: "either",
    women: "present",
  },
  spectacle: {
    id: "spectacle",
    label: "Spectacle",
    audience: "A big building. The main event is the show.",
    expects: [
      "Keep the undercard short and the main event big",
      "Use talking to sell the main event",
      "Put the star over",
      "Change the title when the building is full",
    ],
    mainMinutes: [8, 15],
    angleShare: 0.3,
    winner: "star",
    reign: "hot",
    women: "present",
  },
  cinematic: {
    id: "cinematic",
    label: "Cinematic",
    audience: "The story is the product. Matches serve the plot.",
    expects: [
      "Do not let matches run past the scene",
      "Book long angles",
      "Put the protagonist over",
      "Save title changes for the end of a story",
    ],
    mainMinutes: [10, 16],
    angleShare: 0.42,
    winner: "star",
    reign: "either",
    women: "feature",
  },
  viral: {
    id: "viral",
    label: "Viral",
    audience: "Short matches that clip. Women share the card.",
    expects: [
      "Book a short match with one replay moment",
      "Use talking to set up the spot",
      "Put the underdog or the new name over",
      "Move titles often",
    ],
    mainMinutes: [6, 12],
    angleShare: 0.28,
    winner: "underdog",
    reign: "hot",
    women: "feature",
  },
  developmental: {
    id: "developmental",
    label: "Developmental",
    audience: "Short, clean matches. Protect the prospect.",
    expects: [
      "Book short matches",
      "Keep the angles short",
      "Put the prospect over",
      "Do not hotshot the school title",
    ],
    mainMinutes: [6, 11],
    angleShare: 0.18,
    winner: "young",
    reign: "long",
    women: "present",
  },
};

export const HABITS: Record<BookerHabit, { label: string; does: string }> = {
  "long-reigns": {
    label: "Prefers long reigns",
    does: "Keep the champion, book long main events, and change the title only in a big building.",
  },
  hotshot: {
    label: "Hotshots the belt",
    does: "Move the title often, put new names over, and keep matches short.",
  },
  underdogs: {
    label: "Books the underdogs",
    does: "Put the smaller name over unless the gap is too big.",
  },
  safe: {
    label: "Plays it safe",
    does: "Put the more over wrestler over, keep the undercard short, and move the title only if the town wants it.",
  },
  stars: {
    label: "Books the stars",
    does: "Put the biggest name over, and use the undercard to make them look big.",
  },
  workers: {
    label: "Books the workers",
    does: "Put the better wrestler over, not the star, and give matches time.",
  },
  fifty: {
    label: "Splits the wins",
    does: "Rotate the wins. Do not protect or bury anyone.",
  },
  "protect-faces": {
    label: "Protects the babyfaces",
    does: "Put faces over on house shows and big shows. Heels can win on TV.",
  },
  "heel-office": {
    label: "The heel is the office",
    does: "Put heels over. Faces do the job.",
  },
  prospects: {
    label: "Books the prospects",
    does: "Put the younger name over, keep matches short, and do not hotshot the school title.",
  },
};

const COMPANY_PRODUCT: Record<string, ProductId> = {
  iva: "developmental",
  frontier: "territory",
  pacific: "workrate",
  steel: "hardcore",
  ccw: "sports",
  hwa: "territory",
  lucha: "lucha",
  nexus: "strong",
  aaw: "entertainment",
  wwa: "spectacle",
  jsw: "cinematic",
  saloon: "comedy",
};

const COMPANY_HABIT: Record<string, BookerHabit> = {
  iva: "prospects",
  frontier: "safe",
  pacific: "workers",
  steel: "underdogs",
  ccw: "long-reigns",
  hwa: "protect-faces",
  lucha: "hotshot",
  nexus: "workers",
  aaw: "stars",
  wwa: "long-reigns",
  jsw: "hotshot",
  saloon: "underdogs",
};

export function defaultProductId(id: string, style: OwnerStyle, size: PromotionSize): ProductId {
  if (COMPANY_PRODUCT[id]) return COMPANY_PRODUCT[id];
  if (size === "school") return "developmental";
  if (style === "sports") return "sports";
  if (style === "entertainment") return "entertainment";
  if (style === "flashy") return "spectacle";
  if (style === "workrate") return "workrate";
  if (style === "cheap") return "territory";
  return "territory";
}

export function defaultHabitId(id: string, style: OwnerStyle, size: PromotionSize): BookerHabit {
  if (COMPANY_HABIT[id]) return COMPANY_HABIT[id];
  if (size === "school" || id === "iva") return "prospects";
  if (style === "workrate" || style === "sports") return "workers";
  if (style === "entertainment" || style === "flashy") return "stars";
  if (style === "territory") return "protect-faces";
  return "safe";
}

export function productOf(promo: Promotion): ProductProfile {
  const id = promo.product ?? defaultProductId(promo.id, promo.ownerStyle, promo.size);
  return PRODUCTS[id] ?? PRODUCTS.territory;
}

export function habitOf(promo: Promotion): BookerHabit {
  return promo.bookerHabit ?? defaultHabitId(promo.id, promo.ownerStyle, promo.size);
}

export function ensureProduct(s: GameSave) {
  for (const promo of Object.values(s.promotions ?? {})) {
    if (!promo.product) promo.product = defaultProductId(promo.id, promo.ownerStyle, promo.size);
    if (!promo.bookerHabit) promo.bookerHabit = defaultHabitId(promo.id, promo.ownerStyle, promo.size);
    if (!promo.pencil) promo.pencil = "clash";
  }
  for (const title of Object.values(s.titles ?? {})) {
    const home = s.promotions[title.promotionId];
    if (home) ensureReign(title, habitOf(home), productOf(home).reign);
  }
}

function habitForOwner(style: OwnerStyle, kind: ShowKind): BookerHabit {
  if (style === "cheap") return "safe";
  if (style === "flashy") return kind === "event" ? "hotshot" : "stars";
  if (style === "sports") return "long-reigns";
  if (style === "entertainment") return "stars";
  if (style === "workrate") return "workers";
  if (style === "territory") return "protect-faces";
  return "safe";
}

export function activeLean(promo: Promotion, kind: ShowKind = "house") {
  const habit = habitOf(promo);
  const overruled = ownerStepsIn(promo, kind);
  const parent =
    overruled && Boolean(promo.parentId) && habit !== "prospects" && kind !== "event" && (promo.pencil ?? "clash") !== "owner";
  const lean: BookerHabit = overruled ? (parent ? "prospects" : habitForOwner(promo.ownerStyle, kind)) : habit;
  return { habit, lean, overruled, parent };
}

export function ownerStepsIn(promo: Promotion, kind: ShowKind) {
  const mode = promo.pencil ?? "clash";
  if (mode === "owner") return true;
  if (mode === "booker") return false;
  const habit = habitOf(promo);
  const style = promo.ownerStyle;
  if (style === "cheap" && (habit === "workers" || habit === "long-reigns")) return true;
  if (style === "flashy" && (habit === "long-reigns" || habit === "safe" || habit === "underdogs") && kind === "event") {
    return true;
  }
  if (style === "sports" && (habit === "hotshot" || habit === "fifty")) return true;
  if (style === "entertainment" && (habit === "workers" || habit === "underdogs" || habit === "prospects") && kind === "tv") {
    return true;
  }
  if (style === "workrate" && (habit === "stars" || habit === "safe" || habit === "hotshot")) return true;
  if (style === "territory" && (habit === "heel-office" || habit === "hotshot")) return true;
  if (promo.parentId && habit !== "prospects" && kind !== "event") return true;
  return false;
}

export function pencilExplain(promo: Promotion) {
  const habit = HABITS[habitOf(promo)];
  const who = promo.bookerName || "The booker";
  const mode = promo.pencil ?? "clash";
  const self = who === promo.ownerName;
  if (self) {
    if (mode === "owner") return "Quick book ignores the habit and books the way this office thinks.";
    if (mode === "booker") return `Quick book follows the habit. ${habit.does}`;
    return `Quick book follows the habit until it fights the office. ${clashLine(promo)}`;
  }
  if (mode === "owner") return `${promo.ownerName} overwrites ${who}. Quick book follows the office, not the habit.`;
  if (mode === "booker") return `${who} books it. ${promo.ownerName} is letting the pencil stand.`;
  return `${who} books it until it fights the office. ${clashLine(promo)}`;
}

function clashLine(promo: Promotion) {
  const habit = habitOf(promo);
  const style = promo.ownerStyle;
  if (style === "cheap" && (habit === "workers" || habit === "long-reigns")) {
    return `${promo.ownerName} will cut a long match.`;
  }
  if (style === "flashy" && (habit === "long-reigns" || habit === "safe" || habit === "underdogs")) {
    return `${promo.ownerName} will move the belt when the building is big.`;
  }
  if (style === "sports" && (habit === "hotshot" || habit === "fifty")) {
    return `${promo.ownerName} will not let a title get hotshotted.`;
  }
  if (style === "entertainment" && (habit === "workers" || habit === "underdogs" || habit === "prospects")) {
    return `${promo.ownerName} will put the star over on television.`;
  }
  if (style === "workrate" && (habit === "stars" || habit === "safe" || habit === "hotshot")) {
    return `${promo.ownerName} will not let a squash be the show.`;
  }
  if (style === "territory" && (habit === "heel-office" || habit === "hotshot")) {
    return `${promo.ownerName} will protect the town.`;
  }
  if (promo.parentId && habit !== "prospects") {
    return "The parent office wants the prospects protected.";
  }
  return "Right now the habit and the office want the same card.";
}

function workOf(w: Wrestler) {
  const st = w.stats;
  return (st.technical + st.psychology + st.stamina + st.aerial + st.power) / 5;
}

export function companyPencil(promo: Promotion) {
  const booker = promo.bookerName || promo.ownerName || "The booker";
  return `They sell ${productOf(promo).label.toLowerCase()}. ${booker}. ${HABITS[habitOf(promo)].label}.`;
}

function starShowKind(promo: Promotion, school: boolean, rng: () => number): ShowKind {
  if (school || promo.size === "school") return "house";
  if (promo.size === "global" && rng() < 0.22) return "event";
  if (promo.size === "national" || promo.size === "global") return "tv";
  return "house";
}

function oppFit(lean: BookerHabit, you: Wrestler, opp: Wrestler, kind: ShowKind) {
  const gap = Math.abs(opp.popularity - you.popularity);
  const workGap = Math.abs(workOf(opp) - workOf(you));
  const ageGap = Math.abs(opp.age - you.age);
  if (lean === "underdogs" || lean === "hotshot") return gap + (gap >= 8 ? 24 : 0);
  if (lean === "stars" || lean === "safe") return Math.min(36, gap) + (gap >= 6 ? 8 : 0);
  if (lean === "workers") return workGap * 3;
  if (lean === "protect-faces") {
    const foil = you.alignment === "heel" ? opp.alignment !== "heel" : opp.alignment === "heel";
    return (foil ? 30 : 0) + (kind === "tv" ? 4 : 0);
  }
  if (lean === "heel-office") {
    const foil = you.alignment === "heel" ? opp.alignment !== "heel" : opp.alignment === "heel";
    return foil ? 28 : 6;
  }
  if (lean === "long-reigns") return gap >= 8 ? 22 : 10;
  if (lean === "prospects") return ageGap >= 4 ? 24 + ageGap : ageGap;
  return 1;
}

function pickStarOpponent(lean: BookerHabit, you: Wrestler, pool: Wrestler[], kind: ShowKind, rng: () => number) {
  if (!pool.length) return null;
  if (lean === "fifty") return pool[Math.floor(rng() * pool.length)] ?? null;
  const ranked = [...pool].sort((a, b) => oppFit(lean, you, b, kind) - oppFit(lean, you, a, kind));
  const top = ranked.slice(0, Math.min(4, ranked.length));
  return top[Math.floor(rng() * top.length)] ?? null;
}

function askFor(lean: BookerHabit, you: Wrestler, opp: Wrestler, kind: ShowKind, rng: () => number): StarAsk {
  const gap = you.popularity - opp.popularity;
  if (lean === "underdogs" || lean === "hotshot") {
    if (Math.abs(gap) > 30) return gap >= 0 ? "go-over" : "do-the-job";
    return gap <= 0 ? "go-over" : "do-the-job";
  }
  if (lean === "stars" || lean === "safe") {
    if (Math.abs(gap) < 4 && rng() < 0.15) return "draw";
    return gap >= 0 ? "go-over" : "do-the-job";
  }
  if (lean === "workers") {
    const workGap = workOf(you) - workOf(opp);
    if (Math.abs(workGap) < 3 && rng() < 0.12) return "draw";
    return workGap >= 0 ? "go-over" : "do-the-job";
  }
  if (lean === "fifty") {
    const roll = rng();
    if (roll < 0.08) return "draw";
    return roll < 0.54 ? "go-over" : "do-the-job";
  }
  if (lean === "protect-faces") {
    const faceWins = kind !== "tv";
    const youFace = you.alignment !== "heel";
    const oppFace = opp.alignment !== "heel";
    if (youFace && !oppFace) return faceWins ? "go-over" : rng() < 0.62 ? "do-the-job" : "go-over";
    if (!youFace && oppFace) return faceWins ? "do-the-job" : rng() < 0.62 ? "go-over" : "do-the-job";
    return gap >= 0 ? "go-over" : "do-the-job";
  }
  if (lean === "heel-office") {
    if (you.alignment === "heel" && opp.alignment !== "heel") return "go-over";
    if (you.alignment !== "heel" && opp.alignment === "heel") return "do-the-job";
    return gap >= 0 ? "go-over" : "do-the-job";
  }
  if (lean === "long-reigns") {
    if (gap >= 8) return "go-over";
    if (gap <= -8) return "do-the-job";
    return gap <= 0 ? "go-over" : "do-the-job";
  }
  if (lean === "prospects") return you.age <= opp.age ? "go-over" : "do-the-job";
  return gap >= 0 ? "go-over" : "do-the-job";
}

function starMinutes(profile: ProductProfile, lean: BookerHabit, school: boolean, talk: boolean, rng: () => number) {
  const [lo, hi] = profile.mainMinutes;
  let minutes = lo + Math.floor(rng() * (hi - lo + 1));
  if (lean === "workers" || lean === "long-reigns") minutes = Math.min(hi + 2, Math.max(minutes, Math.round((lo + hi) / 2) + 2));
  if (lean === "hotshot" || lean === "safe" || lean === "stars" || lean === "prospects") {
    minutes = Math.max(lo - 2, Math.min(minutes, lo + 2));
  }
  if (school) minutes = Math.max(6, Math.min(12, Math.round(minutes * 0.7)));
  if (talk) minutes = Math.max(4, Math.min(9, Math.round(profile.angleShare * 16 + 3)));
  return minutes;
}

function starWanted(profile: ProductProfile, you: Wrestler, rng: () => number): StarLine {
  const id = profile.id;
  if (id === "comedy") return rng() < 0.8 ? "comedy" : "fire";
  if (id === "sports" || id === "strong" || id === "workrate") return rng() < 0.82 ? "quiet" : "heat";
  if (id === "hardcore") return "heat";
  if (id === "cinematic" || id === "entertainment" || id === "spectacle") return you.alignment === "heel" ? "heat" : "fire";
  if (id === "viral") return rng() < 0.55 ? "fire" : "comedy";
  if (id === "developmental") return "quiet";
  return you.alignment === "heel" ? "heat" : "fire";
}

function finishSentence(ask: StarAsk, opp: Wrestler | null) {
  const who = opp ? ` with ${opp.ringName}` : "";
  if (ask === "talk") return `They want you on the stick${who}.`;
  if (ask === "go-over") return `You go over${who}.`;
  if (ask === "draw") return `Take it to a draw${who}.`;
  return `You do the job${who}.`;
}

function lowerCard(you: Wrestler, pool: Wrestler[], rivalId: string, rng: () => number) {
  const rest = pool.filter((w) => w.id !== rivalId);
  const under = rest.filter((w) => w.popularity < you.popularity);
  const bag = under.length ? under : rest;
  if (!bag.length) return null;
  return bag[Math.floor(rng() * bag.length)] ?? null;
}

function cardSlotOf(you: Wrestler, roster: Wrestler[]): CardSlot {
  const pops = roster.filter((w) => w.id !== you.id && !w.dead && !w.retired).map((w) => w.popularity);
  if (pops.length < 4) {
    if (you.popularity >= 70) return "main-event";
    if (you.popularity >= 52) return "semi-main";
    if (you.popularity >= 36) return "midcard";
    if (you.popularity >= 22) return "popcorn-slot";
    return "curtain-jerker";
  }
  const fromTop = pops.filter((p) => p > you.popularity).length / pops.length;
  if (fromTop <= 0.12) return "main-event";
  if (fromTop <= 0.32) return "semi-main";
  if (fromTop <= 0.58) return "midcard";
  if (fromTop <= 0.8) return "popcorn-slot";
  return "curtain-jerker";
}

function stipOf(profileId: ProductId, blowoff: boolean, heat: number, talk: boolean, rng: () => number): StarStip {
  if (talk) return "standard";
  if ((blowoff && heat >= 75) || (profileId === "hardcore" && rng() < 0.35)) return rng() < 0.5 ? "no-dq" : "cage";
  return "standard";
}

export function starDate(
  promo: Promotion,
  you: Wrestler,
  pool: Wrestler[],
  rng: () => number,
  school: boolean,
  forced?: Wrestler | null,
  feud?: StarFeud | null,
  factionRival?: Wrestler | null,
  roster?: Wrestler[],
  leaving?: boolean,
) {
  const profile = productOf(promo);
  const showKind = starShowKind(promo, school, rng);
  const active = activeLean(promo, showKind);
  const rival = feud && !school ? (pool.find((w) => w.id === feud.opponentId) ?? null) : null;
  let opponent: Wrestler | null = null;
  let talk = false;
  let program = "";
  let blowoff = false;
  if (forced && !forced.dead && !forced.retired) {
    opponent = forced;
  } else if (rival && feud) {
    const phase = feud.phase;
    if (phase === "go-home") {
      opponent = rival;
      talk = true;
      program = `Go-home. You and ${rival.ringName}. Face to face. The match is next.`;
    } else if (phase === "blowoff") {
      opponent = rival;
      blowoff = true;
      program = `Blowoff. ${rival.ringName}. Settle it. The building came for this.`;
    } else if (phase === "spark") {
      opponent = rival;
      talk = rng() < 0.4;
      program = talk
        ? `First meeting. You and ${rival.ringName} on the stick. Don't settle it tonight.`
        : `First meeting. ${rival.ringName}. Don't settle it tonight.`;
    } else if (rng() < 0.68) {
      opponent = rival;
      talk = rng() < 0.32;
      program = talk
        ? `The chase. You're on the stick about ${rival.ringName}.`
        : `The chase. ${rival.ringName}. A loss can still move this.`;
    } else {
      const foil = lowerCard(you, pool, rival.id, rng);
      opponent = foil ?? rival;
      program = foil
        ? `${foil.ringName} tonight. ${rival.ringName} comes through after the bell.`
        : `${rival.ringName} is the program.`;
    }
  } else {
    opponent = pickStarOpponent(active.lean, you, pool, showKind, rng);
    talk = !school && rng() < Math.min(0.72, profile.angleShare * 1.6 * (showKind === "house" ? 0.85 : 1.35));
  }
  let ask: StarAsk = talk || !opponent ? (talk ? "talk" : "do-the-job") : askFor(active.lean, you, opponent, showKind, rng);
  let clause = "";
  const shielded = Boolean(you.contract.perks?.includes("no-job") && you.contract.promotionId === promo.id);
  if (shielded && ask === "do-the-job" && (showKind === "house" || showKind === "tv")) {
    const ownerForced = active.overruled && !active.parent;
    if (ownerForced) clause = "The owner overrode your clause.";
    else ask = rng() < 0.4 ? "draw" : "go-over";
  }
  let minutes = starMinutes(profile, active.lean, school, ask === "talk", rng);
  if (blowoff) minutes += 4;
  const wanted = starWanted(profile, you, rng);
  let factionJob = false;
  if (!leaving && !forced && !school && ask !== "talk" && !blowoff && factionRival && rng() < 0.28) {
    opponent = factionRival;
    ask = "do-the-job";
    factionJob = true;
  }
  if (leaving && ask !== "talk") ask = "do-the-job";
  const booker = promo.bookerName || "The booker";
  const habit = HABITS[active.habit];
  const sell = `They sell ${profile.label.toLowerCase()}.`;
  const finish = finishSentence(ask, opponent);
  const self = booker === promo.ownerName;
  let note: string;
  if (!active.overruled) {
    note = `${booker} penciled this. ${habit.label}. ${sell} ${finish}`;
  } else if (active.parent) {
    note = `${booker} penciled this. ${habit.label}. The parent office overwrote the finish and protected the prospect. ${sell} ${finish}`;
  } else if (self) {
    note = `The office overwrote the pencil. ${HABITS[active.lean].label}. ${sell} ${finish}`;
  } else {
    note = `${booker} penciled this. ${habit.label}. ${promo.ownerName} overwrote the finish. ${HABITS[active.lean].label}. ${sell} ${finish}`;
  }
  if (program) note = `${program} ${note}`;
  if (clause) note = `${note} ${clause}`;
  if (factionJob) note = `Soften him up and do the job. ${note}`;
  const cardSlot = cardSlotOf(you, roster?.length ? roster : pool);
  let stipulation = stipOf(profile.id, blowoff, blowoff ? (feud?.heat ?? 0) : 0, ask === "talk", rng);
  if (leaving && ask !== "talk") {
    stipulation = "loser-leaves-town";
    note = `${note} Do business on your way out the door.`;
  }
  if (cardSlot === "main-event" && ask !== "talk") minutes = Math.max(15, minutes);
  return { opponent, ask, minutes, wanted, note, showKind, blowoff, heat: blowoff ? (feud?.heat ?? 0) : 0, factionJob, cardSlot, stipulation };
}

/** How reliable this office needs you before they'll hear a name. */
export function pitchBar(promo: Promotion, you: Wrestler, ease = 0) {
  const farm = Boolean(promo.parentId);
  let bar =
    promo.size === "school"
      ? 66
      : promo.size === "indie"
        ? 68
        : promo.size === "regional" || farm
          ? 72
          : promo.size === "national"
            ? 76
            : 82;
  if (you.contract.perks?.includes("creative") && you.contract.promotionId === promo.id) bar -= 10;
  bar -= ease;
  return Math.max(50, Math.min(90, bar));
}

/** Whether the pencil takes the opponent. The finish is still the office's. */
export function pitchFit(promo: Promotion, you: Wrestler, opp: Wrestler, trust: number, school: boolean, rng: () => number, ease = 0) {
  const kind: ShowKind =
    school || promo.size === "school" ? "house" : promo.size === "national" || promo.size === "global" ? "tv" : "house";
  const active = activeLean(promo, kind);
  let fit = active.lean === "fifty" ? 18 : oppFit(active.lean, you, opp, kind);
  if (active.lean === "workers" && workOf(you) >= 42 && workOf(opp) >= 42) fit = Math.max(fit, 16);
  let p = 0.4 + Math.max(0, trust - pitchBar(promo, you, ease)) / 120;
  if (you.contract.perks?.includes("creative") && you.contract.promotionId === promo.id) p += 0.12;
  const pencil = promo.pencil ?? "clash";
  if (pencil === "owner") p -= 0.2;
  else if (pencil === "booker") p += 0.08;
  if (fit >= 22) p += 0.34;
  else if (fit >= 12) p += 0.1;
  else p -= 0.22;
  p = Math.min(0.9, Math.max(0.1, p));
  return { yes: rng() < p, fit, active };
}

export function productVerdict(promo: Promotion, quality: number) {
  const id = productOf(promo).id;
  if (id === "workrate" || id === "strong" || id === "sports") {
    if (quality >= 72) return "That's the wrestling this office sells.";
    if (quality >= 52) return "Short a hold. The limb never got paid.";
    return "That was not a fight. Don't tell me it was.";
  }
  if (id === "comedy") return quality >= 55 ? "The bit landed. Barely. This town will take it." : "The bit died. So did the heat.";
  if (id === "viral") return quality >= 60 ? "One spot they can clip. That's the job here." : "Nothing to clip. You worked a hold for nobody.";
  if (id === "spectacle" || id === "cinematic") {
    return quality >= 68 ? "It looked like the show. Big, and it had a finish." : "Too small for this building. They paid for a show.";
  }
  if (id === "hardcore") return quality >= 58 ? "It looked like a fight. The blood was the point." : "Too clean. This town paid to see somebody get it.";
  if (id === "developmental") return quality >= 58 ? "You hit the note. Come back tomorrow and hit it again." : "You missed the note. The trainer saw it.";
  if (id === "lucha") return quality >= 62 ? "The pace was right. You didn't live in a chinlock." : "It stalled. A lucha town will tell you.";
  if (quality >= 66) return "They got the show they paid for.";
  if (quality >= 48) return "Close. The heat was thin.";
  return "This is not the show they paid for.";
}

export function overwriteLine(
  s: Pick<GameSave, "promotions">,
  promo: Promotion,
  kind: ShowKind,
  hit: boolean,
) {
  const active = activeLean(promo, kind);
  if (!active.overruled) return null;
  const who =
    active.parent && promo.parentId ? (s.promotions[promo.parentId]?.shortName ?? "The parent office") : promo.ownerName;
  return `${who} wrote that finish. ${hit ? "You hit it." : "You didn't."}`;
}

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function peopleOf(s: Pick<GameSave, "wrestlers">, ids: string[]) {
  return ids.map((id) => s.wrestlers[id]).filter((w): w is Wrestler => Boolean(w));
}

function pickWinner(
  habit: BookerHabit,
  people: Wrestler[],
  show: Show,
  segId: string,
  titleWeeks: number | null,
  champIds: string[],
  planWeeks: number | null,
) {
  if (!people.length) return null;
  if (people.length === 1) return people[0]!.id;
  if (people.length >= 4) {
    const left = [people[0]!, people[1]!];
    const right = [people[2]!, people[3]!];
    const holds = (side: Wrestler[]) => champIds.some((id) => side.some((w) => w.id === id));
    const champSide = holds(left) ? left : holds(right) ? right : null;
    const other = champSide === left ? right : champSide === right ? left : null;
    const mean = (side: Wrestler[]) => (side[0]!.popularity + side[1]!.popularity) / 2;
    const starOf = (side: Wrestler[]) => (side[0]!.popularity >= side[1]!.popularity ? side[0]! : side[1]!);
    const listed = (side: Wrestler[]) => side.find((w) => champIds.includes(w.id)) ?? starOf(side);
    if (champSide && planWeeks != null && !reignOpen(titleWeeks, planWeeks)) return listed(champSide).id;
    if (habit === "hotshot" && other) return starOf(other).id;
    if (habit === "long-reigns" && champSide) {
      const gate = planWeeks ?? 28;
      if ((titleWeeks ?? 0) < gate || show.kind !== "event") return listed(champSide).id;
      if (other && mean(other) > mean(champSide) + 6) return starOf(other).id;
      return listed(champSide).id;
    }
    if (habit === "safe" && champSide && show.kind !== "event") return listed(champSide).id;
    if (habit === "underdogs" && other && champSide && mean(champSide) - mean(other) < 18) return starOf(other).id;
    if (habit === "fifty") {
      const side = hash(segId) % 2 === 0 ? left : right;
      return side[hash(`${segId}:fall`) % 2]!.id;
    }
    if (habit === "workers") {
      const work = (side: Wrestler[]) => workOf(side[0]!) + workOf(side[1]!);
      const better = work(left) >= work(right) ? left : right;
      if (champSide && better === champSide && (titleWeeks ?? 0) < (planWeeks ?? 16)) return listed(champSide).id;
      return starOf(better).id;
    }
    const hotter = mean(left) >= mean(right) ? left : right;
    if (champSide && hotter === champSide) return listed(champSide).id;
    return starOf(hotter).id;
  }
  const byPop = [...people].sort((a, b) => b.popularity - a.popularity);
  const star = byPop[0]!;
  const dog = byPop[byPop.length - 1]!;
  const champId = champIds.find((id) => people.some((w) => w.id === id)) ?? null;
  const champ = champId ? people.find((w) => w.id === champId) ?? null : null;
  if (champ && planWeeks != null && !reignOpen(titleWeeks, planWeeks)) return champ.id;
  const face = people.find((w) => w.alignment === "face");
  const heel = [...people].filter((w) => w.alignment === "heel").sort((a, b) => b.popularity - a.popularity)[0];
  const worker = [...people].sort((a, b) => workOf(b) - workOf(a))[0]!;
  const young = [...people].sort((a, b) => a.age - b.age || a.popularity - b.popularity)[0]!;
  if (habit === "long-reigns" && champ) {
    const gate = planWeeks ?? 28;
    if ((titleWeeks ?? 0) < gate || show.kind !== "event") return champ.id;
    return star.id === champ.id ? champ.id : star.id;
  }
  if (habit === "hotshot") {
    if (champ) return people.find((w) => w.id !== champ.id)?.id ?? champ.id;
    return dog.id;
  }
  if (habit === "underdogs") return star.popularity - dog.popularity < 30 ? dog.id : star.id;
  if (habit === "safe") {
    if (champ && show.kind !== "event") return champ.id;
    if (champ && star.id !== champ.id && star.popularity > champ.popularity + 6) return star.id;
    return champ?.id ?? star.id;
  }
  if (habit === "stars") return star.id;
  if (habit === "workers") {
    if (champ && (titleWeeks ?? 0) < (planWeeks ?? 16) && workOf(champ) + 6 >= workOf(worker)) return champ.id;
    return worker.id;
  }
  if (habit === "fifty") return people[hash(segId) % people.length]!.id;
  if (habit === "protect-faces") {
    if (show.kind === "tv") return heel?.id ?? star.id;
    return face?.id ?? star.id;
  }
  if (habit === "heel-office") return heel?.id ?? star.id;
  if (habit === "prospects") {
    if (champ && (titleWeeks ?? 0) < (planWeeks ?? 14)) return champ.id;
    return young.id;
  }
  return star.id;
}

function aimFor(habit: BookerHabit, isMain: boolean): MatchAim {
  if (habit === "workers" || habit === "long-reigns") return isMain ? "technical" : "regular";
  if (habit === "stars" || habit === "safe") return isMain ? "spectacle" : "squash";
  if (habit === "hotshot") return isMain ? "story" : "squash";
  if (habit === "underdogs" || habit === "fifty") return "story";
  if (habit === "protect-faces") return isMain ? "story" : "work-crowd";
  if (habit === "heel-office") return isMain ? "wild-brawl" : "story";
  if (habit === "prospects") return "regular";
  return "regular";
}

function minutesFor(habit: BookerHabit, isMain: boolean, kind: ShowKind) {
  if (habit === "workers" || habit === "long-reigns") return isMain ? (kind === "house" ? 16 : 20) : 12;
  if (habit === "prospects") return isMain ? 9 : 6;
  if (habit === "hotshot" || habit === "safe" || habit === "stars") return isMain ? 12 : 6;
  if (habit === "underdogs" || habit === "fifty" || habit === "protect-faces") return isMain ? 14 : 9;
  return isMain ? 12 : 8;
}

export function shapeCard(s: GameSave, show: Show) {
  const promo = s.promotions[show.promotionId];
  if (!promo) return;
  const { habit, lean, overruled, parent } = activeLean(promo, show.kind);
  const profile = productOf(promo);
  const matches = show.segments.filter((seg) => seg.kind === "match");
  for (const seg of show.segments) {
    if (seg.kind === "angle") {
      seg.minutes = lean === "workers" || lean === "long-reigns" || lean === "prospects" ? 4 : lean === "stars" || lean === "heel-office" ? 7 : 5;
      continue;
    }
    const people = peopleOf(s, seg.workerIds);
    if (people.length < 2) continue;
    const isMain = matches[matches.length - 1]?.id === seg.id;
    const title = seg.titleId ? s.titles[seg.titleId] : null;
    if (title) ensureReign(title, lean, profile.reign);
    const champIds = [title?.holderId, title?.partnerId].filter((id): id is string => Boolean(id));
    const winner = pickWinner(lean, people, show, seg.id, title?.weeksHeld ?? null, champIds, title?.reignWeeks ?? null);
    if (winner) seg.winnerId = winner;
    seg.minutes = minutesFor(lean, isMain, show.kind);
    seg.matchAim = aimFor(lean, isMain);
    if (!overruled) {
      if (profile.id === "hardcore") seg.matchAim = isMain ? "hardcore" : "wild-brawl";
      else if (profile.id === "lucha") seg.matchAim = "high-spots";
      else if (profile.id === "comedy" && seg.matchAim !== "squash") seg.matchAim = "comedy";
      else if ((profile.id === "cinematic" || profile.id === "spectacle") && isMain) seg.matchAim = "spectacle";
      else if (profile.id === "viral" && !isMain) seg.matchAim = "high-spots";
    }
    const tagMatch = seg.division === "tag" || seg.division === "womens-tag" || people.length >= 4;
    if (tagMatch && seg.matchAim === "squash") seg.matchAim = seg.titleId ? "story" : "regular";
    if (seg.matchAim === "squash") seg.agentPlan = ["dominate"];
    else if (seg.matchAim === "technical" || seg.matchAim === "story") seg.agentPlan = ["slow-build", "keep-strong"];
    else seg.agentPlan = seg.agentPlan?.filter((p) => p !== "dominate") ?? [];
  }
  const who = promo.bookerName || "The booker";
  const self = who === promo.ownerName;
  if (!overruled) {
    show.pencil = self ? `Quick book. ${HABITS[habit].does}` : `${who} penciled this. ${HABITS[habit].does}`;
    return;
  }
  show.pencil = parent
    ? `${self ? "You" : who} booked ${HABITS[habit].label.toLowerCase()}. The parent office overwrote it and protected the prospects.`
    : self
      ? `You overwrote the habit. ${HABITS[lean].does}`
      : `${who} booked ${HABITS[habit].label.toLowerCase()}. ${promo.ownerName} overwrote the card (${HABITS[lean].label.toLowerCase()}).`;
}

export function stampAfterFarm(s: GameSave, show: Show) {
  const farm = s.promotions[show.promotionId];
  if (!farm?.parentId) return;
  const goals = (s.goals ?? []).filter((g) => g.farmId === farm.id && g.workerId);
  if (!goals.length) return;
  const main = [...show.segments].reverse().find((seg) => seg.kind === "match");
  if (!main) return;
  const hit = goals.find((g) => g.workerId && main.winnerId === g.workerId);
  if (!hit) return;
  const parent = s.promotions[farm.parentId];
  const line = `${parent?.shortName ?? "The parent office"} overwrote the main. ${hit.text}`;
  show.pencil = show.pencil ? `${show.pencil} ${line}` : line;
}

export interface FitSeg {
  kind: "match" | "angle";
  minutes: number;
  winnerId: string | null;
  workerIds: string[];
  titleId: string | null;
  division?: string;
}

export function gradeCard(
  promo: Promotion,
  segments: FitSeg[],
  s: Pick<GameSave, "wrestlers" | "titles">,
  kind: ShowKind = "tv",
) {
  const profile = productOf(promo);
  const matches = segments.filter((seg) => seg.kind === "match");
  if (!matches.length) {
    return { score: 50, tone: "No match on the card yet.", lines: [] as string[], gate: 1, adjust: 0 };
  }
  const main = matches[matches.length - 1]!;
  const lines: string[] = [];
  let score = 0;
  const [lo, hi] = profile.mainMinutes;
  if (main.minutes >= lo && main.minutes <= hi) {
    score += 28;
    lines.push(`Main went ${main.minutes} minutes. That is the length they want.`);
  } else if (main.minutes < lo) {
    score += 8;
    lines.push(`Main went ${main.minutes} minutes. This room wanted it longer.`);
  } else {
    score += 10;
    lines.push(`Main went ${main.minutes} minutes. This room wanted it shorter.`);
  }
  const share = segments.length ? segments.filter((seg) => seg.kind === "angle").length / segments.length : 0;
  const slack = kind === "house" ? 0.28 : 0.18;
  if (Math.abs(share - profile.angleShare) <= slack) {
    score += 22;
    lines.push("The talking and the wrestling are in the right proportion.");
  } else if (share < profile.angleShare) {
    score += 8;
    lines.push("Not enough talking for this room.");
  } else {
    score += 8;
    lines.push("Too much talking. They came for the matches.");
  }
  const people = peopleOf(s, main.workerIds);
  const winner = main.winnerId ? s.wrestlers[main.winnerId] : null;
  if (winner && people.length >= 2) {
    const lean = leanOf(winner, people);
    if (lean === profile.winner || (profile.winner === "face" && winner.alignment === "face") || (profile.winner === "heel" && winner.alignment === "heel")) {
      score += 28;
      lines.push(`${winner.ringName} went over. That is the winner this show wants.`);
    } else {
      score += 6;
      lines.push(`${winner.ringName} went over. This show wanted a different winner.`);
    }
  } else score += 14;
  const titled = matches.find((seg) => seg.titleId);
  if (titled?.titleId && s.titles[titled.titleId]) {
    const title = s.titles[titled.titleId]!;
    const changed = Boolean(titled.winnerId && title.holderId && titled.winnerId !== title.holderId);
    const weeks = title.weeksHeld ?? 0;
    if (profile.reign === "long" && !changed) {
      score += 22;
      lines.push("The title stayed. This show wants long reigns.");
    } else if (profile.reign === "long" && changed && weeks >= 20) {
      score += 16;
      lines.push("The reign was long enough to change.");
    } else if (profile.reign === "long" && changed) {
      score += 4;
      lines.push("They changed a title this show wanted kept.");
    } else if (profile.reign === "hot" && changed) {
      score += 22;
      lines.push("New champion. This show wants the title to move.");
    } else if (profile.reign === "hot" && !changed && weeks > 18) {
      score += 6;
      lines.push("The reign is long for a show that wants a new champion.");
    } else score += 14;
  } else score += 12;
  const women = matches.some((seg) => seg.division === "womens" || seg.division === "womens-tag");
  if (profile.women === "feature") {
    if (women) {
      score += 12;
      lines.push("The women were on the card.");
    } else lines.push("The women were missing. This room notices.");
  } else if (profile.women === "present" && women) score += 8;
  else score += 6;
  const clamped = clamp(score, 0, 100);
  return { score: clamped, tone: toneOf(clamped), lines, gate: gateOf(clamped), adjust: fitAdjust(clamped) };
}

function leanOf(winner: Wrestler, people: Wrestler[]): WinnerLean {
  const byPop = [...people].sort((a, b) => b.popularity - a.popularity);
  const byWork = [...people].sort((a, b) => workOf(b) - workOf(a));
  const young = [...people].sort((a, b) => a.age - b.age)[0];
  if (young?.id === winner.id && winner.age <= byPop[0]!.age - 6) return "young";
  if (byWork[0]?.id === winner.id && workOf(winner) >= (byPop[0] ? workOf(byPop[0]) : 0) + 4) return "worker";
  if (byPop[0]?.id === winner.id) return "star";
  if (byPop[byPop.length - 1]?.id === winner.id) return "underdog";
  if (winner.alignment === "face") return "face";
  if (winner.alignment === "heel") return "heel";
  return "star";
}

function toneOf(score: number) {
  if (score >= 74) return "This matches the product.";
  if (score >= 55) return "Close. A few things are off the product.";
  if (score >= 40) return "Mixed. Some of it is the product. Some of it isn't.";
  return "This is not the product.";
}

export function fitAdjust(score: number) {
  if (score >= 74) return 4;
  if (score >= 55) return 1;
  if (score >= 40) return 0;
  if (score >= 28) return -4;
  return -7;
}

function gateOf(score: number) {
  if (score >= 74) return 1.08;
  if (score >= 55) return 1.02;
  if (score >= 40) return 1;
  return 0.9;
}

function canOrder(s: GameSave, promoId: string, what: "product" | "habit" | "pencil") {
  const promo = s.promotions[promoId];
  if (!promo) return false;
  if (promoId === s.companyId && s.role === "owner") return true;
  if (promoId === s.companyId && s.role === "booker" && what === "habit") return true;
  if (s.role === "owner" && (promo.parentId === s.companyId || (promo.owned && promo.parentId === s.companyId))) return true;
  return false;
}

function note(s: GameSave, rng: () => number, headline: string, body: string) {
  const row: NewsItem = {
    id: uid("news", rng),
    week: s.week,
    year: s.year,
    headline,
    body,
    kind: "business",
    source: "The office",
    desk: "business",
  };
  s.news.unshift(row);
  s.news = s.news.slice(0, NEWS_CAP);
}

export function orderProduct(s: GameSave, promoId: string, id: ProductId, rng: () => number) {
  if (!canOrder(s, promoId, "product")) return false;
  const promo = s.promotions[promoId]!;
  if (promo.product === id) return false;
  const next = PRODUCTS[id];
  if (!next) return false;
  promo.product = id;
  promo.popularity = clamp(promo.popularity - 2, 1, 99);
  note(
    s,
    rng,
    `${promo.shortName} is selling a different show`,
    `${promo.ownerName} moved the product to ${next.label}. ${next.audience} The towns need a few cards before they trust it. Popularity dipped.`,
  );
  return true;
}

export function orderHabit(s: GameSave, promoId: string, habit: BookerHabit, rng: () => number) {
  if (!canOrder(s, promoId, "habit")) return false;
  const promo = s.promotions[promoId]!;
  if (promo.bookerHabit === habit) return false;
  const row = HABITS[habit];
  if (!row) return false;
  promo.bookerHabit = habit;
  const who = promo.bookerName || "The booker";
  const self = who === s.playerName;
  note(
    s,
    rng,
    self ? `Quick book will ${row.label.toLowerCase()}` : `${who} told to change the pencil`,
    self
      ? `You set your own lean: ${row.label}. ${row.does} A card you write by hand still beats the pencil.`
      : `${who} was told to change. ${row.label}. ${row.does} ${promo.ownerName} can still overwrite a card.`,
  );
  return true;
}

export function orderPencil(s: GameSave, promoId: string, mode: PencilMode, rng: () => number) {
  if (!canOrder(s, promoId, "pencil")) return false;
  const promo = s.promotions[promoId]!;
  if ((promo.pencil ?? "clash") === mode) return false;
  promo.pencil = mode;
  const who = promo.bookerName || "The booker";
  const line =
    mode === "owner"
      ? `${promo.ownerName} will overwrite ${who}. The card follows the product.`
      : mode === "booker"
        ? `${who} books it. The owner is staying out of the pencil.`
        : `${who} books it until the habit fights the office.`;
  note(s, rng, mode === "owner" ? "The owner took the pencil" : mode === "booker" ? "The booker has the pencil" : "The office will step in when it clashes", line);
  return true;
}

function pole(
  id: string,
  name: string,
  month: number,
  week: number,
  kind: PromotionTentpole["kind"],
  pay: number,
  pop: number,
  extra?: Partial<Pick<PromotionTentpole, "span" | "scoutsPresent">>,
): PromotionTentpole {
  return { id, name, month, week, kind, payMultiplier: pay, popMultiplier: pop, ...extra };
}

const CCW_NEXUS: (prefix: string) => PromotionTentpole[] = (prefix) => [
  pole(`${prefix}-anniversary`, "Anniversary Show", 2, 3, "supershow", 1.7, 1.45),
  pole(`${prefix}-catch-cup`, "Pure Catch Cup", 6, 1, "single-elim", 1.45, 1.35, { span: 2 }),
  pole(`${prefix}-glory`, "Glory By Honor", 10, 2, "supershow", 1.65, 1.4),
  pole(`${prefix}-final-battle`, "Final Battle", 12, 3, "supershow", 1.8, 1.55),
];

const HEARTLAND: (prefix: string) => PromotionTentpole[] = (prefix) => [
  pole(`${prefix}-memorial`, "Memorial Cup", 4, 3, "single-elim", 1.4, 1.3),
  pole(`${prefix}-fair`, "State Fair", 8, 4, "supershow", 1.55, 1.4),
  pole(`${prefix}-thanksgiving`, "Thanksgiving Cage Night", 11, 4, "cage-blowoff", 1.65, 1.5),
];

/** Each office has its own year. No shared tentpole calendar. */
export const PROMOTION_CALENDARS: Record<string, PromotionTentpole[]> = {
  wwa: [
    pole("wwa-rumble", "The Rumble", 1, 4, "gauntlet", 1.5, 1.4),
    pole("wwa-showcase", "Grand Showcase", 4, 1, "supershow", 1.85, 1.6),
    pole("wwa-summer", "Summer Spectacle", 8, 2, "supershow", 1.75, 1.5),
    pole("wwa-war-cage", "War Cage", 11, 3, "cage-blowoff", 1.8, 1.55),
  ],
  aaw: [
    pole("aaw-stampede", "Spring Stampede", 3, 3, "supershow", 1.7, 1.45),
    pole("aaw-bash", "Great American Bash", 7, 2, "supershow", 1.75, 1.5),
    pole("aaw-havoc", "Halloween Havoc", 10, 4, "cage-blowoff", 1.7, 1.5),
    pole("aaw-starlight", "Starlight Finale", 12, 4, "supershow", 1.8, 1.55),
  ],
  jsw: [
    pole("jsw-dome", "Dome Show", 1, 1, "supershow", 1.8, 1.55),
    pole("jsw-juniors", "Best of the Juniors", 5, 2, "single-elim", 1.45, 1.35),
    pole("jsw-climax", "The G-Climax", 8, 1, "round-robin", 1.5, 1.4, { span: 3 }),
    pole("jsw-king", "King of Pro-Wrestling", 11, 2, "supershow", 1.75, 1.5),
  ],
  lucha: [
    pole("lucha-ciber", "Torneo Cibernetico", 3, 2, "gauntlet", 1.45, 1.35),
    pole("lucha-fiesta", "Fiesta Grande", 6, 4, "supershow", 1.7, 1.5),
    pole("lucha-apuestas", "Aniversario Apuestas", 9, 3, "cage-blowoff", 1.65, 1.5),
  ],
  ccw: CCW_NEXUS("ccw"),
  nexus: CCW_NEXUS("nexus"),
  hwa: HEARTLAND("hwa"),
  iva: HEARTLAND("iva"),
  pacific: [
    pole("pacific-rain", "Rain City Supercard", 2, 2, "supershow", 1.6, 1.45, { scoutsPresent: true }),
    pole("pacific-battle", "Battle of the Pacific", 7, 3, "indie-showcase", 1.55, 1.5, { scoutsPresent: true }),
    pole("pacific-crown", "West Coast High-Spot Crown", 11, 1, "indie-showcase", 1.5, 1.45, { scoutsPresent: true }),
  ],
  frontier: [
    pole("frontier-stampede", "Lone Star Stampede", 4, 2, "gauntlet", 1.5, 1.4, { scoutsPresent: true }),
    pole("frontier-death", "Texas Deathmatch", 8, 3, "cage-blowoff", 1.55, 1.45, { scoutsPresent: true }),
    pole("frontier-barn", "Year-End Barnburner", 12, 2, "supershow", 1.6, 1.5, { scoutsPresent: true }),
  ],
  steel: [
    pole("steel-street", "Steel City Street Fight", 3, 4, "indie-showcase", 1.45, 1.4, { scoutsPresent: true }),
    pole("steel-iron", "Iron King", 6, 3, "single-elim", 1.5, 1.4, { scoutsPresent: true }),
    pole("steel-rust", "Rust Belt Supershow", 10, 3, "supershow", 1.55, 1.45, { scoutsPresent: true }),
  ],
  saloon: [
    pole("saloon-calavera", "Calavera", 5, 3, "indie-showcase", 1.45, 1.4, { scoutsPresent: true }),
    pole("saloon-gold", "Gold Rush", 9, 2, "single-elim", 1.5, 1.4, { scoutsPresent: true }),
    pole("saloon-finale", "SoCal Season Finale", 12, 1, "supershow", 1.55, 1.45, { scoutsPresent: true }),
  ],
};

export const INDIE_CIRCUIT = ["frontier", "steel", "pacific", "saloon"] as const;

export function monthWeek(day: number) {
  return Math.min(4, Math.max(1, Math.floor((Math.max(1, day) - 1) / 7) + 1));
}

export function tentpoleSpan(t: PromotionTentpole) {
  return Math.max(1, t.span ?? 1);
}

export function tentpoleNow(promoId: string, month: number, day: number): PromotionTentpole | null {
  const week = monthWeek(day);
  return (
    (PROMOTION_CALENDARS[promoId] ?? []).find((t) => t.month === month && week >= t.week && week < t.week + tentpoleSpan(t)) ??
    null
  );
}

export interface TentpoleWhen {
  promotionId: string;
  tentpole: PromotionTentpole;
  weeksOut: number;
}

export function upcomingFor(promoId: string, month: number, day: number, n = 2): TentpoleWhen[] {
  const week = monthWeek(day);
  const list = PROMOTION_CALENDARS[promoId] ?? [];
  const rows: TentpoleWhen[] = [];
  for (let add = 0; add < 12; add++) {
    const m = ((month - 1 + add) % 12) + 1;
    for (const t of list) {
      if (t.month !== m) continue;
      const end = t.week + tentpoleSpan(t) - 1;
      if (add === 0 && end < week) continue;
      rows.push({ promotionId: promoId, tentpole: t, weeksOut: Math.max(0, add * 4 + t.week - week) });
    }
  }
  rows.sort((a, b) => a.weeksOut - b.weeksOut || a.tentpole.week - b.tentpole.week);
  const seen = new Set<string>();
  const out: TentpoleWhen[] = [];
  for (const row of rows) {
    if (seen.has(row.tentpole.id)) continue;
    seen.add(row.tentpole.id);
    out.push(row);
    if (out.length >= n) break;
  }
  return out;
}

export function upcomingIndie(month: number, day: number, n = 2): TentpoleWhen[] {
  const rows = INDIE_CIRCUIT.flatMap((id) => upcomingFor(id, month, day, 4));
  rows.sort((a, b) => a.weeksOut - b.weeksOut || a.tentpole.name.localeCompare(b.tentpole.name));
  const seen = new Set<string>();
  const out: TentpoleWhen[] = [];
  for (const row of rows) {
    if (seen.has(row.tentpole.id)) continue;
    seen.add(row.tentpole.id);
    out.push(row);
    if (out.length >= n) break;
  }
  return out;
}
