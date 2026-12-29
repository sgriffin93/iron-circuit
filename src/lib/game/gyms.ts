import { stampContract } from "./contracts";
import { pushMail } from "./mail";
import { trainRate, seedPersonality } from "./personality";
import { dressRingNames } from "./ring-names";
import { arrivalCopy, makeProspect } from "./talent";
import { chance, clamp, irand, pick, uid } from "./rng";
import type {
  GameSave,
  GymKind,
  PipelineKind,
  Promotion,
  PromotionSize,
  TrainingGym,
  TalentPipeline,
  Wrestler,
} from "./types";

export const GYM_KIND_LABEL: Record<GymKind, string> = {
  catch: "Catch",
  lucha: "Lucha",
  "strong-style": "Strong style",
  entertainment: "Performance",
  indie: "Independent",
  amateur: "Amateur",
};

export const PIPE_LABEL: Record<PipelineKind, string> = {
  exclusive: "Exclusive",
  "first-look": "First look",
};

const CITY_FOR: Record<string, string> = {
  Midwest: "Chicago, IL",
  West: "Los Angeles, CA",
  Northeast: "Pittsburgh, PA",
  Atlantic: "Boston, MA",
  Southwest: "Albuquerque, NM",
  National: "Memphis, TN",
  Worldwide: "Hollywood, CA",
};

const SEEDS: TrainingGym[] = [
  {
    id: "iva-catch",
    name: "Iron Valley Catch Club",
    city: "Toledo, OH",
    region: "Midwest",
    kind: "catch",
    ownerName: "Harlan Crowe",
    quality: 58,
    capacity: 8,
    studentIds: [],
    ownedBy: "iva",
    monthlyCost: 900,
    prestige: 36,
    notes: "Small school. Morning drills.",
  },
  {
    id: "saloon-floor",
    name: "The Saloon School",
    city: "Long Beach, CA",
    region: "West",
    kind: "indie",
    ownerName: "Bart Cole",
    quality: 42,
    capacity: 6,
    studentIds: [],
    ownedBy: "saloon",
    monthlyCost: 700,
    prestige: 28,
    notes: "Bar with a ring. Workers who can go twenty minutes get a tape sent up.",
  },
  {
    id: "hartland-catch",
    name: "Hartland Catch Club",
    city: "Des Moines, IA",
    region: "Midwest",
    kind: "catch",
    ownerName: "Coach Colter",
    quality: 50,
    capacity: 8,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 1100,
    prestige: 34,
    notes: "Fairground training. Early mornings.",
  },
  {
    id: "eastside-dojo",
    name: "Eastside Dojo",
    city: "Chicago, IL",
    region: "National",
    kind: "strong-style",
    ownerName: "Tomokazu Abe",
    quality: 66,
    capacity: 10,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 2400,
    prestige: 52,
    notes: "Strong style. National offices already scout it.",
  },
  {
    id: "oaxaca-camp",
    name: "Campamento del Sol",
    city: "Albuquerque, NM",
    region: "Southwest",
    kind: "lucha",
    ownerName: "Coach Herrera",
    quality: 60,
    capacity: 8,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 1600,
    prestige: 48,
    notes: "Lucha style. Masks stay on unless the office says otherwise.",
  },
  {
    id: "memphis-tv",
    name: "Memphis Television School",
    city: "Memphis, TN",
    region: "National",
    kind: "entertainment",
    ownerName: "Maxine Orr",
    quality: 62,
    capacity: 10,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 2800,
    prestige: 50,
    notes: "Camera-ready. Looks matter as much as the wrestling. All-American already scouts it.",
  },
  {
    id: "boston-amateur",
    name: "Boston Amateur Club",
    city: "Boston, MA",
    region: "Atlantic",
    kind: "amateur",
    ownerName: "Owen Briggs",
    quality: 54,
    capacity: 8,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 1400,
    prestige: 40,
    notes: "Catch in the morning. The Crown still scouts it.",
  },
  {
    id: "hollywood-lab",
    name: "Hollywood Performance Lab",
    city: "Hollywood, CA",
    region: "West",
    kind: "entertainment",
    ownerName: "Chip Rourke",
    quality: 72,
    capacity: 12,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 6400,
    prestige: 64,
    notes: "Performance school for the main national office. Focus on stars and crowd heat.",
  },
  {
    id: "forge-gym",
    name: "Forge Wrestling Gym",
    city: "Pittsburgh, PA",
    region: "Northeast",
    kind: "indie",
    ownerName: "Irma Gant",
    quality: 44,
    capacity: 6,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 900,
    prestige: 30,
    notes: "Warehouse mornings. Stiff on purpose.",
  },
  {
    id: "pacific-spot",
    name: "Pacific High Spot Gym",
    city: "Portland, OR",
    region: "West",
    kind: "indie",
    ownerName: "Coach Rafa Solano",
    quality: 56,
    capacity: 8,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 1800,
    prestige: 44,
    notes: "Times high spots. West-coast dives. No TV camera.",
  },
  {
    id: "dallas-shoot",
    name: "Dallas Shoot Club",
    city: "Dallas, TX",
    region: "Southwest",
    kind: "strong-style",
    ownerName: "Coach Wade Harlan",
    quality: 52,
    capacity: 8,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 1500,
    prestige: 38,
    notes: "Texas. Stiff on purpose. Independents already scout it.",
  },
  {
    id: "brooklyn-catch",
    name: "Brooklyn Catch Room",
    city: "Brooklyn, NY",
    region: "Atlantic",
    kind: "catch",
    ownerName: "Irma Pell",
    quality: 58,
    capacity: 8,
    studentIds: [],
    ownedBy: null,
    monthlyCost: 2200,
    prestige: 46,
    notes: "Small room. Holds first. National offices scout it.",
  },
];

