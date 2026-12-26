import { hasTrait } from "./personality";
import { pushMail } from "./mail";
import { chance, clamp, irand, pick, uid } from "./rng";
import {
  NEWS_CAP,
  type GameSave,
  type MediaCredit,
  type MediaCreditStatus,
  type MediaPhase,
  type MediaProject,
  type MediaRole,
  type OwnerStyle,
  type ProjectKind,
  type Promotion,
  type Studio,
  type StudioKind,
  type Wrestler,
} from "./types";

export const STUDIO_KIND_LABEL: Record<StudioKind, string> = {
  tentpole: "Tentpole",
  prestige: "Prestige",
  indie: "Independent",
  network: "Network",
  streamer: "Streaming",
  "late-night": "Late night",
};

export const PROJECT_KIND_LABEL: Record<ProjectKind, string> = {
  feature: "Feature",
  sequel: "Sequel",
  series: "Series",
  guest: "Guest run",
  talk: "Talk show",
  special: "Special",
  commercial: "Spot",
};

export const ROLE_LABEL: Record<MediaRole, string> = {
  lead: "Lead",
  "co-lead": "Co-lead",
  supporting: "Supporting",
  cameo: "Cameo",
  "guest-arc": "Guest arc",
  recurring: "Recurring",
  "series-regular": "Series regular",
  host: "Host",
};

export const PHASE_LABEL: Record<MediaPhase, string> = {
  slate: "On the slate",
  casting: "Casting",
  offer: "Offer out",
  pre: "Pre-production",
  filming: "Filming",
  hiatus: "Hiatus",
  post: "In the can",
  released: "Out",
  airing: "On the air",
  wrapped: "Wrapped",
};

const ROLE_WEIGHT: Record<MediaRole, number> = {
  lead: 1,
  "co-lead": 0.8,
  supporting: 0.45,
  cameo: 0.18,
  "guest-arc": 0.28,
  recurring: 0.4,
  "series-regular": 0.55,
  host: 0.3,
};

export const STUDIOS: Studio[] = [
  {
    id: "aegis",
    name: "Aegis Pictures",
    shortName: "Aegis",
    kind: "tentpole",
    city: "Hollywood, CA",
    prestige: 92,
    universeId: "aegis-cycle",
    notes: "Shared-universe action studio.",
  },
  {
    id: "mythos",
    name: "Mythos Century",
    shortName: "Mythos",
    kind: "tentpole",
    city: "Burbank, CA",
    prestige: 90,
    universeId: "the-century",
    notes: "Shared-universe fantasy studio.",
  },
  {
    id: "harbor-wren",
    name: "Harbor & Wren",
    shortName: "H&W",
    kind: "prestige",
    city: "New York, NY",
    prestige: 78,
    notes: "Prestige studio. Small films.",
  },
  {
    id: "goldline",
    name: "Goldline",
    shortName: "Goldline",
    kind: "tentpole",
    city: "Culver City, CA",
    prestige: 74,
    notes: "Action studio.",
  },
  {
    id: "pacific-reels",
    name: "Pacific Reels",
    shortName: "Pacific",
    kind: "indie",
    city: "Santa Monica, CA",
    prestige: 58,
    notes: "Mid-budget independent studio.",
  },
  {
    id: "crownvale",
    name: "Crownvale",
    shortName: "Crownvale",
    kind: "prestige",
    city: "London",
    prestige: 70,
    notes: "Limited series.",
  },
  {
    id: "nightwire",
    name: "Nightwire",
    shortName: "Nightwire",
    kind: "streamer",
    city: "Los Angeles, CA",
    prestige: 66,
    notes: "Streaming. Releases a full season at once.",
  },
  {
    id: "kestrel",
    name: "Kestrel Broadcast",
    shortName: "Kestrel",
    kind: "network",
    city: "New York, NY",
    prestige: 54,
    notes: "Network procedurals.",
  },
  {
    id: "velvet-hour",
    name: "Velvet Hour",
    shortName: "Velvet",
    kind: "late-night",
    city: "Los Angeles, CA",
    prestige: 48,
    notes: "Late-night talk.",
  },
  {
    id: "ashcan",
    name: "Ashcan Independent",
    shortName: "Ashcan",
    kind: "indie",
    city: "Austin, TX",
    prestige: 36,
    notes: "Independent wrestling films.",
  },
];

type ProjectSeed = Omit<MediaProject, "filmingDaysLeft" | "preDaysLeft" | "postDaysLeft" | "plugDaysLeft"> &
  Partial<Pick<MediaProject, "filmingDaysLeft" | "preDaysLeft" | "postDaysLeft" | "plugDaysLeft">>;

