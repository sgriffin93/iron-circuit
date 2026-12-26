import { MOVES } from "./data";
import { chance, clamp, irand, uid } from "./rng";
import type {
  CombatMove,
  LogLine,
  MatchFighter,
  MatchState,
  MatchTutorial,
  StarAsk,
  Stipulation,
  Wrestler,
} from "./types";

function overall(w: Wrestler) {
  const s = w.stats;
  return (
    (s.power +
      s.technical +
      s.aerial +
      s.charisma +
      s.stamina +
      s.psychology +
      s.toughness) /
    7
  );
}

function line(text: string, beat: LogLine["beat"] = "neutral"): LogLine {
  return { id: uid("log", Math.random), text, beat };
}

export const TUTORIAL_HINTS = [
  "Open Fight. Strike is cheap damage. Grapple is your signature.",
  "Skill. Rest Hold gets your gas back. High Risk if you want air like Riley.",
  "Psych. Promo fills Momentum. Limit needs a full gauge.",
  "Finish. Pin when they're cooked. Your finisher is Limit — bar must be full.",
  "Now work. Don't make me look at you twice.",
] as const;

function tutorialFor(opponent: Wrestler, stipulation: Stipulation): MatchTutorial | null {
  if (stipulation === "spar" && opponent.id === "riley-dunn") {
    return { step: 0, dismissed: false };
  }
  return null;
}

export function startMatch(opts: {
  player: Wrestler;
  opponent: Wrestler;
  promotionId: string;
  showName: string;
  stipulation: Stipulation;
  titleId: string | null;
  payday: number;
  rng: () => number;
  apron?: string;
  bookedFinish?: StarAsk | null;
}): MatchState {
  const { player, opponent, rng } = opts;
  const crowd =
    opts.stipulation === "spar"
      ? 25
      : clamp(
          28 +
            player.popularity * 0.25 +
            opponent.popularity * 0.35 +
            (opts.stipulation === "title" ? 18 : 0) +
            irand(rng, -6, 8),
          12,
          92,
        );
  const hp = opts.stipulation === "spar" ? 72 : 100;
  const tutorial = tutorialFor(opponent, opts.stipulation);
  const coach = opts.apron;
  const opener =
    opts.stipulation === "spar"
      ? tutorial
        ? coach
          ? `Open mat. You vs ${opponent.ringName}. ${coach} leans on the ropes. "Show me you heard a word I said."`
          : `Open mat. You vs ${opponent.ringName}. Doc leans on the ropes. "Show me you heard a word I said."`
        : coach
          ? `Open mat. You vs ${opponent.ringName}. ${coach} is on the apron.`
          : `Open mat. You vs ${opponent.ringName}. Doc is watching from the ropes.`
      : opts.stipulation === "title"
        ? `Title match. You vs ${opponent.ringName}. The building already knows.`
        : coach
          ? `Bell. You vs ${opponent.ringName}. ${coach} already said the finish.`
          : `Bell. You vs ${opponent.ringName}. The crowd leans in.`;

  return {
    promotionId: opts.promotionId,
    showName: opts.showName,
    stipulation: opts.stipulation,
    titleId: opts.titleId,
    player: {
      wrestlerId: player.id,
      health: hp,
      stamina: 100,
      heat: 18,
      momentum: 10,
      dazed: false,
      offense: 0,
    },
    opponent: {
      wrestlerId: opponent.id,
      health: hp,
      stamina: 100,
      heat: 16,
      momentum: 10,
      dazed: false,
      offense: 0,
    },
    crowd,
    turn: "player",
    log: tutorial
      ? [line(opener, "big"), line(`Doc: ${TUTORIAL_HINTS[0]}`, "neutral")]
      : [line(opener, "big")],
    anim: { kind: "idle", actor: "player", impact: 0 },
    over: false,
    winnerId: null,
    finish: null,
    quality: 40,
    nearFalls: 0,
    payday: opts.payday,
    waiting: false,
    tutorial,
    bookedFinish: opts.bookedFinish ?? null,
  };
}

