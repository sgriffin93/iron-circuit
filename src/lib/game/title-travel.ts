import { farmsOf, parentOf } from "./affiliations";
import { pushMail } from "./mail";
import { clamp, uid } from "./rng";
import type { GameSave, Show, Title, TitleInvite, TitleTravel, Wrestler } from "./types";

export function hydrateTitleTravel(s: GameSave) {
  if (!Array.isArray(s.titleInvites)) s.titleInvites = [];
  for (const t of Object.values(s.titles ?? {})) {
    if (t.travel !== "family") t.travel = t.travel ?? "home";
  }
}

export function areFamily(s: GameSave, a: string, b: string) {
  if (!a || !b) return false;
  if (a === b) return true;
  const pa = s.promotions[a];
  const pb = s.promotions[b];
  if (!pa || !pb) return false;
  if (pa.parentId === b || pb.parentId === a) return true;
  if (pa.parentId && pa.parentId === pb.parentId) return true;
  return false;
}

export function familyIds(s: GameSave, promoId = s.companyId) {
  const ids = new Set<string>([promoId]);
  const parent = parentOf(s, promoId);
  if (parent) ids.add(parent.id);
  for (const f of farmsOf(s, promoId)) ids.add(f.id);
  if (parent) for (const f of farmsOf(s, parent.id)) ids.add(f.id);
  return ids;
}

export function familyShows(s: GameSave, n = 8) {
  const fam = familyIds(s);
  return s.shows
    .filter((sh) => fam.has(sh.promotionId) && !sh.ran)
    .sort((a, b) => a.year - b.year || a.month - b.month || a.day - b.day)
    .slice(0, n);
}

export function familyTitles(s: GameSave, promoId = s.companyId) {
  const fam = familyIds(s, promoId);
  return Object.values(s.titles ?? {}).filter((t) => fam.has(t.promotionId));
}

export function canBookTitleOnShow(s: GameSave, title: Title, show: Show) {
  if (title.promotionId === show.promotionId) return true;
  if ((s.titleInvites ?? []).some((i) => i.titleId === title.id && i.showId === show.id)) return true;
  if (title.travel === "family" && areFamily(s, title.promotionId, show.promotionId)) return true;
  return false;
}

export function titlesForShow(s: GameSave, show: Show) {
  return Object.values(s.titles ?? {}).filter((t) => canBookTitleOnShow(s, t, show));
}

export function inviteGuestsForShow(s: GameSave, show: Show) {
  const ids: string[] = [];
  for (const inv of s.titleInvites ?? []) {
    if (inv.showId !== show.id) continue;
    if (inv.championId) ids.push(inv.championId);
  }
  return ids;
}

export function dropInvitesForShow(s: GameSave, showId: string) {
  s.titleInvites = (s.titleInvites ?? []).filter((i) => i.showId !== showId);
}

export function setTitleTravel(s: GameSave, titleId: string, travel: TitleTravel) {
  const t = s.titles[titleId];
  if (!t) return false;
  const fam = familyIds(s);
  if (!fam.has(t.promotionId)) return false;
  t.travel = travel;
  return true;
}

export function canInviteTitle(s: GameSave, titleId: string, showId: string) {
  const t = s.titles[titleId];
  const show = s.shows.find((sh) => sh.id === showId);
  if (!t || !show || show.ran) return false;
  if (!areFamily(s, t.promotionId, show.promotionId)) return false;
  const fam = familyIds(s);
  if (!fam.has(t.promotionId) || !fam.has(show.promotionId)) return false;
  return true;
}

export function inviteTitleToShow(s: GameSave, titleId: string, showId: string, rng: () => number): TitleInvite | null {
  if (!canInviteTitle(s, titleId, showId)) return null;
  const t = s.titles[titleId]!;
  const show = s.shows.find((sh) => sh.id === showId)!;
  s.titleInvites = (s.titleInvites ?? []).filter((i) => !(i.titleId === titleId && i.showId === showId));
  const invite: TitleInvite = {
    id: uid("belt", rng),
    titleId: t.id,
    showId: show.id,
    championId: t.holderId,
    fromPromoId: t.promotionId,
    toPromoId: show.promotionId,
  };
  s.titleInvites.push(invite);
  t.travel = t.travel === "family" ? "family" : t.travel;
  const champ = t.holderId ? s.wrestlers[t.holderId] : null;
  const dest = s.promotions[show.promotionId];
  const home = s.promotions[t.promotionId];
  if (dest && home && (s.companyId === dest.id || s.companyId === home.id)) {
    pushMail(s, rng, {
      from: home.bookerName || home.ownerName,
      title: `${t.name} on ${show.name}`,
      preview: champ
        ? `Bring ${champ.ringName}. The title is cleared for that show.`
        : `The ${t.name} is cleared for ${show.name}.`,
      body: champ
        ? `${home.shortName} is sending the ${t.name} to ${dest.shortName} for ${show.name}. ${champ.ringName} has to wrestle or it doesn't count as a title match.`
        : `${home.shortName} is sending the ${t.name} to ${dest.shortName} for ${show.name}. It's vacant — whoever wins leaves with it.`,
      tone: "neutral",
      kind: "office",
      promoId: dest.id,
    });
    s.news.unshift({
      id: uid("beltnews", rng),
      week: s.week,
      year: s.year,
      headline: `${t.name} headed to ${dest.shortName}`,
      body: champ
        ? `${champ.ringName} and the ${t.name} are cleared for ${show.name}. Developmental titles can be defended on the main roster, and the other way around.`
        : `The ${t.name} is cleared for ${show.name}.`,
      kind: "business",
      source: "Talent Relations",
      desk: "business",
    });
  }
  return invite;
}

export function titleAwayLabel(s: GameSave, title: Title, showPromoId: string) {
  if (title.promotionId === showPromoId) return title.name;
  const home = s.promotions[title.promotionId];
  return home ? `${title.name} · ${home.shortName}` : title.name;
}

/** Crossover defense. Developmental title on a main-roster card is a bump. Main title on developmental is a comedown. */
export function applyCrossoverDefense(
  s: GameSave,
  title: Title,
  show: Show,
  winner: Wrestler,
  inMatch: string[],
) {
  const holders = [title.holderId, title.partnerId].filter((id): id is string => Boolean(id));
  if (holders.length && holders.some((id) => !inMatch.includes(id))) {
    return { changed: false, missingChampion: true as const };
  }
  const home = s.promotions[title.promotionId];
  const dest = s.promotions[show.promotionId];
  if (home && dest && home.id !== dest.id) {
    const farmOnMain = home.parentId === dest.id || ((home.size === "school" || home.size === "indie") && dest.size !== "school");
    if (farmOnMain) title.prestige = clamp(title.prestige + 1, 8, 99);
    else title.prestige = clamp(title.prestige - 1, 8, 99);
  }
  const kept = holders.includes(winner.id);
  return { changed: !kept, missingChampion: false as const };
}
