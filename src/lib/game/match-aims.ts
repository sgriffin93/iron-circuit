import { clamp } from "./rng";
import type {
  AgentNote,
  AgentPlan,
  MatchAim,
  OwnerStyle,
  Promotion,
  Show,
  ShowKind,
  Wrestler,
} from "./types";

export const AIM_META: Record<
  MatchAim,
  { label: string; blurb: string; desk: "Crowd" | "Style" | "Card" }
> = {
  regular: {
    label: "Regular",
    blurb: "A wrestling match. No bonus, no penalty.",
    desk: "Card",
  },
  "work-crowd": {
    label: "Work the crowd",
    blurb: "Opener language. Best when the building is still cold.",
    desk: "Crowd",
  },
  "lift-crowd": {
    label: "Lift the crowd",
    blurb: "The room is cold. Send people who can wake it up. Wasted if they're already loud.",
    desk: "Crowd",
  },
  "calm-crowd": {
    label: "Calm the crowd",
    blurb: "Hold back. Reset a buzzing house to normal so the next match has somewhere to go.",
    desk: "Crowd",
  },
  comedy: {
    label: "Comedy",
    blurb: "Spots that get a laugh. Charisma over chain wrestling. Resets the room. Ugly if nobody's funny.",
    desk: "Style",
  },
  "eye-candy": {
    label: "Eye candy",
    blurb: "Looks, posing, the camera. The wrestling takes a back seat. Resets heat. Entertainment offices live here.",
    desk: "Style",
  },
  story: {
    label: "Story telling",
    blurb: "Shine, heat, comeback, finish. They hold back on the wrestling to tell the story. Psychology is the match.",
    desk: "Card",
  },
  technical: {
    label: "Technical",
    blurb: "Mat wrestling, chain, a limb. Needs technicians. A brawl booked as technical is a note.",
    desk: "Style",
  },
  "high-spots": {
    label: "High spots",
    blurb: "Dives, top rope. Keep it short. Aerials carry it. Stamina goes if you let it run.",
    desk: "Style",
  },
  "wild-brawl": {
    label: "Wild brawl",
    blurb: "Forearms, the floor. Power and toughness. Don't ask for twenty minutes of it.",
    desk: "Style",
  },
  hardcore: {
    label: "Hardcore",
    blurb: "Weapons, the outside, a body that can take it. Injury risk. Short.",
    desk: "Style",
  },
  spectacle: {
    label: "Spectacle",
    blurb: "The one they advertised. Needs a hot room and psychology. If the crowd isn't ready, it crashes.",
    desk: "Card",
  },
  squash: {
    label: "Squash",
    blurb: "One person eats. Short, decisive, a star looking like a star. Don't put a name on the floor.",
    desk: "Card",
  },
};

export const PLAN_META: Record<AgentPlan, { label: string; blurb: string }> = {
  "call-in-ring": {
    label: "Call in ring",
    blurb: "They put it together themselves. Psychology has to be there or it comes apart.",
  },
  scripted: {
    label: "Scripted",
    blurb: "The agent writes the spots. Safer for green workers. A ceiling if they could have gone.",
  },
  open: {
    label: "Open match",
    blurb: "Close and back-and-forth. The loser doesn't get buried. Both people leave standing.",
  },
  "slow-build": {
    label: "Slow build",
    blurb: "Feeling-out, then the match. Needs minutes and a brain in there. Don't put it on a five-minute TV.",
  },
  dominate: {
    label: "Dominate",
    blurb: "The winner is never in trouble. The gap in popularity has to be real.",
  },
  "keep-strong": {
    label: "Keep strong",
    blurb: "The loser goes down without looking small. Protect the name. The crowd still believes they can win.",
  },
};

export function crowdBand(n: number): "cold" | "normal" | "hot" | "very-hot" | "buzzing" {
  if (n < 28) return "cold";
  if (n < 45) return "normal";
  if (n < 63) return "hot";
  if (n < 79) return "very-hot";
  return "buzzing";
}

export function crowdLabel(n: number) {
  const band = crowdBand(n);
  if (band === "cold") return "Cold";
  if (band === "normal") return "Normal";
  if (band === "hot") return "Hot";
  if (band === "very-hot") return "Very hot";
  return "Buzzing";
}

