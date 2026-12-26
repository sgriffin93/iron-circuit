import { clamp, chance, irand, pick, uid } from "./rng";
import type { Bond, BondKind, GameSave, Wrestler } from "./types";

export const BOND_LABEL: Record<BondKind, string> = {
  dating: "Dating",
  married: "Married",
  "best-friend": "Best friends",
  friend: "Friends",
  respect: "Respect",
  rival: "Rivals",
  hatred: "Hatred",
  family: "Family",
};

export const BOND_TONE: Record<BondKind, "good" | "bad" | "neutral"> = {
  dating: "good",
  married: "good",
  "best-friend": "good",
  friend: "good",
  respect: "neutral",
  rival: "bad",
  hatred: "bad",
  family: "good",
};

function lastName(w: Wrestler) {
  const bits = (w.name || w.ringName).trim().split(/\s+/);
  return (bits[bits.length - 1] ?? "").toLowerCase();
}

export function pairKey(a: string, b: string) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function bondsOf(s: GameSave, wrestlerId: string) {
  return (s.bonds ?? []).filter((b) => b.a === wrestlerId || b.b === wrestlerId);
}

export function otherId(bond: Bond, wrestlerId: string) {
  return bond.a === wrestlerId ? bond.b : bond.a;
}

export function bondBetween(s: GameSave, a: string, b: string) {
  const key = pairKey(a, b);
  return (s.bonds ?? []).find((x) => pairKey(x.a, x.b) === key) ?? null;
}

export function hasBond(s: GameSave, a: string, b: string) {
  return Boolean(bondBetween(s, a, b));
}

export function addBond(
  s: GameSave,
  a: string,
  b: string,
  kind: BondKind,
  rng: () => number,
  extras?: { heat?: number; known?: boolean; sinceYear?: number },
) {
  if (a === b) return null;
  if (hasBond(s, a, b)) return bondBetween(s, a, b);
  if (!s.bonds) s.bonds = [];
  const bond: Bond = {
    id: uid("bond", rng),
    a,
    b,
    kind,
    heat: extras?.heat ?? (kind === "hatred" ? 78 : kind === "dating" || kind === "married" ? 70 : 58),
    sinceYear: extras?.sinceYear ?? Math.max(2014, s.year - irand(rng, 1, 8)),
    known: extras?.known ?? (kind !== "dating"),
  };
  s.bonds.unshift(bond);
  return bond;
}

export function dropBond(s: GameSave, a: string, b: string) {
  s.bonds = (s.bonds ?? []).filter((x) => pairKey(x.a, x.b) !== pairKey(a, b));
}

function takenRomantically(s: GameSave, id: string) {
  return bondsOf(s, id).some((b) => b.kind === "dating" || b.kind === "married");
}

