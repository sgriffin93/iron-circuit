let ctx: AudioContext | null = null;

function ac() {
  if (typeof window === "undefined") return null;
  ctx ??= new AudioContext();
  return ctx;
}

export function unlockAudio() {
  const c = ac();
  if (c && c.state === "suspended") void c.resume();
}

function beep(freq: number, dur: number, vol = 0.07, type: OscillatorType = "square") {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  g.connect(c.destination);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.start();
  o.stop(c.currentTime + dur);
}

export function playBell() {
  beep(880, 0.55, 0.08, "triangle");
  setTimeout(() => beep(660, 0.7, 0.06, "triangle"), 90);
}

export function playHit() {
  beep(140, 0.12, 0.09, "sawtooth");
}

export function playCrowd() {
  beep(220, 0.2, 0.04, "square");
}

export function playWin() {
  beep(523, 0.18, 0.07, "triangle");
  setTimeout(() => beep(659, 0.18, 0.07, "triangle"), 140);
  setTimeout(() => beep(784, 0.35, 0.07, "triangle"), 280);
}
