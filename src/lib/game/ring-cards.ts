import type {
  Alignment,
  FlowKind,
  LiveCall,
  RingControl,
  RingDeck,
  SpotCard,
  SpotCategory,
  Style,
  Wrestler,
} from "./types";
import { KEY_TALENT } from "./key-talent.ts";

export type RingSlot = "basic" | "signature" | "finisher";
export type RingKind = "attack" | "showtime" | "defense";
export type RingSubtype = "standard" | "high-risk" | "momentum";

export interface RingCardDef {
  id: string;
  title: string;
  blurb: string;
  slot: RingSlot;
  kind: RingKind;
  subtype: RingSubtype;
  styles?: Style[];
  alignment?: Alignment | "any";
  flow: FlowKind;
  category: SpotCategory;
  spot: SpotCard["spot"];
  wind: number;
  volt: number;
  botch: number;
  limbBonus?: boolean;
  when: "you" | "opponent" | "fifty" | "any";
  needs?: "grounded" | "cornered" | "dazed" | "top" | "going-home" | "fire";
}

export const BASIC_MIN = 8;
export const BASIC_MAX = 12;
export const SIGNATURE_MAX = 5;

export const RING_CARDS: RingCardDef[] = [
  {
    id: "collar",
    title: "Collar-and-Elbow",
    blurb: "Feel them out. The match starts in the tie-up.",
    slot: "basic",
    kind: "attack",
    subtype: "standard",
    flow: "chain",
    category: "chain",
    spot: "lockup",
    wind: 5,
    volt: 4,
    botch: 0.04,
    when: "fifty",
  },
  {
    id: "snapmare",
    title: "Snapmare",
    blurb: "Take them to the mat and set the limb.",
    slot: "basic",
    kind: "attack",
    subtype: "standard",
    flow: "setup-mat",
    category: "chain",
    spot: "chain",
    wind: 6,
    volt: 4,
    botch: 0.05,
    when: "you",
  },
  {
    id: "irish",
    title: "Irish Whip",
    blurb: "Send them to the ropes. The next spot is the payoff.",
    slot: "basic",
    kind: "attack",
    subtype: "standard",
    flow: "setup-ropes",
    category: "chain",
    spot: "chain",
    wind: 6,
    volt: 5,
    botch: 0.05,
    when: "you",
  },
  {
    id: "corner-whip",
    title: "Whip to the Corner",
    blurb: "Park them in the turnbuckles.",
    slot: "basic",
    kind: "attack",
    subtype: "standard",
    flow: "setup-corner",
    category: "chain",
    spot: "chain",
    wind: 7,
    volt: 5,
    botch: 0.06,
    when: "you",
  },
  {
    id: "forearm",
    title: "Trade Forearms",
    blurb: "Center of the ring. Whoever hits harder takes it.",
    slot: "basic",
    kind: "attack",
    subtype: "momentum",
    flow: "trade",
    category: "chain",
    spot: "chain",
    wind: 7,
    volt: 6,
    botch: 0.07,
    when: "fifty",
  },
  {
    id: "armdrag",
    title: "Arm Drag",
    blurb: "Chain wrestling. The technician's answer to a lockup.",
    slot: "basic",
    kind: "attack",
    subtype: "standard",
    flow: "chain",
    category: "chain",
    spot: "chain",
    wind: 6,
    volt: 5,
    botch: 0.05,
    when: "fifty",
  },
  {
    id: "clothesline",
    title: "Clothesline",
    blurb: "A basic strike that puts them down.",
    slot: "basic",
    kind: "attack",
    subtype: "standard",
    flow: "signature",
    category: "chain",
    spot: "shine",
    wind: 8,
    volt: 6,
    botch: 0.08,
    when: "you",
  },
  {
    id: "limb-work",
    title: "Work the Target Limb",
    blurb: "Stay on the body part the match is about.",
    slot: "basic",
    kind: "attack",
    subtype: "standard",
    flow: "payoff-limb",
    category: "limb",
    spot: "chain",
    wind: 7,
    volt: 6,
    botch: 0.06,
    limbBonus: true,
    when: "you",
    needs: "grounded",
  },
  {
    id: "avalanche",
    title: "Avalanche in the Corner",
    blurb: "They have nowhere to go. High risk if the timing is off.",
    slot: "basic",
    kind: "attack",
    subtype: "high-risk",
    flow: "payoff-corner",
    category: "high-spot",
    spot: "high-spot",
    wind: 11,
    volt: 10,
    botch: 0.15,
    when: "you",
    needs: "cornered",
  },
  {
    id: "top-dive",
    title: "Dive off the Top",
    blurb: "Leave the ring. The building comes with you.",
    slot: "basic",
    kind: "attack",
    subtype: "high-risk",
    styles: ["highflyer", "allrounder"],
    flow: "payoff-dazed",
    category: "high-spot",
    spot: "high-spot",
    wind: 12,
    volt: 11,
    botch: 0.16,
    when: "you",
    needs: "top",
  },
  {
    id: "pose",
    title: "Play to the Hard Camera",
    blurb: "A face gesture. Give them a second to get behind you.",
    slot: "basic",
    kind: "showtime",
    subtype: "standard",
    alignment: "face",
    flow: "hope",
    category: "rest-hold",
    spot: "hope",
    wind: 2,
    volt: 7,
    botch: 0.04,
    when: "opponent",
  },
  {
    id: "fire-gesture",
    title: "Fire Up",
    blurb: "The comeback gesture. It only lands if the fire is there.",
    slot: "basic",
    kind: "showtime",
    subtype: "momentum",
    alignment: "face",
    flow: "fire-up",
    category: "signature",
    spot: "signature",
    wind: 0,
    volt: 14,
    botch: 0.08,
    when: "opponent",
    needs: "fire",
  },
  {
    id: "jaw",
    title: "Jaw at the Crowd",
    blurb: "Heel heat. Make them hate the next hold.",
    slot: "basic",
    kind: "showtime",
    subtype: "standard",
    alignment: "heel",
    flow: "cheap",
    category: "heat-tactic",
    spot: "heat",
    wind: 4,
    volt: 6,
    botch: 0.07,
    when: "any",
  },
  {
    id: "stall",
    title: "Stall and Pose",
    blurb: "A heel stall. Hand them the match for a beat and draw the heat.",
    slot: "basic",
    kind: "showtime",
    subtype: "standard",
    alignment: "heel",
    flow: "feed",
    category: "heat-tactic",
    spot: "heat",
    wind: -4,
    volt: 3,
    botch: 0.03,
    when: "you",
  },
  {
    id: "bump",
    title: "Flat-Back Bump",
    blurb: "Take the move. Sell it like it mattered.",
    slot: "basic",
    kind: "defense",
    subtype: "standard",
    flow: "bump",
    category: "high-spot",
    spot: "high-spot",
    wind: 4,
    volt: 9,
    botch: 0.04,
    when: "opponent",
  },
  {
    id: "sell",
    title: "Sell the Limb",
    blurb: "Scream the body part. The heat needs a reason.",
    slot: "basic",
    kind: "defense",
    subtype: "standard",
    flow: "sell-limb",
    category: "limb",
    spot: "heat",
    wind: -6,
    volt: 8,
    botch: 0.03,
    limbBonus: true,
    when: "opponent",
  },
  {
    id: "cover-up",
    title: "Cover Up",
    blurb: "A hope spot. Flash a counter and stay alive.",
    slot: "basic",
    kind: "defense",
    subtype: "standard",
    flow: "hope",
    category: "chain",
    spot: "hope",
    wind: 6,
    volt: 6,
    botch: 0.1,
    when: "opponent",
  },
  {
    id: "duck",
    title: "Duck and Hit the Ropes",
    blurb: "Get out of the way and come back with the advantage.",
    slot: "basic",
    kind: "defense",
    subtype: "standard",
    flow: "duck-ropes",
    category: "high-spot",
    spot: "high-spot",
    wind: 8,
    volt: 7,
    botch: 0.09,
    when: "fifty",
  },
  {
    id: "no-sell",
    title: "No-Sell",
    blurb: "Refuse the bump. The boys notice. The match can come apart.",
    slot: "basic",
    kind: "defense",
    subtype: "momentum",
    flow: "no-sell",
    category: "heat-tactic",
    spot: "heat",
    wind: 8,
    volt: 4,
    botch: 0.14,
    when: "opponent",
  },
  {
    id: "feed",
    title: "Feed the Cutoff",
    blurb: "Let them take the match. The story needs the heat.",
    slot: "basic",
    kind: "defense",
    subtype: "standard",
    flow: "feed",
    category: "rest-hold",
    spot: "rest",
    wind: -8,
    volt: 2,
    botch: 0.03,
    when: "you",
  },
  {
    id: "sig-named",
    title: "Signature",
    blurb: "The move they know you for.",
    slot: "signature",
    kind: "attack",
    subtype: "standard",
    flow: "signature",
    category: "signature",
    spot: "signature",
    wind: 10,
    volt: 9,
    botch: 0.1,
    when: "you",
  },
  {
    id: "sig-power",
    title: "Running Powerslam",
    blurb: "Power. Pick them up and put them down.",
    slot: "signature",
    kind: "attack",
    subtype: "standard",
    styles: ["powerhouse", "allrounder"],
    flow: "signature",
    category: "signature",
    spot: "signature",
    wind: 11,
    volt: 9,
    botch: 0.11,
    when: "you",
  },
  {
    id: "sig-tech",
    title: "Dragon Screw",
    blurb: "Technical. The knee becomes the match.",
    slot: "signature",
    kind: "attack",
    subtype: "standard",
    styles: ["technician", "allrounder"],
    flow: "payoff-limb",
    category: "limb",
    spot: "chain",
    wind: 8,
    volt: 8,
    botch: 0.08,
    limbBonus: true,
    when: "you",
  },
  {
    id: "sig-fly",
    title: "Springboard Crossbody",
    blurb: "High risk. Leave the mat and hope the timing holds.",
    slot: "signature",
    kind: "attack",
    subtype: "high-risk",
    styles: ["highflyer", "allrounder"],
    flow: "payoff-dazed",
    category: "high-spot",
    spot: "high-spot",
    wind: 12,
    volt: 12,
    botch: 0.17,
    when: "you",
  },
  {
    id: "sig-brawl",
    title: "Discus Lariat",
    blurb: "Brawling. Turn and throw the arm.",
    slot: "signature",
    kind: "attack",
    subtype: "momentum",
    styles: ["brawler", "allrounder"],
    flow: "signature",
    category: "signature",
    spot: "signature",
    wind: 10,
    volt: 9,
    botch: 0.12,
    when: "you",
  },
  {
    id: "sig-second",
    title: "Second-Rope Splash",
    blurb: "Momentum. It hits harder once the run is going.",
    slot: "signature",
    kind: "attack",
    subtype: "momentum",
    flow: "signature",
    category: "signature",
    spot: "signature",
    wind: 11,
    volt: 8,
    botch: 0.12,
    when: "you",
  },
  {
    id: "sig-heel",
    title: "Eye Rake into a Slam",
    blurb: "A heel signature. Cheap, then the slam.",
    slot: "signature",
    kind: "showtime",
    subtype: "standard",
    alignment: "heel",
    flow: "cheap",
    category: "heat-tactic",
    spot: "heat",
    wind: 8,
    volt: 8,
    botch: 0.1,
    when: "you",
  },
  {
    id: "sig-face",
    title: "Comeback Clothesline",
    blurb: "A face signature. The building stands up with it.",
    slot: "signature",
    kind: "showtime",
    subtype: "momentum",
    alignment: "face",
    flow: "signature",
    category: "signature",
    spot: "signature",
    wind: 10,
    volt: 11,
    botch: 0.1,
    when: "you",
  },
  {
    id: "fin-named",
    title: "Finisher",
    blurb: "Your finish. Early, it is a near-fall. The booker still calls the result.",
    slot: "finisher",
    kind: "attack",
    subtype: "standard",
    flow: "finisher",
    category: "signature",
    spot: "signature",
    wind: 12,
    volt: 13,
    botch: 0.12,
    when: "you",
    needs: "going-home",
  },
  {
    id: "fin-power",
    title: "Powerbomb",
    blurb: "A power finish. They stay down if the match is ready.",
    slot: "finisher",
    kind: "attack",
    subtype: "standard",
    styles: ["powerhouse", "brawler", "allrounder"],
    flow: "finisher",
    category: "signature",
    spot: "signature",
    wind: 13,
    volt: 13,
    botch: 0.13,
    when: "you",
    needs: "going-home",
  },
  {
    id: "fin-fly",
    title: "Shooting Star Press",
    blurb: "A flying finish. High risk, and the booker still owns the three.",
    slot: "finisher",
    kind: "attack",
    subtype: "high-risk",
    styles: ["highflyer", "allrounder"],
    flow: "finisher",
    category: "signature",
    spot: "signature",
    wind: 13,
    volt: 14,
    botch: 0.18,
    when: "you",
    needs: "going-home",
  },
  {
    id: "fin-tech",
    title: "Crossface",
    blurb: "A technical finish. Lock it and wait for the tap.",
    slot: "finisher",
    kind: "attack",
    subtype: "standard",
    styles: ["technician", "allrounder"],
    flow: "finisher",
    category: "signature",
    spot: "signature",
    wind: 10,
    volt: 12,
    botch: 0.1,
    when: "you",
    needs: "going-home",
  },
];

