import type { Alignment, CatchphraseState, Promotion, Wrestler } from "./types";

export type CrowdTemp =
  | "white-hot"
  | "very-hot"
  | "hot"
  | "warm"
  | "normal"
  | "restless"
  | "cold"
  | "dead"
  | "hostile";

export type ChantKind =
  | "this-is-awesome"
  | "holy-shit"
  | "name-face"
  | "name-heel-heat"
  | "name-go-away"
  | "catchphrase"
  | "yes"
  | "boring"
  | "you-cant-wrestle"
  | "heavy-boos"
  | "silence"
  | "golf-clap"
  | "dueling";

export type VoiceLine = {
  speaker: "CROWD" | "PBP" | "COLOR";
  text: string;
  kind?: ChantKind;
};

export type CrowdWorker = {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  alignment: Alignment;
  pop: number;
  charisma: number;
  mic: number;
  catchphrase?: CatchphraseState | null;
};

export type CrowdContext = {
  rating: number;
  heatAfter: number;
  houseShow: boolean;
  spot: "entrance" | "early" | "heat" | "hope" | "nearfall" | "finish" | "aftermath";
};

const SYLLABLE_EASY = /^[A-Za-z]{2,10}$/;

export function asCrowdWorker(w: Wrestler): CrowdWorker {
  const parts = w.ringName.split(/\s+/).filter(Boolean);
  return {
    id: w.id,
    name: w.ringName,
    firstName: parts[0] ?? w.ringName,
    lastName: parts[parts.length - 1] ?? w.ringName,
    alignment: w.alignment,
    pop: w.popularity,
    charisma: w.stats.charisma,
    mic: Math.round(w.stats.charisma * 0.65 + w.stats.psychology * 0.35),
    catchphrase: w.catchphrase ?? null,
  };
}

export function entertainmentOf(promo: Pick<Promotion, "ownerStyle">): number {
  switch (promo.ownerStyle) {
    case "entertainment":
      return 84;
    case "flashy":
      return 74;
    case "territory":
      return 48;
    case "cheap":
      return 40;
    case "sports":
      return 28;
    case "workrate":
      return 22;
    default:
      return 45;
  }
}

export function crowdTemp(rating: number, heat: number): CrowdTemp {
  if (heat >= 88 && rating >= 82) return "white-hot";
  if (heat >= 78 && rating >= 72) return "very-hot";
  if (heat >= 68 || rating >= 70) return "hot";
  if (heat >= 55 || rating >= 58) return "warm";
  if (heat >= 45 || rating >= 48) return "normal";
  if (heat >= 36) return "restless";
  if (heat >= 26) return "cold";
  if (rating < 28) return "hostile";
  return "dead";
}

function clapName(w: CrowdWorker): string {
  const last = w.lastName;
  const first = w.firstName;
  if (SYLLABLE_EASY.test(last) && last.length <= 8) return last.toUpperCase();
  if (SYLLABLE_EASY.test(first) && first.length <= 8) return first.toUpperCase();
  return last.toUpperCase();
}

function letsGo(w: CrowdWorker): string {
  const token = clapName(w);
  const pretty = token[0] + token.slice(1).toLowerCase();
  return `Let's go ${pretty}!`;
}

export function phraseIsOver(p: CatchphraseState | null | undefined): boolean {
  return !!p && p.over >= 48;
}

export function phraseIsWhiteHot(p: CatchphraseState | null | undefined): boolean {
  return !!p && p.over >= 75;
}

export function tickCatchphrase(
  w: CrowdWorker,
  ctx: { promoRating: number; crowdHot: boolean; entertainment: number },
): { over: number; hits: number; crossed?: "catching" | "over" | "owned" } {
  const p = w.catchphrase;
  if (!p) return { over: 0, hits: 0 };

  const raw =
    ctx.promoRating * 0.35 +
    w.charisma * 0.25 +
    w.mic * 0.2 +
    w.pop * 0.1 +
    ctx.entertainment * 0.1;
  const heatBonus = ctx.crowdHot ? 8 : 0;
  const forcedPenalty = ctx.promoRating < 40 ? 12 : 0;
  const gain = Math.max(0, Math.round((raw + heatBonus - forcedPenalty - 42) / 9));
  const over = Math.min(100, p.over + gain);
  const hits = p.hits + 1;

  let crossed: "catching" | "over" | "owned" | undefined;
  if (p.over < 25 && over >= 25) crossed = "catching";
  if (p.over < 48 && over >= 48) crossed = "over";
  if (p.over < 75 && over >= 75) crossed = "owned";
  return { over, hits, crossed };
}

