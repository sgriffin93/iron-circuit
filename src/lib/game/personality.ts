import { chance, pick } from "./rng";
import type { BoothTrait, GameSave, PersonalityTrait, Staffer, Wrestler } from "./types";

export const TRAIT_LABEL: Record<PersonalityTrait, string> = {
  loyal: "Loyal",
  greedy: "Money first",
  arrogant: "Arrogant",
  humble: "Humble",
  "hard-worker": "Hard worker",
  lazy: "Lazy",
  political: "Political",
  quiet: "Quiet",
  mouthpiece: "Mouthpiece",
  volatile: "Volatile",
  "company-man": "Company man",
  "prima-donna": "Prima donna",
  "old-school": "Old school",
  "camera-hog": "Camera hog",
  "family-first": "Family first",
  party: "Nightlife",
};

export const TRAIT_BLURB: Record<PersonalityTrait, string> = {
  loyal: "They prefer to stay. Do not assume it.",
  greedy: "The money has to move or they take other offers.",
  arrogant: "They think they belong in the main event. Sometimes they do.",
  humble: "They will do jobs. They still want fair pay.",
  "hard-worker": "They show up. Training sticks. Ring rust comes off faster.",
  lazy: "They skip the gym. Ring rust sticks.",
  political: "They push in meetings. Expect memos and backstage heat.",
  quiet: "Weak on the mic. A manager helps.",
  mouthpiece: "Strong on the mic. The crowd already knows the voice.",
  volatile: "They blow up. Sometimes that is heat. Sometimes it is a problem.",
  "company-man": "They will do the job if asked. Do not overuse it.",
  "prima-donna": "They want star treatment or they will not answer.",
  "old-school": "Holds and hometowns. No pyro for its own sake.",
  "camera-hog": "They want camera time. Strong in an entertainment product.",
  "family-first": "The road is a job. Home comes first.",
  party: "They go out after the show. It can make the papers.",
};

export const BOOTH_LABEL: Record<BoothTrait, string> = {
  homer: "Homer",
  honest: "Calls it straight",
  hype: "Hype",
  scout: "Scout's eye",
  deadpan: "Deadpan",
  heat: "Heat merchant",
  "old-radio": "Old radio",
  mark: "Mark for the business",
};

export const BOOTH_BLURB: Record<BoothTrait, string> = {
  homer: "Favors the home office. The other company can wait.",
  honest: "If it is a mess, they will say it is a mess.",
  hype: "Treats big moments like launches.",
  scout: "Calls the wrestling, not the production.",
  deadpan: "Rarely impressed.",
  heat: "Sells the heel. The crowd already dislikes them.",
  "old-radio": "Names the hold. Does not yell.",
  mark: "They still believe in the business. It shows on the call.",
};

