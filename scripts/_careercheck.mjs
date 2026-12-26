import { createJiti } from "jiti";
const jiti = createJiti(import.meta.url);
const { createBookerGame } = jiti("../src/lib/game/world.ts");
const { autoBook, runPlayerShow, advanceDay, todaysShows } = jiti("../src/lib/game/booking.ts");
const { mulberry32 } = jiti("../src/lib/game/rng.ts");
const { activeTeams } = jiti("../src/lib/game/teams.ts");

const s = createBookerGame({ playerName: "Office", role: "owner", companyId: "jsw" }, 0x4a5357);
const rngFor = () => mulberry32((s.seed + s.year * 10007 + s.month * 131 + s.day * 17 + s.news.length * 3 + s.shows.length) >>> 0);
const name = (id) => s.wrestlers[id]?.ringName ?? id;

const startPop = s.promotions.jsw.popularity;
const startMood = s.ownerHappiness;
const startPrestige = s.promotions.jsw.prestige;
const watch = ["allan-boughes", "bill-elwood", "ocho-loco", "holiday-mars"].map((id) => ({ id, pop: s.wrestlers[id].popularity, exp: s.wrestlers[id].experience }));
let changes = [];
let titleChecks = [];
let days = 0;
while (days < 100) {
  const before = Object.fromEntries(["jsw-tag", "jsw-world", "jsw-womens-tag"].map((id) => [id, [s.titles[id]?.holderId, s.titles[id]?.partnerId, s.titles[id]?.weeksHeld, s.titles[id]?.reignWeeks]]));
  for (const show of todaysShows(s)) {
    if (!show.booked || show.segments.length === 0) autoBook(s, show, rngFor());
    if (show.kind === "event" && titleChecks.length < 4) {
      const seg = show.segments.find((x) => x.titleId === "jsw-tag" || x.titleId === "jsw-world");
      if (seg) {
        const t = s.titles[seg.titleId];
        const ids = seg.workerIds.filter(Boolean);
        const champs = [t.holderId, t.partnerId].filter(Boolean);
        const win = seg.winnerId;
        titleChecks.push({
          date: `${s.month}/${s.day}`,
          title: seg.titleId,
          weeks: t.weeksHeld,
          plan: t.reignWeeks,
          champs: champs.map(name),
          winner: name(win),
          kept: champs.includes(win),
        });
      }
    }
    runPlayerShow(s, show, rngFor());
  }
  for (const id of Object.keys(before)) {
    const t = s.titles[id];
    const now = [t?.holderId, t?.partnerId].join();
    const was = [before[id][0], before[id][1]].join();
    if (now !== was) changes.push({ d: `${s.year}-${s.month}-${s.day}`, id, from: before[id].slice(0, 2).map(name), to: [t?.holderId, t?.partnerId].map(name), weeks: before[id][2], plan: before[id][3] });
  }
  advanceDay(s, rngFor());
  days++;
}
const young = Object.values(s.wrestlers).filter((w) => w.contract?.promotionId === "jsw" && w.age <= 26 && !w.retired);
const expMoved = young.filter((w) => (w.expBank ?? 0) > 0 || w.experience > 0).length;
console.log(JSON.stringify({
  date: `${s.year}-${s.month}-${s.day}`,
  company: { pop: [startPop, s.promotions.jsw.popularity], prestige: [startPrestige, s.promotions.jsw.prestige], mood: [startMood, s.ownerHappiness], tokyo: s.promotions.jsw.areaPop ?? null },
  belts: ["jsw-tag", "jsw-world", "jsw-womens", "jsw-womens-tag"].map((id) => ({ id, holder: name(s.titles[id]?.holderId), partner: name(s.titles[id]?.partnerId), weeks: s.titles[id]?.weeksHeld, plan: s.titles[id]?.reignWeeks, prestige: s.titles[id]?.prestige })),
  checks: titleChecks,
  changes,
  watch: watch.map((row) => ({ name: name(row.id), pop: [row.pop, s.wrestlers[row.id]?.popularity], exp: [row.exp, s.wrestlers[row.id]?.experience], bank: s.wrestlers[row.id]?.expBank ?? 0, mom: s.wrestlers[row.id]?.momentum })),
  youngWithBank: expMoved,
  retired: Object.values(s.wrestlers).filter((w) => w.retired).map((w) => w.ringName).slice(0, 8),
  teams: activeTeams(s, "jsw").map((t) => t.name),
}, null, 2));