for (const row of KEY_TALENT) {
  RING_CARDS.push(
    {
      id: row.signatureId,
      title: row.signature,
      blurb: `${row.ringName}'s signature. ${row.comboName} pays when it follows ${row.combo[0]}.`,
      slot: "signature",
      kind: "attack",
      subtype: "momentum",
      flow: "signature",
      category: "signature",
      spot: "signature",
      wind: 10,
      volt: 10,
      botch: 0.1,
      when: "you",
    },
    {
      id: row.finisherId,
      title: row.finisher,
      blurb: `${row.ringName}'s finish.`,
      slot: "finisher",
      kind: "attack",
      subtype: "high-risk",
      flow: "finisher",
      category: "signature",
      spot: "signature",
      wind: 12,
      volt: 13,
      botch: 0.12,
      when: "you",
      needs: "going-home",
    },
  );
}

const BY_ID = new Map(RING_CARDS.map((card) => [card.id, card]));

export function cardById(id: string) {
  return BY_ID.get(id) ?? null;
}

function fitsStyle(card: RingCardDef, style: Style) {
  return !card.styles || card.styles.includes(style) || style === "allrounder";
}

function fitsAlign(card: RingCardDef, alignment: Alignment) {
  if (!card.alignment || card.alignment === "any") return true;
  if (alignment === "tweener") return true;
  return card.alignment === alignment;
}

