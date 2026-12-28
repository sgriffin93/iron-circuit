import assert from "node:assert/strict";
import test from "node:test";
import { advanceDay } from "./booking.ts";
import { mulberry32 } from "./rng.ts";
import { createSuperstarGame, starMorning } from "./superstar.ts";
import { chooseStory, noteProductChange, openStories, openTitleStory, tickStories } from "./stories.ts";
import type { GameSave } from "./types.ts";
import { createBookerGame } from "./world.ts";

function game(seed = 7) {
  return createBookerGame({ playerName: "Desk", role: "owner", companyId: "frontier" }, seed);
}

function rngFor(s: GameSave) {
  return mulberry32((s.seed + s.year * 10007 + s.month * 131 + s.day * 17 + (s.stories?.length ?? 0) * 3) >>> 0);
}

test("a title change opens a title story and a title feud", () => {
  const s = game(11);
  const title = Object.values(s.titles).find((row) => row.promotionId === "wwa" && row.division === "singles");
  assert.ok(title?.holderId);
  const previous = title!.holderId;
  const next = s.promotions.wwa!.rosterIds.find((id) => id !== previous && s.wrestlers[id]?.gender === "man");
  assert.ok(next);
  title!.holderId = next!;
  title!.weeksHeld = 0;
  const story = openTitleStory(s, title!, previous, null, mulberry32(3));
  assert.ok(story);
  assert.equal(story!.kind, "title");
  assert.equal(story!.titleId, title!.id);
  assert.ok(story!.sideA.includes(previous!));
  assert.ok(story!.sideB.includes(next!));
  const feud = (s.feuds ?? []).find((row) => !row.ended && row.titleId === title!.id && row.promotionId === "wwa");
  assert.ok(feud, "title change should unlock a title feud");
});

test("a major company brand change opens its own story", () => {
  const s = game(13);
  const promo = s.promotions.nexus!;
  const from = promo.product ?? "strong";
  promo.product = "workrate";
  const story = noteProductChange(s, "nexus", from, "workrate", mulberry32(4));
  assert.ok(story);
  assert.equal(story!.kind, "brand");
  assert.equal(story!.brandFrom, from);
  assert.equal(story!.brandTo, "workrate");
  assert.match(story!.premise, /Nexus|moved/i);
});

test("a face the building boos can be turned, and face stories stay face stories", () => {
  const s = game(17);
  s.mode = "superstar";
  const face = s.promotions.wwa!.rosterIds.map((id) => s.wrestlers[id]!).find((w) => w.alignment === "face" && w.gender === "man" && !w.legend);
  assert.ok(face);
  s.playerId = face!.id;
  face!.isPlayer = true;
  face!.popularity = 58;
  face!.momentum = 18;
  s.storyWatch!.crowd[face!.id] = -40;
  s.storyWatch!.wrongWeeks[face!.id] = 3;
  s.day = 1;
  tickStories(s, mulberry32(9));
  const ask = (s.stories ?? []).find((story) => story.pendingAsk)?.pendingAsk;
  assert.ok(ask, "the office should ask about the turn");
  assert.ok(ask!.choices.some((choice) => choice.id === "turn-heel"));
  chooseStory(s, "turn-heel");
  assert.equal(face!.alignment, "heel");
  const turn = (s.stories ?? []).find((story) => story.kind === "turn" && story.sideA.includes(face!.id));
  assert.ok(turn, "turning should open a turn story");
});

test("a popular return from injury opens a return story", () => {
  const s = game(19);
  const star = s.promotions.aaw!.rosterIds.map((id) => s.wrestlers[id]!).find((w) => w.gender === "man" && !w.legend);
  assert.ok(star);
  star!.popularity = 70;
  star!.injuredWeeks = 4;
  s.storyWatch!.injured[star!.id] = 4;
  tickStories(s, mulberry32(2));
  star!.injuredWeeks = 0;
  tickStories(s, mulberry32(3));
  const story = (s.stories ?? []).find((row) => row.kind === "return" && row.sideA.includes(star!.id));
  assert.ok(story, "a popular return should open its own story");
  assert.equal(story!.role, "return");
});

test("a legend opens a legend story", () => {
  const s = game(23);
  s.week = 1;
  s.day = 1;
  tickStories(s, mulberry32(5));
  const story = (s.stories ?? []).find((row) => row.kind === "legend");
  assert.ok(story, "a legend on the board should get a legend story");
  const legend = s.wrestlers[story!.sideA[0]!];
  assert.equal(story!.role, "legend");
  assert.ok(legend);
  const marked = Boolean(legend!.legend) || (legend!.age >= 42 && legend!.popularity >= 55);
  const remembered = Boolean(
    s.legacy?.legends?.some((mark) => mark.wrestlerId === legend!.id && mark.score >= 55),
  );
  assert.ok(marked || remembered, `${legend!.ringName} is not a legend`);
});

