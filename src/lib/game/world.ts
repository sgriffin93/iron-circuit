import {
  PROMOTION_DEFS,
  ROSTER_SEEDS,
  TITLE_DEFS,
  rollLocalIdentity,
  seedToWrestler,
} from "./data";
import {
  BROADCASTERS,
  COMPANY_OWNERS,
  DEFAULT_TV,
  SIZE_MONEY,
  SIZE_POP,
  VENUES,
} from "./booking-data";
import { buildCalendar } from "./booking";
import { morningStories } from "./flavor";
import { LOCAL_POOL } from "./local-talent";
import { assignMissingPortraits } from "./portrait";
import { archetypeOf, keyDeck, keyTalent } from "./key-talent";
import { applyPlayerToStaff, seedStaff } from "./staff";
import { seedContract, isDevelopmentalPromo, staggerOpeningPaper } from "./contracts";
import { seedOfficeCreative } from "./creative";
import { seedOpeningFeuds } from "./feuds";
import { hydrateDesk, spawnDeskWeek } from "./creative-desk";
import { injectCelebrities } from "./celebrities";
import { hydrateCircuit, seedOpeningFarmGoals } from "./affiliations";
import { freshSeed, irand, mixSeed, mulberry32, pick, uid } from "./rng";
import type {
  BookerSetup,
  BroadcastDeal,
  GameSave,
  LookId,
  OwnerGoal,
  Promotion,
  RecurringTv,
  Style,
  Wrestler,
} from "./types";
import { hydrateBiographies } from "./biography";
import { applyPleNames, seedPleSlots } from "./events";
import { emptyYearBook, hydrateYearBook, seedOpeningAwards } from "./awards";
import { ensureCircuitHistory, openSheets } from "./press";
import { ensureLegacy } from "./legacy";
import { defaultHabitId, defaultProductId, ensureProduct } from "./product";
import { ensureStories } from "./stories";
import { dressRingNames } from "./ring-names";
import { seedBonds } from "./bonds";
import { seedLifeBackfill } from "./life";
import { seedTeams } from "./teams";
import { openTalkWindows, seedNearWindows } from "./talks";
import { seedOpeningInjuries } from "./injuries";
import { hydratePeaks } from "./peak";
import { hydrateTitleTravel } from "./title-travel";
import { hydrateAngleAims } from "./promo";
import { SAVE_VERSION } from "./types";
import { ROSTER_MIN, WOMEN_MIN, WORLD_SEEDS, FA_SEEDS, LEGEND_SEEDS } from "./world-roster";
import { hydratePersonalities } from "./personality";
import { hydrateGyms } from "./gyms";
import { hydrateHollywood } from "./hollywood";
import { hydrateCombat } from "./combat-sports";
import { hydrateHappenings } from "./happenings";
import { startingSkills } from "./skills";

const STYLE_FOR_LOOK: Record<LookId, Style> = {
  powerhouse: "powerhouse",
  technician: "technician",
  highflyer: "highflyer",
  lucha: "highflyer",
  striker: "allrounder",
  brawler: "brawler",
  monster: "powerhouse",
  veteran: "allrounder",
};

export function playerOf(s: GameSave): Wrestler {
  return s.wrestlers[s.playerId]!;
}

function fillPromotion(def: (typeof PROMOTION_DEFS)[number], rosterIds: string[]): Promotion {
  const owner = COMPANY_OWNERS[def.id]!;
  return {
    ...def,
    rosterIds,
    money: SIZE_MONEY[def.size],
    popularity: SIZE_POP[def.size],
    ownerName: owner.ownerName,
    ownerStyle: owner.ownerStyle,
    bookerName: owner.bookerName,
    touring: owner.touring,
    ticketPrice: owner.ticketPrice,
    product: defaultProductId(def.id, owner.ownerStyle, def.size),
    bookerHabit: defaultHabitId(def.id, owner.ownerStyle, def.size),
    pencil: "clash",
    parentId: def.id === "iva" ? "hwa" : def.id === "saloon" ? "jsw" : null,
    owned: false,
    stipendMonthly: def.id === "iva" ? 800 : def.id === "saloon" ? 2400 : 0,
  };
}

