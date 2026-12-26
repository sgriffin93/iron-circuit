import { chance, mulberry32, pick } from "./rng";
import type { GameSave, LookId, SpotId, Wrestler } from "./types";
import { playerOf } from "./world";

function money(n: number) {
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}

export interface SceneChoice {
  id: string;
  label: string;
  sub?: string;
  disabled?: boolean;
  accent?: boolean;
}

export interface ScenePerson {
  id: string;
  lookId: LookId;
  hue: number;
  name: string;
  bubble?: string;
  urgent?: boolean;
  flip?: boolean;
}

export interface SceneView {
  spot: SpotId;
  title: string;
  place: string;
  when: string;
  bg: string;
  speaker: string | null;
  text: string;
  people: ScenePerson[];
  choices: SceneChoice[];
}

const STUDENTS = ["riley-dunn", "mara-vale", "jonah-pike", "chris-lane"];

function rngFor(s: GameSave, salt: number) {
  return mulberry32((s.seed + s.week * 9176 + salt) >>> 0);
}

function rel(s: GameSave, id: string) {
  return s.relations[id] ?? 0;
}

function alive(s: GameSave, id: string) {
  const w = s.wrestlers[id];
  return !!w && w.injuredWeeks === 0;
}

function person(w: Wrestler, extra: Partial<ScenePerson> = {}): ScenePerson {
  return {
    id: w.id,
    lookId: w.lookId,
    hue: w.hue,
    name: w.ringName,
    ...extra,
  };
}

export function spotBg(spot: SpotId) {
  switch (spot) {
    case "gym-floor":
      return "/sprites/bg/gym-floor.jpg";
    case "gym-iron":
      return "/sprites/bg/gym-iron.jpg";
    case "gym-office":
      return "/sprites/bg/gym-office.jpg";
    case "gym-locker":
      return "/sprites/bg/gym-locker.jpg";
    case "motel":
      return "/sprites/bg/motel.jpg";
    case "venue-back":
      return "/sprites/bg/venue-back.jpg";
    case "venue-curtain":
      return "/sprites/bg/ring.jpg";
    case "arena-back":
      return "/sprites/bg/arena-back.jpg";
  }
}

export function spotTitle(spot: SpotId) {
  switch (spot) {
    case "gym-floor":
      return "The gym floor";
    case "gym-iron":
      return "The iron room";
    case "gym-office":
      return "Doc's office";
    case "gym-locker":
      return "The locker room";
    case "motel":
      return "A room off the interstate";
    case "venue-back":
      return "The back";
    case "venue-curtain":
      return "The curtain";
    case "arena-back":
      return "Gorilla";
  }
}

export function bodyFeel(player: Wrestler) {
  if (player.injuredWeeks > 0) return "you're hurt";
  if (player.condition >= 88) return "you feel loose";
  if (player.condition >= 70) return "a little sore";
  if (player.condition >= 48) return "your body is sore";
  if (player.condition >= 28) return "everything hurts";
  return "you should not be standing";
}

export function fameFeel(player: Wrestler) {
  if (player.popularity < 10) return "unknown in the gym";
  if (player.popularity < 22) return "a name in the gym";
  if (player.popularity < 40) return "known on the independents";
  if (player.popularity < 58) return "regional television";
  if (player.popularity < 78) return "a national name";
  return "a name the world already chants";
}

export function clockFeel(spot: SpotId) {
  if (spot.startsWith("gym")) return "morning";
  if (spot === "motel") return "late";
  if (spot === "venue-curtain" || spot === "arena-back") return "bell time";
  return "night";
}

export function whenLine(s: GameSave) {
  const d = new Date(Date.UTC(s.year, 0, 1 + (s.week - 1) * 7));
  const weekday = d.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return `${weekday} ${clockFeel(s.spot)}`;
}

function placeName(s: GameSave) {
  const player = playerOf(s);
  if (s.spot.startsWith("gym")) return "Iron Valley Academy";
  if (s.spot === "motel") {
    if (s.phase === "school") return "The cot in the back";
    if (s.phase === "contracted") return "A hotel";
    return "A motel";
  }
  const offer = s.offers[0];
  const promo = offer ? s.promotions[offer.promotionId] : player?.contract?.promotionId
    ? s.promotions[player.contract.promotionId]
    : null;
  if (s.spot === "arena-back") return promo?.name ?? "Television";
  return promo?.name ?? "A hall";
}