export function ownedCards(you: Wrestler) {
  const legal = RING_CARDS.filter((card) => fitsStyle(card, you.style) && fitsAlign(card, you.alignment));
  if (!you.ownedCardIds?.length) return legal;
  const owned = new Set(you.ownedCardIds);
  return RING_CARDS.filter((card) => owned.has(card.id));
}

export function starterDeck(you: Wrestler): RingDeck {
  const owned = ownedCards(you);
  const basicPool = owned.filter((card) => card.slot === "basic");
  const preferred = [
    "collar",
    "forearm",
    "armdrag",
    "duck",
    "snapmare",
    "irish",
    "clothesline",
    you.alignment === "heel" ? "jaw" : "pose",
    "bump",
    "sell",
    "cover-up",
    "feed",
  ];
  const basic = preferred.filter((id) => basicPool.some((card) => card.id === id)).slice(0, BASIC_MAX);
  for (const card of basicPool) {
    if (basic.length >= 10) break;
    if (!basic.includes(card.id)) basic.push(card.id);
  }
  const signatures = owned
    .filter((card) => card.slot === "signature")
    .slice(0, 2)
    .map((card) => card.id);
  const finisher = owned.find((card) => card.id === "fin-named")?.id ?? owned.find((card) => card.slot === "finisher")?.id ?? "fin-named";
  return { basic, signatures, finisher };
}