const NAMED: Record<string, PersonalityTrait[]> = {
  "grant-hughes": ["arrogant", "greedy"],
  "ocho-loco": ["mouthpiece", "loyal"],
  "travis-black": ["hard-worker", "old-school"],
  "chicken-tender": ["humble", "company-man"],
  "king-shithead": ["prima-donna", "greedy"],
  "doc-crowe": ["old-school", "loyal"],
  "hammer-nash": ["hard-worker", "volatile"],
  "rio-vane": ["camera-hog", "political"],
  "sable-quinn": ["quiet", "hard-worker"],
  "el-sol": ["mouthpiece", "loyal"],
  "brick-hollis": ["old-school", "company-man"],
  "vesper-kane": ["political", "arrogant"],
  "gia-west": ["mouthpiece", "camera-hog"],
  "holiday-mars": ["party", "volatile"],
  "james-jones": ["hard-worker", "humble"],
  "dax-hollow": ["quiet", "loyal"],
  "rj-all-day": ["hard-worker", "humble"],
  "kt-edwards": ["hard-worker", "loyal"],
  "chuck-sturgess": ["old-school", "family-first"],
  "kasey-sturgess": ["volatile", "loyal"],
  "alex-jones": ["humble", "hard-worker"],
  "allan-boughes": ["greedy", "political"],
  "bill-elwood": ["old-school", "company-man"],
  "sam-axe": ["volatile", "hard-worker"],
  "james-flemmi": ["party", "arrogant"],
  "big-boi-bryce": ["humble", "family-first"],
  "brunswick-martinez": ["mouthpiece", "camera-hog"],
  "cecillo-white": ["quiet", "hard-worker"],
  "dj-kinsley": ["camera-hog", "party"],
  "joe-kanazaki": ["hard-worker", "old-school"],
  "lazarus-chokes": ["volatile", "arrogant"],
  "mascara-mascara": ["mouthpiece", "loyal"],
  "paulie-pompadour": ["camera-hog", "prima-donna"],
  "romeo-seams": ["mouthpiece", "greedy"],
  "ryan-majors": ["company-man", "hard-worker"],
  "trigger-jackson": ["volatile", "hard-worker"],
  "tj-jackson": ["loyal", "hard-worker"],
  "vandal-johnson": ["volatile", "party"],
  "mina-cruz": ["quiet", "hard-worker"],
  "rue-pell": ["humble", "family-first"],
  "anika-shah": ["political", "arrogant"],
  "tessa-quill": ["mouthpiece", "loyal"],
  "lark-bennett": ["hard-worker", "humble"],
  "solange-reed": ["camera-hog", "greedy"],
  "yara-flint": ["volatile", "old-school"],
  "nico-hart": ["quiet", "company-man"],
  "cass-orion": ["mouthpiece", "arrogant"],
  "oren-vale": ["old-school", "loyal"],
  "leo-brandt": ["hard-worker", "humble"],
  "pax-cole": ["party", "camera-hog"],
  "joseph-star": ["prima-donna", "camera-hog"],
  "li-rock": ["hard-worker", "quiet"],
  "hugh-mann-aeror": ["mouthpiece", "arrogant"],
  "jojo-pike": ["humble", "loyal"],
  "eddie-vane": ["greedy", "political"],
  "skip-coles": ["lazy", "party"],
  "rama-dunn": ["hard-worker", "old-school"],
  "daisy-cutt": ["mouthpiece", "volatile"],
  "kim-yates": ["family-first", "humble"],
  "maru-sol": ["quiet", "loyal"],
  "bex-hart": ["hard-worker", "company-man"],
  "cal-boone": ["old-school", "company-man"],
  "dee-marks": ["mouthpiece", "camera-hog"],
  "otis-crane": ["hard-worker", "loyal"],
  "pia-soto": ["quiet", "hard-worker"],
  "wes-quinn": ["arrogant", "political"],
  "june-pell": ["humble", "family-first"],
  "dutch-ralston": ["old-school", "volatile"],
  "jaguar-oro": ["mouthpiece", "loyal"],
  "flor-negra": ["quiet", "hard-worker"],
  "nigel-croft": ["old-school", "arrogant"],
  "simone-blair": ["political", "prima-donna"],
  "harriet-pike": ["company-man", "loyal"],
  "yuki-hara": ["hard-worker", "quiet"],
  "dash-okada": ["hard-worker", "old-school"],
  "lena-shore": ["camera-hog", "mouthpiece"],
  "coral-voss": ["humble", "hard-worker"],
  "millie-shaw": ["family-first", "loyal"],
  "red-boone": ["old-school", "hard-worker"],
  "cassie-fair": ["mouthpiece", "volatile"],
  "luna-roja": ["mouthpiece", "loyal"],
  "brujo-negro": ["volatile", "arrogant"],
  "sirena-dorada": ["camera-hog", "mouthpiece"],
  "amara-diallo": ["hard-worker", "humble"],
  "sienna-croft": ["prima-donna", "political"],
  "nora-ike": ["quiet", "loyal"],
  "rayo-verde": ["mouthpiece", "hard-worker"],
  "titan-nortes": ["old-school", "loyal"],
  "avispa": ["volatile", "camera-hog"],
  "drago-del-sur": ["arrogant", "hard-worker"],
  "estrella-valle": ["humble", "mouthpiece"],
  "mascara-plata": ["quiet", "loyal"],
  "puma-blanco": ["hard-worker", "company-man"],
  "corona-azul": ["mouthpiece", "old-school"],
};

