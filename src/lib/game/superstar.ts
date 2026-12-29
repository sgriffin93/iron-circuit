import { COMPANY_OWNERS, daysInMonth, weekdayOf } from "./booking-data";
import { isDevelopmentalPromo, openHandshake, stampContract } from "./contracts";
import { tickPress } from "./press";
import { noteStoryNight, openPlayerProgram, playerStory, storyOpponentId, storyTonight, syncPlayerProgram, tickStories } from "./stories";
import { recordStarPair, starCrowdLine, tickLegacy } from "./legacy";
import { startMatch, matchRatingLabel } from "./combat";
import { FINISHERS, PROMOTION_DEFS, SIGNATURES } from "./data";
import { assignMissingPortraits } from "./portrait";
import { chance, clamp, freshSeed, irand, pick, uid } from "./rng";
import { activeLean, companyPencil, HABITS, INDIE_CIRCUIT, overwriteLine, pitchBar, pitchFit, productOf, productVerdict, starDate, tentpoleNow } from "./product";
import { ROLE_META, staffWithRole } from "./staff";
import { ensureRingDeck } from "./ring-cards";
import { ensureCollection, settleMatchPurse } from "./card-packs";
import { advanceNight, bookingChance, homeRest, nightLedger, openNight, quietRoad, settleShowNight, takeNightCard } from "./show-night";
import { archetypeOf } from "./key-talent";
import { buildLivePromo, buildStarCall } from "./star-call";
import { draftOdds, faceById, gymById, howIStarted, promoFull, startingShape } from "./star-create";
import { createBookerGame } from "./world";
import type {
  Alignment,
  FactionRole,
  GameSave,
  Gender,
  ContractPerk,
  InjuryPart,
  Promotion,
  StaffRole,
  StarBooking,
  StarFeudPhase,
  StarFile,
  StarFreedom,
  StarLife,
  StarLine,
  StarPaperAsk,
  StarRelation,
  StarStip,
  StarWork,
  CardSlot,
  StatKey,
  Style,
  Wrestler,
  PromotionTentpole,
  BackstageBeat,
  StarLeak,
  StarTournament,
} from "./types";
import type { StarBackgroundId } from "./star-create";

export interface StarDraft {
  name: string;
  ringName: string;
  hometown: string;
  gender: Gender;
  age: number;
  alignment: Alignment;
  style: Style;
  gimmick: string;
  finisher: string;
  signature: string;
  finisherMove: string;
  signatureMove: string;
  portraitId: string;
  heightIn: number;
  weightLb: number;
  backgroundId: StarBackgroundId;
  gymId: string;
  parentId: string | null;
  askDraft: boolean;
}

export interface StarMorningChoice {
  id: string;
  label: string;
  blurb: string;
}

export interface PitchGate {
  state: "no-company" | "locked" | "wait" | "empty" | "open";
  reason: string;
  bar: number;
  promo: Promotion | null;
  pool: Wrestler[];
}

const LEEWAY = {
  iva: 92,
  saloon: 84,
  frontier: 74,
  pacific: 70,
  steel: 64,
  hwa: 58,
  lucha: 68,
  ccw: 36,
  nexus: 30,
  aaw: 22,
  wwa: 12,
  jsw: 72
};

const LOOK = {
  powerhouse: "powerhouse",
  technician: "technician",
  highflyer: "highflyer",
  brawler: "brawler",
  allrounder: "striker"
};

export const LINE_LABEL = {
  fire: "Say your name",
  heat: "Get heat",
  quiet: "Don't talk",
  shoot: "Say it straight",
  comedy: "Make them laugh"
};

export const WORK_LABEL = {
  "as-told": "Their way",
  shine: "Add a little",
  steal: "Take the finish",
  sandbag: "Sandbag it",
  refuse: "I won't"
};

export const ASK_LABEL = {
  "go-over": "Going over",
  "do-the-job": "Doing the job",
  draw: "Broadway",
  talk: "You're on the mic"
};

export const SLOT_LABEL: Record<CardSlot, string> = {
  "curtain-jerker": "Curtain jerker",
  midcard: "Midcard",
  "popcorn-slot": "Popcorn slot",
  "semi-main": "Semi-main",
  "main-event": "Main event",
};

export const STIP_LABEL: Record<StarStip, string> = {
  standard: "One fall",
  "no-dq": "No disqualification",
  cage: "Steel cage",
  submission: "Submission",
  "iron-man": "Iron man",
  "loser-leaves-town": "Loser leaves town",
};

export function emptyStar(): StarFile {
  return {
    trust: 58,
    schoolDays: 0,
    indieDates: 0,
    workedToday: false,
    trainedToday: false,
    morningSpent: false,
    askedMonth: 0,
    booking: null,
    calls: [],
    last: null,
    gear: "Plain black trunks",
    gearOrder: null,
    lastClassWeek: 0,
    paper: null,
    debrief: null,
    feud: null,
    relations: {},
    faction: null,
    factionOffer: null,
    beat: null,
    tournament: null,
    leakQuiet: 0,
    leakBoost: 0,
    lastQuality: 0,
    opening: null,
  };
}

export function starOf(s: GameSave): StarFile {
  if (!s.star) s.star = emptyStar();
  const star = s.star;
  if (star.morningSpent == null) star.morningSpent = false;
  if (!star.gear) star.gear = "Plain black trunks";
  if (star.gearOrder === undefined) star.gearOrder = null;
  if (star.lastClassWeek == null) star.lastClassWeek = 0;
  if (star.paper === undefined) star.paper = null;
  if (star.debrief === undefined) star.debrief = null;
  if (star.feud === undefined) star.feud = null;
  if (star.credits == null) star.credits = 40;
  if (star.karma == null) star.karma = 0;
  if (!star.relations) star.relations = {};
  if (star.faction === undefined) star.faction = null;
  if (star.factionOffer === undefined) star.factionOffer = null;
  if (star.nextDeal === undefined) star.nextDeal = null;
  if (star.beat === undefined) star.beat = null;
  if (star.tournament === undefined) star.tournament = null;
  if (star.leakQuiet == null) star.leakQuiet = 0;
  if (star.leakBoost == null) star.leakBoost = 0;
  if (star.lastQuality == null) star.lastQuality = 0;
  if (star.roadQuiet == null) star.roadQuiet = 0;
  if (star.night === undefined) star.night = null;
  if (star.opening === undefined) star.opening = null;
  return star;
}

export function youOf(s: GameSave): Wrestler | null {
  return s.wrestlers[s.playerId] ?? null;
}

export function homePromo(s: GameSave): Promotion | null {
  const id = youOf(s)?.contract.promotionId;
  if (id && s.promotions[id]) return s.promotions[id];
  return s.promotions.iva ?? null;
}

export function leewayOf(promoId: string) {
  return LEEWAY[promoId as keyof typeof LEEWAY] ?? 40;
}

export function freedomOf(s: GameSave, promoId?: string): StarFreedom {
  const you = youOf(s);
  const id = promoId || you?.contract.promotionId || s.companyId;
  const promo = s.promotions[id];
  if (!you || !promo) return "open";
  if (promo.size === "school" || promo.size === "indie") return "open";
  const homeId = you.contract.promotionId || s.companyId;
  if (s.phase === "school" && (!promoId || id === homeId)) return "open";
  if (you.contract.perks.includes("creative") && you.contract.promotionId === promo.id) return "open";
  let pull = leewayOf(promo.id) + Math.max(0, you.popularity - 40);
  const housed = Boolean(starOf(s).faction) && (!promoId || id === homeId);
  if (housed) pull += 8;
  let room: StarFreedom = pull >= 108 ? "open" : pull >= 70 ? "leeway" : "script";
  const pencil = promo.pencil ?? "clash";
  if (pencil === "owner") room = room === "open" ? "leeway" : "script";else
  if (pencil === "booker" && room === "script") room = "leeway";
  const sold = productOf(promo).id;
  if ((sold === "comedy" || sold === "viral") && promo.size !== "global" && room === "script") room = "leeway";
  return room;
}

export function freedomLine(s: GameSave, promoId?: string) {
  const room = freedomOf(s, promoId);
  const promo = s.promotions[promoId || youOf(s)?.contract.promotionId || ""] ?? homePromo(s);
  const name = promo?.shortName ?? "The office";
  if (room === "open") return `${name} lets the veteran call it in the ring. The finish stays on the card.`;
  if (room === "leeway") return `${name} rehearses the match and leaves one spot to the veteran.`;
  return `${name} rehearses the match. You perform what they called.`;
}

export function lifeOf(s: GameSave): StarLife {
  if (s.phase === "school") return "school";
  const you = youOf(s);
  const promo = you?.contract.promotionId ? s.promotions[you.contract.promotionId] : null;
  const written = you?.contract.kind === "written" || you?.contract.kind === "ironclad";
  const tied = Boolean(you?.contract.exclusive || written);
  if (!promo || !tied) return "indie";
  if ((promo.size === "national" || promo.size === "global") && !isDevelopmentalPromo(promo)) return "main";
  if (isDevelopmentalPromo(promo) || promo.size === "regional" || promo.size === "school") return "developmental";
  return "indie";
}

export function lifeLabel(life: StarLife) {
  if (life === "school") return "School";
  if (life === "developmental") return "Developmental";
  if (life === "main") return "Main roster";
  return "The independents";
}

export function classDue(s: GameSave) {
  const life = lifeOf(s);
  const star = starOf(s);
  if (life === "school") return star.lastClassWeek < s.week;
  if (life === "developmental") return s.week - star.lastClassWeek >= 2;
  return false;
}

function rngFor(s: GameSave, salt = 0) {
  let a = s.seed + s.year * 131 + s.month * 17 + s.day * 997 + salt * 13 >>> 0;
  return () => {
    a |= 0;
    a = a + 0x6d2b79f5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function note(s: GameSave, title: string, body: string) {
  const star = starOf(s);
  star.last = { title, body };
  s.news.unshift({
    id: uid("star", rngFor(s, 3)),
    week: s.week,
    year: s.year,
    headline: title,
    body,
    kind: "player",
    source: "The road",
    desk: "life"
  });
  s.news = s.news.slice(0, 40);
}

function bumpStat(w: Wrestler, key: StatKey, n: number) {
  w.stats[key] = clamp(Math.round(w.stats[key] + n), 8, 96);
}

function opponents(s: GameSave, promo: Promotion, you: Wrestler) {
  return promo.rosterIds.
  map((id) => s.wrestlers[id]).
  filter((w) => Boolean(w) && w.id !== you.id && !w.dead && !w.retired && !w.prospect).
  filter((w) => promo.intergender || w.gender === you.gender);
}

function relationOf(star: StarFile, id: string): StarRelation {
  if (!star.relations) star.relations = {};
  if (!star.relations[id]) star.relations[id] = { bond: 0, chemistry: 0, matches: 0 };
  return star.relations[id]!;
}

function isCatch(w: Wrestler) {
  return (w.background || "").toLowerCase().includes("catch");
}

function rollChemistry(rng: () => number, you: Wrestler, opp: Wrestler) {
  const styles = new Set([you.style, opp.style]);
  const complement =
    (styles.has("highflyer") && styles.has("powerhouse")) ||
    (styles.has("technician") && (styles.has("brawler") || isCatch(you) || isCatch(opp))) ||
    (isCatch(you) && (opp.style === "technician" || opp.style === "brawler" || isCatch(opp)));
  const base = irand(rng, -8, 6);
  const bump = complement ? irand(rng, 2, 6) : 0;
  return clamp(base + bump, -8, 10);
}

function factionRole(you: Wrestler, leader: Wrestler): FactionRole {
  if (you.experience + 6 <= leader.experience || you.popularity + 18 <= leader.popularity) return "young-boy";
  if (you.style === "powerhouse" || you.style === "brawler") return "enforcer";
  if (Math.abs(you.popularity - leader.popularity) <= 10) return "co-leader";
  return "enforcer";
}

function factionRival(s: GameSave, promo: Promotion, you: Wrestler): Wrestler | null {
  const faction = starOf(s).faction;
  if (!faction || (faction.role !== "young-boy" && faction.role !== "enforcer")) return null;
  const life = lifeOf(s);
  if (life !== "developmental" && life !== "main") return null;
  const leader = s.wrestlers[faction.leaderId];
  if (!leader || leader.dead || leader.retired) return null;
  const want: Alignment | null = leader.alignment === "heel" ? "face" : leader.alignment === "face" ? "heel" : null;
  const pool = opponents(s, promo, you).filter((w) => w.id !== leader.id && (w.injuredWeeks ?? 0) <= 0);
  const sided = want ? pool.filter((w) => w.alignment === want) : pool.filter((w) => w.alignment !== leader.alignment);
  if (!sided.length) return null;
  return sided.slice().sort((a, b) => b.popularity - a.popularity)[0] ?? null;
}

const FACTION_NAMES: Record<Alignment, string[]> = {
  heel: ["The Lot", "After Hours", "The Back Door"],
  face: ["The Room", "First Call", "Open Gym"],
  tweener: ["Neither Side", "The Hall"],
};

function roleWord(role: FactionRole) {
  if (role === "young-boy") return "Young boy";
  if (role === "co-leader") return "Co-leader";
  if (role === "leader") return "Leader";
  return "Enforcer";
}

function maybeFactionOffer(s: GameSave, rng: () => number) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you) return;
  if (star.factionOffer) {
    star.factionOffer.daysLeft -= 1;
    if (star.factionOffer.daysLeft <= 0) star.factionOffer = null;
  }
  const life = lifeOf(s);
  if (life !== "developmental" && life !== "main") return;
  if (star.faction || star.factionOffer) return;
  const promo = you.contract.promotionId ? s.promotions[you.contract.promotionId] : null;
  if (!promo) return;
  const top = opponents(s, promo, you)
    .slice()
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, 5);
  const fit = top.filter((w) => (star.relations?.[w.id]?.bond ?? 0) >= 15 || w.alignment === you.alignment);
  if (!fit.length || rng() >= 0.06) return;
  const leader = fit.slice().sort((a, b) => (star.relations?.[b.id]?.bond ?? 0) - (star.relations?.[a.id]?.bond ?? 0))[0];
  if (!leader) return;
  const role = factionRole(you, leader);
  const name = pick(rng, FACTION_NAMES[leader.alignment]);
  star.factionOffer = {
    id: uid("fac", rng),
    leaderId: leader.id,
    name,
    role,
    daysLeft: 4,
    blurb: `${leader.ringName} is putting ${name} together. ${roleWord(role)}.`,
  };
  note(s, "A faction called", `${leader.ringName}. ${name}. ${roleWord(role)}. Four days.`);
}

function beltInRing(s: GameSave, promoId: string, a: string, b?: string | null) {
  return Object.values(s.titles ?? {}).find((t) => t.promotionId === promoId && (t.holderId === a || (b && t.holderId === b))) ?? null;
}

