import type { ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  Globe,
  Inbox,
  Tv,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Money, ThemeToggle } from "@/components/game/office-bits";
import { SaveLoadButton } from "@/components/game/save-load";
import { CompanyLogo } from "@/components/game/company-logo";
import { dateLabel, formatMoney } from "@/lib/game/booking";
import { MONTHS } from "@/lib/game/booking-data";
import { unreadMail } from "@/lib/game/mail";
import { StatBar } from "@/components/game/bits";
import type { Screen } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

const NAV: { id: Screen; label: string; icon: typeof Building2 }[] = [
  { id: "office", label: "Office", icon: Building2 },
  { id: "mail", label: "Mail", icon: Inbox },
  { id: "calendar", label: "Dates", icon: CalendarDays },
  { id: "roster", label: "Roster", icon: Users },
  { id: "broadcast", label: "TV", icon: Tv },
  { id: "ledger", label: "Books", icon: Wallet },
  { id: "circuit", label: "Towns", icon: Globe },
];

export function OfficeShell({ children }: { children: ReactNode }) {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const openRoster = useGameStore((s) => s.openRoster);
  const fired = useGameStore((s) => s.fired);
  const role = useGameStore((s) => s.role);
  const playerName = useGameStore((s) => s.playerName);
  const year = useGameStore((s) => s.year);
  const month = useGameStore((s) => s.month);
  const day = useGameStore((s) => s.day);
  const dayPhase = useGameStore((s) => s.dayPhase);
  const money = useGameStore((s) => s.money);
  const showBudget = useGameStore((s) => s.showBudget);
  const ownerHappiness = useGameStore((s) => s.ownerHappiness);
  const promotions = useGameStore((s) => s.promotions);
  const companyId = useGameStore((s) => s.companyId);
  const promo = promotions[companyId];
  const unread = useGameStore((s) => unreadMail(s));

  if (fired) {
    return (
      <div className="office-root">
        <div className="fired-screen">
          <p className="text-xs uppercase tracking-[0.28em] text-muted">The office</p>
          <h1 className="mt-2 text-6xl text-fg">You're fired</h1>
          <p className="mt-4 max-w-md text-muted">
            {promo?.ownerName ?? "The owner"} let you go. The dirt sheets will have it.
          </p>
          <Button className="poster mt-8 tracking-widest" onClick={() => setScreen("title")}>
            Main menu
          </Button>
        </div>
      </div>
    );
  }

  const cash = role === "owner" ? (promo?.money ?? money) : showBudget;
  const cashLabel = role === "owner" ? "Bank" : "Budget";
  const current = NAV.some((n) => n.id === screen) ? screen : "office";

  return (
    <div className="office-root">
      <header className="office-top hud-safe">
        <div className="flex min-w-0 items-center gap-3">
          {promo ? <CompanyLogo promoId={promo.id} name={promo.shortName} size={44} /> : null}
          <div className="min-w-0">
            <p className="truncate text-xs uppercase tracking-[0.22em] text-subtle">
              {role === "owner" ? "Owner" : "Booker"} · {playerName}
            </p>
            <h1 className="poster truncate text-xl leading-none text-fg sm:text-2xl">
              {promo?.name ?? "Iron Circuit"}
            </h1>
          </div>
        </div>
        <div className="office-cash">
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => setScreen("title")}>
              Menu
            </Button>
            <ThemeToggle className="rounded-md border border-border" />
            <SaveLoadButton className="rounded-md border border-border" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-subtle">
              {dayPhase === "pm" ? "Evening" : "Morning"}
            </p>
            <p className="poster text-lg tabular text-fg">
              {MONTHS[month - 1]?.slice(0, 3)} {day}
            </p>
            <p className="text-xs text-muted">{dateLabel(year, month, day)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-subtle">{cashLabel}</p>
            <p className="poster text-lg">
              <Money n={cash} />
            </p>
            {role === "booker" ? (
              <p className="text-xs text-muted">Owner {formatMoney(promo?.money ?? 0)}</p>
            ) : (
              <p className="text-xs text-muted">Pop {promo?.popularity ?? 0}</p>
            )}
          </div>
        </div>
        {role === "booker" ? (
          <div className="office-mood">
            <StatBar
              label={`${promo?.ownerName ?? "Owner"} mood`}
              value={ownerHappiness}
              tone={ownerHappiness >= 55 ? "good" : ownerHappiness >= 30 ? "warn" : "danger"}
            />
          </div>
        ) : null}
      </header>
      <div className="office-body">
        <main className="office-main">{children}</main>
        <div id="office-overlay-root" className="office-overlay-root" />
      </div>
      <nav className="office-nav dock-safe">
        {NAV.map((item) => {
          const Icon = item.icon;
          const on = current === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={on ? "on" : undefined}
              onClick={() => (item.id === "roster" ? openRoster("roster") : setScreen(item.id))}
            >
              <span className="nav-icon">
                <span className="nav-glyph">
                  <Icon size={18} strokeWidth={2.4} />
                </span>
                {item.id === "mail" && unread > 0 ? (
                  <span className="nav-badge">{unread > 9 ? "9+" : unread}</span>
                ) : null}
              </span>
              <span className="nav-label">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
