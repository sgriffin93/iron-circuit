import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { applyMove, pickAiMove, startMatch } from "@/lib/game/combat";
import { bumpRelation, settleSpot } from "@/lib/game/scene";
import type {
  AwardKind,
  BookerSetup,
  CelebrityDealKind,
  CombatMove,
  ContractKind,
  ContractOffer,
  ContractPerk,
  CreateDraft,
  FeudDraft,
  GameSave,
  GimmickDraft,
  GoalKind,
  HqView,
  JointStance,
  Screen,
  Segment,
  SegmentKind,
  Show,
  SpotId,
  Stable,
  StableDraft,
  StarLine,
  StarLeak,
  StarPaperAsk,
  StarWork,
  TagDraft,
  TagTeam,
  TitleTravel,
  GymKind,
  PipelineKind,
  ProductId,
  BookerHabit,
  PencilMode,
  Wrestler,
  RingDeck,
} from "@/lib/game/types";
import { SAVE_VERSION } from "@/lib/game/types";
import {
  applyHang,
  applyMatchResult,
  applyRest,
  applyTraining,
  declinePending,
  graduate,
  signPending,
} from "@/lib/game/sim";
import { mulberry32 } from "@/lib/game/rng";
import { spawnForSave } from "@/lib/game/overworld/maps";
import { assignMissingPortraits } from "@/lib/game/portrait";
import { phraseFor } from "@/lib/game/catchphrases";
import { applyPlayerToStaff, mergeStaff } from "@/lib/game/staff";
import { businessSigningCopy } from "@/lib/game/flavor";
import {
  autoBook,
  emptySegment,
  goDark,
  hireWorker,
  releaseWorker,
  runPlayerShow,
  scheduleShow,
  todaysShows,
  wireDeal,
  advanceDay,
} from "@/lib/game/booking";
import {
  applyOffer,
  canOffer,
  clampKindForPromo,
  defaultKindFor,
  defaultStip,
  isSalaryKind,
  offerMeetsAsk,
  slotCount,
  suggestedOffer,
  demandTerms,
} from "@/lib/game/contracts";
import { negotiateRoom, playerSkills } from "@/lib/game/skills";
import { acceptPitch as takePitch, applyRewrite, passPitch as closePitch } from "@/lib/game/creative";
import { dropMail, hydrateMemos, markMailRead } from "@/lib/game/mail";
import { endFeud as closeFeud, feudForSegment, seedOpeningFeuds, startFeud as openFeud } from "@/lib/game/feuds";
import {
  applyDirectionToSegment,
  assignFeudDesk as setFeudDesk,
  dropIllegalMixed,
  hydrateDesk,
  passDeskPitch as closeDeskPitch,
  setCoBooker as writeCoBooker,
  takeDeskPitch as takeDesk,
} from "@/lib/game/creative-desk";
import { injectCelebrities, offerCelebDeal, dropCelebDeal, seedCelebrities } from "@/lib/game/celebrities";
import {
  buyCompany as takeCompany,
  callUpWorker,
  fillGuestHalf,
  hydrateCircuit,
  openTalksFor,
  proposeJoint as openJoint,
  resolveJointTalk as settleTalk,
  setFarmGoal as writeFarmGoal,
  syncJointTalks,
} from "@/lib/game/affiliations";
import { createBookerGame, emptySave, injectWorld } from "@/lib/game/world";
import { readSlotSave, reviveSave, writeSlot, type SlotPile } from "@/lib/game/saves";
import { applyIdentityPass } from "@/lib/game/data";
import { hydrateBiographies } from "@/lib/game/biography";
import { applyPleNames, renamePle as writePleName, seedPleSlots, setFinale as writeFinale } from "@/lib/game/events";
import { hydrateYearBook, presentAwards as giveAwards, seedOpeningAwards } from "@/lib/game/awards";
import { seedBonds } from "@/lib/game/bonds";
import { seedLifeBackfill } from "@/lib/game/life";
import { openTalkWindows, closeTalksFor } from "@/lib/game/talks";
import {
  dropStable as closeStable,
  formStable as openStable,
  formTeam as openTeam,
  hydrateTeams,
  namedMatch,
  patchStable as writeStable,
  patchTeam as writeTeam,
  pruneUnits,
  setManager as writeManager,
  splitTeam as closeTeam,
} from "@/lib/game/teams";
import { authorizeSurgery as cutOn, hydrateInjuries } from "@/lib/game/injuries";
import { hydrateMatchSpots } from "@/lib/game/match-spots";
import { hydratePeaks } from "@/lib/game/peak";
import { hydrateTitleTravel, inviteTitleToShow, setTitleTravel as writeTitleTravel } from "@/lib/game/title-travel";
import { ANGLE_AIM_META, ANGLE_TYPE_META, hydrateAngleAims } from "@/lib/game/promo";
import { foundGym as openGym, partnerGym as signPipe, dropPipeline as closePipe } from "@/lib/game/gyms";
import { foundNetwork as openNetwork, type NetworkSize } from "@/lib/game/network";
import { approveMedia as takeMedia, declineMedia as passMedia } from "@/lib/game/hollywood";
import { approveFight as takeFight, declineFight as passFight, hydrateCombat } from "@/lib/game/combat-sports";
import { hydrateHappenings, resolveHappening as settleHappening } from "@/lib/game/happenings";
import { ensureCircuitHistory } from "@/lib/game/press";
import { ensureLegacy } from "@/lib/game/legacy";
import { ensureProduct, orderHabit, orderPencil, orderProduct } from "@/lib/game/product";
import { chooseStory, noteProductChange } from "@/lib/game/stories";
import { chooseStarCall, tickStarCall, chooseLivePromo } from "@/lib/game/star-call";
import { writeRingDeck } from "@/lib/game/ring-cards";
import { openPack } from "@/lib/game/card-packs";
import {
  createSuperstarGame,
  finishStarMatch,
  finishStarPromo,
  starAct as actStar,
  starAcceptDate,
  starAskCreative as askCreative,
  starAskDeal,
  starDeclineCall,
  starMorning as advanceStarDay,
  starPassBooking,
  starPassFaction,
  starPitch,
  starRewrite as rewriteStar,
  starRing,
  starSitOut,
  starTape,
  starBeat,
  starLeak,
  starPromo,
  starSign as takeStarCall,
  starSkipMorning,
  starNightStep,
  starCloseOpening,
  starTakeCard,
  starTakeFaction,
  starTrain as drillStar,
  starWork as workStarDate,
  type StarDraft,
} from "@/lib/game/superstar";

