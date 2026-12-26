import { KEY_TALENT } from "./key-talent.ts";
import { RING_CARDS, cardById, ownedCards, starterDeck } from "./ring-cards.ts";
import type { GameSave, StarFile, Wrestler } from "./types";

export interface CardPackDef {
  id: string;
  name: string;
  blurb: string;
  cost: number;
  count: number;
  tier: "house" | "territory" | "main";
}

export const CARD_PACKS: CardPackDef[] = [
  { id: "house", name: "House pack", blurb: "Three basic cards from the towns.", cost: 40, count: 3, tier: "house" },
  { id: "territory", name: "Territory pack", blurb: "Five cards. A signature can show up.", cost: 90, count: 5, tier: "territory" },
  { id: "main", name: "Main event pack", blurb: "Five cards, with a shot at a key name's move.", cost: 160, count: 5, tier: "main" },
];

export function packCost(pack: CardPackDef, karma: number) {
  if (karma <= -25) return Math.round(pack.cost * 1.25);
  if (karma >= 25) return Math.round(pack.cost * 0.9);
  return pack.cost;
}

export function ensureCollection(you: Wrestler, star: StarFile, fresh: boolean) {
  if (star.credits == null) star.credits = 40;
  if (star.karma == null) star.karma = 0;
  if (!you.ownedCardIds?.length) {
    you.ownedCardIds = fresh ? starterIds(you) : ownedCards(you).map((card) => card.id);
  }
  return you.ownedCardIds;
}

function starterIds(you: Wrestler) {
  const deck = starterDeck(you);
  return [...deck.basic, ...deck.signatures, deck.finisher];
}

function poolFor(pack: CardPackDef, you: Wrestler) {
  const owned = new Set(you.ownedCardIds ?? []);
  const stock = RING_CARDS.filter((card) => !owned.has(card.id) && card.id !== "sig-named" && card.id !== "fin-named");
  const unique = KEY_TALENT.flatMap((row) => [row.signatureId, row.finisherId])
    .map((id) => cardById(id))
    .filter((card): card is NonNullable<typeof card> => Boolean(card) && !owned.has(card!.id));
  if (pack.tier === "house") return stock.filter((card) => card.slot === "basic");
  if (pack.tier === "territory") return [...stock.filter((card) => card.slot !== "finisher"), ...unique.filter((card) => card.slot === "signature")];
  return [...stock, ...unique];
}

export function openPack(s: GameSave, packId: string, rng: () => number) {
  const you = s.wrestlers[s.playerId];
  const star = s.star;
  const pack = CARD_PACKS.find((item) => item.id === packId);
  if (!you || !star || !pack || s.mode !== "superstar") return { ok: false as const, reason: "No pack." };
  ensureCollection(you, star, false);
  const cost = packCost(pack, star.karma ?? 0);
  if ((star.credits ?? 0) < cost) return { ok: false as const, reason: "Not enough credits." };
  const pool = poolFor(pack, you);
  if (!pool.length) return { ok: false as const, reason: "You already own this shelf." };
  star.credits = (star.credits ?? 0) - cost;
  const pulled: string[] = [];
  const bag = pool.slice();
  for (let i = 0; i < pack.count && bag.length; i++) {
    const index = Math.floor(rng() * bag.length);
    const card = bag.splice(index, 1)[0]!;
    pulled.push(card.id);
    you.ownedCardIds = [...(you.ownedCardIds ?? []), card.id];
  }
  star.packsOpened = (star.packsOpened ?? 0) + 1;
  return { ok: true as const, pulled, cost };
}

export function settleMatchPurse(star: StarFile, input: { trustDelta: number; quality: number; finishCall?: string; wentIntoBusiness?: boolean }) {
  const shoot = input.finishCall === "shoot" || input.wentIntoBusiness;
  const audible = input.finishCall === "audible";
  let credits = 8 + Math.max(0, input.trustDelta) * 2 + (input.quality >= 70 ? 6 : input.quality >= 52 ? 3 : 0);
  let karma = 0;
  if (shoot) {
    credits = Math.min(credits, 3);
    karma = -18;
  } else if (audible) {
    credits = Math.max(2, Math.round(credits / 2));
    karma = -8;
  } else if (!input.finishCall || input.finishCall === "business") {
    credits += 8;
    karma = input.trustDelta >= 0 ? 4 : 1;
  }
  if ((star.karma ?? 0) >= 25 && !shoot) credits += 4;
  star.credits = (star.credits ?? 0) + credits;
  star.karma = Math.max(-100, Math.min(100, (star.karma ?? 0) + karma));
  return { credits, karma };
}