function ensureCup(s: GameSave, promo: Promotion, you: Wrestler, pole: PromotionTentpole): StarTournament | null {
  if (pole.kind !== "round-robin" && pole.kind !== "single-elim") return null;
  const star = starOf(s);
  const live = star.tournament;
  if (live && live.id === pole.id && live.promotionId === promo.id && !live.eliminated) return live;
  if (live && live.id === pole.id && live.eliminated) return live;
  const roster = opponents(s, promo, you).filter((w) => (w.injuredWeeks ?? 0) === 0);
  const ranked = [...roster, you].sort((a, b) => b.popularity - a.popularity);
  const top = ranked.slice(0, 12);
  const inField = top.some((w) => w.id === you.id) || star.trust >= 62;
  const others = ranked.filter((w) => w.id !== you.id);
  const field = inField ? [you.id, ...others.slice(0, 11).map((w) => w.id)] : top.map((w) => w.id);
  const cup: StarTournament = {
    id: pole.id,
    promotionId: promo.id,
    name: pole.name,
    kind: pole.kind,
    month: pole.month,
    week: pole.week,
    span: pole.span ?? 1,
    field,
    round: 0,
    eliminated: false,
  };
  star.tournament = cup;
  return cup;
}

function bracketOpp(s: GameSave, cup: StarTournament, you: Wrestler) {
  const others = cup.field.filter((id) => id !== you.id && s.wrestlers[id] && !(s.wrestlers[id]?.dead || s.wrestlers[id]?.retired));
  if (!others.length) return null;
  const opp = s.wrestlers[others[cup.round % others.length]!] ?? null;
  cup.round += 1;
  return opp;
}

function stampTentpole(s: GameSave, promo: Promotion, you: Wrestler, date: ReturnType<typeof starDate>, locked: boolean): PromotionTentpole | null {
  const pole = tentpoleNow(promo.id, s.month, s.day);
  if (!pole) return null;
  const leaving = date.stipulation === "loser-leaves-town";
  date.showKind = "event";
  let line = `${pole.name}. `;
  const big = pole.kind === "cage-blowoff" || pole.kind === "supershow";
  if (big && !leaving && !locked) {
    const feud = starOf(s).feud;
    const rival = feud ? s.wrestlers[feud.opponentId] : null;
    if (rival && !rival.dead && !rival.retired && rival.id !== you.id) {
      date.opponent = rival;
      if (date.ask === "talk") date.ask = "go-over";
      if (feud && feud.phase === "blowoff") {
        date.blowoff = true;
        date.minutes = Math.max(15, date.minutes + 4);
        line += `Blowoff. ${rival.ringName}. `;
      } else line += `${rival.ringName} is on the big show. `;
    }
    if (pole.kind === "cage-blowoff") date.stipulation = "cage";
    const belt = beltInRing(s, promo.id, you.id, date.opponent?.id);
    if (belt) {
      date.cardSlot = "main-event";
      date.minutes = Math.max(15, date.minutes);
      line += `${belt.name} is in the ring. `;
    } else if (date.blowoff) date.cardSlot = "main-event";
    if (date.ask === "talk") date.ask = "go-over";
  }
  if (pole.kind === "gauntlet" && !leaving) {
    if (date.ask === "talk") date.ask = "go-over";
    date.minutes = Math.max(14, date.minutes);
    if (date.cardSlot === "curtain-jerker") date.cardSlot = "midcard";
    line += "Gauntlet. Three stages. You stay in. ";
  }
  if ((pole.kind === "round-robin" || pole.kind === "single-elim") && !leaving && !locked) {
    const cup = ensureCup(s, promo, you, pole);
    if (cup && cup.field.includes(you.id) && !cup.eliminated) {
      const opp = bracketOpp(s, cup, you);
      if (opp) {
        date.opponent = opp;
        if (date.ask === "talk") date.ask = "go-over";
        date.minutes = Math.max(12, date.minutes);
        line += pole.kind === "round-robin" ? `Block match. ${opp.ringName}. ` : `Bracket. ${opp.ringName}. Lose and you're out. `;
      }
    } else if (cup?.eliminated) line += "You're out of the bracket. Undercard. ";
    else line += "You're not in the field. Undercard. ";
  }
  if (pole.kind === "indie-showcase" && !leaving) {
    if (date.ask === "talk") date.ask = "go-over";
    date.minutes = Math.max(12, date.minutes);
    line += "Showcase. Scouts are in the building. ";
  }
  date.note = `${line}${date.note}`;
  return pole;
}

function makeBooking(s: GameSave, promo: Promotion, you: Wrestler, rng: () => number, assigned: boolean, forced?: Wrestler | null): StarBooking {
  const school = s.phase === "school";
  let pool = opponents(s, promo, you);
  if (!forced && school && pool.length > 6) {
    const near = pool.filter((w) => Math.abs(w.popularity - you.popularity) <= 18);
    pool =
    near.length >= 4 ?
    near :
    pool.
    slice().
    sort((a, b) => Math.abs(a.popularity - you.popularity) - Math.abs(b.popularity - you.popularity)).
    slice(0, 8);
  }
  const rival = forced ? null : factionRival(s, promo, you);
  const star = starOf(s);
  if (!forced && star.feud) {
    const program = s.wrestlers[star.feud.opponentId];
    if (program && !program.dead && !program.retired && program.id !== you.id && !pool.some((row) => row.id === program.id)) {
      pool = [program, ...pool];
    }
  }
  const leaving = (you.contract.monthsRemaining ?? 0) === 1 && Boolean(star.nextDeal && star.nextDeal.promotionId !== promo.id);
  const date = starDate(promo, you, forced ? [forced] : pool, rng, school, forced, star.feud, rival, pool, leaving);
  const pole = stampTentpole(s, promo, you, date, Boolean(forced));
  const names =
  school ? (weekdayOf(s.year, s.month, s.day) === 6 ? ["Saturday class", "Open mat"] : ["Open mat", "Class"]) : date.showKind === "event" ? [`${promo.shortName} — the big building`, promo.shortName] : ["House show", promo.shortName];
  const booker = promo.bookerName || "The booker";
  const booked = forced ?
  `You pitched ${forced.ringName}. ${booker} took the name. The finish is still theirs. ${date.note}` :
  date.note;
  const story = school ? null : playerStory(s);
  const storyOpp = story ? storyOpponentId(s, story) : null;
  const tonight = story ? storyTonight(s) : "";
  const note = tonight && storyOpp && date.opponent?.id !== storyOpp ? `${tonight} ${booked}` : booked;
  let payday = school ? irand(rng, 0, 25) : Math.round((40 + promo.prestige * 1.6 + you.popularity * 2) * (assigned ? 1 : 0.7)) + (date.blowoff ? date.heat : 0);
  if (!school && date.cardSlot === "main-event") payday = Math.round(payday * 1.4);
  if (pole && !school) payday = Math.round(payday * pole.payMultiplier);
  return {
    id: uid("book", rng),
    promotionId: promo.id,
    showName: pole?.name ?? pick(rng, names),
    opponentId: date.opponent?.id ?? null,
    kind: school && !pole ? "spar" : date.ask === "talk" ? "promo" : "match",
    ask: date.ask,
    wanted: date.wanted,
    payday,
    minutes: date.minutes,
    note,
    showKind: date.showKind,
    assigned,
    factionJob: Boolean(date.factionJob),
    cardSlot: date.cardSlot,
    stipulation: date.stipulation,
    blowoff: date.blowoff,
    tentpoleId: pole?.id,
    tentpoleName: pole?.name,
    tentpoleKind: pole?.kind,
    payMultiplier: pole?.payMultiplier,
    popMultiplier: pole?.popMultiplier,
    scouts: Boolean(pole?.scoutsPresent),
  };
}

function ensureCalls(s: GameSave, rng: () => number) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you) return;
  star.calls = star.calls.filter((c) => c.daysLeft > 0);
  if (star.calls.length >= 2) return;
  const home = you.contract.promotionId;
  const pool = Object.values(s.promotions).filter((p) => {
    if (p.id === home && you.contract.exclusive) return false;
    if (p.size === "school") return false;
    if (s.phase === "school" && star.schoolDays < 6) return false;
    if (s.phase === "school" && p.size !== "indie") return false;
    const bar =
    p.size === "indie" ?
    8 :
    p.size === "regional" ?
    24 :
    p.id === "jsw" ?
    46 - Math.max(0, you.stats.charisma - 50) * 0.35 :
    p.size === "national" ?
    42 :
    62;
    return you.popularity >= bar;
  });
  if (!pool.length) return;
  const hot = (star.leakBoost ?? 0) > 0;
  if (!chance(rng, hot ? 0.6875 : 0.55)) return;
  const promo = pick(rng, pool);
  const creative =
  promo.size === "indie" ?
  chance(rng, 0.55) :
  promo.id === "jsw" ?
  you.popularity >= 52 || you.stats.charisma >= 64 :
  promo.id === "lucha" ?
  you.popularity >= 38 :
  promo.id === "wwa" || promo.id === "aaw" ?
  you.popularity >= 86 :
  you.popularity >= 70;
  const perks: ContractPerk[] = [];
  if (creative) perks.push("creative");
  if (promo.size === "global" && chance(rng, 0.4)) perks.push("travel");
  const monthly = Math.round((180 + you.popularity * 18) * promo.payScale);
  const booker = promo.bookerName || promo.ownerName;
  star.calls.unshift({
    id: uid("call", rng),
    promotionId: promo.id,
    kind: promo.size === "indie" ? "handshake" : promo.size === "regional" ? "exclusive-handshake" : "written",
    monthly,
    perks,
    daysLeft: 5,
    blurb: `${booker} at ${promo.shortName} called. ${companyPencil(promo)} ${
    perks.includes("creative") ? "They're offering a pencil with the paper." : freedomLine({ ...s, companyId: promo.id }, promo.id)}`

  });
}

function ensureBooking(s: GameSave, rng: () => number) {
  const star = starOf(s);
  const you = youOf(s);
  const days = you?.injuredWeeks ?? 0;
  if (!you || star.booking || star.workedToday || days > 6) return;
  if (s.phase === "school" && s.day % 2 === 1 && star.schoolDays < 8) return;
  const exclusiveHome = you.contract.promotionId && you.contract.exclusive ? you.contract.promotionId : "";
  let promo = exclusiveHome ?
  s.promotions[exclusiveHome] :
  s.phase === "school" ?
  s.promotions[s.companyId] :
  null;
  if (!exclusiveHome && s.phase !== "school") {
    if (!chance(rng, bookingChance(s, star.roadQuiet ?? 0))) return;
    const eligible = you.popularity >= 18 || star.indieDates >= 3;
    const hot = eligible ?
    INDIE_CIRCUIT.map((id) => s.promotions[id]).filter((p): p is Promotion => Boolean(p && tentpoleNow(p.id, s.month, s.day))) :
    [];
    promo = hot.length && chance(rng, 0.8) ? pick(rng, hot) : pick(rng, INDIE_CIRCUIT.map((id) => s.promotions[id]).filter((p): p is Promotion => Boolean(p)));
  }
  if (!promo) return;
  if (exclusiveHome && !chance(rng, promo.size === "global" ? 0.72 : 0.6)) return;
  const writtenIn = Boolean(exclusiveHome) || s.phase === "school";
  const booking = makeBooking(s, promo, you, rng, writtenIn);
  if (days > 0) {
    const big = booking.showKind === "tv" || booking.showKind === "event" || booking.blowoff;
    if (!big) return;
  }
  star.booking = booking;
}

function clearRosters(s: GameSave, wrestlerId: string) {
  for (const promo of Object.values(s.promotions)) {
    promo.rosterIds = promo.rosterIds.filter((id) => id !== wrestlerId);
  }
}

function seat(s: GameSave, you: Wrestler, promoId: string) {
  const promo = s.promotions[promoId];
  clearRosters(s, you.id);
  if (promo && !promo.rosterIds.includes(you.id)) promo.rosterIds.push(you.id);
  s.companyId = promo?.id ?? promoId;
}

export function createSuperstarGame(draft: StarDraft, seed = freshSeed()): GameSave {
  const s = createBookerGame({ playerName: "The Office", role: "booker", companyId: "frontier" }, seed);
  for (const id of Object.keys(s.promotions)) {
    const owner = COMPANY_OWNERS[id];
    if (!owner) continue;
    s.promotions[id].ownerName = owner.ownerName;
    s.promotions[id].bookerName = owner.bookerName;
  }
  const rng = rngFor(s, 9);
  const style = draft.style;
  const shape = startingShape(style, draft.backgroundId);
  const face = faceById(draft.portraitId);
  const gym = gymById(draft.gymId);
  const name = draft.name.trim() || "Marcus Hale";
  const ring = draft.ringName.trim() || "The Iron Kid";
  const you = {
    id: "you-star",
    name,
    ringName: ring,
    hometown: draft.hometown.trim() || gym.city,
    gimmick: draft.gimmick.trim() || "No gimmick yet.",
    alignment: draft.alignment,
    style,
    lookId: face.gender === draft.gender ? face.lookId : LOOK[style],
    hue: irand(rng, -18, 18),
    gender: draft.gender,
    tagPartnerId: null,
    portraitId: face.gender === draft.gender ? face.id : faceById(draft.gender === "woman" ? "you-w-01" : "you-m-01").id,
    stats: shape.stats,
    popularity: shape.popularity,
    momentum: 18,
    morale: 72,
    condition: 100,
    age: clamp(draft.age, 18, 40),
    experience: shape.experience,
    background: shape.label,
    heightIn: clamp(draft.heightIn, 60, 84),
    weightLb: clamp(draft.weightLb, 110, 420),
    finisher: draft.finisher.trim() || "The Finish",
    signature: draft.signature.trim() || "The Setup",
    finisherMove: draft.finisherMove.trim() || "Powerbomb",
    signatureMove: draft.signatureMove.trim() || "Dropkick",
    catchphrase: null,
    contract: openHandshake(shape.popularity, 1),
    injuredWeeks: 0,
    injury: null,
    injuryLog: [],
    ringRust: 0,
    idleDays: 0,
    retired: false,
    isPlayer: true,
    wins: shape.wins,
    losses: shape.losses,
    draws: 0,
    prospect: false,
    gymId: gym.id,
    parentWorkerId: draft.parentId || undefined,
  } as Wrestler;
  s.star = emptyStar();
  ensureCollection(you, s.star, true);
  you.cardArchetype = archetypeOf(you);
  ensureRingDeck(you);
  s.wrestlers[you.id] = you;
  s.mode = "superstar";
  s.screen = "star";
  s.playerId = you.id;
  s.playerName = ring;
  s.money = shape.money;
  s.schoolProgress = 0;
  s.schoolGraduated = false;
  s.role = "booker";
  s.phase = "school";
  const parent = draft.parentId ? s.wrestlers[draft.parentId] : null;
  let drafted = false;
  if (draft.askDraft && draft.backgroundId === "second-gen" && parent?.contract.promotionId && s.promotions[parent.contract.promotionId]) {
    const promoId = parent.contract.promotionId;
    if (rng() < draftOdds(parent.popularity)) {
      const written = parent.popularity >= 62;
      seat(s, you, promoId);
      const promo = s.promotions[promoId];
      you.contract = stampContract({
        promotionId: promo.id,
        kind: written ? "written" : "handshake",
        appearanceFee: written ? 0 : Math.round(80 + you.popularity * 3),
        monthlySalary: written ? Math.round((220 + you.popularity * 14) * promo.payScale) : 0,
        merchCut: promo.size === "global" ? 8 : 4,
        perks: [],
        monthsRemaining: written ? 6 : 0,
        startWeek: s.week
      });
      if (!written) you.contract.exclusive = false;
      s.phase = written ? "contracted" : "indie";
      s.schoolGraduated = true;
      s.schoolProgress = 100;
      starOf(s).schoolDays = 8;
      you.popularity = clamp(you.popularity + 4, 1, 99);
      drafted = true;
      note(
        s,
        `${promo.shortName} knew the name`,
        `${parent.ringName} made the call. ${written ? `${promoFull(promo.id)} put you on paper.` : `${promo.shortName} will use you. You can still work other towns.`}`
      );
    }
  }
  if (!drafted) {
    seat(s, you, gym.promoId);
    you.contract = openHandshake(you.popularity, 1);
    s.phase = "school";
    const passed = draft.askDraft && draft.backgroundId === "second-gen";
    note(
      s,
      passed ? "They let it ring" : gym.name,
      passed ?
      `${parent ? parent.ringName : "The family"} made the call. The office passed. ${gym.name} still has a mat.` :
      `${ring}. ${shape.label}. ${gym.blurb}`
    );
  }
  assignMissingPortraits(s.wrestlers);
  if (you.portraitId) you.portraitId = you.portraitId;
  starOf(s).opening = howIStarted({
    backgroundId: draft.backgroundId,
    ringName: ring,
    realName: name,
    hometown: you.hometown,
    gymName: gym.name,
    gymCity: gym.city,
    parentRingName: parent?.ringName ?? null,
  });
  tickStories(s, rngFor(s, 11));
  syncPlayerProgram(s);
  ensureBooking(s, rngFor(s, 4));
  return s;
}