export function ensureRingDeck(you: Wrestler) {
  const owned = new Set(
    (you.ownedCardIds?.length ? you.ownedCardIds : ownedCards(you).map((card) => card.id)).filter((id) => cardById(id)),
  );
  const starter = starterDeck(you);
  const raw = you.ringDeck;
  const basic = (raw?.basic ?? []).filter((id) => owned.has(id) && cardById(id)?.slot === "basic");
  const signatures = (raw?.signatures ?? []).filter((id) => owned.has(id) && cardById(id)?.slot === "signature").slice(0, SIGNATURE_MAX);
  const finisher = raw?.finisher && owned.has(raw.finisher) && cardById(raw.finisher)?.slot === "finisher" ? raw.finisher : starter.finisher;
  you.ringDeck = {
    basic: basic.length >= BASIC_MIN ? basic.slice(0, BASIC_MAX) : starter.basic,
    signatures: signatures.length ? signatures : starter.signatures,
    finisher,
  };
  return you.ringDeck;
}

export function writeRingDeck(you: Wrestler, next: RingDeck) {
  you.ringDeck = next;
  return ensureRingDeck(you);
}

function controlOf(call: LiveCall): RingControl {
  return call.control === "you" || call.control === "opponent" || call.control === "fifty-fifty" ? call.control : "fifty-fifty";
}

