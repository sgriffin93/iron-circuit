import { clamp, irand } from "./rng";
import { ROLE_META, crewOf, staffWithRole } from "./staff";
import { productOf } from "./product";
import { chapterLabel, playerStory, storyOpponentId, storyTonight } from "./stories";
import { cycleCard, ensureRingDeck, spendCard } from "./ring-cards";
import { comboFor } from "./key-talent";
import { voiceOf } from "./voices";
import type {
  GameSave,
  LiveCall,
  LivePromo,
  MatchState,
  ProductId,
  RingAct,
  RingSpot,
  RingLimb,
  StaffRole,
  StarFreedom,
  StarLine,
  ShowKind,
  SpotCard,
  SpotCategory,
  ExecutionStance,
  FlowKind,
  RingControl,
  RingPosition,
  OpponentState,
  Style,
  Wrestler,
} from "./types";

const STYLE_WORD: Record<Style, string> = {
  powerhouse: "power",
  technician: "technical",
  highflyer: "flying",
  brawler: "brawling",
  allrounder: "all-rounder",
};

const SPOT_COPY: Record<RingSpot, { label: string; blurb: string }> = {
  lockup: { label: "Lock up", blurb: "Feel them out. Nothing cute." },
  shine: { label: "Shine", blurb: "The babyface looks like the reason they came." },
  heat: { label: "Heat", blurb: "The heel takes the match. Make the building mad." },
  chain: { label: "Chain", blurb: "Holds. The story is the limb." },
  hope: { label: "Hope spot", blurb: "A taste of a comeback. Not the comeback." },
  rest: { label: "Rest hold", blurb: "A chinlock with a reason. The heat can breathe." },
  "high-spot": { label: "High spot", blurb: "One thing they'll talk about. Don't live up there." },
  "near-fall": { label: "False finish", blurb: "Two and a kickout. The real finish is still coming." },
  color: { label: "Color", blurb: "Somebody gets opened up. The heat gets meaner." },
  bit: { label: "A bit", blurb: "The joke is the heat. Don't laugh yourself out of the finish." },
  signature: { label: "Signature", blurb: "The move they know. Then get out of the way of the finish." },
};

const ACT_LABEL: Record<RingAct, string> = {
  shine: "Shine",
  cutoff: "Cutoff",
  heat: "Heat",
  hope: "Hope spot",
  comeback: "Comeback",
  false: "False finish",
};

function limbOf(control: Wrestler, product: ProductId): RingLimb {
  if (product === "hardcore" || control.style === "brawler") return "ribs";
  if (control.style === "highflyer" || product === "lucha" || product === "viral") return "knee";
  if (control.style === "powerhouse") return "back";
  return "arm";
}

export function hurtLimb(you: Wrestler): RingLimb {
  const part = you.hurtPart ?? you.injury?.part;
  if (part === "knee" || part === "leg" || part === "ankle" || part === "foot" || part === "groin") return "knee";
  if (part === "back") return "back";
  if (part === "ribs" || part === "body") return "ribs";
  if (part === "arm" || part === "shoulder" || part === "elbow" || part === "wrist" || part === "hand") return "arm";
  if (part === "head" || part === "neck") return "ribs";
  return limbOf(you, "territory");
}

function limbWord(limb: RingLimb) {
  if (limb === "knee") return "the knee";
  if (limb === "back") return "the back";
  if (limb === "ribs") return "the ribs";
  return "the arm";
}

function limbCap(limb: RingLimb) {
  const word = limbWord(limb);
  return word[0]!.toUpperCase() + word.slice(1);
}

function bumpHeat(call: LiveCall, word: "cheap" | "nuclear") {
  const rank = { real: 0, cheap: 1, nuclear: 2 };
  const cur = call.heatWord || "real";
  if (rank[word] > rank[cur]) call.heatWord = word;
}

function windCeil(call: LiveCall) {
  return call.taped ? 62 : 100;
}

function spendWind(call: LiveCall, id: string, act: RingAct) {
  const wind = call.wind ?? 80;
  let delta = id === "safe" ? 4 : id === "more" ? -14 : -6;
  if (act === "heat" || act === "cutoff") delta = id === "safe" ? 6 : id === "more" ? -10 : -8;
  if (act === "comeback" || act === "false") delta = id === "more" ? -16 : id === "safe" ? -2 : -8;
  call.wind = clamp(wind + delta, 0, windCeil(call));
  return wind >= 36 && call.wind < 36;
}

const FIX: LiveCall["choices"] = [
  { id: "sell", label: "Sell through it", blurb: "Make the miss look like the story. A sell can save a broken spot." },
  { id: "cover", label: "Cover them", blurb: "A hold until you're both where you were supposed to be. Protect the finish." },
  { id: "home", label: "Go to the finish", blurb: "Only if you're already there. If you aren't, the finish misses." },
];

type Side = "face" | "heel" | "peer";
type Lead = "you" | "them" | "even";
type Caller = "you" | "them" | "office";

function say(name: string, line: string) {
  return `${name}: ${line}`;
}

function fill(tpl: string, map: Record<string, string>) {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => map[k] ?? "");
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)] ?? list[0]!;
}

function fitOf(product: ProductId, spot: RingSpot) {
  if (spot === "color" && product !== "hardcore") return -7;
  if (spot === "bit" && product !== "comedy" && product !== "viral") return -6;
  if (spot === "high-spot" && (product === "developmental" || product === "sports" || product === "strong")) return -5;
  if (spot === "rest" && (product === "lucha" || product === "viral" || product === "hardcore")) return -4;
  if (product === "developmental" && (spot === "shine" || spot === "heat" || spot === "hope" || spot === "near-fall")) return 5;
  if (product === "lucha" && (spot === "high-spot" || spot === "hope" || spot === "shine")) return 5;
  if ((product === "workrate" || product === "sports" || product === "strong") && (spot === "chain" || spot === "rest" || spot === "near-fall")) return 5;
  return 2;
}

function roster(you: Wrestler, opp: Wrestler, place: string, minutes: number, move = "", structuralHeel?: Wrestler) {
  const youHeel = you.alignment === "heel";
  const oppHeel = opp.alignment === "heel";
  const heel = youHeel !== oppHeel ? (youHeel ? you : opp) : structuralHeel?.id === opp.id ? opp : structuralHeel ?? you;
  const face = heel.id === you.id ? opp : you;
  return {
    a: you.ringName,
    b: opp.ringName,
    heel: heel.ringName,
    face: face.ringName,
    sa: STYLE_WORD[you.style] ?? "wrestling",
    sb: STYLE_WORD[opp.style] ?? "wrestling",
    kind: place,
    min: String(minutes),
    move: move || you.signature || "signature",
    title: "",
  };
}

function spotLine(voiceId: string, spot: RingSpot, you: Wrestler, opp: Wrestler, place: string, minutes: number, rng: () => number, controlId?: string) {
  const clear = (you.alignment === "heel") !== (opp.alignment === "heel");
  const control = !clear && controlId === opp.id ? opp : !clear ? (controlId === you.id ? you : opp.experience > you.experience ? opp : you) : you.alignment === "heel" ? you : opp.alignment === "heel" ? opp : you;
  const baby = control.id === you.id ? opp : you;
  const faceOffense = spot === "shine" || spot === "hope" || spot === "signature" || spot === "high-spot" || spot === "bit" || spot === "near-fall" || spot === "lockup";
  const actor = faceOffense ? baby : control;
  const other = actor.id === baby.id ? control : baby;
  const voice = voiceOf(voiceId);
  const move = spot === "signature" ? actor.signature : actor.finisher;
  const map = roster(actor, other, place, minutes, move, control);
  if (spot === "lockup") return fill(pick(rng, voice.open), map);
  if (spot === "shine" || spot === "chain") return fill(pick(rng, voice.spots[spot === "chain" ? "technician" : you.style] ?? voice.spots.allrounder), map);
  if (spot === "heat") return fill(pick(rng, voice.heat), map);
  if (spot === "hope") return fill(pick(rng, voice.comeback), map);
  if (spot === "rest") return fill(pick(rng, voice.rest), map);
  if (spot === "high-spot") return fill(pick(rng, voice.spots.highflyer), map);
  if (spot === "near-fall") return fill(pick(rng, voice.near), map);
  if (spot === "signature") return fill(pick(rng, voice.signature), map);
  if (spot === "color") return pick(rng, ["That's color. The third row can see it.", "Somebody's open. The building just got louder."]);
  return pick(rng, [
    "They're doing a bit. If it lands, the short match is the point.",
    "A joke in the middle of a hold. The towns either bought the act or they didn't.",
  ]);
}

function crowdLine(spot: RingSpot, rng: () => number) {
  if (spot === "heat") return pick(rng, ["Get him out of there.", "They're mad. That's the heat.", "Boo them. They paid to."]);
  if (spot === "hope" || spot === "shine") return pick(rng, ["They're up.", "One more.", "This is why they bought the ticket."]);
  if (spot === "near-fall") return pick(rng, ["Two!", "Kick out!", "No!"]);
  if (spot === "color") return pick(rng, ["Oh!", "They see it.", "That's a receipt."]);
  if (spot === "bit") return pick(rng, ["They're laughing.", "A groan, then a laugh.", "The bit landed. Barely."]);
  if (spot === "rest" || spot === "chain" || spot === "lockup") return pick(rng, ["A clap. Patient.", "They're with the hold.", "Quiet. They're watching."]);
  return pick(rng, ["There it is.", "They know that one.", "The building answers."]);
}

function leadOf(you: Wrestler, opp: Wrestler): Lead {
  const gap = you.experience - opp.experience;
  if (gap >= 4) return "you";
  if (gap <= -4) return "them";
  if (opp.age >= you.age + 8 && opp.experience >= you.experience) return "them";
  if (you.age >= opp.age + 8 && you.experience >= opp.experience) return "you";
  if (gap >= 2 && you.experience >= 3) return "you";
  if (gap <= -2 && opp.experience >= 3) return "them";
  return "even";
}

function callMode(freedom: StarFreedom, lead: Lead, trust: number): "all" | "one" | "none" {
  if (freedom === "script") return "none";
  if (lead === "you" && freedom === "open") return "all";
  if (lead === "you") return "one";
  if (lead === "them" && trust >= 76) return "one";
  if (lead === "even" && trust >= 82 && freedom === "open") return "one";
  return "none";
}

function sides(you: Wrestler, opp: Wrestler) {
  const youHeel = you.alignment === "heel";
  const oppHeel = opp.alignment === "heel";
  if (youHeel && !oppHeel) return { youSide: "heel" as Side, control: you };
  if (oppHeel && !youHeel) return { youSide: "face" as Side, control: opp };
  const vet = opp.experience > you.experience ? opp : you;
  return { youSide: "peer" as Side, control: vet };
}

function actsFor(minutes: number): RingAct[] {
  if (minutes <= 8) return ["shine", "heat", "hope"];
  if (minutes <= 14) return ["shine", "heat", "hope", "false"];
  return ["shine", "cutoff", "heat", "hope", "comeback", "false"];
}

function spotFor(act: RingAct, product: ProductId): RingSpot {
  if (act === "shine") {
    if (product === "comedy") return "bit";
    if (product === "lucha" || product === "viral") return "high-spot";
    if (product === "sports" || product === "workrate" || product === "strong") return "chain";
    return "shine";
  }
  if (act === "cutoff") {
    if (product === "hardcore") return "heat";
    if (product === "sports" || product === "workrate" || product === "strong") return "chain";
    return "heat";
  }
  if (act === "heat") {
    if (product === "hardcore") return "color";
    if (product === "comedy") return "bit";
    if (product === "sports" || product === "workrate" || product === "strong") return "rest";
    return "heat";
  }
  if (act === "hope") {
    if (product === "lucha" || product === "viral") return "high-spot";
    if (product === "sports" || product === "workrate" || product === "strong") return "chain";
    return "hope";
  }
  if (act === "comeback") return "signature";
  return "near-fall";
}

function callAlts(act: RingAct, planned: RingSpot): RingSpot[] {
  const bag: RingSpot[] =
    act === "shine"
      ? ["signature", "shine", "lockup"]
      : act === "cutoff" || act === "heat"
        ? ["near-fall", "heat", "rest"]
        : act === "hope"
          ? ["signature", "hope", "chain"]
          : ["near-fall", "hope", "signature"];
  const out = [planned, ...bag.filter((spot) => spot !== planned)];
  return out.slice(0, 3);
}

interface RingPlan {
  acts: RingAct[];
  youSide: Side;
  caller: Caller;
  callerName: string;
  controlName: string;
  controlId: string;
  shape: string;
  steps: string;
  callMode: "all" | "one" | "none";
  beats: { kind: "perform" | "call"; spot: RingSpot; act: RingAct; job: string; from: string }[];
  finishMove: string;
  finishWho: string;
  limb: RingLimb;
}

function jobFor(act: RingAct, side: Side, you: Wrestler, opp: Wrestler, control: Wrestler, limb: RingLimb) {
  const heel = side === "heel" ? you.ringName : side === "face" ? opp.ringName : control.ringName;
  const face = side === "face" ? you.ringName : side === "heel" ? opp.ringName : you.ringName;
  const part = limbWord(limb);
  if (side === "face") {
    if (act === "shine") return `Shine. Give them a reason to care. Don't give ${heel} the match.`;
    if (act === "cutoff") return `${heel} takes over. Don't fight out of it.`;
    if (act === "heat") return `Heat. ${heel} is on ${part}. Sell ${part}. Shake it off and the town quits on you.`;
    if (act === "hope") return `Hope spot. A taste. ${limbCap(limb)} still doesn't work. ${heel} cuts you off.`;
    if (act === "comeback") return `Comeback. Fire up through ${part}. Then get out of the way of the finish.`;
    return `False finish. Kick out. The real finish is still coming. Don't go home.`;
  }
  if (side === "heel") {
    if (act === "shine") return `Let ${face} shine. Get frustrated. Don't take over yet.`;
    if (act === "cutoff") return `Cut them off. Club, thumb, the rope. Then stay on ${part}.`;
    if (act === "heat") return `Your heat. Work ${part}. Cheap heat if you cheat. Nuclear if you no-sell later.`;
    if (act === "hope") return `Give them a hope spot. Then take ${part} back before it becomes a comeback.`;
    if (act === "comeback") return `${face} is firing up. Sell it. No-sell that and it's nuclear.`;
    return `Near-fall. This is not the finish. Kick out, or hook the leg and let it go.`;
  }
  if (act === "shine") return `Take a little shine. Then give it back to ${control.ringName}.`;
  if (act === "cutoff" || act === "heat") return `${control.ringName} works ${part}. Sell ${part} like it matters.`;
  if (act === "hope") return `Hope spot. A window. ${limbCap(limb)} is still the story. Don't turn it into the finish.`;
  if (act === "comeback") return `Fire together. The one calling it decides when it ends.`;
  return `False finish. Two. Kick out. The finish you walked is next.`;
}

function planRing(
  you: Wrestler,
  opp: Wrestler,
  product: ProductId,
  minutes: number,
  freedom: StarFreedom,
  trust: number,
  ask: "go-over" | "do-the-job" | "draw",
  officeName: string,
  limbLock?: RingLimb,
): RingPlan {
  const lead = leadOf(you, opp);
  const mode = callMode(freedom, lead, trust);
  const cast = sides(you, opp);
  const limb = limbLock ?? limbOf(cast.control, product);
  const part = limbWord(limb);
  const caller: Caller = mode === "all" ? "you" : lead === "them" ? "them" : "office";
  const callerName = caller === "you" ? you.ringName : caller === "them" ? opp.ringName : officeName;
  const acts = actsFor(minutes);
  const oneAt = mode === "one" ? Math.max(0, acts.indexOf("hope")) : -1;
  const finisher = ask === "go-over" ? you : ask === "do-the-job" ? opp : null;
  const finishMove = finisher?.finisher || (ask === "draw" ? "a draw" : "the finish");
  const beats = acts.map((act, i) => {
    const kind: "perform" | "call" = mode === "all" || i === oneAt ? "call" : "perform";
    const from = kind === "call" ? you.ringName : caller === "them" ? opp.ringName : officeName;
    return { kind, spot: spotFor(act, product), act, job: jobFor(act, cast.youSide, you, opp, cast.control, limb), from };
  });
  const psych =
    cast.youSide === "face"
      ? `${opp.ringName} takes ${part}. You shine, then you sell ${part}. One hope spot. Don't no-sell it.`
      : cast.youSide === "heel"
        ? `You take ${part}. ${opp.ringName} sells. Cheat if you want cheap heat. No-sell and it's nuclear.`
        : `${cast.control.ringName} works ${part}. You sell ${part}.`;
  const who =
    ask === "draw" ? "You go the distance. Nobody leaves with it." : ask === "go-over" ? `You go over with ${finishMove}.` : `${opp.ringName} goes over with ${finishMove}.`;
  return {
    acts,
    youSide: cast.youSide,
    caller,
    callerName,
    controlName: cast.control.ringName,
    controlId: cast.control.id,
    shape: `${psych} ${who}`,
    steps: acts.map((act) => ACT_LABEL[act]).join(" · "),
    callMode: mode,
    beats,
    finishMove,
    finishWho: finisher?.ringName ?? "Nobody",
    limb,
  };
}

