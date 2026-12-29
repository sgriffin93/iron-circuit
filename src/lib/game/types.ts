export type Alignment = "face" | "heel" | "tweener";
export type CardArchetype = "technician" | "powerhouse" | "highflyer" | "brawler" | "showman" | "monster" | "lucha";
export type Style =
  | "powerhouse"
  | "technician"
  | "highflyer"
  | "brawler"
  | "allrounder";
export type LookId =
  | "powerhouse"
  | "technician"
  | "highflyer"
  | "lucha"
  | "striker"
  | "brawler"
  | "monster"
  | "veteran";
export type CareerPhase = "school" | "indie" | "contracted";
export type DayPhase = "am" | "pm";
export type UiTheme = "night" | "day";
export type Screen =
  | "title"
  | "fork"
  | "setup"
  | "office"
  | "calendar"
  | "book"
  | "run"
  | "roster"
  | "broadcast"
  | "ledger"
  | "circuit"
  | "mail"
  | "create"
  | "life"
  | "match"
  | "star"
  | "star-create";
export type HqView =
  | "menus"
  | "company"
  | "product"
  | "papers"
  | "history"
  | "titles"
  | "goals"
  | "divisions"
  | "events"
  | "awards"
  | "absences"
  | "training"
  | "hollywood"
  | "happenings"
  | "combat"
  | "chair"
  | "legacy";
export type MapId = "academy" | "venue" | "motel";
export type SpotId =
  | "gym-floor"
  | "gym-iron"
  | "gym-office"
  | "gym-locker"
  | "motel"
  | "venue-back"
  | "venue-curtain"
  | "arena-back";
export type StatKey =
  | "power"
  | "technical"
  | "aerial"
  | "charisma"
  | "stamina"
  | "psychology"
  | "toughness";
export type PromotionSize =
  | "school"
  | "indie"
  | "regional"
  | "national"
  | "global";
export type CombatMove =
  | "strike"
  | "grapple"
  | "highrisk"
  | "hold"
  | "taunt"
  | "finisher"
  | "pin"
  | "submit"
  | "draw";
export type Stipulation = "singles" | "title" | "spar" | "showcase";

export type PlayerRole = "owner" | "booker";

export interface ChairSkills {
  booking: number;
  psychology: number;
  angles: number;
  business: number;
  finance: number;
  backstage: number;
  negotiation: number;
  patience: number;
}
export type GameMode = "booker" | "superstar";
export type ShowKind = "event" | "tv" | "house";
export type ShowIntent = "major" | "regular" | "bshow" | "throwaway";
export type SegmentKind = "match" | "angle";
export type AngleType = "promo" | "interview" | "video" | "brawl" | "hype" | "plug";
export type AngleAim =
  | "get-over"
  | "heat"
  | "put-over"
  | "advance-feud"
  | "challenge"
  | "insult"
  | "call-out"
  | "celebrate"
  | "debut"
  | "return";
export type MatchAim =
  | "regular"
  | "work-crowd"
  | "lift-crowd"
  | "calm-crowd"
  | "comedy"
  | "eye-candy"
  | "story"
  | "technical"
  | "high-spots"
  | "wild-brawl"
  | "hardcore"
  | "spectacle"
  | "squash";
export type AgentPlan = "call-in-ring" | "scripted" | "open" | "slow-build" | "dominate" | "keep-strong";
export type BroadcasterKind = "ppv" | "commercial" | "public" | "subscription";
export type Timeslot = "daytime" | "fringe" | "primetime" | "late";
export type OwnerStyle = "sports" | "entertainment" | "cheap" | "flashy" | "workrate" | "territory";
/** What the towns were sold. Not the same as how the owner thinks, or how the booker pencils. */
export type ProductId =
  | "territory"
  | "sports"
  | "entertainment"
  | "workrate"
  | "lucha"
  | "strong"
  | "hardcore"
  | "comedy"
  | "spectacle"
  | "cinematic"
  | "viral"
  | "developmental";
/** How the head booker tends to pencil a card when nobody rewrites it. */
export type BookerHabit =
  | "long-reigns"
  | "hotshot"
  | "underdogs"
  | "safe"
  | "stars"
  | "workers"
  | "fifty"
  | "protect-faces"
  | "heel-office"
  | "prospects";
/** Who wins the argument between the booker's habit and the owner's office. */
export type PencilMode = "booker" | "owner" | "clash";
export type GoalKind = "rating" | "profit" | "push" | "protect" | "beat-rival" | "payroll" | "viewers" | "callup" | "title";
export type DealStatus = "offer" | "active" | "expired" | "rejected";

export type Gender = "man" | "woman";
export type Division = "singles" | "tag" | "womens" | "womens-tag";
export type ContractKind = "handshake" | "exclusive-handshake" | "written" | "ironclad";
export type ContractPerk = "merch" | "creative" | "travel" | "title-shot" | "no-job" | "private";

export type StaffLane = "off-screen" | "on-screen";
export type StaffRole =
  | "owner"
  | "head-booker"
  | "assistant-booker"
  | "senior-road-agent"
  | "road-agent"
  | "head-writer"
  | "writer"
  | "talent-relations"
  | "head-trainer"
  | "trainer"
  | "doctor"
  | "travel"
  | "production"
  | "play-by-play"
  | "color"
  | "ring-announcer"
  | "interviewer"
  | "host"
  | "referee"
  | "senior-referee"
  | "manager"
  | "valet"
  | "authority"
  | "figurehead";

/** How a worker carries themselves. Shows on the file. Affects talks, pitches, camps. */
export type PersonalityTrait =
  | "loyal"
  | "greedy"
  | "arrogant"
  | "humble"
  | "hard-worker"
  | "lazy"
  | "political"
  | "quiet"
  | "mouthpiece"
  | "volatile"
  | "company-man"
  | "prima-donna"
  | "old-school"
  | "camera-hog"
  | "family-first"
  | "party";

/** How a commentator calls a match. */
export type BoothTrait =
  | "homer"
  | "honest"
  | "hype"
  | "scout"
  | "deadpan"
  | "heat"
  | "old-radio"
  | "mark";

export type GymKind = "catch" | "lucha" | "strong-style" | "entertainment" | "indie" | "amateur";
export type PipelineKind = "exclusive" | "first-look";

export interface TrainingGym {
  id: string;
  name: string;
  city: string;
  region: string;
  kind: GymKind;
  ownerName: string;
  quality: number;
  capacity: number;
  studentIds: string[];
  ownedBy: string | null;
  monthlyCost: number;
  prestige: number;
  notes: string;
  foundedWeek?: number;
}

export interface TalentPipeline {
  id: string;
  promotionId: string;
  gymId: string;
  kind: PipelineKind;
  stipendMonthly: number;
  startedWeek: number;
  notes: string;
}

export type StudioKind = "tentpole" | "prestige" | "indie" | "network" | "streamer" | "late-night";
export type ProjectKind = "feature" | "sequel" | "series" | "guest" | "talk" | "special" | "commercial";
export type MediaRole =
  | "lead"
  | "co-lead"
  | "supporting"
  | "cameo"
  | "guest-arc"
  | "recurring"
  | "series-regular"
  | "host";
export type MediaPhase =
  | "slate"
  | "casting"
  | "offer"
  | "pre"
  | "filming"
  | "hiatus"
  | "post"
  | "released"
  | "airing"
  | "wrapped";
export type MediaCreditStatus = "offer" | "approved" | "declined" | "filming" | "done" | "dropped";

export interface Studio {
  id: string;
  name: string;
  shortName: string;
  kind: StudioKind;
  city: string;
  prestige: number;
  notes: string;
  universeId?: string | null;
}

