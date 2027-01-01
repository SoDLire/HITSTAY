import type { Player, Pot } from "./types";

export type ShowdownHand = {
  id: string;
  seat: number;
  cards: number[];
};

export type ShowdownResult = {
  winners: string[];
  payouts: Record<string, number>;
  sums: Record<string, number>;
};

function sum(cards: number[]): number {
  return cards.reduce((total, value) => total + value, 0);
}

/** Clockwise seat order starting at the first-player seat. */
export function orderFrom(seatOrder: string[], seats: Record<string, number>, firstSeat: number): string[] {
  return seatOrder.slice().sort((a, b) => {
    const da = (seats[a] - firstSeat + seatOrder.length) % seatOrder.length;
    const db = (seats[b] - firstSeat + seatOrder.length) % seatOrder.length;
    return da - db;
  });
}

export function splitPot(pot: number, winnerIds: string[], turnOrder: string[]): Record<string, number> {
  const payouts: Record<string, number> = {};
  if (!winnerIds.length || pot <= 0) return payouts;
  const ordered = turnOrder.filter((id) => winnerIds.includes(id));
  const base = Math.floor(pot / ordered.length);
  let remainder = pot - base * ordered.length;
  for (const id of ordered) {
    payouts[id] = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
  }
  return payouts;
}

/** Cuts the chips on the table at the height of each all-in: a captain only plays for what the others matched. */
export function potsOf(players: Pick<Player, "id" | "committed" | "allIn" | "folded" | "eliminated">[]): Pot[] {
  const contenders = players.filter((p) => !p.eliminated && !p.folded);
  const heights = [...new Set(contenders.filter((p) => p.allIn).map((p) => p.committed))].sort((a, b) => a - b);
  const pots: Pot[] = [];
  let floor = 0;
  for (const height of [...heights, Infinity]) {
    const amount = players.reduce((total, p) => total + Math.max(0, Math.min(p.committed, height) - floor), 0);
    const ids = contenders.filter((p) => p.committed > floor).map((p) => p.id);
    if (ids.length) pots.push({ amount, players: ids, winners: [] });
    // Only folded captains went that high: their chips stay in the pot below.
    else if (pots.length) pots[pots.length - 1].amount += amount;
    floor = height;
  }
  return pots;
}

export function resolveShowdown(
  limit: number,
  hands: ShowdownHand[],
  pot: number,
  turnOrder: string[],
  /** This hand counts one more card, to break a tie only. */
  bonusId: string | null = null,
): ShowdownResult {
  const sums: Record<string, number> = {};
  for (const hand of hands) sums[hand.id] = sum(hand.cards);
  if (!hands.length) return { winners: [], payouts: {}, sums };

  const valid = hands.filter((hand) => sums[hand.id] <= limit);
  let winners: ShowdownHand[];
  if (valid.length === 0) {
    winners = hands;
  } else {
    const best = Math.max(...valid.map((hand) => sums[hand.id]));
    const top = valid.filter((hand) => sums[hand.id] === best);
    const countOf = (hand: ShowdownHand) => hand.cards.length + (hand.id === bonusId ? 1 : 0);
    const most = Math.max(...top.map(countOf));
    winners = top.filter((hand) => countOf(hand) === most);
  }
  const winnerIds = winners.map((hand) => hand.id);
  return { winners: winnerIds, payouts: splitPot(pot, winnerIds, turnOrder), sums };
}
