import { chance, pick } from "./rng";
import type { AgentPlan, Division, FeudBeat, MatchAim, MatchSpotKind, Style, Wrestler } from "./types";
import {
  bleedTarget,
  lineForSpot,
  spotsForMatch,
  stolenKickout,
  styleMoveExtra,
  thiefAndOwner,
} from "./match-spots";

export type MatchMap = Record<string, string>;

function fill(tpl: string, map: MatchMap) {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => map[k] ?? "");
}

function bag<T>(items: readonly T[]): T[] {
  return items.slice();
}

function take<T>(rng: () => number, items: T[], fallback: readonly T[]): T {
  if (items.length) {
    const i = Math.floor(rng() * items.length);
    return items.splice(i, 1)[0]!;
  }
  return pick(rng, fallback);
}

const STYLE_MOVES: Record<Style, string[]> = {
  powerhouse: [
    "{a} hoists {b} and drops them with a powerslam.",
    "{a} hits a delayed vertical suplex. {b} lands flat.",
    "{a} walks {b} into the corner and unloads with three clubbing blows.",
    "A spinebuster from {a}. {b} is late getting up.",
    "{a} catches {b} coming off the ropes and plants them with a sit-out slam.",
    "{a} wrenches {b} into a bearhug in the middle of the ring. Old-fashioned. Heavy.",
    "{a} scoops {b} and walks them across the ring before the slam. Slow. Heavy.",
    "A lariat from {a} that turns {b} all the way around.",
    "{a} traps {b} in the corner and unloads. The referee is counting the shots, not the hold.",
    "{a} with a fallaway slam. {b} lands on the shoulders and stays there a second too long.",
  ],
  technician: [
    "{a} ties {b} up — wristlock, takeover, nothing wasted.",
    "{a} applies an armbar.",
    "A dragon screw from {a} on {b}'s leg.",
    "{a} floats over a waistlock and turns it into a crucifix. {b} has to fight out.",
    "{a} hits a northern lights suplex and stays on the hold.",
    "Chain wrestling. {a} answers every grip {b} tries.",
    "{a} takes the arm and keeps it on {b}.",
    "A bridging pin attempt from {a}. {b} has to kick out.",
    "{a} switches a waistlock into a crossface. {b} is crawling for the rope they can't see.",
    "Mat wrestling. {a} stays on the holds. {b} has to answer in holds.",
  ],
  highflyer: [
    "{a} goes to the top. Missile dropkick. {b} catches it in the chest.",
    "{a} springboards off the top rope and hits a cutter.",
    "Tope from {a}. They take {b} to the floor with them.",
    "{a} on the apron, {b} in the ring — hurricanrana, and {b} goes over the top.",
    "{a} hits a dropkick that sends {b} through the ropes.",
    "{a} moonsaults. {b} is there. Both of them feel it.",
    "{a} to the top. The whole building stands up before they leave.",
    "A suicide dive from {a}. {b} is on the floor and still eats it.",
    "{a} springboards, {b} catches them — and {a} turns it into a rana anyway.",
    "Asai moonsault from {a}. The barricade gets the worst of it.",
  ],
  brawler: [
    "{a} with a forearm storm in the corner.",
    "Stomps. {a} wants {b} thinking about the next one.",
    "{a} hits a lariat that turns {b} inside out.",
    "They spill to the floor. {a} is already swinging before {b} gets a foot down.",
    "{a} clubs {b} with a series of rights. The referee starts a count on the hold.",
    "{a} rams {b} into the turnbuckle, then again.",
    "{a} with a chair they aren't supposed to have. The referee takes it. The shot already landed.",
    "They spill. {a} is throwing before {b} finds their feet.",
    "{a} rakes the eyes and follows with a forearm. Cheap. It works.",
    "A piledriver on the floor from {a}. The official is yelling. {b} is not getting up clean.",
  ],
  allrounder: [
    "{a} chains a snap suplex into a dropkick. Clean work.",
    "{a} hits a DDT. {b} sells it like they mean it.",
    "Hold, strike, cover attempt from {a}.",
    "{a} with a running knee. {b} folds.",
    "A back body drop from {a}. {b} takes the bump and rolls to a knee.",
    "{a} turns a wristlock into a short-arm clothesline.",
    "{a} hits a snap DDT and stays on {b}.",
    "A running European uppercut from {a}. {b} folds at the waist.",
    "{a} chains a wristlock into a short-arm clothesline.",
    "{a} with a bridging German. {b} kicks out at one because they have to.",
  ],
};