function localTalent(promo: Promotion, worldSeed: number, seeds: (typeof LOCAL_POOL)[number][]): Wrestler[] {
  return seeds.map((row) => {
    const look = row.lookId;
    const style = STYLE_FOR_LOOK[look] ?? "allrounder";
    const rng = mulberry32(mixSeed(worldSeed, row.id));
    const ident = rollLocalIdentity(look, rng);
    const pop = 4 + irand(rng, 0, 10);
    const age = look === "veteran" ? 38 + irand(rng, 0, 14) : 20 + irand(rng, 0, 12);
    return {
      id: row.id,
      name: row.name,
      ringName: row.ringName,
      hometown: promo.region,
      gimmick: ident.gimmick,
      alignment: pick(rng, ["face", "heel", "tweener"]),
      style,
      lookId: look,
      hue: irand(rng, -30, 40),
      gender: row.gender,
      tagPartnerId: null,
      portraitId: row.id,
      stats: ident.stats,
      popularity: pop,
      momentum: 20,
      morale: 70,
      condition: 100,
      age,
      experience: ident.experience,
      background: ident.background,
      finisher: "House Finish",
      signature: "Forearm",
      catchphrase: null,
      contract: seedContract({
        promotionId: promo.id,
        exclusive: promo.exclusive,
        popularity: pop,
        payScale: promo.payScale,
        size: promo.size,
        week: 1,
        developmental: isDevelopmentalPromo(promo),
      }),
      injuredWeeks: 0,
      injury: null,
      injuryLog: [],
      ringRust: 0,
      idleDays: 0,
      retired: false,
      isPlayer: false,
      wins: irand(rng, 0, 12),
      losses: irand(rng, 2, 18),
      draws: 0,
    };
  });
}

function takeLocal(pool: (typeof LOCAL_POOL)[number][], wantWoman: boolean) {
  const idx = pool.findIndex((p) => (wantWoman ? p.gender === "woman" : p.gender === "man"));
  if (idx < 0) return pool.shift();
  return pool.splice(idx, 1)[0];
}

function signedCount(promo: Promotion, wrestlers: Record<string, Wrestler>) {
  return promo.rosterIds
    .map((id) => wrestlers[id])
    .filter((w): w is Wrestler => Boolean(w) && !w.dead && !w.celebrity);
}

function shufflePool<T>(list: T[], rng: () => number) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const swap = out[i]!;
    out[i] = out[j]!;
    out[j] = swap;
  }
  return out;
}

function fillLocals(
  wrestlers: Record<string, Wrestler>,
  promotions: Record<string, Promotion>,
  rng: () => number,
  worldSeed: number,
) {
  const used = new Set(Object.keys(wrestlers));
  const pool = shufflePool(
    LOCAL_POOL.filter((p) => !used.has(p.id)),
    rng,
  );
  for (const promo of Object.values(promotions)) {
    let living = signedCount(promo, wrestlers);
    let women = living.filter((w) => w.gender === "woman").length;
    const min = ROSTER_MIN[promo.size] ?? 12;
    const minW = WOMEN_MIN[promo.size] ?? 4;
    while ((living.length < min || women < minW) && pool.length) {
      const row = takeLocal(pool, women < minW);
      if (!row) break;
      const extras = localTalent(promo, worldSeed, [row]);
      const w = extras[0];
      if (!w) break;
      wrestlers[w.id] = w;
      promo.rosterIds.push(w.id);
      living = signedCount(promo, wrestlers);
      women = living.filter((x) => x.gender === "woman").length;
    }
  }
  for (const row of pool) {
    const hometown = pick(rng, ["Gary, IN", "Tulsa, OK", "Fresno, CA", "Cleveland, OH", "El Paso, TX", "Portland, OR"]);
    const extras = localTalent(
      {
        id: "",
        name: "Open market",
        shortName: "FA",
        size: "indie",
        prestige: 20,
        identity: "Handshake",
        region: hometown,
        description: "",
        exclusive: false,
        payScale: 0.5,
        intergender: false,
        rosterIds: [],
        money: 0,
        popularity: 0,
        ownerName: "",
        ownerStyle: "territory",
        bookerName: "",
        touring: false,
        ticketPrice: 0,
        parentId: null,
        owned: false,
        stipendMonthly: 0,
      },
      worldSeed,
      [row],
    );
    const w = extras[0];
    if (!w) continue;
    w.hometown = hometown;
    w.contract = seedContract({
      promotionId: null,
      exclusive: false,
      popularity: w.popularity,
      week: 1,
    });
    wrestlers[w.id] = w;
  }
}

