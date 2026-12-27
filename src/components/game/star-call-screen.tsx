import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { WorkerPortrait } from "@/components/game/portrait";
import { CompanyLogo } from "@/components/game/company-logo";
import { StatBar } from "@/components/game/bits";
import { playBell, unlockAudio } from "@/components/game/audio";
import { matchRatingLabel } from "@/lib/game/combat";
import type { CallChoice, ExecutionStance, LiveCall, MatchState, RingAct, SpotCard, Wrestler } from "@/lib/game/types";
import { LINE_LABEL } from "@/lib/game/superstar";
import { beatJob, opponentIntent, voltageWord } from "@/lib/game/star-call";
import { MoveStage } from "@/components/game/move-stage";
import { CardArt } from "@/components/game/card-art";
import { archetypeLabel, archetypeOf, keyTalent } from "@/lib/game/key-talent";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";

const ACT_SHORT: Record<RingAct | "finish", string> = {
  shine: "Shine",
  cutoff: "Cutoff",
  heat: "Heat",
  hope: "Hope",
  comeback: "Comeback",
  false: "False finish",
  finish: "The finish",
};

const CAT_TAG: Record<SpotCard["category"], string> = {
  chain: "Chain",
  limb: "Target limb",
  "heat-tactic": "Heat",
  "high-spot": "High spot",
  signature: "Signature",
  "rest-hold": "Rest hold",
};

const STANCE_ORDER: { id: ExecutionStance; name: string; sub: string }[] = [
  { id: "work-light", name: "Work safe", sub: "Protect" },
  { id: "by-the-book", name: "By the book", sub: "As called" },
  { id: "lay-it-in", name: "Lay it in", sub: "Work snug" },
];

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function limbName(limb: LiveCall["limb"]) {
  if (limb === "knee") return "Knee";
  if (limb === "back") return "Back";
  if (limb === "ribs") return "Ribs";
  return "Arm";
}

function alignPill(alignment: Wrestler["alignment"]) {
  if (alignment === "heel") return "Heel";
  if (alignment === "tweener") return "Tweener";
  return "Babyface";
}

function stylePill(style: Wrestler["style"]) {
  if (style === "powerhouse") return "Power";
  if (style === "technician") return "Technical";
  if (style === "highflyer") return "Flying";
  if (style === "brawler") return "Brawler";
  return "All-rounder";
}

function showTier(call: LiveCall) {
  if (call.place === "class") return "Class spar";
  if (call.showKind === "event") return "PPV / Supershow";
  if (call.showKind === "tv") return "TV taping";
  return "House show";
}

function slotBadge(slot: LiveCall["cardSlot"]) {
  if (slot === "curtain-jerker") return "Curtain jerker";
  if (slot === "popcorn-slot") return "Popcorn slot";
  if (slot === "semi-main") return "Semi-main";
  if (slot === "main-event") return "Main event";
  return "Midcard";
}

function stipBadge(stip: LiveCall["starStip"]) {
  if (stip === "no-dq") return "No DQ";
  if (stip === "cage") return "Steel cage";
  if (stip === "submission") return "Submission";
  if (stip === "iron-man") return "Iron man";
  if (stip === "loser-leaves-town") return "Loser leaves town";
  return "Standard rules";
}

function callOf(call: LiveCall, kind: string | undefined) {
  if (kind === "call") return "Your call";
  if (call.caller === "them") return "Opponent's call";
  return "Scripted by agent";
}

function cardMath(call: LiveCall, card: SpotCard, you: Wrestler) {
  const act = call.beats[call.cursor]?.act ?? "heat";
  const stance = call.stance === "lay-it-in" || call.stance === "work-light" ? call.stance : "by-the-book";
  let wind = card.windCost;
  let volt = card.voltageDelta;
  let botch = card.botchChance;
  if (stance === "lay-it-in") {
    wind += 6;
    volt = Math.round(volt * 1.35);
    botch += 0.12;
  } else if (stance === "work-light") {
    wind -= 4;
    if (act === "heat") wind -= 4;
    volt = Math.round(volt * 0.8);
    botch -= 0.15;
  }
  if ((act === "hope" || act === "comeback") && (call.coil ?? 0) > 0) volt = Math.round(volt * 1.5 + (call.coil ?? 0) * 2);
  if (you.experience < 8) botch += 0.06;
  if ((call.wind ?? 80) < 42) botch += 0.1;
  if ((call.wind ?? 80) < 36) botch += 0.08;
  if (act === "false") botch -= 0.04 * (call.limbStacks ?? 0);
  botch = clamp(botch, 0.02, 0.72);
  return { wind, volt, botch, act };
}

