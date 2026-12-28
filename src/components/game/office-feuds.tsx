import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, StatBar } from "@/components/game/bits";
import { Field } from "@/components/game/office-bits";
import { OfficeOverlay } from "@/components/game/office-overlay";
import { WorkerPortrait } from "@/components/game/portrait";
import { companyOf, overall, rosterOf } from "@/lib/game/booking";
import {
  ORIGIN_LABEL,
  SHAPE_BLURB,
  SHAPE_LABEL,
  TEMP_LABEL,
  autoName,
  feudBlurb,
  feudCap,
  feudTemp,
  nameSides,
  openFeudsOf,
  requirementLine,
  sideNeed,
} from "@/lib/game/feuds";
import {
  BEAT_LABEL,
  assistantBookerOf,
  bookerCandidates,
  coBookerAllowed,
  deskPeople,
  deskRecordLine,
  deskScoreOf,
  headBookerOf,
  isPlayerStaff,
  openDeskPitches,
  producerCandidates,
} from "@/lib/game/creative-desk";
import { ROLE_META } from "@/lib/game/staff";
import { SPOT_META } from "@/lib/game/match-spots";
import { FEUD_SHAPES } from "@/lib/game/types";
import type { Feud, FeudDraft, FeudShape, Staffer, Wrestler } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";
import { StoryDesk } from "@/components/game/story-desk";