function sideOf(m: MatchState, actor: "player" | "opponent"): MatchFighter {
  return actor === "player" ? m.player : m.opponent;
}

function otherOf(m: MatchState, actor: "player" | "opponent"): MatchFighter {
  return actor === "player" ? m.opponent : m.player;
}

function reversalChance(
  atk: Wrestler,
  def: Wrestler,
  atkF: MatchFighter,
  defF: MatchFighter,
  move: CombatMove,
) {
  let p =
    0.07 +
    (def.stats.psychology - atk.stats.psychology) * 0.0018 +
    (def.stats.technical - atk.stats.technical) * 0.0012;
  if (defF.stamina < 18) p *= 0.45;
  if (atkF.offense >= 3) p += 0.04;
  if (move === "highrisk") p += 0.1;
  if (move === "finisher") p += 0.05;
  if (move === "hold" || move === "taunt") p *= 0.35;
  return clamp(p, 0.02, 0.38);
}

function advanceTutorial(match: MatchState, move: CombatMove, actor: "player" | "opponent") {
  if (actor !== "player" || !match.tutorial || match.tutorial.dismissed || match.tutorial.step >= 4) return;
  const cmd = MOVES[move].command;
  const { step } = match.tutorial;
  let next = step;
  if (step === 0 && cmd === "fight") next = 1;
  else if (step === 1 && cmd === "skill") next = 2;
  else if (step === 2 && cmd === "psych") next = 3;
  else if (step === 3 && cmd === "finish") next = 4;
  if (next !== step) {
    match.tutorial = { ...match.tutorial, step: next };
    const hint = TUTORIAL_HINTS[next];
    if (hint) {
      match.log = [...match.log, line(`Doc: ${hint}`, "neutral")];
    }
  }
}

function fillMomentum(f: MatchFighter, amount: number) {
  f.momentum = clamp((f.momentum ?? 0) + amount, 0, 100);
}

function readyLine(before: number, after: number, you: boolean, name: string): LogLine | null {
  if (before < 100 && after >= 100) {
    return line(
      you ? "MOMENTUM. Your finisher is live." : `MOMENTUM. ${name} can hit the big one.`,
      "big",
    );
  }
  return null;
}

function dmg(base: number, rng: () => number) {
  return Math.round(base * (0.82 + rng() * 0.36));
}

