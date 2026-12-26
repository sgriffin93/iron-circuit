import { useSyncExternalStore } from "react";
import {
  getServerViewport,
  getViewport,
  subscribeViewport,
  type ViewportFlags,
} from "@/lib/game/viewport";

export function useViewport(): ViewportFlags {
  return useSyncExternalStore(subscribeViewport, getViewport, getServerViewport);
}
