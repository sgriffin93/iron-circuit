import { useState } from "react";
import { beltUrl, portraitInitials } from "@/lib/game/portrait";
import { cn } from "@/lib/utils";

export function ChampionshipBelt({
  promoId,
  name,
  size = "md",
  pair = false,
  className,
}: {
  promoId: string;
  name: string;
  size?: "sm" | "md" | "hero";
  pair?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const sizeClass = `title-belt-${size}`;
  if (failed) {
    return (
      <span className={cn("title-belt title-belt-fallback", sizeClass, className)} aria-hidden>
        {portraitInitials(name)}
      </span>
    );
  }
  const img = (extra?: string) => (
    <img
      src={beltUrl(promoId)}
      alt=""
      className={cn("title-belt", sizeClass, extra)}
      loading={size === "sm" ? "lazy" : "eager"}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
  if (!pair) {
    return (
      <img
        src={beltUrl(promoId)}
        alt=""
        className={cn("title-belt", sizeClass, className)}
        loading={size === "sm" ? "lazy" : "eager"}
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span className={cn("title-belt-pair", `title-belt-pair-${size}`, className)} aria-hidden>
      {img()}
      {img("title-belt-pair-back")}
    </span>
  );
}

export function isTagBelt(division: string) {
  return division === "tag" || division === "womens-tag";
}