export function startingCrowd(promo: Pick<Promotion, "popularity" | "size">, kind: ShowKind) {
  let n = promo.popularity * 0.22;
  if (kind === "house") n += 26;
  else if (kind === "tv") n += 28;
  else n += 46;
  if (promo.size === "school" || promo.size === "indie") n -= 4;
  if (promo.size === "national" || promo.size === "global") n += 4;
  return clamp(Math.round(n), 16, 72);
}

export function advanceCrowd(temp: number, aim: MatchAim, rating: number, kind: ShowKind) {
  let t = temp;
  const good = rating >= 52;
  const bad = rating < 36;
  switch (aim) {
    case "regular":
      if (good && t < 76) t += 8;
      else if (bad) t -= 7;
      else t += 2;
      break;
    case "work-crowd":
      if (t < 48) t += good ? 12 : 4;
      else if (t < 62) t += 4;
      else t += 0;
      if (bad) t -= 4;
      break;
    case "lift-crowd":
      if (t < 32) t += good ? 16 : 7;
      else t += good ? 3 : 0;
      break;
    case "calm-crowd":
      t = 40;
      break;
    case "comedy":
    case "eye-candy":
      t = 40 + (good ? 6 : -4);
      break;
    case "story":
      t += good ? 5 : bad ? -4 : 1;
      break;
    case "spectacle":
      if (t >= 55 && good) t = Math.min(94, t + 10);
      else if (t < 40) t -= 6;
      else t += good ? 5 : -3;
      break;
    case "squash":
      t += good ? 3 : -2;
      break;
    case "technical":
    case "high-spots":
    case "wild-brawl":
    case "hardcore":
      if (good) t += 6;
      else if (bad) t -= 6;
      else t += 2;
      break;
  }
  if (kind === "house") t -= 1;
  if (kind === "event") t += 1;
  return clamp(Math.round(t), 8, 96);
}

export function advanceCrowdAngle(temp: number, rating: number, type?: string) {
  let t = temp;
  if (type === "brawl") t += rating >= 50 ? 7 : 2;
  else if (type === "hype") t += rating >= 55 ? 5 : 1;
  else if (rating >= 58) t += 4;
  else if (rating < 36) t -= 4;
  else t += 1;
  return clamp(Math.round(t), 8, 96);
}

function avgStat(people: Wrestler[], key: keyof Wrestler["stats"]) {
  if (!people.length) return 0;
  return people.reduce((n, w) => n + w.stats[key], 0) / people.length;
}

function note(text: string, tone: AgentNote["tone"]): AgentNote {
  return { text, tone };
}

