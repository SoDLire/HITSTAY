import type { AvatarConfig } from "@/avatar/config";
import type { Power } from "./gauge";
import type { Offer } from "./powers";

/** An action refused by the rules. Its message never holds private information. */
export class RuleError extends Error {}

export type Lang = "en" | "fr";


export type Card = {
  id: string;
  value: number;
  /** Changed by a power: taken from the deck in place of another, or a −1 that counts +1. */
  mark?: "swapped" | "turned";
};

/** "tiebreak": hands are open, nothing is paid yet, and one captain may still change who wins. */
export type Phase = "lobby" | "reveal" | "bet1" | "hitstay" | "bet2" | "tiebreak" | "showdown" | "between" | "over";

export type Badge = "CHECK" | "CALL" | "RAISE" | "FOLD" | "HIT" | "STAY" | "ALL-IN" | "REVEAL" | null;

export type Player = {
  id: string;
  name: string;
  avatar: AvatarConfig;
  isBot: boolean;
  chips: number;
  eliminated: boolean;
  folded: boolean;
  stayed: boolean;
  allIn: boolean;
  /** The turn their last chip left, as long as they are all-in. Rooms saved before it was kept have none. */
  allInAt: number | null;
  committed: number;
  acted: boolean;
  revealIndex: number | null;
  hole: Card[];
  hits: Card[];
  badge: Badge;
  seat: number;
  /** null in a classic game. Rooms saved before powers existed have none of these three. */
  power: Power | null;
  /** Notches, from one round to the next and even once eliminated: only a new game empties it. */
  gauge: number;
  /** The turn their power was used: once for the whole game, whatever happens to them next. */
  powerUsedAt: number | null;
  /** The turn the whole table learned it. Later than its use when telling would have said something of a hidden hand. */
  powerToldAt: number | null;
  /** The round it was used in. */
  powerRound: number | null;
  /** The next card of the deck, seen by this captain alone until they decide. */
  peek: Card | null;
  /** Decided something this round. What the table plays for an absent captain does not count. */
  hasPlayed: boolean;
};

/** A share of the chips and the captains who may win it: one more pot each time a captain is all-in for less than the others. */
export type Pot = { amount: number; players: string[]; winners: string[] };

export type RoundRecord = {
  round: number;
  limit: number;
  ante: number;
  pot: number;
  winners: string[];
  payouts: Record<string, number>;
  players: {
    id: string;
    name: string;
    folded: boolean;
    cards: number[];
    sum: number;
    count: number;
  }[];
};

export type GameState = {
  phase: Phase;
  round: number;
  ante: number;
  limit: number;
  die: number | null;
  pot: number;
  deck: Card[];
  players: Player[];
  firstId: string;
  toAct: string | null;
  currentBet: number;
  log: string[];
  history: RoundRecord[];
  lastPayouts: Record<string, number>;
  /** Everyone who takes a pot, the main one first. */
  winners: string[];
  /** Filled at the showdown. */
  pots: Pot[];
  standings: string[][];
  /** null: secure generator. A string makes the game reproducible, for tests only. */
  seed: string | null;
  /** Grows with every action, so that a stale or repeated request can be refused. */
  turn: number;
  /** True when everyone else folded: the winning hand stays hidden. */
  uncontested: boolean;
  /** The last bets are closed: whoever holds the last word may reopen them, or keep it. */
  isLastCall: boolean;
  /** Whose hand counted one more card to break the tie for the main pot. */
  bonusId: string | null;
  rngState: number;
};

export type Action =
  | { type: "reveal"; index: number }
  | { type: "check" }
  | { type: "call" }
  | { type: "raise"; by: number }
  | { type: "fold" }
  | { type: "hit" }
  | { type: "stay" }
  /** Uses their power. `by`: the raise that goes with the last word. */
  | { type: "power"; by?: number }
  /** Keeps it, when the table waits for that answer alone. */
  | { type: "keep" }
  | { type: "continue" };

export type PublicCard = Card | null;

export type PublicPlayer = {
  id: string;
  name: string;
  avatar: AvatarConfig;
  isBot: boolean;
  chips: number;
  eliminated: boolean;
  folded: boolean;
  stayed: boolean;
  allIn: boolean;
  allInAt: number | null;
  committed: number;
  badge: Badge;
  seat: number;
  /** null in a classic game. */
  special: { power: Power; gauge: number; /** The turn the viewer learned that it was used. */ usedAt: number | null; /** It is still acting. */ isLasting: boolean } | null;
  hole: PublicCard[];
  /** The first three cards as the whole table sees them, even for the viewer's own hand. */
  shown: PublicCard[];
  hits: Card[];
  revealIndex: number | null;
  revealed: boolean;
  sum: number | null;
  count: number;
};

export type PublicState = {
  turn: number;
  raise: { min: number; max: number } | null;
  uncontested: boolean;
  phase: Phase;
  round: number;
  ante: number;
  limit: number;
  die: number | null;
  pot: number;
  deckCount: number;
  players: PublicPlayer[];
  firstId: string;
  toAct: string | null;
  currentBet: number;
  log: string[];
  history: RoundRecord[];
  lastPayouts: Record<string, number>;
  winners: string[];
  /** The main pot, then the side pots. */
  pots: Pot[];
  standings: string[][];
  /** The last bets are closed, unless the captain to act opens them again. */
  isLastCall: boolean;
  /** Whose hand counted one more card to break the tie for the main pot. */
  bonusId: string | null;
  /** The viewer's own power, when it can be used now. Nobody else is told that it could be. */
  offer: Offer | null;
  /** The next card of the deck, for the only captain who may see it. */
  peek: Card | null;
  you: string | null;
};
