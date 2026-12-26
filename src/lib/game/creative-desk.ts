import { clamp, chance, pick, uid } from "./rng";
import { alreadyOpposed, autoName, feudCap, feudTemp, mixedPeople, nameSides, openFeudsOf, startFeud } from "./feuds";
import { pushMail } from "./mail";
import { staffOf, staffWithRole } from "./staff";
import type {
  AgentPlan,
  DeskPitch,
  Feud,
  FeudBeat,
  FeudDirection,
  FeudDraft,
  FeudSide,
  GameSave,
  MatchAim,
  MatchSpotKind,
  Segment,
  Staffer,
  Wrestler,
} from "./types";
import { followedSpots, spotsForBeat } from "./match-spots";
import { beatToAngleAim } from "./promo";

export const BEAT_LABEL: Record<FeudBeat, string> = {
  "put-over-a": "Put A over",
  "put-over-b": "Put B over",
  "keep-strong": "Keep both strong",
  "heat-a": "Heat on A",
  "heat-b": "Heat on B",
  "blow-off": "Blow it off",
  hold: "Hold",
};

export function playerStaffer(s: GameSave): Staffer | undefined {
  return staffOf(s, s.companyId).find((p) => isPlayerStaff(s, p));
}

export function isPlayerStaff(s: GameSave, p: Staffer) {
  if (p.promotionId !== s.companyId) return false;
  if (s.role === "owner") return p.roles.includes("owner") && p.name === s.playerName;
  return p.roles.includes("head-booker") && p.name === s.playerName;
}

export function headBookerOf(s: GameSave, promoId = s.companyId) {
  return staffWithRole(s, promoId, "head-booker");
}

export function assistantBookerOf(s: GameSave, promoId = s.companyId) {
  return staffWithRole(s, promoId, "assistant-booker");
}

export function defaultProducer(s: GameSave, promoId = s.companyId) {
  return staffWithRole(s, promoId, "senior-road-agent") ?? staffWithRole(s, promoId, "road-agent") ?? null;
}

export function coBookerAllowed(s: GameSave, promoId = s.companyId) {
  const promo = s.promotions[promoId];
  if (!promo) return false;
  if (typeof promo.allowCoBooker === "boolean") return promo.allowCoBooker;
  return promo.size === "regional" || promo.size === "national" || promo.size === "global";
}

export function deskPeople(s: GameSave, promoId = s.companyId) {
  return staffOf(s, promoId).filter(
    (p) =>
      p.roles.includes("head-booker") ||
      p.roles.includes("assistant-booker") ||
      p.roles.includes("head-writer") ||
      p.roles.includes("writer") ||
      p.roles.includes("senior-road-agent") ||
      p.roles.includes("road-agent"),
  );
}

export function deskScoreOf(p: Staffer) {
  return p.deskScore ?? 50;
}

export function deskRecordLine(p: Staffer) {
  return `Desk ${deskScoreOf(p)} · ${p.deskHot ?? 0} hot · ${p.deskCold ?? 0} cold`;
}

export function bookerCandidates(s: GameSave) {
  return staffOf(s, s.companyId).filter(
    (p) =>
      p.roles.includes("head-booker") ||
      p.roles.includes("assistant-booker") ||
      p.roles.includes("head-writer") ||
      p.roles.includes("writer") ||
      (s.role === "owner" && isPlayerStaff(s, p)),
  );
}

export function producerCandidates(s: GameSave) {
  return staffOf(s, s.companyId).filter(
    (p) => p.roles.includes("senior-road-agent") || p.roles.includes("road-agent"),
  );
}

export function hydrateDesk(s: GameSave) {
  if (!Array.isArray(s.deskPitches)) s.deskPitches = [];
  for (const p of Object.values(s.staff ?? {})) {
    if (p.deskScore == null) p.deskScore = 50;
    if (p.deskHot == null) p.deskHot = 0;
    if (p.deskCold == null) p.deskCold = 0;
  }
  for (const promo of Object.values(s.promotions ?? {})) {
    if (typeof promo.allowCoBooker !== "boolean") {
      promo.allowCoBooker = promo.size === "regional" || promo.size === "national" || promo.size === "global";
    }
  }
  const head = headBookerOf(s);
  const agent = defaultProducer(s);
  for (const f of s.feuds ?? []) {
    if (f.bookerId === undefined) f.bookerId = head?.id ?? null;
    if (f.producerId === undefined) f.producerId = agent?.id ?? null;
    if (f.minor == null) f.minor = false;
    if (f.direction === undefined) f.direction = null;
  }
}