const PROJECT_SEEDS: ProjectSeed[] = [
  {
    id: "iron-saint",
    studioId: "aegis",
    universeId: "aegis-cycle",
    kind: "feature",
    title: "Iron Saint",
    logline: "Superhero.",
    posterId: "iron-saint",
    phase: "released",
    prestige: 86,
    rating: 78,
    box: 412,
    reviews: "It hit.",
    sequelEligible: true,
    plugDaysLeft: 24,
    notes: "Released. A sequel is planned.",
  },
  {
    id: "iron-saint-2",
    studioId: "aegis",
    universeId: "aegis-cycle",
    parentId: "iron-saint",
    kind: "sequel",
    title: "Iron Saint: Vespers",
    logline: "Superhero sequel.",
    posterId: "iron-saint",
    phase: "slate",
    prestige: 88,
    notes: "Sequel. They want the same lead back.",
  },
  {
    id: "nightwarden",
    studioId: "aegis",
    universeId: "aegis-cycle",
    kind: "feature",
    title: "Nightwarden",
    logline: "Street-level action.",
    posterId: "nightwarden",
    phase: "filming",
    prestige: 80,
    filmingDaysLeft: 22,
    notes: "Filming at night.",
  },
  {
    id: "the-veil",
    studioId: "aegis",
    universeId: "aegis-cycle",
    kind: "feature",
    title: "The Veil",
    logline: "Science fiction.",
    posterId: "the-veil",
    phase: "pre",
    prestige: 84,
    preDaysLeft: 18,
    notes: "Casting is not locked.",
  },
  {
    id: "aegis-assembly",
    studioId: "aegis",
    universeId: "aegis-cycle",
    kind: "feature",
    title: "Aegis: Assembly",
    logline: "Crossover.",
    posterId: "aegis-assembly",
    phase: "slate",
    prestige: 94,
    notes: "Crossover. Waits until two Cycle films hit.",
  },
  {
    id: "sovereign",
    studioId: "mythos",
    universeId: "the-century",
    kind: "feature",
    title: "Sovereign",
    logline: "Fantasy.",
    posterId: "sovereign",
    phase: "released",
    prestige: 88,
    rating: 81,
    box: 388,
    reviews: "It hit.",
    sequelEligible: true,
    plugDaysLeft: 8,
    notes: "Released last winter. Pale Lantern follows it.",
  },
  {
    id: "pale-lantern",
    studioId: "mythos",
    universeId: "the-century",
    parentId: "sovereign",
    kind: "sequel",
    title: "Pale Lantern",
    logline: "Drama.",
    posterId: "pale-lantern",
    phase: "casting",
    prestige: 82,
    notes: "Casting. They want a still performance.",
  },
  {
    id: "century-eclipse",
    studioId: "mythos",
    universeId: "the-century",
    kind: "feature",
    title: "The Century: Eclipse",
    logline: "Team fantasy.",
    posterId: "century-eclipse",
    phase: "slate",
    prestige: 91,
    notes: "Waits until the Sovereign sequels land.",
  },
  {
    id: "last-call",
    studioId: "harbor-wren",
    kind: "feature",
    title: "Last Call in Toledo",
    logline: "Drama.",
    posterId: "last-call",
    phase: "post",
    prestige: 64,
    postDaysLeft: 16,
    notes: "Small prestige film.",
  },
  {
    id: "gridlock",
    studioId: "goldline",
    kind: "feature",
    title: "Gridlock",
    logline: "Action.",
    posterId: "gridlock",
    phase: "filming",
    prestige: 62,
    filmingDaysLeft: 31,
    notes: "Action film. The lead is cast.",
  },
  {
    id: "open-mat",
    studioId: "ashcan",
    kind: "feature",
    title: "Open Mat",
    logline: "Wrestling drama.",
    posterId: "open-mat",
    phase: "casting",
    prestige: 38,
    notes: "They want a wrestler who can work a long match.",
  },
  {
    id: "harbor-house",
    studioId: "nightwire",
    kind: "series",
    title: "Harbor House",
    logline: "Family drama.",
    posterId: "harbor-house",
    phase: "airing",
    prestige: 72,
    season: 2,
    episode: 4,
    episodesPlanned: 8,
    episodesDone: 3,
    filmingDaysLeft: 3,
    notes: "Recurring parts stay.",
  },
  {
    id: "city-beat",
    studioId: "kestrel",
    kind: "series",
    title: "City Beat",
    logline: "Police procedural.",
    posterId: "city-beat",
    phase: "airing",
    prestige: 50,
    season: 6,
    episode: 11,
    episodesPlanned: 22,
    episodesDone: 10,
    filmingDaysLeft: 3,
    hiatusDaysLeft: 4,
    notes: "Guest villains. They want a wrestler who can take a punch.",
  },
  {
    id: "blood-chrome",
    studioId: "pacific-reels",
    kind: "series",
    title: "Blood & Chrome",
    logline: "Action series.",
    posterId: "blood-chrome",
    phase: "hiatus",
    prestige: 56,
    season: 1,
    episode: 8,
    episodesPlanned: 8,
    episodesDone: 8,
    hiatusDaysLeft: 40,
    sequelEligible: true,
    notes: "Season one is done. Renewal is not decided.",
  },
  {
    id: "after-dark",
    studioId: "velvet-hour",
    kind: "talk",
    title: "After Dark with Vale",
    logline: "Talk show.",
    posterId: "after-dark",
    phase: "airing",
    prestige: 44,
    notes: "They book a wrestler who can talk.",
  },
];

interface CreditSeed {
  projectId: string;
  wrestlerId: string;
  role: MediaRole;
  billed: string;
  status: MediaCreditStatus;
  fee: number;
  stipend: number;
  performance?: number;
  popDelta?: number;
  notes: string;
}

const CREDIT_SEEDS: CreditSeed[] = [
  {
    projectId: "iron-saint",
    wrestlerId: "cole-brennan",
    role: "supporting",
    billed: "Halden Voss",
    status: "done",
    fee: 180000,
    stipend: 28000,
    performance: 74,
    popDelta: 5,
    notes: "Supporting role. The film hit. He came back more over.",
  },
  {
    projectId: "sovereign",
    wrestlerId: "yelena-volk",
    role: "supporting",
    billed: "The Warden",
    status: "done",
    fee: 92000,
    stipend: 14000,
    performance: 68,
    popDelta: 3,
    notes: "Supporting role. She went home.",
  },
  {
    projectId: "gridlock",
    wrestlerId: "rex-calder",
    role: "lead",
    billed: "Calder",
    status: "filming",
    fee: 240000,
    stipend: 36000,
    notes: "Lead. Filming until March.",
  },
  {
    projectId: "harbor-house",
    wrestlerId: "nova-finch",
    role: "recurring",
    billed: "Detective Finch",
    status: "filming",
    fee: 18000,
    stipend: 4200,
    notes: "Recurring as a former wrestler. Season two.",
  },
  {
    projectId: "nightwarden",
    wrestlerId: "kaito-mori",
    role: "cameo",
    billed: "The Runner",
    status: "filming",
    fee: 22000,
    stipend: 4800,
    notes: "Cameo. Two weeks of night shoots.",
  },
  {
    projectId: "after-dark",
    wrestlerId: "ocho-loco",
    role: "guest-arc",
    billed: "Ocho Loco",
    status: "offer",
    fee: 22000,
    stipend: 3800,
    notes: "One-night guest. The office has to approve it.",
  },
  {
    projectId: "pale-lantern",
    wrestlerId: "grant-hughes",
    role: "supporting",
    billed: "Cale Voss",
    status: "offer",
    fee: 110000,
    stipend: 16000,
    notes: "Supporting offer. They want a face that photographs.",
  },
  {
    projectId: "city-beat",
    wrestlerId: "james-jones",
    role: "guest-arc",
    billed: "The Collector",
    status: "filming",
    fee: 14000,
    stipend: 3200,
    notes: "Guest role. Three days in New York.",
  },
];

export function studioUrl(id: string) {
  return `/studios/${id}.jpg?v=1`;
}

export function posterUrl(id: string) {
  return `/posters/${id}.jpg?v=1`;
}

export function studiosOf(s: GameSave): Studio[] {
  return Object.values(s.studios ?? {}).sort((a, b) => b.prestige - a.prestige);
}

export function projectsOf(s: GameSave): MediaProject[] {
  return Object.values(s.mediaProjects ?? {});
}

export function creditsOf(s: GameSave, projectId?: string) {
  const rows = s.mediaCredits ?? [];
  return projectId ? rows.filter((c) => c.projectId === projectId) : rows;
}

export function creditsForWorker(s: GameSave, wrestlerId: string) {
  return (s.mediaCredits ?? []).filter((c) => c.wrestlerId === wrestlerId);
}

export function openOffersOf(s: GameSave, promoId = s.companyId) {
  return (s.mediaCredits ?? []).filter((c) => c.status === "offer" && c.promotionId === promoId);
}

export function filmingCredits(s: GameSave, promoId = s.companyId) {
  return (s.mediaCredits ?? []).filter(
    (c) => (c.status === "filming" || c.status === "approved") && c.promotionId === promoId,
  );
}

