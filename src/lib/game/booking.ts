import {
  BROADCASTERS,
  COMPANY_OWNERS,
  DEFAULT_TV,
  MONTHS,
  SIZE_COST,
  TIMESLOT_LABEL,
  VENUES,
  WEEKDAY_FULL,
  WEEKDAYS,
  daysInMonth,
  weekdayOf,
} from "./booking-data";
import { gradeCard, habitOf, productOf, shapeCard, stampAfterFarm } from "./product";
import { morningStories, narrateSegment } from "./flavor";
import { rateAngle, rateCard, rateMatch, showExpectation } from "./match-rate";
import {
  advanceCrowd,
  advanceCrowdAngle,
  aimOf,
  planOf,
  startingCrowd,
  suggestBooking,
} from "./match-aims";
import { crewOf } from "./staff";
import { buildingFactor, businessPop, driftSkills, ownerChair, patienceScale, playerSkills, showSkillAdjust } from "./skills";
import {
  asCrowdWorker,
  entertainmentOf,
  rumorForPhrase,
  tickCatchphrase,
} from "./crowd-voice";
import {
  appearanceCost,
  canOffer,
  defaultKind,
  defaultKindFor,
  defaultStip,
  dropToHandshake,
  isDevelopmentalPromo,
  isSalaryKind,
  releaseCost,
  rosterPayroll,
  slotCount,
  stampContract,
  signingCost,
  suggestedOffer,
  applyOffer,
  weeklyCost,
} from "./contracts";
import { clamp, irand, uid } from "./rng";
import { npcPoach, spawnPitches, spawnRaids, tickRaids } from "./creative";
import { pushMail } from "./mail";
import { applyFeudsFromShow, feudForSegment, openFeudsOf, strictNeed } from "./feuds";
import { commitLegacy, ensureLegacy, legacyGate, legacyPreviewLine, legacyShowImpact, tickLegacy } from "./legacy";
import { followedDirection, gradeDeskFromShow, producerNote, spawnDeskWeek } from "./creative-desk";
import { holidayEventName, holidayGateMult, isDarkDay } from "./calendar-us";
import { noteRelease, noteSigning, noteTitleChange } from "./biography";
import { applyReleaseBonds } from "./bonds";
import { askingOut, closeTalksFor, openTalkWindows, tickTalkWindows } from "./talks";
import { tickLife } from "./life";
import { tickStories } from "./stories";
import { namedMatch, preferredTeamPair, pruneUnits, teamOfWorker, tickTeamsFromShow } from "./teams";
import { applyShowInjuries, canBookMatch, tickInjuries, vacateIfHeld } from "./injuries";
import { tickBirthdays } from "./peak";
import {
	addPop,
	ensureReign,
	fadeMomentum,
	grantPop,
	learnFromWork,
	payForOverness,
	planSpan,
	prestigeOnChange,
	prestigeOnDefense,
	readPop,
	standingKey,
	stationOf,
	touchMomentum,
} from "./career";
import { applyCrossoverDefense, dropInvitesForShow } from "./title-travel";
import { onNewYear, recordShowYear } from "./awards";
import { applyPleNames, applyPleToShow, hasPleSchedule, slotFor } from "./events";
import {
  celebAppearanceFee,
  celebrityGateBoost,
  freezeCelebPop,
  noteCelebAppearance,
  tickCelebrities,
} from "./celebrities";
import {
  stipendOnMonth,
  workerHome,
  applyJointRelations,
  bookableRoster,
  applyFarmDirective,
} from "./affiliations";
import { tickGyms, tickGymCosts } from "./gyms";
import { tickHollywood } from "./hollywood";
import { tickCombat } from "./combat-sports";
import { tickHappenings } from "./happenings";
import { tickArrivals } from "./talent";
import { tickNetworkCosts } from "./network";
import { NEWS_CAP } from "./types";
import { fileShowReviews, tickPress } from "./press";
import type {
  AgentNote,
  BroadcastDeal,
  Division,
  Feud,
  GameSave,
  OwnerGoal,
  Promotion,
  RecurringTv,
  Segment,
  SegmentKind,
  SegmentResult,
  Show,
  ShowIntent,
  ShowKind,
  ShowReport,
  Venue,
  Wrestler,
} from "./types";