function bumpDesk(p: Staffer | undefined, delta: number) {
  if (!p) return;
  p.deskScore = clamp(deskScoreOf(p) + delta, 8, 99);
}

function sideMajors(feud: Feud, side: FeudSide) {
  return feud.members.filter((m) => m.side === side && m.role === "major").map((m) => m.wrestlerId);
}

export function winnerFromDirection(feud: Feud, s: GameSave): string | null {
  const dir = feud.direction;
  if (!dir) return null;
  if (dir.winnerSide === "split" || dir.winnerSide === null) return null;
  const ids = sideMajors(feud, dir.winnerSide);
  return ids.find((id) => s.wrestlers[id]) ?? null;
}

export function applyDirectionToSegment(seg: Segment, feud: Feud, s: GameSave) {
  const dir = feud.direction;
  if (!dir) return;
  if (seg.kind === "angle") {
    seg.angleAim = beatToAngleAim(dir.beat);
    return;
  }
  seg.matchAim = dir.matchAim;
  seg.agentPlan = [...dir.agentPlan];
  seg.spots = dir.spots ? [...dir.spots] : spotsForBeat(dir.beat);
  const winner = winnerFromDirection(feud, s);
  if (winner && seg.workerIds.includes(winner)) seg.winnerId = winner;
  else if (dir.winnerSide === "split") seg.winnerId = null;
}

export function followedDirection(
  feud: Feud,
  seg: { winnerId: string | null; matchAim?: MatchAim; workerIds: string[]; spots?: MatchSpotKind[] },
) {
  const dir = feud.direction;
  if (!dir) return null;
  const spotsOk = followedSpots(dir.spots, seg.spots);
  let winnerOk: boolean;
  if (dir.winnerSide === "split" || dir.winnerSide === null) {
    winnerOk = !seg.winnerId || dir.beat === "hold" || dir.beat === "keep-strong";
  } else {
    const want = sideMajors(feud, dir.winnerSide);
    winnerOk = Boolean(seg.winnerId && want.includes(seg.winnerId));
  }
  if (spotsOk === false) return false;
  return winnerOk;
}

function pickBeat(feud: Feud, wrestlers: Record<string, Wrestler>, rng: () => number): FeudBeat {
  const names = nameSides(feud, wrestlers);
  const a = feud.members.find((m) => m.side === "a" && m.role === "major");
  const b = feud.members.find((m) => m.side === "b" && m.role === "major");
  const wa = a ? wrestlers[a.wrestlerId] : null;
  const wb = b ? wrestlers[b.wrestlerId] : null;
  const temp = feudTemp(feud.heat);
  const total = feud.winsA + feud.winsB;
  const lopsided = total >= 3 && Math.max(feud.winsA, feud.winsB) / total >= 0.75;

  if (feud.advances >= 6 && (temp === "hot" || temp === "white-hot") && chance(rng, 0.45)) return "blow-off";
  if (feud.freshness < 32 && feud.advances >= 4) return "blow-off";
  if (lopsided) return "keep-strong";
  if (feud.advances < 2) {
    if (wa && wb && wa.alignment === "heel") return "heat-a";
    if (wa && wb && wb.alignment === "heel") return "heat-b";
    return "hold";
  }
  if (temp === "ice" || temp === "cold") return chance(rng, 0.5) ? "heat-a" : "heat-b";
  if (wa && wb && wa.alignment === "face" && wb.alignment !== "face") {
    return chance(rng, 0.65) ? "put-over-a" : "keep-strong";
  }
  if (wa && wb && wb.alignment === "face" && wa.alignment !== "face") {
    return chance(rng, 0.65) ? "put-over-b" : "keep-strong";
  }
  void names;
  return pick(rng, ["put-over-a", "put-over-b", "keep-strong", "hold"]);
}

