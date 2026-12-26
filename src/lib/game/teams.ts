import { bondBetween } from "./bonds";
import { TAG_PAIRS } from "./data";
import { chance, clamp, irand, pick, uid } from "./rng";
import type {
  GameSave,
  Segment,
  Stable,
  StableDraft,
  StableKind,
  StableMember,
  StableRole,
  TagDraft,
  TagKind,
  TagTeam,
  Wrestler,
} from "./types";

export const TAG_KIND_LABEL: Record<TagKind, string> = {
  permanent: "Permanent unit",
  unit: "Unit",
  individuals: "Individuals",
};

export const TAG_KIND_BLURB: Record<TagKind, string> = {
  permanent: "Always booked together. Wins and losses count for both. The office does not split them.",
  unit: "They team as a duo. The office can still book them singles.",
  individuals: "Two singles who team when booked. No shared gimmick.",
};

export const STABLE_KIND_LABEL: Record<StableKind, string> = {
  faction: "Faction",
  brotherhood: "Brotherhood",
  cult: "Cult",
  gang: "Gang",
  alliance: "Alliance",
};

export const STABLE_KIND_BLURB: Record<StableKind, string> = {
  faction: "A leader and the workers who follow them.",
  brotherhood: "Family or close friends. No leader required.",
  cult: "One leader. The rest support that leader.",
  gang: "Same outlook. They work as a unit.",
  alliance: "Loose group. No shared gimmick. No strength rating.",
};

export const STABLE_ROLE_LABEL: Record<StableRole, string> = {
  leader: "Leader",
  deputy: "Deputy",
  heir: "Heir",
  member: "Member",
  muscle: "Muscle",
  lackey: "Lackey",
  fodder: "Fodder",
  support: "Support",
};

export const STABLE_ROLE_BLURB: Record<StableRole, string> = {
  leader: "The public face of the group. Counts more than the others.",
  deputy: "Takes over if the leader leaves.",
  heir: "Marked as the next leader. Same as a deputy if the leader leaves.",
  member: "A regular member.",
  muscle: "The enforcer. Usually the bigger worker.",
  lackey: "Fills out the group. May move up later.",
  fodder: "There to bump.",
  support: "Manager or valet. Does not count toward the in-ring group.",
};

export const CHEM_LABEL = ["Awful", "Poor", "Average", "Good", "Great", "Excellent"] as const;
export type ChemGrade = (typeof CHEM_LABEL)[number];

export const TAG_FINISH_OPTIONS = [
  "Stereo dives",
  "Double chokeslam",
  "Wheelbarrow cutter",
  "Assisted splash",
  "Double lariat",
  "Powerbomb into cutter",
  "Doomsday device",
  "Wishbone",
  "Elevated DDT",
  "Combination suplex",
  "Corner avalanche",
  "Total Elimination",
];

export function chemGrade(n: number): ChemGrade {
  if (n >= 82) return "Excellent";
  if (n >= 70) return "Great";
  if (n >= 55) return "Good";
  if (n >= 40) return "Average";
  if (n >= 25) return "Poor";
  return "Awful";
}

export function chemMult(n: number) {
  const g = chemGrade(n);
  if (g === "Excellent") return 1.16;
  if (g === "Great") return 1.1;
  if (g === "Good") return 1.05;
  if (g === "Average") return 1;
  if (g === "Poor") return 0.92;
  return 0.84;
}

export function activeTeams(s: GameSave, promotionId = s.companyId) {
  return (s.tagTeams ?? []).filter((t) => t.active && t.promotionId === promotionId);
}

export function activeStables(s: GameSave, promotionId = s.companyId) {
  return (s.stables ?? []).filter((g) => g.active && g.promotionId === promotionId);
}

export function teamOfPair(s: GameSave, a?: string | null, b?: string | null, promotionId?: string) {
  if (!a || !b || a === b) return null;
  const pid = promotionId ?? s.companyId;
  return (
    (s.tagTeams ?? []).find(
      (t) => t.active && t.promotionId === pid && ((t.a === a && t.b === b) || (t.a === b && t.b === a)),
    ) ?? null
  );
}

export function teamOfWorker(s: GameSave, wrestlerId: string, promotionId = s.companyId) {
  return activeTeams(s, promotionId).find((t) => t.a === wrestlerId || t.b === wrestlerId) ?? null;
}

export function otherOfTeam(team: TagTeam, wrestlerId: string) {
  return team.a === wrestlerId ? team.b : team.a;
}

export function stablesOfWorker(s: GameSave, wrestlerId: string, promotionId = s.companyId) {
  return activeStables(s, promotionId).filter((g) => g.members.some((m) => m.wrestlerId === wrestlerId));
}