const PIPE_SEEDS: Omit<TalentPipeline, "id" | "startedWeek">[] = [
  { promotionId: "wwa", gymId: "hollywood-lab", kind: "exclusive", stipendMonthly: 18000, notes: "Exclusive. Graduates go to the company or they wait." },
  { promotionId: "wwa", gymId: "eastside-dojo", kind: "first-look", stipendMonthly: 4800, notes: "First look on strong-style trainees." },
  { promotionId: "aaw", gymId: "memphis-tv", kind: "exclusive", stipendMonthly: 7200, notes: "Camera-ready. The office wants finished workers." },
  { promotionId: "nexus", gymId: "eastside-dojo", kind: "first-look", stipendMonthly: 3600, notes: "Workrate trainees. Claire still approves signings." },
  { promotionId: "jsw", gymId: "pacific-spot", kind: "first-look", stipendMonthly: 4200, notes: "Tex wants another source. High spots still have to work." },
  { promotionId: "hwa", gymId: "hartland-catch", kind: "first-look", stipendMonthly: 900, notes: "Territory trainees. Already known on the fair circuit." },
];

export const GYM_CITIES = [
  "Toledo, OH",
  "Chicago, IL",
  "Pittsburgh, PA",
  "Des Moines, IA",
  "Portland, OR",
  "Albuquerque, NM",
  "Memphis, TN",
  "Boston, MA",
  "Long Beach, CA",
  "Nashville, TN",
  "Tulsa, OK",
  "Fresno, CA",
  "Dallas, TX",
  "Brooklyn, NY",
];

export function gymsOf(s: GameSave): TrainingGym[] {
  return Object.values(s.gyms ?? {});
}

export function ownedGyms(s: GameSave, promoId = s.companyId) {
  return gymsOf(s).filter((g) => g.ownedBy === promoId);
}

export function pipelinesOf(s: GameSave, promoId = s.companyId) {
  return (s.pipelines ?? []).filter((p) => p.promotionId === promoId);
}

