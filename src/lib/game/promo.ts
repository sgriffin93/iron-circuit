import { chance, pick } from "./rng";
import { phraseIsOver } from "./crowd-voice";
import { TEMP_LABEL, feudForSegment, feudTemp } from "./feuds";
import { managerOf } from "./teams";
import { heOf, himOf, hisOf } from "./types";
import { hasTrait } from "./personality";
import type { ShowCrew } from "./staff";
import type {
  AgentNote,
  AngleAim,
  AngleType,
  Feud,
  FeudBeat,
  GameSave,
  Promotion,
  Segment,
  Show,
  Staffer,
  Wrestler,
} from "./types";

export const ANGLE_TYPE_META: Record<AngleType, { label: string; blurb: string }> = {
  promo: {
    label: "Promo",
    blurb: "They take the mic.",
  },
  interview: {
    label: "Interview",
    blurb: "A question, then an answer.",
  },
  video: {
    label: "Video package",
    blurb: "A package. They don't have to be in the building.",
  },
  brawl: {
    label: "Brawl",
    blurb: "Almost no talking. Somebody gets jumped.",
  },
  hype: {
    label: "Hype",
    blurb: "Entrance, pyro, a line if they can talk.",
  },
  plug: {
    label: "Plug",
    blurb: "They talk the picture that's out, or the one coming.",
  },
};

export const ANGLE_AIM_META: Record<
  AngleAim,
  { label: string; desk: string; blurb: string }
> = {
  "get-over": {
    label: "Get over",
    desk: "Push",
    blurb: "Make this person look like somebody.",
  },
  heat: {
    label: "Get heat",
    desk: "Heat",
    blurb: "The crowd should want to throw something.",
  },
  "put-over": {
    label: "Put over",
    desk: "Push",
    blurb: "Talk someone else up.",
  },
  "advance-feud": {
    label: "Advance the feud",
    desk: "Story",
    blurb: "A chapter. Both sides should be booked.",
  },
  challenge: {
    label: "Challenge",
    desk: "Story",
    blurb: "Demand a match.",
  },
  insult: {
    label: "Cut them down",
    desk: "Heat",
    blurb: "Needs a target in the segment.",
  },
  "call-out": {
    label: "Call out",
    desk: "Story",
    blurb: "Ask them to come out. If they aren't booked, nobody answers.",
  },
  celebrate: {
    label: "Celebrate",
    desk: "Push",
    blurb: "Victory lap. Belt on the shoulder if they have one.",
  },
  debut: {
    label: "Debut",
    desk: "Push",
    blurb: "First look. Say the name.",
  },
  return: {
    label: "Return",
    desk: "Push",
    blurb: "They've been gone. The first line says why they're back.",
  },
};

export type MicBand = "mute" | "green" | "working" | "good" | "great";

export function micOf(w: Wrestler) {
  const phrase = w.catchphrase?.over ?? 0;
  return Math.max(
    1,
    Math.min(99, Math.round(w.stats.charisma * 0.62 + w.stats.psychology * 0.28 + Math.min(12, phrase * 0.1))),
  );
}

export function micBand(n: number): MicBand {
  if (n < 30) return "mute";
  if (n < 45) return "green";
  if (n < 58) return "working";
  if (n < 72) return "good";
  return "great";
}

export function angleAimOf(seg: Pick<Segment, "angleAim">): AngleAim {
  return seg.angleAim ?? "get-over";
}

export function beatToAngleAim(beat: FeudBeat): AngleAim {
  if (beat === "heat-a" || beat === "heat-b") return "heat";
  if (beat === "put-over-a" || beat === "put-over-b") return "put-over";
  if (beat === "blow-off") return "challenge";
  if (beat === "keep-strong") return "challenge";
  if (beat === "hold") return "advance-feud";
  return "advance-feud";
}

function say(name: string, line: string) {
  return `${name}: ${line}`;
}

function note(text: string, tone: AgentNote["tone"]): AgentNote {
  return { text, tone };
}

function cap(s: string) {
  if (!s) return s;
  return s.charAt(0)!.toUpperCase() + s.slice(1);
}

type SpeechMode = "promo" | "interview" | "reply" | "tape" | "hype";

type Ctx = {
  name: string;
  he: string;
  his: string;
  him: string;
  heCap: string;
  gimmick: string;
  phrase: string;
  finisher: string;
  hometown: string;
  signature: string;
  background: string;
  opp: string;
  oppHe: string;
  oppHis: string;
  oppHim: string;
  oppHeCap: string;
  oppGimmick: string;
  town: string;
  company: string;
  title: string;
  crowd: string;
  named: boolean;
};

function ctxFor(w: Wrestler, other: Wrestler | undefined, promo: Promotion, town: string, title: string | null): Ctx {
  const heel = w.alignment === "heel";
  const he = heOf(w);
  const oppHe = other ? heOf(other) : "they";
  return {
    name: w.ringName,
    he,
    his: hisOf(w),
    him: himOf(w),
    heCap: cap(he),
    gimmick: w.gimmick.replace(/^The /i, "the "),
    phrase: w.catchphrase?.text ?? "",
    finisher: w.finisher,
    hometown: w.hometown.split(",")[0] ?? w.hometown,
    signature: w.signature,
    background: w.background ?? "",
    opp: other?.ringName ?? "anybody",
    oppHe,
    oppHis: other ? hisOf(other) : "their",
    oppHim: other ? himOf(other) : "them",
    oppHeCap: other ? cap(heOf(other)) : "They",
    oppGimmick: other ? other.gimmick.replace(/^The /i, "the ") : "whatever that is",
    town,
    company: promo.shortName,
    title: title ?? "the title",
    crowd: heel ? "you people" : "this building",
    named: Boolean(other),
  };
}

function fill(tpl: string, c: Ctx) {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => (c as Record<string, string | boolean>)[k]?.toString() ?? "");
}

function lines(rng: () => number, c: Ctx, pool: string[], n: number) {
  const bag = [...pool];
  const out: string[] = [];
  for (let i = 0; i < n && bag.length; i++) {
    const iPick = Math.floor(rng() * bag.length);
    out.push(fill(bag.splice(iPick, 1)[0]!, c));
  }
  return out;
}

function shouldManagerSpeak(w: Wrestler, manager: Staffer | null, type: AngleType, rng: () => number) {
  if (!manager) return false;
  if (type === "brawl") return false;
  if (hasTrait(w, "mouthpiece")) return false;
  if (hasTrait(w, "quiet")) return true;
  const mic = micOf(w);
  if (mic >= 70) return false;
  if (mic < 38) return true;
  if (w.lookId === "monster" && mic < 55) return true;
  if (w.style === "powerhouse" && mic < 48) return true;
  if (w.alignment === "heel" && mic < 52 && chance(rng, 0.55)) return true;
  if (type === "interview" && mic < 46) return true;
  return false;
}

function managerFor(save: GameSave | undefined, w: Wrestler): Staffer | null {
  if (!save) return null;
  return managerOf(save, w.id);
}

function titleHeld(save: GameSave | undefined, w: Wrestler) {
  if (!save) return null;
  const t = Object.values(save.titles).find((x) => x.holderId === w.id);
  return t?.name ?? null;
}

function townOf(save: GameSave | undefined, show: Show, promo: Promotion) {
  const v = save?.venues[show.venueId];
  const raw = v?.city ?? promo.region;
  return raw.split(",")[0] ?? raw;
}

function bgOf(w: Wrestler) {
  return (w.background ?? "").toLowerCase();
}

function mutePool(w: Wrestler, aim: AngleAim, c: Ctx): string[] {
  if (aim === "challenge" && c.named) return [`{opp}.`, `{opp}. Yeah.`];
  if (aim === "call-out" && c.named) return [`{opp}. Come out.`, `{opp}.`];
  if (aim === "debut") return [`{name}.`, `{name}. Yeah.`];
  if (w.style === "highflyer") return ["I fly. That's all.", "Top rope. Yeah."];
  if (w.style === "powerhouse") return ["I'm strong.", "I lift. That's it."];
  if (w.style === "brawler") return ["I fight. I don't talk.", "Yeah. Fight."];
  if (w.catchphrase) return [`"${w.catchphrase.text}." Yeah.`];
  return [
    "Yeah. I'm here.",
    "I don't do this.",
    "That's all I got.",
    "They told me to talk. I don't know what to say.",
  ];
}

