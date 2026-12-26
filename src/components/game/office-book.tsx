import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { Field, KindPill, Money, NumberField, PopStars, RatingNum } from "@/components/game/office-bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { ChampionshipBelt, isTagBelt } from "@/components/game/championship-belt";
import {
  cardPreview,
  companyOf,
  dateLabel,
  overall,
  todaysShows,
} from "@/lib/game/booking";
import { bookableRoster, isMixedSegment, openTalksFor, workerHome } from "@/lib/game/affiliations";
import { titlesForShow, titleAwayLabel } from "@/lib/game/title-travel";
import { celebAvailable, isCelebrity, scheduleNote } from "@/lib/game/celebrities";
import { holidayOn } from "@/lib/game/calendar-us";
import { INTENT_LABEL } from "@/lib/game/booking-data";
import {
  DIVISION_LABEL,
  defaultStip,
  eligibleForDivision,
  slotCount,
} from "@/lib/game/contracts";
import { AIM_META, PLAN_META } from "@/lib/game/match-aims";
import { feudForSegment, feudTemp, TEMP_LABEL } from "@/lib/game/feuds";
import { sideLabel, teamOfPair } from "@/lib/game/teams";
import { canBookAngle, canBookMatch, injuryLine } from "@/lib/game/injuries";
import { BEAT_LABEL } from "@/lib/game/creative-desk";
import { MATCH_SPOTS, SPOT_META } from "@/lib/game/match-spots";
import { ANGLE_AIM_META, ANGLE_TYPE_META, angleAimOf } from "@/lib/game/promo";
import { plugOptions } from "@/lib/game/hollywood";
import type { AgentPlan, AngleAim, AngleType, Division, MatchSpotKind, Segment, ShowIntent, Wrestler } from "@/lib/game/types";
import { AGENT_PLANS, ANGLE_AIMS, DIVISIONS, MATCH_AIMS } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";
import { readPop } from "@/lib/game/career";

const ANGLES: AngleType[] = ["promo", "interview", "video", "brawl", "hype", "plug"];