export function applyMatchAim(opts: {
  aim: MatchAim;
  plan: AgentPlan[];
  people: Wrestler[];
  minutes: number;
  inRing: number;
  rating: number;
  crowdIn: number;
  kind: ShowKind;
  winner?: Wrestler;
  loser?: Wrestler;
}): { inRing: number; rating: number; holdBack: boolean; notes: AgentNote[] } {
  const { aim, plan, people, minutes, crowdIn, kind, winner, loser } = opts;
  let { inRing, rating } = opts;
  const notes: AgentNote[] = [];
  const add = (ok: boolean, text: string, tone: AgentNote["tone"]) => {
    if (ok && !notes.some((n) => n.text === text)) notes.push(note(text, tone));
  };
  const band = crowdBand(crowdIn);
  const tech = avgStat(people, "technical");
  const aerial = avgStat(people, "aerial");
  const power = avgStat(people, "power");
  const tough = avgStat(people, "toughness");
  const charisma = avgStat(people, "charisma");
  const psych = avgStat(people, "psychology");
  const maxPsych = Math.max(...people.map((w) => w.stats.psychology), 0);
  let holdBack = false;

  add(aim !== "regular" || plan.length > 0, `Aim: ${AIM_META[aim].label}.`, "neutral");

  if (aim === "regular") {
    if (rating >= 55 && band !== "very-hot" && band !== "buzzing") {
      add(true, "A regular match, and they could go. The room moved with it.", "good");
    }
  }

  if (aim === "work-crowd") {
    if (band === "normal" || band === "cold") {
      rating *= 1.06;
      add(true, "Work the Crowd with a room that still needed it. That's an opener.", "good");
    } else {
      rating *= 0.94;
      add(true, "The crowd was already loud. Work the Crowd was a wasted note.", "bad");
    }
  }

  if (aim === "lift-crowd") {
    if (band === "cold") {
      rating *= 1.08;
      add(true, "The crowd was cold coming in. Lift the Crowd was the right call.", "good");
    } else if (band === "hot" || band === "very-hot" || band === "buzzing") {
      rating *= 0.9;
      add(true, "They were already hot. Lift the Crowd had nowhere to go.", "bad");
    } else {
      add(true, "Lift the Crowd on a normal house. Fine. Not a miracle.", "neutral");
    }
  }

  if (aim === "calm-crowd") {
    holdBack = true;
    inRing *= 0.9;
    rating *= 0.92;
    add(true, "Calm the Crowd. They held back. The room reset.", "neutral");
    if (band === "cold" || band === "normal") {
      add(true, "The room didn't need calming. You spent a match on nothing.", "bad");
      rating *= 0.94;
    }
  }

  if (aim === "comedy") {
    holdBack = true;
    inRing *= 0.88;
    if (charisma >= 55) {
      rating = rating * 0.7 + charisma * 0.3;
      add(true, "Comedy. They got the laugh. That's the job.", "good");
    } else {
      rating *= 0.82;
      add(true, "Comedy with nobody funny. The crowd sat there.", "bad");
    }
  }

  if (aim === "eye-candy") {
    holdBack = true;
    inRing *= 0.84;
    if (charisma >= 58) {
      rating = rating * 0.62 + charisma * 0.38;
      add(true, "Eye candy. The camera loved it. The wrestling was never the point.", "good");
    } else {
      rating *= 0.8;
      add(true, "Eye candy with nothing to look at. Don't book that.", "bad");
    }
  }

  if (aim === "story") {
    holdBack = true;
    inRing *= 0.92;
    if (psych >= 55) {
      rating *= 1.06;
      add(true, "Story match. They held back on the wrestling and the crowd followed it.", "good");
    } else {
      rating *= 0.88;
      add(true, "Story telling with no psychology. It was just a match that didn't go anywhere.", "bad");
    }
  }

  if (aim === "technical") {
    if (tech >= 60) {
      inRing *= 1.1;
      rating *= 1.07;
      add(true, "They were asked for a technical match and they could go.", "good");
    } else if (tech < 42) {
      inRing *= 0.86;
      rating *= 0.84;
      add(true, "A technical match with no technicians. That's on the booking.", "bad");
    } else {
      add(true, "Technical enough. Not a clinic.", "neutral");
    }
  }

  if (aim === "high-spots") {
    if (minutes > 15) {
      rating *= 0.9;
      add(true, "High spots for that long. Somebody's legs went, or somebody's luck.", "bad");
    }
    if (aerial >= 58) {
      inRing *= 1.1;
      rating *= 1.07;
      add(true, "High spots. They could fly. The building knew it.", "good");
    } else if (aerial < 40) {
      inRing *= 0.84;
      rating *= 0.82;
      add(true, "High spots with nobody who can fly. That's a note.", "bad");
    }
  }

  if (aim === "wild-brawl") {
    if (minutes > 15) {
      rating *= 0.91;
      add(true, "A wild brawl that long is a street fight that ran out of ideas.", "bad");
    }
    const brawl = Math.max(power, tough);
    if (brawl >= 58) {
      inRing *= 1.08;
      rating *= 1.05;
      add(true, "Wild brawl. They came to fight. The crowd bought it.", "good");
    } else if (brawl < 40) {
      rating *= 0.85;
      add(true, "A brawl with people who don't brawl. It looked like a mistake.", "bad");
    }
  }

  if (aim === "hardcore") {
    if (minutes > 14) {
      rating *= 0.9;
      add(true, "Hardcore that long is how you write an injury report.", "bad");
    }
    if (tough >= 56) {
      inRing *= 1.08;
      rating *= 1.05;
      add(true, "Hardcore. They could take it. The crowd wanted the ugliness.", "good");
    } else {
      rating *= 0.86;
      add(true, "Hardcore with people who can't take a chair. Don't.", "bad");
    }
  }

  if (aim === "spectacle") {
    if (minutes < 12 && kind !== "house") {
      rating *= 0.9;
      add(true, "Not enough time for that kind of match.", "bad");
    }
    if (band === "hot" || band === "very-hot" || band === "buzzing") {
      if (psych >= 52) {
        rating *= 1.1;
        add(true, "The room was ready. Spectacle landed. That's why you build a card.", "good");
      } else {
        rating *= 1.02;
        add(true, "Hot crowd, no psychology. The spectacle was noise.", "neutral");
      }
    } else if (band === "cold") {
      rating *= 0.82;
      add(true, "Spectacle to a cold house. It crashed. Heat the room first.", "bad");
    } else {
      rating *= 0.96;
      add(true, "Spectacle with a normal crowd. They wanted more of a build.", "neutral");
    }
  }

  if (aim === "squash") {
    holdBack = true;
    if (minutes > 9) {
      rating *= 0.9;
      add(true, "Too long for a squash. It felt like they forgot the note.", "bad");
    }
    rating = Math.min(rating, 62);
    inRing = Math.min(inRing, 58);
    if (winner && loser) {
      const gap = winner.popularity - loser.popularity;
      if (gap >= 18) {
        rating *= 1.06;
        add(true, `${winner.ringName} ate them alive. That's a squash. The crowd got the point.`, "good");
      } else if (gap < 6) {
        rating *= 0.88;
        add(true, "A squash between two people at the same level. Nobody looked like a star.", "bad");
      }
      if (loser.popularity >= 48) {
        add(true, `Squash. ${loser.ringName} is buried.`, "bad");
        rating *= 0.92;
      }
    }
  }

  if (plan.includes("call-in-ring") && plan.includes("scripted")) {
    notes.push(note("Call in ring and scripted on the same match. Pick one.", "bad"));
    rating *= 0.96;
  } else if (plan.includes("call-in-ring")) {
    if (maxPsych >= 62) {
      rating *= 1.05;
      add(true, "Called in the ring. They had the psychology to put it together.", "good");
    } else {
      rating *= 0.88;
      add(true, "Called in the ring with no psychology. It came apart in the middle.", "bad");
    }
  } else if (plan.includes("scripted")) {
    if (maxPsych < 52) {
      rating *= 1.04;
      add(true, "Scripted. The green ones needed the paper. They got through it.", "good");
    } else {
      rating *= 0.97;
      add(true, "Scripted with people who could have called it. A ceiling they didn't need.", "neutral");
    }
  }

  if (plan.includes("open")) {
    if (winner && loser && Math.abs(winner.popularity - loser.popularity) < 22) {
      rating *= 1.04;
      add(true, "Open match. Close, back and forth. Both people leave standing.", "good");
    } else {
      add(true, "Open match with a gap that big is just a long squash.", "neutral");
    }
  }

  if (plan.includes("slow-build")) {
    if (minutes >= 12 && psych >= 48) {
      rating *= 1.05;
      add(true, "Slow build. They had the minutes and the brain for it.", "good");
    } else if (minutes < 10) {
      rating *= 0.9;
      add(true, "Slow build on a short match. There's nothing to build.", "bad");
    } else {
      add(true, "Slow build. They tried. The middle still sagged.", "neutral");
    }
  }

  if (plan.includes("dominate")) {
    if (winner && loser && winner.popularity >= loser.popularity + 16) {
      rating *= 1.04;
      add(true, `${winner.ringName} dominated. Never in trouble. That's the note.`, "good");
    } else {
      rating *= 0.9;
      add(true, "Dominate on an even match. They couldn't tell the story you asked for.", "bad");
    }
  }

  if (plan.includes("keep-strong")) {
    add(true, "Keep strong. The loser goes down without looking small.", "good");
  }

  return {
    inRing: clamp(inRing, 8, 99),
    rating: clamp(rating, 10, 99),
    holdBack,
    notes,
  };
}