function greenOpen(w: Wrestler): string[] {
  const bg = bgOf(w);
  const out =
    w.alignment === "heel"
      ? [
          "You don't get it. You will.",
          "I'm better than this room.",
          "Laugh. I'll still be here.",
        ]
      : [
          "I work hard. I show up.",
          "I want a match. Let me go.",
          "I've been waiting on this.",
        ];
  if (w.style === "highflyer") {
    out.push("I go to the top.");
    out.push("I'm fast. That's the speech.");
  }
  if (w.style === "powerhouse") out.push("I'm strong. That's what they told me to say.");
  if (w.style === "brawler") out.push("I don't have a speech. I have hands.");
  if (bg.includes("gymnast")) out.push("I used to do gymnastics. Now I do this.");
  if (bg.includes("lifting")) out.push("I lift. Every week.");
  if (w.age <= 23) out.push("I'm young. Let me go.");
  return out;
}

function openPool(w: Wrestler, band: MicBand): string[] {
  if (band === "mute" || band === "green") return greenOpen(w);
  const extra: string[] = [];
  const bg = bgOf(w);
  if (w.alignment === "heel") {
    extra.push(
      "Shut up. I didn't ask {crowd} for a welcome.",
      "{town}. You paid to watch me.",
      "I don't like {crowd}. Never have.",
      "Boos already. Save some.",
    );
    if (w.style === "brawler") extra.push("I didn't come to wrestle pretty.");
    if (bg.includes("territory")) extra.push("I've talked in worse rooms than this.");
  } else if (w.alignment === "tweener") {
    extra.push(
      "The office put me here.",
      "Don't cheer. Don't boo. Listen.",
      "I don't care what you think. Watch what happens.",
    );
  } else {
    extra.push(
      "I didn't come out to waste the night.",
      "I heard this building on the way out.",
      "You want the truth. Here it is.",
      "I'll say it once.",
    );
    if (bg.includes("house-show") || bg.includes("circuit")) {
      extra.push("I work every town they send me to. Tonight it's this one.");
    }
  }
  if (w.lookId === "veteran") extra.push("I've been doing this longer than you.");
  if (w.age <= 23) extra.push("I'm the kid. Watch.");
  return extra;
}

function pointPool(aim: AngleAim, w: Wrestler): string[] {
  if (aim === "heat") {
    return w.alignment === "heel"
      ? [
          "I want {crowd} mad.",
          "You came to feel good. Wrong show.",
          "{town} doesn't pick who I am.",
          "If you leave happy, I didn't do my job.",
        ]
      : [
          "If you came to see me lose, wrong night.",
          "I'm not sitting down.",
          "Boo. I'll still be standing.",
        ];
  }
  if (aim === "put-over") {
    return [
      "{opp} is why I'm out here.",
      "Look at {opp}. {oppHeCap} can go.",
      "Talk about {opp} tomorrow. Not me.",
      "Don't clap for me. Clap for {opp}.",
    ];
  }
  if (aim === "advance-feud") {
    return [
      "This with {opp} isn't done.",
      "{opp} and me. That's the program.",
      "We've been circling. I'm done.",
      "You know the names. I'm here to move it.",
    ];
  }
  if (aim === "challenge") {
    return [
      "I want {opp} in this ring.",
      "Give me the match.",
      "Put {title} on the line.",
      "{opp}. A match.",
    ];
  }
  if (aim === "insult") {
    return [
      "{opp} is a look. {oppGimmick}.",
      "I've seen better than {opp} in a high school gym.",
      "{opp} talks like {oppHe}'s dangerous. {oppHeCap}'s not.",
      "{oppHeCap} thinks the building owes {oppHim}. It doesn't.",
    ];
  }
  if (aim === "call-out") {
    return [
      "{opp}. Come out. Don't hide.",
      "I'm not leaving until {opp} comes out.",
      "You back there? Walk.",
      "{opp}. I'm waiting.",
    ];
  }
  if (aim === "celebrate") {
    return [
      "I earned this.",
      "{title} is on my shoulder. It stays.",
      "Tonight we drink. Tomorrow I work.",
      "Take a picture. I won in {town}.",
    ];
  }
  if (aim === "debut") {
    return [
      "First night. Remember the name. {name}.",
      "I'm from {hometown}. Now I'm here.",
      "You don't know me yet. You will.",
      "I'm {name}. The rest is in the ring.",
    ];
  }
  if (aim === "return") {
    return [
      "I was gone. I'm not gone.",
      "Whatever you heard, I'm standing.",
      "I missed a few weeks. I'm not done.",
      "I'm back. I'm in the ring.",
    ];
  }
  return w.alignment === "heel"
    ? [
        "I'm the main event.",
        "Boo. I'll still be here.",
        "I don't need you to like me. Watch.",
      ]
    : [
        "I've been putting the miles in.",
        "I show up.",
        "I want this building with me.",
      ];
}

function specificPool(w: Wrestler): string[] {
  const g: string[] = [];
  const gim = w.gimmick.replace(/^The /i, "");
  const bg = bgOf(w);
  if (gim) {
    g.push(`They wrote "${gim}" on the sheet. I'll wear it.`);
    g.push(`This isn't the poster. This is me.`);
  }
  if (w.style === "technician") {
    g.push("I don't need pyro. I need a hold.");
    g.push("Wrestling. If that bores you, there's a door.");
  }
  if (w.style === "brawler") {
    g.push("I don't wrestle pretty.");
    g.push("A chair. A shortcut. If you make me.");
    g.push("I like a fight in a small room.");
  }
  if (w.style === "highflyer") {
    g.push("Top rope or the floor. I'll go.");
    g.push("You came to see somebody fly.");
    g.push("I'm fast. That's how you stay down.");
  }
  if (w.style === "powerhouse") {
    g.push("I don't chase you. I pick you up.");
    g.push("I'm big. That's the problem.");
  }
  if (w.style === "allrounder") {
    g.push("I can go any way you want.");
  }
  if (w.lookId === "veteran") {
    g.push("I've been doing this a long time.");
    g.push("Don't lecture me about dues.");
  }
  if (w.lookId === "monster") g.push("You don't have to like how I look.");
  if (w.lookId === "lucha") g.push("The mask means something. Keep up.");
  if (w.celebrity) {
    g.push("I didn't need this business.");
    g.push("You know the name. Watch me here.");
  }
  if (bg.includes("football")) g.push("They hired a football player. I still like a fight.");
  if (bg.includes("catch")) g.push("Catch wrestling. Learn it or tap.");
  if (bg.includes("gymnast")) g.push("I used to flip with no crowd. Now there is one.");
  if (bg.includes("territory")) g.push("I learned this in rooms that didn't clap.");
  if (bg.includes("house-show") || bg.includes("circuit")) {
    g.push("I work every town they send me to.");
  }
  if (bg.includes("lifting") || bg.includes("foundry") || bg.includes("bodybuild")) {
    g.push("I lift for a living. Tonight it's a person.");
  }
  if (bg.includes("theater")) g.push("I know how a room works.");
  if (bg.includes("radio")) g.push("I already know how to talk. The ring is the new part.");
  if (bg.includes("lucha")) g.push("The name means something. The mask means more.");
  if (bg.includes("kickbox")) g.push("I don't need a chain. I need a shin.");
  if (bg.includes("model")) g.push("Yeah, I look like this. Watch the work.");
  if (bg.includes("marine") || bg.includes("merchant")) {
    g.push("I was on a boat before I was in a ring.");
  }
  if (bg.includes("softball") || bg.includes("amateur wrestling")) {
    g.push("I came from real sport. This still hurts.");
  }
  if (w.age >= 45) g.push("I've been doing this a long time.");
  if (w.age <= 23) g.push("You're older than me. I'll still be here.");
  if (hasTrait(w, "arrogant")) g.push("I'm the best thing on this card.");
  if (hasTrait(w, "mouthpiece")) g.push("Give me a stick and this building does what I say.");
  if (hasTrait(w, "old-school")) g.push("Holds. Hometowns. No pyro.");
  if (hasTrait(w, "humble")) g.push("I'm here to work.");
  if (hasTrait(w, "volatile")) g.push("Don't test me tonight.");
  if (hasTrait(w, "company-man")) g.push("You tell me the finish. I'll do the job.");
  if (hasTrait(w, "camera-hog")) g.push("Hard cam's on me.");
  if (hasTrait(w, "greedy")) g.push("Pay me or I walk.");
  if (hasTrait(w, "party")) g.push("I was out late. I'm still better than half this locker room.");
  if (hasTrait(w, "family-first")) g.push("This is a job. Home's the real one.");
  if (hasTrait(w, "prima-donna")) g.push("Star treatment or I don't pick up.");
  if (hasTrait(w, "political")) g.push("I already had this talk in the writer's room.");
  if (hasTrait(w, "hard-worker")) g.push("I show up.");
  if (hasTrait(w, "loyal")) g.push("I don't jump.");
  if (hasTrait(w, "lazy")) g.push("I'll go twenty when the lights are on.");
  if (w.signature) g.push(`You can look for ${w.signature}. You'll still be late.`);
  return g.length ? g : ["I'm out here."];
}