const AIM_MOVES: Partial<Record<MatchAim, string[]>> = {
  technical: [
    "{a} takes it to the mat and stays there. Wristlock, hammerlock on {b}.",
    "{a} cinches a real hold. Not a rest. {b}'s shoulder.",
    "They chain. {a} floats over, turns it into a stretch. {b} has to answer in holds.",
  ],
  "high-spots": [
    "{a} to the top.",
    "They trade dives.",
    "{a} springboards. {b} is late.",
  ],
  "wild-brawl": [
    "No lock-up. {a} is already swinging. {b} came for a wrestling match and got a fight.",
    "Forearms in the corner until the referee has to pick a number.",
    "They spill to the floor.",
  ],
  hardcore: [
    "The chair is in right after the bell.",
    "{a} sends {b} into the barricade.",
    "{b} is on the floor with the ring steps. {a} does not wait.",
  ],
  comedy: [
    "{a} with a spot that gets a laugh — cheap, clean, it works.",
    "They bump heads on purpose. The third row gets it.",
    "{b} sells it like a cartoon. That's the note.",
  ],
  "eye-candy": [
    "{a} stalls on the ropes like the camera asked for it.",
    "A lock-up for the camera. The wrestling can wait.",
    "Posing. {a} plays to the hard cam. {b} lets them.",
  ],
  squash: [
    "{a} doesn't wait. {b} is getting beat.",
    "One flurry from {b}. {a} no-sells it like a courtesy, then dumps them.",
    "{a} hits a powerslam.",
  ],
  story: [
    "{face} looks like the person this building drove in for. Shine.",
    "Cut-off. {heel} with a cheap shot, and the story turns.",
    "{heel} wrings {face} out in the corner. Heat.",
  ],
};

const OPENINGS = [
  "The bell rings. {a} and {b} circle, then lock up in the middle of the ring.",
  "Bell. Collar-and-elbow. {a} shoves {b} into the ropes and they break clean.",
  "They're underway. {a} and {b} feel each other out with a lock-up and a pair of shoulder tackles.",
  "The bell. {a} wants a wrestling match. {b} meets them in the center.",
];

const TITLE_OPENINGS = [
  "The bell rings. This is for the {title}. {a} and {b} lock up under championship rules.",
  "Title match. {a} and {b} take their time getting to a collar-and-elbow. The belt is on the line.",
];

const TAG_OPENINGS = [
  "The bell rings. {a} and {b} are the legal men. Their partners wait on the apron.",
  "Tag match. {a} meets {b} in the middle. {a2} and {b2} are already yelling instructions.",
];

const SQUASH_OPENINGS = [
  "The bell barely finishes. {a} is on {b} before they find the ropes.",
  "{a} doesn't lock up. They take {b} off their feet with the first exchange.",
];

const HEAT = [
  "{heel} cuts {face} off with a cheap shot and starts wringing them out in the wrong corner.",
  "{heel} dumps {face} with a snapmare and drops a series of elbow smashes.",
  "Cut-off. {heel} is in control. {face} is selling the beating.",
  "{heel} chokes {face} on the ropes. The referee starts a five-count. {heel} breaks at four.",
];

const REST = [
  "{a} cinches a chinlock. The match breathes. {b} does not.",
  "Rest hold. {a} has {b} in a head scissors while the building catches up.",
  "{a} stalls on the ropes, forearm, forearm. {b} is stuck in the corner.",
  "{a} applies a body scissors in the middle. They're buying a minute.",
];

const COMEBACK = [
  "{face} starts no-selling. A flurry of chops, a clothesline, and the building comes back with them.",
  "Hope spot. {face} fights out of the corner and drops {heel} with a belly-to-belly.",
  "{face} with a comeback. Three clotheslines, a dropkick, and {heel} is looking human.",
];

const ISOLATION = [
  "{heel} isolates {face} in the wrong corner. {a2} is selling a beating on the apron, waiting on a tag that isn't coming.",
  "Blind tag. {b} is in and {face} doesn't know it yet. The legal man just changed.",
  "{heel} cuts off the tag. {face} reaches, misses, and eats another shot for it.",
];

const HOT_TAG = [
  "Hot tag. {face} finally makes it. {a2} comes in hot and clears the ring.",
  "The tag is late and ugly. {a2} is in. That's why you book four people.",
  "{face} dives for the tag. {a2} comes off the apron like a house on fire.",
];

const SIGNATURE = [
  "{a} hits the {move}. The building knows that one.",
  "Out of a chain — {a} plants the {move} on {b}.",
  "{a} with the {move}. That's the one they came to see.",
];

