import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { companyOf } from "@/lib/game/booking";
import {
  EVENT_LABEL,
  happeningHint,
  openHappenings,
  recentHappenings,
} from "@/lib/game/happenings";
import { useGameStore } from "@/store/game-store";

export function HappeningsBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const open = openHappenings(save);
  const recent = recentHappenings(save);

  return (
    <div className="mt-4 space-y-4">
      <Panel className="blotter">
        <p className="text-xs uppercase tracking-widest text-subtle">The desk · happenings</p>
        <h3 className="poster text-2xl">Random events</h3>
        <p className="mt-1 text-sm text-muted">
          A no-show, a raise, a wreck, a trip. They land on the blotter. You answer or they expire.
        </p>
        <p className="mt-1 text-xs text-subtle">{happeningHint(save)}</p>
      </Panel>

      {open.length ? (
        <ul className="space-y-3">
          {open.map((ev) => {
            const w = ev.wrestlerId ? save.wrestlers[ev.wrestlerId] : undefined;
            const o = ev.otherId ? save.wrestlers[ev.otherId] : undefined;
            return (
              <li key={ev.id}>
                <Panel>
                  <div className="flex gap-3">
                    {w ? <WorkerPortrait wrestler={w} size={56} /> : null}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs uppercase tracking-widest text-subtle">
                        {EVENT_LABEL[ev.kind]} · {ev.daysLeft} day{ev.daysLeft === 1 ? "" : "s"}
                      </p>
                      <p className="poster text-xl leading-none">{ev.title}</p>
                      <p className="mt-2 text-sm text-muted">{ev.body}</p>
                      {o ? <p className="mt-1 text-xs text-subtle">Also: {o.ringName}</p> : null}
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        {ev.choices.map((c) => (
                          <Button
                            key={c.id}
                            size="sm"
                            variant={c.id === "c" ? "ghost" : "primary"}
                            className="h-auto min-h-11 justify-start whitespace-normal py-2 text-left"
                            onClick={() => save.resolveHappening(ev.id, c.id)}
                          >
                            <span>
                              <span className="block">{c.label}</span>
                              <span className="mt-0.5 block text-xs font-normal text-subtle">{c.hint}</span>
                            </span>
                          </Button>
                        ))}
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
            Quiet morning. Nothing on the blotter.
          </p>
        </Panel>
      )}

      {recent.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">{promo.shortName} file</p>
          <h3 className="poster text-2xl">Already handled</h3>
          <ul className="mt-3 space-y-2">
            {recent.map((ev) => {
              const w = ev.wrestlerId ? save.wrestlers[ev.wrestlerId] : undefined;
              return (
                <li key={ev.id} className="border-t border-border pt-2 first:border-0 first:pt-0">
                  <p className="poster text-base leading-none">{ev.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {EVENT_LABEL[ev.kind]}
                    {w ? ` · ${w.ringName}` : ""}
                    {ev.status === "expired" ? " · expired" : ""}
                  </p>
                  {ev.notes ? <p className="text-xs text-subtle">{ev.notes}</p> : null}
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}
