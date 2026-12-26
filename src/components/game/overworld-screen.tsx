"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { WrestlerSprite } from "@/components/game/sprite";
import { StatBar, Tag } from "@/components/game/bits";
import { unlockAudio } from "@/components/game/audio";
import { TouchPad } from "@/components/game/touch-controls";
import { useViewport } from "@/hooks/use-viewport";
import { bodyFeel, buildScene, fameFeel, laterPrompt, laterTitle, type SceneChoice } from "@/lib/game/scene";
import { LOOKS, STAT_LABELS } from "@/lib/game/data";
import { formatMoney, phaseLabel } from "@/lib/game/sim";
import { MAPS, spawnForSave } from "@/lib/game/overworld/maps";
import { createOverworld, type InteractHit, type Prompt } from "@/lib/game/overworld/engine";
import { STAT_KEYS } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";

let activeEngine: ReturnType<typeof createOverworld> | null = null;

export function OverworldScreen() {
  const save = useGameStore();
  const player = save.wrestlers[save.playerId];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(false);
  const interactRef = useRef<(hit: InteractHit) => void>(() => {});
  const [talkId, setTalkId] = useState<string | null>(null);
  const [bag, setBag] = useState(false);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [place, setPlace] = useState(MAPS[save.mapId ?? "academy"]?.name ?? "Iron Valley");
  const [confirm, setConfirm] = useState<SceneChoice | null>(null);
  const vp = useViewport();

  pausedRef.current = Boolean(talkId || bag || save.report || confirm);

  interactRef.current = (hit: InteractHit) => {
    unlockAudio();
    if (hit.kind === "npc") {
      setTalkId(hit.id);
      if (hit.id !== "booker") useGameStore.getState().noteTalk(hit.id);
      return;
    }
    if (hit.kind === "door") return;
    const action = hit.action;
    if (action.startsWith("talk:")) {
      setTalkId(action.slice(5));
      return;
    }
    if (action.startsWith("train:") || action === "rest" || action === "hang" || action === "ring") {
      setConfirm({
        id: action === "ring" ? "ring" : action,
        label: hit.label,
        sub: hit.sub,
        accent: true,
      });
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createOverworld({
      canvas,
      getSave: () => useGameStore.getState(),
      getPaused: () => pausedRef.current,
      onPrompt: setPrompt,
      onInteract: (hit) => interactRef.current(hit),
      onRoom: (spot, title) => {
        setPlace(title);
        useGameStore.getState().setPose({ spot });
      },
      onPose: (live) => {
        useGameStore.getState().setPose({
          mapId: live.mapId,
          worldX: live.x,
          worldY: live.y,
          facing: live.facing,
        });
      },
    });
    activeEngine = engine;
    engine.start();
    return () => {
      engine.stop();
      if (activeEngine === engine) activeEngine = null;
    };
  }, []);

  const scene = talkId ? buildScene(save, talkId) : null;

  const onChoice = (choice: SceneChoice) => {
    if (choice.disabled) return;
    unlockAudio();
    const id = choice.id;
    if (id === "leave" || id === "ack") {
      setTalkId(null);
      save.markIntro();
      return;
    }
    if (id.startsWith("talk:")) {
      setTalkId(id.slice(5));
      return;
    }
    if (id.startsWith("ask:")) {
      setTalkId(id);
      return;
    }
    if (id.startsWith("train:")) {
      save.markIntro();
      save.train(id.slice(6));
      setTalkId(null);
      setConfirm(null);
      return;
    }
    if (id.startsWith("book:")) {
      save.markIntro();
      save.acceptOffer(id.slice(5));
      return;
    }
    if (id === "rest") {
      save.markIntro();
      save.rest();
    }
    if (id === "hang") {
      save.markIntro();
      save.hang();
    }
    if (id === "graduate") save.tryGraduate();
    if (id === "sign") save.signDeal();
    if (id === "pass") save.passDeal();
    setTalkId(null);
    setConfirm(null);
  };

  const onConfirm = () => {
    if (!confirm) return;
    const id = confirm.id;
    if (id === "ring") {
      const offer = save.offers[0];
      if (offer) {
        save.markIntro();
        save.acceptOffer(offer.id);
      } else {
        setTalkId("dirt");
      }
      setConfirm(null);
      return;
    }
    onChoice(confirm);
  };

  if (!player) return null;

  return (
    <div className="overworld-root relative h-dvh overflow-hidden bg-bg">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full pixelated" />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 hud-safe">
        <div className="rounded-md bg-bg/70 px-3 py-2 backdrop-blur-sm">
          <p className="poster text-xl leading-none tracking-widest text-fg sm:text-2xl">IRON CIRCUIT</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-muted">
            {place} · {phaseLabel(save)}
          </p>
          <p className="text-[11px] text-subtle">
            {formatMoney(save.money)} · {bodyFeel(player)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBag(true)}
          className="pointer-events-auto min-h-11 min-w-11 rounded-md border border-border bg-bg/70 px-3 text-[11px] uppercase tracking-widest text-fg backdrop-blur-sm"
        >
          Bag
        </button>
      </header>

      {prompt && !talkId && !confirm && !save.report ? (
        <button
          type="button"
          onClick={() => activeEngine?.tryInteract()}
          className={cn(
            "absolute left-1/2 z-20 w-[min(92vw,28rem)] -translate-x-1/2 rounded-lg border border-border bg-bg/80 px-4 py-2 text-center backdrop-blur-sm",
            vp.showTouchPad ? "bottom-36" : "bottom-8",
          )}
        >
          <p className="poster text-lg tracking-wide text-fg">{prompt.label}</p>
          <p className="text-[11px] uppercase tracking-[0.16em] text-muted">
            {vp.showTouchPad ? "Talk" : "E / Space"}
          </p>
        </button>
      ) : null}

      {!prompt && !talkId && !confirm && !save.report && !vp.showTouchPad ? (
        <p className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 text-[11px] uppercase tracking-[0.18em] text-subtle">
          WASD to walk · E to talk
        </p>
      ) : null}

      <TouchPad
        hidden={Boolean(talkId || bag || save.report || confirm)}
        onVec={(x, y) => activeEngine?.setStick(x, y)}
        onAct={() => {
          activeEngine?.tryInteract();
        }}
        actLabel="Talk"
      />

      {talkId && scene ? (
        <section className="dock-safe absolute inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-3 py-3 sm:px-5">
          <div className="mx-auto max-w-3xl">
            {scene.speaker ? (
              <p className="poster text-xl tracking-widest text-accent">{scene.speaker}</p>
            ) : (
              <p className="text-[11px] uppercase tracking-[0.2em] text-muted">{scene.title}</p>
            )}
            <p className="mt-2 max-h-28 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-fg sm:text-base">
              {scene.text}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {scene.choices
                .filter((c) => !c.id.startsWith("walk:"))
                .slice(0, 6)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={c.disabled}
                    onClick={() => onChoice(c)}
                    className={cn(
                      "min-h-12 rounded-lg border px-3 py-2 text-left transition-colors duration-150",
                      c.accent
                        ? "border-accent/50 bg-accent/15 hover:bg-accent/25"
                        : "border-border bg-raised/40 hover:border-border-strong hover:bg-raised",
                      c.disabled && "opacity-40",
                    )}
                  >
                    <span className="poster block text-base tracking-wide">{c.label}</span>
                    {c.sub ? <span className="block text-[12px] leading-snug text-muted">{c.sub}</span> : null}
                  </button>
                ))}
            </div>
          </div>
        </section>
      ) : null}

      {confirm ? (
        <div className="later-in fixed inset-0 z-40 flex items-end justify-center bg-bg/70 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-xl border border-border bg-surface p-5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">This week</p>
            <h2 className="mt-1 text-3xl">{confirm.label}</h2>
            {confirm.sub ? <p className="mt-3 text-sm text-muted">{confirm.sub}</p> : null}
            <p className="mt-2 text-xs text-subtle">This spends the week. The circuit keeps moving.</p>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1 poster tracking-widest" onClick={onConfirm}>
                Do it
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => setConfirm(null)}>
                Step back
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {save.report ? <Later /> : null}
      {bag ? <Bag onClose={() => setBag(false)} /> : null}
    </div>
  );
}

