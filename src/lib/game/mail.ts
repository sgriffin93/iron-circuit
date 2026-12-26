import { uid } from "./rng";
import type { GameSave, MailKind, Memo } from "./types";

export function unreadMail(s: Pick<GameSave, "memos">) {
  return (s.memos ?? []).filter((m) => !m.read).length;
}

export function hydrateMemos(s: GameSave) {
  if (!Array.isArray(s.memos)) s.memos = [];
  const seen = new Set<string>();
  s.memos = s.memos.filter((m) => {
    if (!m?.id || seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
  for (const m of s.memos) {
    if (typeof m.read !== "boolean") m.read = true;
    if (!m.kind) m.kind = "office";
    if (!m.preview) m.preview = (m.body ?? "").slice(0, 160);
    if (!m.year) m.year = s.year;
    if (!m.month) m.month = s.month;
    if (!m.day) m.day = s.day;
  }
}

export function stampMail(
  s: GameSave,
  rng: () => number,
  item: {
    from: string;
    title: string;
    body: string;
    preview?: string;
    tone?: Memo["tone"];
    kind?: MailKind;
    wrestlerId?: string;
    promoId?: string;
    pitchId?: string;
    raidId?: string;
    projectId?: string;
    boutId?: string;
    eventId?: string;
  },
): Memo {
  const preview = (item.preview ?? item.body).trim();
  return {
    id: uid("memo", rng),
    from: item.from,
    week: s.week,
    year: s.year,
    month: s.month,
    day: s.day,
    title: item.title,
    body: item.body,
    preview,
    tone: item.tone ?? "neutral",
    kind: item.kind ?? "office",
    read: false,
    wrestlerId: item.wrestlerId,
    promoId: item.promoId,
    pitchId: item.pitchId,
    raidId: item.raidId,
    projectId: item.projectId,
    boutId: item.boutId,
    eventId: item.eventId,
  };
}

export function pushMail(s: GameSave, rng: () => number, item: Parameters<typeof stampMail>[2]) {
  if (!s.memos) s.memos = [];
  s.memos.unshift(stampMail(s, rng, item));
  s.memos = s.memos.slice(0, 32);
}

export function dropMail(s: GameSave, id: string) {
  s.memos = (s.memos ?? []).filter((m) => m.id !== id);
}

export function markMailRead(s: GameSave, id: string) {
  const m = (s.memos ?? []).find((x) => x.id === id);
  if (m) m.read = true;
}
