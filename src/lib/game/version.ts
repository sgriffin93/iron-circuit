export const GAME_VERSION = "1.3.0";

export const UPDATE_FEED = "https://raw.githubusercontent.com/sgriffin93/iron-circuit/main/version.json";

export interface UpdateFeed {
  version: string;
  notes: string;
  apk: string;
}

export function newerThan(remote: string, local: string) {
  const a = remote.split(".").map((part) => Number(part) || 0);
  const b = local.split(".").map((part) => Number(part) || 0);
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const left = a[i] ?? 0;
    const right = b[i] ?? 0;
    if (left > right) return true;
    if (left < right) return false;
  }
  return false;
}