const POOL: PersonalityTrait[] = [
  "loyal",
  "greedy",
  "arrogant",
  "humble",
  "hard-worker",
  "lazy",
  "political",
  "quiet",
  "mouthpiece",
  "volatile",
  "company-man",
  "prima-donna",
  "old-school",
  "camera-hog",
  "family-first",
  "party",
];

const CLASH: [PersonalityTrait, PersonalityTrait][] = [
  ["loyal", "greedy"],
  ["humble", "arrogant"],
  ["hard-worker", "lazy"],
  ["quiet", "mouthpiece"],
  ["company-man", "prima-donna"],
  ["old-school", "camera-hog"],
];

const VOICE_BOOTH: Record<string, BoothTrait[]> = {
  "mills-radio": ["old-radio", "honest"],
  "june-cheap": ["deadpan", "honest"],
  "reilly-gravel": ["deadpan", "heat"],
  "braddock-mean": ["deadpan", "honest"],
  "cole-coast": ["scout", "honest"],
  "vega-work": ["scout", "old-radio"],
  "parish-sports": ["scout", "honest"],
  "albrecht-sports": ["scout", "deadpan"],
  "langjr-territory": ["homer", "old-radio"],
  "rita-territory": ["homer", "honest"],
  "cruz-lucha": ["mark", "hype"],
  "marin-lucha": ["mark", "honest"],
  "dunn-analyst": ["scout", "honest"],
  "sane-dry": ["deadpan", "honest"],
  "holt-hype": ["hype", "heat"],
  "ashford-hype": ["hype", "homer"],
  "kane-network": ["hype", "homer"],
  "croft-legend": ["mark", "honest"],
};

const BOOTH_TICS: Record<BoothTrait, string[]> = {
  homer: [
    "That's our guy. The other office can wait.",
    "The crowd is with the home office.",
    "Home office. Home crowd.",
  ],
  honest: [
    "That was sloppy.",
    "They're working. That's it.",
    "If it's a mess, I'll say it's a mess.",
  ],
  hype: [
    "That's a star. Treat it like one.",
    "The people at home noticed.",
    "That looked like a star moment.",
  ],
  scout: [
    "Watch the hips.",
    "That's a wrestling hold.",
    "The feet gave it away.",
  ],
  deadpan: [
    "I've seen better. I've also seen worse.",
    "That was a match.",
    "Noted. Moving on.",
  ],
  heat: [
    "The cheap seats already hate them.",
    "That's heat. Heat sells tickets.",
    "Boo them. That is the point.",
  ],
  "old-radio": [
    "That's a wrestling hold.",
    "Don't yell on a house if you can help it.",
    "Call the name. Call the hold. Sit down.",
  ],
  mark: [
    "That is why people get into this business.",
    "I still believe. This building does too.",
    "That is wrestling.",
  ],
};

function hashPick(id: string, rng: () => number): PersonalityTrait[] {
  const first = pick(rng, POOL);
  let second = pick(rng, POOL);
  let guard = 0;
  while ((second === first || CLASH.some(([a, b]) => (a === first && b === second) || (b === first && a === second))) && guard < 8) {
    second = pick(rng, POOL);
    guard += 1;
  }
  if (second === first) return [first];
  return [first, second];
}

export function hasTrait(w: Wrestler | undefined, trait: PersonalityTrait) {
  return Boolean(w?.personality?.includes(trait));
}

export function traitsOf(w: Wrestler | undefined): PersonalityTrait[] {
  return w?.personality?.length ? w.personality : [];
}

export function traitLine(w: Wrestler) {
  const t = traitsOf(w);
  if (!t.length) return "";
  return t.map((x) => TRAIT_LABEL[x]).join(" · ");
}

export function traitBlurb(w: Wrestler) {
  const t = traitsOf(w);
  if (!t.length) return "";
  return TRAIT_BLURB[t[0]!];
}

