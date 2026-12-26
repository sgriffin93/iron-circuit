import type { CardArchetype, RingDeck, Wrestler } from "./types";

export interface KeyTalent {
  id: string;
  promotionId: string;
  ringName: string;
  archetype: CardArchetype;
  signatureId: string;
  finisherId: string;
  signature: string;
  finisher: string;
  combo: [string, string];
  comboName: string;
  art: string;
}

export const KEY_TALENT: KeyTalent[] = [
  { id: "wes-quinn", promotionId: "iva", ringName: "Wes Quinn", archetype: "brawler", signatureId: "sig-quinn", finisherId: "fin-quinn", signature: "Quinn Cut", finisher: "Quinn Cut", combo: ["clothesline", "sig-quinn"], comboName: "Academy Cut", art: "cut" },
  { id: "dee-marks", promotionId: "iva", ringName: "Dee Marks", archetype: "showman", signatureId: "sig-marks", finisherId: "fin-marks", signature: "Mark Kick", finisher: "Mark Kick", combo: ["pose", "sig-marks"], comboName: "Marks the Spot", art: "kick" },
  { id: "dutch-ralston", promotionId: "frontier", ringName: "Dutch Ralston", archetype: "brawler", signatureId: "sig-dutch", finisherId: "fin-dutch", signature: "Dutch Oven", finisher: "Dutch Oven", combo: ["limb-work", "sig-dutch"], comboName: "Armory Heat", art: "slam" },
  { id: "millie-shaw", promotionId: "frontier", ringName: "Millie Shaw", archetype: "highflyer", signatureId: "sig-shaw", finisherId: "fin-shaw", signature: "Shaw Stop", finisher: "Shaw Stop", combo: ["irish", "sig-shaw"], comboName: "Shaw Stop", art: "dive" },
  { id: "kai-nunez", promotionId: "pacific", ringName: "Kai Nuñez", archetype: "lucha", signatureId: "sig-kai", finisherId: "fin-kai", signature: "Pacific Press", finisher: "Pacific Press", combo: ["duck", "sig-kai"], comboName: "Coast Press", art: "dive" },
  { id: "sol-marin", promotionId: "pacific", ringName: "Sol Marin", archetype: "lucha", signatureId: "sig-sol", finisherId: "fin-sol", signature: "Sol Eclipse", finisher: "Sol Eclipse", combo: ["irish", "sig-sol"], comboName: "Eclipse", art: "splash" },
  { id: "gunn-hallett", promotionId: "steel", ringName: "Gunn Hallett", archetype: "brawler", signatureId: "sig-gunn", finisherId: "fin-gunn", signature: "Hallett Hammer", finisher: "Hallett Hammer", combo: ["clothesline", "sig-gunn"], comboName: "Warehouse Hammer", art: "strike" },
  { id: "stein-voss", promotionId: "steel", ringName: "Stein Voss", archetype: "monster", signatureId: "sig-stein", finisherId: "fin-stein", signature: "Ingot", finisher: "Ingot", combo: ["snapmare", "sig-stein"], comboName: "Ingot Drop", art: "slam" },
  { id: "edwin-harrow", promotionId: "ccw", ringName: "Edwin Harrow", archetype: "technician", signatureId: "sig-harrow", finisherId: "fin-harrow", signature: "Harrow Bar", finisher: "Harrow Bar", combo: ["armdrag", "sig-harrow"], comboName: "Harrow Chain", art: "hold" },
  { id: "maeve-quinlan", promotionId: "ccw", ringName: "Maeve Quinlan", archetype: "technician", signatureId: "sig-quinlan", finisherId: "fin-quinlan", signature: "Quinlan Cross", finisher: "Quinlan Cross", combo: ["collar", "sig-quinlan"], comboName: "Quinlan Cross", art: "hold" },
  { id: "cassie-fair", promotionId: "hwa", ringName: "Cassie Fair", archetype: "showman", signatureId: "sig-fair", finisherId: "fin-fair", signature: "Fair Catch", finisher: "Fair Catch", combo: ["pose", "sig-fair"], comboName: "Fair Catch", art: "pose" },
  { id: "calvin-lang", promotionId: "hwa", ringName: "Cal Lang", archetype: "technician", signatureId: "sig-lang", finisherId: "fin-lang", signature: "Lang Press", finisher: "Lang Press", combo: ["snapmare", "sig-lang"], comboName: "Lang Press", art: "slam" },
  { id: "jaguar-oro", promotionId: "lucha", ringName: "Jaguar de Oro", archetype: "lucha", signatureId: "sig-jaguar", finisherId: "fin-jaguar", signature: "Garra de Oro", finisher: "Garra de Oro", combo: ["duck", "sig-jaguar"], comboName: "Garra", art: "dive" },
  { id: "luna-roja", promotionId: "lucha", ringName: "Luna Roja", archetype: "lucha", signatureId: "sig-luna", finisherId: "fin-luna", signature: "Luna Azul", finisher: "Luna Azul", combo: ["irish", "sig-luna"], comboName: "Luna Azul", art: "splash" },
  { id: "emil-voss", promotionId: "nexus", ringName: "Emil Voss", archetype: "technician", signatureId: "sig-emil", finisherId: "fin-emil", signature: "Voss-gatame", finisher: "Voss-gatame", combo: ["armdrag", "sig-emil"], comboName: "Voss Chain", art: "hold" },
  { id: "ryo-takeda", promotionId: "nexus", ringName: "Ryo Takeda", archetype: "showman", signatureId: "sig-takeda", finisherId: "fin-takeda", signature: "Takeda Kick", finisher: "Takeda Kick", combo: ["forearm", "sig-takeda"], comboName: "Takeda Kick", art: "kick" },
  { id: "canon-blake", promotionId: "aaw", ringName: "Canon Blake", archetype: "showman", signatureId: "sig-blake", finisherId: "fin-blake", signature: "Blake Out", finisher: "Blake Out", combo: ["pose", "sig-blake"], comboName: "Blake Out", art: "pose" },
  { id: "vanessa-gold", promotionId: "aaw", ringName: "Vanessa Gold", archetype: "showman", signatureId: "sig-gold", finisherId: "fin-gold", signature: "Goldfall", finisher: "Goldfall", combo: ["irish", "sig-gold"], comboName: "Goldfall", art: "splash" },
  { id: "king-solomon", promotionId: "wwa", ringName: "King Solomon", archetype: "showman", signatureId: "sig-solomon", finisherId: "fin-solomon", signature: "King's Ransom", finisher: "King's Ransom", combo: ["pose", "sig-solomon"], comboName: "King's Ransom", art: "pose" },
  { id: "atlas-kane", promotionId: "wwa", ringName: "Atlas Kane", archetype: "monster", signatureId: "sig-atlas", finisherId: "fin-atlas", signature: "Atlas Drop", finisher: "Atlas Drop", combo: ["clothesline", "sig-atlas"], comboName: "Atlas Drop", art: "slam" },
  { id: "ocho-loco", promotionId: "jsw", ringName: "Ocho Loco", archetype: "lucha", signatureId: "sig-ocho", finisherId: "fin-ocho", signature: "Loco Driver", finisher: "Loco Driver", combo: ["duck", "sig-ocho"], comboName: "Loco Driver", art: "dive" },
  { id: "grant-hughes", promotionId: "jsw", ringName: "Grant Hughes", archetype: "showman", signatureId: "sig-hughes", finisherId: "fin-hughes", signature: "Poster-Maker", finisher: "Poster-Maker", combo: ["irish", "sig-hughes"], comboName: "Poster-Maker", art: "slam" },
  { id: "joseph-star", promotionId: "saloon", ringName: "Joseph Star", archetype: "brawler", signatureId: "sig-star", finisherId: "fin-star", signature: "Ora Ora", finisher: "Ora Ora", combo: ["forearm", "sig-star"], comboName: "Ora Ora", art: "strike" },
  { id: "li-rock", promotionId: "saloon", ringName: "Li Rock", archetype: "brawler", signatureId: "sig-rock", finisherId: "fin-rock", signature: "Rock Bottom Line", finisher: "Rock Bottom Line", combo: ["clothesline", "sig-rock"], comboName: "Saloon Line", art: "strike" },
];