export function FeudsBoard() {
  const save = useGameStore();
  const [drafting, setDrafting] = useState(false);
  const promo = companyOf(save);
  const roster = rosterOf(save).sort((a, b) => b.popularity - a.popularity);
  const open = openFeudsOf(save).sort((a, b) => b.heat - a.heat);
  const closed = (save.feuds ?? []).filter((f) => f.ended && f.promotionId === promo.id).slice(0, 4);
  const cap = feudCap(promo.size);
  const pitches = openDeskPitches(save);
  const team = deskPeople(save);
  const allowCo = coBookerAllowed(save);
  const assistant = assistantBookerOf(save);
  const head = headBookerOf(save);

  return (
    <div className="space-y-4">
      <Panel className="blotter">
        <p className="text-xs uppercase tracking-widest text-subtle">Programs</p>
        <h3 className="poster text-2xl">Live feuds</h3>
        <p className="mt-1 text-sm text-muted">{requirementLine(save)}</p>
        <p className="mt-1 text-xs text-subtle">
          Hot programs draw. Cold ones go stale.
        </p>
        {open.length >= cap ? (
          <p className="mt-3 text-xs text-warn">You're at the limit ({cap}). End one before you start another.</p>
        ) : (
          <Button size="sm" className="mt-3" onClick={() => setDrafting(true)}>
            Add storyline
          </Button>
        )}
      </Panel>

      <StoryDesk ask={false} />

      <CreativeDesk
        team={team}
        head={head}
        assistant={assistant}
        allowCo={allowCo}
        ownerName={promo.ownerName}
      />

      {pitches.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">On the desk</p>
          <h3 className="poster text-2xl">
            {pitches.length} pitch{pitches.length === 1 ? "" : "es"}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {save.role === "owner"
              ? "Your booker and writers bring programs. Take it and they run it."
              : "Creative can pitch. You can say no."}
          </p>
          <ul className="mt-3 space-y-3">
            {pitches.map((p) => {
              const who = save.staff[p.staffId];
              return (
                <li key={p.id} className="pitch-card">
                  <p className="text-xs uppercase tracking-widest text-subtle">
                    {p.kind === "storyline" ? (p.minor ? "Undercard" : "Storyline") : "This week's note"}
                    {who ? ` · ${who.name}` : ""}
                  </p>
                  <p className="poster text-xl leading-none">{p.title}</p>
                  <p className="mt-1 text-sm text-muted">{p.body}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => save.takeDeskPitch(p.id)}>
                      Take it
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => save.passDeskPitch(p.id)}>
                      Pass
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      {open.length ? (
        <ul className="space-y-2">
          {open.map((f) => (
            <FeudCard key={f.id} feud={f} />
          ))}
        </ul>
      ) : (
        <Panel>
          <p className="text-sm text-muted">
            No live programs. Book one, or wait for the crowd to start it.
          </p>
        </Panel>
      )}

      {closed.length ? (
        <Panel>
          <h3 className="poster text-2xl">Closed</h3>
          <ul className="mt-2 space-y-2 text-sm text-muted">
            {closed.map((f) => (
              <li key={f.id}>
                <span className="text-fg">{f.name}</span>
                <span className="text-subtle">
                  {" "}
                  · ended {TEMP_LABEL[feudTemp(f.heat)].toLowerCase()} · {f.endNote}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {drafting ? <StartFeudSheet roster={roster} onClose={() => setDrafting(false)} /> : null}
    </div>
  );
}

function CreativeDesk({
  team,
  head,
  assistant,
  allowCo,
  ownerName,
}: {
  team: Staffer[];
  head?: Staffer;
  assistant?: Staffer;
  allowCo: boolean;
  ownerName: string;
}) {
  const save = useGameStore();
  const bookers = team.filter(
    (p) =>
      p.roles.includes("head-booker") ||
      p.roles.includes("assistant-booker") ||
      p.roles.includes("head-writer") ||
      p.roles.includes("writer") ||
      p.roles.includes("senior-road-agent") ||
      p.roles.includes("road-agent"),
  );
  if (!bookers.length) return null;

  return (
    <Panel>
      <p className="text-xs uppercase tracking-widest text-subtle">Creative</p>
      <h3 className="poster text-2xl">The desk</h3>
      <p className="mt-1 text-sm text-muted">
        {save.role === "owner"
          ? head && !isPlayerStaff(save, head)
            ? `${head.name} books. Assign a program and they take the rating.`
            : "You book it yourself. Put a writer or an assistant on a program if you want a second voice."
          : `${ownerName} writes the goals. You book. ${allowCo && assistant ? `${assistant.name} can take the undercard.` : "No co-booker unless the owner allows it."}`}
      </p>
      <ul className="mt-3 space-y-2">
        {bookers.map((p) => {
          const role =
            ROLE_META[p.roles.find((r) => r === "head-booker" || r === "assistant-booker" || r === "head-writer" || r === "writer" || r === "senior-road-agent" || r === "road-agent") ?? p.roles[0]!]?.label ??
            p.roles[0];
          return (
            <li key={p.id} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="poster text-lg leading-none">
                  {p.name}
                  {isPlayerStaff(save, p) ? (
                    <span className="ml-2 text-xs uppercase tracking-widest text-belt">you</span>
                  ) : null}
                </p>
                <p className="mt-1 text-xs text-subtle">
                  {role} · {deskRecordLine(p)}
                </p>
              </div>
              <div className="w-24 shrink-0">
                <StatBar label="Desk" value={deskScoreOf(p)} />
              </div>
            </li>
          );
        })}
      </ul>
      {save.role === "owner" && assistant ? (
        <div className="mt-3">
          <button
            type="button"
            className={cn(allowCo ? "kind-choice on" : "kind-choice", "w-full")}
            onClick={() => save.setCoBooker(!allowCo)}
          >
            <span className="poster text-lg leading-none">Co-booker</span>
            <span className="mt-1 block text-xs text-muted">
              {allowCo
                ? `${assistant.name} can pitch and run undercard programs.`
                : `${assistant.name} stays off the board unless you assign them.`}
            </span>
          </button>
        </div>
      ) : null}
    </Panel>
  );
}

function FeudCard({ feud }: { feud: Feud }) {
  const save = useGameStore();
  const [open, setOpen] = useState(false);
  const names = nameSides(feud, save.wrestlers);
  const temp = feudTemp(feud.heat);
  const people = feud.members
    .map((m) => save.wrestlers[m.wrestlerId])
    .filter(Boolean) as Wrestler[];
  const booker = feud.bookerId ? save.staff[feud.bookerId] : null;
  const producer = feud.producerId ? save.staff[feud.producerId] : null;
  const bookers = bookerCandidates(save);
  const producers = producerCandidates(save);

  return (
    <li>
      <article className="worker-card">
        <button type="button" className="worker-row" onClick={() => setOpen(!open)}>
          <span className="flex -space-x-2">
            {people.slice(0, 4).map((w) => (
              <WorkerPortrait key={w.id} wrestler={w} size={40} />
            ))}
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span className="block poster text-xl leading-none">{feud.name}</span>
            <span className="text-xs text-muted">
              {SHAPE_LABEL[feud.shape]} · {names.a} vs {names.b} · {feud.advances} chapters
              {booker ? ` · ${booker.name}` : ""}
              {feud.minor ? " · undercard" : ""}
            </span>
            <span className={cn("contract-pill", `feud-${temp}`)}>
              {TEMP_LABEL[temp]} · heat {feud.heat}
            </span>
          </span>
        </button>
        {open ? (
          <div className="worker-detail">
            <p className="text-sm text-muted">{feudBlurb(feud, save.wrestlers)}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <StatBar label="Heat" value={feud.heat} />
              <StatBar label="Freshness" value={feud.freshness} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <SideCol label="Side A" members={feud.members.filter((m) => m.side === "a")} />
              <SideCol label="Side B" members={feud.members.filter((m) => m.side === "b")} />
            </div>
            <p className="mt-2 text-xs text-subtle">
              {ORIGIN_LABEL[feud.origin]}. Record {feud.winsA}–{feud.winsB}.
              {feud.showsSinceAdvance > 0 ? ` ${feud.showsSinceAdvance} countable shows without a chapter.` : ""}
            </p>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Field label="Booker">
                <select
                  className="field"
                  value={feud.bookerId ?? ""}
                  onChange={(e) => save.assignFeudDesk(feud.id, { bookerId: e.target.value || null })}
                >
                  <option value="">Unassigned</option>
                  {bookers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {isPlayerStaff(save, p) ? " (you)" : ""}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Producer">
                <select
                  className="field"
                  value={feud.producerId ?? ""}
                  onChange={(e) => save.assignFeudDesk(feud.id, { producerId: e.target.value || null })}
                >
                  <option value="">Unassigned</option>
                  {producers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="mt-2">
              <button
                type="button"
                className={cn(feud.minor ? "kind-choice on" : "kind-choice", "w-full")}
                onClick={() => save.assignFeudDesk(feud.id, { minor: !feud.minor })}
              >
                <span className="poster text-lg leading-none">{feud.minor ? "Undercard" : "Main program"}</span>
                <span className="mt-1 block text-xs text-muted">
                  {feud.minor
                    ? "A smaller program. A co-booker can run it."
                    : "Counts as a major. The head booker owns the rating."}
                </span>
              </button>
            </div>

            {feud.direction ? (
              <div className="pitch-card mt-3">
                <p className="text-xs uppercase tracking-widest text-subtle">
                  This week · {BEAT_LABEL[feud.direction.beat]}
                </p>
                <p className="mt-1 text-sm text-muted">{feud.direction.note}</p>
                {feud.direction.spots?.length ? (
                  <p className="mt-1 text-xs text-subtle">
                    Spots · {feud.direction.spots.map((k) => SPOT_META[k].label).join(" · ")}
                  </p>
                ) : null}
                {producer ? (
                  <p className="mt-1 text-xs text-subtle">On {producer.name}'s desk. Use it when you book the match.</p>
                ) : (
                  <p className="mt-1 text-xs text-subtle">Assign a producer and they'll take the note to the ring.</p>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-subtle">No note this week. Book it yourself or wait on creative.</p>
            )}

            <Button size="sm" variant="danger" className="mt-3" onClick={() => save.endFeud(feud.id)}>
              End storyline
            </Button>
          </div>
        ) : null}
      </article>
    </li>
  );
}

function SideCol({
  label,
  members,
}: {
  label: string;
  members: Feud["members"];
}) {
  const wrestlers = useGameStore((s) => s.wrestlers);
  return (
    <div>
      <p className="text-xs uppercase tracking-widest text-subtle">{label}</p>
      <ul className="mt-1 space-y-1">
        {members.map((m) => {
          const w = wrestlers[m.wrestlerId];
          if (!w) return null;
          return (
            <li key={m.wrestlerId} className="flex items-center gap-2 text-sm">
              <WorkerPortrait wrestler={w} size={32} />
              <span>
                {w.ringName}
                <span className="text-xs text-subtle">
                  {" "}
                  · {m.role} · {m.segments} ch
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StartFeudSheet({ roster, onClose }: { roster: Wrestler[]; onClose: () => void }) {
  const save = useGameStore();
  const promo = companyOf(save);
  const titles = Object.values(save.titles).filter((t) => t.promotionId === promo.id);
  const shapes = FEUD_SHAPES.filter((k) => k !== "mixed" || promo.intergender);
  const [shape, setShape] = useState<FeudShape>("singles");
  const [sideA, setSideA] = useState<string[]>([]);
  const [sideB, setSideB] = useState<string[]>([]);
  const [titleId, setTitleId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const need = sideNeed(shape);
  const peopleA = sideA.map((id) => save.wrestlers[id]).filter(Boolean) as Wrestler[];
  const peopleB = sideB.map((id) => save.wrestlers[id]).filter(Boolean) as Wrestler[];
  const preview = peopleA.length && peopleB.length ? autoName(peopleA, peopleB) : "";

  const pool = useMemo(() => {
    if (shape === "womens") return roster.filter((w) => w.gender === "woman");
    return roster;
  }, [roster, shape]);

  const toggle = (id: string, side: "a" | "b") => {
    const other = side === "a" ? sideB : sideA;
    if (other.includes(id)) return;
    const cur = side === "a" ? sideA : sideB;
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(0, need);
    if (side === "a") setSideA(next);
    else setSideB(next);
  };

  const canStart = sideA.length >= 1 && sideB.length >= 1 && (shape !== "tag" && shape !== "trios" ? true : sideA.length >= need && sideB.length >= need);

  const commit = () => {
    const draft: FeudDraft = {
      name: name.trim() || preview,
      shape,
      sideA,
      sideB,
      titleId,
    };
    save.startFeud(draft);
    onClose();
  };

  return (
    <OfficeOverlay onClose={onClose}>
      <div className="picker-sheet talks-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="poster text-2xl leading-none">Add storyline</h3>
            <p className="mt-1 text-xs text-muted">
              Pick two sides. They cannot refuse the booking. The crowd decides if it gets over.
            </p>
          </div>
          <button type="button" className="min-h-11 min-w-11" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {shapes.map((k) => (
            <button
              key={k}
              type="button"
              className={shape === k ? "kind-choice on" : "kind-choice"}
              onClick={() => {
                setShape(k);
                setSideA([]);
                setSideB([]);
              }}
            >
              <span className="poster text-lg leading-none">{SHAPE_LABEL[k]}</span>
              <span className="mt-1 block text-xs text-muted">{SHAPE_BLURB[k]}</span>
            </button>
          ))}
        </div>

        <Field label="Name">
          <input
            className="field"
            value={name}
            placeholder={preview || "Nash vs Vane"}
            maxLength={64}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>

        {titles.length ? (
          <Field label="Belt (optional)">
            <select className="field" value={titleId ?? ""} onChange={(e) => setTitleId(e.target.value || null)}>
              <option value="">No title</option>
              {titles.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <SidePick
            label={`Side A · ${sideA.length}/${need}`}
            pool={pool}
            selected={sideA}
            blocked={sideB}
            onToggle={(id) => toggle(id, "a")}
          />
          <SidePick
            label={`Side B · ${sideB.length}/${need}`}
            pool={pool}
            selected={sideB}
            blocked={sideA}
            onToggle={(id) => toggle(id, "b")}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={!canStart} onClick={commit}>
            Add storyline
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
        {!canStart ? (
          <p className="mt-2 text-xs text-warn">
            Need at least one name on each side{need > 1 ? ` · ${SHAPE_LABEL[shape]} wants ${need} a side` : ""}.
          </p>
        ) : null}
      </div>
    </OfficeOverlay>
  );
}

function SidePick({
  label,
  pool,
  selected,
  blocked,
  onToggle,
}: {
  label: string;
  pool: Wrestler[];
  selected: string[];
  blocked: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-widest text-subtle">{label}</p>
      <ul className="mt-1 max-h-48 space-y-1 overflow-auto">
        {pool.map((w) => {
          const on = selected.includes(w.id);
          const locked = blocked.includes(w.id);
          return (
            <li key={w.id}>
              <button
                type="button"
                className={cn("worker-row", on && "on")}
                disabled={locked}
                onClick={() => onToggle(w.id)}
              >
                <WorkerPortrait wrestler={w} size={32} />
                <span className="min-w-0 flex-1 text-left">
                  <span className="block poster text-base leading-none">{w.ringName}</span>
                  <span className="text-xs text-muted">
                    {w.alignment} · pop {w.popularity} · {Math.round(overall(w))} ovr
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}