const FINISHER = [
  "{a} hits the {move}. {b} is done.",
  "{b} walks into the {move}. That's the one.",
  "{a} plants {b} with the {move}.",
];

const BOTCH = [
  "{a} goes to the top and slips.",
  "They bump heads on a lock-up. Both of them feel it. The match has to restart.",
  "{a} mistimes a dive. {b} isn't there. The floor is.",
];

const REF_WARN = [
  "The referee gets in {a}'s face and issues a warning. {a} backs off. Barely.",
  "{ref} is counting the hold. {a} breaks at four.",
];

const ROPE_BREAK = [
  "{b} gets to the ropes. {ref} makes {a} break the hold.",
  "Rope break. {a} takes their time about it. {ref} has to shout.",
];

const KICKOUTS = [
  "{a} covers. {ref} drops down. One... two... {b} kicks out.",
  "{a} hooks a leg. One... two... {b} gets a shoulder up at two-and-three-quarters.",
  "Cover. One... two... NO. {b} is out.",
  "{a} with a small package. One... two... {b} rolls through.",
  "{ref} slides in. One... two... {b} kicks out. This building is up.",
];

const TWO_COUNTS = [
  "{a} covers. {ref} counts. One... two... {b} is out before three.",
  "One... two... kickout. {b} is alive.",
];

const PIN_COUNTS = [
  "{a} covers. {ref} counts. One... two... three.",
  "{a} hooks the leg. One... two... three.",
  "Shoulders down. One... two... three. That's the match.",
];

const TAPS = [
  "{a} cinches the {move}. {b} reaches for the ropes, doesn't get there, and taps.",
  "{b} fights the hold. {ref} checks. {b} taps. That's the match.",
  "The hold is locked. {b} taps. {ref} calls for the bell.",
];

const DQ = [
  "{a} hits {b} with something {ref} can see. Disqualification. That's the finish.",
  "{ref} has had enough. Disqualification. {a} gets the win {b} didn't want to give.",
];

const DRAW = [
  "The time-limit bell. They're still going. No finish.",
  "Bell. Time. Both of them are still on their feet. Draw.",
];

const SHINE = [
  "{face} takes {heel} down with a hip toss and a dropkick. Early shine.",
  "{face} with a clean sequence — armdrag, armdrag, dropkick. The building likes this person.",
  "{a} outwrestles {b} in the opening minute. Shoulder tackle, hiptoss, hold.",
];

export interface MatchScript {
  opening: string;
  body: string[];
  nears: { setup: string; count: string }[];
  finishAction: string[];
  result: string;
  finishKind: string;
  map: MatchMap;
  face: Wrestler;
  heel: Wrestler;
  spotsHit: MatchSpotKind[];
  stolen: boolean;
  bled: boolean;
}

function isTag(division: Division, people: Wrestler[]) {
  return division === "tag" || division === "womens-tag" || people.length >= 4;
}

function styleOf(w: Wrestler, rng: () => number, aim: MatchAim) {
  const aimed = AIM_MOVES[aim];
  if (aimed && chance(rng, 0.45)) return pick(rng, aimed);
  return pick(rng, STYLE_MOVES[w.style] ?? STYLE_MOVES.allrounder);
}

function markSpot(kind: MatchSpotKind, map: MatchMap, rng: () => number, asFinish = false) {
  return `SPOT: ${lineForSpot(kind, map, rng, asFinish)}`;
}