interface GameStore extends GameSave {
  hydrated: boolean;
  rosterTab: "roster" | "market" | "staff" | "feuds" | "celebs" | "teams";
  teamsPane: "tags" | "stables";
  hqView: HqView;
  startCompany: (setup: BookerSetup) => void;
  newCareer: (draft: CreateDraft) => void;
  setScreen: (screen: Screen) => void;
  setRosterTab: (tab: GameStore["rosterTab"]) => void;
  setTeamsPane: (pane: GameStore["teamsPane"]) => void;
  openRoster: (tab: GameStore["rosterTab"], pane?: GameStore["teamsPane"]) => void;
  setHqView: (view: HqView) => void;
  setProduct: (id: ProductId) => void;
  setBookerHabit: (habit: BookerHabit, promoId?: string) => void;
  setPencil: (mode: PencilMode, promoId?: string) => void;
  openAbsences: () => void;
  openShow: (id: string) => void;
  patchShow: (
    patch: Partial<Pick<Show, "venueId" | "ticketPrice" | "intent" | "announced" | "name">>,
  ) => void;
  addSegment: (kind: SegmentKind) => void;
  patchSegment: (id: string, patch: Partial<Segment>) => void;
  removeSegment: (id: string) => void;
  moveSegment: (id: string, dir: -1 | 1) => void;
  quickBook: () => void;
  runTonight: () => void;
  goDarkTonight: () => void;
  goEvening: () => void;
  nextSegment: () => void;
  prevSegment: () => void;
  finishShow: () => void;
  morningPapers: () => void;
  dismissShowReport: () => void;
  nextDay: () => void;
  skipToNext: () => void;
  acceptDeal: (id: string) => void;
  rejectDeal: (id: string) => void;
  addShow: (kind: "house" | "event") => void;
  hire: (id: string) => void;
  release: (id: string) => void;
  openTalks: (id: string) => void;
  setTalks: (patch: Partial<ContractOffer>) => void;
  togglePerk: (perk: ContractPerk) => void;
  setTalksKind: (kind: ContractKind) => void;
  meetDemand: () => void;
  signTalks: () => void;
  cancelTalks: () => void;
  issueRewrite: (id: string, draft: GimmickDraft) => void;
  acceptPitch: (id: string) => void;
  passPitch: (id: string) => void;
  startFeud: (draft: FeudDraft) => void;
  endFeud: (id: string) => void;
  walkTo: (spot: SpotId) => void;
  setPose: (pose: Partial<Pick<GameSave, "mapId" | "worldX" | "worldY" | "facing" | "spot">>) => void;
  noteTalk: (id: string) => void;
  markIntro: () => void;
  train: (id: string) => void;
  rest: () => void;
  hang: () => void;
  acceptOffer: (id: string) => void;
  playMove: (move: CombatMove) => void;
  resolveAiTurn: () => void;
  clearAnim: () => void;
  finishMatch: () => void;
  dismissReport: () => void;
  signDeal: () => void;
  passDeal: () => void;
  tryGraduate: () => void;
  resetCareer: () => void;
  toggleTheme: () => void;
  saveToSlot: (index: number, pile: SlotPile) => void;
  loadFromSlot: (index: number, pile: SlotPile) => boolean;
  readMail: (id: string) => void;
  deleteMail: (id: string) => void;
  setFarmGoal: (farmId: string, kind: Extract<GoalKind, "push" | "protect" | "callup" | "title">, opts?: { workerId?: string; titleId?: string }) => void;
  callUp: (id: string) => void;
  buyCompany: (id: string) => void;
  proposeJoint: (id: string) => void;
  resolveTalk: (id: string, stance: JointStance) => void;
  offerCeleb: (id: string, kind: CelebrityDealKind) => void;
  dropCeleb: (id: string) => void;
  setIntergender: (on: boolean) => void;
  takeDeskPitch: (id: string) => void;
  passDeskPitch: (id: string) => void;
  assignFeudDesk: (id: string, patch: { bookerId?: string | null; producerId?: string | null; minor?: boolean }) => void;
  setCoBooker: (on: boolean) => void;
  applyDirection: (segId: string) => void;
  renamePle: (month: number, name: string) => void;
  setFinale: (month: number) => void;
  presentAwards: (picks?: Partial<Record<AwardKind, string>>) => void;
  clearHalt: () => void;
  formTeam: (draft: TagDraft) => void;
  patchTeam: (id: string, patch: Partial<Pick<TagTeam, "name" | "finisher" | "kind">>) => void;
  splitTeam: (id: string) => void;
  formStable: (draft: StableDraft) => void;
  patchStable: (id: string, patch: Partial<Pick<Stable, "name" | "kind" | "equal" | "members" | "managerId">>) => void;
  dropStable: (id: string) => void;
  setManager: (wrestlerId: string, staffId: string | null) => void;
  authorizeSurgery: (wrestlerId: string) => void;
  setTitleTravel: (titleId: string, travel: TitleTravel) => void;
  inviteTitle: (titleId: string, showId: string) => void;
  foundGym: (draft: { name: string; kind: GymKind; city: string; region: string }) => void;
  partnerGym: (gymId: string, kind: PipelineKind) => void;
  dropPipeline: (id: string) => void;
  foundNetwork: (draft: { name: string; kind: "commercial" | "subscription"; size: NetworkSize }) => void;
  approveMedia: (id: string) => void;
  declineMedia: (id: string) => void;
  approveFight: (id: string) => void;
  declineFight: (id: string) => void;
  resolveHappening: (id: string, choice: string) => void;
  startSuperstar: (draft: StarDraft) => void;
  starTrain: (id: string) => void;
  starPass: () => void;
  starWork: (work: StarWork, line: StarLine | null) => void;
  starRewrite: (
    patch: Partial<
      Pick<Wrestler, "ringName" | "gimmick" | "alignment" | "finisher" | "signature" | "finisherMove" | "signatureMove">
    > & {
      phrase?: string;
    },
  ) => void;
  starDeck: (deck: RingDeck) => void;
  starOpenPack: (id: string) => void;
  starAskCreative: () => void;
  starSign: (id: string) => void;
  starDecline: (id: string) => void;
  starTakeFaction: () => void;
  starPassFaction: () => void;
  starMorning: () => void;
  starAct: (id: string) => void;
  starPitch: (opponentId: string) => void;
  starSkipMorning: () => void;
  starCloseOpening: () => void;
  starNight: () => void;
  starTakeCard: (cardId: string | null) => void;
  starAcceptDate: () => void;
  starRing: () => void;
  starSit: () => void;
  starTape: () => void;
  starBeat: (id: string) => void;
  starLeak: (kind: StarLeak) => void;
  starPromo: () => void;
  tickStarCall: () => void;
  chooseStarCall: (id: string) => void;
  chooseStarPromo: (id: string) => void;
  starAskDeal: (ask: StarPaperAsk) => void;
  starStory: (id: string) => void;
}

