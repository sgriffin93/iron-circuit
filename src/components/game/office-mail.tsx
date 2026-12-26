import { useEffect, useState } from "react";
import { Inbox, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { CompanyLogo } from "@/components/game/company-logo";
import { OfficeOverlay } from "@/components/game/office-overlay";
import { MediaPoster } from "@/components/game/media-poster";
import { ROLE_LABEL } from "@/lib/game/hollywood";
import { SPORT_LABEL, WEIGHT_LABEL } from "@/lib/game/combat-sports";
import { Money } from "@/components/game/office-bits";
import { dateLabel } from "@/lib/game/booking";
import { PITCH_LABEL, openPitchesOf, raidsOn } from "@/lib/game/creative";
import { openDeskPitches } from "@/lib/game/creative-desk";
import { unreadMail } from "@/lib/game/mail";
import type { GameSave, Memo } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useViewport } from "@/hooks/use-viewport";
import { useGameStore } from "@/store/game-store";

const KIND_LABEL: Record<Memo["kind"], string> = {
  offer: "Rival offer",
  request: "Meeting",
  office: "Office",
};

type MailFilter = "all" | "unread" | "read" | "action";

const FILTERS: { id: MailFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
  { id: "action", label: "Awaiting action" },
];

function letterKind(m: Memo) {
  if (m.projectId) return "Picture";
  if (m.boutId) return "Fight";
  return KIND_LABEL[m.kind];
}

function letterNeedsAction(save: GameSave, m: Memo) {
  if (m.projectId) {
    return (save.mediaCredits ?? []).some(
      (c) =>
        c.projectId === m.projectId &&
        (!m.wrestlerId || c.wrestlerId === m.wrestlerId) &&
        c.status === "offer",
    );
  }
  if (m.boutId) {
    return (save.combatBouts ?? []).some((b) => b.id === m.boutId && b.status === "offer");
  }
  if (m.kind === "offer" && m.wrestlerId && save.wrestlers[m.wrestlerId]) return true;
  if (m.kind !== "request") return false;
  const pitchOpen = openPitchesOf(save);
  const deskOpen = openDeskPitches(save);
  if (m.pitchId && (pitchOpen.some((p) => p.id === m.pitchId) || deskOpen.some((p) => p.id === m.pitchId))) return true;
  if (!m.pitchId && m.wrestlerId && pitchOpen.some((p) => p.wrestlerId === m.wrestlerId)) return true;
  return false;
}

function matchesFilter(save: GameSave, m: Memo, filter: MailFilter) {
  if (filter === "unread") return !m.read;
  if (filter === "read") return Boolean(m.read);
  if (filter === "action") return letterNeedsAction(save, m);
  return true;
}