export interface MediaProject {
  id: string;
  studioId: string;
  universeId?: string | null;
  parentId?: string | null;
  kind: ProjectKind;
  title: string;
  logline: string;
  posterId: string;
  phase: MediaPhase;
  prestige: number;
  season?: number;
  episode?: number;
  episodesPlanned?: number;
  episodesDone?: number;
  filmingDaysLeft: number;
  preDaysLeft: number;
  postDaysLeft: number;
  plugDaysLeft: number;
  hiatusDaysLeft?: number;
  rating?: number;
  box?: number;
  reviews?: string;
  sequelEligible?: boolean;
  notes: string;
}

export interface MediaCredit {
  id: string;
  projectId: string;
  wrestlerId: string;
  promotionId: string | null;
  role: MediaRole;
  billed: string;
  fee: number;
  stipend: number;
  status: MediaCreditStatus;
  offerDaysLeft: number;
  performance?: number;
  popDelta?: number;
  notes: string;
}

export type CombatSport =
  | "mma"
  | "boxing"
  | "kickboxing"
  | "muay-thai"
  | "bjj"
  | "judo"
  | "freestyle"
  | "greco"
  | "folkstyle"
  | "amateur-boxing";

export type AthleticSport =
  | CombatSport
  | "football"
  | "gymnastics"
  | "softball"
  | "track"
  | "lifting"
  | "cheer";

export type CombatLevel = "high-school" | "college" | "regional" | "national" | "games" | "pro";

export type WeightClass =
  | "straw"
  | "fly"
  | "bantam"
  | "feather"
  | "light"
  | "welter"
  | "middle"
  | "lhw"
  | "hw";

export type CombatOrgKind = "mma" | "boxing" | "kick" | "amateur" | "games" | "college";

export interface CombatOrg {
  id: string;
  name: string;
  shortName: string;
  kind: CombatOrgKind;
  city: string;
  prestige: number;
  notes: string;
}

export interface AthleticMark {
  sport: AthleticSport;
  level: CombatLevel;
  title: string;
  year: number;
  medal?: "gold" | "silver" | "bronze" | null;
}

export interface CombatCard {
  desire: number;
  sport: CombatSport | null;
  orgId: string | null;
  weight: WeightClass;
  wins: number;
  losses: number;
  draws: number;
  kos: number;
  campDays: number;
  canWork: boolean;
  canAngle: boolean;
  amateur: boolean;
  gamesEligible: boolean;
  lastFightYear?: number;
  seeded?: boolean;
  marksApplied?: boolean;
  collegeLeft?: number;
  notes: string;
}

export type BoutPhase =
  | "offer"
  | "camp"
  | "weigh-in"
  | "fight"
  | "done"
  | "declined"
  | "missed-weight"
  | "cancelled";

export type BoutMethod = "decision" | "ko" | "tko" | "sub" | "dq" | "draw" | "nc";

export interface CombatBout {
  id: string;
  orgId: string;
  eventName: string;
  sport: CombatSport;
  wrestlerId: string;
  opponentName: string;
  opponentId?: string | null;
  promotionId: string | null;
  weight: WeightClass;
  purse: number;
  stipend: number;
  status: BoutPhase;
  offerDaysLeft: number;
  campDaysLeft: number;
  rounds: number;
  result?: "win" | "loss" | "draw" | "nc";
  method?: BoutMethod;
  performance?: number;
  popDelta?: number;
  notes: string;
}

export type DeskEventKind =
  | "gym-injury"
  | "no-show"
  | "backstage-heat"
  | "refuse-job"
  | "want-push"
  | "want-release"
  | "pay-ask"
  | "title-demand"
  | "walkout"
  | "wellness"
  | "car-wreck"
  | "visa"
  | "shoot-promo"
  | "want-time-off"
  | "creative-clash"
  | "skill-jump"
  | "legend-clinic"
  | "indie-date"
  | "japan-excursion"
  | "want-fight"
  | "fan-incident"
  | "drunk-show"
  | "games-window"
  | "mentor"
  | "tv-note"
  | "arrest"
  | "failed-test";

export interface DeskChoice {
  id: string;
  label: string;
  hint: string;
}

export interface DeskEvent {
  id: string;
  kind: DeskEventKind;
  title: string;
  body: string;
  wrestlerId?: string;
  otherId?: string;
  status: "open" | "resolved" | "expired";
  daysLeft: number;
  tone: "good" | "bad" | "neutral";
  choices: DeskChoice[];
  resolvedChoice?: string;
  notes: string;
}

export interface Staffer {
  id: string;
  name: string;
  promotionId: string;
  roles: StaffRole[];
  blurb: string;
  voiceId?: string;
  deskScore?: number;
  deskHot?: number;
  deskCold?: number;
  /** How they call a match. Commentary only. */
  boothTraits?: BoothTrait[];
}

export type NewsDesk = "rumor" | "business" | "results" | "broadcast" | "awards" | "life";

export interface Stats {
  power: number;
  technical: number;
  aerial: number;
  charisma: number;
  stamina: number;
  psychology: number;
  toughness: number;
}

export interface Contract {
  promotionId: string;
  kind: ContractKind;
  exclusive: boolean;
  appearanceFee: number;
  monthlySalary: number;
  merchCut: number;
  perks: ContractPerk[];
  monthsRemaining: number;
  weeksRemaining: number;
  weeklyPay: number;
  startWeek: number;
}

export interface ContractOffer {
  wrestlerId: string;
  kind: ContractKind;
  appearanceFee: number;
  monthlySalary: number;
  merchCut: number;
  perks: ContractPerk[];
  months: number;
  countered: boolean;
  note: string;
  askFee: number;
  askSalary: number;
  askMerch: number;
  askPerks: ContractPerk[];
}

export interface CatchphraseState {
  text: string;
  /** 0–100. Below 25 it's just a line they say. */
  over: number;
  /** Times they've hit it on a decent mic or a hot pose. */
  hits: number;
}

export interface Wrestler {
  id: string;
  name: string;
  ringName: string;
  hometown: string;
  gimmick: string;
  alignment: Alignment;
  style: Style;
  lookId: LookId;
  hue: number;
  gender: Gender;
  tagPartnerId: string | null;
  /** Staffer id (manager / valet). Walks them to the ring. */
  managerId?: string | null;
  portraitId?: string;
  stats: Stats;
  popularity: number;
  momentum: number;
  morale: number;
  condition: number;
  age: number;
  experience: number;
  /** How they got here. Not a skill. Football, gymnastics, catch gym, television. */
  background?: string;
  /** Inches. Create-a-wrestler. Not a skill. */
  heightIn?: number;
  /** Pounds. Create-a-wrestler. Not a skill. */
  weightLb?: number;
  /** What the finisher actually is. The name is `finisher`. */
  finisherMove?: string;
  /** What the signature actually is. The name is `signature`. */
  signatureMove?: string;
  /** Live the Life only. The cards this wrestler takes into a match. */
  ringDeck?: RingDeck;
  /** Card-game archetype. Assigned to every wrestler. */
  cardArchetype?: CardArchetype;
  /** A billed name with a unique deck, art, and combo. */
  keyTalent?: boolean;
  /** Cards this worker owns. Live the Life collection. */
  ownedCardIds?: string[];
  /** Active worker this one is kin to. Superstar only. */
  parentWorkerId?: string;
  /** Companies, belts, awards. Grows as the career does. */
  biography?: Biography;
  finisher: string;
  signature: string;
  catchphrase?: CatchphraseState | null;
  celebrity?: CelebrityState | null;
  contract: Contract;
  injuredWeeks: number;
  /** The part that's taped. Superstar. Cleared when the days run out. */
  hurtPart?: InjuryPart;
  isPlayer: boolean;
  wins: number;
  losses: number;
  draws: number;
  /** Off the books. Obituaries only. */
  dead?: boolean;
  /** In-ring retirement. Still on paper until you cut them. */
  retired?: boolean;
  /** Special attraction. Unsigned veterans the office can still book. */
  legend?: boolean;
  injury?: Injury | null;
  injuryLog?: Injury[];
  /** 0–100. Time away puts rust on them. Matches take it off. */
  ringRust?: number;
  /** Days since they last worked a match or a real angle. */
  idleDays?: number;
  /** Hidden prime. After this age in-ring ability starts coming off. Never show it. */
  peakAge?: number;
  /** 1–12. Birthday. Hidden. */
  bornMonth?: number;
  /** 1–28. Birthday. Hidden. */
  bornDay?: number;
  /** How many times age has taken a bite. */
  peakDeclines?: number;
  /** How they carry themselves. Not a skill. */
  personality?: PersonalityTrait[];
  /** Training gym they're in, if any. */
  gymId?: string | null;
  gymWeeks?: number;
  /** Still in a gym. Not on the market until they graduate. */
  prospect?: boolean;
  sourceGymId?: string | null;
  /** Days left on a picture or a series. Office signed off. */
  mediaOutDays?: number;
  mediaCanWork?: boolean;
  mediaCanAngle?: boolean;
  /** Amateur and pro résumé. Not a skill bar. */
  athletic?: AthleticMark[];
  combat?: CombatCard;
  /** Unsigned athlete looking to learn the hold. */
  athleteJump?: boolean;
  /** Days away from the office. Excursion, visa, suspension, time off. */
  awayDays?: number;
  awayNote?: string;
  /** Popularity in a city the company does not call home. Home number stays `popularity`. */
  areaPop?: Record<string, number>;
  /** Matches banked toward the next point of experience. */
  expBank?: number;
  /** Last week something on the show actually moved them. */
  lastHeatWeek?: number;
  /** Last week their popularity moved. Gains wait a few weeks. */
  lastPopWeek?: number;
  /** Highest pay step already applied. 0–4. */
  payBand?: number;
}

