const GAME_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
  "Space",
  "KeyE",
  "Enter",
]);

export interface Actions {
  moveX: number;
  moveY: number;
  interact: boolean;
  justInteract: boolean;
}

function radialDeadzone(x: number, y: number, dz = 0.18) {
  const m = Math.hypot(x, y);
  if (m < dz) return { x: 0, y: 0 };
  const scale = (m - dz) / (1 - dz) / m;
  return { x: x * scale, y: y * scale };
}

export function createInput() {
  const keys = new Set<string>();
  let injected: Set<string> | null = null;
  let stickX = 0;
  let stickY = 0;
  let prevInteract = false;

  const onDown = (e: KeyboardEvent) => {
    if (GAME_CODES.has(e.code)) e.preventDefault();
    keys.add(e.code);
  };
  const onUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };
  const clear = () => keys.clear();

  window.addEventListener("keydown", onDown);
  window.addEventListener("keyup", onUp);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clear();
  });

  function setKeys(codes: string[]) {
    injected = codes.length ? new Set(codes) : null;
  }

  function setStick(x: number, y: number) {
    stickX = x;
    stickY = y;
  }

  function poll(): Actions {
    const src = injected ?? keys;
    let mx = 0;
    let my = 0;
    if (src.has("KeyA") || src.has("ArrowLeft")) mx -= 1;
    if (src.has("KeyD") || src.has("ArrowRight")) mx += 1;
    if (src.has("KeyW") || src.has("ArrowUp")) my -= 1;
    if (src.has("KeyS") || src.has("ArrowDown")) my += 1;

    const pads = typeof navigator !== "undefined" ? navigator.getGamepads?.() ?? [] : [];
    for (const pad of pads) {
      if (!pad) continue;
      const st = radialDeadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
      mx += st.x;
      my += st.y;
      if (pad.buttons[14]?.pressed) mx -= 1;
      if (pad.buttons[15]?.pressed) mx += 1;
      if (pad.buttons[12]?.pressed) my -= 1;
      if (pad.buttons[13]?.pressed) my += 1;
    }

    mx += stickX;
    my += stickY;

    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    const interact =
      src.has("Space") ||
      src.has("KeyE") ||
      src.has("Enter") ||
      [...pads].some((p) => p?.buttons[0]?.pressed);
    const justInteract = interact && !prevInteract;
    prevInteract = interact;

    return { moveX: mx, moveY: my, interact, justInteract };
  }

  function dispose() {
    window.removeEventListener("keydown", onDown);
    window.removeEventListener("keyup", onUp);
    window.removeEventListener("blur", clear);
  }

  return { poll, setKeys, setStick, dispose };
}

export type InputHandle = ReturnType<typeof createInput>;