export function occupiedStableIds(s: GameSave, exceptId?: string) {
  const ids = new Set<string>();
  for (const g of s.stables ?? []) {
    if (!g.active || g.id === exceptId) continue;
    for (const m of g.members) ids.add(m.wrestlerId);
  }
  return ids;
}

export function sharedStable(s: GameSave, ids: string[], promotionId?: string) {
  const pid = promotionId ?? s.companyId;
  if (ids.length < 2) return null;
  return (
    activeStables(s, pid).find((g) => {
      const set = new Set(g.members.filter((m) => m.role !== "support").map((m) => m.wrestlerId));
      return ids.filter((id) => set.has(id)).length >= 2;
    }) ?? null
  );
}

export function sideLabel(s: GameSave, a?: Wrestler | null, b?: Wrestler | null) {
  if (!a && !b) return "???";
  if (!b) return a!.ringName;
  if (!a) return b.ringName;
  const team = teamOfPair(s, a.id, b.id);
  if (team) return team.name;
  return `${a.ringName} & ${b.ringName}`;
}

export function namedMatch(s: GameSave, people: Wrestler[], division: string) {
  if (!people.length) return "Unnamed match";
  if (division === "tag" || division === "womens-tag" || people.length >= 4) {
    const left = sideLabel(s, people[0], people[1]);
    const right = sideLabel(s, people[2], people[3]);
    if (people[2] || people[3]) return `${left} vs ${right}`;
    return `${left} vs ???`;
  }
  if (people.length >= 3) {
    const g = sharedStable(
      s,
      people.map((w) => w.id),
    );
    if (g) return `${g.name} in a scramble`;
    return people.map((w) => w.ringName).join(" vs ");
  }
  if (people.length >= 2) return `${people[0]!.ringName} vs ${people[1]!.ringName}`;
  return `${people[0]!.ringName} vs ???`;
}

function complementary(a: Wrestler, b: Wrestler) {
  const pair = `${a.style}|${b.style}`;
  return (
    pair === "technician|highflyer" ||
    pair === "highflyer|technician" ||
    pair === "powerhouse|brawler" ||
    pair === "brawler|powerhouse" ||
    pair === "powerhouse|highflyer" ||
    pair === "highflyer|powerhouse"
  );
}

export function rollPairChem(s: GameSave, a: Wrestler, b: Wrestler, rng: () => number) {
  let n = 48;
  if (a.style === b.style) n += 6;
  else if (complementary(a, b)) n += 8;
  else n -= 4;
  if (a.alignment === b.alignment) n += 5;
  else if (a.alignment === "tweener" || b.alignment === "tweener") n += 1;
  else n -= 6;
  const bond = bondBetween(s, a.id, b.id);
  if (bond) {
    if (bond.kind === "family") n += 14;
    else if (bond.kind === "best-friend") n += 12;
    else if (bond.kind === "friend") n += 7;
    else if (bond.kind === "respect") n += 4;
    else if (bond.kind === "dating" || bond.kind === "married") n += 8;
    else if (bond.kind === "rival") n -= 12;
    else if (bond.kind === "hatred") n -= 20;
  }
  n += irand(rng, -8, 8);
  return clamp(n, 10, 92);
}

function specialistReady(team: TagTeam) {
  return team.chemistry >= 82 && team.experience >= 40;
}

export function formTeam(s: GameSave, draft: TagDraft, rng: () => number) {
  if (!s.tagTeams) s.tagTeams = [];
  const a = s.wrestlers[draft.a];
  const b = s.wrestlers[draft.b];
  const promo = s.promotions[s.companyId];
  if (!a || !b || !promo || a.id === b.id) return null;
  if (a.dead || b.dead) return null;
  if (teamOfWorker(s, a.id) || teamOfWorker(s, b.id)) return null;
  const name = draft.name.trim() || `${a.ringName} & ${b.ringName}`;
  const team: TagTeam = {
    id: uid("tag", rng),
    name,
    promotionId: promo.id,
    a: a.id,
    b: b.id,
    kind: draft.kind,
    finisher: draft.finisher.trim() || pick(rng, TAG_FINISH_OPTIONS),
    experience: irand(rng, 4, 14),
    chemistry: rollPairChem(s, a, b, rng),
    specialist: false,
    active: true,
    formedWeek: s.week,
    formedYear: s.year,
  };
  team.specialist = specialistReady(team);
  s.tagTeams.unshift(team);
  a.tagPartnerId = b.id;
  b.tagPartnerId = a.id;
  return team;
}

export function patchTeam(s: GameSave, id: string, patch: Partial<Pick<TagTeam, "name" | "finisher" | "kind">>) {
  const team = (s.tagTeams ?? []).find((t) => t.id === id);
  if (!team || !team.active) return false;
  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (name) team.name = name;
  }
  if (patch.finisher !== undefined) {
    const fin = patch.finisher.trim();
    if (fin) team.finisher = fin;
  }
  if (patch.kind) team.kind = patch.kind;
  return true;
}