export type TitleTravel = "home" | "family";

export interface Title {
  id: string;
  name: string;
  promotionId: string;
  holderId: string | null;
  /** Tag titles are a team. The partner holds it with holderId. */
  partnerId?: string | null;
  prestige: number;
  weeksHeld: number;
  /** Weeks the office meant this reign to last. The belt can move once this is reached. */
  reignWeeks?: number;
  division: Division;
  /** Home shows only, or parent/developmental shows. */
  travel?: TitleTravel;
}

export interface TitleInvite {
  id: string;
  titleId: string;
  showId: string;
  championId: string | null;
  fromPromoId: string;
  toPromoId: string;
}

export interface Promotion {
  id: string;
  name: string;
  shortName: string;
  size: PromotionSize;
  prestige: number;
  identity: string;
  region: string;
  description: string;
  exclusive: boolean;
  payScale: number;
  rosterIds: string[];
  money: number;
  popularity: number;
  ownerName: string;
  ownerStyle: OwnerStyle;
  bookerName: string | null;
  touring: boolean;
  ticketPrice: number;
  intergender: boolean;
  parentId?: string | null;
  owned?: boolean;
  stipendMonthly?: number;
  allowCoBooker?: boolean;
  /** Year the company opened. History lives in the chronicle. */
  founded?: number;
  /** The show the audience bought. */
  product?: ProductId;
  /** Popularity in a city outside the home region. */
  areaPop?: Record<string, number>;
  /** The head booker's lean, until an owner overwrites it. */
  bookerHabit?: BookerHabit;
  /** booker writes it, owner overwrites every card, or the owner steps in only when they clash. */
  pencil?: PencilMode;
}

export type StarFreedom = "open" | "leeway" | "script";
export type StarAsk = "go-over" | "do-the-job" | "draw" | "talk";
export type StarLine = "fire" | "heat" | "quiet" | "shoot" | "comedy";
export type StarWork = "as-told" | "shine" | "steal" | "sandbag" | "refuse";
export type CardSlot = "curtain-jerker" | "midcard" | "popcorn-slot" | "semi-main" | "main-event";
export type StarStip = "standard" | "no-dq" | "cage" | "submission" | "iron-man" | "loser-leaves-town";

export type TentpoleKind = "supershow" | "round-robin" | "single-elim" | "gauntlet" | "cage-blowoff" | "indie-showcase";

export interface PromotionTentpole {
  id: string;
  name: string;
  /** 1–12. */
  month: number;
  /** Week of that month, 1–4. */
  week: number;
  /** How many weeks it runs. Default 1. The G-Climax is 3. */
  span?: number;
  kind: TentpoleKind;
  payMultiplier: number;
  popMultiplier: number;
  scoutsPresent?: boolean;
}

export interface StarTournament {
  id: string;
  promotionId: string;
  name: string;
  kind: "round-robin" | "single-elim";
  month: number;
  week: number;
  span: number;
  field: string[];
  round: number;
  eliminated: boolean;
}

export type BackstageKind = "court" | "plans" | "vet";

export interface BackstageChoice {
  id: string;
  label: string;
  blurb: string;
}

export interface BackstageBeat {
  id: string;
  kind: BackstageKind;
  title: string;
  body: string;
  who: string;
  /** Locker-room leader, when the boys have you in court. */
  targetId?: string;
  choices: BackstageChoice[];
}

export type StarLeak = "hype" | "bury" | "rumor";

export interface StarBooking {
  id: string;
  promotionId: string;
  showName: string;
  opponentId: string | null;
  kind: "spar" | "match" | "promo";
  ask: StarAsk;
  wanted: StarLine;
  payday: number;
  minutes: number;
  note: string;
  /** The kind of show the pencil was written for. House, television, or a big building. */
  showKind?: ShowKind;
  /** The office assigned it. Passing is a no-show. */
  assigned: boolean;
  /** They said yes to an offered date. */
  accepted?: boolean;
  /** Young boy or enforcer. Soften the leader's rival and do the job. */
  factionJob?: boolean;
  /** Where this match sits on the card. */
  cardSlot?: CardSlot;
  /** The rules of the match. Not the spar/showcase flag on MatchState. */
  stipulation?: StarStip;
  /** Feud blowoff. The office added time. */
  blowoff?: boolean;
  /** They taped a minor injury and worked. */
  taped?: boolean;
  /** Annual show this date belongs to. Empty on a normal loop date. */
  tentpoleId?: string;
  tentpoleName?: string;
  tentpoleKind?: TentpoleKind;
  payMultiplier?: number;
  popMultiplier?: number;
  /** Talent from bigger offices is in the building. */
  scouts?: boolean;
}

export interface StarCall {
  id: string;
  promotionId: string;
  kind: "handshake" | "exclusive-handshake" | "written" | "ironclad";
  monthly: number;
  perks: ContractPerk[];
  daysLeft: number;
  blurb: string;
  /** The office you already work, offering another term. */
  renew?: boolean;
}

export type StarPaperAsk =
  | "handshake"
  | "exclusive-handshake"
  | "written"
  | "ironclad"
  | "creative"
  | "no-job"
  | "raise";

export interface StarPaper {
  id: string;
  promotionId: string;
  ask: StarPaperAsk;
  daysLeft: number;
  blurb: string;
}

export interface StarGearOrder {
  label: string;
  days: number;
}

export type NightStep = "drive" | "building" | "locker" | "gorilla" | "merch" | "payout" | "cards";

export type VenueLook = "hall" | "armory" | "rec" | "gym" | "studio";

export interface StarNight {
  step: NightStep;
  promotionId: string;
  town: string;
  hall: string;
  venue: VenueLook;
  miles: number;
  gas: number;
  food: number;
  paidRoad: boolean;
  merch: number;
  shirts: number;
  shorted: number;
  payday: number;
  quality: number;
  cardOffer: string[];
  talkWho: string;
  talkLine: string;
}

export interface StarDebrief {
  rating: string;
  quality: number;
  won: boolean;
  finish: string;
  showName: string;
  opponent: string;
  payday: number;
  town?: string;
  miles?: number;
  gas?: number;
  food?: number;
  merch?: number;
  shirts?: number;
  shorted?: number;
  agent: string;
  agentRole: string;
  agentLine: string;
  office: string;
  officeRole: string;
  officeLine: string;
  creditsEarned?: number;
  karmaDelta?: number;
}

