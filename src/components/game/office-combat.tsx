import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { Money } from "@/components/game/office-bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { companyOf } from "@/lib/game/booking";
import {
  BOUT_PHASE_LABEL,
  LEVEL_LABEL,
  ORG_KIND_LABEL,
  SPORT_LABEL,
  WEIGHT_LABEL,
  athleticLine,
  campBouts,
  combatHint,
  daysLineFight,
  desireLine,
  fightLine,
  jumpersOf,
  lbsLine,
  openFightOffers,
  orgUrl,
  orgsOf,
  recordLine,
  recentBouts,
  worldCamps,
} from "@/lib/game/combat-sports";
import { useGameStore } from "@/store/game-store";

export function CombatBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const offers = openFightOffers(save);
  const camp = campBouts(save);
  const jumpers = jumpersOf(save);
  const recent = recentBouts(save).filter((b) => b.promotionId === promo.id || !b.promotionId);
  const orgs = orgsOf(save);
  const town = worldCamps(save).filter((b) => b.promotionId !== promo.id);
  const athletes = Object.values(save.wrestlers)
    .filter((w) => w.contract.promotionId === promo.id && ((w.athletic ?? []).length || (w.combat?.desire ?? 0) >= 40))
    .sort((a, b) => (b.combat?.desire ?? 0) - (a.combat?.desire ?? 0))
    .slice(0, 12);

  return (
    <div className="mt-4 space-y-4">
      <Panel className="blotter">
        <p className="text-xs uppercase tracking-widest text-subtle">External · the other ring</p>
        <h3 className="poster text-2xl">Combat sports</h3>
        <p className="mt-1 text-sm text-muted">
          MMA, boxing, kickboxing, muay thai, judo, folkstyle, Circuit Worlds, the Games. Camp takes them off your card.
        </p>
        <p className="mt-1 text-xs text-subtle">{combatHint(save)}</p>
      </Panel>

      {offers.length ? (
        <ul className="space-y-3">
          {offers.map((bout) => {
            const w = save.wrestlers[bout.wrestlerId];
            const org = save.combatOrgs[bout.orgId];
            if (!w || !org) return null;
            return (
              <li key={bout.id}>
                <Panel>
                  <div className="flex gap-3">
                    <WorkerPortrait wrestler={w} size={56} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs uppercase tracking-widest text-subtle">
                        {org.name} · {SPORT_LABEL[bout.sport]} · {WEIGHT_LABEL[bout.weight]}
                      </p>
                      <p className="poster text-xl leading-none">{bout.eventName}</p>
                      <p className="mt-1 text-sm text-muted">
                        {w.ringName} vs {bout.opponentName} · {bout.rounds} round{bout.rounds === 1 ? "" : "s"}
                      </p>
                      <p className="text-xs text-muted">
                        {bout.purse ? (
                          <>
                            Purse <Money n={bout.purse} /> to them · stipend <Money n={bout.stipend} /> to {promo.shortName}
                          </>
                        ) : (
                          "The Games. No purse."
                        )}
                        {" · "}
                        {daysLineFight(bout.offerDaysLeft)} to answer · camp {daysLineFight(bout.campDaysLeft)}
                      </p>
                      <p className="mt-1 text-xs text-subtle">{bout.notes}</p>
                      <p className="mt-1 text-xs text-belt">{desireLine(w.combat?.desire ?? 0)}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => save.approveFight(bout.id)}>
                          Sign off
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => save.declineFight(bout.id)}>
                          Keep them
                        </Button>
                      </div>
                    </div>
                  </div>
                </Panel>
              </li>
            );
          })}
        </ul>
      ) : (
        <Panel>
          <p className="text-sm text-muted">
            No fight offers on the desk. The office has the say.
          </p>
        </Panel>
      )}

      {camp.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Camp</p>
          <h3 className="poster text-2xl">In the other ring</h3>
          <ul className="mt-3 space-y-3">
            {camp.map((bout) => {
              const w = save.wrestlers[bout.wrestlerId];
              const org = save.combatOrgs[bout.orgId];
              if (!w) return null;
              return (
                <li key={bout.id} className="flex gap-3 border-t border-border pt-3 first:border-0 first:pt-0">
                  <WorkerPortrait wrestler={w} size={44} />
                  <div className="min-w-0">
                    <p className="poster text-lg leading-none">{w.ringName}</p>
                    <p className="text-xs text-muted">
                      {bout.eventName} · vs {bout.opponentName} · {SPORT_LABEL[bout.sport]}
                    </p>
                    <p className="text-xs text-subtle">
                      {BOUT_PHASE_LABEL[bout.status]} · {org?.shortName} · {fightLine(w) || daysLineFight(bout.campDaysLeft)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      {jumpers.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Market · athletes</p>
          <h3 className="poster text-2xl">Ready to jump</h3>
          <p className="mt-1 text-sm text-muted">
            High school, college, regional, the Games. They want a gym or they want a contract. Accolades are already in
            the body.
          </p>
          <ul className="mt-3 space-y-3">
            {jumpers.map((w) => (
              <li key={w.id} className="flex gap-3 border-t border-border pt-3 first:border-0 first:pt-0">
                <WorkerPortrait wrestler={w} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="poster text-lg leading-none">{w.ringName}</p>
                  <p className="text-xs text-muted">
                    {w.age} · {w.hometown} · {w.background}
                  </p>
                  <p className="text-xs text-belt">{athleticLine(w) || recordLine(w)}</p>
                  <p className="text-xs text-subtle">
                    {lbsLine(w)} · {desireLine(w.combat?.desire ?? 0)}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => save.openTalks(w.id)}>
                  Talk
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {athletes.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">{promo.shortName} résumé</p>
          <h3 className="poster text-2xl">Athletes on the roster</h3>
          <ul className="mt-3 space-y-2">
            {athletes.map((w) => (
              <li key={w.id} className="flex gap-3 border-t border-border pt-2 first:border-0 first:pt-0">
                <WorkerPortrait wrestler={w} size={36} />
                <div className="min-w-0">
                  <p className="poster text-base leading-none">{w.ringName}</p>
                  <p className="text-xs text-muted">
                    {(w.athletic ?? [])
                      .map((m) => `${m.title} (${LEVEL_LABEL[m.level]})`)
                      .join(" · ") || w.background}
                  </p>
                  <p className="text-xs text-subtle">
                    {recordLine(w) ? `${recordLine(w)} · ` : ""}
                    {desireLine(w.combat?.desire ?? 0)}
                    {w.combat?.amateur === false ? " · pro paper" : w.combat?.gamesEligible ? " · Games eligible" : ""}
                    {typeof w.combat?.collegeLeft === "number" && w.combat.collegeLeft > 0
                      ? ` · ${w.combat.collegeLeft} season${w.combat.collegeLeft === 1 ? "" : "s"} left`
                      : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {recent.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">The books</p>
          <h3 className="poster text-2xl">Recent cards</h3>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {recent.slice(0, 8).map((b) => {
              const w = save.wrestlers[b.wrestlerId];
              const method =
                b.method === "ko"
                  ? "KO"
                  : b.method === "tko"
                    ? "TKO"
                    : b.method === "sub"
                      ? "sub"
                      : b.method === "draw"
                        ? "draw"
                        : b.result
                          ? "decision"
                          : BOUT_PHASE_LABEL[b.status];
              return (
                <li key={b.id}>
                  {w?.ringName ?? "A wrestler"} · {b.eventName} · {SPORT_LABEL[b.sport]}
                  {b.result ? ` · ${b.result} by ${method}` : ` · ${BOUT_PHASE_LABEL[b.status]}`}
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      <div>
        <p className="text-xs uppercase tracking-widest text-subtle">Commissions</p>
        <h3 className="poster mt-1 text-2xl">The other offices</h3>
        <ul className="studio-row mt-3">
          {orgs.map((org) => (
            <li key={org.id}>
              <div className="studio-chip">
                <img src={orgUrl(org.id)} alt="" width={40} height={40} />
                <span>
                  <strong>{org.shortName}</strong>
                  <em>
                    {ORG_KIND_LABEL[org.kind]} · {org.city}
                  </em>
                </span>
              </div>
            </li>
          ))}
        </ul>
        <ul className="mt-3 space-y-2">
          {orgs.map((org) => (
            <li key={`${org.id}-note`} className="text-xs text-muted">
              <span className="text-fg">{org.name}.</span> {org.notes}
            </li>
          ))}
        </ul>
      </div>

      {town.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Around town</p>
          <h3 className="poster text-2xl">Other offices sent people</h3>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {town.slice(0, 8).map((b) => {
              const w = save.wrestlers[b.wrestlerId];
              const home = b.promotionId ? save.promotions[b.promotionId] : null;
              return (
                <li key={b.id}>
                  {w?.ringName ?? "A wrestler"} · {b.eventName} · {home?.shortName ?? "unsigned"} ·{" "}
                  {BOUT_PHASE_LABEL[b.status]}
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}