function splitLine(line: string) {
  const cut = line.indexOf(": ");
  const speaker = cut > 0 && cut < 42 ? line.slice(0, cut) : null;
  const rest = speaker ? line.slice(cut + 2) : line;
  return { speaker, rest };
}

function FeedLine({ line, call }: { line: string; call: LiveCall }) {
  const { speaker, rest } = splitLine(line);
  if (!speaker || speaker === "RING" || speaker === "SPOT") {
    return (
      <article className="rounded-md border border-border-strong bg-raised px-3 py-2">
        <p className="text-[10px] uppercase tracking-widest text-subtle">Ring</p>
        <p className="mt-1 text-sm text-fg">{speaker ? rest : line}</p>
      </article>
    );
  }
  if (speaker === "CROWD") {
    return <p className="px-1 text-center text-xs uppercase tracking-widest text-warn">{rest}</p>;
  }
  const trainer = call.place === "class";
  const role = trainer ? "Trainer" : speaker === call.color ? "Color" : "PBP";
  const color = role === "Color";
  return (
    <article className={cn("rounded-md border px-3 py-2", color ? "border-border bg-inset" : "border-border bg-surface")}>
      <p className="text-[10px] uppercase tracking-widest text-subtle">
        [{role}] {speaker}
      </p>
      <p className="mt-1 text-sm text-fg">{rest}</p>
    </article>
  );
}

function GasTank({ wind, taped }: { wind: number; taped: boolean }) {
  const blown = wind < 36;
  const cap = taped ? 62 : 100;
  return (
    <div className={cn("mt-2", blown && "animate-pulse")}>
      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-widest">
        <span className="text-subtle">Your gas</span>
        <span className={blown ? "text-danger" : "text-muted"}>
          {wind}/{cap}
          {blown ? " · Gassed / Blown up" : ""}
        </span>
      </div>
      <div className="relative mt-1 h-2.5 overflow-hidden rounded-sm bg-inset">
        <div className={cn("h-full", blown ? "bg-danger" : "bg-good")} style={{ width: `${Math.max(0, Math.min(100, wind))}%` }} />
        <div className="absolute inset-y-0 w-px bg-danger" style={{ left: "36%" }} />
      </div>
      <p className="mt-0.5 text-right text-[10px] uppercase tracking-widest text-danger">Blow-up line</p>
    </div>
  );
}

function LimbPips({ stacks }: { stacks: number }) {
  return (
    <div className="mt-1 flex gap-1" aria-label={`${stacks} of 4 limb stacks`}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={cn("h-2.5 w-3 rounded-[2px]", i < stacks ? "bg-belt" : "bg-inset")} />
      ))}
    </div>
  );
}