export type StarFeudPhase = "spark" | "build" | "go-home" | "blowoff";

export type StarLife = "school" | "indie" | "developmental" | "main";

export type FactionRole = "young-boy" | "enforcer" | "co-leader" | "leader";

export interface StarRelation {
  /** -100 to 100. How they feel about working you. */
  bond: number;
  /** Permanent. -8 to 10. Set the first time you work them. */
  chemistry: number;
  matches: number;
}

export interface StarFaction {
  name: string;
  leaderId: string;
  role: FactionRole;
}

export interface StarFactionOffer {
  id: string;
  leaderId: string;
  name: string;
  role: FactionRole;
  daysLeft: number;
  blurb: string;
}

export interface StarNextDeal {
  promotionId: string;
  kind: "handshake" | "exclusive-handshake" | "written" | "ironclad";
  monthly: number;
  perks: ContractPerk[];
}

export interface StarFeud {
  opponentId: string;
  heat: number;
  /** Program week, 1 through totalWeeks. */
  week: number;
  totalWeeks: number;
  phase: StarFeudPhase;
  history: string[];
  /** Day stamp when this program week started. */
  anchor: number;
}

export interface StarFile {
  trust: number;
  schoolDays: number;
  indieDates: number;
  workedToday: boolean;
  trainedToday: boolean;
  /** Morning action already spent. The night is the match. */
  morningSpent: boolean;
  askedMonth: number;
  booking: StarBooking | null;
  calls: StarCall[];
  last: { title: string; body: string } | null;
  /** What you're wearing. Not a skill. */
  gear: string;
  gearOrder: StarGearOrder | null;
  /** Week number of the last class. */
  lastClassWeek: number;
  paper: StarPaper | null;
  debrief: StarDebrief | null;
  /** Days before this office will hear another opponent. */
  pitchQuiet?: number;
  /** Heat with the boys. Zero is fine. High means the locker room is done with you. */
  boys?: number;
  /** A program with one name. Empty when you are not in one. */
  feud?: StarFeud | null;
  /** One record per worker. Not the locker room. */
  relations?: Record<string, StarRelation>;
  /** Empty when you are on your own. */
  faction?: StarFaction | null;
  /** Sitting on the Calls tab. */
  factionOffer?: StarFactionOffer | null;
  /** Signed elsewhere. Starts when this paper runs out. */
  nextDeal?: StarNextDeal | null;
  /** Backstage, between the morning and the bell. One choice. */
  beat?: BackstageBeat | null;
  /** Bracket or block. Empty outside the tentpole weeks. */
  tournament?: StarTournament | null;
  /** Days until the sheets will take another call. */
  leakQuiet?: number;
  /** Days the rival offices are more likely to call. */
  leakBoost?: number;
  /** Last match, not the last promo. The sheets ask. */
  lastQuality?: number;
  /** Pack currency. Earned by following the sheet. */
  credits?: number;
  /** -100 to 100. Going into business for yourself spends it. */
  karma?: number;
  packsOpened?: number;
  /** One bell. Set when the sheet changes and you call it in the ring. */
  ringFreedom?: StarFreedom;
  /** Days since the last worked date. Towns forget a quiet phone. */
  roadQuiet?: number;
  /** The show night, from the drive to the envelope. */
  night?: StarNight | null;
  /** Opening scene from the life you walked in with. Empty after you hear it. */
  opening?: { title: string; body: string } | null;
}

export interface BookingOffer {
  id: string;
  promotionId: string;
  showName: string;
  opponentId: string;
  stipulation: Stipulation;
  titleId: string | null;
  payday: number;
  week: number;
  prestige: number;
  assigned: boolean;
}

export interface NewsItem {
  id: string;
  week: number;
  year: number;
  headline: string;
  body: string;
  kind: "match" | "title" | "signing" | "injury" | "rumor" | "player" | "tv" | "business" | "awards" | "event" | "contract" | "life" | "scandal" | "obit";
  source?: string;
  desk?: NewsDesk;
}

export interface WeekReport {
  week: number;
  year: number;
  headlines: string[];
  playerSummary: string;
  moneyDelta: number;
  popDelta: number;
  statGains?: Partial<Stats>;
}

export interface LastAct {
  kind: "match" | "train" | "rest" | "hang" | "graduate" | "sign";
  summary: string;
  opponentId?: string;
  won?: boolean;
}

export interface LogLine {
  id: string;
  text: string;
  beat: "neutral" | "good" | "bad" | "big";
}

export interface MatchFighter {
  wrestlerId: string;
  health: number;
  stamina: number;
  heat: number;
  momentum: number;
  dazed: boolean;
  offense: number;
}

export interface MatchAnim {
  kind:
    | "idle"
    | "charge"
    | "hit"
    | "taunt"
    | "pin"
    | "hold"
    | "finisher"
    | "kickout"
    | "reverse";
  actor: "player" | "opponent";
  impact: number;
}

export interface MatchTutorial {
  step: 0 | 1 | 2 | 3 | 4;
  dismissed: boolean;
}

export interface MatchState {
  promotionId: string;
  showName: string;
  stipulation: Stipulation;
  titleId: string | null;
  player: MatchFighter;
  opponent: MatchFighter;
  crowd: number;
  turn: "player" | "opponent";
  log: LogLine[];
  anim: MatchAnim;
  over: boolean;
  winnerId: string | null;
  finish: "pin" | "submit" | "ko" | "draw" | null;
  quality: number;
  nearFalls: number;
  payday: number;
  waiting: boolean;
  tutorial: MatchTutorial | null;
  /** Superstar only. The finish the office asked for. */
  bookedFinish?: StarAsk | null;
  /** Superstar only. A live call, not a turn-based fight. */
  call?: LiveCall;
  /** Superstar only. A three-beat promo, not a match. */
  promo?: LivePromo;
}

export type RingSpot =
  | "lockup"
  | "shine"
  | "heat"
  | "chain"
  | "hope"
  | "rest"
  | "high-spot"
  | "near-fall"
  | "color"
  | "bit"
  | "signature";

export type RingAct = "shine" | "cutoff" | "heat" | "hope" | "comeback" | "false";

export type RingControl = "you" | "opponent" | "fifty-fifty";
export type RingPosition = "center" | "corner" | "ropes" | "apron" | "floor" | "top-rope";
export type OpponentState = "fresh" | "standing" | "grounded" | "cornered" | "dazed";
export type FlowKind =
  | "setup-mat"
  | "setup-corner"
  | "setup-apron"
  | "setup-ropes"
  | "setup-floor"
  | "setup-top"
  | "payoff-limb"
  | "payoff-corner"
  | "payoff-dazed"
  | "signature"
  | "finisher"
  | "feed"
  | "bump"
  | "sell-limb"
  | "hope"
  | "fire-up"
  | "no-sell"
  | "trade"
  | "chain"
  | "duck-ropes"
  | "cheap";

export interface PinAttempt {
  by: "you" | "opponent";
  moveUsed: string;
  danger: number;
  count: 0 | 1 | 2 | 3;
}

export type RingLimb = "arm" | "knee" | "back" | "ribs";

export type HeatWord = "real" | "cheap" | "nuclear";

export type SpotCategory = "chain" | "limb" | "high-spot" | "heat-tactic" | "signature" | "rest-hold";

export type RingCardKind = "attack" | "showtime" | "defense";
export type RingCardSubtype = "standard" | "high-risk" | "momentum";
export type RingCardSlot = "basic" | "signature" | "finisher";

/** Live the Life deck. Booker matches do not use this. */
export interface RingDeck {
  basic: string[];
  signatures: string[];
  finisher: string;
}

export type ExecutionStance = "by-the-book" | "lay-it-in" | "work-light";