function officeVoice(s: GameSave, promoId: string, school: boolean) {
  const roles: StaffRole[] = school
    ? ["head-trainer", "trainer"]
    : ["production", "road-agent", "head-trainer", "assistant-booker", "head-booker"];
  for (const role of roles) {
    const person = staffWithRole(s, promoId, role);
    if (person) return { name: person.name, role: ROLE_META[role].label };
  }
  const promo = s.promotions[promoId];
  return { name: school ? "The trainer" : promo?.bookerName || "The producer", role: school ? "Trainer" : "Producer" };
}

export interface RingMeeting {
  producerName: string;
  producerRole: string;
  producerLine: string;
  oppName: string;
  oppLine: string;
  shape: string;
  steps: string;
  callerName: string;
}

export function ringMeeting(s: GameSave, freedom: StarFreedom): RingMeeting | null {
  const booking = s.star?.booking;
  const you = s.playerId ? s.wrestlers[s.playerId] : null;
  const opp = booking?.opponentId ? s.wrestlers[booking.opponentId] : null;
  const promo = booking ? s.promotions[booking.promotionId] : null;
  if (!booking || !you || !opp || !promo || booking.ask === "talk" || booking.kind === "promo") return null;
  const ask = booking.ask === "do-the-job" || booking.ask === "draw" ? booking.ask : "go-over";
  const school = s.phase === "school" || booking.kind === "spar";
  const office = officeVoice(s, promo.id, school);
  const minutes = Math.max(6, Math.round(booking.minutes || 10));
  const days = you.injuredWeeks ?? 0;
  const lock = days > 0 && days <= 6 ? hurtLimb(you) : undefined;
  const plan = planRing(you, opp, productOf(promo).id, minutes, freedom, s.star?.trust ?? 50, ask, office.name, lock);
  const listen =
    plan.callMode === "all"
      ? `You call the spots. ${opp.ringName} follows. The finish is not yours to change.`
      : plan.callMode === "one"
        ? `${plan.callerName} has the match. They trust you to call one spot. The rest, you follow.`
        : plan.caller === "them"
          ? `${opp.ringName} calls it. You are the less experienced hand. Do what they say.`
          : `${office.name} walked it. Follow the order. If ${opp.ringName} changes a spot, follow them.`;
  const boys = s.star?.boys ?? 0;
  const bond = s.star?.relations?.[opp.id]?.bond ?? 0;
  let oppLine =
    plan.callMode === "all"
      ? `You've got the miles. Call it. I'll follow. Don't change the finish, and don't get blown up calling extras.`
      : plan.caller === "them"
        ? `Follow me. I work ${limbWord(plan.limb)}. You sell it. Hope spot when I tell you. Then the finish. Don't get cute, and don't get blown up.${boys >= 18 ? " The boys are still hot. Sell what I call." : ""}`
        : `We walked this with ${office.name}. ${plan.steps}. ${limbWord(plan.limb)} is the heat. If I get lost, cover me. If I call a change, do it.`;
  if (bond <= -25) oppLine += " Don't look at me if you miss it.";
  else if (bond >= 30) oppLine += " Miss it and I'll cover you.";
  return {
    producerName: office.name,
    producerRole: office.role,
    producerLine: `${plan.shape} ${plan.steps}. ${minutes} minutes. ${school ? "Protect each other." : "Hit the finish you were told."} ${listen}${lock ? ` You're hurt. Tape it and the heat is ${limbWord(lock)}. Wind will be short.` : ""}`,
    oppName: opp.ringName,
    oppLine,
    shape: plan.shape,
    steps: plan.steps,
    callerName: plan.callerName,
  };
}

function performChoices(act: RingAct, side: Side, limb: RingLimb = "arm"): LiveCall["choices"] {
  const part = limbWord(limb);
  if (side === "face" && (act === "heat" || act === "cutoff")) {
    return [
      { id: "right", label: `Sell ${part}`, blurb: `Make ${part} look shot. The town has to feel it.` },
      { id: "more", label: "Sell and fight", blurb: `Fire in the eyes. ${part[0]!.toUpperCase()}${part.slice(1)} still doesn't work.` },
      { id: "safe", label: "A polite sell", blurb: "They see it. They don't feel it. The heat stays thin." },
    ];
  }
  if (side === "face" && act === "shine") {
    return [
      { id: "right", label: "Give them the shine", blurb: "Look like the reason they came. Leave room for the heel." },
      { id: "more", label: "Show off", blurb: "One extra. If you're green, it can come apart." },
      { id: "safe", label: "Keep it simple", blurb: "A lockup and a clean bump. The veteran can work with that." },
    ];
  }
  if (side === "face" && act === "hope") {
    return [
      { id: "right", label: "Give them hope", blurb: "A roll-up or a shot, then get back in trouble." },
      { id: "more", label: "String it", blurb: "Too long and you step on the comeback." },
      { id: "safe", label: "A short one", blurb: "One shot. Back to selling." },
    ];
  }
  if (side === "face" && (act === "comeback" || act === "false")) {
    return [
      { id: "right", label: act === "false" ? "Kick out" : "Fire up", blurb: "The crowd has been waiting. Don't go home yet." },
      { id: "more", label: "Empty the tank", blurb: "Everything you've got. Easy way to get blown up and miss the finish." },
      { id: "safe", label: "Hit your mark", blurb: "The move they asked for. Nothing extra." },
    ];
  }
  if (side === "heel" && (act === "heat" || act === "cutoff")) {
    return [
      { id: "right", label: act === "cutoff" ? "Cut them off" : `Work ${part}`, blurb: `Stay on ${part}. Every hold goes back to it.` },
      { id: "more", label: "Cheat", blurb: "Tights, the rope, a thumb. Cheap heat. They paid to boo." },
      { id: "safe", label: "One hold", blurb: "Don't get blown up working a rest." },
    ];
  }
  if (side === "heel" && act === "shine") {
    return [
      { id: "right", label: "Let them shine", blurb: "Get frustrated. The dirty stuff comes next." },
      { id: "more", label: "Take over early", blurb: "You skip their shine. The comeback won't mean as much." },
      { id: "safe", label: "Bump clean", blurb: "Give them their spots. Stay on the plan." },
    ];
  }
  if (side === "heel" && act === "hope") {
    return [
      { id: "right", label: "Give it, then take it", blurb: "Let them up. Cut them off before it becomes a comeback." },
      { id: "more", label: "Cut it off fast", blurb: "No hope. The crowd may quit on the babyface." },
      { id: "safe", label: "Feed the hope", blurb: "A clean window. You still have the heat." },
    ];
  }
  if (side === "heel" && (act === "comeback" || act === "false")) {
    return [
      { id: "right", label: "Sell the fire", blurb: "Their comeback has to look real." },
      { id: "more", label: "No-sell it", blurb: "You stay strong. That's nuclear. The town and the boys both remember." },
      { id: "safe", label: "Take the bump", blurb: "Go down. The finish is still the finish." },
    ];
  }
  if (act === "heat" || act === "cutoff") {
    return [
      { id: "right", label: `Sell ${part}`, blurb: `${part[0]!.toUpperCase()}${part.slice(1)} is the story. Sell it even if nobody's the heel.` },
      { id: "more", label: "Fight the hold", blurb: "Show some life. Don't take the match back." },
      { id: "safe", label: "Lay in it", blurb: "Catch your wind. Give them the time they asked for." },
    ];
  }
  if (act === "shine") {
    return [
      { id: "right", label: "Take a little", blurb: "Show something. Then give it back." },
      { id: "more", label: "Take too much", blurb: "A long shine. The one calling it has to catch you." },
      { id: "safe", label: "A lockup", blurb: "Feel them out. Nothing they'll have to undo." },
    ];
  }
  if (act === "hope") {
    return [
      { id: "right", label: "A hope spot", blurb: "A window. Then back under." },
      { id: "more", label: "Make it a comeback", blurb: "Too soon. You'll step on the finish." },
      { id: "safe", label: "One shot", blurb: "The spot they named. Then sell." },
    ];
  }
  return [
    { id: "right", label: "As called", blurb: "The kickout or the bump they walked." },
    { id: "more", label: "Put more on it", blurb: "Bigger. Easier to lose the place." },
    { id: "safe", label: "Protect it", blurb: "Smaller, cleaner. The finish stays where it was." },
  ];
}

function gradePerform(act: RingAct, side: Side, id: string, you: Wrestler, product: ProductId) {
  const green = you.experience < 8;
  const tired = you.condition < 42;
  const botch = clamp((id === "safe" ? 0.03 : id === "right" ? 0.04 : 0.16) + (green ? 0.06 : 0) + (tired ? 0.12 : 0), 0.02, 0.48);
  let q = id === "right" ? 4 : id === "safe" ? -1 : 1;
  let crowd = id === "right" ? 3 : id === "safe" ? -2 : 1;
  let conduct = id === "more" ? 0 : 1;
  let line = "As they walked it.";
  let heat: "" | "cheap" | "nuclear" = "";
  let boys = 0;
  const contest = product === "sports" || product === "strong" || product === "developmental";
  if (side === "face" && (act === "heat" || act === "cutoff")) {
    if (id === "right") line = "That's a sell. The building is with the one on the mat.";
    if (id === "more") {
      q = 1;
      line = "They fight while they sell. Not a comeback. Not yet.";
    }
    if (id === "safe") line = "A polite sell. The heat is there. It's quiet.";
  } else if (side === "face" && act === "shine") {
    if (id === "right") line = "The shine. The people know who they came to see.";
    if (id === "more") {
      q = green ? -2 : 4;
      crowd = green ? -1 : 5;
      line = green ? "Too much shine. The veteran has to catch them." : "A little extra. It landed.";
    }
    if (id === "safe") line = "Simple. The veteran can work with that.";
  } else if (side === "face" && act === "hope") {
    if (id === "right") line = "A hope spot. The crowd leans in. It isn't the comeback.";
    if (id === "more") {
      q = -4;
      conduct = -1;
      line = "They strung the hope spot. The finish has less to give now.";
    }
    if (id === "safe") line = "A short window. Back to the heat.";
  } else if (side === "face" && (act === "comeback" || act === "false")) {
    if (id === "right") line = act === "false" ? "Kickout. The real finish is still out there." : "The comeback. This is what the heat was for.";
    if (id === "more") {
      q = -3;
      line = "They emptied it. The finish has to survive the rush.";
    }
    if (id === "safe") line = "The mark they were given. Nothing extra.";
  } else if (side === "heel" && (act === "heat" || act === "cutoff")) {
    if (id === "right") line = "Control. The hold has a point.";
    if (id === "more") {
      q = contest ? -4 : 4;
      crowd = contest ? -2 : 5;
      conduct = contest ? -1 : 1;
      if (contest) {
        boys = 3;
        line = "They worked stiff where the town paid for a contest. The boys will hear it.";
      } else {
        heat = "cheap";
        line = "Cheap heat. A handful of tights and they're booing the right guy.";
      }
    }
    if (id === "safe") line = "A hold and nothing else. The heat is thin.";
  } else if (side === "heel" && act === "shine") {
    if (id === "right") line = "They let the babyface have it. The frustration is the story.";
    if (id === "more") {
      q = -5;
      conduct = -1;
      line = "They took over early. The shine never happened.";
    }
    if (id === "safe") line = "Clean bumps. The plan survives.";
  } else if (side === "heel" && act === "hope") {
    if (id === "right") line = "Hope, then they take it away.";
    if (id === "more") {
      q = -4;
      conduct = -1;
      line = "No hope. The crowd may quit before the finish.";
    }
    if (id === "safe") line = "They fed the spot. The heat is still theirs.";
  } else if (side === "heel" && (act === "comeback" || act === "false")) {
    if (id === "right") line = "They sold the fire. The comeback looks real.";
    if (id === "more") {
      q = -8;
      crowd = -6;
      conduct = -1;
      heat = "nuclear";
      boys = 6;
      line = "No-sell. That's nuclear. The town didn't boo the heel. They booed the work.";
    }
    if (id === "safe") line = "They took the bump. The finish is still the finish.";
  } else if (act === "heat" || act === "cutoff") {
    if (id === "right") line = "They sell the hold. The control looks like it matters.";
    if (id === "more") {
      q = 1;
      line = "They fight the hold. Not a comeback. Not yet.";
    }
    if (id === "safe") line = "They lay in it. The heat is quiet.";
  } else if (act === "shine") {
    if (id === "right") line = "A little shine. Then they give it back.";
    if (id === "more") {
      q = green ? -3 : 3;
      conduct = green ? -1 : 0;
      line = green ? "Too much shine. The veteran has to catch them." : "A longer shine. It still came back.";
    }
    if (id === "safe") line = "A lockup. Nothing the veteran has to undo.";
  } else if (act === "hope") {
    if (id === "right") line = "A hope spot. A window, not the finish.";
    if (id === "more") {
      q = -4;
      conduct = -1;
      line = "They made it a comeback too early.";
    }
    if (id === "safe") line = "One shot. Then they sell.";
  } else if (id === "more") {
    q = green ? -3 : 3;
    line = green ? "Bigger than the spot. The other one has to catch it." : "More on it. It still fit.";
    conduct = green ? -1 : 0;
  } else if (id === "safe") line = "Protected. Smaller, and clean.";
  else line = "As they walked it.";
  return { q, crowd, botch, conduct, line, heat, boys };
}

function fastProduct(id: ProductId) {
  return id === "lucha" || id === "viral" || id === "spectacle";
}

function limbAct(act: RingAct | undefined) {
  return act === "heat" || act === "hope" || act === "comeback";
}

function limbToggles(call: LiveCall, act: RingAct): LiveCall["choices"] {
  if (!limbAct(act)) return [];
  const name = (call.limb || "arm") === "knee" ? "knee" : (call.limb || "arm") === "back" ? "back" : (call.limb || "arm") === "ribs" ? "ribs" : "arm";
  const intent = call.limbIntent === "work" || call.limbIntent === "pop" ? call.limbIntent : "";
  return [
    {
      id: "limb",
      label: `Work/Sell the ${name}`,
      blurb: intent === "work" ? "On for this spot. Now call the act." : "Stay on it. Then call the act. The finish needs the limb.",
      tone: "limb",
      on: intent === "work",
    },
    {
      id: "pop",
      label: "Chase the pop (Abandon the limb)",
      blurb: intent === "pop" ? "The limb is gone for this spot. Now call the act." : "Leave the limb. Take the reaction now. Then call the act.",
      tone: "limb",
      on: intent === "pop",
    },
  ];
}

function craftChoices(call: LiveCall, act: RingAct): LiveCall["choices"] {
  const out: LiveCall["choices"] = [];
  const middle = act === "cutoff" || act === "heat" || act === "false";
  if (middle && !call.usedPowder && (call.wind ?? 80) < 48) {
    out.push({
      id: "powder",
      label: "Take a powder / Grab a hold",
      blurb: "A hold. Get your wind. A fast town docks the match if you hide in it.",
      tone: "craft",
    });
  }
  if ((act === "heat" || act === "false") && bloodLegal(call) && !call.usedColor) {
    out.push({ id: "color", label: "Get color", blurb: "Blood. Costs condition. Not every office cleared it.", tone: "craft" });
  }
  if (middle && !call.usedReceipt && (call.oppBotched || (call.locker ?? 0) >= 18)) {
    out.push({ id: "receipt", label: "Give a receipt", blurb: "Stiff them. The next spot is yours to call.", tone: "craft" });
  }
  return out;
}

function finishChoices(call: LiveCall, you: Wrestler): LiveCall["choices"] {
  const out: LiveCall["choices"] = [
    { id: "business", label: "Do business", blurb: "The penciled finish. Clean. A limb with a story pays off." },
  ];
  if (call.finishAsk === "do-the-job") {
    out.push({
      id: "protect",
      label: "Kick out at 3.1 / Protect yourself",
      blurb: "You take the pin. You roll out. The count was fast.",
    });
  }
  const flip = call.finishAsk === "do-the-job" || call.finishAsk === "draw";
  const allowed = call.freedom === "open" || (Boolean(call.youLead) && call.quality >= 76);
  if (flip && allowed) {
    out.push({
      id: "audible",
      label: "Call an audible in the ring",
      blurb: call.crowd >= 70 ? "The building is red-hot. Flip the penciled finish." : "If the building isn't red-hot, the finish stays.",
    });
  }
  if (flip && (call.freedom === "open" || call.freedom === "leeway" || you.morale < 40)) {
    out.push({
      id: "shoot",
      label: "Go into business for yourself (Shoot finish)",
      blurb: "You don't go down. The office will hear it.",
    });
  }
  return out;
}

