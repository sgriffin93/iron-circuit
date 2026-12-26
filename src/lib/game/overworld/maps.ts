import type { GameSave, LookId, MapId, SpotId } from "@/lib/game/types";
import { walkSheetUrl } from "@/lib/game/data";

export interface Rect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PropDef {
  id: string;
  image: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sortY?: number;
}

export interface InteractDef {
  id: string;
  x: number;
  y: number;
  r: number;
  label: string;
  action: string;
  sub?: string;
}

export interface DoorDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  to: MapId;
  spawnX: number;
  spawnY: number;
  facing: number;
  require?: "indie" | "contracted" | "graduated";
  label: string;
}

export interface NpcAnchor {
  id: string;
  x: number;
  y: number;
  facing: number;
  patrolX?: number;
  patrolY?: number;
  period?: number;
}

export interface RoomZone {
  spot: SpotId;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
}

export interface MapDef {
  id: MapId;
  name: string;
  width: number;
  height: number;
  base: string;
  spawn: { x: number; y: number; facing: number };
  walkable: Rect[];
  blockers: Rect[];
  props: PropDef[];
  interact: InteractDef[];
  doors: DoorDef[];
  npcs: NpcAnchor[];
  rooms: RoomZone[];
}

const P = "/sprites/props";

export const MAPS: Record<MapId, MapDef> = {
  academy: {
    id: "academy",
    name: "Iron Valley Academy",
    width: 1792,
    height: 1008,
    base: "/maps/academy-base.png",
    spawn: { x: 920, y: 780, facing: Math.PI },
    walkable: [
      { id: "office", x: 70, y: 48, w: 430, h: 330 },
      { id: "iron", x: 70, y: 410, w: 430, h: 520 },
      { id: "gym", x: 500, y: 70, w: 820, h: 860 },
      { id: "locker", x: 1340, y: 70, w: 380, h: 860 },
      { id: "door-office", x: 430, y: 170, w: 130, h: 90 },
      { id: "door-iron", x: 430, y: 610, w: 130, h: 100 },
      { id: "door-locker", x: 1260, y: 390, w: 140, h: 110 },
    ],
    blockers: [
      { id: "ring-base", x: 790, y: 430, w: 260, h: 150 },
      { id: "weights-base", x: 150, y: 620, w: 110, h: 70 },
      { id: "desk-base", x: 175, y: 95, w: 120, h: 70 },
      { id: "lockers-base", x: 1480, y: 210, w: 150, h: 60 },
      { id: "bag-base", x: 220, y: 780, w: 50, h: 36 },
    ],
    props: [
      { id: "ring", image: `${P}/ring.png`, x: 920, y: 560, w: 340, h: 300 },
      { id: "weights", image: `${P}/weights.png`, x: 210, y: 690, w: 150, h: 150 },
      { id: "desk", image: `${P}/desk.png`, x: 235, y: 165, w: 130, h: 130 },
      { id: "lockers", image: `${P}/lockers.png`, x: 1555, y: 270, w: 180, h: 140 },
      { id: "bagstand", image: `${P}/bagstand.png`, x: 245, y: 830, w: 90, h: 130 },
      { id: "water", image: `${P}/water.png`, x: 1280, y: 220, w: 46, h: 78 },
      { id: "boombox", image: `${P}/boombox.png`, x: 600, y: 200, w: 56, h: 40 },
      { id: "duffel", image: `${P}/duffel.png`, x: 1420, y: 760, w: 64, h: 52 },
      { id: "medball", image: `${P}/medball.png`, x: 360, y: 520, w: 40, h: 40 },
    ],
    interact: [
      {
        id: "mat",
        x: 920,
        y: 640,
        r: 70,
        label: "Get on the mat",
        action: "train:technical",
        sub: "Chain wrestling until your hips tell the truth.",
      },
      {
        id: "corner",
        x: 780,
        y: 430,
        r: 50,
        label: "Climb the corner",
        action: "train:aerial",
        sub: "The mat does not forgive a late rotation.",
      },
      {
        id: "iron",
        x: 210,
        y: 690,
        r: 70,
        label: "Load the bar",
        action: "train:power",
        sub: "Squats, rows, slams. The plates rattle.",
      },
      {
        id: "bag",
        x: 245,
        y: 820,
        r: 50,
        label: "Work the bag",
        action: "train:roadwork",
        sub: "Shoulders, lungs, and a leaking bag.",
      },
      {
        id: "lockers",
        x: 1555,
        y: 280,
        r: 70,
        label: "The mirror",
        action: "train:promo",
        sub: "A cheap fluorescent and the truth.",
      },
      {
        id: "ice",
        x: 1420,
        y: 760,
        r: 50,
        label: "Ice and leftovers",
        action: "rest",
        sub: "The week will still cost you.",
      },
      {
        id: "boombox",
        x: 600,
        y: 200,
        r: 46,
        label: "Listen to the room",
        action: "talk:dirt",
        sub: "Gossip travels faster than a tope.",
      },
      {
        id: "desk",
        x: 235,
        y: 165,
        r: 70,
        label: "Doc's desk",
        action: "talk:doc-crowe",
        sub: "The chair creaks.",
      },
      {
        id: "ring-book",
        x: 920,
        y: 520,
        r: 80,
        label: "Step through the ropes",
        action: "ring",
        sub: "Open mat. If someone wants you, they'll be here.",
      },
    ],
    doors: [],
    npcs: [
      { id: "doc-crowe", x: 310, y: 240, facing: Math.PI },
      { id: "riley-dunn", x: 1080, y: 700, facing: Math.PI * 0.5, patrolX: 86, patrolY: 18, period: 5.2 },
      { id: "mara-vale", x: 740, y: 360, facing: Math.PI, patrolX: 64, patrolY: 36, period: 7.1 },
      { id: "jonah-pike", x: 330, y: 720, facing: -Math.PI * 0.5, patrolX: 36, patrolY: 22, period: 8.4 },
      { id: "chris-lane", x: 1500, y: 520, facing: Math.PI * 0.5, patrolX: 18, patrolY: 88, period: 9.2 },
    ],
    rooms: [
      { spot: "gym-office", x: 70, y: 48, w: 430, h: 360, title: "Doc's office" },
      { spot: "gym-iron", x: 70, y: 410, w: 430, h: 520, title: "The iron room" },
      { spot: "gym-locker", x: 1340, y: 70, w: 380, h: 860, title: "The locker room" },
      { spot: "gym-floor", x: 500, y: 70, w: 820, h: 860, title: "The gym floor" },
    ],
  },
  venue: {
    id: "venue",
    name: "The hall",
    width: 1792,
    height: 1008,
    base: "/maps/venue-base.png",
    spawn: { x: 900, y: 820, facing: Math.PI },
    walkable: [
      { id: "hall", x: 70, y: 230, w: 1650, h: 680 },
      { id: "backstage", x: 1280, y: 40, w: 450, h: 250 },
      { id: "door-back", x: 1480, y: 200, w: 90, h: 80 },
      { id: "aisle", x: 820, y: 880, w: 160, h: 80 },
    ],
    blockers: [
      { id: "ring-base", x: 790, y: 430, w: 260, h: 150 },
      { id: "chairs-l", x: 180, y: 500, w: 90, h: 70 },
      { id: "chairs-r", x: 1500, y: 500, w: 90, h: 70 },
      { id: "curtain-base", x: 820, y: 250, w: 160, h: 30 },
    ],
    props: [
      { id: "ring", image: `${P}/ring.png`, x: 920, y: 560, w: 340, h: 300 },
      { id: "chairs-l", image: `${P}/chairs.png`, x: 230, y: 560, w: 90, h: 130 },
      { id: "chairs-r", image: `${P}/chairs.png`, x: 1550, y: 560, w: 90, h: 130 },
      { id: "curtain", image: `${P}/curtain.png`, x: 900, y: 280, w: 120, h: 140 },
      { id: "cooler", image: `${P}/cooler.png`, x: 1380, y: 160, w: 70, h: 56 },
    ],
    interact: [
      {
        id: "ring",
        x: 920,
        y: 620,
        r: 80,
        label: "Through the curtain",
        action: "ring",
        sub: "The building is a throat.",
      },
      {
        id: "chairs",
        x: 230,
        y: 540,
        r: 60,
        label: "Sit with the others",
        action: "hang",
        sub: "Be a person for a night.",
      },
      {
        id: "dirt",
        x: 1380,
        y: 160,
        r: 50,
        label: "The dirt on ice",
        action: "talk:dirt",
        sub: "Somebody else's main event.",
      },
    ],
    doors: [
      {
        id: "to-motel",
        x: 820,
        y: 900,
        w: 160,
        h: 70,
        to: "motel",
        spawnX: 800,
        spawnY: 980,
        facing: Math.PI,
        label: "Out to the lot",
      },
    ],
    npcs: [
      { id: "offer-0", x: 1040, y: 680, facing: Math.PI * 0.5 },
      { id: "booker", x: 1500, y: 140, facing: Math.PI },
    ],
    rooms: [
      { spot: "venue-curtain", x: 700, y: 300, w: 440, h: 360, title: "The curtain" },
      { spot: "arena-back", x: 1280, y: 40, w: 450, h: 250, title: "Gorilla" },
      { spot: "venue-back", x: 70, y: 230, w: 1650, h: 680, title: "The hall" },
    ],
  },
  motel: {
    id: "motel",
    name: "A room off the interstate",
    width: 1600,
    height: 1200,
    base: "/maps/motel-base.png",
    spawn: { x: 800, y: 980, facing: Math.PI },
    walkable: [
      { id: "room", x: 90, y: 50, w: 1420, h: 1060 },
      { id: "door", x: 720, y: 1080, w: 160, h: 90 },
    ],
    blockers: [
      { id: "bed-base", x: 180, y: 280, w: 280, h: 220 },
      { id: "tv-base", x: 1180, y: 420, w: 90, h: 70 },
    ],
    props: [
      { id: "bed", image: `${P}/bed.png`, x: 320, y: 460, w: 340, h: 240 },
      { id: "tv", image: `${P}/tv.png`, x: 1230, y: 500, w: 90, h: 110 },
      { id: "duffel", image: `${P}/duffel.png`, x: 560, y: 620, w: 70, h: 56 },
    ],
    interact: [
      {
        id: "bed",
        x: 320,
        y: 500,
        r: 90,
        label: "Sleep in your gear",
        action: "rest",
        sub: "The ceiling knows your name now.",
      },
      {
        id: "tv",
        x: 1230,
        y: 500,
        r: 60,
        label: "The dirt on TV",
        action: "talk:dirt",
        sub: "Somebody else's main event.",
      },
      {
        id: "run",
        x: 800,
        y: 900,
        r: 50,
        label: "Run the parking lot",
        action: "train:roadwork",
        sub: "Headlights and a bad knee.",
      },
    ],
    doors: [
      {
        id: "to-venue",
        x: 720,
        y: 1100,
        w: 160,
        h: 80,
        to: "venue",
        spawnX: 900,
        spawnY: 860,
        facing: Math.PI,
        label: "Walk to the hall",
      },
    ],
    npcs: [{ id: "road", x: 700, y: 640, facing: -Math.PI * 0.5 }],
    rooms: [{ spot: "motel", x: 0, y: 0, w: 1600, h: 1200, title: "The room" }],
  },
};