export function starCloseOpening(s: GameSave) {
  const star = starOf(s);
  star.opening = null;
}

export function starTrain(s: GameSave, id: string) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you) return "Nobody home.";
  if (s.dayPhase === "pm" || star.morningSpent) return "The morning's gone.";
  if ((you.injuredWeeks ?? 0) > 0) return "You're hurt. Sit.";
  const drill = ({
    power: ["power", "toughness"],
    technical: ["technical", "psychology"],
    aerial: ["aerial", "stamina"],
    promo: ["charisma", "psychology"],
    roadwork: ["stamina", "toughness"],
    psych: ["psychology", "charisma"],
  } as Record<string, [StatKey, StatKey]>)[id];
  if (!drill) return "That room is locked.";
  const room = freedomOf(s);
  const gain = s.phase === "school" ? 2 : room === "script" ? 1 : 2;
  bumpStat(you, drill[0], gain);
  if (chance(rngFor(s, 6), 0.45)) bumpStat(you, drill[1], 1);
  you.condition = clamp(you.condition - (id === "aerial" ? 8 : 5), 12, 100);
  you.experience += 1;
  star.trainedToday = true;
  star.morningSpent = true;
  s.dayPhase = "pm";
  if (s.phase === "school") star.schoolDays += 1;
  s.schoolProgress = clamp(s.schoolProgress + (s.phase === "school" ? 8 : 2), 0, 100);
  if (id === "aerial" && you.condition < 30 && chance(rngFor(s, 8), 0.25)) {
    you.injuredWeeks = 4;
    you.hurtPart = "knee";
    note(s, "The rotation was late", "You came down wrong. The knee. A few days out of the ring.");
    return "You got hurt.";
  }
  const before = s.phase;
  maybeGraduate(s);
  if (s.phase === before) {
    note(s, "You trained", `Worked ${drill[0]}.`);
  }
  return "Trained.";
}

export function starPassBooking(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  const booking = star.booking;
  if (!you || !booking) return;
  if (booking.assigned) {
    star.trust = clamp(star.trust - 16, 0, 100);
    you.morale = clamp(you.morale - 8, 8, 100);
    note(s, "You no-showed", `${s.promotions[booking.promotionId]?.shortName ?? "The office"} had you down. You didn't come.`);
    if (star.trust < 22 && you.contract.exclusive) releaseToRoad(s, "They cut you for the no-show.");
  } else {
    note(s, "You passed", "A date you weren't signed to. They'll call someone else.");
  }
  star.booking = null;
  star.night = null;
  star.workedToday = true;
}

export function starSitOut(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you || !star.booking) return "Nothing tonight.";
  you.condition = clamp(you.condition + 14, 12, 100);
  you.morale = clamp(you.morale + 4, 8, 100);
  star.booking = null;
  star.beat = null;
  star.night = null;
  star.workedToday = true;
  note(s, "Doctor's note", "You sat. The office has the note. Ice and quiet.");
  return "Sat.";
}

export function starTape(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  const booking = star.booking;
  const days = you?.injuredWeeks ?? 0;
  if (!you || !booking) return "Nothing tonight.";
  if (days <= 0 || days > 6) return "You're not taping that.";
  if (booking.kind === "promo" || booking.ask === "talk") return "This is a promo.";
  if (s.dayPhase !== "pm" && !star.morningSpent) return "The match is tonight. Finish the morning.";
  if (!booking.opponentId || !s.wrestlers[booking.opponentId]) return "Nobody across the ring.";
  booking.taped = true;
  if (!booking.assigned) booking.accepted = true;
  return starRing(s);
}

function dropFrom(s: GameSave, promoId: string, wrestlerId: string) {
  const promo = s.promotions[promoId];
  if (!promo) return;
  promo.rosterIds = promo.rosterIds.filter((id) => id !== wrestlerId);
}

function joinNext(s: GameSave, you: Wrestler) {
  const star = starOf(s);
  const deal = star.nextDeal;
  if (!deal) return false;
  const promo = s.promotions[deal.promotionId];
  star.nextDeal = null;
  if (!promo) return false;
  const old = you.contract.promotionId;
  if (old && old !== promo.id) dropFrom(s, old, you.id);
  if (s.companyId && s.companyId !== promo.id) dropFrom(s, s.companyId, you.id);
  if (!promo.rosterIds.includes(you.id)) promo.rosterIds.push(you.id);
  const exclusive = deal.kind !== "handshake";
  const kind =
  deal.kind === "ironclad" ? "ironclad" : deal.kind === "written" ? "written" : deal.kind === "exclusive-handshake" ? "exclusive-handshake" : "handshake";
  const salary = kind === "written" || kind === "ironclad";
  you.contract = stampContract({
    promotionId: promo.id,
    kind,
    appearanceFee: salary ? 0 : Math.round(deal.monthly / 3),
    monthlySalary: salary ? deal.monthly : 0,
    merchCut: promo.size === "global" ? 8 : 4,
    perks: deal.perks,
    monthsRemaining: kind === "ironclad" ? 12 : salary ? 6 : 0,
    startWeek: s.week,
  });
  if (!exclusive) you.contract.exclusive = false;
  s.phase = exclusive ? "contracted" : "indie";
  s.companyId = promo.id;
  star.trust = 62;
  star.faction = null;
  star.factionOffer = null;
  note(s, `${promo.shortName} starts today`, "The other paper is done. You work here now.");
  return true;
}

function releaseToRoad(s: GameSave, why: string) {
  const you = youOf(s);
  if (!you) return;
  const old = you.contract.promotionId;
  if (old) dropFrom(s, old, you.id);
  you.contract = openHandshake(you.popularity, s.week);
  s.phase = "indie";
  s.companyId = "frontier";
  const star = starOf(s);
  star.faction = null;
  star.factionOffer = null;
  note(s, "You're back on the road", why);
}

export function starWork(s: GameSave, work: StarWork, line: StarLine | null) {
  const star = starOf(s);
  const you = youOf(s);
  const booking = star.booking;
  if (!you || !booking) return "Nothing tonight.";
  const promo = s.promotions[booking.promotionId];
  if (!promo) return "That office is gone.";
  const room = freedomOf(s, promo.id);
  if (room === "script" && work !== "as-told" && work !== "refuse") return "They didn't ask.";
  if (room === "leeway" && (work === "steal" || work === "sandbag")) return "You don't get a new finish.";
  if (work === "refuse") {
    star.trust = clamp(star.trust - (booking.assigned ? 18 : 6), 0, 100);
    you.morale = clamp(you.morale - 4, 8, 100);
    star.booking = null;
    star.night = null;
    star.workedToday = true;
    note(s, "You refused the job", `${promo.bookerName || "The booker"} will remember. ${booking.assigned ? "This was on the sheet." : "You said no."}`);
    if (booking.assigned && star.trust < 24) releaseToRoad(s, "They cut you for refusing the finish.");
    return "Refused.";
  }
  if (booking.kind !== "promo" && booking.ask !== "talk") {
    return "Ring the bell. The finish is called in the ring.";
  }
  const rng = rngFor(s, 11);
  let performance = you.stats.psychology * 0.25 + you.stats.stamina * 0.15 + you.condition * 0.25 + you.stats.technical * 0.15 + irand(rng, -6, 8);
  let pop = 0;
  let trust = 2;
  if (work === "as-told") {
    performance += 6;
    trust = 5;
    pop = booking.ask === "go-over" ? 2 : 1;
  } else if (work === "shine") {
    performance += you.stats.charisma > 50 ? 8 : 2;
    trust = room === "open" ? 1 : -4;
    pop = 2;
    if (booking.ask === "do-the-job" && room !== "open") trust -= 4;
  } else if (work === "steal") {
    performance += 4;
    trust = -16;
    pop = 3;
    you.wins += 1;
  } else if (work === "sandbag") {
    performance -= 14;
    trust = -10;
    pop = -2;
  }
  if (work !== "steal") {
    if (booking.ask === "go-over") you.wins += 1;else
    if (booking.ask === "do-the-job") you.losses += 1;else
    you.draws += 1;
  }
  let promoNote = "";
  if (booking.kind === "promo" || booking.ask === "talk") {
    const said = line ?? booking.wanted;
    if (room === "script") {
      promoNote = " You said it the way it was written.";
      performance += 4;
    } else {
      let fit = you.stats.charisma * 0.35 + you.stats.psychology * 0.25;
      if (said === booking.wanted) fit += 16;
      if (said === "heat" && you.alignment === "heel") fit += 8;
      if (said === "fire" && you.alignment === "face") fit += 8;
      if (said === "shoot" && said !== booking.wanted) fit -= room === "open" ? 4 : 14;
      if (said === "comedy" && booking.wanted === "heat") fit -= 8;
      if (fit >= 62) {
        pop += 2;
        promoNote = said === booking.wanted ? " Their line worked." : " It wasn't their line. It worked.";
      } else if (fit >= 42) promoNote = " It was fine.";else
      {
        pop -= 1;
        trust -= room === "open" ? 1 : 6;
        promoNote = " The mic died.";
      }
    }
  }
  performance = clamp(performance, 8, 96);
  you.popularity = clamp(you.popularity + pop + (performance >= 70 ? 1 : 0), 1, 99);
  you.momentum = clamp(you.momentum + (pop >= 2 ? 8 : pop < 0 ? -6 : 2), 0, 100);
  you.morale = clamp(you.morale + (work === "sandbag" ? -6 : work === "as-told" ? 2 : 0), 8, 100);
  you.condition = clamp(you.condition - (booking.kind === "promo" ? 4 : 10), 10, 100);
  you.experience += 2;
  s.money += Math.max(0, booking.payday);
  star.trust = clamp(star.trust + trust, 0, 100);
  if (!booking.assigned) star.indieDates += 1;
  star.workedToday = true;
  star.booking = null;
  if (performance >= 75 && you.stats.psychology < 90) bumpStat(you, "psychology", 1);
  const opp = booking.opponentId ? s.wrestlers[booking.opponentId] : null;
  const finish =
  work === "steal" ?
  "You took the finish they didn't give you." :
  work === "sandbag" ?
  "You mailed it in." :
  work === "shine" ?
  "You added something." :
  booking.ask === "go-over" ?
  "You went over." :
  booking.ask === "draw" ?
  "You went the distance. Nobody won." :
  "You did the job.";
  const office = star.trust >= 70 ? "The office still likes you." : star.trust >= 40 ? "The office is watching." : "The office is tired of you.";
  const sold = productVerdict(promo, performance);
  const wrote = overwriteLine(s, promo, booking.showKind ?? "house", work === "as-told");
  const stolenTv = work === "steal" && booking.showKind === "tv";
  const opened =
  opp && (performance >= 72 || stolenTv) ?
  lockFeud(s, opp.id, stolenTv && performance < 72 ? "You took the finish on television." : "The town stayed with it.") :
  false;
  const program = opened ?
  stolenTv && performance < 72 ?
  " You took the finish on television. It's a program now." :
  " The town stayed with it. They kept the two of you together." :
  "";
  note(
    s,
    `${promo.shortName}: ${you.ringName}${opp ? ` / ${opp.ringName}` : ""}`,
    `${finish}${promoNote} ${sold}${wrote ? ` ${wrote}` : ""} ${booking.payday ? `Payday ${booking.payday}.` : "No payday. Gym rates."} ${office}${program}`
  );
  if (star.trust < 18 && you.contract.exclusive) releaseToRoad(s, "The office got tired of the surprises.");
  return "Worked.";
}

export function starRewrite(
  s: GameSave,
  patch: Partial<Pick<Wrestler, "ringName" | "gimmick" | "alignment" | "finisher" | "signature" | "finisherMove" | "signatureMove">> & { phrase?: string },
)


{
  const you = youOf(s);
  if (!you) return "Nobody home.";
  const room = freedomOf(s);
  if (room === "script") return "The gimmick is theirs.";
  const rng = rngFor(s, 15);
  if (room === "leeway" && !chance(rng, 0.35 + leewayOf(you.contract.promotionId || "") / 200 + starOf(s).trust / 400)) {
    starOf(s).trust = clamp(starOf(s).trust - 4, 0, 100);
    note(s, "Creative said no", "You asked to change it. They kept the version on the paper.");
    return "They said no.";
  }
  if (patch.ringName?.trim()) you.ringName = patch.ringName.trim();
  if (patch.gimmick?.trim()) you.gimmick = patch.gimmick.trim();
  if (patch.alignment) you.alignment = patch.alignment;
  if (patch.finisher?.trim()) you.finisher = patch.finisher.trim();
  if (patch.signature?.trim()) you.signature = patch.signature.trim();
  if (patch.finisherMove?.trim()) you.finisherMove = patch.finisherMove.trim();
  if (patch.signatureMove?.trim()) you.signatureMove = patch.signatureMove.trim();
  if (patch.phrase?.trim()) you.catchphrase = { text: patch.phrase.trim().slice(0, 42), over: 12, hits: 0 };
  s.playerName = you.ringName;
  note(s, "You changed the look", room === "open" ? "Out here that's yours." : "They allowed it.");
  return "Changed.";
}