export function splitTeam(s: GameSave, id: string, rng: () => number, note?: string) {
  const team = (s.tagTeams ?? []).find((t) => t.id === id);
  if (!team || !team.active) return false;
  team.active = false;
  const a = s.wrestlers[team.a];
  const b = s.wrestlers[team.b];
  if (a && a.tagPartnerId === team.b) a.tagPartnerId = null;
  if (b && b.tagPartnerId === team.a) b.tagPartnerId = null;
  if (team.promotionId === s.companyId) {
    s.news.unshift({
      id: uid("tag", rng),
      week: s.week,
      year: s.year,
      headline: `${team.name} split`,
      body: note ?? `The office split ${team.name}. ${a?.ringName ?? "One"} and ${b?.ringName ?? "the other"} are singles again.`,
      kind: "business",
      source: "Creative",
      desk: "business",
    });
  }
  return true;
}

export function formStable(s: GameSave, draft: StableDraft, rng: () => number) {
  if (!s.stables) s.stables = [];
  const promo = s.promotions[s.companyId];
  if (!promo) return null;
  const taken = occupiedStableIds(s);
  const members = draft.members.filter(
    (m) => s.wrestlers[m.wrestlerId] && !s.wrestlers[m.wrestlerId]!.dead && !taken.has(m.wrestlerId),
  );
  if (members.length < 2) return null;
  const seen = new Set<string>();
  const unique: StableMember[] = [];
  for (const m of members) {
    if (seen.has(m.wrestlerId)) continue;
    seen.add(m.wrestlerId);
    unique.push(m);
  }
  if (unique.length < 2) return null;
  let equal = draft.equal || draft.kind === "brotherhood" || draft.kind === "alliance";
  if (draft.kind === "cult" || draft.kind === "faction") equal = false;
  if (equal) {
    for (const m of unique) {
      if (m.role === "leader" || m.role === "deputy" || m.role === "heir") m.role = "member";
    }
  } else if (!unique.some((m) => m.role === "leader")) {
    unique[0]!.role = "leader";
  }
  const g: Stable = {
    id: uid("stb", rng),
    name: draft.name.trim() || "Unnamed group",
    promotionId: promo.id,
    kind: draft.kind,
    equal,
    members: unique,
    chemistry: clamp(42 + unique.length * 2 + irand(rng, -8, 12), 18, 78),
    active: true,
    formedWeek: s.week,
    formedYear: s.year,
    managerId: draft.managerId ?? null,
  };
  s.stables.unshift(g);
  return g;
}

export function patchStable(
  s: GameSave,
  id: string,
  patch: Partial<Pick<Stable, "name" | "kind" | "equal" | "members" | "managerId">>,
) {
  const g = (s.stables ?? []).find((x) => x.id === id);
  if (!g || !g.active) return false;
  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (name) g.name = name;
  }
  if (patch.kind) g.kind = patch.kind;
  if (patch.equal !== undefined) g.equal = patch.equal;
  if (patch.members) {
    const seen = new Set<string>();
    const taken = occupiedStableIds(s, g.id);
    g.members = patch.members.filter((m) => {
      if (seen.has(m.wrestlerId) || taken.has(m.wrestlerId)) return false;
      seen.add(m.wrestlerId);
      return Boolean(s.wrestlers[m.wrestlerId]);
    });
  }
  if (patch.managerId !== undefined) g.managerId = patch.managerId;
  if (g.equal) {
    for (const m of g.members) {
      if (m.role === "leader" || m.role === "deputy" || m.role === "heir") m.role = "member";
    }
  } else if (!g.members.some((m) => m.role === "leader") && g.members[0]) {
    g.members[0].role = "leader";
  }
  return true;
}

export function dropStable(s: GameSave, id: string, rng: () => number) {
  const g = (s.stables ?? []).find((x) => x.id === id);
  if (!g || !g.active) return false;
  g.active = false;
  if (g.promotionId === s.companyId) {
    s.news.unshift({
      id: uid("stb", rng),
      week: s.week,
      year: s.year,
      headline: `${g.name} disbanded`,
      body: `The office ended ${g.name}. They are off the card.`,
      kind: "business",
      source: "Creative",
      desk: "business",
    });
  }
  return true;
}

const ROLE_WEIGHT: Record<StableRole, number> = {
  leader: 1.45,
  deputy: 1.1,
  heir: 1.05,
  member: 1,
  muscle: 0.85,
  lackey: 0.45,
  fodder: 0.3,
  support: 0.2,
};

