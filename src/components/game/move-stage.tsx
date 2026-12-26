import { useEffect, useState } from "react";
import type { SpotCard, Wrestler } from "@/lib/game/types";
import { cn } from "@/lib/utils";

const IMPACT = ["/sprites/fx/impact-1.png", "/sprites/fx/impact-2.png", "/sprites/fx/impact-3.png", "/sprites/fx/impact-4.png"];

function spriteOf(wrestler: Wrestler) {
  return `/sprites/wrestlers/${wrestler.lookId}.png`;
}

export function MoveStage({
  card,
  you,
  opp,
  selling,
}: {
  card: SpotCard;
  you: Wrestler;
  opp: Wrestler;
  selling: boolean;
}) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setFrame((n) => (n + 1) % IMPACT.length), 90);
    return () => window.clearInterval(id);
  }, []);
  const attacker = selling ? opp : you;
  const defender = selling ? you : opp;
  const high = card.subtype === "high-risk" || card.flow === "payoff-dazed" || card.flow === "finisher";
  return (
    <div className="move-stage" role="status" aria-live="polite">
      <div className={cn("move-card", card.kind === "showtime" && "move-card-show", card.kind === "defense" && "move-card-guard")}>
        <p className="text-[10px] uppercase tracking-widest text-belt">{card.kind ?? "spot"}</p>
        <p className="poster mt-1 text-lg leading-none">{card.title}</p>
      </div>
      <div className="move-ring">
        <img src={spriteOf(attacker)} alt="" className={cn("move-fighter move-attack", high && "move-high")} />
        <img src={IMPACT[frame]} alt="" className="move-impact pixelated" />
        <img src={spriteOf(defender)} alt="" className="move-fighter move-defend" />
      </div>
      <p className="poster text-center text-xl text-fg">{card.title}</p>
      <p className="text-center text-xs uppercase tracking-widest text-muted">{selling ? "You sell it" : "You hit it"}</p>
    </div>
  );
}