export function worldFilming(s: GameSave) {
  return (s.mediaCredits ?? []).filter((c) => c.status === "filming" || c.status === "approved");
}

export function isFilming(w: Wrestler) {
  return (w.mediaOutDays ?? 0) > 0;
}

export function mediaLine(w: Wrestler) {
  if (!isFilming(w)) return "";
  const days = w.mediaOutDays ?? 0;
  if (w.mediaCanWork) return `On a picture. Still bookable. ${days} day${days === 1 ? "" : "s"} on the call sheet.`;
  if (w.mediaCanAngle) return `On a picture. Angles only. Back in ${days} day${days === 1 ? "" : "s"}.`;
  return `On a picture. Out. Back in ${days} day${days === 1 ? "" : "s"}.`;
}

export function plugOptions(s: GameSave, workerIds: string[]) {
  const live = new Set(
    (s.mediaCredits ?? [])
      .filter((c) => workerIds.includes(c.wrestlerId) && (c.status === "done" || c.status === "filming" || c.status === "approved"))
      .map((c) => c.projectId),
  );
  return projectsOf(s).filter((p) => {
    if (!live.has(p.id) && p.phase !== "released" && p.phase !== "airing") return false;
    if (p.phase === "released" && (p.plugDaysLeft ?? 0) <= 0) return false;
    if (p.phase === "wrapped") return false;
    return live.has(p.id) || p.phase === "released" || p.phase === "airing";
  });
}

function actingOf(w: Wrestler) {
  let n = w.stats.charisma * 0.55 + w.stats.psychology * 0.28 + Math.min(8, w.popularity * 0.06);
  if (hasTrait(w, "camera-hog")) n += 8;
  if (hasTrait(w, "mouthpiece")) n += 6;
  if (hasTrait(w, "hard-worker")) n += 4;
  if (hasTrait(w, "quiet")) n -= 10;
  if (hasTrait(w, "old-school")) n -= 3;
  if (hasTrait(w, "party")) n -= 5;
  if (hasTrait(w, "prima-donna")) n += 2;
  return clamp(n, 10, 96);
}

function roleFee(w: Wrestler, role: MediaRole, prestige: number) {
  const pop = w.popularity;
  const base =
    role === "lead"
      ? 80000 + pop * 2800
      : role === "co-lead"
        ? 48000 + pop * 1800
        : role === "supporting"
          ? 18000 + pop * 900
          : role === "cameo"
            ? 6000 + pop * 280
            : role === "series-regular"
              ? 14000 + pop * 220
              : role === "recurring"
                ? 7000 + pop * 140
                : role === "guest-arc"
                  ? 4500 + pop * 90
                  : role === "host"
                    ? 8000 + pop * 80
                    : 2500 + pop * 40;
  return Math.round(base * (0.7 + prestige / 250));
}

function wantRole(w: Wrestler, role: MediaRole, rng: () => number) {
  if (hasTrait(w, "prima-donna") && (role === "cameo" || role === "guest-arc") && w.popularity >= 70) return false;
  if (hasTrait(w, "family-first") && (role === "lead" || role === "series-regular") && !chance(rng, 0.4)) return false;
  return true;
}

function popFloor(role: MediaRole, prestige: number) {
  const studio = prestige >= 80 ? 8 : prestige >= 60 ? 0 : -8;
  if (role === "lead") return 74 + studio;
  if (role === "co-lead") return 66 + studio;
  if (role === "supporting") return 58 + studio;
  if (role === "series-regular") return 56 + studio;
  if (role === "recurring") return 48 + studio;
  if (role === "cameo") return 50 + studio;
  if (role === "guest-arc") return 42 + studio;
  return 36;
}

function shootShape(role: MediaRole, kind: ProjectKind, rng: () => number) {
  if (kind === "talk" || role === "host") return { pre: irand(rng, 0, 1), film: 1, post: 0, canWork: true, canAngle: true };
  if (kind === "guest" || role === "guest-arc") return { pre: 2, film: irand(rng, 4, 8), post: 1, canWork: false, canAngle: true };
  if (role === "cameo") return { pre: irand(rng, 3, 7), film: irand(rng, 5, 12), post: 2, canWork: false, canAngle: true };
  if (role === "recurring") return { pre: 3, film: irand(rng, 3, 6), post: 0, canWork: false, canAngle: true };
  if (role === "series-regular") return { pre: 6, film: irand(rng, 10, 16), post: 0, canWork: false, canAngle: false };
  if (role === "supporting") return { pre: irand(rng, 7, 14), film: irand(rng, 16, 32), post: irand(rng, 8, 16), canWork: false, canAngle: false };
  return { pre: irand(rng, 10, 20), film: irand(rng, 36, 70), post: irand(rng, 12, 24), canWork: false, canAngle: false };
}

function billedName(w: Wrestler, role: MediaRole, project: MediaProject) {
  if (project.kind === "talk" || role === "host" || role === "cameo") return w.ringName;
  const bits = w.ringName.split(" ");
  const last = bits[bits.length - 1] ?? w.ringName;
  if (role === "lead") return last;
  return last;
}

function applyAbsence(s: GameSave, credit: MediaCredit, project: MediaProject, rng: () => number) {
  const w = s.wrestlers[credit.wrestlerId];
  if (!w) return;
  const shape = shootShape(credit.role, project.kind, rng);
  if (credit.status === "filming") {
    w.mediaOutDays = Math.max(1, project.filmingDaysLeft || shape.film);
    w.mediaCanWork = shape.canWork;
    w.mediaCanAngle = shape.canAngle || shape.canWork;
  } else if (credit.status === "approved" && project.phase === "pre") {
    w.mediaOutDays = 0;
    w.mediaCanWork = true;
    w.mediaCanAngle = true;
  } else {
    w.mediaOutDays = 0;
    w.mediaCanWork = true;
    w.mediaCanAngle = true;
  }
}

function clearAbsence(w: Wrestler) {
  w.mediaOutDays = 0;
  w.mediaCanWork = true;
  w.mediaCanAngle = true;
}

function syncAbsences(s: GameSave, rng: () => number) {
  const filming = new Set(
    (s.mediaCredits ?? []).filter((c) => c.status === "filming").map((c) => c.wrestlerId),
  );
  for (const w of Object.values(s.wrestlers ?? {})) {
    if (!filming.has(w.id) && (w.mediaOutDays ?? 0) > 0) clearAbsence(w);
  }
  for (const c of s.mediaCredits ?? []) {
    if (c.status !== "filming") continue;
    const p = s.mediaProjects[c.projectId];
    if (p) applyAbsence(s, c, p, rng);
  }
}

function cpuTakes(promo: Promotion, credit: MediaCredit, project: MediaProject) {
  const style: OwnerStyle = promo.ownerStyle;
  const long = (project.filmingDaysLeft || 0) > 21 || credit.role === "lead" || credit.role === "series-regular";
  if (style === "entertainment" || style === "flashy") return true;
  if (style === "cheap") return credit.stipend >= 4000;
  if (style === "workrate" || style === "sports") return !long && credit.role !== "lead";
  if (style === "territory") return credit.role === "host" || credit.role === "cameo" || project.kind === "talk";
  return !long;
}