export function applyMove(
  match: MatchState,
  wrestlers: Record<string, Wrestler>,
  actor: "player" | "opponent",
  move: CombatMove,
  rng: () => number,
): MatchState {
  if (match.over) return match;
  const atkW = wrestlers[sideOf(match, actor).wrestlerId];
  const defW = wrestlers[otherOf(match, actor).wrestlerId];
  if (!atkW || !defW) return match;

  const next: MatchState = {
    ...match,
    player: { ...match.player, momentum: match.player.momentum ?? 0 },
    opponent: { ...match.opponent, momentum: match.opponent.momentum ?? 0 },
    log: match.log.slice(-10),
    anim: { ...match.anim },
    tutorial: match.tutorial ? { ...match.tutorial } : null,
  };
  const atk = sideOf(next, actor);
  const def = otherOf(next, actor);
  const atkName = atkW.ringName;
  const defName = defW.ringName;
  const atkYou = actor === "player";

  if (move === "draw") {
    const booked = next.bookedFinish === "draw";
    const worked = next.log.length >= 4;
    if (!booked || !worked) {
      next.log = [
        ...next.log,
        line(
          !booked
            ? "Nobody booked a draw."
            : atkYou
              ? "Too early to wave it off. Work a little first."
              : `${atkName} looks at the ref. Too early.`,
          "neutral",
        ),
      ];
      next.anim = { kind: "taunt", actor, impact: 0 };
      next.turn = actor === "player" ? "opponent" : "player";
      return next;
    }
    next.over = true;
    next.winnerId = null;
    next.finish = "draw";
    next.quality = clamp(next.quality + 6, 20, 100);
    next.log = [...next.log, line("Time limit. The ref waves it off. Nobody goes over.", "big")];
    next.anim = { kind: "hold", actor, impact: 0 };
    next.turn = actor;
    return next;
  }

  const cost = MOVES[move].stamina;
  advanceTutorial(next, move, actor);

  if (atk.stamina < Math.max(4, cost - 6) && move !== "hold" && move !== "taunt") {
    next.log = [
      ...next.log,
      line(atkYou ? "You're blowing up. The gas is gone." : `${atkName} is blowing up. The gas is gone.`, "bad"),
    ];
    atk.stamina = clamp(atk.stamina + 8, 0, 100);
    atk.offense = 0;
    next.anim = { kind: "hold", actor, impact: 0 };
    next.turn = actor === "player" ? "opponent" : "player";
    next.quality = clamp(next.quality - 2, 10, 100);
    return next;
  }

  if (
    (move === "finisher" && atk.momentum < 100) ||
    (move === "pin" && def.health > 58 && !def.dazed && atk.offense < 2) ||
    (move === "submit" && def.health > 62 && atkW.stats.technical < 55)
  ) {
    // still allowed, just worse odds — handled below
  }

  const rev = reversalChance(atkW, defW, atk, def, move);
  if (move !== "pin" && move !== "submit" && chance(rng, rev)) {
    const d = dmg(7 + defW.stats.technical * 0.08, rng);
    atk.health = clamp(atk.health - d, 0, 100);
    atk.stamina = clamp(atk.stamina - 10, 0, 100);
    def.heat = clamp(def.heat + 8, 0, 100);
    fillMomentum(def, 14);
    fillMomentum(atk, 6);
    atk.offense = 0;
    def.offense += 1;
    next.crowd = clamp(next.crowd + 4, 0, 100);
    next.quality = clamp(next.quality + 4, 10, 100);
    next.log = [
      ...next.log,
      line(
        atkYou
          ? `${defName} reverses it! You eat the counter.`
          : `${defName} reverses it! ${atkName} eats the counter.`,
        "bad",
      ),
    ];
    next.anim = { kind: "reverse", actor, impact: irand(rng, 1, 4) };
    next.turn = actor === "player" ? "opponent" : "player";
    return finishCheck(next, wrestlers, rng);
  }

  atk.stamina = clamp(atk.stamina - cost, 0, 100);

  if (move === "taunt") {
    const pop = 6 + atkW.stats.charisma * 0.12 + (atkW.alignment === "heel" ? 3 : 0);
    atk.heat = clamp(atk.heat + pop, 0, 100);
    const momBefore = atk.momentum;
    fillMomentum(atk, 10);
    next.crowd = clamp(next.crowd + pop * 0.6, 0, 100);
    atk.stamina = clamp(atk.stamina + 6, 0, 100);
    atk.offense = Math.max(0, atk.offense - 1);
    const ready = readyLine(momBefore, atk.momentum, atkYou, atkName);
    next.log = [
      ...next.log,
      line(
        atkYou
          ? atkW.alignment === "heel"
            ? "You work the crowd. Heat, thick as smoke."
            : "You fire the building up."
          : atkW.alignment === "heel"
            ? `${atkName} works the crowd. Heat, thick as smoke.`
            : `${atkName} fires the building up.`,
        "good",
      ),
      ...(ready ? [ready] : []),
    ];
    next.anim = { kind: "taunt", actor, impact: 0 };
    next.quality = clamp(next.quality + 2, 10, 100);
    next.turn = actor === "player" ? "opponent" : "player";
    return next;
  }

  if (move === "hold") {
    const drain = 8 + atkW.stats.technical * 0.1 + atkW.stats.psychology * 0.06;
    def.stamina = clamp(def.stamina - drain, 0, 100);
    def.health = clamp(def.health - dmg(3 + atkW.stats.technical * 0.04, rng), 0, 100);
    atk.stamina = clamp(atk.stamina + 12 + atkW.stats.psychology * 0.05, 0, 100);
    atk.heat = clamp(atk.heat + 5, 0, 100);
    const momBefore = atk.momentum;
    fillMomentum(atk, 6);
    fillMomentum(def, 4);
    atk.offense += 1;
    next.crowd = clamp(next.crowd + (atk.offense >= 2 ? 2 : -1), 0, 100);
    const ready = readyLine(momBefore, atk.momentum, atkYou, atkName);
    next.log = [
      ...next.log,
      line(
        atkYou
          ? `You wrench a hold. ${defName} is stuck in the grind.`
          : `${atkName} wrenches a hold. You are stuck in the grind.`,
        "neutral",
      ),
      ...(ready ? [ready] : []),
    ];
    next.anim = { kind: "hold", actor, impact: 0 };
    next.quality = clamp(next.quality + 3, 10, 100);
    next.turn = actor === "player" ? "opponent" : "player";
    return next;
  }

  if (move === "pin" || move === "submit") {
    return attemptFinish(next, wrestlers, actor, move, rng);
  }

  let base = 0;
  let miss = 0;
  let heatGain = 6;
  let crowdGain = 3;
  let anim: MatchAnimKind = "charge";
  let text = "";

  if (move === "strike") {
    base = 7 + atkW.stats.power * 0.09 + atkW.stats.aerial * 0.03;
    heatGain = 5;
    text = atkYou ? `You pepper ${defName} with strikes.` : `${atkName} peppers you with strikes.`;
  } else if (move === "grapple") {
    base =
      9 +
      atkW.stats.power * 0.08 +
      atkW.stats.technical * 0.1 -
      defW.stats.technical * 0.03;
    heatGain = 7;
    crowdGain = 4;
    const called = atkW.signatureMove ? `${atkW.signature} — ${atkW.signatureMove}` : atkW.signature;
    text = atkYou ? `You hit ${called}.` : `${atkName} hits ${called}.`;
  } else if (move === "highrisk") {
    miss = clamp(0.18 - atkW.stats.aerial * 0.0015 + (atk.stamina < 30 ? 0.12 : 0), 0.06, 0.4);
    base = 14 + atkW.stats.aerial * 0.16 + atkW.stats.power * 0.04;
    heatGain = 14;
    crowdGain = 10;
    anim = "finisher";
    text = atkYou ? "You climb. The whole building stands up." : `${atkName} climbs. The whole building stands up.`;
  } else {
    // finisher — limit break
    if (atk.momentum < 100) {
      next.log = [
        ...next.log,
        line(
          atkYou
            ? `You want the ${atkW.finisher}, but Momentum isn't there yet.`
            : `${atkName} wants the ${atkW.finisher}, but the gauge isn't there.`,
          "bad",
        ),
      ];
      atk.stamina = clamp(atk.stamina + 8, 0, 100);
      next.anim = { kind: "taunt", actor, impact: 0 };
      next.turn = actor === "player" ? "opponent" : "player";
      return next;
    }
    miss = 0.08;
    base = 22 + overall(atkW) * 0.16 + atk.heat * 0.04;
    heatGain = 8;
    crowdGain = 14;
    anim = "finisher";
    const called = atkW.finisherMove ? `${atkW.finisher} — ${atkW.finisherMove}` : atkW.finisher;
    text = atkYou ? `LIMIT — you hit ${called}!` : `LIMIT — ${atkName} hits ${called}!`;
  }

  if (miss && chance(rng, miss)) {
    atk.health = clamp(atk.health - irand(rng, 6, 12), 0, 100);
    atk.stamina = clamp(atk.stamina - 8, 0, 100);
    atk.heat = clamp(atk.heat - 8, 0, 100);
    atk.offense = 0;
    next.crowd = clamp(next.crowd - 6, 0, 100);
    next.quality = clamp(next.quality + 1, 10, 100);
    next.log = [
      ...next.log,
      line(
        atkYou
          ? `You miss the high spot! ${defName} is gifted a gift.`
          : `${atkName} misses the high spot! You are gifted a gift.`,
        "bad",
      ),
    ];
    next.anim = { kind: "hit", actor: actor === "player" ? "opponent" : "player", impact: 2 };
    next.turn = actor === "player" ? "opponent" : "player";
    return next;
  }

  const damage = dmg(base, rng);
  def.health = clamp(def.health - damage, 0, 100);
  def.stamina = clamp(def.stamina - damage * 0.35, 0, 100);
  atk.heat = clamp(atk.heat + heatGain, 0, 100);
  atk.offense += 1;
  const atkMom = atk.momentum;
  const defMom = def.momentum;
  if (move === "finisher") {
    atk.momentum = 0;
    def.dazed = true;
    def.offense = 0;
    fillMomentum(def, 10 + damage * 0.2);
    const called = atkW.finisherMove ? `${atkW.finisher} — ${atkW.finisherMove}` : atkW.finisher;
    text = atkYou
      ? `LIMIT — you hit ${called}! ${defName} is cooked.`
      : `LIMIT — ${atkName} hits ${called}! You are cooked.`;
  } else {
    fillMomentum(atk, 8 + damage * 0.3 + (move === "highrisk" ? 8 : 0));
    fillMomentum(def, 10 + damage * 0.55 + (def.health < 36 ? 8 : 0));
  }
  const readyAtk = move === "finisher" ? null : readyLine(atkMom, atk.momentum, atkYou, atkName);
  const readyDef = readyLine(defMom, def.momentum, !atkYou, defName);
  next.crowd = clamp(next.crowd + crowdGain + (atk.offense >= 3 ? 3 : 0), 0, 100);
  next.quality = clamp(
    next.quality + 2 + (move === "highrisk" || move === "finisher" ? 5 : 0),
    10,
    100,
  );
  next.log = [
    ...next.log,
    line(text, move === "finisher" ? "big" : "good"),
    ...(readyAtk ? [readyAtk] : []),
    ...(readyDef ? [readyDef] : []),
  ];
  next.anim = {
    kind: anim,
    actor,
    impact: irand(rng, 1, 4),
  };
  next.turn = actor === "player" ? "opponent" : "player";
  return finishCheck(next, wrestlers, rng);
}