export function pipelineOnGym(s: GameSave, gymId: string) {
  return (s.pipelines ?? []).filter((p) => p.gymId === gymId);
}

export function exclusiveOn(s: GameSave, gymId: string) {
  return (s.pipelines ?? []).find((p) => p.gymId === gymId && p.kind === "exclusive") ?? null;
}

export function studentsOf(s: GameSave, gym: TrainingGym) {
  return gym.studentIds.map((id) => s.wrestlers[id]).filter((w): w is Wrestler => Boolean(w));
}

export function canPipelineSize(size: PromotionSize) {
  return size === "national" || size === "global";
}

export function foundCost(size: PromotionSize) {
  if (size === "global" || size === "national") {
    return { cash: 240000, monthly: 9800, quality: 70, capacity: 14, prestige: 62 };
  }
  if (size === "regional") {
    return { cash: 82000, monthly: 3600, quality: 54, capacity: 9, prestige: 44 };
  }
  return { cash: 22000, monthly: 1100, quality: 36, capacity: 6, prestige: 22 };
}

export function stipendFor(gym: TrainingGym, kind: PipelineKind) {
  const base = Math.max(600, gym.monthlyCost);
  return kind === "exclusive" ? Math.round(base * 1.15) : Math.round(base * 0.45);
}

export function canFoundGym(s: GameSave) {
  const promo = s.promotions[s.companyId];
  if (!promo || s.role !== "owner") return false;
  if (ownedGyms(s).length >= 2) return false;
  return promo.money >= foundCost(promo.size).cash;
}

export function canPartnerGym(s: GameSave, gymId: string, kind: PipelineKind) {
  const promo = s.promotions[s.companyId];
  const gym = s.gyms?.[gymId];
  if (!promo || !gym || s.role !== "owner") return false;
  if (pipelinesOf(s).some((p) => p.gymId === gymId)) return false;
  const taken = exclusiveOn(s, gymId);
  if (taken && taken.promotionId !== promo.id) return false;
  if (kind === "exclusive" && pipelineOnGym(s, gymId).length) return false;
  return promo.money >= stipendFor(gym, kind);
}

export function hydrateGyms(s: GameSave, rng: () => number) {
  if (!s.gyms) s.gyms = {};
  if (!Array.isArray(s.pipelines)) s.pipelines = [];
  if (!s.nextProspect) s.nextProspect = 1;
  for (const row of SEEDS) {
    if (s.gyms[row.id]) continue;
    s.gyms[row.id] = { ...row, studentIds: [...row.studentIds] };
  }
  const have = new Set(s.pipelines.map((p) => `${p.promotionId}::${p.gymId}`));
  for (const row of PIPE_SEEDS) {
    if (!s.promotions[row.promotionId] || !s.gyms[row.gymId]) continue;
    if (have.has(`${row.promotionId}::${row.gymId}`)) continue;
    s.pipelines.push({
      id: uid("pipe", rng),
      startedWeek: s.week || 1,
      ...row,
    });
    have.add(`${row.promotionId}::${row.gymId}`);
  }
  for (const g of Object.values(s.gyms)) {
    g.studentIds = (g.studentIds ?? []).filter((id) => s.wrestlers[id]);
    fillGym(s, g, rng, true);
  }
}

function fillGym(s: GameSave, gym: TrainingGym, rng: () => number, opening: boolean) {
  const need = opening ? Math.min(gym.capacity, 2 + irand(rng, 0, 2)) : gym.capacity;
  while (gym.studentIds.length < need) {
    const w = makeProspect(s, rng, { gymId: gym.id, band: chance(rng, 0.55) ? "kid" : "young", kind: gym.kind });
    if (!w) break;
    s.wrestlers[w.id] = w;
    gym.studentIds.push(w.id);
    seedPersonality(w, rng);
  }
  dressRingNames(s.wrestlers);
}

