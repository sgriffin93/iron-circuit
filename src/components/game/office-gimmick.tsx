import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PopStars } from "@/components/game/office-bits";
import { WorkerPortrait } from "@/components/game/portrait";
import {
  ALIGNMENT_LABEL,
  FINISH_OPTIONS,
  GIMMICK_OPTIONS,
  LOOK_OPTIONS,
  SIGNATURE_OPTIONS,
  draftFrom,
  hasCreativeControl,
  rewriteChanged,
} from "@/lib/game/creative";
import { ALIGNMENTS } from "@/lib/game/types";
import type { GimmickDraft, Wrestler } from "@/lib/game/types";

export function GimmickDesk({
  roster,
  wrestler,
  onSelect,
  onClose,
  onIssue,
}: {
  roster: Wrestler[];
  wrestler: Wrestler;
  onSelect: (id: string) => void;
  onClose: () => void;
  onIssue: (draft: GimmickDraft) => void;
}) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const rows = roster.filter(
    (w) => !query || w.ringName.toLowerCase().includes(query) || w.gimmick.toLowerCase().includes(query),
  );

  return (
    <div className="tew-desk tew-gimmick">
      <div className="tew-list">
        <div className="tew-list-head">
          <input
            className="tew-search"
            value={q}
            placeholder="Search"
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="tew-list-body">
          {rows.map((w) => (
            <button
              key={w.id}
              type="button"
              className={w.id === wrestler.id ? "tew-list-row on" : "tew-list-row"}
              onClick={() => onSelect(w.id)}
            >
              <WorkerPortrait wrestler={w} size={40} />
              <span className="min-w-0">
                <span className="block truncate poster text-lg leading-none">{w.ringName}</span>
                <span className="block truncate text-xs text-muted">{w.gimmick}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <GimmickInspect key={wrestler.id} wrestler={wrestler} onClose={onClose} onIssue={onIssue} />
    </div>
  );
}

function GimmickInspect({
  wrestler,
  onClose,
  onIssue,
}: {
  wrestler: Wrestler;
  onClose: () => void;
  onIssue: (draft: GimmickDraft) => void;
}) {
  const [draft, setDraft] = useState<GimmickDraft>(() => draftFrom(wrestler));
  const control = hasCreativeControl(wrestler);
  const dirty = rewriteChanged(wrestler, draft);
  const finishes = FINISH_OPTIONS[wrestler.style] ?? FINISH_OPTIONS.allrounder;
  const signatures = SIGNATURE_OPTIONS[wrestler.style] ?? SIGNATURE_OPTIONS.allrounder;
  const patch = (partial: Partial<GimmickDraft>) => setDraft((d) => ({ ...d, ...partial }));

  return (
    <div className="tew-inspect">
      <div className="tew-inspect-body">
        <div className="tew-inspect-hero">
          <div className="tew-hero-pic">
            <WorkerPortrait wrestler={{ ...wrestler, lookId: draft.lookId, ringName: draft.ringName }} size={220} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-widest text-subtle">Gimmick</p>
            <h3 className="poster text-3xl leading-none">{draft.ringName || wrestler.ringName}</h3>
            <p className="mt-1 text-sm text-muted">{draft.gimmick}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <PopStars n={wrestler.popularity} />
              <span>Pop {wrestler.popularity}</span>
              <span>{ALIGNMENT_LABEL[draft.alignment]}</span>
            </div>
            <p className={`mt-2 text-sm ${control ? "text-warn" : "text-muted"}`}>
              {control ? "Creative control on the paper. You can still issue it." : "No creative-control clause."}
            </p>
          </div>
        </div>

        <div className="tew-prop">
          <span>Name</span>
          <input
            className="field"
            value={draft.ringName}
            maxLength={28}
            onChange={(e) => patch({ ringName: e.target.value })}
          />
        </div>
        <div className="tew-prop">
          <span>Popularity</span>
          <span className="tabular text-sm">{wrestler.popularity}</span>
        </div>
        <div className="tew-prop">
          <span>Attitude</span>
          <select
            className="field"
            value={draft.alignment}
            onChange={(e) => patch({ alignment: e.target.value as (typeof ALIGNMENTS)[number] })}
          >
            {ALIGNMENTS.map((a) => (
              <option key={a} value={a}>
                {ALIGNMENT_LABEL[a]}
              </option>
            ))}
          </select>
        </div>
        <div className="tew-prop">
          <span>Gimmick</span>
          <input
            className="field"
            value={draft.gimmick}
            maxLength={48}
            onChange={(e) => patch({ gimmick: e.target.value })}
          />
        </div>
        <div className="tew-prop">
          <span>Image</span>
          <select
            className="field"
            value={draft.lookId}
            onChange={(e) => patch({ lookId: e.target.value as GimmickDraft["lookId"] })}
          >
            {LOOK_OPTIONS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div className="tew-prop">
          <span>Finisher</span>
          <input
            className="field"
            value={draft.finisher}
            maxLength={36}
            onChange={(e) => patch({ finisher: e.target.value })}
          />
        </div>
        <div className="tew-prop">
          <span>Signature</span>
          <input
            className="field"
            value={draft.signature}
            maxLength={40}
            onChange={(e) => patch({ signature: e.target.value })}
          />
        </div>
        <div className="tew-prop">
          <span>Catchphrase</span>
          <input
            className="field"
            value={draft.catchphrase}
            maxLength={32}
            placeholder="A line"
            onChange={(e) => patch({ catchphrase: e.target.value })}
          />
        </div>

        <p className="mt-4 text-xs uppercase tracking-widest text-subtle">Gimmick file</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {GIMMICK_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              className={draft.gimmick === g ? "perk-chip on" : "perk-chip"}
              onClick={() => patch({ gimmick: g })}
            >
              {g}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs uppercase tracking-widest text-subtle">Finish file</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {finishes.map((m) => (
            <button
              key={m}
              type="button"
              className={draft.finisher === m ? "perk-chip on" : "perk-chip"}
              onClick={() => patch({ finisher: m })}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {signatures.map((m) => (
            <button
              key={m}
              type="button"
              className={draft.signature === m ? "perk-chip on" : "perk-chip"}
              onClick={() => patch({ signature: m })}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
      <div className="tew-foot">
        <Button variant="ghost" onClick={onClose}>
          Back
        </Button>
        <Button disabled={!dirty} onClick={() => onIssue(draft)}>
          Issue
        </Button>
      </div>
    </div>
  );
}
