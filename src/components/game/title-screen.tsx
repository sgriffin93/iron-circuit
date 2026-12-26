import { Button } from "@/components/ui/button";
import { unlockAudio } from "@/components/game/audio";
import { ThemeToggle } from "@/components/game/office-bits";
import { SaveLoadSheet } from "@/components/game/save-load";
import { OfflinePack } from "@/components/game/offline-pack";
import { UpdateCheck } from "@/components/game/update-check";
import { useGameStore } from "@/store/game-store";
import { useState } from "react";

export function TitleScreen({ fork = false }: { fork?: boolean }) {
  const mode = useGameStore((s) => s.mode);
  const playerId = useGameStore((s) => s.playerId);
  const canContinue = Boolean(playerId && (mode === "booker" || mode === "superstar"));
  const setScreen = useGameStore((s) => s.setScreen);
  const [loading, setLoading] = useState(false);

  return (
    <div className="relative min-h-dvh overflow-x-hidden overflow-y-auto bg-bg">
      <img
        src="/sprites/bg/title.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover pixelated"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/80 to-bg/30" />
      <div className="absolute right-3 top-3 z-20 hud-safe">
        <ThemeToggle className="rounded-md border border-border-strong bg-surface/85" />
      </div>
      <div className="title-hero hud-safe">
        <p className="text-xs uppercase tracking-[0.28em] text-muted">Pro wrestling</p>
        <h1 className="title-mark mt-2 text-fg">IRON CIRCUIT</h1>
        <p className="mt-4 max-w-md text-sm text-muted">
          {fork
            ? "Two ways in. The office and the life do not share a save."
            : "Run a promotion, or live one wrestler's career."}
        </p>
        {fork ? (
          <div className="title-actions">
            <div>
              <Button
                size="lg"
                className="poster w-full tracking-widest"
                onClick={() => {
                  unlockAudio();
                  setScreen("setup");
                }}
              >
                Run The City
              </Button>
              <p className="mt-1 text-xs text-subtle">Owner or booker.</p>
            </div>
            <div>
              <Button
                size="lg"
                variant="outline"
                className="poster w-full tracking-widest"
                onClick={() => {
                  unlockAudio();
                  setScreen("star-create");
                }}
              >
                Live The Life
              </Button>
              <p className="mt-1 text-xs text-subtle">You are the wrestler.</p>
            </div>
            <Button size="lg" variant="ghost" onClick={() => setScreen("title")}>
              Back
            </Button>
          </div>
        ) : (
          <div className="title-actions">
            {canContinue ? (
              <Button
                size="lg"
                className="poster tracking-widest"
                onClick={() => {
                  unlockAudio();
                  setScreen(mode === "superstar" ? "star" : "office");
                }}
              >
                {mode === "superstar" ? "Continue the life" : "Continue the office"}
              </Button>
            ) : null}
            <Button
              size="lg"
              variant={canContinue ? "outline" : "primary"}
              className="poster tracking-widest"
              onClick={() => {
                unlockAudio();
                setScreen("fork");
              }}
            >
              New game
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="poster tracking-widest"
              onClick={() => {
                unlockAudio();
                setLoading(true);
              }}
            >
              Load
            </Button>
            <OfflinePack />
            <UpdateCheck />
          </div>
        )}
        <a href="/superstar-layout.html" className="mt-4 inline-flex min-h-11 items-center text-sm text-muted underline">
          Superstar layout
        </a>
      </div>
      {loading ? <SaveLoadSheet mode="load" allowPileSwitch onClose={() => setLoading(false)} /> : null}
    </div>
  );
}
