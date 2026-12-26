import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { Field } from "@/components/game/office-bits";
import { CompanyLogo } from "@/components/game/company-logo";
import { COMPANY_OWNERS, OWNER_STYLES, SIZE_LABEL, STARTS } from "@/lib/game/booking-data";
import { PROMOTION_DEFS } from "@/lib/game/data";
import type { PlayerRole } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";

export function SetupScreen() {
  const startCompany = useGameStore((s) => s.startCompany);
  const setScreen = useGameStore((s) => s.setScreen);
  const [name, setName] = useState("Harlan");
  const [picked, setPicked] = useState(STARTS[0]!.id);

  const start = STARTS.find((s) => s.id === picked) ?? STARTS[0]!;
  const def = PROMOTION_DEFS.find((p) => p.id === start.companyId);
  const owner = COMPANY_OWNERS[start.companyId];

  const group = (role: PlayerRole) => STARTS.filter((s) => s.role === role);

  return (
    <div className="office-root">
      <div className="office-main setup-main hud-safe">
        <p className="text-xs uppercase tracking-[0.28em] text-subtle">New game</p>
        <h1 className="page-mark mt-2">Pick a company</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Owner runs the company. Booker writes the cards and answers to somebody.
        </p>

        <div className="mt-6 max-w-md">
          <Field label="Your name">
            <input
              className="field"
              value={name}
              maxLength={24}
              onChange={(e) => setName(e.target.value)}
              autoComplete="nickname"
            />
          </Field>
        </div>

        <h2 className="poster mt-8 text-2xl">Owner</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {group("owner").map((s) => (
            <StartCard key={s.id} id={s.id} active={picked === s.id} onPick={setPicked} />
          ))}
        </div>

        <h2 className="poster mt-8 text-2xl">Booker</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {group("booker").map((s) => (
            <StartCard key={s.id} id={s.id} active={picked === s.id} onPick={setPicked} />
          ))}
        </div>

        {def && owner ? (
          <Panel className="mt-6 blotter">
            <div className="flex items-start gap-3">
              <CompanyLogo promoId={def.id} name={def.shortName} size={56} />
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-widest text-subtle">
                  {start.role === "owner" ? "You own" : "You book"} · {SIZE_LABEL[def.size]}
                </p>
                <h3 className="poster mt-1 text-3xl">{def.name}</h3>
              </div>
            </div>
            <p className="mt-2 text-sm text-muted">{def.description}</p>
            <p className="mt-2 text-sm text-muted">{start.blurb}</p>
            <p className="mt-2 text-xs text-subtle">
              {start.role === "booker"
                ? `Owner ${owner.ownerName} · ${OWNER_STYLES[owner.ownerStyle].label}. ${OWNER_STYLES[owner.ownerStyle].wants}`
                : `${OWNER_STYLES[owner.ownerStyle].label}. ${OWNER_STYLES[owner.ownerStyle].wants}`}
            </p>
          </Panel>
        ) : null}

        <div className="mt-8 flex flex-col gap-3 pb-8 sm:flex-row">
          <Button
            size="lg"
            className="poster tracking-widest"
            onClick={() =>
              startCompany({
                playerName: name.trim() || (start.role === "owner" ? "The Owner" : "The Booker"),
                role: start.role,
                companyId: start.companyId,
              })
            }
          >
            Start
          </Button>
          <Button size="lg" variant="ghost" onClick={() => setScreen("fork")}>
            Back
          </Button>
        </div>
      </div>
    </div>
  );
}

function StartCard({
  id,
  active,
  onPick,
}: {
  id: string;
  active: boolean;
  onPick: (id: string) => void;
}) {
  const start = STARTS.find((s) => s.id === id)!;
  const def = PROMOTION_DEFS.find((p) => p.id === start.companyId);
  return (
    <button
      type="button"
      className={cn("start-card", active && "on")}
      onClick={() => onPick(id)}
    >
      <span className="flex items-center gap-3">
        {def ? <CompanyLogo promoId={def.id} name={def.shortName} size={40} /> : null}
        <span>
          <span className="text-xs uppercase tracking-widest text-subtle">
            {start.difficulty} · {start.role}
          </span>
          <span className="poster mt-1 block text-2xl leading-none">{start.label}</span>
        </span>
      </span>
      <span className="mt-2 block text-sm text-muted">{def?.region}</span>
    </button>
  );
}