function clockStamp(mins: number) {
  const total = Math.max(0, Math.round(mins * 60));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ringPos(call: LiveCall) {
  const p = call.position;
  if (p === "corner" || p === "ropes" || p === "apron" || p === "floor" || p === "top-rope") return p;
  return "center" as const;
}

const TOKEN_AT: Record<ReturnType<typeof ringPos>, { you: [number, number]; opp: [number, number] }> = {
  center: { you: [40, 48], opp: [58, 54] },
  corner: { you: [30, 32], opp: [16, 22] },
  ropes: { you: [66, 46], opp: [80, 54] },
  apron: { you: [38, 74], opp: [58, 78] },
  floor: { you: [14, 84], opp: [30, 88] },
  "top-rope": { you: [40, 26], opp: [58, 18] },
};

function phaseCall(call: LiveCall) {
  if (call.phase === "finish" || call.phase === "over") return "THE FINISH";
  if (call.goingHome) return "GOING HOME — CLOSING STRETCH!";
  const act = call.beats[call.cursor]?.act;
  if (act === "heat" || act === "cutoff") return "WORKING THE HEAT";
  if (act === "hope") return "HOPE SPOT";
  if (act === "comeback") return "THE COMEBACK";
  if (act === "false") return "NEAR-FALLS";
  return "OPENING FEEL-OUT";
}

function controlWord(call: LiveCall) {
  if (call.control === "you") return "WORKING ON TOP (OFFENSE)";
  if (call.control === "opponent") return "SELLING UNDERNEATH (HEAT)";
  return "50/50 STANDOFF";
}

function statePill(state: LiveCall["opponentState"]) {
  if (state === "grounded") return "GROUNDED";
  if (state === "cornered") return "CORNERED";
  if (state === "dazed") return "DAZED";
  if (state === "standing") return "STANDING";
  return "FRESH";
}

function fireNote(flow: SpotCard["flow"]) {
  if (flow === "bump") return "Fire +25";
  if (flow === "sell-limb") return "Fire +20";
  if (flow === "hope") return "Fire 60 reverses";
  if (flow === "fire-up") return "Spends fire 80";
  if (flow === "no-sell") return "No fire";
  return null;
}

function attackLine(call: LiveCall, opp: Wrestler) {
  for (let i = call.revealed.length - 1; i >= 0; i--) {
    const line = call.revealed[i] ?? "";
    if (line.startsWith("RING: ")) return line.slice(6);
  }
  return `${opp.ringName} has the match.`;
}

function RingToken({
  wrestler,
  left,
  top,
  down,
  mark,
  pill,
  dazed,
  onTop,
}: {
  wrestler: Wrestler;
  left: number;
  top: number;
  down?: boolean;
  mark: string;
  pill?: string;
  dazed?: boolean;
  onTop?: boolean;
}) {
  return (
    <div className="absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: `${left}%`, top: `${down ? Math.min(92, top + 8) : top}%` }}>
      <div className={cn("flex flex-col items-center", down ? "opacity-80" : "ring-token-live", dazed && "ring-token-dazed", onTop && !dazed && "rounded-sm ring-2 ring-belt")}>
        <WorkerPortrait wrestler={wrestler} size={26} />
        <span className={cn("mt-0.5 max-w-16 truncate text-center text-[8px] uppercase tracking-widest", onTop ? "text-belt" : "text-fg")}>{mark}</span>
        {pill ? (
          <span className={cn("mt-0.5 max-w-20 truncate rounded-sm px-1 text-center text-[8px] uppercase tracking-widest", dazed ? "bg-belt text-bg" : "bg-inset text-muted")}>{pill}</span>
        ) : null}
      </div>
    </div>
  );
}

function RingBoard({ call, you, opp, stacks, chemLabel }: { call: LiveCall; you: Wrestler; opp: Wrestler; stacks: number; chemLabel: string }) {
  const at = TOKEN_AT[ringPos(call)];
  const control = call.control || "fifty-fifty";
  const dazed = call.opponentState === "dazed";
  const grounded = call.opponentState === "grounded";
  const booked = call.bookedMinutes ?? call.minutes;
  const youMark = control === "you" ? "YOU · ON TOP" : control === "opponent" ? "YOU · SELLING" : "YOU · 50/50";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="poster text-sm leading-none">
          {clockStamp(call.elapsedMinutes ?? 0)} / {clockStamp(booked)} <span className="text-[10px] tracking-widest text-muted">BOOKED</span>
        </p>
        <p className={cn("text-right text-[10px] uppercase tracking-widest", call.goingHome ? "fire-ready" : "text-muted")}>{phaseCall(call)}</p>
      </div>
      <div className="ring-board relative mt-1 aspect-[320/168] w-full rounded-md border border-border bg-[#120f0c]">
        <svg viewBox="0 0 320 168" className="h-full w-full" aria-hidden>
          <rect width="320" height="168" fill="#120f0c" />
          <rect x="36" y="28" width="248" height="118" rx="3" fill="#241e18" />
          <rect x="52" y="40" width="216" height="96" fill="none" stroke="#8d3a32" strokeWidth="3" />
          <rect x="60" y="48" width="200" height="80" fill="none" stroke="#efece6" strokeWidth="2" />
          <rect x="68" y="56" width="184" height="64" fill="#1a1612" stroke="#3d4e63" strokeWidth="3" />
          <rect x="46" y="34" width="12" height="12" fill="#d1b06a" />
          <rect x="262" y="34" width="12" height="12" fill="#d1b06a" />
          <rect x="46" y="128" width="12" height="12" fill="#d1b06a" />
          <rect x="262" y="128" width="12" height="12" fill="#d1b06a" />
        </svg>
        <RingToken wrestler={you} left={at.you[0]} top={at.you[1]} mark={youMark} onTop={control === "you"} />
        <RingToken
          wrestler={opp}
          left={at.opp[0]}
          top={at.opp[1]}
          down={grounded}
          mark="OPP"
          pill={statePill(call.opponentState)}
          dazed={dazed}
          onTop={control === "opponent"}
        />
      </div>
      <div className="mt-1 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[10px] uppercase tracking-widest text-fg">{you.ringName}</p>
          <p className="truncate text-[9px] uppercase tracking-widest text-muted">{alignPill(you.alignment)} · {archetypeLabel(archetypeOf(you))}</p>
        </div>
        <div className="shrink-0 text-center">
          <p className={cn("text-[10px] uppercase tracking-widest", control === "opponent" ? "text-danger" : control === "you" ? "text-belt" : "text-muted")}>{controlWord(call)}</p>
          {dazed ? <p className="fire-ready text-[10px] uppercase tracking-widest">Dazed — ready for the finish</p> : null}
          <div className="flex items-center justify-center gap-2">
            <span className="text-[10px] uppercase tracking-widest text-subtle">{limbName(call.limb)}</span>
            <LimbPips stacks={stacks} />
          </div>
          {chemLabel ? <p className="text-[10px] uppercase tracking-widest text-belt">{chemLabel}</p> : null}
        </div>
        <div className="min-w-0 text-right">
          <p className="truncate text-[10px] uppercase tracking-widest text-fg">{opp.ringName}</p>
          <p className="truncate text-[9px] uppercase tracking-widest text-muted">
            {alignPill(opp.alignment)} · {archetypeLabel(archetypeOf(opp))}
            {keyTalent(opp.id) ? ` · ${keyTalent(opp.id)!.comboName}` : ""}
          </p>
        </div>
      </div>
    </div>
  );
}