export function formatMoney(n: number) {
	return `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}
export function dateLabel(year: number, month: number, day: number) {
	return `${WEEKDAYS[weekdayOf(year, month, day)] ?? ""} ${month}/${day}/${year}`;
}
export function longDate(year: number, month: number, day: number) {
	return `${WEEKDAY_FULL[weekdayOf(year, month, day)] ?? ""} ${day} ${MONTHS[month - 1] ?? ""} ${year}`;
}
export function companyOf(s: GameSave): Promotion {
	return s.promotions[s.companyId]!;
}
export function rosterOf(s: GameSave, promotionId = s.companyId): Wrestler[] {
	const p = s.promotions[promotionId];
	if (!p) return [];
	return p.rosterIds.map((id) => s.wrestlers[id]).filter((w) => Boolean(w) && !w.dead);
}
export function upcomingShows(s: GameSave, n = 8): Show[] {
	return s.shows.filter((sh) => (sh.promotionId === s.companyId || sh.partnerId === s.companyId) && !sh.ran).sort((a, b) => a.year - b.year || a.month - b.month || a.day - b.day).slice(0, n);
}
export function todaysShows(s: GameSave): Show[] {
	return s.shows.filter((sh) => (sh.promotionId === s.companyId || sh.partnerId === s.companyId) && !sh.ran && sh.year === s.year && sh.month === s.month && sh.day === s.day);
}
export function kindLabel(kind: ShowKind) {
	if (kind === "tv") return "Television";
	if (kind === "house") return "House date";
	return "Event";
}
export function rateSegment(seg: Segment, wrestlers: Record<string, Wrestler>, promo: Promotion, kind: ShowKind, extras?: { feuds?: Feud[]; save?: GameSave; intent?: ShowIntent; roster?: Wrestler[]; titlePrestige?: number; rng?: () => number; crowdIn?: number; isMain?: boolean; place?: string | null }) {
	const people = seg.workerIds.map((id) => wrestlers[id]).filter(Boolean);
	if (!people.length) return {
		rating: 18,
		crowd: 12,
		notes: "Empty segment.",
		agentNotes: [{
			text: "You sent out nobody. Don't do that.",
			tone: "bad" as const
		}]
	};
	if (seg.kind === "angle") {
		const r = rateAngle({
			seg,
			people,
			promo,
			kind,
			feuds: extras?.feuds,
			save: extras?.save,
			place: extras?.place
		});
		return {
			rating: r.rating,
			crowd: r.crowd,
			notes: r.notes,
			agentNotes: r.agentNotes
		};
	}
	const r = rateMatch({
		seg,
		people,
		promo,
		kind,
		intent: extras?.intent,
		roster: extras?.roster,
		titlePrestige: extras?.titlePrestige,
		rng: extras?.rng,
		crowdIn: extras?.crowdIn,
		feuds: extras?.feuds,
		isMain: extras?.isMain,
		save: extras?.save,
		place: extras?.place
	});
	return {
		rating: r.rating,
		crowd: r.crowd,
		notes: r.notes,
		agentNotes: r.agentNotes
	};
}
export function liveCost(promo: Promotion, kind: ShowKind) {
	const base = SIZE_COST[promo.size] ?? 1e3;
	return kind === "house" ? Math.round(base * .2) : base;
}
export function expectedAttendance(s: GameSave, show: Show) {
	const promo = s.promotions[show.promotionId];
	const venue = s.venues[show.venueId] ?? VENUES[0];
	const place = standingKey(show);
	let att = readPop(promo, place) * 18 + venue.quality * 6;
	if (show.kind === "event") att *= show.intent === "major" ? 2.4 : 1.7;
	else if (show.kind === "tv") att *= .85;
	else att *= .55;
	if (show.announced) {
		const stars = show.segments.flatMap((seg) => seg.workerIds).map((id) => {
			const w = s.wrestlers[id];
			return w ? readPop(w, place) : 0;
		});
		const top = Math.max(0, ...stars);
		att *= 1 + Math.min(.45, top / 220);
	}
	const price = show.ticketPrice || promo.ticketPrice;
	att *= clamp(1.25 - price / 140, .45, 1.2);
	att *= holidayGateMult(show.year, show.month, show.day);
	att *= 1 + celebrityGateBoost(s, show);
	att *= legacyGate(s, show);
	if (show.partnerId) att *= 1.12;
	return clamp(Math.round(att), 40, venue.capacity);
}
export function viewership(s: GameSave, show: Show, rating: number) {
	if (!show.dealId || show.kind === "house") return 0;
	const deal = s.deals[show.dealId];
	if (!deal || deal.status !== "active") return 0;
	const bc = s.broadcasters[deal.broadcasterId] ?? BROADCASTERS.find((b) => b.id === deal.broadcasterId);
	if (!bc) return 0;
	const slot = deal.timeslot === "primetime" ? 1.35 : deal.timeslot === "fringe" ? 1 : deal.timeslot === "daytime" ? .7 : .55;
	let viewers = rating / 100 * (bc.prestige / 100) * slot;
	if (bc.kind === "public") viewers *= 1.45;
	else if (bc.kind === "commercial") viewers *= 1.15;
	else if (bc.kind === "subscription") viewers *= .7;
	else viewers *= .22;
	const base = bc.size === "global" ? 92e4 : bc.size === "national" ? 28e4 : bc.size === "regional" ? 48e3 : 9e3;
	return Math.round(base * viewers);
}
export function tvPayout(deal: BroadcastDeal, viewers: number, rating: number) {
	if (deal.kind === "public") return 0;
	if (deal.kind === "ppv") return Math.round(viewers * (.04 + rating / 800)) * 18;
	const quality = clamp(.65 + (rating - deal.minRating) / 80, .4, 1.35);
	return Math.round(deal.weeklyPayout * quality);
}
export function showCosts(s: GameSave, show: Show) {
	const promo = s.promotions[show.promotionId];
	const venue = s.venues[show.venueId];
	return liveCost(promo, show.kind) + (venue?.cost ?? 200);
}
export function cardPreview(s: GameSave, show: Show) {
	const promo = s.promotions[show.promotionId];
	const roster = rosterOf(s, show.promotionId);
	let crowd = startingCrowd(promo, show.kind);
	const rows = show.segments.map((seg) => {
		const r = rateSegment(seg, s.wrestlers, promo, show.kind, {
			intent: show.intent,
			roster,
			titlePrestige: seg.titleId ? s.titles[seg.titleId]?.prestige : void 0,
			crowdIn: crowd,
			feuds: s.feuds,
			isMain: show.segments[show.segments.length - 1]?.id === seg.id && seg.kind === "match",
			save: s,
			place: standingKey(show)
		});
		if (seg.kind === "match") crowd = advanceCrowd(crowd, aimOf(seg), r.rating, show.kind);
		else crowd = advanceCrowdAngle(crowd, r.rating, seg.angleType);
		return {
			kind: seg.kind,
			rating: r.rating,
			minutes: seg.minutes
		};
	});
	const minutes = rows.reduce((n, r) => n + r.minutes, 0);
	const fit = gradeCard(promo, show.segments, s, show.kind);
	const rating = clamp(Math.round(rateCard(rows, show.kind, promo.ownerStyle) + fit.adjust + showSkillAdjust(s, show.promotionId, rows)), 12, 99);
	return {
		rating,
		minutes,
		target: show.kind === "tv" ? 40 : show.kind === "event" ? 70 : 28,
		attendance: expectedAttendance(s, show),
		costs: Math.round(showCosts(s, show) * buildingFactor(s, show.promotionId)),
		towns: show.segments.some((seg) => seg.kind === "match") ? fit.tone : "",
		fitLines: show.segments.some((seg) => seg.kind === "match") ? fit.lines.slice(0, 3) : [],
		memory: legacyPreviewLine(s, show)
	};
}
function nightBar(promo: Promotion, show: Show) {
	const place = standingKey(show);
	const local = readPop(promo, place);
	const expectSize = !place ? promo.size : local >= 68 ? promo.size : local >= 48 ? "national" as const : "regional" as const;
	return { local, expected: showExpectation(expectSize, show.kind, local) };
}
function cardHasMatch(show: Show) {
	return show.segments.some((seg) => seg.kind === "match" && seg.workerIds.filter(Boolean).length >= 2);
}
export function simulateShow(s: GameSave, show: Show, rng: () => number): ShowReport {
	const promo = s.promotions[show.promotionId];
	const venue = s.venues[show.venueId] ?? VENUES[0];
	const roster = rosterOf(s, show.promotionId);
	const results = [];
	let crowdTemp = startingCrowd(promo, show.kind);
	for (const seg of show.segments) {
		const people = seg.workerIds.map((id) => s.wrestlers[id]).filter(Boolean);
		const titleName = seg.titleId ? s.titles[seg.titleId]?.name ?? null : null;
		const r = rateSegment(seg, s.wrestlers, promo, show.kind, {
			intent: show.intent,
			rng,
			roster,
			titlePrestige: seg.titleId ? s.titles[seg.titleId]?.prestige : void 0,
			crowdIn: crowdTemp,
			feuds: s.feuds,
			isMain: show.segments[show.segments.length - 1]?.id === seg.id && seg.kind === "match",
			save: s,
			place: standingKey(show)
		});
		const flavor = narrateSegment(seg, people, promo, show, r.rating, rng, titleName, crewOf(s, promo.id), crowdTemp, s.feuds, s);
		if (seg.kind === "match") crowdTemp = advanceCrowd(crowdTemp, aimOf(seg), r.rating, show.kind);
		else crowdTemp = advanceCrowdAngle(crowdTemp, r.rating, seg.angleType);
		results.push({
			segmentId: seg.id,
			name: seg.name,
			rating: r.rating,
			notes: r.notes,
			playByPlay: flavor.playByPlay,
			finish: flavor.finish,
			finishKind: flavor.finishKind,
			crowd: r.crowd ?? flavor.crowd,
			agentNotes: mergeAgentNotes((flavor.agentNotes ?? []) as AgentNote[], (r.agentNotes ?? []) as AgentNote[]),
			workerIds: seg.workerIds.filter(Boolean),
			winnerId: seg.winnerId,
			titleId: seg.titleId,
			kind: seg.kind,
			minutes: seg.minutes,
			division: seg.division,
			matchAim: seg.matchAim,
			agentPlan: seg.agentPlan,
			spots: seg.spots,
			spotsHit: flavor.spotsHit ?? [],
			angleType: seg.angleType,
			angleAim: seg.angleAim
		});
	}
	const fit = gradeCard(promo, results, s, show.kind);
	const ratedRows = results.map((row) => ({
		kind: row.kind,
		rating: row.rating,
		minutes: row.minutes
	}));
	const rating = clamp(Math.round(rateCard(ratedRows, show.kind, promo.ownerStyle) + fit.adjust + showSkillAdjust(s, show.promotionId, ratedRows)), 12, 99);
	const attendance = clamp(Math.round(expectedAttendance(s, show) * (.82 + rng() * .28) * (.7 + rating / 280) * fit.gate), 30, venue.capacity);
	const viewers = viewership(s, show, rating);
	const deal = show.dealId ? s.deals[show.dealId] : void 0;
	const tvMoney = deal && deal.status === "active" ? tvPayout(deal, viewers, rating) : 0;
	const gate = attendance * (show.ticketPrice || promo.ticketPrice);
	const used = new Set(show.segments.flatMap((seg) => seg.workerIds));
	const cuts = [];
	let payroll = 0;
	for (const id of used) {
		const w = s.wrestlers[id];
		if (!w) continue;
		payroll += appearanceCost(w.contract, show.kind === "house");
		payroll += celebAppearanceFee(w);
		cuts.push(w.contract.merchCut);
	}
	payroll += Math.round(rosterOf(s, promo.id).reduce((n, w) => n + weeklyCost(w.contract), 0) / (show.kind === "house" ? 6 : 4));
	const avgCut = cuts.length ? cuts.reduce((a, b) => a + b, 0) / cuts.length : 8;
	const merch = Math.round(attendance * (1.4 + promo.popularity * .04) * (show.kind === "house" ? .6 : 1) * (1 - avgCut / 100));
	const costs = Math.round((liveCost(promo, show.kind) + (s.venues[show.venueId]?.cost ?? 200)) * buildingFactor(s, show.promotionId));
	const profit = gate + merch + tvMoney - costs - payroll;
	const { local, expected } = nightBar(promo, show);
	let popDelta = 0;
	if (rating >= expected.hot) popDelta = 2;
	else if (rating >= expected.bar + 8) popDelta = 1;
	else if (rating <= expected.limp) popDelta = -1;
	const coldHouse = show.kind === "house" && local < 48;
	if (show.kind === "house" && !coldHouse) popDelta = Math.min(0, popDelta);
	if (show.kind !== "house" && fit.score >= 74 && popDelta > 0) popDelta += 1;
	if (fit.score < 38 && rating <= expected.limp) popDelta -= 1;
	if (show.kind === "tv" && viewers > 5e3 && rating >= expected.hot) popDelta += 1;
	if ((show.intent === "throwaway" || show.intent === "bshow") && !coldHouse) popDelta = Math.min(0, popDelta);
	if (coldHouse && popDelta > 1) popDelta = 1;
	if (show.promotionId === s.companyId) popDelta += businessPop(ownerChair(s).business, popDelta, show.kind === "house");
	const memory = legacyShowImpact(s, show, results);
	popDelta = clamp(popDelta + memory.pop, -3, 3);
	if (show.abroad && popDelta > 1) popDelta = 1;
	const headlines = [];
	if (rating >= expected.hot + 10) headlines.push(`${show.name} drew strong (${rating}).`);
	else if (rating >= expected.hot) headlines.push(`${show.name} did clean business (${rating}).`);
	else if (rating <= expected.limp) headlines.push(`${show.name} was a weak show (${rating}).`);
	else headlines.push(`${show.name} posted a ${rating}.`);
	if (show.kind === "tv" && viewers) headlines.push(`${(viewers / 1e3).toFixed(0)}k watched on ${s.broadcasters[deal?.broadcasterId ?? ""]?.name ?? "TV"}.`);
	if (show.promotionId === s.companyId) headlines.push(...memory.lines);
	return {
		showId: show.id,
		showName: show.name,
		kind: show.kind,
		year: show.year,
		month: show.month,
		day: show.day,
		venueName: venue.name,
		promoName: promo.name,
		rating,
		attendance,
		capacity: venue.capacity,
		viewers,
		gate,
		merch,
		tvMoney,
		costs,
		payroll,
		profit,
		popDelta,
		segments: results,
		headlines,
		ownerNote: null
	};
}
export function applyShowResult(s: GameSave, show: Show, report: ShowReport, rng: () => number) {
	const promo = s.promotions[show.promotionId];
	promo.money += report.profit;
	const place = standingKey(show);
	addPop(promo, place, report.popDelta);
	if (place && report.rating >= 86 && report.popDelta > 0 && promo.popularity < 92) promo.popularity = clamp(promo.popularity + 1, 1, 99);
	show.ran = true;
	show.booked = true;
	const used = new Set(show.segments.flatMap((seg) => seg.workerIds));
	for (const id of used) {
		const w = s.wrestlers[id];
		if (!w) continue;
		const drain = show.kind === "house" ? 4 : show.kind === "tv" ? 8 : 11;
		w.condition = clamp(w.condition - drain + irand(rng, -2, 3), 12, 100);
		const { expected } = nightBar(promo, show);
		const night = report.rating >= expected.hot ? 3 : report.rating >= expected.bar ? 1 : report.rating <= expected.limp ? -2 : 0;
		w.morale = clamp(w.morale + night, 10, 100);
		noteCelebAppearance(w);
		freezeCelebPop(w);
	}
	const injuryHeadlines = applyShowInjuries(s, show, show.segments, rng);
	report.headlines.push(...injuryHeadlines);
	commitLegacy(s, show, report, rng);
	const matchSegs = show.segments.filter((seg) => seg.kind === "match");
	for (const seg of show.segments) {
		if (seg.kind === "angle") {
			const people = seg.workerIds.map((id) => s.wrestlers[id]).filter((w): w is Wrestler => Boolean(w));
			const rated = report.segments.find((r) => r.segmentId === seg.id);
			for (const w of people) learnFromWork(w, people.filter((o) => o.id !== w.id), "angle", seg.minutes, rated?.rating ?? 50, rng());
			continue;
		}
		if (seg.kind !== "match") continue;
		const ids = seg.workerIds.filter(Boolean);
		const winIdx = seg.winnerId ? ids.indexOf(seg.winnerId) : -1;
		const winning = new Set<string>();
		if (seg.winnerId) winning.add(seg.winnerId);
		if (ids.length >= 4 && winIdx >= 0) {
			const mateIdx = winIdx < 2 ? 1 - winIdx : winIdx === 2 ? 3 : 2;
			if (ids[mateIdx]) winning.add(ids[mateIdx]);
		}
		const winner = seg.winnerId ? s.wrestlers[seg.winnerId] : null;
		const plan = planOf(seg);
		const squash = aimOf(seg) === "squash" || plan.includes("dominate");
		const protect = plan.includes("keep-strong") || plan.includes("open");
		const rated = report.segments.find((r) => r.segmentId === seg.id);
		const rating = rated?.rating ?? 0;
		const feud = feudForSegment(s.feuds, show.promotionId, ids);
		const feudHot = Boolean(feud && feud.heat >= 55);
		const isMain = matchSegs[matchSegs.length - 1]?.id === seg.id;
		const workers = ids.map((id) => s.wrestlers[id]).filter((w): w is Wrestler => Boolean(w));
		for (const w of workers) learnFromWork(w, workers.filter((o) => o.id !== w.id), "match", seg.minutes, rating, rng());
		const beatStar = workers.some((w) => !winning.has(w.id) && w.popularity >= 70);
		if (winner) {
			winner.wins += 1;
			touchMomentum(winner, s.week, { wonFall: true, partnerWin: false, lost: false, squash, protect, rating, titleWin: false, feudHot, main: isMain, beatStar });
			const bump = grantPop(winner, place, rating, { size: promo.size, kind: show.kind, viewers: report.viewers, wonFall: true, partner: false, titleWin: false, feudHot, main: isMain }, s.week);
			const note = bump ? payForOverness(winner) : null;
			if (note && s.companyId === show.promotionId) report.headlines.push(note);
			freezeCelebPop(winner);
		}
		for (const id of winning) {
			if (id === seg.winnerId) continue;
			const mate = s.wrestlers[id];
			if (!mate) continue;
			mate.wins += 1;
			touchMomentum(mate, s.week, { wonFall: false, partnerWin: true, lost: false, squash, protect, rating, titleWin: false, feudHot, main: isMain, beatStar });
			const bump = grantPop(mate, place, rating, { size: promo.size, kind: show.kind, viewers: report.viewers, wonFall: false, partner: true, titleWin: false, feudHot, main: isMain }, s.week);
			const note = bump ? payForOverness(mate) : null;
			if (note && s.companyId === show.promotionId) report.headlines.push(note);
			freezeCelebPop(mate);
		}
		for (const id of ids) {
			if (winning.has(id)) continue;
			const w = s.wrestlers[id];
			if (!w) continue;
			w.losses += 1;
			touchMomentum(w, s.week, { wonFall: false, partnerWin: false, lost: true, squash, protect, rating, titleWin: false, feudHot, main: isMain, beatStar: false });
			const station = stationOf(w);
			if (!protect && (squash || rating < 42) && (station === "upper" || station === "main") && w.momentum >= 35) addPop(w, place, -1);
			if (squash && w.popularity >= 42) w.morale = clamp(w.morale - 6, 10, 100);
			if ((station === "main" || station === "upper") && squash) w.morale = clamp(w.morale - 3, 10, 100);
			freezeCelebPop(w);
			if ((w.contract.perks.includes("no-job") || w.contract.perks.includes("creative")) && !protect) w.morale = clamp(w.morale - (seg.minutes < 8 ? 8 : 4), 10, 100);
		}
		if (seg.titleId && winner) {
			const t = s.titles[seg.titleId];
			if (t) {
				const defense = applyCrossoverDefense(s, t, show, winner, seg.workerIds.filter(Boolean));
				if (defense.missingChampion) report.headlines.push(`The ${t.name} was advertised, but the champion wasn't in the match. The title doesn't change hands.`);
				else if (defense.changed) {
					const previous = t.holderId ? s.wrestlers[t.holderId] : null;
					const heldWeeks = t.weeksHeld ?? 0;
					prestigeOnChange(t, heldWeeks, rating);
					const ids = seg.workerIds.filter(Boolean);
					const idx = ids.indexOf(winner.id);
					const tag = t.division === "tag" || t.division === "womens-tag";
					const mateIdx = tag && idx >= 0 ? (idx < 2 ? 1 - idx : idx === 2 ? 3 : 2) : -1;
					t.holderId = winner.id;
					t.partnerId = tag && mateIdx >= 0 ? ids[mateIdx] ?? null : null;
					t.weeksHeld = 0;
					t.reignWeeks = planSpan(t.division, habitOf(promo), productOf(promo).reign, rng());
					const titleCtx = { size: promo.size, kind: show.kind, viewers: report.viewers, wonFall: true, partner: false, titleWin: true, feudHot, main: isMain };
					grantPop(winner, place, rating, titleCtx, s.week);
					touchMomentum(winner, s.week, { wonFall: true, partnerWin: false, lost: false, squash, protect, rating, titleWin: true, feudHot, main: isMain, beatStar });
					const mate = t.partnerId ? s.wrestlers[t.partnerId] : null;
					if (mate) {
						const mateCtx = { ...titleCtx, wonFall: false, partner: true };
						grantPop(mate, place, rating, mateCtx, s.week);
						const note = payForOverness(mate);
						if (note && s.companyId === show.promotionId) report.headlines.push(note);
					}
					const note = payForOverness(winner);
					if (note && s.companyId === show.promotionId) report.headlines.push(note);
					noteTitleChange(s, winner, t, previous);
					const who = mate ? `${winner.ringName} and ${mate.ringName}` : winner.ringName;
					report.headlines.unshift(`${who} win${mate ? "" : "s"} the ${t.name}.`);
					if (s.companyId === show.promotionId) s.news.unshift({
						id: uid("title", rng),
						week: s.week,
						year: s.year,
						headline: `${who} win${mate ? "" : "s"} the ${t.name}`,
						body: previous ? `${who} took the ${t.name} off ${previous.ringName} at ${show.name}.` : `${who} won the vacant ${t.name} at ${show.name}.`,
						kind: "title",
						source: "Results",
						desk: "results"
					});
				} else if (!defense.missingChampion) prestigeOnDefense(t, rating);
			}
		}
	}
	const teamRatings: Record<string, number> = {};
	for (const row of report.segments) teamRatings[row.segmentId] = row.rating;
	tickTeamsFromShow(s, show.segments, teamRatings, rng);
	dropInvitesForShow(s, show.id);
	const rated = new Map(report.segments.map((row) => [row.segmentId, row]));
	for (const seg of show.segments) {
		const row = rated.get(seg.id);
		if (!row) continue;
		const starId = seg.kind === "angle" ? seg.workerIds[0] : seg.winnerId ?? seg.workerIds[0];
		const w = starId ? s.wrestlers[starId] : void 0;
		if (!w?.catchphrase) continue;
		const promoHit = seg.kind === "angle" && (seg.angleType === "promo" || seg.angleType === "interview" || seg.angleType === "hype" || !seg.angleType);
		const poseHit = seg.kind === "match" && row.rating >= 58 && row.crowd >= 52;
		if (!promoHit && !poseHit) continue;
		const before = w.catchphrase;
		const tick = tickCatchphrase(asCrowdWorker(w), {
			promoRating: row.rating,
			crowdHot: row.crowd >= 55,
			entertainment: entertainmentOf(promo)
		});
		w.catchphrase = {
			text: before.text,
			over: tick.over,
			hits: tick.hits
		};
		if (tick.crossed && s.companyId === show.promotionId) {
			const copy = rumorForPhrase(asCrowdWorker(w), tick.crossed);
			s.news.unshift({
				id: uid("phrase", rng),
				week: s.week,
				year: s.year,
				headline: copy.headline,
				body: copy.body,
				kind: "rumor",
				source: "The Circuit",
				desk: "rumor"
			});
		}
	}
	applyFeudsFromShow(s, show, report, rng);
	recordShowYear(s, show, report);
	if (s.companyId === show.promotionId) {
		gradeDeskFromShow(s, report.segments);
		for (const row of report.segments) {
			const feud = feudForSegment(s.feuds, show.promotionId, row.workerIds);
			if (!feud) continue;
			const note = producerNote(s, feud, feud.direction ? followedDirection(feud, row) : null);
			if (note) row.agentNotes.unshift(note);
		}
	}
	applyJointRelations(s, show);
	for (const id of promo.rosterIds) {
		if (used.has(id)) continue;
		const w = s.wrestlers[id];
		if (!w || w.injuredWeeks > 0) continue;
		if (show.kind !== "house" && show.intent !== "throwaway" && (w.idleDays ?? 0) >= 28) w.morale = clamp(w.morale - 1, 10, 100);
		w.condition = clamp(w.condition + (show.kind === "house" ? 2 : 4), 12, 100);
	}
	if (s.companyId === show.promotionId) {
		if (s.role === "owner") s.money = promo.money;
		if (s.role === "booker") {
			s.showBudget = Math.max(0, s.showBudget - Math.round(report.costs * .25));
			if (report.costs > showBudgetCap(s) + report.costs * .25) s.ownerHappiness = clamp(s.ownerHappiness - 4, 0, 100);
		}
		report.ownerNote = ownerNoteFor(s, report);
		s.showReport = report;
		const card = report.segments.filter((r) => r.kind === "match").map((r) => {
			const win = r.winnerId ? s.wrestlers[r.winnerId]?.ringName : null;
			return win ? `${r.name} — ${win} (${r.rating})` : `${r.name} (${r.rating})`;
		}).join(". ") || report.headlines.slice(1).join(" ");
		const hurtLine = report.headlines.filter((h) => h.includes("is hurt")).join(" ");
		s.news.unshift({
			id: uid("news", rng),
			week: s.week,
			year: s.year,
			headline: report.headlines[0] ?? `Results: ${show.name} (${report.rating})`,
			body: [card, hurtLine].filter(Boolean).join(" ") || report.segments.map((r) => r.notes).join(" "),
			kind: show.kind === "tv" ? "tv" : "match",
			source: show.kind === "tv" ? "Broadcast" : "Results",
			desk: show.kind === "tv" ? "broadcast" : "results"
		});
		s.news = s.news.slice(0, NEWS_CAP);
	}
	fileShowReviews(s, show, report);
}
export function ownerNoteFor(s: GameSave, report: ShowReport) {
	if (s.role !== "booker") return null;
	const promo = companyOf(s);
	const style = promo.ownerStyle;
	const bits = [];
	const expect = showExpectation(promo.size, report.kind, promo.popularity);
	if (report.rating < expect.limp) bits.push(report.kind === "tv" ? "Bad television." : "The crowd did not get their money.");
	else if (report.rating >= expect.hot) bits.push("Strong show.");
	if (style === "cheap" && report.profit < 0) bits.push("The show lost money.");
	if (style === "cheap" && report.profit > 4e3) bits.push("The show made money.");
	if (style === "sports" && report.segments.some((r) => r.rating < 40)) bits.push("A segment rated under 40.");
	if (style === "entertainment" && report.viewers && report.viewers < 2e4) bits.push("Low viewership.");
	if (style === "workrate" && report.rating >= 70) bits.push("Strong in-ring.");
	if (style === "territory" && report.kind === "house" && report.rating >= 55) bits.push("Good house show.");
	if (style === "flashy" && report.attendance < report.capacity * .4) bits.push("The building was under half full.");
	const fit = gradeCard(promo, report.segments, s, report.kind);
	if (fit.score >= 74) bits.push("The card matched the product.");
	else if (fit.score < 42) bits.push(fit.tone);
	const need = strictNeed(promo.size, style);
	if (need.wants) {
		const covering = openFeudsOf(s).filter((f) => f.heat >= need.minHeat).length;
		if (covering < need.count) bits.push(`Need ${need.count} programs with heat. You have ${covering}.`);
		const main = report.segments[report.segments.length - 1];
		if (main?.kind === "match" && main.agentNotes.some((n) => n.text.includes("without a program"))) bits.push("Main event had no program.");
	}
	if (!bits.length) bits.push(report.profit >= 0 ? "Fine." : "Lost money.");
	return `${promo.ownerName}: ${bits.join(" ")}`;
}
export function mergeAgentNotes(flavor: AgentNote[], rated: AgentNote[]): AgentNote[] {
	const out = [...flavor?.length ? flavor : rated ?? []];
	const seen = new Set(out.map((n) => n.text));
	for (const n of rated ?? []) {
		if (seen.has(n.text)) continue;
		out.push(n);
		seen.add(n.text);
	}
	return out;
}
export function tickGoals(s: GameSave, report: ShowReport) {
	for (const g of s.goals) {
		if (g.kind === "rating" && report) g.progress = Math.max(g.progress, report.rating);
		if (g.kind === "profit" && report) g.progress += report.profit;
		if (g.kind === "viewers" && report) g.progress = Math.max(g.progress, report.viewers);
		if (g.kind === "payroll") g.progress = rosterPayroll(rosterOf(s));
		if (g.kind === "push" && g.workerId) g.progress = s.wrestlers[g.workerId]?.popularity ?? 0;
		if (g.kind === "protect" && g.workerId) g.progress = Object.values(s.titles).find((x) => x.holderId === g.workerId) ? 1 : 0;
		if (g.kind === "beat-rival" && g.rivalId) g.progress = companyOf(s).popularity - (s.promotions[g.rivalId]?.popularity ?? 0);
		if (g.kind === "title") {
			const t = g.titleId ? s.titles[g.titleId] : Object.values(s.titles).find((x) => x.holderId === g.workerId);
			if (g.workerId) g.progress = t && t.holderId === g.workerId ? 1 : 0;
			else g.progress = t?.holderId ? 1 : 0;
		}
		if (g.kind === "callup" && g.workerId) {
			const farm = g.farmId ? s.promotions[g.farmId] : s.promotions[s.companyId];
			g.progress = (farm?.parentId ? s.promotions[farm.parentId] : null)?.rosterIds.includes(g.workerId) ? 1 : 0;
		}
	}
}
export function goalMet(g: OwnerGoal) {
	if (g.kind === "protect" || g.kind === "title" || g.kind === "callup") return g.progress >= 1;
	if (g.kind === "payroll") return g.progress <= g.target;
	if (g.kind === "beat-rival") return g.progress >= g.target;
	return g.progress >= g.target;
}
export function applyOwnerMood(s: GameSave, report: ShowReport, rng: () => number) {
	let delta = 0;
	if (report) {
		delta += report.rating >= 78 ? 2 : report.rating >= 62 ? 1 : report.rating < 48 ? -2 : 0;
		delta += report.profit >= 0 ? 1 : -1;
	}
	if (s.role === "booker") {
		const failed = s.goals.filter((g) => s.month >= g.deadlineMonth && !goalMet(g));
		delta -= failed.length * 8;
		const held = s.goals.filter(goalMet).length;
		delta += held * 2;
		if (delta < 0) delta = Math.round(delta * patienceScale(ownerChair(s).patience));
	}
	if (s.ownerHappiness >= 78 && delta > 0) delta = Math.min(delta, 1);
	if (s.ownerHappiness >= 88 && delta > 0) delta = 0;
	s.ownerHappiness = clamp(s.ownerHappiness + delta + irand(rng, -1, 1), 0, 100);
	if (s.role === "booker" && s.ownerHappiness <= 8) s.fired = true;
}
export function emptySegment(kind: SegmentKind, rng: () => number): Segment {
	return {
		id: uid("seg", rng),
		kind,
		name: kind === "match" ? "Unnamed match" : "Unnamed angle",
		workerIds: [],
		minutes: kind === "match" ? 12 : 6,
		winnerId: null,
		titleId: null,
		stipulation: kind === "match" ? "Singles" : "Promo",
		angleType: kind === "angle" ? "promo" : void 0,
		announced: false,
		division: "singles",
		matchAim: kind === "match" ? "regular" : void 0,
		angleAim: kind === "angle" ? "get-over" : void 0,
		agentPlan: kind === "match" ? [] : void 0,
		spots: kind === "match" ? [] : void 0
	};
}
export function dealLabel(deal: BroadcastDeal, s: GameSave) {
	const bc = s.broadcasters[deal.broadcasterId];
	const slot = deal.timeslot ? TIMESLOT_LABEL[deal.timeslot] : "Events";
	return `${bc?.name ?? "Broadcaster"} · ${slot}`;
}
export function showBudgetCap(s: GameSave) {
	const promo = companyOf(s);
	if (s.role === "owner") return promo.money;
	return s.showBudget;
}
function reinforcements(s: GameSave, show: Show, have: Set<string>): Wrestler[] {
	const promo = s.promotions[show.promotionId];
	const out: Wrestler[] = [];
	const ok = (w: Wrestler | undefined): w is Wrestler => {
		if (!w || have.has(w.id) || out.some((x) => x.id === w.id)) return false;
		return canBookMatch(w) && w.condition > 25 && !w.celebrity && !w.prospect;
	};
	if (promo && promo.size !== "school") {
		for (const farm of Object.values(s.promotions)) {
			if (farm.parentId !== promo.id) continue;
			for (const id of farm.rosterIds) {
				const w = s.wrestlers[id];
				if (ok(w)) out.push(w);
			}
		}
	}
	for (const w of Object.values(s.wrestlers)) {
		if (out.length >= 8) break;
		if (!ok(w)) continue;
		if (w.contract.promotionId) continue;
		if (w.popularity > 36) continue;
		out.push(w);
	}
	return out;
}
export function autoBook(s: GameSave, show: Show, rng: () => number) {
	const promo = s.promotions[show.promotionId];
	let roster = (show.partnerId ? bookableRoster(s, show).filter((w) => workerHome(s, w.id, show) === "host") : rosterOf(s, show.promotionId)).filter((w) => canBookMatch(w) && w.condition > 25).sort((a, b) => b.popularity - a.popularity);
	if (roster.length < 6) {
		const have = new Set(roster.map((w) => w.id));
		roster = [...roster, ...reinforcements(s, show, have)].sort((a, b) => b.popularity - a.popularity);
	}
	if (roster.length < 2) return;
	const men = roster.filter((w) => promo.intergender || w.gender === "man");
	const women = roster.filter((w) => promo.intergender || w.gender === "woman");
	const count = show.kind === "house" ? 3 : show.kind === "tv" ? 6 : 7;
	const segs: Segment[] = [];
	const used = new Set<string>();
	const take = (pool: Wrestler[], n: number) => {
		const out = pool.filter((w) => !used.has(w.id)).slice(0, n);
		for (const w of out) used.add(w.id);
		return out;
	};
	const takeTeam = (pool: Wrestler[], oddball: boolean) => {
		const available = pool.filter((w) => !used.has(w.id));
		const claim = (pair: Wrestler[]) => {
			for (const w of pair) used.add(w.id);
			return pair;
		};
		const named = () => {
			const pair = preferredTeamPair(s, available, show.promotionId);
			if (pair) return claim(pair);
			const division = pool === women ? "womens-tag" : pool === men ? "tag" : null;
			const title = division ? Object.values(s.titles).find((t) => t.promotionId === show.promotionId && t.division === division) : undefined;
			if (title?.holderId && title.partnerId) {
				const a = available.find((w) => w.id === title.holderId);
				const b = available.find((w) => w.id === title.partnerId);
				if (a && b) return claim([a, b]);
			}
			const withPartner = available.find((w) => w.tagPartnerId && available.some((x) => x.id === w.tagPartnerId));
			if (withPartner?.tagPartnerId) {
				const p = available.find((x) => x.id === withPartner.tagPartnerId);
				if (p) return claim([withPartner, p]);
			}
			return null;
		};
		if (!oddball) {
			const hit = named();
			if (hit) return hit;
		}
		const solo = available.filter((w) => !teamOfWorker(s, w.id, show.promotionId));
		if (oddball && solo.length >= 2) {
			const bag = solo.length >= 4 ? solo.slice(2) : solo;
			const i = Math.floor(rng() * bag.length);
			let j = Math.floor(rng() * (bag.length - 1));
			if (j >= i) j += 1;
			return claim([bag[i]!, bag[j]!]);
		}
		const hit = named();
		if (hit) return hit;
		const src = solo.length >= 2 ? solo : available;
		const bag = src.length >= 4 ? src.slice(2, 4) : src.slice(0, 2);
		return claim(bag);
	};
	const plan: string[] = [];
	if (women.length >= 4 && show.kind !== "house") plan.push("womens-tag");
	else if (women.length >= 2) plan.push("womens");
	if (men.length >= 4 && show.kind !== "house") plan.push("tag");
	else if (show.kind !== "house") plan.push("singles");
	plan.push("angle");
	while (plan.length < count) plan.push("singles");
	plan.length = count;
	plan[plan.length - 1] = "singles";
	const rollOf = (text: string) => {
		let h = 2166136261;
		for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
		return (h >>> 0) / 4294967296;
	};
	const held: Record<string, Wrestler[]> = {};
	const crowned = new Set<string>();
	const worldId = Object.values(s.titles).find((t) => t.promotionId === show.promotionId && t.division === "singles")?.holderId;
	const womenChamp = Object.values(s.titles).find((t) => t.promotionId === show.promotionId && t.division === "womens")?.holderId;
	const womenTag = Object.values(s.titles).find((t) => t.promotionId === show.promotionId && t.division === "womens-tag");
	const womenTagIds = new Set([womenTag?.holderId, womenTag?.partnerId].filter((id): id is string => Boolean(id)));
	const menForTags = worldId ? men.filter((w) => w.id !== worldId) : men;
	const womenForTags = women.filter((w) => w.id !== womenChamp || womenTagIds.has(w.id));
	if (plan.includes("tag")) held.tag = [...takeTeam(menForTags, rollOf(`${show.id}:men`) < 0.15), ...takeTeam(menForTags, false)];
	if (plan.includes("womens-tag")) held["womens-tag"] = [...takeTeam(womenForTags, rollOf(`${show.id}:women`) < 0.15), ...takeTeam(womenForTags, false)];
	for (let i = 0; i < plan.length; i++) {
		const type = plan[i]!;
		const isMain = i === plan.length - 1;
		if (type === "angle") {
			const star = take(roster, 1)[0];
			if (!star) continue;
			segs.push({
				id: uid("seg", rng),
				kind: "angle",
				name: `${star.ringName} cuts a promo`,
				workerIds: [star.id],
				minutes: 5,
				winnerId: null,
				titleId: null,
				stipulation: "Promo",
				angleType: "promo",
				angleAim: "get-over",
				announced: false,
				division: "singles"
			});
			continue;
		}
		const pool = type === "womens" || type === "womens-tag" ? women : men;
		const division = type as Division;
		const need = slotCount(division, "match");
		let people = need === 4 ? (held[type] ?? []).filter(Boolean) : take(pool, 2);
		if (people.length < need && !(isMain && people.length >= 2)) continue;
		const tagDiv = type === "tag" || type === "womens-tag";
		const belt = show.kind !== "house" ? Object.values(s.titles).find((t) => t.promotionId === show.promotionId && t.division === division && (t.holderId || t.partnerId)) : undefined;
		const vacant = show.kind === "event" ? Object.values(s.titles).find((t) => t.promotionId === show.promotionId && t.division === division && !t.holderId && !t.partnerId && !crowned.has(t.id)) : undefined;
		const holders = [belt?.holderId, belt?.partnerId].filter((id): id is string => Boolean(id));
		if (tagDiv && belt && holders.length >= 2 && show.kind === "event" && people.length >= 2) {
			const champs = holders.map((id) => pool.find((w) => w.id === id)).filter((w): w is Wrestler => Boolean(w));
			const canUse = champs.length === holders.length && champs.every((w) => !used.has(w.id) || people.some((p) => p.id === w.id));
			if (canUse) {
				for (const p of people) if (!champs.some((c) => c.id === p.id)) used.delete(p.id);
				for (const c of champs) used.add(c.id);
				const rest = people.filter((p) => !champs.some((c) => c.id === p.id));
				const other = rest.length >= 2 ? rest.slice(0, 2) : take(pool, 2);
				for (const w of other) used.add(w.id);
				people = [...champs.slice(0, 2), ...other].slice(0, 4);
			}
		} else if (!tagDiv && belt?.holderId && !people.some((p) => p.id === belt.holderId) && (isMain || type === "womens")) {
			const champ = pool.find((w) => w.id === belt.holderId && !used.has(w.id));
			if (champ && people.length) {
				const drop = people[people.length - 1];
				if (drop) used.delete(drop.id);
				used.add(champ.id);
				people = [champ, ...people.filter((p) => p.id !== champ.id)].slice(0, Math.max(people.length, 2));
			}
		}
		const paired = holders.length > 0 && holders.every((id) => people.some((p) => p.id === id));
		const defending = Boolean(belt && paired && show.kind !== "house" && (isMain || type === "womens" || (tagDiv && show.kind === "event")));
		const crowning = Boolean(!defending && vacant && people.length >= need && (isMain || type === "womens" || tagDiv));
		if (crowning && vacant) crowned.add(vacant.id);
		const title = defending ? belt : crowning ? vacant : undefined;
		const booking = suggestBooking(people, show, promo, i, plan.length);
		const goes = people[0]!.popularity >= (people[1]?.popularity ?? 0) ? people[0]! : people[1] ?? people[0]!;
		segs.push({
			id: uid("seg", rng),
			kind: "match",
			name: namedMatch(s, people, division),
			workerIds: people.map((w) => w.id),
			minutes: booking.minutes,
			winnerId: goes.id,
			titleId: title?.id ?? null,
			stipulation: title ? "Title" : defaultStip(division),
			announced: isMain,
			division,
			matchAim: booking.aim,
			agentPlan: booking.plan
		});
	}
	show.segments = segs;
	show.booked = true;
	if (show.kind === "event" || show.kind === "tv") show.announced = true;
	shapeCard(s, show);
	applyFarmDirective(s, show);
	stampAfterFarm(s, show);
}
export function venueFor(promo: Promotion, venues: Record<string, Venue>) {
	return Object.values(venues).find((v) => v.region === promo.region) ?? Object.values(venues)[0];
}
const TOUR_CITY: Record<number, string> = { 3: "Tokyo", 6: "London", 9: "Mexico City", 12: "Sydney" };

function openHouseDay(year: number, month: number, saturday: number, blocked: (day: number) => boolean) {
	const dim = daysInMonth(year, month);
	for (const day of [saturday, saturday - 1, saturday - 2, saturday + 1]) {
		if (day < 1 || day > dim) continue;
		if (!blocked(day)) return day;
	}
	return 0;
}
export function buildCalendar(year: number, month: number, monthsAhead: number, promotions: Record<string, Promotion>, tvShows: Record<string, RecurringTv>, deals: Record<string, BroadcastDeal>, venues: Record<string, Venue>, rng: () => number, existing: Show[] = []): Show[] {
	const shows: Show[] = [];
	const taken = (promoId: string, y: number, m: number, d: number, kind?: ShowKind) => existing.some((sh) => sh.promotionId === promoId && sh.year === y && sh.month === m && sh.day === d && (kind ? sh.kind === kind : true)) || shows.some((sh) => sh.promotionId === promoId && sh.year === y && sh.month === m && sh.day === d && (kind ? sh.kind === kind : true));
	for (let m = month; m < month + monthsAhead; m++) {
		const y = m > 12 ? year + Math.floor((m - 1) / 12) : year;
		const mm = (m - 1) % 12 + 1;
		const dim = daysInMonth(y, mm);
		for (let d = 1; d <= dim; d++) {
			const wd = weekdayOf(y, mm, d);
			for (const tv of Object.values(tvShows)) {
				if (tv.weekday !== wd) continue;
				const promo = promotions[tv.promotionId];
				if (!promo) continue;
				const deal = Object.values(deals).find((x) => x.promotionId === promo.id && x.status === "active" && x.showKind === "tv");
				if (!deal && (promo.size === "indie" || promo.size === "school")) continue;
				if (taken(promo.id, y, mm, d, "tv")) continue;
				shows.push({
					id: uid("show", rng),
					promotionId: promo.id,
					name: tv.name,
					kind: "tv",
					intent: tv.intent,
					year: y,
					month: mm,
					day: d,
					venueId: tv.venueId,
					dealId: deal?.id ?? tv.dealId,
					recurringId: tv.id,
					ticketPrice: Math.round(promo.ticketPrice * .7),
					segments: [],
					booked: false,
					announced: false,
					ran: false
				});
			}
		}
		for (const promo of Object.values(promotions)) {
			const saturdays = [];
			for (let d = 1; d <= dim; d++) if (weekdayOf(y, mm, d) === 6) saturdays.push(d);
			if (promo.size === "school") {
				for (const d of saturdays.slice(0, 2)) {
					if (isDarkDay(y, mm, d)) continue;
					if (taken(promo.id, y, mm, d)) continue;
					shows.push({
						id: uid("show", rng),
						promotionId: promo.id,
						name: `${promo.shortName} Showcase`,
						kind: "house",
						intent: "throwaway",
						year: y,
						month: mm,
						day: d,
						venueId: venueFor(promo, venues).id,
						dealId: null,
						recurringId: null,
						ticketPrice: Math.round(promo.ticketPrice * .6),
						segments: [],
						booked: false,
						announced: false,
						ran: false
					});
				}
				continue;
			}
			const broadcast = promo.size === "global";
			const tour = broadcast ? TOUR_CITY[mm] : undefined;
			if (!broadcast && !promo.touring) {
				const houseDays = promo.size === "indie" ? saturdays.slice(0, 3) : saturdays.slice(0, 2);
				for (const d of houseDays) {
					const day = openHouseDay(y, mm, d, (day) => isDarkDay(y, mm, day) || taken(promo.id, y, mm, day));
					if (!day) continue;
					shows.push({
						id: uid("show", rng),
						promotionId: promo.id,
						name: `${promo.shortName} House`,
						kind: "house",
						intent: "throwaway",
						year: y,
						month: mm,
						day,
						venueId: venueFor(promo, venues).id,
						dealId: null,
						recurringId: null,
						ticketPrice: Math.round(promo.ticketPrice * .6),
						segments: [],
						booked: false,
						announced: false,
						ran: false
					});
				}
			}
			const eventDay = saturdays[saturdays.length - 1];
			if (eventDay && !isDarkDay(y, mm, eventDay) && !taken(promo.id, y, mm, eventDay, "event")) {
				const ppv = Object.values(deals).find((x) => x.promotionId === promo.id && x.status === "active" && x.kind === "ppv");
				const holName = hasPleSchedule(promo.size) ? null : holidayEventName(promo.shortName, y, mm, eventDay);
				shows.push({
					id: uid("show", rng),
					promotionId: promo.id,
					name: holName ?? (promo.size === "indie" ? `${promo.shortName} Saturday` : `${promo.shortName} ${mm === 1 ? "New Year" : "Monthly"}`),
					kind: "event",
					intent: promo.size === "indie" ? "regular" : "major",
					year: y,
					month: mm,
					day: eventDay,
					venueId: venueFor(promo, venues).id,
					dealId: ppv?.id ?? null,
					recurringId: null,
					ticketPrice: promo.ticketPrice,
					segments: [],
					booked: false,
					announced: false,
					ran: false,
					finale: false,
					abroad: tour
				});
			}
			if (tour && eventDay) {
				const liveDay = saturdays.find((d) => d !== eventDay && !isDarkDay(y, mm, d));
				if (liveDay && !taken(promo.id, y, mm, liveDay)) {
					shows.push({
						id: uid("show", rng),
						promotionId: promo.id,
						name: `${promo.shortName} Live · ${tour}`,
						kind: "house",
						intent: "regular",
						year: y,
						month: mm,
						day: liveDay,
						venueId: venueFor(promo, venues).id,
						dealId: null,
						recurringId: null,
						ticketPrice: promo.ticketPrice,
						segments: [],
						booked: false,
						announced: false,
						ran: false,
						abroad: tour
					});
				}
				const tvs = shows.filter((sh) => sh.promotionId === promo.id && sh.kind === "tv" && sh.year === y && sh.month === mm);
				const nearest = tvs.sort((a, b) => Math.abs(a.day - eventDay) - Math.abs(b.day - eventDay))[0];
				if (nearest && !nearest.name.includes(tour)) {
					nearest.abroad = tour;
					nearest.name = `${nearest.name} · ${tour}`;
				}
			}
		}
	}
	return shows;
}
function fillMissingCards(s: GameSave, rng: () => number) {
	const months = new Set<string>();
	for (const sh of s.shows) {
		if (sh.year < s.year || (sh.year === s.year && sh.month < s.month)) continue;
		months.add(`${sh.promotionId}|${sh.year}|${sh.month}`);
	}
	for (const key of months) {
		const [id, ys, ms] = key.split("|");
		const promo = id ? s.promotions[id] : undefined;
		if (!promo || promo.size === "school") continue;
		const y = Number(ys);
		const mm = Number(ms);
		const tour = promo.size === "global" ? TOUR_CITY[mm] : undefined;
		const saturdays: number[] = [];
		for (let d = 1; d <= daysInMonth(y, mm); d++) if (weekdayOf(y, mm, d) === 6) saturdays.push(d);
		const busy = (day: number) => s.shows.some((sh) => sh.promotionId === promo.id && sh.year === y && sh.month === mm && sh.day === day);
		let event = s.shows.find((sh) => sh.promotionId === promo.id && sh.year === y && sh.month === mm && sh.kind === "event" && !sh.id.startsWith("trib"));
		if (!event) {
			const preferred = saturdays[saturdays.length - 1];
			const day = [preferred, ...saturdays].find((d) => d && !isDarkDay(y, mm, d) && !busy(d));
			if (day) {
				const ppv = Object.values(s.deals).find((x) => x.promotionId === promo.id && x.status === "active" && x.kind === "ppv");
				const holName = hasPleSchedule(promo.size) ? null : holidayEventName(promo.shortName, y, mm, day);
				event = {
					id: uid("show", rng),
					promotionId: promo.id,
					name: holName ?? (promo.size === "indie" ? `${promo.shortName} Saturday` : `${promo.shortName} ${mm === 1 ? "New Year" : "Monthly"}`),
					kind: "event",
					intent: promo.size === "indie" ? "regular" : "major",
					year: y,
					month: mm,
					day,
					venueId: venueFor(promo, s.venues).id,
					dealId: ppv?.id ?? null,
					recurringId: null,
					ticketPrice: promo.ticketPrice,
					segments: [],
					booked: false,
					announced: false,
					ran: false,
					finale: false,
					abroad: tour
				};
				applyPleToShow(event, slotFor(s, promo.id, mm), promo);
				if (event.abroad && !event.name.endsWith(` · ${event.abroad}`)) event.name = `${event.name} · ${event.abroad}`;
				s.shows.push(event);
			}
		} else if (tour && !event.ran && !event.abroad) {
			event.abroad = tour;
			if (!event.name.includes(tour)) event.name = `${event.name} · ${tour}`;
		}
		if (!tour && promo.size !== "global" && !promo.touring) {
			const want = promo.size === "indie" ? 3 : 2;
			let have = s.shows.filter((sh) => sh.promotionId === promo.id && sh.year === y && sh.month === mm && sh.kind === "house" && !sh.abroad).length;
			if (have < want) {
				const sats: number[] = [];
				for (let d = 1; d <= daysInMonth(y, mm); d++) if (weekdayOf(y, mm, d) === 6) sats.push(d);
				for (const sat of sats) {
					if (have >= want) break;
					const day = openHouseDay(y, mm, sat, (d) => isDarkDay(y, mm, d) || s.shows.some((sh) => sh.promotionId === promo.id && sh.year === y && sh.month === mm && sh.day === d));
					if (!day) continue;
					s.shows.push({
						id: uid("show", rng),
						promotionId: promo.id,
						name: `${promo.shortName} House`,
						kind: "house",
						intent: "throwaway",
						year: y,
						month: mm,
						day,
						venueId: venueFor(promo, s.venues).id,
						dealId: null,
						recurringId: null,
						ticketPrice: Math.round(promo.ticketPrice * .6),
						segments: [],
						booked: false,
						announced: false,
						ran: false
					});
					have += 1;
				}
			}
		}
		if (!tour || !event) continue;
		const hasLive = s.shows.some((sh) => sh.promotionId === promo.id && sh.year === y && sh.month === mm && sh.kind === "house" && sh.abroad === tour);
		if (!hasLive) {
			const liveDay = saturdays.find((d) => d !== event!.day && !isDarkDay(y, mm, d) && !busy(d));
			if (liveDay) {
				s.shows.push({
					id: uid("show", rng),
					promotionId: promo.id,
					name: `${promo.shortName} Live · ${tour}`,
					kind: "house",
					intent: "regular",
					year: y,
					month: mm,
					day: liveDay,
					venueId: venueFor(promo, s.venues).id,
					dealId: null,
					recurringId: null,
					ticketPrice: promo.ticketPrice,
					segments: [],
					booked: false,
					announced: false,
					ran: false,
					abroad: tour
				});
			}
		}
		const stamped = s.shows.some((sh) => sh.promotionId === promo.id && sh.kind === "tv" && sh.year === y && sh.month === mm && (sh.abroad === tour || sh.name.includes(tour)));
		if (!stamped) {
			const tvs = s.shows.filter((sh) => sh.promotionId === promo.id && sh.kind === "tv" && sh.year === y && sh.month === mm && !sh.ran);
			const nearest = [...tvs].sort((a, b) => Math.abs(a.day - event!.day) - Math.abs(b.day - event!.day))[0];
			if (nearest && !nearest.name.includes(tour)) {
				nearest.abroad = tour;
				nearest.name = `${nearest.name} · ${tour}`;
			}
		}
	}
}
export function ensureHorizon(s: GameSave, rng: () => number) {
	for (const promo of Object.values(s.promotions)) {
		if (promo.size === "global" || promo.id === "lucha") promo.touring = false;
	}
	fillMissingCards(s, rng);
	const last = s.shows.reduce((n, sh) => Math.max(n, sh.year * 12 + sh.month), s.year * 12 + s.month);
	const need = s.year * 12 + s.month + 2;
	if (last >= need) return;
	const startAbs = last + 1;
	const extra = buildCalendar(Math.floor((startAbs - 1) / 12), (startAbs - 1) % 12 + 1, need - last, s.promotions, s.tvShows, s.deals, s.venues, rng, s.shows);
	s.shows.push(...extra);
	applyPleNames(s);
}
export function wireDeal(s: GameSave, deal: BroadcastDeal, rng: () => number) {
	deal.status = "active";
	const promo = s.promotions[deal.promotionId];
	if (!promo) return;
	if (deal.showKind === "tv") {
		let tv = Object.values(s.tvShows).find((t) => t.promotionId === promo.id);
		const template = DEFAULT_TV.find((t) => t.promotionId === promo.id);
		const venue = template?.venueId ?? venueFor(promo, s.venues).id;
		if (!tv) {
			tv = {
				id: uid("tv", rng),
				promotionId: promo.id,
				name: template?.name ?? `${promo.shortName} Television`,
				weekday: template?.weekday ?? 5,
				length: 90,
				intent: "regular",
				timeslot: deal.timeslot ?? "fringe",
				dealId: deal.id,
				venueId: venue
			};
			s.tvShows[tv.id] = tv;
		} else {
			tv.dealId = deal.id;
			tv.timeslot = deal.timeslot ?? tv.timeslot;
		}
		const extra = buildCalendar(s.year, s.month, 3, s.promotions, { [tv.id]: tv }, s.deals, s.venues, rng, s.shows).filter((sh) => {
			if (sh.kind !== "tv" || sh.promotionId !== promo.id) return false;
			return sh.year > s.year || sh.year === s.year && (sh.month > s.month || sh.month === s.month && sh.day >= s.day);
		});
		s.shows.push(...extra);
	}
	if (deal.kind === "ppv") {
		for (const sh of s.shows) if (sh.promotionId === promo.id && sh.kind === "event" && !sh.ran && !sh.dealId) sh.dealId = deal.id;
	}
}
export function scheduleShow(s: GameSave, kind: "house" | "event", rng: () => number) {
	const promo = companyOf(s);
	if (kind === "house" && (promo.touring || promo.size === "global")) return null;
	const minLead = kind === "event" ? 7 : 2;
	let y = s.year;
	let m = s.month;
	let d = s.day + minLead;
	while (d > daysInMonth(y, m)) {
		d -= daysInMonth(y, m);
		m += 1;
		if (m > 12) {
			m = 1;
			y += 1;
		}
	}
	while (weekdayOf(y, m, d) !== 6 || isDarkDay(y, m, d)) {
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
	if (s.shows.some((sh) => sh.promotionId === promo.id && !sh.ran && sh.year === y && sh.month === m && sh.day === d)) {
		d += 7;
		if (d > daysInMonth(y, m)) {
			d -= daysInMonth(y, m);
			m += 1;
			if (m > 12) {
				m = 1;
				y += 1;
			}
		}
	}
	const ppv = Object.values(s.deals).find((x) => x.promotionId === promo.id && x.status === "active" && x.kind === "ppv");
	const show: Show = {
		id: uid("show", rng),
		promotionId: promo.id,
		name: kind === "event" ? `${promo.shortName} Special` : `${promo.shortName} House`,
		kind,
		intent: kind === "event" ? "major" : "throwaway",
		year: y,
		month: m,
		day: d,
		venueId: venueFor(promo, s.venues)!.id,
		dealId: kind === "event" ? ppv?.id ?? null : null,
		recurringId: null,
		ticketPrice: kind === "event" ? promo.ticketPrice : Math.round(promo.ticketPrice * .6),
		segments: [],
		booked: false,
		announced: false,
		ran: false,
		finale: false
	};
	if (kind === "event") applyPleToShow(show, slotFor(s, promo.id, m), promo);
	s.shows.push(show);
	return show;
}
export function freeAgents(s: GameSave): Wrestler[] {
	const promo = companyOf(s);
	return Object.values(s.wrestlers).filter((w) => !w.celebrity && !w.prospect && canOffer(w, promo)).sort((a, b) => b.popularity - a.popularity);
}
export function hireWorker(s: GameSave, wrestlerId: string) {
	const promo = companyOf(s);
	const w = s.wrestlers[wrestlerId];
	if (!w || !canOffer(w, promo)) return false;
	const offer = suggestedOffer(w, promo, defaultKindFor(promo, w.popularity));
	offer.appearanceFee = offer.askFee;
	offer.monthlySalary = offer.askSalary;
	offer.merchCut = offer.askMerch;
	offer.perks = [...offer.askPerks];
	const ok = applyOffer(s, offer, s.week);
	if (ok) {
		closeTalksFor(s, wrestlerId);
		pruneUnits(s, () => .5);
	}
	return ok;
}
export function releaseWorker(s: GameSave, wrestlerId: string) {
	const promo = companyOf(s);
	const w = s.wrestlers[wrestlerId];
	if (!w) return false;
	const cost = releaseCost(w);
	if (cost > 0) {
		if (s.role === "owner") {
			if (promo.money < cost) return false;
			promo.money -= cost;
			s.money = promo.money;
		} else {
			if (s.showBudget < cost) return false;
			s.showBudget -= cost;
		}
	}
	promo.rosterIds = promo.rosterIds.filter((id) => id !== wrestlerId);
	vacateIfHeld(s, w);
	dropToHandshake(w, s.week);
	if (Array.isArray(s.raids)) s.raids = s.raids.filter((r) => r.wrestlerId !== wrestlerId);
	applyReleaseBonds(s, w);
	noteRelease(s, w, promo);
	pruneUnits(s, () => .5);
	return true;
}
export function goDark(s: GameSave, show: Show, rng: () => number) {
	show.ran = true;
	show.booked = true;
	const promo = s.promotions[show.promotionId];
	promo.popularity = clamp(promo.popularity - (show.kind === "tv" ? 2 : 1), 1, 99);
	if (s.companyId === show.promotionId) {
		s.news.unshift({
			id: uid("news", rng),
			week: s.week,
			year: s.year,
			headline: `${show.name} went dark.`,
			body: "The show did not run.",
			kind: "business"
		});
		if (s.role === "booker") s.ownerHappiness = clamp(s.ownerHappiness - 3, 0, 100);
	}
	dropInvitesForShow(s, show.id);
}
function standingFloor(size: string) {
	if (size === "school") return 22;
	if (size === "indie") return 30;
	if (size === "regional") return 44;
	if (size === "national") return 58;
	return 70;
}
function tickCompanyStanding(s: GameSave, year: number, month: number) {
	const book = s.yearBook;
	if (!book || book.year !== year) return;
	for (const promo of Object.values(s.promotions)) {
		if (promo.size === "school") continue;
		const rows = book.matches.filter((m) => m.promotionId === promo.id && m.year === year && m.month === month && (m.kind === "tv" || m.kind === "event" || m.kind == null));
		if (rows.length < 2) continue;
		const avg = rows.reduce((n, m) => n + m.rating, 0) / rows.length;
		const floor = standingFloor(promo.size);
		if (avg >= floor + 14) promo.prestige = clamp(promo.prestige + 1, 8, 99);
		else if (avg <= floor - 6) promo.prestige = clamp(promo.prestige - 1, 8, 99);
	}
}
function skipThinShow(s: GameSave, show: Show, rng: () => number) {
	show.ran = true;
	show.booked = true;
	show.segments = [];
	const promo = s.promotions[show.promotionId];
	if (!promo) return;
	const repeat = s.shows.some((sh) => sh.id !== show.id && sh.promotionId === show.promotionId && sh.ran && sh.year === show.year && sh.month === show.month && sh.kind !== "house" && sh.segments.length === 0);
	if (show.kind !== "house" && !repeat) {
		promo.popularity = clamp(promo.popularity - 1, 1, 99);
		if (s.companyId === show.promotionId) {
			s.news.unshift({
				id: uid("news", rng),
				week: s.week,
				year: s.year,
				headline: `${show.name} went dark.`,
				body: "Not enough workers to run it. The office took the date off.",
				kind: "business"
			});
			if (s.role === "booker") s.ownerHappiness = clamp(s.ownerHappiness - 2, 0, 100);
			s.news = s.news.slice(0, NEWS_CAP);
		}
	}
	dropInvitesForShow(s, show.id);
}
export function runPlayerShow(s: GameSave, show: Show, rng: () => number) {
	if (show.ran) return;
	if (!show.booked && show.segments.length === 0) autoBook(s, show, rng);
	if (!cardHasMatch(show)) {
		skipThinShow(s, show, rng);
		return;
	}
	const report = simulateShow(s, show, rng);
	applyShowResult(s, show, report, rng);
	s.skills = driftSkills(playerSkills(s), s.role, report.rating, rng(), rng());
	tickGoals(s, report);
	applyOwnerMood(s, report, rng);
}
export function advanceDay(s: GameSave, rng: () => number) {
	for (const title of Object.values(s.titles)) {
		const home = s.promotions[title.promotionId];
		if (home) ensureReign(title, habitOf(home), productOf(home).reign);
	}
	s.day += 1;
	const dim = daysInMonth(s.year, s.month);
	if (s.day > dim) {
		const closedMonth = s.month;
		const closedYear = s.year;
		s.day = 1;
		s.month += 1;
		tickCompanyStanding(s, closedYear, closedMonth);
		if (s.month > 12) {
			s.month = 1;
			s.year += 1;
			onNewYear(s, rng);
		}
		if (s.role === "booker") {
			const promo = companyOf(s);
			s.showBudget = Math.round(promo.money * .04);
			pushMail(s, rng, {
				from: promo.ownerName,
				title: "New month",
				preview: `Budget is ${formatMoney(s.showBudget)}.`,
				body: `Budget is ${formatMoney(s.showBudget)}.`,
				tone: "neutral",
				kind: "office"
			});
		}
		stipendOnMonth(s, rng);
		tickGymCosts(s, rng);
		tickNetworkCosts(s, rng);
	}
	const prevWeek = s.week;
	s.week = Math.floor(((s.month - 1) * 28 + s.day - 1) / 7) + 1;
	for (const w of Object.values(s.wrestlers)) {
		if (s.day % 7 === 1) fadeMomentum(w, s.week);
		if (w.injuredWeeks === 0 && !w.retired) w.condition = clamp(w.condition + 1, 12, 100);
		if (s.day % 7 === 1 && isSalaryKind(w.contract.kind) && w.contract.weeksRemaining > 0) {
			w.contract.weeksRemaining = Math.max(0, w.contract.weeksRemaining - 1);
			w.contract.monthsRemaining = Math.ceil(w.contract.weeksRemaining / 4);
			if (w.contract.weeksRemaining <= 0 && w.contract.promotionId) {
				const home = w.contract.promotionId;
				const homePromo = s.promotions[home];
				if (isDevelopmentalPromo(homePromo)) {
					const kind = w.contract.kind === "ironclad" ? "ironclad" : "written";
					w.contract = stampContract({
						promotionId: home,
						kind,
						appearanceFee: 0,
						monthlySalary: Math.max(80, w.contract.monthlySalary || Math.round((260 + w.popularity * 22) * (homePromo.payScale ?? .2))),
						merchCut: w.contract.merchCut,
						perks: w.contract.perks,
						monthsRemaining: kind === "ironclad" ? 12 : 6,
						startWeek: s.week
					});
					if (home === s.companyId) s.news.unshift({
						id: uid("news", rng),
						week: s.week,
						year: s.year,
						headline: `${w.ringName}'s developmental deal renewed`,
						body: `${w.ringName} is still under a written contract in developmental. Call them up or keep paying.`,
						kind: "signing",
						source: "Talent Relations",
						desk: "business"
					});
				} else if (homePromo && !askingOut(s, w)) {
					const kind = w.contract.kind === "ironclad" ? "ironclad" : "written";
					w.contract = stampContract({
						promotionId: home,
						kind,
						appearanceFee: 0,
						monthlySalary: Math.max(80, w.contract.monthlySalary || Math.round((260 + w.popularity * 22) * (homePromo.payScale ?? 1))),
						merchCut: w.contract.merchCut,
						perks: [...w.contract.perks],
						monthsRemaining: kind === "ironclad" ? 12 : 8,
						startWeek: s.week
					});
					if (home === s.companyId) s.news.unshift({
						id: uid("news", rng),
						week: s.week,
						year: s.year,
						headline: `${w.ringName}'s deal rolled`,
						body: `The term ended. ${w.ringName} was not asking out. The office rolled the paper.`,
						kind: "signing",
						source: "Talent Relations",
						desk: "business"
					});
				} else {
					w.contract = stampContract({
						promotionId: home,
						kind: "exclusive-handshake",
						appearanceFee: Math.max(40, Math.round(w.contract.monthlySalary / 4)),
						monthlySalary: 0,
						merchCut: w.contract.merchCut,
						perks: [],
						monthsRemaining: 0,
						startWeek: s.week
					});
					if (home === s.companyId) s.news.unshift({
						id: uid("news", rng),
						week: s.week,
						year: s.year,
						headline: `${w.ringName} off written contract`,
						body: `The term's up. They're on a handshake now and can take other calls.`,
						kind: "signing",
						source: "Talent Relations",
						desk: "business"
					});
				}
			}
		}
	}
	for (const t of Object.values(s.titles)) t.weeksHeld += s.day % 7 === 1 ? 1 : 0;
	for (const d of Object.values(s.deals)) {
		if (d.status === "active" && s.day % 7 === 1) d.weeksRemaining = Math.max(0, d.weeksRemaining - 1);
		if (d.status === "active" && d.weeksRemaining <= 0) d.status = "expired";
	}
	const due = s.shows.filter((sh) => !sh.ran && sh.year === s.year && sh.month === s.month && sh.day === s.day);
	for (const show of s.shows) {
		if (show.ran || show.promotionId !== s.companyId) continue;
		if (show.year < s.year || show.year === s.year && (show.month < s.month || show.month === s.month && show.day < s.day)) {
			show.ran = true;
			dropInvitesForShow(s, show.id);
		}
	}
	for (const show of due) {
		if (show.promotionId === s.companyId) continue;
		if (!show.booked) autoBook(s, show, rng);
		if (!cardHasMatch(show)) {
			skipThinShow(s, show, rng);
			continue;
		}
		const report = simulateShow(s, show, rng);
		applyShowResult(s, show, report, rng);
		if (report.rating >= 62 || show.kind === "event" && report.rating >= 52) {
			const card = report.segments.filter((r) => r.kind === "match").slice(-3).map((r) => {
				const win = r.winnerId ? s.wrestlers[r.winnerId]?.ringName : null;
				return win ? `${r.name} — ${win} (${r.rating})` : `${r.name} (${r.rating})`;
			}).join(". ");
			s.news.unshift({
				id: uid("news", rng),
				week: s.week,
				year: s.year,
				headline: `${s.promotions[show.promotionId]?.shortName} ${show.name} ${show.finale ? "finale " : ""}rated ${report.rating}`,
				body: card || report.headlines.join(" "),
				kind: show.kind === "event" ? "event" : "rumor",
				source: "The Circuit",
				desk: show.kind === "event" ? "results" : "rumor"
			});
		}
	}
	ensureHorizon(s, rng);
	tickRaids(s, rng);
	openTalkWindows(s, rng);
	tickTalkWindows(s, rng);
	spawnPitches(s, rng);
	spawnRaids(s, rng);
	if (s.week !== prevWeek) spawnDeskWeek(s, rng);
	npcPoach(s, rng);
	tickCelebrities(s);
	tickInjuries(s, rng);
	tickBirthdays(s, rng);
	s.dayPhase = "am";
	s.runCursor = 0;
	tickGyms(s, rng);
	tickArrivals(s, rng);
	tickHollywood(s, rng);
	tickCombat(s, rng);
	tickHappenings(s, rng);
	const papers = morningStories(s, rng);
	s.news.unshift(...papers);
	tickPress(s, rng);
	ensureLegacy(s);
	tickLegacy(s);
	tickLife(s, rng);
	tickStories(s, rng);
	s.news = s.news.slice(0, NEWS_CAP);
	s.memos = s.memos.slice(0, 32);
}
export function overall(w: Wrestler) {
	const s = w.stats;
	return (s.power + s.technical + s.aerial + s.charisma + s.stamina + s.psychology + s.toughness) / 7;
}

export function hireCost(w: Wrestler, promo?: Promotion) {
	const kind = promo ? defaultKindFor(promo, w.popularity) : defaultKind(false, w.popularity);
	return signingCost(kind, w.popularity);
}
export function ownerStyleOf(promo: Promotion) {
	return COMPANY_OWNERS[promo.id];
}