export function starAskCreative(s: GameSave) {
  const you = youOf(s);
  const star = starOf(s);
  if (!you) return;
  if (you.contract.perks.includes("creative")) {
    note(s, "You already have the pencil", "Creative control is on the paper.");
    return;
  }
  if (!you.contract.promotionId) {
    note(s, "The pencil is already yours", "No office. No clause.");
    return;
  }
  if (star.askedMonth === s.month) {
    note(s, "You already asked", "Ask again next month.");
    return;
  }
  star.askedMonth = s.month;
  const promo = s.promotions[you.contract.promotionId];
  const room = freedomOf(s);
  const roll = rngFor(s, 21)();
  const odds = (room === "script" ? 0.06 : 0.28) + leewayOf(promo?.id ?? "") / 280 + Math.max(0, you.popularity - 60) / 120;
  if (roll < odds) {
    you.contract.perks = [...you.contract.perks, "creative"];
    note(s, "Creative control", `${promo?.shortName ?? "The office"} put it in.`);
    return;
  }
  star.trust = clamp(star.trust - 5, 0, 100);
  note(s, "No pencil", `${promo?.bookerName || "The booker"} said the gimmick stays.`);
}

export function starSign(s: GameSave, callId: string) {
  const star = starOf(s);
  const you = youOf(s);
  const call = star.calls.find((c) => c.id === callId);
  if (!you || !call) return;
  const promo = s.promotions[call.promotionId];
  if (!promo) return;
  const old = you.contract.promotionId;
  if (!call.renew && old && old !== promo.id && you.contract.monthsRemaining === 1) {
    star.nextDeal = { promotionId: promo.id, kind: call.kind, monthly: call.monthly, perks: [...call.perks] };
    star.calls = star.calls.filter((c) => c.id !== callId);
    if (star.booking && star.booking.promotionId === old && star.booking.ask !== "talk" && star.booking.kind !== "promo") {
      star.booking.ask = "do-the-job";
      star.booking.stipulation = "loser-leaves-town";
      if (!star.booking.note.includes("way out the door")) star.booking.note = `${star.booking.note} Do business on your way out the door.`;
    }
    note(s, `${promo.shortName} has your signature`, "One month left here. Do business on your way out the door.");
    return;
  }
  if (old && old !== promo.id) dropFrom(s, old, you.id);
  if (old !== promo.id) {
    star.faction = null;
    star.factionOffer = null;
  }
  if (s.companyId && s.companyId !== promo.id) dropFrom(s, s.companyId, you.id);
  if (!promo.rosterIds.includes(you.id)) promo.rosterIds.push(you.id);
  const exclusive = call.kind !== "handshake";
  const kind =
  call.kind === "ironclad" ?
  "ironclad" :
  call.kind === "written" ?
  "written" :
  call.kind === "exclusive-handshake" ?
  "exclusive-handshake" :
  "handshake";
  const salary = kind === "written" || kind === "ironclad";
  you.contract = stampContract({
    promotionId: promo.id,
    kind,
    appearanceFee: salary ? 0 : Math.round(call.monthly / 3),
    monthlySalary: salary ? call.monthly : 0,
    merchCut: promo.size === "global" ? 8 : 4,
    perks: call.perks,
    monthsRemaining: kind === "ironclad" ? 12 : salary ? 6 : 0,
    startWeek: s.week
  });
  if (!exclusive) you.contract.exclusive = false;
  s.phase = exclusive ? "contracted" : "indie";
  s.companyId = promo.id;
  star.calls = star.calls.filter((c) => c.id !== callId);
  if (!call.renew) {
    star.booking = null;
    star.trust = 62;
  }
  note(
    s,
    call.renew ? `${promo.shortName} extended you` : `${you.ringName} to ${promo.shortName}`,
    call.renew ?
    `Another term. ${salary ? `${call.monthly} a month.` : "Same handshake."}` :
    `${call.perks.includes("creative") ? "You kept the pencil." : "You do what they book."}`
  );
}

export function starDeclineCall(s: GameSave, callId: string) {
  const star = starOf(s);
  star.calls = star.calls.filter((c) => c.id !== callId);
  note(s, "You let the phone go", "They'll call someone else.");
}

export function starTakeFaction(s: GameSave) {
  const star = starOf(s);
  const offer = star.factionOffer;
  if (!offer || !youOf(s)) return;
  const leader = s.wrestlers[offer.leaderId];
  star.faction = { name: offer.name, leaderId: offer.leaderId, role: offer.role };
  star.factionOffer = null;
  note(s, `You're in ${offer.name}`, `${leader?.ringName ?? "The leader"} put you in. ${roleWord(offer.role)}.`);
}

export function starPassFaction(s: GameSave) {
  const star = starOf(s);
  if (!star.factionOffer) return;
  star.factionOffer = null;
  note(s, "You passed the group", "They'll ask someone else.");
}

function dayStamp(s: GameSave) {
  return s.year * 400 + s.month * 32 + s.day;
}

function phaseForWeek(week: number): StarFeudPhase {
  if (week <= 1) return "spark";
  if (week === 2) return "build";
  if (week === 3) return "go-home";
  return "blowoff";
}

function lockFeud(s: GameSave, opponentId: string, line: string) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you || star.feud || s.phase === "school") return false;
  if (!opponentId || opponentId === you.id) return false;
  const opp = s.wrestlers[opponentId];
  if (!opp || opp.dead || opp.retired) return false;
  const feud = {
    opponentId,
    heat: 60,
    week: 1,
    totalWeeks: 4,
    phase: "spark" as StarFeudPhase,
    history: [line],
    anchor: dayStamp(s)
  };
  star.feud = feud;
  openPlayerProgram(s, opponentId, line, rngFor(s, 41));
  syncPlayerProgram(s);
  return true;
}

function tickFeud(s: GameSave) {
  const feud = starOf(s).feud;
  if (!feud) return;
  if (feud.totalWeeks === 6) return;
  const today = dayStamp(s);
  while (feud.week < feud.totalWeeks && today - feud.anchor >= 7) {
    feud.week += 1;
    feud.phase = phaseForWeek(feud.week);
    feud.anchor += 7;
    feud.history = [...feud.history, feud.phase].slice(-8);
  }
}

function offerRenewal(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  const promoId = you?.contract.promotionId;
  const promo = promoId ? s.promotions[promoId] : null;
  if (!you || !promo) return;
  if (you.contract.kind !== "written" && you.contract.kind !== "ironclad") return;
  if (star.calls.some((c) => c.renew && c.promotionId === promo.id)) return;
  const kind = you.contract.kind;
  const monthly = Math.round((200 + you.popularity * (kind === "ironclad" ? 22 : 14)) * promo.payScale);
  const booker = promo.bookerName || promo.ownerName;
  star.calls.unshift({
    id: uid("call", rngFor(s, 7)),
    promotionId: promo.id,
    kind,
    monthly,
    perks: [...you.contract.perks],
    daysLeft: 5,
    renew: true,
    blurb: `${booker} wants another term. The kind of paper stays. The number follows your name.`
  });
  note(s, "They want another term", `${promo.shortName} put an extension on the table. Five days.`);
}

export function starBeat(s: GameSave, id: string) {
  const star = starOf(s);
  const you = youOf(s);
  const beat = star.beat;
  const booking = star.booking;
  if (!you || !beat) return "Nothing back there.";
  const choice = beat.choices.some((c) => c.id === id);
  if (!choice) return "That's not a choice.";
  if (id === "crate") {
    if (s.money < 160) {
      note(s, "You can't buy the crate", "The boys want $160. You don't have it.");
      return "Short.";
    }
    s.money -= 160;
    star.boys = clamp((star.boys ?? 0) - 10, 0, 100);
    star.beat = null;
    note(s, "You bought the crate", "The boys drank. The heat came down.");
    return "Paid.";
  }
  if (id === "rib") {
    you.morale = clamp(you.morale - 8, 8, 100);
    star.boys = clamp((star.boys ?? 0) - 8, 0, 100);
    star.beat = null;
    note(s, "You took the rib", "You carried the bags. They laughed. The heat came down.");
    return "Carried.";
  }
  if (id === "lace") {
    star.boys = clamp((star.boys ?? 0) + 10, 0, 100);
    you.morale = clamp(you.morale + 6, 8, 100);
    const leaderId = beat.targetId;
    if (leaderId && !lockFeud(s, leaderId, "You told the vets to lace them up.")) {
      if (star.feud?.opponentId === leaderId) star.feud.heat = clamp(star.feud.heat + 12, 0, 100);
    }
    star.beat = null;
    note(s, "You told them to lace up", `${beat.who} will see you in the ring.`);
    return "Said it.";
  }
  if (id === "step-up" && booking) {
    const promo = s.promotions[booking.promotionId];
    const top = promo ? opponents(s, promo, you).filter((w) => (w.injuredWeeks ?? 0) === 0).sort((a, b) => b.popularity - a.popularity)[0] : null;
    if (top) booking.opponentId = top.id;
    booking.minutes = 16;
    booking.cardSlot = "semi-main";
    booking.kind = "match";
    if (booking.ask === "talk") booking.ask = "go-over";
    booking.showKind = booking.showKind === "house" ? "tv" : booking.showKind;
    star.ringFreedom = "open";
    star.trust = clamp(star.trust + 8, 0, 100);
    booking.note = `The sheet changed. ${top ? top.ringName : "Whoever is left"}. Sixteen minutes. You call it in the ring. ${booking.note}`;
    star.beat = null;
    note(s, "You're in the semi-main", top ? `${top.ringName}. Sixteen minutes. You call it.` : "Sixteen minutes. You call it.");
    return "Stepped up.";
  }
  if (id === "stick") {
    star.trust = clamp(star.trust - 2, 0, 100);
    star.beat = null;
    note(s, "You stayed on the card", "The finish stays where it was written.");
    return "Stayed.";
  }
  if (id === "listen" && booking) {
    star.trust = clamp(star.trust + 3, 0, 100);
    booking.note = `Don't rush the finish. ${booking.note}`;
    star.beat = null;
    note(s, "You took the note", `${beat.who} walked the finish one more time.`);
    return "Heard.";
  }
  if (id === "walk") {
    you.morale = clamp(you.morale - 2, 8, 100);
    star.beat = null;
    note(s, "You walked past", `${beat.who} let you go.`);
    return "Walked.";
  }
  if (id === "find-bag") {
    you.condition = clamp(you.condition - 4, 12, 100);
    star.beat = null;
    note(s, "You found the bag", "Late to the bell. The gear is yours.");
    return "Found.";
  }
  if (id === "loaner") {
    you.morale = clamp(you.morale - 6, 8, 100);
    star.beat = null;
    note(s, "Loaner trunks", "The bag stays missing. You work in what they had.");
    return "Loaner.";
  }
  return "That's not a choice.";
}

const SCOUT_FIT: Record<Style, string[]> = {
  powerhouse: ["strong", "spectacle", "sports"],
  technician: ["sports", "strong", "cinematic"],
  highflyer: ["lucha", "entertainment", "workrate"],
  brawler: ["hardcore", "territory", "entertainment"],
  allrounder: ["entertainment", "cinematic", "sports"],
};

function hearScout(s: GameSave, you: Wrestler, showName: string) {
  const star = starOf(s);
  const rng = rngFor(s, 73);
  const fit = SCOUT_FIT[you.style] ?? [];
  const pool = Object.values(s.promotions).filter(
    (p) => (p.size === "regional" || p.size === "national" || p.size === "global") && p.id !== you.contract.promotionId,
  );
  if (!pool.length) return;
  const matched = pool.filter((p) => fit.includes(productOf(p).id));
  const promo = pick(rng, matched.length ? matched : pool);
  if (star.calls.some((c) => c.promotionId === promo.id && c.daysLeft > 0)) return;
  const booker = promo.bookerName || promo.ownerName;
  const creative = you.popularity >= 55 && chance(rng, 0.4);
  star.calls.unshift({
    id: uid("call", rng),
    promotionId: promo.id,
    kind: promo.size === "regional" ? "exclusive-handshake" : "written",
    monthly: Math.round((220 + you.popularity * 20) * promo.payScale),
    perks: creative ? ["creative"] : [],
    daysLeft: 6,
    blurb: `${showName}. ${booker} at ${promo.shortName} was in the bleachers. They want a call.`,
  });
  note(s, `${promo.shortName} called`, "A scout. The offer is on the phone. Six days.");
}

export function starLeak(s: GameSave, kind: StarLeak) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you) return "Nobody home.";
  const life = lifeOf(s);
  if (life !== "developmental" && life !== "main") return "The sheets don't take that call from here.";
  if ((star.leakQuiet ?? 0) > 0) return "You already called this stretch.";
  if (s.dayPhase === "pm" || star.morningSpent) return "Call them in the morning.";
  const rng = rngFor(s, 77);
  star.leakQuiet = 10;
  if (kind === "hype") {
    const hot = (star.lastQuality ?? 0) >= 74;
    const caught = chance(rng, 0.35);
    if (hot) you.popularity = clamp(you.popularity + 2, 1, 99);
    if (caught) star.trust = clamp(star.trust - 3, 0, 100);
    markMorning(s);
    note(
      s,
      hot ? "They ran the match" : "Nothing worth printing",
      hot
        ? caught
          ? "Two points. The office saw your name on the quote."
          : "Two points. The quote didn't have your fingerprints."
        : caught
          ? "They didn't run a match. The office still heard you called."
          : "They didn't have a match worth printing.",
    );
    return "Called.";
  }
  if (kind === "bury") {
    const home = you.contract.promotionId ? s.promotions[you.contract.promotionId] : null;
    const feudOpp = star.feud ? s.wrestlers[star.feud.opponentId] : null;
    const pool = home ? opponents(s, home, you) : [];
    const rival = feudOpp ?? pool.slice().sort((a, b) => b.momentum - a.momentum)[0] ?? null;
    if (rival) rival.momentum = clamp(rival.momentum - 10, 0, 100);
    if (star.feud) star.feud.heat = clamp(star.feud.heat + 12, 0, 100);
    star.boys = clamp((star.boys ?? 0) + 6, 0, 100);
    markMorning(s);
    note(
      s,
      "You buried them",
      rival
        ? star.feud
          ? `${rival.ringName}. The program got hotter. The boys heard who called.`
          : `${rival.ringName}. No program yet. The boys heard who called.`
        : "There was nobody to bury. The boys heard the call anyway.",
    );
    return "Buried.";
  }
  star.trust = clamp(star.trust - 12, 0, 100);
  star.leakBoost = 5;
  markMorning(s);
  if (you.contract.exclusive && star.trust < 18) {
    releaseToRoad(s, "The sheets said you wanted out. The office agreed.");
    note(s, "They cut you", "The rumor did the work.");
    return "Out.";
  }
  note(s, "You planted a rumor", "Trust took the hit. Other offices are listening for five days.");
  return "Planted.";
}

