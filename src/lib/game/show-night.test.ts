import assert from "node:assert/strict";
import test from "node:test";
import { advanceNight, bookingChance, openNight, settleShowNight, takeNightCard } from "./show-night.ts";
import type { GameSave, Promotion, StarFile, Wrestler } from "./types.ts";

function promo(): Promotion {
  return {
    id: "frontier",
    name: "Frontier Grapple",
    shortName: "FG",
    size: "indie",
    prestige: 28,
    identity: "",
    region: "Midwest",
    description: "",
    exclusive: false,
    payScale: 1,
    rosterIds: [],
    money: 0,
    popularity: 20,
    ownerName: "Pat",
    ownerStyle: "territory",
    bookerName: "Lou",
    touring: false,
    ticketPrice: 12,
    intergender: false,
  };
}

function career() {
  const you = {
    id: "you",
    hometown: "Columbus, OH",
    style: "highflyer",
    alignment: "face",
    popularity: 14,
    condition: 80,
    contract: { perks: [], promotionId: "" },
    ownedCardIds: ["collar", "forearm", "fin-named"],
  } as unknown as Wrestler;
  const star = {
    booking: {
      id: "b1",
      promotionId: "frontier",
      showName: "FG Saturday",
      opponentId: "opp",
      kind: "match",
      ask: "do-the-job",
      wanted: "quiet",
      payday: 60,
      minutes: 10,
      note: "",
      assigned: false,
      accepted: true,
    },
    night: null,
    roadQuiet: 0,
  } as unknown as StarFile;
  const save = {
    mode: "superstar",
    phase: "indie",
    playerId: "you",
    money: 120,
    year: 2026,
    month: 3,
    day: 7,
    seed: 9,
    star,
    wrestlers: { you, opp: { id: "opp", ringName: "Wes Quinn" } },
    promotions: { frontier: promo() },
  } as unknown as GameSave;
  return { save, star, you };
}

test("an indie night charges the drive before the building", () => {
  const { save, star, you } = career();
  openNight(save);
  assert.equal(star.night?.step, "drive");
  const before = save.money;
  const line = advanceNight(save);
  assert.equal(line, "You made the building.");
  assert.ok(save.money < before);
  assert.ok(you.condition < 80);
  assert.equal(star.night?.step, "building");
});

test("a good match sells shirts and offers a card", () => {
  const { save, star } = career();
  openNight(save);
  settleShowNight(save, 78, 60);
  assert.equal(star.night?.step, "merch");
  assert.ok((star.night?.shirts ?? 0) > 0);
  assert.equal(star.night?.cardOffer.length, 3);
  star.night!.step = "cards";
  const card = star.night!.cardOffer[0]!;
  takeNightCard(save, card);
  assert.equal(star.night, null);
  assert.ok(save.wrestlers.you?.ownedCardIds?.includes(card));
});

test("skipping the card keeps the bag thin", () => {
  const { save, star, you } = career();
  openNight(save);
  settleShowNight(save, 70, 40);
  star.night!.step = "cards";
  const before = you.ownedCardIds?.length ?? 0;
  takeNightCard(save, null);
  assert.equal(you.ownedCardIds?.length, before);
});

test("weekends book more often than a quiet weekday", () => {
  const { save } = career();
  save.day = 7;
  const saturday = bookingChance(save, 0);
  save.day = 4;
  const wednesday = bookingChance(save, 0);
  const forgotten = bookingChance(save, 4);
  assert.ok(saturday > wednesday);
  assert.ok(forgotten < wednesday);
});
