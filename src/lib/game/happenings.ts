import { hasTrait } from "./personality";
import { pushMail } from "./mail";
import { inflictInjury, INJURY_KINDS, vacateIfHeld } from "./injuries";
import { dropToHandshake } from "./contracts";
import { eligibleForFight, spawnFightOffer, orgsOf } from "./combat-sports";
import { chance, clamp, irand, pick, uid } from "./rng";
import { NEWS_CAP, heOf } from "./types";
import type {
  CombatSport,
  DeskChoice,
  DeskEvent,
  DeskEventKind,
  GameSave,
  Promotion,
  StatKey,
  Wrestler,
} from "./types";

export const EVENT_LABEL: Record<DeskEventKind, string> = {
  "gym-injury": "Gym",
  "no-show": "No-show",
  "backstage-heat": "Backstage",
  "refuse-job": "The job",
  "want-push": "Push",
  "want-release": "Release",
  "pay-ask": "Pay",
  "title-demand": "Title",
  walkout: "Walkout",
  wellness: "Wellness",
  "car-wreck": "Road",
  visa: "Paper",
  "shoot-promo": "Shoot",
  "want-time-off": "Time off",
  "creative-clash": "Creative",
  "skill-jump": "Work",
  "legend-clinic": "Clinic",
  "indie-date": "Indie date",
  "japan-excursion": "Excursion",
  "want-fight": "Fight",
  "fan-incident": "Fan",
  "drunk-show": "Nightlife",
  "games-window": "The Games",
  mentor: "Mentor",
  "tv-note": "Network",
  arrest: "Arrest",
  "failed-test": "Test",
};

type Built = {
  wrestlerId?: string;
  otherId?: string;
  title: string;
  body: string;
  tone: DeskEvent["tone"];
  daysLeft: number;
  choices: DeskChoice[];
  notes: string;
};

function livingHere(s: GameSave): Wrestler[] {
  return Object.values(s.wrestlers).filter(
    (w) => w.contract.promotionId === s.companyId && !w.dead && !w.retired && !w.celebrity && !w.prospect,
  );
}

function promoOf(s: GameSave): Promotion | undefined {
  return s.promotions[s.companyId];
}

function openOf(s: GameSave) {
  if (!Array.isArray(s.deskEvents)) s.deskEvents = [];
  return s.deskEvents.filter((e) => e.status === "open");
}

export function openHappenings(s: GameSave) {
  return openOf(s).sort((a, b) => a.daysLeft - b.daysLeft);
}

export function recentHappenings(s: GameSave) {
  return (s.deskEvents ?? []).filter((e) => e.status !== "open").slice(0, 12);
}

export function isAway(w: Wrestler) {
  return (w.awayDays ?? 0) > 0;
}

export function awayLine(w: Wrestler) {
  if (!isAway(w)) return "";
  const days = w.awayDays ?? 0;
  const note = w.awayNote ? ` ${w.awayNote}` : "";
  return `Away. Back in ${days} day${days === 1 ? "" : "s"}.${note}`;
}

function busyWithKind(s: GameSave, kind: DeskEventKind, id?: string) {
  return openOf(s).some((e) => e.kind === kind && (!id || e.wrestlerId === id));
}

function sendAway(w: Wrestler, days: number, note: string) {
  w.awayDays = Math.max(w.awayDays ?? 0, days);
  w.awayNote = note;
}

function bump(w: Wrestler, key: StatKey, n: number) {
  w.stats[key] = clamp(Math.round((w.stats[key] ?? 40) + n), 8, 96);
}

function pay(s: GameSave, n: number) {
  const promo = promoOf(s);
  if (!promo) return false;
  if (s.role === "owner") {
    promo.money = Math.max(0, promo.money - n);
    s.money = promo.money;
  } else {
    s.showBudget = Math.max(0, s.showBudget - n);
  }
  return true;
}

function give(s: GameSave, n: number) {
  const promo = promoOf(s);
  if (!promo) return;
  promo.money += n;
  if (s.role === "owner") s.money = promo.money;
}

function champOf(s: GameSave, w: Wrestler) {
  return Object.values(s.titles).some((t) => t.holderId === w.id && t.promotionId === s.companyId);
}

function logNews(
  s: GameSave,
  rng: () => number,
  item: { headline: string; body: string; kind?: "rumor" | "life" | "scandal"; tone?: "good" | "bad" | "neutral" },
) {
  s.news.unshift({
    id: uid("hap", rng),
    week: s.week,
    year: s.year,
    headline: item.headline,
    body: item.body,
    kind: item.kind ?? "rumor",
    source: "The office",
    desk: item.kind === "scandal" ? "life" : "rumor",
  });
}

function mailDesk(
  s: GameSave,
  rng: () => number,
  ev: DeskEvent,
  title: string,
  body: string,
  tone: DeskEvent["tone"],
) {
  const w = ev.wrestlerId ? s.wrestlers[ev.wrestlerId] : undefined;
  pushMail(s, rng, {
    from: "Talent relations",
    title,
    preview: body.slice(0, 140),
    body,
    tone,
    kind: "office",
    wrestlerId: w?.id,
    eventId: ev.id,
  });
}

function pickOther(s: GameSave, w: Wrestler, rng: () => number) {
  const pool = livingHere(s).filter((x) => x.id !== w.id);
  return pool.length ? pick(rng, pool) : null;
}

function A(label: string, hint: string): DeskChoice {
  return { id: "a", label, hint };
}
function B(label: string, hint: string): DeskChoice {
  return { id: "b", label, hint };
}
function C(label: string, hint: string): DeskChoice {
  return { id: "c", label, hint };
}

function gymInjury(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => !w.injury && (w.awayDays ?? 0) === 0);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  const hard = hasTrait(w, "hard-worker") || (w.combat?.desire ?? 0) >= 55;
  return {
    wrestlerId: w.id,
    title: `${w.ringName} got hurt in the gym`,
    body: hard
      ? `${w.ringName} stayed after. Something in the knee or the shoulder, the trainer wouldn't commit. They still wanted to finish the session.`
      : `${w.ringName} came off a drill wrong. The trainer called the office before they called medical.`,
    tone: "bad",
    daysLeft: 4,
    notes: "Gym",
    choices: [
      A("Send them to medical", "Out until medical clears them."),
      B("Tape it. They work", "They stay on the card with a niggle."),
      C("It's nothing", "They work. If it is real, they remember."),
    ],
  };
}

function noShow(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => (w.morale ?? 70) < 62 || hasTrait(w, "lazy") || hasTrait(w, "party") || hasTrait(w, "prima-donna"));
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} no-showed`,
    body: `${w.ringName} didn't make the building. Phone went to voicemail. ${hasTrait(w, "party") ? "Someone saw them out after last night." : "Talent relations is still calling."}`,
    tone: "bad",
    daysLeft: 3,
    notes: "No-show",
    choices: [
      A("Fine them", "The fine comes off the pay. They still work."),
      B("Sit them a week", "Out for a week."),
      C("Let it go", "No fine. They may no-show again."),
    ],
  };
}

