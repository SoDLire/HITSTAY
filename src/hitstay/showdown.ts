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

export function resolveShowdown(
  limit: number,
  hands: ShowdownHand[],
  pot: number,
  turnOrder: string[],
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
    const most = Math.max(...top.map((hand) => hand.cards.length));
    winners = top.filter((hand) => hand.cards.length === most);
  }
  const winnerIds = winners.map((hand) => hand.id);
  return { winners: winnerIds, payouts: splitPot(pot, winnerIds, turnOrder), sums };
}
