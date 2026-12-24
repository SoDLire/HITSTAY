import { shuffle } from "./rng";
import type { Card } from "./types";

export const CARD_COUNTS: Record<number, number> = {
  [-1]: 7,
  1: 7,
  2: 6,
  3: 5,
  4: 4,
  5: 3,
  6: 2,
  7: 1,
};

export const DIE_FACES = [5, 6, 7, 8, 9, 10, 11, 12] as const;

export function buildDeck(): Card[] {
  const cards: Card[] = [];
  for (const [raw, count] of Object.entries(CARD_COUNTS)) {
    const value = Number(raw);
    for (let i = 0; i < count; i++) {
      cards.push({ id: `${value}-${i}`, value });
    }
  }
  return cards;
}

export function shuffledDeck(rand: () => number): Card[] {
  return shuffle(buildDeck(), rand);
}

export function countValues(cards: Card[]): Record<number, number> {
  const counts: Record<number, number> = { [-1]: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  for (const card of cards) counts[card.value] = (counts[card.value] ?? 0) + 1;
  return counts;
}

export function anteForRound(round: number): number {
  return Math.floor((round - 1) / 10) + 1;
}

export function rollDie(rand: () => number): number {
  return DIE_FACES[Math.floor(rand() * DIE_FACES.length)];
}