export interface SpotCard {
  id: string;
  title: string;
  category: SpotCategory;
  /** Base wind. Stance changes it when the card is played. */
  windCost: number;
  /** Base voltage. Stance and a sympathy coil change it when the card is played. */
  voltageDelta: number;
  /** Base botch chance, 0–1. Stance, wind, and green change it when the card is played. */
  botchChance: number;
  /** This limb card is the pre-bell target. */
  limbBonus: boolean;
  /** The spot they walked before the bell. */
  walked?: boolean;
  /** Script, and you don't have the match. The agent called this one. */
  called?: boolean;
  /** This payoff fits the ring right now. */
  hot?: boolean;
  /** What the card does to the ring, not just the grade. */
  flow?: FlowKind;
  spot: RingSpot;
  /** Live the Life card kind. Absent on the older flow hand. */
  kind?: RingCardKind;
  subtype?: RingCardSubtype;
  slot?: RingCardSlot;
  blurb?: string;
  cardKey?: string;
  /** False when the ring is not ready for this card. It stays in hand. */
  playable?: boolean;
  lock?: string;
}

export interface CallChoice {
  id: string;
  label: string;
  blurb: string;
  /** Limb is a plan for this spot. Craft is once in the match. Stance stays up. A card is the spot. */
  tone?: "limb" | "craft" | "stance" | "card" | "broken";
  on?: boolean;
}

export interface LivePromo {
  /** 1 the hook, 2 the trade, 3 the button. */
  beat: 1 | 2 | 3;
  crowd: number;
  askedLine: StarLine;
  opponentId?: string;
  scriptFollowed: boolean;
  log: string[];
  choices: CallChoice[];
  freedom: StarFreedom;
  productId: ProductId;
  trustDelta: number;
  boysDelta: number;
  popDelta: number;
  conditionDelta: number;
  /** They stepped off the bullet. Reckless lines are open. */
  scriptBroken: boolean;
  over: boolean;
  /** Sell their line. Starts a program if there isn't one. */
  openProgram: boolean;
  /** Added to the program's heat when the mic is over. */
  feudBump: number;
  button: "" | "line" | "shoot" | "brawl";
}

export interface CallBeat {
  kind: "perform" | "call" | "fix" | "script" | "choose" | "improv";
  spot: RingSpot;
  act?: RingAct;
  job?: string;
  from?: string;
}

export interface LiveCall {
  mode: "rehearsed" | "called" | "hole";
  roomLine: string;
  /** Open story chapter for tonight, when the match is the program. */
  storyLine?: string;
  pbp: string;
  color: string | null;
  voiceId: string;
  colorVoiceId: string | null;
  finishAsk: "go-over" | "do-the-job" | "draw";
  productId: ProductId;
  /** Home office. Picks the booth. */
  promoId?: string;
  minutes: number;
  place: string;
  beats: CallBeat[];
  cursor: number;
  pending: string[];
  revealed: string[];
  phase: "talking" | "perform" | "call" | "fix" | "choose" | "improv" | "finish" | "over";
  choices: CallChoice[];
  quality: number;
  crowd: number;
  blown: boolean;
  finishing: boolean;
  caller: "you" | "them" | "office";
  callerName: string;
  /** Who works the heat. The heel, or the veteran when nobody is a heel. */
  controlId: string;
  youSide: "face" | "heel" | "peer";
  /** The limb the heat is on. */
  limb: RingLimb;
  /** 100 is fresh. Under 36, you're blown up. */
  wind: number;
  /** Real heat, cheap heat, or nuclear. Nuclear sticks. */
  heatWord: HeatWord;
  /** Locker-room bill for this match. Applied when the bell is over. */
  boysDelta: number;
  shape: string;
  instruction: string;
  instructionFrom: string;
  /** Set when the pending lines should open a botch fix instead of the next spot. */
  after: "" | "fix";
  conduct: number;
  covered: boolean;
  hadAccident: boolean;
  /** How long they stayed on the limb. 3 is a full program. */
  limbWork?: number;
  /** Plan for this spot. Does not call the spot by itself. */
  limbIntent?: "" | "work" | "pop";
  /** They left the limb for a pop. */
  forgotLimb?: boolean;
  /** The opponent missed a spot. A receipt is legal. */
  oppBotched?: boolean;
  /** A long match, or the big building. Color pays off. */
  mainEvent?: boolean;
  /** Where the match sat. Curtain jerkers start cold. */
  cardSlot?: CardSlot;
  /** Rules for this bell. */
  starStip?: StarStip;
  /** Popcorn slot still owes the opening. Cleared after the first spot. */
  popcornDebt?: boolean;
  /** Near-falls and false finishes already spent. */
  falseFinishes?: number;
  /** Opener went to a second false finish. The agent will say so. */
  openerPenalized?: boolean;
  /** Dollars off the payoff. No-DQ and cage do not bill these. */
  dqFine?: number;
  /** Working hurt. Wind is capped. The limb is the injury. */
  taped?: boolean;
  /** Gauntlet. Stage advances as the match is used up. */
  gauntlet?: { stage: number; stages: number };
  usedPowder?: boolean;
  usedColor?: boolean;
  usedReceipt?: boolean;
  /** The next act is yours to call, even if they had the match. */
  receiptNext?: boolean;
  finishCall?: "" | "business" | "protect" | "audible" | "shoot";
  trustDelta?: number;
  conditionCost?: number;
  freedom?: StarFreedom;
  youLead?: boolean;
  /** Television or a big building. Color is allowed. */
  bigShow?: boolean;
  showKind?: ShowKind;
  /** Locker-room heat walking in. Not the bill from this match. */
  locker?: number;
  /** Chemistry with this opponent. Already in the quality. */
  chemistry?: number;
  /** They came in cold. One act, they make you pay. */
  grudge?: "" | "sandbag" | "stiff";
  grudgeSpent?: boolean;
  /** Bond is high enough that they cover one miss. */
  allyCover?: boolean;
  allyUsed?: boolean;
  /** You covered their miss. Bond moves after the bell. */
  bondCover?: boolean;
  /** How you're hitting the spots. Stays up until you change it. */
  stance?: ExecutionStance;
  /** 0–100. Not the crowd number. The crowd still moves with it. */
  voltage?: number;
  /** Limb cards on the target. 4 is a full program. Pays at the false finish or the finish. */
  limbStacks?: number;
  /** Heat drawn. Hope and the comeback spend it. */
  coil?: number;
  /** The limb already paid. */
  stacksPaid?: boolean;
  /** Cards currently in hand. Live the Life draws these from the deck. */
  hand?: SpotCard[];
  /** Cursor the hand was dealt for. */
  handBeat?: number;
  /** Shuffled card keys still in the deck. */
  drawPile?: string[];
  /** Card keys already played this match. */
  discardPile?: string[];
  /** Last card played, for the ring animation. */
  lastPlay?: { title: string; kind?: RingCardKind; flow?: FlowKind; n: number };
  /** A spot just came apart. The next choice is a cover, not the next act. */
  broken?: boolean;
  /** Voltage the break took. A shoot exchange in the right town can put it back. */
  botchDrop?: number;
  /** They skipped the rest of the match. */
  rushed?: boolean;
  /** Minutes already worked. */
  elapsedMinutes?: number;
  /** Minutes on the sheet. */
  bookedMinutes?: number;
  /** Who is working on top. */
  control?: RingControl;
  /** Where the bodies are. */
  position?: RingPosition;
  /** The opponent, not you. */
  opponentState?: OpponentState;
  /** Babyface fire. Built underneath. Spent on a comeback or a kick at one. */
  fire?: number;
  /** Connected moves in this run. Three is a voltage burst. */
  comboChain?: string[];
  /** Card keys in the current combo, for named key-talent sequences. */
  comboKeys?: string[];
  /** You called a finish the sheet did not give you. */
  wentIntoBusiness?: boolean;
  /** A cover or a hold is live. The match is not over until the count is. */
  pinAttempt?: PinAttempt;
  /** Next offense spots don't spend gas. Set by firing up. */
  freeWind?: number;
  /** Beats dealt. Not the act checklist. */
  flowBeat?: number;
  /** How long you've been on top without feeding. */
  topBeats?: number;
  /** Final three minutes. */
  goingHome?: boolean;
  /** The underneath attack already hit the log. */
  attackLogged?: boolean;
  /** Show the attack line, then deal the selling cards. */
  resumeBeat?: boolean;
  /** After these lines, open a cover. */
  pendingPin?: "you" | "opponent";
}

