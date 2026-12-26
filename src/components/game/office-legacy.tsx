import { Panel } from "@/components/game/bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { portraitInitials } from "@/lib/game/portrait";
import { runsAt } from "@/lib/game/alumni";
import { companyOf } from "@/lib/game/booking";
import { MONTHS } from "@/lib/game/booking-data";
import { foundedYear } from "@/lib/game/press";
import { legacyView } from "@/lib/game/legacy";
import { useGameStore } from "@/store/game-store";

export function LegacyBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const book = legacyView(save);
  const opened = book.opened ?? save.year;
  const founded = promo.founded ?? foundedYear(promo.id, save.year);
  const history = runsAt(promo.id);
  const file = (book.events ?? [])
    .filter((row) => row.promotionId === promo.id)
    .sort((a, b) => b.year - a.year || b.month - a.month);
  const names = book.legends
    .filter((row) => row.promotionId === promo.id)
    .sort((a, b) => b.score - a.score);
  const programs = book.rivals
    .filter((row) => row.promotionId === promo.id && row.heat >= 30)
    .sort((a, b) => b.heat - a.heat);
  const elsewhere = book.legends
    .filter((row) => row.promotionId !== promo.id && row.score >= 60)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return (
    <div className="mt-4 space-y-4">
      <Panel className="blotter">
        <p className="text-xs uppercase tracking-widest text-subtle">The book</p>
        <h3 className="poster text-2xl">Names this building keeps</h3>
        <p className="mt-1 text-sm text-muted">Opened {founded}. Old names still move the gate.</p>
      </Panel>

      <section>
        <p className="text-xs uppercase tracking-widest text-subtle">Old roster</p>
        {history.length ? (
          <ul className="mt-2">
            {history.map((row) => (
              <li key={`${row.alum.id}-${row.from}`} className="flex gap-3 border-t border-border py-3">
                {row.alum.portraitId ? (
                  <WorkerPortrait
                    wrestler={{
                      id: row.alum.id,
                      ringName: row.alum.name,
                      gender: row.alum.gender,
                      lookId: "veteran",
                      portraitId: row.alum.portraitId,
                    }}
                    size={48}
                  />
                ) : (
                  <span className="worker-pic worker-pic-fallback" style={{ width: 48, height: 48 }} aria-hidden>
                    {portraitInitials(row.alum.name)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="poster text-lg leading-none">{row.alum.name}</p>
                  <p className="mt-1 text-sm text-muted">
                    {row.from}–{row.to}
                  </p>
                  {row.to < opened ? <p className="text-xs text-subtle">Before this office.</p> : null}
                  <p className="text-xs text-subtle">{row.alum.note}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No old roster on file.</p>
        )}
      </section>

      <section>
        <p className="text-xs uppercase tracking-widest text-subtle">The file</p>
        {file.length ? (
          <ul className="mt-2">
            {file.map((row) => (
              <li key={row.id} className="border-t border-border py-3">
                <p className="poster text-lg leading-none">{row.title}</p>
                <p className="mt-1 text-sm text-muted">
                  {MONTHS[row.month - 1] ?? "Month"} {row.year}
                </p>
                {row.year < opened ? <p className="text-xs text-subtle">Before this office.</p> : null}
                <p className="text-xs text-subtle">{row.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No events on file.</p>
        )}
      </section>

      <section>
        <p className="text-xs uppercase tracking-widest text-subtle">Names</p>
        {names.length ? (
          <ul className="mt-2">
            {names.map((row) => {
              const w = save.wrestlers[row.wrestlerId];
              if (!w) return null;
              return (
                <li key={`${row.promotionId}-${row.wrestlerId}`} className="border-t border-border py-3">
                  <p className="poster text-lg leading-none">{w.ringName}</p>
                  <p className="mt-1 text-sm text-muted">
                    {row.score} · since {row.sinceYear}
                  </p>
                  <p className="text-xs text-subtle">{row.note}</p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No names on file.</p>
        )}
      </section>

      <section>
        <p className="text-xs uppercase tracking-widest text-subtle">They remember</p>
        {programs.length ? (
          <ul className="mt-2">
            {programs.map((row) => {
              const a = save.wrestlers[row.a];
              const b = save.wrestlers[row.b];
              return (
                <li key={row.id} className="border-t border-border py-3">
                  <p className="poster text-lg leading-none">
                    {a?.ringName ?? "One"} / {b?.ringName ?? "the other"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Heat {row.heat} · best {row.best} · {row.matches} matches
                  </p>
                  <p className="text-xs text-subtle">{row.unfinished ? "Never finished." : row.blowoff ? "Paid off." : "On file."}</p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No programs on file.</p>
        )}
      </section>

      {elsewhere.length ? (
        <section>
          <p className="text-xs uppercase tracking-widest text-subtle">Other buildings</p>
          <ul className="mt-2 space-y-2">
            {elsewhere.map((row) => {
              const w = save.wrestlers[row.wrestlerId];
              const home = save.promotions[row.promotionId];
              if (!w) return null;
              return (
                <li key={`${row.promotionId}-${row.wrestlerId}`} className="text-sm text-muted">
                  <span className="text-fg">{w.ringName}</span> · {home?.shortName ?? "A company"} · {row.score}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
