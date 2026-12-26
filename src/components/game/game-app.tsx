"use client";

import { useEffect } from "react";
import { BroadcastScreen } from "@/components/game/office-broadcast";
import { CalendarScreen } from "@/components/game/office-calendar";
import { CircuitScreen } from "@/components/game/office-circuit";
import { DeskScreen } from "@/components/game/office-desk";
import { BookScreen } from "@/components/game/office-book";
import { LedgerScreen } from "@/components/game/office-ledger";
import { MailScreen } from "@/components/game/office-mail";
import { RosterScreen } from "@/components/game/office-roster";
import { RunScreen } from "@/components/game/office-run";
import { OfficeShell } from "@/components/game/office-shell";
import { SetupScreen } from "@/components/game/setup-screen";
import { MatchScreen } from "@/components/game/match-screen";
import { StarCreateScreen, StarDesk } from "@/components/game/superstar-screens";
import { TitleScreen } from "@/components/game/title-screen";
import { ViewportRoot } from "@/components/game/viewport-root";
import { useGameStore } from "@/store/game-store";

export function GameApp() {
  const screen = useGameStore((s) => s.screen);
  const mode = useGameStore((s) => s.mode);
  const hydrated = useGameStore((s) => s.hydrated);
  const theme = useGameStore((s) => s.theme);

  useEffect(() => {
    void Promise.resolve(useGameStore.persist.rehydrate()).then(() => {
      useGameStore.setState({ hydrated: true });
    });
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme === "day" ? "day" : "night";
  }, [theme]);

  if (!hydrated) {
    return (
      <ViewportRoot>
        <div className="min-h-dvh bg-bg" />
      </ViewportRoot>
    );
  }

  return (
    <ViewportRoot>
      {screen === "title" || screen === "fork" ? (
        <TitleScreen fork={screen === "fork"} />
      ) : screen === "setup" ? (
        <SetupScreen />
      ) : screen === "star-create" ? (
        <StarCreateScreen />
      ) : screen === "match" && mode === "superstar" ? (
        <MatchScreen />
      ) : screen === "star" || mode === "superstar" ? (
        <StarDesk />
      ) : (
        <OfficeApp />
      )}
    </ViewportRoot>
  );
}

function OfficeApp() {
  const screen = useGameStore((s) => s.screen);
  return (
    <OfficeShell>
      {screen === "calendar" ? (
        <CalendarScreen />
      ) : screen === "book" ? (
        <BookScreen />
      ) : screen === "run" ? (
        <RunScreen />
      ) : screen === "roster" ? (
        <RosterScreen />
      ) : screen === "broadcast" ? (
        <BroadcastScreen />
      ) : screen === "ledger" ? (
        <LedgerScreen />
      ) : screen === "circuit" ? (
        <CircuitScreen />
      ) : screen === "mail" ? (
        <MailScreen />
      ) : (
        <DeskScreen />
      )}
    </OfficeShell>
  );
}