export interface CreateDraft {
  name: string;
  ringName: string;
  hometown: string;
  gimmick: string;
  alignment: Alignment;
  style: Style;
  lookId: LookId;
  finisher: string;
  signature: string;
  flex: Partial<Stats>;
}

export interface PendingContract {
  promotionId: string;
  exclusive: boolean;
  weeks: number;
  weeklyPay: number;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  region: string;
  capacity: number;
  cost: number;
  quality: number;
}

export interface Broadcaster {
  id: string;
  name: string;
  kind: BroadcasterKind;
  size: "local" | "regional" | "national" | "global";
  coverage: string[];
  prestige: number;
  payout: number;
  timeslots: Timeslot[];
  notes: string;
  ownedBy?: string | null;
  operatingCost?: number;
}

export interface BroadcastDeal {
  id: string;
  broadcasterId: string;
  promotionId: string;
  kind: BroadcasterKind;
  status: DealStatus;
  showKind: ShowKind;
  timeslot: Timeslot | null;
  weeksRemaining: number;
  weeklyPayout: number;
  coverage: string[];
  minRating: number;
  notes: string;
}

export interface RecurringTv {
  id: string;
  promotionId: string;
  name: string;
  weekday: number;
  length: number;
  intent: ShowIntent;
  timeslot: Timeslot;
  dealId: string | null;
  venueId: string;
}

export interface Segment {
  id: string;
  kind: SegmentKind;
  name: string;
  workerIds: string[];
  minutes: number;
  winnerId: string | null;
  titleId: string | null;
  stipulation: string;
  angleType?: AngleType;
  /** Why this segment is on the card. Matches have matchAim; angles have this. */
  angleAim?: AngleAim;
  announced: boolean;
  division: Division;
  matchAim?: MatchAim;
  agentPlan?: AgentPlan[];
  /** Booked spots. The recap tries to hit them. */
  spots?: MatchSpotKind[];
  /** Picture or series being plugged this segment. */
  plugId?: string;
}

export interface Show {
  id: string;
  promotionId: string;
  name: string;
  kind: ShowKind;
  intent: ShowIntent;
  year: number;
  month: number;
  day: number;
  venueId: string;
  dealId: string | null;
  recurringId: string | null;
  ticketPrice: number;
  segments: Segment[];
  booked: boolean;
  announced: boolean;
  ran: boolean;
  partnerId?: string | null;
  finale?: boolean;
  /** Overseas swing. City name. Television, a live date, and the pay-per-view. */
  abroad?: string;
  /** Why the winners were penciled, if the office filled the card. */
  pencil?: string;
}

export interface OwnerGoal {
  id: string;
  kind: GoalKind;
  text: string;
  target: number;
  workerId?: string;
  rivalId?: string;
  farmId?: string;
  titleId?: string;
  source?: "parent" | "owner" | "office";
  deadlineMonth: number;
  progress: number;
}

export type MailKind = "offer" | "request" | "office";
export type CelebrityTier = "A" | "B" | "C" | "D" | "Fad";
export type CelebrityField =
  | "action"
  | "music"
  | "combat-sports"
  | "television"
  | "internet"
  | "athlete"
  | "radio"
  | "influencer";
export type CelebrityDealKind = "one-shot" | "guest-run" | "ambassador" | "committed";
export type JointStance = "put-them-over" | "insist" | "split" | "walk";

export interface CelebrityState {
  tier: CelebrityTier;
  field: CelebrityField;
  dealKind: CelebrityDealKind | null;
  appearancesLeft: number;
  blockedWeekdays: number[];
  committed: boolean;
  canCommit: boolean;
  fame: number;
}

export interface JointTalk {
  id: string;
  showId: string;
  segmentId: string;
  hostPromoId: string;
  guestPromoId: string;
  hostWorkerIds: string[];
  guestWorkerIds: string[];
  guestWants: string | null;
  stance: JointStance | null;
  resolved: boolean;
  guestLine: string;
}

export interface Memo {
  id: string;
  from: string;
  week: number;
  year: number;
  month: number;
  day: number;
  title: string;
  body: string;
  preview: string;
  tone: "neutral" | "good" | "bad";
  kind: MailKind;
  read: boolean;
  wrestlerId?: string;
  promoId?: string;
  pitchId?: string;
  raidId?: string;
  projectId?: string;
  boutId?: string;
  eventId?: string;
}

export interface AgentNote {
  text: string;
  tone: "good" | "bad" | "neutral";
}

export interface SegmentResult {
  segmentId: string;
  name: string;
  rating: number;
  notes: string;
  playByPlay: string[];
  finish: string;
  finishKind: string;
  crowd: number;
  agentNotes: AgentNote[];
  workerIds: string[];
  winnerId: string | null;
  titleId: string | null;
  kind: SegmentKind;
  minutes: number;
  division: Division;
  matchAim?: MatchAim;
  agentPlan?: AgentPlan[];
  spotsHit?: MatchSpotKind[];
  /** Spots the office booked. Recap hits live on spotsHit. */
  spots?: MatchSpotKind[];
  angleType?: AngleType;
  angleAim?: AngleAim;
}

export interface ShowReport {
  showId: string;
  showName: string;
  kind: ShowKind;
  year: number;
  month: number;
  day: number;
  venueName: string;
  promoName: string;
  rating: number;
  attendance: number;
  capacity: number;
  viewers: number;
  gate: number;
  merch: number;
  tvMoney: number;
  costs: number;
  payroll: number;
  profit: number;
  popDelta: number;
  segments: SegmentResult[];
  headlines: string[];
  ownerNote: string | null;
}

export interface BookerSetup {
  playerName: string;
  role: PlayerRole;
  companyId: string;
}

export type PitchKind =
  | "self-push"
  | "gimmick"
  | "catchphrase"
  | "put-over"
  | "title-shot"
  | "turn"
  | "tag"
  | "moves"
  | "feud";
export type PitchStatus = "open" | "accepted" | "passed";

export interface CreativePitch {
  id: string;
  wrestlerId: string;
  kind: PitchKind;
  title: string;
  body: string;
  week: number;
  targetId?: string;
  proposed?: Partial<{
    ringName: string;
    gimmick: string;
    alignment: Alignment;
    lookId: LookId;
    finisher: string;
    signature: string;
    catchphrase: string;
  }>;
  status: PitchStatus;
}

export interface RaidOffer {
  id: string;
  wrestlerId: string;
  fromPromoId: string;
  kind: ContractKind;
  appearanceFee: number;
  monthlySalary: number;
  merchCut: number;
  perks: ContractPerk[];
  months: number;
  week: number;
  daysLeft: number;
  rumor: string;
}

export interface GimmickDraft {
  ringName: string;
  gimmick: string;
  alignment: Alignment;
  lookId: LookId;
  finisher: string;
  signature: string;
  catchphrase: string;
}

export type StoryKind = "personal" | "title" | "brand" | "road" | "face" | "heel" | "turn" | "legend" | "return";
export type StoryRole = "face" | "heel" | "legend" | "return";
export type StoryChapter = "spark" | "build" | "turn" | "go-home" | "blowoff" | "aftermath";

export interface StoryFact {
  year: number;
  week: number;
  beat: string;
  text: string;
}

export interface StoryChoice {
  id: string;
  label: string;
  note: string;
}

export interface StoryAsk {
  storyId: string;
  who: string;
  line: string;
  choices: StoryChoice[];
}

