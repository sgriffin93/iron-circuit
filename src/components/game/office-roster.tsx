import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, StatBar } from "@/components/game/bits";
import { Field, Money, NumberField } from "@/components/game/office-bits";
import { WorkerPortrait } from "@/components/game/portrait";
import { companyOf, formatMoney, freeAgents, overall, rosterOf } from "@/lib/game/booking";
import {
  KIND_BLURB,
  KIND_LABEL,
  PERK_BLURB,
  PERK_LABEL,
  homeLabel,
  isAppearanceKind,
  isDevelopmentalPromo,
  isSalaryKind,
  kindsForPromo,
  offerMeetsAsk,
  payLine,
  releaseCost,
  signingCost,
  termLine,
  windowBlurb,
  windowLabel,
} from "@/lib/game/contracts";
import { financeFactor, negotiateRoom, ownerChair, playerSkills } from "@/lib/game/skills";
import { STAT_LABELS } from "@/lib/game/data";
import { phraseBlurb } from "@/lib/game/catchphrases";
import { legendFact } from "@/lib/game/legacy";
import {
  lookLabel,
  openPitchesOf,
  PITCH_LABEL,
  raidLine,
  raidsOn,
  writerOf,
} from "@/lib/game/creative";
import {
  LANE_BLURB,
  LANE_LABEL,
  ROLE_META,
  ROLE_ORDER,
  rolesInLane,
  staffByLane,
  staffOf,
} from "@/lib/game/staff";
import { CONTRACT_PERKS, STAT_KEYS } from "@/lib/game/types";
import type { CelebrityDealKind, StaffLane, Staffer, Wrestler } from "@/lib/game/types";
import { VOICE_LABEL } from "@/lib/game/voices";
import { boothLineOf, TRAIT_BLURB, traitLine } from "@/lib/game/personality";
import { deskRecordLine, deskScoreOf } from "@/lib/game/creative-desk";
import { useGameStore } from "@/store/game-store";
import { GimmickDesk } from "@/components/game/office-gimmick";
import {
  GRADE_LABEL,
  activeInjury,
  canOperate,
  daysLine,
  doctorOf,
  injuryLine,
  isRetired,
  rustOf,
  surgeryCost,
  surgeryRiskOf,
} from "@/lib/game/injuries";
import { creditLine, isFilming, mediaLine } from "@/lib/game/hollywood";
import { athleticLine, fightLine } from "@/lib/game/combat-sports";
import { awayLine } from "@/lib/game/happenings";
import { OfficeOverlay } from "@/components/game/office-overlay";
import { FeudsBoard } from "@/components/game/office-feuds";
import { TeamsBoard } from "@/components/game/office-teams";
import {
  DEAL_BLURB,
  DEAL_LABEL,
  FIELD_LABEL,
  TIER_LABEL,
  canOfferCeleb,
  celebFee,
  scheduleNote,
  signedCelebs,
  unsignedCelebs,
} from "@/lib/game/celebrities";
import { BOND_LABEL, bondLine, bondsOf, hireWarnings, otherId } from "@/lib/game/bonds";
import { talkWindowOf } from "@/lib/game/talks";
import { managerOf, otherOfTeam, STABLE_ROLE_LABEL, stablesOfWorker, teamOfWorker } from "@/lib/game/teams";
import { ageWorkNote } from "@/lib/game/peak";
import { areaLine, stationCopy } from "@/lib/game/career";

