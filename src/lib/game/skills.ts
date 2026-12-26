import { clamp } from "./rng";
import { staffWithRole } from "./staff";
import type { ChairSkills, GameSave, PlayerRole } from "./types";

export type { ChairSkills };

export const CHAIR_COPY: Record<keyof ChairSkills, { label: string; blurb: string }> = {
  booking: {
    label: "Booking",
    blurb: "Show quality.",
  },
  psychology: {
    label: "Psychology",
    blurb: "Match quality. Counts more when the card is matches.",
  },
  angles: {
    label: "Angles",
    blurb: "Angle quality. Counts more when the card is angles.",
  },
  negotiation: {
    label: "Negotiation",
    blurb: "How far under the asking price a contract can still be signed.",
  },
  business: {
    label: "Business",
    blurb: "Company reputation. Changes the popularity swing after a show.",
  },
  finance: {
    label: "Finance",
    blurb: "Signing fees and building costs.",
  },
  backstage: {
    label: "Backstage",
    blurb: "Morale loss when a worker is left off the card. 65 or better, the loss is smaller.",
  },
  patience: {
    label: "Patience",
    blurb: "How long a bad run lasts before the owner fires the booker.",
  },
};

export function startingSkills(role: PlayerRole): ChairSkills {
  if (role === "owner") {
    return {
      booking: 48,
      psychology: 46,
      angles: 44,
      business: 64,
      finance: 62,
      backstage: 58,
      negotiation: 54,
      patience: 56,
    };
  }
  return {
    booking: 64,
    psychology: 60,
    angles: 58,
    business: 42,
    finance: 44,
    backstage: 48,
    negotiation: 52,
    patience: 50,
  };
}

function skillNum(v: number | undefined, fallback: number) {
  if (typeof v !== "number" || Number.isNaN(v)) return fallback;
  return Math.max(12, Math.min(96, Math.round(v)));
}

export function playerSkills(s: Pick<GameSave, "skills" | "role">): ChairSkills {
  const base = startingSkills(s.role === "booker" ? "booker" : "owner");
  const got = s.skills;
  if (!got) return { ...base };
  return {
    booking: skillNum(got.booking, base.booking),
    psychology: skillNum(got.psychology, base.psychology),
    angles: skillNum(got.angles, base.angles),
    business: skillNum(got.business, base.business),
    finance: skillNum(got.finance, base.finance),
    backstage: skillNum(got.backstage, base.backstage),
    negotiation: skillNum(got.negotiation, base.negotiation),
    patience: skillNum(got.patience, base.patience),
  };
}

function hashName(name: string) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function band(h: number, shift: number) {
  return 36 + ((h >>> shift) % 48);
}

export function npcChair(name: string): ChairSkills {
  const h = hashName(name || "office");
  return {
    booking: band(h, 0),
    psychology: band(h, 5),
    angles: band(h, 9),
    business: band(h, 13),
    finance: band(h, 17),
    backstage: band(h, 3),
    negotiation: band(h, 7),
    patience: band(h, 11),
  };
}

export function ownerChair(s: GameSave): ChairSkills {
  if (s.role === "owner") return playerSkills(s);
  const owner = staffWithRole(s, s.companyId, "owner");
  if (!owner) return startingSkills("owner");
  return npcChair(owner.name);
}

export function roadAgentBump(s: GameSave) {
  if (s.role !== "owner") return 0;
  const booker = staffWithRole(s, s.companyId, "head-booker");
  if (!booker || booker.name === s.playerName) return 0;
  const skill = npcChair(booker.name).booking;
  if (skill >= 78) return 2;
  if (skill >= 62) return 1;
  if (skill <= 40) return -1;
  return 0;
}

export function cardSkillAdjust(skills: ChairSkills, rows: { kind: string; minutes: number }[]) {
  let matchMin = 0;
  let angleMin = 0;
  for (const row of rows) {
    if (row.kind === "match") matchMin += row.minutes;
    else angleMin += row.minutes;
  }
  const total = matchMin + angleMin;
  const booking = (skills.booking - 50) / 20;
  const psych = total ? ((skills.psychology - 50) / 20) * (matchMin / total) : 0;
  const angles = total ? ((skills.angles - 50) / 20) * (angleMin / total) : 0;
  return clamp(booking + psych + angles, -4, 4);
}

export function showSkillAdjust(s: GameSave, promotionId: string, rows: { kind: string; minutes: number }[]) {
  if (promotionId !== s.companyId) return 0;
  return cardSkillAdjust(playerSkills(s), rows) + roadAgentBump(s);
}

export function negotiateRoom(negotiation: number) {
  return clamp((negotiation - 50) / 5, -8, 10);
}

export function financeFactor(finance: number) {
  const cut = clamp((finance - 50) / 250, -0.12, 0.16);
  return 1 - cut;
}

export function buildingFactor(s: GameSave, promotionId: string) {
  if (promotionId !== s.companyId) return 1;
  return financeFactor(ownerChair(s).finance);
}

export function businessPop(business: number, popDelta: number, house: boolean) {
  if (!house && business >= 72 && popDelta > 0) return 1;
  if (business <= 35 && popDelta < 0) return -1;
  return 0;
}

export function patienceScale(patience: number) {
  if (patience >= 70) return 0.6;
  if (patience <= 35) return 1.35;
  return 1;
}

export function leftOffDelta(backstage: number) {
  return backstage >= 65 ? -1 : -2;
}

export function driftSkills(skills: ChairSkills, role: PlayerRole, rating: number, roll: number, hot: number): ChairSkills {
  const next = { ...skills };
  if (roll < 0.35) {
    if (rating >= 70) next.booking = Math.min(96, next.booking + 1);
    else if (rating <= 38) next.booking = Math.max(12, next.booking - 1);
  }
  if (rating >= 82 && hot < 0.35) {
    if (role === "owner") next.business = Math.min(96, next.business + 1);
    else next.psychology = Math.min(96, next.psychology + 1);
  }
  return next;
}
