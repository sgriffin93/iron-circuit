import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { Field, Money } from "@/components/game/office-bits";
import { companyOf, dealLabel, formatMoney } from "@/lib/game/booking";
import { BROADCAST_KIND, TIMESLOT_LABEL } from "@/lib/game/booking-data";
import { NETWORK_COST, NETWORK_SIZES, canFoundNetwork, ownedNetwork } from "@/lib/game/network";
import type { NetworkSize } from "@/lib/game/network";
import type { BroadcasterKind } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

const ORDER: BroadcasterKind[] = ["public", "commercial", "subscription", "ppv"];

export function BroadcastScreen() {
  const save = useGameStore();
  const promo = companyOf(save);
  const mine = Object.values(save.deals).filter((d) => d.promotionId === promo.id);
  const active = mine.filter((d) => d.status === "active");
  const offers = mine.filter((d) => d.status === "offer");
  const expired = mine.filter((d) => d.status === "expired" || d.status === "rejected");
  const house = ownedNetwork(save);
  const [netName, setNetName] = useState(`${promo.shortName} Network`);
  const [netKind, setNetKind] = useState<"commercial" | "subscription">("commercial");
  const [netSize, setNetSize] = useState<NetworkSize>(
    promo.size === "global" ? "global" : promo.size === "national" ? "national" : "regional",
  );
  const netCost = NETWORK_COST[netSize];

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-subtle">Television</p>
        <h2 className="poster text-4xl">Rights</h2>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Public is free. Commercial pays a weekly. Subscription wants workrate. PPV is buys on events.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {ORDER.map((k) => (
          <Panel key={k}>
            <p className="text-xs uppercase tracking-widest text-subtle">{k}</p>
            <h3 className="poster text-2xl">{BROADCAST_KIND[k].label}</h3>
            <p className="mt-1 text-sm text-muted">{BROADCAST_KIND[k].blurb}</p>
          </Panel>
        ))}
      </div>

      <Panel>
        <h3 className="poster text-2xl">Executed deals</h3>
        {active.length ? (
          <ul className="mt-3 space-y-3">
            {active.map((d) => {
              const bc = save.broadcasters[d.broadcasterId];
              return (
                <li key={d.id} className="border-t border-border pt-3 first:border-0 first:pt-0">
                  <p className="poster text-xl">{dealLabel(d, save)}</p>
                  <p className="text-sm text-muted">{d.notes}</p>
                  <p className="text-xs text-subtle">
                    {d.weeksRemaining} weeks · min rating {d.minRating}
                    {d.kind === "public"
                      ? " · no rights fee"
                      : d.kind === "ppv"
                        ? " · buys on events"
                        : ` · ${formatMoney(d.weeklyPayout)}/wk`}
                    {d.timeslot ? ` · ${TIMESLOT_LABEL[d.timeslot]}` : ""}
                    {bc ? ` · ${bc.coverage.join(", ")}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No deal yet.</p>
        )}
      </Panel>

      <Panel>
        <h3 className="poster text-2xl">On the table</h3>
        {offers.length ? (
          <ul className="mt-3 space-y-4">
            {offers.map((d) => {
              const bc = save.broadcasters[d.broadcasterId];
              return (
                <li key={d.id}>
                  <p className="poster text-xl">{bc?.name ?? "Network"}</p>
                  <p className="text-sm text-muted">{d.notes}</p>
                  <p className="text-xs text-subtle">
                    {BROADCAST_KIND[d.kind].label}
                    {d.timeslot ? ` · ${TIMESLOT_LABEL[d.timeslot]}` : ""} · {d.weeksRemaining} weeks
                    {d.weeklyPayout ? ` · ${formatMoney(d.weeklyPayout)}/wk` : ""}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => save.acceptDeal(d.id)}>
                      Finalize
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => save.rejectDeal(d.id)}>
                      Walk
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">Nobody is calling. Run a show, then wait for a rights deal.</p>
        )}
      </Panel>

      {expired.length ? (
        <p className="text-xs text-subtle">{expired.length} dead deals in the drawer.</p>
      ) : null}

      {house ? (
        <Panel className="blotter">
          <p className="text-xs uppercase tracking-widest text-subtle">House network</p>
          <h3 className="poster text-2xl">{house.name}</h3>
          <p className="mt-1 text-sm text-muted">{house.notes}</p>
          <p className="mt-1 text-xs text-subtle">
            {house.coverage.join(", ")} · {BROADCAST_KIND[house.kind].label}
            {house.operatingCost ? ` · operating ${formatMoney(house.operatingCost)}/mo` : ""}
          </p>
        </Panel>
      ) : save.role === "owner" ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">House network</p>
          <h3 className="poster text-2xl">Launch your own pipe</h3>
          <p className="mt-1 text-sm text-muted">
            Nobody else's notes. The rights deal executes the same day. Regional is a town network. National is a real
            channel. Worldwide is a satellite and a prayer.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input className="field" value={netName} maxLength={36} onChange={(e) => setNetName(e.target.value)} />
            </Field>
            <Field label="Kind">
              <select
                className="field"
                value={netKind}
                onChange={(e) => setNetKind(e.target.value as "commercial" | "subscription")}
              >
                <option value="commercial">Commercial</option>
                <option value="subscription">Subscription</option>
              </select>
            </Field>
            <Field label="Size">
              <select className="field" value={netSize} onChange={(e) => setNetSize(e.target.value as NetworkSize)}>
                {NETWORK_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz === "global" ? "Worldwide" : sz === "national" ? "National" : "Regional"} ·{" "}
                    {formatMoney(NETWORK_COST[sz].cash)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="mt-2 text-xs text-subtle">
            {formatMoney(netCost.cash)} to launch. {formatMoney(netCost.monthly)} a month to keep it on.
          </p>
          <Button
            className="mt-3"
            size="sm"
            disabled={!canFoundNetwork(save, netSize)}
            onClick={() => save.foundNetwork({ name: netName, kind: netKind, size: netSize })}
          >
            Launch network · {formatMoney(netCost.cash)}
          </Button>
          {!canFoundNetwork(save, netSize) ? (
            <p className="mt-2 text-xs text-muted">Need {formatMoney(netCost.cash)} in the bank.</p>
          ) : null}
        </Panel>
      ) : (
        <p className="text-sm text-muted">
          {promo.ownerName} would have to buy a network. You book the shows that go on somebody else's pipe.
        </p>
      )}

      {save.role === "booker" ? (
        <p className="text-sm text-muted">
          {promo.ownerName} still signs the deals. A bad slot becomes a memo. A good one buys you a month of quiet.
        </p>
      ) : (
        <p className="text-sm text-muted">
          You own the rights. Clash a timeslot and the network files it. Public is prestige; commercial is rent; subscription is a number they can cancel.
        </p>
      )}

      <p className="text-xs text-subtle">
        Company bank <Money n={promo.money} />
      </p>
    </div>
  );
}