function beatToDirection(beat: FeudBeat, feud: Feud, s: GameSave, staff: Staffer): FeudDirection {
  const names = nameSides(feud, s.wrestlers);
  let winnerSide: FeudDirection["winnerSide"] = null;
  let matchAim: MatchAim = "story";
  let agentPlan: AgentPlan[] = ["slow-build"];
  let note = "";
  if (beat === "put-over-a") {
    winnerSide = "a";
    agentPlan = ["keep-strong"];
    note = `${names.a} goes over. Don't bury ${names.b}.`;
  } else if (beat === "put-over-b") {
    winnerSide = "b";
    agentPlan = ["keep-strong"];
    note = `${names.b} goes over. ${names.a} stays strong.`;
  } else if (beat === "keep-strong") {
    winnerSide = "split";
    agentPlan = ["keep-strong", "open"];
    note = `Nobody looks small. ${names.a} and ${names.b} both walk out standing.`;
  } else if (beat === "heat-a") {
    winnerSide = "a";
    agentPlan = ["dominate"];
    matchAim = "story";
    note = `Heat on ${names.a}. Make the building hate the finish if they're the heel.`;
  } else if (beat === "heat-b") {
    winnerSide = "b";
    agentPlan = ["dominate"];
    note = `Heat on ${names.b}. The other side sells it.`;
  } else if (beat === "blow-off") {
    winnerSide = feud.winsA >= feud.winsB ? "a" : "b";
    matchAim = "spectacle";
    agentPlan = ["call-in-ring"];
    note = `Blow it off. ${winnerSide === "a" ? names.a : names.b} is the one who should leave with it.`;
  } else {
    winnerSide = null;
    agentPlan = ["slow-build"];
    matchAim = "regular";
    note = `Hold. Don't move the program. Another chapter, not the payoff.`;
  }
  return {
    week: s.week,
    beat,
    note: `${staff.name}: ${note}`,
    matchAim,
    agentPlan,
    winnerSide,
    spots: spotsForBeat(beat),
  };
}

export function writeFeudDirection(s: GameSave, feud: Feud, rng: () => number, staffer?: Staffer | null) {
  const staff = staffer ?? (feud.bookerId ? s.staff[feud.bookerId] : null) ?? headBookerOf(s);
  if (!staff) return null;
  if (isPlayerStaff(s, staff) && !feud.minor) {
    const writer =
      staffWithRole(s, s.companyId, "head-writer") ?? staffWithRole(s, s.companyId, "writer") ?? assistantBookerOf(s);
    if (!writer || isPlayerStaff(s, writer)) return feud.direction ?? null;
    const beat = pickBeat(feud, s.wrestlers, rng);
    feud.direction = beatToDirection(beat, feud, s, writer);
    return feud.direction;
  }
  const beat = pickBeat(feud, s.wrestlers, rng);
  feud.direction = beatToDirection(beat, feud, s, staff);
  return feud.direction;
}

function openDesk(s: GameSave) {
  return (s.deskPitches ?? []).filter((p) => p.status === "open");
}

export function openDeskPitches(s: GameSave) {
  return openDesk(s).filter((p) => s.staff[p.staffId]);
}

function storyDraft(s: GameSave, rng: () => number, minor: boolean): FeudDraft | null {
  const promo = s.promotions[s.companyId];
  if (!promo) return null;
  if (openFeudsOf(s).length >= feudCap(promo.size)) return null;
  const roster = promo.rosterIds.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
  const pool = roster
    .filter((w) => w.injuredWeeks <= 0)
    .sort((a, b) => (minor ? a.popularity - b.popularity : b.popularity - a.popularity));
  const mixedOk = Boolean(promo.intergender);
  const faces = pool.filter((w) => w.alignment === "face");
  const heels = pool.filter((w) => w.alignment !== "face");
  const a = faces.find((w) =>
    heels.some((h) => (mixedOk || h.gender === w.gender) && !alreadyOpposed(s, promo.id, w.id, h.id)),
  );
  const b = a
    ? heels.find((h) => (mixedOk || h.gender === a.gender) && !alreadyOpposed(s, promo.id, a.id, h.id))
    : null;
  if (!a || !b) return null;
  const mixed = a.gender !== b.gender;
  const womens = a.gender === "woman" && b.gender === "woman";
  return {
    name: autoName([a], [b]),
    shape: mixed ? "mixed" : womens ? "womens" : "singles",
    sideA: [a.id],
    sideB: [b.id],
    titleId: null,
  };
}

function pitchStory(s: GameSave, staff: Staffer, rng: () => number, minor: boolean) {
  if (openDesk(s).length >= 4) return;
  const draft = storyDraft(s, rng, minor);
  if (!draft) return;
  const a = s.wrestlers[draft.sideA[0]!];
  const b = s.wrestlers[draft.sideB[0]!];
  if (!a || !b) return;
  const pitch: DeskPitch = {
    id: uid("desk", rng),
    staffId: staff.id,
    kind: "storyline",
    title: minor ? `Undercard: ${draft.name}` : draft.name,
    body: minor
      ? `${staff.name} wants a smaller program. ${a.ringName} vs ${b.ringName}. You can let them have it.`
      : `${staff.name} wants ${a.ringName} vs ${b.ringName} as a program. ${a.alignment} against ${b.alignment}.`,
    draft,
    week: s.week,
    status: "open",
    minor,
  };
  s.deskPitches.unshift(pitch);
  s.deskPitches = s.deskPitches.slice(0, 16);
  pushMail(s, rng, {
    from: staff.name,
    title: pitch.title,
    body: pitch.body,
    preview: pitch.body,
    kind: "request",
    tone: "neutral",
    pitchId: pitch.id,
  });
}

