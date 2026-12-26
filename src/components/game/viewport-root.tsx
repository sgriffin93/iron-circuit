import { useEffect, type ReactNode } from "react";
import { bindViewport } from "@/lib/game/viewport";

export function ViewportRoot({ children }: { children: ReactNode }) {
  useEffect(() => bindViewport(), []);
  return children;
}