type MatchAnimKind = MatchState["anim"]["kind"];

function attemptFinish(
  match: MatchState,
  wrestlers: Record<string, Wrestler>,
  actor: "player" | "opponent",
  kind: "pin" | "submit",
  rng: () => number,
): MatchState {
  const atk = sideOf(match, actor);
  const def = otherOf(match, actor);
  const atkW = wrestlers[atk.wrestlerId]!;
  const defW = wrestlers[def.wrestlerId]!;
  const atkName = atkW.ringName;
  const defName = defW.ringName;

  const will =
    def.health * 0.55 +
    defW.stats.toughness * 0.28 +
    def.heat * 0.12 +
    defW.condition * 0.08 +
    (kind === "submit" ? defW.stats.technical * 0.08 : 0);
  let need =
    48 -
    (def.dazed ? 10 : 0) -
    match.nearFalls * 3 -
    (atk.offense >= 3 ? 6 : 0) -
    (kind === "submit" ? atkW.stats.technical * 0.08 : 0);
  if (match.stipulation === "spar") need += 6;

  const atkYou = actor === "player";
  const kick = will > need + rng() * 14 && def.health > 8;

  if (kick) {
    match.nearFalls += 1;
    match.crowd = clamp(match.crowd + 8 + match.nearFalls * 2, 0, 100);
    match.quality = clamp(match.quality + 6, 10, 100);
    def.dazed = false;
    def.heat = clamp(def.heat + 10, 0, 100);
    fillMomentum(def, 18);
    fillMomentum(atk, 8);
    atk.offense = Math.max(0, atk.offense - 1);
    const count = match.nearFalls === 1 ? "TWO" : "TWO — again";
    match.log = [
      ...match.log,
      line(
        kind === "submit"
          ? atkYou
            ? `${defName} reaches the ropes! You have to break.`
            : "You reach the ropes. They have to break."
          : `Kickout! ${count}! This crowd is losing its mind.`,
        "big",
      ),
    ];
    match.anim = { kind: "kickout", actor, impact: 3 };
    match.turn = actor === "player" ? "opponent" : "player";
    return match;
  }

  match.over = true;
  match.winnerId = atk.wrestlerId;
  match.finish = kind;
  match.quality = clamp(match.quality + 8 + match.crowd * 0.08, 20, 100);
  match.log = [
    ...match.log,
    line(
      kind === "submit"
        ? atkYou
          ? `${defName} taps. You win by submission.`
          : "You tap. They win by submission."
        : atkYou
          ? `ONE. TWO. THREE. You win.`
          : `ONE. TWO. THREE. ${atkName} wins.`,
      "big",
    ),
  ];
  match.anim = { kind: "pin", actor, impact: 4 };
  match.turn = actor;
  return match;
}