function keptPosition(call: LiveCall): RingPosition {
  const p = call.position;
  if (p === "center" || p === "corner" || p === "ropes" || p === "apron" || p === "floor" || p === "top-rope") return p;
  return "center";
}

function keptState(call: LiveCall): OpponentState {
  const s = call.opponentState;
  if (s === "fresh" || s === "standing" || s === "grounded" || s === "cornered" || s === "dazed") return s;
  return "fresh";
}

function keptStance(call: LiveCall): ExecutionStance {
  if (call.stance === "lay-it-in") return "lay-it-in";
  if (call.stance === "work-light") return "work-light";
  return "by-the-book";
}

function kept(call: LiveCall) {
  return {
    limbWork: call.limbWork ?? 0,
    limbIntent: (call.limbIntent === "work" || call.limbIntent === "pop" ? call.limbIntent : "") as "" | "work" | "pop",
    forgotLimb: Boolean(call.forgotLimb),
    oppBotched: Boolean(call.oppBotched),
    mainEvent: Boolean(call.mainEvent),
    usedPowder: Boolean(call.usedPowder),
    usedColor: Boolean(call.usedColor),
    usedReceipt: Boolean(call.usedReceipt),
    receiptNext: Boolean(call.receiptNext),
    finishCall: call.finishCall || ("" as const),
    trustDelta: call.trustDelta ?? 0,
    conditionCost: call.conditionCost ?? 0,
    freedom: call.freedom || ("leeway" as const),
    youLead: Boolean(call.youLead),
    bigShow: Boolean(call.bigShow),
    showKind: call.showKind,
    locker: call.locker ?? 0,
    chemistry: call.chemistry ?? 0,
    grudge: (call.grudge === "sandbag" || call.grudge === "stiff" ? call.grudge : "") as "" | "sandbag" | "stiff",
    grudgeSpent: Boolean(call.grudgeSpent),
    allyCover: Boolean(call.allyCover),
    allyUsed: Boolean(call.allyUsed),
    bondCover: Boolean(call.bondCover),
    cardSlot: call.cardSlot ?? "midcard",
    starStip: call.starStip ?? "standard",
    popcornDebt: Boolean(call.popcornDebt),
    falseFinishes: call.falseFinishes ?? 0,
    openerPenalized: Boolean(call.openerPenalized),
    dqFine: call.dqFine ?? 0,
    taped: Boolean(call.taped),
    promoId: call.promoId,
    gauntlet: call.gauntlet ? { stage: call.gauntlet.stage, stages: call.gauntlet.stages } : undefined,
    stance: keptStance(call),
    voltage: call.voltage ?? call.crowd ?? 40,
    limbStacks: call.limbStacks ?? 0,
    coil: call.coil ?? 0,
    stacksPaid: Boolean(call.stacksPaid),
    hand: call.hand?.map((card) => ({ ...card })),
    handBeat: call.handBeat,
    drawPile: call.drawPile?.slice(),
    discardPile: call.discardPile?.slice(),
    lastPlay: call.lastPlay ? { ...call.lastPlay } : undefined,
    broken: Boolean(call.broken),
    botchDrop: call.botchDrop ?? 0,
    rushed: Boolean(call.rushed),
    elapsedMinutes: call.elapsedMinutes ?? 0,
    bookedMinutes: call.bookedMinutes ?? call.minutes,
    control: call.control === "you" || call.control === "opponent" || call.control === "fifty-fifty" ? call.control : "fifty-fifty",
    position: keptPosition(call),
    opponentState: keptState(call),
    fire: call.fire ?? 0,
    comboChain: (call.comboChain ?? []).slice(),
    comboKeys: (call.comboKeys ?? []).slice(),
    wentIntoBusiness: Boolean(call.wentIntoBusiness),
    pinAttempt: call.pinAttempt ? { ...call.pinAttempt } : undefined,
    freeWind: call.freeWind ?? 0,
    flowBeat: call.flowBeat ?? 0,
    topBeats: call.topBeats ?? 0,
    goingHome: Boolean(call.goingHome),
    attackLogged: Boolean(call.attackLogged),
    resumeBeat: Boolean(call.resumeBeat),
    pendingPin: call.pendingPin === "you" || call.pendingPin === "opponent" ? call.pendingPin : undefined,
  };
}

function forceNext(call: LiveCall, you: Wrestler) {
  if (!call.receiptNext) return;
  const beat = call.beats[call.cursor + 1];
  if (!beat) {
    call.receiptNext = false;
    return;
  }
  call.beats[call.cursor + 1] = { ...beat, kind: "call", from: you.ringName };
  call.receiptNext = false;
}

function openFinish(call: LiveCall, you: Wrestler) {
  call.phase = "finish";
  call.choices = finishChoices(call, you);
  call.instruction = "The finish. One call.";
  call.instructionFrom = call.callerName;
}

function roomCopy(plan: RingPlan, freedom: StarFreedom, opp: Wrestler, school: boolean) {
  if (plan.callMode === "all") return "You call it. They follow. The finish was already decided.";
  if (plan.callMode === "one") return `${plan.caller === "you" ? "You have" : `${plan.callerName} has`} the match, except one spot they trust you to call. The finish stays on the card.`;
  if (plan.caller === "them") {
    return school
      ? `${opp.ringName} calls it. You worked the finish before the bell. In the ring, you follow.`
      : `${opp.ringName} calls it. You work what they call. The finish was already decided.`;
  }
  if (freedom === "script") return "The producer called this. Perform it. If something breaks, help fix it.";
  return "You walked the match before the bell. Follow it. If something breaks, help fix it.";
}

export function buildStarCall(s: GameSave, freedom: StarFreedom, rng: () => number): LiveCall | null {
  const match = s.match;
  const you = match ? s.wrestlers[match.player.wrestlerId] : null;
  const opp = match ? s.wrestlers[match.opponent.wrestlerId] : null;
  const promo = match ? s.promotions[match.promotionId] : null;
  if (!match || !you || !opp || !promo) return null;
  if (you.isPlayer) ensureRingDeck(you);
  const crew = crewOf(s, promo.id);
  const product = productOf(promo);
  const minutes = Math.max(6, Math.round(s.star?.booking?.minutes || 10));
  const school = s.phase === "school" || match.stipulation === "spar" || s.star?.booking?.kind === "spar";
  const place = school ? "class" : promo.size === "global" || promo.size === "national" ? "television" : "house show";
  const office = officeVoice(s, promo.id, school);
  const ask = match.bookedFinish === "do-the-job" || match.bookedFinish === "draw" ? match.bookedFinish : "go-over";
  const booking = s.star?.booking;
  const taped = Boolean(booking?.taped) && (you.injuredWeeks ?? 0) > 0;
  const plan = planRing(you, opp, product.id, minutes, freedom, s.star?.trust ?? 50, ask, office.name, taped ? hurtLimb(you) : undefined);
  const mode: LiveCall["mode"] = freedom === "open" ? "called" : freedom === "leeway" ? "hole" : "rehearsed";
  const voice = voiceOf(crew.play.voiceId);
  const map = roster(you, opp, place, minutes);
  const pending: string[] = [];
  const story = playerStory(s);
  const storyOpp = story ? storyOpponentId(s, story) : null;
  const storyLine = story && storyOpp === opp.id ? `${storyTonight(s)} ${story.question}` : story ? storyTonight(s) : "";
  if (crew.announcer && !school) {
    pending.push(say(crew.announcer, `The following contest is scheduled for one fall. ${you.ringName} versus ${opp.ringName}.`));
  }
  if (story && storyOpp === opp.id && !school) {
    pending.push(say(crew.play.name, `${chapterLabel(story.chapter)}. ${story.question}`));
  }
  pending.push(say(crew.play.name, school ? `Open mat. ${you.ringName} and ${opp.ringName}.` : fill(pick(rng, voice.open), map)));
  if (crew.color && rng() < 0.7) {
    const colorVoice = voiceOf(crew.color.voiceId);
    pending.push(say(crew.color.name, fill(pick(rng, colorVoice.tic), map)));
  }
  pending.push(
    `CROWD: ${
      booking?.cardSlot === "curtain-jerker"
        ? "The building is still filling in."
        : booking?.cardSlot === "popcorn-slot"
          ? "They're tired. Somebody has to wake them."
          : pick(rng, ["A pop for the entrances.", "They're in their seats. Waiting on the bell.", "One of them is already louder than the other."])
    }`,
  );
  const revealed = pending.splice(0, 1);
  const showKind = (s.star?.booking?.showKind ?? (place === "television" ? "tv" : "house")) as ShowKind;
  const known = s.star?.relations?.[opp.id];
  const chemistry = known && known.matches > 0 ? known.chemistry : 0;
  const bond = known?.bond ?? 0;
  let grudge: "" | "sandbag" | "stiff" = "";
  if (bond <= -25 && rng() < 0.3) {
    const hasComeback = plan.beats.some((b) => b.act === "comeback");
    grudge = hasComeback && rng() < 0.55 ? "sandbag" : "stiff";
  }
  const cardSlot = booking?.cardSlot ?? "midcard";
  const starStip = booking?.stipulation ?? "standard";
  let quality = clamp(clamp(48 + (you.stats.psychology - 50) * 0.2 + (opp.stats.psychology - 50) * 0.08, 30, 70) + chemistry, 8, 96);
  if (cardSlot === "popcorn-slot") quality = clamp(quality - 5, 8, 96);
  let crowd = match.crowd;
  if (cardSlot === "curtain-jerker") crowd = clamp(Math.round(crowd * 0.55), 8, 40);
  return {
    mode,
    roomLine: `${storyLine ? `${storyLine} ` : ""}${roomCopy(plan, freedom, opp, school)}${taped ? ` You're taped. Gas tank stops at 62. Blow-up is 36. The heat is ${limbWord(plan.limb)}.` : ""}${booking?.tentpoleKind === "gauntlet" ? " Gauntlet. Three stages. You stay in." : ""}`,
    storyLine,
    pbp: school ? (promo.id === "iva" ? "Doc Crowe" : office.name) : crew.play.name,
    color: school ? null : (crew.color?.name ?? null),
    voiceId: crew.play.voiceId,
    colorVoiceId: school ? null : (crew.color?.voiceId ?? null),
    promoId: promo.id,
    finishAsk: ask,
    productId: product.id,
    minutes,
    place,
    beats: plan.beats,
    cursor: 0,
    pending,
    revealed,
    phase: "talking",
    choices: [],
    quality,
    crowd,
    blown: false,
    finishing: false,
    caller: plan.caller,
    callerName: plan.callerName,
    youSide: plan.youSide,
    controlId: plan.controlId,
    shape: plan.shape,
    instruction: "",
    instructionFrom: "",
    after: "",
    conduct: 0,
    covered: false,
    hadAccident: false,
    limb: plan.limb,
    wind: taped ? Math.min(62, clamp(you.condition, 28, 100)) : clamp(you.condition, 28, 100),
    heatWord: "real",
    boysDelta: 0,
    limbWork: 0,
    limbIntent: "",
    forgotLimb: false,
    oppBotched: false,
    mainEvent: cardSlot === "main-event" || showKind === "event" || minutes >= 16,
    cardSlot,
    starStip,
    popcornDebt: cardSlot === "popcorn-slot",
    falseFinishes: 0,
    openerPenalized: false,
    dqFine: 0,
    taped,
    gauntlet: booking?.tentpoleKind === "gauntlet" ? { stage: 1, stages: 3 } : undefined,
    usedPowder: false,
    usedColor: false,
    usedReceipt: false,
    receiptNext: false,
    finishCall: "",
    trustDelta: 0,
    conditionCost: 0,
    freedom,
    youLead: leadOf(you, opp) === "you",
    bigShow: showKind === "tv" || showKind === "event",
    showKind,
    locker: s.star?.boys ?? 0,
    chemistry,
    grudge,
    grudgeSpent: false,
    allyCover: bond >= 30,
    allyUsed: false,
    bondCover: false,
    stance: "by-the-book",
    voltage: crowd,
    limbStacks: 0,
    coil: 0,
    stacksPaid: false,
    broken: false,
    botchDrop: 0,
    rushed: false,
    elapsedMinutes: 0,
    bookedMinutes: minutes,
    control: "fifty-fifty",
    position: "center",
    opponentState: "fresh",
    fire: 0,
    comboChain: [],
    freeWind: 0,
    flowBeat: 0,
    topBeats: 0,
    goingHome: false,
    attackLogged: false,
    resumeBeat: false,
  };
}

function pair(match: MatchState, wrestlers: Record<string, Wrestler>) {
  const you = wrestlers[match.player.wrestlerId];
  const opp = wrestlers[match.opponent.wrestlerId];
  return you && opp ? { you, opp } : null;
}

function bloodLegal(call: LiveCall) {
  return Boolean(call.bigShow) || call.starStip === "no-dq" || call.starStip === "cage";
}

function rulesDq(call: LiveCall) {
  const stip = call.starStip ?? "standard";
  return stip !== "no-dq" && stip !== "cage";
}

function noteSpot(call: LiveCall, spot: RingSpot) {
  const beat = call.beats[call.cursor];
  const act = beat?.act;
  if (call.cardSlot === "curtain-jerker" && (spot === "shine" || act === "shine")) {
    call.quality = clamp(call.quality + 4, 8, 96);
    call.crowd = clamp(call.crowd + 4, 8, 99);
  }
  if (call.popcornDebt) {
    const hot = spot === "high-spot" || spot === "signature" || spot === "color" || spot === "near-fall";
    if (hot) {
      call.quality = clamp(call.quality + 5, 8, 96);
      call.pending.push(say(call.pbp, "They opened hot. The tired crowd is up."));
    }
    call.popcornDebt = false;
  }
  if (act === "false" || spot === "near-fall") {
    call.falseFinishes = (call.falseFinishes ?? 0) + 1;
    if (call.cardSlot === "curtain-jerker" && (call.falseFinishes ?? 0) >= 2 && !call.openerPenalized) {
      call.openerPenalized = true;
      call.trustDelta = (call.trustDelta ?? 0) - 3;
      call.pending.push(say(call.pbp, "Another false finish on the opener."));
    }
  }
}

export interface BoothCall {
  actionLine: string;
  playByPlay: string;
  colorComment: string;
  crowdChant: string;
}

type BoothRoom = "tv" | "sport" | "indie" | "school";

function boothRoom(call: LiveCall): BoothRoom {
  if (call.place === "class" || call.promoId === "iva") return "school";
  const id = call.promoId || "";
  if (id === "wwa" || id === "aaw") return "tv";
  if (id === "jsw" || id === "ccw" || id === "nexus") return "sport";
  if (id === "frontier" || id === "steel" || id === "pacific" || id === "saloon") return "indie";
  if (call.productId === "sports" || call.productId === "strong" || call.productId === "workrate") return "sport";
  if (call.productId === "spectacle" || call.productId === "entertainment" || call.productId === "cinematic") return "tv";
  if (call.productId === "developmental") return "school";
  return "indie";
}

function crowdChant(call: LiveCall, kind: "spot" | "botch" | "rest" | "blood" | "finish"): string {
  const voltage = call.voltage ?? call.crowd ?? 0;
  const room = boothRoom(call);
  if (kind === "botch") return voltage >= 50 ? "YOU F'D UP! YOU F'D UP!" : "[Awkward hush over the arena]";
  if (kind === "blood") return voltage >= 70 ? "EC-DUB! EC-DUB!" : "YOU SICK FUCK!";
  if (kind === "rest" && (call.productId === "lucha" || call.productId === "viral")) return "BORING! BORING!";
  if (room === "school") return voltage >= 80 ? "[The class is up.]" : "[Mats. A few claps.]";
  if (voltage >= 80) {
    const hot = ["THIS IS AWESOME! *clap-clap-clapclapclap*", "FIGHT FOREVER!", "[Standing ovation in the building]"];
    return hot[Math.abs(Math.round(voltage) + (call.cursor || 0)) % hot.length]!;
  }
  if (kind === "finish") return voltage >= 50 ? "That was the one!" : "[Polite. They wanted more.]";
  if (voltage >= 50) return room === "sport" ? "Fight!" : "They're with it.";
  if (voltage >= 25) return "[A murmur in the bleachers]";
  return "[Sitting on their hands]";
}