export function hydrateHollywood(s: GameSave, rng: () => number) {
  if (!s.studios) s.studios = {};
  if (!s.mediaProjects) s.mediaProjects = {};
  if (!Array.isArray(s.mediaCredits)) s.mediaCredits = [];
  for (const row of STUDIOS) {
    if (!s.studios[row.id]) s.studios[row.id] = { ...row };
  }
  for (const row of PROJECT_SEEDS) {
    if (s.mediaProjects[row.id]) continue;
    s.mediaProjects[row.id] = {
      filmingDaysLeft: 0,
      preDaysLeft: 0,
      postDaysLeft: 0,
      plugDaysLeft: 0,
      ...row,
    };
  }
  const have = new Set(s.mediaCredits.map((c) => `${c.projectId}::${c.wrestlerId}`));
  for (const row of CREDIT_SEEDS) {
    if (!s.wrestlers[row.wrestlerId] || !s.mediaProjects[row.projectId]) continue;
    if (have.has(`${row.projectId}::${row.wrestlerId}`)) continue;
    const promoId = s.wrestlers[row.wrestlerId]?.contract.promotionId ?? null;
    s.mediaCredits.push({
      id: uid("med", rng),
      projectId: row.projectId,
      wrestlerId: row.wrestlerId,
      promotionId: promoId,
      role: row.role,
      billed: row.billed,
      fee: row.fee,
      stipend: row.stipend,
      status: row.status,
      offerDaysLeft: row.status === "offer" ? (row.role === "lead" ? 10 : 8) : 0,
      performance: row.performance,
      popDelta: row.popDelta,
      notes: row.notes,
    });
    have.add(`${row.projectId}::${row.wrestlerId}`);
    if (row.status === "offer" && promoId === s.companyId) {
      const project = s.mediaProjects[row.projectId];
      const studio = s.studios[project.studioId];
      const w = s.wrestlers[row.wrestlerId]!;
      pushMail(s, rng, {
        from: studio?.name ?? "A studio",
        title: `${project.title} wants ${w.ringName}`,
        preview: `${ROLE_LABEL[row.role]} · ${row.fee.toLocaleString("en-US")} to them, ${row.stipend.toLocaleString("en-US")} to the office.`,
        body: `${studio?.name ?? "A studio"}. ${w.ringName}, ${ROLE_LABEL[row.role]} in ${project.title}, billed as ${row.billed}. ${row.fee.toLocaleString("en-US")} to the worker. ${row.stipend.toLocaleString("en-US")} to the office. ${row.status === "offer" ? (row.role === "lead" ? 10 : 8) : 0} days.`,
        tone: "good",
        kind: "offer",
        wrestlerId: w.id,
        projectId: project.id,
      });
    }
  }
  seedHouseOffers(s, rng);
  syncAbsences(s, rng);
}

function eligible(s: GameSave, w: Wrestler, role: MediaRole, prestige: number, rng: () => number) {
  if (!w || w.dead || w.prospect || w.celebrity || w.retired) return false;
  if (isFilming(w) && !w.mediaCanWork) return false;
  if ((w.mediaOutDays ?? 0) > 0 && role === "lead") return false;
  if (w.popularity < popFloor(role, prestige)) return false;
  if (!wantRole(w, role, rng)) return false;
  const busy = (s.mediaCredits ?? []).some(
    (c) => c.wrestlerId === w.id && (c.status === "offer" || c.status === "approved" || c.status === "filming"),
  );
  if (busy) return false;
  return true;
}

function pickRole(project: MediaProject, rng: () => number): MediaRole {
  if (project.kind === "talk") return chance(rng, 0.85) ? "guest-arc" : "host";
  if (project.kind === "series" && project.phase === "airing") {
    return pick(rng, ["guest-arc", "guest-arc", "recurring", "cameo"] as MediaRole[]);
  }
  if (project.kind === "series") return pick(rng, ["recurring", "guest-arc", "series-regular"] as MediaRole[]);
  if (project.phase === "casting" || project.phase === "slate") {
    return pick(rng, ["supporting", "cameo", "lead", "co-lead", "cameo"] as MediaRole[]);
  }
  return pick(rng, ["cameo", "supporting", "guest-arc"] as MediaRole[]);
}

function spawnOffer(s: GameSave, rng: () => number, project: MediaProject, w: Wrestler, role: MediaRole) {
  const fee = roleFee(w, role, project.prestige);
  const stipend = Math.round(fee * (role === "lead" ? 0.18 : 0.14));
  const credit: MediaCredit = {
    id: uid("med", rng),
    projectId: project.id,
    wrestlerId: w.id,
    promotionId: w.contract.promotionId,
    role,
    billed: billedName(w, role, project),
    fee,
    stipend,
    status: "offer",
    offerDaysLeft: role === "lead" ? 10 : 7,
    notes: `${STUDIO_KIND_LABEL[s.studios[project.studioId]?.kind ?? "indie"]} call. ${ROLE_LABEL[role]} in ${project.title}.`,
  };
  s.mediaCredits.unshift(credit);
  const promo = w.contract.promotionId ? s.promotions[w.contract.promotionId] : null;
  const studio = s.studios[project.studioId];
  if (promo && promo.id === s.companyId) {
    pushMail(s, rng, {
      from: studio?.name ?? "A studio",
      title: `${project.title} wants ${w.ringName}`,
      preview: `${ROLE_LABEL[role]} · ${fee.toLocaleString("en-US")} to them, ${stipend.toLocaleString("en-US")} to the office.`,
      body: `${studio?.name ?? "A studio"}. ${w.ringName}, ${ROLE_LABEL[role]} in ${project.title}, billed as ${credit.billed}. ${fee.toLocaleString("en-US")} to the worker. ${stipend.toLocaleString("en-US")} to ${promo.shortName}. ${credit.offerDaysLeft} days.`,
      tone: "good",
      kind: "offer",
      wrestlerId: w.id,
      projectId: project.id,
    });
  }
  s.news.unshift({
    id: uid("holly", rng),
    week: s.week,
    year: s.year,
    headline: `${project.title} wants ${w.ringName}`,
    body: `${studio?.name ?? "A studio"} wants ${w.ringName} as ${ROLE_LABEL[role].toLowerCase()}. ${
      promo ? `${promo.shortName} has the paper.` : "They're unsigned. The studio will wait."
    }`,
    kind: "rumor",
    source: studio?.shortName ?? "The trades",
    desk: "life",
  });
}

