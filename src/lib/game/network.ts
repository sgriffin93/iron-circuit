import { pushMail } from "./mail";
import { uid } from "./rng";
import type { Broadcaster, BroadcasterKind, GameSave } from "./types";

export const NETWORK_SIZES = ["regional", "national", "global"] as const;
export type NetworkSize = (typeof NETWORK_SIZES)[number];

export const NETWORK_COST: Record<NetworkSize, { cash: number; monthly: number; prestige: number; payout: number }> = {
  regional: { cash: 380000, monthly: 7200, prestige: 42, payout: 9000 },
  national: { cash: 2200000, monthly: 36000, prestige: 64, payout: 42000 },
  global: { cash: 8400000, monthly: 110000, prestige: 78, payout: 88000 },
};

export function ownedNetwork(s: GameSave, promoId = s.companyId) {
  return Object.values(s.broadcasters ?? {}).find((b) => b.ownedBy === promoId) ?? null;
}

export function canFoundNetwork(s: GameSave, size: NetworkSize) {
  const promo = s.promotions[s.companyId];
  if (!promo || s.role !== "owner") return false;
  if (ownedNetwork(s)) return false;
  return promo.money >= NETWORK_COST[size].cash;
}

export function foundNetwork(
  s: GameSave,
  rng: () => number,
  draft: { name: string; kind: Extract<BroadcasterKind, "commercial" | "subscription">; size: NetworkSize },
) {
  const promo = s.promotions[s.companyId];
  if (!promo || s.role !== "owner") return false;
  if (ownedNetwork(s)) return false;
  const cost = NETWORK_COST[draft.size];
  if (promo.money < cost.cash) return false;
  promo.money -= cost.cash;
  s.money = promo.money;
  const name = draft.name.trim() || `${promo.shortName} ${draft.kind === "subscription" ? "Plus" : "Network"}`;
  const home = promo.region === "Worldwide" ? "Worldwide" : promo.region;
  const bc: Broadcaster = {
    id: uid("net", rng),
    name,
    kind: draft.kind,
    size: draft.size,
    coverage:
      draft.size === "global"
        ? ["Worldwide", "National"]
        : draft.size === "national"
          ? ["National", home]
          : [home],
    prestige: cost.prestige,
    payout: cost.payout,
    timeslots: ["primetime", "fringe", "late"],
    notes: `House network. ${promo.shortName} owns the pipe. Nobody else's notes.`,
    ownedBy: promo.id,
    operatingCost: cost.monthly,
  };
  if (!s.broadcasters) s.broadcasters = {};
  s.broadcasters[bc.id] = bc;
  const dealId = uid("deal", rng);
  s.deals[dealId] = {
    id: dealId,
    broadcasterId: bc.id,
    promotionId: promo.id,
    kind: draft.kind,
    status: "active",
    showKind: "tv",
    timeslot: "primetime",
    weeksRemaining: 52,
    weeklyPayout: draft.kind === "subscription" ? Math.round(cost.payout * 0.7) : cost.payout,
    coverage: bc.coverage,
    minRating: draft.size === "global" ? 58 : draft.size === "national" ? 48 : 36,
    notes: `House deal. ${name} is yours. The notes are yours too.`,
  };
  for (const tv of Object.values(s.tvShows)) {
    if (tv.promotionId === promo.id && !tv.dealId) tv.dealId = dealId;
  }
  s.news.unshift({
    id: uid("net", rng),
    week: s.week,
    year: s.year,
    headline: `${promo.shortName} launches ${name}`,
    body: `A house network. ${draft.size === "global" ? "Worldwide." : draft.size === "national" ? "National." : "Regional."} Nobody else's notes. The pipe is theirs.`,
    kind: "tv",
    source: "Broadcast",
    desk: "broadcast",
  });
  pushMail(s, rng, {
    from: "Broadcast",
    title: `${name} is on`,
    preview: "House network. The notes are yours.",
    body: `${name} is live. ${bc.coverage.join(", ")}. ${
      draft.kind === "subscription" ? "Subscription. Workrate sells the package." : "Commercial. Ads pay the lights."
    } Operating ${cost.monthly.toLocaleString("en-US")} a month. The rights deal is already executed — it's your paper.`,
    tone: "good",
    kind: "office",
  });
  return true;
}

export function tickNetworkCosts(s: GameSave, rng: () => number) {
  for (const bc of Object.values(s.broadcasters ?? {})) {
    if (!bc.ownedBy || !bc.operatingCost) continue;
    const promo = s.promotions[bc.ownedBy];
    if (!promo) continue;
    if (promo.money >= bc.operatingCost) {
      promo.money -= bc.operatingCost;
      if (s.role === "owner" && s.companyId === promo.id) s.money = promo.money;
    } else if (bc.ownedBy === s.companyId) {
      pushMail(s, rng, {
        from: "Broadcast",
        title: `${bc.name} missed operating`,
        preview: "The pipe is still on. Barely.",
        body: `${bc.name} missed the monthly operating cost. A house network without money is a rumor with a logo.`,
        tone: "bad",
        kind: "office",
      });
    }
  }
}
