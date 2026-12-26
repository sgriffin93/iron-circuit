import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { KindPill, Money } from "@/components/game/office-bits";
import { CompanyLogo } from "@/components/game/company-logo";
import { ChampionshipBelt, isTagBelt } from "@/components/game/championship-belt";
import {
  companyOf,
  dateLabel,
  formatMoney,
  goalMet,
  rosterOf,
  todaysShows,
  upcomingShows,
} from "@/lib/game/booking";
import { holidayOn } from "@/lib/game/calendar-us";
import { farmsOf, isFarmBooker, parentOf } from "@/lib/game/affiliations";
import { familyShows, familyTitles } from "@/lib/game/title-travel";
import { OWNER_STYLES, SIZE_LABEL, MONTHS } from "@/lib/game/booking-data";
import { unreadMail } from "@/lib/game/mail";
import { coldestFeud, feudBlurb, feudTemp, hottestFeud, openFeudsOf, TEMP_LABEL } from "@/lib/game/feuds";
import { openPitchesOf, raidPreview, raidsOn } from "@/lib/game/creative";
import { openDeskPitches } from "@/lib/game/creative-desk";
import { boothLine, crewOf, staffWithRole } from "@/lib/game/staff";
import { DIVISION_LABEL } from "@/lib/game/contracts";
import { awardsOf, awardsYearOf, AWARD_KINDS, AWARD_LABEL, canPresentAwards, hasAwards, slateFor } from "@/lib/game/awards";
import { hasPleSchedule, slotsOf } from "@/lib/game/events";
import type { AwardKind, GameSave, HqView, NewsItem, Show } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";
import { AbsencesBoard } from "@/components/game/office-injuries";
import { absencesOf, activeInjury, injuryLine, isRetired } from "@/lib/game/injuries";
import { TrainingBoard } from "@/components/game/office-training";
import { HollywoodBoard } from "@/components/game/office-hollywood";
import { HappeningsBoard } from "@/components/game/office-happenings";
import { CombatBoard } from "@/components/game/office-combat";
import { RoadPackDesk } from "@/components/game/offline-pack";
import { ownedGyms, pipelinesOf } from "@/lib/game/gyms";
import { filmingCredits, isFilming, openOffersOf } from "@/lib/game/hollywood";
import { campBouts, combatHint, openFightOffers } from "@/lib/game/combat-sports";
import { happeningHint, openHappenings } from "@/lib/game/happenings";
import { foundedYear, historyBrief } from "@/lib/game/press";
import { seedCode } from "@/lib/game/rng";
import { legacyView } from "@/lib/game/legacy";
import { LegacyBoard } from "@/components/game/office-legacy";
import { productOf } from "@/lib/game/product";
import { reignCopy } from "@/lib/game/career";
import { ProductBoard } from "@/components/game/office-product";
import { CHAIR_COPY, financeFactor, negotiateRoom, npcChair, ownerChair, playerSkills, roadAgentBump, type ChairSkills } from "@/lib/game/skills";

export function DeskScreen() {
  return <OfficeHub />;
}

