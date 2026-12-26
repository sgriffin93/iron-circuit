import { chance, pick } from "./rng";
import type { FeudBeat, GameSave, MatchAim, MatchSpotKind, Segment, Style, Wrestler } from "./types";


export const MATCH_SPOTS: MatchSpotKind[] = [
  "stolen-finish",
  "blood",
  "shine",
  "heat",
  "hope",
  "false-finish",
  "ref-bump",
  "interference",
  "post-match",
  "no-sell",
  "title-tease",
];

export const SPOT_META: Record<MatchSpotKind, { label: string; blurb: string }> = {
  "stolen-finish": {
    label: "Stolen finisher",
    blurb: "Hit the other person's finish. Heat if you're the heel. Cheap if you're the face.",
  },
  blood: {
    label: "Color",
    blurb: "Someone gets opened up. The building sees it.",
  },
  shine: {
    label: "Shine",
    blurb: "Early going. The face looks like the reason people showed up.",
  },
  heat: {
    label: "Heat",
    blurb: "Cut-off. The heel works them over. The crowd has to hate it.",
  },
  hope: {
    label: "Hope spot",
    blurb: "Comeback. The crowd comes back with them.",
  },
  "false-finish": {
    label: "False finish",
    blurb: "A near-fall on a finish. Kick out. The crowd stays in it.",
  },
  "ref-bump": {
    label: "Ref bump",
    blurb: "The official is down. That's the door for a cheap one.",
  },
  interference: {
    label: "Run-in",
    blurb: "Someone else in the match who wasn't booked in it.",
  },
  "post-match": {
    label: "After the bell",
    blurb: "It doesn't end at three. A beating, a save, a statement.",
  },
  "no-sell": {
    label: "No-sell",
    blurb: "They don't take it. The crowd either buys the monster or they don't.",
  },
  "title-tease": {
    label: "Title tease",
    blurb: "The title is in the building even if it isn't on the line.",
  },
};

export function spotsForBeat(beat: FeudBeat): MatchSpotKind[] {
  if (beat === "put-over-a" || beat === "put-over-b") return ["shine", "hope", "false-finish"];
  if (beat === "keep-strong") return ["false-finish", "no-sell"];
  if (beat === "heat-a" || beat === "heat-b") return ["heat", "stolen-finish", "blood"];
  if (beat === "blow-off") return ["shine", "heat", "hope", "false-finish", "stolen-finish"];
  return ["shine"];
}

export function hydrateSpots(spots: MatchSpotKind[] | undefined): MatchSpotKind[] {
  if (!Array.isArray(spots)) return [];
  const seen = new Set<MatchSpotKind>();
  const out: MatchSpotKind[] = [];
  for (const k of spots) {
    if (!SPOT_META[k] || seen.has(k)) continue;
    seen.add(k);
    out.push(k);
  }
  return out;
}

function unique(spots: MatchSpotKind[]) {
  return hydrateSpots(spots);
}

export function organicSpots(
  people: Wrestler[],
  opts: { aim: MatchAim; minutes: number; stip: string; rng: () => number; booked: MatchSpotKind[] },
): MatchSpotKind[] {
  const { aim, minutes, stip, rng, booked } = opts;
  const extra: MatchSpotKind[] = [];
  const has = (k: MatchSpotKind) => booked.includes(k) || extra.includes(k);
  const hardcore =
    aim === "hardcore" || /no dq|street|last man|last woman|tables|ladder|cage/i.test(stip);
  const brawl = aim === "wild-brawl" || hardcore;
  if (!has("blood") && minutes >= 8 && aim !== "comedy" && aim !== "squash") {
    let p = hardcore ? 0.34 : brawl ? 0.18 : 0.035;
    const soft = people.some((w) => w.stats.toughness < 38);
    if (soft) p += 0.04;
    if (chance(rng, p)) extra.push("blood");
  }
  if (!has("stolen-finish") && minutes >= 9 && people.length >= 2 && aim !== "squash" && aim !== "comedy") {
    const a = people[0]!;
    const b = people[1]!;
    const different = a.finisher && b.finisher && a.finisher !== b.finisher;
    const heel = people.find((w) => w.alignment === "heel");
    let p = different ? 0.1 : 0;
    if (heel && heel.stats.psychology >= 58) p += 0.06;
    if (a.style !== b.style) p += 0.03;
    if (aim === "story") p += 0.05;
    if (chance(rng, p)) extra.push("stolen-finish");
  }
  if (!has("false-finish") && minutes >= 12 && aim !== "squash" && chance(rng, 0.22)) extra.push("false-finish");
  return extra;
}

