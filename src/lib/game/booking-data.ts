import type {
  Broadcaster,
  BroadcasterKind,
  OwnerStyle,
  PlayerRole,
  PromotionSize,
  RecurringTv,
  ShowIntent,
  Timeslot,
  Venue,
} from "./types";

export const OWNER_STYLES: Record<OwnerStyle, { label: string; wants: string }> = {
  sports: {
    label: "Sports-like",
    wants: "Clean finishes. The title has to mean something.",
  },
  entertainment: {
    label: "Sports entertainment",
    wants: "Book stars and heat. Do not bore the audience.",
  },
  cheap: {
    label: "Watch the money",
    wants: "House shows. Do not overspend.",
  },
  flashy: {
    label: "Flash the cash",
    wants: "Big buildings and big names. Do not show empty seats.",
  },
  workrate: {
    label: "Workrate",
    wants: "Book long matches. Do not bury good wrestlers.",
  },
  territory: {
    label: "Old territory",
    wants: "Book hard-working babyfaces. You have to return next month.",
  },
};

export const COMPANY_OWNERS: Record<
  string,
  { ownerName: string; ownerStyle: OwnerStyle; bookerName: string; touring: boolean; ticketPrice: number }
> = {
  iva: { ownerName: "Harlan Crowe", ownerStyle: "territory", bookerName: "Doc Crowe", touring: false, ticketPrice: 8 },
  frontier: { ownerName: "June Harlan", ownerStyle: "cheap", bookerName: "June Harlan", touring: false, ticketPrice: 15 },
  pacific: { ownerName: "Tomas Vega", ownerStyle: "workrate", bookerName: "Tomas Vega", touring: false, ticketPrice: 18 },
  steel: { ownerName: "Pat Reilly", ownerStyle: "cheap", bookerName: "Pat Reilly", touring: false, ticketPrice: 16 },
  ccw: { ownerName: "Arthur Pembroke", ownerStyle: "sports", bookerName: "Helen Cho", touring: false, ticketPrice: 28 },
  hwa: { ownerName: "Buddy Lang", ownerStyle: "territory", bookerName: "Rita Lang", touring: false, ticketPrice: 22 },
  lucha: { ownerName: "Sofia Rios", ownerStyle: "workrate", bookerName: "Mateo Cruz", touring: false, ticketPrice: 24 },
  nexus: { ownerName: "Ibrahim Sane", ownerStyle: "workrate", bookerName: "Claire Dunn", touring: false, ticketPrice: 45 },
  aaw: { ownerName: "Glenn Ashford", ownerStyle: "entertainment", bookerName: "Marcy Holt", touring: false, ticketPrice: 55 },
  wwa: { ownerName: "The Board", ownerStyle: "flashy", bookerName: "Silas Kane", touring: false, ticketPrice: 85 },
  jsw: { ownerName: "Tex Stroganoff", ownerStyle: "entertainment", bookerName: "Beef Stroganoff", touring: false, ticketPrice: 78 },
  saloon: { ownerName: "Bart Cole", ownerStyle: "cheap", bookerName: "Skip Yates", touring: false, ticketPrice: 10 },
};

export const SIZE_COST: Record<PromotionSize, number> = {
  school: 100,
  indie: 250,
  regional: 1000,
  national: 10000,
  global: 25000,
};

export const SIZE_MONEY: Record<PromotionSize, number> = {
  school: 8000,
  indie: 42000,
  regional: 280000,
  national: 2400000,
  global: 18000000,
};

export const SIZE_POP: Record<PromotionSize, number> = {
  school: 8,
  indie: 22,
  regional: 44,
  national: 68,
  global: 88,
};

