export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function irand(rng: () => number, min: number, max: number) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)]!;
}

export function chance(rng: () => number, p: number) {
  return rng() < p;
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function uid(prefix: string, rng: () => number) {
  return `${prefix}-${Math.floor(rng() * 1e9).toString(36)}`;
}

let seedTick = 1;

/** A new game. Two starts in the same millisecond still differ. */
export function freshSeed() {
  seedTick = (seedTick + 1) >>> 0;
  const t = Date.now() >>> 0;
  const extra = (seedTick * 0x9e3779b9) >>> 0;
  let h = Math.imul(t ^ extra, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h = (h ^ (h >>> 16)) >>> 0;
  return h || 1;
}

/** Short code for the office. Not a password. */
export function seedCode(seed: number) {
  return (seed >>> 0).toString(36).toUpperCase().padStart(4, "0");
}

/** Same worker, different save, different roll. */
export function mixSeed(seed: number, id: string) {
  let h = (seed >>> 0) || 1;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x9e3779b9);
  h = (h ^ (h >>> 16)) >>> 0;
  return h || 1;
}