function backstageHeat(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s);
  if (pool.length < 2) return null;
  const w = pick(rng, pool);
  const o = pickOther(s, w, rng);
  if (!o) return null;
  return {
    wrestlerId: w.id,
    otherId: o.id,
    title: `${w.ringName} and ${o.ringName} went at it`,
    body: `${w.ringName} and ${o.ringName} fought backstage. An agent broke it up.`,
    tone: "bad",
    daysLeft: 5,
    notes: "Backstage",
    choices: [
      A("Make them work it together", "They work a program."),
      B("Keep them apart", "They stay off the same shows."),
      C("Fine both", "Both fined."),
    ],
  };
}

function refuseJob(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => w.popularity >= 28 || hasTrait(w, "arrogant") || hasTrait(w, "prima-donna") || champOf(s, w));
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} won't do the job`,
    body: `${w.ringName} heard a finish. ${heOf(w)} says ${heOf(w)} won't go down. ${hasTrait(w, "company-man") ? "That's new for them." : "They've said it before."}`,
    tone: "bad",
    daysLeft: 4,
    notes: "The job",
    choices: [
      A("They do it anyway", "They do the job. Morale drops."),
      B("Change the finish", "The finish changes. They keep the win."),
      C("Sit them", "No match until they pick up the phone."),
    ],
  };
}

function wantPush(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => w.popularity >= 18 && w.morale < 80);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants a real push`,
    body: `${hasTrait(w, "humble") ? `${w.ringName} asked for television instead of house shows.` : `${w.ringName} asked for television instead of house shows. They said they will not wait.`}`,
    tone: "neutral",
    daysLeft: 7,
    notes: "Push",
    choices: [
      A("Promise the next television", "Morale up. You owe them a spot."),
      B("Tell them to wait", "They wait. They may take other calls."),
      C("They haven't earned it", "No push. Morale drops."),
    ],
  };
}

function wantRelease(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter(
    (w) => (w.morale ?? 70) < 48 || hasTrait(w, "greedy") || (w.combat?.desire ?? 0) >= 78,
  );
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants out`,
    body: `${w.ringName} asked for a release. ${
      (w.combat?.desire ?? 0) >= 70 ? "They want a combat-sports fight." : "They said talks with the office are finished."
    }`,
    tone: "bad",
    daysLeft: 6,
    notes: "Release",
    choices: [
      A("Cut them", "Released. Handshake deal."),
      B("Talk money", "Pay bump. They may stay."),
      C("Hold the paper", "Contract stays. Morale drops."),
    ],
  };
}

function payAsk(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => hasTrait(w, "greedy") || w.popularity >= 40 || (w.morale ?? 70) < 55);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  const ask = Math.max(400, Math.round((w.contract.monthlySalary || w.contract.appearanceFee * 4 || 800) * 0.18));
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants a raise`,
    body: `${w.ringName} wants another $${ask.toLocaleString("en-US")} a month. ${hasTrait(w, "greedy") ? "They have asked for raises before." : "They have been drawing."}`,
    tone: "neutral",
    daysLeft: 6,
    notes: String(ask),
    choices: [
      A(`Pay the ${ask.toLocaleString("en-US")}`, "Salary goes up."),
      B("Half", "Half the raise."),
      C("The number stays", "No raise. Morale drops."),
    ],
  };
}

function titleDemand(s: GameSave, rng: () => number): Built | null {
  const titles = Object.values(s.titles).filter((t) => t.promotionId === s.companyId);
  if (!titles.length) return null;
  const pool = livingHere(s).filter((w) => !champOf(s, w) && (w.popularity >= 32 || hasTrait(w, "arrogant")));
  if (!pool.length) return null;
  const w = pick(rng, pool);
  const t = pick(rng, titles);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants ${t.name}`,
    body: `${w.ringName} asked for a shot at ${t.name}. ${t.holderId ? `${s.wrestlers[t.holderId]?.ringName ?? "The champion"} has it.` : "It's vacant."}`,
    tone: "neutral",
    daysLeft: 8,
    notes: t.id,
    choices: [
      A("Book the shot", "You owe them a match. Morale up."),
      B("Not yet", "They wait."),
      C("They don't get that belt", "No title shot. Morale drops."),
    ],
  };
}

function walkout(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => (w.morale ?? 70) < 42 || hasTrait(w, "volatile") || hasTrait(w, "prima-donna"));
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} walked out`,
    body: `${w.ringName} left the building with their gear. ${hasTrait(w, "volatile") ? "They were already loud." : "They did not say anything."}`,
    tone: "bad",
    daysLeft: 3,
    notes: "Walkout",
    choices: [
      A("Call them back. Apologize", "They come back."),
      B("Fine them and wait", "Fine and a sit."),
      C("Cut them", "Released."),
    ],
  };
}

function wellness(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => hasTrait(w, "party") || w.stats.power >= 78 || chance(rng, 0.4));
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `Wellness file: ${w.ringName}`,
    body: `Wellness rumor on ${w.ringName}. Nothing confirmed. The doctor wants a talk before television.`,
    tone: "bad",
    daysLeft: 5,
    notes: "Wellness",
    choices: [
      A("Sit them pending the test", "Out until the test."),
      B("They work. Quiet", "They stay on the card. The story may still run."),
      C("Ignore it", "If it's real, it gets worse."),
    ],
  };
}

function carWreck(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => (w.awayDays ?? 0) === 0);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} in a wreck`,
    body: `${w.ringName} was in a car wreck overnight. They're talking. Medical wants them looked at before they wrestle.`,
    tone: "bad",
    daysLeft: 3,
    notes: "Road",
    choices: [
      A("Hospital. They sit", "Out until medical clears them."),
      B("They're sore. They work house shows", "House shows only."),
      C("They're fine", "They work. If it is worse, it is on the office."),
    ],
  };
}

function visaIssue(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => {
    const home = (w.hometown ?? "").toLowerCase();
    return home.includes("japan") || home.includes("mexico") || home.includes("uk") || home.includes("london") || home.includes("sweden") || home.includes("canada") || w.style === "highflyer";
  });
  const use = pool.length ? pool : livingHere(s);
  if (!use.length) return null;
  const w = pick(rng, use);
  return {
    wrestlerId: w.id,
    title: `${w.ringName}'s paper is a problem`,
    body: `Immigration flagged a date on ${w.ringName}'s visa. Travel says they might miss the next loop.`,
    tone: "bad",
    daysLeft: 8,
    notes: "Visa",
    choices: [
      A("Pay the lawyer", "Lawyer paid. They stay on the loop."),
      B("Sit them until it's clean", "Out until the visa is clean."),
      C("They figure it out", "They handle it. They may miss television."),
    ],
  };
}

function shootPromo(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => hasTrait(w, "mouthpiece") || hasTrait(w, "volatile") || hasTrait(w, "old-school"));
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} went off-script`,
    body: `${w.ringName} went off-script and used real names. The producer wants to know if that was the plan.`,
    tone: "neutral",
    daysLeft: 4,
    notes: "Shoot",
    choices: [
      A("It was a work. Leave it", "The crowd bought it. Pop up."),
      B("Fine them. Apologize on TV", "Fine and an on-air apology."),
      C("Fire a warning", "Next time they're gone."),
    ],
  };
}

function wantTimeOff(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => hasTrait(w, "family-first") || w.age >= 36 || (w.condition ?? 100) < 55);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants time`,
    body: `${w.ringName} asked for weeks off. ${hasTrait(w, "family-first") ? "They said it is for family." : "They said they need the rest."}`,
    tone: "neutral",
    daysLeft: 6,
    notes: "Time off",
    choices: [
      A("Give them a month", "Out a month. Morale up."),
      B("Ten days", "Ten days off."),
      C("We need them", "They stay on the card. Morale drops."),
    ],
  };
}