function offerVs(s: GameSave, id: string) {
  return s.offers.find((o) => o.opponentId === id);
}

function peopleAt(s: GameSave): ScenePerson[] {
  const rng = rngFor(s, s.spot.length * 13);
  const out: ScenePerson[] = [];
  const take = (id: string, extra: Partial<ScenePerson> = {}) => {
    const w = s.wrestlers[id];
    if (!w || w.isPlayer || !alive(s, id)) return;
    if (out.some((p) => p.id === id)) return;
    out.push(person(w, extra));
  };

  if (s.pendingContract && (s.spot === "motel" || s.spot === "venue-back" || s.spot === "arena-back")) {
    out.push({
      id: "booker",
      lookId: "veteran",
      hue: 20,
      name: "A man in a jacket",
      bubble: "He didn't sit down.",
      urgent: true,
    });
  }

  if (s.spot === "gym-office") {
    take("doc-crowe", { bubble: "The chair creaks." });
    if (chance(rng, 0.35)) take("mara-vale", { bubble: "Waiting on notes.", flip: true });
    return out.slice(0, 3);
  }

  if (s.spot === "gym-iron") {
    take("jonah-pike", { bubble: "Plates in the air.", urgent: !!offerVs(s, "jonah-pike") });
    if (chance(rng, 0.5)) take("mara-vale", { bubble: "Quiet sets.", flip: true });
    if (chance(rng, 0.4)) take("chris-lane", { bubble: "Looking at himself.", flip: true });
    return out.slice(0, 3);
  }

  if (s.spot === "gym-locker") {
    const pool = STUDENTS.filter((id) => alive(s, id));
    const n = Math.min(pool.length, 2 + (chance(rng, 0.5) ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const id = pool[(s.week + i * 3) % pool.length]!;
      take(id, {
        bubble: id === "chris-lane" ? "Hair, then tape." : "Ice on something.",
        urgent: !!offerVs(s, id),
        flip: i % 2 === 1,
      });
    }
    return out.slice(0, 3);
  }

  if (s.spot === "gym-floor") {
    if (s.week % 2 === 1 || !s.introSeen) take("doc-crowe", { bubble: "Watching the chain." });
    take("riley-dunn", { bubble: "Always bouncing.", urgent: !!offerVs(s, "riley-dunn"), flip: true });
    if (alive(s, "mara-vale")) take("mara-vale", { bubble: "Stretching." });
    if (out.length < 3 && alive(s, "jonah-pike")) take("jonah-pike", { bubble: "Waiting on a spot.", flip: true });
    if (out.length < 3 && chance(rng, 0.45)) take("chris-lane", { bubble: "Clean gear." });
    return out.slice(0, 3);
  }

  if (s.spot === "venue-curtain") {
    const o = s.offers[0];
    if (o) take(o.opponentId, { bubble: "Already sweating.", urgent: true });
    return out.slice(0, 2);
  }

  if (s.spot === "venue-back" || s.spot === "arena-back") {
    for (const o of s.offers) {
      take(o.opponentId, {
        bubble: o.stipulation === "title" ? "The belt is in the room." : "Looking through you.",
        urgent: true,
        flip: out.length % 2 === 1,
      });
    }
    if (s.lastAct?.opponentId) take(s.lastAct.opponentId, { bubble: "Still here." });
    const promoId =
      s.offers[0]?.promotionId ??
      playerOf(s)?.contract?.promotionId ??
      (s.phase === "indie" ? "frontier" : "iva");
    const roster = (s.promotions[promoId]?.rosterIds ?? []).filter((id) => alive(s, id) && id !== s.playerId);
    for (const id of roster) {
      if (out.length >= 3) break;
      if (chance(rng, 0.45)) take(id, { bubble: pick(rng, ["Taping wrists.", "On the phone.", "Half asleep."]), flip: true });
    }
    return out.slice(0, 3);
  }

  // motel
  if (s.lastAct?.opponentId && chance(rng, 0.4)) {
    take(s.lastAct.opponentId, { bubble: "Sharing the ice machine." });
  }
  if (out.length < 2) {
    const road = Object.values(s.wrestlers).filter(
      (w) => !w.isPlayer && w.injuredWeeks === 0 && !w.contract?.exclusive && w.popularity < 50,
    );
    if (road.length && chance(rng, 0.55)) {
      const w = pick(rng, road);
      take(w.id, { bubble: "Another bag by the door.", flip: true });
    }
  }
  return out.slice(0, 3);
}

function walkChoices(s: GameSave): SceneChoice[] {
  const hurt = (playerOf(s)?.injuredWeeks ?? 0) > 0;
  const c: SceneChoice[] = [];
  const go = (id: SpotId, label: string, sub?: string) => {
    if (s.spot !== id) c.push({ id: `walk:${id}`, label, sub });
  };

  if (s.phase === "school") {
    go("gym-floor", "The gym floor", "Mats and ropes.");
    go("gym-iron", "The iron room", hurt ? "Not today." : "Plates.");
    go("gym-locker", "The locker room", "Ice and tape.");
    go("gym-office", "Doc's office");
  } else if (s.phase === "indie") {
    go("motel", "The room");
    go("venue-back", "The hall", s.offers.length ? "They're waiting." : "No date tonight.");
    if (s.offers.length) go("venue-curtain", "The curtain");
  } else {
    go("motel", "The hotel");
    go("arena-back", "Gorilla", s.offers.length ? "You're on the card." : "Not on the card.");
    if (s.offers.length) go("venue-curtain", "The curtain");
  }
  return c;
}

function workChoices(s: GameSave): SceneChoice[] {
  const player = playerOf(s);
  const hurt = !player || player.injuredWeeks > 0;
  const c: SceneChoice[] = [];
  const train = (id: string, label: string, sub: string) => {
    c.push({ id: `train:${id}`, label, sub, disabled: hurt, accent: !hurt });
  };

  if (s.spot === "gym-floor") {
    train("technical", "Get on the mat", "Chain wrestling.");
    train("aerial", "Climb the corner", "Don't miss the rotation.");
  }
  if (s.spot === "gym-iron") {
    train("power", "Load the bar", "Squats, rows, slams.");
    train("roadwork", "Out the back door", "Dawn miles.");
  }
  if (s.spot === "gym-locker") {
    train("promo", "The mirror", "Practice the promo.");
    train("psych", "Ask someone to talk finishes", "When to rest. When to go.");
    c.push({
      id: "rest",
      label: hurt ? "Sit down." : "Ice and leftovers",
      sub: "Condition comes back.",
      accent: hurt,
    });
    if (!hurt) c.push({ id: "hang", label: "Sit with the others" });
  }
  if (s.spot === "gym-office" && s.schoolProgress >= 100 && !s.schoolGraduated) {
    c.push({ id: "graduate", label: "Take the handshake", sub: "Once.", accent: true });
  }
  if (s.spot === "motel") {
    train("roadwork", "Run the parking lot", "Miles.");
    train("promo", "Cut one to the dumpster", "Practice the promo.");
    c.push({ id: "rest", label: "Sleep" });
    if (!hurt) c.push({ id: "hang", label: "Find a bar" });
    c.push({ id: "talk:dirt", label: "The dirt on TV", sub: "Somebody else's main event." });
  }
  if (s.spot === "venue-back" || s.spot === "arena-back") {
    train("psych", "Walk the finish", "Before the bell.");
    if (!s.offers.length) {
      c.push({ id: "rest", label: "Take the week", sub: "Not on the card." });
    }
  }
  if (s.spot === "venue-curtain") {
    const o = s.offers[0];
    if (o) {
      const opp = s.wrestlers[o.opponentId];
      c.push({
        id: `book:${o.id}`,
        label: "Through the curtain",
        sub: `vs ${opp?.ringName ?? "somebody"} · ${o.showName}`,
        accent: true,
        disabled: hurt,
      });
    }
  }
  return c;
}

function bookChoices(s: GameSave): SceneChoice[] {
  if (s.spot === "venue-curtain") return [];
  const hurt = (playerOf(s)?.injuredWeeks ?? 0) > 0;
  return s.offers.map((o) => {
    const opp = s.wrestlers[o.opponentId];
    const promo = s.promotions[o.promotionId];
    const title = o.titleId ? s.titles[o.titleId] : null;
    return {
      id: `book:${o.id}`,
      label: s.phase === "school" ? `Spar ${opp?.ringName}` : `Work ${o.showName}`,
      sub: [
        promo?.shortName,
        opp?.ringName,
        title ? title.name : o.stipulation,
        o.payday ? money(o.payday) : "experience",
      ]
        .filter(Boolean)
        .join(" · "),
      accent: true,
      disabled: hurt,
    };
  });
}

function atmosphere(s: GameSave, people: ScenePerson[]): string {
  const player = playerOf(s);
  const name = player?.ringName ?? "kid";
  if (!s.introSeen && s.phase === "school") {
    return "The gym smells like liniment. A waiver is still in your bag.";
  }
  if (player && player.injuredWeeks > 0) {
    return `You're moving hurt. ${people[0]?.name ?? "Somebody"} notices.`;
  }
  if (s.money < 40) {
    return "The pocket is empty.";
  }
  if (s.lastAct?.kind === "match" && s.lastAct.won) {
    return `Last night is still in your shoulders. ${name} went over.`;
  }
  if (s.lastAct?.kind === "match" && s.lastAct.won === false) {
    return "You did the job.";
  }

  switch (s.spot) {
    case "gym-floor":
      return pick(rngFor(s, 2), [
        "Ropes ping. Someone misses a sit-out.",
        "The ring is older than half the room.",
        "Dust in the high windows. A radio in the corner.",
      ]);
    case "gym-iron":
      return "The plates are chipped.";
    case "gym-office":
      return "A metal desk, a VHS tower, a photograph.";
    case "gym-locker":
      return "Steam, tape, cheap cologne.";
    case "motel":
      return pick(rngFor(s, 3), [
        "The ice machine in the hall is loud.",
        "A title match on the TV. You are not in it.",
        "Someone else's boots by the door.",
      ]);
    case "venue-back":
      return "Cinder block. The curtain is up.";
    case "venue-curtain":
      return "Your music hits. You walk.";
    case "arena-back":
      return "Headsets. A producer who learned your name this morning.";
  }
}

function voice(s: GameSave, w: Wrestler, topic: "greet" | "you" | "circuit"): string {
  const player = playerOf(s)!;
  const r = rel(s, w.id);
  const last = s.lastAct;

  if (w.id === "doc-crowe") {
    if (!s.introSeen) {
      return "Waiver's signed. Everyone starts on the broom. Hit the iron or get on the floor.";
    }
    if (s.schoolProgress >= 100 && !s.schoolGraduated) {
      return "You're not embarrassing the room. Take the handshake and get out of my gym.";
    }
    if (player.injuredWeeks > 0) return "Sit down. Workers last.";
    if (topic === "circuit") {
      const n = s.news[0];
      return n
        ? `I watch hips. That said: ${n.headline}.`
        : "The independents will eat you if the fundamentals are bad.";
    }
    if (last?.kind === "match" && last.won) return "You went over. Don't get cute.";
    if (last?.kind === "match") return "You did the job. Come back heavier.";
    if (s.schoolProgress < 40) return "Your chain wrestling is a mess. Again.";
    return pick(rngFor(s, w.id.length), [
      "Hips. Always the hips.",
      "Get on the mat.",
      "Riley wants air. Mara wants blood. You want a job. Pick one.",
    ]);
  }

  if (w.id === "riley-dunn") {
    if (topic === "circuit") return "Pacific Coast called somebody who isn't us. The building stood up. I want that.";
    if (last?.opponentId === w.id && last.won) return "You got me. Rematch when my ribs are ribs.";
    if (last?.opponentId === w.id) return "I told you I had you. Doc still hated the moonsault.";
    if (offerVs(s, w.id)) return "Open mat. You and me.";
    if (r > 4) return "You look less like a tourist this week.";
    return pick(rngFor(s, 11), [
      "Doc said my moonsault looks like a falling ironing board. I'm still climbing.",
      "If we get out of here I'm buying a car that starts.",
      "You bounce? Helps the fear.",
    ]);
  }

  if (w.id === "mara-vale") {
    if (topic === "circuit") return "Titles move. People don't.";
    if (offerVs(s, w.id)) return "If we're sparring, don't take a holiday in the middle.";
    if (last?.opponentId === w.id && last.won) return "You were better today. Don't get used to it.";
    if (r > 5) return "Your stance is better. Keep it.";
    return pick(rngFor(s, 12), [
      "Don't talk to me while I'm stretching.",
      "Pretty Lane is going to get someone hurt with that hair.",
      "Doc's in. That's the mood.",
    ]);
  }

  if (w.id === "jonah-pike") {
    if (topic === "circuit") return "Frontier still books me on a week they forget. Honest money.";
    if (offerVs(s, w.id)) return "You want to go? I'll go. Don't bounce off me.";
    if (r > 4) return "You keep showing up. That's most of this job.";
    return pick(rngFor(s, 13), [
      "Spot me. I'll spot you.",
      "The iron room doesn't care about your gimmick.",
      "My old man says get a trade. This is the trade.",
    ]);
  }

  if (w.id === "chris-lane") {
    if (topic === "circuit") return "When they call, they'll want a face that reads on camera.";
    if (offerVs(s, w.id)) return "Don't mess up my hair.";
    return pick(rngFor(s, 14), [
      "You're staring.",
      "I was born for television. This gym is a hallway.",
      "If Doc asks, I was working.",
    ]);
  }

  if (topic === "circuit") {
    const n = s.news.find((x) => x.kind !== "player") ?? s.news[0];
    if (n) {
      if (w.alignment === "heel") return `You hear about ${n.headline}? None of it is you.`;
      return `You catch ${n.headline}?`;
    }
    return "Quiet week. That's when people get signed.";
  }

  if (last?.opponentId === w.id && last.won) {
    return w.alignment === "heel"
      ? "You got lucky. Don't make it a habit."
      : "Good match. I'll be heavier next time.";
  }
  if (last?.opponentId === w.id) {
    return w.alignment === "heel"
      ? "I carried you. The crowd still booed me."
      : "You made me look good. I won't forget that.";
  }
  if (last?.kind === "match" && last.won && w.alignment === "heel") {
    return `${player.ringName} over. House-show noise.`;
  }
  if (r > 6) {
    return `You look ${player.condition > 70 ? "ready" : "cooked"}. I've got tape if you need it.`;
  }
  if (w.alignment === "heel") {
    return pick(rngFor(s, w.popularity), [
      "Don't crowd me.",
      "You're in my light.",
      "If they booked you, they booked a problem.",
    ]);
  }
  return pick(rngFor(s, w.age), [
    "You working tonight? Eat something either way.",
    "The ring's small. The parking lot is smaller.",
    "You look like you haven't slept. That's the job.",
  ]);
}

function talkView(s: GameSave, talkId: string): Pick<SceneView, "speaker" | "text" | "choices"> {
  const leave: SceneChoice = { id: "leave", label: "Step back" };

  if (talkId === "dirt") {
    const lines = s.news.slice(0, 4).map((n) => n.headline);
    return {
      speaker: "The dirt sheets",
      text: lines.length
        ? lines.map((h) => `· ${h}`).join("\n")
        : "A quiet week.",
      choices: [leave, ...walkChoices(s).slice(0, 2)],
    };
  }

  if (talkId === "booker") {
    const deal = s.pendingContract;
    const promo = deal ? s.promotions[deal.promotionId] : null;
    return {
      speaker: promo ? `${promo.shortName} office` : "A man in a jacket",
      text: deal
        ? `${promo?.name ?? "They"} want you exclusive. ${deal.weeks} weeks. ${money(deal.weeklyPay)} a week. The independents stop if you sign. ${promo?.description ?? ""}`
        : "He looks at his phone and forgets you. The offer is already a rumor.",
      choices: deal
        ? [
            { id: "sign", label: "Sign the paper", sub: "The independents stop.", accent: true },
            { id: "pass", label: "Keep the independents", sub: "They'll remember." },
            leave,
          ]
        : [leave],
    };
  }

  const w = s.wrestlers[talkId];
  if (!w) {
    return { speaker: null, text: "They're already gone.", choices: [leave] };
  }

  const player = playerOf(s);
  const offer = offerVs(s, w.id);
  const choices: SceneChoice[] = [];

  if (offer) {
    choices.push({
      id: `book:${offer.id}`,
      label: s.phase === "school" ? "Let's go" : "Tonight, then",
      sub: offer.stipulation === "title" ? "Title match." : offer.showName,
      accent: true,
      disabled: (player?.injuredWeeks ?? 0) > 0,
    });
  }
  choices.push({ id: `ask:${w.id}`, label: "What's the dirt?", sub: "The circuit." });
  if (w.id === "doc-crowe" && s.schoolProgress >= 100 && !s.schoolGraduated) {
    choices.push({ id: "graduate", label: "I'm ready", sub: "Then you're out.", accent: true });
  }
  if (!s.introSeen && w.id === "doc-crowe") {
    choices.unshift({ id: "ack", label: "Understood", accent: true });
  }
  choices.push(leave);

  return {
    speaker: w.ringName,
    text: voice(s, w, "greet"),
    choices,
  };
}

function askDirt(s: GameSave, id: string): string {
  const w = s.wrestlers[id];
  if (!w) return "Nobody answers.";
  return voice(s, w, "circuit");
}

export function buildScene(s: GameSave, talkId: string | null): SceneView {
  const people = peopleAt(s);
  const player = playerOf(s);
  const base = {
    spot: s.spot,
    title: spotTitle(s.spot),
    place: placeName(s),
    when: whenLine(s),
    bg: spotBg(s.spot),
    people,
  };

  if (talkId?.startsWith("ask:")) {
    const id = talkId.slice(4);
    const w = s.wrestlers[id];
    return {
      ...base,
      speaker: w?.ringName ?? null,
      text: askDirt(s, id),
      choices: [
        { id: `talk:${id}`, label: "Back to them" },
        { id: "leave", label: "Step back" },
      ],
    };
  }

  if (talkId) {
    const t = talkView(s, talkId);
    return { ...base, ...t };
  }

  const choices: SceneChoice[] = [];
  if (s.spot === "gym-office" && people.some((p) => p.id === "doc-crowe") && !s.introSeen) {
    return {
      ...base,
      ...talkView(s, "doc-crowe"),
    };
  }

  choices.push(...bookChoices(s));
  choices.push(...workChoices(s));
  if (people.some((p) => p.id === "booker")) {
    choices.push({
      id: "talk:booker",
      label: "The man in the jacket",
      sub: "He has an offer.",
      accent: true,
    });
  }
  const walks = walkChoices(s);
  choices.push(...walks);
  if (s.spot !== "motel") {
    choices.push({ id: "talk:dirt", label: "Listen to the room", sub: "Gossip." });
  }

  // keep the list readable
  const seen = new Set<string>();
  const unique = choices.filter((c) => {
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });

  let text = atmosphere(s, people);
  if (player && s.spot === "gym-office" && s.schoolProgress >= 100 && !s.schoolGraduated) {
    text = "Doc is standing.";
  }

  return {
    ...base,
    speaker: null,
    text,
    choices: unique.slice(0, 9),
  };
}

export function defaultSpot(s: {
  phase: GameSave["phase"];
  offers: GameSave["offers"];
}): SpotId {
  if (s.phase === "school") return "gym-floor";
  if (s.offers.length) return s.phase === "contracted" ? "arena-back" : "venue-back";
  return "motel";
}

export function settleSpot(s: GameSave) {
  const player = playerOf(s);
  if (player && player.injuredWeeks > 0) {
    s.spot = s.phase === "school" ? "gym-locker" : "motel";
    return;
  }
  s.spot = defaultSpot(s);
}

export function bumpRelation(s: GameSave, id: string, n: number) {
  if (!id || id === "booker" || id === "dirt" || !s.wrestlers[id]) return;
  const cur = s.relations[id] ?? 0;
  s.relations[id] = Math.max(-50, Math.min(50, cur + n));
}

export function laterTitle(s: GameSave) {
  if (s.lastAct?.kind === "match") return s.lastAct.won ? "You went over" : "You did the job";
  if (s.lastAct?.kind === "train") return "The week in the room";
  if (s.lastAct?.kind === "rest") return "You took the week";
  if (s.lastAct?.kind === "hang") return "A night off the clock";
  if (s.lastAct?.kind === "graduate") return "Out of the valley";
  if (s.lastAct?.kind === "sign") return "You signed";
  return "The week turns";
}

export function laterPrompt(s: GameSave) {
  if (s.phase === "school") return "Walk back in";
  if (s.spot === "motel") return "Wake up";
  if (s.offers.length) return "Walk in";
  return "Keep going";
}