export const VENUES: Venue[] = [
  { id: "toledo-armory", name: "Toledo Armory", city: "Toledo, OH", region: "Midwest", capacity: 900, cost: 400, quality: 42 },
  { id: "dayton-vfw", name: "Dayton VFW Hall", city: "Dayton, OH", region: "Midwest", capacity: 420, cost: 120, quality: 28 },
  { id: "youngstown-forge", name: "Forge Warehouse", city: "Youngstown, OH", region: "Midwest", capacity: 700, cost: 280, quality: 36 },
  { id: "des-moines-civic", name: "Des Moines Civic", city: "Des Moines, IA", region: "Midwest", capacity: 3200, cost: 1800, quality: 58 },
  { id: "pittsburgh-shift", name: "Shift House", city: "Pittsburgh, PA", region: "Northeast", capacity: 1100, cost: 520, quality: 44 },
  { id: "boston-garden-small", name: "Commonwealth Hall", city: "Boston, MA", region: "Atlantic", capacity: 4800, cost: 4200, quality: 70 },
  { id: "halifax-wharf", name: "Wharf Pavilion", city: "Halifax, NS", region: "Atlantic", capacity: 2200, cost: 1600, quality: 55 },
  { id: "portland-box", name: "Black Box Theater", city: "Portland, OR", region: "West", capacity: 800, cost: 360, quality: 48 },
  { id: "albuquerque-sun", name: "Sun Arena", city: "Albuquerque, NM", region: "Southwest", capacity: 3600, cost: 2100, quality: 62 },
  { id: "chicago-nexus", name: "Nexus Television Center", city: "Chicago, IL", region: "National", capacity: 1800, cost: 2400, quality: 74 },
  { id: "atlanta-prime", name: "Ashford Arena", city: "Atlanta, GA", region: "National", capacity: 12000, cost: 18000, quality: 82 },
  { id: "dallas-world", name: "Alliance Garden", city: "Dallas, TX", region: "Worldwide", capacity: 18000, cost: 42000, quality: 90 },
  { id: "hollywood-palladium", name: "Hollywood Palladium", city: "Hollywood, CA", region: "West", capacity: 3700, cost: 6200, quality: 76 },
  { id: "la-forum", name: "The Forum", city: "Inglewood, CA", region: "Worldwide", capacity: 16500, cost: 36000, quality: 88 },
  { id: "vegas-jet", name: "Jet Set Garden", city: "Las Vegas, NV", region: "Worldwide", capacity: 14000, cost: 28000, quality: 84 },
  { id: "saloon-floor", name: "The Saloon", city: "Long Beach, CA", region: "West", capacity: 380, cost: 90, quality: 26 },
];