export function injectWorld(s: GameSave) {
  if (!s.promotions) s.promotions = {};
  if (!s.titles) s.titles = {};
  if (!s.venues) s.venues = {};
  if (!s.broadcasters) s.broadcasters = {};
  if (!s.deals) s.deals = {};
  if (!s.tvShows) s.tvShows = {};
  if (!s.wrestlers) s.wrestlers = {};
  if (!Array.isArray(s.shows)) s.shows = [];
  if (!s.gyms) s.gyms = {};
  if (!Array.isArray(s.pipelines)) s.pipelines = [];
  if (!s.nextProspect) s.nextProspect = 1;
  if (!s.studios) s.studios = {};
  if (!s.mediaProjects) s.mediaProjects = {};
  if (!Array.isArray(s.mediaCredits)) s.mediaCredits = [];

  for (const def of PROMOTION_DEFS) {
    if (s.promotions[def.id]) continue;
    const rosterIds = Object.values(s.wrestlers)
      .filter((w) => w.contract?.promotionId === def.id)
      .map((w) => w.id);
    s.promotions[def.id] = fillPromotion(def, rosterIds);
  }

  for (const seed of [...WORLD_SEEDS, ...FA_SEEDS, ...LEGEND_SEEDS]) {
    if (s.wrestlers[seed.id]) {
      if (seed.legend) s.wrestlers[seed.id]!.legend = true;
      continue;
    }
    const w = seedToWrestler(seed);
    s.wrestlers[w.id] = w;
    if (seed.promotionId && s.promotions[seed.promotionId]) {
      const promo = s.promotions[seed.promotionId]!;
      if (!promo.rosterIds.includes(w.id)) promo.rosterIds.push(w.id);
    }
  }

  const rng = mulberry32((s.seed ?? 1) >>> 0);
  fillLocals(s.wrestlers, s.promotions, rng, (s.seed ?? 1) >>> 0);
  assignMissingPortraits(s.wrestlers);
  for (const w of Object.values(s.wrestlers)) {
    w.cardArchetype = archetypeOf(w);
    const key = keyTalent(w.id);
    if (!key) continue;
    w.keyTalent = true;
    w.cardArchetype = key.archetype;
    if (!w.ringDeck?.signatures?.includes(key.signatureId)) w.ringDeck = keyDeck(key);
  }

  for (const def of TITLE_DEFS) {
    if (s.titles[def.id]) continue;
    const promo = s.promotions[def.promotionId];
    const women = def.division === "womens" || def.division === "womens-tag";
    const candidates = (promo?.rosterIds ?? [])
      .map((id) => s.wrestlers[id])
      .filter((w): w is Wrestler => Boolean(w) && !w.dead)
      .filter((w) => (women ? w.gender === "woman" : w.gender === "man"))
      .sort((a, b) => b.popularity - a.popularity);
    s.titles[def.id] = { ...def, holderId: candidates[0]?.id ?? null, weeksHeld: 8 };
  }

  for (const v of VENUES) {
    if (!s.venues[v.id]) s.venues[v.id] = v;
  }
  for (const b of BROADCASTERS) {
    if (!s.broadcasters[b.id]) s.broadcasters[b.id] = b;
  }

  const haveDeal = (promoId: string, broadcasterId: string) =>
    Object.values(s.deals).some((d) => d.promotionId === promoId && d.broadcasterId === broadcasterId);
  if (!haveDeal("jsw", "jetset-plus")) {
    const id = "deal-jetset-plus";
    s.deals[id] = {
      id,
      broadcasterId: "jetset-plus",
      promotionId: "jsw",
      kind: "subscription",
      status: "active",
      showKind: "tv",
      timeslot: "primetime",
      weeksRemaining: 44,
      weeklyPayout: 42000,
      coverage: ["Worldwide"],
      minRating: 64,
      notes: "Subscription. They want stars Alliance would not sign, or they cancel.",
    };
  }
  if (!haveDeal("jsw", "jetset-select")) {
    const id = "deal-jetset-select";
    s.deals[id] = {
      id,
      broadcasterId: "jetset-select",
      promotionId: "jsw",
      kind: "ppv",
      status: "active",
      showKind: "event",
      timeslot: "primetime",
      weeksRemaining: 52,
      weeklyPayout: 0,
      coverage: ["Worldwide"],
      minRating: 66,
      notes: "Jet Set events. Pay is per appearance. Do not overuse it.",
    };
  }

  for (const tv of DEFAULT_TV) {
    if (s.tvShows[tv.id]) continue;
    const deal = Object.values(s.deals).find(
      (d) => d.promotionId === tv.promotionId && d.status === "active" && d.showKind === "tv",
    );
    s.tvShows[tv.id] = { ...tv, dealId: deal?.id ?? null };
  }

  const hasUpcoming = (promoId: string) =>
    s.shows.some(
      (sh) =>
        sh.promotionId === promoId &&
        !sh.ran &&
        (sh.year > s.year ||
          (sh.year === s.year && (sh.month > s.month || (sh.month === s.month && sh.day >= s.day)))),
    );
  const extra = buildCalendar(
    s.year,
    s.month,
    3,
    s.promotions,
    s.tvShows,
    s.deals,
    s.venues,
    rng,
    s.shows,
  ).filter((sh) => {
    const upcoming =
      sh.year > s.year ||
      (sh.year === s.year && (sh.month > s.month || (sh.month === s.month && sh.day >= s.day)));
    return upcoming && !hasUpcoming(sh.promotionId);
  });
  s.shows.push(...extra);

  s.pleSlots = seedPleSlots(s.promotions, s.pleSlots ?? {});
  applyPleNames(s);
  hydratePersonalities(s, rng);
  hydrateGyms(s, rng);
  hydrateHollywood(s, rng);
  hydrateCombat(s, rng);
  hydrateHappenings(s, rng);
  dressRingNames(s.wrestlers);
}

