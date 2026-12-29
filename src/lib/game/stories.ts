import { endFeud, openFeudsOf, startFeud } from "./feuds";
import { PRODUCTS } from "./product";
import { chance, clamp, uid } from "./rng";
import type {
  FeudShape,
  GameSave,
  ProductId,
  Promotion,
  PromotionSize,
  StarFeudPhase,
  StoryChapter,
  StoryFile,
  StoryKind,
  StoryRole,
  Title,
  Wrestler,
} from "./types";
import { NEWS_CAP } from "./types";

const CHAPTERS: StoryChapter[] = ["spark", "build", "turn", "go-home", "blowoff", "aftermath"];

const OPEN_CAP: Record<PromotionSize, number> = {
  school: 2,
  indie: 3,
  regional: 4,
  national: 6,
  global: 8,
};

const BRAND_PATH: Record<string, ProductId[]> = {
  nexus: ["strong", "workrate", "sports"],
  aaw: ["entertainment", "spectacle", "viral"],
  wwa: ["spectacle", "entertainment", "cinematic"],
  jsw: ["cinematic", "strong", "workrate"],
};

function major(promo: Promotion) {
  return promo.size === "national" || promo.size === "global";
}

function stamp(s: GameSave) {
  return s.year * 60 + s.week;
}

function nameOf(s: GameSave, id: string | null | undefined) {
  if (!id) return "nobody";
  return s.wrestlers[id]?.ringName ?? "a wrestler";
}

function live(w: Wrestler | undefined): w is Wrestler {
  return Boolean(w && !w.dead && !w.retired && (w.injuredWeeks ?? 0) <= 0);
}

function tagTitle(title: Title) {
  return title.division === "tag" || title.division === "womens-tag";
}

export function openStories(s: GameSave, promoId?: string) {
  return (s.stories ?? []).filter((story) => !story.ended && (!promoId || story.promotionId === promoId));
}

export function ensureStories(s: GameSave) {
  if (!Array.isArray(s.stories)) s.stories = [];
  if (!s.storyWatch) {
    s.storyWatch = {
      titles: {},
      titlePartners: {},
      products: {},
      brandYear: {},
      crowd: {},
      wrongWeeks: {},
      injured: {},
      pop: {},
      lastTurn: {},
    };
  }
  const watch = s.storyWatch;
  if (!watch.titles) watch.titles = {};
  if (!watch.titlePartners) watch.titlePartners = {};
  if (!watch.products) watch.products = {};
  if (!watch.brandYear) watch.brandYear = {};
  if (!watch.crowd) watch.crowd = {};
  if (!watch.wrongWeeks) watch.wrongWeeks = {};
  if (!watch.injured) watch.injured = {};
  if (!watch.pop) watch.pop = {};
  if (!watch.lastTurn) watch.lastTurn = {};
  for (const title of Object.values(s.titles ?? {})) {
    if (watch.titles[title.id] === undefined) watch.titles[title.id] = title.holderId;
    if (watch.titlePartners[title.id] === undefined) watch.titlePartners[title.id] = title.partnerId ?? null;
  }
  for (const promo of Object.values(s.promotions ?? {})) {
    if (!watch.products[promo.id]) watch.products[promo.id] = promo.product ?? "territory";
  }
  for (const w of Object.values(s.wrestlers ?? {})) {
    if (watch.injured[w.id] === undefined) watch.injured[w.id] = w.injuredWeeks ?? 0;
    if (watch.pop[w.id] === undefined) watch.pop[w.id] = w.popularity;
    if (watch.crowd[w.id] === undefined) watch.crowd[w.id] = seedCrowd(w);
  }
  for (const story of s.stories) {
    if (!Array.isArray(story.facts)) story.facts = [];
    if (!Array.isArray(story.sideA)) story.sideA = [];
    if (!Array.isArray(story.sideB)) story.sideB = [];
    if (!story.cooldowns) story.cooldowns = {};
    if (story.pendingAsk === undefined) story.pendingAsk = null;
  }
}

function remember(s: GameSave) {
  ensureStories(s);
  for (const title of Object.values(s.titles)) {
    s.storyWatch!.titles[title.id] = title.holderId;
    s.storyWatch!.titlePartners[title.id] = title.partnerId ?? null;
  }
  for (const promo of Object.values(s.promotions)) s.storyWatch!.products[promo.id] = promo.product ?? "territory";
  for (const w of Object.values(s.wrestlers)) {
    const hurt = w.injuredWeeks ?? 0;
    if (hurt > 0) s.storyWatch!.injured[w.id] = Math.max(s.storyWatch!.injured[w.id] ?? 0, hurt);
    s.storyWatch!.pop[w.id] = w.popularity;
  }
}

function seedCrowd(w: Wrestler) {
  if (w.alignment === "heel") return -Math.round(18 + w.popularity * 0.25);
  if (w.alignment === "face") return Math.round(18 + w.popularity * 0.25);
  return 0;
}

function crowdOf(s: GameSave, w: Wrestler) {
  ensureStories(s);
  if (s.storyWatch!.crowd[w.id] == null) s.storyWatch!.crowd[w.id] = seedCrowd(w);
  return s.storyWatch!.crowd[w.id]!;
}

function mismatch(w: Wrestler, crowd: number) {
  if (w.alignment === "face") return crowd <= -12;
  if (w.alignment === "heel") return crowd >= 12;
  return false;
}

function promoFor(s: GameSave, w: Wrestler) {
  const id = w.contract?.promotionId;
  if (id && s.promotions[id]) return s.promotions[id]!;
  return Object.values(s.promotions).find((promo) => promo.rosterIds.includes(w.id)) ?? null;
}

function opposite(s: GameSave, promo: Promotion, w: Wrestler) {
  const wantHeel = w.alignment !== "heel";
  return promo.rosterIds
    .map((id) => s.wrestlers[id])
    .filter(live)
    .filter((row) => row.id !== w.id && row.gender === w.gender)
    .filter((row) => (wantHeel ? row.alignment === "heel" : row.alignment !== "heel"))
    .sort((a, b) => b.popularity - a.popularity)[0] ?? null;
}

function isLegend(s: GameSave, w: Wrestler) {
  if (w.legend) return true;
  if (w.age >= 42 && w.popularity >= 55) return true;
  const promoId = w.contract?.promotionId;
  if (!promoId) return false;
  return Boolean(s.legacy?.legends?.some((mark) => mark.wrestlerId === w.id && mark.promotionId === promoId && mark.score >= 55));
}