function greenSpecific(w: Wrestler): string[] {
  const bg = bgOf(w);
  const out: string[] = [];
  if (w.style === "highflyer") {
    out.push("I fly. That's the thing.");
    out.push("I can go to the top. I will.");
  }
  if (w.style === "powerhouse") out.push("I'm strong. That's what they told me to say.");
  if (w.style === "brawler") out.push("I fight. I don't have the rest.");
  if (w.style === "technician") out.push("I know holds. I just... yeah.");
  if (bg.includes("gymnast")) out.push("I used to do gymnastics. Now I do this.");
  if (bg.includes("lifting")) out.push("I lift. That's the bio.");
  if (w.gimmick) out.push(`They call me ${w.gimmick}. I'm still working on how to say it.`);
  if (w.catchphrase) out.push(`"${w.catchphrase.text}." Yeah.`);
  out.push("I work hard. I show up. I don't have a speech.");
  return out;
}

function closerPool(w: Wrestler, aim: AngleAim, c: Ctx): string[] {
  const out: string[] = [];
  if (c.phrase) {
    out.push(`"${c.phrase}."`);
    out.push(`That's it. "${c.phrase}."`);
  }
  if (aim === "challenge" || aim === "call-out") {
    out.push(`{opp}. I'll see you in this ring.`);
    out.push(`I'll come find you.`);
  }
  if (aim === "insult") out.push(`{opp} isn't ready.`);
  if (aim === "put-over") out.push(`Remember the name. {opp}. Not mine.`);
  if (w.alignment === "heel") out.push(`Boo. I'll take it.`);
  else out.push(`If you're with me, let me hear it.`);
  out.push(`{finisher}. Don't be late.`);
  return out;
}

function feudTalk(w: Wrestler, other: Wrestler | undefined, feud: Feud | null, rng: () => number): string | null {
  if (!feud || !other) return null;
  const me = feud.members.find((m) => m.wrestlerId === w.id);
  if (!me) return null;
  const myWins = me.side === "a" ? feud.winsA : me.side === "b" ? feud.winsB : 0;
  const theirWins = me.side === "a" ? feud.winsB : me.side === "b" ? feud.winsA : 0;
  const pool: string[] = [];
  if (feud.advances >= 4) {
    pool.push(`How many times, ${other.ringName}? I'm tired of your face.`);
    pool.push(`${other.ringName}. Again. Let's finish it.`);
  } else if (feud.advances >= 2) {
    pool.push(`This with ${other.ringName} isn't one night.`);
    pool.push(`We've been circling, ${other.ringName}. I'm done.`);
  } else {
    pool.push(`${other.ringName} and me. That's the program.`);
    pool.push(`You put ${other.ringName} next to me, you get a problem.`);
  }
  if (myWins > theirWins) {
    pool.push(`I already beat ${other.ringName}. ${cap(heOf(other))} came back anyway.`);
    pool.push(`I won. ${other.ringName} didn't get the memo.`);
  } else if (theirWins > myWins) {
    pool.push(`${other.ringName} got the last one. Not the next one.`);
  } else if (myWins + theirWins > 0) {
    pool.push(`We're even. I hate even.`);
  }
  const temp = feudTemp(feud.heat);
  if (temp === "white-hot" || temp === "hot") {
    pool.push(`This building knows both names. I'm here to end it.`);
  }
  const beat = feud.direction?.beat;
  if (beat === "blow-off") pool.push(`This ends.`);
  if ((beat === "put-over-a" && me.side === "a") || (beat === "put-over-b" && me.side === "b")) {
    pool.push(`${other.ringName} should walk out looking bigger.`);
  }
  if ((beat === "heat-a" && me.side === "a") || (beat === "heat-b" && me.side === "b")) {
    pool.push(`I want this building mad. ${other.ringName} can answer it.`);
  }
  if ((beat === "keep-strong" && me.side === "a") || (beat === "keep-strong" && me.side === "b")) {
    pool.push(`I'm not going away. ${other.ringName} knows that.`);
  }
  return pool.length ? pick(rng, pool) : null;
}

function answerPool(aim: AngleAim, w: Wrestler, band: MicBand, named: boolean): string[] {
  const mute = band === "mute";
  const green = band === "green";
  if (aim === "challenge") {
    if (!named) {
      if (mute) return ["A match. That's all."];
      if (green) return ["I want a match. I don't know who yet."];
      return ["I want a match. Pick a name.", "If there's a champion, send them."];
    }
    if (mute) return ["{opp}.", "{opp}. Yeah."];
    if (green) {
      return [
        "{opp}. I want a match.",
        "{opp}. Put us in a ring.",
      ];
    }
    return [
      "{opp}. Right here.",
      "You asked who. {opp}. A referee. A finish that counts.",
      "I want {opp} in this ring. A match.",
      "Write it down. {opp}.",
    ];
  }
  if (aim === "call-out") {
    if (!named) {
      if (mute || green) return ["Come out. Whoever."];
      return ["I'm calling somebody. The office knows who."];
    }
    if (mute) return ["{opp}. Come out."];
    if (green) return ["{opp}. Come out here."];
    return [
      "{opp}. You in the back? Walk.",
      "I named {opp}. That's a call-out.",
    ];
  }
  if (aim === "insult") {
    if (!named) {
      if (mute || green) return ["I don't like people. Yeah."];
      return ["I came to bury somebody. Book them next time."];
    }
    if (mute) return ["{opp} is bad. Yeah."];
    if (green) return ["{opp} isn't good. That's what I meant."];
    return [
      "{opp} is a look. {oppGimmick}.",
      "I've seen better than {opp} on a house show.",
      "{oppHeCap} thinks the building owes {oppHim}. It doesn't.",
    ];
  }
  if (aim === "heat") {
    if (mute) return ["I don't like you. Yeah."];
    if (green) {
      return w.alignment === "heel"
        ? ["Yeah. I want you mad."]
        : ["I'm not here to be liked. I'm here."];
    }
    return w.alignment === "heel"
      ? [
          "You good with the boos? I came for them.",
          "If {crowd} leave happy, I didn't do my job.",
          "Boo. I want it.",
        ]
      : [
          "I'm not here to be liked. I'm here to be heard.",
          "If that makes me the villain tonight, live with it.",
        ];
  }
  if (aim === "put-over") {
    if (!named) {
      if (mute || green) return ["It's not about me."];
      return ["Tonight isn't about me. Book the person it is about."];
    }
    if (mute) return ["{opp}."];
    if (green) return ["It's about {opp}. Not me."];
    return [
      "{opp} is the one you should be watching.",
      "I'm here to say {opp}'s name.",
      "{opp} is better than this slot.",
    ];
  }
  if (aim === "advance-feud") {
    if (!named) {
      if (mute || green) return ["It's not done."];
      return ["This isn't finished."];
    }
    if (mute) return ["{opp}. Not done."];
    if (green) return ["This with {opp} isn't done."];
    return [
      "It goes until one of us stays down. {opp} and me.",
      "{opp} is in the building. I'm not whispering this.",
      "We've been in this too long for one night.",
    ];
  }
  if (aim === "celebrate") {
    if (mute) return ["I won. Yeah."];
    if (green) return ["I won. Yeah."];
    return [
      "I earned it.",
      "{title}. Mine.",
      "Ask me how it feels after I keep it.",
    ];
  }
  if (aim === "debut") {
    if (mute) return ["{name}. Yeah."];
    if (green) {
      const who =
        w.style === "highflyer"
          ? "I'm {name}. I fly."
          : "I'm {name}. I'm new. I work hard.";
      return [who, "First night. I'm {name}. From {hometown}."];
    }
    return [
      "I'm {name}. From {hometown}.",
      "First night. Remember the name. {name}.",
      "You don't know me yet. {name}.",
    ];
  }
  if (aim === "return") {
    if (mute) return ["I'm back. Yeah."];
    if (green) return ["I was gone. I'm here. Tonight."];
    return [
      "I was gone. I'm not gone.",
      "People wrote me off. I'm standing.",
      "I missed weeks. I'm back.",
    ];
  }
  if (mute) return ["I'm {name}. Yeah."];
  if (green) {
    const bits = greenSpecific(w);
    return [`I'm {name}. ${bits[0] ?? "I show up."}`, "I want a chance. That's it."];
  }
  return [
    "I want {town} to know I show up.",
    "I'm {name}. I'm from {hometown}.",
    "Give me the minutes.",
  ];
}

