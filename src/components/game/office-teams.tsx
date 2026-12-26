import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, StatBar } from "@/components/game/bits";
import { Field } from "@/components/game/office-bits";
import { OfficeOverlay } from "@/components/game/office-overlay";
import { WorkerPortrait } from "@/components/game/portrait";
import { companyOf, rosterOf } from "@/lib/game/booking";
import { ROLE_META, staffOf } from "@/lib/game/staff";
import {
  STABLE_KIND_BLURB,
  STABLE_KIND_LABEL,
  STABLE_ROLE_BLURB,
  STABLE_ROLE_LABEL,
  TAG_FINISH_OPTIONS,
  TAG_KIND_BLURB,
  TAG_KIND_LABEL,
  activeStables,
  activeTeams,
  chemGrade,
  occupiedStableIds,
  stableStrength,
} from "@/lib/game/teams";
import type { StableKind, StableMember, StableRole, TagKind, Wrestler } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

const TAG_KINDS: TagKind[] = ["permanent", "unit", "individuals"];
const STABLE_KINDS: StableKind[] = ["faction", "brotherhood", "cult", "gang", "alliance"];
const ROLES: StableRole[] = ["leader", "deputy", "heir", "member", "muscle", "lackey", "fodder", "support"];

export function TeamsBoard() {
  const save = useGameStore();
  const pane = useGameStore((s) => s.teamsPane);
  const setPane = useGameStore((s) => s.setTeamsPane);
  const [makingTag, setMakingTag] = useState(false);
  const [makingStable, setMakingStable] = useState(false);
  const [openTag, setOpenTag] = useState<string | null>(null);
  const [openStable, setOpenStable] = useState<string | null>(null);
  const promo = companyOf(save);
  const roster = rosterOf(save).sort((a, b) => b.popularity - a.popularity);
  const teams = activeTeams(save).sort((a, b) => b.chemistry - a.chemistry);
  const groups = activeStables(save).sort((a, b) => stableStrength(save, b) - stableStrength(save, a));
  const taken = new Set(teams.flatMap((t) => [t.a, t.b]));
  const editingTag = teams.find((t) => t.id === openTag) ?? null;
  const editingStable = groups.find((g) => g.id === openStable) ?? null;

  return (
    <div className="space-y-4">
      <Panel className="blotter">
        <p className="text-xs uppercase tracking-widest text-subtle">{promo.shortName}</p>
        <h3 className="poster text-2xl">Teams and stables</h3>
        <p className="mt-1 text-sm text-muted">
          Tag teams get a name and a finisher. Chemistry grows the longer they work together. Excellent chemistry and
          enough matches makes a tag team specialist. Stables can be leader-led or equal.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant={pane === "tags" ? "primary" : "outline"} onClick={() => setPane("tags")}>
            Tag teams ({teams.length})
          </Button>
          <Button size="sm" variant={pane === "stables" ? "primary" : "outline"} onClick={() => setPane("stables")}>
            Stables ({groups.length})
          </Button>
        </div>
      </Panel>

      {pane === "tags" ? (
        <>
          <Button size="sm" onClick={() => setMakingTag(true)}>
            Form a team
          </Button>
          {teams.length ? (
            <ul className="space-y-2">
              {teams.map((t) => {
                const a = save.wrestlers[t.a];
                const b = save.wrestlers[t.b];
                if (!a || !b) return null;
                const grade = chemGrade(t.chemistry);
                return (
                  <li key={t.id}>
                    <button type="button" className="team-card" onClick={() => setOpenTag(t.id)}>
                      <div className="flex items-center gap-2">
                        <WorkerPortrait wrestler={a} size={44} />
                        <WorkerPortrait wrestler={b} size={44} />
                      </div>
                      <div className="min-w-0 text-left">
                        <p className="poster text-xl leading-none">
                          {t.name}
                          {t.specialist ? <span className="team-spec">Specialist</span> : null}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {a.ringName} & {b.ringName} · {TAG_KIND_LABEL[t.kind]} · {t.finisher}
                        </p>
                        <p className="mt-1 text-xs text-subtle">
                          {grade} chemistry · {t.experience} tag matches
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted">No tag teams. Put two names together and give them a name.</p>
          )}
        </>
      ) : (
        <>
          <Button size="sm" onClick={() => setMakingStable(true)}>
            Form a stable
          </Button>
          {groups.length ? (
            <ul className="space-y-2">
              {groups.map((g) => {
                const strength = g.kind === "alliance" ? null : stableStrength(save, g);
                return (
                  <li key={g.id}>
                    <button type="button" className="team-card" onClick={() => setOpenStable(g.id)}>
                      <div className="flex -space-x-2">
                        {g.members.slice(0, 4).map((m) => {
                          const w = save.wrestlers[m.wrestlerId];
                          if (!w) return null;
                          return <WorkerPortrait key={m.wrestlerId} wrestler={w} size={40} />;
                        })}
                      </div>
                      <div className="min-w-0 text-left">
                        <p className="poster text-xl leading-none">{g.name}</p>
                        <p className="mt-1 text-xs text-muted">
                          {STABLE_KIND_LABEL[g.kind]} · {g.equal ? "Everyone equal" : "Leader-led"} · {g.members.length}{" "}
                          names
                        </p>
                        <p className="mt-1 text-xs text-subtle">
                          {chemGrade(g.chemistry)} chemistry
                          {strength != null ? ` · Strength ${strength}` : " · No strength rating"}
                          {g.managerId && save.staff[g.managerId] ? ` · ${save.staff[g.managerId]!.name} walks them` : ""}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted">No stables. A faction needs a leader.</p>
          )}
        </>
      )}

      {makingTag ? (
        <TagForm
          roster={roster.filter((w) => !taken.has(w.id))}
          onClose={() => setMakingTag(false)}
          onSubmit={(draft) => {
            save.formTeam(draft);
            setMakingTag(false);
          }}
        />
      ) : null}

      {editingTag ? (
        <TagEdit
          teamId={editingTag.id}
          onClose={() => setOpenTag(null)}
        />
      ) : null}

      {makingStable ? (
        <StableForm
          roster={roster}
          onClose={() => setMakingStable(false)}
          onSubmit={(draft) => {
            save.formStable(draft);
            setMakingStable(false);
          }}
        />
      ) : null}

      {editingStable ? <StableEdit stableId={editingStable.id} onClose={() => setOpenStable(null)} /> : null}
    </div>
  );
}

function TagForm({
  roster,
  onClose,
  onSubmit,
}: {
  roster: Wrestler[];
  onClose: () => void;
  onSubmit: (draft: { name: string; a: string; b: string; kind: TagKind; finisher: string }) => void;
}) {
  const [name, setName] = useState("");
  const [a, setA] = useState(roster[0]?.id ?? "");
  const [b, setB] = useState(roster[1]?.id ?? roster[0]?.id ?? "");
  const [kind, setKind] = useState<TagKind>("unit");
  const [finisher, setFinisher] = useState(TAG_FINISH_OPTIONS[0]!);
  const left = roster.filter((w) => w.id !== b);
  const right = roster.filter((w) => w.id !== a);

  return (
    <OfficeOverlay onClose={onClose}>
      <div className="picker-sheet talks-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-subtle">New tag team</p>
            <h3 className="poster text-2xl leading-none">Put two names together</h3>
          </div>
          <button type="button" className="min-h-11 min-w-11" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mt-4 grid gap-3">
          <Field label="Team name">
            <input className="field" value={name} maxLength={32} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="First">
            <select className="field" value={a} onChange={(e) => setA(e.target.value)}>
              {left.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.ringName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Second">
            <select className="field" value={b} onChange={(e) => setB(e.target.value)}>
              {right.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.ringName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type">
            <div className="flex flex-wrap gap-2">
              {TAG_KINDS.map((k) => (
                <button key={k} type="button" className={kind === k ? "kind-choice on" : "kind-choice"} onClick={() => setKind(k)}>
                  <span className="poster text-lg leading-none">{TAG_KIND_LABEL[k]}</span>
                  <span className="mt-1 block text-xs text-muted">{TAG_KIND_BLURB[k]}</span>
                </button>
              ))}
            </div>
          </Field>
          <Field label="Tag finisher">
            <input
              className="field"
              list="tag-finishers-form"
              value={finisher}
              maxLength={40}
              placeholder="Name the move"
              onChange={(e) => setFinisher(e.target.value)}
            />
            <datalist id="tag-finishers-form">
              {TAG_FINISH_OPTIONS.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            disabled={!a || !b || a === b}
            onClick={() => onSubmit({ name: name.trim() || `${roster.find((w) => w.id === a)?.ringName ?? ""} & ${roster.find((w) => w.id === b)?.ringName ?? ""}`, a, b, kind, finisher })}
          >
            Form team
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </OfficeOverlay>
  );
}

function TagEdit({ teamId, onClose }: { teamId: string; onClose: () => void }) {
  const save = useGameStore();
  const team = (save.tagTeams ?? []).find((t) => t.id === teamId);
  const a = team ? save.wrestlers[team.a] : null;
  const b = team ? save.wrestlers[team.b] : null;
  const [name, setName] = useState(team?.name ?? "");
  const [finisher, setFinisher] = useState(team?.finisher ?? "");
  const [kind, setKind] = useState<TagKind>(team?.kind ?? "unit");
  if (!team || !a || !b) return null;
  const grade = chemGrade(team.chemistry);

  return (
    <OfficeOverlay onClose={onClose}>
      <div className="picker-sheet talks-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <WorkerPortrait wrestler={a} size={56} />
            <WorkerPortrait wrestler={b} size={56} />
            <div>
              <p className="text-xs uppercase tracking-widest text-subtle">{TAG_KIND_LABEL[team.kind]}</p>
              <h3 className="poster text-2xl leading-none">{team.name}</h3>
            </div>
          </div>
          <button type="button" className="min-h-11 min-w-11" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="mt-3 text-sm text-muted">
          {a.ringName} and {b.ringName}. {TAG_KIND_BLURB[team.kind]}
        </p>
        {team.specialist ? (
          <p className="mt-2 text-sm text-good">Tag team specialist. Major bump when they work as a team.</p>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Excellent chemistry and enough matches together makes a specialist. They're at {grade.toLowerCase()} / {team.experience} matches.
          </p>
        )}
        <div className="mt-4 grid gap-3">
          <StatBar label="Chemistry" value={team.chemistry} tone={team.chemistry >= 70 ? "good" : team.chemistry < 40 ? "danger" : "accent"} />
          <StatBar label="Tag experience" value={team.experience} />
          <Field label="Team name">
            <input className="field" value={name} maxLength={32} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Tag finisher">
            <input
              className="field"
              list="tag-finishers-edit"
              value={finisher}
              maxLength={40}
              onChange={(e) => setFinisher(e.target.value)}
            />
            <datalist id="tag-finishers-edit">
              {TAG_FINISH_OPTIONS.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </Field>
          <Field label="Type">
            <div className="flex flex-wrap gap-2">
              {TAG_KINDS.map((k) => (
                <button key={k} type="button" className={kind === k ? "kind-choice on" : "kind-choice"} onClick={() => setKind(k)}>
                  <span className="poster text-lg leading-none">{TAG_KIND_LABEL[k]}</span>
                </button>
              ))}
            </div>
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              save.patchTeam(team.id, { name, finisher, kind });
              onClose();
            }}
          >
            Save
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              save.splitTeam(team.id);
              onClose();
            }}
          >
            Break up
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </OfficeOverlay>
  );
}

function StableForm({
  roster,
  onClose,
  onSubmit,
}: {
  roster: Wrestler[];
  onClose: () => void;
  onSubmit: (draft: { name: string; kind: StableKind; equal: boolean; members: StableMember[]; managerId?: string | null }) => void;
}) {
  const save = useGameStore();
  const promo = companyOf(save);
  const managers = staffOf(save, promo.id).filter((p) => p.roles.includes("manager") || p.roles.includes("valet"));
  const free = roster.filter((w) => !occupiedStableIds(save).has(w.id));
  const [name, setName] = useState("");
  const [kind, setKind] = useState<StableKind>("faction");
  const [equal, setEqual] = useState(false);
  const [picked, setPicked] = useState<StableMember[]>(
    free.slice(0, 2).map((w, i) => ({ wrestlerId: w.id, role: i === 0 ? "leader" : "member" })),
  );
  const [managerId, setManagerId] = useState<string>("");
  const used = new Set(picked.map((m) => m.wrestlerId));
  const leftover = free.filter((w) => !used.has(w.id));
  const leaderLed = kind === "faction" || kind === "cult" ? true : kind === "brotherhood" || kind === "alliance" ? false : !equal;

  return (
    <OfficeOverlay onClose={onClose}>
      <div className="picker-sheet talks-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-subtle">New stable</p>
            <h3 className="poster text-2xl leading-none">Form a stable</h3>
          </div>
          <button type="button" className="min-h-11 min-w-11" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mt-4 grid gap-3">
          <Field label="Name">
            <input className="field" value={name} maxLength={32} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Type">
            <div className="flex flex-wrap gap-2">
              {STABLE_KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={kind === k ? "kind-choice on" : "kind-choice"}
                  onClick={() => {
                    setKind(k);
                    if (k === "brotherhood" || k === "alliance") setEqual(true);
                    if (k === "faction" || k === "cult") setEqual(false);
                  }}
                >
                  <span className="poster text-lg leading-none">{STABLE_KIND_LABEL[k]}</span>
                  <span className="mt-1 block text-xs text-muted">{STABLE_KIND_BLURB[k]}</span>
                </button>
              ))}
            </div>
          </Field>
          {kind === "gang" ? (
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={equal}
                onChange={(e) => setEqual(e.target.checked)}
              />
              Everyone equal. No leader.
            </label>
          ) : (
            <p className="text-xs text-subtle">{leaderLed ? "Leader-led." : "Everyone equal."}</p>
          )}
          <div>
            <p className="text-xs uppercase tracking-widest text-subtle">Members</p>
            <ul className="mt-2 space-y-2">
              {picked.map((m) => {
                const w = save.wrestlers[m.wrestlerId];
                if (!w) return null;
                return (
                  <li key={m.wrestlerId} className="flex flex-wrap items-center gap-2">
                    <WorkerPortrait wrestler={w} size={36} />
                    <span className="min-w-0 flex-1 text-sm">{w.ringName}</span>
                    <select
                      className="field"
                      value={m.role}
                      onChange={(e) =>
                        setPicked((cur) =>
                          cur.map((x) => (x.wrestlerId === m.wrestlerId ? { ...x, role: e.target.value as StableRole } : x)),
                        )
                      }
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {STABLE_ROLE_LABEL[r]}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPicked((cur) => cur.filter((x) => x.wrestlerId !== m.wrestlerId))}
                    >
                      Remove
                    </Button>
                  </li>
                );
              })}
            </ul>
            {leftover[0] ? (
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => setPicked((cur) => [...cur, { wrestlerId: leftover[0]!.id, role: "member" }])}
              >
                Add {leftover[0].ringName}
              </Button>
            ) : null}
            {leftover.length > 1 ? (
              <select
                className="field mt-2"
                value=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  setPicked((cur) => [...cur, { wrestlerId: e.target.value, role: "member" }]);
                }}
              >
                <option value="">Add another…</option>
                {leftover.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.ringName}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
          {managers.length ? (
            <Field label="Manager (staff)">
              <select className="field" value={managerId} onChange={(e) => setManagerId(e.target.value)}>
                <option value="">None</option>
                {managers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.roles.includes("valet") ? ROLE_META.valet.label : ROLE_META.manager.label}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            disabled={picked.length < 2 || !name.trim()}
            onClick={() =>
              onSubmit({
                name: name.trim(),
                kind,
                equal: kind === "brotherhood" || kind === "alliance" ? true : kind === "faction" || kind === "cult" ? false : equal,
                members: picked,
                managerId: managerId || null,
              })
            }
          >
            Form stable
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </OfficeOverlay>
  );
}

function StableEdit({ stableId, onClose }: { stableId: string; onClose: () => void }) {
  const save = useGameStore();
  const g = (save.stables ?? []).find((x) => x.id === stableId);
  const promo = companyOf(save);
  const roster = rosterOf(save);
  const managers = staffOf(save, promo.id).filter((p) => p.roles.includes("manager") || p.roles.includes("valet"));
  const [name, setName] = useState(g?.name ?? "");
  const [kind, setKind] = useState<StableKind>(g?.kind ?? "faction");
  const [equal, setEqual] = useState(g?.equal ?? false);
  const [members, setMembers] = useState<StableMember[]>(g?.members ?? []);
  const [managerId, setManagerId] = useState(g?.managerId ?? "");
  if (!g) return null;
  const used = new Set(members.map((m) => m.wrestlerId));
  const leftover = roster.filter((w) => !used.has(w.id) && !occupiedStableIds(save, g.id).has(w.id));
  const strength = kind === "alliance" ? null : stableStrength({ ...save, stables: [{ ...g, members, kind, equal }] }, { ...g, members, kind, equal });

  return (
    <OfficeOverlay onClose={onClose}>
      <div className="picker-sheet talks-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-subtle">{STABLE_KIND_LABEL[g.kind]}</p>
            <h3 className="poster text-2xl leading-none">{g.name}</h3>
          </div>
          <button type="button" className="min-h-11 min-w-11" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">{STABLE_KIND_BLURB[g.kind]}</p>
        <p className="mt-1 text-xs text-subtle">
          {chemGrade(g.chemistry)} chemistry
          {strength != null ? ` · Strength ${strength}` : " · Alliance. No strength rating."}
        </p>
        <div className="mt-4 grid gap-3">
          <StatBar label="Group chemistry" value={g.chemistry} tone={g.chemistry >= 70 ? "good" : g.chemistry < 40 ? "danger" : "accent"} />
          <Field label="Name">
            <input className="field" value={name} maxLength={32} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Type">
            <div className="flex flex-wrap gap-2">
              {STABLE_KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={kind === k ? "kind-choice on" : "kind-choice"}
                  onClick={() => {
                    setKind(k);
                    if (k === "brotherhood" || k === "alliance") setEqual(true);
                    if (k === "faction" || k === "cult") setEqual(false);
                  }}
                >
                  <span className="poster text-lg leading-none">{STABLE_KIND_LABEL[k]}</span>
                </button>
              ))}
            </div>
          </Field>
          {kind === "gang" ? (
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={equal} onChange={(e) => setEqual(e.target.checked)} />
              Everyone equal. No leader.
            </label>
          ) : null}
          <ul className="space-y-2">
            {members.map((m) => {
              const w = save.wrestlers[m.wrestlerId];
              if (!w) return null;
              return (
                <li key={m.wrestlerId} className="flex flex-wrap items-center gap-2">
                  <WorkerPortrait wrestler={w} size={36} />
                  <span className="min-w-0 flex-1 text-sm">{w.ringName}</span>
                  <select
                    className="field"
                    value={m.role}
                    onChange={(e) =>
                      setMembers((cur) =>
                        cur.map((x) => (x.wrestlerId === m.wrestlerId ? { ...x, role: e.target.value as StableRole } : x)),
                      )
                    }
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r} title={STABLE_ROLE_BLURB[r]}>
                        {STABLE_ROLE_LABEL[r]}
                      </option>
                    ))}
                  </select>
                  <Button size="sm" variant="ghost" onClick={() => setMembers((cur) => cur.filter((x) => x.wrestlerId !== m.wrestlerId))}>
                    Remove
                  </Button>
                </li>
              );
            })}
          </ul>
          {leftover.length ? (
            <select
              className="field"
              value=""
              onChange={(e) => {
                if (!e.target.value) return;
                setMembers((cur) => [...cur, { wrestlerId: e.target.value, role: "member" }]);
              }}
            >
              <option value="">Add a name…</option>
              {leftover.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.ringName}
                </option>
              ))}
            </select>
          ) : null}
          {managers.length ? (
            <Field label="Manager (staff)">
              <select className="field" value={managerId} onChange={(e) => setManagerId(e.target.value)}>
                <option value="">None</option>
                {managers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            disabled={members.length < 2 || !name.trim()}
            onClick={() => {
              save.patchStable(g.id, {
                name,
                kind,
                equal: kind === "brotherhood" || kind === "alliance" ? true : kind === "faction" || kind === "cult" ? false : equal,
                members,
                managerId: managerId || null,
              });
              onClose();
            }}
          >
            Save
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              save.dropStable(g.id);
              onClose();
            }}
          >
            Fold
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </OfficeOverlay>
  );
}