function spawnOffers(s: GameSave, rng: () => number) {
  const open = (s.mediaCredits ?? []).filter((c) => c.status === "offer").length;
  if (open >= 8) return;
  const casting = projectsOf(s).filter(
    (p) => p.phase === "casting" || p.phase === "pre" || p.phase === "airing" || p.phase === "slate" || p.phase === "filming",
  );
  if (!casting.length) return;
  const tries = 1 + (chance(rng, 0.35) ? 1 : 0);
  for (let i = 0; i < tries; i += 1) {
    const project = pick(rng, casting);
    const role = pickRole(project, rng);
    const pool = Object.values(s.wrestlers).filter((w) => eligible(s, w, role, project.prestige, rng));
    if (!pool.length) continue;
    pool.sort((a, b) => b.popularity + b.stats.charisma - (a.popularity + a.stats.charisma));
    const w = chance(rng, 0.55) ? pool[0]! : pick(rng, pool.slice(0, Math.min(8, pool.length)));
    spawnOffer(s, rng, project, w, role);
  }
}

export function approveMedia(s: GameSave, rng: () => number, creditId: string) {
  const credit = (s.mediaCredits ?? []).find((c) => c.id === creditId);
  if (!credit || credit.status !== "offer") return false;
  const project = s.mediaProjects[credit.projectId];
  const w = s.wrestlers[credit.wrestlerId];
  if (!project || !w) return false;
  if (credit.promotionId && credit.promotionId !== s.companyId) return false;
  credit.status = "approved";
  credit.offerDaysLeft = 0;
  const promo = credit.promotionId ? s.promotions[credit.promotionId] : null;
  if (promo) {
    promo.money += credit.stipend;
    if (promo.id === s.companyId) s.money = promo.money;
  }
  w.morale = clamp(w.morale + (hasTrait(w, "camera-hog") || hasTrait(w, "greedy") ? 8 : 4), 20, 100);
  const shape = shootShape(credit.role, project.kind, rng);
  if (project.kind === "talk") {
    project.preDaysLeft = 1;
    project.filmingDaysLeft = Math.max(project.filmingDaysLeft, 1);
    project.phase = "pre";
  } else if (project.phase === "slate" || project.phase === "casting") {
    project.phase = "pre";
    project.preDaysLeft = Math.max(project.preDaysLeft, shape.pre);
  } else if (project.phase === "airing" || project.phase === "filming") {
    credit.status = "filming";
    project.filmingDaysLeft = Math.max(project.filmingDaysLeft, shape.film);
    applyAbsence(s, credit, project, rng);
  } else if (project.phase === "pre") {
    project.preDaysLeft = Math.max(project.preDaysLeft, shape.pre);
  }
  const studio = s.studios[project.studioId];
  const champ = Object.values(s.titles).some((t) => t.holderId === w.id && t.promotionId === s.companyId);
  if (champ && (credit.role === "lead" || credit.role === "series-regular") && s.role === "booker") {
    s.ownerHappiness = clamp(s.ownerHappiness - 6, 0, 100);
  }
  pushMail(s, rng, {
    from: studio?.name ?? "The studio",
    title: `${w.ringName} is in ${project.title}`,
    preview: `${ROLE_LABEL[credit.role]} · billed ${credit.billed}`,
    body: `You signed off. ${w.ringName} is ${ROLE_LABEL[credit.role].toLowerCase()} in ${project.title}, billed ${credit.billed}. Stipend ${credit.stipend.toLocaleString("en-US")} hit the office. They shoot on the call sheet. You do not get them back until it wraps.`,
    tone: "good",
    kind: "office",
    wrestlerId: w.id,
    projectId: project.id,
  });
  s.news.unshift({
    id: uid("holly", rng),
    week: s.week,
    year: s.year,
    headline: `${w.ringName} booked for ${project.title}`,
    body: `${studio?.shortName ?? "A studio"} has ${w.ringName} as ${ROLE_LABEL[credit.role].toLowerCase()}. ${promo ? `${promo.shortName} signed off.` : "They went themselves."}`,
    kind: "rumor",
    source: "The trades",
    desk: "life",
  });
  return true;
}

export function declineMedia(s: GameSave, rng: () => number, creditId: string) {
  const credit = (s.mediaCredits ?? []).find((c) => c.id === creditId);
  if (!credit || credit.status !== "offer") return false;
  if (credit.promotionId && credit.promotionId !== s.companyId) return false;
  const project = s.mediaProjects[credit.projectId];
  const w = s.wrestlers[credit.wrestlerId];
  credit.status = "declined";
  credit.offerDaysLeft = 0;
  if (w) {
    const wanted = hasTrait(w, "camera-hog") || hasTrait(w, "greedy") || hasTrait(w, "prima-donna");
    if (wanted) w.morale = clamp(w.morale - 8, 12, 100);
    else if (hasTrait(w, "company-man") || hasTrait(w, "loyal")) w.morale = clamp(w.morale + 2, 20, 100);
  }
  pushMail(s, rng, {
    from: s.studios[project?.studioId ?? ""]?.name ?? "The studio",
    title: `Passed on ${project?.title ?? "the picture"}`,
    preview: w ? `${w.ringName} stays.` : "They'll call someone else.",
    body: w
      ? `You kept ${w.ringName}. ${project?.title ?? "The picture"} will call somebody else. ${
          hasTrait(w, "camera-hog") ? "They wanted the part." : "The office had the say."
        }`
      : "Passed.",
    tone: hasTrait(w, "camera-hog") ? "bad" : "neutral",
    kind: "office",
    wrestlerId: w?.id,
    projectId: project?.id,
  });
  return true;
}

