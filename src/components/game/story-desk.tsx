import { Panel } from "@/components/game/bits";
import { chapterJob, crowdStanding, pendingStoryAsk, storiesForPlayer } from "@/lib/game/stories";
import type { GameSave, StoryFile } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

const KIND_LABEL: Record<StoryFile["kind"], string> = {
  personal: "Personal",
  title: "Title",
  brand: "Brand",
  road: "Title road",
  face: "Face",
  heel: "Heel",
  turn: "Turn",
  legend: "Legend",
  return: "Return",
};

const CHAPTER_LABEL: Record<StoryFile["chapter"], string> = {
  spark: "Spark",
  build: "Build",
  turn: "Turn",
  "go-home": "Go-home",
  blowoff: "Blowoff",
  aftermath: "Aftermath",
};

function names(save: GameSave, ids: string[]) {
  return ids.map((id) => save.wrestlers[id]?.ringName).filter(Boolean).join(" & ") || "Nobody";
}

export function StoryDesk({ ask = true }: { ask?: boolean }) {
  const save = useGameStore();
  const answer = useGameStore((s) => s.starStory);
  const stories = storiesForPlayer(save);
  const pending = ask && save.mode === "superstar" ? pendingStoryAsk(save) : null;
  const you = save.mode === "superstar" ? save.wrestlers[save.playerId] : null;
  const crowd = you ? crowdStanding(save, you.id) : 0;
  if (!stories.length && !pending && !you) return null;

  return (
    <div className="space-y-3">
      {you ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">The building</p>
          <p className="mt-1 text-sm text-fg">
            {you.alignment === "heel" ? "Heel" : you.alignment === "face" ? "Face" : "Tweener"}
            {" · "}
            {crowd >= 12 ? "They are cheering" : crowd <= -12 ? "They are booing" : "The room is split"}
            {you.legend ? " · Legend" : ""}
          </p>
          <p className="mt-1 text-xs text-subtle">
            A face who keeps getting booed, or a heel who keeps getting cheered, can be asked to turn.
          </p>
        </Panel>
      ) : null}
      {pending ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Backstage · {pending.who}</p>
          <h2 className="poster mt-1 text-xl">They want an answer</h2>
          <p className="mt-2 text-sm text-fg">{pending.line}</p>
          <div className="mt-3 grid gap-2">
            {pending.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                className="min-h-11 rounded-xl border border-border bg-surface p-3 text-left"
                onClick={() => answer(choice.id)}
              >
                <span className="poster text-lg text-fg">{choice.label}</span>
                <span className="mt-1 block text-sm text-muted">{choice.note}</span>
              </button>
            ))}
          </div>
        </Panel>
      ) : null}

      {stories.map((story) => (
        <Panel key={story.id}>
          <p className="text-xs uppercase tracking-widest text-subtle">
            {KIND_LABEL[story.kind]} · {CHAPTER_LABEL[story.chapter]}
          </p>
          <h3 className="poster mt-1 text-xl">{story.name}</h3>
          <p className="mt-2 text-sm text-fg">{chapterJob(story.chapter)}</p>
          <p className="mt-1 text-sm text-fg">{story.question}</p>
          <p className="mt-1 text-sm text-muted">
            {names(save, story.sideA)} vs {names(save, story.sideB)}
          </p>
          <p className="mt-1 text-xs text-subtle">{story.kayfabe}</p>
          {story.facts.length ? (
            <p className="mt-2 text-sm text-muted">{story.facts.at(-1)?.text}</p>
          ) : null}
        </Panel>
      ))}
    </div>
  );
}
