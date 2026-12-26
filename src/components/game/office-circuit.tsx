import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { CompanyLogo } from "@/components/game/company-logo";
import { Money } from "@/components/game/office-bits";
import { SIZE_LABEL } from "@/lib/game/booking-data";
import { OWNER_STYLES } from "@/lib/game/booking-data";
import { boothLine, crewOf, officeLine } from "@/lib/game/staff";
import {
  JOINT_THRESHOLD,
  buyoutCost,
  canBuy,
  canCallUp,
  canProposeJoint,
  farmsOf,
  isFarmBooker,
  parentOf,
  relationLabel,
  relationOf,
} from "@/lib/game/affiliations";
import { companyOf, rosterOf, dateLabel } from "@/lib/game/booking";
import { GYM_KIND_LABEL, PIPE_LABEL, ownedGyms, pipelinesOf } from "@/lib/game/gyms";
import { foundedYear } from "@/lib/game/press";
import { runsAt } from "@/lib/game/alumni";
import { HABITS, HABIT_ORDER, habitOf, productOf } from "@/lib/game/product";
import { familyShows } from "@/lib/game/title-travel";
import { useGameStore } from "@/store/game-store";
import type { GoalKind } from "@/lib/game/types";

export function CircuitScreen() {
  const save = useGameStore();
  const promo = companyOf(save);
  const parent = parentOf(save, promo.id);
  const farms = farmsOf(save, promo.id);
  const farmBooker = isFarmBooker(save);
  const list = Object.values(save.promotions)
    .filter((p) => p.size !== "school" || p.parentId)
    .sort((a, b) => b.prestige - a.prestige);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-subtle">Companies</p>
        <h2 className="poster text-4xl">The circuit</h2>
        <p className="mt-2 max-w-xl text-sm text-muted">Who's running what, and who will work a date with you.</p>
      </div>

      {farmBooker && parent ? (
        <Panel className="blotter">
          <p className="text-xs uppercase tracking-widest text-subtle">Developmental</p>
          <h3 className="poster text-2xl">
            You book {promo.shortName} · developmental of {parent.name}
          </h3>
          <p className="mt-2 text-sm text-muted">
            {parent.ownerName} writes the notes. Stipend {promo.stipendMonthly ? <Money n={promo.stipendMonthly} /> : "$0"} a
            month. Hit the goals or they find another booker.
          </p>
          <ul className="mt-3 space-y-2">
            {save.goals
              .filter((g) => g.source === "parent" || !g.farmId)
              .map((g) => (
                <li key={g.id} className="text-sm">
                  <span className="text-belt">{g.text}</span>
                  <span className="ml-2 text-xs text-subtle">
                    {Math.round(g.progress)}/{g.target}
                  </span>
                </li>
              ))}
          </ul>
          <ul className="mt-3 space-y-1">
            {rosterOf(save, promo.id)
              .sort((a, b) => b.popularity - a.popularity)
              .slice(0, 8)
              .map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {w.ringName} <span className="text-xs text-subtle">pop {w.popularity}</span>
                  </span>
                  {canCallUp(save, w.id) ? (
                    <Button size="sm" variant="outline" onClick={() => save.callUp(w.id)}>
                      Request call-up
                    </Button>
                  ) : null}
                </li>
              ))}
          </ul>
        </Panel>
      ) : null}

      {farms.length ? (
        <Panel className="blotter">
          <p className="text-xs uppercase tracking-widest text-subtle">Your developmental</p>
          <h3 className="poster text-2xl">{farms.length === 1 ? farms[0]!.name : `${farms.length} developmental territories`}</h3>
          <p className="mt-2 text-sm text-muted">You write the notes. They book the shows. Call-ups come from here.</p>
          {farms.map((farm) => (
            <FarmDesk key={farm.id} farmId={farm.id} />
          ))}
        </Panel>
      ) : save.role === "owner" && (promo.size === "regional" || promo.size === "national" || promo.size === "global") ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Acquisitions</p>
          <h3 className="poster text-2xl">Buy a developmental territory</h3>
          <p className="mt-2 text-sm text-muted">
            You can buy a smaller company and run it as your developmental.
          </p>
        </Panel>
      ) : null}

      <PipelineBoard />

      <ul className="space-y-3">
        {list.map((p) => {
          const deal = Object.values(save.deals).find(
            (d) => d.promotionId === p.id && d.status === "active" && d.showKind === "tv",
          );
          const you = p.id === save.companyId;
          const crew = crewOf(save, p.id);
          const office = officeLine(save, p.id);
          const rel = you ? 100 : relationOf(save, promo.id, p.id);
          const farmOfThem = p.parentId ? save.promotions[p.parentId] : null;
          return (
            <li key={p.id}>
              <Panel className={you ? "blotter" : undefined}>
                <div className="flex items-start gap-3">
                  <CompanyLogo promoId={p.id} name={p.shortName} size={52} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="poster text-2xl">
                        {p.name} {you ? "· you" : ""}
                      </h3>
                      <span className="text-xs uppercase tracking-widest text-subtle">
                        {SIZE_LABEL[p.size]}
                        {p.parentId ? " · developmental" : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{p.identity}</p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-subtle">
                  Opened {p.founded ?? foundedYear(p.id, save.year)} · {p.region} · {OWNER_STYLES[p.ownerStyle].label}
                  {farmOfThem ? ` · developmental for ${farmOfThem.shortName}` : ""}
                </p>
                {(() => {
                  const past = runsAt(p.id);
                  const head = past.find((row) => row.alum.portraitId) ?? past[0];
                  if (!head) return null;
                  return (
                    <p className="mt-1 text-xs text-muted">
                      {head.alum.name}. {head.from}–{head.to}.
                    </p>
                  );
                })()}
                <p className="mt-1 text-xs text-muted">
                  {productOf(p).label} · {p.bookerName || "The booker"} {HABITS[habitOf(p)].label.toLowerCase()}
                </p>
                {office ? <p className="mt-1 text-xs text-muted">{office}</p> : null}
                <p className="mt-1 text-xs text-subtle">{boothLine(crew)}</p>
                {(() => {
                  const houseGyms = ownedGyms(save, p.id);
                  const theirPipes = pipelinesOf(save, p.id);
                  if (!houseGyms.length && !theirPipes.length) return null;
                  const gymBit = houseGyms.length
                    ? houseGyms.length === 1
                      ? houseGyms[0]!.name
                      : `${houseGyms.length} performance centers`
                    : null;
                  const pipeBit = theirPipes.length
                    ? theirPipes.length === 1
                      ? `${PIPE_LABEL[theirPipes[0]!.kind]} at ${save.gyms[theirPipes[0]!.gymId]?.name ?? "a gym"}`
                      : `${theirPipes.length} pipelines`
                    : null;
                  return (
                    <p className="mt-1 text-xs text-muted">
                      {gymBit ? `School · ${gymBit}` : "Pipeline"}
                      {pipeBit ? ` · ${pipeBit}` : ""}
                    </p>
                  );
                })()}
                <p className="mt-1 text-sm">
                  Pop {p.popularity} · Prestige {p.prestige} · Bank <Money n={p.money} /> ·{" "}
                  {p.rosterIds.length} under contract
                </p>
                {!you ? (
                  <p className="mt-1 text-xs text-muted">
                    Relationship {rel} · {relationLabel(rel)}
                    {rel >= JOINT_THRESHOLD ? " · warm enough to co-promote" : ""}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-muted">
                  {p.size === "global"
                    ? `Television and pay-per-view${deal ? `. ${save.broadcasters[deal.broadcasterId]?.name ?? "Network"}` : ""}`
                    : deal
                      ? `Rights: ${save.broadcasters[deal.broadcasterId]?.name ?? "Network"}`
                      : p.touring
                        ? "Touring. No house circuit."
                        : "No television. Towns only."}
                  {p.intergender ? " · Intergender legal" : ""}
                </p>
                {!you ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {canProposeJoint(save, p.id) ? (
                      <Button size="sm" variant="accent" onClick={() => save.proposeJoint(p.id)}>
                        Joint event
                      </Button>
                    ) : null}
                    {canBuy(save, p.id) ? (
                      <Button size="sm" variant="outline" onClick={() => save.buyCompany(p.id)}>
                        Acquire · <Money n={buyoutCost(p)} />
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </Panel>
            </li>
          );
        })}
      </ul>

      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">Dirt</p>
        <h3 className="poster text-2xl">Rumors</h3>
        <ul className="mt-3 space-y-3">
          {save.news
            .filter((n) => n.desk === "rumor" || n.kind === "rumor" || n.kind === "tv" || n.kind === "match")
            .slice(0, 8)
            .map((n) => (
              <li key={n.id}>
                <p className="text-xs uppercase tracking-widest text-belt">{n.source ?? "The Circuit"}</p>
                <p className="poster text-lg leading-tight">{n.headline}</p>
                <p className="text-sm text-muted">{n.body}</p>
              </li>
            ))}
        </ul>
      </Panel>
    </div>
  );
}

function PipelineBoard() {
  const save = useGameStore();
  const pipes = save.pipelines ?? [];
  if (!pipes.length) return null;
  const yours = pipelinesOf(save);
  return (
    <Panel className="blotter">
      <p className="text-xs uppercase tracking-widest text-subtle">Talent pipelines</p>
      <h3 className="poster text-2xl">Who's got a key</h3>
      <p className="mt-1 text-sm text-muted">
        First look is a call. Exclusive is a lock. National offices don't wait on open mat.
      </p>
      <ul className="mt-3 space-y-2">
        {pipes.map((pipe) => {
          const gym = save.gyms[pipe.gymId];
          const promo = save.promotions[pipe.promotionId];
          const you = pipe.promotionId === save.companyId;
          return (
            <li key={pipe.id} className="text-sm">
              <span className="poster text-lg leading-none">
                {promo?.shortName ?? pipe.promotionId}
                {you ? " · you" : ""}
              </span>
              <span className="text-muted">
                {" "}
                · {PIPE_LABEL[pipe.kind]} at {gym?.name ?? "a gym"}
                {gym ? ` (${GYM_KIND_LABEL[gym.kind]})` : ""}
              </span>
            </li>
          );
        })}
      </ul>
      {yours.length ? (
        <Button size="sm" className="mt-3" variant="outline" onClick={() => save.setHqView("training")}>
          Open training
        </Button>
      ) : (
        <Button size="sm" className="mt-3" variant="outline" onClick={() => save.setHqView("training")}>
          Training desk
        </Button>
      )}
    </Panel>
  );
}

function FarmDesk({ farmId }: { farmId: string }) {
  const save = useGameStore();
  const farm = save.promotions[farmId]!;
  const roster = rosterOf(save, farmId).sort((a, b) => b.popularity - a.popularity);
  const titles = Object.values(save.titles).filter((t) => t.promotionId === farmId);
  const [workerId, setWorkerId] = useState(roster[0]?.id ?? "");
  const [kind, setKind] = useState<Extract<GoalKind, "push" | "protect" | "callup" | "title">>("push");
  const goals = save.goals.filter((g) => g.farmId === farmId);
  const title = titles[0];
  const parentShows = familyShows(save, 8).filter((sh) => sh.promotionId !== farmId);
  const [sendShow, setSendShow] = useState(parentShows[0]?.id ?? "");

  return (
    <div className="mt-4 border-t border-border pt-3">
      <div className="flex items-start gap-3">
        <CompanyLogo promoId={farm.id} name={farm.shortName} size={40} />
        <div className="min-w-0 flex-1">
          <p className="poster text-xl">{farm.name}</p>
          <p className="text-xs text-muted">
            Stipend <Money n={farm.stipendMonthly ?? 0} /> / mo · {farm.bookerName} books · {farm.rosterIds.length} on the
            roster
          </p>
          <p className="mt-1 text-xs text-muted">
            The room bought {productOf(farm).label.toLowerCase()}. {HABITS[habitOf(farm)].does}
          </p>
          {save.role === "owner" && farm.parentId === save.companyId ? (
            <div className="mt-2 space-y-2">
              <label className="block text-xs uppercase tracking-widest text-subtle">
                How {farm.bookerName || "they"} book
                <select
                  className="field mt-1 w-full"
                  value={habitOf(farm)}
                  onChange={(e) => save.setBookerHabit(e.target.value as (typeof HABIT_ORDER)[number], farm.id)}
                >
                  {HABIT_ORDER.map((id) => (
                    <option key={id} value={id}>
                      {HABITS[id].label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["booker", "Let them book"],
                    ["clash", "Step in when it clashes"],
                    ["owner", "Overwrite"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={(farm.pencil ?? "clash") === id ? "div-chip on" : "div-chip"}
                    onClick={() => save.setPencil(id, farm.id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
      {goals.length ? (
        <ul className="mt-2 space-y-1">
          {goals.map((g) => (
            <li key={g.id} className="text-sm text-muted">
              {g.text}{" "}
              <span className="text-xs text-subtle">
                {Math.round(g.progress)}/{g.target}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">No notes on the board. Write one.</p>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <select className="field" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="push">Push</option>
          <option value="protect">Protect</option>
          <option value="title">Put the title on</option>
          <option value="callup">Get ready for a call-up</option>
        </select>
        <select className="field" value={workerId} onChange={(e) => setWorkerId(e.target.value)}>
          {roster.map((w) => (
            <option key={w.id} value={w.id}>
              {w.ringName}
            </option>
          ))}
        </select>
        <Button
          size="sm"
          onClick={() =>
            save.setFarmGoal(farmId, kind, { workerId: workerId || undefined, titleId: title?.id })
          }
        >
          Send the note
        </Button>
      </div>
      {titles.length && parentShows.length ? (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs uppercase tracking-widest text-subtle">Send this title</p>
          <p className="mt-1 text-sm text-muted">
            Developmental titles can be defended on the main roster. Main roster titles can be defended on developmental shows. The champion has to be in the match.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <select className="field" value={sendShow} onChange={(e) => setSendShow(e.target.value)}>
              {parentShows.map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.name} · {dateLabel(sh.year, sh.month, sh.day)}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              disabled={!sendShow || !title}
              onClick={() => title && sendShow && save.inviteTitle(title.id, sendShow)}
            >
              Send {title ? title.name : "this title"}
            </Button>
          </div>
        </div>
      ) : null}
      <ul className="mt-3 space-y-1">
        {roster.slice(0, 6).map((w) => (
          <li key={w.id} className="flex items-center justify-between gap-2 text-sm">
            <span>
              {w.ringName}{" "}
              <span className="text-xs text-subtle">pop {w.popularity}</span>
            </span>
            {canCallUp(save, w.id) ? (
              <Button size="sm" variant="outline" onClick={() => save.callUp(w.id)}>
                Call up
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
