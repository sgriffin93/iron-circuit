import { assignMissingPortraits } from "./portrait";
import { phraseFor } from "./catchphrases";
import { applyPlayerToStaff, mergeStaff } from "./staff";
import { hydrateMemos } from "./mail";
import { injectCelebrities } from "./celebrities";
import { hydrateCircuit } from "./affiliations";
import { ensureCircuitHistory } from "./press";
import { ensureLegacy } from "./legacy";
import { ensureProduct } from "./product";
import { ensureStories } from "./stories";
import { mulberry32, seedCode } from "./rng";
import { hydrateTeams } from "./teams";
import { hydrateInjuries } from "./injuries";
import { hydratePeaks } from "./peak";
import { hydrateMatchSpots } from "./match-spots";
import { hydrateTitleTravel } from "./title-travel";
import { hydrateAngleAims } from "./promo";
import { hydrateCombat } from "./combat-sports";
import { hydrateHappenings } from "./happenings";
import { ensureRingDeck } from "./ring-cards";
import { ensureCollection } from "./card-packs";
import { archetypeOf, keyDeck, keyTalent } from "./key-talent";
import type { GameSave, PlayerRole } from "./types";
import { SAVE_VERSION } from "./types";
import { dressRingNames } from "./ring-names";
import { emptySave, injectWorld } from "./world";

export const SLOT_COUNT = 6;
export const SLOTS_KEY = "iron-circuit-slots-v1";

export type SlotPile = "booker" | "superstar";

export interface SlotSummary {
  index: number;
  empty: boolean;
  life: boolean;
  companyName: string;
  companyShort: string;
  companyId: string;
  playerName: string;
  role: PlayerRole | "";
  year: number;
  month: number;
  day: number;
  savedAt: number;
  seed: string;
}

interface OccupiedSlot {
  savedAt: number;
  save: GameSave;
}