function actionFor(call: LiveCall, spot: RingSpot, extra?: string) {
  const limb = limbWord(call.limb || "arm");
  const named = extra?.split(".")[0]?.trim() ?? "";
  const title = named.length > 2 && named.length < 90 ? named : "";
  if (spot === "rest") return `Chinlock on ${limb}. You're stealing gas. The town can see you breathing.`;
  if (spot === "color") return `You get color. Hardway. The third row can see ${limb}.`;
  if (spot === "near-fall") return title ? `${title}. Two. A kick. You do not go home.` : `Two. A kick. You do not go home.`;
  if (spot === "signature") return title ? `You hit ${title}. That's the one they paid for.` : "You hit the move they know. Then you get out of the way of the finish.";
  if (spot === "high-spot") return title ? `${title}. You leave your feet. The cheap seats have it.` : "You leave your feet. One spot for the cheap seats. Don't live up there.";
  if (spot === "heat") return title ? `${title}. You're on ${limb}. Make them hate the right person.` : `You're on ${limb}. Club, thumb, the rope. The heat has a point.`;
  if (spot === "hope") return `A hope spot. One window. ${limb[0]!.toUpperCase()}${limb.slice(1)} still doesn't work.`;
  if (spot === "bit") return "A bit in the middle of the hold. If it dies, the finish dies with it.";
  if (title) return `${title}. You snap into it and stay on ${limb}.`;
  return `Collar and elbow. You feel them out. ${limb} is already the story.`;
}

function spotBooth(call: LiveCall, spot: RingSpot, you: Wrestler, opp: Wrestler, extra?: string): BoothCall {
  const room = boothRoom(call);
  const limb = limbWord(call.limb || "arm");
  const hot = (call.voltage ?? 0) >= 80;
  const gassed = (call.wind ?? 80) < 36;
  let playByPlay = "";
  let colorComment = "";
  if (room === "school") {
    playByPlay =
      spot === "high-spot" ? "Tuck your chin!" : spot === "heat" || spot === "rest" ? `Feed left, kid, always feed left! Stay on ${limb}.` : spot === "chain" || spot === "lockup" || spot === "shine" ? "Quit looking at the mat!" : "Hit the mark. Don't show off.";
    colorComment = gassed ? "You're blown up. Short holds. Breathe." : `That's ${limb}. Sell it like it's shot.`;
  } else if (room === "tv") {
    playByPlay =
      spot === "near-fall"
        ? `${you.ringName} — this could be it! Kickout! The finish is still out there!`
        : spot === "heat"
          ? `${opp.ringName} is in trouble. ${you.ringName} is living on ${limb}.`
          : spot === "signature"
            ? `${you.ringName} with the one this building paid to see!`
            : `${you.ringName} and ${opp.ringName}. The story is ${limb}.`;
    colorComment =
      you.alignment === "heel"
        ? `Let ${you.ringName} work. That's what a heel is for.`
        : spot === "rest"
          ? "It's a rest hold. Don't call it a rest hold."
          : hot
            ? "The building is gone. Protect the finish."
            : `Watch ${limb}. That's the psychology. If they leave it, the finish has nothing.`;
  } else if (room === "sport") {
    playByPlay =
      spot === "rest"
        ? `${you.ringName} grabbing a hold. Stamina. The gas tank is the story.`
        : spot === "near-fall"
          ? `Near-fall. Fighting spirit from ${opp.ringName}. Not the finish.`
          : `${you.ringName} targeting ${limb}. Limb damage. This is a fight.`;
    colorComment = gassed ? "The gas is gone. You can see the breaths." : `Accumulated damage on ${limb}. It pays at the finish, or it was a waste.`;
  } else {
    playByPlay = `Ringside. ${you.ringName} and ${opp.ringName}. Front row wants them to get to it.`;
    colorComment = spot === "high-spot" ? "Chair just scraped. The boys at ringside are up." : `Cornerman's yelling. Stay on ${limb}.`;
  }
  if (extra && room !== "school" && extra.length < 140 && !colorComment.includes(extra)) colorComment = `${colorComment} ${extra}`;
  const kind = spot === "color" ? "blood" : spot === "rest" ? "rest" : "spot";
  return { actionLine: actionFor(call, spot, extra), playByPlay, colorComment, crowdChant: crowdChant(call, kind) };
}

function botchBooth(call: LiveCall, line: string): BoothCall {
  const room = boothRoom(call);
  const playByPlay =
    room === "school" ? "Stop. You missed the mark." : room === "sport" ? "That didn't connect. The sequence broke." : room === "tv" ? "Didn't get all of it!" : "They blew it. The front row saw the whole thing.";
  const colorComment =
    room === "school" ? "Tuck your chin and run it back!" : room === "tv" ? "Sell it. Make the miss the story. I've seen worse." : room === "sport" ? "Blown exchange. The damage report just got honest." : "Cornerman's got his head in his hands.";
  return {
    actionLine: line || "The spot comes apart. Somebody isn't where they were supposed to be.",
    playByPlay,
    colorComment,
    crowdChant: crowdChant(call, "botch"),
  };
}

function transitionBooth(call: LiveCall, act: RingAct): BoothCall {
  const room = boothRoom(call);
  const limb = limbWord(call.limb || "arm");
  const bark: Record<RingAct, string> = {
    shine: "Shine. Give them somebody to care about.",
    cutoff: "Cutoff. The match changes hands.",
    heat: `Heat. Stay on ${limb}.`,
    hope: "Hope spot. A taste. Not the comeback.",
    comeback: "Comeback. This is what the heat was for.",
    false: "False finish. Two. Not the three.",
  };
  const school: Record<RingAct, string> = {
    shine: "Shine. Don't give the match away.",
    cutoff: "They cut you off. Sell it. Don't fight out.",
    heat: `Heat. ${limb}. Don't shake it off.`,
    hope: "One hope spot. Then get back in trouble.",
    comeback: "Fire up. Then get out of the way.",
    false: "Kick out. This is not the finish.",
  };
  const line = room === "school" ? school[act] : bark[act];
  return {
    actionLine: line,
    playByPlay: room === "school" ? line : room === "sport" ? `${ACT_LABEL[act]}. Watch the gas and watch ${limb}.` : room === "indie" ? `${ACT_LABEL[act]}. Ringside just shifted.` : `${ACT_LABEL[act]}. Here we go.`,
    colorComment: room === "tv" ? `If they lose ${limb} here, the finish is a pop with no story.` : room === "sport" ? "Points, damage, gas. That's the match." : room === "school" ? "Eyes up." : "Front row's still here. Don't lose them.",
    crowdChant: crowdChant(call, "spot"),
  };
}

function finishBooth(call: LiveCall, you: Wrestler, opp: Wrestler, winner: Wrestler | null): BoothCall {
  const room = boothRoom(call);
  const move = winner?.finisherMove || winner?.finisher || "the finish";
  if (!winner) {
    return {
      actionLine: "The bell. Broadway. Nobody leaves with it.",
      playByPlay: room === "school" ? "Time. Shake hands." : "Time-limit draw. Broadway. The building wanted a winner.",
      colorComment: room === "sport" ? "Even on the card. Neither one spent the gas for a finish." : "That's a broadway. Don't apologize for it.",
      crowdChant: crowdChant(call, "finish"),
    };
  }
  const job = winner.id === you.id ? opp : you;
  return {
    actionLine: `${winner.ringName} hits ${move}. ${job.ringName} does the job.`,
    playByPlay:
      room === "school"
        ? "That's the finish. Hold the pin."
        : room === "sport"
          ? `${move}. Fighting spirit ends there. ${winner.ringName} goes over.`
          : room === "indie"
            ? `${move}! The front row felt that one. ${winner.ringName} goes over.`
            : `${winner.ringName} with ${move}! That's the finish!`,
    colorComment: call.blown ? "They weren't where they were supposed to be. The finish still got called." : `${limbWord(call.limb || "arm")} was the story. The finish ran through it, or it didn't.`,
    crowdChant: crowdChant(call, call.blown ? "botch" : "finish"),
  };
}

function emitBooth(call: LiveCall, booth: BoothCall) {
  const room = boothRoom(call);
  call.pending.push(`RING: ${booth.actionLine}`);
  call.pending.push(`${call.pbp}: ${booth.playByPlay}`);
  if (room === "school") {
    if (booth.colorComment) call.pending.push(`${call.pbp}: ${booth.colorComment}`);
    call.pending.push(`CROWD: ${booth.crowdChant}`);
    return;
  }
  const colorName = call.color || call.pbp;
  if (booth.colorComment) call.pending.push(`${colorName}: ${booth.colorComment}`);
  call.pending.push(`CROWD: ${booth.crowdChant}`);
}

function enqueueSpot(call: LiveCall, spot: RingSpot, you: Wrestler, opp: Wrestler, rng: () => number, extra?: string) {
  emitBooth(call, spotBooth(call, spot, you, opp, extra));
  const delta = fitOf(call.productId, spot) + (spot === "high-spot" && call.minutes <= 8 ? -4 : 0);
  call.quality = clamp(call.quality + delta, 8, 96);
  call.crowd = clamp(call.crowd + (delta >= 4 ? irand(rng, 2, 6) : delta < 0 ? irand(rng, -6, -1) : irand(rng, -1, 3)), 8, 99);
  noteSpot(call, spot);
}

function winnerOf(call: LiveCall, you: Wrestler, opp: Wrestler) {
  if (call.finishCall === "shoot" || call.finishCall === "audible") return you.id;
  if (call.finishCall === "protect") return opp.id;
  if (call.finishAsk === "draw") return call.blown ? opp.id : null;
  if (call.finishAsk === "go-over") return call.blown ? opp.id : you.id;
  return call.blown ? you.id : opp.id;
}

function minutesFor(flow?: FlowKind) {
  if (flow === "finisher" || flow === "payoff-corner" || flow === "setup-top" || flow === "setup-floor") return 2.5;
  if (flow === "bump" || flow === "sell-limb" || flow === "feed" || flow === "trade" || flow === "cheap" || flow === "hope" || flow === "fire-up" || flow === "no-sell" || flow === "duck-ropes") return 1;
  return 1.5;
}

function addMinutes(call: LiveCall, minutes: number) {
  const booked = call.bookedMinutes ?? call.minutes ?? 10;
  const before = call.elapsedMinutes ?? 0;
  const next = Math.min(booked, Math.round((before + minutes) * 2) / 2);
  call.elapsedMinutes = next;
  const remainBefore = booked - before;
  const remain = booked - next;
  if (!call.goingHome && remainBefore > 3 && remain <= 3) {
    call.goingHome = true;
    call.control = "fifty-fifty";
    call.pending.push("RING: GOING HOME — CLOSING STRETCH!");
  }
}

function syncStory(call: LiveCall) {
  const total = call.beats.length;
  if (!total) return;
  const booked = call.bookedMinutes ?? call.minutes ?? 10;
  const frac = Math.max(0, Math.min(0.999, (call.elapsedMinutes ?? 0) / Math.max(1, booked)));
  call.cursor = Math.min(total - 1, Math.floor(frac * total));
}

function timeLeft(call: LiveCall) {
  return (call.elapsedMinutes ?? 0) + 0.01 < (call.bookedMinutes ?? call.minutes ?? 10);
}

function chainMove(call: LiveCall, title: string, cardKey?: string) {
  const keys = [...(call.comboKeys ?? []), cardKey ?? ""];
  const named = comboFor(keys[keys.length - 2], keys[keys.length - 1]);
  if (named) {
    call.voltage = clamp((call.voltage ?? 0) + 10, 0, 100);
    call.crowd = clamp(call.crowd + 5, 8, 99);
    call.pending.push(say(call.pbp, `${named.comboName}. That's ${named.ringName}'s sequence.`));
  }
  call.comboKeys = keys.slice(-2);
  const chain = [...(call.comboChain ?? []), title];
  if (chain.length >= 3) {
    call.voltage = clamp((call.voltage ?? 0) + 8, 0, 100);
    call.crowd = clamp(call.crowd + 4, 8, 99);
    call.comboChain = [];
    call.pending.push(say(call.pbp, "Three straight. The building answers."));
    return;
  }
  call.comboChain = chain;
}

function offenseFlow(flow?: FlowKind) {
  return (
    flow === "setup-mat" ||
    flow === "setup-corner" ||
    flow === "setup-apron" ||
    flow === "setup-ropes" ||
    flow === "setup-floor" ||
    flow === "setup-top" ||
    flow === "payoff-limb" ||
    flow === "payoff-corner" ||
    flow === "payoff-dazed" ||
    flow === "signature" ||
    flow === "finisher" ||
    flow === "trade" ||
    flow === "chain" ||
    flow === "duck-ropes" ||
    flow === "cheap"
  );
}

function flowCard(i: number, card: Omit<SpotCard, "id">): SpotCard {
  return { id: `f${i}`, ...card };
}

function dealFlow(call: LiveCall, you: Wrestler, opp: Wrestler, rng: () => number): SpotCard[] {
  const control: RingControl = call.control || "fifty-fifty";
  void opp;
  const limb = (call.limb || "arm") === "knee" ? "Knee" : (call.limb || "arm") === "back" ? "Back" : (call.limb || "arm") === "ribs" ? "Ribs" : "Arm";
  const sig = you.signatureMove?.trim() || you.signature || "the signature";
  const fin = you.finisherMove?.trim() || you.finisher || "the finisher";
  const state = call.opponentState || "fresh";
  const pos = call.position || "center";
  const base = (flow: FlowKind, title: string, category: SpotCard["category"], wind: number, volt: number, botch: number, spot: RingSpot, hot = false, limbBonus = false): Omit<SpotCard, "id"> => ({
    title,
    category,
    windCost: wind,
    voltageDelta: volt,
    botchChance: botch,
    limbBonus,
    hot,
    flow,
    spot,
  });
  let cards: Omit<SpotCard, "id">[] = [];
  if (control === "you") {
    const setups: Omit<SpotCard, "id">[] = [
      base("setup-mat", "Snapmare to the Mat", "chain", 6, 4, 0.05, "chain"),
      base("setup-corner", "Whip into the Turnbuckles", "chain", 7, 5, 0.06, "chain"),
      base("setup-apron", "Clubbing Forearms on the Apron", "heat-tactic", 8, 6, 0.08, "heat"),
      base("setup-ropes", "Irish Whip to the Ropes", "chain", 6, 5, 0.05, "chain"),
      base("setup-floor", "Out to the Floor", "high-spot", 10, 8, 0.12, "high-spot"),
      base("setup-top", "Up to the Top Rope", "high-spot", 8, 6, 0.1, "high-spot"),
    ];
    const grounded = state === "grounded";
    const cornered = state === "cornered" || pos === "corner";
    const dazed = state === "dazed";
    const payoff = dazed
      ? base("finisher", fin, "signature", 11, 12, 0.12, "signature", true)
      : grounded
        ? base("payoff-limb", `Figure-Four / Work the ${limb}`, "limb", 7, 6, 0.06, "chain", true, true)
        : cornered
          ? base("payoff-corner", "Avalanche Superplex", "high-spot", 12, 11, 0.16, "high-spot", state === "cornered" || pos === "corner")
          : pos === "top-rope"
            ? base("payoff-dazed", "Dive off the Top", "high-spot", 12, 11, 0.16, "high-spot", true)
            : base("signature", sig, "signature", 10, 8, 0.1, "signature");
    const feed = base("feed", "Feed Opponent a Cutoff / Let Them Get Heat", "rest-hold", -8, 2, 0.03, "rest");
    const start = (call.flowBeat ?? 0) % setups.length;
    const rotated = [...setups.slice(start), ...setups.slice(0, start)];
    const setupPick = rotated
      .filter((card) =>
        card.flow === "setup-corner"
          ? pos !== "corner"
          : card.flow === "setup-apron"
            ? pos !== "apron"
            : card.flow === "setup-top"
              ? pos !== "top-rope"
              : card.flow === "setup-floor"
                ? pos !== "floor"
                : card.flow === "setup-ropes"
                  ? pos !== "ropes"
                  : true,
      )
      .slice(0, 2);
    cards = [...setupPick, payoff, feed];
  } else if (control === "opponent") {
    const hope = (call.fire ?? 0) >= 80
      ? base("fire-up", "FIRE UP! (Trigger the Comeback)", "signature", 0, 15, 0.08, "signature", true)
      : base("hope", "Hope Spot / Flash Counter", "chain", 6, 6, 0.1, "hope");
    cards = [
      base("bump", "Take a Big Flat-Back Bump", "high-spot", 4, 10, 0.04, "high-spot"),
      base("sell-limb", `Sell the Target ${limb} Screaming`, "limb", -6, 8, 0.03, "heat", false, true),
      hope,
      base("no-sell", "No-Sell & Stiff Counter (Go Into Business)", "heat-tactic", 8, 4, 0.14, "heat"),
    ];
  } else {
    cards = [
      base("trade", "Trade Forearms in the Center", "chain", 7, 6, 0.07, "chain"),
      base("chain", "Chain Wrestling Sequence", "chain", 6, 5, 0.05, "chain"),
      base("duck-ropes", "Duck the Line & Hit the Ropes", "high-spot", 8, 7, 0.09, "high-spot"),
      base("cheap", "Cheap Thumb to the Eye", "heat-tactic", 5, 6, 0.08, "heat"),
    ];
  }
  const dealt = cards.slice(0, 4).map((card, i) => flowCard(i, card));
  const preferred: FlowKind =
    control === "opponent"
      ? "sell-limb"
      : control === "fifty-fifty"
        ? call.productId === "sports" || call.productId === "strong" || call.productId === "workrate"
          ? "chain"
          : "trade"
        : (call.topBeats ?? 0) >= 2
          ? "feed"
          : (dealt.find((card) => card.hot)?.flow ?? dealt[0]?.flow ?? "feed");
  const walked = dealt.find((card) => card.flow === preferred) ?? dealt[0];
  if (walked) {
    walked.walked = true;
    walked.called = call.freedom === "script" && !call.youLead;
  }
  return dealt;
}