function creativeClash(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => hasTrait(w, "old-school") || hasTrait(w, "prima-donna") || hasTrait(w, "political") || w.age >= 34);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} hates the gimmick`,
    body: `${w.ringName} sat with creative and wants the gimmick changed. ${hasTrait(w, "old-school") ? "They want a simpler presentation." : "They want a serious presentation."}`,
    tone: "neutral",
    daysLeft: 7,
    notes: "Creative",
    choices: [
      A("Open a rewrite", "They get a meeting. Morale up."),
      B("Tweak it. Keep the name", "Small change. Name stays."),
      C("The gimmick stays", "Creative has the say."),
    ],
  };
}

function skillJump(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => w.age <= 30 || hasTrait(w, "hard-worker") || (w.experience ?? 0) < 12);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName}'s work took`,
    body: `Agents say ${w.ringName} is better in the ring. Timing and holds have improved.`,
    tone: "good",
    daysLeft: 5,
    notes: "The work",
    choices: [
      A("Put them on television", "Television spot. Popularity up."),
      B("Keep them working house shows", "They stay on house shows."),
      C("No announcement", "No announcement. They still improved."),
    ],
  };
}

function legendClinic(s: GameSave, rng: () => number): Built | null {
  const vets = livingHere(s).filter((w) => w.age >= 38 || w.legend || (w.experience ?? 0) >= 16);
  const kids = livingHere(s).filter((w) => w.age <= 26 && (w.experience ?? 0) < 10);
  if (!vets.length || !kids.length) return null;
  const v = pick(rng, vets);
  const k = pick(rng, kids);
  return {
    wrestlerId: v.id,
    otherId: k.id,
    title: `${v.ringName} wants a day with the kids`,
    body: `${v.ringName} offered a clinic and named ${k.ringName}. No extra money asked.`,
    tone: "good",
    daysLeft: 8,
    notes: "Clinic",
    choices: [
      A("Give them the gym", "The clinic runs."),
      B("Pay the vet a day rate", "Day rate paid. The clinic runs."),
      C("They're booked", "No clinic."),
    ],
  };
}

function indieDate(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => !w.contract.exclusive && (w.contract.kind === "handshake" || w.contract.kind === "exclusive-handshake" || w.popularity < 40));
  const use = pool.length ? pool : livingHere(s).filter((w) => w.contract.kind !== "ironclad");
  if (!use.length) return null;
  const w = pick(rng, use);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants an indie date`,
    body: `${w.ringName} asked for an indie date on a Saturday.`,
    tone: "neutral",
    daysLeft: 5,
    notes: "Indie",
    choices: [
      A("Let them go", "They work the indie date."),
      B("If they split the gate", "They go. The office takes a cut of the gate."),
      C("They're ours that night", "No date. They stay in town."),
    ],
  };
}

function japanExcursion(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => w.age <= 32 && (w.stats.technical >= 48 || hasTrait(w, "hard-worker") || hasTrait(w, "old-school")));
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants the excursion`,
    body: `${w.ringName} asked for a dojo loop in Japan, several months. ${heOf(w)} said the work there is the reason.`,
    tone: "neutral",
    daysLeft: 10,
    notes: "Excursion",
    choices: [
      A("Send them", "Out for months. Work improves."),
      B("Six weeks, then home", "Six weeks, then back."),
      C("We need them here", "No excursion."),
    ],
  };
}

function wantFight(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => (w.combat?.desire ?? 0) >= 40 && (w.combat?.campDays ?? 0) === 0);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  const sport: CombatSport =
    w.combat?.sport ??
    (w.athletic ?? []).find((m) => m.sport === "mma" || m.sport === "boxing" || m.sport === "kickboxing" || m.sport === "muay-thai" || m.sport === "freestyle")?.sport as CombatSport ??
    (w.stats.technical >= w.stats.power ? "mma" : "boxing");
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants a real fight`,
    body: `${w.ringName} asked for a fight. ${sport === "mma" ? "MMA." : sport === "boxing" ? "Boxing." : "Combat rules."} The contract is still with the office.`,
    tone: "neutral",
    daysLeft: 8,
    notes: sport,
    choices: [
      A("Take the call", "A fight offer goes out. Camp comes with it."),
      B("After this television cycle", "A delay. Desire stays."),
      C("No fight", "They stay. Morale drops."),
    ],
  };
}

function fanIncident(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `A fan and ${w.ringName}`,
    body: `After the bell, a fan put hands on ${w.ringName}. ${hasTrait(w, "volatile") ? "They put hands back." : "Security got there."} The papers have a clip.`,
    tone: "bad",
    daysLeft: 4,
    notes: "Fan",
    choices: [
      A("Back them. Ban the fan", "The roster likes it. The fan is banned."),
      B("Fine them for going over", "Fine for going over the rail."),
      C("Say nothing", "No statement. Morale drops."),
    ],
  };
}

function drunkShow(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => hasTrait(w, "party") || hasTrait(w, "volatile") || chance(rng, 0.25));
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} showed up drunk`,
    body: `${w.ringName} made the building drunk. The agent caught it. They were supposed to work.`,
    tone: "bad",
    daysLeft: 3,
    notes: "Nightlife",
    choices: [
      A("Send them home. Fine them", "They sit. Money comes off."),
      B("Promo only", "Promo only. No match."),
      C("They work anyway", "They work. It may get filmed."),
    ],
  };
}

function gamesWindow(s: GameSave, rng: () => number): Built | null {
  const games = s.year % 4 === 0 || s.year % 4 === 3;
  const pool = livingHere(s).filter(
    (w) =>
      w.age >= 18 &&
      w.age <= 35 &&
      (w.combat?.gamesEligible ||
        (w.athletic ?? []).some(
          (m) =>
            m.level === "college" ||
            m.level === "games" ||
            m.sport === "freestyle" ||
            m.sport === "greco" ||
            m.sport === "judo" ||
            m.sport === "amateur-boxing" ||
            m.sport === "folkstyle",
        )),
  );
  if (!pool.length) return null;
  const w = pick(rng, pool);
  if (games) {
    return {
      wrestlerId: w.id,
      title: `${w.ringName} wants the Games`,
      body: `The window is open. ${w.ringName} wants trials. Freestyle, greco, judo, amateur boxing — depending on the paper. Age is legal. Camp is months. You don't get them for television if they go.`,
      tone: "neutral",
      daysLeft: 12,
      notes: "Games",
      choices: [
        A("Let them try", "An offer from Summit. Amateur rules and an age gate."),
        B("After the cycle", "You keep them. They might age out."),
        C("No camp", "They stay. Morale drops."),
      ],
    };
  }
  return {
    wrestlerId: w.id,
    title: `${w.ringName} wants Circuit Worlds`,
    body: `The yearly amateur worlds are in September. ${w.ringName} wants a bracket in freestyle, greco, judo, or boxing. Camp is shorter than a Games cycle.`,
    tone: "neutral",
    daysLeft: 10,
    notes: "Worlds",
    choices: [
      A("Let them try", "An offer from Circuit Worlds. Amateur paper."),
      B("After the season", "You keep them."),
      C("No camp", "They stay. Morale drops."),
    ],
  };
}