export function suggestBooking(
  people: Wrestler[],
  show: Show,
  promo: Promotion,
  index: number,
  count: number,
): { aim: MatchAim; plan: AgentPlan[]; minutes: number } {
  const isMain = index === count - 1;
  const isOpen = index === 0;
  const tag = people.length >= 3;
  const a = people[0];
  const b = people[1];
  const aerial = avgStat(people, "aerial");
  const tech = avgStat(people, "technical");
  const power = avgStat(people, "power");
  const charisma = avgStat(people, "charisma");
  const psych = avgStat(people, "psychology");
  const popGap = a && b ? Math.abs(a.popularity - b.popularity) : 0;
  const style: OwnerStyle = promo.ownerStyle;
  const plan: AgentPlan[] = [];

  let aim: MatchAim = "regular";
  let minutes = show.kind === "house" ? (isMain ? 12 : 8) : isMain ? 18 : 10;

  if (!isMain && popGap >= 26 && (a?.popularity ?? 0) >= 36) {
    aim = "squash";
    minutes = show.kind === "house" ? 6 : 5;
    plan.push("dominate");
  } else if (isOpen && show.kind !== "house" && count >= 4) {
    aim = "work-crowd";
    minutes = 8;
  } else if (isMain && show.kind === "event") {
    aim = "spectacle";
    minutes = 18;
    plan.push("slow-build");
  } else if (isMain && style === "territory") {
    aim = "story";
    minutes = 14;
  } else if (isMain && (style === "workrate" || style === "sports")) {
    aim = tech >= 55 ? "technical" : "regular";
    minutes = 16;
    plan.push("slow-build");
  } else if (isMain && (style === "entertainment" || style === "flashy")) {
    aim = "spectacle";
    minutes = 14;
  } else if (aerial >= 58 && aerial >= tech + 6) {
    aim = "high-spots";
    minutes = tag ? 12 : 9;
  } else if (power >= 60 && tech < 46) {
    aim = "wild-brawl";
    minutes = 9;
  } else if (style === "entertainment" && charisma >= 60 && !isMain) {
    aim = "eye-candy";
    minutes = 7;
  } else if (style === "cheap" && !isMain && popGap >= 14) {
    aim = "squash";
    minutes = 6;
    plan.push("dominate");
  }

  if (psych >= 60 && aim !== "squash" && aim !== "eye-candy") {
    plan.push("call-in-ring");
  } else if (psych < 48 && aim !== "squash") {
    plan.push("scripted");
  }

  if (a && b && Math.abs(a.popularity - b.popularity) < 12 && aim !== "squash") {
    if (!plan.includes("open")) plan.push("open");
  }
  if (b && b.popularity >= 50 && aim !== "squash" && !isMain) {
    plan.push("keep-strong");
  }

  return { aim, plan, minutes };
}

