import type { GameSave, LookId, MapId, SpotId } from "@/lib/game/types";
import { createInput, type InputHandle } from "./input";
import {
  MAPS,
  aabbHits,
  pointInRect,
  roomAt,
  walkSheetFor,
  type DoorDef,
  type MapDef,
} from "./maps";

const VIEW_W = 720;
const VIEW_H = 405;
const SPEED = 205;
const BODY_W = 14;
const BODY_H = 10;
const SPRITE = 48;

export interface Prompt {
  label: string;
  sub?: string;
}

export interface LiveState {
  x: number;
  y: number;
  facing: number;
  speed: number;
  mapId: MapId;
  frame: number;
}

export type InteractHit =
  | { kind: "action"; action: string; label: string; sub?: string }
  | { kind: "npc"; id: string; label: string }
  | { kind: "door"; door: DoorDef };

interface Actor {
  id: string;
  x: number;
  y: number;
  facing: number;
  look: LookId | "doc";
  hue: number;
  name: string;
  urgent: boolean;
  sheet: string;
  isPlayer?: boolean;
  walking?: boolean;
  frame?: number;
}

interface EngineOpts {
  canvas: HTMLCanvasElement;
  getSave: () => GameSave;
  getPaused: () => boolean;
  onPrompt: (p: Prompt | null) => void;
  onInteract: (hit: InteractHit) => void;
  onRoom: (spot: SpotId, title: string) => void;
  onPose: (live: LiveState) => void;
}

function facingToRow(facing: number) {
  const a = Math.atan2(Math.sin(facing), Math.cos(facing));
  if (a >= -Math.PI * 0.25 && a < Math.PI * 0.25) return 3;
  if (a >= Math.PI * 0.25 && a < Math.PI * 0.75) return 1;
  if (a >= -Math.PI * 0.75 && a < -Math.PI * 0.25) return 2;
  return 0;
}

function loadImage(cache: Map<string, HTMLImageElement>, src: string) {
  let img = cache.get(src);
  if (img) return img;
  img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  cache.set(src, img);
  return img;
}

function blocked(map: MapDef, x: number, y: number, extras: { x: number; y: number }[]) {
  const ax = x - BODY_W / 2;
  const ay = y - BODY_H / 2;
  if (map.walkable.length) {
    const inside = map.walkable.some((w) => pointInRect(x, y, w));
    if (!inside) return true;
  }
  for (const b of map.blockers) {
    if (aabbHits(ax, ay, BODY_W, BODY_H, b)) return true;
  }
  for (const e of extras) {
    if (Math.abs(e.x - x) < 16 && Math.abs(e.y - y) < 12) return true;
  }
  return false;
}

