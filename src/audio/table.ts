let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
const volume = 0.7;

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    master.gain.value = muted ? 0 : volume;
  }
  return ctx;
}

export function unlockAudio() {
  const ac = audio();
  if (ac?.state === "suspended") void ac.resume();
}

export function setMute(next: boolean) {
  muted = next;
  if (master) master.gain.value = muted ? 0 : volume;
}

export function isMuted() {
  return muted;
}

function blip(freq: number, dur: number, type: OscillatorType, gain = 0.08) {
  const ac = audio();
  if (!ac || !master) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(master);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function sfx(kind: "card" | "chip" | "die" | "drum" | "ocean") {
  if (kind === "card") blip(240, 0.08, "triangle", 0.06);
  if (kind === "chip") blip(880, 0.07, "square", 0.04);
  if (kind === "die") blip(140, 0.16, "sawtooth", 0.05);
  if (kind === "drum") blip(70, 0.4, "sine", 0.16);
  if (kind === "ocean") blip(90, 0.5, "sine", 0.03);
}