export function rumorForPhrase(w: CrowdWorker, crossed: "catching" | "over" | "owned"): { headline: string; body: string } {
  const phrase = w.catchphrase?.text ?? "the line";
  if (crossed === "catching") {
    return {
      headline: `A pocket of the building is answering ${w.name}`,
      body: `Crowds have started answering ${w.name} when they hit "${phrase}." Not a chant yet.`,
    };
  }
  if (crossed === "over") {
    return {
      headline: `"${phrase}" is getting over`,
      body: `The "${phrase}" chant is catching. The crowd started answering ${w.name}.`,
    };
  }
  return {
    headline: `"${phrase}" belongs to the crowd now`,
    body: `"${phrase}" belongs to the crowd now. ${w.name} just says it.`,
  };
}

function crowdForTemp(temp: CrowdTemp, workers: CrowdWorker[], ctx: CrowdContext): VoiceLine[] {
  const faces = workers.filter((w) => w.alignment === "face").sort((a, b) => b.pop - a.pop);
  const heels = workers.filter((w) => w.alignment === "heel").sort((a, b) => b.pop - a.pop);
  const star = [...workers].sort((a, b) => b.pop - a.pop)[0];
  const overFace = faces.find((w) => w.pop >= 32);
  const overHeel = heels.find((w) => w.pop >= 32);
  const ownedPhrase = workers.find((w) => phraseIsOver(w.catchphrase));
  const lines: VoiceLine[] = [];
  const C = (text: string, kind: ChantKind): VoiceLine => ({ speaker: "CROWD", text, kind });

  switch (temp) {
    case "white-hot":
      if (ctx.spot === "nearfall" || ctx.spot === "finish") {
        lines.push(C("THIS IS AWESOME! THIS IS AWESOME!", "this-is-awesome"));
        if (ctx.spot === "nearfall") lines.push(C("HOLY SHIT! HOLY SHIT!", "holy-shit"));
      } else if (ctx.spot === "entrance" || ctx.spot === "hope") {
        if (overFace) lines.push(C(`${letsGo(overFace)} ${letsGo(overFace)}`, "name-face"));
        if (ownedPhrase?.catchphrase) {
          lines.push(C(`${ownedPhrase.catchphrase.text}! ${ownedPhrase.catchphrase.text}!`, "catchphrase"));
        }
      } else {
        lines.push(C("THIS IS AWESOME! THIS IS AWESOME!", "this-is-awesome"));
      }
      break;
    case "very-hot":
      if (ctx.spot === "nearfall") {
        if (ctx.rating >= 80) lines.push(C("This is awesome! This is awesome!", "this-is-awesome"));
        lines.push(C("YES! YES! YES!", "yes"));
      } else if (ctx.spot === "entrance" || ctx.spot === "hope" || ctx.spot === "aftermath") {
        if (overFace) lines.push(C(letsGo(overFace), "name-face"));
        else if (star && star.pop >= 32 && star.alignment !== "heel") lines.push(C(letsGo(star), "name-face"));
        if (ownedPhrase?.catchphrase) lines.push(C(`${ownedPhrase.catchphrase.text}!`, "catchphrase"));
      } else if (ctx.spot === "heat") {
        if (overHeel) lines.push(C(`${clapName(overHeel)} sucks! ${clapName(overHeel)} sucks!`, "name-heel-heat"));
        if (overFace && overHeel) {
          lines.push(C(`${letsGo(overFace)}  —  ${clapName(overHeel)} SUCKS!`, "dueling"));
        }
      } else if (ctx.spot === "finish") {
        if (ctx.rating >= 80) lines.push(C("This is awesome! This is awesome!", "this-is-awesome"));
      }
      break;
    case "hot":
      if (ctx.spot === "nearfall") lines.push(C("YES! YES! YES!", "yes"));
      else if (ctx.spot === "entrance") {
        if (overFace) lines.push(C(letsGo(overFace), "name-face"));
        else if (overHeel) lines.push(C("BOOOOOO!", "heavy-boos"));
        if (ownedPhrase?.catchphrase && phraseIsWhiteHot(ownedPhrase.catchphrase)) {
          lines.push(C(`${ownedPhrase.catchphrase.text}!`, "catchphrase"));
        }
      } else if (ctx.spot === "heat" && overFace && overHeel) {
        lines.push(C(`${letsGo(overFace)}  —  ${clapName(overHeel)} SUCKS!`, "dueling"));
      } else if (ctx.spot === "hope" && overFace) {
        lines.push(C(letsGo(overFace), "name-face"));
      } else if (overHeel && ctx.spot === "early") {
        lines.push(C("BOOOOOO!", "heavy-boos"));
      }
      break;
    case "warm":
      if (overFace && (ctx.spot === "entrance" || ctx.spot === "hope")) {
        lines.push(C(letsGo(overFace), "name-face"));
      } else if (overHeel && ctx.spot === "entrance") {
        lines.push(C("*heavy boos on the way down the aisle*", "heavy-boos"));
      } else if (ctx.spot === "entrance" || ctx.spot === "early") {
        lines.push(C("*a clean pop*", "golf-clap"));
      }
      break;
    case "normal":
      if (overFace && ctx.spot === "entrance") lines.push(C(letsGo(overFace), "name-face"));
      else if (ctx.spot === "entrance" || ctx.spot === "early") {
        lines.push(C("*polite reaction. Nobody is standing.*", "golf-clap"));
      }
      break;
    case "restless":
      if (ctx.spot === "heat" || ctx.spot === "early") lines.push(C("BORING! BOR-ING!", "boring"));
      else if (ctx.spot === "finish" || ctx.spot === "nearfall") {
        lines.push(C("*a ripple of conversation. They have checked out of this one.*", "silence"));
      }
      break;
    case "cold":
      if (ctx.spot === "early" || ctx.spot === "heat" || ctx.spot === "finish") {
        lines.push(C("*the building goes quiet*", "silence"));
        if (star && star.pop < 35) lines.push(C("You can't wrestle! You can't wrestle!", "you-cant-wrestle"));
      }
      break;
    case "dead":
      if (ctx.spot !== "entrance") lines.push(C("*silence. You can hear the ring ropes.*", "silence"));
      break;
    case "hostile":
      if (star) lines.push(C(`${clapName(star)} SUCKS! GET HIM OUT!`, "name-go-away"));
      lines.push(C("*heavy boos. Go-away heat.*", "heavy-boos"));
      break;
  }

  return lines.filter((l) => l.kind !== "catchphrase" || !!ownedPhrase);
}