function finisherReady(call: LiveCall) {
  if (call.goingHome) return true;
  if (call.opponentState === "dazed") return true;
  const booked = call.bookedMinutes ?? call.minutes ?? 10;
  const late = (call.elapsedMinutes ?? 0) >= booked * 0.55;
  return late && (call.voltage ?? 0) >= 70;
}

function legal(card: RingCardDef, call: LiveCall, you: Wrestler) {
  if (!fitsAlign(card, you.alignment)) return false;
  const control = controlOf(call);
  if (card.when === "you" && control !== "you") return false;
  if (card.when === "opponent" && control !== "opponent") return false;
  if (card.when === "fifty" && control !== "fifty-fifty") return false;
  const state = call.opponentState || "fresh";
  const pos = call.position || "center";
  if (card.needs === "grounded" && state !== "grounded") return false;
  if (card.needs === "cornered" && state !== "cornered" && pos !== "corner") return false;
  if (card.needs === "dazed" && state !== "dazed") return false;
  if (card.needs === "top" && pos !== "top-rope") return false;
  if (card.needs === "fire" && (call.fire ?? 0) < 80) return false;
  if (card.needs === "going-home" && !finisherReady(call)) return false;
  if (card.flow === "setup-corner" && pos === "corner") return false;
  if (card.flow === "setup-ropes" && pos === "ropes") return false;
  if (card.flow === "setup-top" && pos === "top-rope") return false;
  return true;
}

function titled(card: RingCardDef, you: Wrestler) {
  if (card.id === "sig-named") return you.signatureMove?.trim() || you.signature || card.title;
  if (card.id === "fin-named") return you.finisherMove?.trim() || you.finisher || card.title;
  return card.title;
}

function tuned(card: RingCardDef, call: LiveCall, you: Wrestler) {
  let volt = card.volt;
  let botch = card.botch;
  if (card.styles?.includes(you.style)) {
    volt += 2;
    botch -= 0.03;
  } else if (card.styles && you.style !== "allrounder") {
    botch += 0.04;
  }
  const rolling = (call.comboChain?.length ?? 0) >= 1 || (call.fire ?? 0) >= 40;
  if (card.subtype === "momentum" && rolling) {
    volt += 3;
    botch -= 0.02;
  }
  return { volt, botch: Math.max(0.02, Math.min(0.4, botch)) };
}

function toSpot(card: RingCardDef, call: LiveCall, you: Wrestler, index: number): SpotCard {
  const fit = tuned(card, call, you);
  const hot =
    card.slot !== "basic" ||
    card.needs === "grounded" ||
    card.needs === "cornered" ||
    card.needs === "top" ||
    card.needs === "fire" ||
    card.needs === "going-home";
  return {
    id: `f${index}`,
    title: titled(card, you),
    category: card.category,
    windCost: card.wind,
    voltageDelta: fit.volt,
    botchChance: fit.botch,
    limbBonus: Boolean(card.limbBonus),
    hot,
    flow: card.flow,
    spot: card.spot,
    kind: card.kind,
    subtype: card.subtype,
    slot: card.slot,
    blurb: card.blurb,
    cardKey: card.id,
  };
}

export const HAND_SIZE = 5;

function deckKeys(you: Wrestler) {
  const deck = ensureRingDeck(you);
  return [...deck.basic, ...deck.signatures, deck.finisher];
}

function shuffle(keys: string[], rng: () => number) {
  const next = keys.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const swap = next[i]!;
    next[i] = next[j]!;
    next[j] = swap;
  }
  return next;
}