function Later() {
  const save = useGameStore();
  const report = save.report;
  if (!report) return null;
  return (
    <div className="later-in fixed inset-0 z-40 flex items-end justify-center bg-bg/80 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          {report.week} · {report.year}
        </p>
        <h2 className="mt-1 text-4xl">{laterTitle(save)}</h2>
        <p className="mt-3 text-sm leading-relaxed text-fg">{report.playerSummary}</p>
        <ul className="mt-3 space-y-1 text-sm text-muted">
          {report.headlines.slice(0, 3).map((h) => (
            <li key={h}>· {h}</li>
          ))}
        </ul>
        {report.statGains ? (
          <p className="mt-3 text-xs text-good">
            {Object.entries(report.statGains)
              .filter(([, n]) => n)
              .map(([k, n]) => `+${n} ${k}`)
              .join(" · ")}
          </p>
        ) : null}
        <p className="mt-3 text-xs tabular text-subtle">
          Pocket {formatMoney(report.moneyDelta)}
          {report.popDelta ? ` · fans ${report.popDelta > 0 ? "noticed" : "forgot a little"}` : ""}
        </p>
        <Button
          className="mt-5 w-full poster tracking-widest"
          onClick={() => {
            const s = useGameStore.getState();
            if (s.mapId === "academy" && s.phase !== "school") {
              const spawn = spawnForSave(s);
              s.setPose(spawn);
              activeEngine?.warp(spawn.mapId, spawn.worldX, spawn.worldY, spawn.facing);
            }
            s.dismissReport();
          }}
        >
          {laterPrompt(save)}
        </Button>
      </div>
    </div>
  );
}

