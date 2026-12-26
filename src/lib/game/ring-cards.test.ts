import assert from "node:assert/strict";
import test from "node:test";
import { HAND_SIZE, cycleCard, dealFromDeck, ensureRingDeck, spendCard, starterDeck, writeRingDeck } from "./ring-cards.ts";
import type { LiveCall, Wrestler } from "./types.ts";

function worker(partial: Partial<Wrestler> = {}): Wrestler {
  return {
    id: "you-star",
    name: "Alex",
    ringName: "Alex Crowe",
    hometown: "Dayton",
    gimmick: "None",
    alignment: "face",
    style: "highflyer",
    lookId: "highflyer",
    hue: 0,
    gender: "man",
    tagPartnerId: null,
    stats: { power: 40, technical: 50, aerial: 70, charisma: 50, stamina: 50, psychology: 50, toughness: 40 },
    popularity: 20,
    momentum: 10,
    morale: 70,
    condition: 100,
    age: 24,
    experience: 4,
    finisher: "Nightfall",
    signature: "The Cut",
    finisherMove: "Shooting Star Press",
    signatureMove: "Springboard Crossbody",
    contract: {
      wrestlerId: "you-star",
      kind: "handshake",
      appearanceFee: 0,
      monthlySalary: 0,
      merchCut: 0,
      perks: [],
      months: 0,
      countered: false,
      note: "",
      askFee: 0,
      askSalary: 0,
      askMerch: 0,
      askPerks: [],
      promotionId: "",
      exclusive: false,
      weeks: 0,
    },
    injuredWeeks: 0,
    isPlayer: true,
    wins: 0,
    losses: 0,
    draws: 0,
    ...partial,
  } as Wrestler;
}

function call(partial: Partial<LiveCall> = {}): LiveCall {
  return {
    mode: "called",
    roomLine: "",
    pbp: "",
    color: null,
    voiceId: "",
    colorVoiceId: null,
    finishAsk: "go-over",
    productId: "territory",
    minutes: 10,
    place: "house",
    beats: [],
    cursor: 0,
    pending: [],
    revealed: [],
    choices: [],
    instruction: "",
    instructionFrom: "",
    phase: "call",
    quality: 50,
    crowd: 40,
    control: "you",
    position: "center",
    opponentState: "standing",
    flowBeat: 0,
    freedom: "open",
    ...partial,
  } as LiveCall;
}

test("starter deck stays inside the Live the Life limits", () => {
  const you = worker();
  const deck = starterDeck(you);
  assert.ok(deck.basic.length >= 8 && deck.basic.length <= 12);
  assert.ok(deck.signatures.length <= 5);
  assert.equal(deck.finisher, "fin-named");
});

test("a short deck is repaired and a heel does not keep face-only cards", () => {
  const you = worker({ alignment: "heel", ringDeck: { basic: ["pose"], signatures: ["sig-face"], finisher: "nope" } });
  const deck = ensureRingDeck(you);
  assert.ok(deck.basic.length >= 8);
  assert.equal(deck.signatures.includes("sig-face"), false);
  assert.ok(deck.finisher.startsWith("fin-"));
});

function seq(values: number[]) {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
}

test("the opening hand is a random draw and stays in hand", () => {
  const you = worker();
  ensureRingDeck(you);
  const first = call({ control: "fifty-fifty" });
  const hand = dealFromDeck(first, you, seq([0.1, 0.8, 0.3, 0.6, 0.2, 0.9]));
  assert.ok(hand.length >= HAND_SIZE);
  assert.ok(hand.some((card) => card.playable));
  const kept = hand.map((card) => card.cardKey);
  const played = hand.find((card) => card.playable) ?? hand[0]!;
  spendCard(first, played);
  const next = dealFromDeck(first, you, seq([0.4, 0.2]));
  assert.ok(next.length >= HAND_SIZE);
  assert.equal(next.filter((card) => kept.includes(card.cardKey) && card.cardKey !== played.cardKey).length, kept.length - 1);
  assert.equal(first.discardPile?.includes(played.cardKey!), true);
});

test("a finisher can sit in hand and stays locked until the ring is ready", () => {
  const you = worker();
  ensureRingDeck(you);
  const live = call({ control: "you", opponentState: "standing", goingHome: false, voltage: 20, elapsedMinutes: 1 });
  live.drawPile = ["fin-named", "collar", "snapmare", "irish", "clothesline", "feed"];
  live.discardPile = [];
  live.hand = [];
  const hand = dealFromDeck(live, you, () => 0);
  const finisher = hand.find((card) => card.cardKey === "fin-named");
  assert.ok(finisher);
  assert.equal(finisher?.playable, false);
  live.goingHome = true;
  live.opponentState = "dazed";
  const ready = dealFromDeck(live, you, () => 0);
  assert.equal(ready.find((card) => card.cardKey === "fin-named")?.playable, true);
  assert.equal(ready.find((card) => card.cardKey === "fin-named")?.title, "Shooting Star Press");
});

test("a benched card is never drawn", () => {
  const you = worker({ style: "allrounder" });
  const deck = starterDeck(you);
  you.ringDeck = { ...deck, basic: deck.basic.map((id) => (id === "armdrag" ? "corner-whip" : id)) };
  const live = call({ control: "fifty-fifty" });
  const seen = new Set<string>();
  for (let n = 0; n < 8; n++) {
    const hand = dealFromDeck(live, you, seq([0.2, 0.7, 0.4, 0.9, 0.1]));
    for (const card of hand) seen.add(card.cardKey ?? "");
    const locked = hand.find((card) => !card.playable);
    if (locked) cycleCard(live, locked.id, you, () => 0.3);
  }
  assert.equal(seen.has("armdrag"), false);
});

test("a hand with nothing playable draws until a card fits", () => {
  const you = worker();
  ensureRingDeck(you);
  const live = call({ control: "opponent", fire: 10 });
  live.drawPile = ["snapmare", "irish", "clothesline", "feed", "collar", "bump", "sell", "cover-up"];
  live.discardPile = [];
  live.hand = [];
  const hand = dealFromDeck(live, you, () => 0);
  assert.ok(hand.some((card) => card.playable));
});

test("writeRingDeck refuses a deck under the basic minimum", () => {
  const you = worker();
  const deck = writeRingDeck(you, { basic: ["collar"], signatures: [], finisher: "fin-named" });
  assert.ok(deck.basic.length >= 8);
});