export function stableStrength(s: GameSave, g: Stable) {
  if (g.kind === "alliance") return 0;
  const live = g.members
    .map((m) => ({ m, w: s.wrestlers[m.wrestlerId] }))
    .filter((row): row is { m: StableMember; w: Wrestler } => Boolean(row.w) && !row.w.dead);
  if (!live.length) return 0;
  const counts = (roles: StableRole[]) => live.filter((row) => roles.includes(row.m.role));
  const scoreOf = (row: { m: StableMember; w: Wrestler }, wgt: number) =>
    (row.w.popularity * 0.55 + row.w.momentum * 0.2 + row.w.stats.charisma * 0.25) * wgt;

  if (g.kind === "cult") {
    const leads = counts(["leader"]);
    if (!leads.length) return 18;
    const n = leads.reduce((sum, row) => sum + scoreOf(row, 1), 0) / leads.length;
    return clamp(Math.round(n * 0.92 + g.chemistry * 0.12), 8, 99);
  }

  const skip = g.kind === "faction" ? (["lackey", "fodder", "support"] as StableRole[]) : (["support"] as StableRole[]);
  const pool = live.filter((row) => !skip.includes(row.m.role));
  const used = pool.length ? pool : live;
  let total = 0;
  let weight = 0;
  for (const row of used) {
    let wgt = ROLE_WEIGHT[row.m.role];
    if (g.kind === "faction" && row.m.role === "leader") wgt = 1.7;
    if (g.kind === "brotherhood") wgt = row.m.role === "lackey" || row.m.role === "fodder" ? 0.5 : 1;
    total += scoreOf(row, wgt);
    weight += wgt;
  }
  const n = weight ? total / weight : 0;
  return clamp(Math.round(n * 0.88 + g.chemistry * 0.18), 8, 99);
}

export function setManager(s: GameSave, wrestlerId: string, staffId: string | null) {
  const w = s.wrestlers[wrestlerId];
  if (!w) return false;
  if (staffId) {
    const st = s.staff[staffId];
    if (!st || (!st.roles.includes("manager") && !st.roles.includes("valet"))) return false;
  }
  w.managerId = staffId;
  return true;
}

export function managerOf(s: GameSave, wrestlerId: string) {
  const w = s.wrestlers[wrestlerId];
  if (!w?.managerId) return null;
  return s.staff[w.managerId] ?? null;
}

function syncPartners(s: GameSave, team: TagTeam) {
  const a = s.wrestlers[team.a];
  const b = s.wrestlers[team.b];
  if (a) a.tagPartnerId = team.active ? team.b : a.tagPartnerId === team.b ? null : a.tagPartnerId;
  if (b) b.tagPartnerId = team.active ? team.a : b.tagPartnerId === team.a ? null : b.tagPartnerId;
}

export function pruneUnits(s: GameSave, rng: () => number) {
  for (const team of s.tagTeams ?? []) {
    if (!team.active) continue;
    const a = s.wrestlers[team.a];
    const b = s.wrestlers[team.b];
    if (!a || !b || a.dead || b.dead) {
      splitTeam(s, team.id, rng, "A member is no longer available.");
      continue;
    }
    const same = a.contract.promotionId === team.promotionId && b.contract.promotionId === team.promotionId;
    if (!same) splitTeam(s, team.id, rng, "They are not under the same contract. The team is split.");
  }
  for (const g of s.stables ?? []) {
    if (!g.active) continue;
    g.members = g.members.filter((m) => {
      const w = s.wrestlers[m.wrestlerId];
      return Boolean(w) && !w!.dead && w!.contract.promotionId === g.promotionId;
    });
    if (g.members.length < 2) {
      dropStable(s, g.id, rng);
    }
  }
}

function tickOneTeam(s: GameSave, team: TagTeam, rating: number, won: boolean, rng: () => number) {
  const before = team.specialist;
  team.experience = clamp(team.experience + (rating >= 62 ? 4 : rating >= 48 ? 3 : 2), 0, 99);
  let delta = 0;
  if (rating >= 70) delta += 3;
  else if (rating >= 55) delta += 2;
  else if (rating >= 42) delta += 1;
  else if (rating < 32) delta -= 2;
  if (won) delta += 1;
  const a = s.wrestlers[team.a];
  const b = s.wrestlers[team.b];
  if (a && b) {
    const bond = bondBetween(s, a.id, b.id);
    if (bond?.kind === "hatred") delta -= 2;
    if (bond?.kind === "family" || bond?.kind === "best-friend") delta += 1;
  }
  team.chemistry = clamp(team.chemistry + delta + (chance(rng, 0.12) ? irand(rng, -1, 1) : 0), 8, 99);
  team.specialist = specialistReady(team);
  if (team.specialist && !before && team.promotionId === s.companyId) {
    s.news.unshift({
      id: uid("tag", rng),
      week: s.week,
      year: s.year,
      headline: `${team.name} are a tag team specialist`,
      body: `Fans know ${team.name} as a team. Excellent chemistry after ${team.experience} matches.`,
      kind: "business",
      source: "The Circuit",
      desk: "results",
    });
  }
}

