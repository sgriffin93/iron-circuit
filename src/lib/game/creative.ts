import { FINISHERS, GIMMICKS, LOOKS, SIGNATURES } from "./data";
import { clamp, chance, irand, pick, uid } from "./rng";
import {
  isDevelopmentalPromo,
  isSalaryKind,
  stampContract,
  suggestedOffer,
  windowOpen,
  inContractWindow,
  KIND_LABEL,
} from "./contracts";
import { alreadyOpposed, autoName, feudCap, openFeudsOf, startFeud } from "./feuds";
import { pushMail } from "./mail";
import { setHalt } from "./talks";
import { pitchWeight } from "./personality";
import { vacateIfHeld } from "./injuries";
import type {
  Alignment,
  ContractKind,
  CreativePitch,
  GameSave,
  GimmickDraft,
  LookId,
  NewsItem,
  PitchKind,
  Promotion,
  RaidOffer,
  Wrestler,
} from "./types";

export const ALIGNMENT_LABEL = {
	face: "Face",
	heel: "Heel",
	tweener: "Tweener"
};
export const PITCH_LABEL = {
	"self-push": "A bigger role",
	gimmick: "Character",
	catchphrase: "The line",
	"put-over": "Putting someone over",
	"title-shot": "Title picture",
	turn: "A turn",
	tag: "Tag picture",
	moves: "The finish",
	feud: "A program"
};
export const PITCH_GIMMICKS = [
	"The Redeemed",
	"No More Nice",
	"The Hometown",
	"Black Top Prophet",
	"The Appointment, Rebooked",
	"House Light Heel",
	"Last Honest Heel",
	"Television Villain",
	"The Quiet Babyface",
	"Workrate Ghost",
	"Old Territory Heat",
	"Midnight Authority"
];
function onPaper(s: GameSave, promoId = s.companyId): Wrestler[] {
	const p = s.promotions[promoId];
	if (!p) return [];
	return p.rosterIds.map((id) => s.wrestlers[id]).filter((w) => Boolean(w));
}
export function writerOf(s: GameSave) {
	const people = Object.values(s.staff ?? {}).filter((p) => p.promotionId === s.companyId);
	const head = people.find((p) => p.roles.includes("head-writer"));
	const writer = people.find((p) => p.roles.includes("writer"));
	const booker = people.find((p) => p.roles.includes("head-booker"));
	return head?.name ?? writer?.name ?? booker?.name ?? "Creative";
}
export function hasCreativeControl(w: Wrestler) {
	return w.contract.perks.includes("creative");
}
export function draftFrom(w: Wrestler): GimmickDraft {
	return {
		ringName: w.ringName,
		gimmick: w.gimmick,
		alignment: w.alignment,
		lookId: w.lookId,
		finisher: w.finisher,
		signature: w.signature,
		catchphrase: w.catchphrase?.text ?? ""
	};
}
export function rewriteChanged(w: Wrestler, d: GimmickDraft) {
	const cur = draftFrom(w);
	return cur.ringName !== d.ringName.trim() || cur.gimmick !== d.gimmick.trim() || cur.alignment !== d.alignment || cur.lookId !== d.lookId || cur.finisher !== d.finisher.trim() || cur.signature !== d.signature.trim() || cur.catchphrase !== d.catchphrase.trim();
}
export function lookLabel(id: LookId) {
	return LOOKS.find((l) => l.id === id)?.label ?? id;
}
function pushNews(s: GameSave, rng: () => number, item: { headline: string; body: string; kind: NewsItem["kind"]; source?: string; desk?: NewsItem["desk"] }) {
	s.news.unshift({
		id: uid("news", rng),
		week: s.week,
		year: s.year,
		headline: item.headline,
		body: item.body,
		kind: item.kind,
		source: item.source,
		desk: item.desk
	});
	s.news = s.news.slice(0, 60);
}
export function applyDraft(w: Wrestler, draft: GimmickDraft, requested: boolean) {
	const name = draft.ringName.trim().slice(0, 28) || w.ringName;
	const gimmick = draft.gimmick.trim().slice(0, 48) || w.gimmick;
	const finisher = draft.finisher.trim().slice(0, 36) || w.finisher;
	const signature = draft.signature.trim().slice(0, 40) || w.signature;
	const phrase = draft.catchphrase.trim().slice(0, 32);
	const nameChanged = name !== w.ringName;
	const gimmickChanged = gimmick !== w.gimmick;
	const alignChanged = draft.alignment !== w.alignment;
	const lookChanged = draft.lookId !== w.lookId;
	const moveChanged = finisher !== w.finisher || signature !== w.signature;
	const phraseChanged = phrase !== (w.catchphrase?.text ?? "");
	const identity = nameChanged || gimmickChanged || alignChanged;
	w.ringName = name;
	w.gimmick = gimmick;
	w.alignment = draft.alignment;
	w.lookId = draft.lookId;
	w.finisher = finisher;
	w.signature = signature;
	if (phrase) w.catchphrase = {
		text: phrase,
		over: phraseChanged ? Math.min(12, w.catchphrase?.over ?? 0) : w.catchphrase?.over ?? 0,
		hits: phraseChanged ? 0 : w.catchphrase?.hits ?? 0
	};
	else w.catchphrase = null;
	let hit = 0;
	if (nameChanged) hit += 10;
	if (gimmickChanged) hit += 6;
	if (alignChanged) hit += 8;
	if (lookChanged) hit += 4;
	if (moveChanged) hit += 2;
	if (phraseChanged) hit += 2;
	if (hasCreativeControl(w) && !requested) hit = Math.round(hit * 2.2) + (identity ? 8 : 0);
	if (requested) w.morale = clamp(w.morale + 8 + (hasCreativeControl(w) ? 4 : 0), 10, 100);
	else w.morale = clamp(w.morale - hit, 8, 100);
	if (nameChanged && w.popularity >= 28 && !requested) w.popularity = clamp(w.popularity - (hasCreativeControl(w) ? 3 : 2), 1, 99);
	return {
		nameChanged,
		gimmickChanged,
		alignChanged,
		lookChanged,
		moveChanged,
		phraseChanged,
		identity,
		hit
	};
}
export function applyRewrite(s: GameSave, wrestlerId: string, draft: GimmickDraft, rng: () => number) {
	const w = s.wrestlers[wrestlerId];
	if (!w) return false;
	const home = s.promotions[s.companyId];
	if (!home || !home.rosterIds.includes(w.id)) return false;
	if (!rewriteChanged(w, draft)) return false;
	const oldName = w.ringName;
	const oldGimmick = w.gimmick;
	const oldAlign = w.alignment;
	const forced = !hasCreativeControl(w);
	const result = applyDraft(w, draft, false);
	const desk = writerOf(s);
	const bits = [];
	if (result.nameChanged) bits.push(`Ring name ${oldName} is now ${w.ringName}.`);
	if (result.gimmickChanged) bits.push(`Gimmick ${oldGimmick} is now ${w.gimmick}.`);
	if (result.alignChanged) bits.push(`Alignment ${oldAlign} to ${w.alignment}.`);
	if (result.lookChanged) bits.push(`Look is now ${lookLabel(w.lookId)}.`);
	if (result.moveChanged) bits.push(`Finish: ${w.finisher}. Signature: ${w.signature}.`);
	if (result.phraseChanged) bits.push(w.catchphrase ? `Catchphrase is "${w.catchphrase.text}."` : "Catchphrase pulled.");
	pushNews(s, rng, {
		headline: `${oldName} gets a rewrite`,
		body: `${desk} rewrote ${oldName}. ${bits.join(" ")} ${hasCreativeControl(w) ? "They have creative control. The rewrite still went through." : "No creative-control clause."} ${forced && result.hit >= 10 ? `Morale is off ${result.hit}.` : ""}`.trim(),
		kind: "business",
		source: desk,
		desk: "business"
	});
	if (hasCreativeControl(w) && result.identity) pushNews(s, rng, {
		headline: `${w.ringName} unhappy with rewrite`,
		body: `${w.ringName} has creative control. The rewrite still went through. They cannot refuse it.`,
		kind: "rumor",
		source: "The Circuit",
		desk: "rumor"
	});
	return true;
}
function inventPhrase(w: Wrestler, rng: () => number) {
	const last = (w.ringName.split(" ").pop() ?? "NOW").toUpperCase();
	return pick(rng, [
		`LET'S GO ${last}`,
		last,
		`I AM ${last}`,
		"NOT DONE",
		"SAY IT BACK",
		`${last} FOREVER`
	]);
}
function otherFinish(w: Wrestler, rng: () => number) {
	const pool = (FINISHERS[w.style] ?? FINISHERS.allrounder).filter((m) => m !== w.finisher);
	return pick(rng, pool.length ? pool : FINISHERS.allrounder);
}
function otherSig(w: Wrestler, rng: () => number) {
	const pool = (SIGNATURES[w.style] ?? SIGNATURES.allrounder).filter((m) => m !== w.signature);
	return pick(rng, pool.length ? pool : SIGNATURES.allrounder);
}
function otherGimmick(w: Wrestler, rng: () => number) {
	return pick(rng, [...GIMMICKS, ...PITCH_GIMMICKS].filter((g) => g !== w.gimmick));
}
function flipAlign(w: Wrestler, rng: () => number): Alignment {
	if (w.alignment === "face") return chance(rng, .7) ? "heel" : "tweener";
	if (w.alignment === "heel") return chance(rng, .7) ? "face" : "tweener";
	return chance(rng, .5) ? "face" : "heel";
}
function eligibleTitle(s: GameSave, w: Wrestler) {
	const home = s.promotions[s.companyId];
	if (!home) return null;
	return Object.values(s.titles).find((t) => {
		if (t.promotionId !== home.id) return false;
		if (t.holderId === w.id) return false;
		if (t.division === "womens" || t.division === "womens-tag") return w.gender === "woman" || home.intergender;
		return w.gender === "man" || home.intergender;
	}) ?? null;
}
function buildPitch(s: GameSave, w: Wrestler, rng: () => number): CreativePitch | null {
	const roster = onPaper(s).filter((x) => x.id !== w.id);
	const kinds = [];
	if (w.popularity >= 18) kinds.push("self-push");
	if (w.morale < 70 || w.stats.charisma >= 50) kinds.push("gimmick");
	if (!w.catchphrase || w.catchphrase.over < 28) kinds.push("catchphrase");
	const lower = roster.filter((x) => x.gender === w.gender && x.popularity <= w.popularity + 4);
	if (lower.length) kinds.push("put-over");
	const title = eligibleTitle(s, w);
	if (title && w.popularity >= 28) kinds.push("title-shot");
	if (w.morale < 58 || w.popularity >= 40) kinds.push("turn");
	const partnerPool = roster.filter((x) => x.gender === w.gender && !x.tagPartnerId && x.id !== w.tagPartnerId);
	if (!w.tagPartnerId && partnerPool.length) kinds.push("tag");
	const home = s.promotions[s.companyId];
	const rivals = roster.filter((x) => x.alignment !== w.alignment && Math.abs(x.popularity - w.popularity) <= 18 && !alreadyOpposed(s, s.companyId, w.id, x.id) && (Boolean(home?.intergender) || x.gender === w.gender));
	if (rivals.length && w.popularity >= 16 && home && openFeudsOf(s).length < feudCap(home.size)) kinds.push("feud");
	kinds.push("moves");
	const kind = pick(rng, kinds);
	const desk = writerOf(s);
	if (kind === "self-push") return {
		id: uid("pitch", rng),
		wrestlerId: w.id,
		kind,
		title: `${w.ringName} wants a featured program`,
		body: `${w.ringName} asked ${desk} for a featured television program and a real finish. They can be told no.`,
		week: s.week,
		status: "open"
	};
	if (kind === "gimmick") {
		const next = otherGimmick(w, rng);
		return {
			id: uid("pitch", rng),
			wrestlerId: w.id,
			kind,
			title: `${w.ringName} wants to work "${next}"`,
			body: `${w.ringName} wants to drop ${w.gimmick.toLowerCase()} and work ${next}. The office can say no.`,
			week: s.week,
			proposed: { gimmick: next },
			status: "open"
		};
	}
	if (kind === "catchphrase") {
		const line = inventPhrase(w, rng);
		return {
			id: uid("pitch", rng),
			wrestlerId: w.id,
			kind,
			title: `${w.ringName} wants the line "${line}"`,
			body: `${w.ringName} pitched "${line}." ${w.catchphrase ? `Current line is "${w.catchphrase.text}."` : "No line on file."}`,
			week: s.week,
			proposed: { catchphrase: line },
			status: "open"
		};
	}
	if (kind === "put-over") {
		const target = pick(rng, lower);
		return {
			id: uid("pitch", rng),
			wrestlerId: w.id,
			kind,
			title: `${w.ringName} wants to put ${target.ringName} over`,
			body: `${w.ringName} asked to put ${target.ringName} over clean. On television if the company has it.`,
			week: s.week,
			targetId: target.id,
			status: "open"
		};
	}
	if (kind === "title-shot" && title) return {
		id: uid("pitch", rng),
		wrestlerId: w.id,
		kind,
		title: `${w.ringName} wants a shot at the ${title.name}`,
		body: `${w.ringName} asked ${desk} for the ${title.name}. ${w.contract.perks.includes("title-shot") ? "Title consideration is already in their contract." : "Nothing in the contract promises it."}`,
		week: s.week,
		targetId: title.id,
		status: "open"
	};
	if (kind === "turn") {
		const next = flipAlign(w, rng);
		return {
			id: uid("pitch", rng),
			wrestlerId: w.id,
			kind,
			title: `${w.ringName} wants to turn ${next}`,
			body: `${w.ringName} is working ${w.alignment} and wants a ${next} turn. The office can keep them as-is.`,
			week: s.week,
			proposed: { alignment: next },
			status: "open"
		};
	}
	if (kind === "tag") {
		const partner = pick(rng, partnerPool);
		return {
			id: uid("pitch", rng),
			wrestlerId: w.id,
			kind,
			title: `${w.ringName} wants a tag with ${partner.ringName}`,
			body: `${w.ringName} asked to tag with ${partner.ringName}. They can still be booked singles.`,
			week: s.week,
			targetId: partner.id,
			status: "open"
		};
	}
	if (kind === "feud" && rivals.length) {
		const target = pick(rng, rivals);
		return {
			id: uid("pitch", rng),
			wrestlerId: w.id,
			kind,
			title: `${w.ringName} wants a program with ${target.ringName}`,
			body: `${w.ringName} asked ${desk} for a program against ${target.ringName}. They want more than one match.`,
			week: s.week,
			targetId: target.id,
			status: "open"
		};
	}
	const finish = otherFinish(w, rng);
	const sig = otherSig(w, rng);
	return {
		id: uid("pitch", rng),
		wrestlerId: w.id,
		kind: "moves",
		title: `${w.ringName} wants a new finish`,
		body: `${w.ringName} wants to drop ${w.finisher}. They want ${finish} as the finish and ${sig} as the signature.`,
		week: s.week,
		proposed: {
			finisher: finish,
			signature: sig
		},
		status: "open"
	};
}
export function spawnPitches(s: GameSave, rng: () => number, force = 0) {
	if (!s.pitches) s.pitches = [];
	if (!s.memos) s.memos = [];
	const openIds = new Set(s.pitches.filter((p) => p.status === "open").map((p) => p.wrestlerId));
	const roster = onPaper(s).filter((w) => !openIds.has(w.id) && w.injuredWeeks <= 0);
	if (!roster.length) return;
	const want = Math.max(force, s.day % 7 === 1 ? irand(rng, 0, 2) : chance(rng, .12) ? 1 : 0);
	if (want <= 0) return;
	const ranked = [...roster].sort((a, b) => b.stats.charisma + (100 - b.morale) / 2 - (a.stats.charisma + (100 - a.morale) / 2));
	let made = 0;
	for (const w of ranked) {
		if (made >= want) break;
		const p = (100 - w.morale) / 280 + w.stats.charisma / 220 + (force ? 1 : 0) + pitchWeight(w);
		if (!force && !chance(rng, Math.min(.55, p))) continue;
		const pitch = buildPitch(s, w, rng);
		if (!pitch) continue;
		s.pitches.unshift(pitch);
		const preview = `${w.ringName} requested a meeting.`;
		pushMail(s, rng, {
			from: writerOf(s),
			title: pitch.title,
			preview,
			body: `${preview} ${pitch.body}`,
			tone: "neutral",
			kind: "request",
			wrestlerId: w.id,
			pitchId: pitch.id
		});
		made += 1;
	}
	s.pitches = s.pitches.slice(0, 24);
}
export function acceptPitch(s: GameSave, pitchId: string, rng: () => number) {
	const pitch = (s.pitches ?? []).find((p) => p.id === pitchId && p.status === "open");
	if (!pitch) return false;
	const w = s.wrestlers[pitch.wrestlerId];
	if (!w) return false;
	pitch.status = "accepted";
	const desk = writerOf(s);
	if (pitch.proposed) {
		const draft = draftFrom(w);
		if (pitch.proposed.ringName) draft.ringName = pitch.proposed.ringName;
		if (pitch.proposed.gimmick) draft.gimmick = pitch.proposed.gimmick;
		if (pitch.proposed.alignment) draft.alignment = pitch.proposed.alignment;
		if (pitch.proposed.lookId) draft.lookId = pitch.proposed.lookId;
		if (pitch.proposed.finisher) draft.finisher = pitch.proposed.finisher;
		if (pitch.proposed.signature) draft.signature = pitch.proposed.signature;
		if (pitch.proposed.catchphrase !== void 0) draft.catchphrase = pitch.proposed.catchphrase;
		applyDraft(w, draft, true);
	} else w.morale = clamp(w.morale + (pitch.kind === "self-push" ? 10 : 6), 10, 100);
	if (pitch.kind === "put-over" && pitch.targetId) {
		const t = s.wrestlers[pitch.targetId];
		if (t) t.morale = clamp(t.morale + 6, 10, 100);
	}
	if (pitch.kind === "tag" && pitch.targetId) {
		const t = s.wrestlers[pitch.targetId];
		if (t) {
			w.tagPartnerId = t.id;
			t.tagPartnerId = w.id;
			t.morale = clamp(t.morale + 6, 10, 100);
		}
	}
	if (pitch.kind === "feud" && pitch.targetId) {
		const t = s.wrestlers[pitch.targetId];
		if (t) {
			const women = w.gender === "woman" && t.gender === "woman";
			const mixed = w.gender !== t.gender;
			startFeud(s, {
				name: autoName([w], [t]),
				shape: women ? "womens" : mixed ? "mixed" : "singles",
				sideA: [w.id],
				sideB: [t.id],
				titleId: null
			}, "pitch", rng, {
				heat: 46,
				advances: 0,
				freshness: 78
			});
			t.morale = clamp(t.morale + 5, 10, 100);
		}
	}
	pushNews(s, rng, {
		headline: `${w.ringName}'s meeting taken — ${PITCH_LABEL[pitch.kind]}`,
		body: `${desk} sat with ${w.ringName}. ${pitch.body}`,
		kind: "business",
		source: desk,
		desk: "business"
	});
	return true;
}
export function passPitch(s: GameSave, pitchId: string, rng: () => number) {
	const pitch = (s.pitches ?? []).find((p) => p.id === pitchId && p.status === "open");
	if (!pitch) return false;
	const w = s.wrestlers[pitch.wrestlerId];
	if (!w) return false;
	pitch.status = "passed";
	const hit = hasCreativeControl(w) ? 16 : 8;
	w.morale = clamp(w.morale - hit, 8, 100);
	const desk = writerOf(s);
	pushNews(s, rng, {
		headline: `${w.ringName}'s pitch was passed`,
		body: `${desk} passed on ${w.ringName}'s pitch (${PITCH_LABEL[pitch.kind].toLowerCase()}). ${hasCreativeControl(w) ? "They have creative control. The morale hit is bigger." : "No creative-control clause."}`,
		kind: "business",
		source: desk,
		desk: "business"
	});
	if (w.popularity >= 48) pushNews(s, rng, {
		headline: `${w.ringName} frustrated after the meeting`,
		body: `${w.ringName} asked for a meeting. Nothing changed.`,
		kind: "rumor",
		source: "The Circuit",
		desk: "rumor"
	});
	return true;
}
function raidKindFor(w: Wrestler, rival: Promotion): ContractKind {
	if (isDevelopmentalPromo(rival)) return w.popularity >= 50 ? "ironclad" : "written";
	if (w.contract.kind === "handshake") {
		if (rival.size === "global" || rival.size === "national") return w.popularity >= 55 ? "ironclad" : "written";
		if (rival.size === "regional") return w.popularity >= 40 ? "written" : "exclusive-handshake";
		return w.popularity >= 36 ? "exclusive-handshake" : "handshake";
	}
	if (rival.size === "global" || rival.size === "national") return w.popularity >= 62 ? "ironclad" : "written";
	return "written";
}
function payOf(kind: ContractKind, fee: number, salary: number) {
	return isSalaryKind(kind) ? salary : fee * 4;
}
function dealWord(kind: ContractKind) {
	const label = KIND_LABEL[kind].toLowerCase();
	return `${/^[aeiou]/.test(label) ? "an" : "a"} ${label}`;
}
export function raidMoneyLabel(raid: RaidOffer) {
	return isSalaryKind(raid.kind) ? `$${raid.monthlySalary.toLocaleString("en-US")} a month` : `$${raid.appearanceFee.toLocaleString("en-US")} a night`;
}
export function raidPreview(raid: RaidOffer, s: GameSave) {
	const w = s.wrestlers[raid.wrestlerId];
	const rival = s.promotions[raid.fromPromoId];
	return `${w?.ringName ?? "Talent"} has received an offer of ${raidMoneyLabel(raid)} from ${rival?.name ?? "a rival company"}.`;
}
export function raidLine(raid: RaidOffer, s: GameSave) {
	return `${raidPreview(raid, s)} ${KIND_LABEL[raid.kind]} on the table${isSalaryKind(raid.kind) ? `, ${raid.months} months` : ""}. ${raid.daysLeft} day${raid.daysLeft === 1 ? "" : "s"} to think.`;
}
function makeRaid(s: GameSave, w: Wrestler, rival: Promotion, rng: () => number): RaidOffer {
	const kind = raidKindFor(w, rival);
	const offer = suggestedOffer(w, rival, kind);
	const bump = 1.12 + rng() * .18;
	const fee = Math.round(offer.askFee * bump);
	const salary = Math.round(offer.askSalary * bump);
	const merch = Math.min(40, offer.askMerch + 2);
	const money = isSalaryKind(kind) ? `$${salary.toLocaleString("en-US")} a month` : `$${fee.toLocaleString("en-US")} a night`;
	const rumor = `${w.ringName} has received an offer of ${money} from ${rival.name}. ${KIND_LABEL[kind]}. ${w.contract.promotionId ? `${s.promotions[w.contract.promotionId]?.shortName ?? "Their company"} hasn't said anything.` : "They're on a handshake."}`;
	return {
		id: uid("raid", rng),
		wrestlerId: w.id,
		fromPromoId: rival.id,
		kind,
		appearanceFee: isSalaryKind(kind) ? 0 : fee,
		monthlySalary: isSalaryKind(kind) ? salary : 0,
		merchCut: merch,
		perks: [...offer.askPerks],
		months: offer.months || (isSalaryKind(kind) ? 8 : 0),
		week: s.week,
		daysLeft: 7,
		rumor
	};
}
function rivalsOf(s: GameSave, skipId: string): Promotion[] {
	return Object.values(s.promotions).filter((p) => p.id !== skipId && p.size !== "school");
}
export function spawnRaids(s: GameSave, rng: () => number, force = 0, halt = true) {
	if (!s.raids) s.raids = [];
	const home = s.promotions[s.companyId];
	if (!home) return;
	const taken = new Set(s.raids.map((r) => r.wrestlerId));
	const windowed = onPaper(s).filter((w) => windowOpen(w) && !taken.has(w.id));
	const rivals = rivalsOf(s, home.id);
	if (!windowed.length || !rivals.length) return;
	const talking = (s.talkWindows ?? []).some((t) => t.status === "open" && t.promotionId === home.id);
	const want = Math.max(force, s.day % 7 === 1 ? irand(rng, 0, 2) : chance(rng, talking ? .22 : .1) ? 1 : 0);
	if (want <= 0) return;
	const ranked = [...windowed].sort((a, b) => b.popularity + (100 - b.morale) / 3 - (a.popularity + (100 - a.morale) / 3));
	let made = 0;
	for (const w of ranked) {
		if (made >= want || s.raids.length >= 4) break;
		const hunters = rivals.filter((p) => inContractWindow(w, p) && w.popularity <= p.prestige + 26);
		if (!hunters.length) continue;
		const p = .16 + w.popularity / 400 + (w.morale < 50 ? .18 : 0) + (w.contract.kind === "handshake" ? .12 : 0) + (force ? 1 : 0);
		if (!force && !chance(rng, Math.min(.62, p))) continue;
		const rival = pick(rng, [...hunters].sort((a, b) => b.prestige - a.prestige).slice(0, 4));
		const raid = makeRaid(s, w, rival, rng);
		s.raids.unshift(raid);
		const preview = raidPreview(raid, s);
		pushNews(s, rng, {
			headline: preview,
			body: `${raid.rumor}`,
			kind: "rumor",
			source: "The Circuit",
			desk: "rumor"
		});
		pushMail(s, rng, {
			from: "Talent Relations",
			title: "Rival offer on the table",
			preview,
			body: `${preview} ${KIND_LABEL[raid.kind]} on the table${isSalaryKind(raid.kind) ? `, ${raid.months} months` : ""}. ${raid.daysLeft} day${raid.daysLeft === 1 ? "" : "s"} to think. Make them an offer if you intend to keep them.`,
			tone: "bad",
			kind: "offer",
			wrestlerId: w.id,
			promoId: rival.id,
			raidId: raid.id
		});
		made += 1;
		if (halt && home.rosterIds.includes(w.id)) setHalt(s, {
			kind: "raid",
			title: `${w.ringName} has an offer from ${rival.shortName}`,
			body: preview,
			wrestlerId: w.id
		});
	}
	s.raids = s.raids.slice(0, 6);
}
function moveWorker(s: GameSave, w: Wrestler, dest: Promotion, raid: RaidOffer) {
	vacateIfHeld(s, w);
	for (const p of Object.values(s.promotions)) p.rosterIds = p.rosterIds.filter((id) => id !== w.id);
	w.contract = stampContract({
		promotionId: dest.id,
		kind: raid.kind,
		appearanceFee: raid.appearanceFee,
		monthlySalary: raid.monthlySalary,
		merchCut: raid.merchCut,
		perks: raid.perks,
		monthsRemaining: raid.months || (isSalaryKind(raid.kind) ? 8 : 0),
		startWeek: s.week
	});
	dest.rosterIds.push(w.id);
	w.morale = clamp(w.morale + 8, 10, 100);
}
function raidScore(w: Wrestler, raid: RaidOffer, home: Promotion, rival: Promotion) {
	const current = payOf(w.contract.kind, w.contract.appearanceFee, w.contract.monthlySalary);
	const offered = payOf(raid.kind, raid.appearanceFee, raid.monthlySalary);
	const ratio = current > 0 ? offered / current : offered > 0 ? 2 : 1;
	let score = 0;
	if (ratio > 1.5) score += 3;
	else if (ratio > 1.35) score += 2;
	else if (ratio > 1.12) score += 1;
	if (w.morale < 42) score += 2;
	else if (w.morale < 52) score += 1;
	if (w.morale >= 70) score -= 1;
	if ((rival?.prestige ?? 0) > (home?.prestige ?? 0) + 20) score += 1;
	const loose = w.contract.kind === "handshake" || w.contract.kind === "exclusive-handshake";
	if (loose && (w.morale ?? 70) < 55) score += 1;
	if (loose && ratio > 1.35 && (rival?.prestige ?? 0) > (home?.prestige ?? 0) + 12) score += 1;
	if (w.contract.kind === "ironclad") score -= windowOpen(w) ? 1 : 6;
	if (home && home.popularity >= 48 && (w.morale ?? 70) >= 50 && ratio <= 1.35) score -= 1;
	return score;
}
export function tickRaids(s: GameSave, rng: () => number) {
	if (!s.raids) s.raids = [];
	const keep = [];
	for (const raid of s.raids) {
		const w = s.wrestlers[raid.wrestlerId];
		if (!w) continue;
		raid.daysLeft -= 1;
		if (raid.daysLeft > 0) {
			keep.push(raid);
			continue;
		}
		const home = s.promotions[w.contract.promotionId];
		const rival = s.promotions[raid.fromPromoId];
		if (!rival) continue;
		const ours = home?.id === s.companyId;
		const offered = payOf(raid.kind, raid.appearanceFee, raid.monthlySalary);
		const current = payOf(w.contract.kind, w.contract.appearanceFee, w.contract.monthlySalary);
		const exclusive = w.contract.kind === "written" || w.contract.kind === "ironclad";
		const realMoney = offered > current * 1.5;
		const bigger = (rival.prestige ?? 0) > (home?.prestige ?? 0) + 12;
		const unhappy = (w.morale ?? 70) < 45;
		const held = Boolean(ours && exclusive && !unhappy && !(realMoney && bigger));
		const stamp = `${s.year}-${s.month}`;
		const capped = Boolean(ours && s.jumpMonth === stamp);
		if (raidScore(w, raid, home, rival) >= 3 && !held && !capped) {
			const oldName = home?.shortName ?? "their office";
			const preview = raidPreview(raid, s);
			moveWorker(s, w, rival, raid);
			if (ours) s.jumpMonth = stamp;
			const paper = dealWord(raid.kind);
			pushNews(s, rng, {
				headline: ours ? `${w.ringName} out at ${oldName} — signed with ${rival.shortName}` : `${w.ringName} jumps ${oldName} for ${rival.shortName}`,
				body: `${w.ringName} signed ${paper} deal with ${rival.name}. ${ours ? "The contract window was open." : "They were not on an iron-clad."}`,
				kind: ours ? "signing" : "rumor",
				source: ours ? "Talent Relations" : "The Circuit",
				desk: ours ? "business" : "rumor"
			});
			if (ours) {
				pushMail(s, rng, {
					from: "Talent Relations",
					title: `${w.ringName} signed elsewhere`,
					preview: `${w.ringName} signed with ${rival.name}.`,
					body: `${preview} They took it. ${rival.name} has them on ${paper}. The window was open.`,
					tone: "bad",
					kind: "office",
					wrestlerId: w.id,
					promoId: rival.id
				});
				setHalt(s, {
					kind: "jump",
					title: `${w.ringName} signed with ${rival.shortName}`,
					body: `They signed with the other company. The window was open.`,
					wrestlerId: w.id
				});
			}
		} else {
			w.morale = clamp(w.morale + 3, 10, 100);
			pushNews(s, rng, {
				headline: `${w.ringName} turning down ${rival.shortName}'s offer`,
				body: `${w.ringName} stayed with ${home?.shortName ?? "the office"}.`,
				kind: "rumor",
				source: "The Circuit",
				desk: "rumor"
			});
		}
	}
	s.raids = keep;
}
export function npcPoach(s: GameSave, rng: () => number) {
	if (s.day % 7 !== 1) return;
	if (!chance(rng, .45)) return;
	const companies = Object.values(s.promotions).filter((p) => p.size !== "school" && p.id !== s.companyId);
	if (companies.length < 2) return;
	const targets = [];
	for (const home of companies) for (const id of home.rosterIds) {
		const w = s.wrestlers[id];
		if (!w || !windowOpen(w)) continue;
		if (w.popularity < 18) continue;
		targets.push({
			w,
			home
		});
	}
	if (!targets.length) return;
	const pickT = pick(rng, targets);
	const hunters = companies.filter((p) => p.id !== pickT.home.id && inContractWindow(pickT.w, p));
	if (!hunters.length) return;
	const rival = pick(rng, hunters);
	if (pickT.w.popularity > rival.prestige + 26) return;
	const raid = makeRaid(s, pickT.w, rival, rng);
	const wasKind = pickT.w.contract.kind;
	if (raidScore(pickT.w, raid, pickT.home, rival) < 3) {
		const preview = raidPreview(raid, s);
		pushNews(s, rng, {
			headline: preview,
			body: `${preview} ${pickT.w.ringName} stayed with ${pickT.home.shortName}.`,
			kind: "rumor",
			source: "The Circuit",
			desk: "rumor"
		});
		return;
	}
	moveWorker(s, pickT.w, rival, raid);
	pushNews(s, rng, {
		headline: `${pickT.w.ringName} leaves ${pickT.home.shortName} for ${rival.shortName}`,
		body: `${pickT.w.ringName} signed ${dealWord(raid.kind)} deal with ${rival.name}. ${pickT.home.shortName} had ${wasKind === "handshake" ? "a handshake" : "an open window"}.`,
		kind: "rumor",
		source: "The Circuit",
		desk: "rumor"
	});
}
export function seedOfficeCreative(s: GameSave, rng: () => number) {
	spawnPitches(s, rng, 1);
	spawnRaids(s, rng, 1, false);
}
export function openPitchesOf(s: GameSave) {
	return (s.pitches ?? []).filter((p) => p.status === "open" && s.wrestlers[p.wrestlerId]);
}
export function raidsOn(s: GameSave, wrestlerId: string) {
	return (s.raids ?? []).filter((r) => r.wrestlerId === wrestlerId);
}
export const LOOK_OPTIONS = LOOKS;
export const FINISH_OPTIONS = FINISHERS;
export const SIGNATURE_OPTIONS = SIGNATURES;
export const GIMMICK_OPTIONS = GIMMICKS;