function applyFlow(call: LiveCall, card: SpotCard, you: Wrestler, opp: Wrestler, rng: () => number) {
  const flow = card.flow;
  if (!flow) return;
  const big = Boolean(call.goingHome) || call.beats[call.cursor]?.act === "false" || (call.voltage ?? 0) >= 80;
  if (offenseFlow(flow)) chainMove(call, card.title, card.cardKey);
  if (flow === "setup-mat") {
    call.position = "center";
    call.opponentState = "grounded";
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "setup-corner") {
    call.position = "corner";
    call.opponentState = "cornered";
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "setup-apron") {
    call.position = "apron";
    call.opponentState = "standing";
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "setup-ropes") {
    call.position = "ropes";
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "setup-floor") {
    call.position = "floor";
    call.opponentState = "standing";
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "setup-top") {
    call.position = "top-rope";
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "payoff-limb") {
    call.position = "center";
    call.limbStacks = Math.min(4, (call.limbStacks ?? 0) + 1);
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "payoff-corner") {
    call.opponentState = "dazed";
    call.position = "corner";
    call.voltage = clamp((call.voltage ?? 0) + 4, 0, 100);
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "payoff-dazed" || flow === "signature" || flow === "finisher") {
    call.opponentState = "grounded";
    call.position = "center";
    call.topBeats = (call.topBeats ?? 0) + 1;
  } else if (flow === "feed") {
    call.control = "opponent";
    call.attackLogged = false;
    call.topBeats = 0;
    call.comboChain = [];
    call.trustDelta = (call.trustDelta ?? 0) + 4;
    call.opponentState = "standing";
    call.position = "center";
  } else if (flow === "bump") {
    call.conditionCost = (call.conditionCost ?? 0) + 5;
    call.fire = Math.min(100, (call.fire ?? 0) + 25);
    call.trustDelta = (call.trustDelta ?? 0) + 2;
    call.comboChain = [];
    call.position = "center";
    if (big) call.pendingPin = "opponent";
  } else if (flow === "sell-limb") {
    call.fire = Math.min(100, (call.fire ?? 0) + 20);
    call.comboChain = [];
    if (big) call.pendingPin = "opponent";
  } else if (flow === "hope") {
    const stat = Math.max(you.stats.technical, you.stats.aerial);
    const ok = passes(rng, stat);
    if (ok && (call.fire ?? 0) >= 60) {
      call.control = "you";
      call.opponentState = "dazed";
      call.attackLogged = false;
      call.topBeats = 0;
      call.comboChain = [];
      call.pending.push(say(call.pbp, "Hope spot. They take it back."));
    } else if (!ok) {
      call.quality = clamp(call.quality - 2, 8, 96);
      call.pending.push(say(call.pbp, "The hope spot dies. Still underneath."));
    }
  } else if (flow === "fire-up") {
    call.fire = Math.max(0, (call.fire ?? 0) - 80);
    call.control = "you";
    call.opponentState = "dazed";
    call.freeWind = 2;
    call.attackLogged = false;
    call.topBeats = 0;
    call.comboChain = [];
    call.position = "center";
    call.pending.push(say(call.pbp, "They fire up. The next two are free."));
  } else if (flow === "no-sell") {
    call.control = "you";
    call.quality = clamp(call.quality - 6, 8, 96);
    call.boysDelta += 8;
    call.opponentState = "standing";
    call.attackLogged = false;
    call.topBeats = 0;
    call.comboChain = [];
    bumpHeat(call, "cheap");
    call.pending.push(say(call.pbp, "No-sell. They took the match without selling."));
  } else if (flow === "trade") {
    call.position = "center";
    call.control = you.stats.power + you.stats.toughness >= opp.stats.power + opp.stats.toughness ? "you" : "opponent";
    if (call.control === "opponent") {
      call.attackLogged = false;
      call.comboChain = [];
    }
  } else if (flow === "chain") {
    call.position = "center";
    call.control = you.stats.technical >= opp.stats.technical ? "you" : "opponent";
    if (call.control === "opponent") {
      call.attackLogged = false;
      call.comboChain = [];
    }
  } else if (flow === "duck-ropes") {
    call.position = "ropes";
    call.control = "you";
    call.opponentState = "standing";
  } else if (flow === "cheap") {
    call.control = "you";
    call.position = "center";
    bumpHeat(call, "cheap");
    if (rulesDq(call)) call.dqFine = (call.dqFine ?? 0) + 40;
  }
}

function pinChoices(call: LiveCall, by: "you" | "opponent"): LiveCall["choices"] {
  if (by === "you") {
    const home = Boolean(call.goingHome);
    return [
      { id: "hold-cover", label: "Hold the Cover", blurb: home && call.finishAsk !== "do-the-job" ? "Closing stretch. This can be the three." : "They kick. It's a near-fall, not the finish." },
      { id: "steal", label: "Hook the Tights / Shoot Pin (Steal the Finish)", blurb: home ? "Closing stretch. You can take it." : "Too early. They kick out. The boys hear it." },
    ];
  }
  const ready = (call.elapsedMinutes ?? 0) >= (call.bookedMinutes ?? call.minutes ?? 10) * 0.6;
  return [
    { id: "kick-1", label: "Kick Out at 1! (Fighting Spirit)", blurb: (call.fire ?? 0) >= 40 ? "Costs 40 fire and 10 gas." : "You don't have the fire. You'll be late." },
    { id: "kick-2", label: "2.99 Shoulder Up! (False Finish Drama)", blurb: ready ? "The near-fall. The building explodes." : "Too early. It won't mean what you want." },
    { id: "rope", label: "Drape Foot on the Bottom Rope", blurb: "No gas. You're in the ropes. Heel heat." },
    { id: "job", label: "Stay Down (Do the Job)", blurb: "Three. The match is over." },
  ];
}

function openPin(call: LiveCall, by: "you" | "opponent") {
  const move = by === "you" ? (call.pinAttempt?.moveUsed ?? "a cover") : "their cover";
  call.pinAttempt = { by, moveUsed: move, danger: by === "opponent" ? 2 : 1, count: 0 };
  call.hand = [];
  call.handBeat = -1;
  call.phase = "perform";
  call.choices = pinChoices(call, by);
  call.instruction = `${clockLine(call)} ${by === "opponent" ? "They're covering you. Survive the count." : "You hooked the leg. Call the count."}`;
  call.instructionFrom = call.callerName;
}

function endFromPin(call: LiveCall, you: Wrestler, opp: Wrestler, rng: () => number, finish: "protect" | "shoot" | "business") {
  call.finishCall = finish;
  call.elapsedMinutes = call.bookedMinutes ?? call.minutes;
  call.finishing = true;
  call.pinAttempt = undefined;
  call.pendingPin = undefined;
  call.hand = undefined;
  enqueueFinish(call, you, opp, rng);
  call.phase = "talking";
}

function escapePin(call: LiveCall, line: string) {
  call.pinAttempt = undefined;
  call.pendingPin = undefined;
  call.hand = undefined;
  call.flowBeat = (call.flowBeat ?? 0) + 1;
  call.opponentState = "standing";
  call.pending.push(say(call.pbp, line));
  call.phase = "talking";
  syncStory(call);
}

function resolvePin(call: LiveCall, id: string, you: Wrestler, opp: Wrestler, rng: () => number) {
  const pin = call.pinAttempt;
  if (!pin) return false;
  const home = Boolean(call.goingHome);
  if (pin.by === "you") {
    if (id !== "hold-cover" && id !== "steal") return false;
    if (id === "steal" && home) {
      call.pending.push(say(call.pbp, "Handful of tights. They steal the three."));
      endFromPin(call, you, opp, rng, "shoot");
      return true;
    }
    if (id === "hold-cover" && home && call.finishAsk !== "do-the-job") {
      call.pending.push(say(call.pbp, "One. Two. Three. That's the finish."));
      endFromPin(call, you, opp, rng, "business");
      return true;
    }
    if (id === "steal") {
      call.boysDelta += 6;
      call.trustDelta = (call.trustDelta ?? 0) - 4;
    }
    const hot = home || id === "steal";
    call.voltage = clamp((call.voltage ?? 0) + (hot ? 18 : 10), 0, 100);
    call.crowd = clamp(call.crowd + (hot ? 8 : 4), 8, 99);
    call.falseFinishes = (call.falseFinishes ?? 0) + 1;
    if (hot) call.pending.push("CROWD: TWO AND NINE-TENTHS! THIS BUILDING IS UNGLUED!");
    escapePin(call, hot ? "2.99. The building explodes. Not the finish." : "Two. Kickout. The finish is still out there.");
    return true;
  }
  if (id !== "job" && id !== "rope" && id !== "kick-1" && id !== "kick-2") return false;
  if (id === "job") {
    call.pending.push(say(call.pbp, "They stay down. One. Two. Three."));
    endFromPin(call, you, opp, rng, "protect");
    return true;
  }
  if (id === "rope") {
    call.position = "ropes";
    bumpHeat(call, "cheap");
    if (you.alignment === "face") call.quality = clamp(call.quality - 2, 8, 96);
    escapePin(call, "Foot on the rope. The count breaks.");
    return true;
  }
  if (id === "kick-1" && (call.fire ?? 0) >= 40) {
    call.fire = Math.max(0, (call.fire ?? 0) - 40);
    call.wind = clamp((call.wind ?? 80) - 10, 0, windCeil(call));
    const sport = call.productId === "strong" || call.productId === "workrate" || call.productId === "sports";
    if (sport) {
      call.quality = clamp(call.quality + 4, 8, 96);
      call.voltage = clamp((call.voltage ?? 0) + 8, 0, 100);
    }
    escapePin(call, sport ? "Kickout at one. This town pays for that." : "Kickout at one.");
    return true;
  }
  const ready = (call.elapsedMinutes ?? 0) >= (call.bookedMinutes ?? call.minutes ?? 10) * 0.6;
  if (id === "kick-2" && ready) {
    call.voltage = clamp((call.voltage ?? 0) + 18, 0, 100);
    call.crowd = clamp(call.crowd + 8, 8, 99);
    call.falseFinishes = (call.falseFinishes ?? 0) + 1;
    call.pending.push("CROWD: TWO AND NINE-TENTHS! THIS BUILDING IS UNGLUED!");
    escapePin(call, "2.99. Shoulder up. The building comes apart.");
    return true;
  }
  call.voltage = clamp((call.voltage ?? 0) + 4, 0, 100);
  escapePin(call, id === "kick-1" ? "Not enough fire. The shoulder comes up at two." : "Too early for 2.99. They kick at two and it doesn't mean much.");
  return true;
}

function advance(call: LiveCall, minutes = 0) {
  if (minutes > 0) addMinutes(call, minutes);
  call.flowBeat = (call.flowBeat ?? 0) + 1;
  call.handBeat = undefined;
  call.attackLogged = false;
  syncStory(call);
  const g = call.gauntlet;
  if (!g) return;
  const booked = call.bookedMinutes ?? call.minutes ?? 10;
  const frac = Math.max(0, Math.min(1, (call.elapsedMinutes ?? 0) / Math.max(1, booked)));
  const stage = Math.min(g.stages, Math.floor(frac * g.stages) + 1);
  if (stage <= g.stage) return;
  g.stage = stage;
  emitBooth(call, {
    actionLine: `Stage ${stage} of ${g.stages}. A fresh body. You're still in.`,
    playByPlay: "New body. The one who stayed just gave up eight on the gas tank.",
    colorComment: "Survival. Don't spend the finish on the middle stage.",
    crowdChant: crowdChant(call, "spot"),
  });
  call.wind = clamp((call.wind ?? 80) - 8, 0, windCeil(call));
}

function enqueueFinish(call: LiveCall, you: Wrestler, opp: Wrestler, _rng: () => number) {
  const winnerId = winnerOf(call, you, opp);
  const winner = winnerId === you.id ? you : winnerId === opp.id ? opp : null;
  emitBooth(call, finishBooth(call, you, opp, winner));
  call.quality = clamp(call.quality + (call.blown ? -8 : 4), 8, 96);
}

function applyGrudge(call: LiveCall, act: RingAct) {
  if (call.grudgeSpent || !call.grudge) return;
  const sandbag = call.grudge === "sandbag" && act === "comeback";
  const stiff = call.grudge === "stiff" && (act === "heat" || act === "cutoff");
  if (!sandbag && !stiff) return;
  call.grudgeSpent = true;
  if (sandbag) {
    call.wind = clamp((call.wind ?? 80) - 14, 0, windCeil(call));
    call.conditionCost = (call.conditionCost ?? 0) + 6;
    call.revealed.push("SPOT: They sandbagged the comeback.");
    call.instruction = `${call.instruction} They sandbagged the comeback.`;
  } else {
    call.wind = clamp((call.wind ?? 80) - 10, 0, windCeil(call));
    call.conditionCost = (call.conditionCost ?? 0) + 8;
    call.revealed.push("SPOT: Stiff. That wasn't a work shot.");
    call.instruction = `${call.instruction} They're working stiff.`;
  }
}

const CAT_STAT: Record<SpotCategory, { wind: number; volt: number; botch: number; q: number }> = {
  chain: { wind: 6, volt: 5, botch: 0.05, q: 3 },
  limb: { wind: 7, volt: 3, botch: 0.06, q: 2 },
  "high-spot": { wind: 12, volt: 11, botch: 0.16, q: 4 },
  "heat-tactic": { wind: 8, volt: 7, botch: 0.09, q: 3 },
  signature: { wind: 11, volt: 10, botch: 0.13, q: 5 },
  "rest-hold": { wind: 2, volt: 2, botch: 0.03, q: 1 },
};

const CAT_WORD: Record<SpotCategory, string> = {
  chain: "Chain",
  limb: "Limb",
  "high-spot": "High spot",
  "heat-tactic": "Heat",
  signature: "Signature",
  "rest-hold": "Rest hold",
};

const PLAN_CAT: Partial<Record<RingSpot, SpotCategory>> = {
  lockup: "chain",
  shine: "chain",
  heat: "heat-tactic",
  chain: "chain",
  hope: "chain",
  rest: "rest-hold",
  "high-spot": "high-spot",
  "near-fall": "signature",
  color: "heat-tactic",
  bit: "heat-tactic",
  signature: "signature",
};

const STANCE_META: Record<ExecutionStance, { label: string; blurb: string }> = {
  "by-the-book": { label: "By the book", blurb: "Baseline wind. Baseline botch. The office notices if you hit it." },
  "lay-it-in": { label: "Lay it in", blurb: "Snug. More voltage. More wind. More chance it comes apart." },
  "work-light": { label: "Work light", blurb: "Save the wind. The building gets less of the spot." },
};

function stanceOf(call: LiveCall): ExecutionStance {
  return call.stance === "lay-it-in" || call.stance === "work-light" ? call.stance : "by-the-book";
}

export function beatJob(call: LiveCall) {
  if (call.phase === "finish" || call.goingHome) return "The finish. The building has to be ready.";
  const act = call.beats[call.cursor]?.act;
  if (act === "heat" || act === "cutoff") return "Heat. Wear the limb. Save the finish.";
  if (act === "hope") return "Hope. Sell it. The fire you bank comes back later.";
  if (act === "comeback") return "Comeback. Spend the fire.";
  if (act === "false") return "Near fall. Don't go home yet.";
  return "Feel-out. Tie up. Save the big spots.";
}