export function foundGym(
  s: GameSave,
  rng: () => number,
  draft: { name: string; kind: GymKind; city: string; region: string },
) {
  const promo = s.promotions[s.companyId];
  if (!promo || s.role !== "owner") return false;
  if (ownedGyms(s).length >= 2) return false;
  const cost = foundCost(promo.size);
  if (promo.money < cost.cash) return false;
  promo.money -= cost.cash;
  s.money = promo.money;
  const name = draft.name.trim() || `${draft.city.split(",")[0]} ${GYM_KIND_LABEL[draft.kind]} Gym`;
  const gym: TrainingGym = {
    id: uid("gym", rng),
    name,
    city: draft.city,
    region: draft.region,
    kind: draft.kind,
    ownerName: promo.ownerName,
    quality: cost.quality,
    capacity: cost.capacity,
    studentIds: [],
    ownedBy: promo.id,
    monthlyCost: cost.monthly,
    prestige: cost.prestige,
    notes: `Built by ${promo.shortName}. ${GYM_KIND_LABEL[draft.kind]} training.`,
    foundedWeek: s.week,
  };
  if (!s.gyms) s.gyms = {};
  s.gyms[gym.id] = gym;
  fillGym(s, gym, rng, true);
  s.news.unshift({
    id: uid("gym", rng),
    week: s.week,
    year: s.year,
    headline: `${promo.shortName} opens ${gym.name}`,
    body: `${gym.city}. ${gym.notes} ${gym.studentIds.length} trainees already in.`,
    kind: "business",
    source: "Talent Relations",
    desk: "business",
  });
  pushMail(s, rng, {
    from: "Talent Relations",
    title: `${gym.name} is open`,
    preview: `${gym.studentIds.length} students in training.`,
    body: `${gym.name} is open in ${gym.city}. ${GYM_KIND_LABEL[gym.kind]}. ${gym.studentIds.length} trainees. Monthly cost ${cost.monthly.toLocaleString("en-US")}. Graduates go to the market, or to your pipeline if you have one.`,
    tone: "good",
    kind: "office",
  });
  return true;
}

export function partnerGym(s: GameSave, rng: () => number, gymId: string, kind: PipelineKind) {
  const promo = s.promotions[s.companyId];
  const gym = s.gyms[gymId];
  if (!promo || !gym) return false;
  if (s.role !== "owner") return false;
  if (pipelinesOf(s).some((p) => p.gymId === gymId)) return false;
  const taken = exclusiveOn(s, gymId);
  if (taken && taken.promotionId !== promo.id) return false;
  if (kind === "exclusive" && pipelineOnGym(s, gymId).length) return false;
  const stipend = stipendFor(gym, kind);
  if (promo.money < stipend) return false;
  promo.money -= stipend;
  s.money = promo.money;
  if (!s.pipelines) s.pipelines = [];
  s.pipelines.push({
    id: uid("pipe", rng),
    promotionId: promo.id,
    gymId,
    kind,
    stipendMonthly: stipend,
    startedWeek: s.week,
    notes:
      kind === "exclusive"
        ? `${promo.shortName} has exclusive rights. Graduates come here or they wait.`
        : `${promo.shortName} gets first look. The gym can still talk to other offices.`,
  });
  s.news.unshift({
    id: uid("pipe", rng),
    week: s.week,
    year: s.year,
    headline:
      kind === "exclusive"
        ? `${promo.shortName} locks up ${gym.name}`
        : `${promo.shortName} takes first look at ${gym.name}`,
    body:
      kind === "exclusive"
        ? `The gym sends trainees to ${promo.shortName}.`
        : `${promo.shortName} gets first look when somebody graduates ${gym.name}.`,
    kind: "business",
    source: "The Circuit",
    desk: "business",
  });
  pushMail(s, rng, {
    from: gym.ownerName,
    title: kind === "exclusive" ? `You're in at ${gym.name}` : `First look: ${gym.name}`,
    preview: `${GYM_KIND_LABEL[gym.kind]} · ${stipend.toLocaleString("en-US")}/mo`,
    body:
      kind === "exclusive"
        ? `${gym.name} is exclusive to ${promo.shortName}. Graduates come here only. Stipend ${stipend.toLocaleString("en-US")} a month.`
        : `${gym.name} offers ${promo.shortName} first. If you pass, another company can sign them. Stipend ${stipend.toLocaleString("en-US")} a month.`,
    tone: "good",
    kind: "office",
  });
  return true;
}