function OfficeHub() {
  const save = useGameStore();
  const promo = companyOf(save);
  const view = save.hqView ?? "menus";
  const setView = (next: HqView) => save.setHqView(next);
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (view === "menus") return;
    const root = document.documentElement;
    const narrow = root.dataset.compact === "1" || window.matchMedia("(max-width: 959px)").matches;
    if (!narrow) return;
    panelRef.current?.scrollIntoView({ block: "start" });
  }, [view]);
  const today = todaysShows(save);
  const tonight = today[0];
  const upcoming = upcomingShows(save, 6);
  const next = tonight ?? upcoming[0] ?? null;
  const rank = prestigeRank(save, promo.id);
  const notes = useMemo(() => assistantNotes(save), [save.day, save.month, save.year, save.dayPhase, save.memos, save.news, save.pitches, save.deskPitches, save.raids, save.goals, save.ownerHappiness, save.showReport, save.halt, save.talkWindows, save.deskEvents, save.combatBouts]);
  const hol = holidayOn(save.year, save.month, save.day);
  const farm = isFarmBooker(save);
  const parent = parentOf(save, promo.id);
  const farms = farmsOf(save, promo.id);
  const deal = Object.values(save.deals).find(
    (d) => d.promotionId === promo.id && d.status === "active" && d.showKind === "tv",
  );
  const titles = familyTitles(save, promo.id);
  const feuds = openFeudsOf(save, promo.id);
  const pitches = openPitchesOf(save);
  const deskPitches = openDeskPitches(save);
  const crew = crewOf(save, promo.id);
  const roster = rosterOf(save);

  return (
    <div className="hq">
      <aside className="hq-left">
        <section className="hq-company blotter">
          <div className="hq-company-top">
            <CompanyLogo promoId={promo.id} name={promo.shortName} size={72} />
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.22em] text-subtle">The office</p>
              <h2 className="poster text-3xl leading-none">{promo.name}</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">{promo.description}</p>
          <p className="mt-2 text-sm text-fg">
            You ({save.playerName}) {save.role === "owner" ? "own" : "book"} {promo.shortName}.{" "}
            {SIZE_LABEL[promo.size]}. Ranked {rank.place} of {rank.total} on this circuit.
          </p>
          <p className="mt-1 text-sm text-muted">Seed {seedCode(save.seed)}.</p>
          <p className="mt-1 text-sm text-muted">{prestigeLine(promo.prestige)}</p>
          <p className="mt-1 text-sm text-fg">
            {save.role === "owner" ? "Bank" : "Show budget"}{" "}
            <Money n={save.role === "owner" ? promo.money : save.showBudget} />
            {save.role === "booker" ? (
              <>
                {" "}
                · Company <Money n={promo.money} />
              </>
            ) : null}
            . Pop {promo.popularity}.
          </p>
          {next ? (
            <p className="mt-2 text-sm text-muted">
              Next: {next.name} · {dateLabel(next.year, next.month, next.day)}
              {daysOut(save, next) > 0 ? ` · ${daysOut(save, next)} day${daysOut(save, next) === 1 ? "" : "s"}` : " · tonight"}
              {hol && tonight ? ` · ${hol.name}` : ""}.
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">No show scheduled.</p>
          )}
          {deal ? (
            <p className="mt-1 text-xs text-good">
              TV: {save.broadcasters[deal.broadcasterId]?.name ?? "A network"} · {deal.kind}
            </p>
          ) : (
            <p className="mt-1 text-xs text-warn">No TV deal.</p>
          )}
          {farm && parent ? (
            <p className="mt-1 text-xs text-belt">
              Developmental for {parent.name}. {parent.ownerName} sets the goals.
            </p>
          ) : null}
        </section>

        <div className="hq-quick">
          <button type="button" className="hq-quick-btn" onClick={() => setView("menus")}>
            Assistant
          </button>
          <button type="button" className="hq-quick-btn" onClick={() => setView("papers")}>
            Papers
          </button>
          <button type="button" className="hq-quick-btn" onClick={() => save.setScreen("mail")}>
            Mail{unreadMail(save) ? ` (${unreadMail(save)})` : ""}
          </button>
          <button type="button" className="hq-quick-btn" onClick={() => save.openRoster("roster")}>
            Roster
          </button>
          <button type="button" className="hq-quick-btn" onClick={() => save.setScreen("calendar")}>
            Dates
          </button>
          <button type="button" className="hq-quick-btn" onClick={() => save.openRoster("market")}>
            Market
          </button>
        </div>

        <section className="hq-assist">
          <p className="text-xs uppercase tracking-widest text-subtle">Assistant</p>
          {notes.length ? (
            <ul className="mt-2 space-y-2">
              {notes.map((n) => (
                <li key={n.id}>
                  <button type="button" className={`hq-note ${n.tone}`} onClick={n.go}>
                    <span className="poster text-base leading-none">{n.title}</span>
                    <span className="mt-1 block text-xs text-muted">{n.body}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">Nothing waiting. You're clear.</p>
          )}
        </section>
      </aside>

      <section className="hq-right" ref={panelRef}>
        {view === "menus" ? (
          <div className="hq-groups">
            <HqGroup title="Creative">
              <HqBtn label="Roster" hint={`${roster.length} under contract`} onClick={() => save.openRoster("roster")} />
              <HqBtn label="Storylines" hint={feuds.length ? `${feuds.length} running` : "None running"} onClick={() => save.openRoster("feuds")} />
              <HqBtn
                label="Tag teams"
                hint={
                  (save.tagTeams ?? []).filter((t) => t.active && t.promotionId === promo.id).length
                    ? `${(save.tagTeams ?? []).filter((t) => t.active && t.promotionId === promo.id).length} active`
                    : "None"
                }
                onClick={() => save.openRoster("teams", "tags")}
              />
              <HqBtn
                label="Stables"
                hint={
                  (save.stables ?? []).filter((g) => g.active && g.promotionId === promo.id).length
                    ? `${(save.stables ?? []).filter((g) => g.active && g.promotionId === promo.id).length} active`
                    : "None"
                }
                onClick={() => save.openRoster("teams", "stables")}
              />
              <HqBtn label="Titles" hint={titles.length ? `${titles.length} titles` : "None"} onClick={() => setView("titles")} />
              <HqBtn label="Product" hint={productOf(promo).label} onClick={() => setView("product")} />
              <HqBtn label="Staff" hint="Booking team" onClick={() => save.openRoster("staff")} />
              <HqBtn
                label="Creative"
                hint={
                  deskPitches.length
                    ? `${deskPitches.length} pitch${deskPitches.length === 1 ? "" : "es"} on the desk`
                    : pitches.length
                      ? `${pitches.length} meeting${pitches.length === 1 ? "" : "s"}`
                      : "No pitches"
                }
                onClick={() => save.openRoster("feuds")}
              />
              <HqBtn label="Divisions" hint={promo.intergender ? "Mixed legal" : "Split"} onClick={() => setView("divisions")} />
              <HqBtn label="Gimmick" hint="Change a gimmick" onClick={() => save.openRoster("roster")} />
              <HqBtn label="Celebrities" hint="Guest stars" onClick={() => save.openRoster("celebs")} />
              <HqBtn label="Figurehead" hint="On-screen authority" onClick={() => save.openRoster("staff")} />
            </HqGroup>

            <HqGroup title="Broadcasting and events">
              <HqBtn label="Dates" hint="Calendar" onClick={() => save.setScreen("calendar")} />
              <HqBtn label="TV" hint={deal ? "Rights deal" : "No deal"} onClick={() => save.setScreen("broadcast")} />
              <HqBtn
                label="Pre-book"
                hint={next ? next.name : "No show booked"}
                onClick={() => (next ? save.openShow(next.id) : save.setScreen("calendar"))}
              />
              <HqBtn
                label="Events"
                hint={hasPleSchedule(promo.size) ? "PLE calendar" : "Grow to Regional"}
                onClick={() => setView("events")}
              />
              <HqBtn
                label="Awards"
                hint={hasAwards(save, promo.id, awardsYearOf(save)) ? "Presented" : canPresentAwards(save) ? "Ready to present" : "Year-end"}
                onClick={() => setView("awards")}
              />
              <HqBtn
                label="Show history"
                hint={save.showReport ? save.showReport.showName : "Last show"}
                onClick={() => (save.showReport ? save.setScreen("run") : setView("history"))}
              />
              <HqBtn
                label="The book"
                hint={(() => {
                  const book = legacyView(save);
                  const names = book.legends.filter((row) => row.promotionId === promo.id && row.score >= 48).length;
                  const programs = book.rivals.filter((row) => row.promotionId === promo.id && row.heat >= 36).length;
                  return names ? `${names} names · ${programs} programs` : "Names and old programs";
                })()}
                onClick={() => setView("legacy")}
              />
              <HqBtn label="Commentary" hint={boothLine(crew)} onClick={() => save.openRoster("staff")} />
              <HqBtn
                label={promo.size === "global" ? "Shows" : "House shows"}
                hint={promo.size === "global" ? "Television and pay-per-view" : "Live crowds"}
                onClick={() => save.setScreen("calendar")}
              />
            </HqGroup>

            <HqGroup title="Business">
              <HqBtn label="Company info" hint={promo.shortName} onClick={() => setView("company")} />
              <HqBtn label="The chair" hint={save.role === "owner" ? "You own it" : "You book it"} onClick={() => setView("chair")} />
              <HqBtn label="Finance" hint={formatMoney(promo.money)} onClick={() => save.setScreen("ledger")} />
              <HqBtn label="Contracts" hint="Free agents" onClick={() => save.openRoster("market")} />
              <HqBtn label="Goals" hint={`${save.goals.length} on the wall`} onClick={() => setView("goals")} />
              <HqBtn
                label="Developmental"
                hint={farm ? parent?.shortName ?? "Developmental" : farms.length ? `${farms.length} territor${farms.length === 1 ? "y" : "ies"}` : "None"}
                onClick={() => save.setScreen("circuit")}
              />
              <HqBtn
                label="Training"
                hint={
                  ownedGyms(save).length || pipelinesOf(save).length
                    ? `${ownedGyms(save).length} gym${ownedGyms(save).length === 1 ? "" : "s"} · ${pipelinesOf(save).length} pipeline${pipelinesOf(save).length === 1 ? "" : "s"}`
                    : "Develop talent"
                }
                onClick={() => setView("training")}
              />
              <HqBtn label="Ticket prices" hint={formatMoney(promo.ticketPrice)} onClick={() => save.setScreen("ledger")} />
              <HqBtn
                label="Absences"
                hint={
                  filmingCredits(save).length
                    ? `${filmingCredits(save).length} on a picture`
                    : campBouts(save).length
                      ? `${campBouts(save).length} in camp`
                      : absencesOf(save).length
                        ? `${absencesOf(save).length} out`
                        : "Nobody's hurt"
                }
                onClick={() => setView("absences")}
              />
              <HqBtn label="Size" hint={SIZE_LABEL[promo.size]} onClick={() => setView("company")} />
              <HqBtn label="Production" hint="Staff" onClick={() => save.openRoster("staff")} />
            </HqGroup>

            <HqGroup title="External">
              <RoadPackDesk />
              <HqBtn
                label="Hollywood"
                hint={
                  openOffersOf(save).length
                    ? `${openOffersOf(save).length} offer${openOffersOf(save).length === 1 ? "" : "s"} on the desk`
                    : filmingCredits(save).length
                      ? `${filmingCredits(save).length} on a picture`
                      : "Studios"
                }
                onClick={() => setView("hollywood")}
              />
              <HqBtn
                label="Happenings"
                hint={happeningHint(save)}
                onClick={() => setView("happenings")}
              />
              <HqBtn
                label="The other ring"
                hint={combatHint(save)}
                onClick={() => setView("combat")}
              />
              <HqBtn label="The circuit" hint="Who's running what" onClick={() => save.setScreen("circuit")} />
              <HqBtn label="Relationships" hint="Joint dates, developmental" onClick={() => save.setScreen("circuit")} />
              <HqBtn label="Joint events" hint="If they'll take the call" onClick={() => save.setScreen("circuit")} />
              <HqBtn label="Buy a company" hint="Buy a smaller company" onClick={() => save.setScreen("circuit")} />
            </HqGroup>
          </div>
        ) : (
          <HqPanel view={view} onBack={() => setView("menus")} />
        )}
      </section>

      <footer className="hq-tonight">
        <TonightStrip />
      </footer>
    </div>
  );
}

function HqGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="hq-group">
      <h3 className="poster text-lg leading-none">{title}</h3>
      <div className="hq-btns">{children}</div>
    </section>
  );
}

