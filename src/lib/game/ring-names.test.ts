import assert from "node:assert/strict";
import test from "node:test";
import { dressRingNames, plainRingName, wrestlingRingName } from "./ring-names.ts";
import { createBookerGame } from "./world.ts";
import type { Wrestler } from "./types.ts";

test("ordinary billed names are plain and wrestling names stay", () => {
  assert.equal(plainRingName("Cal Boone", "Calvin Boone"), true);
  assert.equal(plainRingName("Wes Quinn", "Wes Quinn"), true);
  assert.equal(wrestlingRingName("Doc Crowe"), true);
  assert.equal(wrestlingRingName("The Architect"), true);
  assert.equal(wrestlingRingName("El Sol Azul"), true);
  assert.equal(wrestlingRingName("Kid Flash Dunn"), true);
  assert.equal(plainRingName("Hammer Nash", "Henry Nash"), false);
});

test("a new world dresses generic ring names and keeps the billed ones", () => {
  const save = createBookerGame({ playerName: "Desk", role: "owner", companyId: "frontier" }, 11);
  const crowe = save.wrestlers["doc-crowe"];
  assert.equal(crowe?.ringName, "Doc Crowe");
  assert.equal(save.wrestlers["cole-brennan"]?.ringName, "The Architect");
  const dressed = Object.values(save.wrestlers).filter((w) => !w.celebrity && !w.isPlayer);
  const plain = dressed.filter((w) => plainRingName(w.ringName, w.name));
  assert.equal(plain.length, 0);
  const sample = dressed.find((w) => w.id === "cal-boone" || w.id === "wes-quinn");
  if (sample) assert.equal(wrestlingRingName(sample.ringName), true);
});

test("dressing does not rewrite the player", () => {
  const you = {
    id: "you-star",
    name: "Marcus Hale",
    ringName: "Marcus Hale",
    isPlayer: true,
    style: "allrounder",
    alignment: "face",
    lookId: "brawler",
    gender: "man",
  } as Wrestler;
  dressRingNames({ you });
  assert.equal(you.ringName, "Marcus Hale");
});