function tickStableChem(g: Stable, rating: number, angle: boolean) {
  let delta = 0;
  if (rating >= 68) delta += 2;
  else if (rating >= 52) delta += 1;
  else if (rating < 32) delta -= 2;
  if (angle && rating >= 58) delta += 1;
  g.chemistry = clamp(g.chemistry + delta, 8, 96);
}

export function tickTeamsFromShow(s: GameSave, segs: Segment[], ratings: Record<string, number>, rng: () => number) {
  if (!s.tagTeams) s.tagTeams = [];
  if (!s.stables) s.stables = [];
  for (const seg of segs) {
    const rating = ratings[seg.id] ?? 40;
    const ids = seg.workerIds.filter(Boolean);
    if (seg.kind === "match" && (seg.division === "tag" || seg.division === "womens-tag" || ids.length >= 4)) {
      const sides: Array<[string, string]> = [];
      if (ids[0] && ids[1]) sides.push([ids[0], ids[1]]);
      if (ids[2] && ids[3]) sides.push([ids[2], ids[3]]);
      for (const [a, b] of sides) {
        const team = teamOfPair(s, a, b, s.promotions[s.wrestlers[a!]?.contract.promotionId ?? ""]?.id ?? s.companyId) ?? teamOfPair(s, a, b);
        if (!team) continue;
        const won = Boolean(seg.winnerId && (seg.winnerId === a || seg.winnerId === b));
        tickOneTeam(s, team, rating, won, rng);
      }
    }
    const g = sharedStable(s, ids);
    if (g) tickStableChem(g, rating, seg.kind === "angle");
  }
  pruneUnits(s, rng);
}

export function sideBoost(s: GameSave, a?: Wrestler, b?: Wrestler) {
  if (!a || !b) return { mult: 1, team: null as TagTeam | null, notes: [] as { text: string; tone: "good" | "bad" | "neutral" }[] };
  const team = teamOfPair(s, a.id, b.id);
  const notes: { text: string; tone: "good" | "bad" | "neutral" }[] = [];
  if (!team) {
    return { mult: 1, team: null, notes };
  }
  let mult = chemMult(team.chemistry);
  if (team.experience >= 40 && team.chemistry < 40) mult = Math.max(mult, 0.97);
  if (team.specialist) {
    mult *= 1.14;
    notes.push({
      text: `${team.name} are a tag team specialist. Chemistry bonus applies.`,
      tone: "good",
    });
  } else {
    const g = chemGrade(team.chemistry);
    if (g === "Excellent" || g === "Great") {
      notes.push({ text: `${team.name} have ${g.toLowerCase()} chemistry.`, tone: "good" });
    } else if (g === "Poor" || g === "Awful") {
      notes.push({
        text: `${team.name} have ${g.toLowerCase()} chemistry. They do not work as a team.`,
        tone: "bad",
      });
    }
  }
  return { mult, team, notes };
}

export function tagMatchBoost(s: GameSave, people: Wrestler[]) {
  const notes: { text: string; tone: "good" | "bad" | "neutral" }[] = [];
  let mult = 1;
  if (people.length >= 4) {
    const left = sideBoost(s, people[0], people[1]);
    const right = sideBoost(s, people[2], people[3]);
    mult = (left.mult + right.mult) / 2;
    notes.push(...left.notes, ...right.notes);
  } else if (people.length === 3) {
    const g = sharedStable(
      s,
      people.map((w) => w.id),
    );
    if (g) {
      mult = 1 + (g.chemistry - 50) / 280;
      notes.push({ text: `${g.name} worked as a set.`, tone: g.chemistry >= 55 ? "good" : "neutral" });
    }
  } else if (people.length === 2) {
    const team = teamOfPair(s, people[0]!.id, people[1]!.id);
    if (team && team.kind === "permanent") {
      notes.push({
        text: `${team.name} are a permanent unit. Singles booking will not get the same result.`,
        tone: "neutral",
      });
    }
  }
  const g = sharedStable(
    s,
    people.map((w) => w.id),
  );
  if (g && people.length >= 2) {
    const extra = 1 + (g.chemistry - 50) / 360;
    mult *= extra;
    if (g.chemistry >= 70) {
      notes.push({ text: `${g.name} chemistry helped the segment.`, tone: "good" });
    } else if (g.chemistry < 35) {
      notes.push({ text: `${g.name} chemistry is poor.`, tone: "bad" });
    }
  }
  return { mult: clamp(mult, 0.78, 1.38), notes };
}