function HqBtn({ label, hint, onClick }: { label: string; hint: string; onClick: () => void }) {
  return (
    <button type="button" className="hq-btn" onClick={onClick}>
      <span className="poster text-base leading-none">{label}</span>
      <span className="hq-btn-hint">{hint}</span>
    </button>
  );
}

function ChairBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const you = playerSkills(save);
  const boss = ownerChair(save);
  const room = negotiateRoom(you.negotiation);
  const cut = Math.round((1 - financeFactor(boss.finance)) * 100);
  const owner = staffWithRole(save, promo.id, "owner");
  const booker = staffWithRole(save, promo.id, "head-booker");
  const bump = roadAgentBump(save);
  const npcBooking = booker && booker.name !== save.playerName ? npcChair(booker.name).booking : 0;
  const yours: (keyof ChairSkills)[] =
    save.role === "booker"
      ? ["booking", "psychology", "angles", "negotiation"]
      : ["business", "finance", "backstage", "patience", "negotiation", "booking", "psychology", "angles"];

  return (
    <div className="mt-4 space-y-4">
      <ul className="space-y-3">
        {yours.map((key) => (
          <li key={key}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="poster text-lg leading-none">{CHAIR_COPY[key].label}</span>
              <span className="text-sm tabular text-muted">{you[key]}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{CHAIR_COPY[key].blurb}</p>
          </li>
        ))}
      </ul>
      {save.role === "booker" ? (
        <div>
          <p className="text-xs uppercase tracking-widest text-subtle">Owner</p>
          <p className="poster mt-1 text-lg leading-none">{owner?.name ?? promo.ownerName}</p>
          <p className="mt-1 text-sm text-muted">
            Finance {boss.finance}. Patience {boss.patience}. Business {boss.business}. Backstage {boss.backstage}.
          </p>
        </div>
      ) : !booker || booker.name === save.playerName ? null : (
        <div>
          <p className="text-xs uppercase tracking-widest text-subtle">Head booker</p>
          <p className="poster mt-1 text-lg leading-none">{booker.name}</p>
          <p className="mt-1 text-sm text-muted">
            Booking {npcBooking}. Show rating {bump > 0 ? `+${bump}` : bump < 0 ? String(bump) : "0"}.
          </p>
        </div>
      )}
      <p className="text-sm text-muted">
        Contracts: {room > 0 ? `${room.toFixed(1)}% under the ask` : room < 0 ? `${Math.abs(room).toFixed(1)}% over the ask` : "at the ask"}.
        {" "}Costs: {cut > 0 ? `${cut}% under normal` : cut < 0 ? `${-cut}% over normal` : "normal"}.
        {" "}Show rating: {you.booking >= 62 ? "higher" : you.booking <= 40 ? "lower" : "normal"}
        {save.role === "owner" && bump !== 0 ? `, head booker ${bump > 0 ? "+" : ""}${bump}` : ""}.
      </p>
    </div>
  );
}