export function boothOnCrowd(chant: VoiceLine): VoiceLine[] {
  if (chant.speaker !== "CROWD") return [];
  switch (chant.kind) {
    case "this-is-awesome":
      return [{ speaker: "PBP", text: "Listen to that building." }];
    case "holy-shit":
      return [{ speaker: "PBP", text: "The whole place just came out of its seat." }];
    case "silence":
      return [{ speaker: "PBP", text: "You can hear a pin drop." }];
    case "boring":
      return [{ speaker: "COLOR", text: "They're turning on this. You can't talk over that." }];
    case "heavy-boos":
      return [{ speaker: "PBP", text: "That is a shower of boos." }];
    case "name-go-away":
      return [{ speaker: "COLOR", text: "The crowd wants them gone." }];
    case "catchphrase":
      return [{ speaker: "COLOR", text: "The crowd stole that line. That's when you know it's over." }];
    case "name-face":
      return [{ speaker: "PBP", text: "They're chanting the name. That's the whole job." }];
    case "dueling":
      return [{ speaker: "COLOR", text: "Dueling chants. This building is split right down the middle." }];
    case "yes":
      return [{ speaker: "PBP", text: "The count. The building is counting with them." }];
    default:
      return [];
  }
}

export type CrowdBeat = { temp: CrowdTemp; lines: VoiceLine[] };

export function crowdBeat(workers: CrowdWorker[], ctx: CrowdContext): CrowdBeat {
  const temp = crowdTemp(ctx.rating, ctx.heatAfter);
  const used: CrowdTemp =
    ctx.houseShow && (temp === "white-hot" || temp === "very-hot") ? "hot" : temp;
  const lines = crowdForTemp(used, workers, ctx);
  const cap = ctx.houseShow ? 1 : used === "white-hot" || used === "very-hot" ? 2 : 1;
  return { temp: used, lines: lines.slice(0, cap) };
}

export function agentCrowdNote(temp: CrowdTemp): string | null {
  switch (temp) {
    case "white-hot":
      return "The crowd was white hot.";
    case "very-hot":
      return "Strong live reaction. Name chants, real heat. Keep this pairing.";
    case "hot":
      return "The crowd stayed with it. That's a working building.";
    case "warm":
      return "Polite-to-good. Nobody left, nobody stood on the chairs.";
    case "normal":
      return null;
    case "restless":
      return "The crowd was not invested. You could hear the conversations in the back.";
    case "cold":
      return "Dead air in spots. The crowd checked out and did not come back.";
    case "dead":
      return "Silence. The worst sound in the business.";
    case "hostile":
      return "Go-away heat. They weren't booing the character. They were booing the booking.";
  }
}
