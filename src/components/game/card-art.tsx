import { cardById } from "@/lib/game/ring-cards";
import { keyTalent } from "@/lib/game/key-talent";

type Pose = "lockup" | "whip" | "strike" | "slam" | "dive" | "pose" | "heel" | "bump" | "sell" | "cover" | "dodge" | "feed" | "hold" | "kick" | "splash" | "cut";

function poseFor(cardKey?: string): Pose {
  const key = keyTalent(cardKey?.replace(/^sig-/, "").replace(/^fin-/, "") ?? "");
  if (key) return key.art as Pose;
  const card = cardKey ? cardById(cardKey) : null;
  const flow = card?.flow;
  if (cardKey?.startsWith("sig-") || cardKey?.startsWith("fin-")) {
    const owner = cardKey.replace(/^sig-/, "").replace(/^fin-/, "");
    const talent = keyTalent(
      owner === "quinn" ? "wes-quinn" : owner === "marks" ? "dee-marks" : owner === "dutch" ? "dutch-ralston" : owner === "shaw" ? "millie-shaw" : owner === "kai" ? "kai-nunez" : owner === "sol" ? "sol-marin" : owner === "gunn" ? "gunn-hallett" : owner === "stein" ? "stein-voss" : owner === "harrow" ? "edwin-harrow" : owner === "quinlan" ? "maeve-quinlan" : owner === "fair" ? "cassie-fair" : owner === "lang" ? "calvin-lang" : owner === "jaguar" ? "jaguar-oro" : owner === "luna" ? "luna-roja" : owner === "emil" ? "emil-voss" : owner === "takeda" ? "ryo-takeda" : owner === "blake" ? "canon-blake" : owner === "gold" ? "vanessa-gold" : owner === "solomon" ? "king-solomon" : owner === "atlas" ? "atlas-kane" : owner === "ocho" ? "ocho-loco" : owner === "hughes" ? "grant-hughes" : owner === "star" ? "joseph-star" : owner === "rock" ? "li-rock" : "",
    );
    if (talent) return talent.art as Pose;
  }
  if (flow === "chain" || flow === "trade") return "lockup";
  if (flow === "setup-ropes" || flow === "setup-corner") return "whip";
  if (flow === "setup-mat" || flow === "payoff-limb") return "hold";
  if (flow === "setup-top" || flow === "payoff-dazed") return "dive";
  if (flow === "hope" || flow === "fire-up") return "pose";
  if (flow === "cheap") return "heel";
  if (flow === "bump") return "bump";
  if (flow === "sell-limb" || flow === "no-sell") return "sell";
  if (flow === "duck-ropes") return "dodge";
  if (flow === "feed") return "feed";
  if (card?.slot === "finisher") return "slam";
  return "strike";
}

function Figure({ x, flip, tone }: { x: number; flip?: boolean; tone: string }) {
  return (
    <g transform={`translate(${x} 8) ${flip ? "scale(-1 1) translate(-18 0)" : ""}`} stroke={tone} strokeWidth="1.6" fill="none" strokeLinecap="round">
      <circle cx="9" cy="5" r="3.2" />
      <path d="M9 8.4 V18" />
      <path d="M9 11 L3 15" />
      <path d="M9 11 L15 14" />
      <path d="M9 18 L5 26" />
      <path d="M9 18 L13 26" />
    </g>
  );
}

export function CardArt({ cardKey, className }: { cardKey?: string; className?: string }) {
  const pose = poseFor(cardKey);
  const ink = pose === "heel" || pose === "strike" || pose === "cut" ? "#e7b2a8" : pose === "pose" ? "#d1b06a" : "#d7e0ea";
  return (
    <svg viewBox="0 0 64 36" className={className} aria-hidden>
      <rect width="64" height="36" rx="3" fill="#1a1612" />
      <Figure x={8} tone={ink} />
      {pose === "lockup" ? <Figure x={38} flip tone="#c4a35a" /> : null}
      {pose === "whip" ? <path d="M28 16 H50" stroke="#c4a35a" strokeWidth="1.4" /> : null}
      {pose === "strike" || pose === "kick" || pose === "cut" ? <Figure x={40} flip tone="#8d3a32" /> : null}
      {pose === "slam" || pose === "splash" ? <path d="M40 24 H56" stroke="#8d3a32" strokeWidth="2" /> : null}
      {pose === "dive" ? <path d="M34 8 L52 22" stroke="#d1b06a" strokeWidth="1.6" /> : null}
      {pose === "pose" ? <path d="M22 6 L28 2" stroke="#d1b06a" strokeWidth="1.6" /> : null}
      {pose === "heel" ? <path d="M24 14 H30" stroke="#c45c4a" strokeWidth="2" /> : null}
      {pose === "bump" || pose === "sell" ? <path d="M36 26 H54" stroke="#8d3a32" strokeWidth="2" /> : null}
      {pose === "cover" ? <path d="M34 20 H52" stroke="#d1b06a" strokeWidth="2" /> : null}
      {pose === "dodge" ? <path d="M30 12 L42 8" stroke="#d7e0ea" strokeWidth="1.4" /> : null}
      {pose === "feed" ? <Figure x={38} flip tone="#6a7580" /> : null}
      {pose === "hold" ? <path d="M26 20 H40" stroke="#c4a35a" strokeWidth="1.6" /> : null}
    </svg>
  );
}
