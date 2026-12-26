import { chance, pick } from "./rng";
import type { ShowCrew } from "./staff";
import { staffWithRole } from "./staff";
import { AIM_META, aimOf, applyMatchAim, crowdBand, crowdCall, planOf } from "./match-aims";
import { scriptMatch } from "./match-action";
import { agentCrowdNote, asCrowdWorker, boothOnCrowd, crowdBeat } from "./crowd-voice";
import type { CrowdContext, CrowdTemp } from "./crowd-voice";
import type {
  AgentNote,
  Feud,
  GameSave,
  NewsItem,
  Promotion,
  Segment,
  Show,
  ShowKind,
  Wrestler,
} from "./types";
import { voiceOf } from "./voices";
import type { VoicePack } from "./voices";
import { windowOpen } from "./contracts";
import { awardsOf, awardsYearOf } from "./awards";
import { upcomingPle } from "./events";
import { TEMP_LABEL, feudForSegment, feudSwing, feudTemp, mainEventStoryPenalty, openFeudsOf } from "./feuds";
import { sideLabel } from "./teams";
import { scriptAngle } from "./promo";

import { boothPersonalityLine } from "./personality";
import { readPop } from "./career";
import { activeInjury, daysLine } from "./injuries";

function fill(tpl: string, map: Record<string, string>) {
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

function say(name: string, line: string) {
  return `${name}: ${line}`;
}

function pushCrowd(
  play: string[],
  people: Wrestler[],
  ctx: CrowdContext,
  booth: { pbp: string; col: string | null },
  rng: () => number,
): CrowdTemp {
  const beat = crowdBeat(people.map(asCrowdWorker), ctx);
  let boothed = false;
  for (const line of beat.lines) {
    play.push(`CROWD: ${line.text}`);
    if (boothed) continue;
    const extra = boothOnCrowd(line);
    const first = extra[0];
    if (!first) continue;
    if (!chance(rng, line.kind === "golf-clap" ? 0.25 : 0.72)) continue;
    const who = first.speaker === "COLOR" && booth.col ? booth.col : booth.pbp;
    play.push(say(who, first.text));
    boothed = true;
  }
  return beat.temp;
}

function crowdFor(rating: number, pop: number, kind: ShowKind) {
  let c = rating * 0.7 + pop * 0.25;
  if (kind === "house") c -= 8;
  if (kind === "event") c += 6;
  return Math.max(12, Math.min(99, Math.round(c)));
}

function agentLine(text: string, tone: AgentNote["tone"]): AgentNote {
  return { text, tone };
}

function workrate(w: Wrestler) {
  const s = w.stats;
  return (s.power + s.technical + s.aerial + s.stamina + s.psychology) / 5;
}

function heardAs(people: Wrestler[], show: Show): Wrestler[] {
  const city = show.abroad?.trim();
  if (!city) return people;
  return people.map((w) => {
    const pop = readPop(w, city);
    return pop === w.popularity ? w : { ...w, popularity: pop };
  });
}

function avgStat(people: Wrestler[], fn: (w: Wrestler) => number) {
  if (!people.length) return 0;
  return people.reduce((n, w) => n + fn(w), 0) / people.length;
}

function sortBy(people: Wrestler[], fn: (w: Wrestler) => number) {
  return [...people].sort((x, y) => fn(y) - fn(x));
}

function pairChem(a: Wrestler, b: Wrestler) {
  let c = 1;
  if (a.alignment !== b.alignment) c += 0.06;
  if (a.style !== b.style) c += 0.04;
  if (a.alignment === b.alignment && a.alignment === "face") c -= 0.04;
  return c;
}

export function narrateSegment(
  seg: Segment,
  people: Wrestler[],
  promo: Promotion,
  show: Show,
  rating: number,
  rng: () => number,
  titleName: string | null | undefined,
  crew: ShowCrew,
  crowdIn = 40,
  feuds?: Feud[],
  save?: GameSave,
) {
  const kind = show.kind === "house" ? "house show" : show.kind === "tv" ? "television" : "event";
  const playV = voiceOf(crew.play.voiceId);
  const colorV = crew.color ? voiceOf(crew.color.voiceId) : null;

  if (!people.length) {
    return {
      playByPlay: [say(crew.play.name, take(rng, bag(playV.empty), playV.empty))],
      finish: "No contest.",
      finishKind: "no-contest",
      crowd: 12,
      notes: "Empty segment.",
      agentNotes: [agentLine("You sent out nobody. Don't do that.", "bad")],
      spotsHit: [],
    };
  }

  if (seg.kind === "angle") {
    return scriptAngle({
      seg,
      people: heardAs(people, show),
      promo,
      show,
      rating,
      rng,
      crew,
      feuds,
      save,
    });
  }

  return narrateMatch(seg, people, promo, show, rating, rng, titleName, crew, playV, colorV, kind, crowdIn, feuds, save);
}

function narrateMatch(
  seg: Segment,
  people: Wrestler[],
  promo: Promotion,
  show: Show,
  rating: number,
  rng: () => number,
  titleName: string | null | undefined,
  crew: ShowCrew,
  playV: VoicePack,
  colorV: VoicePack | null,
  kind: string,
  crowdIn: number,
  feuds: Feud[] | undefined,
  save: GameSave | undefined,
) {
  const names = people.map((w) => w.ringName);
  const room = heardAs(people, show);
  const a = people[0]!;
  const b = people[1] ?? a;
  const winner = seg.winnerId ? people.find((w) => w.id === seg.winnerId) : undefined;
  const loser = winner ? people.find((w) => w.id !== winner.id) : undefined;
  const tag = people.length >= 3;
  const minutes = seg.minutes;
  const play: string[] = [];
  const pbp = crew.play.name;
  const col = crew.color?.name ?? null;
  const ref = crew.referee ?? "the referee";
  const aim = aimOf(seg);
  const plan = planOf(seg);
  const squash = aim === "squash" || plan.includes("dominate");
  const comedy = aim === "comedy" || aim === "eye-candy";
  const covering = feudForSegment(feuds, promo.id, people.map((w) => w.id));
  const script = scriptMatch({
    people,
    division: seg.division,
    minutes,
    aim,
    plan,
    rating,
    winner,
    loser,
    titleName: titleName ?? null,
    referee: ref,
    rng,
    spots: seg.spots,
    feudBeat: covering?.direction?.beat,
    stipulation: seg.stipulation,
  });
  const map = {
    ...script.map,
    kind,
    sa: a.style,
    sb: b.style,
    announcer: crew.announcer ?? pbp
  };

  const open = bag(playV.open);
  const titleL = bag(playV.title);
  const clash = bag(playV.clash);
  const heat = bag(playV.heat);
  const rest = bag(playV.rest);
  const comeback = bag(playV.comeback);
  const tagL = bag(playV.tag);
  const hotTag = bag(playV.hotTag);
  const near = bag(playV.near);
  const botch = bag(playV.botch);
  const dead = bag(playV.dead);
  const house = bag(playV.house);
  const tv = bag(playV.tv);
  const event = bag(playV.event);
  const ticP = bag(playV.tic);
  const ticC = colorV ? bag(colorV.tic) : [];
  const react = colorV ? bag(colorV.react) : bag(playV.react);
  const fin = bag(playV.finisher);
  const sig = bag(playV.signature);

  if (crew.announcer && show.kind !== "house") {
    play.push(
      say(
        crew.announcer,
        titleName ?
        `The following contest is for the ${titleName}. ${names.join(" versus ")}.` :
        tag ?
        `The following is a tag-team contest. ${
        save && people[0] && people[1] && people[2] ?
        `${sideLabel(save, people[0], people[1])} versus ${sideLabel(save, people[2], people[3])}. ` :
        ""}${
        minutes} minutes.` :
        `The following contest is scheduled for one fall, ${minutes} minutes. ${a.ringName} versus ${b.ringName}.`
      )
    );
  }

  if (crew.host && show.kind === "tv") {
    play.push(
      say(
        crew.host,
        pick(rng, [
        `${a.ringName} versus ${b.ringName}.`,
        `Back from break. ${a.ringName} versus ${b.ringName}.`,
        `${a.ringName} and ${b.ringName} are next.`]
        )
      )
    );
  }

  play.push(script.opening);
  if (titleName) play.push(say(pbp, fill(take(rng, titleL, playV.title), map)));else
  play.push(say(pbp, fill(take(rng, open, playV.open), map)));

  if (save) {
    const playStaff = staffWithRole(save, promo.id, "play-by-play");
    const colorStaff = staffWithRole(save, promo.id, "color");
    const tic = boothPersonalityLine(playStaff, rng);
    if (tic) play.push(say(pbp, tic));
    else {
      const ctic = boothPersonalityLine(colorStaff, rng);
      if (ctic && col) play.push(say(col, ctic));
    }
  }

  const coveringNote = covering;
  if (coveringNote) {
    const temp = feudTemp(coveringNote.heat);
    if (temp === "white-hot" || temp === "hot") {
      play.push(
        say(
          pbp,
          pick(rng, [
          `${coveringNote.name} is ${TEMP_LABEL[temp].toLowerCase()}. The crowd has a side.`,
          `${coveringNote.name} has heat.`]
          )
        )
      );
    } else if (temp === "building") {
      play.push(say(pbp, `${coveringNote.name} is still being built.`));
    } else {
      play.push(say(pbp, `${coveringNote.name} is ${TEMP_LABEL[temp].toLowerCase()}. This crowd has heard this one.`));
    }
  }

  const booth = { pbp, col };
  const houseShow = show.kind === "house";
  let liveTemp = pushCrowd(
    play,
    room,
    { rating, heatAfter: crowdIn, houseShow, spot: "entrance" },
    booth,
    rng
  );

  if (col && colorV && chance(rng, 0.55)) {
    play.push(say(col, fill(take(rng, ticC, colorV.tic), map)));
  }

  if (plan.includes("slow-build") && minutes >= 10) {
    play.push(
      say(
        pbp,
        pick(rng, [
        "Slow build. Feeling-out.",
        "Slow build. They're taking their time."]
        )
      )
    );
  }

  const band = crowdBand(crowdIn);
  let bodyIdx = 0;
  let calledStolen = false;
  let calledBlood = false;
  const boothSpot = (line: string) => {
    if (!calledStolen && script.stolen && /stolen|That's not theirs|own finish|their own finish|'s finish/i.test(line)) {
      play.push(
        say(
          col ?? pbp,
          pick(rng, [
            "That's HIS finish.",
            "He just hit the other man's finish.",
            "Stolen finish.",
          ]),
        ),
      );
      calledStolen = true;
    }
    if (!calledBlood && script.bled && /color|juicing|busted open|opened up/i.test(line)) {
      play.push(
        say(
          pbp,
          pick(rng, ["That's color.", "They're juicing.", "They're busted open."]),
        ),
      );
      calledBlood = true;
    }
  };
  for (const line of script.body) {
    play.push(line);
    boothSpot(line);
    const heatish = /heat|cheap shot|wrong corner|wringing|chokes/i.test(line);
    const comebackish = /comeback|hope spot|no-selling|fires/i.test(line);
    const tagish = /isolates|blind tag|hot tag/i.test(line);
    const sigish = /hits the |plants the /i.test(line);
    const botchish = /slips|bump heads|mistimes/i.test(line);
    const restish = /chinlock|rest hold|head scissors|body scissors/i.test(line);
    const isSpot = /^SPOT:/.test(line);

    if (heatish && !squash && !comedy) {
      if (!isSpot) play.push(say(pbp, fill(take(rng, heat, playV.heat), map)));
      liveTemp = pushCrowd(play, room, { rating, heatAfter: crowdIn, houseShow, spot: "heat" }, booth, rng);
    } else if (comebackish) {
      if (!isSpot) play.push(say(pbp, fill(take(rng, comeback, playV.comeback), map)));
      liveTemp = pushCrowd(play, room, { rating, heatAfter: crowdIn, houseShow, spot: "hope" }, booth, rng);
    } else if (tagish && tag) {
      play.push(say(pbp, fill(take(rng, /hot tag/i.test(line) ? hotTag : tagL, /hot tag/i.test(line) ? playV.hotTag : playV.tag), map)));
    } else if (sigish && chance(rng, 0.7)) {
      play.push(say(pbp, fill(take(rng, sig, playV.signature), map)));
    } else if (botchish) {
      play.push(say(pbp, fill(take(rng, botch, playV.botch), map)));
    } else if (restish && chance(rng, 0.45)) {
      play.push(say(pbp, fill(take(rng, rest, playV.rest), map)));
    } else if (bodyIdx === 1 && a.style !== b.style && chance(rng, 0.55)) {
      play.push(say(pbp, fill(take(rng, clash, playV.clash), map)));
    } else if (col && colorV && chance(rng, 0.28)) {
      play.push(say(col, fill(take(rng, ticC, colorV.tic), map)));
    } else if (chance(rng, 0.18)) {
      play.push(say(pbp, fill(take(rng, ticP, playV.tic), map)));
    }

    if (bodyIdx === 0 && chance(rng, 0.65) && aim !== "calm-crowd") {
      liveTemp = pushCrowd(play, room, { rating, heatAfter: crowdIn, houseShow, spot: "early" }, booth, rng);
      if (liveTemp === "normal" || liveTemp === "warm") {
        play.push(say(pbp, fill(take(rng, bag(crowdCall(band)), crowdCall(band)), map)));
      }
    }
    bodyIdx += 1;
  }

  if (show.kind === "house" && chance(rng, 0.35)) play.push(say(pbp, take(rng, house, playV.house)));else
  if (show.kind === "tv" && chance(rng, 0.35) && !squash) play.push(say(pbp, take(rng, tv, playV.tv)));else
  if (show.kind === "event" && chance(rng, 0.4)) play.push(say(pbp, take(rng, event, playV.event)));

  if (rating < 38 && band === "cold") play.push(say(pbp, take(rng, dead, playV.dead)));

  for (const nearFall of script.nears) {
    play.push(nearFall.setup);
    boothSpot(nearFall.setup);
    if (nearFall.count) {
      play.push(nearFall.count);
      boothSpot(nearFall.count);
    }
    if (chance(rng, 0.6)) {
      play.push(say(pbp, fill(take(rng, near, playV.near), map)));
    }
    if (col && (show.kind === "tv" || show.kind === "event") && chance(rng, 0.75)) {
      play.push(say(col, fill(take(rng, react, colorV?.react ?? playV.react), { b: script.map.b })));
    }
    liveTemp = pushCrowd(play, room, { rating, heatAfter: crowdIn, houseShow, spot: "nearfall" }, booth, rng);
  }

  for (const line of script.finishAction) {
    play.push(line);
    boothSpot(line);
  }
  if (winner && chance(rng, 0.7) && winner.finisher) {
    play.push(
      say(pbp, fill(take(rng, fin, playV.finisher), { ...map, a: winner.ringName, b: (loser ?? b).ringName, move: winner.finisher }))
    );
  }
  if (winner && script.finishKind === "pin") {
    play.push(say(pbp, fill(take(rng, bag(playV.pin), playV.pin), { ...map, a: winner.ringName, b: (loser ?? b).ringName })));
  } else if (winner && script.finishKind === "submit") {
    play.push(say(pbp, fill(take(rng, bag(playV.submit), playV.submit), { ...map, a: winner.ringName, b: (loser ?? b).ringName })));
  } else if (winner && script.finishKind === "dq") {
    play.push(say(pbp, fill(take(rng, bag(playV.dq), playV.dq), { ...map, a: winner.ringName, b: (loser ?? b).ringName })));
  } else if (!winner) {
    play.push(say(pbp, fill(take(rng, bag(playV.draw), playV.draw), map)));
  }

  if (col && colorV && chance(rng, 0.6)) {
    play.push(say(col, fill(take(rng, bag(colorV.tic), colorV.tic), map)));
  }

  liveTemp = pushCrowd(play, room, { rating, heatAfter: crowdIn, houseShow, spot: "finish" }, booth, rng);

  const crowd = crowdFor(rating, avgStat(room, (w) => w.popularity), show.kind);
  const agentNotes = matchAgentNotes(seg, room, promo, show, rating, crowd, script.finishKind, titleName, rng, liveTemp, feuds);
  const vs = tag ? names.join(" / ") : `${a.ringName} vs ${b.ringName}`;
  const notes = winner ?
  `${vs}. ${winner.ringName} goes over. ${AIM_META[aim].label}${plan.length ? ` · ${plan.map((p) => p).join(", ")}` : ""}.` :
  vs;

  return { playByPlay: play, finish: script.result, finishKind: script.finishKind, crowd, notes, agentNotes, spotsHit: script.spotsHit };
}

function matchAgentNotes(
  seg: Segment,
  people: Wrestler[],
  promo: Promotion,
  show: Show,
  rating: number,
  crowd: number,
  finishKind: string,
  titleName: string | null | undefined,
  rng: () => number,
  liveTemp: CrowdTemp,
  feuds: Feud[] | undefined,
): AgentNote[] {
  const tag = people.length >= 3;
  const a = people[0];
  const b = people[1] ?? a;
  const winner = seg.winnerId ? people.find((w) => w.id === seg.winnerId) : undefined;
  const loser = winner ? people.find((w) => w.id !== winner.id) : undefined;
  const aimed = applyMatchAim({
    aim: aimOf(seg),
    plan: planOf(seg),
    people,
    minutes: seg.minutes,
    inRing: rating,
    rating,
    crowdIn: crowd,
    kind: show.kind,
    winner,
    loser
  });
  const ranked = sortBy(people, workrate);
  const star = ranked[0];
  const stiff = ranked[ranked.length - 1];
  const psych = sortBy(people, (w) => w.stats.psychology)[0];
  const seller = sortBy(people, (w) => w.stats.toughness + w.stats.psychology)[0];
  const gassed = sortBy(people, (w) => -w.stats.stamina)[0];
  const lowMorale = sortBy(people, (w) => -w.morale)[0];
  const tired = sortBy(people, (w) => -w.condition)[0];
  const popStar = sortBy(people, (w) => w.popularity)[0];
  const popStiff = sortBy(people, (w) => -w.popularity)[0];
  const rookie = sortBy(people, (w) => -w.experience)[0];
  const selfish = sortBy(people, (w) => w.popularity - w.morale)[0];
  const avgPsych = avgStat(people, (w) => w.stats.psychology);
  const avgWork = avgStat(people, workrate);
  const avgSell = avgStat(people, (w) => (w.stats.toughness + w.stats.psychology) / 2);
  const gap = workrate(star) - workrate(stiff);
  const chem = people.length >= 2 ? pairChem(a, b) : 1;
  const minPop = Math.min(...people.map((w) => w.popularity));
  const crowdFloor = show.kind === "house" ? 22 : show.kind === "tv" ? 36 : 46;
  const crowdHot = show.kind === "house" ? 52 : show.kind === "tv" ? 64 : 72;
  const cands = aimed.notes.map((n) => ({ text: n.text, tone: n.tone }));
  const add = (ok: boolean, text: string, tone: AgentNote["tone"]) => {
    if (!ok || cands.some((c) => c.text === text)) return;
    cands.push({ text, tone });
  };
  add(chem < 0.98 && rating < 52, "These wrestlers are not a good match for each other.", "bad");
  add(gap >= 24 && rating < 44, "These wrestlers are not a good match for each other.", "bad");
  add(chem >= 1.05 && rating >= 52, `${a.ringName} and ${b.ringName} clicked in there.`, "good");
  add(crowd < crowdFloor, "The crowd was quiet.", "bad");
  add(minPop < 16 && show.kind !== "house", "The crowd doesn't know these people yet.", "bad");
  add(crowd >= crowdHot, "The crowd was hot. They bought every nearfall.", "good");
  const crowdNote = liveTemp ? agentCrowdNote(liveTemp) : null;
  if (crowdNote)
  add(
    true,
    crowdNote,
    liveTemp === "restless" || liveTemp === "cold" || liveTemp === "dead" || liveTemp === "hostile" ? "bad" : "good"
  );
  add(crowd >= crowdHot - 8 && rating >= 52 && show.kind !== "house", "The crowd got hotter.", "good");
  add(avgPsych < 32, "Weak psychology.", "bad");
  add(
    Math.max(...people.map((w) => w.stats.psychology)) < 40 && seg.minutes >= 12,
    "It dragged in the middle. Nobody in there could hold a long match together.",
    "bad"
  );
  add(psych.stats.psychology >= 58 && rating >= 48, `${psych.ringName} put the match together.`, "good");
  add(avgSell < 32 && rating < 50, `${stiff.ringName} didn't sell a thing. The crowd stopped believing it.`, "bad");
  add(avgSell >= 58 && rating >= 45, `${seller.ringName} is a good seller. The crowd believed it.`, "good");
  add(gassed.stats.stamina < 38 && seg.minutes >= 12, `${gassed.ringName} was gassed. The last few minutes were ugly.`, "bad");
  add(avgWork >= 55 && rating >= 50, "They can really go.", "good");
  add(rating >= 68, "Strong match.", "good");
  add(workrate(star) >= rating + 5 && rating >= 32, `${star.ringName} looked good out there.`, "good");
  add(workrate(star) >= 48 && rating >= 38, `${star.ringName} did the work.`, rating >= 52 ? "good" : "neutral");
  add(gap >= 16 && stiff.id !== star.id, `${stiff.ringName} didn't add much.`, "neutral");
  add(
    psych.id !== stiff.id && psych.stats.psychology >= 60 && rating >= 50,
    `${psych.ringName} made ${stiff.ringName} look particularly strong.`,
    "good"
  );
  add(lowMorale.morale < 34, `${lowMorale.ringName} didn't try.`, "bad");
  add(tired.condition < 40, `${tired.ringName} looked tired. Don't book them this tired.`, "bad");
  add(
    rating < 40 && selfish.popularity >= 50 && stiff.id !== selfish.id && selfish.morale < 50,
    `${selfish.ringName} no-sold ${stiff.ringName}.`,
    "bad"
  );
  add(rookie.experience < 18 && rating < 42, `${rookie.ringName} isn't ready for this spot.`, "bad");
  add(rookie.experience < 24 && rating >= 55, `${rookie.ringName} looked like they belonged.`, "good");
  add(
    popStar.popularity - popStiff.popularity >= 30 && rating >= 45 && popStar.id !== popStiff.id,
    `${popStar.ringName} carried it. ${popStiff.ringName} is not over.`,
    "neutral"
  );
  add(seg.minutes < 7 && show.kind !== "house", "Too short. It played like a squash.", "bad");
  add(seg.minutes >= 18 && rating < 48, "Too long for what they had. The crowd checked out.", "bad");
  add(rating < 32, "Nothing happened.", "bad");
  add(tag && rating >= 55, "The hot tag saved it.", "good");
  add(tag && rating < 38, "Tag match had no structure.", "bad");
  add(finishKind === "pin" && rating >= 52, "Clean finish.", "good");
  add(finishKind === "dq" && rating >= 48, "The fans hated that finish. They wanted a clean ending.", "bad");
  add(finishKind === "draw" && show.kind === "event", "No finish on an event.", "bad");
  add(Boolean(titleName) && rating >= 55, "Putting the title on it made it feel like a big match.", "good");
  add(Boolean(titleName) && rating < 40, "That didn't feel like a title match.", "bad");
  add(
    Boolean(loser && loser.contract.perks.includes("no-job") && finishKind === "pin"),
    `${loser?.ringName} has a no-job clause. That clean pin is going to cost morale.`,
    "bad"
  );
  add(show.kind === "house" && rating >= 40 && rating < 70, "A house-show match. The crowd got what they paid for.", "good");
  add(show.kind === "tv" && rating >= 52, "Solid television.", "good");
  add(show.kind === "tv" && rating >= 62, "The commentary quality lifted the segment.", "good");
  add(show.kind === "tv" && rating < 32, "The commentary couldn't save it. There was nothing to call.", "bad");
  add(rating >= 42 && rating < 54, "Average match.", "neutral");
  const cap = (seg.minutes >= 12 || rating >= 68 || rating < 32 ? 3 : 2) + (aimOf(seg) !== "regular" || planOf(seg).length ? 1 : 0);
  const minGood = rating >= 58 ? 2 : rating >= 40 ? 1 : 0;
  const minBad = rating < 32 ? 2 : rating < 40 ? 1 : 0;
  const maxBad = rating >= 50 ? 1 : rating >= 40 ? 1 : 3;
  const picked: AgentNote[] = [];
  const used = new Set<string>();
  let badCount = 0;
  const pull = (pool: Array<{ text: string; tone: AgentNote["tone"] }>) => {
    const avail = pool.filter((c) => !used.has(c.text) && !(c.tone === "bad" && badCount >= maxBad));
    if (!avail.length) return false;
    const item = pick(rng, avail);
    used.add(item.text);
    if (item.tone === "bad") badCount += 1;
    picked.push(agentLine(item.text, item.tone));
    return true;
  };
  const goods = () => cands.filter((c) => c.tone === "good");
  const bads = () => cands.filter((c) => c.tone === "bad");
  const restSoft = () => cands.filter((c) => c.tone !== "bad");
  for (let i = 0; i < minGood; i += 1) pull(goods());
  for (let i = 0; i < minBad; i += 1) pull(bads());
  while (picked.length < cap) {
    if (pull(restSoft())) continue;
    if (rating < 48 && pull(bads())) continue;
    break;
  }
  if (picked.length < 2) pull(restSoft()) || pull(cands);
  if (!picked.length) picked.push(agentLine(`${star.ringName} got through it.`, "neutral"));
  const covering = feudForSegment(feuds, promo.id, people.map((w) => w.id));
  const pinned = [];
  if (covering) {
    const swing = feudSwing(covering, people.map((w) => w.id));
    if (swing) pinned.push(swing.note);
  }
  const ding = mainEventStoryPenalty(
    promo,
    people,
    feuds,
    show.segments[show.segments.length - 1]?.id === seg.id && seg.kind === "match"
  );
  if (ding) pinned.push(ding.note);
  const seen = new Set(pinned.map((n) => n.text));
  return [...pinned, ...picked.filter((n) => !seen.has(n.text))];
}

function rumorId(s: GameSave, tag: string) {
  return `sheet-${s.year}-${s.month}-${s.day}-${tag}`;
}

export function morningStories(s: GameSave, rng: () => number): NewsItem[] {
  const extra: NewsItem[] = [];
  const promo = s.promotions[s.companyId];
  if (!promo) return extra;
  const roster = promo.rosterIds.map((id) => s.wrestlers[id]).filter((w): w is Wrestler => Boolean(w));
  const circuit = Object.values(s.wrestlers).filter((w) => !promo.rosterIds.includes(w.id) && !w.prospect && !w.dead && !w.celebrity);
  const tr = Object.values(s.staff ?? {}).find((p) => p.promotionId === promo.id && p.roles.includes("talent-relations"));

  if (roster.length && rng() > 0.28) {
    const w = pick(rng, roster);
    const handshake = w.contract.kind === "handshake" || w.contract.kind === "exclusive-handshake";
    extra.push({
      id: rumorId(s, "r"),
      week: s.week,
      year: s.year,
      headline: pick(rng, [
      `${promo.shortName} high on ${w.ringName}?`,
      `${w.ringName} looking at a bigger role`,
      handshake ?
      `${w.ringName}'s handshake deal might be ending` :
      `Creative ${w.morale >= 60 ? "high" : "cold"} on ${w.ringName}`,
      `${w.ringName} ${w.alignment === "face" ? "getting over on the house shows" : "drawing heat"}`]
      ),
      body: pick(rng, [
      `Creative at ${promo.shortName} has been on ${w.ringName}. The ${w.gimmick.toLowerCase()} ${w.morale >= 55 ? "is getting over" : "is not getting over"}.`,
      `${w.ringName} is ${handshake ? "on a handshake. Other companies are calling" : "under contract. Next booking is not set"}.`,
      `Crowds in ${promo.region} are reacting to ${w.ringName}. Over live. TV has not used it much.`]
      ),
      kind: "rumor",
      source: "The Circuit",
      desk: "rumor"
    });
  }

  const loud = roster.filter((w) => w.personality?.includes("party") || w.personality?.includes("volatile"));
  if (loud.length && rng() > 0.62) {
    const w = pick(rng, loud);
    const nightlife = w.personality?.includes("party");
    extra.push({
      id: rumorId(s, "p"),
      week: s.week,
      year: s.year,
      headline: nightlife ? `${w.ringName} seen out after the show` : `${w.ringName} went off backstage`,
      body: nightlife
        ? `${w.ringName} was out until 3.`
        : `${w.ringName} went off in catering.`,
      kind: "rumor",
      source: "The Circuit",
      desk: "rumor",
    });
  }

  const chanting = roster.filter((w) => w.catchphrase && w.catchphrase.over >= 22 && w.catchphrase.over < 80);
  if (chanting.length && rng() > 0.48) {
    const w = pick(rng, chanting);
    const p = w.catchphrase!;
    extra.push({
      id: rumorId(s, "ch"),
      week: s.week,
      year: s.year,
      headline:
      p.over >= 48 ?
      `"${p.text}" getting over in ${promo.region}` :
      `${w.ringName}'s "${p.text}" getting a reaction`,
      body:
      p.over >= 48 ?
      `Live crowds hit "${p.text}" back at ${w.ringName}.` :
      `Some of the crowd answers "${p.text}" for ${w.ringName}. The chant is small.`,
      kind: "rumor",
      source: "The Circuit",
      desk: "rumor"
    });
  }

  if (circuit.length && rng() > 0.38) {
    const w = pick(rng, circuit);
    const home = Object.values(s.promotions).find((p) => p.rosterIds.includes(w.id));
    extra.push({
      id: rumorId(s, "c"),
      week: s.week,
      year: s.year,
      headline: pick(rng, [
      `${w.ringName} spotted at a rival building`,
      `${w.ringName} taking calls after ${home?.shortName ?? "this"} run?`,
      `${home?.shortName ?? "A rival"} cooling on ${w.ringName}?`]
      ),
      body: pick(rng, [
      `${w.ringName} was in the crowd at a show two territories over.`,
      `${w.ringName} is ${w.contract.kind === "handshake" ? "on a handshake and taking calls" : "under contract. Other companies have called"}. ${promo.shortName} checked in.`]
      ),
      kind: "rumor",
      source: "The Circuit",
      desk: "rumor"
    });
  }

  if (s.day % 7 === 1 && roster.length) {
    const top = [...roster].sort((x, y) => y.popularity - x.popularity).slice(0, 5);
    extra.push({
      id: rumorId(s, "p"),
      week: s.week,
      year: s.year,
      headline: `${promo.shortName} power rankings`,
      body: `${promo.region} five, by live crowd reaction: ${top.map((w, i) => `${i + 1}. ${w.ringName}`).join(" · ")}.`,
      kind: "rumor",
      source: "The Circuit",
      desk: "rumor"
    });
  }

  const windowed = roster.filter((w) => windowOpen(w));
  if (windowed.length) {
    const w = pick(rng, windowed);
    const written = w.contract.kind === "written";
    extra.push({
      id: rumorId(s, "w"),
      week: s.week,
      year: s.year,
      headline: written ?
      `Window open on ${w.ringName}` :
      `${w.ringName} is free to listen`,
      body: written ?
      `${w.ringName} is in the last month of a written deal with ${promo.shortName}. ${windowed.length > 1 ? `${windowed.length} names at ${promo.shortName} are in a window. ` : ""}A rival checked in.` :
      `${w.ringName} is ${w.contract.kind === "exclusive-handshake" ? "on an exclusive handshake" : "on a handshake and free to listen"}.`,
      kind: "contract",
      source: "The Circuit",
      desk: "business"
    });
  }

  const programs = openFeudsOf(s);
  if (programs.length && rng() > 0.38) {
    const f = pick(rng, programs);
    const temp = feudTemp(f.heat);
    extra.push({
      id: rumorId(s, "f"),
      week: s.week,
      year: s.year,
      headline:
      temp === "white-hot" || temp === "hot" ?
      `${f.name} is ${TEMP_LABEL[temp].toLowerCase()} in ${promo.region}` :
      temp === "building" ?
      `${f.name} getting over — slowly` :
      `${f.name} running cold`,
      body:
      temp === "hot" || temp === "white-hot" ?
      `${f.name} is over. Heat ${f.heat}.` :
      f.freshness < 32 || f.showsSinceAdvance > 2 ?
      `${f.name} is stale after ${f.advances} advances. Heat ${f.heat}.` :
      `${f.name} is ${TEMP_LABEL[temp].toLowerCase()} (${f.heat}). ${f.origin === "organic" ? "It started in a match." : f.origin === "pitch" ? "Talent asked for it." : f.origin === "desk" ? "Creative brought it in." : "The office booked it."}`,
      kind: "rumor",
      source: "The Circuit",
      desk: "rumor"
    });
  }

  const paper = roster.find((w) => w.contract.kind === "written" || w.contract.kind === "ironclad");
  if (paper && rng() > 0.55) {
    extra.push({
      id: rumorId(s, "tr"),
      week: s.week,
      year: s.year,
      headline: `${paper.ringName} under ${paper.contract.kind === "ironclad" ? "iron-clad" : "written"} contract`,
      body: `${tr?.name ?? "Talent relations"} confirms ${paper.ringName} is under a ${paper.contract.kind === "ironclad" ? "locked iron-clad deal" : "written exclusive"} with ${promo.name}${paper.contract.monthlySalary ? ` at $${paper.contract.monthlySalary}/mo` : ""}${paper.contract.monthsRemaining ? `, ${paper.contract.monthsRemaining} months left` : ""}.`,
      kind: "signing",
      source: "Talent Relations",
      desk: "business"
    });
  }

  const rivals = Object.values(s.promotions).filter((p) => p.id !== promo.id && p.size !== "school");
  if (rivals.length && rng() > 0.42) {
    const r = pick(rng, rivals);
    extra.push({
      id: rumorId(s, "x"),
      week: s.week,
      year: s.year,
      headline: pick(rng, [
      `${r.shortName}: ${r.ownerName} is ${r.popularity >= 50 ? "pleased" : "frustrated"}`,
      `${r.name} shopping television in ${r.region}`,
      `${r.shortName} creative meetings running long`]
      ),
      body: `${r.shortName} is booking for ${r.ownerStyle === "cheap" ? "the gate" : r.ownerStyle === "workrate" ? "in-ring work" : r.ownerStyle === "entertainment" ? "stars" : "titles"} right now. ${r.identity}. Popularity is at ${r.popularity}.`,
      kind: "business",
      source: "The Circuit",
      desk: "rumor"
    });
  }

  extra.push({
    id: rumorId(s, "b"),
    week: s.week,
    year: s.year,
    headline: `${promo.shortName} is the talk in ${promo.region}`,
    body: pick(rng, [
      `${promo.shortName} is the talk in ${promo.region} this week.`,
      `The circuit is asking if ${promo.shortName} is drawing.`,
    ]),
    kind: "rumor",
    source: "The Circuit",
    desk: "rumor",
  });

  const last = s.showReport;
  if (last && last.year === s.year && last.month === s.month) {
    const matches = last.segments.filter((r) => r.kind === "match");
    extra.unshift({
      id: rumorId(s, "res"),
      week: s.week,
      year: s.year,
      headline: `${last.promoName} ${last.showName}: ${last.rating}`,
      body:
      (matches.
      map((r) => {
        const winner = r.winnerId ? s.wrestlers[r.winnerId]?.ringName : null;
        return winner ? `${r.name} — ${winner} (${r.rating})` : `${r.name} (${r.rating})`;
      }).
      join(". ") || last.headlines.join(" ")) + `. Gate ${last.attendance.toLocaleString()}.`,
      kind: last.kind === "tv" ? "tv" : "match",
      source: "Results",
      desk: last.kind === "tv" ? "broadcast" : "results"
    });
  }

  const nextPle = upcomingPle(s);
  if (nextPle) {
    extra.unshift({
      id: rumorId(s, "ple"),
      week: s.week,
      year: s.year,
      headline: nextPle.finale ?
      `${promo.shortName} season finale: ${nextPle.name}` :
      `${promo.shortName} announces ${nextPle.name}`,
      body: nextPle.finale ?
      `${nextPle.name} is the season finale, ${nextPle.month}/${nextPle.day}.` :
      `${nextPle.name} is scheduled for ${nextPle.month}/${nextPle.day}. ${nextPle.announced ? "It's announced." : "It hasn't been announced."}`,
      kind: "event",
      source: promo.shortName,
      desk: "business"
    });
  }

  const belts = Object.values(s.titles).filter((t) => t.promotionId === promo.id);
  if (belts.length && rng() > 0.4) {
    const t = pick(rng, belts);
    const holder = t.holderId ? s.wrestlers[t.holderId] : null;
    extra.push({
      id: rumorId(s, "belt"),
      week: s.week,
      year: s.year,
      headline: holder ? `${holder.ringName} still ${t.name}` : `${t.name} vacant`,
      body: holder ?
      `${holder.ringName} has held the ${t.name} for ${t.weeksHeld} weeks.` :
      `The ${t.name} is vacant. The office hasn't named a new champion.`,
      kind: "title",
      source: "Results",
      desk: "results"
    });
  }

  const hurt = roster.filter((w) => {
    const inj = activeInjury(w);
    return Boolean(inj && !inj.canWork);
  });
  if (hurt.length) {
    const w = pick(rng, hurt);
    const inj = activeInjury(w);
    extra.push({
      id: rumorId(s, "hurt"),
      week: s.week,
      year: s.year,
      headline: `${w.ringName} still out`,
      body: inj
        ? `${w.ringName} is still out. ${inj.name}. About ${daysLine(inj.daysLeft)} left.`
        : `${w.ringName} is still out. ${promo.shortName} medical wouldn't give a date.`,
      kind: "injury",
      source: "The Circuit",
      desk: "rumor"
    });
  }

  const yearAwards = awardsOf(s, promo.id, awardsYearOf(s));
  if (yearAwards.length && rng() > 0.55) {
    const a = yearAwards[0];
    extra.push({
      id: rumorId(s, "aw"),
      week: s.week,
      year: s.year,
      headline: `${promo.shortName} ${a.year} awards still the talk`,
      body: yearAwards.map((x) => `${x.label}: ${x.note}`).join(" ").slice(0, 420),
      kind: "awards",
      source: promo.shortName,
      desk: "awards"
    });
  }

  const expiring = roster.filter(
    (w) =>
    (w.contract.kind === "written" || w.contract.kind === "ironclad") &&
    w.contract.weeksRemaining > 0 &&
    w.contract.weeksRemaining <= 8
  );
  if (expiring.length && rng() > 0.35) {
    const w = pick(rng, expiring);
    extra.push({
      id: rumorId(s, "term"),
      week: s.week,
      year: s.year,
      headline: `${w.ringName}'s contract is almost up`,
      body: `${w.ringName} has ${w.contract.weeksRemaining} weeks left on a ${w.contract.kind === "ironclad" ? "ironclad" : "written"} deal with ${promo.shortName}${w.contract.monthlySalary ? ` at $${w.contract.monthlySalary}/mo` : ""}.`,
      kind: "contract",
      source: "Talent Relations",
      desk: "business"
    });
  }

  return extra;
}

export function businessSigningCopy(name: string, kind: string, fee: number, salary: number, merch: number, salaryDeal: boolean) {
  const paper = kind.includes("iron") ?
  "iron-clad" :
  kind.includes("written") ?
  "written" :
  kind.includes("exclusive") ?
  "exclusive handshake" :
  "handshake";
  return {
    headline: `${name} signs ${paper} deal`,
    body: salaryDeal ?
    `${name} signed ${paper}, $${salary} a month${merch ? `, ${merch}% merch` : ""}. Exclusive for the term.` :
    `${name} signed ${paper}, $${fee} a night${merch ? `, ${merch}% merch` : ""}. ${kind.includes("exclusive") ? "Exclusive handshake." : "Free to take other dates."}`
  };
} /* v9-bd8f3ebf3b3126b2 */