function mentor(s: GameSave, rng: () => number): Built | null {
  const vets = livingHere(s).filter((w) => w.age >= 34 || (w.experience ?? 0) >= 14);
  const kids = livingHere(s).filter((w) => w.age <= 24);
  if (!vets.length || !kids.length) return null;
  const v = pick(rng, vets);
  const k = pick(rng, kids);
  return {
    wrestlerId: v.id,
    otherId: k.id,
    title: `${k.ringName} asked for ${v.ringName}`,
    body: `${k.ringName} wants to ride with ${v.ringName} and learn the work. ${v.ringName} has not said yes.`,
    tone: "good",
    daysLeft: 7,
    notes: "Mentor",
    choices: [
      A("Pair them", "They work together. The younger wrestler improves."),
      B("Pay the vet a bump", "The veteran gets a pay bump."),
      C("They work their own programs", "No pairing."),
    ],
  };
}

function tvNote(s: GameSave, rng: () => number): Built | null {
  const deal = Object.values(s.deals).find((d) => d.promotionId === s.companyId && d.status === "active" && d.showKind === "tv");
  if (!deal) return null;
  const net = s.broadcasters[deal.broadcasterId];
  const pool = livingHere(s).filter((w) => w.popularity >= 24);
  const w = pool.length ? pick(rng, pool) : null;
  return {
    wrestlerId: w?.id,
    title: net ? `${net.name} called` : "The network called",
    body: w
      ? `${net?.name ?? "The network"} sent a note asking for more ${w.ringName}. They watch the numbers.`
      : `${net?.name ?? "The network"} wants bigger stars and clearer finishes. They did not name anyone.`,
    tone: "neutral",
    daysLeft: 9,
    notes: "TV",
    choices: [
      A(w ? `Feature ${w.ringName}` : "Feature the stars", "You owe them a push."),
      B("We'll see", "They will ask again."),
      C("We book our show", "The office books the show."),
    ],
  };
}

