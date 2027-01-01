import type { ShowdownHand } from "./showdown";
import type { GameState, Player } from "./types";

/* What the rules read on the table. Nothing here changes it. */

/** Still in the round. */
export const live = (state: GameState): Player[] => state.players.filter((p) => !p.eliminated && !p.folded);

export const handCards = (player: Player): number[] => [...player.hole, ...player.hits].map((card) => card.value);

export const handSum = (player: Player): number => handCards(player).reduce((sum, value) => sum + value, 0);

/** The hands that compete for a pot. */
export const handsOf = (state: GameState, ids: string[]): ShowdownHand[] => live(state).filter((p) => ids.includes(p.id)).map((p) => ({ id: p.id, seat: p.seat, cards: handCards(p) }));

/** How high a captain can bet in total: everything left, but no more than one rival could match. */
export function reachOf(state: GameState, playerId: string): number {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return 0;
  const rivals = live(state).filter((p) => p.id !== playerId).map((p) => p.chips + p.committed);
  return Math.min(player.chips + player.committed, Math.max(0, ...rivals));
}