function HqPanel({ view, onBack }: { view: HqView; onBack: () => void }) {
  const save = useGameStore();
  const promo = companyOf(save);
  const titles = Object.values(save.titles).filter((t) => t.promotionId === promo.id);
  const [paperLane, setPaperLane] = useState<"all" | "life" | "business" | "results" | "rumor">("all");
  const stories = save.news.filter((n) => paperLane === "all" || paperLaneOf(n) === paperLane).slice(0, 24);
  const last = save.showReport;
  const [openId, setOpenId] = useState<string | null>(null);
  const selected = stories.find((n) => n.id === openId) ?? stories[0];

  return (
    <div className="hq-panel">
      <div className="flex items-center justify-between gap-3">
        <h3 className="poster text-2xl leading-none">
          {view === "company"
            ? "Company info"
            : view === "chair"
              ? "The chair"
            : view === "product"
              ? "Product"
              : view === "papers"
                ? "Papers"
                : view === "history"
                  ? "Show history"
                  : view === "legacy"
                    ? "The book"
                  : view === "titles"
                    ? "Titles"
                    : view === "goals"
                      ? "Goals"
                      : view === "events"
                        ? "Events"
                        : view === "awards"
                          ? "Awards"
                          : view === "absences"
                            ? "Absences"
                            : view === "training"
                              ? "Training"
                              : view === "hollywood"
                                ? "Hollywood"
                                : view === "happenings"
                                  ? "Happenings"
                                  : view === "combat"
                                    ? "The other ring"
                                    : "Divisions"}
        </h3>
        <Button size="sm" variant="ghost" onClick={onBack}>
          Back
        </Button>
      </div>

      {view === "company" ? (
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Name</dt>
            <dd>{promo.name}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Owner</dt>
            <dd>{promo.ownerName}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Booker</dt>
            <dd>{promo.bookerName ?? save.playerName}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Size</dt>
            <dd>{SIZE_LABEL[promo.size]}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Region</dt>
            <dd>{promo.region}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Identity</dt>
            <dd>{promo.identity}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Opened</dt>
            <dd className="tabular">{promo.founded ?? foundedYear(promo.id, save.year)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Seed</dt>
            <dd className="tabular">{seedCode(save.seed)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Prestige</dt>
            <dd className="tabular">{promo.prestige}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Popularity</dt>
            <dd className="tabular">{promo.popularity}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Ticket</dt>
            <dd>
              <Money n={promo.ticketPrice} />
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-subtle">Exclusive roster</dt>
            <dd>{promo.exclusive ? "Yes" : "No"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-widest text-subtle">About</dt>
            <dd className="text-muted">{promo.description}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-widest text-subtle">Before you</dt>
            <dd className="space-y-1 text-muted">
              {historyBrief(save, promo.id).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </dd>
          </div>
        </dl>
      ) : null}

      {view === "product" ? <ProductBoard /> : null}

      {view === "chair" ? <ChairBoard /> : null}

      {view === "papers" ? (
        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(14rem,0.8fr)]">
          <article className="hq-paper">
            {selected ? (
              <>
                <p className="text-xs uppercase tracking-widest text-belt">{selected.source ?? sourceFor(selected)}</p>
                <h4 className="poster mt-2 text-2xl leading-none">{selected.headline}</h4>
                <p className="mt-3 whitespace-pre-line text-sm text-muted">{selected.body}</p>
              </>
            ) : (
              <p className="text-sm text-muted">Slow morning.</p>
            )}
          </article>
          <div>
            <div className="paper-lanes">
              {(["all", "life", "business", "results", "rumor"] as const).map((lane) => (
                <button
                  key={lane}
                  type="button"
                  className={paperLane === lane ? "div-chip on" : "div-chip"}
                  onClick={() => {
                    setPaperLane(lane);
                    setOpenId(null);
                  }}
                >
                  {PAPER_LANE[lane]}
                </button>
              ))}
            </div>
            <ol className="mt-2 space-y-1">
              {stories.map((n, i) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={n.id === selected?.id ? "sheet-hit on" : "sheet-hit"}
                    onClick={() => setOpenId(n.id)}
                  >
                    <span className="text-subtle">{String(i + 1).padStart(2, "0")}</span>
                    <span>{n.headline}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}

      {view === "legacy" ? <LegacyBoard /> : null}

      {view === "history" ? (
        last ? (
          <div className="mt-4 space-y-2 text-sm">
            <p className="poster text-2xl">{last.showName}</p>
            <p className="text-muted">
              {last.rating} overall · {last.attendance.toLocaleString()} in · <Money n={last.profit} />
            </p>
            <ul className="space-y-1 text-muted">
              {last.segments.map((seg) => (
                <li key={seg.segmentId}>
                  <span className="text-fg">{seg.name}</span> · {seg.rating}
                </li>
              ))}
            </ul>
            <Button size="sm" className="mt-2" onClick={() => save.setScreen("run")}>
              Open recap
            </Button>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">No show booked yet.</p>
        )
      ) : null}

      {view === "titles" ? <TitleBoard /> : null}

      {view === "goals" ? (
        <ul className="mt-4 space-y-3">
          {save.goals.map((g) => {
            const met = goalMet(g);
            return (
              <li key={g.id}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className={met ? "text-good" : "text-fg"}>{g.text}</span>
                  <span className="tabular text-muted">
                    {Math.round(g.progress)}/{g.target}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-inset">
                  <div
                    className={`h-full rounded-full ${met ? "bg-good" : "bg-accent"}`}
                    style={{ width: `${Math.min(100, (g.progress / Math.max(1, g.target)) * 100)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {view === "divisions" ? (
        <div className="mt-4 space-y-3 text-sm">
          <p className="text-muted">
            {promo.intergender ? "Mixed matches are legal." : "Men's and women's stay split. No mixed cards."}
          </p>
          {save.role === "owner" ? (
            <button
              type="button"
              className={promo.intergender ? "kind-choice on w-full text-left" : "kind-choice w-full text-left"}
              onClick={() => save.setIntergender(!promo.intergender)}
            >
              <span className="poster text-lg leading-none">
                {promo.intergender ? "Split the divisions" : "Legalize mixed matches"}
              </span>
              <span className="mt-1 block text-xs text-muted">
                {promo.intergender
                  ? "Turn it off and men and women stay on their own cards."
                  : "Off by default. You own the company — you can legalize mixed matches."}
              </span>
            </button>
          ) : (
            <p className="text-muted">
              {promo.intergender
                ? "The owner legalized mixed matches."
                : "The owner hasn't legalized mixed matches."}
            </p>
          )}
          <ul className="space-y-1">
            {(["singles", "tag", "womens", "womens-tag"] as const).map((d) => (
              <li key={d} className="flex justify-between gap-3">
                <span>{DIVISION_LABEL[d]}</span>
                <span className="text-muted">
                  {titles.filter((t) => t.division === d).map((t) => t.name).join(", ") || "No title"}
                </span>
              </li>
            ))}
          </ul>
          <Button size="sm" className="mt-2" onClick={() => save.setScreen("calendar")}>
            Book a card
          </Button>
        </div>
      ) : null}

      {view === "events" ? <EventsPanel /> : null}
      {view === "awards" ? <AwardsPanel /> : null}
      {view === "absences" ? (
        <div className="mt-4">
          <AbsencesBoard />
        </div>
      ) : null}
      {view === "training" ? <TrainingBoard /> : null}
      {view === "hollywood" ? <HollywoodBoard /> : null}
      {view === "happenings" ? <HappeningsBoard /> : null}
      {view === "combat" ? <CombatBoard /> : null}
    </div>
  );
}

function EventsPanel() {
  const save = useGameStore();
  const promo = companyOf(save);
  if (!hasPleSchedule(promo.size)) {
    return (
      <p className="mt-4 text-sm text-muted">
        Named monthly events start at Regional. At this size the last Saturday is still just a Saturday.
        Grow the company and the office will hand you a PLE calendar.
      </p>
    );
  }
  const slots = slotsOf(save, promo.id);
  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-muted">
        Twelve named events a year. One of them is the season finale. Names write onto unrun dates of that month.
      </p>
      <ul className="space-y-2">
        {slots.map((slot) => (
          <li key={slot.id} className="ple-row">
            <button
              type="button"
              className={slot.finale ? "kind-choice on" : "kind-choice"}
              onClick={() => save.setFinale(slot.month)}
            >
              {slot.finale ? "Finale" : MONTHS[slot.month - 1]?.slice(0, 3)}
            </button>
            <input
              className="hq-input"
              defaultValue={slot.name}
              maxLength={42}
              aria-label={`${MONTHS[slot.month - 1]} event name`}
              onBlur={(e) => {
                const next = e.target.value.trim();
                if (next && next !== slot.name) save.renamePle(slot.month, next);
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function AwardsPanel() {
  const save = useGameStore();
  const promo = companyOf(save);
  const year = awardsYearOf(save);
  const presented = hasAwards(save, promo.id, year);
  const mine = awardsOf(save, promo.id, year);
  const last = (presented ? mine : awardsOf(save, promo.id)).slice().sort((a, b) => AWARD_KINDS.indexOf(a.kind) - AWARD_KINDS.indexOf(b.kind));
  const slate = slateFor(save, promo.id);
  const [picks, setPicks] = useState<Partial<Record<AwardKind, string>>>(() => {
    const init: Partial<Record<AwardKind, string>> = {};
    for (const row of slate) if (row.nominees[0]) init[row.kind] = row.nominees[0].id;
    return init;
  });
  const others = Object.values(save.promotions)
    .filter((p) => p.id !== promo.id && p.size !== "school")
    .map((p) => ({ promo: p, awards: awardsOf(save, p.id) }))
    .filter((x) => x.awards.length);

  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-muted">
        {canPresentAwards(save) && !presented
          ? `${year} is sitting on the desk. Present the year or creative will do it in February.`
          : presented
            ? `${promo.shortName} ${year} awards are in the books.`
            : `Year-end awards present in December and January. ${SIZE_LABEL[promo.size]} companies each run their own.`}
      </p>

      {canPresentAwards(save) && !presented ? (
        <div className="space-y-3">
          {slate.map((row) => (
            <section key={row.kind}>
              <p className="text-xs uppercase tracking-widest text-subtle">{AWARD_LABEL[row.kind]}</p>
              {row.nominees.length ? (
                <ul className="mt-1 space-y-1">
                  {row.nominees.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        className={picks[row.kind] === n.id ? "kind-choice on w-full text-left" : "kind-choice w-full text-left"}
                        onClick={() => setPicks((p) => ({ ...p, [row.kind]: n.id }))}
                      >
                        <span className="poster text-base leading-none">{n.label}</span>
                        <span className="mt-1 block text-xs text-muted">{n.note}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted">No nominee.</p>
              )}
            </section>
          ))}
          <Button size="sm" onClick={() => save.presentAwards(picks)}>
            Present the year
          </Button>
        </div>
      ) : last.length ? (
        <ul className="space-y-1 text-sm">
          {last.map((a) => (
            <li key={a.id}>
              <span className="text-belt">{a.label}</span>
              <span className="text-muted"> — {a.note}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">No awards on file yet. Run the year, then present it.</p>
      )}

      {others.length ? (
        <section>
          <p className="text-xs uppercase tracking-widest text-subtle">The circuit</p>
          <ul className="mt-2 space-y-2 text-sm">
            {others.map(({ promo: p, awards }) => {
              const head = awards.find((a) => a.kind === "wrestler") ?? awards[0];
              return (
                <li key={p.id}>
                  <span className="text-fg">{p.shortName}</span>
                  <span className="text-muted"> — {head?.note ?? "Presented."}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function TonightStrip() {
  const save = useGameStore();
  const tonight = todaysShows(save)[0];
  const upcoming = upcomingShows(save, 4);
  const halt = save.halt;

  if (halt) {
    return (
      <div className="hq-bell halt">
        <div>
          <p className="text-xs uppercase tracking-widest text-warn">Stopped</p>
          <p className="poster text-xl leading-none">{halt.title}</p>
          <p className="text-sm text-muted">{halt.body}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {halt.kind === "injury" ? (
            <Button className="poster tracking-widest" onClick={() => save.openAbsences()}>
              Absences
            </Button>
          ) : halt.wrestlerId ? (
            <Button className="poster tracking-widest" onClick={() => save.openTalks(halt.wrestlerId!)}>
              Open talks
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => save.setScreen("mail")}>
            Mail
          </Button>
          {tonight ? (
            <Button variant="outline" onClick={() => save.goEvening()}>
              Go to the building
            </Button>
          ) : (
            <Button
              variant="ghost"
              onClick={() => {
                save.clearHalt();
                save.skipToNext();
              }}
            >
              Continue to next card
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (save.dayPhase === "pm") {
    if (!tonight) {
      return (
        <div className="hq-bell">
          <div>
            <p className="text-xs uppercase tracking-widest text-subtle">Evening</p>
            <p className="poster text-xl">Show's over</p>
            <p className="text-sm text-muted">Morning papers are up.</p>
          </div>
          <Button className="poster tracking-widest" onClick={() => save.morningPapers()}>
            Morning edition
          </Button>
        </div>
      );
    }
    return (
      <div className="hq-bell blotter">
        <div>
          <KindPill kind={tonight.kind} />
          <p className="poster mt-1 text-xl leading-none">{tonight.name}</p>
          <p className="text-sm text-muted">
            {save.venues[tonight.venueId]?.name} ·{" "}
            {tonight.segments.length ? `${tonight.segments.length} segments` : "card is blank"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => save.openShow(tonight.id)}>
            Write the card
          </Button>
          <Button variant="accent" className="poster tracking-widest" onClick={() => save.runTonight()}>
            Ring the bell
          </Button>
          <Button variant="ghost" onClick={() => save.goDarkTonight()}>
            Go dark
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="hq-bell">
      <div>
        <p className="text-xs uppercase tracking-widest text-subtle">{tonight ? "Tonight" : "No bell tonight"}</p>
        <p className="poster text-xl leading-none">
          {tonight ? tonight.name : upcoming[0] ? upcoming[0].name : "Nothing dated"}
        </p>
        <p className="text-sm text-muted">
          {tonight
            ? `${save.venues[tonight.venueId]?.name} · ${tonight.segments.length ? `${tonight.segments.length} segments` : "card is blank"}`
            : "Book a house show, a TV taping, or an event."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tonight ? (
          <>
            <Button className="poster tracking-widest" onClick={() => save.goEvening()}>
              Go to the building
            </Button>
            <Button variant="outline" onClick={() => save.openShow(tonight.id)}>
              Write the card
            </Button>
          </>
        ) : (
          <>
            <Button className="poster tracking-widest" onClick={() => save.skipToNext()}>
              Advance to the next card
            </Button>
            <Button variant="ghost" onClick={() => save.nextDay()}>
              Next morning
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function prestigeRank(s: GameSave, id: string) {
  const list = Object.values(s.promotions)
    .filter((p) => p.size !== "school" || p.parentId)
    .sort((a, b) => b.prestige - a.prestige);
  return { place: list.findIndex((p) => p.id === id) + 1 || list.length, total: list.length };
}

function prestigeLine(n: number) {
  if (n >= 85) return "Huge.";
  if (n >= 70) return "A major.";
  if (n >= 50) return "Respected.";
  if (n >= 30) return "Getting by.";
  return "Small.";
}

function daysOut(s: GameSave, show: Show) {
  const a = Date.UTC(s.year, s.month - 1, s.day);
  const b = Date.UTC(show.year, show.month - 1, show.day);
  return Math.round((b - a) / 86400000);
}

type Note = { id: string; tone: "good" | "bad" | "neutral"; title: string; body: string; go: () => void };

function assistantNotes(s: GameSave): Note[] {
  const promo = companyOf(s);
  const roster = rosterOf(s);
  const notes: Note[] = [];
  const unread = unreadMail(s);
  const store = () => useGameStore.getState();

  if (s.halt) {
    notes.push({
      id: "halt",
      tone: "bad",
      title: s.halt.title,
      body: s.halt.body,
      go: () =>
        s.halt?.kind === "injury"
          ? store().openAbsences()
          : s.halt?.wrestlerId
            ? store().openTalks(s.halt.wrestlerId)
            : store().setScreen("mail"),
    });
  }

  const oursWindows = (s.talkWindows ?? []).filter((t) => t.status === "open" && t.promotionId === s.companyId);
  if (oursWindows[0] && !s.halt) {
    const w = s.wrestlers[oursWindows[0].wrestlerId];
    if (w) {
      notes.push({
        id: "window",
        tone: "bad",
        title: `Window: ${w.ringName}`,
        body:
          oursWindows[0].askNote ??
          `${oursWindows[0].daysLeft} day${oursWindows[0].daysLeft === 1 ? "" : "s"} left. Other offices can call.`,
        go: () => store().openTalks(w.id),
      });
    }
  }

  const life = s.news.find((n) => n.kind === "life" || n.kind === "scandal" || n.kind === "obit");
  if (life) {
    notes.push({
      id: "life",
      tone: life.kind === "scandal" || life.kind === "obit" ? "bad" : "neutral",
      title: life.headline,
      body: life.kind === "obit" ? "Obituaries." : "Not a wrestling story.",
      go: () => store().setScreen("office"),
    });
  }

  if (unread) {
    notes.push({
      id: "mail",
      tone: "neutral",
      title: `${unread} unread`,
      body: "Inbox.",
      go: () => store().setScreen("mail"),
    });
  }

  const holly = openOffersOf(s);
  if (holly.length) {
    const first = s.wrestlers[holly[0]!.wrestlerId];
    const pic = s.mediaProjects[holly[0]!.projectId];
    notes.push({
      id: "hollywood",
      tone: "good",
      title: pic ? `${pic.title} wants ${first?.ringName ?? "a wrestler"}` : "Studio offer",
      body: `${holly[0]!.fee.toLocaleString("en-US")} to the worker, ${holly[0]!.stipend.toLocaleString("en-US")} to the office.`,
      go: () => store().setHqView("hollywood"),
    });
  }

  const hap = openHappenings(s);
  if (hap.length) {
    notes.push({
      id: "happenings",
      tone: hap[0]!.tone === "bad" ? "bad" : "neutral",
      title: hap.length === 1 ? hap[0]!.title : `${hap.length} on the blotter`,
      body: hap.length === 1 ? (hap[0]!.body ?? "Talent relations.") : hap.map((e) => e.title).join(" · "),
      go: () => store().setHqView("happenings"),
    });
  }

  const fights = openFightOffers(s);
  if (fights.length) {
    const first = s.wrestlers[fights[0]!.wrestlerId];
    const org = s.combatOrgs[fights[0]!.orgId];
    notes.push({
      id: "combat",
      tone: "neutral",
      title: org ? `${org.shortName} wants ${first?.ringName ?? "a wrestler"}` : "Fight offer",
      body: fights[0]!.purse ? `Purse ${fights[0]!.purse.toLocaleString("en-US")}.` : "No purse.",
      go: () => store().setHqView("combat"),
    });
  }

  if (canPresentAwards(s) && !hasAwards(s, promo.id, awardsYearOf(s))) {
    notes.push({
      id: "awards",
      tone: "neutral",
      title: `${awardsYearOf(s)} awards`,
      body: "Year-end awards are ready. Present them or creative will.",
      go: () => store().setScreen("office"),
    });
  }

  const desk = openDeskPitches(s);
  if (desk.length) {
    notes.push({
      id: "desk",
      tone: "neutral",
      title: `${desk.length} creative pitch${desk.length === 1 ? "" : "es"}`,
      body: desk[0]?.title ?? "Creative wants a word.",
      go: () => store().openRoster("feuds"),
    });
  }

  const pitches = openPitchesOf(s);
  if (pitches.length) {
    notes.push({
      id: "pitch",
      tone: "neutral",
      title: `${pitches.length} meeting${pitches.length === 1 ? "" : "s"} requested`,
      body: pitches[0] ? pitches[0].title : "Talent wants a word.",
      go: () => store().openRoster("roster"),
    });
  }

  for (const w of roster) {
    for (const raid of raidsOn(s, w.id)) {
      notes.push({
        id: `raid-${raid.id}`,
        tone: "bad",
        title: "Offer on a worker",
        body: raidPreview(raid, s),
        go: () => store().openRoster("roster"),
      });
    }
  }

  const hurt = absencesOf(s).filter((w) => (Boolean(activeInjury(w)) || isRetired(w)) && !isFilming(w));
  const pictures = roster.filter((w) => isFilming(w));
  if (hurt.length) {
    notes.push({
      id: "hurt",
      tone: "bad",
      title: `${hurt.length} out injured`,
      body: hurt
        .map((w) => {
          const line = injuryLine(w);
          return line ? `${w.ringName} · ${line}` : w.ringName;
        })
        .join(", "),
      go: () => store().openAbsences(),
    });
  }
  if (pictures.length) {
    notes.push({
      id: "picture",
      tone: "neutral",
      title: `${pictures.length} on a picture`,
      body: pictures.map((w) => w.ringName).join(", "),
      go: () => store().setHqView("hollywood"),
    });
  }

  const tonight = todaysShows(s)[0];
  if (tonight && tonight.segments.length === 0) {
    notes.push({
      id: "blank",
      tone: "bad",
      title: "Card is blank",
      body: `${tonight.name} has nobody booked.`,
      go: () => store().openShow(tonight.id),
    });
  }

  const tv = Object.values(s.deals).find(
    (d) => d.promotionId === promo.id && d.status === "active" && d.showKind === "tv",
  );
  if (!tv && (promo.size === "regional" || promo.size === "national" || promo.size === "global")) {
    notes.push({
      id: "tv",
      tone: "neutral",
      title: "No TV deal",
      body: "No TV deal. The show stays dark.",
      go: () => store().setScreen("broadcast"),
    });
  }

  if (s.role === "booker" && s.ownerHappiness < 40) {
    notes.push({
      id: "mood",
      tone: "bad",
      title: `${promo.ownerName} is sour`,
      body: OWNER_STYLES[promo.ownerStyle].wants,
      go: () => store().setScreen("ledger"),
    });
  }

  const hot = hottestFeud(s);
  if (hot) {
    notes.push({
      id: "hot",
      tone: feudTemp(hot.heat) === "hot" || feudTemp(hot.heat) === "white-hot" ? "good" : "neutral",
      title: `${TEMP_LABEL[feudTemp(hot.heat)]} · ${hot.name}`,
      body: feudBlurb(hot, s.wrestlers),
      go: () => store().openRoster("feuds"),
    });
  }

  const cold = coldestFeud(s);
  if (cold && cold.id !== hot?.id && feudTemp(cold.heat) === "cold") {
    notes.push({
      id: "cold",
      tone: "bad",
      title: `${TEMP_LABEL[feudTemp(cold.heat)]} · ${cold.name}`,
      body: feudBlurb(cold, s.wrestlers),
      go: () => store().openRoster("feuds"),
    });
  }

  const openGoals = s.goals.filter((g) => !goalMet(g));
  if (openGoals[0]) {
    notes.push({
      id: "goal",
      tone: "neutral",
      title: "Goal",
      body: `${openGoals[0].text} · ${Math.round(openGoals[0].progress)}/${openGoals[0].target}`,
      go: () => store().setScreen("office"),
    });
  }

  return notes.slice(0, 10);
}

function sourceFor(n: NewsItem) {
  if (n.desk === "business" || n.kind === "signing" || n.kind === "contract") return "Talent Relations";
  if (n.desk === "broadcast" || n.kind === "tv") return "Broadcast";
  if (n.desk === "results" || n.kind === "match" || n.kind === "title") return "Results";
  if (n.desk === "awards" || n.kind === "awards") return n.source ?? "Awards";
  if (n.kind === "event") return n.source ?? "Events";
  if (n.kind === "obit") return "Obituaries";
  if (n.kind === "scandal" || n.kind === "life" || n.desk === "life") return n.source ?? "Personal";
  return "The Circuit";
}

const PAPER_LANE = {
  all: "All",
  life: "Personal",
  business: "Business",
  results: "Results",
  rumor: "Rumors",
} as const;

function paperLaneOf(n: NewsItem): "life" | "business" | "results" | "rumor" {
  if (n.kind === "life" || n.kind === "scandal" || n.kind === "obit" || n.desk === "life") return "life";
  if (n.kind === "signing" || n.kind === "contract" || n.kind === "business" || n.desk === "business") return "business";
  if (
    n.kind === "match" ||
    n.kind === "title" ||
    n.kind === "event" ||
    n.kind === "awards" ||
    n.desk === "results" ||
    n.desk === "awards"
  ) {
    return "results";
  }
  return "rumor";
}

function TitleBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const titles = familyTitles(save, promo.id);
  const dests = familyShows(save, 8);
  const [send, setSend] = useState<Record<string, string>>({});

  if (!titles.length) {
    return <p className="mt-4 text-sm text-muted">No titles.</p>;
  }

  return (
    <ul className="mt-4 space-y-3">
      {titles.map((t) => {
        const holder = save.wrestlers[t.holderId ?? ""];
        const home = save.promotions[t.promotionId];
        const farm = t.promotionId !== promo.id;
        const others = dests.filter((sh) => sh.promotionId !== t.promotionId);
        const picked = send[t.id] ?? others[0]?.id ?? "";
        const travelLabel =
          t.travel === "family"
            ? farm
              ? "Open to main roster"
              : "Open to developmental"
            : "Home shows only";
        return (
          <li key={t.id} className="pitch-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-3">
                <ChampionshipBelt
                  promoId={t.promotionId}
                  name={t.name}
                  size="sm"
                  pair={isTagBelt(t.division)}
                />
                <div className="min-w-0">
                  <p className="poster text-xl leading-none text-belt">{t.name}</p>
                  <p className="mt-1 text-xs text-muted">
                    {holder?.ringName ?? "Vacant"} · {t.weeksHeld} wks
                    {home ? ` · ${home.shortName}` : ""}
                    {farm ? " · developmental title" : ""}
                  </p>
                  {reignCopy(t) ? <p className="mt-1 text-xs text-subtle">{reignCopy(t)}</p> : null}
                </div>
              </div>
              <button
                type="button"
                className={t.travel === "family" ? "div-chip on" : "div-chip"}
                onClick={() => save.setTitleTravel(t.id, t.travel === "family" ? "home" : "family")}
              >
                {travelLabel}
              </button>
            </div>
            {others.length ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select
                  className="field"
                  value={picked}
                  onChange={(e) => setSend((m) => ({ ...m, [t.id]: e.target.value }))}
                >
                  {others.map((sh) => (
                    <option key={sh.id} value={sh.id}>
                      {sh.name} · {dateLabel(sh.year, sh.month, sh.day)}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  disabled={!picked}
                  onClick={() => picked && save.inviteTitle(t.id, picked)}
                >
                  Send this title
                </Button>
              </div>
            ) : (
              <p className="mt-2 text-xs text-subtle">No upcoming show to send it to.</p>
            )}
            <p className="mt-1 text-xs text-subtle">
              {t.travel === "family"
                ? farm
                  ? "This developmental title can be defended on the main roster. Send it to a show if the champion isn't already on that roster."
                  : "This title can be defended on developmental shows. Send it if the champion isn't on that roster."
                : "Stays on this company's shows unless you open it up or send it to a date."}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