function defaultDeals(rng: () => number): Record<string, BroadcastDeal> {
  const deals: Record<string, BroadcastDeal> = {};
  const add = (partial: Omit<BroadcastDeal, "id">) => {
    const id = uid("deal", rng);
    deals[id] = { ...partial, id };
  };
  add({
    broadcasterId: "atlantic-sport",
    promotionId: "ccw",
    kind: "commercial",
    status: "active",
    showKind: "tv",
    timeslot: "primetime",
    weeksRemaining: 36,
    weeklyPayout: 11000,
    coverage: ["Atlantic"],
    minRating: 52,
    notes: "Crown Night. Book it as a sport.",
  });
  add({
    broadcasterId: "heartland-public",
    promotionId: "hwa",
    kind: "public",
    status: "active",
    showKind: "tv",
    timeslot: "fringe",
    weeksRemaining: 40,
    weeklyPayout: 0,
    coverage: ["Midwest"],
    minRating: 40,
    notes: "Free television. The fair towns watch.",
  });
  add({
    broadcasterId: "workrate-plus",
    promotionId: "nexus",
    kind: "subscription",
    status: "active",
    showKind: "tv",
    timeslot: "primetime",
    weeksRemaining: 28,
    weeklyPayout: 28000,
    coverage: ["National"],
    minRating: 62,
    notes: "They rate the wrestling.",
  });
  add({
    broadcasterId: "usa-sports-1",
    promotionId: "aaw",
    kind: "commercial",
    status: "active",
    showKind: "tv",
    timeslot: "primetime",
    weeksRemaining: 44,
    weeklyPayout: 54000,
    coverage: ["National"],
    minRating: 64,
    notes: "Primetime. They pull the slot without stars.",
  });
  add({
    broadcasterId: "premier-pay",
    promotionId: "aaw",
    kind: "ppv",
    status: "active",
    showKind: "event",
    timeslot: "primetime",
    weeksRemaining: 44,
    weeklyPayout: 0,
    coverage: ["National"],
    minRating: 60,
    notes: "Monthly events on Premier Pay.",
  });
  add({
    broadcasterId: "premier-pay",
    promotionId: "nexus",
    kind: "ppv",
    status: "active",
    showKind: "event",
    timeslot: "primetime",
    weeksRemaining: 28,
    weeklyPayout: 0,
    coverage: ["National"],
    minRating: 58,
    notes: "Nexus specials.",
  });
  add({
    broadcasterId: "alliance-select",
    promotionId: "wwa",
    kind: "ppv",
    status: "active",
    showKind: "event",
    timeslot: "primetime",
    weeksRemaining: 52,
    weeklyPayout: 0,
    coverage: ["Worldwide"],
    minRating: 70,
    notes: "Pay-per-view. Pay is per buy. Skip a month and the deal ends.",
  });
  add({
    broadcasterId: "jetset-plus",
    promotionId: "jsw",
    kind: "subscription",
    status: "active",
    showKind: "tv",
    timeslot: "primetime",
    weeksRemaining: 44,
    weeklyPayout: 42000,
    coverage: ["Worldwide"],
    minRating: 64,
    notes: "Subscription. They want stars Alliance would not sign, or they cancel.",
  });
  add({
    broadcasterId: "jetset-select",
    promotionId: "jsw",
    kind: "ppv",
    status: "active",
    showKind: "event",
    timeslot: "primetime",
    weeksRemaining: 52,
    weeklyPayout: 0,
    coverage: ["Worldwide"],
    minRating: 66,
    notes: "Jet Set events. Pay is per appearance. Do not overuse it.",
  });
  add({
    broadcasterId: "midwest-sports",
    promotionId: "frontier",
    kind: "commercial",
    status: "offer",
    showKind: "tv",
    timeslot: "fringe",
    weeksRemaining: 26,
    weeklyPayout: 4200,
    coverage: ["Midwest"],
    minRating: 42,
    notes: "A Friday tryout. They want a reliable hour. Nothing starts until you sign.",
  });
  add({
    broadcasterId: "rust-access",
    promotionId: "steel",
    kind: "public",
    status: "offer",
    showKind: "tv",
    timeslot: "late",
    weeksRemaining: 20,
    weeklyPayout: 0,
    coverage: ["Northeast"],
    minRating: 32,
    notes: "Public access. No rights fee.",
  });
  add({
    broadcasterId: "coastal-cable",
    promotionId: "pacific",
    kind: "commercial",
    status: "active",
    showKind: "tv",
    timeslot: "fringe",
    weeksRemaining: 30,
    weeklyPayout: 7200,
    coverage: ["West"],
    minRating: 44,
    notes: "West-coast cable.",
  });
  add({
    broadcasterId: "sol-tv",
    promotionId: "lucha",
    kind: "public",
    status: "active",
    showKind: "tv",
    timeslot: "primetime",
    weeksRemaining: 32,
    weeklyPayout: 0,
    coverage: ["Southwest"],
    minRating: 48,
    notes: "Public television. Loyal audience.",
  });
  return deals;
}