function tickCrowd(s: GameSave) {
  ensureStories(s);
  for (const w of Object.values(s.wrestlers)) {
    if (w.dead || w.retired || w.celebrity) continue;
    const prev = s.storyWatch!.pop[w.id] ?? w.popularity;
    const delta = w.popularity - prev;
    let crowd = crowdOf(s, w);
    const target =
      w.alignment === "heel"
        ? w.popularity >= 62 && w.momentum >= 50
          ? 28
          : -22 - Math.round(w.momentum / 8)
        : w.alignment === "face"
          ? w.popularity <= 36 || w.momentum <= 22
            ? -24
            : 22 + Math.round(w.momentum / 8)
          : 0;
    crowd += Math.sign(target - crowd) * 6 + delta * 2;
    crowd = clamp(crowd, -100, 100);
    s.storyWatch!.crowd[w.id] = crowd;
    const wrong = mismatch(w, crowd);
    const weeks = s.storyWatch!.wrongWeeks[w.id] ?? 0;
    s.storyWatch!.wrongWeeks[w.id] = wrong ? weeks + 1 : Math.max(0, weeks - 1);
  }
}

function applyTurn(s: GameSave, w: Wrestler, next: "face" | "heel", rng: () => number, why: string) {
  if (w.alignment === next) return null;
  const from = w.alignment;
  w.alignment = next;
  s.storyWatch!.crowd[w.id] = next === "heel" ? -36 : 36;
  s.storyWatch!.wrongWeeks[w.id] = 0;
  s.storyWatch!.lastTurn[w.id] = stamp(s);
  const promo = promoFor(s, w);
  if (!promo) return null;
  const foe = opposite(s, promo, w);
  if (!foe) return null;
  const story = openStory(s, rng, {
    promotionId: promo.id,
    kind: "turn",
    role: next,
    name: `${w.ringName} turns ${next}`,
    premise: `${w.ringName} turned ${next}. ${why}`,
    stakes: `The building has to decide if the turn is real.`,
    question: `Does ${foe.ringName} accept the new ${w.ringName}?`,
    sideA: [w.id],
    sideB: [foe.id],
    heat: 66,
  });
  if (story) writeFact(s, story, "turned", `${w.ringName} was ${from}. ${why}`);
  return story;
}

function maybeTurns(s: GameSave, rng: () => number) {
  ensureStories(s);
  for (const w of Object.values(s.wrestlers)) {
    if (!live(w) || w.celebrity || w.prospect) continue;
    const weeks = s.storyWatch!.wrongWeeks[w.id] ?? 0;
    if (weeks < 3 || w.popularity < 40) continue;
    const last = s.storyWatch!.lastTurn[w.id] ?? -999;
    if (stamp(s) - last < 16) continue;
    const next = w.alignment === "heel" ? "face" : "heel";
    const why =
      w.alignment === "heel"
        ? "The building started cheering."
        : "The building started booing.";
    if (s.mode === "superstar" && w.id === s.playerId) {
      offerTurnAsk(s, w, next, why);
      continue;
    }
    if (weeks >= 4) applyTurn(s, w, next, rng, why);
  }
}

function offerTurnAsk(s: GameSave, you: Wrestler, next: "face" | "heel", why: string) {
  if ((s.stories ?? []).some((story) => story.pendingAsk && !story.ended)) return;
  const promo = promoFor(s, you);
  if (!promo) return;
  let story = openStories(s, promo.id).find((row) => row.kind === "turn" && (row.sideA.includes(you.id) || row.sideB.includes(you.id)));
  if (!story) {
    const foe = opposite(s, promo, you);
    if (!foe) return;
    story = openStory(s, mulberry32Safe(s), {
      promotionId: promo.id,
      kind: "turn",
      role: next,
      name: `The building and ${you.ringName}`,
      premise: why,
      stakes: `Stay in character, or turn.`,
      question: `Does ${you.ringName} turn ${next}?`,
      sideA: [you.id],
      sideB: [foe.id],
      heat: 58,
    }) ?? undefined;
  }
  if (!story) return;
  story.playerInvolved = true;
  story.pendingAsk = {
    storyId: story.id,
    who: "The office",
    line: `${why} Creative wants to know if you turn ${next}.`,
    choices: [
      { id: `turn-${next}`, label: `Turn ${next}`, note: "The alignment changes. The old stories stop fitting." },
      { id: "stay", label: "Stay the course", note: "Keep the character. The crowd may not come back." },
      { id: "work-crowd", label: "Work the crowd", note: "Try to win the building back without turning." },
    ],
  };
}