export function scriptMatch(opts: {
  people: Wrestler[];
  division: Division;
  minutes: number;
  aim: MatchAim;
  plan: AgentPlan[];
  rating: number;
  winner?: Wrestler;
  loser?: Wrestler;
  titleName: string | null;
  referee: string;
  rng: () => number;
  spots?: MatchSpotKind[];
  feudBeat?: FeudBeat;
  stipulation?: string;
}): MatchScript {
  const { people, division, minutes, aim, plan, rating, titleName, rng } = opts;
  const tag = isTag(division, people);
  const a = people[0]!;
  const a2 = tag ? (people[1] ?? a) : a;
  const b = tag ? (people[2] ?? people[1] ?? a) : (people[1] ?? a);
  const b2 = tag ? (people[3] ?? b) : b;
  const winner = opts.winner;
  const loser =
    opts.loser ??
    (winner
      ? people.find((w) => {
          if (w.id === winner.id) return false;
          if (!tag) return true;
          const winSide = winner.id === a.id || winner.id === a2.id;
          return winSide ? w.id === b.id || w.id === b2.id : w.id === a.id || w.id === a2.id;
        }) ?? b
      : undefined);
  const heel = people.find((w) => w.alignment === "heel") ?? b;
  const face = people.find((w) => w.alignment === "face") ?? a;
  const ref = opts.referee || "the referee";
  const squash = aim === "squash" || plan.includes("dominate");
  const comedy = aim === "comedy" || aim === "eye-candy";
  const story = aim === "story";
  const map: MatchMap = {
    a: a.ringName,
    b: b.ringName,
    a2: a2.ringName,
    b2: b2.ringName,
    heel: heel.ringName,
    face: face.ringName,
    title: titleName ?? "title",
    move: "",
    ref,
    min: `${minutes}:00`,
  };

  const spots = spotsForMatch(
    { spots: opts.spots, matchAim: aim, minutes, stipulation: opts.stipulation ?? "" },
    people,
    rng,
  );
  const spotsHit: MatchSpotKind[] = [];
  const hit = (k: MatchSpotKind) => {
    if (!spotsHit.includes(k)) spotsHit.push(k);
  };
  const pair = thiefAndOwner(people, winner, heel);
  const bleeder = bleedTarget(people, face, loser);
  const spotMap: MatchMap = {
    ...map,
    thief: pair?.thief.ringName ?? heel.ringName,
    owner: pair?.owner.ringName ?? face.ringName,
    move: pair?.owner.finisher ?? a.finisher ?? "",
    who: bleeder.ringName,
  };
  const want = (k: MatchSpotKind) => spots.includes(k);
  const pushSpot = (
    dest: string[],
    kind: MatchSpotKind,
    extra?: Record<string, string>,
    asFinish = false,
  ) => {
    dest.push(markSpot(kind, { ...spotMap, ...extra }, rng, asFinish));
    hit(kind);
  };
  const stealFinish =
    Boolean(pair) &&
    want("stolen-finish") &&
    winner &&
    pair!.thief.id === winner.id &&
    (plan.includes("dominate") || opts.feudBeat === "heat-a" || opts.feudBeat === "heat-b") &&
    chance(rng, 0.25);

  const openPool = squash ? SQUASH_OPENINGS : titleName ? TITLE_OPENINGS : tag ? TAG_OPENINGS : OPENINGS;
  const opening = fill(pick(rng, openPool), map);

  const body: string[] = [];
  const movesA = bag(STYLE_MOVES[a.style] ?? STYLE_MOVES.allrounder);
  const movesB = bag(STYLE_MOVES[b.style] ?? STYLE_MOVES.allrounder);
  const heatBag = bag(HEAT);
  const restBag = bag(REST);
  const shineBag = bag(SHINE);

  const pushMove = (attacker: Wrestler, defender: Wrestler, pool: string[]) => {
    const tpl = pool.length ? take(rng, pool, STYLE_MOVES[attacker.style] ?? STYLE_MOVES.allrounder) : styleOf(attacker, rng, aim);
    body.push(fill(tpl, { ...map, a: attacker.ringName, b: defender.ringName }));
  };

  if (!squash) {
    if (want("shine")) pushSpot(body, "shine");
    else body.push(fill(take(rng, shineBag, SHINE), map));
    if (want("title-tease")) pushSpot(body, "title-tease");
    if (minutes >= 6) pushMove(a, b, movesA);
    if (aim !== "regular" && AIM_MOVES[aim] && chance(rng, 0.7)) {
      body.push(fill(pick(rng, AIM_MOVES[aim]!), map));
    }
    if (minutes >= 8 && a.style !== b.style) {
      pushMove(b, a, movesB);
    }
    if (minutes >= 10) {
      const extra = styleMoveExtra(a.style);
      body.push(fill(pick(rng, extra), { ...map, a: a.ringName, b: b.ringName }));
    }
    if (minutes >= 7 && !comedy) {
      if (want("heat")) pushSpot(body, "heat");
      else body.push(fill(take(rng, heatBag, HEAT), map));
    }
    if (want("blood")) pushSpot(body, "blood", { who: bleeder.ringName });
    if ((story || aim === "technical" || minutes >= 9) && !comedy) {
      body.push(fill(take(rng, restBag, REST), { ...map, a: heel.ringName, b: face.ringName }));
      if (chance(rng, 0.4)) body.push(fill(pick(rng, ROPE_BREAK), { ...map, a: heel.ringName, b: face.ringName }));
    }
    if (tag && minutes >= 8) {
      body.push(fill(pick(rng, ISOLATION), map));
    }
    if (want("no-sell")) {
      const monster = [...people].sort((x, y) => y.stats.power - x.stats.power)[0]!;
      const other = people.find((w) => w.id !== monster.id) ?? b;
      pushSpot(body, "no-sell", {
        a: monster.ringName,
        b: other.ringName,
        move: other.finisher || other.signature || "big move",
      });
    }
    if ((story || minutes >= 9 || want("hope")) && rating >= 40 && !comedy) {
      if (want("hope")) pushSpot(body, "hope");
      else body.push(fill(pick(rng, COMEBACK), map));
    }
    if (tag && minutes >= 11) {
      body.push(fill(pick(rng, HOT_TAG), map));
      if (a2.id !== a.id) pushMove(a2, heel, bag(STYLE_MOVES[a2.style] ?? STYLE_MOVES.allrounder));
    }
    if (want("ref-bump")) pushSpot(body, "ref-bump", { a: heel.ringName, b: face.ringName });
    if (want("interference")) pushSpot(body, "interference");
    if (chance(rng, 0.28) && minutes >= 8) {
      body.push(fill(pick(rng, REF_WARN), { ...map, a: heel.ringName }));
    }
    const sigW = [...people].filter((w) => w.signature).sort((x, y) => y.popularity - x.popularity)[0];
    if (sigW && minutes >= 7 && chance(rng, minutes >= 10 ? 0.88 : 0.55)) {
      const opp = sigW.id === a.id || sigW.id === a2.id ? b : a;
      body.push(fill(pick(rng, SIGNATURE), { ...map, a: sigW.ringName, b: opp.ringName, move: sigW.signature }));
    }
    if (minutes >= 10 && chance(rng, 0.45)) {
      pushMove(rating >= 50 ? face : heel, rating >= 50 ? heel : face, bag(STYLE_MOVES[(rating >= 50 ? face : heel).style]));
    }
  } else {
    const star = winner ?? a;
    const job = loser ?? b;
    body.push(fill(pick(rng, AIM_MOVES.squash ?? SQUASH_OPENINGS), { ...map, a: star.ringName, b: job.ringName }));
    pushMove(star, job, bag(STYLE_MOVES[star.style] ?? STYLE_MOVES.allrounder));
    if (minutes >= 6) {
      body.push(fill("{b} fires a handful of shots. {a} no-sells two of them and dumps {b} with a slam.", { ...map, a: star.ringName, b: job.ringName }));
    }
    if (want("blood")) pushSpot(body, "blood", { who: bleeder.ringName });
    if (want("no-sell")) {
      pushSpot(body, "no-sell", {
        a: (winner ?? a).ringName,
        b: (loser ?? b).ringName,
        move: (loser ?? b).finisher || "hope",
      });
    }
  }

  if (rating < 42 && chance(rng, aim === "high-spots" ? 0.8 : 0.55)) {
    body.push(fill(pick(rng, BOTCH), map));
  }

  let nearCount = 0;
  if (squash) nearCount = 0;
  else if (aim === "spectacle" && minutes >= 14 && rating >= 50) nearCount = 3;
  else if (minutes >= 16 && rating >= 52) nearCount = 2;
  else if (plan.includes("open") && minutes >= 10 && rating >= 44) nearCount = 2;
  else if (minutes >= 10 && rating >= 45) nearCount = 1;
  else if (minutes >= 12 && rating >= 40) nearCount = 1;
  if (minutes >= 14 && rating >= 60) nearCount = Math.max(nearCount, 2);
  if (rating < 36) nearCount = 0;

  const pinA = winner?.ringName ?? a.ringName;
  const pinB = loser?.ringName ?? b.ringName;
  const kickBag = bag(KICKOUTS);
  const twoBag = bag(TWO_COUNTS);
  const nears: { setup: string; count: string }[] = [];
  if (want("stolen-finish") && pair && !stealFinish) {
    const stolenMap = { ...spotMap, move: pair.owner.finisher };
    nears.push({
      setup: markSpot("stolen-finish", stolenMap, rng, false),
      count: stolenKickout(stolenMap, rng),
    });
    hit("stolen-finish");
  }
  if (want("false-finish") && !squash) {
    const finisher = winner ?? a;
    const other = loser ?? b;
    const falseMap = { ...spotMap, a: finisher.ringName, b: other.ringName, move: finisher.finisher || "finish" };
    nears.push({
      setup: markSpot("false-finish", falseMap, rng),
      count: fill(take(rng, kickBag, KICKOUTS), { ...map, a: finisher.ringName, b: other.ringName }),
    });
    hit("false-finish");
  }
  for (let i = 0; i < nearCount; i += 1) {
    const first = i === 0 && chance(rng, 0.32);
    const att = first ? pinB : pinA;
    const def = first ? pinA : pinB;
    const attW = people.find((w) => w.ringName === att) ?? a;
    const setup = fill(styleOf(attW, rng, aim), { ...map, a: att, b: def });
    const count = fill(take(rng, i === nearCount - 1 && nearCount > 1 ? kickBag : twoBag, KICKOUTS), {
      ...map,
      a: att,
      b: def,
    });
    nears.push({ setup, count });
  }

  const finishAction: string[] = [];
  let finishKind = "pin";
  let result = "No contest.";
  if (!winner) {
    finishKind = "draw";
    finishAction.push(fill(pick(rng, DRAW), map));
    result = `Time-limit draw. ${minutes}:00.`;
  } else {
    const w = winner;
    const l = loser ?? b;
    const submit =
      (aim === "technical" || w.style === "technician" || w.finisher.toLowerCase().includes("lock") || w.finisher.toLowerCase().includes("hold")) &&
      chance(rng, aim === "technical" ? 0.7 : 0.42);
    const stolenWin = Boolean(stealFinish && pair);
    if (stolenWin && pair) {
      pushSpot(finishAction, "stolen-finish", { move: pair.owner.finisher, thief: pair.thief.ringName, owner: pair.owner.ringName }, true);
      finishKind = "pin";
      finishAction.push(fill(pick(rng, PIN_COUNTS), { ...map, a: w.ringName, b: l.ringName }));
      result = `${w.ringName} pinned ${l.ringName} after a stolen ${pair.owner.finisher}. ${minutes}:00.`;
    } else if (w.finisher && chance(rng, squash ? 0.72 : rating < 40 ? 0.5 : 0.88)) {
      finishAction.push(
        fill(pick(rng, FINISHER), { ...map, a: w.ringName, b: l.ringName, move: w.finisher }),
      );
    }
    if (!stolenWin && submit && !squash) {
      finishKind = "submit";
      finishAction.push(fill(pick(rng, TAPS), { ...map, a: w.ringName, b: l.ringName, move: w.finisher || "submission hold" }));
      result = `${w.ringName} submitted ${l.ringName}${w.finisher ? ` with the ${w.finisher}` : ""}. ${minutes}:00.`;
    } else if (!stolenWin && aim === "hardcore" && chance(rng, 0.2)) {
      finishKind = "dq";
      finishAction.push(fill(pick(rng, DQ), { ...map, a: w.ringName, b: l.ringName }));
      result = `${w.ringName} wins by disqualification over ${l.ringName}.`;
    } else if (!stolenWin && plan.includes("open") && chance(rng, 0.32)) {
      finishKind = "pin";
      finishAction.push(
        fill(
          pick(rng, [
            "{a} with a small package. {ref} counts. One... two... three. {b} is kicking the air.",
            "Flash pin. {a} rolls {b} up. One... two... three.",
          ]),
          { ...map, a: w.ringName, b: l.ringName },
        ),
      );
      result = `${w.ringName} pinned ${l.ringName} with a roll-up. ${minutes}:00.`;
    } else if (!stolenWin && squash) {
      finishKind = "pin";
      finishAction.push(fill(pick(rng, PIN_COUNTS), { ...map, a: w.ringName, b: l.ringName }));
      result = `${w.ringName} pinned ${l.ringName}${w.finisher ? ` after the ${w.finisher}` : ""}. Squash. ${minutes}:00.`;
    } else if (!stolenWin) {
      finishKind = "pin";
      finishAction.push(fill(pick(rng, PIN_COUNTS), { ...map, a: w.ringName, b: l.ringName }));
      result = `${w.ringName} pinned ${l.ringName}${w.finisher ? ` after the ${w.finisher}` : ""}. ${minutes}:00.`;
    }
    if (titleName) {
      finishAction.push(`The ${titleName} is going home with ${w.ringName}.`);
    }
  }
  if (want("post-match")) pushSpot(finishAction, "post-match");

  return {
    opening,
    body,
    nears,
    finishAction,
    result,
    finishKind,
    map,
    face,
    heel,
    spotsHit,
    stolen: spotsHit.includes("stolen-finish"),
    bled: spotsHit.includes("blood"),
  };
}


