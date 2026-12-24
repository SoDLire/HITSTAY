import { CARD_COUNTS } from "./deck";
import type { Action, GameState, Player, PublicState } from "./types";

export type AiView = {
  selfId: string;
  phase: GameState["phase"];
  limit: number;
  pot: number;
  deckCount: number;
  currentBet: number;
  cap: number;
  toAct: string | null;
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
    publicValues: number[];
    hits: number[];
  }[];
  visibleCounts: Record<number, number>;
};

export function buildAiView(state: GameState, selfId: string): AiView {
  const me = state.players.find((p) => p.id === selfId)!;
  const visible: number[] = [];
  const opponents = state.players
    .filter((p) => p.id !== selfId && !p.eliminated)
    .map((p) => {
      const revealed = p.revealIndex != null ? [p.hole[p.revealIndex]?.value].filter((v): v is number => v != null) : [];
      const hits = p.hits.map((c) => c.value);
      visible.push(...revealed, ...hits);
      return {
        id: p.id,
        chips: p.chips,
        committed: p.committed,
        folded: p.folded,
        publicValues: revealed,
        hits,
      };
    });
  const mine = [...me.hole, ...me.hits].map((c) => c.value);
  visible.push(...mine);
  const visibleCounts: Record<number, number> = { [-1]: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  for (const value of visible) visibleCounts[value] += 1;
  return {
    selfId,
    phase: state.phase,
    limit: state.limit,
    pot: state.pot,
    deckCount: state.deck.length,
    currentBet: state.currentBet,
    cap: state.cap,
    toAct: state.toAct,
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

function strength(view: AiView): number {
  const sum = mySum(view);
  if (sum > view.limit) {
    const minus = remaining(view, -1) / Math.max(1, unseen(view));
    return 0.18 + minus * 0.4;
  }
  return 0.35 + (sum / Math.max(1, view.limit)) * 0.55;
}

/** Usually a small raise, sometimes a bold one, never above the table cap. */
function raiseSize(view: AiView, power: number, rand: () => number): number {
  const room = view.cap - view.currentBet;
  const share = rand() < 0.2 ? 0.5 : 0.18;
  return Math.max(1, Math.min(room, Math.round(room * share * power * (0.5 + rand()))));
}

export function chooseAiAction(view: AiView, rand: () => number): Action {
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
    const need = view.currentBet - view.me.committed;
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