function goalsFor(setup: BookerSetup, rng: () => number): OwnerGoal[] {
  if (setup.role === "owner" && setup.companyId === "jsw") {
    return [
      {
        id: uid("goal", rng),
        kind: "profit",
        text: "Make $120,000. Do not miss payroll.",
        target: 120000,
        deadlineMonth: 3,
        progress: 0,
      },
      {
        id: uid("goal", rng),
        kind: "rating",
        text: "Get Jet Set Live to 70 or higher.",
        target: 70,
        deadlineMonth: 2,
        progress: 0,
      },
    ];
  }
  if (setup.role === "owner") {
    return [
      {
        id: uid("goal", rng),
        kind: "profit",
        text: "Make $8,000. Do not go broke.",
        target: 8000,
        deadlineMonth: 3,
        progress: 0,
      },
      {
        id: uid("goal", rng),
        kind: "rating",
        text: "Get a show to 65 or higher.",
        target: 65,
        deadlineMonth: 2,
        progress: 0,
      },
    ];
  }
  if (setup.companyId === "ccw") {
    return [
      {
        id: uid("goal", rng),
        kind: "rating",
        text: "Get Crown Night over 60.",
        target: 60,
        deadlineMonth: 2,
        progress: 0,
      },
      {
        id: uid("goal", rng),
        kind: "protect",
        text: "Keep the title on a worker who can carry it.",
        target: 1,
        deadlineMonth: 3,
        progress: 1,
      },
      {
        id: uid("goal", rng),
        kind: "profit",
        text: "Make $20,000 this quarter.",
        target: 20000,
        deadlineMonth: 3,
        progress: 0,
      },
    ];
  }
  if (setup.companyId === "hwa") {
    return [
      {
        id: uid("goal", rng),
        kind: "rating",
        text: "Get Heartland Saturday to 55 or higher.",
        target: 55,
        deadlineMonth: 2,
        progress: 0,
      },
      {
        id: uid("goal", rng),
        kind: "push",
        text: "Push a homegrown babyface to 40.",
        target: 40,
        deadlineMonth: 4,
        progress: 0,
      },
    ];
  }
  if (setup.companyId === "iva") {
    return [
      {
        id: uid("goal", rng),
        kind: "rating",
        text: "Get the showcase to 48 or higher.",
        target: 48,
        deadlineMonth: 2,
        progress: 0,
        source: "parent",
      },
      {
        id: uid("goal", rng),
        kind: "profit",
        text: "Make $1,200. Do not miss the bills.",
        target: 1200,
        deadlineMonth: 3,
        progress: 0,
        source: "parent",
      },
    ];
  }
  if (setup.companyId === "saloon") {
    return [
      {
        id: uid("goal", rng),
        kind: "rating",
        text: "Get the show to 48 or higher.",
        target: 48,
        deadlineMonth: 2,
        progress: 0,
        source: "parent",
      },
      {
        id: uid("goal", rng),
        kind: "profit",
        text: "Make $1,200. Do not miss the bills.",
        target: 1200,
        deadlineMonth: 3,
        progress: 0,
        source: "parent",
      },
    ];
  }
  if (setup.companyId === "jsw") {
    return [
      {
        id: uid("goal", rng),
        kind: "rating",
        text: "Get Jet Set Live over 70. Do not copy Alliance.",
        target: 70,
        deadlineMonth: 2,
        progress: 0,
      },
      {
        id: uid("goal", rng),
        kind: "viewers",
        text: "Hold 120,000 viewers on television.",
        target: 120000,
        deadlineMonth: 3,
        progress: 0,
      },
      {
        id: uid("goal", rng),
        kind: "protect",
        text: "Keep the world title on someone who can carry it.",
        target: 1,
        deadlineMonth: 3,
        progress: 1,
      },
    ];
  }
  if (setup.companyId === "nexus") {
    return [
      {
        id: uid("goal", rng),
        kind: "rating",
        text: "Get the rating to 70. Do not book a squash show.",
        target: 70,
        deadlineMonth: 2,
        progress: 0,
      },
      {
        id: uid("goal", rng),
        kind: "viewers",
        text: "Hold 80,000 viewers on television.",
        target: 80000,
        deadlineMonth: 3,
        progress: 0,
      },
    ];
  }
  return [
    {
      id: uid("goal", rng),
      kind: "rating",
      text: "Get primetime over 68.",
      target: 68,
      deadlineMonth: 2,
      progress: 0,
    },
    {
      id: uid("goal", rng),
      kind: "viewers",
      text: "Hold 200,000 viewers.",
      target: 200000,
      deadlineMonth: 3,
      progress: 0,
    },
    {
      id: uid("goal", rng),
      kind: "profit",
      text: "The month makes money.",
      target: 80000,
      deadlineMonth: 2,
      progress: 0,
    },
  ];
}