export function createOverworld(opts: EngineOpts) {
  const input: InputHandle = createInput();
  const cache = new Map<string, HTMLImageElement>();
  const canvas = opts.canvas;
  const ctx = canvas.getContext("2d")!;

  let raf = 0;
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  let camX = 0;
  let camY = 0;
  let frameT = 0;
  let animT = 0;
  let lastPrompt = "";
  let lastRoom = "";
  let poseTick = 0;

  const live: LiveState = {
    x: 920,
    y: 780,
    facing: Math.PI,
    speed: 0,
    mapId: "academy",
    frame: 0,
  };

  const save0 = opts.getSave();
  live.x = save0.worldX || MAPS.academy.spawn.x;
  live.y = save0.worldY || MAPS.academy.spawn.y;
  live.facing = save0.facing ?? Math.PI;
  live.mapId = save0.mapId || "academy";
  camX = live.x - VIEW_W / 2;
  camY = live.y - VIEW_H / 2;

  function currentMap(): MapDef {
    return MAPS[live.mapId] ?? MAPS.academy;
  }

  function npcPose(anchor: { x: number; y: number; facing: number; patrolX?: number; patrolY?: number; period?: number }) {
    const px = anchor.patrolX ?? 0;
    const py = anchor.patrolY ?? 0;
    if (!px && !py) return { x: anchor.x, y: anchor.y, facing: anchor.facing, walking: false };
    const period = anchor.period ?? 6;
    const w = ((animT / period) * Math.PI * 2) % (Math.PI * 2);
    const s = Math.sin(w);
    const c = Math.cos(w);
    const x = anchor.x + px * s;
    const y = anchor.y + py * s;
    const vx = px * c;
    const vy = py * c;
    const speed = Math.hypot(vx, vy);
    const walking = speed > 8;
    const facing = walking ? Math.atan2(-vx, -vy) : anchor.facing;
    return { x, y, facing, walking };
  }

  function actorsFor(save: GameSave): Actor[] {
    const map = currentMap();
    const list: Actor[] = [];
    const player = save.wrestlers[save.playerId];
    const playerWalk = live.speed > 8;
    if (player) {
      list.push({
        id: player.id,
        x: live.x,
        y: live.y,
        facing: live.facing,
        look: player.lookId,
        hue: player.hue,
        name: player.ringName,
        urgent: false,
        sheet: walkSheetFor(player.lookId),
        isPlayer: true,
        walking: playerWalk,
        frame: live.frame,
      });
    }

    const offerByOpp = new Map(save.offers.map((o) => [o.opponentId, o]));
    const idleFrame = Math.floor(animT * 2) % 2 === 0 ? 0 : 2;
    const walkFrame = Math.floor(animT * 8) % 4;

    const pushNpc = (
      id: string,
      look: LookId | "doc",
      hue: number,
      name: string,
      urgent: boolean,
      sheet: string,
      anchor: { x: number; y: number; facing: number; patrolX?: number; patrolY?: number; period?: number },
    ) => {
      const pose = npcPose(anchor);
      list.push({
        id,
        x: pose.x,
        y: pose.y,
        facing: pose.facing,
        look,
        hue,
        name,
        urgent,
        sheet,
        walking: pose.walking,
        frame: pose.walking ? walkFrame : idleFrame,
      });
    };

    for (const anchor of map.npcs) {
      if (anchor.id === "offer-0") {
        const o = save.offers[0];
        if (!o) continue;
        const w = save.wrestlers[o.opponentId];
        if (!w) continue;
        pushNpc(w.id, w.lookId, w.hue, w.ringName, true, walkSheetFor(w.lookId, w.id), anchor);
        continue;
      }
      if (anchor.id === "booker") {
        if (!save.pendingContract) continue;
        pushNpc("booker", "veteran", 20, "A man in a jacket", true, walkSheetFor("veteran"), anchor);
        continue;
      }
      if (anchor.id === "road") {
        const lastId = save.lastAct?.opponentId;
        const w = lastId ? save.wrestlers[lastId] : undefined;
        if (!w || w.isPlayer) continue;
        pushNpc(w.id, w.lookId, w.hue, w.ringName, false, walkSheetFor(w.lookId, w.id), anchor);
        continue;
      }
      const w = save.wrestlers[anchor.id];
      if (!w || w.isPlayer || w.injuredWeeks > 0) continue;
      pushNpc(w.id, w.lookId, w.hue, w.ringName, offerByOpp.has(w.id), walkSheetFor(w.lookId, w.id), anchor);
    }
    return list;
  }

  function nearestHit(save: GameSave, actors: Actor[]): InteractHit | null {
    const map = currentMap();
    let bestD = 56;
    let bestHit: InteractHit | null = null;
    const consider = (d: number, hit: InteractHit) => {
      if (d < bestD) {
        bestD = d;
        bestHit = hit;
      }
    };

    for (const a of actors) {
      if (a.isPlayer) continue;
      consider(Math.hypot(a.x - live.x, a.y - live.y), { kind: "npc", id: a.id, label: a.name });
    }
    for (const it of map.interact) {
      if (it.action === "ring" && save.offers.length === 0) continue;
      consider(Math.hypot(it.x - live.x, it.y - live.y), {
        kind: "action",
        action: it.action,
        label: it.label,
        sub: it.sub,
      });
    }
    for (const door of map.doors) {
      if (save.phase === "school") continue;
      const dx = door.x + door.w / 2 - live.x;
      const dy = door.y + door.h / 2 - live.y;
      if (pointInRect(live.x, live.y, door) || Math.hypot(dx, dy) < 50) {
        consider(20, { kind: "door", door });
      }
    }
    return bestHit;
  }

  function tryInteract() {
    const save = opts.getSave();
    if (opts.getPaused()) return false;
    const hit = nearestHit(save, actorsFor(save));
    if (hit) {
      opts.onInteract(hit);
      return true;
    }
    return false;
  }

  function step(dt: number) {
    const save = opts.getSave();
    const paused = opts.getPaused();
    const map = currentMap();
    const actions = input.poll();

    if (!paused) {
      animT += dt;
      const moving = Math.hypot(actions.moveX, actions.moveY) > 0.08;
      live.speed = moving ? SPEED * Math.hypot(actions.moveX, actions.moveY) : 0;
      if (moving) {
        live.facing = Math.atan2(-actions.moveX, -actions.moveY);
        frameT += dt * 9;
        live.frame = Math.floor(frameT) % 4;
        const extras = actorsFor(save)
          .filter((a) => !a.isPlayer)
          .map((a) => ({ x: a.x, y: a.y }));
        const nx = live.x + actions.moveX * SPEED * dt;
        const ny = live.y + actions.moveY * SPEED * dt;
        if (!blocked(map, nx, live.y, extras)) live.x = nx;
        if (!blocked(map, live.x, ny, extras)) live.y = ny;
        live.x = Math.max(20, Math.min(map.width - 20, live.x));
        live.y = Math.max(20, Math.min(map.height - 20, live.y));
      } else {
        live.speed = 0;
        live.frame = Math.floor(animT * 2) % 2 === 0 ? 0 : 2;
      }

      for (const door of map.doors) {
        if (save.phase === "school") break;
        if (pointInRect(live.x, live.y, door)) {
          live.mapId = door.to;
          live.x = door.spawnX;
          live.y = door.spawnY;
          live.facing = door.facing;
          const next = MAPS[door.to];
          camX = live.x - VIEW_W / 2;
          camY = live.y - VIEW_H / 2;
          opts.onPose({ ...live });
          const room = roomAt(next, live.x, live.y);
          opts.onRoom(room.spot, room.title);
          break;
        }
      }

      const room = roomAt(map, live.x, live.y);
      if (room.spot !== lastRoom) {
        lastRoom = room.spot;
        opts.onRoom(room.spot, room.title);
      }
    } else {
      live.speed = 0;
    }

    const actors = actorsFor(save);
    const hit = paused ? null : nearestHit(save, actors);
    const prompt: Prompt | null = hit
      ? {
          label: hit.kind === "npc" ? hit.label : hit.kind === "door" ? hit.door.label : hit.label,
          sub: hit.kind === "action" ? hit.sub : hit.kind === "npc" ? "Talk" : "Go",
        }
      : null;
    const key = prompt ? prompt.label + (prompt.sub ?? "") : "";
    if (key !== lastPrompt) {
      lastPrompt = key;
      opts.onPrompt(prompt);
    }

    if (!paused && actions.justInteract && hit) {
      opts.onInteract(hit);
    }

    poseTick += dt;
    if (poseTick > 0.45) {
      poseTick = 0;
      opts.onPose({ ...live });
    }

    const lerp = 1 - Math.exp(-10 * dt);
    camX += (live.x - VIEW_W / 2 - camX) * lerp;
    camY += (live.y - VIEW_H / 2 - camY) * lerp;
    camX = Math.max(0, Math.min(map.width - VIEW_W, camX));
    camY = Math.max(0, Math.min(map.height - VIEW_H, camY));

    draw(actors, map);
  }

  function drawActor(a: Actor, walking: boolean) {
    const img = loadImage(cache, a.sheet);
    const col = a.frame ?? (walking ? live.frame : Math.floor(animT * 2 + a.x * 0.02) % 2 === 0 ? 0 : 2);
    const row = facingToRow(a.facing);
    const dw = SPRITE;
    const dh = SPRITE;
    const sx = (img.width / 4) * col;
    const sy = (img.height / 4) * row;
    const sw = img.width / 4;
    const sh = img.height / 4;
    const bob = walking ? 0 : Math.round(Math.sin(animT * 5 + a.x * 0.04) * 1.4);
    const dx = Math.round(a.x - dw / 2);
    const dy = Math.round(a.y - dh + 8 + bob);

    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 2, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (a.hue) ctx.filter = `hue-rotate(${a.hue}deg)`;
    if (img.complete && img.naturalWidth) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = a.isPlayer ? "#c45c4a" : "#9a9388";
      ctx.fillRect(dx + 16, dy + 12, 20, 28);
    }
    ctx.restore();
  }

  function draw(actors: Actor[], map: MapDef) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || window.innerWidth;
    const cssH = canvas.clientHeight || window.innerHeight;
    const bw = Math.max(1, Math.floor(cssW * dpr));
    const bh = Math.max(1, Math.floor(cssH * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }

    const scale = Math.max(bw / VIEW_W, bh / VIEW_H);
    const ox = (bw - VIEW_W * scale) / 2;
    const oy = (bh - VIEW_H * scale) / 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0c0b0a";
    ctx.fillRect(0, 0, bw, bh);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.imageSmoothingEnabled = false;

    ctx.save();
    ctx.translate(Math.round(-camX), Math.round(-camY));

    const base = loadImage(cache, map.base);
    if (base.complete && base.naturalWidth) {
      ctx.drawImage(base, 0, 0, map.width, map.height);
    } else {
      ctx.fillStyle = "#1e1b18";
      ctx.fillRect(0, 0, map.width, map.height);
    }

    const drawables: { sortY: number; draw: () => void }[] = [];
    for (const p of map.props) {
      drawables.push({
        sortY: p.sortY ?? p.y,
        draw: () => {
          const img = loadImage(cache, p.image);
          if (!img.complete || !img.naturalWidth) return;
          ctx.drawImage(img, Math.round(p.x - p.w / 2), Math.round(p.y - p.h), p.w, p.h);
        },
      });
    }
    const walking = live.speed > 8;
    for (const a of actors) {
      drawables.push({
        sortY: a.y,
        draw: () => drawActor(a, Boolean(a.walking ?? (a.isPlayer && walking))),
      });
    }
    drawables.sort((a, b) => a.sortY - b.sortY);
    for (const d of drawables) d.draw();

    for (const a of actors) {
      if (a.isPlayer) continue;
      const onScreen = Math.abs(a.x - live.x) < 90 && Math.abs(a.y - live.y) < 80;
      if (!onScreen && !a.urgent) continue;
      ctx.font = "bold 7px sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(12,11,10,0.85)";
      ctx.fillStyle = a.urgent ? "#c4a35a" : "#efece6";
      const label = a.urgent ? `! ${a.name}` : a.name;
      ctx.strokeText(label, a.x, a.y - SPRITE + 10);
      ctx.fillText(label, a.x, a.y - SPRITE + 10);
    }

    ctx.restore();
  }

  function loop(now: number) {
    const raw = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += raw;
    while (acc >= STEP) {
      step(STEP);
      acc -= STEP;
    }
    raf = requestAnimationFrame(loop);
  }

  function start() {
    last = performance.now();
    raf = requestAnimationFrame(loop);
    window.__controlsTest = {
      getYaw: () => live.facing,
      getSpeed: () => live.speed,
      getX: () => live.x,
      getY: () => live.y,
      setKeys: (codes: string[]) => input.setKeys(codes),
      setSteer: (v: number) => {
        if (v > 0.2) input.setKeys(["KeyW", "KeyA"]);
        else if (v < -0.2) input.setKeys(["KeyW", "KeyD"]);
        else input.setKeys(["KeyW"]);
      },
    };
  }

  function stop() {
    cancelAnimationFrame(raf);
    input.dispose();
    if (window.__controlsTest) delete window.__controlsTest;
  }

  function setStick(x: number, y: number) {
    input.setStick(x, y);
  }

  function warp(mapId: MapId, x: number, y: number, facing: number) {
    live.mapId = mapId;
    live.x = x;
    live.y = y;
    live.facing = facing;
    camX = x - VIEW_W / 2;
    camY = y - VIEW_H / 2;
  }

  function getLive() {
    return { ...live };
  }

  return { start, stop, setStick, warp, getLive, tryInteract, input };
}

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getSpeed: () => number;
      getX?: () => number;
      getY?: () => number;
      setKeys?: (codes: string[]) => void;
      setSteer?: (v: number) => void;
    };
  }
}