function lockOf(card: RingCardDef, call: LiveCall, you: Wrestler) {
  if (legal(card, call, you)) return "";
  const control = controlOf(call);
  if (card.when === "you" && control !== "you") return "Needs you on offense.";
  if (card.when === "opponent" && control !== "opponent") return "Only while you're selling.";
  if (card.when === "fifty" && control !== "fifty-fifty") return "Only in a standoff.";
  if (card.needs === "grounded") return "They have to be down.";
  if (card.needs === "cornered") return "They have to be in the corner.";
  if (card.needs === "top") return "You have to be on the top rope.";
  if (card.needs === "fire") return "Fire has to be at 80.";
  if (card.needs === "going-home") return "The finish isn't ready.";
  if (card.flow === "setup-corner") return "They're already in the corner.";
  if (card.flow === "setup-ropes") return "They're already on the ropes.";
  return "Not this spot.";
}

function drawOne(call: LiveCall, rng: () => number) {
  if (!call.drawPile?.length && call.discardPile?.length) {
    call.drawPile = shuffle(call.discardPile, rng);
    call.discardPile = [];
  }
  const key = call.drawPile?.shift();
  return key ?? null;
}

function refreshHand(call: LiveCall, you: Wrestler) {
  const hand = call.hand ?? [];
  hand.forEach((spot, index) => {
    const def = spot.cardKey ? cardById(spot.cardKey) : null;
    if (!def) return;
    const next = toSpot(def, call, you, index);
    const ready = legal(def, call, you);
    const wind = call.wind ?? 80;
    const gassed = ready && def.wind > 0 && wind < def.wind && (call.freeWind ?? 0) <= 0;
    spot.playable = ready && !gassed;
    spot.lock = spot.playable ? "" : gassed ? "No gas for that." : lockOf(def, call, you);
    spot.voltageDelta = next.voltageDelta;
    spot.botchChance = next.botchChance;
    spot.hot = next.hot;
    spot.walked = false;
    spot.called = false;
    spot.id = `f${index}`;
  });
  const control = controlOf(call);
  const open = hand.filter((card) => card.playable);
  const preferred =
    control === "opponent"
      ? open.find((card) => card.flow === "sell-limb") ?? open[0]
      : control === "fifty-fifty"
        ? open.find((card) => card.flow === "chain" || card.flow === "trade") ?? open[0]
        : open.find((card) => card.hot) ?? open.find((card) => card.flow === "feed") ?? open[0];
  if (preferred) {
    preferred.walked = true;
    preferred.called = call.freedom === "script" && !call.youLead;
  }
  call.hand = hand;
  return hand;
}

export function drawLiveHand(call: LiveCall, you: Wrestler, rng: () => number): SpotCard[] {
  if (!call.drawPile && !call.discardPile) {
    call.drawPile = shuffle(deckKeys(you), rng);
    call.discardPile = [];
    call.hand = [];
  }
  if (!call.hand) call.hand = [];
  while ((call.hand?.length ?? 0) < HAND_SIZE) {
    const key = drawOne(call, rng);
    if (!key) break;
    const def = cardById(key);
    if (!def) continue;
    call.hand.push(toSpot(def, call, you, call.hand.length));
  }
  refreshHand(call, you);
  let guard = 0;
  while (!(call.hand ?? []).some((card) => card.playable) && guard < 4) {
    guard += 1;
    const key = drawOne(call, rng);
    if (!key) break;
    const def = cardById(key);
    if (!def) continue;
    call.hand!.push(toSpot(def, call, you, call.hand!.length));
    refreshHand(call, you);
  }
  return call.hand ?? [];
}

export function spendCard(call: LiveCall, card: SpotCard) {
  call.hand = (call.hand ?? []).filter((spot) => spot.id !== card.id);
  if (card.cardKey) call.discardPile = [...(call.discardPile ?? []), card.cardKey];
  call.lastPlay = { title: card.title, kind: card.kind, flow: card.flow, n: (call.flowBeat ?? 0) + 1 };
}

export function cycleCard(call: LiveCall, cardId: string, you: Wrestler, rng: () => number) {
  const card = (call.hand ?? []).find((spot) => spot.id === cardId);
  if (!card || card.playable) return false;
  spendCard(call, card);
  drawLiveHand(call, you, rng);
  return true;
}

export function dealFromDeck(call: LiveCall, you: Wrestler, rng: () => number = Math.random): SpotCard[] {
  return drawLiveHand(call, you, rng);
}