function pickWeighted<T>(list: T[], rng: () => number) {
  const weights = [4, 2, 1];
  const bag: T[] = [];
  list.forEach((item, i) => {
    const n = weights[i] ?? 1;
    for (let k = 0; k < n; k++) bag.push(item);
  });
  return pick(rng, bag);
}

export function createBookerGame(setup: BookerSetup, seed = freshSeed()): GameSave {
  const rng = mulberry32(seed >>> 0);
  const wrestlers: Record<string, Wrestler> = {};
  for (const seedW of ROSTER_SEEDS) wrestlers[seedW.id] = seedToWrestler(seedW);

  const promotions: Record<string, Promotion> = {};
  for (const def of PROMOTION_DEFS) {
    const rosterIds = ROSTER_SEEDS.filter((w) => w.promotionId === def.id).map((w) => w.id);
    promotions[def.id] = fillPromotion(def, rosterIds);
  }

  fillLocals(wrestlers, promotions, rng, seed >>> 0);
  dressRingNames(wrestlers);
  assignMissingPortraits(wrestlers);

  const held = new Map<string, Set<string>>();
  const titles = Object.fromEntries(
    TITLE_DEFS.map((def) => {
      const promo = promotions[def.promotionId];
      const women = def.division === "womens" || def.division === "womens-tag";
      const used = held.get(def.promotionId) ?? new Set<string>();
      const candidates = (promo?.rosterIds ?? [])
        .map((id) => wrestlers[id])
        .filter((w): w is Wrestler => Boolean(w))
        .filter((w) => (women ? w.gender === "woman" : w.gender === "man"))
        .filter((w) => !w.celebrity && !w.prospect)
        .sort((a, b) => b.popularity - a.popularity);
      const open = candidates.filter((w) => !used.has(w.id));
      const pool = (open.length ? open : candidates).slice(0, 3);
      const holder = pool.length ? pickWeighted(pool, rng) : null;
      if (holder) {
        used.add(holder.id);
        held.set(def.promotionId, used);
      }
      return [
        def.id,
        { ...def, holderId: holder?.id ?? null, weeksHeld: irand(rng, 2, 20) },
      ];
    }),
  );

  const venues = Object.fromEntries(VENUES.map((v) => [v.id, v]));
  const broadcasters = Object.fromEntries(BROADCASTERS.map((b) => [b.id, b]));
  const deals = defaultDeals(rng);
  const tvShows: Record<string, RecurringTv> = {};
  for (const tv of DEFAULT_TV) {
    const deal = Object.values(deals).find(
      (d) => d.promotionId === tv.promotionId && d.status === "active" && d.showKind === "tv",
    );
    tvShows[tv.id] = { ...tv, dealId: deal?.id ?? null };
  }

  const year = 2026;
  const month = 1;
  const day = 5;
  const shows = buildCalendar(year, month, 3, promotions, tvShows, deals, venues, rng).filter(
    (sh) =>
      sh.year > year ||
      (sh.year === year && (sh.month > month || (sh.month === month && sh.day >= day))),
  );
  const company = promotions[setup.companyId]!;
  const staff = seedStaff();
  applyPlayerToStaff(staff, setup);
  if (setup.role === "owner") {
    company.ownerName = setup.playerName.trim() || "You";
    const dedicated = Object.values(staff).find(
      (p) => p.promotionId === company.id && p.roles.includes("head-booker") && !p.roles.includes("owner"),
    );
    company.bookerName = dedicated?.name ?? (setup.playerName.trim() || "You");
  } else {
    company.bookerName = setup.playerName.trim() || "You";
  }

  const name = setup.playerName.trim() || (setup.role === "owner" ? "The Owner" : "The Booker");

  const save: GameSave = {
    version: SAVE_VERSION,
    mode: "booker",
    seed: seed >>> 0,
    week: 1,
    year,
    month,
    day,
    dayPhase: "am",
    runCursor: 0,
    money: setup.role === "owner" ? company.money : 2400,
    playerId: uid("you", rng),
    playerName: name,
    role: setup.role,
    companyId: setup.companyId,
    ownerHappiness: 62,
    showBudget: setup.role === "booker" ? Math.round(SIZE_MONEY[company.size] * 0.04) : company.money,
    phase: "indie",
    schoolProgress: 0,
    schoolGraduated: true,
    wrestlers,
    staff,
    promotions,
    titles,
    news: [
      {
        id: uid("news", rng),
        week: 1,
        year,
        headline:
          setup.role === "owner"
            ? `${name} takes over ${company.name}`
            : `${name} named booker of ${company.shortName}`,
        body:
          setup.role === "owner"
            ? `${name} bought the company. They control the money and the finishes.`
            : `${company.ownerName} hired ${name} as booker. Title changes still need the office's okay.`,
        kind: "signing",
        source: "Talent Relations",
        desk: "business",
      },
    ],
    offers: [],
    report: null,
    pendingContract: null,
    match: null,
    screen: "office",
    restStreak: 0,
    spot: "gym-office",
    mapId: "academy",
    worldX: 0,
    worldY: 0,
    facing: 0,
    relations: {},
    lastAct: null,
    introSeen: true,
    venues,
    broadcasters,
    deals,
    tvShows,
    shows,
    goals: goalsFor(setup, rng),
    memos: [
      {
        id: uid("memo", rng),
        from: setup.role === "owner" ? "Office" : company.ownerName,
        week: 1,
        year,
        month,
        day,
        title: setup.role === "owner" ? "You're in" : "The job",
        body:
          setup.role === "owner"
            ? "You own the company. Book the shows, try to get a TV deal, and do not miss payroll. Agents will send notes after every match."
            : `${company.ownerName} wants a direction. Stay in budget. Title changes still need their okay. Do not send an empty card to TV.`,
        preview:
          setup.role === "owner"
            ? "You own the money and the finishes."
            : `${company.ownerName} wants a direction. Stay in budget.`,
        tone: "neutral",
        kind: "office",
        read: false,
      },
    ],
    showReport: null,
    editingShowId: null,
    fired: false,
    negotiation: null,
    skills: startingSkills(setup.role),
    theme: "night",
    pitches: [],
    raids: [],
    feuds: [],
    deskPitches: [],
    promoRelations: {},
    jointTalks: [],
    pleSlots: {},
    yearBook: emptyYearBook(year),
    awards: [],
    bonds: [],
    lifeLog: [],
    talkWindows: [],
    halt: null,
    tagTeams: [],
    stables: [],
    titleInvites: [],
    gyms: {},
    pipelines: [],
    nextProspect: 1,
    studios: {},
    mediaProjects: {},
    mediaCredits: [],
    combatOrgs: {},
    combatBouts: [],
    deskEvents: [],
    star: null,
  };
  injectCelebrities(save);
  hydrateCircuit(save);
  hydratePeaks(save);
  hydrateTitleTravel(save);
  hydrateAngleAims(save);
  seedOpeningFarmGoals(save, rng);
  seedBonds(save, rng);
  seedTeams(save, rng);
  seedOpeningInjuries(save, rng);
  staggerOpeningPaper(save.wrestlers);
  seedNearWindows(save, rng);
  seedOfficeCreative(save, rng);
  seedOpeningFeuds(save, rng);
  hydrateDesk(save);
  spawnDeskWeek(save, rng);
  save.pleSlots = seedPleSlots(save.promotions);
  applyPleNames(save);
  hydrateBiographies(save);
  hydrateYearBook(save);
  seedOpeningAwards(save, rng);
  openTalkWindows(save, rng);
  hydratePersonalities(save, rng);
  hydrateGyms(save, rng);
  hydrateHollywood(save, rng);
  hydrateCombat(save, rng);
  hydrateHappenings(save, rng);
  ensureCircuitHistory(save, { applyRecords: true, announce: false });
  ensureLegacy(save);
  save.news.unshift(...morningStories(save, rng));
  seedLifeBackfill(save, rng);
  openSheets(save);
  ensureProduct(save);
  ensureStories(save);
  dressRingNames(save.wrestlers);
  save.news = save.news.slice(0, 60);
  return save;
}