export function aimSpots(aim: MatchAim): string[] {
  switch (aim) {
    case "technical":
      return [
        "Wristlock, takeover, crucifix. {a} stays on the holds. {b} has to answer.",
        "Chain wrestling. {a} floats over, turns it into a stretch.",
        "A real hold from {a}. Not a rest. {b}'s shoulder.",
        "They stay on the mat.",
        "{a} with a dragon screw. {b} sells the knee like they mean it.",
      ];
    case "high-spots":
      return [
        "{a} to the top.",
        "Tope from {a}. {b} is late getting up.",
        "Springboard. {a} catches air and {b} in the same motion.",
        "They trade dives.",
        "{a} on the apron, {b} in the ring — hurricanrana, and the cheap seats stand.",
      ];
    case "wild-brawl":
      return [
        "No lock-up. {a} is already swinging. {b} came for a wrestling match and got a fight.",
        "Forearms in the corner until the referee has to pick a number.",
        "They spill to the floor.",
        "{a} with a lariat. {b} goes down.",
        "Stomps. Choke. The ropes are just a place to catch your breath.",
      ];
    case "hardcore":
      return [
        "The chair is in right after the bell.",
        "{a} sends {b} into the barricade.",
        "A shot with something that isn't legal. The official is counting, not stopping it.",
        "Blood in the hairline. The crowd wanted ugliness. They're getting it.",
        "{b} is on the floor with the ring steps. {a} does not wait.",
      ];
    case "story":
      return [
        "Shine. {face} looks like the person this building drove in for.",
        "Cut-off. {heel} with a cheap shot, and the story turns.",
        "{heel} wrings {face} out. Heat.",
        "Hope spot. {face} fires. The clap turns into a roar, then {heel} shuts it.",
        "They're telling it in sequence: shine, heat, comeback.",
      ];
    case "spectacle":
      return [
        "Event lighting. Event pace. They know what night this is.",
        "{a} and {b} stall for the cameras, then they actually wrestle.",
        "A hold with a purpose. The match is being built, not filled.",
        "The nearfall is coming. You can feel the building lean.",
        "This is the one they advertised. Treat it like it.",
      ];
    case "squash":
      return [
        "{a} doesn't wait. {b} is getting beat.",
        "One flurry from {b}. {a} no-sells it like a courtesy.",
        "Powerslam. The crowd already knows who is going home standing.",
        "Short. That's a squash.",
      ];
    case "comedy":
      return [
        "{a} with a spot that gets a laugh. Cheap, clean, it works.",
        "They bump heads on purpose. The third row gets it.",
        "A rest hold that turns into a bit.",
        "{b} sells it like a cartoon. That's the note.",
      ];
    case "eye-candy":
      return [
        "Posing. The hard cam loves a body. The wrestling can wait.",
        "{a} stalls on the ropes like the camera asked for it.",
        "A lock-up for the camera. Eye candy.",
        "They flex. The crowd came to look. They're looking.",
      ];
    case "work-crowd":
      return [
        "They're working the people who actually bought a ticket. That's an opener.",
        "A hold the cheap seats can follow. Work the crowd, not the tape.",
        "{a} plays to the aisle. {b} makes them wait, then answers.",
        "The building is still sitting down. This match is supposed to stand them up.",
      ];
    case "lift-crowd":
      return [
        "The clap died before they came out. Somebody has to wake this room up.",
        "{a} goes to the floor on purpose.",
        "They're starting a noise.",
        "If this building doesn't come with them, the rest of the card dies.",
      ];
    case "calm-crowd":
      return [
        "They're holding back. The room was too loud. This is a reset.",
        "Rest holds with a purpose: let them breathe so the next match has somewhere to go.",
        "No dives. No cheap heat. Calm the crowd. That's the job tonight.",
        "A wrestling match at three-quarter speed. The buzzing dies on purpose.",
      ];
    default:
      return [
        "{a} meets {b} in the middle. Collar-and-elbow. A wrestling match.",
        "Hold, strike, cover.",
        "{a} with a running knee. {b} sells it like they mean it.",
        "Nothing fancy. That's a regular match.",
      ];
  }
}