export function opponentIntent(call: LiveCall, oppName: string) {
  if (call.pinAttempt?.by === "opponent") return `${oppName} has the cover. The count is live.`;
  if (call.control === "opponent") {
    if ((call.fire ?? 0) >= 60) return `${oppName} is pouring it on. Sell, or look for the hope spot.`;
    return `${oppName} has the heat. They want you down.`;
  }
  if (call.goingHome || call.phase === "finish") return `${oppName} is looking for the finish.`;
  if (call.opponentState === "dazed") return `${oppName} is dazed. A cover is there if the sheet allows it.`;
  if (call.opponentState === "grounded") return `${oppName} is down. They will try to beat the count.`;
  if (call.control === "you") return `${oppName} is selling. They will try to cut you off.`;
  return `${oppName} wants the tie-up.`;
}

export function voltageWord(n: number) {
  if (n >= 90) return "Roof Blown Off";
  if (n >= 75) return "On Their Feet";
  if (n >= 50) return "Invested";
  if (n >= 25) return "Murmur in the Bleachers";
  return "Sitting on Their Hands";
}

function catsFor(act: RingAct, you: Wrestler): SpotCategory[] {
  if (you.style === "technician" && act === "shine") return ["chain", "limb", "rest-hold", "signature"];
  if (you.style === "brawler" && act === "heat") return ["heat-tactic", "limb", "rest-hold", "chain"];
  if (you.style === "powerhouse" && act === "comeback") return ["signature", "chain", "limb", "rest-hold"];
  if (you.alignment === "heel" && act === "cutoff") return ["heat-tactic", "limb", "rest-hold", "chain"];
  if (act === "shine") return ["chain", "signature", "high-spot", "limb"];
  if (act === "cutoff") return ["heat-tactic", "limb", "chain", "high-spot"];
  if (act === "heat") return ["heat-tactic", "rest-hold", "limb", "chain"];
  if (act === "hope") return ["chain", "high-spot", "limb", "signature"];
  if (act === "comeback") return ["signature", "high-spot", "chain", "limb"];
  return ["signature", "high-spot", "heat-tactic", "chain"];
}

function titlesFor(category: SpotCategory, you: Wrestler, limb: RingLimb, act: RingAct): string[] {
  const sig = you.signatureMove?.trim() || you.signature || "the signature";
  const fin = you.finisherMove?.trim() || you.finisher || "the finisher";
  const part = limb === "knee" ? "Knee" : limb === "back" ? "Back" : limb === "ribs" ? "Ribs" : "Arm";
  const bad = limb === "knee" ? "Work the Bad Knee" : limb === "back" ? "Work the Bad Back" : limb === "ribs" ? "Work the Ribs" : "Work the Arm";
  if (category === "signature") {
    const named = act === "false" || act === "comeback" ? fin : sig;
    return [named, act === "false" ? `Near-fall off ${fin}` : `${sig}, then get out`, you.style === "powerhouse" ? "High-Angle Backdrop Driver" : "The move they know"];
  }
  if (category === "limb") {
    return [bad, `Stay on the ${part.toLowerCase()}`, you.style === "technician" ? `Figure-four on the ${part.toLowerCase()}` : `Stomp the ${part.toLowerCase()}`];
  }
  if (category === "chain") {
    if (you.style === "highflyer") return ["Arm drag into a headscissors", "Chop Battle in the Corner", "Chain off the ropes"];
    if (you.style === "brawler") return ["Chop Battle in the Corner", "Forearms in the collar", "Boots and a club"];
    if (you.style === "technician") return ["Wristlock to a hammerlock", "Collar-and-elbow, three holds", "Chop Battle in the Corner"];
    return ["Chop Battle in the Corner", "Collar tie and a trip", "Chain, then give it back"];
  }
  if (category === "high-spot") {
    if (you.style === "highflyer") return ["Tope through the ropes", "Springboard into the corner", "High-Angle Backdrop Driver"];
    if (you.style === "powerhouse") return ["High-Angle Backdrop Driver", "Press slam off the middle", "Throw into the buckles"];
    return ["High-Angle Backdrop Driver", "Apron move for the cheap seats", "One spot they'll talk about"];
  }
  if (category === "heat-tactic") {
    if (you.alignment === "heel") return ["Ref Distraction & Thumb to the Eye", "Cut-Off Lariat on the Apron", "Handful of tights", "Pull the hair and pose"];
    if (you.alignment === "face") return ["Cut-Off Lariat on the Apron", "Fight out of the choke", "Fire in the eyes, still in trouble"];
    return ["Cut-Off Lariat on the Apron", "Ref Distraction & Thumb to the Eye", "A shove and a pose"];
  }
  return [`Chinlock on the ${part.toLowerCase()}`, "Rest hold in the ropes", you.style === "technician" ? "Armbar with a reason" : "A sleeper they can breathe in"];
}

function cardSpot(category: SpotCategory, act: RingAct, planned: RingSpot): RingSpot {
  if (act === "false" && (category === "signature" || category === "high-spot")) return "near-fall";
  if (category === "signature") return "signature";
  if (category === "high-spot") return "high-spot";
  if (category === "rest-hold") return "rest";
  if (category === "heat-tactic") return planned === "color" || planned === "bit" ? planned : "heat";
  if (category === "limb") return "chain";
  if (act === "shine") return planned === "bit" ? "bit" : planned === "high-spot" ? "high-spot" : "shine";
  if (act === "hope") return planned === "high-spot" ? "high-spot" : "hope";
  return planned === "chain" || planned === "rest" ? planned : "chain";
}

function walkedIndex(cards: SpotCard[], planned: RingSpot) {
  const bySpot = cards.findIndex((card) => card.spot === planned);
  if (bySpot >= 0) return bySpot;
  const want = PLAN_CAT[planned];
  const byCat = want ? cards.findIndex((card) => card.category === want) : -1;
  return byCat >= 0 ? byCat : 0;
}

function dealHand(call: LiveCall, you: Wrestler, act: RingAct, planned: RingSpot, rng: () => number): SpotCard[] {
  const cards: SpotCard[] = catsFor(act, you).map((category, i) => {
    const stat = CAT_STAT[category];
    return {
      id: `c${i}`,
      title: pick(rng, titlesFor(category, you, call.limb || "arm", act)),
      category,
      windCost: stat.wind,
      voltageDelta: stat.volt,
      botchChance: stat.botch,
      limbBonus: category === "limb",
      spot: cardSpot(category, act, planned),
    };
  });
  const seen = new Set<string>();
  for (const card of cards) {
    if (seen.has(card.title)) card.title = `${card.title} (${CAT_WORD[card.category]})`;
    seen.add(card.title);
  }
  const at = walkedIndex(cards, planned);
  const walked = cards[at];
  if (walked) {
    walked.walked = true;
    walked.called = call.freedom === "script" && !call.youLead;
  }
  return cards;
}

function adjusted(card: SpotCard, stance: ExecutionStance, act: RingAct) {
  let wind = card.windCost;
  let volt = card.voltageDelta;
  let botch = card.botchChance;
  if (stance === "lay-it-in") {
    wind += 6;
    volt = Math.round(volt * 1.35);
    botch += 0.12;
  } else if (stance === "work-light") {
    wind -= 4;
    if (act === "heat") wind -= 4;
    volt = Math.round(volt * 0.8);
    botch -= 0.15;
  }
  return { wind, volt, botch };
}

function shownBotch(call: LiveCall, card: SpotCard, act: RingAct, you: Wrestler) {
  const adj = adjusted(card, stanceOf(call), act);
  let botch = adj.botch;
  if (you.experience < 8) botch += 0.06;
  if ((call.wind ?? 80) < 42) botch += 0.1;
  if ((call.wind ?? 80) < 36) botch += 0.08;
  if (act === "false") botch -= 0.04 * (call.limbStacks ?? 0);
  return clamp(botch, 0.02, 0.72);
}

function stanceChoices(call: LiveCall): LiveCall["choices"] {
  const now = stanceOf(call);
  return (Object.keys(STANCE_META) as ExecutionStance[]).map((id) => ({
    id: `stance:${id}`,
    label: STANCE_META[id].label,
    blurb: STANCE_META[id].blurb,
    tone: "stance" as const,
    on: now === id,
  }));
}

function cardChoices(call: LiveCall, act: RingAct, you: Wrestler): LiveCall["choices"] {
  return (call.hand ?? []).map((card) => {
    const adj = adjusted(card, stanceOf(call), act);
    const burst = (act === "hope" || act === "comeback") && (call.coil ?? 0) > 0;
    const volt = burst ? Math.round(adj.volt * 1.5 + (call.coil ?? 0) * 2) : adj.volt;
    const wind = adj.wind;
    const windTxt = wind > 0 ? `wind -${wind}` : wind < 0 ? `wind +${-wind}` : "wind even";
    const kind = card.kind ? `${card.kind}${card.subtype && card.subtype !== "standard" ? ` · ${card.subtype}` : ""}. ` : "";
    const bits = [`${kind}${CAT_WORD[card.category]}. ${windTxt}. Voltage ${volt >= 0 ? "+" : ""}${volt}. Botch ${Math.round(shownBotch(call, card, act, you) * 100)}%.`];
    if (card.limbBonus) bits.push("Stacks the limb.");
    if (card.called) bits.push("The agent called this one.");
    if (burst) bits.push("Coiled heat. The voltage bursts.");
    if (act === "heat" && (card.category === "heat-tactic" || card.category === "rest-hold")) bits.push("Draws heat.");
    if (act === "false" && (card.category === "signature" || card.category === "high-spot") && (call.voltage ?? 0) < 45) bits.push("The people aren't ready for a near-fall.");
    return {
      id: card.id,
      label: card.called ? `[CALLED BY AGENT] ${card.title}` : card.title,
      blurb: bits.join(" "),
      tone: "card" as const,
      on: Boolean(card.called),
    };
  });
}

function brokenChoices(you: Wrestler): LiveCall["choices"] {
  const out: LiveCall["choices"] = [
    { id: "hold", label: "Call an Audible & Grab a Hold", blurb: "Psychology. A hold until it's a match again. The boys notice you covered it.", tone: "broken" },
    { id: "shootx", label: "Turn the Botch into a Shoot Exchange", blurb: "Toughness and power. Stiff shots. Costs condition. Hardcore and strong towns stay with it.", tone: "broken" },
  ];
  if (you.alignment === "heel") {
    out.push({ id: "heel", label: "Laugh / Curse at the Crowd", blurb: "Charisma. Turn the groan into heat. Miss it and they chant it.", tone: "broken" });
  }
  out.push({ id: "rush", label: "Rush the Finish", blurb: "Skip what's left. The match loses its shape.", tone: "broken" });
  return out;
}

function payStacks(call: LiveCall) {
  if (call.stacksPaid) return;
  call.stacksPaid = true;
  const n = call.limbStacks ?? 0;
  if (n <= 0) return;
  call.quality = clamp(Math.round(call.quality * (1 + 0.06 * n)), 8, 96);
  call.pending.push(say(call.pbp, n === 1 ? "The limb pays off." : `The limb pays off. ${n} stacks.`));
}

function passes(rng: () => number, stat: number) {
  return rng() < clamp(stat / 100, 0.08, 0.92);
}

function playSpot(call: LiveCall, card: SpotCard, you: Wrestler, opp: Wrestler, rng: () => number) {
  const beat = call.beats[call.cursor];
  const act = beat?.act ?? "heat";
  const stance = stanceOf(call);
  const adj = adjusted(card, stance, act);
  const part = limbWord(call.limb || "arm");
  const premature = act === "false" && (card.category === "signature" || card.category === "high-spot") && (call.voltage ?? 0) < 45;
  const business =
    !card.walked &&
    (card.category === "signature" || card.spot === "near-fall") &&
    (act === "shine" || act === "heat" || act === "cutoff");
  let q = CAT_STAT[card.category].q;
  if (premature) q -= 6;
  if (business) q -= 5;
  call.quality = clamp(call.quality + q, 8, 96);
  if (business) {
    call.wentIntoBusiness = true;
    bumpHeat(call, "nuclear");
    call.boysDelta += 5;
    call.conduct -= 1;
  }
  const windNow = call.wind ?? 80;
  let botch = adj.botch + (you.experience < 8 ? 0.06 : 0);
  if (windNow < 42) botch += 0.1;
  if (windNow < 36) botch += 0.08;
  if (act === "false") botch -= 0.04 * (call.limbStacks ?? 0);
  botch = clamp(botch, 0.02, 0.72);
  const offense = offenseFlow(card.flow);
  let windDelta = adj.wind;
  if (offense && (call.freeWind ?? 0) > 0) {
    windDelta = 0;
    call.freeWind = Math.max(0, (call.freeWind ?? 0) - 1);
  }
  const justBlown = windNow >= 36 && clamp(windNow - windDelta, 0, windCeil(call)) < 36;
  call.wind = clamp(windNow - windDelta, 0, windCeil(call));
  const coilWas = call.coil ?? 0;
  const coiled = (act === "hope" || act === "comeback") && coilWas > 0;
  const volt = adj.volt;
  call.voltage = clamp((call.voltage ?? call.crowd) + volt, 0, 100);
  call.crowd = clamp(call.crowd + Math.round(volt * 0.4), 8, 99);
  const free = call.freedom === "open" || Boolean(call.youLead);
  const broke = !card.walked && !free;
  const roll = rng();
  const theirGreen = opp.experience < 8 && opp.condition < 70 && rng() < 0.08;
  const oppFault = theirGreen && roll >= botch;
  const missed = !call.hadAccident && (roll < botch || theirGreen);
  if (!missed && coiled) {
    const extra = Math.round(adj.volt * 1.5 + coilWas * 2) - adj.volt;
    call.voltage = clamp((call.voltage ?? 0) + extra, 0, 100);
    call.crowd = clamp(call.crowd + Math.round(extra * 0.4), 8, 99);
    call.coil = 0;
  }
  if (broke && (missed || (call.voltage ?? 0) < 90)) {
    if (call.freedom === "leeway") call.trustDelta = (call.trustDelta ?? 0) - 2;
    else {
      call.trustDelta = (call.trustDelta ?? 0) - 4;
      call.boysDelta += 6;
      call.conduct -= 1;
    }
  } else if (!missed && stance === "by-the-book") {
    call.trustDelta = (call.trustDelta ?? 0) + (card.walked ? 2 : 1);
  }
  if (missed && !oppFault && call.allyCover && !call.allyUsed) {
    call.allyUsed = true;
    call.comboChain = [];
    emitBooth(call, {
      actionLine: "The spot dies. The other one covers it before the town can bury it.",
      playByPlay: "They covered the miss.",
      colorComment: "That's a friend. Don't make them do it twice.",
      crowdChant: crowdChant(call, "botch"),
    });
    if (card.cardKey) spendCard(call, card);
    advance(call, 1);
    return;
  }
  if (missed) {
    call.comboChain = [];
    const drop = stance === "lay-it-in" ? 10 : 6;
    call.voltage = clamp((call.voltage ?? 0) - drop, 0, 100);
    call.crowd = clamp(call.crowd - Math.round(drop * 0.4), 8, 99);
    call.botchDrop = drop;
    call.broken = true;
    if (stance === "lay-it-in" && call.productId === "entertainment" && !oppFault) {
      call.boysDelta += 4;
    }
    const why = premature
      ? "You went to the well before the people cared."
      : stance === "lay-it-in" && call.productId === "entertainment" && !oppFault
        ? "You laid it in. It came apart. That's a receipt."
        : oppFault
          ? `${opp.ringName} isn't where they're supposed to be.`
          : business
            ? "They called the finish spot and it came apart."
            : "That wasn't the spot. Somebody's lost.";
    const mark = broke ? (call.freedom === "leeway" ? " Off the walk-through." : " Off the script.") : "";
    miss(call, why + mark, oppFault);
    if (justBlown) call.pending.push(say(call.pbp, "And now they're blown up."));
    if (card.cardKey) spendCard(call, card);
    return;
  }
  if (card.limbBonus) call.limbStacks = Math.min(4, (call.limbStacks ?? 0) + 1);
  if (act === "heat" && (card.category === "heat-tactic" || card.category === "rest-hold")) {
    call.coil = Math.min(4, (call.coil ?? 0) + 1);
  }
  if (act === "false") payStacks(call);
  if (stance === "lay-it-in" && (call.productId === "sports" || call.productId === "strong" || call.productId === "hardcore")) {
    call.quality = clamp(call.quality + 3, 8, 96);
  }
  const bits = [card.title + "."];
  if (card.limbBonus) bits.push(`That's a stack on ${part}.`);
  if (act === "heat" && (card.category === "heat-tactic" || card.category === "rest-hold")) bits.push("They're drawing heat.");
  if (coiled) bits.push("The heat they drew comes back.");
  if (premature) bits.push("You went to the well before the people cared.");
  if (business) bits.push("That's the finish spot. You're going into business for yourself.");
  else if (broke && (call.voltage ?? 0) >= 90) bits.push("Off the plan. The building was loud enough.");
  else if (broke && call.freedom === "leeway") bits.push("Off the walk-through.");
  else if (broke) bits.push("Off the script. The agent will hear it.");
  if (justBlown) bits.push("And now they're blown up.");
  if (stance === "lay-it-in" && (call.productId === "sports" || call.productId === "strong" || call.productId === "hardcore")) bits.push("Snug. This town wanted that.");
  enqueueSpot(call, card.spot, you, opp, rng, withLimb(call, you, act, bits.join(" ")));
  applyFlow(call, card, you, opp, rng);
  if (card.cardKey) spendCard(call, card);
  advance(call, minutesFor(card.flow));
}