export function dropPipeline(s: GameSave, rng: () => number, id: string) {
  const pipe = (s.pipelines ?? []).find((p) => p.id === id);
  if (!pipe || pipe.promotionId !== s.companyId) return false;
  if (s.role !== "owner") return false;
  s.pipelines = s.pipelines.filter((p) => p.id !== id);
  const gym = s.gyms[pipe.gymId];
  pushMail(s, rng, {
    from: gym?.ownerName ?? "The gym",
    title: `Pipeline dropped: ${gym?.name ?? "a gym"}`,
    preview: "They can talk to other companies.",
    body: `${gym?.name ?? "The gym"} is off the ${s.promotions[s.companyId]?.shortName} list. Graduates can sign elsewhere.`,
    tone: "neutral",
    kind: "office",
  });
  return true;
}

function graduate(s: GameSave, rng: () => number, gym: TrainingGym, w: Wrestler) {
  gym.studentIds = gym.studentIds.filter((id) => id !== w.id);
  w.prospect = false;
  w.gymId = null;
  w.gymWeeks = 0;
  w.sourceGymId = gym.id;
  w.gimmick = w.gimmick === "Green. Learning the holds." ? "Just out of the gym." : w.gimmick;
  w.popularity = clamp(w.popularity + irand(rng, 1, 4), 2, 36);
  const pipes = pipelineOnGym(s, gym.id);
  const exclusive = pipes.find((p) => p.kind === "exclusive");
  const looks = exclusive ? [exclusive] : pipes.filter((p) => p.kind === "first-look");
  s.news.unshift({
    id: uid("grad", rng),
    week: s.week,
    year: s.year,
    headline: `${w.ringName} out of ${gym.name}`,
    body: arrivalCopy(w, gym.name),
    kind: "rumor",
    source: gym.name,
    desk: "rumor",
  });
  for (const pipe of looks) {
    const promo = s.promotions[pipe.promotionId];
    if (!promo) continue;
    if (pipe.promotionId === s.companyId) {
      pushMail(s, rng, {
        from: gym.ownerName,
        title: `${w.ringName} graduated ${gym.name}`,
        preview: `${w.age}. ${w.background}. First look is yours.`,
        body: `${w.ringName} is out of ${gym.name}. ${w.age}, ${w.hometown}. ${w.background}. ${
          pipe.kind === "exclusive" ? "The gym sends them to you. Sign them or they stay unsigned." : "First look. If you pass, another company can sign them."
        }`,
        tone: "good",
        kind: "offer",
        wrestlerId: w.id,
      });
    } else if (canPipelineSize(promo.size) && chance(rng, pipe.kind === "exclusive" ? 0.72 : 0.38)) {
      cpuSign(s, rng, promo, w, gym);
    }
  }
}