export interface StoryFile {
  id: string;
  promotionId: string;
  kind: StoryKind;
  name: string;
  premise: string;
  stakes: string;
  question: string;
  chapter: StoryChapter;
  heat: number;
  freshness: number;
  kayfabe: string;
  sideA: string[];
  sideB: string[];
  facts: StoryFact[];
  titleId: string | null;
  brandFrom: string | null;
  brandTo: string | null;
  /** Face, heel, legend, or return. Empty when the story is open to either side. */
  role?: StoryRole | null;
  yearStarted: number;
  weekStarted: number;
  lastAdvanceYear: number;
  lastAdvanceWeek: number;
  weeksQuiet: number;
  ended: boolean;
  endNote?: string;
  playerInvolved: boolean;
  pendingAsk: StoryAsk | null;
  cooldowns: Record<string, number>;
}

export interface StoryWatch {
  titles: Record<string, string | null>;
  titlePartners: Record<string, string | null>;
  products: Record<string, string>;
  brandYear: Record<string, number>;
  /** Cheers are positive. Boos are negative. */
  crowd: Record<string, number>;
  /** Weeks the building has reacted against the booked alignment. */
  wrongWeeks: Record<string, number>;
  injured: Record<string, number>;
  pop: Record<string, number>;
  lastTurn: Record<string, number>;
}

export type FeudShape = "singles" | "tag" | "trios" | "womens" | "mixed";
export type FeudRole = "major" | "support";
export type FeudOrigin = "booked" | "organic" | "pitch" | "desk";
export type FeudSide = "a" | "b" | "c";
export type FeudTemp = "ice" | "cold" | "building" | "hot" | "white-hot";

export interface FeudMember {
  wrestlerId: string;
  role: FeudRole;
  side: FeudSide;
  segments: number;
}

export type FeudBeat =
  | "put-over-a"
  | "put-over-b"
  | "keep-strong"
  | "heat-a"
  | "heat-b"
  | "blow-off"
  | "hold";

export type MatchSpotKind =
  | "stolen-finish"
  | "blood"
  | "shine"
  | "heat"
  | "hope"
  | "false-finish"
  | "ref-bump"
  | "interference"
  | "post-match"
  | "no-sell"
  | "title-tease";

export interface FeudDirection {
  week: number;
  beat: FeudBeat;
  note: string;
  matchAim: MatchAim;
  agentPlan: AgentPlan[];
  winnerSide: FeudSide | "split" | null;
  spots?: MatchSpotKind[];
}

export interface Feud {
  id: string;
  promotionId: string;
  name: string;
  blurb: string;
  shape: FeudShape;
  origin: FeudOrigin;
  heat: number;
  freshness: number;
  members: FeudMember[];
  titleId: string | null;
  weekStarted: number;
  lastAdvanceWeek: number;
  showsSinceAdvance: number;
  showsSinceHeatMove: number;
  advances: number;
  winsA: number;
  winsB: number;
  ended: boolean;
  endedWeek?: number;
  endNote?: string;
  bookerId?: string | null;
  producerId?: string | null;
  direction?: FeudDirection | null;
  minor?: boolean;
}

export type DeskPitchKind = "storyline" | "direction";

export interface DeskPitch {
  id: string;
  staffId: string;
  kind: DeskPitchKind;
  feudId?: string;
  title: string;
  body: string;
  draft?: FeudDraft;
  direction?: FeudDirection;
  week: number;
  status: "open" | "taken" | "passed";
  minor?: boolean;
}

export interface FeudDraft {
  name: string;
  shape: FeudShape;
  sideA: string[];
  sideB: string[];
  titleId: string | null;
}

export interface CareerStint {
  promotionId: string;
  name: string;
  fromYear: number;
  toYear: number | null;
  note?: string;
}

export type CareerMarkKind = "title" | "award" | "signing" | "release" | "debut" | "show" | "injury";

export interface CareerMark {
  year: number;
  month: number;
  kind: CareerMarkKind;
  text: string;
}

export interface Biography {
  stints: CareerStint[];
  marks: CareerMark[];
  blurb: string;
}

export interface PleSlot {
  id: string;
  promotionId: string;
  month: number;
  name: string;
  finale?: boolean;
}

export type AwardKind = "wrestler" | "womens" | "match" | "feud" | "improved" | "rookie" | "mic";

export interface AwardRecord {
  id: string;
  year: number;
  promotionId: string;
  kind: AwardKind;
  winnerId: string | null;
  label: string;
  note: string;
  matchName?: string;
}

export interface YearMatch {
  showId: string;
  showName: string;
  promotionId: string;
  name: string;
  rating: number;
  workerIds: string[];
  winnerId: string | null;
  week: number;
  month: number;
  year: number;
  /** Television or pay-per-view. House matches are not kept for the year-end match. */
  kind?: ShowKind;
}

export interface YearWorker {
  wrestlerId: string;
  startPop: number;
  appearances: number;
  wins: number;
  losses: number;
  bestMatch: number;
}

export interface YearBook {
  year: number;
  matches: YearMatch[];
  workers: Record<string, YearWorker>;
}

export type BondKind =
  | "dating"
  | "married"
  | "best-friend"
  | "friend"
  | "respect"
  | "rival"
  | "hatred"
  | "family";

export interface Bond {
  id: string;
  a: string;
  b: string;
  kind: BondKind;
  heat: number;
  sinceYear: number;
  known: boolean;
}

export type LifeKind =
  | "dating"
  | "breakup"
  | "charity"
  | "scandal"
  | "arrest"
  | "death"
  | "tribute"
  | "health"
  | "family"
  | "social";

export interface LifeBeat {
  id: string;
  year: number;
  week: number;
  kind: LifeKind;
  wrestlerIds: string[];
}

export type HaltKind = "raid" | "jump" | "talk-ask" | "death" | "scandal" | "injury" | "walkout";

export interface HaltNote {
  kind: HaltKind;
  title: string;
  body: string;
  wrestlerId?: string;
}

export interface TalkWindow {
  id: string;
  wrestlerId: string;
  promotionId: string;
  daysLeft: number;
  asked: boolean;
  askNote?: string;
  status: "open" | "closed";
}

export type TagKind = "permanent" | "unit" | "individuals";

export interface TagTeam {
  id: string;
  name: string;
  promotionId: string;
  a: string;
  b: string;
  kind: TagKind;
  finisher: string;
  experience: number;
  chemistry: number;
  specialist: boolean;
  active: boolean;
  formedWeek: number;
  formedYear: number;
}

export type StableKind = "faction" | "brotherhood" | "cult" | "gang" | "alliance";

export type StableRole =
  | "leader"
  | "deputy"
  | "heir"
  | "member"
  | "muscle"
  | "lackey"
  | "fodder"
  | "support";

export interface StableMember {
  wrestlerId: string;
  role: StableRole;
}

export interface Stable {
  id: string;
  name: string;
  promotionId: string;
  kind: StableKind;
  equal: boolean;
  members: StableMember[];
  chemistry: number;
  active: boolean;
  formedWeek: number;
  formedYear: number;
  managerId?: string | null;
}

export interface TagDraft {
  name: string;
  a: string;
  b: string;
  kind: TagKind;
  finisher: string;
}

export interface StableDraft {
  name: string;
  kind: StableKind;
  equal: boolean;
  members: StableMember[];
  managerId?: string | null;
}

export type InjuryGrade = "niggle" | "minor" | "moderate" | "serious" | "severe" | "career";
export type InjuryPart =
  | "head"
  | "neck"
  | "back"
  | "shoulder"
  | "arm"
  | "elbow"
  | "wrist"
  | "hand"
  | "ribs"
  | "body"
  | "knee"
  | "leg"
  | "ankle"
  | "foot"
  | "groin";
export type InjuryStatus = "out" | "limited" | "surgery" | "retired" | "healed";

export interface InjuryKind {
  id: string;
  name: string;
  part: InjuryPart;
  grade: InjuryGrade;
  minDays: number;
  maxDays: number;
  surgery: boolean;
  surgeryRisk: number;
  canWork: boolean;
  canAngle: boolean;
  careerChance: number;
}

