/** Pixels drawn for each one of the page: the first is for good screens, the next ones for whoever cannot keep up. */
export const DENSITIES = [2, 1.5, 1, 0.75];
/** Frames per second: under the first the picture gets lighter, under the second the painted table comes back. */
const RATE = { smooth: 28, playable: 15 };
/** A lighter picture has to be that much faster to be worth its blur: some devices are slowed down by the number of things to draw, not by their size. */
const WORTH = 1.15;

/** `step`: which density. `before`: the rate that a lighter picture has to beat, 0 when none is being tried. `isSettled`: pixels are not what slows this device down. */
export type Pace = { step: number; before: number; isSettled: boolean; isTooSlow: boolean };
export const FRESH: Pace = { step: 0, before: 0, isSettled: false, isTooSlow: false };

/** After each measure of the frame rate. */
export function paceAfter(pace: Pace, rate: number): Pace {
  if (pace.before > 0 && rate < pace.before * WORTH) return { ...pace, step: pace.step - 1, before: 0, isSettled: true };
  if (rate >= RATE.smooth) return pace.before > 0 ? { ...pace, before: 0 } : pace;
  if (!pace.isSettled && pace.step < DENSITIES.length - 1) return { ...pace, step: pace.step + 1, before: rate };
  return { ...pace, before: 0, isTooSlow: rate < RATE.playable };
}