function ratePicture(s: GameSave, rng: () => number, project: MediaProject) {
  const cast = creditsOf(s, project.id).filter((c) => c.status === "filming" || c.status === "approved" || c.status === "done");
  for (const c of cast) {
    const w = s.wrestlers[c.wrestlerId];
    if (!w || c.performance) continue;
    c.performance = clamp(Math.round(actingOf(w) + irand(rng, -10, 12)), 12, 96);
  }
  const avg = cast.length ? cast.reduce((n, c) => n + (c.performance ?? 50), 0) / cast.length : 48 + irand(rng, -8, 8);
  const rating = clamp(Math.round(project.prestige * 0.42 + avg * 0.48 + irand(rng, -8, 10)), 18, 96);
  const box = Math.round(project.prestige * 2.2 + rating * 3.4 + (cast.some((c) => c.role === "lead") ? 40 : 0) + irand(rng, -30, 50));
  project.rating = rating;
  project.box = Math.max(8, box);
  const hit = rating >= 70;
  const bomb = rating < 42;
  project.reviews = hit
    ? "It hit."
    : bomb
      ? "It failed."
      : "It was average.";
  project.sequelEligible = hit && (project.kind === "feature" || project.kind === "sequel");
  for (const c of cast) {
    const w = s.wrestlers[c.wrestlerId];
    if (!w) continue;
    const perf = c.performance ?? 50;
    const weight = ROLE_WEIGHT[c.role];
    let delta = 0;
    if (hit && perf >= 62) delta = 5 + irand(rng, 0, 6);
    else if (hit && perf < 44) delta = irand(rng, -1, 2);
    else if (bomb && perf < 50) delta = -(4 + irand(rng, 0, 5));
    else if (bomb && perf >= 68) delta = irand(rng, 0, 2);
    else delta = irand(rng, -1, 3);
    delta = Math.round(delta * weight);
    if (project.kind === "talk") delta = perf >= 60 ? 1 : perf < 40 ? -1 : 0;
    c.popDelta = delta;
    w.popularity = clamp(w.popularity + delta, 2, 99);
    c.status = "done";
    clearAbsence(w);
    if (w.contract.promotionId === s.companyId) {
      const tone = delta >= 3 ? "good" : delta <= -3 ? "bad" : "neutral";
      pushMail(s, rng, {
        from: s.studios[project.studioId]?.name ?? "The trades",
        title: `${project.title} is out · ${w.ringName}`,
        preview: `Rated ${rating}. ${delta >= 0 ? "+" : ""}${delta} on the name.`,
        body: `${project.title} is out. The number is ${rating}. ${w.ringName} as ${c.billed} (${ROLE_LABEL[c.role].toLowerCase()}) got a ${
          perf >= 62 ? "good" : perf < 44 ? "rough" : "fine"
        } notice. ${
          delta > 0
            ? `The name moved +${delta}. The film raised their popularity.`
            : delta < 0
              ? `The name took ${delta}. The film hurt their popularity.`
              : "The name didn't move. Popularity did not change."
        } ${project.reviews}`,
        tone,
        kind: "office",
        wrestlerId: w.id,
        projectId: project.id,
      });
    }
  }
  project.phase = project.kind === "series" || project.kind === "talk" ? "airing" : "released";
  project.plugDaysLeft = project.kind === "talk" ? 5 : 28;
  s.news.unshift({
    id: uid("holly", rng),
    week: s.week,
    year: s.year,
    headline: `${project.title} ${project.kind === "series" || project.kind === "talk" ? "airs" : "opens"} (${rating})`,
    body: `${project.reviews} ${cast
      .slice(0, 3)
      .map((c) => {
        const w = s.wrestlers[c.wrestlerId];
        return w ? `${w.ringName} as ${c.billed}` : "";
      })
      .filter(Boolean)
      .join(". ")}.`,
    kind: "rumor",
    source: s.studios[project.studioId]?.shortName ?? "The trades",
    desk: "life",
  });
}

function maybeSequel(s: GameSave, rng: () => number, project: MediaProject) {
  if (!project.sequelEligible) return;
  if (project.kind !== "feature" && project.kind !== "sequel") return;
  if (!chance(rng, 0.04)) return;
  const already = projectsOf(s).some((p) => p.parentId === project.id);
  if (already) return;
  const studio = s.studios[project.studioId];
  const id = uid("pic", rng);
  const posterId = project.posterId;
  s.mediaProjects[id] = {
    id,
    studioId: project.studioId,
    universeId: project.universeId,
    parentId: project.id,
    kind: "sequel",
    title: `${project.title.includes(":") ? project.title.split(":")[0] : project.title} 2`,
    logline: `Sequel. ${project.title} hit.`,
    posterId,
    phase: "casting",
    prestige: clamp(project.prestige + 4, 20, 98),
    filmingDaysLeft: 0,
    preDaysLeft: 0,
    postDaysLeft: 0,
    plugDaysLeft: 0,
    notes: `${studio?.shortName ?? "The studio"} greenlit a sequel.`,
  };
  const star = creditsOf(s, project.id).find((c) => c.role === "lead" || c.role === "co-lead") ?? creditsOf(s, project.id)[0];
  if (star && s.wrestlers[star.wrestlerId]) {
    spawnOffer(s, rng, s.mediaProjects[id]!, s.wrestlers[star.wrestlerId]!, star.role === "cameo" ? "supporting" : star.role);
  }
  s.news.unshift({
    id: uid("holly", rng),
    week: s.week,
    year: s.year,
    headline: `${studio?.shortName ?? "A studio"} greenlights ${s.mediaProjects[id]!.title}`,
    body: `${project.title} made the number. They want another one. First call goes to the people who were in it.`,
    kind: "rumor",
    source: "The trades",
    desk: "life",
  });
}

function maybeUniverse(s: GameSave, rng: () => number) {
  const hits = projectsOf(s).filter((p) => p.universeId === "aegis-cycle" && (p.rating ?? 0) >= 68 && p.phase === "released");
  const assembly = s.mediaProjects["aegis-assembly"];
  if (hits.length >= 2 && assembly && assembly.phase === "slate" && chance(rng, 0.08)) {
    assembly.phase = "casting";
    s.news.unshift({
      id: uid("holly", rng),
      week: s.week,
      year: s.year,
      headline: "Aegis: Assembly is casting",
      body: "Two Cycle films hit. The crossover is casting. First look goes to people already in the films.",
      kind: "rumor",
      source: "Aegis",
      desk: "life",
    });
    for (const hit of hits) {
      const star = creditsOf(s, hit.id).find((c) => c.role === "lead" || c.role === "supporting");
      if (star && s.wrestlers[star.wrestlerId] && eligible(s, s.wrestlers[star.wrestlerId]!, "cameo", assembly.prestige, rng)) {
        spawnOffer(s, rng, assembly, s.wrestlers[star.wrestlerId]!, star.role === "lead" ? "co-lead" : "cameo");
      }
    }
  }
  const mythosHits = projectsOf(s).filter((p) => p.universeId === "the-century" && (p.rating ?? 0) >= 68 && p.phase === "released");
  const eclipse = s.mediaProjects["century-eclipse"];
  if (mythosHits.length >= 2 && eclipse && eclipse.phase === "slate" && chance(rng, 0.08)) {
    eclipse.phase = "casting";
    s.news.unshift({
      id: uid("holly", rng),
      week: s.week,
      year: s.year,
      headline: "The Century: Eclipse is real",
      body: "The crossover is casting. First look goes to people already in the films.",
      kind: "rumor",
      source: "Mythos",
      desk: "life",
    });
  }
}

function maybeRenew(s: GameSave, rng: () => number, project: MediaProject) {
  if (project.kind !== "series") return;
  if (project.phase !== "hiatus") return;
  if ((project.hiatusDaysLeft ?? 0) > 0) return;
  const rating = project.rating ?? 50;
  if (rating >= 52 && chance(rng, 0.7)) {
    project.season = (project.season ?? 1) + 1;
    project.episode = 1;
    project.episodesDone = 0;
    project.episodesPlanned = project.episodesPlanned ?? 8;
    project.phase = "airing";
    project.filmingDaysLeft = 8;
    project.hiatusDaysLeft = 0;
    s.news.unshift({
      id: uid("holly", rng),
      week: s.week,
      year: s.year,
      headline: `${project.title} renewed`,
      body: `Season ${project.season}. The number was ${rating}. Recurring parts get the first call.`,
      kind: "rumor",
      source: s.studios[project.studioId]?.shortName ?? "The trades",
      desk: "life",
    });
    const returning = creditsOf(s, project.id).filter((c) => c.status === "done" && (c.role === "recurring" || c.role === "series-regular"));
    for (const c of returning) {
      const w = s.wrestlers[c.wrestlerId];
      if (w && eligible(s, w, c.role, project.prestige, rng) && chance(rng, 0.72)) spawnOffer(s, rng, project, w, c.role);
    }
  } else {
    project.phase = "wrapped";
    s.news.unshift({
      id: uid("holly", rng),
      week: s.week,
      year: s.year,
      headline: `${project.title} is done`,
      body: "No more seasons.",
      kind: "rumor",
      source: s.studios[project.studioId]?.shortName ?? "The trades",
      desk: "life",
    });
  }
}