export const BROADCASTERS: Broadcaster[] = [
  {
    id: "heartland-public",
    name: "Heartland Public",
    kind: "public",
    size: "regional",
    coverage: ["Midwest"],
    prestige: 28,
    payout: 0,
    timeslots: ["daytime", "fringe"],
    notes: "Public television. No rights fee.",
  },
  {
    id: "midwest-sports",
    name: "Midwest Sports 1",
    kind: "commercial",
    size: "regional",
    coverage: ["Midwest"],
    prestige: 36,
    payout: 4200,
    timeslots: ["fringe", "late"],
    notes: "Regional sports. They want a reliable Friday.",
  },
  {
    id: "rust-access",
    name: "Rust Belt Access",
    kind: "public",
    size: "local",
    coverage: ["Northeast", "Midwest"],
    prestige: 18,
    payout: 0,
    timeslots: ["late", "daytime"],
    notes: "Public access. Small cameras.",
  },
  {
    id: "atlantic-sport",
    name: "Atlantic Sport Network",
    kind: "commercial",
    size: "regional",
    coverage: ["Atlantic"],
    prestige: 48,
    payout: 11000,
    timeslots: ["primetime", "fringe"],
    notes: "They book wrestling as a sport. Ratings matter.",
  },
  {
    id: "coastal-cable",
    name: "Coastal Cable Sports",
    kind: "commercial",
    size: "regional",
    coverage: ["West"],
    prestige: 40,
    payout: 7200,
    timeslots: ["fringe", "late"],
    notes: "West-coast cable. They want flash and lucha crossovers.",
  },
  {
    id: "sol-tv",
    name: "Canal del Sol",
    kind: "public",
    size: "regional",
    coverage: ["Southwest"],
    prestige: 44,
    payout: 0,
    timeslots: ["primetime", "daytime"],
    notes: "Public television. Loyal audience.",
  },
  {
    id: "workrate-plus",
    name: "Workrate+",
    kind: "subscription",
    size: "national",
    coverage: ["National", "Midwest", "Atlantic"],
    prestige: 62,
    payout: 28000,
    timeslots: ["primetime", "late"],
    notes: "Subscription. Stricter notes. Harder to grow casual viewers.",
  },
  {
    id: "usa-sports-1",
    name: "USA Sports 1",
    kind: "commercial",
    size: "national",
    coverage: ["National", "Midwest", "Atlantic", "West"],
    prestige: 70,
    payout: 54000,
    timeslots: ["primetime", "fringe"],
    notes: "National commercial. They pull the slot without stars.",
  },
  {
    id: "premier-pay",
    name: "Premier Pay TV",
    kind: "ppv",
    size: "national",
    coverage: ["National", "Midwest", "Atlantic", "West", "Southwest"],
    prestige: 74,
    payout: 0,
    timeslots: ["primetime"],
    notes: "Pay-per-view. Events only. Do not overuse it.",
  },
  {
    id: "alliance-select",
    name: "Alliance Select",
    kind: "ppv",
    size: "global",
    coverage: ["Worldwide", "National"],
    prestige: 90,
    payout: 0,
    timeslots: ["primetime"],
    notes: "Alliance pay-per-view. They take a cut.",
  },
  {
    id: "jetset-plus",
    name: "Jet Set+",
    kind: "subscription",
    size: "global",
    coverage: ["Worldwide", "National", "West"],
    prestige: 82,
    payout: 42000,
    timeslots: ["primetime", "late"],
    notes: "Subscription. They want stars Alliance would not sign.",
  },
  {
    id: "jetset-select",
    name: "Jet Set Select",
    kind: "ppv",
    size: "global",
    coverage: ["Worldwide", "National", "West"],
    prestige: 84,
    payout: 0,
    timeslots: ["primetime"],
    notes: "Jet Set events. Pay is per appearance. Do not overuse it.",
  },
];

export const DEFAULT_TV: Omit<RecurringTv, "dealId">[] = [
  {
    id: "fg-saturday",
    promotionId: "frontier",
    name: "Friday Night Frontier",
    weekday: 5,
    length: 90,
    intent: "regular",
    timeslot: "fringe",
    venueId: "toledo-armory",
  },
  {
    id: "ccw-crown",
    promotionId: "ccw",
    name: "Crown Night",
    weekday: 5,
    length: 120,
    intent: "regular",
    timeslot: "primetime",
    venueId: "boston-garden-small",
  },
  {
    id: "hwa-sat",
    promotionId: "hwa",
    name: "Heartland Saturday",
    weekday: 6,
    length: 90,
    intent: "regular",
    timeslot: "fringe",
    venueId: "des-moines-civic",
  },
  {
    id: "nexus-tv",
    promotionId: "nexus",
    name: "Nexus Television",
    weekday: 3,
    length: 120,
    intent: "regular",
    timeslot: "primetime",
    venueId: "chicago-nexus",
  },
  {
    id: "aaw-live",
    promotionId: "aaw",
    name: "All-American Live",
    weekday: 1,
    length: 120,
    intent: "regular",
    timeslot: "primetime",
    venueId: "atlanta-prime",
  },
  {
    id: "jsw-live",
    promotionId: "jsw",
    name: "Jet Set Live",
    weekday: 2,
    length: 120,
    intent: "regular",
    timeslot: "primetime",
    venueId: "la-forum",
  },
];