export function seedBonds(s: GameSave, rng: () => number) {
  if (!s.bonds) s.bonds = [];
  if (s.bonds.length) return;
  const people = Object.values(s.wrestlers).filter((w) => !w.dead && !w.celebrity);
  const byLast = new Map<string, Wrestler[]>();
  for (const w of people) {
    const ln = lastName(w);
    if (ln.length < 3) continue;
    const list = byLast.get(ln) ?? [];
    list.push(w);
    byLast.set(ln, list);
  }
  for (const group of byLast.values()) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        addBond(s, group[i]!.id, group[j]!.id, "family", rng, {
          heat: 80,
          known: true,
          sinceYear: Math.min(group[i]!.age, group[j]!.age) > 20 ? s.year - 20 : s.year - 8,
        });
      }
    }
  }

  for (const w of people) {
    if (!w.tagPartnerId || w.id > w.tagPartnerId) continue;
    if (hasBond(s, w.id, w.tagPartnerId)) continue;
    addBond(s, w.id, w.tagPartnerId, chance(rng, 0.55) ? "best-friend" : "friend", rng, {
      heat: 64,
      known: true,
    });
  }

  const byPromo = new Map<string, Wrestler[]>();
  for (const w of people) {
    const pid = w.contract.promotionId;
    if (!pid) continue;
    const list = byPromo.get(pid) ?? [];
    list.push(w);
    byPromo.set(pid, list);
  }

  for (const roster of byPromo.values()) {
    const faces = roster.filter((w) => w.alignment === "face");
    const heels = roster.filter((w) => w.alignment !== "face");
    const rivalTries = Math.min(2, Math.floor(roster.length / 5) + 1);
    for (let i = 0; i < rivalTries; i++) {
      if (!faces.length || !heels.length) break;
      const a = pick(rng, faces);
      const b = pick(rng, heels);
      if (a.id === b.id || hasBond(s, a.id, b.id)) continue;
      if (Math.abs(a.popularity - b.popularity) > 22) continue;
      addBond(s, a.id, b.id, chance(rng, 0.35) ? "hatred" : "rival", rng, {
        heat: 50 + irand(rng, 0, 30),
        known: true,
      });
    }

    const vets = roster.filter((w) => w.age >= 36 || w.experience >= 16);
    const green = roster.filter((w) => w.experience <= 10 && w.age <= 28);
    if (vets.length && green.length && chance(rng, 0.7)) {
      const a = pick(rng, vets);
      const b = pick(rng, green);
      if (!hasBond(s, a.id, b.id)) {
        addBond(s, a.id, b.id, "respect", rng, { heat: 55, known: true });
      }
    }

    const datingPool = roster.filter((w) => !takenRomantically(s, w.id) && w.age >= 21 && w.age <= 44);
    if (datingPool.length >= 2 && chance(rng, 0.8)) {
      const a = pick(rng, datingPool);
      const bPool = datingPool.filter((x) => x.id !== a.id && Math.abs(x.age - a.age) <= 12 && !hasBond(s, a.id, x.id));
      if (bPool.length) {
        const b = pick(rng, bPool);
        addBond(s, a.id, b.id, chance(rng, 0.12) ? "married" : "dating", rng, {
          heat: 60 + irand(rng, 0, 25),
          known: chance(rng, 0.55),
          sinceYear: s.year - irand(rng, 0, 3),
        });
      }
    }

    const friends = [...roster].sort((x, y) => x.popularity - y.popularity);
    if (friends.length >= 4 && chance(rng, 0.6)) {
      const a = friends[0]!;
      const b = friends[1]!;
      if (!hasBond(s, a.id, b.id)) addBond(s, a.id, b.id, "friend", rng, { heat: 52, known: true });
    }
  }

  const names = people.filter((w) => w.popularity >= 26);
  for (let i = 0; i < 4 && names.length >= 2; i++) {
    const a = pick(rng, names);
    const bPool = names.filter(
      (x) =>
        x.id !== a.id &&
        x.contract.promotionId !== a.contract.promotionId &&
        !hasBond(s, a.id, x.id) &&
        Math.abs(x.popularity - a.popularity) <= 20,
    );
    if (!bPool.length) continue;
    const b = pick(rng, bPool);
    addBond(s, a.id, b.id, chance(rng, 0.4) ? "hatred" : "rival", rng, { heat: 62, known: true });
  }

  s.bonds = s.bonds.slice(0, 80);
}

export function hireWarnings(s: GameSave, incoming: Wrestler) {
  const promo = s.promotions[s.companyId];
  if (!promo) return [] as { tone: "good" | "bad" | "neutral"; text: string }[];
  const out: { tone: "good" | "bad" | "neutral"; text: string }[] = [];
  const already = promo.rosterIds.includes(incoming.id);
  for (const bond of bondsOf(s, incoming.id)) {
    const oid = otherId(bond, incoming.id);
    const other = s.wrestlers[oid];
    if (!other || other.dead) continue;
    const onBooks = promo.rosterIds.includes(other.id);
    if (onBooks) {
      if (bond.kind === "hatred") {
        out.push({
          tone: "bad",
          text: `${other.ringName} hates ${incoming.ringName}. They will not work together.`,
        });
      } else if (bond.kind === "rival") {
        out.push({
          tone: "bad",
          text: `${other.ringName} and ${incoming.ringName} are rivals.`,
        });
      } else if (bond.kind === "best-friend" || bond.kind === "friend") {
        out.push({
          tone: "good",
          text: `${other.ringName} is ${bond.kind === "best-friend" ? "best friends" : "friends"} with ${incoming.ringName}. Morale should rise.`,
        });
      } else if (bond.kind === "dating" || bond.kind === "married") {
        out.push({
          tone: bond.known ? "good" : "neutral",
          text: bond.known
            ? `${incoming.ringName} and ${other.ringName} are ${bond.kind === "married" ? "married" : "dating"}. Signing one affects the other.`
            : `Unconfirmed: ${other.ringName} and ${incoming.ringName} may be dating.`,
        });
      } else if (bond.kind === "family") {
        out.push({
          tone: "good",
          text: `${other.ringName} is family. They stay linked on the roster.`,
        });
      } else if (bond.kind === "respect") {
        out.push({
          tone: "neutral",
          text: `${other.ringName} respects ${incoming.ringName}. No closer relationship.`,
        });
      }
      continue;
    }
    if (already) continue;
    if (bond.kind === "dating" || bond.kind === "married") {
      out.push({
        tone: bond.known ? "good" : "neutral",
        text: bond.known
          ? `${incoming.ringName} and ${other.ringName} are ${bond.kind === "married" ? "married" : "dating"}. Not on this roster.`
          : `Unconfirmed: ${incoming.ringName} and ${other.ringName} may be dating.`,
      });
    } else if (bond.kind === "family") {
      out.push({
        tone: "good",
        text: `${other.ringName} is family. Not on this roster.`,
      });
    } else if (bond.kind === "hatred") {
      out.push({
        tone: "bad",
        text: `Hatred with ${other.ringName}. They will not work together.`,
      });
    } else if (bond.kind === "rival") {
      out.push({
        tone: "neutral",
        text: `Real rivalry with ${other.ringName}. Not a booked program.`,
      });
    } else if (bond.kind === "best-friend") {
      out.push({
        tone: "good",
        text: `Best friends with ${other.ringName}. They may follow this signing.`,
      });
    }
  }
  return out.slice(0, 5);
}

