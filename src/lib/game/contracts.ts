import { clamp } from "./rng";
import { noteSigning } from "./biography";
import { applyHireBonds } from "./bonds";
import { askMult, askNote } from "./personality";
import { financeFactor, ownerChair } from "./skills";
import type {
  Contract,
  ContractKind,
  ContractOffer,
  ContractPerk,
  Division,
  GameSave,
  Promotion,
  PromotionSize,
  SegmentKind,
  Wrestler,
} from "./types";

export const KIND_LABEL = {
	handshake: "Handshake",
	"exclusive-handshake": "Exclusive handshake",
	written: "Written",
	ironclad: "Iron clad"
};
export const KIND_BLURB = {
	handshake: "Paid per show. Can work other places.",
	"exclusive-handshake": "Works here first. Not fully locked.",
	written: "Monthly pay. Exclusive until it expires.",
	ironclad: "Locked. Other companies cannot sign them."
};
export const PERK_LABEL = {
	merch: "Merch split",
	creative: "Creative control",
	travel: "Travel paid",
	"title-shot": "Title consideration",
	"no-job": "No clean losses",
	private: "Star treatment"
};
export const PERK_BLURB = {
	merch: "Bigger merch cut.",
	creative: "Input in creative. Not a veto.",
	travel: "Office covers hotels and travel.",
	"title-shot": "A title match in the next six months.",
	"no-job": "No clean pinfall losses.",
	private: "Private travel and a car."
};
export const DIVISION_LABEL = {
	singles: "Singles",
	tag: "Tag",
	womens: "Women's",
	"womens-tag": "Women's tag"
};
export function isSalaryKind(kind: ContractKind) {
	return kind === "written" || kind === "ironclad";
}
export function isAppearanceKind(kind: ContractKind) {
	return kind === "handshake" || kind === "exclusive-handshake";
}
export function stampContract(partial: { promotionId: string; kind: ContractKind; appearanceFee: number; monthlySalary: number; merchCut: number; perks: ContractPerk[]; monthsRemaining: number; startWeek: number }): Contract {
	const exclusive = partial.kind !== "handshake";
	const weeklyPay = isSalaryKind(partial.kind) ? Math.round(partial.monthlySalary / 4) : 0;
	const weeksRemaining = isSalaryKind(partial.kind) ? Math.max(0, partial.monthsRemaining) * 4 : 0;
	return {
		promotionId: partial.promotionId,
		kind: partial.kind,
		exclusive,
		appearanceFee: Math.max(0, Math.round(partial.appearanceFee)),
		monthlySalary: Math.max(0, Math.round(partial.monthlySalary)),
		merchCut: clamp(Math.round(partial.merchCut), 0, 40),
		perks: [...partial.perks],
		monthsRemaining: isSalaryKind(partial.kind) ? Math.max(1, partial.monthsRemaining) : 0,
		weeksRemaining,
		weeklyPay,
		startWeek: partial.startWeek
	};
}
export function openHandshake(popularity = 10, week = 1): Contract {
	return stampContract({
		promotionId: "",
		kind: "handshake",
		appearanceFee: 30 + Math.round(popularity * 2),
		monthlySalary: 0,
		merchCut: 8,
		perks: [],
		monthsRemaining: 0,
		startWeek: week
	});
}
export function isDevelopmentalPromo(promo: Promotion | undefined | null) {
	if (!promo) return false;
	return promo.size === "school" || Boolean(promo.parentId);
}
export function kindsForPromo(promo: Promotion): ContractKind[] {
	return isDevelopmentalPromo(promo) ? ["written", "ironclad"] : [
		"handshake",
		"exclusive-handshake",
		"written",
		"ironclad"
	];
}
export function defaultKind(exclusive: boolean, popularity: number, size?: PromotionSize, developmental?: boolean): ContractKind {
	if (developmental || size === "school") return popularity >= 50 ? "ironclad" : "written";
	if (!exclusive) return popularity >= 42 ? "exclusive-handshake" : "handshake";
	if (size === "global" || size === "national") return popularity >= 70 ? "ironclad" : "written";
	if (size === "regional") return popularity >= 78 ? "ironclad" : "written";
	return popularity >= 50 ? "written" : "exclusive-handshake";
}
export function defaultKindFor(promo: Promotion, popularity: number): ContractKind {
	return defaultKind(promo.exclusive, popularity, promo.size, isDevelopmentalPromo(promo));
}
export function clampKindForPromo(kind: ContractKind, promo: Promotion, popularity: number): ContractKind {
	if (!isDevelopmentalPromo(promo)) return kind;
	if (kind === "written" || kind === "ironclad") return kind;
	return defaultKindFor(promo, popularity);
}
export function seedContract(opts: { promotionId: string | null; exclusive: boolean; popularity: number; payScale?: number; size?: PromotionSize; week?: number; developmental?: boolean }): Contract {
	if (!opts.promotionId) return openHandshake(opts.popularity, opts.week ?? 1);
	const farm = Boolean(opts.developmental) || opts.size === "school";
	const kind = defaultKind(opts.exclusive || farm, opts.popularity, opts.size, farm);
	const scale = opts.payScale ?? (opts.exclusive ? 1.1 : .6);
	const fee = Math.round((28 + opts.popularity * 2.4) * scale);
	const salary = Math.round((260 + opts.popularity * 22) * scale);
	const merch = opts.popularity >= 70 ? 16 : opts.popularity >= 50 ? 10 : 6;
	const months = kind === "ironclad" ? 12 : kind === "written" ? 8 : 0;
	return stampContract({
		promotionId: opts.promotionId,
		kind,
		appearanceFee: isAppearanceKind(kind) ? fee : 0,
		monthlySalary: isSalaryKind(kind) ? salary : 0,
		merchCut: merch,
		perks: opts.popularity >= 72 ? ["merch"] : [],
		monthsRemaining: months,
		startWeek: opts.week ?? 1
	});
}
/** Opening contracts share one start date. Spread the terms so the whole roster is not in the window the same week. */
export function staggerOpeningPaper(wrestlers: Record<string, Wrestler>) {
	const byPromo = new Map<string, Wrestler[]>();
	for (const w of Object.values(wrestlers)) {
		if (!w || w.dead || w.retired) continue;
		const kind = w.contract?.kind;
		if (kind !== "written" && kind !== "ironclad") continue;
		const home = w.contract.promotionId;
		if (!home) continue;
		const list = byPromo.get(home) ?? [];
		list.push(w);
		byPromo.set(home, list);
	}
	for (const list of byPromo.values()) {
		list.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
		const n = list.length;
		for (let i = 0; i < n; i++) {
			const w = list[i]!;
			const iron = w.contract.kind === "ironclad";
			const lo = iron ? 18 : 12;
			const hi = iron ? 60 : 44;
			const span = n <= 1 ? Math.round((lo + hi) / 2) : lo + Math.round(((hi - lo) * i) / Math.max(1, n - 1));
			w.contract.weeksRemaining = span;
			w.contract.monthsRemaining = Math.max(1, Math.ceil(span / 4));
		}
	}
}
export function weeklyCost(c: Contract) {
	let n = c.weeklyPay;
	if (c.perks.includes("private")) n += 150;
	return n;
}
export function appearanceCost(c: Contract, house: boolean) {
	let n = isAppearanceKind(c.kind) ? c.appearanceFee : 0;
	if (c.perks.includes("travel")) n += house ? 20 : 40;
	return n;
}
export function rosterPayroll(roster: Wrestler[]) {
	return roster.reduce((n, w) => n + weeklyCost(w.contract), 0);
}
export function signingCost(kind: ContractKind, popularity: number, factor = 1) {
	let base = 0;
	if (kind === "exclusive-handshake") base = 80 + Math.round(popularity * 12);
	else if (kind === "written") base = 180 + Math.round(popularity * 42);
	else if (kind === "ironclad") base = 360 + Math.round(popularity * 88);
	return Math.max(0, Math.round(base * factor));
}
export function releaseCost(w: Wrestler) {
	const c = w.contract;
	if (c.kind === "ironclad") return c.monthlySalary * 2;
	if (c.kind === "written") return Math.round(c.monthlySalary);
	return 0;
}
export function canOffer(w: Wrestler, promo: Promotion) {
	if (w.dead) return false;
	if (w.prospect) return false;
	if (w.celebrity && w.celebrity.dealKind && !w.celebrity.committed) return false;
	if (w.celebrity) return false;
	if (promo.rosterIds.includes(w.id)) return false;
	if (!inContractWindow(w, promo)) return false;
	return w.popularity <= promo.prestige + 26;
}
export function inContractWindow(w: Wrestler, promo: Promotion) {
	if (w.dead) return false;
	if (promo.rosterIds.includes(w.id)) return false;
	const c = w.contract;
	if (!c.promotionId || c.promotionId === promo.id) return true;
	if (c.kind === "ironclad") return c.weeksRemaining <= 6;
	if (c.kind === "written") return c.weeksRemaining <= 4;
	return true;
}
export function windowOpen(w: Wrestler) {
	if (w.dead) return false;
	const c = w.contract;
	if (c.kind === "ironclad") return c.weeksRemaining <= 6;
	if (c.kind === "written") return c.weeksRemaining <= 4;
	return true;
}
export function windowLabel(w: Wrestler) {
	const c = w.contract;
	if (w.dead) return "Deceased";
	if (w.legend) return "Legend · special attraction";
	if (c.kind === "ironclad") {
		if (c.weeksRemaining <= 0) return "Iron clad · term up";
		if (c.weeksRemaining <= 6) return `Iron clad window · ${c.weeksRemaining} wk left`;
		return `Iron clad · ${c.weeksRemaining} wk left · locked`;
	}
	if (c.kind === "written") {
		if (c.weeksRemaining <= 0) return "Written · term up";
		if (c.weeksRemaining <= 4) return `Written window · ${c.weeksRemaining} wk left`;
		return `Written · ${c.weeksRemaining} wk left · locked`;
	}
	if (c.kind === "exclusive-handshake") return "Exclusive handshake · others can still offer";
	return "Handshake · open";
}
export function windowBlurb(w: Wrestler, home?: Promotion | null) {
	const c = w.contract;
	const office = home?.shortName ?? "their company";
	if (c.kind === "ironclad") {
		if (c.weeksRemaining <= 6) return `Final weeks of an iron-clad with ${office}. Other companies can offer.`;
		return `Locked with ${office} until the term ends.`;
	}
	if (c.kind === "written") {
		if (c.weeksRemaining <= 4) return `Final weeks with ${office}. Other companies can offer.`;
		return `Written with ${office}. Window opens in ${Math.max(1, c.weeksRemaining - 4)} weeks.`;
	}
	if (c.kind === "exclusive-handshake") return `Exclusive handshake with ${office}. Other companies can still offer.`;
	if (c.promotionId) return `Handshake with ${office}. Other companies can offer.`;
	return "Free agent.";
}
export function termLine(c: Contract) {
	if (isSalaryKind(c.kind) && c.weeksRemaining > 0) return `${c.monthsRemaining} mo / ${c.weeksRemaining} wk left`;
	if (c.kind === "ironclad" || c.kind === "written") return "Term pending";
	return "No term";
}
export function homeLabel(w: Wrestler, promotions: Record<string, Promotion>) {
	const c = w.contract;
	if (!c.promotionId) return "Free agent · handshake";
	const short = promotions[c.promotionId]?.shortName ?? c.promotionId;
	if (c.kind === "handshake") return `Handshake · ${short}`;
	if (c.kind === "exclusive-handshake") return `Exclusive handshake · ${short}`;
	if (c.kind === "written") return `Written · ${short}`;
	return `Iron clad · ${short}`;
}
export function moneyAsk(popularity: number, payScale: number, kind: ContractKind) {
	const fee = Math.round((36 + popularity * 2.8) * payScale);
	const salary = Math.round((320 + popularity * 26) * payScale);
	let merch = popularity >= 70 ? 14 : popularity >= 45 ? 9 : 5;
	if (popularity >= 45) merch += 5;
	if (popularity >= 70) merch += 4;
	const months = kind === "ironclad" ? 12 : kind === "written" ? 6 : 0;
	return {
		fee: isAppearanceKind(kind) ? Math.round(fee * (popularity >= 45 ? 1.2 : 1)) : 0,
		salary: isSalaryKind(kind) ? Math.round(salary * (popularity >= 45 ? 1.2 : 1)) : 0,
		merch: clamp(merch, 0, 32),
		months
	};
}
export function askFor(w: Wrestler, promo: Promotion, kind: ContractKind) {
	const ask = moneyAsk(w.popularity, promo.payScale, kind);
	const perks: ContractPerk[] = [];
	const bits = [];
	if (w.popularity >= 45) bits.push("They want more money.");
	if (w.popularity >= 70) {
		perks.push("merch");
		if (w.alignment === "heel") perks.push("creative");
		else perks.push("title-shot");
		bits.push("They want a perk in the deal.");
	}
	if (w.contract.promotionId === promo.id) bits.push("Already signed here. This is a new deal.");
	if (w.contract.kind === "exclusive-handshake" && w.contract.promotionId && w.contract.promotionId !== promo.id) bits.push("Exclusive handshake somewhere else. You can still make an offer.");
	if (w.contract.kind === "ironclad" && w.contract.promotionId && w.contract.promotionId !== promo.id) bits.push(w.contract.weeksRemaining <= 6 ? "Iron-clad window. They are taking meetings." : "Iron-clad somewhere else. Not available.");
	if (w.contract.kind === "written" && w.contract.promotionId && w.contract.promotionId !== promo.id) bits.push(w.contract.weeksRemaining <= 4 ? "Final weeks of their written deal. They will take the meeting." : "Under a written contract. They will still hear an offer.");
	if (w.contract.kind === "handshake" && w.contract.promotionId && w.contract.promotionId !== promo.id) bits.push("Non-exclusive. They will hear an offer.");
	if (isDevelopmentalPromo(promo)) bits.push("Developmental. Written or iron-clad only.");
	if (!bits.length) bits.push("They will take a fair deal.");
	const mult = askMult(w);
	const flavor = askNote(w);
	return {
		fee: Math.round(ask.fee * mult),
		salary: Math.round(ask.salary * mult),
		merch: ask.merch,
		months: ask.months || (isSalaryKind(kind) ? 6 : 0),
		perks,
		countered: w.popularity >= 45,
		note: [bits.join(" "), flavor].filter(Boolean).join(" ")
	};
}
export function suggestedOffer(w: Wrestler, promo: Promotion, kind: ContractKind): ContractOffer {
	const k = clampKindForPromo(kind, promo, w.popularity);
	const ask = askFor(w, promo, k);
	return {
		wrestlerId: w.id,
		kind: k,
		appearanceFee: isAppearanceKind(k) ? Math.round(ask.fee * .86) : 0,
		monthlySalary: isSalaryKind(k) ? Math.round(ask.salary * .86) : 0,
		merchCut: Math.max(0, ask.merch - 3),
		perks: [],
		months: ask.months || (isSalaryKind(k) ? 6 : 0),
		countered: ask.countered,
		note: ask.note,
		askFee: ask.fee,
		askSalary: ask.salary,
		askMerch: ask.merch,
		askPerks: ask.perks
	};
}
export function offerMeetsAsk(offer: ContractOffer, room = 0) {
	const slack = 1 - clamp(room, -8, 10) / 100;
	const perkOk = offer.askPerks.every((p) => offer.perks.includes(p));
	const merchOk = offer.merchCut >= offer.askMerch || offer.perks.includes("merch");
	const bump = (perkOk ? 1 : 1.15) * slack;
	if (isAppearanceKind(offer.kind)) return offer.appearanceFee >= Math.round(offer.askFee * bump) && merchOk && perkOk;
	return offer.monthlySalary >= Math.round(offer.askSalary * bump) && merchOk && perkOk;
}
export function demandTerms(s: GameSave, offer: ContractOffer): ContractOffer {
	const w = s.wrestlers[offer.wrestlerId];
	const promo = s.promotions[s.companyId];
	if (!w || !promo) return offer;
	const raids = (s.raids ?? []).filter((r) => r.wrestlerId === w.id && (r.daysLeft ?? 1) > 0);
	const raid = raids.slice().sort((a, b) => b.week - a.week || b.daysLeft - a.daysLeft)[0];
	let kind = offer.kind;
	if (raid && kindsForPromo(promo).includes(raid.kind)) kind = clampKindForPromo(raid.kind, promo, w.popularity);
	const ask = askFor(w, promo, kind);
	const perks = [...ask.perks];
	if (raid) for (const p of raid.perks) if (!perks.includes(p)) perks.push(p);
	const months = Math.max(ask.months || (isSalaryKind(kind) ? 6 : 0), raid && isSalaryKind(kind) ? raid.months || 0 : 0);
	return {
		...offer,
		kind,
		appearanceFee: isAppearanceKind(kind) ? Math.max(ask.fee, raid?.appearanceFee ?? 0) : 0,
		monthlySalary: isSalaryKind(kind) ? Math.max(ask.salary, raid?.monthlySalary ?? 0) : 0,
		merchCut: Math.max(ask.merch, raid?.merchCut ?? 0),
		perks,
		months,
		countered: ask.countered || Boolean(raid),
		askFee: ask.fee,
		askSalary: ask.salary,
		askMerch: ask.merch,
		askPerks: ask.perks
	};
}
export function applyOffer(s: GameSave, offer: ContractOffer, week: number) {
	const w = s.wrestlers[offer.wrestlerId];
	const promo = s.promotions[s.companyId];
	if (!w || !promo) return false;
	const kind = clampKindForPromo(offer.kind, promo, w.popularity);
	offer = {
		...offer,
		kind
	};
	const cost = signingCost(kind, w.popularity, financeFactor(ownerChair(s).finance));
	if (s.role === "owner") {
		if (promo.money < cost) return false;
		promo.money -= cost;
		s.money = promo.money;
	} else {
		if (s.showBudget < cost) return false;
		s.showBudget -= cost;
	}
	const old = w.contract.promotionId;
	if (offer.kind !== "handshake") for (const p of Object.values(s.promotions)) p.rosterIds = p.rosterIds.filter((id) => id !== w.id);
	else if (old && old !== promo.id) {}
	w.contract = stampContract({
		promotionId: promo.id,
		kind,
		appearanceFee: isAppearanceKind(kind) ? offer.appearanceFee : 0,
		monthlySalary: isSalaryKind(kind) ? offer.monthlySalary : 0,
		merchCut: offer.merchCut + (offer.perks.includes("merch") ? 5 : 0),
		perks: offer.perks,
		monthsRemaining: isSalaryKind(kind) ? offer.months || 6 : 0,
		startWeek: week
	});
	if (!promo.rosterIds.includes(w.id)) promo.rosterIds.push(w.id);
	w.morale = clamp(w.morale + (kind === "ironclad" ? 12 : kind === "written" ? 8 : 5), 10, 100);
	if (offer.perks.includes("creative")) w.morale = clamp(w.morale + 4, 10, 100);
	if (Array.isArray(s.raids)) s.raids = s.raids.filter((r) => r.wrestlerId !== w.id);
	noteSigning(s, w, promo, old);
	if (old !== promo.id) applyHireBonds(s, w);
	return true;
}
export function dropToHandshake(w: Wrestler, week: number) {
	w.contract = openHandshake(w.popularity, week);
	w.morale = clamp(w.morale - 18, 10, 100);
}
export function farmWrittenFrom(w: Wrestler, promo: Promotion, week: number): Contract {
	const kind = defaultKindFor(promo, w.popularity);
	const scale = promo.payScale ?? .2;
	const salary = w.contract.monthlySalary > 0 ? w.contract.monthlySalary : Math.round((260 + w.popularity * 22) * scale);
	const months = kind === "ironclad" ? 12 : 8;
	const rolling = isSalaryKind(w.contract.kind) && w.contract.weeksRemaining > 0 ? Math.max(1, w.contract.monthsRemaining) : months;
	return stampContract({
		promotionId: promo.id,
		kind,
		appearanceFee: 0,
		monthlySalary: Math.max(80, salary),
		merchCut: Math.max(6, w.contract.merchCut),
		perks: w.contract.perks,
		monthsRemaining: rolling,
		startWeek: week
	});
}
export function enforceFarmPaper(s: GameSave) {
	const week = s.week || 1;
	for (const promo of Object.values(s.promotions ?? {})) {
		if (!isDevelopmentalPromo(promo)) continue;
		for (const id of promo.rosterIds) {
			const w = s.wrestlers[id];
			if (!w || w.celebrity) continue;
			if (w.contract.promotionId === promo.id && isSalaryKind(w.contract.kind)) continue;
			w.contract = farmWrittenFrom(w, promo, week);
		}
	}
}
export function eligibleForDivision(w: Wrestler, division: Division, intergender: boolean) {
	if (intergender) return true;
	if (division === "womens" || division === "womens-tag") return w.gender === "woman";
	return w.gender === "man";
}
export function slotCount(division: Division, kind: SegmentKind) {
	if (kind === "angle") return 2;
	if (division === "tag" || division === "womens-tag") return 4;
	return 2;
}
export function defaultStip(division: Division) {
	if (division === "tag" || division === "womens-tag") return "Tag";
	if (division === "womens") return "Women's";
	return "Singles";
}
export function payLine(c: Contract) {
	if (isSalaryKind(c.kind)) return `${c.monthlySalary}/mo`;
	return `${c.appearanceFee}/shot`;
}