function followupAsk(aim: AngleAim): string[] | null {
  if (aim === "challenge") return ["When?", "Title on the line, or just pride?"];
  if (aim === "call-out") return ["And if they don't come?", "You sure they'll walk?"];
  if (aim === "heat") return ["You done?", "That's the speech?"];
  if (aim === "put-over") return ["You believe that?", "Say the name again."];
  if (aim === "insult") return ["That's the nice version?", "Say it to their face?"];
  if (aim === "advance-feud") return ["Where does it end?", "A match, then?"];
  if (aim === "celebrate") return ["How long do you keep it?", "Who's next?"];
  if (aim === "debut") return ["Why here?", "What do you do?"];
  if (aim === "return") return ["You healthy?", "Same person who left?"];
  return ["Go on.", "That's it?"];
}

function followupAnswer(aim: AngleAim, w: Wrestler, band: MicBand, named: boolean): string[] {
  if (band === "mute") return ["Yeah.", "That's it."];
  if (band === "green") {
    if (aim === "challenge" && named) return ["Soon. {opp}."];
    if (aim === "debut") return w.style === "highflyer" ? ["I fly. I go to the top."] : ["I wrestle. I try."];
    return ["Yeah. That's the rest."];
  }
  if (aim === "challenge") {
    return named
      ? [
          "Next card.",
          "Pride first. Then {title}.",
          "Tonight or next week. {opp} picks.",
        ]
      : ["When the office picks a name."];
  }
  if (aim === "call-out") return ["Then I go find them."];
  if (aim === "heat") return ["There's more."];
  if (aim === "put-over") return named ? ["I said {opp}. I'll say it until it sticks."] : ["I said what I said."];
  if (aim === "insult") return named ? ["I'll say it to {opp}'s face. Book it."] : ["That's the polite version."];
  if (aim === "advance-feud") return named ? ["It ends when {opp} stays down."] : ["A match. Then another if they get up."];
  if (aim === "celebrate") return ["Until somebody takes it."];
  if (aim === "debut") {
    if (w.style === "highflyer") return ["I fly. {town} hasn't seen it yet."];
    if (w.style === "powerhouse") return ["I pick people up. That's the show."];
    return ["This is the place. I'm here."];
  }
  if (aim === "return") return ["Same person. Shorter patience."];
  return ["That's the minute."];
}

function replyPool(aim: AngleAim, w: Wrestler, band: MicBand): string[] {
  if (band === "mute") return ["I'm here. Yeah.", "Let's go."];
  if (band === "green") {
    if (aim === "challenge" || aim === "call-out") return ["Yeah. I'm here. Let's go.", "You called. I'm here."];
    if (aim === "insult" || aim === "heat") return ["Say it to me. I'm right here."];
    return ["I'm here. That's my answer."];
  }
  if (aim === "insult" || aim === "heat") {
    return w.alignment === "heel"
      ? ["Say it again. I'll make you eat it.", "You done? My turn."]
      : [
          "You got a mouth. You don't have a match.",
          "I'm right here. Stop talking to the cheap seats.",
          "Say it to my face.",
        ];
  }
  if (aim === "challenge" || aim === "call-out") {
    return [
      "You called. I'm here. Let's go.",
      "{opp} wants a match. {oppHeCap}'s got one.",
      "Anytime. Any building.",
      "I heard my name. Book it.",
    ];
  }
  if (aim === "put-over") {
    return [
      "I don't need you to talk for me.",
      "I heard you. Now watch.",
      "You put me over. Let's go.",
    ];
  }
  if (aim === "advance-feud") {
    return [
      "We're not done. I'm standing here because of it.",
      "You want a chapter. I'm in it.",
    ];
  }
  if (aim === "celebrate") {
    return ["Enjoy it. That's the last easy night.", "Keep the pose. I'll take the belt later."];
  }
  return [
    "I'm here. That's my half.",
    "You talked. My turn, or we go?",
  ];
}

function hypeLine(w: Wrestler, aim: AngleAim, c: Ctx, rng: () => number, band: MicBand): string {
  if (band === "mute") return fill(pick(rng, mutePool(w, aim, c)), c);
  if (c.phrase && (phraseIsOver(w.catchphrase) || chance(rng, 0.5))) return `"${c.phrase}."`;
  if (band === "green") return fill(pick(rng, greenOpen(w)), c);
  if (aim === "debut") return fill("Remember the name. {name}.", c);
  if (aim === "return") return fill("I'm back.", c);
  if (aim === "challenge" && c.named) return fill("{opp}. Soon.", c);
  return fill(
    pick(rng, w.alignment === "heel" ? ["That's {name}. Get used to it.", "Boos already."] : ["That's {name}.", "If you're with me, now."]),
    c,
  );
}

function tapeTalk(w: Wrestler, aim: AngleAim, c: Ctx, rng: () => number, band: MicBand): string[] {
  const n = band === "mute" || band === "green" ? 1 : 2;
  const pool = [
    ...answerPool(aim, w, band, c.named),
    ...pointPool(aim, w).slice(0, 2),
  ];
  return lines(rng, c, pool, n).map((line) => say(w.ringName, `(on tape) ${line}`));
}

function maybePhrase(w: Wrestler, band: MicBand, rng: () => number): string | null {
  if (!w.catchphrase) return null;
  if (band === "mute") return chance(rng, 0.2) ? `"${w.catchphrase.text}." Yeah.` : null;
  if (band === "green") return chance(rng, 0.45) ? `"${w.catchphrase.text}." Yeah.` : null;
  const use = phraseIsOver(w.catchphrase) || micOf(w) >= 50 || chance(rng, 0.4);
  return use ? `"${w.catchphrase.text}."` : null;
}

