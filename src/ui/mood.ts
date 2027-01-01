import type { PublicState } from "@/hitstay/types";

/**
 * What the sea behind the windows feels. The table writes it, the sea reads it at each frame:
 * plain shared values, because sixty updates a second have no business in React.
 */
export const mood = { swell: 0, raisedAt: Number.NEGATIVE_INFINITY, /** From 0 to 1: how much the frame tightens around an all-in. */ tension: 0 };

/** Lightning: a hard flash, a short dark, then a slower echo. */
export function flashAt(elapsed: number, fade: number): number {
  if (elapsed < 0 || elapsed > fade * 5) return 0;
  const echo = elapsed > 170 ? 0.7 * Math.exp(-(elapsed - 170) / fade) : 0;
  return elapsed < 90 ? 1 : echo;
}

/** A raise is answered by lightning that lasts as long as its chips fly. */
const RAISE_FADE_MS = 1_600;
/** Lightning is far away: it never lights the whole table. */
export const FAR_LIGHT = 0.75;

/** What the last raise still draws in the sky, from 0 to 1. */
export const answerAt = (now: number): number => FAR_LIGHT * flashAt(now - mood.raisedAt, RAISE_FADE_MS);

/** How much larger the table is seen when the frame is at its tightest. The scene and the words written over it read the same value: they never part. */
export const TIGHTER = 0.018;

/** How fast the frame tightens, then lets go: nine tenths of the way in 150 ms. */
const TENSING = 15;

/** `elapsed`: milliseconds since the last frame. Below zero when the device froze in between: a frame is dated from when it was asked for. */
export const tensionAfter = (tension: number, goal: number, elapsed: number): number => goal + (tension - goal) * Math.exp((-TENSING * Math.max(0, Math.min(50, elapsed))) / 1000);

const CALM_SEA = 0.12;

/** The more chips are at stake, the rougher the sea. Only uses what every captain can read on the table. */
export function swellOf(view: PublicState): number {
  if (view.phase === "over") return CALM_SEA;
  const inPlay = view.players.reduce((sum, p) => sum + p.chips, 0) + view.pot;
  const stake = inPlay > 0 ? view.pot / inPlay : 0;
  const isAllIn = view.players.some((p) => p.allIn && !p.folded);
  return Math.min(1, CALM_SEA + stake * 1.6 + (isAllIn ? 0.3 : 0));
}
