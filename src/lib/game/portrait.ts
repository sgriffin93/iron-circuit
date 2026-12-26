import { LOCAL_POOL } from "./local-talent";
import { CELEB_IDS } from "./celebrities";
import { ALL_WORLD_SEEDS, LEGEND_SEEDS } from "./world-roster";
import type { Wrestler } from "./types";

const NAMED = new Set([
  "doc-crowe",
  "riley-dunn",
  "mara-vale",
  "jonah-pike",
  "hammer-nash",
  "rio-vane",
  "sable-quinn",
  "el-sol",
  "brick-hollis",
  "vesper-kane",
  "cole-brennan",
  "onyx-rhodes",
  "dante-crowe",
  "kaito-mori",
  "rex-calder",
  "nova-finch",
  "lucky-stiles",
  "yelena-volk",
  "gage-harlan",
  "mercy-graves",
  "captain-redd",
  "priestess-vale",
  "iron-mike-foley",
  "chris-lane",
  "kit-brennan",
  "tess-harlan",
  "wren-cole",
  "dana-rook",
  "marisol-peck",
  "lila-lang",
  "annie-voss",
  "rosa-sol",
  "ivy-sane",
  "thea-quinn",
  "nia-cross",
  "celeste-ash",
  "irina-volk",
  ...LEGEND_SEEDS.map((s) => s.id),
  ...ALL_WORLD_SEEDS.map((s) => s.id),
]);

const LOCAL_IDS = new Set(LOCAL_POOL.map((p) => p.id));

const EXTRA_PORTRAITS = Array.from({ length: 200 }, (_, i) => `loc-${String(i + 71).padStart(2, "0")}`);

type PicWorker = Pick<Wrestler, "id" | "gender" | "lookId"> & { portraitId?: string };

const CELEB = new Set(CELEB_IDS);

export function portraitUrl(w: PicWorker) {
  const key = w.portraitId || w.id;
  return `/portraits/${key}.jpg`;
}

export function portraitInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  return (name.slice(0, 2) || "?").toUpperCase();
}

export function hasUniquePortrait(id: string) {
  return NAMED.has(id) || LOCAL_IDS.has(id) || CELEB.has(id);
}

export function logoUrl(promoId: string) {
  return `/logos/${promoId}.png?v=2`;
}

export function beltUrl(promoId: string) {
  return `/belts/${promoId}.jpg?v=1`;
}

export function assignMissingPortraits(wrestlers: Record<string, Wrestler>) {
  const used = new Set<string>();
  for (const w of Object.values(wrestlers)) {
    if (NAMED.has(w.id) || LOCAL_IDS.has(w.id) || CELEB.has(w.id)) {
      w.portraitId = w.id;
      used.add(w.id);
    }
  }
  let i = 0;
  const extras = [...LOCAL_POOL.map((p) => p.id), ...EXTRA_PORTRAITS];
  for (const w of Object.values(wrestlers)) {
    if (w.portraitId) continue;
    while (i < extras.length && used.has(extras[i]!)) i += 1;
    const next = extras[i];
    if (!next) {
      w.portraitId = w.id;
      continue;
    }
    w.portraitId = next;
    used.add(next);
    i += 1;
  }
}
