import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { KindPill, Money, RatingNum, Slip } from "@/components/game/office-bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { ChampionshipBelt, isTagBelt } from "@/components/game/championship-belt";
import { formatMoney, longDate } from "@/lib/game/booking";
import { STAT_LABELS } from "@/lib/game/data";
import { crewOf, staffWithRole, boothLine } from "@/lib/game/staff";
import { AIM_META, PLAN_META, crowdLabel, aimOf, planOf } from "@/lib/game/match-aims";
import { ANGLE_AIM_META, ANGLE_TYPE_META, angleAimOf } from "@/lib/game/promo";
import { SPOT_META } from "@/lib/game/match-spots";
import { STAT_KEYS } from "@/lib/game/types";
import type { Wrestler } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

export function RunScreen() {
  const report = useGameStore((s) => s.showReport);
  const cursor = useGameStore((s) => s.runCursor);
  const nextSegment = useGameStore((s) => s.nextSegment);
  const prevSegment = useGameStore((s) => s.prevSegment);
  const finishShow = useGameStore((s) => s.finishShow);
  const morningPapers = useGameStore((s) => s.morningPapers);
  const setScreen = useGameStore((s) => s.setScreen);
  const wrestlers = useGameStore((s) => s.wrestlers);
  const staff = useGameStore((s) => s.staff);
  const companyId = useGameStore((s) => s.companyId);
  const shows = useGameStore((s) => s.shows);
  const titles = useGameStore((s) => s.titles);
  const [panel, setPanel] = useState<"story" | "agent">("story");

  if (!report) {
    return (
      <Panel>
        <h2 className="poster text-3xl">No recap</h2>
        <p className="mt-2 text-sm text-muted">Ring the bell from the evening desk.</p>
        <Button className="mt-4" onClick={() => setScreen("office")}>
          Desk
        </Button>
      </Panel>
    );
  }

  const segs = report.segments;
  const wrap = cursor >= segs.length;
  const seg = wrap ? null : segs[cursor];
  const people = (seg ? seg.workerIds.map((id) => wrestlers[id]).filter((w): w is Wrestler => Boolean(w)) : []) as Wrestler[];
  const show = shows.find((sh) => sh.id === report.showId);
  const crew = crewOf({ staff }, show?.promotionId ?? companyId);
  const agentTitle = staffWithRole({ staff }, show?.promotionId ?? companyId, "senior-road-agent")
    ?? staffWithRole({ staff }, show?.promotionId ?? companyId, "road-agent");

  if (wrap) {
    return (
      <div className="space-y-4">
        <Panel className="blotter">
          <KindPill kind={report.kind} />
          <h2 className="poster mt-2 text-4xl leading-none">{report.showName}</h2>
          <p className="mt-1 text-sm text-muted">
            {longDate(report.year, report.month, report.day)} · {report.venueName} ·{" "}
            {report.attendance.toLocaleString()} of {report.capacity.toLocaleString()}
          </p>
          <div className="mt-4 flex flex-wrap items-end gap-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-subtle">Overall</p>
              <p className="poster text-6xl leading-none">
                <RatingNum n={report.rating} />
              </p>
            </div>
            {report.viewers ? (
              <div>
                <p className="text-xs uppercase tracking-widest text-subtle">Viewers</p>
                <p className="poster text-2xl">{(report.viewers / 1000).toFixed(0)}k</p>
              </div>
            ) : null}
            <div>
              <p className="text-xs uppercase tracking-widest text-subtle">Profit</p>
              <p className="poster text-2xl">
                <Money n={report.profit} />
              </p>
            </div>
          </div>
          <ul className="mt-4 space-y-1 text-sm text-muted">
            {report.headlines.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </Panel>

        {report.ownerNote ? (
          <Slip from={report.ownerNote?.split(":")[0] ?? "The office"} title="After the bell" tone={report.profit >= 0 && report.rating >= 55 ? "good" : "bad"}>
            {report.ownerNote?.replace(/^[^:]+:\s*/, "") ?? report.ownerNote}
          </Slip>
        ) : null}

        <Panel>
          <h3 className="poster text-2xl">The card</h3>
          <ol className="mt-3 space-y-3">
            {report.segments.map((row) => (
              <li key={row.segmentId} className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <p className="poster text-lg leading-tight">{row.name}</p>
                  <p className="text-sm text-muted">{row.finish}</p>
                  {row.kind === "match" ? (
                    <p className="text-xs text-subtle">
                      {AIM_META[aimOf(row)].label}
                      {planOf(row).length ? ` · ${planOf(row).map((p) => PLAN_META[p].label).join(" · ")}` : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-subtle">
                      {ANGLE_TYPE_META[row.angleType ?? "promo"].label}
                      {` · ${ANGLE_AIM_META[angleAimOf(row)].label}`}
                    </p>
                  )}
                </div>
                <RatingNum n={row.rating} className="text-2xl" />
              </li>
            ))}
          </ol>
        </Panel>

        <Panel>
          <h3 className="poster text-2xl">The take</h3>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-widest text-subtle">Gate</dt>
              <dd className="poster text-xl">
                <Money n={report.gate} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-widest text-subtle">Merch</dt>
              <dd className="poster text-xl">
                <Money n={report.merch} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-widest text-subtle">TV money</dt>
              <dd className="poster text-xl">
                <Money n={report.tvMoney} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-widest text-subtle">Costs</dt>
              <dd className="poster text-xl">
                <Money n={-report.costs} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-widest text-subtle">Payroll</dt>
              <dd className="poster text-xl">
                <Money n={-report.payroll} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-widest text-subtle">Pop</dt>
              <dd className="poster text-xl">
                {report.popDelta > 0 ? "+" : ""}
                {report.popDelta}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-subtle">
            {formatMoney(report.profit)} on the night.
          </p>
        </Panel>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="poster tracking-widest" onClick={() => morningPapers()}>
            Morning edition
          </Button>
          <Button variant="outline" onClick={() => setScreen("office")}>
            Evening desk
          </Button>
        </div>
      </div>
    );
  }

  if (!seg) return null;

  const left = splitSide(people, seg.division, "left");
  const right = splitSide(people, seg.division, "right");
  const title = seg.titleId ? titles[seg.titleId] : null;

  return (
    <div className="tew-desk tew-result">
      <div className="tew-result-head">
        <div className="min-w-0">
          <KindPill kind={report.kind} />
          <h2 className="poster mt-1 truncate text-2xl leading-none sm:text-3xl">{report.showName}</h2>
          <p className="text-xs text-muted">
            {longDate(report.year, report.month, report.day)} · {report.venueName}
          </p>
        </div>
        <p className="text-xs uppercase tracking-widest text-subtle">
          {cursor + 1} / {segs.length}
        </p>
      </div>

      <div className="tew-result-grid">
        <div className="tew-result-sides">
          <ResultSide people={left} />
          <ResultSide people={right} />
        </div>
        <div className={title ? "tew-result-copy tew-result-title" : "tew-result-copy"}>
          {title ? (
            <div className="title-belt-hero-wrap">
              <ChampionshipBelt
                promoId={title.promotionId}
                name={title.name}
                size="hero"
                pair={isTagBelt(title.division)}
              />
              <p className="title-belt-caption">{title.name}</p>
            </div>
          ) : null}
          <p className="poster text-2xl leading-none text-fg">{seg.name}</p>
          {seg.kind === "match" ? (
            <p className="mt-1 text-xs text-muted">
              {AIM_META[aimOf(seg)].label}
              {planOf(seg).length ? ` · ${planOf(seg).map((p) => PLAN_META[p].label).join(" · ")}` : ""}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              {ANGLE_TYPE_META[seg.angleType ?? "promo"].label}
              {` · ${ANGLE_AIM_META[angleAimOf(seg)].label}`}
            </p>
          )}
          {seg.spotsHit?.length ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {seg.spotsHit.map((k) => (
                <span key={k} className="div-chip on">
                  {SPOT_META[k]?.label ?? k}
                </span>
              ))}
            </div>
          ) : null}
          <p className="mt-1 text-xs uppercase tracking-widest text-subtle">{boothLine(crew)}</p>

          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant={panel === "story" ? "primary" : "outline"} onClick={() => setPanel("story")}>
              {seg.kind === "angle" ? "The segment" : "The match"}
            </Button>
            <Button size="sm" variant={panel === "agent" ? "primary" : "outline"} onClick={() => setPanel("agent")}>
              Agent report
            </Button>
          </div>

          {panel === "story" ? (
            <article className="run-story mt-3">
              {seg.playByPlay.map((line, i) => (
                <CallLine key={i} line={line} />
              ))}
              <p className="run-finish">{seg.finish}</p>
            </article>
          ) : (
            <article className="run-story mt-3">
              <p className="text-xs uppercase tracking-widest text-subtle">
                {agentTitle
                  ? `${agentTitle.name} · ${agentTitle.roles.includes("senior-road-agent") ? "Senior road agent" : "Road agent"}`
                  : "Road agent report"}
              </p>
              <p className="mt-2 text-sm text-muted">
                Finalised rating of {seg.rating}. Crowd heat {seg.crowd}.
                {crew.referee ? ` Official: ${crew.referee}.` : ""}
              </p>
              <ul className="mt-3 space-y-2">
                {seg.agentNotes.map((n, i) => (
                  <li
                    key={i}
                    className={n.tone === "good" ? "text-good" : n.tone === "bad" ? "text-danger" : "text-muted"}
                  >
                    {n.text}
                  </li>
                ))}
              </ul>
            </article>
          )}

          <div className="run-meta mt-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-subtle">Crowd · {crowdLabel(seg.crowd)}</p>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-inset">
                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, seg.crowd)}%` }} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-widest text-subtle">Rating</p>
              <p className="poster text-4xl leading-none">
                <RatingNum n={seg.rating} />
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="tew-foot">
        <Button variant="outline" onClick={() => prevSegment()}>
          Back
        </Button>
        <Button variant="ghost" onClick={() => finishShow()}>
          Skip
        </Button>
        {cursor < segs.length - 1 ? (
          <Button className="poster tracking-widest" onClick={() => nextSegment()}>
            Next
          </Button>
        ) : (
          <Button className="poster tracking-widest" onClick={() => nextSegment()}>
            Finish show
          </Button>
        )}
      </div>
    </div>
  );
}

function splitSide(people: Wrestler[], division: string, side: "left" | "right") {
  if (people.length === 0) return [];
  const tag = division === "tag" || division === "womens-tag";
  if (tag) {
    const mid = Math.ceil(people.length / 2);
    return side === "left" ? people.slice(0, mid) : people.slice(mid);
  }
  if (people.length === 1) return side === "left" ? people : [];
  return side === "left" ? [people[0]!] : people.slice(1);
}

function ResultSide({ people }: { people: Wrestler[] }) {
  if (!people.length) return <aside className="tew-result-side" />;
  const lead = people[0]!;
  return (
    <aside className="tew-result-side">
      <div className="tew-hero-pic">
        <WorkerPortrait wrestler={lead} size={220} />
      </div>
      {people.length > 1 ? (
        <div className="mt-2 flex flex-wrap justify-center gap-1">
          {people.slice(1).map((w) => (
            <WorkerPortrait key={w.id} wrestler={w} size={44} />
          ))}
        </div>
      ) : null}
      <p className="tew-result-name">{people.map((w) => w.ringName).join(" / ")}</p>
      <dl className="tew-stats">
        <div className="tew-stat">
          <dt>Popularity</dt>
          <dd>{lead.popularity}</dd>
        </div>
        {STAT_KEYS.map((k) => (
          <div key={k} className="tew-stat">
            <dt>{STAT_LABELS[k]}</dt>
            <dd>{lead.stats[k]}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

function CallLine({ line }: { line: string }) {
  const cut = line.indexOf(": ");
  const speaker = cut > 0 && cut < 42 ? line.slice(0, cut) : null;
  const rest = speaker ? line.slice(cut + 2) : line;
  if (!speaker || speaker === "ACTION") {
    const isCount = /\bOne\.\.\./.test(rest) || /\bOne…/.test(rest);
    return <p className={isCount ? "run-action run-count" : "run-action"}>{rest}</p>;
  }
  if (speaker === "PURPOSE") {
    return <p className="run-purpose">{rest}</p>;
  }
  if (speaker === "STORY") {
    return (
      <p className="run-call run-story-beat">
        <span className="call-name">Story</span>
        {rest}
      </p>
    );
  }
  const crowd = speaker === "CROWD";
  const spot = speaker === "SPOT";
  return (
    <p className={crowd ? "run-call run-crowd" : spot ? "run-call run-spot" : "run-call run-promo"}>
      <span className="call-name">{speaker}</span>
      {rest}
    </p>
  );
}