export function seedPersonality(w: Wrestler, rng: () => number) {
  const named = NAMED[w.id];
  if (named) {
    w.personality = [...named];
    return;
  }
  if (w.personality?.length) return;
  w.personality = hashPick(w.id, rng);
}

export function hydratePersonalities(s: GameSave, rng: () => number) {
  for (const w of Object.values(s.wrestlers ?? {})) seedPersonality(w, rng);
  hydrateBooth(s);
}

export function hydrateBooth(s: { staff?: Record<string, Staffer> }) {
  for (const p of Object.values(s.staff ?? {})) {
    if (p.boothTraits?.length) continue;
    if (p.voiceId && VOICE_BOOTH[p.voiceId]) {
      p.boothTraits = [...VOICE_BOOTH[p.voiceId]!];
      continue;
    }
    if (p.roles.includes("play-by-play")) p.boothTraits = ["old-radio", "honest"];
    else if (p.roles.includes("color")) p.boothTraits = ["deadpan"];
  }
}

export function boothLineOf(p: Staffer | undefined) {
  if (!p?.boothTraits?.length) return "";
  return p.boothTraits.map((t) => BOOTH_LABEL[t]).join(" · ");
}

export function boothPersonalityLine(person: Staffer | undefined, rng: () => number) {
  const t = person?.boothTraits?.[0];
  if (!t) return null;
  if (!chance(rng, 0.55)) return null;
  return pick(rng, BOOTH_TICS[t]);
}

export function askMult(w: Wrestler) {
  let n = 1;
  if (hasTrait(w, "greedy")) n *= 1.18;
  if (hasTrait(w, "prima-donna")) n *= 1.1;
  if (hasTrait(w, "loyal")) n *= 0.9;
  if (hasTrait(w, "humble")) n *= 0.94;
  if (hasTrait(w, "company-man")) n *= 0.92;
  return n;
}

export function askNote(w: Wrestler) {
  const bits: string[] = [];
  if (hasTrait(w, "greedy")) bits.push("They want the number moved.");
  if (hasTrait(w, "loyal")) bits.push("They're loyal. They'll take a fair deal to stay.");
  if (hasTrait(w, "prima-donna")) bits.push("They want star treatment or they will not answer.");
  if (hasTrait(w, "company-man")) bits.push("They will do the job if asked. Do not overuse it.");
  if (hasTrait(w, "arrogant")) bits.push("They think they should be in the main event.");
  if (hasTrait(w, "quiet")) bits.push("They're quiet. A manager helps.");
  if (hasTrait(w, "political")) bits.push("They push in meetings. Expect a meeting.");
  return bits.join(" ");
}

export function pitchWeight(w: Wrestler) {
  let p = 0;
  if (hasTrait(w, "political")) p += 0.14;
  if (hasTrait(w, "arrogant")) p += 0.1;
  if (hasTrait(w, "mouthpiece")) p += 0.06;
  if (hasTrait(w, "prima-donna")) p += 0.08;
  if (hasTrait(w, "quiet")) p -= 0.08;
  if (hasTrait(w, "company-man")) p -= 0.05;
  if (hasTrait(w, "humble")) p -= 0.04;
  return p;
}

export function talkAskWeight(w: Wrestler) {
  let p = 0;
  if (hasTrait(w, "greedy")) p += 0.16;
  if (hasTrait(w, "political")) p += 0.1;
  if (hasTrait(w, "prima-donna")) p += 0.12;
  if (hasTrait(w, "loyal")) p -= 0.1;
  if (hasTrait(w, "humble")) p -= 0.06;
  return p;
}

export function trainRate(w: Wrestler) {
  let n = 1;
  if (hasTrait(w, "hard-worker")) n += 0.35;
  if (hasTrait(w, "lazy")) n -= 0.35;
  return Math.max(0.45, n);
}

export function scandalWeight(w: Wrestler) {
  let p = 0;
  if (hasTrait(w, "party")) p += 0.08;
  if (hasTrait(w, "volatile")) p += 0.1;
  if (hasTrait(w, "family-first")) p -= 0.04;
  if (hasTrait(w, "company-man")) p -= 0.03;
  return p;
}