function resolveBroken(call: LiveCall, id: string, you: Wrestler, opp: Wrestler, rng: () => number) {
  const beat = call.beats[call.cursor];
  const act = beat?.act ?? "heat";
  const known = id === "hold" || id === "shootx" || id === "rush" || (id === "heel" && you.alignment === "heel");
  if (!known) {
    call.phase = "fix";
    call.choices = brokenChoices(you);
    call.instruction = "BROKEN SPOT. Cover it, or go home.";
    call.instructionFrom = call.callerName;
    return;
  }
  call.broken = false;
  if (id === "rush") {
    payStacks(call);
    call.rushed = true;
    call.elapsedMinutes = call.bookedMinutes ?? call.minutes;
    call.finishCall = call.finishCall || "business";
    call.pending.push(say(call.pbp, "They go home early. What's left of the match is gone."));
    const before = call.quality;
    call.cursor = call.beats.length;
    call.hand = undefined;
    call.handBeat = undefined;
    call.finishing = true;
    enqueueFinish(call, you, opp, rng);
    call.quality = clamp(before - 12, 8, 96);
    call.botchDrop = 0;
    return;
  }
  if (id === "hold") {
    const ok = passes(rng, you.stats.psychology);
    if (ok) {
      call.covered = true;
      call.quality = clamp(call.quality - 2, 8, 96);
      call.wind = clamp((call.wind ?? 80) + 8, 0, windCeil(call));
      call.voltage = clamp((call.voltage ?? 0) + Math.round((call.botchDrop || 6) / 2), 0, 100);
      call.conduct += 1;
      call.pending.push(say(call.pbp, "An audible. A hold. They find the place."));
      enqueueSpot(call, "rest", you, opp, rng, withLimb(call, you, act, "A hold until the match is a match again."));
    } else {
      call.quality = clamp(call.quality - 6, 8, 96);
      call.voltage = clamp((call.voltage ?? 0) - 8, 0, 100);
      call.crowd = clamp(call.crowd - 4, 8, 99);
      call.pending.push(say(call.pbp, "The hold didn't cover it. The building is still in the miss."));
    }
  } else if (id === "shootx") {
    call.conditionCost = (call.conditionCost ?? 0) + 6;
    const snug = call.productId === "hardcore" || call.productId === "strong";
    const ok = passes(rng, (you.stats.toughness + you.stats.power) / 2);
    if (ok && snug) {
      call.voltage = clamp((call.voltage ?? 0) + (call.botchDrop || 6), 0, 100);
      call.quality = clamp(call.quality + 2, 8, 96);
      call.pending.push(say(call.pbp, "Stiff. This town pays for a shoot exchange."));
    } else if (ok) {
      call.voltage = clamp((call.voltage ?? 0) - 6, 0, 100);
      call.crowd = clamp(call.crowd - 3, 8, 99);
      call.pending.push(say(call.pbp, "A shoot exchange. This town didn't buy the stiff stuff."));
    } else {
      call.voltage = clamp((call.voltage ?? 0) - 8, 0, 100);
      call.quality = clamp(call.quality - 4, 8, 96);
      call.crowd = clamp(call.crowd - 4, 8, 99);
      call.pending.push(say(call.pbp, "They swung through the miss. It still looked like a miss."));
    }
    if (ok) enqueueSpot(call, "heat", you, opp, rng, "Stiff shots where the spot used to be.");
  } else {
    const ok = passes(rng, you.stats.charisma);
    if (ok) {
      bumpHeat(call, "nuclear");
      call.voltage = clamp((call.voltage ?? 0) + 14, 0, 100);
      call.crowd = clamp(call.crowd + 8, 8, 99);
      call.quality = clamp(call.quality + 2, 8, 96);
      call.pending.push(say(call.pbp, "They laugh at the town. The chant turns. Nuclear."));
    } else {
      call.voltage = clamp((call.voltage ?? 0) - 12, 0, 100);
      call.crowd = clamp(call.crowd - 8, 8, 99);
      call.quality = clamp(call.quality - 6, 8, 96);
      call.pending.push(say(call.pbp, "YOU F'D UP. The building won't let it go."));
    }
  }
  call.botchDrop = 0;
  advance(call);
}

function clockLine(call: LiveCall) {
  const booked = call.bookedMinutes ?? call.minutes ?? 10;
  const elapsed = call.elapsedMinutes ?? 0;
  const shown = Number.isInteger(elapsed) ? String(elapsed) : elapsed.toFixed(1);
  const who = call.control === "you" ? "You have it." : call.control === "opponent" ? "You're underneath." : "Fifty-fifty.";
  const home = call.goingHome ? " GOING HOME." : "";
  const free = (call.freeWind ?? 0) > 0 ? ` Next ${call.freeWind} offense ${call.freeWind === 1 ? "spot costs" : "spots cost"} no gas.` : "";
  return `${shown} of ${booked}. ${who} Fire ${Math.round(call.fire ?? 0)}.${home}${free}`;
}

function logAttack(call: LiveCall, you: Wrestler, opp: Wrestler) {
  const part = limbWord(call.limb || "arm");
  const where =
    call.position === "corner"
      ? "in the corner"
      : call.position === "apron"
        ? "on the apron"
        : call.position === "floor"
          ? "on the floor"
          : call.position === "ropes"
            ? "off the ropes"
            : call.position === "top-rope"
              ? "off the top"
              : "in the center";
  emitBooth(call, {
    actionLine: `${opp.ringName} has ${you.ringName} ${where}.`,
    playByPlay: `${opp.ringName} lays it in. ${part} is the target.`,
    colorComment: "You're underneath. Sell it, or the match dies.",
    crowdChant: crowdChant(call, "spot"),
  });
}

function pinCraft(call: LiveCall): LiveCall["choices"] {
  if (call.control !== "you") return [];
  const state = call.opponentState;
  if (state !== "grounded" && state !== "dazed") return [];
  return [
    { id: "hook", label: "Hook the Leg (Cover)", blurb: "A cover. The count is live. Not the finish unless you're going home.", tone: "craft" },
    { id: "lock", label: "Lock In Submission", blurb: "A hold. Same count. They still have to give it up.", tone: "craft" },
  ];
}

function openBeat(call: LiveCall, you: Wrestler, rng: () => number, opp: Wrestler) {
  if (!timeLeft(call)) {
    call.resumeBeat = false;
    return;
  }
  const control = call.control || "fifty-fifty";
  if (control === "opponent" && !call.attackLogged) {
    logAttack(call, you, opp);
    call.attackLogged = true;
    call.resumeBeat = true;
    call.phase = "talking";
    call.choices = [];
    call.instruction = clockLine(call);
    call.instructionFrom = call.callerName;
    return;
  }
  call.resumeBeat = false;
  const beat = call.beats[call.cursor];
  const act = beat?.act ?? "heat";
  const calling = beat?.kind === "call" || Boolean(call.youLead) || call.freedom === "open";
  call.phase = calling ? "call" : "perform";
  const script =
    call.freedom === "script" && !call.youLead
        ? " One spot is the agent's. The rest are audibles."
      : call.freedom === "leeway" && !call.youLead
        ? " Leeway. Off the walk-through is a small mark."
        : "";
  const wind = (call.wind ?? 100) < 36 ? " You're blown up. Keep it small." : (call.wind ?? 100) < 42 ? " Wind's short." : "";
  call.instruction = `${clockLine(call)}${script}${wind}`;
  call.instructionFrom = beat?.from || call.callerName;
  applyGrudge(call, act);
  if (you.isPlayer) {
    call.hand = dealFlow(call, you, opp, rng);
    call.handBeat = call.flowBeat;
  } else if (!call.hand || call.handBeat !== call.flowBeat) {
    call.hand = dealFlow(call, you, opp, rng);
    call.handBeat = call.flowBeat;
  }
  const extra = [...limbToggles(call, act), ...craftChoices(call, act), ...pinCraft(call)];
  call.choices = [...stanceChoices(call), ...cardChoices(call, act, you), ...extra];
  void rng;
}

function seal(match: MatchState, call: LiveCall, you: Wrestler, opp: Wrestler): MatchState {
  const winnerId = winnerOf(call, you, opp);
  return {
    ...match,
    call: { ...call, phase: "over", choices: [] },
    over: true,
    winnerId,
    finish: winnerId ? (call.starStip === "submission" ? "submit" : "pin") : "draw",
    quality: call.quality,
    crowd: call.crowd,
    waiting: false,
    turn: "player",
  };
}

function miss(call: LiveCall, who: string, oppFault = false) {
  call.hadAccident = true;
  if (oppFault) call.oppBotched = true;
  call.limbIntent = "";
  call.after = "fix";
  emitBooth(call, botchBooth(call, who));
}

function consumeLimb(call: LiveCall, you: Wrestler, act: RingAct | undefined) {
  const intent = call.limbIntent === "work" || call.limbIntent === "pop" ? call.limbIntent : "";
  call.limbIntent = "";
  if (!intent || !limbAct(act)) return "";
  const part = limbWord(call.limb || "arm");
  if (intent === "work") {
    call.limbWork = Math.min(3, (call.limbWork ?? 0) + 1);
    const studied = call.productId === "workrate" || call.productId === "sports" || call.productId === "strong";
    if (studied) call.quality = clamp(call.quality + Math.max(1, Math.round(you.stats.psychology / 20)), 8, 96);
    return `They stay on ${part}.`;
  }
  call.limbWork = 0;
  call.forgotLimb = true;
  const hot = call.productId === "viral" || call.productId === "lucha" || call.productId === "spectacle";
  if (hot) call.crowd = clamp(call.crowd + 5, 8, 99);
  return hot ? `They left ${part}. The building popped.` : `They left ${part}.`;
}

function withLimb(call: LiveCall, you: Wrestler, act: RingAct | undefined, line?: string) {
  const text = [line, consumeLimb(call, you, act)].filter(Boolean).join(" ");
  return text || undefined;
}