function promoTalk(
  w: Wrestler,
  aim: AngleAim,
  c: Ctx,
  rng: () => number,
  minutes: number,
  band: MicBand,
  feud: Feud | null,
  other: Wrestler | undefined,
): string[] {
  const want = band === "mute" ? 1 : band === "green" ? 2 : band === "working" ? 2 : band === "good" ? 3 : 4;
  const capN = minutes <= 4 ? Math.min(2, want) : minutes >= 10 ? want + 1 : want;
  const out: string[] = [];
  const feudLine = feudTalk(w, other, feud, rng);

  if (band === "mute") {
    out.push(...lines(rng, c, mutePool(w, aim, c), 1));
    return out.map((line) => say(w.ringName, line));
  }

  if (band === "green") {
    out.push(...lines(rng, c, greenOpen(w), 1));
    if (capN >= 2) {
      if (feudLine && chance(rng, 0.4)) out.push(feudLine);
      const ident = greenSpecific(w).filter((l) => !/^I work hard/i.test(l));
      out.push(...lines(rng, c, ident.length ? ident : greenSpecific(w), 1));
    }
    const ph = maybePhrase(w, band, rng);
    if (ph && !out.some((l) => l.includes(ph)) && out.length < 4) out.push(ph);
    return out.map((line) => say(w.ringName, line));
  }

  const shape = pick(rng, capN <= 2 ? (["point-first", "short"] as const) : (["classic", "point-first", "gimmick-first"] as const));
  const open = lines(rng, c, openPool(w, band), 1)[0];
  const point = feudLine && chance(rng, 0.7) ? feudLine : lines(rng, c, pointPool(aim, w), 1)[0];
  const spec = lines(rng, c, specificPool(w), 1)[0];
  const ph = maybePhrase(w, band, rng);
  const close = ph ?? lines(rng, c, closerPool(w, aim, c), 1)[0];

  if (shape === "short") {
    if (open) out.push(open);
    if (point) out.push(point);
  } else if (shape === "point-first") {
    if (point) out.push(point);
    if (capN >= 3 && spec) out.push(spec);
    if (close) out.push(close);
  } else if (shape === "gimmick-first") {
    if (spec) out.push(spec);
    if (point) out.push(point);
    if (capN >= 3 && close) out.push(close);
  } else {
    if (open) out.push(open);
    if (point) out.push(point);
    if (capN >= 3 && spec) out.push(spec);
    if (capN >= 3 && close) out.push(close);
  }
  return out.slice(0, Math.max(2, capN)).map((line) => say(w.ringName, line));
}

function interviewTalk(
  w: Wrestler,
  aim: AngleAim,
  c: Ctx,
  rng: () => number,
  minutes: number,
  band: MicBand,
  feud: Feud | null,
  other: Wrestler | undefined,
): string[] {
  const n = band === "mute" ? 1 : band === "green" ? 1 : minutes >= 8 ? 2 : 2;
  const out = lines(rng, c, answerPool(aim, w, band, c.named), Math.min(n, band === "great" ? 2 : n));
  const feudLine = feudTalk(w, other, feud, rng);
  if (feudLine && (aim === "advance-feud" || aim === "heat" || aim === "challenge") && band !== "mute" && minutes >= 6 && chance(rng, 0.55)) {
    out.push(feudLine);
  } else if ((band === "good" || band === "great") && minutes >= 8 && chance(rng, 0.4)) {
    out.push(...lines(rng, c, specificPool(w), 1));
  }
  const ph = maybePhrase(w, band, rng);
  if (ph && minutes >= 6 && band !== "mute") out.push(ph);
  return out.map((line) => say(w.ringName, line));
}

function replyTalk(w: Wrestler, aim: AngleAim, c: Ctx, rng: () => number, band: MicBand): string[] {
  const n = band === "mute" || band === "green" ? 1 : 2;
  const out = lines(rng, c, replyPool(aim, w, band), n);
  const ph = maybePhrase(w, band, rng);
  if (ph && band !== "mute" && chance(rng, 0.25)) out.push(ph);
  return out.map((line) => say(w.ringName, line));
}

function wrestlerSpeech(
  w: Wrestler,
  aim: AngleAim,
  c: Ctx,
  rng: () => number,
  minutes: number,
  extra?: { mode?: SpeechMode; feud?: Feud | null; other?: Wrestler },
) {
  const mode = extra?.mode ?? "promo";
  const band = micBand(micOf(w));
  const feud = extra?.feud ?? null;
  const other = extra?.other;
  if (mode === "interview") return interviewTalk(w, aim, c, rng, minutes, band, feud, other);
  if (mode === "reply") return replyTalk(w, aim, c, rng, band);
  if (mode === "tape") return tapeTalk(w, aim, c, rng, band);
  if (mode === "hype") return [say(w.ringName, hypeLine(w, aim, c, rng, band))];
  return promoTalk(w, aim, c, rng, minutes, band, feud, other);
}

function managerPointPool(aim: AngleAim): string[] {
  if (aim === "heat") {
    return [
      "We're not here to make {town} comfortable.",
      "If {crowd} leave mad, that's a good night.",
    ];
  }
  if (aim === "put-over") {
    return [
      "Tonight is about {opp}.",
      "{opp} is the one you should be watching.",
    ];
  }
  if (aim === "challenge" || aim === "call-out") {
    return [
      "My client wants {opp}. A match. A referee.",
      "We're calling {opp}. Don't hide.",
    ];
  }
  if (aim === "insult") {
    return [
      "{opp} is not in my client's class.",
      "I've seen better than {opp} on a house show.",
    ];
  }
  if (aim === "advance-feud") {
    return [
      "This program with {opp} is the story.",
      "We're not done with {opp}.",
    ];
  }
  if (aim === "celebrate") return [`{title} is on my client's shoulder. It stays.`];
  if (aim === "debut") return [`First night. Remember the name. {name}.`];
  if (aim === "return") return [`My client was gone. My client is not gone.`];
  return [
    "My client will prove it in the ring.",
    "{name} is why we're out here.",
  ];
}

function managerAnswerPool(aim: AngleAim, named: boolean): string[] {
  if (aim === "challenge") {
    return named
      ? [
          "My client wants {opp}. A match. A referee.",
          "{name} wants {opp}.",
        ]
      : ["My client wants a match. The office can pick the name."];
  }
  if (aim === "call-out") {
    return named
      ? ["We're calling {opp}. Send them out."]
      : ["We're calling someone. The office knows the name."];
  }
  if (aim === "heat") return ["We're good with the boos."];
  if (aim === "put-over") {
    return named
      ? ["{opp} is the one you should be watching."]
      : ["Tonight isn't about my client."];
  }
  if (aim === "insult") {
    return named
      ? ["{opp} is not in my client's class."]
      : ["We came to bury somebody. Book them next time."];
  }
  if (aim === "advance-feud") {
    return named
      ? ["It goes until {opp} stays down."]
      : ["This isn't finished."];
  }
  if (aim === "celebrate") return ["We earned it. {title} stays."];
  if (aim === "debut") return ["This is {name}. First night."];
  if (aim === "return") return ["My client was gone. My client is standing."];
  return [
    "{name} will prove it in the ring.",
    "My client is {name}.",
  ];
}

function managerSpeech(
  mgr: Staffer,
  w: Wrestler,
  aim: AngleAim,
  c: Ctx,
  rng: () => number,
  mode: SpeechMode = "promo",
) {
  if (mode === "interview") {
    const a = fill(pick(rng, managerAnswerPool(aim, c.named)), c);
    const b = fill(pick(rng, managerPointPool(aim)), c);
    const close = c.phrase
      ? fill(`When {name} says "${c.phrase}," listen.`, c)
      : fill(`That's {name}. My client.`, c);
    const out = [a];
    if (b !== a) out.push(b);
    out.push(close);
    return out.slice(0, 3).map((line) => say(mgr.name, line));
  }
  const open = pick(rng, [
    `{name} doesn't need a speech for {crowd}.`,
    `I'm out here because {name} doesn't need to explain ${c.him}self.`,
    `{name} asked me to speak.`,
  ]);
  const point = pick(rng, managerPointPool(aim));
  const close = c.phrase
    ? pick(rng, [`When {name} says "${c.phrase}," listen.`, `Remember the name. {name}.`])
    : pick(rng, [`That's {name}. My client.`, `We're not done.`]);
  return [fill(open, c), fill(point, c), fill(close, c)].map((line) => say(mgr.name, line));
}

function interviewerName(crew: ShowCrew) {
  return crew.interviewer ?? crew.host ?? crew.play.name;
}

