import { useEffect, useState } from "react";
import { Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, StatBar } from "@/components/game/bits";
import { CompanyLogo } from "@/components/game/company-logo";
import { Field, Money, NumberField, ThemeToggle } from "@/components/game/office-bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { SaveLoadButton } from "@/components/game/save-load";
import { ShowNight } from "@/components/game/show-night";
import { StoryDesk } from "@/components/game/story-desk";
import { chapterJob, chapterLabel, playerStory } from "@/lib/game/stories";
import { UpdateCheck } from "@/components/game/update-check";
import { dateLabel, formatMoney } from "@/lib/game/booking";
import { seedCode } from "@/lib/game/rng";
import { MONTHS, SIZE_LABEL } from "@/lib/game/booking-data";
import { KIND_LABEL, PERK_LABEL } from "@/lib/game/contracts";
import { GIMMICKS } from "@/lib/game/data";
import { companyPencil, HABITS, habitOf, productOf, upcomingFor, upcomingIndie } from "@/lib/game/product";
import { ringMeeting } from "@/lib/game/star-call";
import {
  BACKGROUNDS,
  FINISH_MOVES,
  GYM_FOR_PROMO,
  SIGN_MOVES,
  draftRead,
  facesFor,
  gymById,
  gymsFor,
  heightLabel,
  howIStarted,
  parentCards,
  promoFull,
  promoShort,
  rollMoveName,
  rollRealName,
  rollRingName,
  startingShape,
  type NamedMove,
  type StarBackgroundId,
} from "@/lib/game/star-create";
import {
  ASK_LABEL,
  SLOT_LABEL,
  STIP_LABEL,
  TRAIN_ROOMS,
  companiesOnTheMap,
  freedomLine,
  freedomOf,
  classDue,
  lifeLabel,
  lifeOf,
  morningChoices,
  paperChoices,
  pitchGate,
  preMatchBrief,
} from "@/lib/game/superstar";
import { isSheet } from "@/lib/game/press";
import { legendFact } from "@/lib/game/legacy";
import type { Alignment, CardSlot, Gender, StarFreedom, StarPaperAsk, StarStip, Style, Wrestler } from "@/lib/game/types";
import { STAT_KEYS } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/game-store";

const STYLES: { id: Style; label: string }[] = [
  { id: "powerhouse", label: "Power" },
  { id: "technician", label: "Technician" },
  { id: "highflyer", label: "Flyer" },
  { id: "brawler", label: "Brawler" },
  { id: "allrounder", label: "All-rounder" },
];

const ALIGNS: { id: Alignment; label: string }[] = [
  { id: "face", label: "Face" },
  { id: "heel", label: "Heel" },
  { id: "tweener", label: "Tweener" },
];

const STAT_LABEL: Record<(typeof STAT_KEYS)[number], string> = {
  power: "Power",
  technical: "Technical",
  aerial: "Aerial",
  charisma: "Charisma",
  stamina: "Stamina",
  psychology: "Psychology",
  toughness: "Toughness",
};