function arrest(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => hasTrait(w, "party") || hasTrait(w, "volatile") || hasTrait(w, "greedy"));
  const use = pool.length ? pool : livingHere(s);
  if (!use.length) return null;
  const w = pick(rng, use);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} got picked up`,
    body: `${w.ringName} was arrested and held overnight. Talent relations has a lawyer on the phone. The papers will have it by morning.`,
    tone: "bad",
    daysLeft: 4,
    notes: "Arrest",
    choices: [
      A("Post the bond. Sit them", "Bond posted. They sit."),
      B("They sit. They pay their own", "They sit and pay their own bond."),
      C("Cut them tonight", "Released tonight."),
    ],
  };
}

function failedTest(s: GameSave, rng: () => number): Built | null {
  const pool = livingHere(s).filter((w) => w.stats.power >= 70 || hasTrait(w, "hard-worker") || (w.combat?.desire ?? 0) >= 50);
  if (!pool.length) return null;
  const w = pick(rng, pool);
  return {
    wrestlerId: w.id,
    title: `${w.ringName} failed a test`,
    body: `${w.ringName} failed a wellness test. Wrestling and combat commissions will see it.`,
    tone: "bad",
    daysLeft: 5,
    notes: "Test",
    choices: [
      A("Sixty-day sit", "Sixty days out. Amateur eligibility may end."),
      B("Thirty and a fine", "Thirty days and a fine. It goes public."),
      C("Cover it", "If it leaks, the office is in the scandal."),
    ],
  };
}

const BUILDERS: Array<{ kind: DeskEventKind; weight: number; build: (s: GameSave, rng: () => number) => Built | null }> = [
  { kind: "gym-injury", weight: 8, build: gymInjury },
  { kind: "no-show", weight: 6, build: noShow },
  { kind: "backstage-heat", weight: 7, build: backstageHeat },
  { kind: "refuse-job", weight: 5, build: refuseJob },
  { kind: "want-push", weight: 7, build: wantPush },
  { kind: "want-release", weight: 4, build: wantRelease },
  { kind: "pay-ask", weight: 6, build: payAsk },
  { kind: "title-demand", weight: 5, build: titleDemand },
  { kind: "walkout", weight: 3, build: walkout },
  { kind: "wellness", weight: 4, build: wellness },
  { kind: "car-wreck", weight: 3, build: carWreck },
  { kind: "visa", weight: 3, build: visaIssue },
  { kind: "shoot-promo", weight: 5, build: shootPromo },
  { kind: "want-time-off", weight: 5, build: wantTimeOff },
  { kind: "creative-clash", weight: 5, build: creativeClash },
  { kind: "skill-jump", weight: 6, build: skillJump },
  { kind: "legend-clinic", weight: 4, build: legendClinic },
  { kind: "indie-date", weight: 5, build: indieDate },
  { kind: "japan-excursion", weight: 3, build: japanExcursion },
  { kind: "want-fight", weight: 6, build: wantFight },
  { kind: "fan-incident", weight: 4, build: fanIncident },
  { kind: "drunk-show", weight: 4, build: drunkShow },
  { kind: "games-window", weight: 3, build: gamesWindow },
  { kind: "mentor", weight: 4, build: mentor },
  { kind: "tv-note", weight: 4, build: tvNote },
  { kind: "arrest", weight: 2, build: arrest },
  { kind: "failed-test", weight: 2, build: failedTest },
];

function cutLoose(s: GameSave, w: Wrestler) {
  vacateIfHeld(s, w);
  const promo = s.promotions[w.contract.promotionId ?? ""];
  if (promo) promo.rosterIds = promo.rosterIds.filter((id) => id !== w.id);
  dropToHandshake(w, s.week);
  w.morale = clamp(w.morale - 6, 8, 100);
}

function applyChoice(s: GameSave, rng: () => number, ev: DeskEvent, choice: string) {
  const w = ev.wrestlerId ? s.wrestlers[ev.wrestlerId] : undefined;
  const o = ev.otherId ? s.wrestlers[ev.otherId] : undefined;
  const promo = promoOf(s);
  const ign = choice === "ignore";

  const done = (title: string, body: string, tone: DeskEvent["tone"]) => {
    ev.notes = body;
    mailDesk(s, rng, ev, title, body, tone);
  };

  switch (ev.kind) {
    case "gym-injury": {
      if (!w) break;
      if (choice === "a") {
        const kind = INJURY_KINDS.find((k) => k.id === "shoulder-strain") ?? INJURY_KINDS.find((k) => k.grade === "minor")!;
        inflictInjury(s, w, rng, { kind });
        done(`${w.ringName} to medical`, `You sent ${w.ringName} to medical. They are out.`, "neutral");
      } else if (choice === "b") {
        w.condition = clamp(w.condition - 12, 20, 100);
        w.morale = clamp(w.morale + 3, 12, 100);
        done(`${w.ringName} tapes it`, `${w.ringName} works taped. It may become a real injury.`, "neutral");
      } else {
        w.condition = clamp(w.condition - 8, 20, 100);
        if (chance(rng, 0.45)) {
          const kind = INJURY_KINDS.find((k) => k.id === "mcl-sprain") ?? INJURY_KINDS.find((k) => k.grade === "minor")!;
          inflictInjury(s, w, rng, { kind });
          done(`${w.ringName} made it worse`, `You called it nothing. ${w.ringName} is hurt.`, "bad");
        } else {
          w.morale = clamp(w.morale - 4, 12, 100);
          done(`${w.ringName} walked it off`, `Nothing came of it. ${w.ringName} still wanted somebody to look.`, "neutral");
        }
      }
      break;
    }
    case "no-show": {
      if (!w) break;
      if (choice === "a") {
        const fine = 800 + w.popularity * 20;
        if (w.contract.monthlySalary > 0) w.contract.monthlySalary = Math.max(0, w.contract.monthlySalary - Math.round(fine / 4));
        else give(s, Math.min(fine, 1200));
        w.morale = clamp(w.morale - 8, 12, 100);
        done(`${w.ringName} fined`, `No-show. Fine on ${w.ringName}. They still work the next one.`, "neutral");
      } else if (choice === "b") {
        sendAway(w, 8, "Sat for a no-show.");
        w.morale = clamp(w.morale - 6, 12, 100);
        done(`${w.ringName} sat`, `${w.ringName} sits a week. The roster saw the empty locker.`, "neutral");
      } else {
        w.morale = clamp(w.morale + (hasTrait(w, "company-man") ? -2 : 4), 12, 100);
        if (promo) s.ownerHappiness = clamp(s.ownerHappiness - 3, 0, 100);
        done(`Let ${w.ringName} slide`, `No-show. No fine.`, "bad");
      }
      break;
    }
    case "backstage-heat": {
      if (!w || !o) break;
      if (choice === "a") {
        w.morale = clamp(w.morale + 2, 12, 100);
        o.morale = clamp(o.morale + 2, 12, 100);
        done(`Work the heat`, `${w.ringName} and ${o.ringName} will work the heat on camera.`, "good");
      } else if (choice === "b") {
        w.morale = clamp(w.morale - 2, 12, 100);
        o.morale = clamp(o.morale - 2, 12, 100);
        done(`Split them`, `Keep ${w.ringName} and ${o.ringName} apart.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 8, 12, 100);
        o.morale = clamp(o.morale - 8, 12, 100);
        give(s, 600);
        done(`Fined both`, `Both fined. The office doesn't pick a side.`, "neutral");
      }
      break;
    }
    case "refuse-job": {
      if (!w) break;
      if (choice === "a") {
        w.morale = clamp(w.morale - (hasTrait(w, "company-man") ? 4 : 12), 8, 100);
        if (promo) s.ownerHappiness = clamp(s.ownerHappiness + 4, 0, 100);
        done(`${w.ringName} does the job`, `The finish stays. ${w.ringName} does the job.`, "neutral");
      } else if (choice === "b") {
        w.morale = clamp(w.morale + 6, 12, 100);
        if (promo) s.ownerHappiness = clamp(s.ownerHappiness - 4, 0, 100);
        done(`Finish changed`, `The finish changed. ${w.ringName} keeps the win.`, "bad");
      } else {
        sendAway(w, 10, "Sat for refusing a job.");
        w.morale = clamp(w.morale - 6, 12, 100);
        done(`${w.ringName} sat`, `No match until they pick up. ${w.ringName} is off the card.`, "neutral");
      }
      break;
    }
    case "want-push": {
      if (!w) break;
      if (choice === "a") {
        w.morale = clamp(w.morale + 10, 12, 100);
        w.momentum = clamp((w.momentum ?? 10) + 8, 0, 100);
        done(`Push promised`, `You promised ${w.ringName} television.`, "good");
      } else if (choice === "b") {
        w.morale = clamp(w.morale + (hasTrait(w, "humble") ? 2 : -3), 12, 100);
        done(`Told ${w.ringName} to wait`, `${w.ringName} waits. For now.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 10, 12, 100);
        done(`No push`, `${w.ringName} was told no.`, "bad");
      }
      break;
    }
    case "want-release": {
      if (!w) break;
      if (choice === "a") {
        cutLoose(s, w);
        logNews(s, rng, { headline: `${w.ringName} released`, body: `${w.ringName} asked out. You cut them.`, kind: "rumor" });
        done(`${w.ringName} released`, `${w.ringName} was released to a handshake deal.`, "neutral");
      } else if (choice === "b") {
        const bumpPay = 350 + w.popularity * 8;
        if (w.contract.monthlySalary > 0) w.contract.monthlySalary += bumpPay;
        else w.contract.appearanceFee += Math.round(bumpPay / 4);
        w.morale = clamp(w.morale + 8, 12, 100);
        done(`Paid ${w.ringName} to stay`, `A bump. ${w.ringName} stays. For now.`, "good");
      } else {
        w.morale = clamp(w.morale - 14, 8, 100);
        done(`Held ${w.ringName}`, `The contract stays. ${w.ringName} stays. Morale drops.`, "bad");
      }
      break;
    }
    case "pay-ask": {
      if (!w) break;
      const ask = Number(ev.notes) || 600;
      if (choice === "a") {
        if (w.contract.monthlySalary > 0) w.contract.monthlySalary += ask;
        else w.contract.appearanceFee += Math.round(ask / 4);
        w.morale = clamp(w.morale + 10, 12, 100);
        done(`Raise for ${w.ringName}`, `You paid it. ${w.ringName} is quieter.`, "good");
      } else if (choice === "b") {
        const half = Math.round(ask / 2);
        if (w.contract.monthlySalary > 0) w.contract.monthlySalary += half;
        else w.contract.appearanceFee += Math.round(half / 4);
        w.morale = clamp(w.morale + 3, 12, 100);
        done(`Half a raise`, `Half the raise. ${w.ringName} took it.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 9, 12, 100);
        done(`No raise`, `The number stayed. ${w.ringName} heard it.`, "bad");
      }
      break;
    }
    case "title-demand": {
      if (!w) break;
      if (choice === "a") {
        w.morale = clamp(w.morale + 8, 12, 100);
        w.momentum = clamp((w.momentum ?? 10) + 6, 0, 100);
        done(`Shot promised`, `You promised ${w.ringName} a title match.`, "good");
      } else if (choice === "b") {
        w.morale = clamp(w.morale + 1, 12, 100);
        done(`Not yet`, `${w.ringName} waits on the title.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 10, 12, 100);
        done(`No shot`, `${w.ringName} was told no on the title.`, "bad");
      }
      break;
    }
    case "walkout": {
      if (!w) break;
      if (choice === "a") {
        w.morale = clamp(w.morale + 6, 12, 100);
        if (promo) s.ownerHappiness = clamp(s.ownerHappiness - 3, 0, 100);
        done(`Called ${w.ringName} back`, `You called ${w.ringName} back. They came in.`, "neutral");
      } else if (choice === "b") {
        const fine = 1000 + w.popularity * 15;
        give(s, Math.min(fine, 2500));
        sendAway(w, 6, "Walked out. Sat.");
        w.morale = clamp(w.morale - 5, 12, 100);
        done(`${w.ringName} fined`, `Fine and a sit for ${w.ringName}.`, "neutral");
      } else if (choice === "c") {
        cutLoose(s, w);
        done(`${w.ringName} cut`, `Walkout. ${w.ringName} was released.`, "bad");
      } else {
        sendAway(w, 6, "Walked out. Sat.");
        w.morale = clamp(w.morale - 8, 12, 100);
        done(`${w.ringName} came back`, `${w.ringName} came back. The note sat on the desk.`, "neutral");
      }
      break;
    }
    case "wellness": {
      if (!w) break;
      if (choice === "a") {
        sendAway(w, 14, "Wellness sit.");
        done(`${w.ringName} sat`, `Wellness. ${w.ringName} sits until the test is done.`, "neutral");
      } else if (choice === "b") {
        w.morale = clamp(w.morale + 2, 12, 100);
        if (chance(rng, 0.28)) {
          logNews(s, rng, {
            headline: `${w.ringName} wellness rumor`,
            body: `${w.ringName} worked. The rumor is still out.`,
            kind: "scandal",
          });
        }
        done(`${w.ringName} works`, `They work. The wellness file is still open.`, "neutral");
      } else {
        w.popularity = clamp(w.popularity - (chance(rng, 0.4) ? 3 : 0), 2, 99);
        done(`Ignored wellness`, `You ignored the wellness rumor.`, "bad");
      }
      break;
    }
    case "car-wreck": {
      if (!w) break;
      if (choice === "a") {
        const kind = INJURY_KINDS.find((k) => k.id === "bruised-ribs") ?? INJURY_KINDS.find((k) => k.grade === "niggle")!;
        inflictInjury(s, w, rng, { kind });
        sendAway(w, 5, "Wreck. Looked at.");
        done(`${w.ringName} to hospital`, `Wreck. You sent ${w.ringName} in. They sit.`, "neutral");
      } else if (choice === "b") {
        w.condition = clamp(w.condition - 10, 20, 100);
        done(`${w.ringName} on house shows`, `Sore. They stay on the card.`, "neutral");
      } else if (chance(rng, 0.35)) {
        const kind = INJURY_KINDS.find((k) => k.id === "concussion-mild") ?? INJURY_KINDS.find((k) => k.grade === "minor")!;
        inflictInjury(s, w, rng, { kind });
        done(`${w.ringName} wasn't fine`, `You called the wreck fine. ${w.ringName} is hurt.`, "bad");
      } else {
        w.condition = clamp(w.condition - 4, 20, 100);
        done(`${w.ringName} walked away`, `${w.ringName} walked away from the wreck.`, "neutral");
      }
      break;
    }
    case "visa": {
      if (!w) break;
      if (choice === "a") {
        pay(s, 2400);
        w.morale = clamp(w.morale + 4, 12, 100);
        done(`Lawyer for ${w.ringName}`, `You paid the lawyer. ${w.ringName} stays on the loop.`, "good");
      } else if (choice === "b") {
        sendAway(w, 16, "Visa. Waiting on paper.");
        done(`${w.ringName} waits on paper`, `They sit until immigration says they can fly.`, "neutral");
      } else if (chance(rng, 0.4)) {
        sendAway(w, 21, "Missed a flight. Paper.");
        w.morale = clamp(w.morale - 6, 12, 100);
        done(`${w.ringName} missed a date`, `The paper caught them. They're out.`, "bad");
      } else {
        done(`${w.ringName} made it`, `They cleared the visa.`, "neutral");
      }
      break;
    }
    case "shoot-promo": {
      if (!w) break;
      if (choice === "a") {
        w.popularity = clamp(w.popularity + 3, 2, 99);
        w.morale = clamp(w.morale + 4, 12, 100);
        logNews(s, rng, { headline: `${w.ringName} went off-script`, body: `The crowd bought the shoot.`, kind: "rumor" });
        done(`Left the shoot`, `You called it a work. Popularity up.`, "good");
      } else if (choice === "b") {
        w.morale = clamp(w.morale - 5, 12, 100);
        give(s, 500);
        done(`${w.ringName} apologized`, `Fine and an on-camera apology.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 3, 12, 100);
        done(`Warned ${w.ringName}`, `Next time they're gone. They heard it.`, "neutral");
      }
      break;
    }
    case "want-time-off": {
      if (!w) break;
      if (choice === "a") {
        sendAway(w, 28, "Time off. Asked for it.");
        w.morale = clamp(w.morale + 8, 12, 100);
        w.condition = clamp(w.condition + 8, 20, 100);
        done(`${w.ringName} off a month`, `A month. ${w.ringName} goes home. They'll come back.`, "good");
      } else if (choice === "b") {
        sendAway(w, 10, "Short sit.");
        w.morale = clamp(w.morale + 3, 12, 100);
        done(`${w.ringName} off ten days`, `Ten days off. ${w.ringName} took it.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 10, 12, 100);
        w.condition = clamp(w.condition - 4, 20, 100);
        done(`${w.ringName} stays on the road`, `They stay on the road. Morale drops.`, "bad");
      }
      break;
    }
    case "creative-clash": {
      if (!w) break;
      if (choice === "a") {
        w.morale = clamp(w.morale + 7, 12, 100);
        done(`Rewrite open`, `Creative will meet ${w.ringName} about the gimmick.`, "good");
      } else if (choice === "b") {
        w.morale = clamp(w.morale + 2, 12, 100);
        done(`Tweak the gimmick`, `Small tweak. Name stays.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 8, 12, 100);
        done(`Gimmick stays`, `The gimmick stays. ${w.ringName} works it anyway.`, "bad");
      }
      break;
    }
    case "skill-jump": {
      if (!w) break;
      bump(w, "technical", 2);
      bump(w, "psychology", hasTrait(w, "hard-worker") ? 2 : 1);
      if (choice === "a") {
        w.popularity = clamp(w.popularity + 2, 2, 99);
        w.morale = clamp(w.morale + 6, 12, 100);
        done(`${w.ringName} on television`, `${w.ringName} goes on television.`, "good");
      } else if (choice === "b") {
        bump(w, "stamina", 1);
        w.morale = clamp(w.morale + 3, 12, 100);
        done(`${w.ringName} keeps working`, `They stay on house shows.`, "good");
      } else {
        w.morale = clamp(w.morale + 1, 12, 100);
        done(`Noted`, `They improved. No announcement.`, "neutral");
      }
      break;
    }
    case "legend-clinic": {
      if (!w) break;
      if (choice === "c") {
        w.morale = clamp(w.morale - 3, 12, 100);
        done(`No clinic`, `The vet offered. You were booked.`, "neutral");
      } else {
        if (choice === "b") pay(s, 600);
        bump(w, "psychology", 1);
        if (o) {
          bump(o, "technical", 3);
          bump(o, "psychology", 2);
          o.morale = clamp(o.morale + 6, 12, 100);
        }
        w.morale = clamp(w.morale + 5, 12, 100);
        done(`Clinic ran`, `${w.ringName} ran the clinic for ${o?.ringName ?? "the younger wrestler"}.`, "good");
      }
      break;
    }
    case "indie-date": {
      if (!w) break;
      if (choice === "a") {
        sendAway(w, 3, "Indie date.");
        w.morale = clamp(w.morale + 4, 12, 100);
        if (chance(rng, 0.2)) bump(w, "technical", 1);
        done(`${w.ringName} on an indie`, `Saturday somewhere else. They asked. You said yes.`, "good");
      } else if (choice === "b") {
        sendAway(w, 3, "Indie date. Split.");
        give(s, 400 + w.popularity * 8);
        w.morale = clamp(w.morale + 2, 12, 100);
        done(`Split the indie`, `They work the date. The office takes a cut.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 5, 12, 100);
        done(`No indie date`, `${w.ringName} stays in town. They wanted the Saturday.`, "neutral");
      }
      break;
    }
    case "japan-excursion": {
      if (!w) break;
      if (choice === "a") {
        sendAway(w, 70, "Excursion. Japan.");
        w.morale = clamp(w.morale + 8, 12, 100);
        bump(w, "technical", 4);
        bump(w, "psychology", 3);
        bump(w, "stamina", 2);
        bump(w, "charisma", -1);
        done(`${w.ringName} to Japan`, `${w.ringName} goes to Japan for months.`, "good");
      } else if (choice === "b") {
        sendAway(w, 42, "Short excursion.");
        w.morale = clamp(w.morale + 5, 12, 100);
        bump(w, "technical", 2);
        bump(w, "psychology", 1);
        done(`${w.ringName} six weeks`, `Six weeks overseas.`, "good");
      } else {
        w.morale = clamp(w.morale - 8, 12, 100);
        done(`No excursion`, `${w.ringName} stays. No excursion.`, "bad");
      }
      break;
    }
    case "want-fight": {
      if (!w) break;
      const sport = (ev.notes as CombatSport) || "mma";
      if (choice === "a") {
        w.combat = w.combat ?? {
          desire: 50,
          sport,
          orgId: null,
          weight: "light",
          wins: 0,
          losses: 0,
          draws: 0,
          kos: 0,
          campDays: 0,
          canWork: true,
          canAngle: true,
          amateur: true,
          gamesEligible: true,
          notes: "",
        };
        w.combat.desire = clamp(w.combat.desire + 6, 4, 96);
        const org =
          orgsOf(s).find((o) => (sport === "mma" ? o.kind === "mma" : sport === "boxing" ? o.kind === "boxing" : o.kind === "kick" || o.kind === "mma")) ??
          orgsOf(s)[0];
        if (org && eligibleForFight(s, w, sport, org)) spawnFightOffer(s, rng, w, org, sport);
        done(`Taking the call`, `You took the call. A fight offer is coming for ${w.ringName}.`, "good");
      } else if (choice === "b") {
        w.combat && (w.combat.desire = clamp(w.combat.desire + 2, 4, 96));
        w.morale = clamp(w.morale - 2, 12, 100);
        done(`After this cycle`, `${w.ringName} waits until after this television cycle.`, "neutral");
      } else {
        if (w.combat) w.combat.desire = clamp(w.combat.desire - 4, 4, 96);
        w.morale = clamp(w.morale - 10, 12, 100);
        done(`No fight`, `No fight. ${w.ringName} stays. Morale drops.`, "bad");
      }
      break;
    }
    case "fan-incident": {
      if (!w) break;
      if (choice === "a") {
        w.morale = clamp(w.morale + 6, 12, 100);
        livingHere(s).forEach((x) => {
          if (x.id !== w.id) x.morale = clamp(x.morale + 1, 12, 100);
        });
        if (promo) s.ownerHappiness = clamp(s.ownerHappiness - 2, 0, 100);
        done(`Backed ${w.ringName}`, `You backed ${w.ringName}. The fan is banned.`, "good");
      } else if (choice === "b") {
        w.morale = clamp(w.morale - 6, 12, 100);
        give(s, 400);
        done(`Fined ${w.ringName}`, `Fine for going over the rail.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 8, 12, 100);
        w.popularity = clamp(w.popularity + 1, 2, 99);
        done(`Said nothing`, `No statement on the fan incident.`, "bad");
      }
      break;
    }
    case "drunk-show": {
      if (!w) break;
      if (choice === "a") {
        sendAway(w, 7, "Sent home. Nightlife.");
        w.morale = clamp(w.morale - 6, 12, 100);
        give(s, 700);
        done(`${w.ringName} sent home`, `${w.ringName} sent home and fined.`, "neutral");
      } else if (choice === "b") {
        w.condition = clamp(w.condition - 6, 20, 100);
        w.morale = clamp(w.morale - 2, 12, 100);
        done(`${w.ringName} on the stick`, `No match. A promo only.`, "neutral");
      } else {
        w.condition = clamp(w.condition - 14, 16, 100);
        w.stats.psychology = clamp(w.stats.psychology - 1, 8, 96);
        logNews(s, rng, { headline: `${w.ringName} looked off`, body: `They worked. People noticed.`, kind: "rumor" });
        done(`${w.ringName} worked drunk`, `${w.ringName} worked drunk.`, "bad");
      }
      break;
    }
    case "games-window": {
      if (!w) break;
      if (choice === "a") {
        const worlds = ev.notes === "Worlds";
        const org = worlds
          ? s.combatOrgs["circuit-worlds"]
          : s.combatOrgs["summit"] ?? orgsOf(s).find((o) => o.kind === "games");
        const sports: CombatSport[] = worlds
          ? ["freestyle", "greco", "judo", "amateur-boxing", "folkstyle"]
          : ["freestyle", "greco", "judo", "amateur-boxing"];
        const sport = sports.find((sp) => org && eligibleForFight(s, w, sp, org)) ?? "freestyle";
        if (org) spawnFightOffer(s, rng, w, org, sport);
        if (w.combat) w.combat.desire = clamp(w.combat.desire + 8, 4, 96);
        done(
          worlds ? `${w.ringName} to Worlds` : `${w.ringName} to trials`,
          worlds
            ? `Circuit Worlds. You signed off. Amateur paper. Camp is short.`
            : `The Games. You signed off. Long camp. They miss television.`,
          "good",
        );
      } else if (choice === "b") {
        w.morale = clamp(w.morale - 4, 12, 100);
        done(`After the cycle`, `You kept ${w.ringName} for this cycle.`, "neutral");
      } else {
        w.morale = clamp(w.morale - 12, 12, 100);
        if (w.combat) w.combat.desire = clamp(w.combat.desire - 6, 4, 96);
        done(`No Games`, `No amateur camp. ${w.ringName} stays.`, "bad");
      }
      break;
    }
    case "mentor": {
      if (!w) break;
      if (choice === "c") {
        if (o) o.morale = clamp(o.morale - 3, 12, 100);
        done(`No pairing`, `They work their own programs.`, "neutral");
      } else {
        if (choice === "b") {
          pay(s, 500);
          w.morale = clamp(w.morale + 4, 12, 100);
        } else w.morale = clamp(w.morale + 3, 12, 100);
        if (o) {
          bump(o, "psychology", 2);
          bump(o, "technical", 1);
          o.morale = clamp(o.morale + 5, 12, 100);
        }
        done(`Paired`, `${o?.ringName ?? "The younger wrestler"} is paired with ${w.ringName}.`, "good");
      }
      break;
    }
    case "tv-note": {
      if (choice === "a") {
        if (w) {
          w.morale = clamp(w.morale + 6, 12, 100);
          w.momentum = clamp((w.momentum ?? 10) + 5, 0, 100);
        }
        if (promo) s.ownerHappiness = clamp(s.ownerHappiness + 3, 0, 100);
        done(`Network note taken`, `You took the network note.`, "good");
      } else if (choice === "b") {
        done(`Network can wait`, `A maybe. They'll write another note.`, "neutral");
      } else {
        if (promo) s.ownerHappiness = clamp(s.ownerHappiness - 4, 0, 100);
        done(`We book our show`, `The office books the show. The network was told no.`, "neutral");
      }
      break;
    }
    case "arrest": {
      if (!w) break;
      if (choice === "a") {
        pay(s, 1800 + w.popularity * 20);
        sendAway(w, 12, "Arrest. Bond posted.");
        w.morale = clamp(w.morale + 2, 12, 100);
        logNews(s, rng, { headline: `${w.ringName} arrested`, body: `Overnight. The office posted bond.`, kind: "scandal" });
        done(`Bond posted`, `You posted bond. ${w.ringName} sits. The papers have a line.`, "neutral");
      } else if (choice === "b") {
        sendAway(w, 14, "Arrest. Their problem.");
        w.morale = clamp(w.morale - 8, 12, 100);
        logNews(s, rng, { headline: `${w.ringName} arrested`, body: `${w.ringName} sits. They pay their own.`, kind: "scandal" });
        done(`${w.ringName} sits`, `${w.ringName} sits and pays their own bond.`, "neutral");
      } else if (choice === "c") {
        cutLoose(s, w);
        logNews(s, rng, { headline: `${w.ringName} cut after arrest`, body: `The office didn't wait on a court date.`, kind: "scandal" });
        done(`${w.ringName} cut`, `Arrest. ${w.ringName} was released.`, "bad");
      } else {
        sendAway(w, 14, "Arrest. Their problem.");
        w.morale = clamp(w.morale - 8, 12, 100);
        logNews(s, rng, { headline: `${w.ringName} arrested`, body: `${w.ringName} sits. They pay their own.`, kind: "scandal" });
        done(`${w.ringName} sits`, `${w.ringName} sits and pays their own bond. The note expired.`, "neutral");
      }
      break;
    }
    case "failed-test": {
      if (!w) break;
      if (choice === "a") {
        sendAway(w, 60, "Failed test. Sixty-day sit.");
        if (w.combat) {
          w.combat.amateur = false;
          w.combat.gamesEligible = false;
        }
        w.morale = clamp(w.morale - 8, 12, 100);
        logNews(s, rng, { headline: `${w.ringName} suspended`, body: `Wellness. Sixty days. Amateur eligibility is gone.`, kind: "scandal" });
        done(`Sixty-day sit`, `${w.ringName} sits sixty. Commissions care. The Games don't take a failed test.`, "bad");
      } else if (choice === "b") {
        sendAway(w, 30, "Failed test. Thirty-day sit.");
        pay(s, 0);
        give(s, 1200);
        w.morale = clamp(w.morale - 5, 12, 100);
        logNews(s, rng, { headline: `${w.ringName} fined, sat`, body: `Thirty days. A fine. The papers have it.`, kind: "scandal" });
        done(`Thirty and a fine`, `Thirty days and a fine. It is public.`, "neutral");
      } else {
        w.morale = clamp(w.morale + 3, 12, 100);
        if (chance(rng, 0.55)) {
          w.popularity = clamp(w.popularity - 6, 2, 99);
          if (promo) s.ownerHappiness = clamp(s.ownerHappiness - 8, 0, 100);
          logNews(s, rng, { headline: `${w.ringName} failed test leaked`, body: `The cover leaked. The office is in it.`, kind: "scandal" });
          done(`It leaked`, `You covered it. It leaked.`, "bad");
        } else {
          done(`Covered`, `It did not leak. The file is still open.`, "neutral");
        }
      }
      break;
    }
    default:
      break;
  }

  if (ign && w && !ev.notes) {
    w.morale = clamp(w.morale - 3, 12, 100);
    done(`Ignored`, `You ignored it. ${w.ringName} noticed.`, "bad");
  }
}