function mulberry32Safe(s: GameSave) {
  let seed = (s.seed + s.year * 97 + s.week * 13 + s.day) >>> 0;
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function openRoleStory(s: GameSave, promo: Promotion, role: StoryRole, rng: () => number) {
  if (openStories(s, promo.id).some((story) => story.role === role || story.kind === role)) return null;
  const roster = promo.rosterIds.map((id) => s.wrestlers[id]).filter(live).sort((a, b) => b.popularity - a.popularity);
  if (role === "face") {
    const you = playerHere(s, promo);
    const face = you?.alignment === "face" ? you : roster.find((w) => w.alignment === "face");
    const heel = roster.find((w) => w.alignment === "heel" && w.id !== face?.id && w.gender === face?.gender);
    if (!face || !heel) return null;
    return openStory(s, rng, {
      promotionId: promo.id,
      kind: "face",
      role: "face",
      name: `${face.ringName} stands up`,
      premise: `${heel.ringName} crossed a line. ${face.ringName} is the one who answers.`,
      stakes: `A face story. The babyface has to win the building back in public.`,
      question: `Can ${face.ringName} stop ${heel.ringName} without becoming them?`,
      sideA: [face.id],
      sideB: [heel.id],
      heat: 48,
    });
  }
  if (role === "heel") {
    const you = playerHere(s, promo);
    const heel = you?.alignment === "heel" ? you : roster.find((w) => w.alignment === "heel");
    const face = roster.find((w) => w.alignment === "face" && w.id !== heel?.id && w.gender === heel?.gender);
    if (!heel || !face) return null;
    return openStory(s, rng, {
      promotionId: promo.id,
      kind: "heel",
      role: "heel",
      name: `${heel.ringName} takes a shortcut`,
      premise: `${heel.ringName} wants ${face.ringName}'s spot and will not wait for it.`,
      stakes: `A heel story. The shortcut has to work, or the building turns on them.`,
      question: `Does ${heel.ringName} steal the spot from ${face.ringName}?`,
      sideA: [heel.id],
      sideB: [face.id],
      heat: 50,
    });
  }
  if (role === "legend") {
    const legend = roster.find((w) => isLegend(s, w));
    const star = roster.find((w) => w.id !== legend?.id && w.gender === legend?.gender && !isLegend(s, w));
    if (!legend || !star) return null;
    return openStory(s, rng, {
      promotionId: promo.id,
      kind: "legend",
      role: "legend",
      name: `${legend.ringName} still draws`,
      premise: `${legend.ringName} is back in the building. ${star.ringName} has the spot the legend used to own.`,
      stakes: `A legend story. One last run, or the torch gets passed in public.`,
      question: `Does ${legend.ringName} take the spot back from ${star.ringName}?`,
      sideA: [legend.id],
      sideB: [star.id],
      heat: 60,
    });
  }
  return null;
}

function detectReturns(s: GameSave, rng: () => number) {
  ensureStories(s);
  for (const w of Object.values(s.wrestlers)) {
    const before = s.storyWatch!.injured[w.id] ?? 0;
    const now = w.injuredWeeks ?? 0;
    if (now > 0) {
      s.storyWatch!.injured[w.id] = Math.max(before, now);
      continue;
    }
    if (before < 2 || !live(w) || w.popularity < 48) {
      s.storyWatch!.injured[w.id] = 0;
      continue;
    }
    s.storyWatch!.injured[w.id] = 0;
    const promo = promoFor(s, w);
    if (!promo || promo.size === "school") continue;
    if (openStories(s, promo.id).some((story) => story.kind === "return" && story.sideA.includes(w.id))) continue;
    const foe = opposite(s, promo, w) ?? promo.rosterIds.map((id) => s.wrestlers[id]).find((row) => live(row) && row.id !== w.id);
    if (!foe) continue;
    openStory(s, rng, {
      promotionId: promo.id,
      kind: "return",
      role: "return",
      name: `${w.ringName} is back`,
      premise: `${w.ringName} is cleared. The building still cares. ${foe.ringName} has the spot.`,
      stakes: `A return with heat. The first night back has to mean something.`,
      question: `Does ${w.ringName} take the spot back from ${foe.ringName}?`,
      sideA: [w.id],
      sideB: [foe.id],
      heat: 64,
    });
  }
}

function openLegendStory(s: GameSave, rng: () => number) {
  if ((s.stories ?? []).some((story) => !story.ended && story.kind === "legend")) return null;
  const legend = Object.values(s.wrestlers)
    .filter((w) => live(w) && isLegend(s, w))
    .sort((a, b) => b.popularity - a.popularity)[0];
  if (!legend) return null;
  const home = promoFor(s, legend);
  const promo =
    home && home.size !== "school"
      ? home
      : Object.values(s.promotions)
          .filter((row) => row.size === "national" || row.size === "global")
          .sort((a, b) => b.prestige - a.prestige)[0];
  if (!promo) return null;
  const star = promo.rosterIds
    .map((id) => s.wrestlers[id])
    .filter(live)
    .filter((w) => w.id !== legend.id && w.gender === legend.gender && !isLegend(s, w))
    .sort((a, b) => b.popularity - a.popularity)[0];
  if (!star) return null;
  return openStory(s, rng, {
    promotionId: promo.id,
    kind: "legend",
    role: "legend",
    name: `${legend.ringName} still draws`,
    premise: `${legend.ringName} is back in the building. ${star.ringName} has the spot the legend used to own.`,
    stakes: `A legend story. One last run, or the torch gets passed in public.`,
    question: `Does ${legend.ringName} take the spot back from ${star.ringName}?`,
    sideA: [legend.id],
    sideB: [star.id],
    heat: 60,
  });
}

function openWeeklyRoles(s: GameSave, rng: () => number) {
  const faceWeek = s.week % 2 === 0;
  const home = playerPromoId(s);
  for (const promo of Object.values(s.promotions)) {
    if (promo.size === "school" && promo.id !== home) continue;
    openRoleStory(s, promo, faceWeek ? "face" : "heel", rng);
  }
  if (s.week % 3 === 1) openLegendStory(s, rng);
}

function playerPromoId(s: GameSave) {
  const you = s.playerId ? s.wrestlers[s.playerId] : null;
  const contracted = you?.contract?.promotionId;
  if (contracted && s.promotions[contracted]) return contracted;
  if (s.companyId && s.promotions[s.companyId] && (s.mode === "booker" || s.mode === "superstar")) return s.companyId;
  const seated = Object.values(s.promotions ?? {}).find((promo) => promo.rosterIds.includes(s.playerId));
  return seated?.id ?? null;
}

function playerHere(s: GameSave, promo: Promotion) {
  const you = s.mode === "superstar" ? s.wrestlers[s.playerId] : null;
  if (!you || !live(you)) return null;
  if (you.contract?.promotionId === promo.id || s.companyId === promo.id || promo.rosterIds.includes(you.id)) return you;
  return null;
}

function involved(s: GameSave, story: StoryFile) {
  const id = s.playerId;
  if (!id || s.mode !== "superstar") return false;
  return story.sideA.includes(id) || story.sideB.includes(id);
}

const CHAPTER_JOB: Record<StoryChapter, string> = {
  spark: "First meeting. Don't settle it tonight.",
  build: "The chase. A loss can still move this.",
  turn: "The terms change. Someone else may enter.",
  "go-home": "Face to face. The match is next.",
  blowoff: "Settle it. The building came for this.",
  aftermath: "The loser answers. Then the building moves on.",
};

const CHAPTER_LABEL: Record<StoryChapter, string> = {
  spark: "Spark",
  build: "Build",
  turn: "Turn",
  "go-home": "Go-home",
  blowoff: "Blowoff",
  aftermath: "Aftermath",
};

export function chapterJob(chapter: StoryChapter) {
  return CHAPTER_JOB[chapter];
}

export function chapterLabel(chapter: StoryChapter) {
  return CHAPTER_LABEL[chapter];
}

function otherSide(s: GameSave, story: StoryFile) {
  const you = s.playerId;
  if (!you) return null;
  if (story.sideA.includes(you)) return story.sideB.find((id) => id !== you) ?? null;
  if (story.sideB.includes(you)) return story.sideA.find((id) => id !== you) ?? null;
  return null;
}

export function playerStory(s: GameSave) {
  ensureStories(s);
  if (s.mode !== "superstar" || !s.playerId) return null;
  const mine = (s.stories ?? [])
    .filter((story) => !story.ended && involved(s, story) && otherSide(s, story))
    .sort((a, b) => b.heat - a.heat || Number(Boolean(b.titleId)) - Number(Boolean(a.titleId)));
  return mine[0] ?? null;
}

export function storyOpponentId(s: GameSave, story = playerStory(s)) {
  if (!story) return null;
  return otherSide(s, story);
}

export function storyTonight(s: GameSave) {
  const story = playerStory(s);
  if (!story) return "";
  const other = nameOf(s, storyOpponentId(s, story));
  return `${chapterLabel(story.chapter)}. ${other}. ${chapterJob(story.chapter)}`;
}

function feudPhaseFor(chapter: StoryChapter): StarFeudPhase {
  if (chapter === "spark") return "spark";
  if (chapter === "go-home" || chapter === "aftermath") return "go-home";
  if (chapter === "blowoff") return "blowoff";
  return "build";
}

export function syncPlayerProgram(s: GameSave) {
  if (s.mode !== "superstar" || !s.star) return;
  const story = playerStory(s);
  const oppId = story ? storyOpponentId(s, story) : null;
  if (!story || !oppId) {
    if (s.star.feud && s.star.feud.totalWeeks === 6) {
      const rival = s.star.feud.opponentId;
      const still = (s.stories ?? []).some(
        (row) => !row.ended && involved(s, row) && (row.sideA.includes(rival) || row.sideB.includes(rival)),
      );
      if (!still) s.star.feud = null;
    }
    return;
  }
  const prev = s.star.feud;
  const chapter = story.chapter;
  s.star.feud = {
    opponentId: oppId,
    heat: story.heat,
    week: CHAPTERS.indexOf(chapter) + 1,
    totalWeeks: 6,
    phase: feudPhaseFor(chapter),
    history: prev?.opponentId === oppId ? [...prev.history, chapter].slice(-8) : [chapter],
    anchor: prev?.opponentId === oppId ? prev.anchor : s.year * 400 + s.month * 32 + s.day,
  };
}

export function openPlayerProgram(s: GameSave, opponentId: string, line: string, rng: () => number) {
  ensureStories(s);
  if (s.mode !== "superstar" || !s.playerId) return null;
  const you = s.wrestlers[s.playerId];
  const opp = s.wrestlers[opponentId];
  if (!you || !opp || you.dead || you.retired || opp.dead || opp.retired) return null;
  const existing = (s.stories ?? []).find(
    (story) => !story.ended && involved(s, story) && (story.sideA.includes(opponentId) || story.sideB.includes(opponentId)),
  );
  if (existing) return existing;
  const promoId = you.contract?.promotionId || s.companyId;
  const promo = promoId ? s.promotions[promoId] : null;
  if (!promo || promo.size === "school") return null;
  return openStory(s, rng, {
    promotionId: promo.id,
    kind: "personal",
    name: `${you.ringName} and ${opp.ringName}`,
    premise: line || `${opp.ringName} took something from ${you.ringName}. The building noticed.`,
    stakes: "The next meeting decides who the locker room believes.",
    question: `Does ${you.ringName} answer ${opp.ringName}?`,
    sideA: [you.id],
    sideB: [opp.id],
    heat: 56,
  });
}

export function noteStoryNight(
  s: GameSave,
  input: {
    opponentId: string | null;
    quality: number;
    won: boolean;
    draw: boolean;
    promo: boolean;
  },
) {
  const story = playerStory(s);
  const you = s.playerId ? s.wrestlers[s.playerId] : null;
  if (!story || !you || !input.opponentId) return "";
  const rivalId = storyOpponentId(s, story);
  if (rivalId !== input.opponentId) return "";
  const opp = s.wrestlers[input.opponentId];
  if (!opp) return "";
  const weekKey = `worked-${s.year}-${s.week}`;
  if (story.cooldowns[weekKey]) return story.facts.at(-1)?.text ?? "";
  const chapter = story.chapter;
  let text = "";
  if (chapter === "aftermath") {
    text = `The building still knows what ${you.ringName} and ${opp.ringName} did.`;
  } else if (chapter === "blowoff" && input.promo) {
    text = `${you.ringName} and ${opp.ringName} went face to face. The building still wants the match.`;
  } else if (chapter === "blowoff") {
    text = input.won
      ? `${you.ringName} settled it with ${opp.ringName}.`
      : input.draw
        ? `${you.ringName} and ${opp.ringName} left without a winner. The building still wants one.`
        : `${opp.ringName} settled it. ${you.ringName} has to live with the finish.`;
  } else if (input.promo) {
    text =
      chapter === "go-home"
        ? `${you.ringName} and ${opp.ringName} went face to face. The next meeting has to settle it.`
        : `${you.ringName} took the mic on ${opp.ringName}. Nothing settled.`;
  } else if (input.draw) {
    text = `${you.ringName} and ${opp.ringName} went to a draw. ${story.question}`;
  } else if (input.won) {
    text =
      chapter === "build"
        ? `${you.ringName} took a step. ${opp.ringName} is still the problem.`
        : `${you.ringName} got the better of ${opp.ringName}. The building is not done with them.`;
  } else {
    text =
      chapter === "spark" || chapter === "build"
        ? `${opp.ringName} beat ${you.ringName}. The chase got longer.`
        : `${opp.ringName} beat ${you.ringName}. ${you.ringName} has to answer.`;
  }
  writeFact(s, story, `night-${chapter}`, text);
  story.cooldowns[weekKey] = stamp(s);
  if (input.quality >= 70) story.heat = clamp(story.heat + 6, 0, 100);
  else if (input.quality < 45) story.heat = clamp(story.heat - 3, 0, 100);
  if (!input.promo && !input.won && !input.draw && (chapter === "spark" || chapter === "build")) {
    story.heat = clamp(story.heat + 4, 0, 100);
  }
  story.kayfabe = input.won ? `${you.ringName} is ahead tonight.` : input.draw ? "Nobody left with it." : `${opp.ringName} is ahead.`;
  if (chapter === "aftermath") {
    story.ended = true;
    story.endNote = `${story.name} is over. ${text}`;
    story.pendingAsk = null;
    syncPlayerProgram(s);
    return text;
  }
  if (chapter === "blowoff" && input.promo) {
    syncPlayerProgram(s);
    return text;
  }
  story.chapter = nextChapter(story);
  if (story.chapter === "go-home") story.question = `Who leaves with it, ${you.ringName} or ${opp.ringName}?`;
  if (story.chapter === "blowoff") story.question = `Who settles it, ${you.ringName} or ${opp.ringName}?`;
  if (story.chapter === "aftermath") story.question = `What does the loser do next?`;
  syncPlayerProgram(s);
  return text;
}

function note(s: GameSave, rng: () => number, headline: string, body: string, kind: "rumor" | "title" | "business" = "rumor") {
  s.news.unshift({
    id: uid("news", rng),
    week: s.week,
    year: s.year,
    headline,
    body,
    kind,
    source: "The building",
    desk: kind === "business" ? "business" : "rumor",
  });
  s.news = s.news.slice(0, NEWS_CAP);
}

function writeFact(s: GameSave, story: StoryFile, beat: string, text: string) {
  const last = story.cooldowns[beat] ?? -99;
  if (stamp(s) - last < 3 && story.facts.some((fact) => fact.beat === beat)) return false;
  story.facts.push({ year: s.year, week: s.week, beat, text });
  story.facts = story.facts.slice(-12);
  story.cooldowns[beat] = stamp(s);
  story.lastAdvanceYear = s.year;
  story.lastAdvanceWeek = s.week;
  story.weeksQuiet = 0;
  story.freshness = clamp(story.freshness + 4, 8, 100);
  return true;
}

function makeRoom(s: GameSave, promo: Promotion, kind: StoryKind) {
  const open = openStories(s, promo.id);
  if (open.length < OPEN_CAP[promo.size]) return true;
  if (kind !== "title" && kind !== "brand" && kind !== "turn" && kind !== "legend" && kind !== "return") return false;
  const victim = [...open]
    .filter((story) => story.kind === "personal" || story.kind === "road" || story.kind === "face" || story.kind === "heel" || story.kind === "legend")
    .sort((a, b) => a.heat - b.heat)[0];
  if (!victim) return false;
  victim.ended = true;
  victim.endNote = `${victim.name} made room for a bigger story.`;
  victim.pendingAsk = null;
  return true;
}

function feudShape(title: Title | null, sideA: string[], sideB: string[]): FeudShape {
  if (title && tagTitle(title) && sideA.length >= 2 && sideB.length >= 2) return "tag";
  if (title && (title.division === "womens" || title.division === "womens-tag")) return "womens";
  return "singles";
}

function unlockFeud(s: GameSave, story: StoryFile, rng: () => number) {
  if (story.kind !== "title" && story.kind !== "road") return;
  const promo = s.promotions[story.promotionId];
  if (!promo) return;
  const title = story.titleId ? s.titles[story.titleId] ?? null : null;
  const draft = {
    name: story.name,
    shape: feudShape(title, story.sideA, story.sideB),
    sideA: story.sideA,
    sideB: story.sideB,
    titleId: story.titleId,
  };
  const extras = { promotionId: promo.id, heat: story.heat };
  if (startFeud(s, draft, "organic", rng, extras)) return;
  const cold = openFeudsOf(s, promo.id)
    .filter((feud) => !feud.titleId)
    .sort((a, b) => a.heat - b.heat)[0];
  if (!cold) return;
  endFeud(s, cold.id, `${cold.name} made room for the ${title?.name ?? "title"} program.`, rng);
  startFeud(s, draft, "organic", rng, extras);
}

function openStory(
  s: GameSave,
  rng: () => number,
  draft: {
    promotionId: string;
    kind: StoryKind;
    name: string;
    premise: string;
    stakes: string;
    question: string;
    sideA: string[];
    sideB: string[];
    titleId?: string | null;
    brandFrom?: string | null;
    brandTo?: string | null;
    role?: StoryRole | null;
    heat?: number;
  },
) {
  ensureStories(s);
  const promo = s.promotions[draft.promotionId];
  if (!promo) return null;
  const sideA = [...new Set(draft.sideA.filter((id) => live(s.wrestlers[id])))];
  const sideB = [...new Set(draft.sideB.filter((id) => live(s.wrestlers[id]) && !sideA.includes(id)))];
  if (!sideA.length || !sideB.length) return null;
  if (!makeRoom(s, promo, draft.kind)) return null;
  const open = openStories(s, promo.id);
  const same = open.find(
    (story) =>
      story.kind === draft.kind &&
      (draft.titleId ? story.titleId === draft.titleId : story.sideA.some((id) => sideA.includes(id) || sideB.includes(id))),
  );
  if (same) return same;
  const story: StoryFile = {
    id: uid("story", rng),
    promotionId: promo.id,
    kind: draft.kind,
    name: draft.name.slice(0, 72),
    premise: draft.premise,
    stakes: draft.stakes,
    question: draft.question,
    chapter: "spark",
    heat: clamp(draft.heat ?? 46, 12, 88),
    freshness: 84,
    kayfabe: `${nameOf(s, sideB[0])} is ahead.`,
    sideA,
    sideB,
    facts: [{ year: s.year, week: s.week, beat: "spark", text: draft.premise }],
    titleId: draft.titleId ?? null,
    brandFrom: draft.brandFrom ?? null,
    brandTo: draft.brandTo ?? null,
    role: draft.role ?? null,
    yearStarted: s.year,
    weekStarted: s.week,
    lastAdvanceYear: s.year,
    lastAdvanceWeek: s.week,
    weeksQuiet: 0,
    ended: false,
    playerInvolved: false,
    pendingAsk: null,
    cooldowns: { spark: stamp(s) },
  };
  story.playerInvolved = involved(s, story);
  s.stories!.unshift(story);
  unlockFeud(s, story, rng);
  if (promo.id === s.companyId || story.playerInvolved || major(promo)) {
    note(s, rng, story.name, `${story.premise} ${story.question}`, draft.kind === "title" ? "title" : "rumor");
  }
  return story;
}

function rosterOf(s: GameSave, promo: Promotion, division: Title["division"]) {
  const women = division === "womens" || division === "womens-tag";
  return promo.rosterIds
    .map((id) => s.wrestlers[id])
    .filter(live)
    .filter((w) => (women ? w.gender === "woman" : w.gender === "man"))
    .sort((a, b) => b.popularity - a.popularity);
}

function sideFor(title: Title, holderId: string | null, partnerId: string | null | undefined) {
  if (!holderId) return [];
  if (tagTitle(title) && partnerId) return [holderId, partnerId];
  return [holderId];
}

function preferPlayer(s: GameSave, promo: Promotion, ids: string[]) {
  const you = s.playerId ? s.wrestlers[s.playerId] : null;
  if (!you || s.mode !== "superstar" || you.contract?.promotionId !== promo.id) return ids;
  if (!live(you) || ids.includes(you.id)) return ids;
  return [you.id, ...ids];
}

export function openTitleStory(
  s: GameSave,
  title: Title,
  previousId: string | null,
  previousPartner: string | null,
  rng: () => number,
) {
  const promo = s.promotions[title.promotionId];
  if (!promo || promo.size === "school") return null;
  for (const road of openStories(s, promo.id)) {
    if (road.kind === "road" && road.titleId === title.id) {
      road.ended = true;
      road.endNote = `The ${title.name} changed hands. The road is over.`;
      road.pendingAsk = null;
    }
  }
  const champ = title.holderId;
  if (!champ) {
    const pool = preferPlayer(s, promo, rosterOf(s, promo, title.division).map((w) => w.id)).slice(0, 4);
    if (pool.length < 2) return null;
    const sideB = tagTitle(title) && pool[2] ? [pool[1]!, pool[2]!] : [pool[1]!];
    const sideA = tagTitle(title) && pool[3] ? [pool[0]!, pool[3]!] : [pool[0]!];
    return openStory(s, rng, {
      promotionId: promo.id,
      kind: "title",
      name: `The vacant ${title.name}`,
      premise: `The ${title.name} is vacant.`,
      stakes: `Whoever takes the ${title.name} leaves with the belt and the next problem.`,
      question: `Who leaves with the ${title.name}?`,
      sideA,
      sideB,
      titleId: title.id,
      heat: 58,
    });
  }
  const champs = new Set(sideFor(title, champ, title.partnerId));
  const previousSide = previousId && previousId !== champ ? sideFor(title, previousId, previousPartner) : [];
  const fallback = preferPlayer(
    s,
    promo,
    rosterOf(s, promo, title.division)
      .map((w) => w.id)
      .filter((id) => !champs.has(id)),
  );
  const challengerIds = previousSide.length ? previousSide : fallback.slice(0, tagTitle(title) ? 2 : 1);
  if (!challengerIds.length) return null;
  const previous = previousId ? s.wrestlers[previousId] : null;
  const challengerName = challengerIds.map((id) => nameOf(s, id)).join(" and ");
  const champName = sideFor(title, champ, title.partnerId)
    .map((id) => nameOf(s, id))
    .join(" and ");
  return openStory(s, rng, {
    promotionId: promo.id,
    kind: "title",
    name: `${title.name}: ${challengerName} and ${champName}`,
    premise: previous
      ? `${champName} took the ${title.name} off ${previous.ringName}.`
      : `${champName} holds the ${title.name}. ${challengerName} wants the shot.`,
    stakes: `The ${title.name} stays with the winner. The loser has to earn another shot.`,
    question: previous ? `Does ${previous.ringName} get the rematch?` : `Can ${challengerName} take the ${title.name}?`,
    sideA: challengerIds,
    sideB: sideFor(title, champ, title.partnerId),
    titleId: title.id,
    heat: 62,
  });
}

function openRoad(s: GameSave, title: Title, rng: () => number) {
  const promo = s.promotions[title.promotionId];
  if (!promo || promo.size === "school" || !title.holderId || (title.weeksHeld ?? 0) < 6) return null;
  if (openStories(s, promo.id).some((story) => story.titleId === title.id)) return null;
  const champIds = new Set(sideFor(title, title.holderId, title.partnerId));
  const pool = preferPlayer(
    s,
    promo,
    rosterOf(s, promo, title.division)
      .map((w) => w.id)
      .filter((id) => !champIds.has(id)),
  );
  const contenderIds = pool.slice(0, tagTitle(title) ? 2 : 1);
  if (!contenderIds.length) return null;
  const contenderName = contenderIds.map((id) => nameOf(s, id)).join(" and ");
  return openStory(s, rng, {
    promotionId: promo.id,
    kind: "road",
    name: `Road to the ${title.name}`,
    premise: `${contenderName} is chasing the ${title.name}. The shot is not booked yet.`,
    stakes: `A clean road earns the title match. A dirty win does not.`,
    question: `Does ${contenderName} earn the shot at ${nameOf(s, title.holderId)}?`,
    sideA: contenderIds,
    sideB: sideFor(title, title.holderId, title.partnerId),
    titleId: title.id,
    heat: 50,
  });
}

function openPersonal(s: GameSave, promo: Promotion, rng: () => number) {
  if (openStories(s, promo.id).length) return null;
  const men = promo.rosterIds.map((id) => s.wrestlers[id]).filter(live).sort((a, b) => b.popularity - a.popularity);
  const face = men.find((w) => w.alignment !== "heel");
  const heel = men.find((w) => w.id !== face?.id && w.alignment === "heel") ?? men.find((w) => w.id !== face?.id);
  if (!face || !heel) return null;
  const you = s.mode === "superstar" && s.wrestlers[s.playerId]?.contract?.promotionId === promo.id ? s.wrestlers[s.playerId] : null;
  const sideA = you && live(you) && you.id !== heel.id ? [you.id] : [face.id];
  const sideB = [heel.id === sideA[0] ? face.id : heel.id];
  if (sideA[0] === sideB[0]) return null;
  return openStory(s, rng, {
    promotionId: promo.id,
    kind: "personal",
    name: `${nameOf(s, sideA[0])} and ${nameOf(s, sideB[0])}`,
    premise: `${nameOf(s, sideB[0])} took something from ${nameOf(s, sideA[0])}. The building noticed.`,
    stakes: `The next meeting decides who the locker room believes.`,
    question: `Does ${nameOf(s, sideA[0])} answer ${nameOf(s, sideB[0])}?`,
    sideA,
    sideB,
    heat: 44,
  });
}

export function openBrandStory(s: GameSave, promo: Promotion, from: string, to: string, rng: () => number) {
  if (!major(promo) || from === to) return null;
  ensureStories(s);
  const already = openStories(s, promo.id).find((story) => story.kind === "brand" && story.brandTo === to);
  if (already) return already;
  const roster = promo.rosterIds
    .map((id) => s.wrestlers[id])
    .filter(live)
    .sort((a, b) => b.popularity - a.popularity);
  const you = s.mode === "superstar" && s.wrestlers[s.playerId]?.contract?.promotionId === promo.id ? s.wrestlers[s.playerId] : null;
  const oldGuard = (you && live(you) ? you : null) ?? roster.find((w) => w.alignment !== "heel") ?? roster[0];
  const newFace = roster.find((w) => w.id !== oldGuard?.id && w.alignment === "heel") ?? roster.find((w) => w.id !== oldGuard?.id);
  if (!oldGuard || !newFace) return null;
  const fromLabel = PRODUCTS[from as ProductId]?.label ?? from;
  const toLabel = PRODUCTS[to as ProductId]?.label ?? to;
  s.storyWatch!.brandYear[promo.id] = s.year;
  return openStory(s, rng, {
    promotionId: promo.id,
    kind: "brand",
    name: `${promo.shortName} changes the show`,
    premise: `${promo.ownerName} moved ${promo.shortName} from ${fromLabel} to ${toLabel}.`,
    stakes: `The new show decides who still belongs on television.`,
    question: `Does ${oldGuard.ringName} still fit, or does ${newFace.ringName} become the new show?`,
    sideA: [oldGuard.id],
    sideB: [newFace.id],
    brandFrom: from,
    brandTo: to,
    heat: 64,
  });
}

function maybeBrandShift(s: GameSave, rng: () => number) {
  if (s.day !== 1) return;
  for (const promo of Object.values(s.promotions)) {
    if (!major(promo)) continue;
    if (s.mode === "booker" && promo.id === s.companyId) continue;
    const last = s.storyWatch!.brandYear[promo.id] ?? s.year - 2;
    if (s.year - last < 1) continue;
    const due = s.year - last >= 2 || promo.popularity < 48;
    if (!due && !chance(rng, 0.08)) continue;
    if (!due && s.month !== 1 && s.month !== 7) continue;
    const path = BRAND_PATH[promo.id] ?? ["entertainment", "sports", "workrate"];
    const current = (promo.product ?? path[0]!) as ProductId;
    const idx = path.indexOf(current);
    const next = path[(idx + 1 + path.length) % path.length]!;
    if (!next || next === current) continue;
    promo.product = next;
    promo.popularity = clamp(promo.popularity - 2, 1, 99);
    openBrandStory(s, promo, current, next, rng);
    note(
      s,
      rng,
      `${promo.shortName} is selling a different show`,
      `${promo.ownerName} moved the product to ${PRODUCTS[next].label}. The locker room is already arguing about who fits.`,
      "business",
    );
  }
}

function detectChanges(s: GameSave, rng: () => number) {
  ensureStories(s);
  for (const title of Object.values(s.titles)) {
    const before = s.storyWatch!.titles[title.id];
    if (before === undefined) continue;
    if (before !== title.holderId) {
      openTitleStory(s, title, before, s.storyWatch!.titlePartners[title.id] ?? null, rng);
    }
  }
  for (const promo of Object.values(s.promotions)) {
    const before = s.storyWatch!.products[promo.id];
    const now = promo.product ?? "territory";
    if (before && before !== now) openBrandStory(s, promo, before, now, rng);
  }
}

function nextChapter(story: StoryFile): StoryChapter {
  const i = CHAPTERS.indexOf(story.chapter);
  return CHAPTERS[Math.min(CHAPTERS.length - 1, i + 1)]!;
}

function advanceStory(s: GameSave, story: StoryFile, rng: () => number) {
  const a = nameOf(s, story.sideA[0]);
  const b = nameOf(s, story.sideB[0]);
  const beats: Record<StoryChapter, { beat: string; text: string; question: string }> = {
    spark: { beat: "callout", text: `${a} called out ${b}.`, question: story.question },
    build: { beat: "answer", text: `${b} answered ${a}. The building heard both sides.`, question: `Who does the building believe, ${a} or ${b}?` },
    turn: {
      beat: "turn",
      text: `${chance(rng, 0.5) ? a : b} changed the terms. The first argument is no longer the whole story.`,
      question: `What is this fight about now?`,
    },
    "go-home": { beat: "gohome", text: `${a} and ${b} are out of weeks. The next meeting has to settle it.`, question: `Who leaves with it?` },
    blowoff: { beat: "blowoff", text: `${a} and ${b} settled it in the ring.`, question: `What does the loser do next?` },
    aftermath: { beat: "after", text: `The building still knows what ${a} and ${b} did.`, question: `Who picks up the pieces?` },
  };
  if (story.kind === "title" && story.titleId) {
    const title = s.titles[story.titleId];
    if (title && story.chapter === "build") {
      beats.build = {
        beat: "shot",
        text: `${a} asked for the ${title.name}. ${b} said the line starts with the champion.`,
        question: `Does ${a} get the shot at the ${title.name}?`,
      };
    }
  }
  if (story.kind === "brand") {
    beats.build = {
      beat: "brand-argue",
      text: `${a} said the old show still works. ${b} said the new show is the point.`,
      question: story.question,
    };
  }
  if (story.kind === "road" && story.chapter === "build") {
    beats.build = {
      beat: "road-win",
      text: `${a} took a step toward the shot. The office is watching whether it was clean.`,
      question: story.question,
    };
  }
  const row = beats[story.chapter];
  const wrote = writeFact(s, story, row.beat, row.text);
  if (!wrote) {
    writeFact(s, story, `${row.beat}-${story.chapter}`, row.text);
  }
  story.question = row.question;
  story.heat = clamp(story.heat + (story.freshness > 40 ? 4 : -2), 8, 96);
  story.kayfabe = story.heat >= 60 ? `${b} is ahead, and ${a} is still in it.` : `${a} has not answered cleanly.`;
  if (story.chapter === "aftermath") {
    story.ended = true;
    story.endNote = `${story.name} is over. ${story.facts.at(-1)?.text ?? ""}`.trim();
    story.pendingAsk = null;
    return;
  }
  story.chapter = nextChapter(story);
}

function offerAsk(s: GameSave, story: StoryFile) {
  if (s.mode !== "superstar" || story.ended || story.pendingAsk) return;
  if (!involved(s, story)) return;
  if (story.chapter === "spark" && story.facts.length <= 1) return;
  if ((s.stories ?? []).some((row) => row.pendingAsk && row.id !== story.id && !row.ended)) return;
  const you = s.playerId;
  const otherId = story.sideA.includes(you) ? story.sideB[0] : story.sideA[0];
  const other = nameOf(s, otherId);
  story.pendingAsk = {
    storyId: story.id,
    who: other,
    line:
      story.kind === "title"
        ? `${other} has the building talking about the belt. What do you say?`
        : story.kind === "brand"
          ? `The office changed the show. ${other} wants to know where you stand.`
          : story.kind === "turn"
            ? `The building is reacting to you. ${other} is watching.`
            : story.kind === "legend"
              ? `${other} says the legend's time is up.`
              : story.kind === "return"
                ? `${other} has your spot. The building wants to know if you want it back.`
                : `${other} is waiting on your answer.`,
    choices: [
      { id: "answer", label: "Answer them", note: "Name the grievance. The story moves." },
      { id: "quiet", label: "Stay quiet", note: "The story cools. Someone else may take the slot." },
      { id: "witness", label: "Bring a witness", note: "A third person enters the story." },
    ],
  };
}

export function chooseStory(s: GameSave, choiceId: string) {
  ensureStories(s);
  const story = (s.stories ?? []).find((row) => row.pendingAsk && row.playerInvolved && !row.ended);
  if (!story?.pendingAsk) return "Nobody is waiting on you.";
  const you = s.wrestlers[s.playerId];
  if (!you) return "Nobody home.";
  if (choiceId === "answer") {
    writeFact(s, story, "player-answer", `${you.ringName} answered. The building heard the grievance.`);
    story.heat = clamp(story.heat + 8, 0, 100);
    story.question = `Can ${you.ringName} back up what they said?`;
    story.kayfabe = `${you.ringName} answered. The building heard it.`;
  } else if (choiceId === "quiet") {
    writeFact(s, story, "player-quiet", `${you.ringName} stayed quiet. The story cooled.`);
    story.heat = clamp(story.heat - 8, 0, 100);
    story.freshness = clamp(story.freshness - 8, 0, 100);
    story.kayfabe = `${you.ringName} stayed quiet.`;
  } else if (choiceId === "turn-heel" || choiceId === "turn-face") {
    const next = choiceId === "turn-heel" ? "heel" : "face";
    applyTurn(s, you, next, mulberry32Safe(s), "You chose the turn.");
    writeFact(s, story, "player-turn", `${you.ringName} turned ${next}.`);
    story.heat = clamp(story.heat + 10, 0, 100);
    story.question = `Will the building buy ${you.ringName} as a ${next}?`;
    story.kayfabe = `${you.ringName} turned ${next}.`;
  } else if (choiceId === "stay") {
    writeFact(s, story, "player-stay", `${you.ringName} stayed ${you.alignment}. The crowd did not get the turn.`);
    story.heat = clamp(story.heat - 4, 0, 100);
    s.storyWatch!.wrongWeeks[you.id] = 1;
  } else if (choiceId === "work-crowd") {
    const crowd = crowdOf(s, you);
    s.storyWatch!.crowd[you.id] = clamp(crowd + (you.alignment === "heel" ? -16 : 16), -100, 100);
    s.storyWatch!.wrongWeeks[you.id] = 0;
    writeFact(s, story, "player-crowd", `${you.ringName} worked the building and stayed ${you.alignment}.`);
    story.heat = clamp(story.heat + 4, 0, 100);
  } else if (choiceId === "witness") {
    const promo = s.promotions[story.promotionId];
    const witness = promo?.rosterIds
      .map((id) => s.wrestlers[id])
      .find((w) => live(w) && w.id !== you.id && !story.sideA.includes(w.id) && !story.sideB.includes(w.id));
    if (witness) {
      if (story.sideA.includes(you.id)) story.sideA = [...story.sideA, witness.id];
      else story.sideB = [...story.sideB, witness.id];
      writeFact(s, story, "witness", `${you.ringName} brought ${witness.ringName} into it.`);
      story.heat = clamp(story.heat + 5, 0, 100);
    } else {
      writeFact(s, story, "witness", `${you.ringName} looked for a witness and found nobody.`);
    }
  } else {
    return "That answer is not on the table.";
  }
  story.pendingAsk = null;
  story.playerInvolved = true;
  return "The building heard it.";
}

export function tickStories(s: GameSave, rng: () => number) {
  ensureStories(s);
  maybeBrandShift(s, rng);
  detectChanges(s, rng);
  detectReturns(s, rng);
  const weekly = s.day % 7 === 1;
  if (weekly) {
    tickCrowd(s);
    maybeTurns(s, rng);
    for (const title of Object.values(s.titles)) openRoad(s, title, rng);
    for (const promo of Object.values(s.promotions)) openPersonal(s, promo, rng);
    openWeeklyRoles(s, rng);
  }
  for (const story of s.stories ?? []) {
    if (story.ended) continue;
    const people = [...story.sideA, ...story.sideB];
    if (people.some((id) => !s.wrestlers[id] || s.wrestlers[id]!.dead || s.wrestlers[id]!.retired)) {
      story.ended = true;
      story.endNote = "Someone in the story is gone. The building moved on.";
      story.pendingAsk = null;
      continue;
    }
    story.playerInvolved = involved(s, story);
    if (story.kind === "face" && story.sideA.some((id) => s.wrestlers[id]?.alignment !== "face")) {
      story.ended = true;
      story.endNote = `${story.name} ended. The face side turned.`;
      story.pendingAsk = null;
      continue;
    }
    if (story.kind === "heel" && story.sideA.some((id) => s.wrestlers[id]?.alignment !== "heel")) {
      story.ended = true;
      story.endNote = `${story.name} ended. The heel side turned.`;
      story.pendingAsk = null;
      continue;
    }
    if (weekly && story.playerInvolved) {
      story.weeksQuiet += 1;
      if (story.weeksQuiet >= 2) {
        story.freshness = clamp(story.freshness - 5, 0, 100);
        story.heat = clamp(story.heat - 3, 0, 100);
      }
      if (story.weeksQuiet >= 6) {
        story.ended = true;
        story.endNote = `${story.name} went quiet. The building moved on.`;
        story.pendingAsk = null;
      }
    } else if (weekly) advanceStory(s, story, rng);
    else if (story.lastAdvanceWeek !== s.week || story.lastAdvanceYear !== s.year) {
      story.weeksQuiet += 1;
      if (story.weeksQuiet >= 3) {
        story.freshness = clamp(story.freshness - 4, 0, 100);
        story.heat = clamp(story.heat - 2, 0, 100);
      }
    }
    if (!story.ended && story.freshness < 12 && story.heat < 24) {
      story.ended = true;
      story.endNote = `${story.name} went cold.`;
      story.pendingAsk = null;
    }
    if (!story.ended) offerAsk(s, story);
  }
  const open = (s.stories ?? []).filter((story) => !story.ended);
  const closed = (s.stories ?? []).filter((story) => story.ended);
  const kept: StoryFile[] = [];
  const seen = new Set<string>();
  for (const kind of ["title", "brand", "turn", "legend", "return", "face", "heel"] as StoryKind[]) {
    for (const story of closed.filter((row) => row.kind === kind).slice(0, 6)) {
      kept.push(story);
      seen.add(story.id);
    }
  }
  for (const story of closed) {
    if (kept.length >= 48) break;
    if (seen.has(story.id)) continue;
    kept.push(story);
  }
  s.stories = [...open, ...kept];
  remember(s);
}

export function storiesForPlayer(s: GameSave) {
  const promoId = playerPromoId(s);
  const rank: Record<string, number> = { turn: 0, return: 1, legend: 2, title: 3, brand: 4, face: 5, heel: 6, personal: 7, road: 8 };
  const mine = (s.stories ?? [])
    .filter((story) => !story.ended && (story.playerInvolved || story.promotionId === promoId))
    .sort((a, b) => Number(b.playerInvolved) - Number(a.playerInvolved) || (rank[a.kind] ?? 9) - (rank[b.kind] ?? 9));
  return mine.slice(0, 4);
}

export function crowdStanding(s: GameSave, wrestlerId: string) {
  const w = s.wrestlers[wrestlerId];
  if (!w) return 0;
  return s.storyWatch?.crowd?.[wrestlerId] ?? seedCrowd(w);
}

export function pendingStoryAsk(s: GameSave) {
  return (s.stories ?? []).find((story) => story.pendingAsk && story.playerInvolved && !story.ended)?.pendingAsk ?? null;
}

export function noteProductChange(s: GameSave, promoId: string, from: string, to: string, rng: () => number) {
  ensureStories(s);
  const promo = s.promotions[promoId];
  if (!promo) return null;
  const story = openBrandStory(s, promo, from, to, rng);
  remember(s);
  return story;
}