export interface StartOption {
  id: string;
  role: PlayerRole;
  companyId: string;
  label: string;
  blurb: string;
  difficulty: "local" | "regional" | "national" | "developmental" | "worldwide";
}

export const STARTS: StartOption[] = [
  {
    id: "own-fg",
    role: "owner",
    companyId: "frontier",
    label: "Own Frontier Grapple",
    blurb: "No TV and a thin bank account. Pay people per show.",
    difficulty: "local",
  },
  {
    id: "own-steel",
    role: "owner",
    companyId: "steel",
    label: "Own Steel City Pro",
    blurb: "Warehouse shows. You own the company.",
    difficulty: "local",
  },
  {
    id: "own-hwa",
    role: "owner",
    companyId: "hwa",
    label: "Own Heartland",
    blurb: "Buddy Lang's old territory. Iron Valley is developmental, and you pick who to push.",
    difficulty: "regional",
  },
  {
    id: "book-iva",
    role: "booker",
    companyId: "iva",
    label: "Book Iron Valley",
    blurb: "Heartland's developmental school. Get the prospects over or the stipend stops.",
    difficulty: "developmental",
  },
  {
    id: "book-ccw",
    role: "booker",
    companyId: "ccw",
    label: "Book Commonwealth",
    blurb: "Pembroke wants it booked as a sport. The title matters.",
    difficulty: "regional",
  },
  {
    id: "book-hwa",
    role: "booker",
    companyId: "hwa",
    label: "Book Heartland",
    blurb: "Book hard-working babyfaces. Do not trick the hometown crowd.",
    difficulty: "regional",
  },
  {
    id: "book-nexus",
    role: "booker",
    companyId: "nexus",
    label: "Book Nexus Pro",
    blurb: "Workrate television. A botch gets buried and a classic gets paid.",
    difficulty: "national",
  },
  {
    id: "book-aaw",
    role: "booker",
    companyId: "aaw",
    label: "Book All-American",
    blurb: "Ashford wants stars on primetime.",
    difficulty: "national",
  },
  {
    id: "own-jsw",
    role: "owner",
    companyId: "jsw",
    label: "Own Jet Set Wrestling",
    blurb: "The other world title. The Saloon is developmental, and Alliance is hostile.",
    difficulty: "worldwide",
  },
  {
    id: "book-jsw",
    role: "booker",
    companyId: "jsw",
    label: "Book Jet Set",
    blurb: "Tex wants an alternative to Alliance. Do not book like Alliance. Ocho and Hughes are signed.",
    difficulty: "worldwide",
  },
  {
    id: "book-saloon",
    role: "booker",
    companyId: "saloon",
    label: "Book The Saloon",
    blurb: "Jet Set's developmental bar. Get the prospects over or the stipend stops.",
    difficulty: "developmental",
  },
];

export const TIMESLOT_LABEL: Record<Timeslot, string> = {
  daytime: "Daytime",
  fringe: "Fringe",
  primetime: "Primetime",
  late: "Late",
};

export const SIZE_LABEL: Record<PromotionSize, string> = {
  school: "School",
  indie: "Independent",
  regional: "Regional",
  national: "National",
  global: "Worldwide",
};

export const BROADCAST_KIND: Record<BroadcasterKind, { label: string; blurb: string }> = {
  public: {
    label: "Public television",
    blurb: "No rights fee.",
  },
  commercial: {
    label: "Commercial",
    blurb: "They pay a weekly fee. Miss the rating and they pull the slot.",
  },
  subscription: {
    label: "Subscription",
    blurb: "Pays well. Book long matches.",
  },
  ppv: {
    label: "Pay-per-view",
    blurb: "Events only. Pay is per buy. Do not overuse it.",
  },
};

export const INTENT_LABEL: Record<ShowIntent, string> = {
  major: "Major",
  regular: "A-show",
  bshow: "B-show",
  throwaway: "Throwaway",
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function weekdayOf(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}