export function spawnDeskWeek(s: GameSave, rng: () => number) {
  hydrateDesk(s);
  const promo = s.promotions[s.companyId];
  if (!promo) return;
  const head = headBookerOf(s);
  const assistant = assistantBookerOf(s);
  const writer = staffWithRole(s, promo.id, "head-writer") ?? staffWithRole(s, promo.id, "writer");
  const you = playerStaffer(s);
  const allowCo = coBookerAllowed(s);

  for (const feud of openFeudsOf(s)) {
    if (feud.direction && feud.direction.week === s.week) continue;
    const owner = feud.bookerId ? s.staff[feud.bookerId] : head;
    if (!owner) continue;
    const npcOwns = !isPlayerStaff(s, owner);
    const writerInsight = Boolean(you && feud.bookerId === you.id && writer && !isPlayerStaff(s, writer));
    if (npcOwns || writerInsight || (feud.minor && assistant && !isPlayerStaff(s, assistant))) {
      writeFeudDirection(s, feud, rng, npcOwns ? owner : feud.minor ? assistant : writer);
    }
  }

  const npcBooker = head && you && head.id !== you.id ? head : head && s.role === "owner" && !isPlayerStaff(s, head) ? head : null;
  if (npcBooker && (s.week <= 1 || chance(rng, 0.55))) pitchStory(s, npcBooker, rng, false);
  if (allowCo && assistant && !isPlayerStaff(s, assistant) && (s.week <= 1 || chance(rng, 0.4))) {
    pitchStory(s, assistant, rng, true);
  }
  if (writer && !isPlayerStaff(s, writer) && s.role === "booker" && (s.week <= 1 || chance(rng, 0.35))) {
    const feud = pick(rng, openFeudsOf(s).filter((f) => !f.minor));
    if (feud) {
      const dir = writeFeudDirection(s, feud, rng, writer);
      if (dir && openDesk(s).length < 4) {
        s.deskPitches.unshift({
          id: uid("desk", rng),
          staffId: writer.id,
          kind: "direction",
          feudId: feud.id,
          title: `${feud.name} — a note`,
          body: dir.note,
          direction: dir,
          week: s.week,
          status: "open",
        });
      }
    }
  }
}

export function takeDeskPitch(s: GameSave, id: string, rng: () => number) {
  const pitch = (s.deskPitches ?? []).find((p) => p.id === id && p.status === "open");
  if (!pitch) return false;
  const staff = s.staff[pitch.staffId];
  pitch.status = "taken";
  if (pitch.kind === "storyline" && pitch.draft) {
    const feud = startFeud(s, pitch.draft, "desk", rng, {
      heat: pitch.minor ? 36 : 44,
      freshness: 80,
    });
    if (!feud) {
      pitch.status = "open";
      return false;
    }
    feud.bookerId = pitch.staffId;
    feud.producerId = defaultProducer(s)?.id ?? null;
    feud.minor = Boolean(pitch.minor);
    writeFeudDirection(s, feud, rng, staff);
    feud.blurb = staff ? `${staff.name} brought it in.` : feud.blurb;
    s.news.unshift({
      id: uid("desk", rng),
      week: s.week,
      year: s.year,
      headline: `${feud.name} is on the board`,
      body: staff
        ? `${staff.name} got the program. ${feud.minor ? "Undercard." : "It's theirs."} ${feud.direction?.note ?? ""}`
        : feud.name,
      kind: "business",
      source: "Creative",
      desk: "business",
    });
    return true;
  }
  if (pitch.kind === "direction" && pitch.feudId && pitch.direction) {
    const feud = (s.feuds ?? []).find((f) => f.id === pitch.feudId && !f.ended);
    if (!feud) return false;
    feud.direction = pitch.direction;
    if (staff) feud.bookerId = feud.bookerId ?? staff.id;
    return true;
  }
  return false;
}