function finishCheck(
  match: MatchState,
  wrestlers: Record<string, Wrestler>,
  rng: () => number,
): MatchState {
  for (const who of ["player", "opponent"] as const) {
    const f = sideOf(match, who);
    if (f.health <= 0) {
      match.over = true;
      match.winnerId = otherOf(match, who).wrestlerId;
      match.finish = "ko";
      const loserYou = who === "player";
      const loser = wrestlers[f.wrestlerId]?.ringName ?? "They";
      match.log = [
        ...match.log,
        line(loserYou ? "You cannot answer. Knockout." : `${loser} cannot answer. Knockout.`, "big"),
      ];
      return match;
    }
  }
  if (match.quality > 96 && chance(rng, 0.0001)) {
    /* noop — keep for future time-limit draws */
  }
  return match;
}

export function pickAiMove(
  match: MatchState,
  wrestlers: Record<string, Wrestler>,
  rng: () => number,
): CombatMove {
  const atk = match.opponent;
  const def = match.player;
  const w = wrestlers[atk.wrestlerId];
  if (!w) return "strike";

  if (atk.stamina < 16 && match.bookedFinish !== "draw") return "hold";
  if (match.bookedFinish === "draw" && match.log.length >= 6 && chance(rng, 0.35)) return "draw";
  if ((def.health < 24 || def.dazed) && atk.heat > 35 && chance(rng, 0.7)) {
    return w.stats.technical > 62 && chance(rng, 0.45) ? "submit" : "pin";
  }
  if (atk.momentum >= 100 && def.health < 72 && chance(rng, 0.8)) return "finisher";
  if (match.crowd < 38 && w.stats.charisma > 50 && chance(rng, 0.4)) return "taunt";
  if (w.style === "highflyer" && atk.stamina > 40 && chance(rng, 0.32)) return "highrisk";
  if (w.style === "technician" && chance(rng, 0.35)) return "hold";
  if (w.style === "powerhouse" && chance(rng, 0.45)) return "grapple";
  if (w.style === "brawler" && chance(rng, 0.5)) return "strike";
  return pickWeighted(rng, [
    ["strike", 3],
    ["grapple", 3],
    ["hold", 2],
    ["taunt", 1],
    ["highrisk", w.stats.aerial > 55 ? 2 : 1],
  ]);
}

function pickWeighted(rng: () => number, pairs: [CombatMove, number][]): CombatMove {
  const total = pairs.reduce((s, p) => s + p[1], 0);
  let n = rng() * total;
  for (const [m, w] of pairs) {
    n -= w;
    if (n <= 0) return m;
  }
  return "strike";
}

export function matchRatingLabel(q: number) {
  if (q >= 88) return "Instant classic";
  if (q >= 78) return "Great match";
  if (q >= 68) return "Good wrestling";
  if (q >= 55) return "Solid";
  if (q >= 42) return "Average";
  return "A slog";
}

export { overall };
