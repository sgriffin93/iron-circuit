import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-surface/95 p-4 shadow-[var(--shadow-panel)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function StatBar({
  label,
  value,
  max = 100,
  tone = "accent",
}: {
  label: string;
  value: number;
  max?: number;
  tone?: "accent" | "good" | "warn" | "danger" | "fg";
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fill =
    tone === "good"
      ? "bg-good"
      : tone === "warn"
        ? "bg-warn"
        : tone === "danger"
          ? "bg-danger"
          : tone === "fg"
            ? "bg-fg"
            : "bg-accent";
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-3 text-[11px] uppercase tracking-wide text-muted">
        <span>{label}</span>
        <span className="tabular text-fg">{Math.round(value)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-inset">
        <div className={cn("h-full rounded-full", fill)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function LimitBar({
  value,
  label = "Momentum",
}: {
  value: number;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const full = pct >= 100;
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-3 text-[11px] uppercase tracking-wide text-muted">
        <span className={full ? "text-warn" : undefined}>{full ? "Limit" : label}</span>
        <span className="tabular text-fg">{Math.round(pct)}</span>
      </div>
      <div className="limit-track">
        {Array.from({ length: 8 }, (_, i) => {
          const filled = pct >= (i + 1) * 12.5;
          return (
            <span
              key={i}
              className={cn("limit-pip", filled && "limit-pip-on", full && "anim-heat")}
            />
          );
        })}
      </div>
    </div>
  );
}

export function Tag({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "accent" | "good" | "warn" }) {
  const cls =
    tone === "accent"
      ? "text-accent border-accent/40"
      : tone === "good"
        ? "text-good border-good/40"
        : tone === "warn"
          ? "text-warn border-warn/40"
          : "text-muted border-border";
  return (
    <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider", cls)}>
      {children}
    </span>
  );
}
