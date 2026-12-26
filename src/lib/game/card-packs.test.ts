import assert from "node:assert/strict";
import test from "node:test";
import { ensureCollection, openPack, settleMatchPurse } from "./card-packs.ts";
import { keyDeck, keyTalent } from "./key-talent.ts";
import { cardById } from "./ring-cards.ts";
import type { GameSave, StarFile, Wrestler } from "./types.ts";

function star(): StarFile {
  return { credits: 40, karma: 0 } as StarFile;
}

test("a house pack spends credits and adds cards", () => {
  const you = { id: "you-star", style: "highflyer", alignment: "face", ownedCardIds: ["collar", "forearm"] } as Wrestler;
  const file = star();
  const save = { mode: "superstar", playerId: "you-star", wrestlers: { "you-star": you }, star: file } as unknown as GameSave;
  const result = openPack(save, "house", () => 0);
  assert.equal(result.ok, true);
  assert.equal(file.credits, 0);
  assert.ok((you.ownedCardIds?.length ?? 0) > 2);
});

test("going into business for yourself spends karma and cuts credits", () => {
  const file = star();
  const clean = settleMatchPurse({ ...file }, { trustDelta: 4, quality: 72, finishCall: "business" });
  const shoot = settleMatchPurse({ ...file }, { trustDelta: -14, quality: 72, finishCall: "shoot", wentIntoBusiness: true });
  assert.ok(clean.credits > shoot.credits);
  assert.equal(shoot.karma, -18);
  assert.ok(clean.karma > 0);
});

test("a key name has a unique deck and cards", () => {
  const row = keyTalent("wes-quinn");
  assert.ok(row);
  const deck = keyDeck(row!);
  assert.equal(deck.signatures[0], "sig-quinn");
  assert.equal(cardById("fin-quinn")?.title, "Quinn Cut");
});

test("a new collection starts from the starter cards", () => {
  const you = {
    style: "highflyer",
    alignment: "face",
    signature: "The Cut",
    finisher: "Nightfall",
    signatureMove: "Springboard Crossbody",
    finisherMove: "Shooting Star Press",
  } as Wrestler;
  const file = star();
  const owned = ensureCollection(you, file, true);
  assert.ok(owned.includes("collar"));
  assert.equal(owned.includes("sig-quinn"), false);
});