function interviewQ(crew: ShowCrew, aim: AngleAim, c: Ctx, rng: () => number) {
  const who = interviewerName(crew);
  const q: Record<AngleAim, string[]> = {
    "get-over": [`What do you want {town} to know about you?`, `You've got a minute. Make it count.`],
    heat: [`The people already don't like you. You good with that?`, `You came out here to get booed?`],
    "put-over": [`You're here to talk about {opp}. Why?`, `Go on. Tell them who they should be watching.`],
    "advance-feud": [`This thing with {opp}. Where does it go?`, `{opp} is in the building. What do you want to say?`],
    challenge: [`Are you calling someone out?`, `A match. With who?`],
    insult: [`You've had words. Care to say them on camera?`, `Go on. Say it.`],
    "call-out": [`Who do you want?`, `Name them.`],
    celebrate: [`How does it feel?`, `{title}. Say something.`],
    debut: [`First night. Who are you?`, `The people don't know you. Fix that.`],
    return: [`You've been gone. Why tonight?`, `People wrote you off. Answer them.`],
  };
  return say(who, fill(pick(rng, q[aim]), c));
}

function interviewFollowup(crew: ShowCrew, aim: AngleAim, c: Ctx, rng: () => number) {
  const asks = followupAsk(aim);
  if (!asks) return null;
  return say(interviewerName(crew), fill(pick(rng, asks), c));
}

function walkout(type: AngleType, w: Wrestler, mgr: Staffer | null, crew: ShowCrew, aim: AngleAim, title: string | null) {
  const withMgr = mgr ? (type === "brawl" ? ` ${mgr.name} is at ringside.` : ` ${mgr.name} is with ${himOf(w)}.`) : "";
  const belt = title && (aim === "celebrate" || aim === "challenge") ? ` ${title} is on the shoulder.` : "";
  if (type === "video") return `ACTION: Lights down. A package. ${w.ringName} on the screen.`;
  if (type === "interview") {
    const who = interviewerName(crew);
    return `ACTION: ${who} is in the aisle. ${w.ringName} walks into the shot.${withMgr}`;
  }
  if (type === "brawl") return `ACTION: No music. ${w.ringName} is already in the ring looking for a fight.${withMgr}`;
  if (type === "hype") return `ACTION: The lights hit. ${w.ringName} takes the long walk.${withMgr}${belt}`;
  return `ACTION: ${w.ringName} takes the mic in the middle of the ring.${withMgr}${belt}`;
}

function jumperOf(star: Wrestler, other: Wrestler, rng: () => number) {
  if (star.alignment === "heel" && other.alignment !== "heel") return star;
  if (other.alignment === "heel" && star.alignment !== "heel") return other;
  return chance(rng, 0.5) ? star : other;
}

function brawlEvents(
  star: Wrestler,
  other: Wrestler | undefined,
  mgr: Staffer | null,
  otherMgr: Staffer | null,
  crew: ShowCrew,
  rng: () => number,
  rating: number,
  aim: AngleAim,
): string[] {
  const out: string[] = [];
  if (!other) {
    out.push(`ACTION: ${star.ringName} waits. Nobody else is booked.`);
    if (crew.play) out.push(say(crew.play.name, "A brawl with nobody to brawl."));
    return out;
  }
  const jumper = jumperOf(star, other, rng);
  const victim = jumper.id === star.id ? other : star;
  out.push(
    pick(rng, [
      `ACTION: ${jumper.ringName} jumps ${victim.ringName} before anybody thinks about talking.`,
      `ACTION: No staredown. ${jumper.ringName} is already on ${himOf(victim)}.`,
      `ACTION: ${jumper.ringName} comes through the ropes like a fight, not an entrance.`,
    ]),
  );
  out.push(
    pick(rng, [
      `ACTION: A punch. Then another. The referee is late on purpose.`,
      `ACTION: ${jumper.ringName} with a cheap shot. ${victim.ringName} didn't see it coming.`,
      `ACTION: They shove. Then they don't stop. Nobody's counting.`,
      `ACTION: A pull of the hair. A forearm.`,
    ]),
  );
  const wantChair = jumper.alignment === "heel" && (aim === "insult" || aim === "heat" || jumper.style === "brawler" || chance(rng, 0.45));
  if (wantChair) {
    out.push(
      pick(rng, [
        `ACTION: ${jumper.ringName} finds a chair.`,
        `ACTION: Steel. ${jumper.ringName} doesn't hide it.`,
        `ACTION: ${jumper.ringName} goes under the ring and comes up with something the referee didn't ask for.`,
      ]),
    );
  } else {
    out.push(
      pick(rng, [
        `ACTION: ${jumper.ringName} dumps ${victim.ringName} over the rope.`,
        `ACTION: They hit the mat hard.`,
        `ACTION: ${victim.ringName} tries to stand. ${jumper.ringName} doesn't let ${himOf(victim)}.`,
      ]),
    );
  }
  if (mgr && chance(rng, 0.5)) out.push(`ACTION: ${mgr.name} gets in the way and makes it worse.`);
  if (otherMgr && chance(rng, 0.45)) {
    out.push(`ACTION: ${otherMgr.name} comes over the rail. Now it's more than two people.`);
  }
  if (crew.referee) {
    out.push(`ACTION: ${crew.referee} is in there trying to restore something that looks like order.`);
  }
  if (rating >= 58) out.push(`ACTION: They spill to the floor. The aisle is a fight.`);
  return out;
}

function talkEvents(
  type: AngleType,
  aim: AngleAim,
  star: Wrestler,
  other: Wrestler | undefined,
  mgr: Staffer | null,
  otherMgr: Staffer | null,
  crew: ShowCrew,
  rng: () => number,
  rating: number,
): string[] {
  const out: string[] = [];
  if (type === "video" || type === "hype") return out;

  if (!other) {
    if (aim === "call-out") {
      out.push(`ACTION: They wait. Nobody comes. The curtain doesn't move.`);
      if (crew.play) out.push(say(crew.play.name, "A call-out with no answer."));
    } else if (aim === "celebrate" && chance(rng, 0.35)) {
      out.push(`ACTION: ${star.ringName} holds the pose. The building isn't sure if they're supposed to clap.`);
    }
    return out;
  }

  const wantFight = aim === "call-out" || aim === "insult" || aim === "advance-feud" || aim === "heat" || aim === "challenge";
  const interrupt = wantFight || chance(rng, 0.62);

  if (type === "interview") {
    if (aim === "challenge" && (crew.host || crew.agent) && chance(rng, 0.6)) {
      const who = crew.host ?? crew.agent!;
      out.push(`ACTION: ${who} walks down. If they want a match, they're getting one.`);
      out.push(say(who, `${star.ringName}. ${other.ringName}. You want it, you got it.`));
    } else if ((aim === "insult" || aim === "heat") && chance(rng, 0.4)) {
      const cheap = jumperOf(star, other, rng);
      out.push(`ACTION: ${cheap.ringName} shoves. The stick hits the floor.`);
    } else {
      out.push(`ACTION: They stand nose to nose in the aisle. The camera doesn't know who to hold.`);
    }
    return out;
  }

  if (interrupt) {
    out.push(
      pick(rng, [
        `ACTION: ${other.ringName} hits the ring before the sentence is finished.`,
        `ACTION: Music cuts. ${other.ringName} is already through the ropes.`,
        `ACTION: ${other.ringName} grabs a mic from the floor. The speech is over.`,
      ]),
    );
    if (otherMgr) out.push(`ACTION: ${otherMgr.name} is right behind ${himOf(other)}.`);
  }

  if (aim === "put-over") {
    out.push(`ACTION: The camera holds on ${other.ringName}. That was the point.`);
    return out;
  }

  if (aim === "celebrate" && interrupt) {
    out.push(`ACTION: ${other.ringName} dumps the celebration. The pose is gone.`);
    return out;
  }

  if (aim === "challenge" && (crew.host || crew.agent) && chance(rng, 0.5)) {
    const who = crew.host ?? crew.agent!;
    out.push(`ACTION: ${who} walks down. The match is getting made in front of everybody.`);
    out.push(say(who, `${star.ringName}. ${other.ringName}. You want it, you got it.`));
    return out;
  }

  const brawlNow = interrupt && (aim === "insult" || aim === "heat" || aim === "call-out" || chance(rng, 0.35));
  if (brawlNow) {
    const heel = jumperOf(star, other, rng);
    const attack = pick(rng, [
      `ACTION: ${heel.ringName} with a cheap shot. The referee is late.`,
      `ACTION: They shove. Then they don't stop.`,
      `ACTION: ${other.ringName} dumps ${star.ringName} over the rope.`,
      `ACTION: A punch. A pull of the hair. The official is counting people who aren't listening.`,
    ]);
    out.push(attack);
    if (heel.alignment === "heel" && (heel.style === "brawler" || aim === "insult") && chance(rng, 0.5)) {
      out.push(`ACTION: ${heel.ringName} finds a chair.`);
    }
    if (mgr && chance(rng, 0.45)) out.push(`ACTION: ${mgr.name} gets in the way and makes it worse.`);
    if (rating >= 58) out.push(`ACTION: They spill to the floor. The aisle is a fight.`);
  } else if (interrupt) {
    out.push(`ACTION: They stand nose to nose. Nobody throws yet. The building wants them to.`);
  }
  return out;
}