const ACTIONS = [
  "hydrated",
  "rosterTab",
  "teamsPane",
  "hqView",
  "startCompany",
  "newCareer",
  "setScreen",
  "setRosterTab",
  "setTeamsPane",
  "openRoster",
  "setHqView",
  "setProduct",
  "setBookerHabit",
  "setPencil",
  "openAbsences",
  "openShow",
  "patchShow",
  "addSegment",
  "patchSegment",
  "removeSegment",
  "moveSegment",
  "quickBook",
  "runTonight",
  "goDarkTonight",
  "goEvening",
  "nextSegment",
  "prevSegment",
  "finishShow",
  "morningPapers",
  "dismissShowReport",
  "nextDay",
  "skipToNext",
  "acceptDeal",
  "rejectDeal",
  "addShow",
  "hire",
  "release",
  "openTalks",
  "setTalks",
  "togglePerk",
  "setTalksKind",
  "meetDemand",
  "signTalks",
  "cancelTalks",
  "issueRewrite",
  "acceptPitch",
  "passPitch",
  "startFeud",
  "endFeud",
  "walkTo",
  "setPose",
  "noteTalk",
  "markIntro",
  "train",
  "rest",
  "hang",
  "acceptOffer",
  "playMove",
  "resolveAiTurn",
  "clearAnim",
  "finishMatch",
  "dismissReport",
  "signDeal",
  "passDeal",
  "tryGraduate",
  "resetCareer",
  "toggleTheme",
  "saveToSlot",
  "loadFromSlot",
  "readMail",
  "deleteMail",
  "setFarmGoal",
  "callUp",
  "buyCompany",
  "proposeJoint",
  "resolveTalk",
  "offerCeleb",
  "dropCeleb",
  "setIntergender",
  "takeDeskPitch",
  "passDeskPitch",
  "assignFeudDesk",
  "setCoBooker",
  "applyDirection",
  "renamePle",
  "setFinale",
  "presentAwards",
  "clearHalt",
  "formTeam",
  "patchTeam",
  "splitTeam",
  "formStable",
  "patchStable",
  "dropStable",
  "setManager",
  "authorizeSurgery",
  "setTitleTravel",
  "inviteTitle",
  "foundGym",
  "partnerGym",
  "dropPipeline",
  "foundNetwork",
  "approveMedia",
  "declineMedia",
  "approveFight",
  "declineFight",
  "resolveHappening",
  "startSuperstar",
  "starTrain",
  "starPass",
  "starWork",
  "starRewrite",
  "starDeck",
  "starOpenPack",
  "starAskCreative",
  "starSign",
  "starDecline",
  "starTakeFaction",
  "starPassFaction",
  "starMorning",
  "starAct",
  "starPitch",
  "starSkipMorning",
  "starCloseOpening",
  "starNight",
  "starTakeCard",
  "starAcceptDate",
  "starRing",
  "starSit",
  "starTape",
  "starBeat",
  "starLeak",
  "starPromo",
  "tickStarCall",
  "chooseStarCall",
  "chooseStarPromo",
  "starAskDeal",
  "starStory",
] as const;

function rngFor(s: GameSave) {
  return mulberry32(
    (s.seed + s.year * 10007 + s.month * 131 + s.day * 17 + s.news.length * 3 + s.shows.length) >>> 0,
  );
}

function editingShow(s: GameSave) {
  return s.shows.find((sh) => sh.id === s.editingShowId) ?? null;
}

