import { CARD_COUNTS } from "./deck";
import { drawKnown, powerMove } from "./aiPowers";
import { applyAction } from "./game";
import { reachOf } from "./hands";
import { offerTo, type Offer } from "./powers";
import { shuffle } from "./rng";
import { resolveShowdown } from "./showdown";
import type { Action, Card, GameState, Player, PublicState } from "./types";

/** From the easiest crew to the hardest. They all follow the same rules and none ever sees a private card. */
export const LEVELS = ["deckhand", "sailor", "captain"] as const;
export type Level = (typeof LEVELS)[number];

export type AiView = {
  selfId: string;
  phase: GameState["phase"];
  limit: number;
  pot: number;
  deckCount: number;
  currentBet: number;
  /** The highest total this captain can bet. */
  cap: number;
  toAct: string | null;
  /** Their own power, if they can use it now. */
  offer: Offer | null;
  /** The table waits for that answer alone. */
  isWaiting: boolean;
  /** The next card, if they have looked at it. */
  peek: number | null;
  me: {
    chips: number;
    committed: number;
    hole: number[];
    hits: number[];
    stayed: boolean;
  };
  opponents: {
    id: string;
    chips: number;
    committed: number;
    folded: boolean;
    stayed: boolean;
    publicValues: number[];
    hits: number[];
  }[];
  visibleCounts: Record<number, number>;
};

/** What is printed on the card, whatever a power makes of it: that is what is no longer in the deck. */
const printed = (card: Card): number => (card.mark === "turned" ? -1 : card.value);

