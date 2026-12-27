import { weekdayOf } from "./booking-data.ts";
import { ensureCollection } from "./card-packs.ts";
import { RING_CARDS, cardById } from "./ring-cards.ts";
import { clamp, irand } from "./rng.ts";
import type { GameSave, Promotion, StarNight, VenueLook, Wrestler } from "./types";

const HALLS: Record<string, { town: string; hall: string; venue: VenueLook }> = {
  frontier: { town: "Dayton", hall: "VFW Post 118", venue: "hall" },
  steel: { town: "Pittsburgh", hall: "the South Side armory", venue: "armory" },
  pacific: { town: "Long Beach", hall: "the rec center", venue: "rec" },
  saloon: { town: "Long Beach", hall: "the bar with the ring in back", venue: "hall" },
  iva: { town: "the school", hall: "the training ring", venue: "gym" },
};

export function venueOf(promo: Promotion | null | undefined): { town: string; hall: string; venue: VenueLook } {
  if (promo && HALLS[promo.id]) return HALLS[promo.id]!;
  if (!promo) return { town: "the road", hall: "a rented hall", venue: "hall" };
  if (promo.size === "school") return { town: promo.region || "town", hall: "the training ring", venue: "gym" };
  if (promo.size === "indie") return { town: promo.region || "town", hall: `${promo.shortName} hall`, venue: "hall" };
  if (promo.size === "regional") return { town: promo.region || "town", hall: `${promo.shortName} armory`, venue: "armory" };
  return { town: promo.region || "town", hall: `${promo.shortName} studio`, venue: "studio" };
}

export function venueBg(venue: VenueLook, step: StarNight["step"]) {
  if (step === "locker") return "/sprites/bg/gym-locker.jpg";
  if (step === "gorilla") return "/sprites/bg/venue-back.jpg";
  if (step === "merch" || step === "payout") return "/sprites/bg/motel.jpg";
  if (venue === "gym") return "/sprites/bg/gym.jpg";
  if (venue === "studio") return "/sprites/bg/arena.jpg";
  if (venue === "armory") return "/sprites/bg/arena-back.jpg";
  if (venue === "rec") return "/sprites/bg/gym-floor.jpg";
  return "/sprites/bg/indie.jpg";
}

function hash(text: string) {
  let n = 2166136261;
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  return n >>> 0;
}

export function milesTo(s: GameSave, promo: Promotion, you: Wrestler) {
  const home = (you.hometown || "").split(",")[0]?.trim().toLowerCase() ?? "";
  const place = venueOf(promo);
  if (promo.size === "school") return 8;
  const far = place.town.toLowerCase() !== home && promo.region !== "Midwest";
  const span = far ? 90 : 40;
  const base = far ? 140 : 36;
  return base + (hash(`${s.year}-${s.month}-${s.day}-${promo.id}`) % span);
}

export function roadBill(s: GameSave, promo: Promotion, you: Wrestler) {
  const miles = milesTo(s, promo, you);
  const covered = promo.size !== "indie" && promo.size !== "school" || you.contract.perks.includes("travel");
  const gas = covered || promo.size === "school" ? 0 : Math.round(miles * 0.22) + 8;
  const food = promo.size === "school" ? 0 : covered ? 8 : 14 + (miles > 160 ? 8 : 0);
  return { miles, gas, food, covered };
}

export function weekendNight(s: GameSave) {
  const day = weekdayOf(s.year, s.month, s.day);
  return day === 0 || day === 5 || day === 6;
}

export function bookingChance(s: GameSave, quiet: number) {
  const weekend = weekendNight(s);
  let chance = weekend ? 0.82 : 0.34;
  if (quiet >= 3) chance *= 0.55;
  if (quiet >= 6) chance *= 0.7;
  return chance;
}

function talkFor(s: GameSave, promo: Promotion, opp: Wrestler | null) {
  const booker = promo.bookerName || promo.ownerName || "The promoter";
  if (opp && (s.star?.boys ?? 0) >= 18) {
    return { who: opp.ringName, line: `${opp.ringName} has the corner. Keep it tight. The boys are watching the finish.` };
  }
  if (opp) {
    return { who: opp.ringName, line: `${opp.ringName} nods at the sheet. ${s.star?.booking?.minutes ?? 10} minutes. They want the finish where it was written.` };
  }
  return { who: booker, line: `${booker} has the times on the wall. Your spot is written. Don't miss the curtain.` };
}

export function openNight(s: GameSave) {
  const star = s.star;
  const you = s.wrestlers[s.playerId];
  const booking = star?.booking;
  if (!star || !you || !booking) return;
  if (!booking.assigned && !booking.accepted) return;
  if (star.night && star.night.promotionId === booking.promotionId) return;
  const promo = s.promotions[booking.promotionId];
  if (!promo) return;
  const place = venueOf(promo);
  const road = roadBill(s, promo, you);
  const opp = booking.opponentId ? s.wrestlers[booking.opponentId] ?? null : null;
  const talk = talkFor(s, promo, opp);
  star.night = {
    step: promo.size === "school" ? "locker" : "drive",
    promotionId: promo.id,
    town: place.town,
    hall: place.hall,
    venue: place.venue,
    miles: road.miles,
    gas: road.gas,
    food: road.food,
    paidRoad: false,
    merch: 0,
    shirts: 0,
    shorted: 0,
    payday: booking.payday,
    quality: 0,
    cardOffer: [],
    talkWho: talk.who,
    talkLine: talk.line,
  };
}

