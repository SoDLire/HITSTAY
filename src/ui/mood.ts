import type { PublicState } from "@/hitstay/types";

/**
 * What the sea behind the windows feels. The table writes it, the sea reads it at each frame:
 * plain shared values, because sixty updates a second have no business in React.
 */
export const mood = { swell: 0, struckAt: Number.NEGATIVE_INFINITY, raisedAt: Number.NEGATIVE_INFINITY };

const CALM_SEA = 0.12;

/** The more chips are at stake, the rougher the sea. Only uses what every captain can read on the table. */
export function swellOf(view: PublicState): number {
  if (view.phase === "over") return CALM_SEA;
  const inPlay = view.players.reduce((sum, p) => sum + p.chips, 0) + view.pot;
  const stake = inPlay > 0 ? view.pot / inPlay : 0;
  const isAllIn = view.players.some((p) => p.allIn && !p.folded);
  return Math.min(1, CALM_SEA + stake * 1.6 + (isAllIn ? 0.3 : 0));
}