export function buildAiView(state: GameState, selfId: string): AiView {
  const me = state.players.find((p) => p.id === selfId)!;
  const visible: number[] = [];
  const opponents = state.players
    .filter((p) => p.id !== selfId && !p.eliminated)
    .map((p) => {
      // Not before the whole table sees it.
      const shown = state.phase !== "reveal" && p.revealIndex != null ? p.hole.slice(p.revealIndex, p.revealIndex + 1) : [];
      const revealed = shown.map((c) => c.value);
      const hits = p.hits.map((c) => c.value);
      visible.push(...[...shown, ...p.hits].map(printed));
      return {
        id: p.id,
        chips: p.chips,
        committed: p.committed,
        folded: p.folded,
        stayed: p.stayed,
        publicValues: revealed,
        hits,
      };
    });
  visible.push(...[...me.hole, ...me.hits].map(printed), ...(me.peek ? [printed(me.peek)] : []));
  const visibleCounts: Record<number, number> = { [-1]: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  for (const value of visible) visibleCounts[value] += 1;
  return {
    selfId,
    phase: state.phase,
    limit: state.limit,
    pot: state.pot,
    deckCount: state.deck.length,
    currentBet: state.currentBet,
    cap: reachOf(state, selfId),
    toAct: state.toAct,
    offer: offerTo(state, selfId),
    isWaiting: Boolean(state.isLastCall) || state.phase === "tiebreak",
    peek: me.peek?.value ?? null,
    me: {
      chips: me.chips,
      committed: me.committed,
      hole: me.hole.map((c) => c.value),
      hits: me.hits.map((c) => c.value),
      stayed: me.stayed,
    },
    opponents,
    visibleCounts,
  };
}

function remaining(view: AiView, value: number): number {
  return Math.max(0, (CARD_COUNTS[value] ?? 0) - (view.visibleCounts[value] ?? 0));
}

function unseen(view: AiView): number {
  return Object.keys(CARD_COUNTS).reduce((sum, key) => sum + remaining(view, Number(key)), 0);
}

function mySum(view: AiView): number {
  return [...view.me.hole, ...view.me.hits].reduce((a, b) => a + b, 0);
}

/** What it costs to stay in: never more than what is left. */
function owed(view: AiView): number {
  return Math.min(view.currentBet - view.me.committed, view.me.chips);
}

function strength(view: AiView): number {
  const sum = mySum(view);
  if (sum > view.limit) {
    const minus = remaining(view, -1) / Math.max(1, unseen(view));
    return 0.18 + minus * 0.4;
  }
  return 0.35 + (sum / Math.max(1, view.limit)) * 0.55;
}

/** Usually a small raise, sometimes a bold one, never above what a rival can match. */
function raiseSize(view: AiView, power: number, rand: () => number): number {
  const room = view.cap - view.currentBet;
  const share = rand() < 0.2 ? 0.5 : 0.18;
  return Math.max(1, Math.min(room, Math.round(room * share * power * (0.5 + rand()))));
}

/** The deckhand plays by feel: draws a lot, seldom folds, never counts. */
function playByFeel(view: AiView, rand: () => number): Action {
  if (view.phase === "reveal") {
    let best = 0;
    let bestScore = -99;
    view.me.hole.forEach((value, index) => {
      const score = value === -1 ? 2 : value;
      if (score > bestScore) {
        bestScore = score;
        best = index;
      }
    });
    return { type: "reveal", index: best };
  }
  if (view.phase === "hitstay") {
    const sum = mySum(view);
    const cards = view.me.hole.length + view.me.hits.length;
    const minusChance = remaining(view, -1) / Math.max(1, unseen(view));
    if (view.deckCount <= 0 || cards >= 6) return { type: "stay" };
    if (sum > view.limit) {
      if (sum - view.limit === 1 && minusChance >= 0.12 && cards < 5) return { type: "hit" };
      return { type: "stay" };
    }
    if (sum === view.limit) return rand() < 0.12 && cards < 5 ? { type: "hit" } : { type: "stay" };
    if (sum >= view.limit - 1) return rand() < 0.28 ? { type: "hit" } : { type: "stay" };
    if (sum >= view.limit - 3) return rand() < 0.62 ? { type: "hit" } : { type: "stay" };
    return { type: "hit" };
  }
  if (view.phase === "bet1" || view.phase === "bet2") {
    const need = owed(view);
    const power = strength(view);
    if (need > 0 && power < 0.32 && need > Math.max(2, view.me.chips * 0.25)) return { type: "fold" };
    if (need <= 0) {
      if (power > 0.72 && view.currentBet < view.cap && view.me.chips > 1 && rand() < 0.55) return { type: "raise", by: raiseSize(view, power, rand) };
      return { type: "check" };
    }
    if (power > 0.78 && view.currentBet < view.cap && view.me.chips > need + 1 && rand() < 0.5) return { type: "raise", by: raiseSize(view, power, rand) };
    return { type: "call" };
  }
  return { type: "stay" };
}

/** What makes a counting opponent: how many deals it imagines, and how often it dares to bluff. */
const SKILL = { sailor: { deals: 90, bluff: 0 }, captain: { deals: 160, bluff: 0.16 } };
const HOLE_CARDS = 3;
const HIGHEST_CARD = Math.max(...Object.keys(CARD_COUNTS).map(Number));
/** Below the limit by this much, nearly everyone draws again. */
const FAR = 3;
const total = (cards: number[]) => cards.reduce((sum, value) => sum + value, 0);

/** How an imagined captain draws: until the hand is close to the limit. */
function drawOut(cards: number[], limit: number, deck: number[]): number[] {
  const hand = [...cards];
  while (deck.length && hand.length < 7 && total(hand) <= limit - FAR) hand.push(deck.pop()!);
  return hand;
}

/** Deals a rival's hidden cards, again if needed, until they agree with what that rival did: stop drawing, or raise. */
function dealRival(rival: AiView["opponents"][number], view: AiView, deck: number[], rand: () => number): number[] {
  const known = [...rival.publicValues, ...rival.hits];
  const missing = HOLE_CARDS - rival.publicValues.length;
  const hasStopped = rival.stayed || view.phase === "bet2";
  const hasRaised = view.currentBet > view.me.committed && rival.committed === view.currentBet && rand() < 0.75;
  const isLikely = (sum: number) => (!hasStopped || sum > view.limit - FAR) && (!hasRaised || !hasStopped || sum <= view.limit);
  const last = deck.length - missing;
  for (let attempt = 0; attempt < 10; attempt++) {
    const start = Math.min(attempt * missing, last);
    if (attempt < 9 && start < last && !isLikely(total([...known, ...deck.slice(start, start + missing)]))) continue;
    return [...known, ...deck.splice(start, missing)];
  }
  return known;
}

/** My usual share of the pot when `mine` meets hands dealt from the cards nobody has shown yet. */
function expectedShare(view: AiView, mine: number[], canDraw: boolean, deals: number, rand: () => number): number {
  const hidden = Object.keys(CARD_COUNTS).flatMap((key) => Array<number>(remaining(view, Number(key))).fill(Number(key)));
  const rivals = view.opponents.filter((o) => !o.folded);
  const isDrawOver = view.phase === "bet2";
  let won = 0;
  for (let deal = 0; deal < deals; deal++) {
    const deck = shuffle(hidden, rand);
    const hands = rivals.map((rival, seat) => {
      const cards = dealRival(rival, view, deck, rand);
      return { id: rival.id, seat, cards: isDrawOver || rival.stayed ? cards : drawOut(cards, view.limit, deck) };
    });
    hands.push({ id: view.selfId, seat: hands.length, cards: canDraw ? drawOut(mine, view.limit, deck) : mine });
    const { winners } = resolveShowdown(view.limit, hands, 0, []);
    if (winners.includes(view.selfId)) won += 1 / winners.length;
  }
  return won / deals;
}

/** Draws only when an average next card leaves a better share of the pot than the hand as it is. */
function drawOrStay(view: AiView, deals: number, rand: () => number): Action {
  if (view.deckCount <= 0) return { type: "stay" };
  const mine = [...view.me.hole, ...view.me.hits];
  if (total(mine) + HIGHEST_CARD <= view.limit) return { type: "hit" };
  const asIs = expectedShare(view, mine, false, deals, rand);
  const cards = Object.keys(CARD_COUNTS).map(Number).filter((value) => remaining(view, value) > 0);
  const perCard = Math.ceil(deals / 2);
  const drawn = cards.reduce((sum, value) => sum + (remaining(view, value) / unseen(view)) * expectedShare(view, [...mine, value], true, perCard, rand), 0);
  return { type: drawn > asIs ? "hit" : "stay" };
}

function betByCounting(view: AiView, { deals, bluff }: { deals: number; bluff: number }, rand: () => number): Action {
  const need = owed(view);
  const rivals = view.opponents.filter((o) => !o.folded).length;
  const fair = 1 / (rivals + 1);
  const isEarly = view.phase === "bet1";
  const share = expectedShare(view, [...view.me.hole, ...view.me.hits], isEarly, deals, rand);
  const room = view.cap - view.currentBet;
  // Chips bet above my own total belong to a side pot I cannot win.
  const outOfReach = view.opponents.reduce((sum, o) => sum + Math.max(0, o.committed - view.me.committed - Math.max(0, need)), 0);
  const raise = (part: number): Action => ({ type: "raise", by: Math.max(1, Math.min(room, Math.round(view.pot * part))) });

  if (room >= 1 && share > Math.min(0.85, fair * 1.5) && rand() < (isEarly ? 0.45 : 0.8)) return raise(isEarly ? 0.3 : 0.3 + share * 0.4);
  if (need <= 0) return room >= 1 && share < fair && rand() < bluff ? raise(0.6) : { type: "check" };
  return share < need / (view.pot + need - outOfReach) ? { type: "fold" } : { type: "call" };
}

/** Shows the card that says the least: the one closest to the average of the hand. */
function discreetReveal(hole: number[]): Action {
  const middle = total(hole) / hole.length;
  const index = hole.reduce((best, value, i) => (Math.abs(value - middle) < Math.abs(hole[best] - middle) ? i : best), 0);
  return { type: "reveal", index };
}

export function chooseAiAction(view: AiView, rand: () => number, level: Level = "deckhand"): Action {
  const power = powerMove(view, rand);
  if (power) return power;
  if (view.phase === "hitstay" && view.peek !== null) return drawKnown(view, view.peek);
  if (level === "deckhand") return playByFeel(view, rand);
  const skill = SKILL[level];
  if (view.phase === "reveal") return level === "captain" ? discreetReveal(view.me.hole) : playByFeel(view, rand);
  if (view.phase === "hitstay") return drawOrStay(view, skill.deals, rand);
  return betByCounting(view, skill, rand);
}

/** One move of a bot. What it does in secret comes with the move that follows: a longer silence would tell the table. */
export function playBot(state: GameState, id: string, rand: () => number, level: Level): GameState {
  const move = (now: GameState) => applyAction(now, id, chooseAiAction(buildAiView(now, id), rand, level));
  const next = move(state);
  return next.turn === state.turn ? move(next) : next;
}

export function assertAiBlind(view: AiView): void {
  for (const opp of view.opponents) {
    if ("hole" in opp) throw new Error("AI saw a private hand");
  }
}

export function botPlayer(state: GameState, id: string): Player | undefined {
  return state.players.find((p) => p.id === id);
}

export function publicHasHiddenLeak(view: PublicState, viewerId: string): boolean {
  return view.players.some((player) => {
    if (player.id === viewerId || player.folded) return false;
    if (view.phase === "showdown" || view.phase === "between" || view.phase === "over") return false;
    return player.hole.some((card, index) => card != null && player.hole[index] != null && !player.revealed);
  });
}