export function starMorning(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you) return;
  quietRoad(s);
  homeRest(you, star.workedToday);
  star.night = null;
  if (star.beat) {
    star.beat = null;
    note(s, "You left it", "Nobody got an answer.");
  }
  star.ringFreedom = undefined;
  if (star.booking && !star.workedToday) {
    const days = you.injuredWeeks ?? 0;
    if (days > 0 && !star.booking.taped) {
      you.condition = clamp(you.condition + 14, 12, 100);
      note(s, "Doctor's note", "You were hurt. The office took the note.");
    } else if (star.booking.assigned || star.booking.accepted) {
      star.trust = clamp(star.trust - 12, 0, 100);
      note(s, "You missed the building", "The call sheet had your name. You went home.");
      if (star.trust < 22 && you.contract.exclusive) releaseToRoad(s, "Too many no-shows. They cut you.");
    }
    star.booking = null;
  }
  s.day += 1;
  let renew = false;
  if (s.day > daysInMonth(s.year, s.month)) {
    s.day = 1;
    s.month += 1;
    if (s.month > 12) {
      s.month = 1;
      s.year += 1;
    }
    let renewOffer = false;
    if (you.contract.kind === "written" || you.contract.kind === "ironclad") {
      s.money += you.contract.monthlySalary || (you.contract.weeklyPay || 0) * 4;
      you.contract.monthsRemaining = Math.max(0, you.contract.monthsRemaining - 1);
      you.contract.weeksRemaining = you.contract.monthsRemaining * 4;
      renewOffer = you.contract.monthsRemaining === 1 && star.trust >= 42;
      if (you.contract.monthsRemaining <= 0) {
        if (!joinNext(s, you)) releaseToRoad(s, "The paper ran out. You're on the road.");
      } else renew = renewOffer;
    }
  }
  s.week = Math.floor(((s.month - 1) * 28 + s.day - 1) / 7) + 1;
  tickFeud(s);
  tickStories(s, rngFor(s, 11));
  syncPlayerProgram(s);
  if ((you.injuredWeeks ?? 0) > 0) you.injuredWeeks = Math.max(0, (you.injuredWeeks ?? 1) - 1);
  if ((you.injuredWeeks ?? 0) === 0) you.hurtPart = undefined;
  you.condition = clamp(you.condition + (star.trainedToday ? 2 : 6), 12, 100);
  star.workedToday = false;
  star.trainedToday = false;
  star.morningSpent = false;
  star.debrief = null;
  s.dayPhase = "am";
  if (star.gearOrder) {
    star.gearOrder.days -= 1;
    if (star.gearOrder.days <= 0) {
      star.gear = star.gearOrder.label;
      star.gearOrder = null;
      bumpStat(you, "charisma", 1);
      note(s, "The gear came in", `${star.gear}. It fits. The towns will see it tonight if you're booked.`);
    }
  }
  tickPaper(s);
  for (const call of star.calls) call.daysLeft -= 1;
  if (renew) offerRenewal(s);
  if (star.pitchQuiet) star.pitchQuiet = Math.max(0, star.pitchQuiet - 1);
  if (star.tournament && tentpoleNow(star.tournament.promotionId, s.month, s.day)?.id !== star.tournament.id) star.tournament = null;
  const rng = rngFor(s, 2);
  ensureCalls(s, rng);
  maybeFactionOffer(s, rngFor(s, 33));
  ensureBooking(s, rng);
  if ((star.leakQuiet ?? 0) > 0) star.leakQuiet = (star.leakQuiet ?? 0) - 1;
  if ((star.leakBoost ?? 0) > 0) star.leakBoost = (star.leakBoost ?? 0) - 1;
  tickPress(s, rng);
  tickLegacy(s);
}

export function lineChoices(s: GameSave, promoId: string, wanted: StarLine): StarLine[] {
  const room = freedomOf(s, promoId);
  if (room === "script") return [wanted];
  const you = youOf(s);
  const yours: StarLine = you?.alignment === "heel" ? "heat" : you?.alignment === "face" ? "fire" : "quiet";
  if (room === "leeway") return [...new Set<StarLine>([wanted, yours, "shoot"])];
  return ["fire", "heat", "quiet", "shoot", "comedy"];
}

export function workChoices(s: GameSave, booking: StarBooking): StarWork[] {
  const room = freedomOf(s, booking.promotionId);
  if (room === "script") return ["as-told", "refuse"];
  if (room === "leeway") return ["as-told", "shine", "refuse"];
  const open: StarWork[] = ["as-told", "shine", "sandbag", "refuse"];
  if (booking.ask === "do-the-job") open.splice(2, 0, "steal");
  return open;
}

export function finishersFor(style: Style) {
  return FINISHERS[style];
}

export function signaturesFor(style: Style) {
  return SIGNATURES[style];
}

function maybeGraduate(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you || s.phase !== "school" || star.schoolDays < 8 || s.schoolGraduated) return;
  dropFrom(s, s.companyId, you.id);
  you.contract = openHandshake(you.popularity, s.week);
  s.phase = "indie";
  s.companyId = "frontier";
  s.schoolGraduated = true;
  note(
    s,
    "They say you're ready",
    "Not for a world title. Dates are offers now. The pencil is yours until somebody pays for it."
  );
}

function voice(s: GameSave, promoId: string, roles: StaffRole[], fallbackName: string, fallbackRole: string) {
  for (const role of roles) {
    const person = staffWithRole(s, promoId, role);
    if (person) return { name: person.name, role: ROLE_META[role].label };
  }
  return { name: fallbackName, role: fallbackRole };
}

export function preMatchBrief(s: GameSave) {
  const booking = starOf(s).booking;
  const promo = booking ? s.promotions[booking.promotionId] : null;
  if (!booking || !promo) return null;
  const life = lifeOf(s);
  const who =
  life === "school" ?
  voice(s, promo.id, ["head-trainer", "trainer"], promo.id === "iva" ? "Doc Crowe" : "The trainer", "Trainer") :
  life === "main" ?
  voice(s, promo.id, ["production", "head-writer", "assistant-booker"], promo.bookerName || "The producer", "Producer") :
  life === "developmental" ?
  voice(s, promo.id, ["trainer", "head-trainer", "assistant-booker"], promo.bookerName || "The trainer", "Trainer") :
  voice(s, promo.id, ["road-agent", "head-booker"], promo.bookerName || promo.ownerName || "The promoter", "Promoter");
  const [lo, hi] = productOf(promo).mainMinutes;
  const length =
  life === "school" ?
  "Class length. Protect each other." :
  booking.ask === "talk" ?
  "It's a promo." :
  booking.minutes < lo ?
  `They wrote ${booking.minutes} minutes. Shorter than these towns usually buy. Don't pad it.` :
  booking.minutes > hi ?
  `They wrote ${booking.minutes} minutes. Longer than the usual night. Don't rush the finish.` :
  `${booking.minutes} minutes. That's the length these towns bought.`;
  let line = `${booking.note} ${length}`;
  if (life === "indie") line = `${line} This town paid a door.`;else
  if (life === "developmental") line = `${line} They're watching whether you can take a note.`;else
  if (life === "main") line = `${line} Hit your marks.`;
  return { name: who.name, role: who.role, line };
}







export function gearOffer(s: GameSave) {
  const life = lifeOf(s);
  const you = youOf(s);
  if (!you || starOf(s).gearOrder) return null;
  if (life === "school") return { label: "School tights", cost: 60, days: 3 };
  if (life === "indie") return { label: "Indie gear", cost: 160, days: 4 };
  if (life === "developmental") return { label: "Territory gear", cost: 220, days: 5 };
  return { label: "Roster gear", cost: you.popularity >= 55 ? 0 : 280, days: 6 };
}

export function paperChoices(s: GameSave) {
  const you = youOf(s);
  const star = starOf(s);
  const life = lifeOf(s);
  if (!you || life === "school" || star.paper) return [];
  const kind = you.contract.kind;
  const perks = you.contract.perks;
  const out = [];
  if (life === "indie") {
    if (!you.contract.promotionId) {
      out.push({ id: "handshake", label: "Ask for a handshake", blurb: "A town will use you. You can still work the others." });
    }
    if (kind === "handshake" && you.contract.promotionId) {
      out.push({ id: "exclusive-handshake", label: "Ask to go exclusive", blurb: "One office. Still no paper. They expect you when they call." });
    }
    if ((kind === "handshake" || kind === "exclusive-handshake") && (you.popularity >= 22 || star.indieDates >= 4)) {
      out.push({ id: "written", label: "Ask for paper", blurb: "A salary and a term. The other towns stop calling." });
    }
  } else if (life === "developmental") {
    if (kind === "handshake" || kind === "exclusive-handshake") {
      out.push({ id: "written", label: "Ask for a developmental deal", blurb: "Money every month. Classes stay on the schedule." });
    }
    if (kind === "written" || kind === "ironclad") {
      out.push({ id: "raise", label: "Ask for more money", blurb: "The work has been there. The check hasn't." });
    }
    if (!perks.includes("creative") && you.popularity >= 30) {
      out.push({ id: "creative", label: "Ask for the pencil", blurb: "A little of the mic." });
    }
  } else {
    if (kind !== "ironclad" && you.popularity >= 48) {
      out.push({ id: "ironclad", label: "Ask for ironclad", blurb: "They can't cut you on a mood. The term gets longer." });
    }
    if (!perks.includes("creative")) {
      out.push({ id: "creative", label: "Ask for creative control", blurb: "Your name, your finish, your words." });
    }
    if (!perks.includes("no-job") && you.popularity >= 44) {
      out.push({ id: "no-job", label: "Ask to stop doing the job", blurb: "No clean losses unless you agree." });
    }
    if (kind === "written" || kind === "ironclad") {
      out.push({ id: "raise", label: "Ask for a raise", blurb: "More money." });
    }
  }
  return out;
}









function pitchPromo(s: GameSave) {
  const you = youOf(s);
  if (!you) return null;
  if (s.phase === "school") {
    const id = you.contract.promotionId || s.companyId;
    return s.promotions[id] ?? null;
  }
  if (!you.contract.promotionId) return null;
  return s.promotions[you.contract.promotionId] ?? null;
}

export function pitchGate(s: GameSave): PitchGate {
  const you = youOf(s);
  const star = starOf(s);
  const promo = pitchPromo(s);
  if (!you || !promo) {
    return {
      state: "no-company",
      reason: "No office yet. Get a regular town before you pitch a name.",
      bar: 0,
      promo: null,
      pool: []
    };
  }
  const ease = star.faction ? 8 : 0;
  const bar = pitchBar(promo, you, ease);
  const pool = opponents(s, promo, you).
  filter((w) => (w.injuredWeeks ?? 0) <= 0 && !(w.awayDays && w.awayDays > 0)).
  sort((a, b) => a.ringName.localeCompare(b.ringName));
  const quiet = star.pitchQuiet ?? 0;
  if (quiet > 0) {
    return {
      state: "wait",
      reason: `You already pitched. Another name in ${quiet} day${quiet === 1 ? "" : "s"}.`,
      bar,
      promo,
      pool
    };
  }
  if (star.trust < bar) {
    return {
      state: "locked",
      reason: `Reliability ${star.trust}. They hear a pitch at ${bar}. Show up and do the finish.`,
      bar,
      promo,
      pool
    };
  }
  if (!pool.length) {
    return { state: "empty", reason: "Nobody on the roster to ask for.", bar, promo, pool };
  }
  return {
    state: "open",
    reason: "Reliable enough to name an opponent. The finish stays theirs.",
    bar,
    promo,
    pool
  };
}

export function starPitch(s: GameSave, opponentId: string) {
  const you = youOf(s);
  const star = starOf(s);
  if (!you) return "Nobody home.";
  if (s.dayPhase === "pm" || star.morningSpent) return "The morning's gone.";
  if ((you.injuredWeeks ?? 0) > 0) return "You're hurt. Rest is the morning.";
  const gate = pitchGate(s);
  if (gate.state !== "open" || !gate.promo) return gate.reason;
  const opp = gate.pool.find((w) => w.id === opponentId);
  if (!opp) return "They're not on this roster.";
  if (star.booking?.opponentId === opp.id && star.booking.promotionId === gate.promo.id) {
    note(s, "Already the match", `${opp.ringName} is already across from you.`);
    return "Already the match.";
  }
  if (star.booking?.assigned && star.booking.promotionId !== gate.promo.id) {
    note(s, "You're already written in", "Tonight is spoken for. Pitch a different morning.");
    return "Already booked.";
  }
  const rng = rngFor(s, 31);
  const school = s.phase === "school" || gate.promo.size === "school";
  const heard = pitchFit(gate.promo, you, opp, star.trust, school, rng, star.faction ? 8 : 0);
  const booker = gate.promo.bookerName || gate.promo.ownerName || "The booker";
  star.morningSpent = true;
  s.dayPhase = "pm";
  star.pitchQuiet = heard.yes ? 6 : 4;
  if (!heard.yes) {
    const owner =
    heard.active.overruled && (gate.promo.pencil ?? "clash") !== "booker" ?
    ` ${gate.promo.ownerName} still has the last word.` :
    "";
    const habit = HABITS[heard.active.lean].label;
    note(
      s,
      `${booker} passed`,
      heard.fit >= 12 ?
      `${booker} heard the name. Not this week. ${habit}.${owner}` :
      `${habit}. ${opp.ringName} isn't the match they pencil.${owner}`
    );
    return "They passed.";
  }
  star.booking = makeBooking(s, gate.promo, you, rng, true, opp);
  const program = lockFeud(s, opp.id, `You asked for ${opp.ringName}.`);
  note(
    s,
    `${booker} took the name`,
    `${opp.ringName} is tonight. ${HABITS[heard.active.lean].label}. The finish is still theirs.${program ? " They made it a program." : ""}`
  );
  return "They took it.";
}

