import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { WrestlerSprite } from "@/components/game/sprite";
import { StatBar, Tag } from "@/components/game/bits";
import { unlockAudio } from "@/components/game/audio";
import {
  bodyFeel,
  buildScene,
  fameFeel,
  laterPrompt,
  laterTitle,
  type SceneChoice,
} from "@/lib/game/scene";
import { LOOKS, STAT_LABELS } from "@/lib/game/data";
import { formatMoney, phaseLabel } from "@/lib/game/sim";
import { STAT_KEYS, type SpotId } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";

const SLOTS = [
  "absolute bottom-[5%] left-[1%] z-20 sm:left-[7%]",
  "absolute bottom-[5%] right-[1%] z-20 sm:right-[7%]",
  "absolute bottom-[16%] left-1/2 z-10 w-max -translate-x-1/2 scale-90 opacity-90",
];

export function LifeScreen() {
  const save = useGameStore();
  const player = save.wrestlers[save.playerId];
  const [talkId, setTalkId] = useState<string | null>(null);
  const [bag, setBag] = useState(false);

  useEffect(() => {
    if (!save.introSeen && save.week > 1) save.markIntro();
  }, [save.introSeen, save.week, save.markIntro]);

  useEffect(() => {
    if (!save.introSeen && save.phase === "school" && save.playerId && save.week === 1) {
      setTalkId("doc-crowe");
    }
  }, [save.introSeen, save.phase, save.playerId, save.week]);

  useEffect(() => {
    if (save.report) setTalkId(null);
  }, [save.report]);

  const scene = useMemo(
    () => buildScene(save, talkId),
    // rebuild when the lived week / room / conversation changes
    [
      save,
      talkId,
      save.week,
      save.spot,
      save.introSeen,
      save.offers.length,
      save.pendingContract,
      save.schoolProgress,
      save.money,
    ],
  );

  if (!player) return null;

  const onChoice = (choice: SceneChoice) => {
    if (choice.disabled) return;
    unlockAudio();
    const id = choice.id;
    if (id === "leave") {
      setTalkId(null);
      if (!save.introSeen) save.markIntro();
      return;
    }
    if (id === "ack") {
      save.markIntro();
      setTalkId(null);
      return;
    }
    if (id === "bag") {
      setBag(true);
      return;
    }
    if (id.startsWith("walk:")) {
      save.walkTo(id.slice(5) as SpotId);
      setTalkId(null);
      return;
    }
    if (id.startsWith("talk:")) {
      const who = id.slice(5);
      setTalkId(who);
      if (who !== "dirt" && who !== "booker") save.noteTalk(who);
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
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-bg">
      <div className="relative min-h-[46vh] flex-1 overflow-hidden sm:min-h-[56vh]">
        <img
          key={scene.bg + scene.spot}
          src={scene.bg}
          alt=""
          className="scene-bg absolute inset-0 h-full w-full object-cover"
        />
        <div className="scene-vignette pointer-events-none absolute inset-0" />
        <div className="scene-grain pointer-events-none absolute inset-0" />

        {scene.people.map((p, i) => {
          const speaking = talkId === p.id || talkId === `ask:${p.id}`;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onChoice({ id: `talk:${p.id}`, label: p.name })}
              className={cn(
                "person-slot",
                SLOTS[i] ?? SLOTS[0],
                speaking && "person-speaking",
                p.urgent && !speaking && "person-urgent",
                i === 1 ? "delay-1" : i === 2 ? "delay-2" : "delay-0",
              )}
            >
              <div className="anim-idle">
                <WrestlerSprite
                  lookId={p.lookId}
                  hue={p.hue}
                  flip={p.flip}
                  alt={p.name}
                  size={i === 2 ? 150 : 188}
                  className="h-[28vh] max-h-[240px] w-auto sm:h-[36vh]"
                />
              </div>
              <span className="nameplate">
                {p.name}
                {p.bubble ? <em>{p.bubble}</em> : null}
              </span>
            </button>
          );
        })}

        <header className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-3 sm:p-4">
          <div>
            <p className="poster text-2xl leading-none tracking-widest text-fg sm:text-3xl">IRON CIRCUIT</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-muted">
              {scene.when} · {scene.place}
            </p>
            <p className="mt-1 max-w-[18rem] text-xs text-subtle sm:max-w-sm">
              {formatMoney(save.money)} in the pocket · {bodyFeel(player)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBag(true)}
            className="min-h-11 rounded-md border border-border bg-bg/70 px-3 text-[11px] uppercase tracking-widest text-fg backdrop-blur-sm"
          >
            Bag
          </button>
        </header>

        <div className="absolute bottom-2 left-3 right-3 z-20 hidden text-[11px] uppercase tracking-[0.16em] text-muted sm:block">
          {scene.title} · {phaseLabel(save)} · {fameFeel(player)}
        </div>
      </div>

      <section className="relative z-30 border-t border-border bg-surface/95 px-3 py-3 sm:px-5">
        <div className="mx-auto max-w-3xl">
          {scene.speaker ? (
            <p className="poster text-xl tracking-widest text-accent">{scene.speaker}</p>
          ) : (
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">{scene.title}</p>
          )}
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-fg sm:text-base">{scene.text}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {scene.choices.map((c) => (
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
          {report.popDelta ? ` · fans ${report.popDelta > 0 ? "up" : "down"}` : ""}
        </p>
        <Button className="mt-5 w-full poster tracking-widest" onClick={() => save.dismissReport()}>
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
          <WrestlerSprite lookId={player.lookId} hue={player.hue} alt={player.ringName} size={140} />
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
        {player.contract?.exclusive ? (
          <p className="mt-2 text-xs text-accent">
            Exclusive {save.promotions[player.contract.promotionId]?.shortName} · {player.contract.weeksRemaining}w ·{" "}
            {formatMoney(player.contract.weeklyPay)}/wk
          </p>
        ) : (
          <p className="mt-2 text-xs text-muted">No exclusive.</p>
        )}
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