function nameSegment(seg: Segment, s: GameSave) {
  const people = seg.workerIds.map((id) => s.wrestlers[id]).filter(Boolean);
  if (seg.kind === "angle") {
    const star = people[0];
    const kind = seg.angleType ?? "promo";
    const aim = seg.angleAim;
    let label = (aim && ANGLE_AIM_META[aim]?.label) || ANGLE_TYPE_META[kind]?.label || kind;
    if (kind === "plug") {
      const pic = s.mediaProjects?.[seg.plugId ?? ""];
      if (pic) label = pic.title;
    }
    if (people.length >= 2) {
      seg.name = `${people[0]!.ringName} vs ${people[1]!.ringName} — ${label}`;
    } else {
      seg.name = star ? `${star.ringName} — ${label}` : "Unnamed angle";
    }
    return;
  }
  seg.name = namedMatch(s, people as NonNullable<(typeof people)[number]>[], seg.division);
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...emptySave(),
      hydrated: false,
      rosterTab: "roster",
      teamsPane: "tags",
      hqView: "menus",
      startCompany: (setup) => {
        const theme = get().theme === "day" ? "day" : "night";
        const save = createBookerGame(setup);
        set({ ...save, theme, hydrated: true, rosterTab: "roster", teamsPane: "tags", hqView: "menus" });
      },
      newCareer: () => set({ screen: "setup" }),
      setScreen: (screen) => set({ screen }),
      setRosterTab: (tab) => set({ rosterTab: tab }),
      setTeamsPane: (pane) => set({ teamsPane: pane }),
      openRoster: (tab, pane) =>
        set({ rosterTab: tab, screen: "roster", ...(pane ? { teamsPane: pane } : {}) }),
      setHqView: (view) => set({ hqView: view, screen: "office" }),
      setProduct: (id) => {
        const s = snapshot(get());
        const from = s.promotions[s.companyId]?.product ?? "";
        if (!orderProduct(s, s.companyId, id, rngFor(s))) return;
        noteProductChange(s, s.companyId, from, id, rngFor(s));
        set({ promotions: s.promotions, news: s.news, stories: s.stories, storyWatch: s.storyWatch, feuds: s.feuds });
      },
      setBookerHabit: (habit, promoId) => {
        const s = snapshot(get());
        if (!orderHabit(s, promoId ?? s.companyId, habit, rngFor(s))) return;
        set({ promotions: s.promotions, news: s.news });
      },
      setPencil: (mode, promoId) => {
        const s = snapshot(get());
        if (!orderPencil(s, promoId ?? s.companyId, mode, rngFor(s))) return;
        set({ promotions: s.promotions, news: s.news });
      },
      openAbsences: () => set({ screen: "office", hqView: "absences" }),
      openShow: (id) => set({ editingShowId: id, screen: "book" }),
      patchShow: (patch) => {
        const s = snapshot(get());
        const show = editingShow(s);
        if (!show || show.ran) return;
        Object.assign(show, patch);
        set({ shows: s.shows });
      },
      addSegment: (kind) => {
        const s = snapshot(get());
        const show = editingShow(s);
        if (!show || show.ran) return;
        const rng = rngFor(s);
        show.segments.push(emptySegment(kind, rng));
        set({ shows: s.shows });
      },
      patchSegment: (id, patch) => {
        const s = snapshot(get());
        const show = editingShow(s);
        const seg = show?.segments.find((x) => x.id === id);
        if (!show || !seg || show.ran) return;
        Object.assign(seg, patch);
        if (patch.workerIds) {
          const seen = new Set<string>();
          seg.workerIds = seg.workerIds.map((id) => {
            if (!id) return id;
            if (seen.has(id)) return "";
            seen.add(id);
            return id;
          });
        }
        if (patch.division && seg.kind === "match") {
          const n = slotCount(seg.division, "match");
          if (seg.workerIds.length > n) seg.workerIds = seg.workerIds.slice(0, n);
          if (!patch.stipulation) seg.stipulation = defaultStip(seg.division);
          if (seg.titleId) {
            const t = s.titles[seg.titleId];
            if (t && t.division !== seg.division) seg.titleId = null;
          }
        }
        if (seg.winnerId && !seg.workerIds.includes(seg.winnerId)) seg.winnerId = seg.workerIds[0] ?? null;
        if (patch.workerIds || patch.angleType || patch.angleAim || patch.kind || patch.division) nameSegment(seg, s);
        if (show.partnerId) syncJointTalks(s, show);
        set({ shows: s.shows, jointTalks: s.jointTalks });
      },
      removeSegment: (id) => {
        const s = snapshot(get());
        const show = editingShow(s);
        if (!show || show.ran) return;
        show.segments = show.segments.filter((x) => x.id !== id);
        set({ shows: s.shows });
      },
      moveSegment: (id, dir) => {
        const s = snapshot(get());
        const show = editingShow(s);
        if (!show || show.ran) return;
        const i = show.segments.findIndex((x) => x.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= show.segments.length) return;
        const copy = [...show.segments];
        const [row] = copy.splice(i, 1);
        copy.splice(j, 0, row!);
        show.segments = copy;
        set({ shows: s.shows });
      },
      quickBook: () => {
        const s = snapshot(get());
        const show = editingShow(s) ?? todaysShows(s)[0];
        if (!show || show.ran) return;
        autoBook(s, show, rngFor(s));
        s.editingShowId = show.id;
        set({ shows: s.shows, editingShowId: s.editingShowId });
      },
      runTonight: () => {
        const s = snapshot(get());
        const today = todaysShows(s);
        const show =
          today.find((sh) => sh.id === s.editingShowId) ?? today[0] ?? null;
        if (!show) return;
        if (show.partnerId) {
          syncJointTalks(s, show);
          if (openTalksFor(s, show.id).length) {
            s.editingShowId = show.id;
            s.screen = "book";
            set({ shows: s.shows, jointTalks: s.jointTalks, editingShowId: show.id, screen: "book" });
            return;
          }
        }
        runPlayerShow(s, show, rngFor(s));
        s.dayPhase = "pm";
        s.runCursor = 0;
        s.screen = "run";
        set({ ...s });
      },
      goDarkTonight: () => {
        const s = snapshot(get());
        const show = todaysShows(s)[0];
        if (!show) return;
        goDark(s, show, rngFor(s));
        s.dayPhase = "am";
        s.screen = "office";
        set({ ...s });
      },
      goEvening: () => {
        const s = snapshot(get());
        if (!todaysShows(s).length) return;
        s.dayPhase = "pm";
        s.screen = "office";
        set({ dayPhase: "pm", screen: "office" });
      },
      nextSegment: () => {
        const report = get().showReport;
        if (!report) return;
        const next = Math.min(get().runCursor + 1, report.segments.length);
        set({ runCursor: next });
      },
      prevSegment: () => {
        const cursor = get().runCursor;
        if (cursor <= 0) {
          set({ screen: "office" });
          return;
        }
        set({ runCursor: cursor - 1 });
      },
      finishShow: () => {
        const report = get().showReport;
        if (!report) return;
        set({ runCursor: report.segments.length });
      },
      morningPapers: () => {
        const s = snapshot(get());
        if (todaysShows(s).length) return;
        advanceDay(s, rngFor(s));
        s.dayPhase = "am";
        s.runCursor = 0;
        s.screen = "office";
        set({ ...s });
      },
      dismissShowReport: () => set({ screen: "office", dayPhase: "am" }),
      nextDay: () => {
        const s = snapshot(get());
        if (todaysShows(s).length) return;
        advanceDay(s, rngFor(s));
        s.dayPhase = "am";
        s.runCursor = 0;
        s.screen = s.fired ? "office" : "office";
        set({ ...s });
      },
      skipToNext: () => {
        const s = snapshot(get());
        const rng = rngFor(s);
        s.halt = null;
        let guard = 0;
        while (todaysShows(s).length === 0 && !s.fired && guard < 48) {
          advanceDay(s, rng);
          guard += 1;
          if (s.halt) break;
        }
        s.dayPhase = "am";
        s.runCursor = 0;
        s.screen = "office";
        if (!s.halt) {
          const next = todaysShows(s)[0];
          if (next) s.editingShowId = next.id;
        }
        set({ ...s });
      },
      acceptDeal: (id) => {
        const s = snapshot(get());
        const deal = s.deals[id];
        if (!deal || deal.promotionId !== s.companyId) return;
        if (deal.status !== "offer") return;
        const rng = rngFor(s);
        wireDeal(s, deal, rng);
        s.news.unshift({
          id: `news-${s.news.length}-${s.day}`,
          week: s.week,
          year: s.year,
          headline: `${s.broadcasters[deal.broadcasterId]?.name ?? "A network"} picks up ${s.promotions[s.companyId]?.shortName}`,
          body: deal.notes || "Rights deal signed.",
          kind: "tv",
          source: "Broadcast",
          desk: "broadcast",
        });
        s.screen = "broadcast";
        set({ ...s });
      },
      rejectDeal: (id) => {
        const s = snapshot(get());
        const deal = s.deals[id];
        if (!deal || deal.promotionId !== s.companyId) return;
        deal.status = "rejected";
        set({ deals: s.deals });
      },
      addShow: (kind) => {
        const s = snapshot(get());
        const show = scheduleShow(s, kind, rngFor(s));
        if (!show) return;
        s.editingShowId = show.id;
        s.screen = "calendar";
        set({ ...s });
      },
      hire: (id) => {
        const s = snapshot(get());
        if (!hireWorker(s, id)) return;
        set({
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          money: s.money,
          showBudget: s.showBudget,
          bonds: s.bonds,
          talkWindows: s.talkWindows,
          news: s.news,
          tagTeams: s.tagTeams,
          stables: s.stables,
        });
      },
      release: (id) => {
        const s = snapshot(get());
        if (!releaseWorker(s, id)) return;
        set({ wrestlers: s.wrestlers, promotions: s.promotions, money: s.money, showBudget: s.showBudget, raids: s.raids, bonds: s.bonds, tagTeams: s.tagTeams, stables: s.stables, news: s.news });
      },
      openTalks: (id) => {
        const s = snapshot(get());
        const w = s.wrestlers[id];
        const promo = s.promotions[s.companyId];
        if (!w || !promo) return;
        const ours = promo.rosterIds.includes(w.id);
        if (!ours && !canOffer(w, promo)) return;
        const kind = defaultKindFor(promo, w.popularity);
        s.negotiation = suggestedOffer(w, promo, kind);
        set({ negotiation: s.negotiation });
      },
      setTalks: (patch) => {
        const offer = get().negotiation;
        if (!offer) return;
        set({ negotiation: { ...offer, ...patch } });
      },
      togglePerk: (perk) => {
        const offer = get().negotiation;
        if (!offer) return;
        const has = offer.perks.includes(perk);
        set({
          negotiation: {
            ...offer,
            perks: has ? offer.perks.filter((p) => p !== perk) : [...offer.perks, perk],
          },
        });
      },
      setTalksKind: (kind) => {
        const s = snapshot(get());
        const offer = s.negotiation;
        const w = offer ? s.wrestlers[offer.wrestlerId] : null;
        const promo = s.promotions[s.companyId];
        if (!offer || !w || !promo) return;
        s.negotiation = suggestedOffer(w, promo, clampKindForPromo(kind, promo, w.popularity));
        set({ negotiation: s.negotiation });
      },
      meetDemand: () => {
        const s = snapshot(get());
        if (!s.negotiation) return;
        set({ negotiation: demandTerms(s, s.negotiation) });
      },
      signTalks: () => {
        const s = snapshot(get());
        const offer = s.negotiation;
        if (!offer || !offerMeetsAsk(offer, negotiateRoom(playerSkills(s).negotiation))) return;
        const w = s.wrestlers[offer.wrestlerId];
        const prevHome = w?.contract.promotionId;
        if (!applyOffer(s, offer, s.week)) return;
        const signed = s.wrestlers[offer.wrestlerId]!;
        closeTalksFor(s, signed.id);
        pruneUnits(s, rngFor(s));
        const copy = businessSigningCopy(
          signed.ringName,
          offer.kind,
          offer.appearanceFee,
          offer.monthlySalary,
          offer.merchCut,
          isSalaryKind(offer.kind),
        );
        s.news.unshift({
          id: `news-${s.news.length}-${s.day}`,
          week: s.week,
          year: s.year,
          headline: copy.headline,
          body: copy.body,
          kind: "signing",
          source: "Talent Relations",
          desk: "business",
        });
        if (prevHome && prevHome !== s.companyId) {
          const lost = s.promotions[prevHome];
          s.news.unshift({
            id: `news-${s.news.length}-${s.day}-jump`,
            week: s.week,
            year: s.year,
            headline: `${signed.ringName} jumps to ${s.promotions[s.companyId]?.shortName ?? "the office"}`,
            body: `${signed.ringName} signed with ${s.promotions[s.companyId]?.name ?? "this office"} during an open window. ${lost?.name ?? "The old company"} has not commented.`,
            kind: "rumor",
            source: "The Circuit",
            desk: "rumor",
          });
        }
        s.negotiation = null;
        if (s.halt?.wrestlerId === signed.id) s.halt = null;
        set({
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          money: s.money,
          showBudget: s.showBudget,
          news: s.news,
          negotiation: null,
          raids: s.raids,
          bonds: s.bonds,
          talkWindows: s.talkWindows,
          halt: s.halt,
          memos: s.memos,
          tagTeams: s.tagTeams,
          stables: s.stables,
        });
      },
      cancelTalks: () => set({ negotiation: null }),
      issueRewrite: (id, draft) => {
        const s = snapshot(get());
        if (!applyRewrite(s, id, draft, rngFor(s))) return;
        set({
          wrestlers: s.wrestlers,
          news: s.news,
          memos: s.memos,
        });
      },
      acceptPitch: (id) => {
        const s = snapshot(get());
        if (!takePitch(s, id, rngFor(s))) return;
        set({
          wrestlers: s.wrestlers,
          pitches: s.pitches,
          news: s.news,
          memos: s.memos,
          feuds: s.feuds,
        });
      },
      passPitch: (id) => {
        const s = snapshot(get());
        if (!closePitch(s, id, rngFor(s))) return;
        set({
          wrestlers: s.wrestlers,
          pitches: s.pitches,
          news: s.news,
        });
      },
      startFeud: (draft) => {
        const s = snapshot(get());
        const feud = openFeud(s, draft, "booked", rngFor(s));
        if (!feud) return;
        s.news.unshift({
          id: `news-${s.news.length}-${s.day}-feud`,
          week: s.week,
          year: s.year,
          headline: `${feud.name} is on the board`,
          body: feud.blurb,
          kind: "business",
          source: "Creative",
          desk: "business",
        });
        set({ feuds: s.feuds, news: s.news });
      },
      endFeud: (id) => {
        const s = snapshot(get());
        if (!closeFeud(s, id, "The office took it off the board.", rngFor(s))) return;
        set({ feuds: s.feuds, news: s.news, wrestlers: s.wrestlers, staff: s.staff });
      },
      walkTo: (spot) => set({ spot }),
      setPose: (pose) => set(pose),
      noteTalk: (id) => {
        const s = snapshot(get());
        bumpRelation(s, id, 1);
        set({ relations: s.relations });
      },
      markIntro: () => set({ introSeen: true }),
      train: (id) => {
        const s = snapshot(get());
        applyTraining(s, id);
        set({ ...s, screen: "life" });
      },
      rest: () => {
        const s = snapshot(get());
        applyRest(s);
        set({ ...s, screen: "life" });
      },
      hang: () => {
        const s = snapshot(get());
        applyHang(s);
        set({ ...s, screen: "life" });
      },
      acceptOffer: (id) => {
        const s = snapshot(get());
        const offer = s.offers.find((o) => o.id === id);
        const player = s.wrestlers[s.playerId];
        const opp = offer ? s.wrestlers[offer.opponentId] : undefined;
        if (!offer || !player || !opp) return;
        const rng = mulberry32((s.seed + s.week * 1337 + id.length) >>> 0);
        s.match = startMatch({
          player,
          opponent: opp,
          promotionId: offer.promotionId,
          showName: offer.showName,
          stipulation: offer.stipulation,
          titleId: offer.titleId,
          payday: offer.payday,
          rng,
        });
        s.offers = [];
        s.screen = "match";
        set({ ...s });
      },
      playMove: (move) => {
        const s = snapshot(get());
        if (!s.match || s.match.call || s.match.over || s.match.turn !== "player" || s.match.waiting) return;
        const rng = mulberry32((s.seed + s.week * 17 + s.match.log.length * 91) >>> 0);
        s.match = applyMove(s.match, s.wrestlers, "player", move, rng);
        s.match.waiting = !s.match.over && s.match.turn === "opponent";
        set({ match: s.match });
      },
      resolveAiTurn: () => {
        const s = snapshot(get());
        if (!s.match || s.match.call || s.match.over || s.match.turn !== "opponent") return;
        const rng = mulberry32((s.seed + s.week * 19 + s.match.log.length * 73) >>> 0);
        const move = pickAiMove(s.match, s.wrestlers, rng);
        s.match = applyMove(s.match, s.wrestlers, "opponent", move, rng);
        s.match.waiting = false;
        set({ match: s.match });
      },
      clearAnim: () => {
        const match = get().match;
        if (!match) return;
        if (match.anim.kind === "idle" && match.anim.impact === 0) return;
        set({
          match: { ...match, anim: { kind: "idle", actor: match.anim.actor, impact: 0 } },
        });
      },
      finishMatch: () => {
        const s = snapshot(get());
        if (s.mode === "superstar") {
          if (s.match?.promo) finishStarPromo(s);
          else finishStarMatch(s);
          set({ ...s, screen: "star" });
          return;
        }
        applyMatchResult(s);
        set({ ...s, screen: "life" });
      },
      dismissReport: () => set({ report: null }),
      signDeal: () => {
        const s = snapshot(get());
        signPending(s);
        settleSpot(s);
        const spawn = spawnForSave(s);
        set({ ...s, ...spawn, screen: "life" });
      },
      passDeal: () => {
        const s = snapshot(get());
        declinePending(s);
        set({ ...s });
      },
      tryGraduate: () => {
        const s = snapshot(get());
        if (s.schoolProgress < 100 || s.schoolGraduated) return;
        graduate(s);
        set({ ...spawnForSave(s) });
      },
      resetCareer: () => {
        const theme = get().theme === "day" ? "day" : "night";
        set({ ...emptySave(), theme, hydrated: true, screen: "title", hqView: "menus" });
      },
      toggleTheme: () => {
        set({ theme: get().theme === "day" ? "night" : "day" });
      },
      saveToSlot: (index, pile) => {
        writeSlot(pile, index, snapshot(get()));
      },
      loadFromSlot: (index, pile) => {
        const raw = readSlotSave(pile, index);
        if (!raw) return false;
        const next = reviveSave(raw);
        const theme = next.theme === "day" ? "day" : "night";
        set({ ...next, theme, hydrated: true, screen: next.mode === "superstar" ? (next.playerId ? "star" : "title") : next.playerId ? "office" : "title", hqView: "menus" });
        return true;
      },
      readMail: (id) => {
        const s = snapshot(get());
        markMailRead(s, id);
        set({ memos: s.memos });
      },
      deleteMail: (id) => {
        const s = snapshot(get());
        dropMail(s, id);
        set({ memos: s.memos });
      },
      setFarmGoal: (farmId, kind, opts) => {
        const s = snapshot(get());
        if (!writeFarmGoal(s, farmId, kind, rngFor(s), opts)) return;
        set({ goals: s.goals, memos: s.memos });
      },
      callUp: (id) => {
        const s = snapshot(get());
        if (!callUpWorker(s, id, rngFor(s))) return;
        set({
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          news: s.news,
          goals: s.goals,
        });
      },
      buyCompany: (id) => {
        const s = snapshot(get());
        if (!takeCompany(s, id, rngFor(s))) return;
        set({
          promotions: s.promotions,
          money: s.money,
          news: s.news,
          memos: s.memos,
          promoRelations: s.promoRelations,
        });
      },
      proposeJoint: (id) => {
        const s = snapshot(get());
        const rng = rngFor(s);
        const show = openJoint(s, id, rng);
        if (!show) return;
        fillGuestHalf(s, show, rng);
        s.editingShowId = show.id;
        s.screen = "calendar";
        set({ ...s });
      },
      resolveTalk: (id, stance) => {
        const s = snapshot(get());
        if (!settleTalk(s, id, stance)) return;
        set({ shows: s.shows, jointTalks: s.jointTalks });
      },
      offerCeleb: (id, kind) => {
        const s = snapshot(get());
        if (!offerCelebDeal(s, id, kind)) return;
        s.news.unshift({
          id: `news-${s.news.length}-${s.day}-celeb`,
          week: s.week,
          year: s.year,
          headline: `${s.wrestlers[id]?.ringName} ${kind === "committed" ? "signs full-time" : "booked as a celebrity"}`,
          body:
            kind === "committed"
              ? `${s.wrestlers[id]?.ringName} committed. They work the road. Popularity can move.`
              : `${s.wrestlers[id]?.ringName} is in. Work around their calendar. The gate hears the name.`,
          kind: "signing",
          source: "Talent Relations",
          desk: "business",
        });
        set({
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          money: s.money,
          showBudget: s.showBudget,
          news: s.news,
        });
      },
      dropCeleb: (id) => {
        const s = snapshot(get());
        if (!dropCelebDeal(s, id)) return;
        set({ wrestlers: s.wrestlers, promotions: s.promotions });
      },
      setIntergender: (on) => {
        if (get().role !== "owner") return;
        const s = snapshot(get());
        const promo = s.promotions[s.companyId];
        if (!promo) return;
        promo.intergender = on;
        if (!on) dropIllegalMixed(s);
        set({ promotions: s.promotions, deskPitches: s.deskPitches, pitches: s.pitches });
      },
      takeDeskPitch: (id) => {
        const s = snapshot(get());
        if (!takeDesk(s, id, rngFor(s))) return;
        set({
          deskPitches: s.deskPitches,
          feuds: s.feuds,
          news: s.news,
          memos: s.memos,
          staff: s.staff,
        });
      },
      passDeskPitch: (id) => {
        const s = snapshot(get());
        if (!closeDeskPitch(s, id)) return;
        set({ deskPitches: s.deskPitches, staff: s.staff });
      },
      assignFeudDesk: (id, patch) => {
        const s = snapshot(get());
        if (!setFeudDesk(s, id, patch)) return;
        set({ feuds: s.feuds });
      },
      setCoBooker: (on) => {
        const s = snapshot(get());
        writeCoBooker(s, on);
        set({ promotions: s.promotions });
      },
      applyDirection: (segId) => {
        const s = snapshot(get());
        const show = editingShow(s);
        const seg = show?.segments.find((x) => x.id === segId);
        if (!show || !seg || show.ran) return;
        const feud = feudForSegment(s.feuds, s.companyId, seg.workerIds);
        if (!feud?.direction) return;
        applyDirectionToSegment(seg, feud, s);
        nameSegment(seg, s);
        set({ shows: s.shows });
      },
      renamePle: (month, name) => {
        const s = snapshot(get());
        if (!writePleName(s, month, name)) return;
        set({ pleSlots: s.pleSlots, shows: s.shows });
      },
      setFinale: (month) => {
        const s = snapshot(get());
        if (!writeFinale(s, month)) return;
        set({ pleSlots: s.pleSlots, shows: s.shows });
      },
      presentAwards: (picks) => {
        const s = snapshot(get());
        if (!giveAwards(s, s.companyId, rngFor(s), picks)) return;
        set({
          awards: s.awards,
          news: s.news,
          wrestlers: s.wrestlers,
        });
      },
      clearHalt: () => set({ halt: null }),
      formTeam: (draft) => {
        const s = snapshot(get());
        const team = openTeam(s, draft, rngFor(s));
        if (!team) return;
        s.news.unshift({
          id: `news-${s.news.length}-${s.day}-tag`,
          week: s.week,
          year: s.year,
          headline: `${team.name} are a team`,
          body: `${s.wrestlers[team.a]?.ringName} and ${s.wrestlers[team.b]?.ringName}. ${team.kind === "permanent" ? "Permanent unit." : team.kind === "unit" ? "A unit." : "Individuals who team."} Finisher: ${team.finisher}.`,
          kind: "business",
          source: "Creative",
          desk: "business",
        });
        set({ tagTeams: s.tagTeams, wrestlers: s.wrestlers, news: s.news });
      },
      patchTeam: (id, patch) => {
        const s = snapshot(get());
        if (!writeTeam(s, id, patch)) return;
        set({ tagTeams: s.tagTeams });
      },
      splitTeam: (id) => {
        const s = snapshot(get());
        if (!closeTeam(s, id, rngFor(s))) return;
        set({ tagTeams: s.tagTeams, wrestlers: s.wrestlers, news: s.news });
      },
      formStable: (draft) => {
        const s = snapshot(get());
        const g = openStable(s, draft, rngFor(s));
        if (!g) return;
        s.news.unshift({
          id: `news-${s.news.length}-${s.day}-stb`,
          week: s.week,
          year: s.year,
          headline: `${g.name} is a group now`,
          body: `${g.equal ? "Everyone equal." : "Leader-led."} ${g.members.length} names.`,
          kind: "business",
          source: "Creative",
          desk: "business",
        });
        set({ stables: s.stables, news: s.news });
      },
      patchStable: (id, patch) => {
        const s = snapshot(get());
        if (!writeStable(s, id, patch)) return;
        set({ stables: s.stables });
      },
      dropStable: (id) => {
        const s = snapshot(get());
        if (!closeStable(s, id, rngFor(s))) return;
        set({ stables: s.stables, news: s.news });
      },
      setManager: (wrestlerId, staffId) => {
        const s = snapshot(get());
        if (!writeManager(s, wrestlerId, staffId)) return;
        set({ wrestlers: s.wrestlers });
      },
      authorizeSurgery: (wrestlerId) => {
        const s = snapshot(get());
        if (!cutOn(s, wrestlerId, rngFor(s))) return;
        set({
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          money: s.money,
          showBudget: s.showBudget,
          news: s.news,
          halt: s.halt,
        });
      },
      setTitleTravel: (titleId, travel) => {
        const s = snapshot(get());
        if (!writeTitleTravel(s, titleId, travel)) return;
        set({ titles: s.titles });
      },
      inviteTitle: (titleId, showId) => {
        const s = snapshot(get());
        if (!inviteTitleToShow(s, titleId, showId, rngFor(s))) return;
        set({
          titles: s.titles,
          titleInvites: s.titleInvites,
          memos: s.memos,
          news: s.news,
        });
      },
      foundGym: (draft) => {
        const s = snapshot(get());
        if (!openGym(s, rngFor(s), draft)) return;
        set({
          gyms: s.gyms,
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          money: s.money,
          news: s.news,
          memos: s.memos,
          nextProspect: s.nextProspect,
        });
      },
      partnerGym: (gymId, kind) => {
        const s = snapshot(get());
        if (!signPipe(s, rngFor(s), gymId, kind)) return;
        set({
          pipelines: s.pipelines,
          promotions: s.promotions,
          money: s.money,
          news: s.news,
          memos: s.memos,
        });
      },
      dropPipeline: (id) => {
        const s = snapshot(get());
        if (!closePipe(s, rngFor(s), id)) return;
        set({
          pipelines: s.pipelines,
          memos: s.memos,
        });
      },
      foundNetwork: (draft) => {
        const s = snapshot(get());
        if (!openNetwork(s, rngFor(s), draft)) return;
        set({
          broadcasters: s.broadcasters,
          deals: s.deals,
          tvShows: s.tvShows,
          promotions: s.promotions,
          money: s.money,
          news: s.news,
          memos: s.memos,
        });
      },
      approveMedia: (id) => {
        const s = snapshot(get());
        if (!takeMedia(s, rngFor(s), id)) return;
        set({
          studios: s.studios,
          mediaProjects: s.mediaProjects,
          mediaCredits: s.mediaCredits,
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          money: s.money,
          news: s.news,
          memos: s.memos,
          ownerHappiness: s.ownerHappiness,
        });
      },
      declineMedia: (id) => {
        const s = snapshot(get());
        if (!passMedia(s, rngFor(s), id)) return;
        set({
          mediaCredits: s.mediaCredits,
          wrestlers: s.wrestlers,
          news: s.news,
          memos: s.memos,
        });
      },
      approveFight: (id) => {
        const s = snapshot(get());
        if (!takeFight(s, rngFor(s), id)) return;
        set({
          combatBouts: s.combatBouts,
          combatOrgs: s.combatOrgs,
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          money: s.money,
          news: s.news,
          memos: s.memos,
          ownerHappiness: s.ownerHappiness,
        });
      },
      declineFight: (id) => {
        const s = snapshot(get());
        if (!passFight(s, rngFor(s), id)) return;
        set({
          combatBouts: s.combatBouts,
          wrestlers: s.wrestlers,
          news: s.news,
          memos: s.memos,
        });
      },
      resolveHappening: (id, choice) => {
        const s = snapshot(get());
        if (!settleHappening(s, rngFor(s), id, choice)) return;
        set({
          deskEvents: s.deskEvents,
          wrestlers: s.wrestlers,
          promotions: s.promotions,
          money: s.money,
          showBudget: s.showBudget,
          news: s.news,
          memos: s.memos,
          ownerHappiness: s.ownerHappiness,
          combatBouts: s.combatBouts,
        });
      },
      startSuperstar: (draft) => {
        const theme = get().theme === "day" ? "day" : "night";
        const save = createSuperstarGame(draft);
        set({ ...save, theme, hydrated: true, rosterTab: "roster", teamsPane: "tags", hqView: "menus" });
      },
      starTrain: (id) => {
        const s = snapshot(get());
        drillStar(s, id);
        set({ ...s });
      },
      starPass: () => {
        const s = snapshot(get());
        starPassBooking(s);
        set({ ...s });
      },
      starWork: (work, line) => {
        const s = snapshot(get());
        workStarDate(s, work, line);
        set({ ...s });
      },
      starRewrite: (patch) => {
        const s = snapshot(get());
        rewriteStar(s, patch);
        set({ ...s });
      },
      starDeck: (deck) => {
        const s = snapshot(get());
        if (s.mode !== "superstar") return;
        const you = s.wrestlers[s.playerId];
        if (!you) return;
        writeRingDeck(you, deck);
        set({ wrestlers: s.wrestlers });
      },
      starOpenPack: (id) => {
        const s = snapshot(get());
        if (s.mode !== "superstar" || !s.star) return;
        openPack(s, id, Math.random);
        set({ wrestlers: s.wrestlers, star: s.star });
      },
      starAskCreative: () => {
        const s = snapshot(get());
        askCreative(s);
        set({ ...s });
      },
      starSign: (id) => {
        const s = snapshot(get());
        takeStarCall(s, id);
        set({ ...s });
      },
      starDecline: (id) => {
        const s = snapshot(get());
        starDeclineCall(s, id);
        set({ ...s });
      },
      starTakeFaction: () => {
        const s = snapshot(get());
        starTakeFaction(s);
        set({ ...s });
      },
      starPassFaction: () => {
        const s = snapshot(get());
        starPassFaction(s);
        set({ ...s });
      },
      starMorning: () => {
        const s = snapshot(get());
        advanceStarDay(s);
        set({ ...s });
      },
      starAct: (id) => {
        const s = snapshot(get());
        actStar(s, id);
        set({ ...s });
      },
      starPitch: (opponentId) => {
        const s = snapshot(get());
        starPitch(s, opponentId);
        set({ ...s });
      },
      starSkipMorning: () => {
        const s = snapshot(get());
        starSkipMorning(s);
        set({ ...s });
      },
      starCloseOpening: () => {
        const s = snapshot(get());
        starCloseOpening(s);
        set({ ...s });
      },
      starNight: () => {
        const s = snapshot(get());
        starNightStep(s);
        set({ ...s });
      },
      starTakeCard: (cardId) => {
        const s = snapshot(get());
        starTakeCard(s, cardId);
        set({ ...s });
      },
      starAcceptDate: () => {
        const s = snapshot(get());
        starAcceptDate(s);
        set({ ...s });
      },
      starRing: () => {
        const s = snapshot(get());
        starRing(s);
        set({ ...s });
      },
      starSit: () => {
        const s = snapshot(get());
        starSitOut(s);
        set({ ...s });
      },
      starTape: () => {
        const s = snapshot(get());
        starTape(s);
        set({ ...s });
      },
      starBeat: (id) => {
        const s = snapshot(get());
        starBeat(s, id);
        set({ ...s });
      },
      starLeak: (kind) => {
        const s = snapshot(get());
        starLeak(s, kind);
        set({ ...s });
      },
      starPromo: () => {
        const s = snapshot(get());
        starPromo(s);
        set({ ...s });
      },
      chooseStarPromo: (id) => {
        const s = snapshot(get());
        const live = s.match?.promo;
        if (!s.match || !live || s.match.over) return;
        const you = s.wrestlers[s.match.player.wrestlerId];
        const opp = live.opponentId ? s.wrestlers[live.opponentId] ?? null : null;
        if (!you) return;
        s.match.promo = chooseLivePromo(live, id, you, opp, s.star?.boys ?? 0);
        if (s.match.promo.over) {
          s.match.over = true;
          s.match.quality = Math.max(8, Math.min(99, Math.round(s.match.promo.crowd)));
          s.match.crowd = s.match.quality;
        }
        set({ match: s.match });
      },
      tickStarCall: () => {
        const s = snapshot(get());
        if (!s.match?.call || s.match.over) return;
        const rng = mulberry32((s.seed + s.match.call.revealed.length * 17 + s.match.call.cursor * 91) >>> 0);
        s.match = tickStarCall(s.match, s.wrestlers, rng);
        set({ match: s.match });
      },
      chooseStarCall: (id) => {
        const s = snapshot(get());
        if (!s.match?.call || s.match.over) return;
        const rng = mulberry32((s.seed + s.match.call.cursor * 13 + id.length * 7) >>> 0);
        s.match = chooseStarCall(s.match, id, s.wrestlers, rng);
        set({ match: s.match });
      },
      starAskDeal: (ask) => {
        const s = snapshot(get());
        starAskDeal(s, ask);
        set({ ...s });
      },
      starStory: (id) => {
        const s = snapshot(get());
        chooseStory(s, id);
        set({ ...s });
      },
    }),
    {
      name: "iron-circuit-v1",
      version: SAVE_VERSION,
      skipHydration: true,
      storage: createJSONStorage(() => {
        if (typeof window === "undefined") {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return localStorage;
      }),
      merge: (persisted, current) => {
        const next = { ...current, ...(persisted as Partial<GameStore>) };
        if (next.promotions && next.wrestlers && Object.keys(next.wrestlers).length) {
          ensureCircuitHistory(next as GameSave);
          ensureLegacy(next as GameSave);
        }
        if (next.promotions) ensureProduct(next as GameSave);
        return next;
      },
      migrate: (persisted, version) => {
        if (version < 7) return emptySave();
        const raw = persisted as Partial<GameSave> & { screen?: string };
        const keep: Screen[] = [
          "title",
          "fork",
          "setup",
          "office",
          "calendar",
          "book",
          "run",
          "roster",
          "broadcast",
          "ledger",
          "circuit",
          "mail",
          "star",
          "star-create",
        ];
        const mode = raw.mode === "superstar" ? "superstar" : "booker";
        let screen: Screen = keep.includes(raw.screen as Screen)
          ? (raw.screen as Screen)
          : mode === "superstar"
            ? "star"
            : "office";
        if (!raw.playerId) screen = "title";
        if (mode === "superstar" && screen !== "title" && screen !== "fork" && screen !== "star" && screen !== "star-create") {
          screen = "star";
        }
        const next = {
          ...emptySave(),
          ...raw,
          screen,
          mode,
          version: SAVE_VERSION,
          theme: raw.theme === "day" ? "day" : "night",
        };
        if (next.wrestlers) assignMissingPortraits(next.wrestlers);
        if (next.mode === "superstar" && next.playerId && next.wrestlers?.[next.playerId]) {
          writeRingDeck(next.wrestlers[next.playerId], next.wrestlers[next.playerId].ringDeck ?? { basic: [], signatures: [], finisher: "" });
        }
        if (next.wrestlers) {
          for (const w of Object.values(next.wrestlers)) {
            if (w.catchphrase === undefined) w.catchphrase = phraseFor(w.id);
          }
        }
        next.staff = mergeStaff(next.staff);
        if (!Array.isArray(next.pitches)) next.pitches = [];
        if (!Array.isArray(next.raids)) next.raids = [];
        hydrateMemos(next as GameSave);
        const hadFeuds = Array.isArray(raw.feuds);
        if (!Array.isArray(next.feuds)) next.feuds = [];
        if (!hadFeuds && next.companyId && next.wrestlers) {
          seedOpeningFeuds(next as GameSave, rngFor(next as GameSave));
        }
        if (!Array.isArray(next.deskPitches)) next.deskPitches = [];
        if (!next.promoRelations) next.promoRelations = {};
        if (!Array.isArray(next.jointTalks)) next.jointTalks = [];
        injectWorld(next as GameSave);
        injectCelebrities(next as GameSave);
        hydrateCircuit(next as GameSave);
        if (next.mode !== "superstar" && next.playerName && next.companyId && next.role) {
          applyPlayerToStaff(next.staff, {
            playerName: next.playerName,
            role: next.role === "booker" ? "booker" : "owner",
            companyId: next.companyId,
          });
        }
        hydrateDesk(next as GameSave);
        const kjSeed = seedCelebrities().find((w) => w.id === "celeb-kj");
        const kjLive = next.wrestlers?.["celeb-kj"];
        if (kjLive && kjSeed) {
          kjLive.stats = { ...kjSeed.stats };
          kjLive.experience = kjSeed.experience;
        }
        if (next.wrestlers) applyIdentityPass(next.wrestlers, (next.seed ?? 1) >>> 0);
        if (!next.pleSlots) next.pleSlots = {};
        next.pleSlots = seedPleSlots(next.promotions ?? {}, next.pleSlots);
        applyPleNames(next as GameSave);
        hydrateYearBook(next as GameSave);
        if (!Array.isArray(next.awards)) next.awards = [];
        if (next.wrestlers) hydrateBiographies(next as GameSave);
        dropIllegalMixed(next as GameSave);
        if (!(next.awards ?? []).length && next.companyId) {
          seedOpeningAwards(next as GameSave, rngFor(next as GameSave));
        }
        if (!Array.isArray(next.bonds)) next.bonds = [];
        if (!next.bonds.length && next.wrestlers) seedBonds(next as GameSave, rngFor(next as GameSave));
        if (!Array.isArray(next.lifeLog)) next.lifeLog = [];
        if (!next.lifeLog.length && next.wrestlers) seedLifeBackfill(next as GameSave, rngFor(next as GameSave));
        if (!Array.isArray(next.talkWindows)) next.talkWindows = [];
        next.halt = next.halt ?? null;
        if (next.wrestlers) openTalkWindows(next as GameSave, rngFor(next as GameSave));
        hydrateTeams(next as GameSave, rngFor(next as GameSave));
        hydrateInjuries(next as GameSave, rngFor(next as GameSave));
        hydrateMatchSpots(next as GameSave);
        hydratePeaks(next as GameSave);
        hydrateTitleTravel(next as GameSave);
        hydrateAngleAims(next as GameSave);
        if (!next.gyms) next.gyms = {};
        if (!Array.isArray(next.pipelines)) next.pipelines = [];
        if (!next.nextProspect) next.nextProspect = 1;
        if (!next.studios) next.studios = {};
        if (!next.mediaProjects) next.mediaProjects = {};
        if (!Array.isArray(next.mediaCredits)) next.mediaCredits = [];
        if (!Array.isArray(next.titleInvites)) next.titleInvites = [];
        if (!next.combatOrgs) next.combatOrgs = {};
        if (!Array.isArray(next.combatBouts)) next.combatBouts = [];
        if (!Array.isArray(next.deskEvents)) next.deskEvents = [];
        hydrateCombat(next as GameSave, rngFor(next as GameSave));
        hydrateHappenings(next as GameSave, rngFor(next as GameSave));
        if (next.promotions && next.wrestlers && Object.keys(next.wrestlers).length) {
          ensureCircuitHistory(next as GameSave);
          ensureLegacy(next as GameSave);
        }
        if (next.promotions) ensureProduct(next as GameSave);
        if (Array.isArray(next.shows)) {
          for (const sh of next.shows) {
            for (const seg of sh.segments ?? []) {
              if (seg.kind !== "match") continue;
              if (!seg.matchAim) seg.matchAim = "regular";
              if (!seg.agentPlan) seg.agentPlan = [];
            }
          }
        }
        return next;
      },
      partialize: (state) => snapshot(state),
    },
  ),
);

function snapshot(state: GameStore): GameSave {
  const copy = { ...state } as Record<string, unknown>;
  for (const key of ACTIONS) delete copy[key];
  return structuredClone(copy) as unknown as GameSave;
}
