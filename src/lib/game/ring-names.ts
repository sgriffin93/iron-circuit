import type { Alignment, Gender, LookId, Style, Wrestler } from "./types";

const KEEP =
  /\b(the|kid|el|la|rey|reina|captain|doc|doctor|iron|pretty|lucky|hammer|anvil|king|queen|mr|ms|miss|sir|lady|masked|professor|brother|sister|jaguar|luna|brick|flash|sky|hold|hook|wrecker|butcher|scrap|county|mean|dirty|cold|slick|cheap|heavy|late|honest|workhorse|problem|hauler|invoice|receipt|lock|dive|cheat|quiet|fast|mad|wild|big|stone|macho|nature|priestess|mercy|rosa|del|sol|rook|peck|architect|switch|scientific|chain|hard|hardway|low|hand|street|mark|comet|outlaw|brawler|shooter)\b/i;

const FACE: Record<Style, string[]> = {
  powerhouse: ["Iron", "Brick", "Anvil", "The Hauler"],
  technician: ["The Hold", "Professor", "The Chain", "Doc"],
  highflyer: ["Kid", "Flash", "Sky", "The Comet"],
  brawler: ["Hardway", "County", "Scrap", "The Brawler"],
  allrounder: ["The Shooter", "Captain", "Pretty", "The Iron"],
};

const HEEL: Record<Style, string[]> = {
  powerhouse: ["The Wrecker", "Mean", "Heavy", "The Anvil"],
  technician: ["The Hook", "Cold", "The Lock", "Professor"],
  highflyer: ["The Cheat", "Slick", "The Dive", "Pretty"],
  brawler: ["Dirty", "The Butcher", "Mad", "The Receipt"],
  allrounder: ["The Problem", "Slick", "The Outlaw", "Mean"],
};

const LUCHA_MEN = ["El", "Rey"];
const LUCHA_WOMEN = ["La", "Reina"];
const LUCHA_WORD = ["Sombra", "Fuego", "Rayo", "Cobre", "Norte", "Filo", "Trueno", "Hierro"];

export interface KayfabeSeed {
  id: string;
  name: string;
  ringName?: string;
  style: Style;
  alignment: Alignment;
  lookId: LookId;
  gender?: Gender;
}

function lastName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.at(-1) || "Worker";
}

function hash(id: string) {
  let n = 2166136261;
  for (let i = 0; i < id.length; i++) n = Math.imul(n ^ id.charCodeAt(i), 16777619);
  return n >>> 0;
}

export function wrestlingRingName(ringName: string) {
  const ring = ringName.trim();
  if (!ring) return false;
  if (KEEP.test(ring)) return true;
  const parts = ring.split(/\s+/).filter(Boolean);
  return parts.length === 1;
}

export function plainRingName(ringName: string, realName: string) {
  const ring = ringName.trim();
  const real = realName.trim();
  if (!ring) return true;
  if (wrestlingRingName(ring)) return false;
  if (ring === real) return true;
  const realParts = real.split(/\s+/).filter(Boolean);
  const ringParts = ring.split(/\s+/).filter(Boolean);
  if (ringParts.length === 2 && realParts.length >= 2) {
    const last = realParts.at(-1)!.toLowerCase();
    if (ringParts[1]!.toLowerCase() === last) return true;
  }
  return ringParts.length >= 2;
}

function pickName(w: KayfabeSeed) {
  const last = lastName(w.name);
  const gender = w.gender ?? "man";
  if (w.lookId === "lucha") {
    const mask = gender === "woman" ? LUCHA_WOMEN : LUCHA_MEN;
    const word = LUCHA_WORD[hash(w.id) % LUCHA_WORD.length]!;
    return `${mask[hash(`${w.id}-mask`) % mask.length]} ${word}`;
  }
  const heel = w.alignment === "heel" || (w.alignment === "tweener" && hash(w.id) % 2 === 1);
  const pool = (heel ? HEEL : FACE)[w.style] ?? FACE.allrounder;
  const tag = pool[hash(w.id) % pool.length]!;
  if (tag === "Kid") return `The ${last} Kid`;
  if (tag === "The Iron") return "The Iron Kid";
  if (tag === "Professor" || tag === "Doc" || tag === "Captain" || tag === "Pretty") return `${tag} ${last}`;
  if (tag.startsWith("The ")) return `${tag} ${last}`;
  return `${tag} ${last}`;
}

export function kayfabeFor(w: KayfabeSeed, taken: Set<string>) {
  let name = pickName(w).replace(/\s+/g, " ").trim();
  let n = 2;
  const base = name;
  while (taken.has(name.toLowerCase())) {
    name = `${base} ${n}`;
    n += 1;
  }
  taken.add(name.toLowerCase());
  return name;
}

export function dressRingNames(wrestlers: Record<string, Wrestler>) {
  const taken = new Set(
    Object.values(wrestlers)
      .filter((w) => !w.isPlayer && wrestlingRingName(w.ringName))
      .map((w) => w.ringName.trim().toLowerCase()),
  );
  for (const w of Object.values(wrestlers)) {
    if (w.isPlayer || w.celebrity) continue;
    if (!plainRingName(w.ringName, w.name)) continue;
    w.ringName = kayfabeFor(w, taken);
  }
}

export function dressedSeedName(seed: KayfabeSeed, taken = new Set<string>()) {
  if (seed.ringName && !plainRingName(seed.ringName, seed.name)) return seed.ringName;
  return kayfabeFor(seed, taken);
}

export function rollKayfabe(
  style: Style,
  alignment: Alignment,
  lookId: LookId,
  gender: Gender,
  realName: string,
  rng = Math.random,
) {
  const id = `${realName}-${style}-${alignment}-${Math.floor(rng() * 10000)}`;
  return kayfabeFor({ id, name: realName, style, alignment, lookId, gender, ringName: realName }, new Set());
}