function pushEvent(s: GameSave, rng: () => number, kind: DeskEventKind, built: Built) {
  const ev: DeskEvent = {
    id: uid("desk", rng),
    kind,
    title: built.title,
    body: built.body,
    wrestlerId: built.wrestlerId,
    otherId: built.otherId,
    status: "open",
    daysLeft: built.daysLeft,
    tone: built.tone,
    choices: built.choices,
    notes: built.notes,
  };
  s.deskEvents.unshift(ev);
  const w = built.wrestlerId ? s.wrestlers[built.wrestlerId] : undefined;
  pushMail(s, rng, {
    from: "Talent relations",
    title: built.title,
    preview: built.body.slice(0, 140),
    body: `${built.body} The office has ${built.daysLeft} day${built.daysLeft === 1 ? "" : "s"} to answer.`,
    tone: built.tone,
    kind: "request",
    wrestlerId: w?.id,
    eventId: ev.id,
  });
  return ev;
}

function weightedPick(rng: () => number) {
  const total = BUILDERS.reduce((n, b) => n + b.weight, 0);
  let roll = rng() * total;
  for (const b of BUILDERS) {
    roll -= b.weight;
    if (roll <= 0) return b;
  }
  return BUILDERS[0]!;
}

function spawnOne(s: GameSave, rng: () => number) {
  if (openOf(s).length >= 4) return null;
  for (let i = 0; i < 8; i++) {
    const row = weightedPick(rng);
    if (busyWithKind(s, row.kind)) continue;
    const built = row.build(s, rng);
    if (!built) continue;
    if (built.wrestlerId && openOf(s).some((e) => e.wrestlerId === built.wrestlerId)) continue;
    return pushEvent(s, rng, row.kind, built);
  }
  return null;
}

