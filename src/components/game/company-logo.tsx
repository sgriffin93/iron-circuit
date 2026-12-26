import { useState } from "react";
import { logoUrl, portraitInitials } from "@/lib/game/portrait";
import { cn } from "@/lib/utils";

export function CompanyLogo({
  promoId,
  name,
  size = 44,
  className,
}: {
  promoId: string;
  name: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        className={cn("promo-logo promo-logo-fallback", className)}
        style={{ width: size, height: size }}
        aria-hidden
      >
        {portraitInitials(name)}
      </span>
    );
  }
  return (
    <img
      src={logoUrl(promoId)}
      alt=""
      width={size}
      height={size}
      className={cn("promo-logo", className)}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}