export function resolveSpots(
  seg: Pick<Segment, "spots" | "matchAim" | "minutes" | "stipulation">,
  people: Wrestler[],
  rng: () => number,
  writerSpots?: MatchSpotKind[],
): MatchSpotKind[] {
  const booked = hydrateSpots(seg.spots);
  const suggested = hydrateSpots(writerSpots);
  const organic = organicSpots(people, {
    aim: seg.matchAim ?? "regular",
    minutes: seg.minutes,
    stip: seg.stipulation ?? "",
    rng,
    booked: unique([...booked, ...suggested]),
  });
  return unique([...booked, ...suggested.filter((k) => booked.includes(k) || booked.length === 0), ...organic]).slice(0, 5);
}

/** If the card booked nothing, writer spots still want to fire when you used the note. */
export function spotsForMatch(
  seg: Pick<Segment, "spots" | "matchAim" | "minutes" | "stipulation">,
  people: Wrestler[],
  rng: () => number,
  writerSpots?: MatchSpotKind[],
): MatchSpotKind[] {
  const booked = hydrateSpots(seg.spots);
  const organic = organicSpots(people, {
    aim: seg.matchAim ?? "regular",
    minutes: seg.minutes,
    stip: seg.stipulation ?? "",
    rng,
    booked,
  });
  return unique([...booked, ...organic]).slice(0, 5);
}

export function thiefAndOwner(
  people: Wrestler[],
  winner?: Wrestler,
  heel?: Wrestler,
): { thief: Wrestler; owner: Wrestler } | null {
  if (people.length < 2) return null;
  const a = people[0]!;
  const b = people[1]!;
  if (!a.finisher || !b.finisher || a.finisher === b.finisher) return null;
  const thief =
    (heel && people.includes(heel) ? heel : null) ??
    people.find((w) => w.alignment === "heel") ??
    winner ??
    a;
  const owner = people.find((w) => w.id !== thief.id && w.finisher && w.finisher !== thief.finisher) ?? (thief.id === a.id ? b : a);
  if (!owner.finisher || owner.finisher === thief.finisher) return null;
  return { thief, owner };
}

export function bleedTarget(people: Wrestler[], face?: Wrestler, loser?: Wrestler) {
  return (
    people.find((w) => w.alignment === "face" && w.stats.toughness < 70) ??
    face ??
    loser ??
    people[1] ??
    people[0]!
  );
}

const STOLEN_MID = [
  "{thief} hits the {move}. That's {owner}'s finish. {owner} looks sick.",
  "{thief} with the {move}. That's not theirs. The building knows whose it is.",
  "Out of nowhere — {thief} plants {owner} with the {move}. Stolen.",
];

const STOLEN_FINISH = [
  "{thief} hits the {move} and that's the match. {owner}'s own finish.",
  "{thief} stole the {move} and got three. {owner} is kicking the air.",
  "The {move}. {thief} used {owner}'s finish to end it.",
];

const STOLEN_KICK = [
  "{thief} covers after the {move}. One... two... {owner} is out. They kicked out of their own finish.",
  "Stolen {move}. One... two... NO. {owner} will not stay down on that.",
];

const BLOOD = [
  "{who} is opened up. That's color. The building sees it.",
  "A cut over {who}'s eye. They're juicing. The third row can see it.",
  "{who} is busted open. Blood on the shirt. The crowd gets louder.",
];

const SHINE = [
  "{face} takes {heel} down with a hip toss and a dropkick. Early shine. That's the person this building drove in for.",
  "{face} outwrestles {heel} in the opening minute. Armdrag, armdrag, dropkick. Clean.",
  "Shine. {face} looks like the reason people drove in. {heel} is eating it.",
];

const HEAT = [
  "Cut-off. {heel} with a cheap shot and starts wringing {face} out in the wrong corner. Heat.",
  "{heel} dumps {face} and drops elbows. The crowd wants a disqualification they aren't going to get.",
  "{heel} chokes {face} on the ropes. Breaks at four.",
];

const HOPE = [
  "Hope spot. {face} no-sells a shot, fires a flurry, and the building comes back with them.",
  "{face} fights out of the corner. Clothesline, clothesline, dropkick. {heel} is looking human.",
  "Comeback. {face} with a belly-to-belly and the crowd is up.",
];

const FALSE = [
  "{a} hits the {move} and covers. One... two... {b} kicks out. The building thought it was over.",
  "The {move}. Cover. One... two... NO. {b} is alive.",
];

const REF_BUMP = [
  "{a} sends {b} into the referee. {ref} is down. The match just lost its official.",
  "Ref bump. {ref} is on the floor. Nobody is counting anything.",
];

const RUN_IN = [
  "Someone else is in the ring who wasn't booked in this match. The referee didn't see it.",
  "Run-in.",
];

const POST = [
  "The bell already went. {heel} is still on {face}. That's the statement.",
  "After the bell. {a} doesn't let {b} up. The official is pulling them off.",
];