export function passDeskPitch(s: GameSave, id: string) {
  const pitch = (s.deskPitches ?? []).find((p) => p.id === id && p.status === "open");
  if (!pitch) return false;
  pitch.status = "passed";
  const staff = s.staff[pitch.staffId];
  if (pitch.kind === "storyline") bumpDesk(staff, -2);
  return true;
}

/** Mixed cards stay off the desk when the owner hasn't legalized them. */
export function dropIllegalMixed(s: GameSave) {
  const promo = s.promotions[s.companyId];
  if (!promo || promo.intergender) return;
  for (const p of s.deskPitches ?? []) {
    if (p.status !== "open" || !p.draft) continue;
    const a = p.draft.sideA.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
    const b = p.draft.sideB.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
    if (p.draft.shape === "mixed" || mixedPeople([...a, ...b])) p.status = "passed";
  }
  for (const p of s.pitches ?? []) {
    if (p.status !== "open" || p.kind !== "feud" || !p.targetId) continue;
    const w = s.wrestlers[p.wrestlerId];
    const t = s.wrestlers[p.targetId];
    if (w && t && w.gender !== t.gender) p.status = "passed";
  }
}

export function assignFeudDesk(
  s: GameSave,
  feudId: string,
  patch: { bookerId?: string | null; producerId?: string | null; minor?: boolean },
) {
  const feud = (s.feuds ?? []).find((f) => f.id === feudId && !f.ended);
  if (!feud) return false;
  if (patch.bookerId !== undefined) feud.bookerId = patch.bookerId;
  if (patch.producerId !== undefined) feud.producerId = patch.producerId;
  if (patch.minor !== undefined) feud.minor = patch.minor;
  return true;
}

export function setCoBooker(s: GameSave, on: boolean) {
  const promo = s.promotions[s.companyId];
  if (!promo) return;
  promo.allowCoBooker = on;
}

export function gradeDeskFromShow(s: GameSave, reportSegments: { segmentId: string; workerIds: string[]; winnerId: string | null; rating: number; matchAim?: MatchAim; spots?: MatchSpotKind[] }[]) {
  for (const row of reportSegments) {
    const feud = openFeudsOf(s).find((f) => {
      const ids = new Set(row.workerIds.filter(Boolean));
      const present = f.members.filter((m) => ids.has(m.wrestlerId));
      return present.length >= 2 && new Set(present.map((m) => m.side)).size >= 2;
    });
    if (!feud) continue;
    const booker = feud.bookerId ? s.staff[feud.bookerId] : undefined;
    const producer = feud.producerId ? s.staff[feud.producerId] : undefined;
    const followed = followedDirection(feud, row);
    const temp = feudTemp(feud.heat);
    let delta = 0;
    if (row.rating >= 70) delta += 4;
    else if (row.rating >= 58) delta += 2;
    else if (row.rating < 42) delta -= 3;
    if (temp === "hot" || temp === "white-hot") delta += 2;
    if (temp === "ice" || temp === "cold") delta -= 2;
    if (followed === true) delta += 3;
    if (followed === false) delta -= 4;
    bumpDesk(booker, delta);
    bumpDesk(producer, Math.round(delta * 0.5));
  }
}

export function closeDeskRecord(s: GameSave, feud: Feud) {
  const booker = feud.bookerId ? s.staff[feud.bookerId] : undefined;
  if (!booker) return;
  const temp = feudTemp(feud.heat);
  if (temp === "hot" || temp === "white-hot") {
    booker.deskHot = (booker.deskHot ?? 0) + 1;
    bumpDesk(booker, 8);
  } else if (temp === "ice" || temp === "cold") {
    booker.deskCold = (booker.deskCold ?? 0) + 1;
    bumpDesk(booker, -10);
  } else {
    bumpDesk(booker, 1);
  }
}

export function producerNote(s: GameSave, feud: Feud, followed: boolean | null): { text: string; tone: "good" | "bad" | "neutral" } | null {
  const producer = feud.producerId ? s.staff[feud.producerId] : null;
  const booker = feud.bookerId ? s.staff[feud.bookerId] : null;
  const dir = feud.direction;
  if (!dir) return null;
  const who = producer?.name ?? booker?.name ?? "Creative";
  if (followed === true) {
    return { text: `${who} had the note. That's what they did. ${dir.note}`, tone: "good" };
  }
  if (followed === false) {
    return { text: `${who} had a note and the ring ignored it. ${dir.note}`, tone: "bad" };
  }
  return { text: `${who}: ${dir.note}`, tone: "neutral" };
}

export function directionLine(feud: Feud) {
  return feud.direction?.note ?? "";
}