export function hydrateHappenings(s: GameSave, rng: () => number) {
  if (!Array.isArray(s.deskEvents)) s.deskEvents = [];
  for (const w of Object.values(s.wrestlers ?? {})) {
    if (typeof w.awayDays !== "number") w.awayDays = 0;
  }
  if (s.deskEvents.length) return;
  spawnOne(s, rng);
  if (chance(rng, 0.55)) spawnOne(s, rng);
}

export function resolveHappening(s: GameSave, rng: () => number, eventId: string, choiceId: string) {
  const ev = (s.deskEvents ?? []).find((e) => e.id === eventId);
  if (!ev || ev.status !== "open") return false;
  if (choiceId !== "ignore" && !ev.choices.some((c) => c.id === choiceId)) return false;
  ev.status = choiceId === "ignore" ? "expired" : "resolved";
  ev.resolvedChoice = choiceId;
  ev.daysLeft = 0;
  applyChoice(s, rng, ev, choiceId);
  s.news = s.news.slice(0, NEWS_CAP);
  return true;
}

export function tickHappenings(s: GameSave, rng: () => number) {
  if (!Array.isArray(s.deskEvents)) s.deskEvents = [];
  for (const w of Object.values(s.wrestlers ?? {})) {
    if ((w.awayDays ?? 0) > 0) {
      w.awayDays = Math.max(0, (w.awayDays ?? 1) - 1);
      if (w.awayDays === 0) w.awayNote = undefined;
    }
  }
  for (const ev of s.deskEvents) {
    if (ev.status !== "open") continue;
    ev.daysLeft = Math.max(0, ev.daysLeft - 1);
    if (ev.daysLeft > 0) continue;
    ev.status = "expired";
    ev.resolvedChoice = "ignore";
    applyChoice(s, rng, ev, "ignore");
  }
  const roster = livingHere(s).length;
  const p = roster >= 28 ? 0.22 : roster >= 16 ? 0.16 : 0.1;
  if (s.day % 7 === 3) spawnOne(s, rng);
  else if (chance(rng, p)) spawnOne(s, rng);
  s.deskEvents = s.deskEvents.slice(0, 40);
  s.news = s.news.slice(0, NEWS_CAP);
}

export function happeningHint(s: GameSave) {
  const open = openHappenings(s);
  if (!open.length) return "Nothing on the desk";
  if (open.length === 1) return open[0]!.title;
  return `${open.length} on the desk`;
}
