import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { walkSheetUrl } from "@/lib/game/data";
import type { LookId } from "@/lib/game/types";

export type WalkFacing = "down" | "left" | "right" | "up";

const ROW: Record<WalkFacing, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

export function WalkSprite({
  lookId,
  wrestlerId,
  hue = 0,
  facing = "down",
  frame,
  size = 96,
  flip = false,
  animate = false,
  fps = 7,
  alt,
  className,
}: {
  lookId: LookId | "doc";
  wrestlerId?: string;
  hue?: number;
  facing?: WalkFacing;
  frame?: number;
  size?: number;
  flip?: boolean;
  animate?: boolean;
  fps?: number;
  alt: string;
  className?: string;
}) {
  const src = walkSheetUrl(lookId, wrestlerId);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!animate) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % 4), Math.max(80, 1000 / fps));
    return () => window.clearInterval(id);
  }, [animate, fps]);
  const col = frame ?? (animate ? tick : 0);
  const row = ROW[facing];
  return (
    <div
      role="img"
      aria-label={alt}
      className={cn("pixelated shrink-0", className)}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${src})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: "400% 400%",
        backgroundPosition: `${(col / 3) * 100}% ${(row / 3) * 100}%`,
        imageRendering: "pixelated",
        transform: flip ? "scaleX(-1)" : undefined,
        filter: hue ? `hue-rotate(${hue}deg)` : undefined,
      }}
    />
  );
}

export function WrestlerSprite({
  lookId,
  wrestlerId,
  hue = 0,
  flip = false,
  className,
  alt,
  size = 180,
  animate = true,
}: {
  lookId: LookId | "doc";
  wrestlerId?: string;
  hue?: number;
  flip?: boolean;
  className?: string;
  alt: string;
  size?: number;
  animate?: boolean;
}) {
  return (
    <WalkSprite
      lookId={lookId}
      wrestlerId={wrestlerId}
      hue={hue}
      facing={flip ? "left" : "down"}
      animate={animate}
      size={size}
      alt={alt}
      className={className}
    />
  );
}