function eventLines(
  type: AngleType,
  aim: AngleAim,
  star: Wrestler,
  other: Wrestler | undefined,
  mgr: Staffer | null,
  otherMgr: Staffer | null,
  crew: ShowCrew,
  rng: () => number,
  rating: number,
): string[] {
  if (type === "video") return [];
  if (type === "brawl") return brawlEvents(star, other, mgr, otherMgr, crew, rng, rating, aim);
  return talkEvents(type, aim, star, other, mgr, otherMgr, crew, rng, rating);
}

function storyLine(feud: Feud | null, save: GameSave | undefined): string | null {
  if (!feud) return null;
  const dir = feud.direction;
  const who =
    (dir && save && (save.staff[feud.bookerId ?? ""] ?? save.staff[feud.producerId ?? ""])) ||
    (save && feud.bookerId ? save.staff[feud.bookerId] : null);
  const temp = TEMP_LABEL[feudTemp(feud.heat)].toLowerCase();
  if (dir?.note) {
    const name = who?.name ?? "Creative";
    return `STORY: ${name} on ${feud.name}. ${dir.note}`;
  }
  const chapters =
    feud.advances >= 4 ? "They've been in this a while." : feud.advances >= 2 ? "This is past the first look." : "This is still the start of it.";
  return `STORY: This is ${feud.name}. The program is ${temp}. ${chapters}`;
}

function crowdAfter(
  w: Wrestler,
  rating: number,
  aim: AngleAim,
  type: AngleType,
  spokePhrase: boolean,
  rng: () => number,
): string[] {
  const out: string[] = [];
  if (type === "brawl") {
    if (rating >= 58) out.push(pick(rng, [`CROWD: *they're standing — this is a fight*`, `CROWD: *the aisle is loud*`]));
    else if (rating < 40) out.push(`CROWD: *confused, then a pocket of yells*`);
    else out.push(`CROWD: *they came for this*`);
    return out;
  }
  if (spokePhrase && w.catchphrase && phraseIsOver(w.catchphrase) && rating >= 48) {
    out.push(`CROWD: ${w.catchphrase.text}! ${w.catchphrase.text}!`);
  } else if (spokePhrase && w.catchphrase && (w.catchphrase.over ?? 0) >= 25 && rating >= 50) {
    out.push(`CROWD: *a pocket answers "${w.catchphrase.text}" — not the whole building*`);
  } else if (aim === "heat" && rating >= 52) {
    out.push(pick(rng, [`CROWD: *real heat — they want ${w.ringName} gone*`, `CROWD: *boos, not polite ones*`]));
  } else if (aim === "get-over" && rating >= 60) {
    out.push(pick(rng, [`CROWD: *they come with ${w.ringName}*`, `CROWD: *that's a pop*`]));
  } else if (rating < 38) {
    out.push(pick(rng, [`CROWD: *you can hear the conversations*`, `CROWD: *polite, then nothing*`]));
  } else if (rating >= 55) {
    out.push(pick(rng, [`CROWD: *they're with it*`, `CROWD: *the building leaned in*`]));
  }
  return out;
}

function finishLine(type: AngleType, aim: AngleAim, star: Wrestler, other: Wrestler | undefined, rating: number) {
  if (rating < 40) {
    return `${star.ringName} will hear about that in the morning. The segment didn't land.`;
  }
  if (type === "brawl") {
    return other
      ? `They had to be pulled apart. ${star.ringName} and ${other.ringName} aren't done.`
      : `${star.ringName} tore through the segment.`;
  }
  if (aim === "challenge" && other) return `The match is made. ${star.ringName} and ${other.ringName}.`;
  if (aim === "call-out" && !other) return `${star.ringName} called. Nobody answered.`;
  if (aim === "put-over" && other && rating >= 48) {
    return `${other.ringName} is the one who looks bigger leaving. That was the point.`;
  }
  if (aim === "heat") return `${star.ringName} got what ${heOf(star)} came for. The building hates ${himOf(star)} a little more.`;
  if (rating >= 68) return `${star.ringName} walks back through the curtain looking like the person to beat.`;
  return `${star.ringName} got through it. The building heard them.`;
}

export function inferAngleAim(seg: Segment, s: GameSave): AngleAim {
  const people = seg.workerIds.map((id) => s.wrestlers[id]).filter(Boolean) as Wrestler[];
  const feud = feudForSegment(s.feuds, s.companyId, people.map((w) => w.id));
  if (feud) {
    if (feud.direction) return beatToAngleAim(feud.direction.beat);
    return "advance-feud";
  }
  const star = people[0];
  if (!star) return "get-over";
  if (seg.angleType === "brawl") return people[1] ? "heat" : "get-over";
  if (people[1] && star.alignment !== people[1].alignment) return "heat";
  if (titleHeld(s, star) && (star.momentum ?? 0) >= 0) return "get-over";
  return "get-over";
}

export function hydrateAngleAims(s: GameSave) {
  for (const sh of s.shows ?? []) {
    for (const seg of sh.segments ?? []) {
      if (seg.kind !== "angle") continue;
      if (!seg.angleType) seg.angleType = "promo";
      if (!seg.angleAim) seg.angleAim = inferAngleAim(seg, s);
    }
  }
}

