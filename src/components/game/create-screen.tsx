import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { WrestlerSprite } from "@/components/game/sprite";
import { Panel, StatBar, Tag } from "@/components/game/bits";
import {
  FINISHERS,
  GIMMICKS,
  HOMETOWNS,
  LOOKS,
  SIGNATURES,
  STAT_LABELS,
  STYLE_DEFAULTS,
  emptyDraft,
  mergedStats,
} from "@/lib/game/data";
import { STAT_KEYS, type Alignment, type CreateDraft, type StatKey, type Style } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";

const STEPS = ["Name", "Look", "Style", "Finish"] as const;

export function CreateScreen() {
  const newCareer = useGameStore((s) => s.newCareer);
  const setScreen = useGameStore((s) => s.setScreen);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<CreateDraft>(emptyDraft);
  const spent = Object.values(draft.flex).reduce((a, b) => a + Math.max(0, b ?? 0), 0);
  const stats = useMemo(() => mergedStats(draft.style, draft.flex), [draft.style, draft.flex]);
  const remaining = 8 - spent;

  const canNext =
    step === 0
      ? draft.name.trim().length > 1 && draft.ringName.trim().length > 1
      : step === 3
        ? draft.finisher.trim().length > 1
        : true;

  return (
    <div className="min-h-dvh bg-bg px-4 py-6 hud-safe sm:px-8">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          className="text-xs uppercase tracking-widest text-muted hover:text-fg"
          onClick={() => setScreen("title")}
        >
          Back
        </button>
        <h1 className="mt-3 text-4xl sm:text-5xl">Create a worker</h1>
        <div className="mt-4 flex gap-2">
          {STEPS.map((label, i) => (
            <span
              key={label}
              className={cn(
                "text-[11px] uppercase tracking-widest",
                i === step ? "text-accent" : i < step ? "text-fg" : "text-subtle",
              )}
            >
              {label}
            </span>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_280px]">
          <Panel className="min-h-80">
            {step === 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Legal name">
                  <input
                    className="field"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="Jordan Hale"
                    maxLength={28}
                  />
                </Field>
                <Field label="Ring name">
                  <input
                    className="field"
                    value={draft.ringName}
                    onChange={(e) => setDraft({ ...draft, ringName: e.target.value })}
                    placeholder="The Circuit"
                    maxLength={28}
                  />
                </Field>
                <Field label="Hometown">
                  <select
                    className="field"
                    value={draft.hometown}
                    onChange={(e) => setDraft({ ...draft, hometown: e.target.value })}
                  >
                    {HOMETOWNS.map((h) => (
                      <option key={h}>{h}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Gimmick">
                  <select
                    className="field"
                    value={draft.gimmick}
                    onChange={(e) => setDraft({ ...draft, gimmick: e.target.value })}
                  >
                    {GIMMICKS.map((h) => (
                      <option key={h}>{h}</option>
                    ))}
                  </select>
                </Field>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {LOOKS.map((look) => (
                  <button
                    type="button"
                    key={look.id}
                    onClick={() => setDraft({ ...draft, lookId: look.id })}
                    className={cn(
                      "rounded-lg border bg-raised/60 p-2 text-left transition-colors",
                      draft.lookId === look.id ? "border-accent" : "border-border hover:border-border-strong",
                    )}
                  >
                    <WrestlerSprite
                      lookId={look.id}
                      alt={look.label}
                      size={120}
                      animate={draft.lookId === look.id}
                      className="mx-auto"
                    />
                    <p className="poster mt-1 text-sm">{look.label}</p>
                    <p className="text-[11px] leading-snug text-muted">{look.blurb}</p>
                  </button>
                ))}
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-5">
                <div>
                  <p className="mb-2 text-[11px] uppercase tracking-widest text-muted">Style</p>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(STYLE_DEFAULTS) as Style[]).map((st) => (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setDraft({ ...draft, style: st, flex: {}, finisher: FINISHERS[st][0]!, signature: SIGNATURES[st][0]! })}
                        className={cn(
                          "rounded-full border px-3 py-2 text-xs uppercase tracking-wide",
                          draft.style === st ? "border-accent bg-accent text-accent-fg" : "border-border text-muted",
                        )}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[11px] uppercase tracking-widest text-muted">Alignment</p>
                  <div className="flex flex-wrap gap-2">
                    {(["face", "heel", "tweener"] as Alignment[]).map((al) => (
                      <button
                        type="button"
                        key={al}
                        onClick={() => setDraft({ ...draft, alignment: al })}
                        className={cn(
                          "rounded-full border px-3 py-2 text-xs uppercase tracking-wide",
                          draft.alignment === al ? "border-fg bg-fg text-bg" : "border-border text-muted",
                        )}
                      >
                        {al}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-2 flex justify-between text-[11px] uppercase tracking-widest text-muted">
                    <span>Flex points</span>
                    <span className="tabular text-fg">{remaining} left</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {STAT_KEYS.map((key) => (
                      <div key={key} className="flex items-center gap-2">
                        <div className="flex-1">
                          <StatBar label={STAT_LABELS[key]} value={stats[key]} />
                        </div>
                        <button
                          type="button"
                          className="min-h-9 min-w-9 rounded-md border border-border"
                          disabled={(draft.flex[key] ?? 0) <= 0}
                          onClick={() => bump(setDraft, draft, key, -1)}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          className="min-h-9 min-w-9 rounded-md border border-border"
                          disabled={remaining <= 0 || stats[key] >= 90}
                          onClick={() => bump(setDraft, draft, key, 1)}
                        >
                          +
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Finisher">
                  <input
                    className="field"
                    value={draft.finisher}
                    onChange={(e) => setDraft({ ...draft, finisher: e.target.value })}
                    maxLength={32}
                  />
                  <div className="mt-2 flex flex-wrap gap-1">
                    {FINISHERS[draft.style].map((f) => (
                      <button
                        type="button"
                        key={f}
                        className="rounded-full border border-border px-2 py-1 text-[11px] text-muted hover:text-fg"
                        onClick={() => setDraft({ ...draft, finisher: f })}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Signature">
                  <input
                    className="field"
                    value={draft.signature}
                    onChange={(e) => setDraft({ ...draft, signature: e.target.value })}
                    maxLength={32}
                  />
                </Field>
                <p className="sm:col-span-2 text-sm text-muted">
                  You start on the gym floor at Iron Valley. Graduate, then work the independents.
                </p>
              </div>
            ) : null}
          </Panel>

          <Panel>
            <WrestlerSprite lookId={draft.lookId} alt={draft.ringName || "Worker"} size={160} className="mx-auto" animate />
            <h2 className="mt-2 text-2xl">{draft.ringName || "Unnamed"}</h2>
            <p className="text-xs text-muted">{draft.name || "Legal name pending"}</p>
            <div className="mt-3 flex flex-wrap gap-1">
              <Tag tone="accent">{draft.style}</Tag>
              <Tag>{draft.alignment}</Tag>
            </div>
            <p className="mt-3 text-sm text-muted">{draft.gimmick}</p>
            <p className="mt-1 text-xs text-subtle">{draft.hometown}</p>
          </Panel>
        </div>

        <div className="mt-6 flex justify-between gap-3">
          <Button variant="outline" onClick={() => (step === 0 ? setScreen("title") : setStep(step - 1))}>
            Back
          </Button>
          {step < 3 ? (
            <Button disabled={!canNext} onClick={() => setStep(step + 1)}>
              Next
            </Button>
          ) : (
            <Button
              variant="accent"
              disabled={!canNext}
              onClick={() => newCareer(draft)}
              className="poster tracking-widest"
            >
              Sign the waiver
            </Button>
          )}
        </div>
      </div>
      <style>{`
        .field {
          width: 100%;
          min-height: 44px;
          border-radius: 8px;
          border: 1px solid var(--color-border);
          background: var(--color-inset);
          color: var(--color-fg);
          padding: 0 12px;
        }
        .field:focus { outline: 2px solid color-mix(in oklab, var(--color-accent) 70%, transparent); }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] uppercase tracking-widest text-muted">{label}</span>
      {children}
    </label>
  );
}

function bump(
  setDraft: (d: CreateDraft) => void,
  draft: CreateDraft,
  key: StatKey,
  dir: 1 | -1,
) {
  const cur = draft.flex[key] ?? 0;
  const spent = Object.values(draft.flex).reduce((a, b) => a + Math.max(0, b ?? 0), 0);
  if (dir === 1 && spent >= 8) return;
  if (dir === -1 && cur <= 0) return;
  setDraft({ ...draft, flex: { ...draft.flex, [key]: cur + dir } });
}
