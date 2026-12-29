import assert from "node:assert/strict";
import test from "node:test";
import { howIStarted } from "./star-create.ts";
import { startMatch } from "./combat.ts";
import { buildStarCall, tickStarCall } from "./star-call.ts";
import { createSuperstarGame, starCloseOpening } from "./superstar.ts";
import { mulberry32 } from "./rng.ts";

const draft = {
  name: "Marcus Hale",
  ringName: "The Iron Kid",
  hometown: "Iron Valley",
  gender: "man" as const,
  age: 21,
  alignment: "face" as const,
  style: "allrounder" as const,
  gimmick: "Green. Hungry.",
  finisher: "The Finish",
  signature: "The Setup",
  finisherMove: "Powerbomb",
  signatureMove: "Dropkick",
  portraitId: "you-m-01",
  heightIn: 70,
  weightLb: 175,
  backgroundId: "catch" as const,
  gymId: "iva-catch",
  parentId: null,
  askDraft: false,
};

test("each background writes a how-I-started story", () => {
  const catchKid = howIStarted({
    backgroundId: "catch",
    ringName: "The Iron Kid",
    realName: "Marcus Hale",
    hometown: "Iron Valley",
    gymName: "Iron Valley Catch Club",
    gymCity: "Toledo, OH",
  });
  const lucha = howIStarted({
    backgroundId: "lucha-kid",
    ringName: "El Fuego",
    realName: "Luis Reyes",
    hometown: "Albuquerque",
    gymName: "Campamento del Sol",
    gymCity: "Albuquerque, NM",
  });
  assert.match(catchKid.body, /Holds before breakfast/);
  assert.match(lucha.body, /dive before the lockup/);
  assert.notEqual(catchKid.body, lucha.body);
});

test("a new career opens on that story and a match deals called spots", () => {
  const save = createSuperstarGame(draft, 19);
  assert.equal(save.star?.opening?.title, "How I started");
  assert.match(save.star?.opening?.body ?? "", /Holds before breakfast/);
  starCloseOpening(save);
  assert.equal(save.star?.opening, null);

  const you = save.wrestlers[save.playerId]!;
  const opp = Object.values(save.wrestlers).find((w) => w.id !== you.id && !w.celebrity)!;
  const rng = mulberry32(3);
  save.match = startMatch({
    player: you,
    opponent: opp,
    promotionId: "iva",
    showName: "Class",
    stipulation: "spar",
    titleId: null,
    payday: 0,
    rng,
    bookedFinish: "go-over",
  });
  const call = buildStarCall(save, "open", rng);
  assert.ok(call);
  save.match = { ...save.match!, call: call! };
  for (let i = 0; i < 40 && !save.match.call?.hand?.length; i++) {
    save.match = tickStarCall(save.match, save.wrestlers, rng);
  }
  assert.ok((save.match.call?.hand?.length ?? 0) > 0);
  assert.equal(save.match.call?.hand?.some((card) => Boolean(card.cardKey)), false);
  assert.ok(save.match.call?.hand?.some((card) => Boolean(card.flow)));
});