export function RosterScreen() {
  const save = useGameStore();
  const tab = useGameStore((s) => s.rosterTab);
  const setTab = useGameStore((s) => s.setRosterTab);
  const [open, setOpen] = useState<string | null>(null);
  const [rewriteId, setRewriteId] = useState<string | null>(null);
  const promo = companyOf(save);
  const roster = rosterOf(save).sort((a, b) => b.popularity - a.popularity);
  const market = freeAgents(save).slice(0, 48);
  const titles = Object.values(save.titles).filter((t) => t.promotionId === promo.id);
  const offer = save.negotiation;
  const talking = offer ? save.wrestlers[offer.wrestlerId] : null;
  const cash = save.role === "owner" ? promo.money : save.showBudget;
  const talkRoom = negotiateRoom(playerSkills(save).negotiation);
  const moneyFactor = financeFactor(ownerChair(save).finance);
  const staff = staffOf(save, promo.id);
  const meetings = openPitchesOf(save);
  const rewriting = rewriteId ? save.wrestlers[rewriteId] : null;

  if (rewriting) {
    return (
      <GimmickDesk
        roster={roster}
        wrestler={rewriting}
        onSelect={(id) => setRewriteId(id)}
        onClose={() => setRewriteId(null)}
        onIssue={(draft) => {
          save.issueRewrite(rewriting.id, draft);
          setRewriteId(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-subtle">
            {tab === "staff"
              ? `${promo.shortName} office`
              : tab === "market"
                ? "Free agents"
                : tab === "feuds"
                  ? `${promo.shortName} programs`
                  : tab === "teams"
                    ? `${promo.shortName} units`
                    : tab === "celebs"
                    ? "Celebrities"
                    : `${promo.shortName} locker room`}
          </p>
          <h2 className="poster text-4xl">
            {tab === "staff"
              ? `${staff.length} on the payroll`
              : tab === "market"
                ? "Open market"
                : tab === "feuds"
                  ? "Feuds"
                  : tab === "teams"
                    ? "Teams"
                    : tab === "celebs"
                    ? "Celebrities"
                    : `${roster.length} under contract`}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {tab === "staff"
              ? "Office and broadcast."
              : tab === "market"
                ? isDevelopmentalPromo(promo)
                  ? "Written or iron-clad only."
                  : "Who you can try to sign."
                : tab === "feuds"
                  ? "Book one. Creative can pitch."
                  : tab === "teams"
                    ? "Tag teams and stables."
                    : tab === "celebs"
                    ? "Guest stars. They cost."
                    : isDevelopmentalPromo(promo)
                      ? "Developmental. Written or iron-clad."
                      : promo.intergender
                        ? "Mixed matches are legal here."
                        : "Men's and women's stay split."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={tab === "roster" ? "primary" : "outline"} onClick={() => setTab("roster")}>
            Roster
          </Button>
          <Button size="sm" variant={tab === "market" ? "primary" : "outline"} onClick={() => setTab("market")}>
            Market
          </Button>
          <Button size="sm" variant={tab === "staff" ? "primary" : "outline"} onClick={() => setTab("staff")}>
            Staff
          </Button>
          <Button size="sm" variant={tab === "feuds" ? "primary" : "outline"} onClick={() => setTab("feuds")}>
            Feuds
          </Button>
          <Button size="sm" variant={tab === "teams" ? "primary" : "outline"} onClick={() => setTab("teams")}>
            Teams
          </Button>
          <Button size="sm" variant={tab === "celebs" ? "primary" : "outline"} onClick={() => setTab("celebs")}>
            Celebrities
          </Button>
        </div>
      </div>

      {tab === "staff" ? (
        <StaffBoard />
      ) : tab === "feuds" ? (
        <FeudsBoard />
      ) : tab === "teams" ? (
        <TeamsBoard />
      ) : tab === "celebs" ? (
        <CelebsBoard />
      ) : (
        <>
          {titles.length && tab === "roster" ? (
            <Panel>
              <h3 className="poster text-2xl">Titles</h3>
              <ul className="mt-2 space-y-2">
                {titles.map((t) => (
                  <li key={t.id} className="flex justify-between gap-3 text-sm">
                    <span className="text-belt">
                      {t.name}
                      <span className="ml-2 text-xs uppercase tracking-widest text-subtle">{t.division}</span>
                    </span>
                    <span className="text-muted">
                      {save.wrestlers[t.holderId ?? ""]?.ringName ?? "Vacant"} · {t.weeksHeld} wks
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          {tab === "roster" && meetings.length ? (
            <Panel>
              <p className="text-xs uppercase tracking-widest text-subtle">{writerOf(save)}</p>
              <h3 className="poster text-2xl">
                {meetings.length} meeting{meetings.length === 1 ? "" : "s"} requested
              </h3>
              <p className="mt-1 text-sm text-muted">
                Creative control. They can pitch. You can say no.
              </p>
              <ul className="mt-3 space-y-3">
                {meetings.map((p) => {
                  const w = save.wrestlers[p.wrestlerId];
                  if (!w) return null;
                  return (
                    <li key={p.id} className="pitch-card">
                      <p className="text-xs uppercase tracking-widest text-subtle">{PITCH_LABEL[p.kind]}</p>
                      <p className="poster text-xl leading-none">{p.title}</p>
                      <p className="mt-1 text-sm text-muted">{p.body}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => save.acceptPitch(p.id)}>
                          Take it
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => save.passPitch(p.id)}>
                          Pass
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setOpen(w.id)}>
                          Open file
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ) : null}

          <ul className="space-y-2">
            {(tab === "roster" ? roster : market).map((w) => {
              const expanded = open === w.id;
              const belt = titles.find((t) => t.holderId === w.id);
              const buyout = releaseCost(w);
              const pitch = meetings.find((p) => p.wrestlerId === w.id);
              const raid = raidsOn(save, w.id)[0];
              return (
                <li key={w.id}>
                  <article className="worker-card">
                    <button type="button" className="worker-row" onClick={() => setOpen(expanded ? null : w.id)}>
                      <WorkerPortrait wrestler={w} size={56} />
                      <span className="min-w-0 flex-1 text-left">
                        <span className="block poster text-xl leading-none">{w.ringName}</span>
                        <span className="text-xs text-muted">
                          {w.gender === "woman" ? "Women's" : "Men's"} · {w.alignment} {w.style} · pop {w.popularity} ·{" "}
                          {stationCopy(w)} · {Math.round(overall(w))} ovr
                          {injuryLine(w) ? ` · ${injuryLine(w)}` : ""}
                          {belt ? ` · ${belt.name}` : ""}
                        </span>
                        <span className={`contract-pill kind-${w.contract.kind}`}>
                          {KIND_LABEL[w.contract.kind]} · {payLine(w.contract)}
                        </span>
                        {w.legend ? <span className="contract-pill kind-ironclad">Legend</span> : null}
                        {raid ? <span className="contract-pill kind-exclusive-handshake">Rival offer</span> : null}
                        {pitch ? <span className="contract-pill kind-written">Meeting</span> : null}
                      </span>
                      <span className="text-xs tabular text-subtle">{w.wins}-{w.losses}</span>
                    </button>
                    {expanded ? (
                      <div className="worker-detail">
                        <div className="flex gap-3">
                          <WorkerPortrait wrestler={w} size={96} />
                          <div className="min-w-0">
                        {w.background ? (
                          <p className="text-xs uppercase tracking-widest text-subtle">{w.background}</p>
                        ) : null}
                        <p className="text-sm text-muted">
                          {w.gimmick} · {lookLabel(w.lookId)} · {w.hometown} · {w.age} · {w.finisher}
                        </p>
                        {traitLine(w) ? (
                          <p className="mt-1 text-xs text-belt">
                            {traitLine(w)}
                            {TRAIT_BLURB[w.personality![0]!] ? ` · ${TRAIT_BLURB[w.personality![0]!]}` : ""}
                          </p>
                        ) : null}
                        {ageWorkNote(w) ? (
                          <p className="mt-1 text-xs text-subtle">{ageWorkNote(w)}</p>
                        ) : null}
                        {areaLine(w) ? (
                          <p className="mt-1 text-xs text-subtle">Away from home · {areaLine(w)}</p>
                        ) : null}
                        {isFilming(w) || creditLine(save, w.id) ? (
                          <p className="mt-1 text-xs text-belt">{mediaLine(w) || creditLine(save, w.id)}</p>
                        ) : null}
                        {athleticLine(w) ? <p className="mt-1 text-xs text-belt">{athleticLine(w)}</p> : null}
                        {fightLine(w) ? <p className="mt-1 text-xs text-belt">{fightLine(w)}</p> : null}
                        {awayLine(w) ? <p className="mt-1 text-xs text-subtle">{awayLine(w)}</p> : null}
                        {(() => {
                          const inj = activeInjury(w);
                          const rust = rustOf(w);
                          if (!inj && rust < 18 && !isRetired(w)) return null;
                          const operate = tab === "roster" && canOperate(save, w);
                          const cost = inj ? surgeryCost(inj, promo.size) : 0;
                          const cash = save.role === "owner" ? promo.money : save.showBudget;
                          return (
                            <div className="mt-2 space-y-1">
                              {isRetired(w) ? (
                                <p className="text-xs text-danger">Doctors won't clear them. That's a career-ending injury.</p>
                              ) : inj ? (
                                <p className="text-xs text-danger">
                                  {inj.name} · {GRADE_LABEL[inj.grade]} · {daysLine(inj.daysLeft)} left
                                  {inj.canWork ? " · working through it" : inj.canAngle ? " · angles only" : " · out"}
                                </p>
                              ) : null}
                              {rust >= 18 ? (
                                <p className="text-xs text-subtle">
                                  Ring rust {Math.round(rust)}. It comes off in matches.
                                </p>
                              ) : null}
                              {operate ? (
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <Button
                                    size="sm"
                                    disabled={cash < cost}
                                    onClick={() => save.authorizeSurgery(w.id)}
                                  >
                                    Authorize surgery · {formatMoney(cost)}
                                  </Button>
                                  <span className="text-xs text-muted">
                                    {surgeryRiskOf(save, inj!)}% it goes wrong
                                    {doctorOf(save) ? ` · ${doctorOf(save)?.name}` : " · no company doctor"}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          );
                        })()}
                        <p className="text-xs text-subtle">
                          {w.catchphrase
                            ? `"${w.catchphrase.text}" · ${phraseBlurb(w.catchphrase.over)}`
                            : "No catchphrase on file."}
                        </p>
                        {legendFact(save, w.id) ? <p className="text-xs text-subtle">{legendFact(save, w.id)}</p> : null}
                        <p className="text-xs text-subtle">
                          {homeLabel(w, save.promotions)} · {termLine(w.contract)} · Morale {w.morale} · Body {w.condition}
                          {w.contract.perks.length
                            ? ` · ${w.contract.perks.map((p) => PERK_LABEL[p]).join(", ")}`
                            : ""}
                        </p>
                        {w.biography ? (
                          <div className="mt-2 space-y-1">
                            <p className="text-sm text-fg">{w.biography.blurb}</p>
                            {w.biography.stints.length ? (
                              <ul className="text-xs text-muted">
                                {w.biography.stints.map((st, i) => (
                                  <li key={`${st.promotionId}-${i}`}>
                                    {st.name} · {st.fromYear}–{st.toYear ?? "present"}
                                    {st.note ? ` · ${st.note}` : ""}
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                            {w.biography.marks.slice(0, 5).length ? (
                              <ul className="text-xs text-subtle">
                                {w.biography.marks.slice(0, 5).map((m, i) => (
                                  <li key={`${m.kind}-${m.year}-${i}`}>
                                    {m.year}: {m.text}
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </div>
                        ) : null}
                        {bondsOf(save, w.id).length ? (
                          <ul className="mt-2 text-xs text-muted">
                            {bondsOf(save, w.id)
                              .slice(0, 5)
                              .map((b) => {
                                const oth = save.wrestlers[otherId(b, w.id)];
                                if (!oth) return null;
                                return (
                                  <li key={b.id}>
                                    {BOND_LABEL[b.kind]} · {bondLine(b, oth)}
                                  </li>
                                );
                              })}
                          </ul>
                        ) : null}
                        {(() => {
                          const team = teamOfWorker(save, w.id);
                          const groups = stablesOfWorker(save, w.id);
                          const mgr = managerOf(save, w.id);
                          const handlers = staffOf(save, promo.id).filter(
                            (p) => p.roles.includes("manager") || p.roles.includes("valet"),
                          );
                          return (
                            <div className="mt-2 space-y-1">
                              {team ? (
                                <p className="text-xs text-muted">
                                  Tag team · {team.name} with {save.wrestlers[otherOfTeam(team, w.id)]?.ringName ?? "a partner"}
                                  {team.specialist ? " · Specialist" : ""} · {team.finisher}
                                </p>
                              ) : null}
                              {groups.map((g) => {
                                const role = g.members.find((m) => m.wrestlerId === w.id)?.role;
                                return (
                                  <p key={g.id} className="text-xs text-muted">
                                    {g.name}
                                    {role ? ` · ${STABLE_ROLE_LABEL[role]}` : ""}
                                  </p>
                                );
                              })}
                              {tab === "roster" && handlers.length ? (
                                <label className="mt-1 block text-xs text-subtle">
                                  Manager
                                  <select
                                    className="field mt-1"
                                    value={w.managerId ?? ""}
                                    onChange={(e) => save.setManager(w.id, e.target.value || null)}
                                  >
                                    <option value="">None</option>
                                    {handlers.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.name}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              ) : mgr ? (
                                <p className="text-xs text-muted">Manager · {mgr.name}</p>
                              ) : null}
                            </div>
                          );
                        })()}
                        <p className="mt-1 text-xs text-muted">
                          {tab === "market"
                            ? windowBlurb(w, save.promotions[w.contract.promotionId])
                            : windowLabel(w)}
                          {talkWindowOf(save, w.id) ? " · Negotiation window open" : ""}
                        </p>
                          </div>
                        </div>
                        {raid ? (
                          <p className="raid-flag mt-3 text-sm text-warn">{raidLine(raid, save)}</p>
                        ) : null}
                        {pitch ? (
                          <div className="pitch-card mt-3">
                            <p className="text-xs uppercase tracking-widest text-subtle">{PITCH_LABEL[pitch.kind]}</p>
                            <p className="poster text-lg leading-none">{pitch.title}</p>
                            <p className="mt-1 text-sm text-muted">{pitch.body}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <Button size="sm" onClick={() => save.acceptPitch(pitch.id)}>
                                Take it
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => save.passPitch(pitch.id)}>
                                Pass
                              </Button>
                            </div>
                          </div>
                        ) : null}
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {STAT_KEYS.map((k) => (
                            <StatBar key={k} label={STAT_LABELS[k]} value={w.stats[k]} />
                          ))}
                        </div>
                        {tab === "roster" ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                save.cancelTalks();
                                setRewriteId(w.id);
                              }}
                            >
                              Rewrite gimmick
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => save.openTalks(w.id)}>
                              Renegotiate
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={buyout > cash}
                              onClick={() => save.release(w.id)}
                            >
                              Release{buyout > 0 ? <> · <Money n={buyout} /></> : null}
                            </Button>
                          </div>
                        ) : (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button size="sm" onClick={() => save.openTalks(w.id)}>
                              Offer contract
                            </Button>
                            <span className="self-center text-xs text-subtle">{windowLabel(w)}</span>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {offer && talking ? (
        <OfficeOverlay onClose={() => save.cancelTalks()}>
          <div className="picker-sheet talks-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <WorkerPortrait wrestler={talking} size={72} />
                <div>
                  <h3 className="poster text-2xl leading-none">{talking.ringName}</h3>
                  <p className="text-xs text-muted">{homeLabel(talking, save.promotions)}</p>
                  <p className="text-xs text-muted">
                    Pop {talking.popularity} · {talking.gender === "woman" ? "Women's" : "Men's"}
                  </p>
                </div>
              </div>
              <button type="button" className="min-h-11 min-w-11" onClick={() => save.cancelTalks()}>
                <X size={18} />
              </button>
            </div>
            <p className="mt-3 text-sm text-muted">{offer.note}</p>
            {hireWarnings(save, talking).length ? (
              <div className="talks-locker mt-3">
                <p className="text-xs uppercase tracking-widest text-subtle">Talent relations</p>
                {hireWarnings(save, talking).map((n) => (
                  <p
                    key={n.text}
                    className={`mt-1 text-sm ${n.tone === "bad" ? "text-warn" : n.tone === "good" ? "text-good" : "text-muted"}`}
                  >
                    {n.text}
                  </p>
                ))}
              </div>
            ) : null}
            {talkWindowOf(save, talking.id) ? (
              <p className="mt-2 text-sm text-warn">
                Negotiation window. {talkWindowOf(save, talking.id)!.daysLeft} day
                {talkWindowOf(save, talking.id)!.daysLeft === 1 ? "" : "s"} left on this stretch
                {talkWindowOf(save, talking.id)!.askNote ? ` · ${talkWindowOf(save, talking.id)!.askNote}` : ""}.
              </p>
            ) : null}
            {offer.countered ? (
              <p className="mt-2 text-sm text-warn">
                Counter. They won't sign below {isSalaryKind(offer.kind) ? <Money n={offer.askSalary} /> : <Money n={offer.askFee} />}
                {isSalaryKind(offer.kind) ? "/mo" : "/night"} and {offer.askMerch}% merch
                {offer.askPerks.length ? `, plus ${offer.askPerks.map((p) => PERK_LABEL[p]).join(", ")}` : ""}.
              </p>
            ) : null}
            <div className="mt-3">
              <Button variant="outline" onClick={() => save.meetDemand()}>
                Match ask
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {kindsForPromo(promo).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={offer.kind === k ? "kind-choice on" : "kind-choice"}
                  onClick={() => save.setTalksKind(k)}
                >
                  <span className="poster text-lg leading-none">{KIND_LABEL[k]}</span>
                  <span className="mt-1 block text-xs text-muted">{KIND_BLURB[k]}</span>
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {isAppearanceKind(offer.kind) ? (
                <Field label="Appearance fee">
                  <NumberField
                    value={offer.appearanceFee}
                    min={20}
                    max={20000}
                    onCommit={(n) => save.setTalks({ appearanceFee: n })}
                  />
                </Field>
              ) : (
                <Field label="Monthly guarantee">
                  <NumberField
                    value={offer.monthlySalary}
                    min={100}
                    max={200000}
                    onCommit={(n) => save.setTalks({ monthlySalary: n })}
                  />
                </Field>
              )}
              <Field label="Merch participation %">
                <NumberField
                  value={offer.merchCut}
                  min={0}
                  max={40}
                  onCommit={(n) => save.setTalks({ merchCut: n })}
                />
              </Field>
              {isSalaryKind(offer.kind) ? (
                <Field label="Term (months)">
                  <NumberField
                    value={offer.months}
                    min={3}
                    max={24}
                    onCommit={(n) => save.setTalks({ months: n })}
                  />
                </Field>
              ) : null}
            </div>

            <p className="mt-4 text-xs uppercase tracking-widest text-subtle">Riders</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CONTRACT_PERKS.map((p) => {
                const on = offer.perks.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    className={on ? "perk-chip on" : "perk-chip"}
                    onClick={() => save.togglePerk(p)}
                  >
                    <span className="poster">{PERK_LABEL[p]}</span>
                    <span className="block text-[11px] text-muted">{PERK_BLURB[p]}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-sm text-muted">
              Signing fee <Money n={signingCost(offer.kind, talking.popularity, moneyFactor)} />
              {" · "}
              Available <Money n={cash} />
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                disabled={!offerMeetsAsk(offer, talkRoom) || signingCost(offer.kind, talking.popularity, moneyFactor) > cash}
                onClick={() => save.signTalks()}
              >
                Sign contract
              </Button>
              <Button variant="ghost" onClick={() => save.cancelTalks()}>
                Decline
              </Button>
            </div>
            {!offerMeetsAsk(offer, talkRoom) ? (
              <p className="mt-2 text-xs text-warn">Offer is too low.</p>
            ) : null}
          </div>
        </OfficeOverlay>
      ) : null}
    </div>
  );
}

function StaffBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const lanes: StaffLane[] = ["off-screen", "on-screen"];

  return (
    <div className="space-y-4">
      {lanes.map((lane) => {
        const people = staffByLane(save, promo.id, lane).sort(
          (a, b) => ROLE_ORDER.indexOf(rolesInLane(a, lane)[0] ?? a.roles[0]!) - ROLE_ORDER.indexOf(rolesInLane(b, lane)[0] ?? b.roles[0]!),
        );
        return (
          <Panel key={lane}>
            <p className="text-xs uppercase tracking-widest text-subtle">{lane === "off-screen" ? "Back of house" : "In front of the camera"}</p>
            <h3 className="poster text-2xl">{LANE_LABEL[lane]}</h3>
            <p className="mt-1 text-sm text-muted">{LANE_BLURB[lane]}</p>
            {people.length ? (
              <ul className="mt-3 space-y-2">
                {people.map((p) => (
                  <StaffRow key={`${lane}-${p.id}`} person={p} lane={lane} you={isYou(save, p)} />
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">Nobody listed. A territory this size still shares hats.</p>
            )}
          </Panel>
        );
      })}
    </div>
  );
}

function isYou(save: { playerName: string; role: string; companyId: string }, p: Staffer) {
  if (p.promotionId !== save.companyId) return false;
  if (save.role === "owner") return p.roles.includes("owner") && p.name === save.playerName;
  return p.roles.includes("head-booker") && p.name === save.playerName;
}

function StaffRow({ person, lane, you }: { person: Staffer; lane: StaffLane; you: boolean }) {
  const roles = rolesInLane(person, lane);
  const voice = person.voiceId && (person.roles.includes("play-by-play") || person.roles.includes("color"))
    ? VOICE_LABEL[person.voiceId] ?? person.voiceId
    : null;
  const creative = person.roles.some(
    (r) =>
      r === "head-booker" ||
      r === "assistant-booker" ||
      r === "head-writer" ||
      r === "writer" ||
      r === "senior-road-agent" ||
      r === "road-agent",
  );
  return (
    <li className="staff-row">
      <div className="min-w-0 flex-1">
        <p className="poster text-xl leading-none">
          {person.name}
          {you ? <span className="ml-2 text-xs uppercase tracking-widest text-belt">you</span> : null}
        </p>
        <p className="mt-1 text-sm text-muted">{person.blurb}</p>
        {voice ? <p className="mt-1 text-xs text-subtle">Booth voice · {voice}</p> : null}
        {boothLineOf(person) ? (
          <p className="mt-1 text-xs text-belt">Booth · {boothLineOf(person)}</p>
        ) : null}
        {creative && lane === "off-screen" ? (
          <p className="mt-1 text-xs text-subtle">{deskRecordLine(person)}</p>
        ) : null}
        {creative && lane === "off-screen" ? (
          <div className="mt-2 max-w-xs">
            <StatBar label="Desk" value={deskScoreOf(person)} />
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1">
        {roles.map((r) => (
          <span key={r} className={`role-chip ${ROLE_META[r].lane}`}>
            {ROLE_META[r].label}
          </span>
        ))}
        {lane === "off-screen" && rolesInLane(person, "on-screen").length ? (
          <span className="role-chip ghost">Also on-screen</span>
        ) : null}
        {lane === "on-screen" && rolesInLane(person, "off-screen").length ? (
          <span className="role-chip ghost">Also off-screen</span>
        ) : null}
      </div>
    </li>
  );
}

function CelebsBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const signed = signedCelebs(save);
  const market = unsignedCelebs(save);
  const cash = save.role === "owner" ? promo.money : save.showBudget;
  const kinds: CelebrityDealKind[] = ["one-shot", "guest-run", "ambassador", "committed"];

  return (
    <div className="space-y-4">
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">How this works</p>
        <p className="mt-2 text-sm text-muted">
          Celebrities bring a gate. A-list through fad. One deal at a time. Popularity stays where the other career put it
          unless they commit full-time — and almost nobody does. Bigger offices can keep an ambassador around, but you
          work around their calendar. KJ Webb is the exception: he will sign a written commitment and get over like anybody
          else.
        </p>
      </Panel>
      {signed.length ? (
        <Panel className="blotter">
          <h3 className="poster text-2xl">Signed</h3>
          <ul className="mt-3 space-y-3">
            {signed.map((w) => {
              const c = w.celebrity!;
              return (
                <li key={w.id} className="flex items-start gap-3">
                  <WorkerPortrait wrestler={w} size={52} />
                  <div className="min-w-0 flex-1">
                    <p className="poster text-xl leading-none">{w.ringName}</p>
                    <p className="mt-1 text-xs text-subtle">
                      {TIER_LABEL[c.tier]} · {FIELD_LABEL[c.field]} · {c.dealKind ? DEAL_LABEL[c.dealKind] : "Open"}
                    </p>
                    <p className="text-sm text-muted">{scheduleNote(w)}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {c.canCommit && !c.committed ? (
                        <Button
                          size="sm"
                          variant="accent"
                          disabled={!canOfferCeleb(save, w.id, "committed")}
                          onClick={() => save.offerCeleb(w.id, "committed")}
                        >
                          Commit full-time · <Money n={celebFee(c.tier, "committed")} />
                        </Button>
                      ) : null}
                      <Button size="sm" variant="ghost" onClick={() => save.dropCeleb(w.id)}>
                        Release
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}
      <Panel>
        <h3 className="poster text-2xl">Available</h3>
        <p className="mt-1 text-xs text-muted">Bank <Money n={cash} />. Size gates the A-list.</p>
        <ul className="mt-3 space-y-4">
          {market.map((w) => {
            const c = w.celebrity!;
            return (
              <li key={w.id} className="flex items-start gap-3">
                <WorkerPortrait wrestler={w} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="poster text-xl leading-none">{w.ringName}</p>
                  <p className="mt-1 text-xs text-subtle">
                    {w.background ? `${w.background} · ` : ""}
                    {TIER_LABEL[c.tier]} · {FIELD_LABEL[c.field]} · fame {c.fame}
                  </p>
                  <p className="text-sm text-muted">{w.gimmick}. {scheduleNote(w)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {kinds
                      .filter((k) => k !== "committed" || c.canCommit)
                      .map((k) => {
                        const ok = canOfferCeleb(save, w.id, k);
                        return (
                          <Button
                            key={k}
                            size="sm"
                            variant={k === "committed" ? "accent" : "outline"}
                            disabled={!ok}
                            onClick={() => save.offerCeleb(w.id, k)}
                          >
                            {DEAL_LABEL[k]} · <Money n={celebFee(c.tier, k)} />
                          </Button>
                        );
                      })}
                  </div>
                  <p className="mt-1 text-xs text-subtle">{DEAL_BLURB[c.canCommit ? "committed" : "guest-run"]}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}