export function MailScreen() {
  const save = useGameStore();
  const vp = useViewport();
  const memos = save.memos ?? [];
  const unread = unreadMail(save);
  const [filter, setFilter] = useState<MailFilter>("all");
  const [openId, setOpenId] = useState<string | null>(memos[0]?.id ?? null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const shown = memos.filter((m) => matchesFilter(save, m, filter));
  const selected = memos.find((m) => m.id === openId) ?? null;
  const sheet = sheetId ? memos.find((m) => m.id === sheetId) ?? null : null;
  const stacked = vp.isCompact || vp.width < 900;
  const counts: Record<MailFilter, number> = {
    all: memos.length,
    unread,
    read: memos.filter((m) => m.read).length,
    action: memos.filter((m) => letterNeedsAction(save, m)).length,
  };

  useEffect(() => {
    if (selected && !selected.read) save.readMail(selected.id);
  }, [selected?.id]);

  useEffect(() => {
    if (openId && !memos.some((m) => m.id === openId)) {
      setOpenId(memos[0]?.id ?? null);
    }
  }, [memos, openId]);

  useEffect(() => {
    if (sheetId && !memos.some((m) => m.id === sheetId)) setSheetId(null);
  }, [memos, sheetId]);

  useEffect(() => {
    if (!sheet) return;
    if (!letterNeedsAction(save, sheet)) setSheetId(null);
  }, [sheet, save.mediaCredits, save.combatBouts, save.pitches, save.deskPitches]);

  function pick(m: Memo) {
    setOpenId(m.id);
    if (!m.read) save.readMail(m.id);
    if (stacked && letterNeedsAction(save, m)) setSheetId(m.id);
    else setSheetId(null);
  }

  function choose(next: MailFilter) {
    setFilter(next);
    setSheetId(null);
    setOpenId((id) => {
      const row = memos.find((m) => m.id === id);
      return row && matchesFilter(save, row, next) ? id : null;
    });
  }

  return (
    <div className="mail-layout">
      <header className="sheet-mast">
        <p className="text-xs uppercase tracking-[0.28em] text-subtle">
          Inbox · {unread ? `${unread} unread` : "No unread"}
        </p>
        <h2 className="poster text-4xl leading-none text-fg sm:text-5xl">Mail</h2>
        <div className="paper-lanes mt-3">
          {FILTERS.map((row) => (
            <button
              key={row.id}
              type="button"
              className={filter === row.id ? "div-chip on" : "div-chip"}
              aria-pressed={filter === row.id}
              onClick={() => choose(row.id)}
            >
              {row.label} {counts[row.id]}
            </button>
          ))}
        </div>
      </header>

      <section className="mail-list">
        {shown.length ? (
          <ul>
            {shown.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  className={cn("mail-row", m.id === openId && "on", !m.read && "unread")}
                  onClick={() => pick(m)}
                >
                  <span className="mail-row-meta">
                    <span className="text-xs uppercase tracking-widest text-subtle">{m.from}</span>
                    <span className="text-xs tabular text-subtle">
                      {dateLabel(m.year, m.month, m.day)}
                    </span>
                  </span>
                  <span className="poster block text-lg leading-none text-fg">{m.preview}</span>
                  <span className="mt-1 block text-xs uppercase tracking-widest text-subtle">
                    {letterKind(m)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Panel>
            <Inbox size={22} strokeWidth={1.75} className="text-subtle" />
            <p className="poster mt-2 text-2xl text-fg">Empty</p>
            <p className="mt-1 text-sm text-muted">None.</p>
          </Panel>
        )}
      </section>

      <aside className="mail-read">
        {selected ? <MailLetter memo={selected} /> : (
          <Panel>
            <p className="text-sm text-muted">Nothing selected.</p>
          </Panel>
        )}
      </aside>

      {sheet ? (
        <OfficeOverlay onClose={() => setSheetId(null)}>
          <div className="picker-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex justify-end">
              <Button size="sm" variant="ghost" onClick={() => setSheetId(null)}>
                Close
              </Button>
            </div>
            <MailLetter memo={sheet} />
          </div>
        </OfficeOverlay>
      ) : null}
    </div>
  );
}

function MailLetter({ memo }: { memo: Memo }) {
  const save = useGameStore();
  const wrestler = memo.wrestlerId ? save.wrestlers[memo.wrestlerId] : null;
  const promo = memo.promoId ? save.promotions[memo.promoId] : null;
  const pitch = memo.pitchId
    ? openPitchesOf(save).find((p) => p.id === memo.pitchId)
    : wrestler
      ? openPitchesOf(save).find((p) => p.wrestlerId === wrestler.id)
      : undefined;
  const deskPitch = memo.pitchId ? openDeskPitches(save).find((p) => p.id === memo.pitchId) : undefined;
  const raid = wrestler ? raidsOn(save, wrestler.id)[0] : undefined;
  const picture = memo.projectId
    ? (save.mediaCredits ?? []).find(
        (c) =>
          c.projectId === memo.projectId &&
          (!memo.wrestlerId || c.wrestlerId === memo.wrestlerId) &&
          c.status === "offer",
      )
    : undefined;
  const fight = memo.boutId
    ? (save.combatBouts ?? []).find((b) => b.id === memo.boutId && b.status === "offer")
    : undefined;
  const project = memo.projectId ? save.mediaProjects?.[memo.projectId] : undefined;
  const studio = project ? save.studios?.[project.studioId] : undefined;

  return (
    <article className={cn("mail-letter blotter", memo.tone === "bad" && "memo-bad", memo.tone === "good" && "memo-good")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-subtle">
            {memo.from} · {letterKind(memo)}
          </p>
          <h3 className="poster mt-1 text-2xl leading-none text-fg">{memo.title}</h3>
          <p className="mt-1 text-xs text-muted">{dateLabel(memo.year, memo.month, memo.day)}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => save.deleteMail(memo.id)} aria-label="Delete this mail">
          <Trash2 size={16} strokeWidth={2} />
          Delete
        </Button>
      </div>
      {project ? (
        <div className="mt-3 flex gap-3">
          <MediaPoster project={project} studio={studio} quiet className="media-poster-thumb" />
          <div className="min-w-0">
            <p className="poster text-xl leading-none text-fg">{project.title}</p>
            <p className="mt-1 text-sm text-muted">{project.logline}</p>
          </div>
        </div>
      ) : null}
      {wrestler || promo ? (
        <div className="mt-3 flex items-center gap-3">
          {wrestler ? <WorkerPortrait wrestler={wrestler} size={56} /> : null}
          {promo ? <CompanyLogo promoId={promo.id} name={promo.shortName} size={44} /> : null}
        </div>
      ) : null}
      <p className="poster mt-3 text-xl leading-snug text-fg">{memo.preview}</p>
      {memo.projectId && picture ? (
        <dl className="mt-3 space-y-1 text-sm text-muted">
          <div>Role: {ROLE_LABEL[picture.role]}</div>
          <div>Billed as {picture.billed}</div>
          <div>
            Worker: <Money n={picture.fee} />
          </div>
          <div>
            Office: <Money n={picture.stipend} />
          </div>
          {picture.offerDaysLeft > 0 ? <div>{picture.offerDaysLeft} days left</div> : null}
        </dl>
      ) : memo.boutId && fight ? (
        <dl className="mt-3 space-y-1 text-sm text-muted">
          <div>{fight.eventName}</div>
          <div>
            {SPORT_LABEL[fight.sport]} · {WEIGHT_LABEL[fight.weight]} · vs {fight.opponentName}
          </div>
          <div>Camp: {fight.campDaysLeft} days</div>
          <div>
            Purse: <Money n={fight.purse} />
          </div>
          <div>
            Office: <Money n={fight.stipend} />
          </div>
          {fight.offerDaysLeft > 0 ? <div>{fight.offerDaysLeft} days left</div> : null}
        </dl>
      ) : (
        <p className="mt-3 text-sm text-muted">{memo.body}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {memo.projectId ? (
          picture ? (
            <>
              <Button size="sm" className="poster tracking-widest" onClick={() => save.approveMedia(picture.id)}>
                Sign off
              </Button>
              <Button size="sm" variant="ghost" onClick={() => save.declineMedia(picture.id)}>
                Pass
              </Button>
              <Button size="sm" variant="outline" onClick={() => save.setHqView("hollywood")}>
                Hollywood
              </Button>
            </>
          ) : (
            <>
              <p className="w-full text-sm text-muted">Closed.</p>
              <Button size="sm" variant="outline" onClick={() => save.setHqView("hollywood")}>
                Hollywood
              </Button>
            </>
          )
        ) : memo.boutId ? (
          fight ? (
            <>
              <Button size="sm" className="poster tracking-widest" onClick={() => save.approveFight(fight.id)}>
                Sign off
              </Button>
              <Button size="sm" variant="ghost" onClick={() => save.declineFight(fight.id)}>
                Pass
              </Button>
              <Button size="sm" variant="outline" onClick={() => save.setHqView("combat")}>
                The other ring
              </Button>
            </>
          ) : (
            <>
              <p className="w-full text-sm text-muted">Closed.</p>
              <Button size="sm" variant="outline" onClick={() => save.setHqView("combat")}>
                The other ring
              </Button>
            </>
          )
        ) : memo.kind === "offer" && wrestler ? (
          <Button
            size="sm"
            className="poster tracking-widest"
            onClick={() => {
              save.openTalks(wrestler.id);
              save.setScreen("roster");
            }}
          >
            Offer contract
          </Button>
        ) : null}
        {memo.kind === "request" && pitch ? (
          <>
            <Button size="sm" className="poster tracking-widest" onClick={() => save.acceptPitch(pitch.id)}>
              Take it
            </Button>
            <Button size="sm" variant="ghost" onClick={() => save.passPitch(pitch.id)}>
              Pass
            </Button>
            <span className="self-center text-xs uppercase tracking-widest text-subtle">{PITCH_LABEL[pitch.kind]}</span>
          </>
        ) : null}
        {memo.kind === "request" && deskPitch ? (
          <>
            <Button
              size="sm"
              className="poster tracking-widest"
              onClick={() => {
                save.takeDeskPitch(deskPitch.id);
                save.openRoster("feuds");
              }}
            >
              Take it
            </Button>
            <Button size="sm" variant="ghost" onClick={() => save.passDeskPitch(deskPitch.id)}>
              Pass
            </Button>
            <span className="self-center text-xs uppercase tracking-widest text-subtle">
              {deskPitch.kind === "storyline" ? (deskPitch.minor ? "Undercard" : "Storyline") : "Direction"}
            </span>
          </>
        ) : null}
        {raid && memo.kind !== "offer" ? (
          <p className="text-sm text-warn">{raid.daysLeft} days left on the rival offer.</p>
        ) : null}
      </div>
    </article>
  );
}