export function emptySave(): GameSave {
  return {
    version: SAVE_VERSION,
    mode: "booker",
    seed: 0,
    week: 1,
    year: 2026,
    month: 1,
    day: 1,
    dayPhase: "am",
    runCursor: 0,
    money: 0,
    playerId: "",
    playerName: "",
    role: "owner",
    companyId: "frontier",
    ownerHappiness: 50,
    showBudget: 0,
    phase: "school",
    schoolProgress: 0,
    schoolGraduated: false,
    wrestlers: {},
    staff: {},
    promotions: {},
    titles: {},
    news: [],
    offers: [],
    report: null,
    pendingContract: null,
    match: null,
    screen: "title",
    restStreak: 0,
    spot: "gym-floor",
    mapId: "academy",
    worldX: 0,
    worldY: 0,
    facing: 0,
    lastAct: null,
    introSeen: true,
    relations: {},
    venues: {},
    broadcasters: {},
    deals: {},
    tvShows: {},
    shows: [],
    goals: [],
    memos: [],
    showReport: null,
    editingShowId: null,
    fired: false,
    negotiation: null,
    theme: "night",
    pitches: [],
    raids: [],
    feuds: [],
    deskPitches: [],
    promoRelations: {},
    jointTalks: [],
    pleSlots: {},
    yearBook: emptyYearBook(2026),
    awards: [],
    bonds: [],
    lifeLog: [],
    talkWindows: [],
    halt: null,
    tagTeams: [],
    stables: [],
    titleInvites: [],
    gyms: {},
    pipelines: [],
    nextProspect: 1,
    studios: {},
    mediaProjects: {},
    mediaCredits: [],
    combatOrgs: {},
    combatBouts: [],
    deskEvents: [],
    star: null,
  };
}

export function createNewGame(): GameSave {
  return emptySave();
}
