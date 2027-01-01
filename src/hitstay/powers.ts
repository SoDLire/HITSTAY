import { GAUGE } from "./gauge";
import { handCards, handsOf, handSum, reachOf } from "./hands";
import { potsOf, resolveShowdown } from "./showdown";
import type { Card, GameState, Player } from "./types";

/** What a power would do if it were used right now. Only ever told to its owner: the condition may be a secret. */
export type Offer =
  | { power: "secondWind"; /** The card given back. */ card: number; /** What is left. */ sum: number }
  | { power: "falseDeal"; /** The pair: one of them goes. */ card: number; /** The table only learns it at the showdown. */ isSecret: boolean }
  | { power: "veteran"; /** Alone instead of sharing, or sharing instead of losing. */ gain: "alone" | "shared" }
  | { power: "lastWord"; /** The highest raise a rival can match. */ max: number }
  | { power: "lookout" }
  | { power: "countercurrent"; /** The total it would make. */ sum: number; isSecret: boolean };

const MINUS = -1;
/** Where a false deal takes its card: under the next one, which a Lookout may have seen. */
const UNDER_NEXT = 1;
const isHidden = (player: Player, index: number): boolean => index < player.hole.length && index !== player.revealIndex;
const cardsOf = (player: Player): Card[] => [...player.hole, ...player.hits];

/** Where the card that changes is, the hand being its first three cards, then those drawn. What the table does not see changes first, so that it learns nothing. */
function pairOf(player: Player): number | null {
  const values = handCards(player);
  const pairs = values.filter((value, i) => values.indexOf(value) !== i);
  if (!pairs.length) return null;
  const places = values.flatMap((value, i) => (value === Math.max(...pairs) ? [i] : []));
  return places.find((i) => isHidden(player, i)) ?? places[places.length - 1];
}

/** A −1 on the table turns in front of everyone; a hidden one only if there is no other. */
function minusOf(player: Player): number | null {
  const places = handCards(player).flatMap((value, i) => (value === MINUS ? [i] : []));
  return places.find((i) => !isHidden(player, i)) ?? places[0] ?? null;
}

/** One more card in the count that breaks a tie, if that changes who takes the main pot. */
function gainOf(state: GameState, id: string): "alone" | "shared" | null {
  const main = potsOf(state.players)[0];
  if (!main?.players.includes(id)) return null;
  const hands = handsOf(state, main.players);
  const [now, then] = [null, id].map((bonusId) => resolveShowdown(state.limit, hands, main.amount, [], bonusId).winners);
  if (!then.includes(id) || now.length === then.length) return null;
  return now.includes(id) ? "alone" : "shared";
}

/** The last bets have just closed, and whoever holds the last word may open them again. */
export const canReopen = (state: GameState, player: Player): boolean => player.power === "lastWord" && isReady(player) && reachOf(state, player.id) > state.currentBet && player.chips > 0;
export const canBreakTie = (state: GameState, player: Player): boolean => player.power === "veteran" && isReady(player) && gainOf(state, player.id) !== null;

/** Filled after the last payment, so since the round before at the latest, and never used. */
const isReady = (player: Player): boolean => !player.eliminated && !player.folded && player.powerUsedAt == null && player.gauge >= GAUGE.size;

/** The power this captain may use now, and exactly what it would do; null if there is nothing to offer. */
export function offerTo(state: GameState, playerId: string): Offer | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player?.power || state.toAct !== playerId || !isReady(player)) return null;
  const { power } = player;
  const gain = state.phase === "tiebreak" ? gainOf(state, playerId) : null;
  if (power === "veteran") return gain && { power, gain };
  if (power === "lastWord") return state.isLastCall ? { power, max: reachOf(state, playerId) - state.currentBet } : null;
  if (state.isLastCall || (state.phase !== "bet1" && state.phase !== "hitstay" && state.phase !== "bet2")) return null;
  if (power === "falseDeal") {
    const place = state.deck.length > UNDER_NEXT ? pairOf(player) : null;
    return place === null ? null : { power, card: cardsOf(player)[place].value, isSecret: isHidden(player, place) };
  }
  if (power === "countercurrent") {
    const place = minusOf(player);
    return place === null ? null : { power, sum: handSum(player) + 2, isSecret: isHidden(player, place) };
  }
  if (state.phase !== "hitstay") return null;
  if (power === "lookout") return state.deck.length ? { power } : null;
  const last = player.hits.at(-1);
  const sum = handSum(player) - (last?.value ?? 0);
  return last && sum <= state.limit && sum + last.value > state.limit ? { power, card: last.value, sum } : null;
}

function replace(player: Player, place: number, card: Card) {
  const isHole = place < player.hole.length;
  if (isHole) player.hole = player.hole.map((old, i) => (i === place ? card : old));
  else player.hits = player.hits.map((old, i) => (i === place - player.hole.length ? card : old));
}

/** Changes the cards of whoever uses it. Returns true when the table cannot have seen anything: it must not be told yet. */
export function changeHand(state: GameState, player: Player): boolean {
  if (player.power === "falseDeal") {
    const place = pairOf(player)!;
    const isSecret = isHidden(player, place);
    const [drawn] = state.deck.splice(UNDER_NEXT, 1);
    // Under the deck: nobody draws it again soon, and the deck stays as thick as it was.
    state.deck.push(cardsOf(player)[place]);
    replace(player, place, { ...drawn, mark: "swapped" });
    return isSecret;
  }
  if (player.power === "countercurrent") {
    const place = minusOf(player)!;
    replace(player, place, { ...cardsOf(player)[place], value: 1, mark: "turned" });
    return isHidden(player, place);
  }
  if (player.power === "secondWind") state.deck.push(player.hits.pop()!);
  if (player.power === "lookout") player.peek = state.deck[0];
  return false;
}

/** It is still acting: its captain keeps an aura. `usedAt`: when the viewer learned it, if they did. */
export function isLasting(state: GameState, player: Player, usedAt: number | null): boolean {
  if (usedAt === null || player.powerRound !== state.round || player.folded) return false;
  if (player.power === "lookout") return player.peek != null;
  if (player.power === "lastWord") return state.phase === "bet2";
  return player.power === "countercurrent" && state.phase !== "showdown" && state.phase !== "between" && state.phase !== "over";
}