function wrapGuest(s: GameSave, rng: () => number, project: MediaProject, c: MediaCredit) {
  const w = s.wrestlers[c.wrestlerId];
  if (!w) return;
  c.performance = clamp(Math.round(actingOf(w) + irand(rng, -8, 10)), 16, 94);
  const weight = ROLE_WEIGHT[c.role];
  let delta = c.performance >= 62 ? 1 + irand(rng, 0, 2) : c.performance < 40 ? -(1 + irand(rng, 0, 1)) : 0;
  delta = Math.round(delta * Math.max(0.35, weight));
  if (project.kind === "talk") delta = c.performance >= 60 ? 1 : c.performance < 40 ? -1 : 0;
  c.popDelta = delta;
  w.popularity = clamp(w.popularity + delta, 2, 99);
  c.status = "done";
  clearAbsence(w);
  if (w.contract.promotionId === s.companyId) {
    const tone = delta > 0 ? "good" : delta < 0 ? "bad" : "neutral";
    pushMail(s, rng, {
      from: s.studios[project.studioId]?.name ?? "The studio",
      title: `${w.ringName} wrapped ${project.title}`,
      preview: delta ? `${delta > 0 ? "+" : ""}${delta} on the name.` : "The name didn't move.",
      body: `${w.ringName} is off ${project.title}. ${
        c.performance >= 62 ? "Good notice." : c.performance < 40 ? "Bad notice." : "Average notice."
      } ${delta > 0 ? `The name moved +${delta}.` : delta < 0 ? `The name took ${delta}.` : "The name didn't move."}`,
      tone,
      kind: "office",
      wrestlerId: w.id,
      projectId: project.id,
    });
  }
}

function tickAiringCast(s: GameSave, rng: () => number, project: MediaProject) {
  const shooting = creditsOf(s, project.id).filter((c) => c.status === "filming");
  if (!shooting.length) return;
  if (project.filmingDaysLeft > 0) project.filmingDaysLeft -= 1;
  for (const c of shooting) {
    const w = s.wrestlers[c.wrestlerId];
    if (!w) continue;
    w.mediaOutDays = Math.max(0, (w.mediaOutDays ?? 1) - 1);
    if (w.mediaOutDays <= 0 || project.filmingDaysLeft <= 0) wrapGuest(s, rng, project, c);
  }
}

function seedHouseOffers(s: GameSave, rng: () => number) {
  const ours = (s.mediaCredits ?? []).filter((c) => c.promotionId === s.companyId);
  if (ours.length) return;
  const casting = projectsOf(s).filter(
    (p) => p.phase === "casting" || p.phase === "airing" || p.phase === "pre" || p.phase === "slate",
  );
  if (!casting.length) return;
  const roster = Object.values(s.wrestlers)
    .filter((w) => w.contract.promotionId === s.companyId)
    .sort((a, b) => b.popularity - a.popularity);
  let n = 0;
  for (const w of roster) {
    if (n >= 2) break;
    const project = pick(rng, casting);
    const role = pickRole(project, rng);
    if (!eligible(s, w, role, project.prestige, rng)) continue;
    spawnOffer(s, rng, project, w, role);
    n += 1;
  }
}

function tickProject(s: GameSave, rng: () => number, project: MediaProject) {
  const cast = creditsOf(s, project.id).filter((c) => c.status === "approved" || c.status === "filming");
  if (project.plugDaysLeft > 0 && project.phase === "released") project.plugDaysLeft -= 1;
  if (project.phase === "pre") {
    project.preDaysLeft = Math.max(0, project.preDaysLeft - 1);
    if (project.preDaysLeft <= 0) {
      project.phase = "filming";
      if (!project.filmingDaysLeft) {
        const lead = cast.find((c) => c.role === "lead") ?? cast[0];
        project.filmingDaysLeft = lead ? shootShape(lead.role, project.kind, rng).film : 21;
      }
      for (const c of cast) {
        c.status = "filming";
        applyAbsence(s, c, project, rng);
      }
      if (cast.some((c) => c.promotionId === s.companyId)) {
        pushMail(s, rng, {
          from: s.studios[project.studioId]?.name ?? "The studio",
          title: `${project.title} is shooting`,
          preview: "They're on a call sheet.",
          body: `${project.title} started. ${cast.map((c) => s.wrestlers[c.wrestlerId]?.ringName).filter(Boolean).join(", ")} are on the picture. You get them back when it wraps.`,
          tone: "neutral",
          kind: "office",
          projectId: project.id,
        });
      }
    }
    return;
  }
  if (project.phase === "filming") {
    project.filmingDaysLeft = Math.max(0, project.filmingDaysLeft - 1);
    for (const c of cast) {
      const w = s.wrestlers[c.wrestlerId];
      if (w && (w.mediaOutDays ?? 0) > 0) w.mediaOutDays = Math.max(0, (w.mediaOutDays ?? 1) - 1);
    }
    if (project.kind === "series" && project.filmingDaysLeft <= 0) {
      project.episodesDone = (project.episodesDone ?? 0) + 1;
      project.episode = (project.episode ?? 1) + 1;
      if ((project.episodesDone ?? 0) >= (project.episodesPlanned ?? 8)) {
        project.phase = "hiatus";
        project.hiatusDaysLeft = 28 + irand(rng, 0, 20);
        ratePicture(s, rng, project);
        project.phase = "hiatus";
        for (const c of cast) {
          c.status = "done";
          const w = s.wrestlers[c.wrestlerId];
          if (w) clearAbsence(w);
        }
      } else {
        project.phase = "hiatus";
        project.hiatusDaysLeft = 8 + irand(rng, 0, 6);
        for (const c of cast) {
          const w = s.wrestlers[c.wrestlerId];
          if (w) clearAbsence(w);
          c.status = "approved";
        }
      }
      return;
    }
    if (project.kind !== "series" && project.filmingDaysLeft <= 0) {
      project.phase = "post";
      project.postDaysLeft = project.postDaysLeft || 12 + irand(rng, 0, 10);
      for (const c of cast) {
        const w = s.wrestlers[c.wrestlerId];
        if (w) clearAbsence(w);
        c.status = "approved";
      }
      if (cast.some((c) => c.promotionId === s.companyId)) {
        pushMail(s, rng, {
          from: s.studios[project.studioId]?.name ?? "The studio",
          title: `${project.title} wrapped photography`,
          preview: "They're back. The picture isn't out yet.",
          body: `${project.title} wrapped the shoot. Your people are back. The film is not out yet.`,
          tone: "good",
          kind: "office",
          projectId: project.id,
        });
      }
    }
    return;
  }
  if (project.phase === "post") {
    project.postDaysLeft = Math.max(0, project.postDaysLeft - 1);
    if (project.postDaysLeft <= 0) ratePicture(s, rng, project);
    return;
  }
  if (project.phase === "hiatus") {
    project.hiatusDaysLeft = Math.max(0, (project.hiatusDaysLeft ?? 0) - 1);
    if ((project.hiatusDaysLeft ?? 0) <= 0) {
      if (project.kind === "series" && (project.episodesDone ?? 0) < (project.episodesPlanned ?? 8)) {
        project.phase = "filming";
        project.filmingDaysLeft = 5 + irand(rng, 0, 4);
        for (const c of creditsOf(s, project.id).filter((x) => x.status === "approved")) {
          c.status = "filming";
          applyAbsence(s, c, project, rng);
        }
      } else {
        maybeRenew(s, rng, project);
      }
    }
    return;
  }
  if (project.phase === "airing") {
    if (project.kind === "series") tickAiringCast(s, rng, project);
    if (project.kind === "talk") {
      if (s.day % 7 === 2 && chance(rng, 0.22)) {
        const pool = Object.values(s.wrestlers).filter((w) => eligible(s, w, "guest-arc", project.prestige, rng) && w.stats.charisma >= 50);
        if (pool.length) spawnOffer(s, rng, project, pick(rng, pool), "guest-arc");
      }
      const talkCast = creditsOf(s, project.id).filter((c) => c.status === "approved" || c.status === "filming");
      if (talkCast.length && project.preDaysLeft > 0) {
        project.preDaysLeft -= 1;
        if (project.preDaysLeft <= 0) {
          project.phase = "filming";
          project.filmingDaysLeft = 1;
          for (const c of talkCast) {
            c.status = "filming";
            applyAbsence(s, c, project, rng);
          }
        }
      }
    }
  }
  if (project.phase === "released") maybeSequel(s, rng, project);
}

