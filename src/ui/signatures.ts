import type { Power } from "@/hitstay/gauge";

/**
 * What the table sees when a power is used. Said once here, drawn twice: by the scene in three dimensions
 * (table3d/Signature.tsx) and by the painted table (Signature.tsx). Distances are shares of the drawing of a captain,
 * from between their eyes, x to the right and y up; times are in milliseconds.
 */
export const ACTIVATION = { /** The gesture itself. */ length: 700, /** Then the aura breathes, and goes. */ breath: 1000, gone: 300 };
export const SIGNATURE_MS = ACTIVATION.length + ACTIVATION.breath + ACTIVATION.gone;

export type Pose = { at: number; x: number; y: number; size: number; /** Width alone, to turn a figure over. */ wide: number; turn: number; opacity: number };
export type Layer = { art: string; /** Mirrored, left to right. */ isFlipped: boolean; /** In front of the captain: light only, never paint over a face. */ isLight: boolean; /** x goes towards the middle of the table instead of the right: a figure must not leave the screen. */ isInwards: boolean; /** Colour of a drawing that has none. */ tint?: string; poses: Pose[] };
export type Signature = { colour: string; layers: Layer[] };

const REST: Pose = { at: 0, x: 0, y: 0, size: 1, wide: 1, turn: 0, opacity: 1 };

/** Each pose only says what changes. The last one breathes, then fades. */
function layer(art: string, steps: (Partial<Pose> & { at: number })[], options: { isFlipped?: boolean; isLight?: boolean; isInwards?: boolean; tint?: string } = {}): Layer {
  const poses = steps.reduce<Pose[]>((done, step) => [...done, { ...(done.at(-1) ?? REST), ...step }], []);
  const last = poses[poses.length - 1];
  const { length, breath } = ACTIVATION;
  const aura = last.opacity === 0 ? [] : [
    { ...last, at: length + breath * 0.3, size: last.size * 1.05, opacity: last.opacity * 0.85 },
    { ...last, at: length + breath * 0.65, size: last.size * 0.99 },
    { ...last, at: length + breath, size: last.size * 1.04, opacity: last.opacity * 0.85 },
    { ...last, at: SIGNATURE_MS, size: last.size * 1.1, opacity: 0 },
  ];
  return { art, isFlipped: options.isFlipped ?? false, isLight: options.isLight ?? false, isInwards: options.isInwards ?? false, tint: options.tint, poses: [...poses, ...aura] };
}

/** The stroke of ink that goes up behind whoever uses a power, in its colour: the same for all six. */
const rising = (tint: string): Layer => layer("rise", [{ at: 0, y: -1.15, size: 1.3, wide: 0.55, opacity: 0 }, { at: 90, opacity: 0.9 }, { at: 300, y: 0, wide: 0.85 }, { at: 520, y: 0.06, opacity: 0.55 }, { at: 700, y: 0.14, wide: 0.95, opacity: 0 }], { tint });

const signature = (colour: string, tint: string, layers: Layer[]): Signature => ({ colour, layers: [rising(tint), ...layers] });