export function managerBoost(s: GameSave, people: Wrestler[], angle: boolean) {
  const notes: { text: string; tone: "good" | "bad" | "neutral" }[] = [];
  let delta = 0;
  const seen = new Set<string>();
  for (const w of people) {
    const st = managerOf(s, w.id);
    if (st && !seen.has(st.id)) {
      seen.add(st.id);
      const quiet = w.stats.charisma < 48;
      delta += angle ? (quiet ? 6 : 2) : 2;
      notes.push({
        text: angle
          ? quiet
            ? `${st.name} handled the promo. ${w.ringName} is weak on the mic.`
            : `${st.name} managed ${w.ringName} to the ring.`
          : `${st.name} at ringside added heat.`,
        tone: "good",
      });
    }
    for (const g of stablesOfWorker(s, w.id)) {
      if (g.managerId && s.staff[g.managerId] && !seen.has(g.managerId)) {
        seen.add(g.managerId);
        const name = s.staff[g.managerId]!.name;
        delta += 2;
        notes.push({
          text: `${name} managed ${g.name}. The crowd reacted.`,
          tone: "good",
        });
      }
    }
  }
  return { delta, notes };
}

export function preferredTeamPair(s: GameSave, pool: Wrestler[], promotionId: string) {
  const available = new Set(pool.map((w) => w.id));
  const ranked = activeTeams(s, promotionId)
    .filter((t) => available.has(t.a) && available.has(t.b))
    .sort((a, b) => {
      const rank = (t: TagTeam) =>
        (t.kind === "permanent" ? 30 : t.kind === "unit" ? 18 : 4) + t.chemistry / 5 + (t.specialist ? 20 : 0);
      return rank(b) - rank(a);
    });
  const hit = ranked[0];
  if (!hit) return null;
  const a = pool.find((w) => w.id === hit.a);
  const b = pool.find((w) => w.id === hit.b);
  if (!a || !b) return null;
  return [a, b] as [Wrestler, Wrestler];
}

const TEAM_SEEDS: Array<{ a: string; b: string; name: string; finisher: string; kind: TagKind; exp?: number }> = [
  { a: "lila-lang", b: "annie-voss", name: "The Fairgrounds", finisher: "Corn Belt Crash", kind: "unit", exp: 28 },
  { a: "rio-vane", b: "hammer-nash", name: "Dust & Iron", finisher: "Desert Hammer", kind: "unit", exp: 18 },
  { a: "sable-quinn", b: "nia-cross", name: "West Coast Trouble", finisher: "Black Ice Cross", kind: "individuals", exp: 12 },
  { a: "ivy-sane", b: "thea-quinn", name: "Quiet Hour", finisher: "The Appointment", kind: "permanent", exp: 44 },
  { a: "yelena-volk", b: "irina-volk", name: "The Volkovs", finisher: "Volkova Crush", kind: "permanent", exp: 52 },
  { a: "nova-finch", b: "celeste-ash", name: "Primetime", finisher: "Ash & Finch", kind: "unit", exp: 36 },
  { a: "millie-shaw", b: "fen-ortiz", name: "Switchblade County", finisher: "Fen Cut / Shaw Stop", kind: "unit", exp: 14 },
  { a: "calvin-lang", b: "billy-evers", name: "Territory Kids", finisher: "Fairground Crash", kind: "unit", exp: 10 },
  { a: "jaguar-oro", b: "rayo-verde", name: "Oro y Rayo", finisher: "Sol Doble", kind: "permanent", exp: 22 },
  { a: "flor-negra", b: "luna-roja", name: "Noche y Luna", finisher: "Eclipse", kind: "unit", exp: 16 },
  { a: "yuki-hara", b: "hana-sato", name: "Junior Hour", finisher: "Gatame Stereo", kind: "permanent", exp: 20 },
  { a: "vanessa-gold", b: "kiki-lane", name: "Gold Lane", finisher: "Lights Out Press", kind: "unit", exp: 12 },
  { a: "atlas-kane", b: "hugo-brandt", name: "The Machine", finisher: "Earth & Iron", kind: "unit", exp: 24 },
  { a: "seraphine-quinn", b: "isabella-march", name: "World Feed", finisher: "Unblinking", kind: "unit", exp: 18 },
  { a: "holly-evers", b: "cassie-fair", name: "Hometown", finisher: "Fair Catch", kind: "individuals", exp: 8 },
  { a: "chuck-sturgess", b: "kasey-sturgess", name: "Deep Connections", finisher: "Forbidden Fruit", kind: "permanent", exp: 28 },
  { a: "allan-boughes", b: "bill-elwood", name: "Blue Mountain Wrestling", finisher: "The Elbow And The Knee", kind: "permanent", exp: 36 },
  { a: "sam-axe", b: "james-flemmi", name: "Boston Brawl", finisher: "Fenway Crash", kind: "unit", exp: 18 },
  { a: "joseph-star", b: "li-rock", name: "Hidden Stars", finisher: "Hidden Lotus", kind: "unit", exp: 10 },
];

