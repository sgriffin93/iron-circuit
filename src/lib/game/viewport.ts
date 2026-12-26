export interface ViewportFlags {
  width: number;
  height: number;
  dpr: number;
  isTouch: boolean;
  isMobile: boolean;
  isNarrow: boolean;
  isCover: boolean;
  isFoldable: boolean;
  isDualScreen: boolean;
  isLandscape: boolean;
  isPortrait: boolean;
  isCompact: boolean;
  showTouchPad: boolean;
  safe: { top: number; right: number; bottom: number; left: number };
}

const DESKTOP: ViewportFlags = {
  width: 1280,
  height: 800,
  dpr: 1,
  isTouch: false,
  isMobile: false,
  isNarrow: false,
  isCover: false,
  isFoldable: false,
  isDualScreen: false,
  isLandscape: true,
  isPortrait: false,
  isCompact: false,
  showTouchPad: false,
  safe: { top: 0, right: 0, bottom: 0, left: 0 },
};

let current: ViewportFlags = DESKTOP;
const listeners = new Set<() => void>();

function mm(query: string) {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

function cssPx(name: string) {
  if (typeof window === "undefined") return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : 0;
}

function read(): ViewportFlags {
  if (typeof window === "undefined") return DESKTOP;
  const vv = window.visualViewport;
  const width = Math.round(vv?.width ?? window.innerWidth);
  const height = Math.round(vv?.height ?? window.innerHeight);
  const dpr = window.devicePixelRatio || 1;
  const maxSide = Math.max(width, height);
  const minSide = Math.min(width, height);
  const ratio = minSide === 0 ? 1 : maxSide / minSide;
  const coarse = mm("(pointer: coarse)");
  const anyCoarse = mm("(any-pointer: coarse)");
  const noHover = mm("(hover: none)");
  const touchPoints = navigator.maxTouchPoints ?? 0;
  const dual = mm("(horizontal-viewport-segments: 2)") || mm("(vertical-viewport-segments: 2)");
  const ua = navigator.userAgent ?? "";
  const uaFold = /SM-F\d|Pixel Fold|Pixel \d Pro Fold|Surface Duo|Fold/i.test(ua);
  const innerFold = minSide >= 520 && ratio < 1.38 && maxSide <= 1400;
  const isFoldable = dual || innerFold || uaFold;
  const isTouch =
    coarse ||
    (anyCoarse && noHover) ||
    (touchPoints > 0 && (noHover || width <= 980 || minSide <= 920 || isFoldable));
  const isCover = width <= 400 || (width <= 480 && ratio >= 1.9);
  const isNarrow = width < 480;
  const isLandscape = width > height;
  const isPhoneShape = !isLandscape && ratio >= 1.45 && width <= 1100;
  const isCompact = width < 768 || isPhoneShape || (isTouch && !isLandscape && width < 1200);
  const isMobile = isTouch || isCompact || isFoldable || isCover || width < 900 || height < 520;
  const showTouchPad = isTouch || isCompact || isCover || isFoldable || width < 900;
  return {
    width,
    height,
    dpr,
    isTouch,
    isMobile,
    isNarrow,
    isCover,
    isFoldable,
    isDualScreen: dual,
    isLandscape,
    isPortrait: !isLandscape,
    isCompact,
    showTouchPad,
    safe: {
      top: cssPx("--safe-top"),
      right: cssPx("--safe-right"),
      bottom: cssPx("--safe-bottom"),
      left: cssPx("--safe-left"),
    },
  };
}

function applyDom(flags: ViewportFlags) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  el.dataset.touch = flags.isTouch ? "1" : "0";
  el.dataset.mobile = flags.isMobile ? "1" : "0";
  el.dataset.fold = flags.isFoldable ? "1" : "0";
  el.dataset.cover = flags.isCover ? "1" : "0";
  el.dataset.dual = flags.isDualScreen ? "1" : "0";
  el.dataset.landscape = flags.isLandscape ? "1" : "0";
  el.dataset.narrow = flags.isNarrow ? "1" : "0";
  el.dataset.compact = flags.isCompact ? "1" : "0";
  el.dataset.pad = flags.showTouchPad ? "1" : "0";
  el.style.setProperty("--vv-w", `${flags.width}px`);
  el.style.setProperty("--vv-h", `${flags.height}px`);
  window.__viewport = flags;
}

function emit() {
  current = read();
  applyDom(current);
  for (const cb of listeners) cb();
}

export function getViewport() {
  return current;
}

export function getServerViewport() {
  return DESKTOP;
}

export function subscribeViewport(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function bindViewport() {
  if (typeof window === "undefined") return () => {};
  emit();
  const onResize = () => emit();
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onResize);
  window.visualViewport?.addEventListener("resize", onResize);
  window.visualViewport?.addEventListener("scroll", onResize);
  const medias = [
    "(pointer: coarse)",
    "(any-pointer: coarse)",
    "(hover: none)",
    "(orientation: landscape)",
    "(horizontal-viewport-segments: 2)",
    "(vertical-viewport-segments: 2)",
    "(max-width: 480px)",
    "(max-width: 768px)",
  ];
  const mqls = medias.map((q) => {
    try {
      return window.matchMedia(q);
    } catch {
      return null;
    }
  });
  for (const mql of mqls) mql?.addEventListener("change", onResize);
  return () => {
    window.removeEventListener("resize", onResize);
    window.removeEventListener("orientationchange", onResize);
    window.visualViewport?.removeEventListener("resize", onResize);
    window.visualViewport?.removeEventListener("scroll", onResize);
    for (const mql of mqls) mql?.removeEventListener("change", onResize);
  };
}

declare global {
  interface Window {
    __viewport?: ViewportFlags;
  }
}