export function mapForSave(s: Pick<GameSave, "phase" | "offers" | "spot">): MapId {
  if (s.phase === "school") return "academy";
  if (s.spot === "motel") return "motel";
  return "venue";
}

export function spawnForSave(s: Pick<GameSave, "phase" | "offers" | "spot">) {
  const id = mapForSave(s);
  const map = MAPS[id];
  let spawn = map.spawn;
  if (id === "academy") {
    if (s.spot === "gym-office") spawn = { x: 250, y: 280, facing: Math.PI };
    else if (s.spot === "gym-iron") spawn = { x: 260, y: 760, facing: Math.PI };
    else if (s.spot === "gym-locker") spawn = { x: 1500, y: 700, facing: Math.PI * 0.5 };
  }
  if (id === "venue" && (s.spot === "venue-curtain" || s.spot === "arena-back")) {
    spawn = { x: 920, y: 700, facing: Math.PI };
  }
  return { mapId: id, worldX: spawn.x, worldY: spawn.y, facing: spawn.facing };
}

export function roomAt(map: MapDef, x: number, y: number): RoomZone {
  const hit = map.rooms.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  return hit ?? map.rooms[map.rooms.length - 1]!;
}

export function walkSheetFor(lookId: LookId | "doc", wrestlerId?: string) {
  return walkSheetUrl(lookId, wrestlerId);
}

export function pointInRect(x: number, y: number, r: Rect | DoorDef | RoomZone) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function aabbHits(ax: number, ay: number, aw: number, ah: number, r: Rect) {
  return ax < r.x + r.w && ax + aw > r.x && ay < r.y + r.h && ay + ah > r.y;
}