export function tickStarCall(match: MatchState, wrestlers: Record<string, Wrestler>, rng: () => number): MatchState {
  const call = match.call;
  const who = pair(match, wrestlers);
  if (!call || !who || match.over || call.phase !== "talking") return match;
  const next: LiveCall = {
    ...call,
    pending: call.pending.slice(),
    revealed: call.revealed.slice(),
    beats: call.beats,
    choices: call.choices,
    after: call.after || "",
    youSide: call.youSide || "peer",
    caller: call.caller || "office",
    callerName: call.callerName || call.pbp,
    instruction: call.instruction || "",
    instructionFrom: call.instructionFrom || "",
    conduct: call.conduct || 0,
    covered: Boolean(call.covered),
    hadAccident: Boolean(call.hadAccident),
    limb: call.limb || "arm",
    wind: call.wind ?? 80,
    heatWord: call.heatWord || "real",
    boysDelta: call.boysDelta ?? 0,
    ...kept(call),
  };
  if (next.pending.length) {
    next.revealed.push(next.pending.shift()!);
    if (!next.pending.length && next.finishing) return seal(match, next, who.you, who.opp);
    if (!next.pending.length && next.after === "fix") {
      next.after = "";
      next.phase = "fix";
      if (next.broken) {
        next.choices = brokenChoices(who.you);
        next.instruction = "BROKEN SPOT. Cover it, or go home.";
      } else {
        next.choices = FIX;
        next.instruction = "Help them find the spot. The finish is still the finish.";
      }
      next.instructionFrom = next.callerName;
      return { ...match, call: next };
    }
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (next.resumeBeat) {
    openBeat(next, who.you, rng, who.opp);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (next.pendingPin) {
    const by = next.pendingPin;
    next.pendingPin = undefined;
    openPin(next, by);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (timeLeft(next)) {
    next.limbIntent = "";
    openBeat(next, who.you, rng, who.opp);
    return { ...match, call: next };
  }
  if (!next.finishing) {
    next.finishing = true;
    openFinish(next, who.you);
    return { ...match, call: next };
  }
  return seal(match, next, who.you, who.opp);
}

export function chooseStarCall(match: MatchState, id: string, wrestlers: Record<string, Wrestler>, rng: () => number): MatchState {
  const call = match.call;
  const who = pair(match, wrestlers);
  if (!call || !who || match.over) return match;
  const phase = call.phase;
  if (phase !== "perform" && phase !== "call" && phase !== "fix" && phase !== "choose" && phase !== "improv" && phase !== "finish") return match;
  const next: LiveCall = {
    ...call,
    pending: call.pending.slice(),
    revealed: call.revealed.slice(),
    beats: call.beats.slice(),
    choices: [],
    phase: "talking",
    after: call.after || "",
    youSide: call.youSide || "peer",
    caller: call.caller || "office",
    callerName: call.callerName || call.pbp,
    instruction: "",
    instructionFrom: "",
    conduct: call.conduct || 0,
    covered: Boolean(call.covered),
    hadAccident: Boolean(call.hadAccident),
    limb: call.limb || "arm",
    wind: call.wind ?? 80,
    heatWord: call.heatWord || "real",
    boysDelta: call.boysDelta ?? 0,
    ...kept(call),
  };
  const beat = next.beats[next.cursor];
  if (phase === "finish") {
    payStacks(next);
    const part = limbWord(next.limb || "arm");
    const flip = next.finishAsk === "do-the-job" || next.finishAsk === "draw";
    const canAudible = flip && (next.freedom === "open" || (Boolean(next.youLead) && next.quality >= 76));
    const canShoot = flip && (next.freedom === "open" || next.freedom === "leeway" || who.you.morale < 40);
    const business = () => {
      next.finishCall = "business";
      if ((next.limbWork ?? 0) >= 2) next.quality = clamp(next.quality + 5, 8, 96);
      next.pending.push(say(next.pbp, (next.limbWork ?? 0) >= 2 ? `The finish runs through ${part}. That's the match they walked.` : "They do business."));
    };
    if (id === "protect" && next.finishAsk === "do-the-job") {
      next.finishCall = "protect";
      next.pending.push(say(next.pbp, "Kickout on a fast count. They took the pin and rolled out."));
    } else if (id === "audible" && canAudible && next.crowd >= 70) {
      next.finishCall = "audible";
      next.pending.push(say(next.pbp, "They changed the finish with the building in their pocket."));
    } else if (id === "audible" && canAudible) {
      next.pending.push(say(next.pbp, "They called an audible. The building wasn't hot. The finish stays."));
      business();
    } else if (id === "shoot" && canShoot) {
      next.finishCall = "shoot";
      next.wentIntoBusiness = true;
      bumpHeat(next, "nuclear");
      next.pending.push(say(next.pbp, "They would not go down. That's a shoot finish."));
    } else business();
    enqueueFinish(next, who.you, who.opp, rng);
    next.phase = "talking";
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if ((id === "hook" || id === "lock") && (phase === "perform" || phase === "call" || phase === "choose")) {
    const state = next.opponentState;
    if (next.control === "you" && (state === "grounded" || state === "dazed")) {
      next.pinAttempt = {
        by: "you",
        moveUsed: id === "lock" ? "the hold" : "the cover",
        danger: 1,
        count: 0,
      };
      next.pendingPin = "you";
      next.pending.push(say(next.pbp, id === "lock" ? "They lock it in. The hold is on." : "Hook the leg. The count starts."));
      next.phase = "talking";
      return { ...match, call: next, crowd: next.crowd, quality: next.quality };
    }
  }
  if (next.pinAttempt && (phase === "perform" || phase === "call" || phase === "choose")) {
    const by = next.pinAttempt.by;
    if (!resolvePin(next, id, who.you, who.opp, rng)) openPin(next, by);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if ((id === "limb" || id === "pop") && (phase === "perform" || phase === "call" || phase === "choose") && limbAct(beat?.act ?? "heat")) {
    const want = id === "limb" ? "work" : "pop";
    next.limbIntent = next.limbIntent === want ? "" : want;
    openBeat(next, who.you, rng, who.opp);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (id === "powder" || id === "color" || id === "receipt") {
    const act = beat?.act ?? "heat";
    const middle = act === "cutoff" || act === "heat" || act === "false";
    const ok =
      (id === "powder" && middle && !next.usedPowder && (next.wind ?? 80) < 48) ||
      (id === "color" && (act === "heat" || act === "false") && bloodLegal(next) && !next.usedColor) ||
      (id === "receipt" && middle && !next.usedReceipt && (next.oppBotched || (next.locker ?? 0) >= 18));
    if (!ok) {
      openBeat(next, who.you, rng, who.opp);
      return { ...match, call: next, crowd: next.crowd, quality: next.quality };
    }
    let line = "They work the spot.";
    if (id === "powder") {
      next.usedPowder = true;
      next.wind = clamp((next.wind ?? 80) + 12, 0, windCeil(next));
      if (fastProduct(next.productId)) next.quality = clamp(next.quality - 3, 8, 96);
      line = "A powder. A hold. They find their wind.";
    } else if (id === "color") {
      next.usedColor = true;
      next.conditionCost = (next.conditionCost ?? 0) + 10;
      if (next.productId === "hardcore" || next.productId === "cinematic" || next.mainEvent) {
        next.quality = clamp(next.quality + 8, 8, 96);
      }
      if (next.starStip === "no-dq") next.quality = clamp(next.quality + 6, 8, 96);
      const uncleared = next.freedom === "script" && next.productId !== "hardcore";
      if (uncleared) next.trustDelta = (next.trustDelta ?? 0) - 5;
      if (rulesDq(next) && next.productId !== "hardcore") next.dqFine = (next.dqFine ?? 0) + 80;
      line = uncleared
        ? "Nobody cleared blood tonight."
        : next.starStip === "no-dq"
          ? "Color. No disqualification. The building can see it."
          : rulesDq(next) && next.productId !== "hardcore"
            ? "Color. The referee can call that. That's a fine."
            : "Color. The building can see it.";
    } else {
      next.usedReceipt = true;
      next.boysDelta += 6;
      next.receiptNext = true;
      line = "A receipt. Stiff. The next spot is theirs.";
    }
    enqueueSpot(next, beat?.spot ?? (act === "false" ? "near-fall" : "heat"), who.you, who.opp, rng, withLimb(next, who.you, act, line));
    forceNext(next, who.you);
    advance(next, 1.5);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (id.startsWith("stance:")) {
    const picked = id.slice("stance:".length);
    if (picked === "by-the-book" || picked === "lay-it-in" || picked === "work-light") next.stance = picked;
    openBeat(next, who.you, rng, who.opp);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if ((phase === "fix" || phase === "improv") && next.broken) {
    resolveBroken(next, id, who.you, who.opp, rng);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (phase === "fix" || phase === "improv") {
    const going = id === "home";
    if (going) {
      next.quality = clamp(next.quality - 4, 8, 96);
      next.conduct -= 1;
      const sloppy = who.you.stats.psychology < 56 || rng() < 0.45;
      if (sloppy) {
        next.blown = true;
        bumpHeat(next, "nuclear");
        next.boysDelta += 6;
      }
      next.pending.push(say(next.pbp, sloppy ? "They're going home and they are not in the spot. That's nuclear." : "Early finish. They were close enough."));
      next.elapsedMinutes = next.bookedMinutes ?? next.minutes;
      next.cursor = next.beats.length;
    } else if (id === "cover" || id === "change" || id === "replay") {
      next.covered = true;
      if (id === "cover") next.bondCover = true;
      next.conduct += 2;
      next.quality = clamp(next.quality - 1, 8, 96);
      next.crowd = clamp(next.crowd - 2, 8, 99);
      enqueueSpot(next, beat?.spot ?? "rest", who.you, who.opp, rng, id === "replay" ? "They run it back. Not as clean." : "A hold. Time to find the spot. The finish stays where it was.");
      advance(next, 1.5);
    } else {
      next.conduct += 1;
      next.quality = clamp(next.quality + 2, 8, 96);
      enqueueSpot(next, beat?.spot ?? "hope", who.you, who.opp, rng, "They sell the miss like it was the spot.");
      advance(next, 1.5);
    }
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (id === "breath" && (phase === "perform" || phase === "call" || phase === "choose")) {
    next.wind = clamp((next.wind ?? 80) + 12, 0, windCeil(next));
    openBeat(next, who.you, rng, who.opp);
    next.instruction = "You caught your breath. Call the next spot.";
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (id.startsWith("cycle:") && (phase === "perform" || phase === "call" || phase === "choose")) {
    cycleCard(next, id.slice("cycle:".length), who.you, rng);
    openBeat(next, who.you, rng, who.opp);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  const card = (next.hand ?? []).find((spot) => spot.id === id);
  if (card && card.playable === false && (phase === "perform" || phase === "call" || phase === "choose")) {
    openBeat(next, who.you, rng, who.opp);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (card && (phase === "perform" || phase === "call" || phase === "choose")) {
    playSpot(next, card, who.you, who.opp, rng);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if ((next.hand ?? []).some((spot) => spot.flow) && (phase === "perform" || phase === "call" || phase === "choose")) {
    openBeat(next, who.you, rng, who.opp);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  if (phase === "call" || (phase === "choose" && beat?.kind === "call")) {
    const spot = (SPOT_COPY[id as RingSpot] ? id : beat?.spot ?? "shine") as RingSpot;
    const off = spot !== beat?.spot;
    const actNow = beat?.act;
    const business =
      off &&
      (spot === "signature" || spot === "near-fall") &&
      (actNow === "shine" || actNow === "heat" || actNow === "cutoff");
    if (business) {
      bumpHeat(next, "nuclear");
      next.boysDelta += 5;
    }
    next.quality = clamp(next.quality + (off ? -5 : 3) + fitOf(next.productId, spot), 8, 96);
    next.conduct += off ? -1 : 1;
    const chance = clamp((off ? 0.28 : 0.05) + (who.you.experience < 8 ? 0.06 : 0) + (who.you.condition < 42 ? 0.1 : 0) + ((next.wind ?? 80) < 36 && off ? 0.12 : 0), 0.02, 0.55);
    if (!next.hadAccident && rng() < chance) {
      if (next.allyCover && !next.allyUsed) {
        next.allyUsed = true;
        next.pending.push(say(next.pbp, "They covered the miss."));
        advance(next, 1.5);
        return { ...match, call: next, crowd: next.crowd, quality: next.quality };
      }
      miss(next, business ? "They called their finish in the middle of the heat. Somebody's lost." : off ? "That wasn't the spot they walked. Somebody's lost." : "The timing's off. The spot came apart.");
      return { ...match, call: next, crowd: next.crowd, quality: next.quality };
    }
    enqueueSpot(
      next,
      spot,
      who.you,
      who.opp,
      rng,
      withLimb(
        next,
        who.you,
        actNow,
        business ? "They called the finish spot in the heat. That's going into business for yourself." : off ? "Off the plan. The other one has to catch it." : undefined,
      ),
    );
    advance(next, 1.5);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  const act = beat?.act ?? "heat";
  const grade = gradePerform(act, next.youSide, id, who.you, next.productId);
  next.quality = clamp(next.quality + grade.q, 8, 96);
  next.crowd = clamp(next.crowd + grade.crowd, 8, 99);
  next.conduct += grade.conduct;
  if (grade.heat) bumpHeat(next, grade.heat);
  if (grade.heat === "cheap" && rulesDq(next)) {
    next.dqFine = (next.dqFine ?? 0) + 60;
    grade.line = `${grade.line} The referee can call it. That's a fine.`;
  }
  next.boysDelta += grade.boys;
  const wasBlown = (next.wind ?? 80) < 36;
  const justBlown = spendWind(next, id, act);
  let line = grade.line;
  if (justBlown) line = `${line} And now they're blown up.`;
  let botch = grade.botch;
  if (wasBlown && id === "more") botch = clamp(botch + 0.2, 0.02, 0.72);
  const theirGreen = who.opp.experience < 8 && who.opp.condition < 70 && rng() < 0.08;
  const roll = rng();
  const oppFault = theirGreen && roll >= botch;
  if (!next.hadAccident && (roll < botch || theirGreen)) {
    if (!oppFault && next.allyCover && !next.allyUsed) {
      next.allyUsed = true;
      next.pending.push(say(next.pbp, "They covered the miss."));
      advance(next, 1.5);
      return { ...match, call: next, crowd: next.crowd, quality: next.quality };
    }
    miss(next, oppFault ? `${who.opp.ringName} isn't where they're supposed to be.` : "That wasn't the spot. Somebody's lost.", oppFault);
    return { ...match, call: next, crowd: next.crowd, quality: next.quality };
  }
  enqueueSpot(next, beat?.spot ?? "heat", who.you, who.opp, rng, withLimb(next, who.you, act, line));
  advance(next, 1.5);
  return { ...match, call: next, crowd: next.crowd, quality: next.quality };
}

const HOOK: LivePromo["choices"] = [
  { id: "bullet", label: "Hit the bullet point", blurb: "The line they wrote. Safe." },
  { id: "town", label: "Work the local town", blurb: "Cheap pop for a face. Cheap heat for a heel." },
  { id: "silence", label: "Let the silence breathe", blurb: "A pause. Dead in a comedy town." },
];

const BREAK_SCRIPT: LivePromo["choices"][number] = {
  id: "break",
  label: "Break the script",
  blurb: "They didn't ask. The reckless lines open.",
};

const TRADE: LivePromo["choices"] = [
  { id: "sell", label: "Sell their line", blurb: "Give them the heat. Sets the program." },
  { id: "cook", label: "Cook them off-script", blurb: "Your mouth against theirs." },
  { id: "chest", label: "Step into their chest", blurb: "No-sell. The boys will hear it." },
];

const BUTTON: LivePromo["choices"] = [
  { id: "line", label: "Say their line and walk", blurb: "The button they asked for." },
  { id: "shoot", label: "Drop a worked shoot", blurb: "A shoot that was worked. Some towns buy it." },
  { id: "brawl", label: "Take a cheap shot", blurb: "Pull-apart. The mic is over." },
];

function hookChoices(freedom: StarFreedom, broken: boolean): LivePromo["choices"] {
  if (freedom === "script" && !broken) return [HOOK[0]!, BREAK_SCRIPT];
  return HOOK;
}

function cutIn(opp: Wrestler, boys: number) {
  if (boys >= 18) return `${opp.ringName} brings the locker room into it.`;
  if (opp.alignment === "heel") return `${opp.ringName} cuts you off and takes the heat.`;
  if (opp.alignment === "face") return `${opp.ringName} cuts in. The building is with them.`;
  return `${opp.ringName} talks like they've been here longer.`;
}

function mouthOf(w: Wrestler) {
  return w.stats.charisma * 0.6 + w.stats.psychology * 0.4;
}

export function buildLivePromo(input: {
  you: Wrestler;
  opp: Wrestler | null;
  prestige: number;
  freedom: StarFreedom;
  asked: StarLine;
  productId: ProductId;
  feudHeat: number;
}): LivePromo {
  const crowd = clamp(Math.round(40 + input.prestige * 0.2 + input.feudHeat * 0.2), 0, 100);
  return {
    beat: 1,
    crowd,
    askedLine: input.asked,
    opponentId: input.opp?.id,
    scriptFollowed: true,
    log: ["You're on. The bullet is in your head."],
    choices: hookChoices(input.freedom, false),
    freedom: input.freedom,
    productId: input.productId,
    trustDelta: 0,
    boysDelta: 0,
    popDelta: 0,
    conditionDelta: 0,
    scriptBroken: false,
    over: false,
    openProgram: false,
    feudBump: 0,
    button: "",
  };
}

export function chooseLivePromo(live: LivePromo, id: string, you: Wrestler, opp: Wrestler | null, boys: number): LivePromo {
  if (live.over) return live;
  const next: LivePromo = {
    ...live,
    log: [...live.log],
    choices: [...live.choices],
  };
  const comic = next.productId === "comedy" || next.productId === "viral";

  if (next.beat === 1 && id === "break") {
    next.scriptBroken = true;
    next.scriptFollowed = false;
    next.log.push("You stepped off the bullet.");
    next.choices = hookChoices(next.freedom, true);
    return next;
  }

  if (next.beat === 1) {
    if (id === "bullet") {
      next.crowd = clamp(next.crowd + 4, 0, 100);
      next.trustDelta += 3;
      next.log.push("You hit the bullet. The room stayed.");
    } else if (id === "town") {
      const hot = you.stats.charisma >= 55;
      const cold = you.stats.charisma < 40;
      const face = you.alignment !== "heel";
      next.crowd = clamp(next.crowd + (hot ? 12 : cold ? -6 : 4), 0, 100);
      next.trustDelta += hot ? 1 : cold ? -2 : 0;
      if (next.freedom === "script") next.scriptFollowed = false;
      next.log.push(
        face
          ? hot
            ? "Cheap pop. They knew the town."
            : cold
              ? "You said the town. Nobody cared."
              : "A polite pop for the town."
          : hot
            ? "Cheap heat. They booed the right name."
            : cold
              ? "You tried for heat and got nothing."
              : "A little heat. Not much.",
      );
    } else if (id === "silence") {
      if (next.freedom === "script") next.scriptFollowed = false;
      if (comic) {
        next.crowd = clamp(next.crowd - 12, 0, 100);
        next.trustDelta -= 2;
        next.log.push("Dead air. This town paid for a bit.");
      } else if (you.stats.psychology >= 55) {
        next.crowd = clamp(next.crowd + 14, 0, 100);
        next.trustDelta += 1;
        next.log.push("You let it sit. They leaned in.");
      } else {
        next.crowd = clamp(next.crowd - 6, 0, 100);
        next.trustDelta -= 2;
        next.log.push("The silence was empty.");
      }
    } else return live;

    if (opp && next.opponentId === opp.id) {
      next.beat = 2;
      next.log.push(cutIn(opp, boys));
      next.choices = TRADE;
    } else {
      next.beat = 3;
      next.log.push("Nobody across from you. Take it home.");
      next.choices = BUTTON;
    }
    return next;
  }

  if (next.beat === 2 && opp) {
    if (id === "sell") {
      next.trustDelta += 4;
      next.crowd = clamp(next.crowd + 5, 0, 100);
      next.openProgram = true;
      next.log.push(`You sold ${opp.ringName}'s line. The heat is theirs.`);
    } else if (id === "cook") {
      const win = mouthOf(you) >= mouthOf(opp);
      next.scriptFollowed = false;
      if (win) {
        next.crowd = clamp(next.crowd + 12, 0, 100);
        next.popDelta += 2;
        next.log.push(`${opp.ringName} looks foolish. You cooked them.`);
      } else {
        next.crowd = clamp(next.crowd - 10, 0, 100);
        next.trustDelta -= 4;
        next.log.push(`You stumbled. ${opp.ringName} kept the mic.`);
      }
    } else if (id === "chest") {
      const body = Math.max(you.stats.power, you.stats.toughness);
      next.scriptFollowed = false;
      next.boysDelta += 4;
      if (next.productId === "comedy") {
        next.crowd = clamp(next.crowd - 14, 0, 100);
        next.log.push("You no-sold a joke. The bit died.");
      } else if ((next.productId === "hardcore" || next.productId === "strong") && body >= 45) {
        next.crowd = clamp(next.crowd + (body >= 55 ? 14 : 8), 0, 100);
        next.log.push("You stepped into them. This town wanted a fight.");
      } else if (body >= 55) {
        next.crowd = clamp(next.crowd + 6, 0, 100);
        next.log.push("You no-sold it. The boys saw it.");
      } else {
        next.crowd = clamp(next.crowd - 8, 0, 100);
        next.log.push("You stepped in and bounced off.");
      }
    } else return live;
    next.beat = 3;
    next.choices = BUTTON;
    next.log.push("Time to go home.");
    return next;
  }

  if (next.beat === 3) {
    if (id === "line") {
      next.crowd = clamp(next.crowd + 8, 0, 100);
      next.trustDelta += 2;
      next.button = "line";
      next.log.push("You said their line and walked.");
    } else if (id === "shoot") {
      const spike = next.productId === "workrate" || next.productId === "viral";
      next.crowd = clamp(next.crowd + (spike ? 16 : 4), 0, 100);
      if (next.freedom !== "open" && next.askedLine !== "shoot") next.trustDelta -= 6;
      if (next.askedLine !== "shoot") next.scriptFollowed = false;
      next.button = "shoot";
      next.log.push(spike ? "A worked shoot. This town bought it." : "A worked shoot. The room didn't need it.");
    } else if (id === "brawl") {
      next.conditionDelta -= 4;
      next.feudBump += 15;
      next.crowd = clamp(next.crowd + 8, 0, 100);
      next.scriptFollowed = false;
      next.button = "brawl";
      next.log.push("Cheap shot. Pull-apart. The mic is over.");
    } else return live;
    next.over = true;
    next.choices = [];
    return next;
  }

  return live;
}