function CrowdStrip({ voltage }: { voltage: number }) {
  const lit = Math.round(clamp(voltage, 0, 100) / 10);
  return (
    <div className="crowd-strip" aria-label={`Crowd ${Math.round(voltage)}`}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={cn("crowd-head", i < lit && "lit", voltage >= 75 && i < lit && "hot")} />
      ))}
    </div>
  );
}

function FireMeter({ fire }: { fire: number }) {
  const ready = fire >= 80;
  return (
    <div className="mt-2">
      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-widest">
        <span className="text-subtle">Fire / adrenaline</span>
        <span className={ready ? "fire-ready" : "text-muted"}>{Math.round(fire)}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-sm bg-inset">
        <div className="h-full" style={{ width: `${clamp(fire, 0, 100)}%`, background: "linear-gradient(90deg, #6a341c 0%, #c45c4a 48%, #d1b06a 100%)" }} />
      </div>
      {ready ? <p className="fire-ready mt-0.5 text-[10px] uppercase tracking-widest">Ready to fire up. Comeback unlocked.</p> : null}
    </div>
  );
}

function ComboBanner({ chain }: { chain: string[] }) {
  if (!chain.length) return null;
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1" aria-label="Combo chain">
      {chain.map((move, i) => (
        <span key={`${i}-${move}`} className="flex shrink-0 items-center gap-1">
          {i > 0 ? <span className="text-[10px] text-muted">→</span> : null}
          <span className="rounded-sm border border-belt bg-surface px-1.5 py-1 text-[10px] uppercase tracking-widest text-belt">
            {i + 1}. {move}
          </span>
        </span>
      ))}
      <span className="shrink-0 text-[10px] uppercase tracking-widest text-warn">→ Play payoff for 3-hit pop</span>
    </div>
  );
}

const PIN_LABEL: Record<string, string> = {
  "kick-1": "Kick out at 1 (fighting spirit)",
  "kick-2": "Thrash shoulder up at 2.99",
  rope: "Grab the bottom rope",
  job: "Stay down for the 3-count",
  "hold-cover": "Hold the cover",
  steal: "Hook the tights / shoot pin",
};

function RefCount() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const a = window.setTimeout(() => setStep(1), 420);
    const b = window.setTimeout(() => setStep(2), 980);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);
  const line = step === 0 ? "Ref slaps the mat" : step === 1 ? "Ref slaps the mat: ONE!" : "Ref slaps the mat: ONE! ... TWO! ...";
  return (
    <h2 className="poster mt-2 text-3xl leading-none text-fg" aria-live="polite">
      {line}
    </h2>
  );
}