export function advanceNight(s: GameSave) {
  const star = s.star;
  const you = s.wrestlers[s.playerId];
  const night = star?.night;
  if (!star || !you || !night) return "No night on the sheet.";
  if (night.step === "drive") {
    if (!night.paidRoad) {
      const bill = night.gas + night.food;
      if (s.money < bill) return `The drive is $${bill}. You have $${s.money}.`;
      s.money -= bill;
      night.paidRoad = true;
      you.condition = clamp(you.condition - Math.max(2, Math.round(night.miles / 40)), 12, 100);
    }
    night.step = "building";
    return "You made the building.";
  }
  if (night.step === "building") {
    night.step = "locker";
    return "Locker room.";
  }
  if (night.step === "locker") {
    night.step = "gorilla";
    return "Curtain.";
  }
  if (night.step === "merch") {
    night.step = "payout";
    return "The envelope.";
  }
  if (night.step === "payout") {
    night.step = night.cardOffer.length ? "cards" : "payout";
    if (!night.cardOffer.length) star.night = null;
    return night.cardOffer.length ? "A card for the bag." : "Night's done.";
  }
  return "Not that step.";
}

export function settleShowNight(s: GameSave, quality: number, payday: number) {
  const star = s.star;
  const you = s.wrestlers[s.playerId];
  if (!star || !you) return;
  if (!star.night) openNight(s);
  const night = star.night;
  if (!night) return;
  const promo = s.promotions[night.promotionId];
  const school = promo?.size === "school" || s.phase === "school";
  night.quality = Math.round(quality);
  night.payday = payday;
  if (school) {
    night.shirts = 0;
    night.merch = 0;
  } else {
    const pull = quality >= 76 ? 11 : quality >= 62 ? 6 : quality >= 48 ? 3 : quality >= 36 ? 1 : 0;
    const extra = you.popularity >= 28 ? 2 : you.popularity >= 16 ? 1 : 0;
    night.shirts = pull + extra;
    night.merch = night.shirts * 15;
    s.money += night.merch;
  }
  if (!school && promo?.size === "indie" && payday > 0 && quality < 46 && hash(`${s.day}-${night.town}`) % 5 === 0) {
    night.shorted = Math.round(payday * 0.4);
    s.money = Math.max(0, s.money - night.shorted);
  }
  night.cardOffer = school || quality < 40 ? offerCards(s, you, quality >= 68) : offerCards(s, you, quality >= 64);
  if (school && quality < 50) night.cardOffer = offerCards(s, you, false).slice(0, 3);
  night.step = "merch";
  star.roadQuiet = 0;
}

function offerCards(s: GameSave, you: Wrestler, wantSignature: boolean) {
  const star = s.star;
  if (!star) return [];
  ensureCollection(you, star, false);
  const owned = new Set(you.ownedCardIds ?? []);
  const pool = RING_CARDS.filter((card) => {
    if (owned.has(card.id) || card.id === "sig-named" || card.id === "fin-named") return false;
    if (card.styles && !card.styles.includes(you.style) && you.style !== "allrounder") return false;
    if (card.alignment && card.alignment !== "any" && you.alignment !== "tweener" && card.alignment !== you.alignment) return false;
    if (!wantSignature && card.slot !== "basic") return false;
    return card.slot !== "finisher";
  });
  const bag = pool.slice();
  const picked: string[] = [];
  let salt = hash(`${s.seed}-${s.day}-${you.ownedCardIds?.length ?? 0}`);
  while (picked.length < 3 && bag.length) {
    salt = Math.imul(salt ^ 0x9e3779b9, 16777619) >>> 0;
    const index = salt % bag.length;
    const card = bag.splice(index, 1)[0]!;
    picked.push(card.id);
  }
  return picked;
}

export function takeNightCard(s: GameSave, cardId: string | null) {
  const star = s.star;
  const you = s.wrestlers[s.playerId];
  const night = star?.night;
  if (!star || !you || !night || night.step !== "cards") return "No card on the table.";
  if (cardId) {
    if (!night.cardOffer.includes(cardId) || !cardById(cardId)) return "That card isn't on the table.";
    ensureCollection(you, star, false);
    if (!you.ownedCardIds?.includes(cardId)) you.ownedCardIds = [...(you.ownedCardIds ?? []), cardId];
  }
  star.night = null;
  return cardId ? "In the bag." : "Left it.";
}

export function nightLedger(night: StarNight) {
  return {
    town: night.town,
    miles: night.miles,
    gas: night.gas,
    food: night.food,
    merch: night.merch,
    shirts: night.shirts,
    shorted: night.shorted,
    payday: night.payday,
  };
}

export function quietRoad(s: GameSave) {
  const star = s.star;
  const you = s.wrestlers[s.playerId];
  if (!star || !you || s.mode !== "superstar") return;
  if (star.workedToday) {
    star.roadQuiet = 0;
    return;
  }
  star.roadQuiet = (star.roadQuiet ?? 0) + 1;
  if (star.roadQuiet === 4 || star.roadQuiet === 8) {
    you.popularity = clamp(you.popularity - 1, 1, 99);
    star.last = {
      title: "The towns went quiet",
      body: "You stayed home. A promoter booked someone who answered the phone.",
    };
  }
}

export function homeRest(you: Wrestler, worked: boolean) {
  if (worked) return;
  you.condition = clamp(you.condition + 4, 12, 100);
}
