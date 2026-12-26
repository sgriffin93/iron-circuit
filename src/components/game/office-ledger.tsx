import { Panel } from "@/components/game/bits";
import { Money } from "@/components/game/office-bits";
import { companyOf, rosterOf } from "@/lib/game/booking";
import { SIZE_LABEL } from "@/lib/game/booking-data";
import { KIND_LABEL, rosterPayroll } from "@/lib/game/contracts";
import { useGameStore } from "@/store/game-store";

export function LedgerScreen() {
  const save = useGameStore();
  const promo = companyOf(save);
  const roster = rosterOf(save);
  const payroll = rosterPayroll(roster);
  const report = save.showReport;
  const byKind = {
    handshake: roster.filter((w) => w.contract.kind === "handshake").length,
    "exclusive-handshake": roster.filter((w) => w.contract.kind === "exclusive-handshake").length,
    written: roster.filter((w) => w.contract.kind === "written").length,
    ironclad: roster.filter((w) => w.contract.kind === "ironclad").length,
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-subtle">Finance</p>
        <h2 className="poster text-4xl">The books</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Company bank</p>
          <p className="poster text-3xl">
            <Money n={promo.money} />
          </p>
        </Panel>
        {save.role === "booker" ? (
          <Panel>
            <p className="text-xs uppercase tracking-widest text-subtle">Show budget</p>
            <p className="poster text-3xl">
              <Money n={save.showBudget} />
            </p>
          </Panel>
        ) : (
          <Panel>
            <p className="text-xs uppercase tracking-widest text-subtle">Your cut</p>
            <p className="poster text-3xl">
              <Money n={save.money} />
            </p>
          </Panel>
        )}
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Weekly payroll</p>
          <p className="poster text-3xl">
            <Money n={payroll} />
          </p>
          <p className="mt-1 text-xs text-muted">Written and iron-clad hit payroll. Handshake pays per show.</p>
        </Panel>
      </div>

      <Panel>
        <h3 className="poster text-2xl">{promo.name}</h3>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Size</dt>
            <dd>{SIZE_LABEL[promo.size]}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Popularity</dt>
            <dd className="tabular">{promo.popularity}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Prestige</dt>
            <dd className="tabular">{promo.prestige}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Ticket</dt>
            <dd>
              <Money n={promo.ticketPrice} />
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Owner</dt>
            <dd>{promo.ownerName}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Booker</dt>
            <dd>{promo.bookerName ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Cards</dt>
            <dd>{promo.intergender ? "Intergender legal" : "Split divisions"}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-muted">{promo.description}</p>
        <p className="mt-3 text-xs text-subtle">
          {KIND_LABEL.handshake} {byKind.handshake} · {KIND_LABEL["exclusive-handshake"]}{" "}
          {byKind["exclusive-handshake"]} · {KIND_LABEL.written} {byKind.written} · {KIND_LABEL.ironclad}{" "}
          {byKind.ironclad}
        </p>
      </Panel>

      {report ? (
        <Panel>
          <h3 className="poster text-2xl">Last take · {report.showName}</h3>
          <p className="mt-2 text-sm text-muted">
            Rating {report.rating} · Gate <Money n={report.gate} /> · Merch <Money n={report.merch} /> · TV{" "}
            <Money n={report.tvMoney} /> · Payroll <Money n={report.payroll} /> · Profit{" "}
            <Money n={report.profit} />
          </p>
        </Panel>
      ) : null}

      <Panel>
        <h3 className="poster text-2xl">How the money works</h3>
        <ul className="mt-2 space-y-2 text-sm text-muted">
          <li>Handshake pays per show. Written and iron-clad hit payroll whether they work or not.</li>
          <li>House shows cost about a fifth of a TV hour. They keep live crowds coming back.</li>
          <li>TV money comes from the rights deal. Public pays nothing. Commercial and subscription pay a weekly.</li>
          <li>PPV is buys on events. Don't skip the monthly shows.</li>
          <li>Merch cut is in the contract.</li>
        </ul>
      </Panel>
    </div>
  );
}
