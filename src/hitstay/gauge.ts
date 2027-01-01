/** One for each captain, in a game played with powers. What each of them does is not decided here. */
export const POWERS = ["secondWind", "falseDeal", "veteran", "lastWord", "lookout", "countercurrent"] as const;
export type Power = (typeof POWERS)[number];

/** Trust boundary: a known power, or none. */
export const parsePower = (input: unknown): Power | null => POWERS.find((power) => power === input) ?? null;

/** Notches of the gauge, and what fills them. To balance the game, change these and nothing else. */
export const GAUGE = {
  size: 6,
  /** Decided something: a bet, a check, a fold, a hit or a stay. */
  played: 1,
  /** Showed a hand within the limit. */
  valid: 1,
  /** Showed a hand exactly at the limit. */
  exact: 1,
} as const;

/** What a round brings to a captain. `sum`: null when the hand stays hidden. */
export function notchesOf(hasPlayed: boolean, sum: number | null, limit: number): number {
  if (!hasPlayed) return 0;
  return GAUGE.played + (sum !== null && sum <= limit ? GAUGE.valid : 0) + (sum === limit ? GAUGE.exact : 0);
}
