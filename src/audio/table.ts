let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
const volume = 0.7;

function audio() {
  if (typeof AudioContext === "undefined") return null; // on the server, or in a browser without sound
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

type Tone = { freq: number; to?: number; dur: number; type?: OscillatorType; gain?: number; at?: number };

function tone({ freq, to = freq, dur, type = "sine", gain = 0.08, at = 0 }: Tone) {
  const ac = audio();
  if (!ac || !master) return;
  const start = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + dur);
  g.gain.setValueAtTime(gain, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(master);
  osc.start(start);
  osc.stop(start + dur);
}

/** Paper, wood and dice are noises, not notes: a short burst through a filter. */
function rustle(freq: number, dur: number, gain: number, at = 0) {
  const ac = audio();
  if (!ac || !master) return;
  const start = ac.currentTime + at;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 2;
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  source.connect(filter).connect(g).connect(master);
  source.start(start);
}

const clink = (at: number) => { tone({ freq: 2500 + Math.random() * 500, dur: 0.09, gain: 0.03, at }); rustle(5200, 0.03, 0.16, at); };

const SOUNDS = {
  card: () => rustle(2600, 0.11, 0.5),
  deal: () => { for (let i = 0; i < 6; i++) rustle(2300 + i * 120, 0.09, 0.3, i * 0.085); },
  chip: () => { for (let i = 0; i < 4; i++) clink(0.32 + i * 0.07); },
  die: () => { for (let i = 0; i < 7; i++) rustle(900 + Math.random() * 500, 0.05, 0.9 - i * 0.1, i * i * 0.017); },
  drum: () => { tone({ freq: 120, to: 42, dur: 0.55, gain: 0.34 }); rustle(180, 0.12, 0.7); },
  thunder: () => { rustle(3200, 0.12, 0.5); rustle(140, 1.6, 1.4, 0.12); tone({ freq: 70, to: 30, dur: 1.5, gain: 0.22, at: 0.12 }); },
  win: () => [440, 523, 659, 880].forEach((freq, i) => tone({ freq, dur: 0.5, type: "triangle", gain: 0.06, at: 1.5 + i * 0.09 })),
};

export function sfx(kind: keyof typeof SOUNDS) {
  SOUNDS[kind]();
}