export function scriptAngle(opts: {
  seg: Segment;
  people: Wrestler[];
  promo: Promotion;
  show: Show;
  rating: number;
  rng: () => number;
  crew: ShowCrew;
  feuds?: Feud[];
  save?: GameSave;
}) {
  const { seg, people, promo, show, rating, rng, crew, feuds, save } = opts;
  const star = people[0]!;
  const other = people[1];
  const type = seg.angleType ?? "promo";
  const aim = angleAimOf(seg);
  const town = townOf(save, show, promo);
  const title = titleHeld(save, star);
  const c = ctxFor(star, other, promo, town, title);
  const mgr = managerFor(save, star);
  const otherMgr = other ? managerFor(save, other) : null;
  const mouth = shouldManagerSpeak(star, mgr, type, rng);
  const covering = feudForSegment(feuds, promo.id, people.map((w) => w.id));
  const play: string[] = [];

  play.push(`PURPOSE: ${ANGLE_AIM_META[aim].label} · ${ANGLE_TYPE_META[type].label}`);
  play.push(walkout(type, star, mgr, crew, aim, title));

  if (type === "interview") {
    play.push(interviewQ(crew, aim, c, rng));
  }

  const spoken: string[] = [];
  const speechExtra = { feud: covering, other };

  if (type === "brawl") {
    play.push(
      say(
        crew.play.name,
        pick(rng, ["Forget talking. This is a fight.", "They're not here to talk.", "No mic. No speech. Just hands."]),
      ),
    );
  } else if (type === "video") {
    const tape = mouth && mgr
      ? managerSpeech(mgr, star, aim, c, rng, "promo").slice(0, 2).map((line) => line.replace(`${mgr.name}: `, `${mgr.name}: (on tape) `))
      : wrestlerSpeech(star, aim, c, rng, Math.min(5, seg.minutes), { mode: "tape", ...speechExtra });
    play.push(...tape);
    spoken.push(...tape);
  } else if (type === "hype") {
    const one = mouth && mgr
      ? say(mgr.name, fill(pick(rng, [`That's {name}.`, `{name}. Remember it.`]), c))
      : wrestlerSpeech(star, aim, c, rng, Math.min(4, seg.minutes), { mode: "hype", ...speechExtra })[0];
    if (one) {
      play.push(one);
      spoken.push(one);
    }
  } else if (type === "plug") {
    const pic = save?.mediaProjects?.[seg.plugId ?? ""];
    const title = pic?.title ?? "the picture";
    play.push(
      say(
        crew.play.name,
        pick(rng, [
          `They're not here to wrestle. This is a plug for ${title}.`,
          `House lights stay up. ${title} is the point.`,
          `That's a commercial. ${title}.`,
        ]),
      ),
    );
    const plugLine =
      mouth && mgr
        ? say(
            mgr.name,
            fill(
              pick(rng, [
                `{name} is in ${title}. You want the real thing, you go see the picture.`,
                `That's my client in ${title}.`,
              ]),
              c,
            ),
          )
        : say(
            star.ringName,
            fill(
              pick(rng, [
                `You know me from this building. ${title} is the other one. Be there.`,
                `{name} in ${title}. I did the work. You go sit in the dark and watch it.`,
                `${title}. I wouldn't put my name on a bad one.`,
              ]),
              c,
            ),
          );
    play.push(plugLine);
    spoken.push(plugLine);
  } else if (mouth && mgr) {
    const block = managerSpeech(mgr, star, aim, c, rng, type === "interview" ? "interview" : "promo");
    play.push(...block);
    spoken.push(...block);
    play.push(`ACTION: ${star.ringName} stands there and lets ${mgr.name} talk.`);
  } else {
    const block = wrestlerSpeech(star, aim, c, rng, seg.minutes, {
      mode: type === "interview" ? "interview" : "promo",
      ...speechExtra,
    });
    play.push(...block);
    spoken.push(...block);
  }

  if (type === "interview" && seg.minutes >= 7 && !(mouth && mgr) && micBand(micOf(star)) !== "mute") {
    const follow = interviewFollowup(crew, aim, c, rng);
    if (follow) {
      play.push(follow);
      const band = micBand(micOf(star));
      play.push(say(star.ringName, fill(pick(rng, followupAnswer(aim, star, band, c.named)), c)));
    }
  }

  const spokePhrase = spoken.some((l) => star.catchphrase && l.includes(star.catchphrase.text));
  play.push(...crowdAfter(star, rating, aim, type, spokePhrase, rng));

  if (other && type !== "brawl" && type !== "video" && type !== "hype") {
    const otherMouth = shouldManagerSpeak(other, otherMgr, type, rng);
    const oc = ctxFor(other, star, promo, town, titleHeld(save, other));
    const replyAim: AngleAim =
      aim === "insult" || aim === "heat" ? "insult" : aim === "challenge" || aim === "call-out" ? "challenge" : aim === "put-over" ? "put-over" : "advance-feud";
    if (type === "interview") {
      play.push(`ACTION: ${other.ringName} is in the shot now.`);
      play.push(say(interviewerName(crew), fill(pick(rng, [`${other.ringName}. Your turn.`, `You heard that. Answer it.`]), oc)));
    }
    if (otherMouth && otherMgr) {
      play.push(
        ...managerSpeech(
          otherMgr,
          other,
          replyAim,
          oc,
          rng,
          "promo",
        ).slice(0, 2),
      );
    } else {
      play.push(
        ...wrestlerSpeech(other, replyAim, oc, rng, Math.min(6, seg.minutes), {
          mode: "reply",
          feud: covering,
          other: star,
        }).slice(0, micBand(micOf(other)) === "mute" ? 1 : 2),
      );
    }
  }

  play.push(...eventLines(type, aim, star, other, mgr, otherMgr, crew, rng, rating));

  if (type === "video" && crew.play) {
    play.push(
      say(
        crew.play.name,
        pick(rng, [
          "A package. Either it worked or it didn't.",
          "Lights back. The building has an opinion now.",
        ]),
      ),
    );
  }

  const story = storyLine(covering, save);
  if (story) play.push(story);

  if (crew.color && chance(rng, 0.55)) {
    const colorLine =
      type === "brawl"
        ? pick(rng, ["They fought.", "No mic. They fought."])
        : aim === "challenge" && other
          ? pick(rng, [
              "They made a match in front of everybody.",
              "A challenge with a name on it.",
            ])
          : star.stats.charisma >= 60
            ? "That's a talker. The office should notice."
            : "Mic work is a skill. We're watching somebody learn it.";
    play.push(say(crew.color.name, colorLine));
  }

  const agentNotes: AgentNote[] = [];
  const mic = micOf(star);
  if (mouth && mgr) {
    agentNotes.push(note(`${mgr.name} talked for ${star.ringName}. ${star.ringName} isn't the mic person.`, "good"));
  } else if (mic < 38 && !mgr) {
    agentNotes.push(note(`${star.ringName} should not be out there alone with a microphone. Get them a manager or keep it short.`, "bad"));
  } else if (mic >= 70 && rating >= 58) {
    agentNotes.push(note(`${star.ringName} can talk. That's a weapon. Use it.`, "good"));
  } else if (mic < 48) {
    agentNotes.push(note(`${star.ringName} got through it. Don't ask them to carry a twenty-minute show on the mic.`, "neutral"));
  } else {
    agentNotes.push(note(`${star.ringName} came across. The building heard the point.`, rating >= 55 ? "good" : "neutral"));
  }
  if (spokePhrase && star.catchphrase && phraseIsOver(star.catchphrase)) {
    agentNotes.push(note(`The "${star.catchphrase.text}" line is over. The crowd started it.`, "good"));
  } else if (spokePhrase && star.catchphrase && (star.catchphrase.over ?? 0) < 20) {
    agentNotes.push(note(`They said "${star.catchphrase.text}." The building did not say it back.`, "neutral"));
  }
  if (aim === "heat" && star.alignment === "face" && rating < 55) {
    agentNotes.push(note(`You asked a babyface to get heat.`, "bad"));
  }
  if (aim === "insult" && !other) {
    agentNotes.push(note(`A cut-down with nobody to cut down. Book the target next time.`, "bad"));
  }
  if (aim === "call-out" && !other) {
    agentNotes.push(note(`${star.ringName} called someone who wasn't there.`, "neutral"));
  }
  if (aim === "advance-feud" && covering) {
    agentNotes.push(note(`${covering.name} moved.`, "good"));
  } else if (aim === "advance-feud" && !covering) {
    agentNotes.push(note(`You booked this as a feud chapter. There isn't a program covering these people.`, "bad"));
  }
  if (type === "brawl" && mic >= 68) {
    agentNotes.push(note(`${star.ringName} can talk and you booked a brawl. Fine if the fight is the point.`, "neutral"));
  }
  if (type === "interview" && mic >= 50 && other) {
    agentNotes.push(note(`They answered the question.`, "good"));
  }
  if (star.popularity < 22 && show.kind !== "house") {
    agentNotes.push(note(`The crowd was not invested. They don't know ${star.ringName} yet.`, "bad"));
  }
  if (other && rating >= 60) {
    agentNotes.push(note(`${other.ringName} gave it a second voice.`, "good"));
  }
  if (rating < 40) agentNotes.push(note(`Nothing landed.`, "bad"));

  const crowd = Math.max(12, Math.min(99, Math.round(rating * 0.62 + star.popularity * 0.28 - (show.kind === "house" ? 6 : 0))));
  return {
    playByPlay: play,
    finish: finishLine(type, aim, star, other, rating),
    finishKind: "angle",
    crowd,
    notes: `${star.ringName} · ${ANGLE_AIM_META[aim].label.toLowerCase()}.`,
    agentNotes,
    spotsHit: [],
  };
}
