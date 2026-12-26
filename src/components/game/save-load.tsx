import { useState } from "react";
import { Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompanyLogo } from "@/components/game/company-logo";
import { OfficeOverlay } from "@/components/game/office-overlay";
import {
  deleteSlot,
  listSlots,
  slotDateLine,
  slotTitle,
  slotWhen,
  type SlotPile,
  type SlotSummary,
} from "@/lib/game/saves";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";

type SheetMode = "save" | "load";
type Pending = { kind: "overwrite" | "load" | "delete"; index: number } | null;

export function SaveLoadSheet({
  mode: initialMode,
  allowSwitch = false,
  pile: lockedPile,
  allowPileSwitch = false,
  onClose,
}: {
  mode: SheetMode;
  allowSwitch?: boolean;
  pile?: SlotPile;
  allowPileSwitch?: boolean;
  onClose: () => void;
}) {
  const saveToSlot = useGameStore((s) => s.saveToSlot);
  const loadFromSlot = useGameStore((s) => s.loadFromSlot);
  const gameMode = useGameStore((s) => s.mode);
  const [mode, setMode] = useState<SheetMode>(initialMode);
  const [pile, setPile] = useState<SlotPile>(
    lockedPile ?? (gameMode === "superstar" ? "superstar" : "booker"),
  );
  const [slots, setSlots] = useState<SlotSummary[]>(() => listSlots(lockedPile ?? (gameMode === "superstar" ? "superstar" : "booker")));
  const [pending, setPending] = useState<Pending>(null);
  const [error, setError] = useState("");
  const refresh = (next: SlotPile = pile) => setSlots(listSlots(next));

  const pickPile = (next: SlotPile) => {
    setPile(next);
    setPending(null);
    setError("");
    refresh(next);
  };

  const runSave = (index: number) => {
    try {
      saveToSlot(index, pile);
      setError("");
      setPending(null);
      refresh();
    } catch {
      setError("Could not write that slot. Try another, or delete one first.");
    }
  };

  const runLoad = (index: number) => {
    const ok = loadFromSlot(index, pile);
    if (!ok) {
      setError("That slot would not load.");
      return;
    }
    setPending(null);
    onClose();
  };

  const onPick = (slot: SlotSummary) => {
    setError("");
    if (mode === "save") {
      if (slot.empty) runSave(slot.index);
      else setPending({ kind: "overwrite", index: slot.index });
      return;
    }
    if (slot.empty) return;
    setPending({ kind: "load", index: slot.index });
  };

  const chosen = pending ? slots[pending.index] : null;
  const life = pile === "superstar";
  const heading =
    mode === "save" ? (life ? "Save the life" : "Save the office") : life ? "Load a life" : "Load an office";

  return (
    <OfficeOverlay onClose={onClose}>
      <div className="picker-sheet talks-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="poster text-2xl leading-none">{heading}</h3>
            <p className="mt-1 text-xs text-muted">
              {life
                ? "Six slots for wrestlers. The office keeps a different set."
                : "Six slots for promotions. The life keeps a different set."}
            </p>
          </div>
          <button type="button" className="min-h-11 min-w-11" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {allowPileSwitch ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" className="min-h-11" variant={pile === "booker" ? "primary" : "outline"} onClick={() => pickPile("booker")}>
              Run The City
            </Button>
            <Button size="sm" className="min-h-11" variant={pile === "superstar" ? "primary" : "outline"} onClick={() => pickPile("superstar")}>
              Live The Life
            </Button>
          </div>
        ) : null}

        {allowSwitch ? (
          <div className="mt-3 flex gap-2">
            <Button size="sm" className="min-h-11" variant={mode === "save" ? "primary" : "outline"} onClick={() => { setMode("save"); setPending(null); }}>
              Save
            </Button>
            <Button size="sm" className="min-h-11" variant={mode === "load" ? "primary" : "outline"} onClick={() => { setMode("load"); setPending(null); }}>
              Load
            </Button>
          </div>
        ) : null}

        <ul className="mt-4 space-y-2">
          {slots.map((slot) => (
            <li key={slot.index}>
              <div className={cn("slot-row", !slot.empty && "occupied")}>
                <button
                  type="button"
                  className="slot-main"
                  disabled={mode === "load" && slot.empty}
                  onClick={() => onPick(slot)}
                >
                  <span className="slot-index poster">{slot.index + 1}</span>
                  {slot.empty ? (
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block poster text-xl leading-none text-muted">Empty</span>
                      <span className="text-xs text-subtle">
                        {mode === "save" ? (life ? "Save this life here" : "Save this office here") : "Nothing saved"}
                      </span>
                    </span>
                  ) : slot.life ? (
                    <>
                      <CompanyLogo promoId={slot.companyId} name={slot.companyShort || slot.playerName} size={40} />
                      <span className="min-w-0 flex-1 text-left">
                        <span className="block truncate poster text-xl leading-none">{slot.playerName || "A wrestler"}</span>
                        <span className="block truncate text-xs text-muted">
                          {slot.companyShort || slot.companyName} · {slotDateLine(slot)}
                        </span>
                        <span className="text-xs text-subtle">The life · saved {slotWhen(slot)} · Seed {slot.seed}</span>
                      </span>
                    </>
                  ) : (
                    <>
                      <CompanyLogo promoId={slot.companyId} name={slot.companyShort || slot.companyName} size={40} />
                      <span className="min-w-0 flex-1 text-left">
                        <span className="block truncate poster text-xl leading-none">{slot.companyName}</span>
                        <span className="block truncate text-xs text-muted">
                          {slot.role === "booker" ? "Booker" : "Owner"} {slot.playerName} · {slotDateLine(slot)}
                        </span>
                        <span className="text-xs text-subtle">Saved {slotWhen(slot)} · Seed {slot.seed}</span>
                      </span>
                    </>
                  )}
                </button>
                {!slot.empty ? (
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Delete slot ${slot.index + 1}`}
                    onClick={() => {
                      setError("");
                      setPending({ kind: "delete", index: slot.index });
                    }}
                  >
                    <X size={16} />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>

        {error ? <p className="mt-3 text-sm text-warn">{error}</p> : null}

        {pending && chosen ? (
          <div className="slot-confirm mt-4">
            <p className="text-sm text-muted">
              {pending.kind === "overwrite"
                ? `Overwrite slot ${pending.index + 1}? ${slotTitle(chosen)} · ${slotDateLine(chosen)} will be replaced.`
                : pending.kind === "load"
                  ? `Load slot ${pending.index + 1}? ${slotTitle(chosen)} · ${slotDateLine(chosen)}. The game you have open is replaced unless you already saved it.`
                  : `Delete slot ${pending.index + 1}? ${slotTitle(chosen)} · ${slotDateLine(chosen)}. This cannot be undone.`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={pending.kind === "delete" ? "danger" : "primary"}
                onClick={() => {
                  if (pending.kind === "overwrite") runSave(pending.index);
                  else if (pending.kind === "load") runLoad(pending.index);
                  else {
                    deleteSlot(pile, pending.index);
                    setPending(null);
                    refresh();
                  }
                }}
              >
                {pending.kind === "overwrite" ? "Overwrite" : pending.kind === "load" ? "Load game" : "Delete"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </OfficeOverlay>
  );
}

export function SaveLoadButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const mode = useGameStore((s) => s.mode);
  const pile: SlotPile = mode === "superstar" ? "superstar" : "booker";
  return (
    <>
      <button
        type="button"
        className={cn("icon-btn", className)}
        onClick={() => setOpen(true)}
        aria-label={pile === "superstar" ? "Save and load the life" : "Save and load the office"}
        title={pile === "superstar" ? "Life saves" : "Office saves"}
      >
        <Save size={18} strokeWidth={2} />
      </button>
      {open ? <SaveLoadSheet mode="save" allowSwitch pile={pile} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