export function crowdCall(band: ReturnType<typeof crowdBand>): string[] {
  if (band === "cold") {
    return [
      "This building is sitting. Somebody in the third row is reading a program.",
      "Cold house. You can hear the ring. That's a problem.",
      "The clap died. This town is waiting on a reason.",
    ];
  }
  if (band === "hot") {
    return [
      "They're already loud. Don't step on it.",
      "Hot crowd. The nearfalls will land if they don't rush them.",
      "Listen to that. That's a live town.",
    ];
  }
  if (band === "very-hot") {
    return [
      "Very hot. The building is ahead of the match. Keep up.",
      "They're on their feet before the spot. That's a gift. Don't waste it.",
    ];
  }
  if (band === "buzzing") {
    return [
      "They're at the ceiling. A quiet match would be a crime.",
      "Buzzing. Anything short of a finish is going to feel like a stall.",
    ];
  }
  return [
    "Normal house. They'll go where the match takes them.",
    "The room is waiting. Give them something to answer.",
  ];
}

export function aimOf(seg: { matchAim?: MatchAim; kind?: string }): MatchAim {
  if (seg.kind === "angle") return "regular";
  return seg.matchAim ?? "regular";
}

export function planOf(seg: { agentPlan?: AgentPlan[] }): AgentPlan[] {
  return seg.agentPlan ?? [];
}