export function applyHireBonds(s: GameSave, incoming: Wrestler) {
  const promo = s.promotions[s.companyId];
  if (!promo) return;
  const already = promo.rosterIds.filter((id) => id !== incoming.id);
  if (!already.length) return;
  for (const bond of bondsOf(s, incoming.id)) {
    const oid = otherId(bond, incoming.id);
    if (!already.includes(oid)) continue;
    const other = s.wrestlers[oid];
    if (!other || other.dead) continue;
    if (bond.kind === "hatred") {
      other.morale = clamp(other.morale - 12, 8, 100);
      incoming.morale = clamp(incoming.morale - 6, 8, 100);
    } else if (bond.kind === "rival") {
      other.morale = clamp(other.morale - 5, 8, 100);
    } else if (bond.kind === "best-friend") {
      other.morale = clamp(other.morale + 8, 10, 100);
      incoming.morale = clamp(incoming.morale + 4, 10, 100);
    } else if (bond.kind === "friend" || bond.kind === "family") {
      other.morale = clamp(other.morale + 5, 10, 100);
    } else if (bond.kind === "dating" || bond.kind === "married") {
      other.morale = clamp(other.morale + 9, 10, 100);
      incoming.morale = clamp(incoming.morale + 6, 10, 100);
    } else if (bond.kind === "respect") {
      other.morale = clamp(other.morale + 2, 10, 100);
    }
  }
}

export function applyReleaseBonds(s: GameSave, leaving: Wrestler) {
  const promo = s.promotions[s.companyId];
  if (!promo) return;
  for (const bond of bondsOf(s, leaving.id)) {
    const oid = otherId(bond, leaving.id);
    if (!promo.rosterIds.includes(oid)) continue;
    const other = s.wrestlers[oid];
    if (!other || other.dead) continue;
    if (bond.kind === "hatred" || bond.kind === "rival") {
      other.morale = clamp(other.morale + 4, 10, 100);
    } else if (bond.kind === "best-friend" || bond.kind === "dating" || bond.kind === "married" || bond.kind === "family") {
      other.morale = clamp(other.morale - 10, 8, 100);
    } else if (bond.kind === "friend") {
      other.morale = clamp(other.morale - 4, 8, 100);
    }
  }
}

export function bondLine(bond: Bond, other: Wrestler) {
  const when = bond.sinceYear ? ` since ${bond.sinceYear}` : "";
  if (bond.kind === "dating") return bond.known ? `Dating ${other.ringName}${when}` : `Rumored with ${other.ringName}`;
  if (bond.kind === "married") return `Married to ${other.ringName}${when}`;
  if (bond.kind === "family") return `Family — ${other.ringName}`;
  if (bond.kind === "hatred") return `Hatred with ${other.ringName}`;
  if (bond.kind === "rival") return `Rivals with ${other.ringName}`;
  if (bond.kind === "best-friend") return `Best friends with ${other.ringName}`;
  if (bond.kind === "respect") return `Respects ${other.ringName}`;
  return `Friends with ${other.ringName}`;
}
