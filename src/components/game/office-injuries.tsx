import { Button } from "@/components/ui/button";
import { Panel, StatBar } from "@/components/game/bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { companyOf, formatMoney, rosterOf } from "@/lib/game/booking";
import {
  GRADE_BLURB,
  GRADE_LABEL,
  PART_LABEL,
  absencesOf,
  activeInjury,
  canOperate,
  daysLine,
  doctorOf,
  injuryLine,
  isRetired,
  rustOf,
  surgeryCost,
  surgeryRiskOf,
  varianceLine,
} from "@/lib/game/injuries";
import { useGameStore } from "@/store/game-store";
import { creditLine, isFilming, mediaLine } from "@/lib/game/hollywood";
import { fightLine, isFighting } from "@/lib/game/combat-sports";
import { awayLine, isAway } from "@/lib/game/happenings";

export function AbsencesBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const doc = doctorOf(save);
  const pictures = rosterOf(save).filter((w) => isFilming(w));
  const camp = rosterOf(save).filter((w) => isFighting(w));
  const away = rosterOf(save).filter((w) => isAway(w));
  const hurt = absencesOf(save)
    .filter((w) => (activeInjury(w) || isRetired(w)) && !isFilming(w))
    .sort((a, b) => (b.injury?.daysLeft ?? 0) - (a.injury?.daysLeft ?? 0));
  const rusted = rosterOf(save).filter(
    (w) => rustOf(w) >= 28 && !hurt.some((h) => h.id === w.id) && !isFilming(w) && !isFighting(w) && !isAway(w),
  );
  const cash = save.role === "owner" ? promo.money : save.showBudget;

  return (
    <div className="space-y-4">
      <Panel className="blotter">
        <p className="text-xs uppercase tracking-widest text-subtle">{promo.shortName} medical</p>
        <h3 className="poster text-2xl">Absences</h3>
        <p className="mt-1 text-sm text-muted">
          {doc
            ? `${doc.name} has the file. Surgery is for the ones who need it. Under three weeks left, no surgery.`
            : "No company doctor."}{" "}
          Pictures, camp, and excursions sit here too.
        </p>
      </Panel>

      {pictures.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Call sheet</p>
          <h3 className="poster text-2xl">On a picture</h3>
          <ul className="mt-3 space-y-2">
            {pictures.map((w) => (
              <li key={w.id} className="team-card" style={{ alignItems: "flex-start" }}>
                <WorkerPortrait wrestler={w} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="poster text-xl leading-none">{w.ringName}</p>
                  <p className="mt-1 text-xs text-muted">{mediaLine(w)}</p>
                  <p className="text-xs text-subtle">{creditLine(save, w.id)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {camp.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">The other ring</p>
          <h3 className="poster text-2xl">In camp</h3>
          <ul className="mt-3 space-y-2">
            {camp.map((w) => (
              <li key={w.id} className="team-card" style={{ alignItems: "flex-start" }}>
                <WorkerPortrait wrestler={w} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="poster text-xl leading-none">{w.ringName}</p>
                  <p className="mt-1 text-xs text-muted">{fightLine(w)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {away.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Away</p>
          <h3 className="poster text-2xl">Out of the building</h3>
          <ul className="mt-3 space-y-2">
            {away.map((w) => (
              <li key={w.id} className="team-card" style={{ alignItems: "flex-start" }}>
                <WorkerPortrait wrestler={w} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="poster text-xl leading-none">{w.ringName}</p>
                  <p className="mt-1 text-xs text-muted">{awayLine(w)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {hurt.length ? (
        <ul className="space-y-2">
          {hurt.map((w) => {
            const inj = activeInjury(w);
            const cost = inj ? surgeryCost(inj, promo.size) : 0;
            const risk = inj ? surgeryRiskOf(save, inj) : 0;
            const operate = canOperate(save, w);
            return (
              <li key={w.id} className="team-card" style={{ alignItems: "flex-start" }}>
                <WorkerPortrait wrestler={w} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="poster text-xl leading-none">{w.ringName}</p>
                  <p className="mt-1 text-xs text-muted">
                    {isRetired(w)
                      ? "Doctors won't clear them. That's a career-ending injury."
                      : inj
                        ? `${inj.name} · ${PART_LABEL[inj.part]} · ${GRADE_LABEL[inj.grade]}`
                        : injuryLine(w)}
                  </p>
                  {inj && !isRetired(w) ? (
                    <>
                      <p className="mt-1 text-xs text-subtle">
                        {inj.canWork
                          ? `Working through it. ${daysLine(inj.daysLeft)} on the report.`
                          : inj.canAngle
                            ? `Out of matches. Angles only. ${daysLine(inj.daysLeft)} left.`
                            : `Out. ${daysLine(inj.daysLeft)} left.`}{" "}
                        {varianceLine(inj)}
                        {inj.surgeryDone
                          ? inj.surgeryOutcome === "success"
                            ? " Surgery took."
                            : inj.surgeryOutcome === "fail"
                              ? " Surgery went wrong."
                              : ""
                          : ""}
                      </p>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        <StatBar
                          label="Time served"
                          value={clampPct(inj.daysServed, inj.daysTotal)}
                          tone={inj.grade === "career" || inj.grade === "severe" ? "danger" : "accent"}
                        />
                        <StatBar
                          label="Ring rust"
                          value={Math.round(rustOf(w))}
                          tone={rustOf(w) >= 40 ? "danger" : rustOf(w) >= 20 ? "accent" : "good"}
                        />
                      </div>
                      <p className="mt-1 text-xs uppercase tracking-widest text-subtle">{GRADE_BLURB[inj.grade]}</p>
                    </>
                  ) : null}
                  {operate ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        disabled={cash < cost}
                        onClick={() => save.authorizeSurgery(w.id)}
                      >
                        Authorize surgery · {formatMoney(cost)}
                      </Button>
                      <span className="text-xs text-muted">
                        {risk}% it goes wrong. Success cuts the time. Fail adds to it.
                      </span>
                    </div>
                  ) : inj && inj.surgeryOffered && !inj.surgeryDone && inj.daysLeft < 21 ? (
                    <p className="mt-2 text-xs text-subtle">Too close to their return date.</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : pictures.length || camp.length || away.length ? null : (
        <p className="text-sm text-muted">Nobody injured. Medical is quiet.</p>
      )}

      {rusted.length ? (
        <Panel>
          <h3 className="poster text-2xl">Ring rust</h3>
          <p className="mt-1 text-xs text-muted">Time away. It comes off in matches.</p>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {rusted
              .sort((a, b) => rustOf(b) - rustOf(a))
              .slice(0, 8)
              .map((w) => (
                <li key={w.id}>
                  {w.ringName} · rust {Math.round(rustOf(w))}
                </li>
              ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}

function clampPct(n: number, total: number) {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((n / total) * 100)));
}
