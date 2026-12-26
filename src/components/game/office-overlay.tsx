"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export const OFFICE_OVERLAY_ID = "office-overlay-root";

export function OfficeOverlay({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose?: () => void;
}) {
  const [host, setHost] = useState<HTMLElement | null>(() =>
    typeof document === "undefined" ? null : document.getElementById(OFFICE_OVERLAY_ID),
  );

  useEffect(() => {
    setHost(document.getElementById(OFFICE_OVERLAY_ID));
  }, []);

  const node = (
    <div
      className={host ? "picker-overlay" : "picker-overlay picker-overlay-page"}
      onClick={onClose}
    >
      {children}
    </div>
  );

  if (host) return createPortal(node, host);
  return node;
}