const BY_ID = new Map(KEY_TALENT.map((row) => [row.id, row]));

export function keyTalent(id: string) {
  return BY_ID.get(id) ?? null;
}

export function archetypeOf(you: Pick<Wrestler, "style" | "lookId" | "stats" | "cardArchetype">): CardArchetype {
  if (you.cardArchetype) return you.cardArchetype;
  if (you.lookId === "monster") return "monster";
  if (you.lookId === "lucha") return "lucha";
  if (you.style === "powerhouse") return "powerhouse";
  if (you.style === "technician") return "technician";
  if (you.style === "highflyer") return "highflyer";
  if (you.style === "brawler") return "brawler";
  if ((you.stats?.charisma ?? 0) >= 55) return "showman";
  return "technician";
}

export function archetypeLabel(id: CardArchetype) {
  if (id === "powerhouse") return "Powerhouse";
  if (id === "technician") return "Technician";
  if (id === "highflyer") return "High flyer";
  if (id === "brawler") return "Brawler";
  if (id === "showman") return "Showman";
  if (id === "monster") return "Monster";
  return "Lucha";
}

export function keyDeck(row: KeyTalent): RingDeck {
  const basics =
    row.archetype === "highflyer" || row.archetype === "lucha"
      ? ["collar", "duck", "irish", "clothesline", "top-dive", "pose", "bump", "sell", "cover-up", "feed"]
      : row.archetype === "technician"
        ? ["collar", "armdrag", "snapmare", "limb-work", "irish", "clothesline", "bump", "sell", "cover-up", "feed"]
        : row.archetype === "showman"
          ? ["collar", "forearm", "irish", "clothesline", "pose", "fire-gesture", "bump", "sell", "cover-up", "feed"]
          : ["collar", "forearm", "snapmare", "irish", "clothesline", "limb-work", "bump", "sell", "cover-up", "feed"];
  return { basic: basics, signatures: [row.signatureId], finisher: row.finisherId };
}

export function comboFor(previous: string | undefined, next: string | undefined) {
  if (!previous || !next) return null;
  return KEY_TALENT.find((row) => row.combo[0] === previous && row.combo[1] === next) ?? null;
}
