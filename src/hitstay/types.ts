import type { AvatarConfig } from "@/avatar/config";

/** An action refused by the rules. Its message never holds private information. */
export class RuleError extends Error {}

export type Lang = "en" | "fr";


export type Card = {
  id: string;
  value: number;
};

export type Phase = "lobby" | "reveal" | "bet1" | "hitstay" | "bet2" | "showdown" | "between" | "over";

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
  committed: number;
  acted: boolean;
  revealIndex: number | null;
  hole: Card[];
  hits: Card[];
  badge: Badge;
  seat: number;
};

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
  cap: number;
  log: string[];
  history: RoundRecord[];
  lastPayouts: Record<string, number>;
  winners: string[];
  standings: string[][];
  /** null: secure generator. A string makes the game reproducible, for tests only. */
  seed: string | null;
  /** Grows with every action, so that a stale or repeated request can be refused. */
  turn: number;
  /** True when everyone else folded: the winning hand stays hidden. */
  uncontested: boolean;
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
  committed: number;
  badge: Badge;
  seat: number;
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
  cap: number;
  log: string[];
  history: RoundRecord[];
  lastPayouts: Record<string, number>;
  winners: string[];
  standings: string[][];
  you: string | null;
};