const STABLE_SEEDS: Array<{
  name: string;
  kind: StableKind;
  equal: boolean;
  promo: string;
  members: Array<[string, StableRole]>;
}> = [
  {
    name: "Lang Company",
    kind: "faction",
    equal: false,
    promo: "hwa",
    members: [
      ["lila-lang", "leader"],
      ["annie-voss", "member"],
    ],
  },
  {
    name: "The Volkovs",
    kind: "brotherhood",
    equal: true,
    promo: "wwa",
    members: [
      ["yelena-volk", "member"],
      ["irina-volk", "member"],
    ],
  },
  {
    name: "National Television",
    kind: "faction",
    equal: false,
    promo: "aaw",
    members: [
      ["celeste-ash", "leader"],
      ["nova-finch", "member"],
    ],
  },
  {
    name: "The Quiet Hour",
    kind: "cult",
    equal: false,
    promo: "nexus",
    members: [
      ["ivy-sane", "leader"],
      ["thea-quinn", "deputy"],
    ],
  },
  {
    name: "Blue Mountain Wrestling School",
    kind: "faction",
    equal: false,
    promo: "jsw",
    members: [
      ["bill-elwood", "leader"],
      ["allan-boughes", "deputy"],
      ["ryan-majors", "member"],
    ],
  },
  {
    name: "Trigger Men",
    kind: "brotherhood",
    equal: false,
    promo: "jsw",
    members: [
      ["trigger-jackson", "leader"],
      ["tj-jackson", "heir"],
    ],
  },
];

export function seedTeams(s: GameSave, rng: () => number) {
  if (!s.tagTeams) s.tagTeams = [];
  if (!s.stables) s.stables = [];

  const used = new Set<string>();
  for (const t of s.tagTeams) {
    used.add(t.a);
    used.add(t.b);
  }
  const haveTeam = new Set(s.tagTeams.map((t) => t.name));
  for (const seed of TEAM_SEEDS) {
    if (haveTeam.has(seed.name)) continue;
    const a = s.wrestlers[seed.a];
    const b = s.wrestlers[seed.b];
    if (!a || !b || a.dead || b.dead) continue;
    if (a.contract.promotionId !== b.contract.promotionId) continue;
    const team: TagTeam = {
      id: uid("tag", rng),
      name: seed.name,
      promotionId: a.contract.promotionId,
      a: a.id,
      b: b.id,
      kind: seed.kind,
      finisher: seed.finisher,
      experience: seed.exp ?? 16,
      chemistry: rollPairChem(s, a, b, rng),
      specialist: false,
      active: true,
      formedWeek: 1,
      formedYear: Math.max(2018, s.year - irand(rng, 1, 4)),
    };
    if (seed.name === "The Volkovs") team.chemistry = clamp(team.chemistry + 18, 70, 94);
    if (seed.name === "Quiet Hour") team.chemistry = clamp(team.chemistry + 10, 60, 90);
    if (seed.name === "Deep Connections") team.chemistry = clamp(team.chemistry + 12, 58, 88);
    if (seed.name === "Blue Mountain Wrestling") team.chemistry = clamp(team.chemistry + 14, 64, 90);
    team.specialist = specialistReady(team);
    s.tagTeams.push(team);
    a.tagPartnerId = b.id;
    b.tagPartnerId = a.id;
    used.add(a.id);
    used.add(b.id);
  }

  for (const [id, other] of Object.entries(TAG_PAIRS)) {
    if (id > other) continue;
    if (used.has(id) || used.has(other)) continue;
    const a = s.wrestlers[id];
    const b = s.wrestlers[other];
    if (!a || !b) continue;
    if (a.contract.promotionId !== b.contract.promotionId) continue;
    a.tagPartnerId = b.id;
    b.tagPartnerId = a.id;
  }

  const haveStable = new Set(s.stables.map((g) => g.name));
  for (const seed of STABLE_SEEDS) {
    if (haveStable.has(seed.name)) continue;
    const members: StableMember[] = [];
    for (const [id, role] of seed.members) {
      const w = s.wrestlers[id];
      if (!w || w.dead) continue;
      if (w.contract.promotionId !== seed.promo) continue;
      members.push({ wrestlerId: id, role });
    }
    if (members.length < 2) continue;
    s.stables.push({
      id: uid("stb", rng),
      name: seed.name,
      promotionId: seed.promo,
      kind: seed.kind,
      equal: seed.equal,
      members,
      chemistry: irand(rng, 48, 72),
      active: true,
      formedWeek: 1,
      formedYear: s.year - irand(rng, 0, 3),
      managerId: null,
    });
  }

  const walkWith: Record<string, string> = {
    "Lang Company": "hwa",
    "The Quiet Hour": "nexus",
    "National Television": "aaw",
    "Trigger Men": "jsw",
    "Blue Mountain Wrestling School": "jsw",
  };
  for (const g of s.stables) {
    if (g.managerId) continue;
    const promoId = walkWith[g.name];
    if (!promoId) continue;
    const mgr = Object.values(s.staff ?? {}).find(
      (p) => p.promotionId === promoId && (p.roles.includes("manager") || p.roles.includes("valet")),
    );
    if (mgr) g.managerId = mgr.id;
  }

  const hwa = s.promotions.hwa;
  if (hwa && !s.stables.some((g) => g.name === "The Armory")) {
    const lucky = s.wrestlers["lucky-stiles"];
    const heels = hwa.rosterIds
      .map((id) => s.wrestlers[id])
      .filter((w): w is Wrestler => Boolean(w) && !w.dead && w.alignment === "heel" && w.id !== lucky?.id)
      .sort((a, b) => b.popularity - a.popularity);
    if (lucky && lucky.contract.promotionId === "hwa" && heels[0]) {
      const muscle = heels.find((w) => w.style === "powerhouse" || w.style === "brawler") ?? heels[0]!;
      const lackey = heels.find((w) => w.id !== muscle.id) ?? null;
      const members: StableMember[] = [
        { wrestlerId: lucky.id, role: "leader" },
        { wrestlerId: muscle.id, role: "muscle" },
      ];
      if (lackey) members.push({ wrestlerId: lackey.id, role: "lackey" });
      s.stables.push({
        id: uid("stb", rng),
        name: "The Armory",
        promotionId: "hwa",
        kind: "faction",
        equal: false,
        members,
        chemistry: irand(rng, 44, 64),
        active: true,
        formedWeek: 1,
        formedYear: s.year - 1,
        managerId: null,
      });
    }
  }
  syncTitlePartners(s);
}