const NO_SELL = [
  "{a} no-sells the {move}. Stands there. The crowd either buys the monster or they start talking.",
  "{a} sits up after the {move}. {b} has to call an audible.",
];

const TITLE = [
  "The belt is at ringside. Nobody's winning it tonight, but the building is looking at it.",
  "Title tease. The champion is here even if the title isn't on the line.",
];

export function fillSpot(tpl: string, map: Record<string, string>) {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => map[k] ?? "");
}

export function lineForSpot(
  kind: MatchSpotKind,
  map: Record<string, string>,
  rng: () => number,
  asFinish = false,
) {
  if (kind === "stolen-finish") return fillSpot(pick(rng, asFinish ? STOLEN_FINISH : STOLEN_MID), map);
  if (kind === "blood") return fillSpot(pick(rng, BLOOD), map);
  if (kind === "shine") return fillSpot(pick(rng, SHINE), map);
  if (kind === "heat") return fillSpot(pick(rng, HEAT), map);
  if (kind === "hope") return fillSpot(pick(rng, HOPE), map);
  if (kind === "false-finish") return fillSpot(pick(rng, FALSE), map);
  if (kind === "ref-bump") return fillSpot(pick(rng, REF_BUMP), map);
  if (kind === "interference") return fillSpot(pick(rng, RUN_IN), map);
  if (kind === "post-match") return fillSpot(pick(rng, POST), map);
  if (kind === "no-sell") return fillSpot(pick(rng, NO_SELL), map);
  return fillSpot(pick(rng, TITLE), map);
}

export function stolenKickout(map: Record<string, string>, rng: () => number) {
  return fillSpot(pick(rng, STOLEN_KICK), map);
}

export function followedSpots(wanted: MatchSpotKind[] | undefined, booked: MatchSpotKind[] | undefined) {
  const need = hydrateSpots(wanted);
  if (!need.length) return null;
  const have = new Set(hydrateSpots(booked));
  const hit = need.filter((k) => have.has(k));
  if (hit.length === 0) return false;
  if (hit.length >= Math.ceil(need.length * 0.5)) return true;
  return false;
}

export function styleMoveExtra(style: Style): string[] {
  if (style === "powerhouse") {
    return [
      "{a} scoops {b} and walks them across the ring before the slam. Slow. Heavy.",
      "A lariat from {a} that turns {b} all the way around.",
      "{a} traps {b} in the corner and unloads. The referee is counting the shots, not the hold.",
      "{a} with a fallaway slam. {b} lands on the shoulders and stays there a second too long.",
    ];
  }
  if (style === "technician") {
    return [
      "{a} takes the arm and keeps it on {b}.",
      "A bridging pin attempt from {a}. {b} has to kick out.",
      "{a} switches a waistlock into a crossface. {b} is crawling for the rope they can't see.",
      "Mat wrestling. {a} stays on the holds. {b} has to answer in holds.",
    ];
  }
  if (style === "highflyer") {
    return [
      "{a} to the top. The whole building stands up before they leave.",
      "A suicide dive from {a}. {b} is on the floor and still eats it.",
      "{a} springboards, {b} catches them — and {a} turns it into a rana anyway.",
      "Asai moonsault from {a}. The barricade gets the worst of it.",
    ];
  }
  if (style === "brawler") {
    return [
      "{a} with a chair they aren't supposed to have. The referee takes it. The shot already landed.",
      "They spill. {a} is throwing before {b} finds their feet.",
      "{a} rakes the eyes and follows with a forearm. Cheap. It works.",
      "A piledriver on the floor from {a}. The official is yelling. {b} is not getting up clean.",
    ];
  }
  return [
    "{a} hits a snap DDT and stays on {b}.",
    "A running European uppercut from {a}. {b} folds at the waist.",
    "{a} chains a wristlock into a short-arm clothesline.",
    "{a} with a bridging German. {b} kicks out at one because they have to.",
  ];
}

export function hydrateMatchSpots(s: GameSave) {
  for (const sh of s.shows ?? []) {
    for (const seg of sh.segments ?? []) {
      if (seg.kind !== "match") continue;
      seg.spots = hydrateSpots(seg.spots);
    }
  }
  for (const feud of s.feuds ?? []) {
    if (!feud.direction) continue;
    feud.direction.spots = feud.direction.spots?.length
      ? hydrateSpots(feud.direction.spots)
      : spotsForBeat(feud.direction.beat);
  }
  for (const p of s.deskPitches ?? []) {
    if (!p.direction) continue;
    p.direction.spots = p.direction.spots?.length
      ? hydrateSpots(p.direction.spots)
      : spotsForBeat(p.direction.beat);
  }
}