function PinModal({ call, choices, onPick }: { call: LiveCall; choices: CallChoice[]; onPick: (id: string) => void }) {
  const byYou = call.pinAttempt?.by === "you";
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-bg/80 p-3">
      <div className="w-full max-w-md rounded-xl border-2 border-belt bg-surface p-4">
        <p className="text-[10px] uppercase tracking-widest text-belt">{byYou ? "You hooked the leg" : "Cover. The count is live."}</p>
        <RefCount />
        {call.instruction ? <p className="mt-2 text-xs text-muted">{call.instruction}</p> : null}
        <div className="mt-3 grid gap-2">
          {choices.map((choice) => (
            <button key={choice.id} type="button" onClick={() => onPick(choice.id)} className="rounded-md border border-belt bg-inset px-3 py-3 text-left">
              <span className="poster block text-lg leading-none">{PIN_LABEL[choice.id] ?? choice.label}</span>
              <span className="mt-1 block text-[11px] text-muted">{choice.blurb}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function HandCard({
  card,
  call,
  you,
  picked,
  onPick,
}: {
  card: SpotCard;
  call: LiveCall;
  you: Wrestler;
  picked: boolean;
  onPick: (id: string) => void;
}) {
  const math = cardMath(call, card, you);
  const locked = card.playable === false;
  return (
    <button
      type="button"
      onClick={() => onPick(card.id)}
      className={cn("hand-card", card.kind, card.slot, picked && "picked", locked && "locked", !locked && "ready")}
      aria-pressed={picked}
      draggable={!locked}
      onDragStart={(event) => {
        if (locked) return;
        event.dataTransfer.setData("text/plain", card.id);
        onPick(card.id);
      }}
    >
      <span className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-belt text-[10px] text-bg">
        {math.wind > 0 ? math.wind : 0}
      </span>
      <CardArt cardKey={card.cardKey} className="hand-art" />
      <span className="poster mt-1 block px-1 text-[10px] leading-tight text-fg">{card.title}</span>
      <span className="absolute inset-x-1 bottom-1 text-[8px] uppercase tracking-wide text-muted">
        V {math.volt >= 0 ? "+" : ""}
        {math.volt}
        {locked ? " · locked" : ""}
      </span>
    </button>
  );
}

export function StarCallScreen({ match, you, opp }: { match: MatchState; you: Wrestler; opp: Wrestler }) {
  const call = match.call;
  const promo = useGameStore((s) => s.promotions[match.promotionId]);
  const tick = useGameStore((s) => s.tickStarCall);
  const choose = useGameStore((s) => s.chooseStarCall);
  const finishMatch = useGameStore((s) => s.finishMatch);
  const scroller = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [staging, setStaging] = useState<SpotCard | null>(null);
  const [dropHot, setDropHot] = useState(false);

  useEffect(() => {
    unlockAudio();
    playBell();
  }, []);

  useEffect(() => {
    if (!call || call.phase !== "talking" || match.over) return;
    const t = window.setTimeout(() => tick(), 1500);
    return () => window.clearTimeout(t);
  }, [call, call?.phase, call?.revealed.length, call?.cursor, call?.pending.length, match.over, tick]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [call?.revealed.length, call?.phase]);

  useEffect(() => {
    setPicked(null);
  }, [call?.flowBeat, call?.handBeat]);

  if (!call) return null;

  const choosing = call.phase === "choose" || call.phase === "improv" || call.phase === "perform" || call.phase === "call" || call.phase === "fix" || call.phase === "finish";
  const voltage = call.voltage ?? call.crowd;
  const stacks = call.limbStacks ?? 0;
  const wind = call.wind ?? 80;
  const broke = Boolean(call.broken) && (call.phase === "fix" || call.phase === "improv");
  const stances = call.choices.filter((choice) => choice.tone === "stance");
  const cards = call.hand ?? [];
  const showingCards = call.choices.some((choice) => choice.tone === "card");
  const selected = cards.find((card) => card.id === picked) ?? null;
  const selectedMath = selected ? cardMath(call, selected, you) : null;
  const broken = call.choices.filter((choice) => choice.tone === "broken");
  const limbs = call.choices.filter((choice) => choice.tone === "limb");
  const crafts = call.choices.filter((choice) => choice.tone === "craft");
  const finishes = call.phase === "finish" ? call.choices : [];
  const fallback = call.choices.filter((choice) => !choice.tone);
  const pinLive = Boolean(call.pinAttempt) && choosing && !match.over && !broke;
  const steps: { id: string; label: string; kind?: string }[] = [];
  for (const beat of call.beats) {
    if (!beat.act || steps.some((step) => step.id === beat.act)) continue;
    steps.push({ id: beat.act, label: ACT_SHORT[beat.act], kind: beat.kind });
  }
  steps.push({ id: "finish", label: ACT_SHORT.finish });
  const currentAct = call.phase === "finish" || call.phase === "over" || match.over ? "finish" : (call.beats[call.cursor]?.act ?? steps[0]?.id);
  const currentBeat = call.beats[call.cursor];
  const chant = [...call.revealed].reverse().map(splitLine).find((row) => row.speaker === "CROWD")?.rest;
  const unglued = Boolean(chant?.includes("TWO AND NINE-TENTHS"));
  const chem = call.chemistry ?? 0;
  const chemLabel = chem >= 4 ? `+${chem} Clicking` : chem <= -3 ? `${chem} Oil & water` : chem ? `${chem > 0 ? "+" : ""}${chem}` : "";
  const craftLabel: Record<string, string> = {
    powder: "Take a powder (+gas)",
    color: "Get color (+drama)",
    receipt: "Throw receipt (stiff)",
  };
  const finishLabel: Record<string, string> = {
    business: "Do business",
    protect: "Kick out at 3.1",
    audible: "Call in-ring audible",
    shoot: "Go into business for yourself",
  };

  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-bg text-fg">
      <header className="hud-safe shrink-0 border-b border-border bg-inset px-3 pb-2 pt-3">
        <div className="flex items-center gap-2">
          {promo ? <CompanyLogo promoId={promo.id} name={promo.shortName} size={28} /> : null}
          <p className="min-w-0 flex-1 truncate text-xs uppercase tracking-widest text-subtle">{match.showName}</p>
        </div>
        <div className="mt-2 flex gap-1 overflow-x-auto">
          {[showTier(call), slotBadge(call.cardSlot), stipBadge(call.starStip)].map((pill) => (
            <span key={pill} className="shrink-0 rounded-sm border border-border bg-surface px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-fg">
              {pill}
            </span>
          ))}
        </div>
        <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
          {steps.map((step, index) => {
            const current = step.id === currentAct;
            const done = steps.findIndex((item) => item.id === currentAct) > index;
            return (
              <div
                key={step.id}
                className={cn(
                  "min-w-16 shrink-0 rounded-sm border px-1.5 py-1 text-center",
                  current ? "act-live border-accent bg-raised" : done ? "border-good bg-surface" : "border-border bg-inset",
                )}
              >
                <p className="text-[10px] uppercase tracking-widest text-fg">
                  {done ? "✓ " : ""}
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>
        <p className="text-[10px] uppercase tracking-widest text-warn">{callOf(call, currentBeat?.kind)}</p>
      </header>

      <section className="shrink-0 border-b border-border px-3 py-2">
        <div
          className={cn(dropHot && "ring-drop")}
          onDragOver={(event) => {
            event.preventDefault();
            setDropHot(true);
          }}
          onDragLeave={() => setDropHot(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDropHot(false);
            const id = event.dataTransfer.getData("text/plain");
            const card = cards.find((item) => item.id === id);
            if (!card || card.playable === false || staging) return;
            setStaging(card);
            window.setTimeout(() => {
              choose(card.id);
              setStaging(null);
              setPicked(null);
            }, 1100);
          }}
        >
          <RingBoard call={call} you={you} opp={opp} stacks={stacks} chemLabel={chemLabel} />
        </div>
        <CrowdStrip voltage={voltage} />
        <p className="mt-2 text-xs text-fg">{opponentIntent(call, opp.ringName)}</p>
        <p className="text-[10px] uppercase tracking-widest text-subtle">{beatJob(call)}</p>
        <GasTank wind={wind} taped={Boolean(call.taped)} />
        <FireMeter fire={call.fire ?? 0} />
        <div className="mt-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-subtle">
            <span>Crowd voltage</span>
            <span className="text-fg">{Math.round(voltage)} · {voltageWord(voltage)}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-sm bg-inset">
            <div
              className="h-full"
              style={{
                width: `${clamp(voltage, 0, 100)}%`,
                background: "linear-gradient(90deg, #6a7580 0%, #c4a35a 42%, #d1b06a 72%, #e7f07a 100%)",
              }}
            />
          </div>
          <p className={cn("mt-1 text-center text-xs uppercase tracking-widest", unglued ? "chant-flash text-belt" : voltage >= 75 ? "animate-pulse text-warn" : "text-muted")}>
            {chant || "The building is waiting."}
          </p>
        </div>
      </section>

      <div ref={scroller} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {call.revealed.length ? (
          call.revealed.map((line, i) => <FeedLine key={`${i}-${line.slice(0, 24)}`} line={line} call={call} />)
        ) : (
          <p className="text-sm text-muted">Bell.</p>
        )}
      </div>

      {staging ? <MoveStage card={staging} you={you} opp={opp} selling={call.control === "opponent"} /> : null}
      <div className="dock-safe match-dock shrink-0 max-h-[52dvh] space-y-2 overflow-y-auto border-t border-border bg-inset px-3 py-2">
        <ComboBanner chain={call.comboChain ?? []} />
        {call.instruction ? <p className="text-xs text-muted">{call.instruction}</p> : null}
        {call.phase === "talking" && !match.over ? <p className="text-[10px] uppercase tracking-widest text-subtle">They're calling it.</p> : null}
        {choosing && stances.length && !pinLive ? (
          <div className="grid grid-cols-3 gap-1">
            {STANCE_ORDER.map((stance) => {
              const choice = stances.find((item) => item.id === `stance:${stance.id}`);
              if (!choice) return null;
              return (
                <button
                  key={stance.id}
                  type="button"
                  onClick={() => choose(choice.id)}
                  className={cn(
                    "rounded-sm border px-1 py-2 text-center",
                    choice.on ? "border-fg bg-raised" : "border-border bg-surface",
                  )}
                >
                  <span className="poster block text-[11px] leading-none">{stance.name}</span>
                  <span className="mt-1 block text-[10px] uppercase tracking-widest text-muted">{stance.sub}</span>
                </button>
              );
            })}
          </div>
        ) : null}
        {choosing && broke ? (
          <div className="grid gap-1">
            <p className="text-[10px] uppercase tracking-widest text-danger">Broken spot</p>
            {broken.map((choice) => (
              <DeckButton key={choice.id} choice={choice} onPick={choose} />
            ))}
          </div>
        ) : null}
        {choosing && showingCards && !pinLive ? (
          <div className="space-y-1.5">
            {call.control === "opponent" ? (
              <p className="rounded-sm border border-danger/80 bg-surface px-2 py-1 text-[10px] uppercase tracking-widest text-danger">
                Opponent on offense: {attackLine(call, opp)} — How do you sell it?
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-x-2 text-[10px] uppercase tracking-widest text-subtle">
              <span>Hand {cards.length}</span>
              <span>
                Deck {call.drawPile?.length ?? 0} · Disc {call.discardPile?.length ?? 0}
              </span>
            </div>
            <div className="hand-fan">
              {cards.map((card) => (
                <HandCard key={card.id} card={card} call={call} you={you} picked={picked === card.id} onPick={setPicked} />
              ))}
            </div>
            {selected && selectedMath ? (
              <div className="sticky bottom-0 rounded-md border border-border bg-surface p-2">
                <p className="poster text-sm leading-tight">{selected.title}</p>
                <p className="mt-1 hidden text-[10px] uppercase tracking-widest text-subtle sm:block">
                  Gas {selectedMath.wind} · Voltage {selectedMath.volt >= 0 ? "+" : ""}
                  {selectedMath.volt} · Botch {Math.round(selectedMath.botch * 100)}%
                </p>
                {selected.playable === false ? <p className="mt-1 text-xs text-warn">{selected.lock}</p> : null}
                <div className="mt-1 flex gap-2">
                  {selected.playable === false ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        choose(`cycle:${selected.id}`);
                        setPicked(null);
                      }}
                    >
                      Discard and draw
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full"
                      disabled={Boolean(staging)}
                      onClick={() => {
                        const id = selected.id;
                        setStaging(selected);
                        window.setTimeout(() => {
                          choose(id);
                          setStaging(null);
                          setPicked(null);
                        }, 1100);
                      }}
                    >
                      Play {selected.title}
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-center text-[10px] uppercase tracking-widest text-subtle">
                {cards.length && cards.every((card) => card.playable === false)
                  ? "Nothing in hand fits. Tap a card and discard it, or catch your breath."
                  : "Tap a card, or drag it onto the ring."}
              </p>
            )}
            {cards.length && cards.every((card) => card.playable === false) ? (
              <Button size="sm" variant="outline" className="w-full" onClick={() => choose("breath")}>
                Catch your breath
              </Button>
            ) : null}
          </div>
        ) : null}
        {choosing && limbs.length ? (
          <div className="grid grid-cols-2 gap-1">
            {limbs.map((choice) => (
              <DeckButton key={choice.id} choice={choice} onPick={choose} />
            ))}
          </div>
        ) : null}
        {choosing && !pinLive && (crafts.length || finishes.length || fallback.length) ? (
          <div className="grid grid-cols-2 gap-1">
            {crafts.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => choose(choice.id)}
                className="rounded-sm border border-border bg-surface px-2 py-2 text-left text-[11px] uppercase tracking-widest text-fg"
              >
                {craftLabel[choice.id] ?? choice.label}
              </button>
            ))}
            {finishes.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => choose(choice.id)}
                className="rounded-sm border border-belt bg-surface px-2 py-2 text-left"
              >
                <span className="poster block text-sm leading-none">{finishLabel[choice.id] ?? choice.label}</span>
                <span className="mt-1 block text-[10px] text-muted">{choice.blurb}</span>
              </button>
            ))}
            {fallback.map((choice) => (
              <DeckButton key={choice.id} choice={choice} onPick={choose} />
            ))}
          </div>
        ) : null}
      </div>

      {pinLive ? <PinModal key={`${call.pinAttempt?.by}-${call.pinAttempt?.moveUsed}`} call={call} choices={fallback} onPick={choose} /> : null}

      {match.over ? (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-bg/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-surface p-5">
            <p className="text-xs uppercase tracking-widest text-subtle">Decision</p>
            <h2 className="poster mt-1 text-4xl">{match.winnerId === you.id ? "You went over" : match.winnerId ? "You did the job" : "Broadway"}</h2>
            <p className="mt-2 text-sm text-muted">
              {matchRatingLabel(match.quality)}
              {call.blown ? " · the finish missed" : ""}
              {call.rushed ? " · went home early" : ""}
              {call.finishCall === "shoot" ? " · shoot finish" : call.finishCall === "audible" ? " · audible" : call.finishCall === "protect" ? " · fast count" : ""}
            </p>
            <p className="mt-1 text-sm text-muted">
              Pay {match.payday ? `$${match.payday}` : "gym rates"}
              {(call.dqFine ?? 0) > 0 ? ` · fine $${call.dqFine}` : ""}
            </p>
            <Button className="poster mt-5 w-full tracking-widest" onClick={finishMatch}>
              Hear the notes
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DeckButton({ choice, onPick }: { choice: CallChoice; onPick: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPick(choice.id)}
      className={cn("rounded-sm border p-2 text-left", choice.on ? "border-fg bg-raised" : "border-border bg-surface")}
    >
      <span className="poster block text-sm leading-none">{choice.label}</span>
      <span className="mt-1 block text-[10px] text-muted">{choice.blurb}</span>
    </button>
  );
}

const BEAT_WORD = { 1: "The hook", 2: "The trade", 3: "The button" } as const;

export function StarPromoScreen({ match, you }: { match: MatchState; you: Wrestler }) {
  const live = match.promo;
  const choose = useGameStore((s) => s.chooseStarPromo);
  const finishMatch = useGameStore((s) => s.finishMatch);
  const opp = useGameStore((s) => (live?.opponentId ? s.wrestlers[live.opponentId] : null));
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [live?.log.length, live?.beat]);

  if (!live) return null;
  const asked = LINE_LABEL[live.askedLine];

  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-bg">
      <header className="hud-safe shrink-0 border-b border-border px-4 pb-3 pt-4">
        <p className="text-xs uppercase tracking-widest text-subtle">
          {match.showName} · {BEAT_WORD[live.beat]}
        </p>
        <div className="mt-3 flex items-center gap-3">
          <WorkerPortrait wrestler={you} size={64} />
          <div className="min-w-0 flex-1 text-center">
            <p className="poster text-lg leading-none">On the mic</p>
            <p className="mt-1 text-xs text-muted">They asked for {asked.toLowerCase()}</p>
          </div>
          {opp ? <WorkerPortrait wrestler={opp} size={64} /> : <div className="w-16" />}
        </div>
        <div className="mt-2 flex justify-between gap-3 text-sm">
          <p className="min-w-0 truncate">{you.ringName}</p>
          <p className="min-w-0 truncate text-right">{opp ? opp.ringName : "Solo"}</p>
        </div>
        <p className="mt-2 text-sm text-fg">{live.scriptFollowed ? "You're on the bullet." : "You're off the bullet."}</p>
      </header>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <article className="space-y-3">
          {live.log.map((line, i) => (
            <p key={`${i}-${line.slice(0, 18)}`} className="text-sm text-fg">
              {line}
            </p>
          ))}
        </article>
      </div>

      <div className="hud-safe shrink-0 space-y-3 border-t border-border px-4 py-3">
        <StatBar label="Crowd" value={live.crowd} tone={live.crowd > 70 ? "warn" : "accent"} />
        {live.over ? null : (
          <div className="flex flex-col gap-2">
            {live.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                className="min-h-11 rounded-xl border border-border bg-surface p-3 text-left"
                onClick={() => choose(choice.id)}
              >
                <span className="poster block text-lg leading-none">{choice.label}</span>
                <span className="mt-1 block text-sm text-muted">{choice.blurb}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {live.over ? (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-bg/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-surface p-5">
            <p className="text-xs uppercase tracking-widest text-subtle">The mic is down</p>
            <h2 className="poster mt-1 text-4xl">{matchRatingLabel(match.quality)}</h2>
            <p className="mt-2 text-sm text-muted">{live.scriptFollowed ? "You stayed on the bullet." : "You left the bullet."}</p>
            <p className="mt-1 text-sm text-muted">Pay {match.payday ? `$${match.payday}` : "gym rates"}</p>
            <Button className="poster mt-5 w-full tracking-widest" onClick={finishMatch}>
              Hear the notes
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}