interface SlotFile {
  version: number;
  booker: Array<OccupiedSlot | null>;
  superstar: Array<OccupiedSlot | null>;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function emptySlot(index: number): SlotSummary {
  return {
    index,
    empty: true,
    life: false,
    companyName: "",
    companyShort: "",
    companyId: "",
    playerName: "",
    role: "",
    year: 0,
    month: 0,
    day: 0,
    savedAt: 0,
    seed: "",
  };
}

function summarize(index: number, savedAt: number, save: GameSave): SlotSummary {
  const promo = save.promotions?.[save.companyId];
  const life = save.mode === "superstar";
  return {
    index,
    empty: false,
    life,
    companyName: promo?.name ?? (life ? "The road" : "Unknown office"),
    companyShort: promo?.shortName ?? "",
    companyId: save.companyId ?? "",
    playerName: save.playerName ?? "",
    role: save.role === "booker" ? "booker" : "owner",
    year: save.year ?? 0,
    month: save.month ?? 0,
    day: save.day ?? 0,
    savedAt,
    seed: seedCode(save.seed ?? 0),
  };
}

function blankRow(): Array<OccupiedSlot | null> {
  return Array.from({ length: SLOT_COUNT }, () => null);
}

function normalizeRow(raw: unknown): Array<OccupiedSlot | null> {
  const list = Array.isArray(raw) ? raw : [];
  return Array.from({ length: SLOT_COUNT }, (_, i) => {
    const slot = list[i] as OccupiedSlot | null | undefined;
    return slot?.save ? slot : null;
  });
}

function blankFile(): SlotFile {
  return { version: 2, booker: blankRow(), superstar: blankRow() };
}

function readFile(): SlotFile {
  if (typeof window === "undefined") return blankFile();
  try {
    const raw = window.localStorage.getItem(SLOTS_KEY);
    if (!raw) return blankFile();
    const parsed = JSON.parse(raw) as Partial<SlotFile> & { slots?: Array<OccupiedSlot | null> };
    if (Array.isArray(parsed.booker) || Array.isArray(parsed.superstar)) {
      return {
        version: 2,
        booker: normalizeRow(parsed.booker),
        superstar: normalizeRow(parsed.superstar),
      };
    }
    const legacy = normalizeRow(parsed.slots);
    const file = blankFile();
    legacy.forEach((slot, index) => {
      if (!slot?.save) return;
      if (slot.save.mode === "superstar") file.superstar[index] = slot;
      else file.booker[index] = slot;
    });
    try {
      writeFile(file);
    } catch {
      /* keep the split in memory even if the write fails */
    }
    return file;
  } catch {
    return blankFile();
  }
}

function writeFile(file: SlotFile) {
  window.localStorage.setItem(SLOTS_KEY, JSON.stringify(file));
}

export function listSlots(pile: SlotPile): SlotSummary[] {
  return readFile()[pile].map((slot, i) => (slot?.save ? summarize(i, slot.savedAt, slot.save) : emptySlot(i)));
}

export function writeSlot(pile: SlotPile, index: number, save: GameSave): SlotSummary {
  const file = readFile();
  const savedAt = Date.now();
  file[pile][index] = { savedAt, save };
  writeFile(file);
  return summarize(index, savedAt, save);
}

export function readSlotSave(pile: SlotPile, index: number): GameSave | null {
  return readFile()[pile][index]?.save ?? null;
}

export function deleteSlot(pile: SlotPile, index: number) {
  const file = readFile();
  file[pile][index] = null;
  writeFile(file);
}

export function slotTitle(slot: SlotSummary) {
  if (slot.empty) return "Empty";
  if (slot.life) return slot.playerName || "A wrestler";
  return slot.companyName;
}

export function reviveSave(raw: GameSave): GameSave {
  const next = {
    ...emptySave(),
    ...raw,
    version: SAVE_VERSION,
    mode: raw.mode === "superstar" ? "superstar" : "booker",
    theme: raw.theme === "day" ? "day" : "night",
  } as GameSave;
  if (next.wrestlers) {
    assignMissingPortraits(next.wrestlers);
    for (const w of Object.values(next.wrestlers)) {
      if (w.catchphrase === undefined) w.catchphrase = phraseFor(w.id);
      w.cardArchetype = archetypeOf(w);
      const key = keyTalent(w.id);
      if (key) {
        w.keyTalent = true;
        w.cardArchetype = key.archetype;
        if (!w.ringDeck?.signatures?.includes(key.signatureId)) w.ringDeck = keyDeck(key);
      }
    }
    if (next.mode === "superstar" && next.playerId && next.wrestlers[next.playerId]) {
      const you = next.wrestlers[next.playerId]!;
      if (next.star) ensureCollection(you, next.star, false);
      ensureRingDeck(you);
    }
  }
  next.staff = mergeStaff(next.staff);
  if (!Array.isArray(next.pitches)) next.pitches = [];
  if (!Array.isArray(next.raids)) next.raids = [];
  if (!Array.isArray(next.feuds)) next.feuds = [];
  if (!next.promoRelations) next.promoRelations = {};
  if (!Array.isArray(next.jointTalks)) next.jointTalks = [];
  if (!next.pleSlots) next.pleSlots = {};
  if (!next.yearBook) next.yearBook = { year: next.year, matches: [], workers: {} };
  if (!Array.isArray(next.awards)) next.awards = [];
  if (!Array.isArray(next.bonds)) next.bonds = [];
  if (!Array.isArray(next.lifeLog)) next.lifeLog = [];
  if (!Array.isArray(next.talkWindows)) next.talkWindows = [];
  next.halt = next.halt ?? null;
  if (!Array.isArray(next.tagTeams)) next.tagTeams = [];
  if (!Array.isArray(next.stables)) next.stables = [];
  if (!Array.isArray(next.titleInvites)) next.titleInvites = [];
  injectWorld(next);
  injectCelebrities(next);
  hydrateCircuit(next);
  hydrateMemos(next);
  if (next.mode !== "superstar" && next.playerName && next.companyId && next.role) {
    applyPlayerToStaff(next.staff, {
      playerName: next.playerName,
      role: next.role === "booker" ? "booker" : "owner",
      companyId: next.companyId,
    });
  }
  hydrateTeams(next, mulberry32((next.seed ?? 1) >>> 0));
  hydrateInjuries(next, mulberry32((next.seed ?? 1) >>> 0));
  hydrateMatchSpots(next);
  hydratePeaks(next);
  hydrateTitleTravel(next);
  hydrateAngleAims(next);
  hydrateCombat(next, mulberry32((next.seed ?? 1) >>> 0));
  hydrateHappenings(next, mulberry32((next.seed ?? 1) >>> 0));
  if (next.promotions && next.wrestlers && Object.keys(next.wrestlers).length) {
    ensureCircuitHistory(next);
    ensureLegacy(next);
  }
  if (next.promotions) ensureProduct(next);
  if (next.promotions && next.titles) ensureStories(next);
  if (Array.isArray(next.shows)) {
    for (const sh of next.shows) {
      for (const seg of sh.segments ?? []) {
        if (seg.kind !== "match") continue;
        if (!seg.matchAim) seg.matchAim = "regular";
        if (!seg.agentPlan) seg.agentPlan = [];
      }
    }
  }
  if (next.wrestlers) dressRingNames(next.wrestlers);
  return next;
}

export function slotDateLine(slot: SlotSummary) {
  if (slot.empty) return "Empty";
  const mo = MONTHS[slot.month - 1] ?? "";
  return `${mo} ${slot.day}, ${slot.year}`;
}

export function slotWhen(slot: SlotSummary) {
  if (slot.empty || !slot.savedAt) return "";
  try {
    return new Date(slot.savedAt).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}