export function morningChoices(s: GameSave): StarMorningChoice[] {
  const life = lifeOf(s);
  const star = starOf(s);
  const gear = gearOffer(s);
  const asks = paperChoices(s);
  const out = [];
  if (life === "school") {
    if (classDue(s)) out.push({ id: "class", label: "Weekly class", blurb: "Holds and bumps." });
    out.push(
      { id: "weights", label: "Weights", blurb: "Power." },
      { id: "chain", label: "Chain wrestling", blurb: "The middle of the match." },
      { id: "bumps", label: "Bumps", blurb: "Take the bumps." },
      { id: "tape", label: "Watch tape", blurb: "When to sell. When to sit in a hold." }
    );
    if (gear) out.push({ id: "gear", label: "Get tights made", blurb: `${gear.label}. $${gear.cost}. Ready in ${gear.days} days.` });
  } else if (life === "indie") {
    out.push(
      { id: "weights", label: "Open gym", blurb: "Open gym." },
      { id: "car-promo", label: "Promo in the car", blurb: "Work the mic." }
    );
    if (!star.booking) out.push({ id: "call-promoter", label: "Call a promoter", blurb: "Ask for tonight." });
    if (gear) out.push({ id: "gear", label: "Get gear made", blurb: `${gear.label}. ${gear.cost ? `$${gear.cost}. ` : ""}Ready in ${gear.days} days.` });
    out.push({ id: "shift", label: "Work a shift", blurb: "Rent is due." });
  } else if (life === "developmental") {
    if (classDue(s)) out.push({ id: "class", label: "Class", blurb: "Every other week." });
    out.push(
      { id: "weights", label: "Extra drill", blurb: "Extra drill." },
      { id: "vignette", label: "Film a vignette", blurb: "Thirty seconds of the gimmick." }
    );
    if (gear) out.push({ id: "gear", label: "New gear", blurb: `${gear.label}. ${gear.cost ? `$${gear.cost}. ` : "The office covers it. "}A few days.` });
  } else {
    out.push(
      { id: "rehearse", label: "Rehearse the promo", blurb: "Learn the promo they wrote." },
      { id: "weights", label: "Maintenance", blurb: "Don't show up gassed." },
      { id: "media", label: "Media day", blurb: "Camera if they want you." },
      { id: "merch", label: "Merch table", blurb: "Sign what they printed." }
    );
    if (gear) out.push({ id: "gear", label: "New gear", blurb: `${gear.label}. ${gear.cost ? `$${gear.cost} out of pocket. ` : "Wardrobe pays. "}A week.` });
  }
  if (asks.length) out.push({ id: "ask-paper", label: "Call the office", blurb: "They might say no." });
  if ((life === "developmental" || life === "main") && (star.leakQuiet ?? 0) <= 0) {
    out.push({ id: "leak", label: "Call the dirt sheets", blurb: "Once every ten days. They print what you give them." });
  }
  const gate = pitchGate(s);
  if (gate.state !== "no-company") out.push({ id: "pitch", label: "Pitch an opponent", blurb: gate.reason });
  out.push({ id: "rest", label: "Rest", blurb: "Ice and quiet." });
  return out;
}

function vetOf(s: GameSave, promo: Promotion, you: Wrestler) {
  const pool = opponents(s, promo, you);
  const old = pool.filter((w) => w.age >= 34 || w.experience >= 50);
  const bag = (old.length ? old : pool).slice().sort((a, b) => b.popularity - a.popularity || b.age - a.age);
  return bag[0] ?? null;
}

function courtBeat(leader: Wrestler, rng: () => number): BackstageBeat {
  return {
    id: uid("beat", rng),
    kind: "court",
    title: "Wrestler's court",
    who: leader.ringName,
    targetId: leader.id,
    body: `${leader.ringName} has the locker room. They say you went into business for yourself, or you worked stiff.`,
    choices: [
      { id: "crate", label: "Buy the boys a crate ($160)", blurb: "The heat comes down. It costs." },
      { id: "rib", label: "Take the rib / Carry bags", blurb: "They laugh. You carry the bags. The heat comes down." },
      { id: "lace", label: "Tell the vets to lace 'em up", blurb: "You don't apologize. It starts a program with the vet." },
    ],
  };
}

function plansBeat(promo: Promotion, rng: () => number): BackstageBeat {
  const booker = promo.bookerName || "The booker";
  return {
    id: uid("beat", rng),
    kind: "plans",
    title: "Plans changed",
    who: booker,
    body: `${booker} has the sheet in their hand. A main eventer didn't make the building. They need a body for sixteen minutes.`,
    choices: [
      { id: "step-up", label: "Step up into the semi-main (16 mins, called in the ring)", blurb: "The opponent changes. You call it. Trust goes up." },
      { id: "stick", label: "Stick to the original card", blurb: "The finish stays where it was written." },
    ],
  };
}

function vetBeat(s: GameSave, promo: Promotion, you: Wrestler, rng: () => number): BackstageBeat {
  const vet = vetOf(s, promo, you);
  const who = vet?.ringName ?? "A veteran";
  if (rng() < 0.5) {
    return {
      id: uid("beat", rng),
      kind: "vet",
      title: "Vet advice",
      who,
      targetId: vet?.id,
      body: `${who} has you by the curtain. Don't rush the finish. Sell the one they paid for.`,
      choices: [
        { id: "listen", label: "Take the note", blurb: "You hear the finish again." },
        { id: "walk", label: "Walk past", blurb: "You don't need it." },
      ],
    };
  }
  return {
    id: uid("beat", rng),
    kind: "vet",
    title: "A rib",
    who,
    targetId: vet?.id,
    body: `${who} hid the bag. You're in what you wore to the building.`,
    choices: [
      { id: "find-bag", label: "Hunt the bag down", blurb: "You will be late. The bump card takes it." },
      { id: "loaner", label: "Work in loaner gear", blurb: "The boys get the joke." },
    ],
  };
}

function maybeBeat(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  const booking = star.booking;
  if (!you || !booking || star.beat || star.workedToday) return;
  const promo = s.promotions[booking.promotionId];
  if (!promo) return;
  const rng = rngFor(s, 71);
  if ((star.boys ?? 0) >= 24) {
    const leader = vetOf(s, promo, you);
    if (leader) {
      star.beat = courtBeat(leader, rng);
      return;
    }
  }
  if (!chance(rng, 0.22)) return;
  const life = lifeOf(s);
  const plans = (booking.showKind === "tv" || booking.showKind === "event") && star.trust >= 68;
  const vet = life === "developmental" || life === "indie";
  if (!plans && !vet) return;
  star.beat = plans && (!vet || rng() < 0.5) ? plansBeat(promo, rng) : vetBeat(s, promo, you, rng);
}

function markMorning(s: GameSave) {
  const star = starOf(s);
  star.morningSpent = true;
  star.trainedToday = true;
  s.dayPhase = "pm";
  maybeBeat(s);
  openNight(s);
}

export function starNightStep(s: GameSave) {
  return advanceNight(s);
}

export function starTakeCard(s: GameSave, cardId: string | null) {
  return takeNightCard(s, cardId);
}

export function starSkipMorning(s: GameSave) {
  if (starOf(s).morningSpent || s.dayPhase === "pm") return;
  markMorning(s);
}

export function starAct(s: GameSave, id: string) {
  const star = starOf(s);
  const you = youOf(s);
  if (!you) return "Nobody home.";
  if (s.dayPhase === "pm" || star.morningSpent) return "The morning's gone.";
  if ((you.injuredWeeks ?? 0) > 0 && id !== "rest" && id !== "leak") return "You're hurt. Rest is the only morning you get.";
  if (id === "pitch") return "Name the opponent.";
  if (id === "leak") return "Pick the item.";
  if (id === "weights") return starTrain(s, "power");
  if (id === "chain") return starTrain(s, "technical");
  if (id === "bumps") return starTrain(s, "roadwork");
  if (id === "tape") return starTrain(s, "psych");
  if (id === "rest") {
    you.condition = clamp(you.condition + 14, 12, 100);
    you.morale = clamp(you.morale + 4, 8, 100);
    markMorning(s);
    note(s, "You took the morning off", "Ice and a nap.");
    return "Rested.";
  }
  if (id === "class") {
    if (!classDue(s)) return "No class on the board.";
    bumpStat(you, "technical", 2);
    bumpStat(you, "psychology", 1);
    you.condition = clamp(you.condition - 6, 12, 100);
    star.lastClassWeek = s.week;
    if (s.phase === "school") {
      star.schoolDays += 1;
      s.schoolProgress = clamp(s.schoolProgress + 10, 0, 100);
    }
    const before = s.phase;
    markMorning(s);
    maybeGraduate(s);
    if (s.phase === before) {
      note(s, "Class", lifeOf(s) === "school" ? "Weekly. The trainer walked the hold until you stopped rushing the cover." : "Every other week. Developmental still makes you take the class.");
    }
    return "Class.";
  }
  if (id === "car-promo") {
    bumpStat(you, "charisma", 1);
    if (chance(rngFor(s, 18), 0.4)) bumpStat(you, "psychology", 1);
    markMorning(s);
    note(s, "You talked to the windshield", "A promo in the car.");
    return "Worked the mic.";
  }
  if (id === "shift") {
    const pay = irand(rngFor(s, 19), 40, 90);
    s.money += pay;
    you.morale = clamp(you.morale - 6, 8, 100);
    you.condition = clamp(you.condition - 4, 12, 100);
    markMorning(s);
    note(s, "You worked a shift", `$${pay}. Your back will complain tonight.`);
    return "Worked.";
  }
  if (id === "call-promoter") {
    markMorning(s);
    if (star.booking) {
      note(s, "You already have a date", "Don't book a second one.");
      return "Already booked.";
    }
    const rng = rngFor(s, 23);
    if (!chance(rng, 0.62)) {
      note(s, "Nobody needed you", "The promoter was full. Try another morning.");
      return "No date.";
    }
    const towns = INDIE_CIRCUIT.map((id) => s.promotions[id]).filter((p): p is Promotion => Boolean(p));
    const eligible = you.popularity >= 18 || star.indieDates >= 3;
    const hot = eligible ? towns.filter((p) => tentpoleNow(p.id, s.month, s.day)) : [];
    const promo = hot.length && chance(rng, 0.8) ? pick(rng, hot) : pick(rng, towns);
    if (!promo) return "No towns.";
    star.booking = makeBooking(s, promo, you, rng, false);
    maybeBeat(s);
    const pole = star.booking?.tentpoleName;
    note(s, pole ? pole : "They have a spot", pole ? `${promo.shortName}. ${pole}. It isn't yours until you take it.` : `${promo.shortName} can use you tonight. It isn't yours until you take it.`);
    return "They called back.";
  }
  if (id === "gear") {
    const offer = gearOffer(s);
    if (!offer) return "Gear's already coming.";
    if (s.money < offer.cost) {
      note(s, "You can't cover the gear", `${offer.label} is $${offer.cost}. You've got $${s.money}.`);
      return "You can't cover it.";
    }
    s.money -= offer.cost;
    star.gearOrder = { label: offer.label, days: offer.days };
    markMorning(s);
    note(s, "You ordered gear", `${offer.label}. ${offer.days} days. Until then you wear ${star.gear}.`);
    return "Ordered.";
  }
  if (id === "vignette") {
    you.popularity = clamp(you.popularity + 1, 1, 99);
    bumpStat(you, "charisma", 1);
    markMorning(s);
    note(s, "They filmed you", "Thirty seconds in a hallway.");
    return "Filmed.";
  }
  if (id === "rehearse") {
    bumpStat(you, "charisma", 1);
    star.trust = clamp(star.trust + 1, 0, 100);
    markMorning(s);
    note(s, "You learned their promo", "Word for word.");
    return "Rehearsed.";
  }
  if (id === "media") {
    if (you.popularity < 36) {
      markMorning(s);
      note(s, "Media day was someone else's", "They didn't need you on camera.");
      return "Sat.";
    }
    you.popularity = clamp(you.popularity + 1, 1, 99);
    markMorning(s);
    note(s, "Media day", "You said the line they wrote.");
    return "Did media.";
  }
  if (id === "merch") {
    const cut = you.contract.perks.includes("merch") ? 4 : 1.5;
    const pay = Math.round(you.popularity * cut);
    s.money += pay;
    markMorning(s);
    note(s, "The merch table", pay ? `$${pay}. ${you.contract.perks.includes("merch") ? "Your cut is on the paper." : "The company keeps most of it."}` : "Nobody stopped.");
    return "Signed.";
  }
  if (id === "ask-paper") return "Pick what you're asking for.";
  return "That morning isn't on the card.";
}

export function starAskDeal(s: GameSave, ask: StarPaperAsk) {
  const you = youOf(s);
  const star = starOf(s);
  if (!you) return "Nobody home.";
  if (star.paper) return "You already have a call out.";
  if (s.dayPhase === "pm" || star.morningSpent) return "Call them in the morning.";
  const choice = paperChoices(s).find((c) => c.id === ask);
  if (!choice) return "They won't take that ask.";
  const promoId = you.contract.promotionId || "frontier";
  const promo = s.promotions[promoId];
  if (!promo) return "No office to call.";
  const paper = {
    id: uid("paper", rngFor(s, 41)),
    promotionId: promoId,
    ask,
    daysLeft: ask === "raise" || ask === "creative" ? 2 : 3,
    blurb: choice.blurb
  };
  star.paper = paper;
  markMorning(s);
  note(s, "You called the office", `${promo.shortName}. ${choice.label}. They said they'd ring back.`);
  return "Called.";
}

function tickPaper(s: GameSave) {
  const star = starOf(s);
  const paper = star.paper;
  const you = youOf(s);
  if (!paper || !you) return;
  paper.daysLeft -= 1;
  if (paper.daysLeft > 0) return;
  const promo = s.promotions[paper.promotionId];
  star.paper = null;
  if (!promo) return;
  const odds =
  paper.ask === "handshake" ?
  0.62 :
  paper.ask === "exclusive-handshake" ?
  0.34 + star.indieDates / 50 :
  paper.ask === "written" ?
  0.24 + you.popularity / 200 :
  paper.ask === "ironclad" ?
  you.popularity >= 60 ?
  0.32 :
  0.1 :
  paper.ask === "creative" ?
  0.16 + Math.max(0, you.popularity - 48) / 120 :
  paper.ask === "no-job" ?
  you.popularity >= 50 ?
  0.36 :
  0.12 :
  0.28 + star.trust / 280;
  if (rngFor(s, 46)() > clamp(odds, 0.08, 0.8)) {
    star.trust = clamp(star.trust - 2, 0, 100);
    note(s, "They passed", `${promo.bookerName || promo.shortName} let it ring out. ${paper.blurb}`);
    return;
  }
  const perks = [...you.contract.perks];
  if (paper.ask === "creative" && !perks.includes("creative")) perks.push("creative");
  if (paper.ask === "no-job" && !perks.includes("no-job")) perks.push("no-job");
  if (paper.ask === "raise") {
    if (you.contract.monthlySalary) you.contract.monthlySalary = Math.round(you.contract.monthlySalary * 1.15);else
    you.contract.appearanceFee = Math.round(you.contract.appearanceFee * 1.2);
    you.contract.weeklyPay = you.contract.monthlySalary ? Math.round(you.contract.monthlySalary / 4) : 0;
    note(s, "They moved the number", `${promo.shortName} paid up.`);
    return;
  }
  if (paper.ask === "creative" || paper.ask === "no-job") {
    you.contract.perks = perks;
    note(s, "It's on the paper", paper.ask === "creative" ? `${promo.shortName} gave you the pencil.` : `${promo.shortName} will stop booking you to lose.`);
    return;
  }
  const kind = paper.ask === "ironclad" ? "ironclad" : paper.ask === "written" ? "written" : paper.ask === "exclusive-handshake" ? "exclusive-handshake" : "handshake";
  const salary = kind === "written" || kind === "ironclad";
  const monthly = Math.round((200 + you.popularity * (kind === "ironclad" ? 22 : 14)) * promo.payScale);
  if (you.contract.promotionId && you.contract.promotionId !== promo.id) dropFrom(s, you.contract.promotionId, you.id);
  if (you.contract.promotionId !== promo.id || kind === "handshake") {
    star.faction = null;
    star.factionOffer = null;
  }
  if (!promo.rosterIds.includes(you.id)) promo.rosterIds.push(you.id);
  you.contract = stampContract({
    promotionId: promo.id,
    kind,
    appearanceFee: salary ? 0 : Math.round(70 + you.popularity * 3),
    monthlySalary: salary ? monthly : 0,
    merchCut: promo.size === "global" ? 8 : 4,
    perks,
    monthsRemaining: kind === "ironclad" ? 12 : salary ? 6 : 0,
    startWeek: s.week
  });
  s.phase = kind === "handshake" ? "indie" : "contracted";
  s.companyId = promo.id;
  star.trust = 64;
  note(
    s,
    `${promo.shortName} said yes`,
    kind === "handshake" ?
    "A handshake. You can still work other towns." :
    kind === "exclusive-handshake" ?
    "Exclusive, and still not on paper. Be where they tell you." :
    kind === "ironclad" ?
    `Ironclad. ${monthly} a month. They don't cut ironclad on a whim.` :
    `Written. ${monthly} a month. The other phones go quiet.`
  );
}

