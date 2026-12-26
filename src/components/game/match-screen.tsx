import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { WalkSprite } from "@/components/game/sprite";
import { LimitBar, StatBar, Tag } from "@/components/game/bits";
import { ChampionshipBelt, isTagBelt } from "@/components/game/championship-belt";
import { playBell, playCrowd, playHit, playWin, unlockAudio } from "@/components/game/audio";
import { COMMANDS, battleSkills } from "@/lib/game/data";
import { TUTORIAL_HINTS, matchRatingLabel } from "@/lib/game/combat";
import type { BattleCommand, BattleSkill, CombatMove, MatchAnim, MatchFighter, Wrestler } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useViewport } from "@/hooks/use-viewport";
import { useGameStore } from "@/store/game-store";
import { StarCallScreen, StarPromoScreen } from "@/components/game/star-call-screen";

export function MatchScreen() {
  const match = useGameStore((s) => s.match);
  const wrestlers = useGameStore((s) => s.wrestlers);
  const titles = useGameStore((s) => s.titles);
  const playMove = useGameStore((s) => s.playMove);
  const resolveAiTurn = useGameStore((s) => s.resolveAiTurn);
  const clearAnim = useGameStore((s) => s.clearAnim);
  const finishMatch = useGameStore((s) => s.finishMatch);
  const vp = useViewport();

  const [menu, setMenu] = useState<BattleCommand | "root">("root");
  const [cursor, setCursor] = useState(0);
  const [coachOff, setCoachOff] = useState(false);

  useEffect(() => {
    if (useGameStore.getState().match?.call || useGameStore.getState().match?.promo) return;
    unlockAudio();
    playBell();
  }, []);

  useEffect(() => {
    if (!match || match.call || match.promo) return;
    if (match.anim.kind === "hit" || match.anim.kind === "charge" || match.anim.kind === "finisher") {
      playHit();
    }
    if (match.anim.kind === "kickout") playCrowd();
    if (match.over && match.anim.kind === "pin") playWin();

    if (match.waiting || (match.turn === "opponent" && !match.over)) {
      const delay = match.tutorial && !match.tutorial.dismissed && match.tutorial.step < 2 ? 1100 : 720;
      const t = window.setTimeout(() => resolveAiTurn(), delay);
      return () => window.clearTimeout(t);
    }
    if (match.anim.kind !== "idle" && !match.over) {
      const t = window.setTimeout(() => clearAnim(), 480);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [match?.log.length, match?.waiting, match?.over, match?.anim.kind, clearAnim, resolveAiTurn, match]);

  useEffect(() => {
    if (match?.turn === "player") {
      setMenu("root");
      setCursor(0);
    }
  }, [match?.turn, match?.log.length]);

  const player = match ? wrestlers[match.player.wrestlerId] : undefined;
  const opp = match ? wrestlers[match.opponent.wrestlerId] : undefined;
  const skills = useMemo(() => (player ? battleSkills(player) : []), [player]);
  const locked = !match || match.turn !== "player" || match.waiting || match.over;
  const items = menu === "root" ? COMMANDS : skills.filter((s) => s.command === menu);
  const playerLimit = (match?.player.momentum ?? 0) >= 100;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!match || match.over || match.call || match.promo || locked) return;
      const codes = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", "Space", "Escape", "Backspace", "KeyX", "KeyZ"];
      if (codes.includes(e.code) || /^Digit[1-4]$/.test(e.code)) e.preventDefault();
      if (e.code === "Escape" || e.code === "Backspace" || e.code === "KeyX" || e.code === "ArrowLeft") {
        if (menu !== "root") {
          setMenu("root");
          setCursor(0);
        }
        return;
      }
      if (e.code === "ArrowUp") {
        setCursor((c) => (c - 1 + items.length) % Math.max(items.length, 1));
        return;
      }
      if (e.code === "ArrowDown") {
        setCursor((c) => (c + 1) % Math.max(items.length, 1));
        return;
      }
      if (e.code === "Enter" || e.code === "Space" || e.code === "KeyZ" || e.code === "ArrowRight") {
        if (menu === "root") {
          const cmd = COMMANDS[cursor];
          if (cmd) {
            setMenu(cmd.id);
            setCursor(0);
          }
          return;
        }
        const skill = skills.filter((s) => s.command === menu)[cursor];
        if (!skill) return;
        if (skill.needsMomentum && (match.player.momentum ?? 0) < 100) return;
        if (skill.id === "pin" && match.player.stamina < 4) return;
        playMove(skill.id);
        return;
      }
      const digit = e.code.match(/^Digit([1-4])$/);
      if (digit) {
        const index = Number(digit[1]) - 1;
        if (menu === "root") {
          const cmd = COMMANDS[index];
          if (cmd) {
            setMenu(cmd.id);
            setCursor(0);
          }
          return;
        }
        const skill = skills.filter((s) => s.command === menu)[index];
        if (skill) playMove(skill.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match, locked, menu, cursor, items.length, skills, playMove]);

  const mode = useGameStore((s) => s.mode);
  if (mode === "superstar" && match?.promo) {
    const speaker = wrestlers[match.player.wrestlerId];
    if (!speaker) return null;
    return <StarPromoScreen match={match} you={speaker} />;
  }
  if (!match || !player || !opp) return null;
  if (mode === "superstar") {
    if (!match.call) return null;
    return <StarCallScreen match={match} you={player} opp={opp} />;
  }
  const title = match.titleId ? titles[match.titleId] : null;
  const hitting = match.anim.kind !== "idle" && match.anim.kind !== "taunt" && match.anim.kind !== "hold";

  const choose = (skill: BattleSkill) => {
    if (locked) return;
    if (skill.needsMomentum && (match.player.momentum ?? 0) < 100) return;
    playMove(skill.id as CombatMove);
  };

  const openCommand = (id: BattleCommand) => {
    if (locked) return;
    setMenu(id);
    setCursor(0);
  };

  const spriteSize = vp.isCover ? 118 : vp.isCompact ? 148 : 188;
  const tutorial = match.tutorial && !match.tutorial.dismissed && !coachOff ? match.tutorial : null;
  const hintCmd: BattleCommand | null =
    tutorial && tutorial.step === 0
      ? "fight"
      : tutorial && tutorial.step === 1
        ? "skill"
        : tutorial && tutorial.step === 2
          ? "psych"
          : tutorial && tutorial.step === 3
            ? "finish"
            : null;

  return (
    <div className="match-root bg-bg">
      <div className={cn("match-ring", hitting && "anim-ring-hit")}>
        <img
          src="/sprites/bg/ring.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover pixelated"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-transparent to-bg/40" />
        <img
          src="/sprites/wrestlers/referee.png"
          alt=""
          className="pixelated absolute bottom-[18%] left-1/2 w-14 -translate-x-1/2 opacity-80 sm:w-20"
        />
        <FighterVis
          side="player"
          wrestler={player}
          fighter={match.player}
          anim={match.anim}
          size={spriteSize}
        />
        <FighterVis
          side="opponent"
          wrestler={opp}
          fighter={match.opponent}
          anim={match.anim}
          size={spriteSize}
        />
        {match.anim.impact > 0 ? (
          <img
            src={`/sprites/fx/impact-${match.anim.impact}.png`}
            alt=""
            className="anim-impact pixelated pointer-events-none absolute left-1/2 top-[58%] w-20 sm:w-32"
          />
        ) : null}
        <div className="match-hud">
          <Nameplate w={player} f={match.player} align="left" compact={vp.isNarrow || vp.isCover} />
          <div className="min-w-0 text-center">
            <p className="poster text-base leading-none text-fg sm:text-2xl">{match.showName}</p>
            {title ? (
              <div className="match-belt">
                <ChampionshipBelt
                  promoId={title.promotionId}
                  name={title.name}
                  size={vp.isNarrow || vp.isCover ? "sm" : "md"}
                  pair={isTagBelt(title.division)}
                />
                <p className="match-belt-name">{title.name}</p>
              </div>
            ) : (
              <Tag>{match.stipulation}</Tag>
            )}
          </div>
          <Nameplate w={opp} f={match.opponent} align="right" compact={vp.isNarrow || vp.isCover} />
        </div>
        <div className="absolute bottom-2 left-1/2 w-[min(92%,18rem)] -translate-x-1/2">
          <StatBar label="Crowd" value={match.crowd} tone={match.crowd > 70 ? "warn" : "accent"} />
        </div>
        {tutorial ? (
          <div className="coach-box">
            <WalkSprite lookId="veteran" wrestlerId="doc-crowe" facing="down" size={52} animate alt="Doc Crowe" />
            <div className="min-w-0 flex-1">
              <p className="poster text-sm tracking-widest text-accent">DOC CROWE</p>
              <p className="text-sm leading-snug text-fg">{TUTORIAL_HINTS[tutorial.step]}</p>
            </div>
            <button type="button" className="text-[11px] uppercase tracking-widest text-muted" onClick={() => setCoachOff(true)}>
              Skip
            </button>
          </div>
        ) : null}
      </div>

      <div className="match-dock">
        {vp.isCover ? (
          <div className="rounded-md border border-border bg-surface px-3 py-2">
            {match.log.slice(-2).map((l) => (
              <p key={l.id} className="line-clamp-2 text-xs text-fg">
                {l.text}
              </p>
            ))}
          </div>
        ) : null}
        <div className="ff-window match-commands">
          <p className="text-[11px] uppercase tracking-widest text-muted">
            {locked
              ? match.over
                ? "Decision"
                : "Their turn"
              : menu === "root"
                ? `Command · gas ${Math.round(match.player.stamina)}`
                : COMMANDS.find((c) => c.id === menu)?.label}
          </p>
          {menu !== "root" ? (
            <button
              type="button"
              className="ff-row"
              onClick={() => {
                setMenu("root");
                setCursor(0);
              }}
            >
              <span className="ff-cursor opacity-0" />
              <span className="poster text-base">Back</span>
            </button>
          ) : null}
          {menu === "root"
            ? COMMANDS.map((cmd, i) => (
                <button
                  key={cmd.id}
                  type="button"
                  disabled={locked}
                  onClick={() => openCommand(cmd.id)}
                  className={cn("ff-row", !locked && cursor === i && "ff-row-on", hintCmd === cmd.id && "ff-hint")}
                >
                  <span className={cn("ff-cursor", cursor !== i && "opacity-0")} />
                  <span className="min-w-0 flex-1 text-left">
                    <span className="poster block text-lg leading-none tracking-wide">
                      {cmd.label}
                      {cmd.id === "finish" && playerLimit ? " · LIMIT" : ""}
                      {hintCmd === cmd.id ? " · Doc" : ""}
                    </span>
                    <span className="block text-[11px] leading-snug text-muted">{cmd.hint}</span>
                  </span>
                </button>
              ))
            : skills
                .filter((s) => s.command === menu)
                .map((skill, i) => {
                  const blocked =
                    locked ||
                    (skill.needsMomentum && (match.player.momentum ?? 0) < 100) ||
                    (skill.id === "pin" && match.player.stamina < 4);
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      disabled={blocked}
                      onClick={() => choose(skill)}
                      className={cn(
                        "ff-row",
                        !locked && cursor === i && "ff-row-on",
                        skill.needsMomentum && playerLimit && "ff-limit",
                      )}
                    >
                      <span className={cn("ff-cursor", cursor !== i && "opacity-0")} />
                      <span className="min-w-0 flex-1 text-left">
                        <span className="poster block text-lg leading-none tracking-wide">{skill.label}</span>
                        <span className="block text-[11px] leading-snug text-muted">
                          {skill.needsMomentum ? "Limit · spends Momentum" : `${skill.hint} · ${skill.stamina} gas`}
                        </span>
                      </span>
                    </button>
                  );
                })}
          {menu === "finish" && match.bookedFinish === "draw" ? (
            <button
              type="button"
              disabled={locked}
              onClick={() => playMove("draw")}
              className={cn("ff-row", !locked && "ff-row-on")}
            >
              <span className="ff-cursor" />
              <span className="min-w-0 flex-1 text-left">
                <span className="poster block text-lg leading-none tracking-wide">Time-limit draw</span>
                <span className="block text-xs leading-snug text-muted">The finish they asked for. Work it first.</span>
              </span>
            </button>
          ) : null}
        </div>
        <div className="ff-window match-log">
          <p className="text-[11px] uppercase tracking-widest text-muted">Commentary</p>
          <ul className="mt-2 space-y-2 text-sm">
            {match.log.slice(vp.isCover ? -3 : -6).map((l) => (
              <li
                key={l.id}
                className={cn(
                  l.beat === "big" && "text-fg",
                  l.beat === "good" && "text-good",
                  l.beat === "bad" && "text-danger",
                  l.beat === "neutral" && "text-muted",
                )}
              >
                {l.text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {match.over ? (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-bg/70 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-xl border border-border bg-surface p-5">
            <p className="text-[11px] uppercase tracking-widest text-muted">Decision</p>
            <h2 className="mt-1 text-4xl">
              {match.winnerId === player.id ? "You go over" : match.winnerId ? "You did the job" : "A draw"}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {matchRatingLabel(match.quality)} · {match.finish ?? "draw"} · crowd {Math.round(match.crowd)}
            </p>
            <p className="mt-1 text-sm text-muted">Pay {match.payday ? `$${match.payday}` : "experience"}</p>
            <Button className="mt-5 w-full poster tracking-widest" onClick={finishMatch}>
              Go to the back
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Nameplate({
  w,
  f,
  align,
  compact,
}: {
  w: { ringName: string; alignment: string };
  f: MatchFighter;
  align: "left" | "right";
  compact?: boolean;
}) {
  return (
    <div className={cn("ff-window max-w-[44%] p-1.5 sm:p-2", align === "right" && "text-right")}>
      <p className="poster text-base leading-none text-fg sm:text-xl">{w.ringName}</p>
      {compact ? null : <p className="text-[10px] uppercase tracking-widest text-muted">{w.alignment}</p>}
      <div className="mt-1 space-y-0.5">
        <StatBar label="Body" value={f.health} tone={f.health < 30 ? "danger" : "good"} />
        {compact ? null : <StatBar label="Gas" value={f.stamina} tone="fg" />}
        <LimitBar value={f.momentum ?? 0} />
      </div>
    </div>
  );
}

function FighterVis({
  side,
  wrestler,
  fighter,
  anim,
  size,
}: {
  side: "player" | "opponent";
  wrestler: Wrestler;
  fighter: { health: number; dazed: boolean };
  anim: MatchAnim;
  size: number;
}) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 120);
    return () => window.clearInterval(id);
  }, []);
  const isActor = anim.actor === side;
  const charging = isActor && (anim.kind === "charge" || anim.kind === "finisher" || anim.kind === "pin");
  const hitting =
    !isActor && (anim.kind === "hit" || anim.kind === "charge" || anim.kind === "finisher" || anim.kind === "reverse");
  const pinning = isActor && anim.kind === "pin";
  const taunt = isActor && anim.kind === "taunt";
  const holding = isActor && anim.kind === "hold";
  const kick = anim.kind === "kickout";
  const facing = side === "player" ? "right" : "left";
  let frame = tick % 2 === 0 ? 0 : 2;
  if (charging || (isActor && anim.kind === "finisher")) frame = tick % 4;
  else if (hitting || kick) frame = 1;
  else if (holding) frame = 2;
  else if (taunt) frame = tick % 2 === 0 ? 0 : 3;
  const pos =
    side === "player"
      ? charging
        ? "left-[30%]"
        : "left-[8%]"
      : charging
        ? "right-[30%]"
        : "right-[8%]";
  return (
    <div
      className={cn(
        "absolute bottom-[9%] transition-all duration-300",
        pos,
        hitting && "anim-hit",
        kick && !isActor && "anim-kickout",
        fighter.dazed && "opacity-80",
        pinning && "fighter-pin",
        isActor && anim.kind === "finisher" && "fighter-limit",
      )}
    >
      <div className={cn(!(hitting || charging) && "anim-idle")}>
        <WalkSprite
          lookId={wrestler.lookId}
          wrestlerId={wrestler.id}
          hue={wrestler.hue}
          facing={facing}
          frame={frame}
          alt={wrestler.ringName}
          size={size}
        />
      </div>
    </div>
  );
}