export function BookScreen() {
  const save = useGameStore();
  const show = save.shows.find((sh) => sh.id === save.editingShowId);
  const [pick, setPick] = useState<{ segId: string; slot: number } | null>(null);

  if (!show) {
    return (
      <Panel>
        <h2 className="poster text-3xl">No card open</h2>
        <p className="mt-2 text-sm text-muted">Pick a date on the calendar.</p>
        <Button className="mt-4" onClick={() => save.setScreen("calendar")}>
          Calendar
        </Button>
      </Panel>
    );
  }

  const promo = companyOf(save);
  const city = show.abroad?.trim() || null;
  const popHere = (w: Wrestler) => readPop(w, city);
  const roster = bookableRoster(save, show).sort((a, b) => popHere(b) - popHere(a));
  const preview = cardPreview(save, show);
  const venue = save.venues[show.venueId];
  const today = todaysShows(save).some((sh) => sh.id === show.id);
  const used = new Set(show.segments.flatMap((seg) => seg.workerIds));
  const titles = titlesForShow(save, show);
  const venues = Object.values(save.venues);
  const deal = show.dealId ? save.deals[show.dealId] : null;
  const picking = pick ? show.segments.find((x) => x.id === pick.segId) : null;
  const pickPool =
    picking && picking.kind === "match"
      ? roster.filter((w) => eligibleForDivision(w, picking.division, promo.intergender))
      : roster;
  const partner = show.partnerId ? save.promotions[show.partnerId] : null;
  const talks = openTalksFor(save, show.id);
  const hol = holidayOn(show.year, show.month, show.day);

  const assign = (w: Wrestler) => {
    if (!pick) return;
    const seg = show.segments.find((x) => x.id === pick.segId);
    if (!seg) return;
    if (seg.workerIds.some((id, i) => id === w.id && i !== pick.slot)) return;
    const n = slotCount(seg.division, seg.kind);
    const next = Array.from({ length: n }, (_, i) => (seg.workerIds[i] === w.id ? "" : (seg.workerIds[i] ?? "")));
    next[pick.slot] = w.id;
    const filled = next.filter(Boolean);
    save.patchSegment(seg.id, {
      workerIds: next,
      winnerId: seg.winnerId && next.includes(seg.winnerId) ? seg.winnerId : filled[0] ?? null,
    });
    setPick(null);
  };

  if (pick && picking) {
    const tag = picking.division === "tag" || picking.division === "womens-tag";
    const slotLabel = tag
      ? pick.slot < 2
        ? `Team A ${pick.slot + 1}`
        : `Team B ${pick.slot - 1}`
      : picking.kind === "match"
        ? pick.slot === 0
          ? "Goes in first"
          : "Opponent"
        : "Talent";
    return (
      <WorkerSelect
        title={picking.name}
        slotLabel={slotLabel}
        slot={pick.slot}
        pool={pickPool}
        used={used}
        currentIds={picking.workerIds}
        partnerName={partner?.shortName}
        hostName={promo.shortName}
        joint={Boolean(show.partnerId) || Boolean((save.titleInvites ?? []).some((i) => i.showId === show.id))}
        year={show.year}
        month={show.month}
        day={show.day}
        homeOf={(id) => workerHome(save, id, show)}
        popOf={city ? popHere : undefined}
        popLabel={city ? "Here" : "Pop"}
        divisionLabel={picking.kind === "match" && !promo.intergender ? DIVISION_LABEL[picking.division] : null}
        kind={picking.kind === "angle" ? "angle" : "match"}
        onPick={assign}
        onClose={() => setPick(null)}
      />
    );
  }

  return (
    <div className="book-layout">
      <Panel className="blotter">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <KindPill kind={show.kind} />
            <h2 className="poster mt-2 text-4xl leading-none">{show.name}</h2>
            <p className="mt-1 text-sm text-muted">
              {dateLabel(show.year, show.month, show.day)} · {venue?.name} · {venue?.city}
              {hol ? ` · ${hol.name}` : ""}
            </p>
            {show.abroad ? (
              <p className="text-xs text-muted">
                {show.abroad}. The company draws {readPop(promo, show.abroad)} here. Home is {promo.popularity}.
              </p>
            ) : null}
            {partner ? (
              <p className="text-xs text-belt">
                Joint with {partner.name}. You book your half. Mixed matches get a meeting.
              </p>
            ) : null}
            {deal ? (
              <p className="text-xs text-good">
                On {save.broadcasters[deal.broadcasterId]?.name} · {deal.kind}
              </p>
            ) : show.kind === "tv" ? (
              <p className="text-xs text-warn">No TV deal on this hour. Dark taping.</p>
            ) : show.kind === "house" ? (
              <p className="text-xs text-muted">House show. No cameras.</p>
            ) : (
              <p className="text-xs text-muted">Ticketed event. Announce it if you want a crowd.</p>
            )}
            <p className="text-xs text-subtle">
              {promo.intergender ? "Mixed matches are legal here." : "Men's and women's stay split."}
            </p>
            {(save.titleInvites ?? [])
              .filter((i) => i.showId === show.id)
              .map((inv) => {
                const belt = save.titles[inv.titleId];
                const champ = inv.championId ? save.wrestlers[inv.championId] : null;
                return (
                  <p key={inv.id} className="text-xs text-belt">
                    {belt ? titleAwayLabel(save, belt, show.promotionId) : "A developmental title"} is booked for this show
                    {champ ? ` · ${champ.ringName} is coming as a guest` : ""}. The champion has to wrestle or it doesn't count.
                  </p>
                );
              })}
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest text-subtle">Projected</p>
            <p className="poster text-4xl leading-none">
              <RatingNum n={preview.rating} />
            </p>
            <p className="text-xs text-muted">
              {preview.minutes}/{preview.target} min · {preview.attendance} in
            </p>
            <p className="text-xs text-muted">
              Cost <Money n={preview.costs} />
            </p>
          </div>
        </div>
        {preview.towns ? <p className="mt-3 text-sm text-muted">{preview.towns}</p> : null}
        {preview.fitLines.length ? (
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {preview.fitLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
        {preview.memory ? <p className="mt-2 text-sm text-muted">{preview.memory}</p> : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Field label="Venue">
            <select
              className="field"
              value={show.venueId}
              onChange={(e) => save.patchShow({ venueId: e.target.value })}
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.capacity})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Ticket">
            <NumberField
              value={show.ticketPrice}
              min={5}
              max={200}
              onCommit={(n) => save.patchShow({ ticketPrice: n })}
            />
          </Field>
          <Field label="Intent">
            <select
              className="field"
              value={show.intent}
              onChange={(e) => save.patchShow({ intent: e.target.value as ShowIntent })}
            >
              {(Object.keys(INTENT_LABEL) as ShowIntent[]).map((k) => (
                <option key={k} value={k}>
                  {INTENT_LABEL[k]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <label className="mt-3 flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={show.announced}
            onChange={(e) => save.patchShow({ announced: e.target.checked })}
          />
          Announce the card (ticket sales go up)
        </label>
      </Panel>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => save.addSegment("match")}>
          <Plus size={14} /> Match
        </Button>
        <Button size="sm" variant="outline" onClick={() => save.addSegment("angle")}>
          <Plus size={14} /> Angle
        </Button>
        <Button size="sm" variant="ghost" onClick={() => save.quickBook()}>
          Quick book
        </Button>
        {show.pencil ? <p className="w-full text-sm text-muted">{show.pencil}</p> : null}
        {today ? (
          <Button size="sm" variant="accent" className="poster tracking-widest" onClick={() => save.runTonight()}>
            Run tonight
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => save.setScreen("office")}>
            Desk
          </Button>
        )}
      </div>

      {talks.length ? (
        <Panel className="blotter">
          <p className="text-xs uppercase tracking-widest text-subtle">Joint creative</p>
          <h3 className="poster text-2xl">Waiting on the other office</h3>
          <p className="mt-1 text-sm text-muted">
            Mixed matches don't go until both offices sign the finish. Ringing the bell without a meeting sends you back here.
          </p>
          <ul className="mt-3 space-y-4">
            {talks.map((t) => {
              const seg = show.segments.find((x) => x.id === t.segmentId);
              return (
                <li key={t.id}>
                  <p className="poster text-lg">{seg?.name ?? "Mixed match"}</p>
                  <p className="mt-1 text-sm text-muted">{t.guestLine}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="accent" onClick={() => save.resolveTalk(t.id, "put-them-over")}>
                      Put them over
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => save.resolveTalk(t.id, "insist")}>
                      Insist
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => save.resolveTalk(t.id, "split")}>
                      Split — they stay strong
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => save.resolveTalk(t.id, "walk")}>
                      Walk
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      <ol className="space-y-3">
        {show.segments.length === 0 ? (
          <li>
            <Panel>
              <p className="text-sm text-muted">
                Empty card. Quick-book a solid lineup, or write it match by match. Main event goes last.
              </p>
            </Panel>
          </li>
        ) : (
          show.segments.map((seg, i) => (
            <SegmentCard
              key={seg.id}
              index={i}
              seg={seg}
              roster={roster}
              titles={titles}
              last={i === show.segments.length - 1}
              onPick={(slot) => setPick({ segId: seg.id, slot })}
            />
          ))
        )}
      </ol>
    </div>
  );
}

function WorkerSelect({
  title,
  slotLabel,
  slot,
  pool,
  used,
  currentIds,
  partnerName,
  hostName,
  joint,
  year,
  month,
  day,
  homeOf,
  popOf,
  popLabel = "Pop",
  divisionLabel,
  kind,
  onPick,
  onClose,
}: {
  title: string;
  slotLabel: string;
  slot: number;
  pool: Wrestler[];
  used: Set<string>;
  currentIds: string[];
  partnerName?: string;
  hostName: string;
  joint: boolean;
  year: number;
  month: number;
  day: number;
  homeOf: (id: string) => "host" | "guest" | "other" | null;
  popOf?: (w: Wrestler) => number;
  popLabel?: string;
  divisionLabel: string | null;
  kind: "match" | "angle";
  onPick: (w: Wrestler) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const rows = pool.filter((w) => {
    if (!query) return true;
    return (
      w.ringName.toLowerCase().includes(query) ||
      w.gimmick.toLowerCase().includes(query) ||
      w.alignment.toLowerCase().includes(query)
    );
  });
  const blockedOf = (w: Wrestler) => {
    const inThis = currentIds.some((id, i) => id === w.id && i !== slot);
    const busy = used.has(w.id) && !currentIds.includes(w.id);
    const hurt = kind === "angle" ? !canBookAngle(w) : !canBookMatch(w);
    const blocked = isCelebrity(w) && !celebAvailable(w, year, month, day);
    return { busy, inThis, hurt, blocked, locked: busy || inThis || hurt || blocked };
  };
  const firstOpen = rows.find((w) => !blockedOf(w).locked);
  const [hoverId, setHoverId] = useState<string | null>(firstOpen?.id ?? rows[0]?.id ?? null);
  const selected = rows.find((w) => w.id === hoverId) ?? firstOpen ?? rows[0] ?? null;

  return (
    <div className="tew-desk tew-picker">
      <div className="tew-picker-head">
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-widest text-subtle">{slotLabel}</p>
          <h3 className="poster truncate text-2xl leading-none">{title}</h3>
          {divisionLabel ? <p className="text-xs text-muted">{divisionLabel} only.</p> : null}
        </div>
        <input
          className="tew-search max-w-72"
          value={q}
          placeholder="Search"
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
      </div>
      <div className="tew-picker-body">
        <div className="tew-picker-hero">
          {selected ? (
            <>
              <div className="tew-hero-pic">
                <WorkerPortrait wrestler={selected} size={220} />
              </div>
              <div className="min-w-0">
                <p className="poster text-3xl leading-none">{selected.ringName}</p>
                {selected.background ? (
                  <p className="mt-1 text-xs uppercase tracking-widest text-subtle">{selected.background}</p>
                ) : null}
                <p className="mt-1 text-sm text-muted">{selected.gimmick}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                  <PopStars n={(popOf ?? ((w) => w.popularity))(selected)} />
                  <span>
                    {popLabel} {(popOf ?? ((w) => w.popularity))(selected)}
                    {popOf && popOf(selected) !== selected.popularity ? ` · Home ${selected.popularity}` : ""}
                  </span>
                  <span className="tabular">Ovr {Math.round(overall(selected))}</span>
                </div>
                {(() => {
                  const b = blockedOf(selected);
                  if (b.hurt) return <p className="mt-1 text-xs text-danger">{injuryLine(selected) || "Out"}</p>;
                  if (b.inThis) return <p className="mt-1 text-xs text-warn">Already in this match.</p>;
                  if (b.busy) return <p className="mt-1 text-xs text-warn">Already booked</p>;
                  if (b.blocked) return <p className="mt-1 text-xs text-warn">{scheduleNote(selected)}</p>;
                  return null;
                })()}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">Nobody matches.</p>
          )}
        </div>
        <div className="tew-table-wrap">
          <table className="tew-table">
            <thead>
              <tr>
                <th aria-label="Portrait" />
                <th>Name</th>
                <th>{popLabel}</th>
                <th>Ovr</th>
                <th>Gimmick</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => {
                const b = blockedOf(w);
                const side = homeOf(w.id);
                return (
                  <tr
                    key={w.id}
                    className={w.id === selected?.id ? "on" : b.locked ? "is-busy" : undefined}
                    onClick={() => setHoverId(w.id)}
                    onDoubleClick={() => {
                      if (!b.locked) onPick(w);
                    }}
                  >
                    <td>
                      <WorkerPortrait wrestler={w} size={36} />
                    </td>
                    <td>
                      <span className="poster text-base leading-none">{w.ringName}</span>
                      {joint && side === "guest" ? (
                        <span className="ml-1 text-xs text-belt">{partnerName ?? "guest"}</span>
                      ) : joint && side === "host" ? (
                        <span className="ml-1 text-xs text-subtle">{hostName}</span>
                      ) : side === "guest" ? (
                        <span className="ml-1 text-xs text-belt">guest</span>
                      ) : null}
                    </td>
                    <td className="tew-num">{(popOf ?? ((x) => x.popularity))(w)}</td>
                    <td className="tew-num">{Math.round(overall(w))}</td>
                    <td className="truncate text-muted">
                      {b.inThis ? "Already in this match" : b.busy ? "Already booked" : b.hurt ? injuryLine(w) || "Out" : w.gimmick}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="tew-foot">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!selected || blockedOf(selected).locked}
          onClick={() => selected && onPick(selected)}
        >
          Select
        </Button>
      </div>
    </div>
  );
}

function SegmentCard({
  index,
  seg,
  roster,
  titles,
  last,
  onPick,
}: {
  index: number;
  seg: Segment;
  roster: Wrestler[];
  titles: { id: string; name: string; holderId: string | null; division: Division }[];
  last: boolean;
  onPick: (slot: number) => void;
}) {
  const patchSegment = useGameStore((s) => s.patchSegment);
  const removeSegment = useGameStore((s) => s.removeSegment);
  const moveSegment = useGameStore((s) => s.moveSegment);
  const applyDirection = useGameStore((s) => s.applyDirection);
  const feuds = useGameStore((s) => s.feuds);
  const companyId = useGameStore((s) => s.companyId);
  const save = useGameStore();
  const editingShowId = useGameStore((s) => s.editingShowId);
  const shows = useGameStore((s) => s.shows);
  const show = shows.find((sh) => sh.id === editingShowId);
  const mixed = show ? isMixedSegment(useGameStore.getState(), show, seg) : false;
  const slots = slotCount(seg.division, seg.kind);
  const people = useMemo(
    () => seg.workerIds.map((id) => roster.find((w) => w.id === id)).filter(Boolean) as Wrestler[],
    [seg.workerIds, roster],
  );
  const divisionTitles = titles.filter((t) => t.division === seg.division);
  const bookedTitle = seg.titleId ? save.titles[seg.titleId] : null;
  const tag = seg.division === "tag" || seg.division === "womens-tag";
  const feud = feudForSegment(feuds, companyId, seg.workerIds);
  const temp = feud ? feudTemp(feud.heat) : null;
  const stips = tag
    ? ["Tag", "Tornado Tag", "No DQ Tag"]
    : seg.division === "womens"
      ? ["Women's", "No DQ", "Last Woman Standing", "Street Fight"]
      : ["Singles", "No DQ", "Last Man Standing", "Street Fight", "2-out-of-3"];

  return (
    <li>
      <article className={cn("seg-card", last && "seg-main")}>
        <header className="flex items-center gap-2">
          <span className="poster text-muted">{last ? "MAIN" : String(index + 1).padStart(2, "0")}</span>
          <span className="min-w-0 flex-1 truncate poster text-xl">{seg.name}</span>
          {mixed ? (
            <span className="contract-pill">Joint creative</span>
          ) : null}
          {feud && temp ? (
            <span className={cn("contract-pill", `feud-${temp}`)}>
              {TEMP_LABEL[temp]} · {feud.name}
            </span>
          ) : last && seg.kind === "match" ? (
            <span className="text-xs text-subtle">No program</span>
          ) : null}
          <button type="button" className="icon-btn" onClick={() => moveSegment(seg.id, -1)} aria-label="Move up">
            <ChevronUp size={16} />
          </button>
          <button type="button" className="icon-btn" onClick={() => moveSegment(seg.id, 1)} aria-label="Move down">
            <ChevronDown size={16} />
          </button>
          <button type="button" className="icon-btn" onClick={() => removeSegment(seg.id)} aria-label="Remove">
            <X size={16} />
          </button>
        </header>

        {seg.kind === "match" ? (
          <div className="mt-3 flex flex-wrap gap-1">
            {DIVISIONS.map((d) => (
              <button
                key={d}
                type="button"
                className={seg.division === d ? "div-chip on" : "div-chip"}
                onClick={() =>
                  patchSegment(seg.id, {
                    division: d,
                    stipulation: defaultStip(d),
                    titleId: null,
                  })
                }
              >
                {DIVISION_LABEL[d]}
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {Array.from({ length: slots }, (_, slot) => {
            const w = people[slot] ?? roster.find((x) => x.id === seg.workerIds[slot]);
            const label = tag
              ? slot < 2
                ? `Team A ${slot + 1}`
                : `Team B ${slot - 1}`
              : seg.kind === "match"
                ? slot === 0
                  ? "Face / heel"
                  : "Opponent"
                : slot === 0
                  ? "Talker"
                  : "Other";
            return (
              <button key={slot} type="button" className="worker-slot" onClick={() => onPick(slot)}>
                {w ? (
                  <>
                    <WorkerPortrait wrestler={w} size={52} />
                    <span>{w.ringName}</span>
                  </>
                ) : (
                  <span className="text-muted">{label}</span>
                )}
              </button>
            );
          })}
        </div>
        {tag ? (
          <p className="mt-2 text-xs text-subtle">
            {sideLabel(save, people[0], people[1])} vs {sideLabel(save, people[2], people[3])}
            {teamOfPair(save, people[0]?.id, people[1]?.id)?.specialist || teamOfPair(save, people[2]?.id, people[3]?.id)?.specialist
              ? " · Specialist on the card"
              : ""}
          </p>
        ) : null}

        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <Field label="Minutes">
            <NumberField
              value={seg.minutes}
              min={3}
              max={40}
              onCommit={(n) => patchSegment(seg.id, { minutes: n })}
            />
          </Field>
          {seg.kind === "match" ? (
            <>
              <Field label="Goes over">
                <select
                  className="field"
                  value={seg.winnerId ?? ""}
                  onChange={(e) => patchSegment(seg.id, { winnerId: e.target.value || null })}
                >
                  <option value="">No finish</option>
                  {seg.workerIds.filter(Boolean).map((id) => (
                    <option key={id} value={id}>
                      {roster.find((w) => w.id === id)?.ringName ?? id}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Title">
                <div className="title-field">
                  {bookedTitle ? (
                    <ChampionshipBelt
                      promoId={bookedTitle.promotionId}
                      name={bookedTitle.name}
                      size="sm"
                      pair={isTagBelt(bookedTitle.division)}
                    />
                  ) : null}
                  <select
                    className="field"
                    value={seg.titleId ?? ""}
                    onChange={(e) => patchSegment(seg.id, { titleId: e.target.value || null })}
                  >
                    <option value="">None</option>
                    {divisionTitles.map((t) => {
                      const full = save.titles[t.id];
                      return (
                        <option key={t.id} value={t.id}>
                          {full && show ? titleAwayLabel(save, full, show.promotionId) : t.name}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </Field>
              <Field label="Stip">
                <select
                  className="field"
                  value={seg.stipulation}
                  onChange={(e) => patchSegment(seg.id, { stipulation: e.target.value })}
                >
                  {stips.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          ) : (
            <>
              <Field label="Format">
                <select
                  className="field"
                  value={seg.angleType ?? "promo"}
                  onChange={(e) => {
                    const angleType = e.target.value as AngleType;
                    const plugs = plugOptions(save, seg.workerIds);
                    patchSegment(seg.id, {
                      angleType,
                      plugId: angleType === "plug" ? (seg.plugId ?? plugs[0]?.id) : undefined,
                    });
                  }}
                >
                  {ANGLES.map((a) => (
                    <option key={a} value={a}>
                      {ANGLE_TYPE_META[a].label}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}
        </div>
        {seg.kind === "match" && seg.titleId ? (() => {
          const belt = save.titles[seg.titleId];
          if (!belt?.holderId) return null;
          if (seg.workerIds.includes(belt.holderId)) return null;
          const champ = save.wrestlers[belt.holderId];
          const away = show && belt.promotionId !== show.promotionId;
          return (
            <p className="mt-2 text-xs text-warn">
              {champ?.ringName ?? "The champion"} is the champion. Put them in the match or the title doesn't change hands.
              {away ? " They aren't on this roster. Send the title from Titles first." : ""}
            </p>
          );
        })() : null}
        {seg.kind === "match" ? (
          <div className="mt-3 space-y-2">
            {feud?.direction ? (
              <div className="pitch-card">
                <p className="text-xs uppercase tracking-widest text-subtle">
                  Producer note · {BEAT_LABEL[feud.direction.beat]}
                </p>
                <p className="mt-1 text-sm text-muted">{feud.direction.note}</p>
                {feud.direction.spots?.length ? (
                  <p className="mt-1 text-xs text-subtle">
                    Spots · {feud.direction.spots.map((k) => SPOT_META[k].label).join(" · ")}
                  </p>
                ) : null}
                <Button size="sm" className="mt-2" onClick={() => applyDirection(seg.id)}>
                  Use the note
                </Button>
              </div>
            ) : null}
            <Field label="Match aim">
              <select
                className="field"
                value={seg.matchAim ?? "regular"}
                onChange={(e) => patchSegment(seg.id, { matchAim: e.target.value as (typeof MATCH_AIMS)[number] })}
              >
                {MATCH_AIMS.map((a) => (
                  <option key={a} value={a}>
                    {AIM_META[a].desk} · {AIM_META[a].label}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-xs text-muted">{AIM_META[seg.matchAim ?? "regular"].blurb}</p>
            <p className="text-xs uppercase tracking-widest text-subtle">Road agent notes</p>
            <div className="flex flex-wrap gap-2">
              {AGENT_PLANS.map((p) => {
                const on = (seg.agentPlan ?? []).includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    className={on ? "div-chip on" : "div-chip"}
                    onClick={() => {
                      let next: AgentPlan[] = on
                        ? (seg.agentPlan ?? []).filter((x) => x !== p)
                        : [...(seg.agentPlan ?? []), p];
                      if (p === "call-in-ring") next = next.filter((x) => x !== "scripted");
                      if (p === "scripted") next = next.filter((x) => x !== "call-in-ring");
                      patchSegment(seg.id, { agentPlan: next });
                    }}
                  >
                    {PLAN_META[p].label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs uppercase tracking-widest text-subtle">Spots</p>
            <div className="flex flex-wrap gap-2">
              {MATCH_SPOTS.map((k) => {
                const on = (seg.spots ?? []).includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    className={on ? "div-chip on" : "div-chip"}
                    onClick={() => {
                      const next: MatchSpotKind[] = on
                        ? (seg.spots ?? []).filter((x) => x !== k)
                        : [...(seg.spots ?? []), k];
                      patchSegment(seg.id, { spots: next });
                    }}
                  >
                    {SPOT_META[k].label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {feud?.direction ? (
              <div className="pitch-card">
                <p className="text-xs uppercase tracking-widest text-subtle">
                  Producer note · {BEAT_LABEL[feud.direction.beat]}
                </p>
                <p className="mt-1 text-sm text-muted">{feud.direction.note}</p>
                <Button size="sm" className="mt-2" onClick={() => applyDirection(seg.id)}>
                  Use the note
                </Button>
              </div>
            ) : null}
            <p className="text-xs text-muted">{ANGLE_TYPE_META[seg.angleType ?? "promo"].blurb}</p>
            {seg.angleType === "plug" ? (
              <Field label="Picture">
                <select
                  className="field"
                  value={seg.plugId ?? ""}
                  onChange={(e) => patchSegment(seg.id, { plugId: e.target.value || undefined })}
                >
                  <option value="">Pick a picture</option>
                  {plugOptions(save, seg.workerIds).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}
            <Field label="Purpose">
              <select
                className="field"
                value={angleAimOf(seg)}
                onChange={(e) => patchSegment(seg.id, { angleAim: e.target.value as AngleAim })}
              >
                {ANGLE_AIMS.map((a) => (
                  <option key={a} value={a}>
                    {ANGLE_AIM_META[a].desk} · {ANGLE_AIM_META[a].label}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-xs text-muted">{ANGLE_AIM_META[angleAimOf(seg)].blurb}</p>
          </div>
        )}
      </article>
    </li>
  );
}