export function starAcceptDate(s: GameSave) {
  const booking = starOf(s).booking;
  if (!booking || booking.assigned) return;
  booking.accepted = true;
  if (s.dayPhase === "pm" || starOf(s).morningSpent) openNight(s);
}

export function starRing(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  const booking = star.booking;
  if (!you || !booking) return "Nothing tonight.";
  const days = you.injuredWeeks ?? 0;
  if (days > 6) return "You're too hurt.";
  if (days > 0 && !booking.taped) return "Tape it or sit.";
  if (s.dayPhase !== "pm" && !star.morningSpent) return "The match is tonight. Finish the morning.";
  if (booking.kind === "promo") return "This is a promo.";
  if (!booking.assigned && !booking.accepted) return "Take the date first.";
  if (!star.night) openNight(s);
  if (star.night && star.night.step !== "gorilla") return "Head to the building.";
  const opp = booking.opponentId ? s.wrestlers[booking.opponentId] : null;
  if (!opp) return "Nobody across the ring.";
  const brief = preMatchBrief(s);
  const room = star.ringFreedom ?? freedomOf(s, booking.promotionId);
  star.ringFreedom = undefined;
  s.match = startMatch({
    player: you,
    opponent: opp,
    promotionId: booking.promotionId,
    showName: booking.showName,
    stipulation: booking.kind === "spar" ? "spar" : "showcase",
    titleId: null,
    payday: booking.payday,
    rng: rngFor(s, 11),
    apron: brief?.name,
    bookedFinish: booking.ask === "talk" ? null : booking.ask
  });
  s.match.call = buildStarCall(s, room, rngFor(s, 12)) ?? undefined;
  if (brief) {
    s.match.log = [...s.match.log, { id: `meet-${booking.id}`, text: `${brief.name}, ${brief.role.toLowerCase()}: ${brief.line}`, beat: "neutral" }];
  }
  s.dayPhase = "pm";
  s.screen = "match";
  return "Bell.";
}

export function starPromo(s: GameSave) {
  const star = starOf(s);
  const you = youOf(s);
  const booking = star.booking;
  if (!you || !booking) return "Nothing tonight.";
  if (s.dayPhase !== "pm" && !star.morningSpent) return "The mic is tonight. Finish the morning.";
  if (booking.kind !== "promo" && booking.ask !== "talk") return "This is a match.";
  if (!booking.assigned && !booking.accepted) return "Take the date first.";
  if (!star.night) openNight(s);
  if (star.night && star.night.step !== "gorilla") return "Head to the building.";
  const promo = s.promotions[booking.promotionId];
  if (!promo) return "That office is gone.";
  const opp = booking.opponentId ? s.wrestlers[booking.opponentId] ?? null : null;
  const live = buildLivePromo({
    you,
    opp,
    prestige: promo.prestige,
    freedom: freedomOf(s, promo.id),
    asked: booking.wanted,
    productId: productOf(promo).id,
    feudHeat: star.feud && (!opp || star.feud.opponentId === opp.id) ? star.feud.heat : 0
  });
  const fighter = (id: string) => ({
    wrestlerId: id,
    health: 100,
    stamina: 100,
    heat: 0,
    momentum: 0,
    dazed: false,
    offense: 0
  });
  s.match = {
    promotionId: promo.id,
    showName: booking.showName,
    stipulation: "showcase",
    titleId: null,
    player: fighter(you.id),
    opponent: fighter(opp?.id ?? you.id),
    crowd: live.crowd,
    turn: "player",
    log: [],
    anim: { kind: "idle", actor: "player", impact: 0 },
    over: false,
    winnerId: null,
    finish: null,
    quality: live.crowd,
    nearFalls: 0,
    payday: booking.payday,
    waiting: false,
    tutorial: null,
    bookedFinish: "talk",
    promo: live
  };
  s.dayPhase = "pm";
  s.screen = "match";
  return "Mic.";
}

export function finishStarPromo(s: GameSave) {
  const match = s.match;
  const live = match?.promo;
  const you = youOf(s);
  const star = starOf(s);
  const booking = star.booking;
  if (!match || !live || !live.over || !you || !booking) return;
  const opp = live.opponentId ? s.wrestlers[live.opponentId] : null;
  const promo = s.promotions[match.promotionId];
  const life = lifeOf(s);
  const quality = clamp(Math.round(live.crowd), 8, 99);
  match.quality = quality;
  you.popularity = clamp(you.popularity + live.popDelta + (quality >= 72 ? 1 : quality < 36 ? -1 : 0), 1, 99);
  you.momentum = clamp(you.momentum + (quality >= 72 ? 6 : quality < 36 ? -4 : 1), 0, 100);
  you.morale = clamp(you.morale + (live.scriptFollowed ? 1 : -2), 8, 100);
  you.condition = clamp(you.condition - 4 + live.conditionDelta, 10, 100);
  you.experience += 2;
  s.money += Math.max(0, match.payday);
  star.trust = clamp(star.trust + live.trustDelta, 0, 100);
  const promoPurse = settleMatchPurse(star, {
    trustDelta: live.trustDelta,
    quality,
    finishCall: live.scriptFollowed ? "business" : "audible",
    wentIntoBusiness: live.button === "shoot" && !live.scriptFollowed,
  });
  if (live.boysDelta) star.boys = clamp((star.boys ?? 0) + live.boysDelta, 0, 100);
  if (!booking.assigned) star.indieDates += 1;
  if (opp && life !== "school") {
    if (live.openProgram) lockFeud(s, opp.id, "You sold their line.");
    if (live.feudBump) {
      if (!star.feud) lockFeud(s, opp.id, "Pull-apart. Now it's a program.");
      if (star.feud) star.feud.heat = clamp(star.feud.heat + live.feudBump, 0, 100);
    }
    if (!star.feud && quality >= 72) lockFeud(s, opp.id, "The town stayed with the mic.");
  }
  const promoFact = opp
    ? noteStoryNight(s, { opponentId: opp.id, quality, won: false, draw: false, promo: true })
    : "";
  syncPlayerProgram(s);
  const agent = voice(
    s,
    match.promotionId,
    life === "school" ? ["trainer", "head-trainer"] : ["senior-road-agent", "road-agent"],
    life === "school" ? "The trainer" : promo?.bookerName || "The agent",
    life === "school" ? "Trainer" : "Road agent"
  );
  const office = voice(
    s,
    match.promotionId,
    life === "school" ?
    ["head-trainer", "trainer"] :
    life === "main" ?
    ["head-booker", "head-writer", "assistant-booker"] :
    ["assistant-booker", "head-booker", "trainer"],
    life === "school" ? promo?.id === "iva" ? "Doc Crowe" : "The trainer" : promo?.bookerName || "The booker",
    life === "school" ? "Trainer" : life === "main" ? "Creative" : "Booker"
  );
  const agentLine =
  quality >= 78 ? "That mic had a shape. I'd run the words back." : quality >= 62 ? "They stayed with you." : quality >= 48 ? "It was a promo." : "You lost the room.";
  let officeLine = live.scriptFollowed ? "That's the line I wrote." : "That wasn't the bullet.";
  if (live.button === "brawl") officeLine = `You turned a promo into a pull-apart. ${officeLine}`;
  if (live.boysDelta >= 4) officeLine = `The boys heard the no-sell. ${officeLine}`;
  if (promo) officeLine = `${officeLine} ${productVerdict(promo, quality)}`;
  if (promoFact) officeLine = `${promoFact} ${officeLine}`;
  const debrief = {
    rating: matchRatingLabel(quality),
    quality,
    won: false,
    finish: "talk",
    showName: match.showName,
    opponent: opp?.ringName ?? "the room",
    payday: match.payday,
    agent: agent.name,
    agentRole: agent.role,
    agentLine,
    office: office.name,
    officeRole: office.role,
    officeLine,
    creditsEarned: promoPurse.credits,
    karmaDelta: promoPurse.karma,
    ...(star.night ? nightLedger(star.night) : {}),
  };
  settleShowNight(s, quality, match.payday);
  if (star.night) Object.assign(debrief, nightLedger(star.night));
  star.debrief = debrief;
  star.booking = null;
  star.workedToday = true;
  star.morningSpent = true;
  s.dayPhase = "pm";
  s.match = null;
  if (!live.scriptFollowed && star.trust < 18 && you.contract.exclusive) releaseToRoad(s, "The office got tired of the surprises.");
  note(s, `${promo?.shortName ?? "The town"}: ${you.ringName} on the mic`, `${debrief.rating}. ${office.name}: ${officeLine}`);
}

function limbPart(limb?: string): InjuryPart {
  if (limb === "knee" || limb === "back" || limb === "ribs" || limb === "arm") return limb;
  return "ribs";
}

function gorillaDebrief(p: {
  quality: number;
  won: boolean;
  draw: boolean;
  wind: number | null;
  finishCall: string;
  stance?: string;
  voltage?: number;
  limbStacks?: number;
  forgotLimb?: boolean;
  usedColor?: boolean;
  taped?: boolean;
  rushed?: boolean;
  heatWord?: string;
  covered?: boolean;
  youSide?: string;
  cardSlot?: string;
  starStip?: string;
  openerPenalized?: boolean;
  dqFine?: number;
  gauntlet?: boolean;
  productId?: string;
  chem: string;
  bookedJob: boolean;
  bookedWin: boolean;
  school: boolean;
}): string {
  const out: string[] = [];
  const add = (ok: boolean, line: string) => {
    if (ok && out.length < 4) out.push(line);
  };
  const gassed = p.wind !== null && p.wind < 36;
  add(Boolean(p.openerPenalized), "Second false finish on the opener. Save something for the main event.");
  add(Boolean(p.rushed), "You went home early. The rest of that match was still on the sheet.");
  add(p.finishCall === "shoot", "Shoot finish. You went into business for yourself. Gorilla heard it.");
  add(p.finishCall === "audible", "You called the finish in the ring. The building was hot. The pencil still belongs to the office.");
  add(p.finishCall === "protect", "Fast count. You protected yourself. I was on the stopwatch. I saw it.");
  add(Boolean(p.forgotLimb), "You left the limb. I told you that was the match.");
  add((p.limbStacks ?? 0) >= 2, "The limb paid off. That's how you call a finish.");
  add(Boolean(p.usedColor) && p.productId === "hardcore", "Hardway color. This town paid for it. Don't milk it.");
  add(Boolean(p.usedColor) && p.productId !== "hardcore", "Hardway color. Nobody cleared blood. The sheet will have it by morning.");
  add(p.heatWord === "nuclear" && p.quality >= 60, "Nuclear heat. They hated you the right way.");
  add(p.heatWord === "nuclear" && p.quality < 60, "That's go-away heat. They weren't booing the heel. They were booing the work.");
  add(p.heatWord === "cheap" && p.youSide === "heel", "Cheap heat. A handful of tights. Don't confuse that with being over.");
  add(p.cardSlot === "curtain-jerker" && p.quality >= 74, "Curtain jerker and you stole it. The main event won't thank you.");
  add(p.cardSlot === "popcorn-slot" && p.quality >= 68, "Popcorn slot. You woke them up. That's the job they gave you.");
  add(p.cardSlot === "main-event" && p.quality >= 70, "Main event. You kept the shape. I'd run the rematch.");
  add(Boolean(p.taped) && !gassed, "You were taped and you gutted it out. The boys saw the limp.");
  add(Boolean(p.taped) && gassed, "The tape didn't hold. Gas tank died under the wrap.");
  add(gassed && !p.taped, "Gas tank was gone before the finish. I had thirty-six on the watch. You were under it.");
  add(p.stance === "lay-it-in" && (p.productId === "sports" || p.productId === "strong" || p.productId === "hardcore"), "You worked snug. This town pays for that.");
  add(p.stance === "lay-it-in" && p.productId === "entertainment", "You laid it in. Entertainment town. If it came apart, that's a receipt.");
  add(p.stance === "work-light", "Work light. You saved the gas. The building got less of you.");
  add(p.stance === "by-the-book" && p.quality >= 64, "By the book. I can send you back out tomorrow.");
  add(Boolean(p.covered), "You covered the miss. That's a pro. The boys will hear you did.");
  add(Boolean(p.gauntlet) && (p.won || p.draw), "Gauntlet. You stayed in. The fresh bodies didn't take you out.");
  add((p.dqFine ?? 0) > 0, "That's a fine. The referee can call what you did. Pay it and shut up.");
  add(p.starStip === "loser-leaves-town" && !p.won && !p.draw, "Loser leaves town. Do business on the way out the door.");
  add(p.starStip === "cage", "Cage. They couldn't run. Make the heat mean something or don't lock the door.");
  add(p.starStip === "no-dq" && Boolean(p.usedColor), "No disqualification. The color was legal. No fine off that.");
  add(p.bookedJob && !p.won && !p.draw && p.finishCall !== "shoot", "You did the job. Clean. That's how you stay on the sheet.");
  add(p.bookedWin && p.won, "You went over. Don't miss the rematch, and don't no-sell the pin.");
  add(p.draw && p.finishCall !== "shoot", "Broadway. Time-limit draw. The town wanted a winner. You gave them a bell.");
  add(p.school && p.quality < 55, "Tuck your chin. Feed left. You did neither often enough.");
  add(p.chem.startsWith("You two clicked"), "You two clicked out there. I'll put the pair back on the loop.");
  add(p.chem.startsWith("Oil"), "Oil and water. I won't run it back unless the town makes me.");
  add((p.voltage ?? 0) >= 90, "Roof was off. Don't chase that next town if the sheet says a short match.");
  add(p.quality >= 78, "The match had a shape. I'd run it back.");
  add(p.quality >= 68 && p.quality < 78, "Good wrestling. A little long in the heat. Cut one rest hold.");
  add(p.quality >= 55 && p.quality < 68, "Solid. The crowd stayed. Nobody's calling their friends about it.");
  add(p.quality >= 42 && p.quality < 55, "You got lost in the heat. The comeback had nothing to fire out of.");
  add(out.length === 0, "That wasn't a match. You were waiting on the bell.");
  return out.join(" ");
}

