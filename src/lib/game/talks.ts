import { clamp, chance, uid } from "./rng";
import { isSalaryKind, windowOpen } from "./contracts";
import { pushMail } from "./mail";
import { talkAskWeight } from "./personality";
import type { GameSave, HaltKind, HaltNote, TalkWindow, Wrestler } from "./types";

const RANK: Record<HaltKind, number> = {
	death: 5,
	injury: 4,
	jump: 4,
	scandal: 3,
	raid: 3,
	walkout: 3,
	"talk-ask": 2
};
export function setHalt(s: GameSave, note: HaltNote) {
	if (!s.halt || RANK[note.kind] >= RANK[s.halt.kind]) s.halt = note;
}
export function clearHalt(s: GameSave) {
	s.halt = null;
}
export function talkWindowOf(s: GameSave, wrestlerId: string) {
	return (s.talkWindows ?? []).find((t) => t.wrestlerId === wrestlerId && t.status === "open") ?? null;
}
export function closeTalksFor(s: GameSave, wrestlerId: string) {
	for (const t of s.talkWindows ?? []) if (t.wrestlerId === wrestlerId) t.status = "closed";
}
export function windowDays(w: Wrestler) {
	return w.contract.kind === "ironclad" ? 14 : 10;
}
export function openTalkWindows(s: GameSave, rng: () => number) {
	if (!s.talkWindows) s.talkWindows = [];
	const openIds = new Set(s.talkWindows.filter((t) => t.status === "open").map((t) => t.wrestlerId));
	for (const w of Object.values(s.wrestlers)) {
		if (w.dead) continue;
		if (w.prospect) continue;
		if (w.contract.kind !== "written" && w.contract.kind !== "ironclad") continue;
		if (!windowOpen(w)) continue;
		if (openIds.has(w.id)) continue;
		const home = s.promotions[w.contract.promotionId];
		if (!home) continue;
		const win: TalkWindow = {
			id: uid("talk", rng),
			wrestlerId: w.id,
			promotionId: home.id,
			daysLeft: windowDays(w),
			asked: false,
			status: "open"
		};
		s.talkWindows.unshift(win);
		openIds.add(w.id);
		if (home.id !== s.companyId) continue;
		pushMail(s, rng, {
			from: "Talent Relations",
			title: `Window open: ${w.ringName}`,
			preview: `${w.ringName}'s ${w.contract.kind === "ironclad" ? "iron-clad" : "written"} window is open.`,
			body: `${w.ringName} is in a negotiation window on a ${w.contract.kind === "ironclad" ? "iron-clad" : "written"} deal. ${w.contract.weeksRemaining} weeks left. Other companies can offer. ${windowDays(w)} days before those meetings get serious.`,
			tone: "neutral",
			kind: "offer",
			wrestlerId: w.id
		});
		s.news.unshift({
			id: uid("talk", rng),
			week: s.week,
			year: s.year,
			headline: `Window open on ${w.ringName}`,
			body: `${w.ringName} is in the last weeks of a ${w.contract.kind === "ironclad" ? "locked iron-clad" : "written exclusive"} with ${home.shortName}. ${w.contract.weeksRemaining} weeks left. Other companies can offer.`,
			kind: "contract",
			source: "Talent Relations",
			desk: "business"
		});
	}
	s.talkWindows = s.talkWindows.slice(0, 24);
}
export function tickTalkWindows(s: GameSave, rng: () => number) {
	if (!s.talkWindows) s.talkWindows = [];
	for (const win of s.talkWindows) {
		if (win.status !== "open") continue;
		const w = s.wrestlers[win.wrestlerId];
		if (!w || w.dead) {
			win.status = "closed";
			continue;
		}
		if (!windowOpen(w)) {
			win.status = "closed";
			continue;
		}
		win.daysLeft -= 1;
		const ours = win.promotionId === s.companyId;
		if (!win.asked && ours && win.daysLeft <= 8 && chance(rng, Math.min(0.72, (w.morale < 58 ? 0.28 : 0.12) + talkAskWeight(w)))) {
			win.asked = true;
			const more = isSalaryKind(w.contract.kind) ? `$${Math.round((w.contract.monthlySalary || 400) * 1.18).toLocaleString("en-US")}/mo` : "a higher appearance fee";
			win.askNote = `${w.ringName} wants more money. Asking ${more}, or they will take other offers.`;
			w.morale = clamp(w.morale - 3, 8, 100);
			pushMail(s, rng, {
				from: w.ringName,
				title: `${w.ringName} wants the paper adjusted`,
				preview: win.askNote,
				body: `${win.askNote} Window is open. ${win.daysLeft} day${win.daysLeft === 1 ? "" : "s"} left.`,
				tone: "bad",
				kind: "request",
				wrestlerId: w.id
			});
			s.news.unshift({
				id: uid("ask", rng),
				week: s.week,
				year: s.year,
				headline: `${w.ringName} asking for a new number`,
				body: `${w.ringName} asked for more during an open window. ${s.promotions[win.promotionId]?.shortName ?? "The office"} has not answered. Other companies can offer.`,
				kind: "contract",
				source: "The Circuit",
				desk: "business"
			});
			setHalt(s, {
				kind: "talk-ask",
				title: `${w.ringName} wants an adjustment`,
				body: win.askNote,
				wrestlerId: w.id
			});
		}
		if (win.daysLeft <= 0) win.status = "closed";
	}
}
export function askingOut(s: GameSave, w: Wrestler) {
	if ((w.morale ?? 70) < 48) return true;
	return (s.talkWindows ?? []).some((t) => t.wrestlerId === w.id && t.status === "open" && t.asked);
}
export function seedNearWindows(s: GameSave, rng: () => number) {
	const paper = Object.values(s.wrestlers).filter((w) => !w.dead && w.contract.promotionId && w.contract.promotionId !== s.companyId && (w.contract.kind === "written" || w.contract.kind === "ironclad") && w.contract.weeksRemaining > 12);
	if (paper.length < 2) return;
	const picked = [...paper].sort(() => rng() - .5).slice(0, 4);
	for (const w of picked) {
		const span = w.contract.kind === "ironclad" ? 10 : 8;
		w.contract.weeksRemaining = span;
		w.contract.monthsRemaining = Math.max(1, Math.ceil(span / 4));
	}
}