export const SIGNATURES: Record<Power, Signature> = {
  // A wave comes in, breaks, and leaves the other way.
  secondWind: signature("#5ff0dc", "#0f6f78", [
    layer("second-wind", [{ at: 120, x: -0.95, y: -0.05, size: 1.35, opacity: 0 }, { at: 220, x: -0.55, opacity: 1 }, { at: 380, x: 0.1, y: 0.06 }, { at: 470, x: 0.28, y: -0.06, size: 1.5, turn: -14, opacity: 0 }]),
    layer("second-wind", [{ at: 400, x: 0.35, y: -0.08, size: 1.1, opacity: 0 }, { at: 490, x: 0.2, y: 0.1, size: 1.4, opacity: 1 }, { at: 700, x: -0.06, y: 0.12, size: 1.5 }], { isFlipped: true }),
  ]),
  // Two cards change places in the smoke.
  falseDeal: signature("#c79bff", "#4b2390", [
    layer("smoke", [{ at: 120, size: 0.6, y: 0.05, opacity: 0 }, { at: 300, size: 1.2, opacity: 0.9 }, { at: 700, size: 1.4, turn: 7, opacity: 0.8 }]),
    layer("false-deal", [{ at: 180, x: -0.5, y: 0.02, size: 0.62, turn: 24, opacity: 0 }, { at: 260, opacity: 1 }, { at: 460, x: 0, y: 0.32, turn: 0 }, { at: 640, x: 0.46, y: 0.06, turn: -18 }]),
    layer("false-deal", [{ at: 180, x: 0.5, y: 0.02, size: 0.62, turn: -24, opacity: 0 }, { at: 260, opacity: 1 }, { at: 460, x: 0, y: 0.18, turn: 0 }, { at: 640, x: -0.46, y: 0.06, turn: 18 }]),
  ]),
  // The two halves of a seal close.
  veteran: signature("#ffd070", "#8a5414", [
    layer("veteran", [{ at: 140, x: 0.5, y: 0.02, size: 0.98, turn: 40, opacity: 0 }, { at: 260, x: 0.34, opacity: 1 }, { at: 470, x: 0, turn: 0 }, { at: 540, size: 1.05 }, { at: 640, size: 0.98 }]),
    layer("veteran", [{ at: 140, x: -0.5, y: 0.02, size: 0.98, turn: 40, opacity: 0 }, { at: 260, x: -0.34, opacity: 1 }, { at: 470, x: 0, turn: 0 }, { at: 540, size: 1.05 }, { at: 640, size: 0.98 }], { isFlipped: true }),
    layer("seal", [{ at: 440, y: 0.41, size: 0.6, opacity: 0 }, { at: 520, size: 0.26, opacity: 1 }, { at: 640, size: 0.3 }]),
  ]),
  // A circle of ink that was closed springs open.
  lastWord: signature("#ffe9c9", "#1a1522", [
    layer("last-word", [{ at: 120, size: 0.95, y: 0.02, turn: 150, opacity: 0 }, { at: 220, opacity: 1 }, { at: 400, turn: 0, size: 1.02 }, { at: 480, size: 0.96 }, { at: 560, size: 1.3 }, { at: 660, size: 1.2 }]),
    layer("latch", [{ at: 240, size: 0.95, y: 0.02, opacity: 0 }, { at: 400, size: 1.02, opacity: 1 }, { at: 480, size: 0.96 }, { at: 600, y: 0.4, x: 0.12, turn: -38, size: 1.1, opacity: 0 }]),
  ]),
  // The moon comes up, and its light crosses the eyes.
  lookout: signature("#a9d2ff", "#27468f", [
    layer("lookout", [{ at: 120, x: -0.1, y: -0.35, size: 1.05, turn: 50, opacity: 0 }, { at: 240, opacity: 1 }, { at: 460, x: -0.06, y: 0.07, turn: 0, size: 1.15 }]),
    layer("glint", [{ at: 330, x: -0.34, size: 0.5, opacity: 0 }, { at: 400, x: -0.18, opacity: 0.75 }, { at: 580, x: 0.18, opacity: 0.75 }, { at: 680, x: 0.34, opacity: 0 }], { isLight: true }),
  ]),
  // Two currents run against each other, and what was taken is given.
  countercurrent: signature("#ffb066", "#1f3f86", [
    layer("current", [{ at: 120, x: -0.75, y: -0.04, size: 1.2, opacity: 0 }, { at: 240, x: -0.45, opacity: 1 }, { at: 640, x: -0.14 }]),
    layer("counter", [{ at: 120, x: 0.75, y: 0.2, size: 1.2, opacity: 0 }, { at: 240, x: 0.45, opacity: 1 }, { at: 640, x: 0.14 }], { isFlipped: true }),
    layer("minus-one", [{ at: 140, x: 0.06, y: 0.38, size: 0.26, opacity: 0 }, { at: 220, size: 0.33, opacity: 1 }, { at: 400 }, { at: 460, wide: 0.02 }, { at: 461, opacity: 0 }], { isInwards: true }),
    layer("plus-one", [{ at: 460, x: 0.06, y: 0.38, size: 0.33, wide: 0.02, opacity: 0 }, { at: 461, opacity: 1 }, { at: 540, wide: 1.1, size: 0.42 }, { at: 640, wide: 1, size: 0.37 }], { isInwards: true }),
  ]),
};

const mix = (from: number, to: number, t: number): number => from + (to - from) * t;

/** Where a layer is at this time. Before its first pose it is not there yet; after the last one, it is gone. */
export function poseAt({ poses }: Layer, time: number): Pose {
  const next = poses.findIndex(({ at }) => at > time);
  if (next === 0) return { ...poses[0], opacity: 0 };
  if (next < 0) return poses[poses.length - 1];
  const [a, b] = [poses[next - 1], poses[next]];
  const share = (time - a.at) / (b.at - a.at);
  const t = share * share * (3 - 2 * share);
  return { at: time, x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), size: mix(a.size, b.size, t), wide: mix(a.wide, b.wide, t), turn: mix(a.turn, b.turn, t), opacity: mix(a.opacity, b.opacity, t) };
}

/** How lit the contour of the captain is, from 0 to 1: it catches as the ink goes up, and breathes with the aura. */
export function rimAt(time: number): number {
  const { length, breath } = ACTIVATION;
  if (time < 0 || time >= SIGNATURE_MS) return 0;
  const lit = Math.min(1, Math.max(0, (time - 80) / 220));
  const gone = Math.max(0, (time - length - breath) / ACTIVATION.gone);
  const swell = time < length ? 1 : 0.72 + 0.28 * Math.cos(((time - length) / breath) * Math.PI * 4);
  return lit * swell * (1 - gone);
}

/** What is left of it while the power is still acting: a quiet breath. `time` in seconds. */
export const auraAt = (time: number): number => 0.42 + 0.1 * Math.sin(time * 2.2);

/** The turn of a power that has just been used, if it has to be told: not what was played before this table opened. */
export const freshPower = (special: { usedAt: number | null } | null, since: number): number | null => (special && special.usedAt !== null && special.usedAt > since ? special.usedAt : null);
