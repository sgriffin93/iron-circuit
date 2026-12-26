import { chance, clamp, irand, pick, uid } from "./rng";
import { daysInMonth, weekdayOf } from "./booking-data";
import { addBond, bondsOf, dropBond, hasBond, otherId } from "./bonds";
import { setHalt } from "./talks";
import { endFeud } from "./feuds";
import { pushMail } from "./mail";
import { scandalWeight } from "./personality";
import { NEWS_CAP } from "./types";
import type { GameSave, LifeBeat, LifeKind, Promotion, Show, Wrestler } from "./types";

function takenRomantically(s: GameSave, id: string) {
	return bondsOf(s, id).some((b) => b.kind === "dating" || b.kind === "married");
}
function living(s: GameSave): Wrestler[] {
	return Object.values(s.wrestlers).filter((w) => !w.dead && !w.celebrity && !w.prospect);
}
function logBeat(s: GameSave, kind: LifeKind, ids: string[], rng: () => number) {
	if (!s.lifeLog) s.lifeLog = [];
	const beat = {
		id: uid("life", rng),
		year: s.year,
		week: s.week,
		kind,
		wrestlerIds: ids
	};
	s.lifeLog.unshift(beat);
	s.lifeLog = s.lifeLog.slice(0, 80);
	return beat;
}
function recently(s: GameSave, kind: LifeKind, id?: string) {
	return (s.lifeLog ?? []).some((b) => b.kind === kind && b.year === s.year && b.week >= s.week - 3 && (!id || b.wrestlerIds.includes(id)));
}
function pushLife(s: GameSave, rng: () => number, item: { headline: string; body: string; kind: "life" | "scandal" | "obit"; ids: string[]; life: LifeKind }) {
	logBeat(s, item.life, item.ids, rng);
	s.news.unshift({
		id: uid("life", rng),
		week: s.week,
		year: s.year,
		headline: item.headline,
		body: item.body,
		kind: item.kind,
		source: item.kind === "obit" ? "The Circuit" : item.kind === "scandal" ? "The Circuit" : "Local paper",
		desk: "life"
	});
	if (s.news.length > NEWS_CAP) s.news.length = NEWS_CAP;
}
function venueForLife(promo: Promotion, s: GameSave) {
	return Object.values(s.venues).find((v) => v.region === promo.region) ?? Object.values(s.venues)[0];
}
function scheduleTribute(s: GameSave, w: Wrestler, rng: () => number) {
	const promo = s.promotions[w.contract.promotionId] ?? s.promotions[s.companyId];
	if (!promo) return;
	let y = s.year;
	let m = s.month;
	let d = s.day + 10 + irand(rng, 0, 4);
	while (d > daysInMonth(y, m)) {
		d -= daysInMonth(y, m);
		m += 1;
		if (m > 12) {
			m = 1;
			y += 1;
		}
	}
	while (weekdayOf(y, m, d) !== 6) {
		d += 1;
		if (d > daysInMonth(y, m)) {
			d = 1;
			m += 1;
			if (m > 12) {
				m = 1;
				y += 1;
			}
		}
	}
	const venue = venueForLife(promo, s);
	const show: Show = {
		id: uid("trib", rng),
		promotionId: promo.id,
		name: `${promo.shortName} Tribute: ${w.ringName}`,
		kind: "event",
		intent: "major",
		year: y,
		month: m,
		day: d,
		venueId: venue?.id ?? Object.keys(s.venues)[0] ?? "v1",
		dealId: null,
		recurringId: null,
		ticketPrice: promo.ticketPrice,
		segments: [],
		booked: false,
		announced: true,
		ran: false
	};
	s.shows.push(show);
	pushLife(s, rng, {
		headline: `${promo.shortName} dates a tribute for ${w.ringName}`,
		body: `${show.name} is scheduled for ${m}/${d}. The company said fans asked for it.`,
		kind: "life",
		ids: [w.id],
		life: "tribute"
	});
}
function killWorker(s: GameSave, w: Wrestler, rng: () => number, cause: string) {
	w.dead = true;
	w.injuredWeeks = 99;
	const home = s.promotions[w.contract.promotionId];
	if (home) home.rosterIds = home.rosterIds.filter((id) => id !== w.id);
	for (const p of Object.values(s.promotions)) p.rosterIds = p.rosterIds.filter((id) => id !== w.id);
	for (const t of Object.values(s.titles)) if (t.holderId === w.id) {
		t.holderId = null;
		t.weeksHeld = 0;
	}
	for (const f of s.feuds ?? []) {
		if (f.ended) continue;
		if (f.members.some((m) => m.wrestlerId === w.id)) endFeud(s, f.id, `${w.ringName} died. The program ended.`, rng);
	}
	for (const bond of bondsOf(s, w.id)) {
		const other = s.wrestlers[otherId(bond, w.id)];
		if (!other || other.dead) continue;
		if (bond.kind === "family" || bond.kind === "dating" || bond.kind === "married" || bond.kind === "best-friend") other.morale = clamp(other.morale - 18, 8, 100);
		else other.morale = clamp(other.morale - 4, 8, 100);
	}
	const ours = home?.id === s.companyId;
	pushLife(s, rng, {
		headline: `${w.ringName}, ${w.age}, has died`,
		body: `${w.ringName} (${w.name}), ${w.age}, of ${w.hometown}. ${cause} ${home ? `${home.shortName} hasn't posted a statement.` : "They were between offices."}`,
		kind: "obit",
		ids: [w.id],
		life: "death"
	});
	if (ours) {
		pushMail(s, rng, {
			from: "Office",
			title: `${w.ringName}`,
			preview: `${w.ringName} died.`,
			body: `${w.ringName} died. ${cause} Talent relations is calling the family. Take them off upcoming shows.`,
			tone: "bad",
			kind: "office",
			wrestlerId: w.id
		});
		setHalt(s, {
			kind: "death",
			title: `${w.ringName} has died`,
			body: cause,
			wrestlerId: w.id
		});
	}
	if (w.popularity >= 28 || w.age >= 50) scheduleTribute(s, w, rng);
}
function tryDating(s: GameSave, rng: () => number) {
	if (!chance(rng, .07)) return;
	const pool = living(s).filter((w) => w.age >= 21 && w.age <= 46 && !takenRomantically(s, w.id));
	if (pool.length < 2) return;
	const a = pick(rng, pool);
	const bPool = pool.filter((x) => x.id !== a.id && Math.abs(x.age - a.age) <= 14 && !hasBond(s, a.id, x.id) && (x.contract.promotionId === a.contract.promotionId || chance(rng, .25)));
	if (!bPool.length) return;
	const b = pick(rng, bPool);
	const known = chance(rng, .4);
	addBond(s, a.id, b.id, "dating", rng, {
		heat: 48,
		known,
		sinceYear: s.year
	});
	pushLife(s, rng, {
		headline: known ? `${a.ringName} and ${b.ringName} said to be together` : `${a.ringName} spotted with ${b.ringName}`,
		body: known ? `A source close to both says they are together. Neither office would comment. ${a.ringName} is ${a.age}. ${b.ringName} is ${b.age}.` : `A photo is making the rounds of ${a.ringName} and ${b.ringName} at dinner.`,
		kind: "life",
		ids: [a.id, b.id],
		life: "dating"
	});
}
function tryBreakup(s: GameSave, rng: () => number) {
	if (!chance(rng, .03)) return;
	const dates = (s.bonds ?? []).filter((b) => b.kind === "dating");
	if (!dates.length) return;
	const bond = pick(rng, dates);
	const a = s.wrestlers[bond.a];
	const b = s.wrestlers[bond.b];
	if (!a || !b || a.dead || b.dead) return;
	dropBond(s, a.id, b.id);
	a.morale = clamp(a.morale - 6, 8, 100);
	b.morale = clamp(b.morale - 6, 8, 100);
	pushLife(s, rng, {
		headline: `${a.ringName} and ${b.ringName} said to have split`,
		body: `They split. ${bond.known ? "It was public." : "It was not confirmed before."}`,
		kind: "life",
		ids: [a.id, b.id],
		life: "breakup"
	});
}
function tryCharity(s: GameSave, rng: () => number) {
	if (!chance(rng, .08)) return;
	const pool = living(s).filter((w) => w.alignment !== "heel" && w.popularity >= 18 && !recently(s, "charity", w.id));
	if (!pool.length) return;
	const w = pick(rng, pool);
	const cause = pick(rng, [
		"a kids' hospital in their hometown",
		"a firehouse that booked them in '09",
		"a scholarship at the old rec center",
		"flood relief two counties over",
		"a gym that still lets amateurs in for nothing"
	]);
	w.morale = clamp(w.morale + 3, 10, 100);
	if (w.popularity < 90) w.popularity = clamp(w.popularity + 1, 1, 99);
	pushLife(s, rng, {
		headline: `${w.ringName} writes a check to ${cause.includes("hospital") ? "the hospital" : "the hometown"}`,
		body: `${w.ringName} put money toward ${cause}. A local paper ran it. ${s.promotions[w.contract.promotionId]?.shortName ?? "The office"} was not told first.`,
		kind: "life",
		ids: [w.id],
		life: "charity"
	});
}
function tryScandal(s: GameSave, rng: () => number) {
	const pool = living(s).filter((w) => w.popularity >= 16 && !recently(s, "scandal", w.id) && !recently(s, "arrest", w.id));
	if (!pool.length) return;
	const w = pick(rng, pool);
	if (!chance(rng, Math.min(0.18, Math.max(0.012, 0.04 + scandalWeight(w))))) return;
	const arrest = chance(rng, .28);
	const line = arrest ? pick(rng, [
		`picked up on a misdemeanor after a bar in ${w.hometown.split(",")[0] ?? "town"}`,
		"held overnight. Bail in the morning",
		"cited after a parking-lot argument"
	]) : pick(rng, [
		"had a backstage argument that spilled into the parking lot",
		"drew a wellness rumor the company will not confirm",
		"had old messages make the rounds",
		"no-showed a paid appearance two states over",
		"had a photo from a private party get out"
	]);
	w.morale = clamp(w.morale - (arrest ? 14 : 8), 8, 100);
	if (w.popularity >= 40) w.popularity = clamp(w.popularity - 2, 1, 99);
	const home = s.promotions[w.contract.promotionId];
	pushLife(s, rng, {
		headline: arrest ? `${w.ringName} arrested` : `${w.ringName} in the papers this morning`,
		body: `${w.ringName} ${line}. ${home ? `${home.shortName} released a line: "We're aware."` : "They're between companies."}`,
		kind: "scandal",
		ids: [w.id],
		life: arrest ? "arrest" : "scandal"
	});
	if (home?.id === s.companyId && w.popularity >= 28) {
		pushMail(s, rng, {
			from: "Talent Relations",
			title: arrest ? `${w.ringName} was picked up` : `A problem with ${w.ringName}`,
			preview: `${w.ringName} ${line}.`,
			body: `${w.ringName} ${line}. Pull them off TV if needed. It is in the papers.`,
			tone: "bad",
			kind: "office",
			wrestlerId: w.id
		});
		setHalt(s, {
			kind: "scandal",
			title: arrest ? `${w.ringName} was arrested` : `${w.ringName} is in the papers`,
			body: `${w.ringName} ${line}.`,
			wrestlerId: w.id
		});
	}
}
function tryDeath(s: GameSave, rng: () => number) {
	if (!chance(rng, .0038)) return;
	const pool = living(s).filter((w) => !w.isPlayer);
	if (!pool.length) return;
	const weighted = pool.map((w) => ({
		w,
		n: w.age >= 58 ? 8 : w.age >= 48 ? 3 : w.age >= 38 ? 1 : .25
	}));
	const total = weighted.reduce((n, x) => n + x.n, 0);
	let roll = rng() * total;
	let chosen = weighted[0].w;
	for (const row of weighted) {
		roll -= row.n;
		if (roll <= 0) {
			chosen = row.w;
			break;
		}
	}
	const cause = chosen.age >= 55 ? pick(rng, [
		"Passed in their sleep.",
		"A heart problem. The family asked for privacy.",
		"Gone this morning. No foul play."
	]) : pick(rng, [
		"A wreck on the interstate between towns.",
		"An accident at home. The family asked for privacy.",
		"Complications after a procedure."
	]);
	killWorker(s, chosen, rng, cause);
}
function tryHealth(s: GameSave, rng: () => number) {
	if (!chance(rng, .045)) return;
	const pool = living(s).filter((w) => w.age >= 32 && w.injuredWeeks <= 0 && !recently(s, "health", w.id));
	if (!pool.length) return;
	const w = pick(rng, pool);
	const scare = pick(rng, [
		"missed a taping. The office called it the flu",
		"was seen leaving a clinic",
		"sat out a house show on doctor's orders"
	]);
	w.condition = clamp(w.condition - irand(rng, 6, 14), 12, 100);
	pushLife(s, rng, {
		headline: `${w.ringName} sitting out a date`,
		body: `${w.ringName} ${scare}. ${s.promotions[w.contract.promotionId]?.shortName ?? "The office"} called it precaution.`,
		kind: "life",
		ids: [w.id],
		life: "health"
	});
}
function trySocial(s: GameSave, rng: () => number) {
	if (!chance(rng, .09)) return;
	const pool = living(s).filter((w) => w.popularity >= 12);
	if (!pool.length) return;
	const w = pick(rng, pool);
	const line = pick(rng, [
		`posted a picture from home`,
		`liked a post they shouldn't have liked. It was up for an hour`,
		`went on local radio and talked about their father`,
		`got into it with a fan account. The office asked them to stop. They did not`,
		`showed up at a high-school gym unannounced and worked a clinic for nothing`
	]);
	pushLife(s, rng, {
		headline: `${w.ringName} on their own time`,
		body: `${w.ringName} ${line}.`,
		kind: "life",
		ids: [w.id],
		life: "social"
	});
}
function tryPublicDating(s: GameSave, rng: () => number) {
	const hidden = (s.bonds ?? []).filter((b) => (b.kind === "dating" || b.kind === "married") && !b.known);
	if (!hidden.length || !chance(rng, .2)) return;
	const bond = pick(rng, hidden);
	const a = s.wrestlers[bond.a];
	const b = s.wrestlers[bond.b];
	if (!a || !b) return;
	bond.known = true;
	pushLife(s, rng, {
		headline: `${a.ringName} and ${b.ringName} confirmed they are together`,
		body: `They stopped denying it. Fans knew two weeks ago and the companies knew last week.`,
		kind: "life",
		ids: [a.id, b.id],
		life: "dating"
	});
}
function tryFamilyNews(s: GameSave, rng: () => number) {
	if (!chance(rng, .03)) return;
	const fam = (s.bonds ?? []).filter((b) => b.kind === "family");
	if (!fam.length) return;
	const bond = pick(rng, fam);
	const a = s.wrestlers[bond.a];
	const b = s.wrestlers[bond.b];
	if (!a || !b || a.dead || b.dead) return;
	pushLife(s, rng, {
		headline: `${a.ringName} and ${b.ringName} are family`,
		body: `${a.ringName} and ${b.ringName} are related.`,
		kind: "life",
		ids: [a.id, b.id],
		life: "family"
	});
}
function tryMarriage(s: GameSave, rng: () => number) {
	if (!chance(rng, .012)) return;
	const dates = (s.bonds ?? []).filter((b) => b.kind === "dating" && b.known && s.year - b.sinceYear >= 1 && !recently(s, "dating", b.a));
	if (!dates.length) return;
	const bond = pick(rng, dates);
	const a = s.wrestlers[bond.a];
	const b = s.wrestlers[bond.b];
	if (!a || !b || a.dead || b.dead) return;
	bond.kind = "married";
	bond.heat = clamp(bond.heat + 12, 40, 100);
	a.morale = clamp(a.morale + 6, 10, 100);
	b.morale = clamp(b.morale + 6, 10, 100);
	pushLife(s, rng, {
		headline: `${a.ringName} and ${b.ringName} got married`,
		body: `${a.ringName} and ${b.ringName} got married. The offices found out with everyone else.`,
		kind: "life",
		ids: [a.id, b.id],
		life: "dating"
	});
}
export function tickLife(s: GameSave, rng: () => number) {
	if (!s.lifeLog) s.lifeLog = [];
	tryPublicDating(s, rng);
	tryDating(s, rng);
	tryMarriage(s, rng);
	tryBreakup(s, rng);
	tryCharity(s, rng);
	tryScandal(s, rng);
	tryHealth(s, rng);
	trySocial(s, rng);
	tryFamilyNews(s, rng);
	tryDeath(s, rng);
}
export function seedLifeBackfill(s: GameSave, rng: () => number) {
	if ((s.lifeLog ?? []).length) return;
	const people = living(s);
	if (!people.length) return;
	const charity = pick(rng, people.filter((w) => w.alignment !== "heel" && w.popularity >= 20));
	if (charity) pushLife(s, rng, {
		headline: `${charity.ringName} paid a hospital bill`,
		body: `Last month, ${charity.ringName} paid a hospital bill in ${charity.hometown.split(",")[0] ?? "town"}. A nurse talked. Dirt sheets ran it.`,
		kind: "life",
		ids: [charity.id],
		life: "charity"
	});
	const dates = (s.bonds ?? []).filter((b) => b.kind === "dating" || b.kind === "married");
	if (dates[0]) {
		const a = s.wrestlers[dates[0].a];
		const b = s.wrestlers[dates[0].b];
		if (a && b) pushLife(s, rng, {
			headline: dates[0].known ? `${a.ringName} and ${b.ringName} ${dates[0].kind === "married" ? "are married" : "have been together"}` : `${a.ringName} and ${b.ringName} seen at the same restaurant`,
			body: dates[0].known ? `Together since ${dates[0].sinceYear}. ${a.ringName} and ${b.ringName}.` : `${a.ringName} and ${b.ringName} were at the same restaurant twice in ten days.`,
			kind: "life",
			ids: [a.id, b.id],
			life: "dating"
		});
	}
	const hate = (s.bonds ?? []).filter((b) => b.kind === "hatred" || b.kind === "rival")[0];
	if (hate) {
		const a = s.wrestlers[hate.a];
		const b = s.wrestlers[hate.b];
		if (a && b) pushLife(s, rng, {
			headline: `${a.ringName} and ${b.ringName} still not speaking`,
			body: `${a.ringName} and ${b.ringName} have ${hate.kind === "hatred" ? "hatred" : "a real rivalry"}. People who work with both say keep them apart.`,
			kind: "life",
			ids: [a.id, b.id],
			life: "social"
		});
	}
	const star = pick(rng, people.filter((w) => w.popularity >= 30));
	if (star && chance(rng, .7)) pushLife(s, rng, {
		headline: `${star.ringName} on local radio`,
		body: `${star.ringName} talked about ${star.hometown}, the road, and a parent who still doesn't watch. No plug for the show.`,
		kind: "life",
		ids: [star.id],
		life: "social"
	});
}