function cpuSign(s: GameSave, rng: () => number, promo: Promotion, w: Wrestler, gym: TrainingGym) {
  if (w.contract.promotionId) return;
  const farm = Object.values(s.promotions).find((p) => p.parentId === promo.id);
  const home = farm ?? promo;
  const written = Boolean(farm) || home.size === "school";
  w.contract = stampContract({
    promotionId: home.id,
    kind: written ? "written" : "exclusive-handshake",
    appearanceFee: written ? 0 : 40 + w.popularity * 2,
    monthlySalary: written ? Math.max(120, 80 + w.popularity * 18) : 0,
    merchCut: 6,
    perks: [],
    monthsRemaining: written ? 6 : 0,
    startWeek: s.week,
  });
  if (!home.rosterIds.includes(w.id)) home.rosterIds.push(w.id);
  s.news.unshift({
    id: uid("csign", rng),
    week: s.week,
    year: s.year,
    headline: `${promo.shortName} signs ${w.ringName} out of ${gym.name}`,
    body: `${w.ringName} signed with ${home.shortName} out of the pipeline.`,
    kind: "signing",
    source: "Talent Relations",
    desk: "business",
  });
}

function trainStudent(w: Wrestler, gym: TrainingGym, rng: () => number) {
  const rate = trainRate(w) * (0.7 + gym.quality / 200);
  const bump = (k: keyof Wrestler["stats"]) => {
    if (chance(rng, 0.35 * rate)) w.stats[k] = clamp(w.stats[k] + 1, 8, 88);
  };
  if (gym.kind === "catch" || gym.kind === "amateur") {
    bump("technical");
    bump("psychology");
  } else if (gym.kind === "lucha") {
    bump("aerial");
    bump("charisma");
  } else if (gym.kind === "strong-style") {
    bump("power");
    bump("toughness");
  } else if (gym.kind === "entertainment") {
    bump("charisma");
    bump("psychology");
  } else {
    bump("stamina");
    bump("power");
  }
}

export function tickGyms(s: GameSave, rng: () => number) {
  if (!s.gyms) s.gyms = {};
  if (!Array.isArray(s.pipelines)) s.pipelines = [];
  const weekly = s.day % 7 === 1;
  if (!weekly) return;
  for (const gym of Object.values(s.gyms)) {
    gym.studentIds = gym.studentIds.filter((id) => s.wrestlers[id]);
    for (const id of [...gym.studentIds]) {
      const w = s.wrestlers[id];
      if (!w) continue;
      w.gymWeeks = (w.gymWeeks ?? 0) + 1;
      trainStudent(w, gym, rng);
      const due = 8 + Math.round((100 - gym.quality) / 12) + (w.age < 19 ? 2 : 0);
      if ((w.gymWeeks ?? 0) >= due && chance(rng, 0.55)) graduate(s, rng, gym, w);
    }
    if (gym.studentIds.length < gym.capacity && chance(rng, 0.4)) {
      const w = makeProspect(s, rng, { gymId: gym.id, band: chance(rng, 0.6) ? "kid" : "young", kind: gym.kind });
      if (w) {
        s.wrestlers[w.id] = w;
        gym.studentIds.push(w.id);
        dressRingNames(s.wrestlers);
      }
    }
  }
  cpuFoundGyms(s, rng);
  cpuPipelines(s, rng);
}

function cpuFoundGyms(s: GameSave, rng: () => number) {
  for (const promo of Object.values(s.promotions)) {
    if (promo.id === s.companyId) continue;
    if (!canPipelineSize(promo.size)) continue;
    if (ownedGyms(s, promo.id).length >= 1) continue;
    if (!chance(rng, 0.035)) continue;
    const cost = foundCost(promo.size);
    if (promo.money < cost.cash + cost.monthly * 3) continue;
    promo.money -= cost.cash;
    const kind = pick(rng, ["catch", "strong-style", "entertainment", "indie"] as GymKind[]);
    const gym: TrainingGym = {
      id: uid("gym", rng),
      name: `${promo.shortName} Performance Center`,
      city: CITY_FOR[promo.region] ?? promo.region,
      region: promo.region,
      kind,
      ownerName: promo.ownerName,
      quality: cost.quality,
      capacity: cost.capacity,
      studentIds: [],
      ownedBy: promo.id,
      monthlyCost: cost.monthly,
      prestige: cost.prestige,
      notes: `${promo.shortName} built a school. Trainees come through here.`,
      foundedWeek: s.week,
    };
    s.gyms[gym.id] = gym;
    fillGym(s, gym, rng, true);
    s.news.unshift({
      id: uid("cgym", rng),
      week: s.week,
      year: s.year,
      headline: `${promo.shortName} opens a performance center`,
      body: `${gym.name} in ${gym.city}. National offices are already scouting it.`,
      kind: "business",
      source: "The Circuit",
      desk: "business",
    });
  }
}