const TABS = [
  { id: "today", label: "Tonight" },
  { id: "gym", label: "Gym" },
  { id: "look", label: "Look" },
  { id: "calls", label: "Calls" },
  { id: "file", label: "File" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function roomWord(room: StarFreedom) {
  if (room === "open") return "The veteran calls it, unless they trust you. You work what they call.";
  if (room === "leeway") return "Most of it is rehearsed. The veteran calls the open spot.";
  return "The producer called the match. You perform it.";
}

function alignWord(alignment: Alignment) {
  if (alignment === "face") return "Face";
  if (alignment === "heel") return "Heel";
  return "Tweener";
}

function sizeWord(you: Wrestler, opp: Wrestler) {
  const gap = opp.popularity - you.popularity;
  if (gap >= 12) return "A bigger name";
  if (gap <= -12) return "Underneath you";
  return "About your size";
}

function styleLabel(style: Style) {
  return STYLES.find((s) => s.id === style)?.label ?? style;
}

const STYLE_WORD: Record<Style, string> = {
  powerhouse: "Power",
  technician: "Technical",
  highflyer: "Flying",
  brawler: "Brawling",
  allrounder: "All-rounder",
};

function groupedMoves(list: NamedMove[], style: Style) {
  const order = [style, ...STYLES.map((s) => s.id).filter((id) => id !== style)];
  return order
    .map((id) => ({ id, label: STYLE_WORD[id], moves: list.filter((m) => m.style === id) }))
    .filter((g) => g.moves.length > 0);
}

function stockName(list: NamedMove[], move: string, name: string) {
  const row = list.find((m) => m.move === move);
  if (!name.trim()) return true;
  if (!row) return false;
  return row.names.includes(name) || name === row.move;
}

function nameForMove(list: NamedMove[], move: string) {
  const row = list.find((m) => m.move === move);
  return row?.names[0] ?? move;
}

function guessMove(list: NamedMove[], name: string, move?: string) {
  if (move && list.some((m) => m.move === move)) return move;
  return list.find((m) => m.move === name || m.names.includes(name))?.move ?? list[0]!.move;
}

function MoveFields({
  catalog,
  style,
  moveLabel,
  nameLabel,
  move,
  name,
  onMove,
  onName,
}: {
  catalog: NamedMove[];
  style: Style;
  moveLabel: string;
  nameLabel: string;
  move: string;
  name: string;
  onMove: (move: string) => void;
  onName: (name: string) => void;
}) {
  const groups = groupedMoves(catalog, style);
  const known = catalog.some((m) => m.move === move);
  return (
    <div className="grid gap-3">
      <Field label={moveLabel}>
        <select className="field" value={move} onChange={(e) => onMove(e.target.value)}>
          {!known ? <option value={move}>{move}</option> : null}
          {groups.map((g) => (
            <optgroup key={g.id} label={g.label}>
              {g.moves.map((m) => (
                <option key={m.move} value={m.move}>
                  {m.move}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
        <Field label={nameLabel}>
          <input className="field" value={name} maxLength={32} onChange={(e) => onName(e.target.value)} />
        </Field>
        <Button
          type="button"
          variant="outline"
          className="w-11 shrink-0 px-0"
          aria-label={`Randomize ${nameLabel}`}
          onClick={() => onName(rollMoveName(catalog, move))}
        >
          <Dices size={16} aria-hidden />
        </Button>
      </div>
    </div>
  );
}

const OPENING_FINISH = FINISH_MOVES.find((m) => m.style === "allrounder") ?? FINISH_MOVES[0]!;
const OPENING_SIGN = SIGN_MOVES.find((m) => m.style === "allrounder") ?? SIGN_MOVES[0]!;

export function StarCreateScreen() {
  const startSuperstar = useGameStore((s) => s.startSuperstar);
  const setScreen = useGameStore((s) => s.setScreen);
  const [gender, setGender] = useState<Gender>("man");
  const [name, setName] = useState("Marcus Hale");
  const [ringName, setRingName] = useState("The Iron Kid");
  const [portraitId, setPortraitId] = useState("you-m-01");
  const [heightIn, setHeightIn] = useState(70);
  const [weightLb, setWeightLb] = useState(175);
  const [sizeTouched, setSizeTouched] = useState(false);
  const [hometown, setHometown] = useState("Iron Valley");
  const [age, setAge] = useState(21);
  const [backgroundId, setBackgroundId] = useState<StarBackgroundId>("no-name");
  const [parentIndex, setParentIndex] = useState(0);
  const [gymId, setGymId] = useState("iva-catch");
  const [askDraft, setAskDraft] = useState(false);
  const [alignment, setAlignment] = useState<Alignment>("face");
  const [style, setStyle] = useState<Style>("allrounder");
  const [gimmick, setGimmick] = useState("Green. Hungry. Not a gimmick yet.");
  const [finisherMove, setFinisherMove] = useState(OPENING_FINISH.move);
  const [finisher, setFinisher] = useState(OPENING_FINISH.names[0] ?? OPENING_FINISH.move);
  const [signatureMove, setSignatureMove] = useState(OPENING_SIGN.move);
  const [signature, setSignature] = useState(OPENING_SIGN.names[0] ?? OPENING_SIGN.move);

  const faces = facesFor(gender);
  const face = faces.find((f) => f.id === portraitId) ?? faces[0]!;
  const parents = parentCards();
  const parent = backgroundId === "second-gen" && parents.length ? parents[parentIndex % parents.length]! : null;
  const gyms = gymsFor(backgroundId, parent?.promotionId);
  const gym = gyms.find((g) => g.id === gymId) ?? gyms[0]!;
  const bg = BACKGROUNDS.find((b) => b.id === backgroundId) ?? BACKGROUNDS[0]!;
  const shape = startingShape(style, backgroundId);
  const parentGymId = parent ? GYM_FOR_PROMO[parent.promotionId] : null;
  const parentGym = parentGymId ? gymById(parentGymId) : null;
  const started = howIStarted({
    backgroundId,
    ringName,
    realName: name,
    hometown,
    gymName: gym.name,
    gymCity: gym.city,
    parentRingName: parent?.ringName ?? null,
  });
  const rollKayfabeNow = () =>
    rollRingName(gender, Math.random, { style, alignment, lookId: face.lookId, realName: name });

  const applyFace = (nextId: string, forceSize: boolean) => {
    const next = facesFor(gender).find((f) => f.id === nextId) ?? facesFor(gender)[0];
    if (!next) return;
    setPortraitId(next.id);
    if (forceSize || !sizeTouched) {
      setHeightIn(next.heightIn);
      setWeightLb(next.weightLb);
      if (forceSize) setSizeTouched(false);
    }
  };

  const pickGender = (next: Gender) => {
    const first = facesFor(next)[0];
    setGender(next);
    if (!first) return;
    setPortraitId(first.id);
    if (!sizeTouched) {
      setHeightIn(first.heightIn);
      setWeightLb(first.weightLb);
    }
  };

  const pickBackground = (id: StarBackgroundId) => {
    const nextParent = id === "second-gen" && parents.length ? parents[parentIndex % parents.length] : null;
    const list = gymsFor(id, nextParent?.promotionId);
    setBackgroundId(id);
    if (id !== "second-gen") setAskDraft(false);
    if (!list.some((g) => g.id === gymId)) setGymId(list[0]?.id ?? "iva-catch");
  };

  const pickStyle = (next: Style) => {
    const finish = FINISH_MOVES.find((m) => m.style === next);
    const sign = SIGN_MOVES.find((m) => m.style === next);
    if (finish && stockName(FINISH_MOVES, finisherMove, finisher)) {
      setFinisherMove(finish.move);
      setFinisher(finish.names[0] ?? finish.move);
    }
    if (sign && stockName(SIGN_MOVES, signatureMove, signature)) {
      setSignatureMove(sign.move);
      setSignature(sign.names[0] ?? sign.move);
    }
    setStyle(next);
  };

  const takeLastName = () => {
    if (!parent) return;
    const last = parent.name.trim().split(/\s+/).at(-1);
    if (!last) return;
    setName((prev) => {
      const parts = prev.trim().split(/\s+/).filter(Boolean);
      if (parts.length === 0) return last;
      parts[parts.length - 1] = last;
      return parts.join(" ");
    });
  };

  const feet = Math.floor(heightIn / 12);
  const inches = heightIn % 12;

  return (
    <div className="office-root">
      <div className="office-main hud-safe">
        <p className="text-xs uppercase tracking-[0.28em] text-subtle">Superstar</p>
        <h1 className="page-mark mt-2">Start at the bottom</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Pick who walks in, then the name. The gym tapes your ankles. The heel takes the match. The face sells and looks for a hope spot. You follow the veteran unless they trust you to call it. If somebody misses, you help fix it.
        </p>
        <p className="mt-2 max-w-xl text-xs text-subtle">
          This starts a new career. Save the office first if you want that game later.
        </p>

        <h2 className="poster mt-8 text-xl">Gender</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant={gender === "man" ? "primary" : "outline"} onClick={() => pickGender("man")}>
            Man
          </Button>
          <Button variant={gender === "woman" ? "primary" : "outline"} onClick={() => pickGender("woman")}>
            Woman
          </Button>
        </div>

        <h2 className="poster mt-8 text-xl">Name</h2>
        <div className="mt-3 grid max-w-xl gap-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <Field label="Real name">
              <input className="field" value={name} maxLength={28} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Button
              type="button"
              variant="outline"
              className="w-11 shrink-0 px-0"
              aria-label="Randomize real name"
              onClick={() => {
                const nextName = rollRealName(gender);
                setName(nextName);
                setRingName(rollRingName(gender, Math.random, { style, alignment, lookId: face.lookId, realName: nextName }));
              }}
            >
              <Dices size={16} aria-hidden />
            </Button>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <Field label="Kayfabe name">
              <input className="field" value={ringName} maxLength={28} onChange={(e) => setRingName(e.target.value)} />
            </Field>
            <Button
              type="button"
              variant="outline"
              className="w-11 shrink-0 px-0"
              aria-label="Randomize kayfabe name"
              onClick={() => setRingName(rollKayfabeNow())}
            >
              <Dices size={16} aria-hidden />
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => {
              const nextName = rollRealName(gender);
              setName(nextName);
              setRingName(rollRingName(gender, Math.random, { style, alignment, lookId: face.lookId, realName: nextName }));
            }}
          >
            <Dices size={16} aria-hidden /> Both names
          </Button>
        </div>

        <h2 className="poster mt-8 text-xl">The face</h2>
        <p className="mt-2 max-w-xl text-sm text-muted">Eight looks.</p>
        <div className="mt-3 grid max-w-xl grid-cols-4 gap-2">
          {faces.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-label={`${option.label}, ${heightLabel(option.heightIn)}, ${option.weightLb} pounds`}
              className={cn(
                "overflow-hidden rounded-lg border bg-surface",
                portraitId === option.id ? "border-accent ring-2 ring-accent" : "border-border",
              )}
              onClick={() => applyFace(option.id, false)}
            >
              <img src={`/portraits/${option.id}.jpg`} alt="" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-fg">
          {face.label}. {heightLabel(face.heightIn)} and {face.weightLb} lb on the photo.
        </p>
        {face.heightIn !== heightIn || face.weightLb !== weightLb ? (
          <Button type="button" size="sm" variant="ghost" className="mt-2" onClick={() => applyFace(face.id, true)}>
            Use the photo's size
          </Button>
        ) : null}

        <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
          <Field label="Feet">
            <NumberField
              value={feet}
              min={5}
              max={7}
              onCommit={(next) => {
                setSizeTouched(true);
                setHeightIn(Math.min(84, Math.max(60, next * 12 + inches)));
              }}
            />
          </Field>
          <Field label="Inches">
            <NumberField
              value={inches}
              min={0}
              max={11}
              onCommit={(next) => {
                setSizeTouched(true);
                setHeightIn(Math.min(84, Math.max(60, feet * 12 + next)));
              }}
            />
          </Field>
          <Field label="Pounds">
            <NumberField
              value={weightLb}
              min={110}
              max={420}
              onCommit={(next) => {
                setSizeTouched(true);
                setWeightLb(next);
              }}
            />
          </Field>
        </div>
        <p className="mt-2 text-xs text-subtle">
          {heightLabel(heightIn)} · {weightLb} lb. Five foot even up to seven foot.
        </p>

        <div className="mt-6 grid max-w-xl gap-4">
          <Field label="Age">
            <NumberField value={age} min={18} max={40} onCommit={setAge} />
          </Field>
          <Field label="Hometown">
            <input className="field" value={hometown} maxLength={32} onChange={(e) => setHometown(e.target.value)} />
          </Field>
        </div>

        <h2 className="poster mt-8 text-xl">Where you came from</h2>
        <div className="mt-3 flex max-w-xl flex-wrap gap-2">
          {BACKGROUNDS.map((b) => (
            <Button
              key={b.id}
              size="sm"
              className="min-h-11"
              variant={backgroundId === b.id ? "primary" : "outline"}
              onClick={() => pickBackground(b.id)}
            >
              {b.label}
            </Button>
          ))}
        </div>
        <p className="mt-3 max-w-xl text-sm text-muted">{bg.blurb}</p>
        <div className="mt-3 max-w-xl rounded-xl border border-border bg-surface p-3">
          <p className="text-xs uppercase tracking-widest text-subtle">{started.title}</p>
          <p className="mt-2 text-sm text-fg">{started.body}</p>
        </div>
        <div className="mt-3 max-w-xl rounded-xl border border-border bg-surface p-3">
          <p className="text-xs uppercase tracking-widest text-subtle">Walking in</p>
          <p className="mt-1 text-sm text-fg">
            Over {shape.popularity}. {formatMoney(shape.money)} in the boot. Record {shape.wins}-{shape.losses}.
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
            {STAT_KEYS.map((key) => (
              <li key={key} className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-muted">{STAT_LABEL[key]}</span>
                <span className="tabular text-fg">{shape.stats[key]}</span>
              </li>
            ))}
          </ul>
        </div>

        <h2 className="poster mt-8 text-xl">Where you start</h2>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Iron Valley is always a door. The other rooms depend on the life you already had.
        </p>
        {parent ? (
          <div className="mt-4 max-w-xl space-y-3">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 rounded-xl border border-border bg-surface p-3">
                <div className="flex items-start gap-3">
                  <CompanyLogo promoId={parent.promotionId} name={promoShort(parent.promotionId)} size={48} />
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-widest text-subtle">Already in the business</p>
                    <p className="poster text-lg text-fg">{parent.ringName}</p>
                    <p className="text-sm text-muted">
                      {parent.name} · {promoFull(parent.promotionId)}
                    </p>
                    <p className="mt-1 text-xs text-subtle">
                      Age {parent.age}. The towns know the name. Over {parent.popularity}.
                    </p>
                  </div>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-11 shrink-0 px-0"
                aria-label="Another parent"
                onClick={() => setParentIndex((n) => n + 1)}
              >
                <Dices size={16} aria-hidden />
              </Button>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" size="sm" variant="outline" onClick={takeLastName}>
                Take the last name
              </Button>
              {parentGym ? (
                <Button
                  type="button"
                  variant={!askDraft && gymId === parentGym.id ? "primary" : "outline"}
                  onClick={() => {
                    setAskDraft(false);
                    setGymId(parentGym.id);
                  }}
                >
                  Train at their gym
                </Button>
              ) : null}
              <Button type="button" variant={askDraft ? "accent" : "outline"} onClick={() => setAskDraft(true)}>
                Ask them to make the call
              </Button>
            </div>
            {askDraft ? (
              <p className="text-sm text-muted">
                {draftRead(parent.popularity)} If the office passes, you still start at {gym.name}.
              </p>
            ) : gym.id === parentGym?.id ? (
              <p className="text-sm text-muted">{gym.name}. The class is still a class.</p>
            ) : (
              <p className="text-sm text-muted">
                {parentGym
                  ? `Their gym is ${parentGym.name}. The highlighted room is where you start if nobody makes the call.`
                  : "Their office does not run a school you can walk into. Pick a gym."}
              </p>
            )}
          </div>
        ) : null}

        <div className="mt-4 grid max-w-xl gap-2">
          {gyms.map((option) => (
            <button
              key={option.id}
              type="button"
              className={cn(
                "min-h-11 rounded-xl border p-3 text-left",
                gym.id === option.id ? "border-accent bg-surface" : "border-border bg-surface",
              )}
              onClick={() => setGymId(option.id)}
            >
              <span className="poster text-lg text-fg">{option.name}</span>
              <span className="mt-1 block text-xs text-subtle">
                {option.city} · {promoShort(option.promoId)}
              </span>
              <span className="mt-1 block text-sm text-muted">{option.blurb}</span>
            </button>
          ))}
        </div>

        <h2 className="poster mt-8 text-xl">The act</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {ALIGNS.map((a) => (
            <Button key={a.id} variant={alignment === a.id ? "primary" : "outline"} onClick={() => setAlignment(a.id)}>
              {a.label}
            </Button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <Button key={s.id} variant={style === s.id ? "accent" : "outline"} onClick={() => pickStyle(s.id)}>
              {s.label}
            </Button>
          ))}
        </div>
        <div className="mt-6 grid max-w-xl gap-4">
          <Field label="Gimmick">
            <textarea
              className="field min-h-24 py-2"
              value={gimmick}
              maxLength={140}
              onChange={(e) => setGimmick(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            {GIMMICKS.map((g) => (
              <Button key={g} size="sm" variant={gimmick === g ? "primary" : "ghost"} onClick={() => setGimmick(g)}>
                {g}
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted">The move is what you do. The name is what the towns yell.</p>
          <MoveFields
            catalog={FINISH_MOVES}
            style={style}
            moveLabel="Finisher, the move"
            nameLabel="What you call the finish"
            move={finisherMove}
            name={finisher}
            onMove={(next) => {
              if (stockName(FINISH_MOVES, finisherMove, finisher)) setFinisher(nameForMove(FINISH_MOVES, next));
              setFinisherMove(next);
            }}
            onName={setFinisher}
          />
          <MoveFields
            catalog={SIGN_MOVES}
            style={style}
            moveLabel="Signature, the move"
            nameLabel="What you call the signature"
            move={signatureMove}
            name={signature}
            onMove={(next) => {
              if (stockName(SIGN_MOVES, signatureMove, signature)) setSignature(nameForMove(SIGN_MOVES, next));
              setSignatureMove(next);
            }}
            onName={setSignature}
          />
        </div>

        <div className="mt-8 flex flex-col gap-3 pb-8 sm:flex-row">
          <Button
            size="lg"
            className="poster tracking-widest"
            onClick={() =>
              startSuperstar({
                name,
                ringName,
                hometown,
                gender,
                age,
                alignment,
                style,
                gimmick,
                finisher,
                signature,
                finisherMove,
                signatureMove,
                portraitId: face.id,
                heightIn,
                weightLb,
                backgroundId,
                gymId: gym.id,
                parentId: parent?.id ?? null,
                askDraft: Boolean(parent) && askDraft,
              })
            }
          >
            {parent && askDraft ? "Ask for the call" : "Walk into the gym"}
          </Button>
          <Button size="lg" variant="ghost" onClick={() => setScreen("fork")}>
            Back
          </Button>
        </div>
      </div>
    </div>
  );
}

export function StarDesk() {
  const you = useGameStore((s) => s.wrestlers[s.playerId]);
  const star = useGameStore((s) => s.star);
  const year = useGameStore((s) => s.year);
  const month = useGameStore((s) => s.month);
  const day = useGameStore((s) => s.day);
  const money = useGameStore((s) => s.money);
  const phase = useGameStore((s) => s.phase);
  const dayPhase = useGameStore((s) => s.dayPhase);
  const road = useGameStore((s) => s.star?.night ?? null);
  const seed = useGameStore((s) => s.seed);
  const promotions = useGameStore((s) => s.promotions);
  const setScreen = useGameStore((s) => s.setScreen);
  const closeOpening = useGameStore((s) => s.starCloseOpening);
  const [tab, setTab] = useState<TabId>("today");
  const nightStep = road?.step ?? "";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [day, nightStep, dayPhase]);

  if (!you || !star) {
    return (
      <div className="office-root">
        <div className="office-main hud-safe">
          <p className="text-sm text-muted">No wrestler on the sheet.</p>
          <Button className="mt-4" onClick={() => setScreen("title")}>
            Menu
          </Button>
        </div>
      </div>
    );
  }

  const homeId = you.contract.promotionId;
  const home = (homeId && promotions[homeId]) || (phase === "school" ? promotions.iva : null);
  const room = useGameStore.getState();
  const freedom = freedomOf(room);
  const phaseLine = `${lifeLabel(lifeOf(useGameStore.getState()))}${dayPhase === "pm" ? " · Night" : " · Morning"}`;

  if (star.opening) {
    const bg =
      you.background === "Lucha kid"
        ? "/sprites/bg/ring.jpg"
        : you.background === "Indie kid"
          ? "/sprites/bg/indie.jpg"
          : you.background === "Second generation"
            ? "/sprites/bg/gym-locker.jpg"
            : you.background === "Nepo baby"
              ? "/sprites/bg/gym-office.jpg"
              : you.background === "College athlete"
                ? "/sprites/bg/gym.jpg"
                : "/sprites/bg/gym-iron.jpg";
    return (
      <div className="relative min-h-dvh overflow-hidden bg-bg">
        <img src={bg} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/90 to-bg/75" />
        <div className="office-main hud-safe relative z-10">
          <p className="text-xs uppercase tracking-[0.28em] text-subtle">Live the Life</p>
          <h1 className="page-mark mt-2">{star.opening.title}</h1>
          <p className="mt-2 text-sm text-muted">{you.ringName} · {you.background}</p>
          <p className="mt-4 max-w-xl text-sm text-fg">{star.opening.body}</p>
          <Button className="poster mt-8 tracking-widest" onClick={() => closeOpening()}>
            Walk into the gym
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="office-root">
      <div className="office-main hud-safe">
        <header>
          <div className="flex items-start gap-3">
            <WorkerPortrait wrestler={you} size={56} />
            <div className="min-w-0 flex-1">
              <p className="text-xs uppercase tracking-widest text-subtle">{phaseLine}</p>
              <h1 className="poster truncate text-2xl leading-none">{you.ringName}</h1>
              <p className="mt-1 truncate text-sm text-muted">
                {home?.shortName ?? "Unsigned"} · {MONTHS[month - 1]?.slice(0, 3)} {day}
              </p>
              <p className="text-xs text-subtle">Seed {seedCode(seed)}.</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <p className="poster text-lg text-fg">
                <Money n={money} />
              </p>
              <div className="flex items-center gap-1">
                <ThemeToggle className="rounded-md border border-border" />
                <SaveLoadButton className="rounded-md border border-border" />
                <Button size="sm" variant="ghost" onClick={() => setScreen("title")}>
                  Menu
                </Button>
              </div>
            </div>
          </div>
        </header>

        {star.last ? (
          <Panel className="blotter mt-4">
            <p className="text-xs uppercase tracking-widest text-subtle">{star.last.title}</p>
            <p className="mt-2 text-sm text-fg">{star.last.body}</p>
          </Panel>
        ) : null}

        {road ? null : <Sheets />}

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist">
          {TABS.map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={tab === t.id ? "primary" : "outline"}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.id === "calls" && (star.calls.length || star.factionOffer)
                ? ` ${star.calls.length + (star.factionOffer ? 1 : 0)}`
                : ""}
            </Button>
          ))}
        </div>

        <div className="mt-4 space-y-4">
          {tab === "today" && !road ? <TentpoleStrip /> : null}
          {tab === "today" ? <Tonight you={you} freedom={freedom} /> : null}
          {tab === "gym" ? <Gym /> : null}
          {tab === "look" ? <Look you={you} freedom={freedom} /> : null}
          {tab === "calls" ? <Calls /> : null}
          {tab === "file" ? <File you={you} freedom={freedom} /> : null}
        </div>

        <DayBar />
        <p className="mt-3 text-xs text-subtle">{dateLabel(year, month, day)}</p>
      </div>
    </div>
  );
}

function Sheets() {
  const lead = useGameStore((s) => s.news.find((n) => isSheet(n.source)));
  if (!lead) return null;
  return (
    <Panel className="mt-4">
      <p className="text-xs uppercase tracking-widest text-subtle">{lead.source}</p>
      <h2 className="poster mt-1 text-xl leading-tight">{lead.headline}</h2>
      <p className="mt-2 whitespace-pre-line text-sm text-muted">{lead.body}</p>
    </Panel>
  );
}

function DayBar() {
  const booking = useGameStore((s) => s.star?.booking ?? null);
  const worked = useGameStore((s) => s.star?.workedToday ?? false);
  const spent = useGameStore((s) => s.star?.morningSpent ?? false);
  const debrief = useGameStore((s) => s.star?.debrief ?? null);
  const dayPhase = useGameStore((s) => s.dayPhase);
  const hurtDays = useGameStore((s) => s.wrestlers[s.playerId]?.injuredWeeks ?? 0);
  const morning = useGameStore((s) => s.starMorning);
  const skip = useGameStore((s) => s.starSkipMorning);
  const road = useGameStore((s) => s.star?.night ?? null);
  if (debrief || road) return null;
  const night = dayPhase === "pm" || spent;
  const note =
    hurtDays > 0 && booking && !booking.taped
      ? "You're hurt. End the night and the office takes the note. No hit to booker trust."
      : booking?.assigned || booking?.accepted
        ? "Penciled on the sheet. Walk out and it's a no-show."
        : "Open indie booking. Take it or leave it.";
  return (
    <div className="mt-6 border-t border-border pt-3">
      {night && booking && !worked ? <p className="mb-2 text-xs text-muted">{note}</p> : null}
      {night ? (
        <Button className="poster w-full tracking-widest" onClick={morning}>
          End the night
        </Button>
      ) : (
        <Button className="w-full" variant="ghost" onClick={skip}>
          {booking ? "Head to the building" : "Stay in tonight"}
        </Button>
      )}
    </div>
  );
}

function Morning() {
  const you = useGameStore((s) => s.wrestlers[s.playerId]);
  const star = useGameStore((s) => s.star);
  const act = useGameStore((s) => s.starAct);
  const ask = useGameStore((s) => s.starAskDeal);
  const pitch = useGameStore((s) => s.starPitch);
  const leakTo = useGameStore((s) => s.starLeak);
  const [asking, setAsking] = useState(false);
  const [pitching, setPitching] = useState(false);
  const [leaking, setLeaking] = useState(false);
  const [query, setQuery] = useState("");
  if (!you || !star) return null;
  const hurt = (you.injuredWeeks ?? 0) > 0;
  const life = lifeOf(useGameStore.getState());
  const gate = pitchGate(useGameStore.getState());
  const choices = morningChoices(useGameStore.getState());
  const asks = paperChoices(useGameStore.getState());
  const wrestlers = useGameStore((s) => s.wrestlers);
  const promotions = useGameStore((s) => s.promotions);
  const booking = star.booking;
  const tonightOpp = booking?.opponentId ? wrestlers[booking.opponentId]?.ringName : null;
  const tonightPromo = booking ? promotions[booking.promotionId]?.shortName : null;
  const blurb =
    life === "school"
      ? "Morning is the gym. Class is weekly."
      : life === "indie"
        ? "Weekdays are the shift, the gym, and the phone. The weekend is the road."
        : life === "developmental"
          ? "Morning is class and extra work."
          : "Morning is rehearsal, media, the table.";
  return (
    <div className="space-y-3">
      <StoryDesk />
      <p className="text-sm text-muted">{blurb}</p>
      {booking ? (
        <p className="text-sm text-fg">
          Tonight: {booking.kind === "spar" ? "class" : booking.kind === "promo" ? "a mic" : "a match"}
          {tonightOpp ? ` with ${tonightOpp}` : ""}
          {tonightPromo ? ` · ${tonightPromo}` : ""}. {booking.assigned ? "You're written in." : "They offered it. Take it or leave it tonight."}
        </p>
      ) : (
        <p className="text-sm text-muted">Nothing on the sheet yet.</p>
      )}
      {booking?.note ? <p className="text-sm text-fg">{booking.note}</p> : null}
      {hurt ? <p className="text-sm text-warn">You're hurt. Rest is the morning.</p> : null}
      {star.gearOrder ? (
        <p className="text-xs text-subtle">
          {star.gearOrder.label} arrives in {star.gearOrder.days} day{star.gearOrder.days === 1 ? "" : "s"}. You're in {star.gear}.
        </p>
      ) : null}
      {star.paper ? (
        <p className="text-xs text-subtle">The office has your ask. {star.paper.daysLeft} day{star.paper.daysLeft === 1 ? "" : "s"} left on the call.</p>
      ) : null}
      {asking ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-subtle">What you ask for</p>
          {asks.map((item) => (
            <button
              key={item.id}
              type="button"
              className="min-h-11 w-full rounded-xl border border-border bg-surface p-3 text-left"
              onClick={() => ask(item.id as StarPaperAsk)}
            >
              <span className="poster text-lg text-fg">{item.label}</span>
              <span className="mt-1 block text-sm text-muted">{item.blurb}</span>
            </button>
          ))}
          <Button variant="ghost" onClick={() => setAsking(false)}>
            Never mind
          </Button>
        </div>
      ) : leaking ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-subtle">The sheets</p>
          <p className="text-sm text-muted">They print it. Sometimes the office finds out who called.</p>
          {(
            [
              ["hype", "Hype your own work", "If the last match was a 74 or better, you pick up two points. A 35% chance the office sees the quote."],
              ["bury", "Bury your rival", "Their push takes a hit. The program heats up. The boys hear it."],
              ["rumor", "Plant release rumors", "Booker trust takes twelve. Other offices call more for five days. An exclusive deal can snap."],
            ] as const
          ).map(([id, label, blurb]) => (
            <button
              key={id}
              type="button"
              className="min-h-11 w-full rounded-xl border border-border bg-surface p-3 text-left"
              onClick={() => leakTo(id)}
            >
              <span className="poster text-lg text-fg">{label}</span>
              <span className="mt-1 block text-sm text-muted">{blurb}</span>
            </button>
          ))}
          <Button variant="ghost" onClick={() => setLeaking(false)}>
            Never mind
          </Button>
        </div>
      ) : pitching ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-subtle">Who you want</p>
          <p className="text-sm text-muted">Name somebody on this roster. They may say no. If they say yes, the finish is still theirs.</p>
          <input
            className="field"
            value={query}
            placeholder="Find a name"
            onChange={(e) => setQuery(e.target.value)}
          />
          {gate.pool.filter((opp) => opp.ringName.toLowerCase().includes(query.trim().toLowerCase())).length ? (
            gate.pool
              .filter((opp) => opp.ringName.toLowerCase().includes(query.trim().toLowerCase()))
              .map((opp) => (
                <button
                  key={opp.id}
                  type="button"
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left"
                  onClick={() => {
                    pitch(opp.id);
                    setPitching(false);
                    setQuery("");
                  }}
                >
                  <WorkerPortrait wrestler={opp} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-fg">{opp.ringName}</span>
                    <span className="block text-xs text-muted">
                      {alignWord(opp.alignment)} · age {opp.age} · {sizeWord(you, opp)}
                    </span>
                  </span>
                </button>
              ))
          ) : (
            <p className="text-sm text-muted">Nobody by that name.</p>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              setPitching(false);
              setQuery("");
            }}
          >
            Never mind
          </Button>
        </div>
      ) : (
        <div className="grid gap-2">
          {choices.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={(hurt && item.id !== "rest" && item.id !== "leak") || (item.id === "pitch" && gate.state !== "open")}
              className={cn(
                "min-h-11 rounded-xl border border-border bg-surface p-3 text-left",
                ((hurt && item.id !== "rest" && item.id !== "leak") || (item.id === "pitch" && gate.state !== "open")) && "opacity-40",
              )}
              onClick={() => {
                if (item.id === "ask-paper") setAsking(true);
                else if (item.id === "leak") setLeaking(true);
                else if (item.id === "pitch") setPitching(true);
                else act(item.id);
              }}
            >
              <span className="poster text-lg text-fg">{item.label}</span>
              <span className="mt-1 block text-sm text-muted">{item.blurb}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Debrief() {
  const note = useGameStore((s) => s.star?.debrief ?? null);
  const end = useGameStore((s) => s.starMorning);
  if (!note) return null;
  return (
    <div className="space-y-3">
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">
          {note.showName} · {note.won ? "You went over" : note.finish === "draw" ? "Broadway" : "You did the job"}
        </p>
        <h2 className="poster mt-1 text-2xl">{note.rating}</h2>
        <p className="mt-1 text-sm text-muted">
          {note.opponent} · {note.finish}
          {note.payday ? ` · ${formatMoney(note.payday)}` : " · gym rates"}
        </p>
        {note.town ? (
          <p className="mt-2 text-sm text-fg">
            {note.town}
            {note.miles ? ` · ${note.miles} miles` : ""}
            {note.merch ? ` · merch ${formatMoney(note.merch)}` : " · the table was quiet"}
            {note.gas || note.food ? ` · road ${formatMoney((note.gas ?? 0) + (note.food ?? 0))}` : ""}
            {note.shorted ? ` · shorted ${formatMoney(note.shorted)}` : ""}
          </p>
        ) : null}
        {note.creditsEarned != null ? (
          <p className="mt-2 text-sm text-fg">
            Credits +{note.creditsEarned}. Karma {note.karmaDelta && note.karmaDelta > 0 ? "+" : ""}
            {note.karmaDelta ?? 0}.
          </p>
        ) : null}
      </Panel>
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">{note.agentRole} · Gorilla</p>
        <h2 className="poster mt-1 text-xl">{note.agent}</h2>
        <p className="mt-2 text-sm text-fg">{note.agentLine}</p>
      </Panel>
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">{note.officeRole}</p>
        <h2 className="poster mt-1 text-xl">{note.office}</h2>
        <p className="mt-2 text-sm text-fg">{note.officeLine}</p>
      </Panel>
      <Button className="poster w-full tracking-widest" onClick={end}>
        End the night
      </Button>
    </div>
  );
}

function slotLine(slot?: CardSlot) {
  if (slot === "curtain-jerker") return "The building starts cold. Shine wakes them up. Two false finishes and the agent takes it.";
  if (slot === "popcorn-slot") return "The crowd is tired. Open with a high spot or the match starts down.";
  if (slot === "main-event") return "Main event. Fifteen minutes. Payday and the overness swing are bigger.";
  if (slot === "semi-main") return "Semi-main. The building is already in.";
  if (slot === "midcard") return "Midcard.";
  return "";
}

function stipLine(stip?: StarStip) {
  if (stip === "no-dq") return "No disqualification. Color pays. No fine.";
  if (stip === "cage") return "Steel cage. No disqualification.";
  if (stip === "loser-leaves-town") return "Loser leaves town. Do business on the way out.";
  if (stip === "submission") return "Submission.";
  if (stip === "iron-man") return "Iron man.";
  if (stip === "standard") return "One fall.";
  return "";
}

function TentpoleStrip() {
  const month = useGameStore((s) => s.month);
  const day = useGameStore((s) => s.day);
  const you = useGameStore((s) => s.wrestlers[s.playerId]);
  const promotions = useGameStore((s) => s.promotions);
  const phase = useGameStore((s) => s.phase);
  if (!you) return null;
  const life = lifeOf(useGameStore.getState());
  const indie = life === "indie";
  const homeId = you.contract.promotionId || (phase === "school" ? useGameStore.getState().companyId : "");
  const rows = indie ? upcomingIndie(month, day, 2) : homeId ? upcomingFor(homeId, month, day, 2) : [];
  if (!rows.length) return null;
  return (
    <Panel>
      <p className="text-xs uppercase tracking-widest text-subtle">{indie ? "Indie circuit" : "Upcoming tentpoles"}</p>
      <ul className="mt-2 space-y-1">
        {rows.map((row) => (
          <li key={row.tentpole.id} className="text-sm text-fg">
            {row.weeksOut === 0 ? "This week" : `${MONTHS[row.tentpole.month - 1] ?? "Month"}, week ${row.tentpole.week}`}
            {" — "}
            {row.tentpole.name}
            {indie ? ` · ${promotions[row.promotionId]?.shortName ?? row.promotionId}` : ""}
            {row.tentpole.scoutsPresent ? " · scouts" : ""}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Tonight({ you, freedom }: { you: Wrestler; freedom: StarFreedom }) {
  const booking = useGameStore((s) => s.star?.booking ?? null);
  const debrief = useGameStore((s) => s.star?.debrief ?? null);
  const spent = useGameStore((s) => s.star?.morningSpent ?? false);
  const dayPhase = useGameStore((s) => s.dayPhase);
  const promotions = useGameStore((s) => s.promotions);
  const wrestlers = useGameStore((s) => s.wrestlers);
  const days = you.injuredWeeks ?? 0;
  const pass = useGameStore((s) => s.starPass);
  const work = useGameStore((s) => s.starWork);
  const accept = useGameStore((s) => s.starAcceptDate);
  const ring = useGameStore((s) => s.starRing);
  const mic = useGameStore((s) => s.starPromo);
  const sit = useGameStore((s) => s.starSit);
  const tape = useGameStore((s) => s.starTape);
  const beat = useGameStore((s) => s.star?.beat ?? null);
  const answer = useGameStore((s) => s.starBeat);
  const forced = useGameStore((s) => s.star?.ringFreedom);
  const room = forced ?? freedom;

  const road = useGameStore((s) => s.star?.night ?? null);
  if (road && (road.step === "merch" || road.step === "payout" || road.step === "cards")) {
    return <ShowNight you={you} opp={booking?.opponentId ? wrestlers[booking.opponentId] ?? null : null} />;
  }
  if (debrief) return <Debrief />;
  if (dayPhase !== "pm" && !spent) return <Morning />;

  if (days > 6) {
    return <p className="text-sm text-muted">You're too hurt. Out of the ring for {days} more days.</p>;
  }

  if (!booking) {
    const life = lifeOf(useGameStore.getState());
    return (
      <div className="space-y-3">
      <StoryDesk />
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">No date</p>
        <p className="mt-2 text-sm text-muted">
          {days > 0
            ? "House shows are off while you're hurt. Television, the big building, and a blowoff still get written."
            : life === "school"
              ? "No class tonight."
              : life === "indie"
                ? "Nobody booked you. Call a promoter in the morning."
                : life === "developmental"
                  ? "Dark night."
                  : "You're not on the card."}
        </p>
      </Panel>
      </div>
    );
  }

  const promo = promotions[booking.promotionId];
  const opp = booking.opponentId ? wrestlers[booking.opponentId] : null;
  const talking = booking.kind === "promo" || booking.ask === "talk";
  const taken = Boolean(booking.assigned || booking.accepted);
  const brief = preMatchBrief(useGameStore.getState());
  const meeting = !talking && taken ? ringMeeting(useGameStore.getState(), room) : null;
  const minor = days > 0;
  const canTape = minor && !talking && !booking.taped;
  const where = booking.cardSlot ? SLOT_LABEL[booking.cardSlot] : "";
  const rules = booking.stipulation ? STIP_LABEL[booking.stipulation] : "";

  if (road && taken && !beat && !canTape) return <ShowNight you={you} opp={opp} />;

  return (
    <div className="space-y-4">
      <Panel>
        <div className="flex items-start gap-3">
          {opp ? <WorkerPortrait wrestler={opp} size={48} /> : promo ? <CompanyLogo promoId={promo.id} name={promo.shortName} size={48} /> : null}
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-widest text-subtle">
              {booking.kind === "spar" ? "Class match" : booking.assigned ? "Penciled on the sheet" : taken ? "You took the date" : "Open indie booking"} ·{" "}
              {promo?.shortName ?? "The office"}
            </p>
            <h2 className="poster mt-1 text-xl leading-tight">
              {talking ? "On the mic" : ASK_LABEL[booking.ask]}
              {opp ? ` · ${opp.ringName}` : ""}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {booking.showName} · {booking.minutes} minutes
              {where ? ` · ${where}` : ""}
              {rules ? ` · ${rules}` : ""}
              {booking.payday ? ` · ${formatMoney(booking.payday)}` : " · gym rates"}
            </p>
            {promo ? (
              <p className="mt-2 text-sm text-muted">
                {productOf(promo).label} · {HABITS[habitOf(promo)].label}
              </p>
            ) : null}
            {slotLine(booking.cardSlot) ? <p className="mt-2 text-sm text-fg">{slotLine(booking.cardSlot)}</p> : null}
            {booking.stipulation && booking.stipulation !== "standard" ? <p className="mt-2 text-sm text-fg">{stipLine(booking.stipulation)}</p> : null}
            {booking.note ? <p className="mt-2 text-sm text-fg">{booking.note}</p> : null}
            {minor ? (
              <p className="mt-2 text-sm text-warn">
                Hurt. {days} day{days === 1 ? "" : "s"} left. {talking ? "You can still take the mic, or sit." : "Tape it, or take the note."}
              </p>
            ) : null}
            {(() => {
              const story = playerStory(useGameStore.getState());
              if (story) {
                return (
                  <p className="mt-2 text-sm text-muted">
                    {chapterLabel(story.chapter)}. {chapterJob(story.chapter)}
                  </p>
                );
              }
              const feud = useGameStore.getState().star?.feud;
              return feud ? (
                <p className="mt-2 text-sm text-muted">
                  Program. Week {feud.week} of {feud.totalWeeks}.
                </p>
              ) : null;
            })()}
          </div>
        </div>
        <p className="mt-3 text-sm text-fg">{roomWord(room)}</p>
      </Panel>
      <StoryDesk />

      {beat ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Backstage · {beat.who}</p>
          <h2 className="poster mt-1 text-xl">{beat.title}</h2>
          <p className="mt-2 text-sm text-fg">{beat.body}</p>
        </Panel>
      ) : null}

      {beat ? (
        <div className="grid gap-2">
          {beat.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              className="min-h-11 rounded-xl border border-border bg-surface p-3 text-left"
              onClick={() => answer(choice.id)}
            >
              <span className="poster text-lg text-fg">{choice.label}</span>
              <span className="mt-1 block text-sm text-muted">{choice.blurb}</span>
            </button>
          ))}
          {minor ? (
            <button type="button" className="min-h-11 rounded-xl border border-border bg-surface p-3 text-left" onClick={sit}>
              <span className="poster text-lg text-fg">Sit Out (Doctor's Note)</span>
              <span className="mt-1 block text-sm text-muted">Leave the locker room. The office takes the note.</span>
            </button>
          ) : null}
        </div>
      ) : canTape ? (
        <div className="grid gap-2">
          <button type="button" className="min-h-11 rounded-xl border border-border bg-surface p-3 text-left" onClick={tape}>
            <span className="poster text-lg text-fg">Tape It Up (Work Hurt)</span>
            <span className="mt-1 block text-sm text-muted">Gas tank caps at 62. Blow-up at 36. The heat is the part that's hurt. Gut it out and the boys see it.</span>
          </button>
          <button type="button" className="min-h-11 rounded-xl border border-border bg-surface p-3 text-left" onClick={sit}>
            <span className="poster text-lg text-fg">Sit Out (Doctor's Note)</span>
            <span className="mt-1 block text-sm text-muted">The office takes the note. No hit to booker trust. You get the night's rest.</span>
          </button>
        </div>
      ) : !taken ? (
        <div className="flex gap-2">
          <Button size="lg" className="poster flex-1 tracking-widest" onClick={accept}>
            Take the date
          </Button>
          <Button size="lg" variant="ghost" onClick={minor ? sit : pass}>
            {minor ? "Sit Out (Doctor's Note)" : "Pass"}
          </Button>
        </div>
      ) : road ? (
        <ShowNight you={you} opp={opp} />
      ) : (
        <>
          {meeting ? (
            <>
              <Panel>
                <p className="text-xs uppercase tracking-widest text-subtle">Before the bell · {meeting.producerRole}</p>
                <h2 className="poster mt-1 text-xl">{meeting.producerName}</h2>
                <p className="mt-2 text-sm text-fg">{meeting.producerLine}</p>
                <p className="mt-2 text-sm text-muted">{meeting.steps}</p>
              </Panel>
              <Panel>
                <div className="flex items-start gap-3">
                  {opp ? <WorkerPortrait wrestler={opp} size={48} /> : null}
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-widest text-subtle">The other wrestler</p>
                    <h2 className="poster mt-1 text-xl">{meeting.oppName}</h2>
                  </div>
                </div>
                <p className="mt-2 text-sm text-fg">{meeting.oppLine}</p>
              </Panel>
            </>
          ) : brief ? (
            <Panel>
              <p className="text-xs uppercase tracking-widest text-subtle">Before the bell · {brief.role}</p>
              <h2 className="poster mt-1 text-xl">{brief.name}</h2>
              <p className="mt-2 text-sm text-fg">{brief.line}</p>
            </Panel>
          ) : null}
          <div className="flex gap-2">
            <Button size="lg" className="poster flex-1 tracking-widest" onClick={ring}>
              Ring the bell
            </Button>
            <Button size="lg" variant="ghost" onClick={pass}>
              {booking.assigned ? "No-show" : "Back out"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function Gym() {
  const star = useGameStore((s) => s.star);
  const you = useGameStore((s) => s.wrestlers[s.playerId]);
  const dayPhase = useGameStore((s) => s.dayPhase);
  const train = useGameStore((s) => s.starTrain);
  if (!star || !you) return null;
  const hurt = (you.injuredWeeks ?? 0) > 0;
  const night = dayPhase === "pm" || star.morningSpent;
  const life = lifeOf(useGameStore.getState());
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        {night
          ? "The morning's gone."
          : life === "school"
            ? `Class is weekly. You've given ${star.schoolDays} mornings. Eight and they send you out.`
            : life === "developmental"
              ? classDue(useGameStore.getState())
                ? "Class is due."
                : "Class isn't this week."
              : "The gym still takes you."}
      </p>
      {hurt ? <p className="text-sm text-warn">You're hurt. Sit the drills out.</p> : null}
      {night && !hurt ? <p className="text-sm text-muted">You already spent the morning.</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {TRAIN_ROOMS.map((room) => (
          <button
            key={room.id}
            type="button"
            disabled={hurt || night}
            className={cn(
              "min-h-11 rounded-xl border border-border bg-surface p-3 text-left",
              !hurt && !night && "hover:bg-raised",
              (hurt || night) && "opacity-40",
            )}
            onClick={() => train(room.id)}
          >
            <span className="poster text-lg text-fg">{room.label}</span>
            <span className="mt-1 block text-sm text-muted">{room.blurb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Look({ you, freedom }: { you: Wrestler; freedom: StarFreedom }) {
  const rewrite = useGameStore((s) => s.starRewrite);
  const ask = useGameStore((s) => s.starAskCreative);
  const asked = useGameStore((s) => s.star?.askedMonth === s.month);
  const [ringName, setRingName] = useState(you.ringName);
  const [gimmick, setGimmick] = useState(you.gimmick);
  const [alignment, setAlignment] = useState<Alignment>(you.alignment);
  const [finisher, setFinisher] = useState(you.finisher);
  const [finisherMove, setFinisherMove] = useState(guessMove(FINISH_MOVES, you.finisher, you.finisherMove));
  const [signature, setSignature] = useState(you.signature);
  const [signatureMove, setSignatureMove] = useState(guessMove(SIGN_MOVES, you.signature, you.signatureMove));
  const [phrase, setPhrase] = useState(you.catchphrase?.text ?? "");

  useEffect(() => {
    setRingName(you.ringName);
    setGimmick(you.gimmick);
    setAlignment(you.alignment);
    setFinisher(you.finisher);
    setFinisherMove(guessMove(FINISH_MOVES, you.finisher, you.finisherMove));
    setSignature(you.signature);
    setSignatureMove(guessMove(SIGN_MOVES, you.signature, you.signatureMove));
    setPhrase(you.catchphrase?.text ?? "");
  }, [
    you.ringName,
    you.gimmick,
    you.alignment,
    you.finisher,
    you.finisherMove,
    you.signature,
    you.signatureMove,
    you.catchphrase?.text,
  ]);

  const locked = freedom === "script";
  const signed = Boolean(you.contract.promotionId);
  const hasPencil = you.contract.perks.includes("creative");

  return (
    <div className="max-w-xl space-y-4">
      <p className="text-sm text-muted">{freedomLine(useGameStore.getState())}</p>
      {locked ? (
        <Panel>
          <p className="text-sm text-fg">The gimmick is on their paper. Get over, or get the pencil.</p>
          <p className="mt-2 text-sm text-muted">
            {you.finisher}
            {you.finisherMove ? ` — ${you.finisherMove}` : ""}. {you.signature}
            {you.signatureMove ? ` — ${you.signatureMove}` : ""}.
          </p>
          {signed && !hasPencil ? (
            <Button className="mt-3" variant="outline" disabled={asked} onClick={ask}>
              {asked ? "You already asked this month" : "Ask for creative control"}
            </Button>
          ) : null}
        </Panel>
      ) : (
        <>
          <Field label="Ring name">
            <input className="field" value={ringName} maxLength={28} onChange={(e) => setRingName(e.target.value)} />
          </Field>
          <Field label="Gimmick">
            <textarea
              className="field min-h-24 py-2"
              value={gimmick}
              maxLength={140}
              onChange={(e) => setGimmick(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            {ALIGNS.map((a) => (
              <Button
                key={a.id}
                size="sm"
                variant={alignment === a.id ? "primary" : "outline"}
                onClick={() => setAlignment(a.id)}
              >
                {a.label}
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted">The move is what you do. The name is what the towns yell.</p>
          <MoveFields
            catalog={FINISH_MOVES}
            style={you.style}
            moveLabel="Finisher, the move"
            nameLabel="What you call the finish"
            move={finisherMove}
            name={finisher}
            onMove={(next) => {
              if (stockName(FINISH_MOVES, finisherMove, finisher)) setFinisher(nameForMove(FINISH_MOVES, next));
              setFinisherMove(next);
            }}
            onName={setFinisher}
          />
          <MoveFields
            catalog={SIGN_MOVES}
            style={you.style}
            moveLabel="Signature, the move"
            nameLabel="What you call the signature"
            move={signatureMove}
            name={signature}
            onMove={(next) => {
              if (stockName(SIGN_MOVES, signatureMove, signature)) setSignature(nameForMove(SIGN_MOVES, next));
              setSignatureMove(next);
            }}
            onName={setSignature}
          />
          <Field label="Catchphrase">
            <input className="field" value={phrase} maxLength={42} onChange={(e) => setPhrase(e.target.value)} />
          </Field>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              onClick={() =>
                rewrite({
                  ringName,
                  gimmick,
                  alignment,
                  finisher,
                  signature,
                  finisherMove,
                  signatureMove,
                  phrase,
                })
              }
            >
              {freedom === "leeway" ? "Ask to change it" : "Change it"}
            </Button>
            {signed && !hasPencil ? (
              <Button variant="outline" disabled={asked} onClick={ask}>
                {asked ? "Asked this month" : "Ask for the pencil"}
              </Button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

function Calls() {
  const star = useGameStore((s) => s.star);
  const promotions = useGameStore((s) => s.promotions);
  const wrestlers = useGameStore((s) => s.wrestlers);
  const sign = useGameStore((s) => s.starSign);
  const decline = useGameStore((s) => s.starDecline);
  const takeFaction = useGameStore((s) => s.starTakeFaction);
  const passFaction = useGameStore((s) => s.starPassFaction);
  const companies = companiesOnTheMap();
  if (!star) return null;
  const offer = star.factionOffer;
  const leader = offer ? wrestlers[offer.leaderId] : null;

  return (
    <div className="space-y-4">
      {offer ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">
            Faction · {offer.daysLeft} day{offer.daysLeft === 1 ? "" : "s"} on the offer
          </p>
          <div className="mt-2 flex items-start gap-3">
            {leader ? <WorkerPortrait wrestler={leader} size={48} /> : null}
            <div className="min-w-0">
              <h2 className="poster text-xl">{offer.name}</h2>
              <p className="mt-1 text-sm text-fg">{offer.blurb}</p>
              <p className="mt-1 text-sm text-muted">
                {leader ? `${leader.ringName} runs it. ` : ""}
                {offer.role === "young-boy" || offer.role === "enforcer"
                  ? "They will book you to soften the other side."
                  : "You come in next to the leader."}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Button onClick={takeFaction}>Take it</Button>
            <Button variant="ghost" onClick={passFaction}>
              Pass
            </Button>
          </div>
        </Panel>
      ) : null}
      {star.paper ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Your ask</p>
          <h2 className="poster mt-1 text-xl">{promotions[star.paper.promotionId]?.shortName ?? "The office"}</h2>
          <p className="mt-2 text-sm text-muted">
            {star.paper.blurb} They answer in {star.paper.daysLeft} day{star.paper.daysLeft === 1 ? "" : "s"}.
          </p>
        </Panel>
      ) : (
        <p className="text-sm text-muted">
          Call the office in the morning if you want a handshake, an exclusive, paper, or a clause. What they offer you shows up here.
        </p>
      )}
      {star.calls.length ? (
        star.calls.map((call) => {
          const promo = promotions[call.promotionId];
          return (
            <Panel key={call.id}>
              <div className="flex items-start gap-3">
                {promo ? <CompanyLogo promoId={promo.id} name={promo.shortName} size={48} /> : null}
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-widest text-subtle">
                    {promo?.name ?? "An office"} · {call.daysLeft} days on the offer
                  </p>
                  <h2 className="poster mt-1 text-xl">{KIND_LABEL[call.kind]}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {call.kind === "written" || call.kind === "ironclad" ? (
                      <>
                        <Money n={call.monthly} /> a month. {call.renew ? "Extension." : "Exclusive."}
                      </>
                    ) : call.kind === "exclusive-handshake" ? (
                      "Exclusive handshake. No salary. You work here when they call."
                    ) : (
                      "Handshake. You can still work other towns."
                    )}
                    {call.perks.length
                      ? ` ${call.perks.map((p) => PERK_LABEL[p]).join(". ")}.`
                      : " The pencil stays in the office."}
                  </p>
                  <p className="mt-2 text-sm text-fg">{call.blurb}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Button onClick={() => sign(call.id)}>Take it</Button>
                <Button variant="ghost" onClick={() => decline(call.id)}>
                  Let it ring
                </Button>
              </div>
            </Panel>
          );
        })
      ) : (
        <Panel>
          <p className="text-sm text-muted">
            Nobody's calling. Indies want a name the towns have heard. The big offices want more than that.
          </p>
        </Panel>
      )}

      <h2 className="poster text-xl">Who's out there</h2>
      <ul className="space-y-2">
        {companies.map((promo) => {
          const room = freedomOf(useGameStore.getState(), promo.id);
          const live = promotions[promo.id];
          return (
            <li key={promo.id} className="flex items-start gap-3 rounded-xl border border-border bg-surface p-3">
              <CompanyLogo promoId={promo.id} name={promo.shortName} size={40} />
              <div className="min-w-0">
                <p className="text-sm text-fg">
                  {promo.shortName}
                  <span className="text-muted"> · {SIZE_LABEL[promo.size]}</span>
                </p>
                <p className="text-xs text-muted">{promo.identity}</p>
                {live ? <p className="mt-1 text-xs text-muted">{companyPencil(live)}</p> : null}
                <p className="mt-1 text-xs text-subtle">{roomWord(room)}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function File({ you, freedom }: { you: Wrestler; freedom: StarFreedom }) {
  const star = useGameStore((s) => s.star);
  const promotions = useGameStore((s) => s.promotions);
  const phase = useGameStore((s) => s.phase);
  const kin = useGameStore((s) => (you.parentWorkerId ? s.wrestlers[you.parentWorkerId] : null));
  if (!star) return null;
  const home = you.contract.promotionId ? promotions[you.contract.promotionId] : null;
  const desk = home ?? (phase === "school" ? promotions[useGameStore.getState().companyId] : null);
  const salary = you.contract.kind === "written" || you.contract.kind === "ironclad";
  const gym = you.gymId ? gymById(you.gymId) : null;
  const cup = star.tournament;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <TentpoleStrip />
      </div>
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">The worker</p>
        <p className="mt-2 text-sm text-fg">
          {you.name} · {you.hometown}
        </p>
        <p className="text-sm text-muted">
          {you.alignment} · {styleLabel(you.style)} · {you.cardArchetype ?? you.style} · age {you.age}
          {you.heightIn ? ` · ${heightLabel(you.heightIn)}` : ""}
          {you.weightLb ? ` · ${you.weightLb} lb` : ""}
        </p>
        {you.background ? <p className="mt-1 text-sm text-muted">{you.background}</p> : null}
        {kin ? <p className="mt-1 text-sm text-muted">Family name. {kin.ringName} is already working.</p> : null}
        <p className="mt-2 text-sm text-fg">{you.gimmick}</p>
        <p className="mt-2 text-sm text-muted">
          {you.finisher}
          {you.finisherMove ? ` — ${you.finisherMove}` : ""}. {you.signature}
          {you.signatureMove ? ` — ${you.signatureMove}` : ""}.
        </p>
        <p className="mt-2 text-sm text-muted">Wearing {useGameStore.getState().star?.gear || "ring gear"}.</p>
        {you.catchphrase?.text ? <p className="mt-2 text-sm text-fg">“{you.catchphrase.text}”</p> : null}
        <p className="mt-3 text-sm tabular text-fg">
          {you.wins}-{you.losses}
          {you.draws ? `-${you.draws}` : ""}
        </p>
        <p className="text-xs text-subtle">Going over, doing the job, broadway.</p>
      </Panel>
      <Panel className="space-y-3">
        <StatBar label="Overness / Draw" value={you.popularity} />
        <StatBar label="Bump Card / Body" value={you.condition} tone="good" />
        <StatBar label="Morale" value={you.morale} tone="fg" />
        <StatBar label="Push / Heat" value={you.momentum} tone="warn" />
        <StatBar label="Office Heat / Booker Trust" value={star.trust} tone={star.trust < 30 ? "danger" : "accent"} />
        <p className="text-sm text-muted">
          Credits {star.credits ?? 0}. Karma {star.karma ?? 0}. Going into business for yourself spends karma and cuts the credit purse.
        </p>
        <p className="text-sm text-muted">
          Locker room heat (the boys): {star.boys ?? 0}.{" "}
          {(star.boys ?? 0) >= 18
            ? "The boys are hot."
            : (star.boys ?? 0) >= 8
              ? "The locker room is cool."
              : "The boys are fine."}
        </p>
        {star.faction ? (
          <p className="text-sm text-fg">
            {star.faction.name}. {star.faction.role === "young-boy" ? "Young boy" : star.faction.role === "co-leader" ? "Co-leader" : star.faction.role === "leader" ? "Leader" : "Enforcer"}.{" "}
            {useGameStore.getState().wrestlers[star.faction.leaderId]?.ringName ?? "The leader"} runs it.
          </p>
        ) : null}
        {star.feud ? (
          <p className="text-sm text-fg">
            {star.feud.phase === "blowoff"
              ? "Blowoff"
              : star.feud.phase === "go-home"
                ? "Go-home"
                : star.feud.phase === "build"
                  ? "Build"
                  : "Spark"}
            . Week {star.feud.week} of {star.feud.totalWeeks} with{" "}
            {useGameStore.getState().wrestlers[star.feud.opponentId]?.ringName ?? "the other one"}.
          </p>
        ) : null}
        {legendFact(useGameStore.getState(), you.id) ? (
          <p className="text-xs text-subtle">{legendFact(useGameStore.getState(), you.id)}</p>
        ) : null}
        <p className="text-xs text-subtle">{pitchGate(useGameStore.getState()).reason}</p>
      </Panel>
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">In the ring</p>
        <div className="mt-3 space-y-3">
          {STAT_KEYS.map((key) => (
            <StatBar key={key} label={STAT_LABEL[key]} value={you.stats[key]} />
          ))}
        </div>
      </Panel>
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">Paper</p>
        {phase === "school" && !home ? (
          <p className="mt-2 text-sm text-muted">
            Student at {gym?.name ?? "the gym"}
            {gym ? `, ${gym.city}` : ""}. Not signed.
          </p>
        ) : home ? (
          <>
            <p className="poster mt-2 text-2xl">{home.shortName}</p>
            <p className="text-sm text-muted">
              {KIND_LABEL[you.contract.kind]}
              {you.contract.exclusive ? " · exclusive" : " · you can still take other dates"}
            </p>
            <p className="mt-2 text-sm text-fg">
              {salary ? (
                <>
                  <Money n={you.contract.monthlySalary} /> a month · {you.contract.monthsRemaining} months on the paper
                </>
              ) : (
                <>
                  <Money n={you.contract.appearanceFee} /> a date
                </>
              )}
            </p>
            <p className="mt-2 text-sm text-muted">
              {you.contract.perks.length
                ? you.contract.perks.map((p) => PERK_LABEL[p]).join(". ")
                : "No perks. You do what they book."}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted">Unsigned. Take the dates that pay.</p>
        )}
        <p className="mt-3 text-sm text-fg">{roomWord(freedom)}</p>
        <UpdateCheck className="mt-4" />
        {cup ? (
          <p className="mt-2 text-sm text-fg">
            {cup.name}. {cup.eliminated ? "You're out of the bracket." : cup.kind === "round-robin" ? `Block match ${Math.max(1, cup.round)}.` : `Bracket match ${Math.max(1, cup.round)}.`}
          </p>
        ) : null}
        {desk ? <p className="mt-2 text-sm text-fg">{companyPencil(desk)}</p> : null}
        <p className="mt-2 text-xs text-subtle">
          Indie dates worked: {star.indieDates}. Gym days at the school: {star.schoolDays}.
        </p>
      </Panel>
      <SheetList />
    </div>
  );
}

function SheetList() {
  const news = useGameStore((s) => s.news);
  const rows = news.filter((row) => isSheet(row.source)).slice(0, 4);
  return (
    <Panel className="lg:col-span-2">
      <p className="text-xs uppercase tracking-widest text-subtle">The sheets</p>
      <p className="mt-2 text-sm text-muted">The Canvas, Apron Notes, Locker Wire, and House Mic.</p>
      {rows.length ? (
        <ul className="mt-3 space-y-3">
          {rows.map((row) => (
            <li key={row.id}>
              <p className="text-xs uppercase tracking-widest text-subtle">{row.source}</p>
              <p className="poster mt-1 text-lg leading-tight">{row.headline}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-muted">{row.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">Nothing filed yet. The towns are still talking.</p>
      )}
    </Panel>
  );
}
