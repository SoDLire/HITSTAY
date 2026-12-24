export type Lang = "en" | "fr";

export type Hat = "tricorne" | "bandana" | "kasa" | "kabuto" | "none";
export type Outfit = "haori" | "leather" | "vest" | "kimono";
export type Beard = "handlebar" | "captain" | "goatee" | "stubble" | "none";
export type Accessory = "eyepatch" | "earring" | "scar" | "pipe" | "glasses" | "none";

export type Avatar = {
  skin: number;
  face: number;
  hat: Hat;
  outfit: Outfit;
  beard: Beard;
  accessory: Accessory;
  accent: string;
};

export type Card = {
  id: string;
  value: number;
};

export type Phase = "lobby" | "reveal" | "bet1" | "hitstay" | "bet2" | "showdown" | "between" | "over";

export type Badge = "CHECK" | "CALL" | "RAISE" | "FOLD" | "HIT" | "STAY" | "ALL-IN" | "REVEAL" | null;

export type Player = {
  id: string;
  name: string;
  avatar: Avatar;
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
  log: string[];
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
  standings: string[];
  seed: string;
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
  avatar: Avatar;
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
  hits: Card[];
  revealed: boolean;
  sum: number | null;
  count: number;
};

export type PublicState = {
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
  standings: string[];
  you: string | null;
};