export function finishStarMatch(s: GameSave) {
  const match = s.match;
  const you = youOf(s);
  const star = starOf(s);
  const booking = star.booking;
  if (!match || !you || !match.over || match.promo) return;
  const opp = s.wrestlers[match.opponent.wrestlerId];
  const won = match.winnerId === you.id;
  const draw = !match.winnerId;
  if (won) you.wins += 1;else
  if (draw) you.draws += 1;else
  you.losses += 1;
  if (opp) {
    if (won) opp.losses += 1;else
    if (draw) opp.draws += 1;else
    opp.wins += 1;
  }
  const crowd = starCrowdLine(s, match.promotionId, you.id, opp?.id, won);
  if (crowd.delta) match.quality = clamp(match.quality + crowd.delta, 10, 99);
  const life = lifeOf(s);
  const promo = s.promotions[match.promotionId];
  const kind = booking?.showKind ?? (promo && (promo.size === "national" || promo.size === "global") ? "tv" : "house");
  const story = playerStory(s);
  const storyOpp = storyOpponentId(s, story);
  const blowoff = Boolean(
    opp &&
    booking?.kind !== "promo" &&
    booking?.ask !== "talk" &&
    (
      (star.feud &&
        opp.id === star.feud.opponentId &&
        (star.feud.phase === "blowoff" || booking?.blowoff)) ||
      (story && story.chapter === "blowoff" && storyOpp === opp.id)
    )
  );
  if (blowoff && star.feud) match.quality = clamp(match.quality + star.feud.heat, 10, 99);
  const finishCall = match.call?.finishCall || "";
  let chemNote = "";
  if (opp) {
    const rel = relationOf(star, opp.id);
    if (rel.matches === 0) {
      rel.chemistry = rollChemistry(rngFor(s, 29), you, opp);
      match.quality = clamp(Math.round(match.quality + rel.chemistry), 10, 99);
    }
    if (match.call?.bondCover) rel.bond += 12;
    if (finishCall === "shoot" || match.call?.usedReceipt) rel.bond -= 35;
    rel.bond = clamp(rel.bond, -100, 100);
    rel.matches += 1;
    if (rel.chemistry >= 4) chemNote = "You two clicked out there. ";
    else if (rel.chemistry <= -3) chemNote = "Oil and water tonight. ";
  }
  const room = freedomOf(s, match.promotionId);
  let trust = match.quality >= 70 ? 5 : match.quality >= 52 ? 2 : -3;
  const bookedJob = booking?.ask === "do-the-job";
  const bookedWin = booking?.ask === "go-over";
  if (life !== "school" && room !== "open") {
    if (bookedJob && won && finishCall !== "shoot" && finishCall !== "audible") trust -= room === "script" ? 14 : 6;
    if (bookedWin && !won && !draw) trust -= 8;
    if (booking?.ask === "draw" && !draw && finishCall !== "audible") trust -= 4;
  }
  if (life === "school") trust = match.quality >= 60 ? 3 : 1;
  if (finishCall === "shoot" && life !== "school") trust -= 14;
  if (finishCall === "audible" && life !== "school" && (match.call?.freedom ?? room) !== "open") trust -= 4;
  if (finishCall === "protect" && life !== "school") trust -= 3;
  if (match.call?.trustDelta) trust += match.call.trustDelta;
  if (match.call?.taped) trust += 6;
  star.trust = clamp(star.trust + trust, 0, 100);
  const purse = settleMatchPurse(star, {
    trustDelta: trust,
    quality: match.quality,
    finishCall,
    wentIntoBusiness: Boolean(match.call?.wentIntoBusiness) || finishCall === "shoot",
  });
  const hitFinish =
  !booking || booking.ask === "talk" ?
  true :
  booking.ask === "go-over" ?
  won :
  booking.ask === "draw" ?
  draw :
  !won && !draw;
  if (life !== "school" && room !== "open" && promo && booking && activeLean(promo, kind).overruled && !hitFinish) trust -= 3;
  let pop = (match.quality - 48) / 22;
  if (life === "school" || match.stipulation === "spar") pop *= 0.35;
  if (won && life !== "school") pop += 0.8;
  let swing = clamp(pop, -2, 4);
  if (booking?.cardSlot === "main-event" && life !== "school" && match.stipulation !== "spar") swing *= 1.5;
  if (booking?.popMultiplier && life !== "school" && match.stipulation !== "spar") swing *= booking.popMultiplier;
  you.popularity = clamp(you.popularity + swing, 1, 99);
  star.lastQuality = Math.round(match.quality);
  const halfLoss = finishCall === "protect" && !won;
  you.momentum = clamp(you.momentum + (won ? 8 : halfLoss ? -2 : -3), 0, 100);
  const wind = typeof match.call?.wind === "number" ? match.call.wind : null;
  you.condition = clamp((wind !== null ? wind * 0.5 + 18 : match.player.health * 0.45 + 28) - (match.call?.conditionCost ?? 0), 12, 100);
  you.morale = clamp(you.morale + (won ? 4 : -3), 8, 100);
  you.experience += 3;
  s.money += Math.max(0, match.payday);
  if ((match.call?.dqFine ?? 0) > 0) s.money -= match.call?.dqFine ?? 0;
  if (booking?.factionJob && !won && !draw && life !== "school") {
    trust += 7;
    if (star.faction?.leaderId) {
      const lead = relationOf(star, star.faction.leaderId);
      lead.bond = clamp(lead.bond + 10, -100, 100);
    }
  }
  let boys = match.call?.boysDelta ?? 0;
  if (match.call?.covered) boys -= 4;
  if ((match.call?.conduct ?? 0) >= 2) boys -= 2;
  if (life !== "school" && finishCall === "shoot") boys += 14;
  else if (life !== "school" && bookedJob && won && finishCall !== "audible") boys += 14;
  if (life !== "school" && finishCall === "audible") boys += 6;
  if (life !== "school" && finishCall === "protect") boys += 4;
  if (life === "school") boys = Math.round(boys / 2);
  if (match.call?.taped) boys -= 6;
  if (boys) star.boys = clamp((star.boys ?? 0) + boys, 0, 100);
  if (booking && !booking.assigned) star.indieDates += 1;
  const gassed = wind !== null ? wind < 22 : match.player.health < 18;
  const part = limbPart(match.call?.limb);
  if (gassed && chance(rngFor(s, 27), 0.18)) {
    you.injuredWeeks = 4;
    if (!you.hurtPart) you.hurtPart = part;
  }
  if (match.call?.taped && (wind ?? 100) < 30 && chance(rngFor(s, 29), 0.3)) {
    you.injuredWeeks = (you.injuredWeeks ?? 0) + 5;
    if (!you.hurtPart) you.hurtPart = part;
  }
  if (match.quality >= 74) bumpStat(you, "psychology", 1);
  const agent = voice(
    s,
    match.promotionId,
    life === "school" ? ["trainer", "head-trainer"] : ["senior-road-agent", "road-agent"],
    life === "school" ? "The trainer" : promo?.bookerName || "The agent",
    life === "school" ? "Trainer" : "Road agent"
  );
  const office = voice(
    s,
    match.promotionId,
    life === "school" ?
    ["head-trainer", "trainer"] :
    life === "main" ?
    ["head-booker", "head-writer", "assistant-booker"] :
    ["assistant-booker", "head-booker", "trainer"],
    life === "school" ? promo?.id === "iva" ? "Doc Crowe" : "The trainer" : promo?.bookerName || "The booker",
    life === "school" ? "Trainer" : life === "main" ? "Creative" : "Booker"
  );
  const agentLine = gorillaDebrief({
    quality: match.quality,
    won,
    draw,
    wind,
    finishCall,
    stance: match.call?.stance,
    voltage: match.call?.voltage,
    limbStacks: match.call?.limbStacks,
    forgotLimb: match.call?.forgotLimb,
    usedColor: match.call?.usedColor,
    taped: match.call?.taped,
    rushed: match.call?.rushed,
    heatWord: match.call?.heatWord,
    covered: match.call?.covered,
    youSide: match.call?.youSide,
    cardSlot: match.call?.cardSlot,
    starStip: match.call?.starStip,
    openerPenalized: match.call?.openerPenalized,
    dqFine: match.call?.dqFine,
    gauntlet: Boolean(match.call?.gauntlet),
    productId: match.call?.productId,
    chem: chemNote,
    bookedJob,
    bookedWin,
    school: life === "school",
  });
  let officeLine = (you.injuredWeeks ?? 0) > 0 ?
  "You're hurt. Sit down. I'm not penciling you." :
  life === "school" ?
  bookedWin && !won && !draw ?
  "You were supposed to go over. The finish missed. We run it in class." :
  match.quality >= 60 ?
  "You're green and you're learning. Be on the mat tomorrow." :
  "Sloppy. Class again. Tuck your chin." :
  finishCall === "shoot" ?
  "You went into business for yourself. My sheet, not yours." :
  bookedJob && won && room !== "open" ?
  "You were told to do the job. You went over. That's politics." :
  bookedWin && !won ?
  "You were penciled to go over. The finish missed." :
  trust >= 4 ?
  "That's the finish I penciled. Do it again." :
  "Don't make me rewrite the sheet.";
  if (match.call?.rushed) officeLine = `You went home early. ${officeLine}`;
  if (match.call?.usedColor && (match.call.freedom ?? room) === "script" && match.call.productId !== "hardcore") {
    officeLine = `Nobody cleared blood tonight. ${officeLine}`;
  }
  if (promo) officeLine = `${officeLine} ${productVerdict(promo, match.quality)}`;
  if (match.call?.covered) officeLine = `You covered the miss. ${officeLine}`;else
  if ((match.call?.conduct ?? 0) < 0) officeLine = `You stopped listening. ${officeLine}`;
  if (match.call?.heatWord === "nuclear") officeLine = `Nuclear heat. The boys heard it. ${officeLine}`;else
  if (match.call?.heatWord === "cheap" && match.call.youSide === "heel") officeLine = `Cheap heat. That doesn't mean you're over. ${officeLine}`;
  if (wind !== null && wind < 36) officeLine = `You were blown up before the finish. ${officeLine}`;
  if (match.call?.taped) officeLine = `The locker room saw you gut it out. ${officeLine}`;
  if (match.call?.taped && (you.injuredWeeks ?? 0) > 0 && (wind ?? 100) < 30) officeLine = `The tape didn't hold. ${officeLine}`;
  if ((match.call?.dqFine ?? 0) > 0) officeLine = `That's a fine. $${match.call?.dqFine}. ${officeLine}`;
  if (booking?.stipulation === "loser-leaves-town" && !won && !draw) officeLine = `Do business on your way out the door. ${officeLine}`;
  if (life !== "school" && bookedJob && won && room === "open" && finishCall !== "shoot") officeLine = `You went into business for yourself. The boys will hear it. ${officeLine}`;
  if (booking?.factionJob && !won && !draw && life !== "school") officeLine = `You did what the group asked. ${officeLine}`;
  if (crowd.line) officeLine = `${crowd.line} ${officeLine}`;
  if (promo && booking) {
    const wrote = overwriteLine(s, promo, kind, hitFinish);
    if (wrote) officeLine = `${officeLine} ${wrote}`;
  }
  const stolenTvEarly = Boolean(bookedJob && won && kind === "tv" && life !== "school" && match.stipulation !== "spar");
  if (!blowoff && opp && life !== "school" && match.stipulation !== "spar" && (match.quality >= 72 || stolenTvEarly)) {
    lockFeud(s, opp.id, stolenTvEarly && match.quality < 72 ? "You took the finish on television." : "The town stayed with it.");
  }
  const matchFact = opp
    ? noteStoryNight(s, {
        opponentId: opp.id,
        quality: match.quality,
        won,
        draw,
        promo: false,
      })
    : "";
  if (matchFact) officeLine = `${matchFact} ${officeLine}`;
  syncPlayerProgram(s);
  const loose = life === "indie" || !you.contract.promotionId || you.contract.kind === "handshake";
  if (booking?.scouts && match.quality >= 72 && loose) {
    officeLine = `Scouts from the big offices were in the bleachers taking notes. ${officeLine}`;
    hearScout(s, you, booking.tentpoleName || match.showName);
  }
  if (star.tournament && booking?.tentpoleId === star.tournament.id && star.tournament.kind === "single-elim" && !won && !draw) {
    star.tournament.eliminated = true;
  }
  const debrief = {
    rating: matchRatingLabel(match.quality),
    quality: Math.round(match.quality),
    won,
    finish: match.finish ?? "draw",
    showName: match.showName,
    opponent: opp?.ringName ?? "the other one",
    payday: match.payday,
    agent: agent.name,
    agentRole: agent.role,
    agentLine,
    office: office.name,
    officeRole: office.role,
    officeLine,
    creditsEarned: purse.credits,
    karmaDelta: purse.karma,
  };
  settleShowNight(s, match.quality, match.payday);
  if (star.night) Object.assign(debrief, nightLedger(star.night));
  star.debrief = debrief;
  star.booking = null;
  star.workedToday = true;
  star.morningSpent = true;
  s.dayPhase = "pm";
  s.match = null;
  if (star.trust < 18 && you.contract.exclusive) releaseToRoad(s, "The office got tired of the finishes.");
  const stolenTv = stolenTvEarly;
  const opened = Boolean(!blowoff && star.feud && opp && star.feud.opponentId === opp.id);
  const after = playerStory(s);
  const program = blowoff ?
  after?.chapter === "aftermath" ?
  " Blowoff. The loser answers next." :
  " Blowoff's done." :
  opened && matchFact ?
  " The building is still on them." :
  opened ?
  stolenTv && match.quality < 72 ?
  " You took the finish on television. It's a program now." :
  " The town stayed with it. They kept the two of you together." :
  "";
  if (blowoff && !playerStory(s)) star.feud = null;
  else syncPlayerProgram(s);
  note(s, `${promo?.shortName ?? "The town"}: ${you.ringName} / ${debrief.opponent}`, `${debrief.rating}. ${office.name}: ${officeLine}${program}`);
  recordStarPair(s, rngFor(s, 28), match.promotionId, you.id, opp?.id, match.quality, won);
}

export const TRAIN_ROOMS = [
{ id: "power", label: "Iron room", blurb: "Slams and squats." },
{ id: "technical", label: "Chain", blurb: "Holds." },
{ id: "aerial", label: "High spots", blurb: "Timing." },
{ id: "promo", label: "Promo lab", blurb: "A curtain and a camera." },
{ id: "roadwork", label: "Roadwork", blurb: "Miles." },
{ id: "psych", label: "Psychology", blurb: "When to rest. When to get heat." }];


export function companiesOnTheMap() {
  return PROMOTION_DEFS.filter((p) => p.id !== "iva");
} 