export interface Injury {
  id: string;
  wrestlerId: string;
  kindId: string;
  name: string;
  part: InjuryPart;
  grade: InjuryGrade;
  daysTotal: number;
  daysLeft: number;
  daysServed: number;
  canWork: boolean;
  canAngle: boolean;
  surgeryOffered: boolean;
  surgeryRisk: number;
  surgeryDone: boolean;
  surgeryOutcome?: "pending" | "success" | "fail" | "none";
  careerEnding: boolean;
  retired: boolean;
  variance: "fast" | "on-time" | "slow";
  status: InjuryStatus;
  sourceShowId?: string;
  sourceShowName?: string;
  startedYear: number;
  startedMonth: number;
  startedDay: number;
}

export interface PastReign {
  titleId: string;
  titleName: string;
  holder: string;
  holderId: string | null;
  fromYear: number;
  toYear: number | null;
}

export interface PastLine {
  year: number;
  headline: string;
  body: string;
}

export interface PastTape {
  id: string;
  name: string;
  year: number;
  month: number;
  rating: number;
  blurb: string;
  workers: string[];
}

export interface CompanyPast {
  promotionId: string;
  founded: number;
  reigns: PastReign[];
  lines: PastLine[];
  tapes: PastTape[];
}

export interface PressState {
  filed: string[];
  recordsApplied: boolean;
  /** Bumps when the simulated past is rebuilt. Not a save version. */
  historyRev?: number;
}

export interface CircuitChronicle {
  companies: Record<string, CompanyPast>;
}

/** A name the building still reacts to. Optional on old saves. */
export interface LegendMark {
  wrestlerId: string;
  promotionId: string;
  score: number;
  peak: number;
  sinceYear: number;
  lastYear: number;
  note: string;
}

/** A program the crowd has not forgotten. */
export interface RivalMemory {
  id: string;
  promotionId: string;
  a: string;
  b: string;
  heat: number;
  matches: number;
  best: number;
  /** They got a finish while it was still hot. */
  blowoff: boolean;
  /** It ended, or never peaked, without the finish. */
  unfinished: boolean;
  year: number;
  week: number;
  name: string;
}

/** A show, title change, or program on the company file. Optional on old saves. */
export interface HistoryEvent {
  id: string;
  promotionId: string;
  year: number;
  month: number;
  kind: "show" | "title" | "program";
  title: string;
  body: string;
  heat: number;
  names: string[];
}

export interface LegacyBook {
  legends: LegendMark[];
  rivals: RivalMemory[];
  seeded: boolean;
  /** Bumps when the opening book is rebuilt. Not a save version. */
  pass?: number;
  events?: HistoryEvent[];
  /** Year this office's book starts. */
  opened?: number;
}

export interface GameSave {
  version: number;
  mode: GameMode;
  seed: number;
  week: number;
  year: number;
  month: number;
  day: number;
  dayPhase: DayPhase;
  runCursor: number;
  money: number;
  playerId: string;
  playerName: string;
  role: PlayerRole;
  companyId: string;
  ownerHappiness: number;
  showBudget: number;
  phase: CareerPhase;
  schoolProgress: number;
  schoolGraduated: boolean;
  wrestlers: Record<string, Wrestler>;
  staff: Record<string, Staffer>;
  promotions: Record<string, Promotion>;
  titles: Record<string, Title>;
  news: NewsItem[];
  offers: BookingOffer[];
  report: WeekReport | null;
  pendingContract: PendingContract | null;
  match: MatchState | null;
  screen: Screen;
  restStreak: number;
  spot: SpotId;
  mapId: MapId;
  worldX: number;
  worldY: number;
  facing: number;
  relations: Record<string, number>;
  lastAct: LastAct | null;
  introSeen: boolean;
  venues: Record<string, Venue>;
  broadcasters: Record<string, Broadcaster>;
  deals: Record<string, BroadcastDeal>;
  tvShows: Record<string, RecurringTv>;
  shows: Show[];
  goals: OwnerGoal[];
  memos: Memo[];
  showReport: ShowReport | null;
  editingShowId: string | null;
  fired: boolean;
  negotiation: ContractOffer | null;
  theme: UiTheme;
  pitches: CreativePitch[];
  raids: RaidOffer[];
  feuds: Feud[];
  deskPitches: DeskPitch[];
  promoRelations: Record<string, number>;
  jointTalks: JointTalk[];
  pleSlots: Record<string, PleSlot>;
  yearBook: YearBook;
  awards: AwardRecord[];
  bonds: Bond[];
  lifeLog: LifeBeat[];
  talkWindows: TalkWindow[];
  halt: HaltNote | null;
  tagTeams: TagTeam[];
  stables: Stable[];
  titleInvites: TitleInvite[];
  gyms: Record<string, TrainingGym>;
  pipelines: TalentPipeline[];
  nextProspect: number;
  studios: Record<string, Studio>;
  mediaProjects: Record<string, MediaProject>;
  mediaCredits: MediaCredit[];
  combatOrgs: Record<string, CombatOrg>;
  combatBouts: CombatBout[];
  deskEvents: DeskEvent[];
  /** Menu career. Null in a booker game. */
  star: StarFile | null;
  /** The sheets: what they've already printed, so they don't print it twice. */
  press?: PressState;
  /** Simulated years before the player walked in. */
  chronicle?: CircuitChronicle;
  /** Names and programs the buildings still react to. */
  legacy?: LegacyBook;
  /** One jump off the player's roster already happened this month. `year-month`. */
  jumpMonth?: string;
  /** The chair. Optional so an older book still loads. */
  skills?: ChairSkills;
  /** Story files the buildings remember. Optional on old saves. */
  stories?: StoryFile[];
  /** Last seen champions and products, so a change can start a story. */
  storyWatch?: StoryWatch;
}

export type BattleCommand = "fight" | "skill" | "psych" | "finish";

export interface BattleSkill {
  id: CombatMove;
  command: BattleCommand;
  label: string;
  hint: string;
  stamina: number;
  needsMomentum?: boolean;
}

export const SAVE_VERSION = 43;

export const NEWS_CAP = 60;

export const STAT_KEYS: StatKey[] = [
  "power",
  "technical",
  "aerial",
  "charisma",
  "stamina",
  "psychology",
  "toughness",
];

export const DIVISIONS: Division[] = ["singles", "tag", "womens", "womens-tag"];

export function heOf(w: { gender?: string }) {
  return w.gender === "woman" ? "she" : "he";
}
export function hisOf(w: { gender?: string }) {
  return w.gender === "woman" ? "her" : "his";
}
export function himOf(w: { gender?: string }) {
  return w.gender === "woman" ? "her" : "him";
}

export const ANGLE_AIMS: AngleAim[] = [
  "get-over",
  "heat",
  "put-over",
  "advance-feud",
  "challenge",
  "insult",
  "call-out",
  "celebrate",
  "debut",
  "return",
];

export const MATCH_AIMS: MatchAim[] = [
  "regular",
  "work-crowd",
  "lift-crowd",
  "calm-crowd",
  "comedy",
  "eye-candy",
  "story",
  "technical",
  "high-spots",
  "wild-brawl",
  "hardcore",
  "spectacle",
  "squash",
];

export const AGENT_PLANS: AgentPlan[] = [
  "call-in-ring",
  "scripted",
  "open",
  "slow-build",
  "dominate",
  "keep-strong",
];

export const CONTRACT_KINDS: ContractKind[] = [
  "handshake",
  "exclusive-handshake",
  "written",
  "ironclad",
];

export const CONTRACT_PERKS: ContractPerk[] = [
  "merch",
  "creative",
  "travel",
  "title-shot",
  "no-job",
  "private",
];

export const ALIGNMENTS: Alignment[] = ["face", "heel", "tweener"];

export const FEUD_SHAPES: FeudShape[] = ["singles", "tag", "trios", "womens", "mixed"];
