import assert from "node:assert/strict";
import test from "node:test";
import { dealFromDeck, ensureRingDeck, starterDeck, writeRingDeck } from "./ring-cards.ts";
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

test("offense deals from the deck and holds the finisher until the ring is ready", () => {
  const you = worker();
  ensureRingDeck(you);
  const early = dealFromDeck(call({ opponentState: "standing", goingHome: false, voltage: 40, elapsedMinutes: 1 }), you);
  assert.equal(early.length, 4);
  assert.equal(early.some((card) => card.slot === "finisher"), false);
  assert.ok(early.some((card) => card.kind === "attack" || card.kind === "defense" || card.kind === "showtime"));
  const ready = dealFromDeck(call({ opponentState: "dazed", voltage: 80 }), you);
  assert.equal(ready.some((card) => card.flow === "finisher"), true);
  assert.equal(ready.find((card) => card.flow === "finisher")?.title, "Shooting Star Press");
});

test("selling deals defense and face showtime", () => {
  const you = worker();
  ensureRingDeck(you);
  const hand = dealFromDeck(call({ control: "opponent", fire: 20 }), you);
  assert.equal(hand.length, 4);
  assert.ok(hand.some((card) => card.kind === "defense"));
});

test("a benched card is not dealt", () => {
  const you = worker({ style: "allrounder" });
  const deck = starterDeck(you);
  assert.equal(deck.basic.includes("armdrag"), true);
  you.ringDeck = { ...deck, basic: deck.basic.map((id) => (id === "armdrag" ? "corner-whip" : id)) };
  const hand = dealFromDeck(call({ control: "fifty-fifty" }), you);
  assert.equal(hand.some((card) => card.cardKey === "armdrag"), false);
  assert.ok(hand.every((card) => card.cardKey && [...you.ringDeck!.basic, ...you.ringDeck!.signatures, you.ringDeck!.finisher].includes(card.cardKey)));
});

test("writeRingDeck refuses a deck under the basic minimum", () => {
  const you = worker();
  const deck = writeRingDeck(you, { basic: ["collar"], signatures: [], finisher: "fin-named" });
  assert.ok(deck.basic.length >= 8);
});