function cpuPipelines(s: GameSave, rng: () => number) {
  for (const promo of Object.values(s.promotions)) {
    if (promo.id === s.companyId) continue;
    if (!canPipelineSize(promo.size)) continue;
    const have = pipelinesOf(s, promo.id);
    if (have.length >= 2) continue;
    if (!chance(rng, 0.08)) continue;
    const open = gymsOf(s).filter((g) => {
      if (g.ownedBy && g.ownedBy !== promo.id) return false;
      if (have.some((p) => p.gymId === g.id)) return false;
      const ex = exclusiveOn(s, g.id);
      if (ex && ex.promotionId !== promo.id) return false;
      return true;
    });
    if (!open.length) continue;
    const gym = pick(rng, open);
    const kind: PipelineKind = have.length === 0 && chance(rng, 0.4) ? "exclusive" : "first-look";
    if (kind === "exclusive" && pipelineOnGym(s, gym.id).length) continue;
    const stipend = stipendFor(gym, kind);
    if (promo.money < stipend * 3) continue;
    promo.money -= stipend;
    s.pipelines.push({
      id: uid("pipe", rng),
      promotionId: promo.id,
      gymId: gym.id,
      kind,
      stipendMonthly: stipend,
      startedWeek: s.week,
      notes: `${promo.shortName} on ${gym.name}.`,
    });
    s.news.unshift({
      id: uid("cpup", rng),
      week: s.week,
      year: s.year,
      headline: `${promo.shortName} ${kind === "exclusive" ? "locks" : "takes first look at"} ${gym.name}`,
      body: `The gym sends trainees to ${promo.shortName}.`,
      kind: "business",
      source: "The Circuit",
      desk: "business",
    });
  }
}

export function tickGymCosts(s: GameSave, rng: () => number) {
  for (const gym of gymsOf(s)) {
    if (!gym.ownedBy || !gym.monthlyCost) continue;
    const owner = s.promotions[gym.ownedBy];
    if (!owner) continue;
    if (owner.money >= gym.monthlyCost) {
      owner.money -= gym.monthlyCost;
      if (s.role === "owner" && s.companyId === owner.id) s.money = owner.money;
    } else if (gym.ownedBy === s.companyId) {
      pushMail(s, rng, {
        from: gym.ownerName,
        title: `${gym.name} missed rent`,
        preview: "The gym missed rent.",
        body: `${gym.name} missed the monthly payment. Trainees are still there.`,
        tone: "bad",
        kind: "office",
      });
    }
  }
  for (const pipe of s.pipelines ?? []) {
    const promo = s.promotions[pipe.promotionId];
    if (!promo || !pipe.stipendMonthly) continue;
    if (promo.money >= pipe.stipendMonthly) {
      promo.money -= pipe.stipendMonthly;
      if (s.role === "owner" && s.companyId === promo.id) s.money = promo.money;
    } else if (pipe.promotionId === s.companyId) {
      pushMail(s, rng, {
        from: s.gyms[pipe.gymId]?.ownerName ?? "The gym",
        title: "Stipend missed",
        preview: `${s.gyms[pipe.gymId]?.name ?? "A gym"} didn't get paid.`,
        body: `The pipeline stipend on ${s.gyms[pipe.gymId]?.name ?? "the gym"} was missed. They can talk to other companies if it happens again.`,
        tone: "bad",
        kind: "office",
      });
    }
  }
}
