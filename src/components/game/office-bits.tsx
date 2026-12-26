import { useEffect, useState, type ReactNode } from "react";
import { Moon, Star, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMoney, kindLabel } from "@/lib/game/booking";
import type { ShowKind } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

export function Money({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn("tabular", n < 0 ? "text-danger" : className)}>{formatMoney(n)}</span>
  );
}

export function RatingNum({ n, className }: { n: number; className?: string }) {
  const tone = n >= 75 ? "text-good" : n >= 55 ? "text-warn" : "text-danger";
  return <span className={cn("tabular poster", tone, className)}>{n}</span>;
}

export function PopStars({ n, className }: { n: number; className?: string }) {
  const filled = Math.max(0, Math.min(5, Math.round(n / 20)));
  return (
    <span className={cn("pop-stars", className)} aria-label={`${filled} of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={12}
          strokeWidth={1.6}
          className={i < filled ? "on" : undefined}
          fill={i < filled ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}

export function KindPill({ kind }: { kind: ShowKind }) {
  return <span className={cn("kind-pill", `kind-${kind}`)}>{kindLabel(kind)}</span>;
}

export function Slip({
  from,
  title,
  children,
  tone = "neutral",
}: {
  from: string;
  title: string;
  children: ReactNode;
  tone?: "neutral" | "good" | "bad";
}) {
  return (
    <article className={cn("memo-slip", tone === "good" && "memo-good", tone === "bad" && "memo-bad")}>
      <p className="text-xs uppercase tracking-widest text-subtle">{from}</p>
      <h3 className="poster mt-1 text-lg text-fg">{title}</h3>
      <p className="mt-1 text-sm text-muted">{children}</p>
    </article>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useGameStore((s) => s.theme);
  const toggleTheme = useGameStore((s) => s.toggleTheme);
  const day = theme === "day";
  return (
    <button
      type="button"
      className={cn("icon-btn", className)}
      onClick={toggleTheme}
      aria-label={day ? "Switch to the night desk" : "Switch to the day desk"}
      title={day ? "Night desk" : "Day desk"}
    >
      {day ? <Moon size={18} strokeWidth={2} /> : <Sun size={18} strokeWidth={2} />}
    </button>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs uppercase tracking-widest text-subtle">{label}</span>
      {children}
    </label>
  );
}

export function NumberField({
  value,
  onCommit,
  min,
  max,
}: {
  value: number;
  onCommit: (n: number) => void;
  min?: number;
  max?: number;
}) {
  const [text, setText] = useState(String(value));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setText(String(value));
  }, [value, editing]);

  const commit = (raw: string) => {
    setEditing(false);
    const trimmed = raw.trim();
    let n = trimmed === "" || trimmed === "-" ? (min ?? 0) : Number(trimmed);
    if (!Number.isFinite(n)) n = min ?? 0;
    if (min != null) n = Math.max(min, n);
    if (max != null) n = Math.min(max, n);
    n = Math.round(n);
    onCommit(n);
    setText(String(n));
  };

  return (
    <input
      className="field"
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={editing ? text : String(value)}
      onFocus={(e) => {
        setEditing(true);
        setText(String(value));
        e.currentTarget.select();
      }}
      onChange={(e) => {
        const next = e.target.value;
        if (next === "" || next === "-" || /^-?\d+$/.test(next)) setText(next);
      }}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