test("Live the Life mornings move the player's stories", () => {
  const s = createSuperstarGame(
    {
      name: "Alex Crowe",
      ringName: "Pretty Lane",
      hometown: "Dayton, OH",
      gender: "man",
      age: 22,
      alignment: "face",
      style: "highflyer",
      gimmick: "The kid who sells",
      finisher: "The Cut",
      signature: "The Shine",
      finisherMove: "cutter",
      signatureMove: "dropkick",
      portraitId: "you-m-01",
      heightIn: 70,
      weightLb: 185,
      backgroundId: "no-name",
      gymId: "iva-catch",
      parentId: null,
      askDraft: false,
    },
    31,
  );
  for (let i = 0; i < 8; i++) starMorning(s);
  const home = s.wrestlers[s.playerId]?.contract?.promotionId;
  const mine = (s.stories ?? []).filter((story) => !story.ended && (story.playerInvolved || story.promotionId === home));
  assert.ok(mine.length > 0, "a week of mornings should put a story on the player's board");
  assert.ok(mine.some((story) => story.kind === "face" || story.kind === "heel" || story.kind === "personal"));
});

test("five years of the circuit keep stories, titles, and brand changes alive", () => {
  const s = game(21);
  const startYear = s.year;
  const seenTitle = new Set<string>();
  const seenBrand = new Set<string>();
  const seenRole = new Set<string>();
  let titleChanges = 0;
  const holders = Object.fromEntries(Object.values(s.titles).map((title) => [title.id, title.holderId]));
  let ended = 0;
  const days = 365 * 5 + 2;
  for (let i = 0; i < days; i++) {
    advanceDay(s, rngFor(s));
    for (const title of Object.values(s.titles)) {
      if (holders[title.id] !== title.holderId) {
        titleChanges += 1;
        holders[title.id] = title.holderId;
      }
    }
    for (const story of s.stories ?? []) {
      if (story.kind === "title") seenTitle.add(story.id);
      if (story.kind === "brand") seenBrand.add(`${story.promotionId}:${story.brandTo}`);
      if (story.kind === "face" || story.kind === "heel" || story.kind === "turn" || story.kind === "legend" || story.kind === "return") {
        seenRole.add(story.kind);
      }
      if (!story.ended && story.kind === "face") {
        for (const id of story.sideA) assert.equal(s.wrestlers[id]?.alignment, "face");
      }
      if (!story.ended && story.kind === "heel") {
        for (const id of story.sideA) assert.equal(s.wrestlers[id]?.alignment, "heel");
      }
      if (story.ended) ended += 1;
      for (const id of [...story.sideA, ...story.sideB]) {
        assert.ok(s.wrestlers[id], `story ${story.id} points at missing wrestler ${id}`);
      }
    }
    for (const promo of Object.values(s.promotions)) {
      const open = openStories(s, promo.id);
      const cap = promo.size === "global" ? 8 : promo.size === "national" ? 6 : promo.size === "regional" ? 4 : promo.size === "indie" ? 3 : 2;
      assert.ok(open.length <= cap + 1, `${promo.shortName} has ${open.length} open stories`);
    }
  }
  assert.ok(s.year >= startYear + 5, `clock only reached ${s.year}`);
  assert.ok(titleChanges > 0, "no title changed hands in five years");
  assert.ok(seenTitle.size > 0, "no title story opened in five years");
  assert.ok(seenRole.has("face") && seenRole.has("heel"), "face and heel stories never opened");
  assert.ok(seenRole.has("legend"), "no legend story opened");
  assert.ok(seenRole.has("turn"), "no turn story opened");
  assert.ok(seenRole.has("return"), "no return story opened");
  const majors = ["nexus", "aaw", "wwa", "jsw"];
  for (const id of majors) {
    const branded = [...seenBrand].some((row) => row.startsWith(`${id}:`));
    assert.ok(branded, `${id} never got a brand story`);
  }
  assert.ok(ended > 0, "no story finished in five years");
  const titleFeud = (s.feuds ?? []).some((feud) => Boolean(feud.titleId));
  const titleStory = (s.stories ?? []).some((story) => story.kind === "title" || story.kind === "road");
  assert.ok(titleFeud || titleStory, "titles never unlocked a feud or a title story");
  tickStories(s, rngFor(s));
  const open = (s.stories ?? []).filter((story) => !story.ended).length;
  const closed = (s.stories ?? []).filter((story) => story.ended).length;
  assert.ok(closed <= 48, `archive kept ${closed} closed stories`);
  assert.ok(open + closed === (s.stories ?? []).length);
});