function tickOffers(s: GameSave, rng: () => number) {
  for (const c of s.mediaCredits ?? []) {
    if (c.status !== "offer") continue;
    c.offerDaysLeft = Math.max(0, c.offerDaysLeft - 1);
    if (c.offerDaysLeft > 0) continue;
    if (c.promotionId === s.companyId) {
      c.status = "declined";
      const w = s.wrestlers[c.wrestlerId];
      pushMail(s, rng, {
        from: s.studios[s.mediaProjects[c.projectId]?.studioId ?? ""]?.name ?? "The studio",
        title: `Offer expired: ${s.mediaProjects[c.projectId]?.title ?? "a picture"}`,
        preview: "You didn't sign off in time.",
        body: `The offer on ${w?.ringName ?? "your wrestler"} for ${s.mediaProjects[c.projectId]?.title ?? "the picture"} expired. They booked someone else.`,
        tone: "bad",
        kind: "office",
        wrestlerId: w?.id,
        projectId: c.projectId,
      });
      continue;
    }
    const promo = c.promotionId ? s.promotions[c.promotionId] : null;
    const project = s.mediaProjects[c.projectId];
    if (promo && project && cpuTakes(promo, c, project)) {
      c.status = "approved";
      promo.money += c.stipend;
      if (project.phase === "casting" || project.phase === "slate") {
        project.phase = "pre";
        project.preDaysLeft = Math.max(project.preDaysLeft, shootShape(c.role, project.kind, rng).pre);
      } else if (project.phase === "filming" || project.phase === "airing") {
        c.status = "filming";
        applyAbsence(s, c, project, rng);
      }
      s.news.unshift({
        id: uid("holly", rng),
        week: s.week,
        year: s.year,
        headline: `${promo.shortName} sends ${s.wrestlers[c.wrestlerId]?.ringName ?? "a wrestler"} to ${project.title}`,
        body: `${ROLE_LABEL[c.role]}. ${promo.ownerName} signed off.`,
        kind: "rumor",
        source: "The trades",
        desk: "life",
      });
    } else {
      c.status = "declined";
    }
  }
}

export function tickHollywood(s: GameSave, rng: () => number) {
  if (!s.studios || !s.mediaProjects) hydrateHollywood(s, rng);
  tickOffers(s, rng);
  for (const p of Object.values(s.mediaProjects)) tickProject(s, rng, p);
  if (s.day % 7 === 1) spawnOffers(s, rng);
  else if (chance(rng, 0.08)) spawnOffers(s, rng);
  maybeUniverse(s, rng);
  syncAbsences(s, rng);
  s.news = s.news.slice(0, NEWS_CAP);
}

export function plugBoost(s: GameSave | undefined, plugId: string | undefined) {
  if (!s || !plugId) return { delta: 0, note: null as string | null };
  const p = s.mediaProjects[plugId];
  if (!p) return { delta: 0, note: null };
  if (p.rating && p.rating >= 72) return { delta: 8, note: `${p.title} is doing well. The plug worked.` };
  if (p.rating && p.rating < 42) return { delta: -6, note: `${p.title} failed. Do not plug it.` };
  if (p.phase === "airing" || p.phase === "released") return { delta: 3, note: `${p.title} is out. The office used it.` };
  return { delta: 1, note: `${p.title} is coming. A teaser.` };
}

export function daysLineMedia(n: number) {
  if (n <= 0) return "back";
  if (n === 1) return "1 day";
  if (n < 14) return `${n} days`;
  const w = Math.round(n / 7);
  return `${w} week${w === 1 ? "" : "s"}`;
}

export function creditLine(s: GameSave, wrestlerId: string) {
  const rows = creditsForWorker(s, wrestlerId);
  if (!rows.length) return "";
  const live = rows.find((c) => c.status === "offer" || c.status === "approved" || c.status === "filming");
  if (live) {
    const p = s.mediaProjects[live.projectId];
    const title = p?.title ?? "a picture";
    if (live.status === "offer") return `${title} wants them. ${ROLE_LABEL[live.role]}. The office has the say.`;
    if (live.status === "filming") return `On ${title} as ${live.billed}. ${mediaLine(s.wrestlers[wrestlerId]!)}`;
    return `Booked on ${title} as ${live.billed}.`;
  }
  const last = rows.find((c) => c.status === "done");
  if (!last) return "";
  const p = s.mediaProjects[last.projectId];
  const pop = last.popDelta
    ? last.popDelta > 0
      ? `+${last.popDelta} on the name.`
      : `${last.popDelta} on the name.`
    : "";
  return `${p?.title ?? "A picture"} · ${ROLE_LABEL[last.role]} as ${last.billed}. ${pop}`.trim();
}
