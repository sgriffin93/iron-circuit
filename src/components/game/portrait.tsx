import { useState } from "react";
import { portraitInitials, portraitUrl } from "@/lib/game/portrait";
import type { Wrestler } from "@/lib/game/types";
import { cn } from "@/lib/utils";

type PicWorker = Pick<Wrestler, "id" | "ringName" | "gender" | "lookId"> & { portraitId?: string };

export function WorkerPortrait({
  wrestler,
  size = 56,
  className,
}: {
  wrestler: PicWorker;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = portraitUrl(wrestler);
  if (failed) {
    return (
      <span
        className={cn("worker-pic worker-pic-fallback", className)}
        style={{ width: size, height: size }}
        aria-hidden
      >
        {portraitInitials(wrestler.ringName)}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className={cn("worker-pic", className)}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}