function Bag({ onClose }: { onClose: () => void }) {
  const save = useGameStore();
  const player = save.wrestlers[save.playerId];
  if (!player) return null;
  const look = LOOKS.find((l) => l.id === player.lookId);
  const titles = Object.values(save.titles).filter((t) => t.holderId === player.id);
  return (
    <div className="later-in fixed inset-0 z-50 flex items-end justify-center bg-bg/80 p-4 sm:items-center">
      <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-surface p-5">
        <div className="flex items-start gap-4">
          <WrestlerSprite lookId={player.lookId} wrestlerId={player.id} hue={player.hue} alt={player.ringName} size={140} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">The mirror</p>
            <h2 className="text-3xl">{player.ringName}</h2>
            <p className="text-sm text-muted">
              {player.name} · {player.age} · {player.hometown}
            </p>
            <p className="mt-2 text-sm">{player.gimmick}</p>
            <p className="mt-1 text-xs text-subtle">{look?.blurb}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              <Tag tone="accent">{phaseLabel(save)}</Tag>
              <Tag>{player.alignment}</Tag>
              <Tag>{player.style}</Tag>
              {titles.map((t) => (
                <Tag key={t.id} tone="warn">
                  {t.name}
                </Tag>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted">
          {player.wins}-{player.losses}-{player.draws} · {fameFeel(player)}
        </p>
        <p className="text-sm text-muted">{bodyFeel(player)}</p>
        <p className="mt-1 text-xs text-subtle">
          Finisher {player.finisher} · {player.signature}
        </p>
        {save.phase === "school" ? (
          <div className="mt-3">
            <StatBar label="Toward walking out" value={save.schoolProgress} />
          </div>
        ) : null}
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {STAT_KEYS.map((k) => (
            <StatBar key={k} label={STAT_LABELS[k]} value={player.stats[k]} />
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button className="flex-1" onClick={onClose}>
            Close the bag
          </Button>
          <Button variant="ghost" className="text-muted" onClick={() => save.resetCareer()}>
            Retire
          </Button>
        </div>
      </div>
    </div>
  );
}
