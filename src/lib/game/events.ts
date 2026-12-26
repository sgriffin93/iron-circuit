import type { GameSave, PleSlot, Promotion, PromotionSize, Show } from "./types";

export const PLE_SIZES: PromotionSize[] = ["regional", "national", "global"];

export function hasPleSchedule(size: PromotionSize) {
  return PLE_SIZES.includes(size);
}

const MONTH_NAMES = [
  "New Year",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Named monthly events, TEW-style. One season finale per company. */
const PLE_DEFAULTS: Record<string, { names: string[]; finaleMonth: number }> = {
  ccw: {
    finaleMonth: 11,
    names: [
      "New Year Crown",
      "Winter Sport",
      "March Classic",
      "Atlantic Title Night",
      "May Day",
      "Midsummer Crown",
      "Summer Sport",
      "August Heat",
      "Fall Classic",
      "Harvest Night",
      "Crown Jewel",
      "Year End Sport",
    ],
  },
  hwa: {
    finaleMonth: 7,
    names: [
      "New Year Civic",
      "February Saturday",
      "March Fair",
      "Spring Civic",
      "Memorial Night",
      "County Fair",
      "Heartland Summer",
      "August Fairground",
      "Labor Night",
      "Harvest Civic",
      "Thanksgiving Saturday",
      "Christmas Civic",
    ],
  },
  lucha: {
    finaleMonth: 9,
    names: [
      "Año Nuevo",
      "Febrero Caliente",
      "Marzo Libre",
      "Semana Santa",
      "Cinco",
      "Noche de Verano",
      "Arena Libre",
      "Agosto Caliente",
      "Noche del Sol",
      "Día de Muertos",
      "Noviembre",
      "Noche Final",
    ],
  },
  nexus: {
    finaleMonth: 8,
    names: [
      "Workrate Classic",
      "February Television",
      "March Classic",
      "Spring Workrate",
      "Saturday Classic",
      "Midyear",
      "Summer Television",
      "Workrate",
      "September Classic",
      "Autumn Television",
      "November Classic",
      "Year End Workrate",
    ],
  },
  aaw: {
    finaleMonth: 4,
    names: [
      "New Year Live",
      "Prime Time",
      "March Sold Out",
      "All-American",
      "May Live",
      "Summer Live",
      "Independence Night",
      "August Prime",
      "September Sold Out",
      "Halloween Live",
      "Survivor Night",
      "Year End Live",
    ],
  },
  wwa: {
    finaleMonth: 4,
    names: [
      "World Open",
      "Gauntlet",
      "World Stage",
      "Alliance",
      "Mayhem",
      "Summer Alliance",
      "World Title Night",
      "August Supercard",
      "Clash",
      "Halloween",
      "Survivor",
      "World's End",
    ],
  },
  jsw: {
    finaleMonth: 4,
    names: [
      "Jet Open",
      "Velvet Rope",
      "World Stage",
      "Jet Set",
      "May Fly",
      "Summer Set",
      "Title Night",
      "August Runway",
      "Clash",
      "Halloween Live",
      "Midnight",
      "Year's End",
    ],
  },
};

function slotId(promoId: string, month: number) {
  return `ple-${promoId}-${month}`;
}

function defaultNames(promo: Promotion): { names: string[]; finaleMonth: number } {
  const named = PLE_DEFAULTS[promo.id];
  if (named) return named;
  const finaleMonth = promo.size === "global" ? 4 : promo.size === "national" ? 8 : 11;
  return {
    finaleMonth,
    names: MONTH_NAMES.map((m, i) => (i === finaleMonth - 1 ? `${promo.shortName} Finale` : `${promo.shortName} ${m}`)),
  };
}

export function seedPleSlots(promotions: Record<string, Promotion>, existing: Record<string, PleSlot> = {}) {
  const out: Record<string, PleSlot> = { ...existing };
  for (const promo of Object.values(promotions)) {
    if (!hasPleSchedule(promo.size)) continue;
    const hasAny = Object.values(out).some((s) => s.promotionId === promo.id);
    if (hasAny) continue;
    const def = defaultNames(promo);
    for (let month = 1; month <= 12; month++) {
      const id = slotId(promo.id, month);
      out[id] = {
        id,
        promotionId: promo.id,
        month,
        name: def.names[month - 1] ?? `${promo.shortName} ${MONTH_NAMES[month - 1]}`,
        finale: month === def.finaleMonth,
      };
    }
  }
  return out;
}

export function slotsOf(s: GameSave, promoId = s.companyId) {
  return Object.values(s.pleSlots ?? {})
    .filter((p) => p.promotionId === promoId)
    .sort((a, b) => a.month - b.month);
}

export function slotFor(s: GameSave, promoId: string, month: number) {
  return (s.pleSlots ?? {})[slotId(promoId, month)] ?? Object.values(s.pleSlots ?? {}).find((p) => p.promotionId === promoId && p.month === month) ?? null;
}

export function finaleOf(s: GameSave, promoId: string) {
  return slotsOf(s, promoId).find((p) => p.finale) ?? null;
}

export function applyPleToShow(show: Show, slot: PleSlot | null, promo: Promotion) {
  if (!slot || show.kind !== "event") return;
  show.name = slot.name;
  show.finale = Boolean(slot.finale);
  if (slot.finale) {
    show.intent = "major";
    show.ticketPrice = Math.max(show.ticketPrice, Math.round(promo.ticketPrice * 1.25));
  }
}

export function applyPleNames(s: GameSave) {
  if (!s.pleSlots) s.pleSlots = {};
  for (const show of s.shows) {
    if (show.ran || show.kind !== "event" || show.id.startsWith("trib")) continue;
    const promo = s.promotions[show.promotionId];
    if (!promo || !hasPleSchedule(promo.size)) continue;
    const slot = slotFor(s, promo.id, show.month);
    applyPleToShow(show, slot, promo);
    if (show.abroad) {
      const suffix = ` · ${show.abroad}`;
      const base = show.name.endsWith(suffix) ? show.name.slice(0, -suffix.length) : show.name;
      show.name = `${base}${suffix}`;
    }
  }
}

export function renamePle(s: GameSave, month: number, name: string, promoId = s.companyId) {
  const promo = s.promotions[promoId];
  if (!promo || !hasPleSchedule(promo.size)) return false;
  const trimmed = name.trim().slice(0, 42);
  if (!trimmed) return false;
  let slot = slotFor(s, promoId, month);
  if (!slot) {
    const id = slotId(promoId, month);
    slot = { id, promotionId: promoId, month, name: trimmed, finale: false };
    s.pleSlots[id] = slot;
  } else {
    slot.name = trimmed;
  }
  for (const show of s.shows) {
    if (show.ran || show.kind !== "event" || show.id.startsWith("trib")) continue;
    if (show.promotionId !== promoId || show.month !== month) continue;
    applyPleToShow(show, slot, promo);
  }
  return true;
}

export function setFinale(s: GameSave, month: number, promoId = s.companyId) {
  const promo = s.promotions[promoId];
  if (!promo || !hasPleSchedule(promo.size)) return false;
  if (month < 1 || month > 12) return false;
  for (const slot of slotsOf(s, promoId)) slot.finale = slot.month === month;
  if (!slotFor(s, promoId, month)) {
    const id = slotId(promoId, month);
    s.pleSlots[id] = { id, promotionId: promoId, month, name: `${promo.shortName} Finale`, finale: true };
  } else {
    const slot = slotFor(s, promoId, month)!;
    slot.finale = true;
  }
  applyPleNames(s);
  return true;
}

export function upcomingPle(s: GameSave, promoId = s.companyId) {
  const promo = s.promotions[promoId];
  if (!promo || !hasPleSchedule(promo.size)) return null;
  const upcoming = s.shows
    .filter((sh) => sh.promotionId === promoId && sh.kind === "event" && !sh.ran)
    .sort((a, b) => a.year * 400 + a.month * 32 + a.day - (b.year * 400 + b.month * 32 + b.day));
  return upcoming[0] ?? null;
}
