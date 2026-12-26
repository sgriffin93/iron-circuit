import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { Field, Money } from "@/components/game/office-bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { companyOf, formatMoney } from "@/lib/game/booking";
import {
  GYM_CITIES,
  GYM_KIND_LABEL,
  PIPE_LABEL,
  canFoundGym,
  canPartnerGym,
  exclusiveOn,
  foundCost,
  gymsOf,
  ownedGyms,
  pipelineOnGym,
  pipelinesOf,
  stipendFor,
  studentsOf,
} from "@/lib/game/gyms";
import { traitLine } from "@/lib/game/personality";
import type { GymKind, PipelineKind } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

const KINDS: GymKind[] = ["catch", "lucha", "strong-style", "entertainment", "indie", "amateur"];

export function TrainingBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const owner = save.role === "owner";
  const ours = ownedGyms(save);
  const pipes = pipelinesOf(save);
  const world = gymsOf(save).sort((a, b) => b.prestige - a.prestige);
  const cost = foundCost(promo.size);
  const [name, setName] = useState(`${promo.shortName} Performance Center`);
  const [kind, setKind] = useState<GymKind>("catch");
  const [city, setCity] = useState(GYM_CITIES[0]!);

  return (
    <div className="mt-4 space-y-4">
      <Panel className="blotter">
        <p className="text-xs uppercase tracking-widest text-subtle">Talent pipeline</p>
        <h3 className="poster text-2xl">Training</h3>
        <p className="mt-1 text-sm text-muted">
          Kids come in green. First look is the call when somebody graduates.
          Exclusive means the gym feeds you and nobody else.
        </p>
        {!owner ? (
          <p className="mt-2 text-sm text-muted">
            {promo.ownerName} signs gyms and pipelines. You can look.
          </p>
        ) : null}
      </Panel>

      {ours.length ? (
        <ul className="space-y-3">
          {ours.map((gym) => (
            <li key={gym.id}>
              <GymCard gymId={gym.id} mine />
            </li>
          ))}
        </ul>
      ) : (
        <Panel>
          <p className="text-sm text-muted">No house gym. Partner with one, or build one.</p>
        </Panel>
      )}

      {pipes.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Your pipelines</p>
          <h3 className="poster text-2xl">{pipes.length === 1 ? "One gym on the phone" : `${pipes.length} pipelines`}</h3>
          <ul className="mt-3 space-y-3">
            {pipes.map((pipe) => {
              const gym = save.gyms[pipe.gymId];
              return (
                <li key={pipe.id} className="border-t border-border pt-3 first:border-0 first:pt-0">
                  <p className="poster text-xl leading-none">
                    {gym?.name ?? "A gym"} · {PIPE_LABEL[pipe.kind]}
                  </p>
                  <p className="mt-1 text-sm text-muted">{pipe.notes}</p>
                  <p className="text-xs text-subtle">
                    Stipend <Money n={pipe.stipendMonthly} /> / mo
                    {gym ? ` · ${GYM_KIND_LABEL[gym.kind]} · ${gym.city}` : ""}
                  </p>
                  {owner ? (
                    <Button size="sm" variant="ghost" className="mt-2" onClick={() => save.dropPipeline(pipe.id)}>
                      Drop the pipeline
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      {owner && ours.length < 2 ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Found a gym</p>
          <h3 className="poster text-2xl">Open a performance center</h3>
          <p className="mt-1 text-sm text-muted">
            {formatMoney(cost.cash)} to open. {formatMoney(cost.monthly)} a month to keep the lights on.{" "}
            {ours.length ? "You can run two." : "Kids start on the mat the same week."}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input className="field" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Style">
              <select className="field" value={kind} onChange={(e) => setKind(e.target.value as GymKind)}>
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {GYM_KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="City">
              <select className="field" value={city} onChange={(e) => setCity(e.target.value)}>
                {GYM_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Button
            className="mt-3"
            size="sm"
            disabled={!canFoundGym(save)}
            onClick={() =>
              save.foundGym({
                name,
                kind,
                city,
                region: promo.region,
              })
            }
          >
            Open gym · {formatMoney(cost.cash)}
          </Button>
          {!canFoundGym(save) && owner ? (
            <p className="mt-2 text-xs text-muted">
              {ours.length >= 2 ? "Two gyms is enough." : `Need ${formatMoney(cost.cash)} in the bank.`}
            </p>
          ) : null}
        </Panel>
      ) : null}

      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">Independent gyms</p>
        <h3 className="poster text-2xl">The circuit's schools</h3>
        <p className="mt-1 text-sm text-muted">
          National offices already have keys. First look is cheap. Exclusive locks the door.
        </p>
        <ul className="mt-3 space-y-3">
          {world.map((gym) => (
            <li key={gym.id}>
              <GymCard gymId={gym.id} mine={gym.ownedBy === promo.id} />
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function GymCard({ gymId, mine }: { gymId: string; mine?: boolean }) {
  const save = useGameStore();
  const gym = save.gyms[gymId];
  if (!gym) return null;
  const promo = companyOf(save);
  const owner = save.role === "owner";
  const students = studentsOf(save, gym);
  const pipes = pipelineOnGym(save, gym.id);
  const exclusive = exclusiveOn(save, gym.id);
  const ours = pipes.find((p) => p.promotionId === promo.id);
  const house = gym.ownedBy ? save.promotions[gym.ownedBy] : null;

  return (
    <article className="team-card" style={{ alignItems: "flex-start" }}>
      <div className="min-w-0 flex-1">
        <p className="poster text-xl leading-none">
          {gym.name}
          {mine ? <span className="ml-2 text-xs uppercase tracking-widest text-belt">yours</span> : null}
        </p>
        <p className="mt-1 text-xs text-muted">
          {GYM_KIND_LABEL[gym.kind]} · {gym.city} · {gym.ownerName}
          {house ? ` · ${house.shortName}` : " · independent"}
        </p>
        <p className="mt-1 text-sm text-muted">{gym.notes}</p>
        <p className="mt-1 text-xs text-subtle">
          {students.length}/{gym.capacity} on the mat
          {gym.ownedBy === promo.id ? (
            <>
              {" "}
              · rent <Money n={gym.monthlyCost} /> / mo
            </>
          ) : null}
        </p>
        {pipes.length ? (
          <p className="mt-1 text-xs text-subtle">
            {pipes
              .map((p) => {
                const who = save.promotions[p.promotionId]?.shortName ?? p.promotionId;
                return `${who} · ${PIPE_LABEL[p.kind]}`;
              })
              .join(" · ")}
          </p>
        ) : (
          <p className="mt-1 text-xs text-subtle">No office has a key yet.</p>
        )}
        {students.length ? (
          <ul className="mt-2 space-y-1">
            {students.map((w) => (
              <li key={w.id} className="flex items-center gap-2 text-sm">
                <WorkerPortrait wrestler={w} size={32} />
                <span className="min-w-0">
                  <span className="block leading-none">{w.ringName}</span>
                  <span className="text-xs text-subtle">
                    {w.age}
                    {traitLine(w) ? ` · ${traitLine(w)}` : ""}
                    {w.gymWeeks ? ` · ${w.gymWeeks} wk in` : " · new"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-muted">Empty this week.</p>
        )}
        {owner && !ours && !house && (!exclusive || exclusive.promotionId === promo.id) ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {(["first-look", "exclusive"] as PipelineKind[]).map((kind) => {
              const stipend = stipendFor(gym, kind);
              const ok = canPartnerGym(save, gym.id, kind);
              return (
                <Button
                  key={kind}
                  size="sm"
                  variant={kind === "exclusive" ? "accent" : "outline"}
                  disabled={!ok}
                  onClick={() => save.partnerGym(gym.id, kind)}
                >
                  {PIPE_LABEL[kind]} · {formatMoney(stipend)}/mo
                </Button>
              );
            })}
          </div>
        ) : null}
        {exclusive && exclusive.promotionId !== promo.id ? (
          <p className="mt-2 text-xs text-warn">
            {save.promotions[exclusive.promotionId]?.shortName ?? "Another office"} owns the call.
          </p>
        ) : null}
      </div>
    </article>
  );
}
