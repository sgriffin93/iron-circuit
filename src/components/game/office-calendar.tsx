import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { KindPill } from "@/components/game/office-bits";
import { dateLabel } from "@/lib/game/booking";
import { MONTHS, WEEKDAYS, daysInMonth, weekdayOf } from "@/lib/game/booking-data";
import { holidayOn, holidaysInMonth } from "@/lib/game/calendar-us";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";

export function CalendarScreen() {
  const save = useGameStore();
  const [cursor, setCursor] = useState({ year: save.year, month: save.month });
  const dim = daysInMonth(cursor.year, cursor.month);
  const start = weekdayOf(cursor.year, cursor.month, 1);
  const cells = useMemo(() => {
    const out: { day: number | null; date?: string }[] = [];
    for (let i = 0; i < start; i++) out.push({ day: null });
    for (let d = 1; d <= dim; d++) out.push({ day: d });
    return out;
  }, [dim, start]);

  const mine = save.shows.filter(
    (sh) => (sh.promotionId === save.companyId || sh.partnerId === save.companyId) && !sh.ran,
  );
  const showsOn = (d: number) =>
    mine.filter((sh) => sh.year === cursor.year && sh.month === cursor.month && sh.day === d);

  const shift = (dir: number) => {
    let m = cursor.month + dir;
    let y = cursor.year;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
    if (m > 12) {
      m = 1;
      y += 1;
    }
    setCursor({ year: y, month: m });
  };

  const global = save.promotions[save.companyId]?.size === "global";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-subtle">Calendar</p>
          <h2 className="poster text-4xl">
            {MONTHS[cursor.month - 1]} {cursor.year}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {holidaysInMonth(cursor.year, cursor.month)
              .map((h) => `${h.day} ${h.short}`)
              .join(" · ") || "No major holidays this month"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => shift(-1)}>
            Prev
          </Button>
          <Button size="sm" variant="outline" onClick={() => shift(1)}>
            Next
          </Button>
          {global ? null : (
            <Button size="sm" variant="outline" onClick={() => save.addShow("house")}>
              House show
            </Button>
          )}
          <Button size="sm" variant="accent" onClick={() => save.addShow("event")}>
            Event
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted">
        {global
          ? "Television every week. A pay-per-view each month. Four times a year the loop goes overseas."
          : "House shows keep live crowds. TV is the rights deal. Events need a week of build."}
      </p>

      <div className="cal-grid">
        {WEEKDAYS.map((w) => (
          <div key={w} className="cal-head">
            {w}
          </div>
        ))}
        {cells.map((cell, i) => {
          if (!cell.day) return <div key={`e-${i}`} className="cal-cell empty" />;
          const list = showsOn(cell.day);
          const hol = holidayOn(cursor.year, cursor.month, cell.day);
          const isToday =
            cursor.year === save.year && cursor.month === save.month && cell.day === save.day;
          return (
            <div key={cell.day} className={cn("cal-cell", isToday && "today", hol?.dark && "dark")}>
              <span className="cal-num">{cell.day}</span>
              {hol ? <span className="cal-hol">{hol.short}</span> : null}
              {list.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  className={cn("cal-chip", `kind-${sh.kind}`)}
                  onClick={() => save.openShow(sh.id)}
                >
                  {sh.kind === "tv" ? "TV" : sh.kind === "event" ? (sh.finale ? "FIN" : "EVT") : sh.abroad ? "LIVE" : "HS"}{" "}
                  {sh.abroad ? sh.abroad.split(" ")[0] : sh.name.split(" ")[0]}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      <ul className="space-y-2">
        {mine
          .filter((sh) => sh.month === cursor.month && sh.year === cursor.year)
          .sort((a, b) => a.day - b.day)
          .map((sh) => (
            <li key={sh.id}>
              <button type="button" className="show-row" onClick={() => save.openShow(sh.id)}>
                {sh.kind === "house" && sh.abroad ? (
                  <span className="kind-pill kind-house">Live</span>
                ) : (
                  <KindPill kind={sh.kind} />
                )}
                <span className="min-w-0 flex-1 truncate text-left">
                  <span className="block poster text-lg leading-none">{sh.name}</span>
                  <span className="text-xs text-muted">
                    {dateLabel(sh.year, sh.month, sh.day)} · {save.venues[sh.venueId]?.name}
                    {sh.finale ? " · Season finale" : ""}
                  </span>
                </span>
                <span className="text-xs text-subtle">
                  {sh.booked || sh.segments.length ? "Carded" : "Unbooked"}
                </span>
              </button>
            </li>
          ))}
      </ul>
    </div>
  );
}