export function syncTitlePartners(s: GameSave) {
  for (const t of Object.values(s.titles ?? {})) {
    if (t.division !== "tag" && t.division !== "womens-tag") continue;
    if (!t.holderId) {
      t.partnerId = null;
      continue;
    }
    if (t.partnerId && t.partnerId !== t.holderId && s.wrestlers[t.partnerId] && !s.wrestlers[t.partnerId]?.dead) continue;
    const own = teamOfWorker(s, t.holderId, t.promotionId);
    if (own) {
      t.partnerId = otherOfTeam(own, t.holderId);
      continue;
    }
    const women = t.division === "womens-tag";
    const promo = s.promotions[t.promotionId];
    const ranked = activeTeams(s, t.promotionId)
      .filter((team) => {
        const a = s.wrestlers[team.a];
        const b = s.wrestlers[team.b];
        if (!a || !b || a.dead || b.dead) return false;
        if (promo?.intergender) return true;
        if (women) return a.gender === "woman" && b.gender === "woman";
        return a.gender === "man" && b.gender === "man";
      })
      .sort((a, b) => {
        const rank = (team: TagTeam) =>
          (team.kind === "permanent" ? 30 : team.kind === "unit" ? 18 : 4) + team.chemistry / 5 + (team.specialist ? 20 : 0);
        return rank(b) - rank(a);
      });
    const best = ranked[0];
    if (best) {
      t.holderId = best.a;
      t.partnerId = best.b;
      continue;
    }
    const holder = s.wrestlers[t.holderId];
    const mate = (promo?.rosterIds ?? [])
      .map((id) => s.wrestlers[id])
      .filter((w): w is Wrestler => Boolean(w) && !w.dead && !w.celebrity && w.id !== t.holderId)
      .filter((w) => !promo || promo.intergender || w.gender === holder?.gender)
      .filter((w) => !teamOfWorker(s, w.id, t.promotionId))
      .sort((a, b) => Math.abs(a.popularity - (holder?.popularity ?? 0)) - Math.abs(b.popularity - (holder?.popularity ?? 0)))[0];
    t.partnerId = mate?.id ?? null;
  }
}

export function hydrateTeams(s: GameSave, rng: () => number) {
  if (!Array.isArray(s.tagTeams)) s.tagTeams = [];
  if (!Array.isArray(s.stables)) s.stables = [];
  if (s.wrestlers) seedTeams(s, rng);
  for (const w of Object.values(s.wrestlers ?? {})) {
    if (w.managerId === undefined) w.managerId = null;
  }
  for (const t of s.tagTeams) {
    if (t.active) syncPartners(s, t);
  }
  syncTitlePartners(s);
}
