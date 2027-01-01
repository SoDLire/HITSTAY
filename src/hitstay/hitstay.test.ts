import { describe, expect, it } from "vitest";
import { assertAiBlind, buildAiView } from "./ai";
import { CARD_COUNTS, buildDeck, countValues } from "./deck";
import { applyAction, createGame, publicView, startRound } from "./game";
import { handSum } from "./hands";
import { resolveShowdown, splitPot } from "./showdown";
import type { GameState } from "./types";

function hand(id: string, seat: number, cards: number[]) {
  return { id, seat, cards };
}

describe("showdown", () => {
  it("awards the higher valid total under the limit", () => {
    const result = resolveShowdown(8, [hand("A", 0, [4, 5, -1]), hand("B", 1, [3, 2, 2])], 10, ["A", "B"]);
    expect(result.winners).toEqual(["A"]);
  });

  it("excludes a bust when another hand is valid", () => {
    const nine = resolveShowdown(8, [hand("A", 0, [5, 3, 1]), hand("B", 1, [3, 2, 1])], 10, ["A", "B"]);
    expect(nine.sums.A).toBe(9);
    expect(nine.winners).toEqual(["B"]);
    const alt = resolveShowdown(8, [hand("A", 0, [4, 4, 1]), hand("B", 1, [3, 2, 1])], 10, ["A", "B"]);
    expect(alt.winners).toEqual(["B"]);
  });

  it("breaks a sum tie with the most cards", () => {
    const result = resolveShowdown(8, [hand("A", 0, [4, 3, 1]), hand("B", 1, [3, 3, 1, 1])], 10, ["A", "B"]);
    expect(result.winners).toEqual(["B"]);
  });

  it("splits when sum and card count both tie", () => {
    const result = resolveShowdown(8, [hand("A", 0, [4, 3, 1]), hand("B", 1, [5, 2, 1])], 10, ["A", "B"]);
    expect(result.winners.sort()).toEqual(["A", "B"]);
    expect(result.payouts.A + result.payouts.B).toBe(10);
  });

  it("splits when every active hand exceeds the limit", () => {
    const result = resolveShowdown(12, [hand("A", 0, [7, 6]), hand("B", 1, [7, 5, 3])], 10, ["A", "B"]);
    expect(result.sums.A).toBe(13);
    expect(result.sums.B).toBe(15);
    expect(result.winners.sort()).toEqual(["A", "B"]);
  });

  it("splits a three-way bust evenly", () => {
    const result = resolveShowdown(
      12,
      [hand("A", 0, [7, 6]), hand("B", 1, [7, 6, 1]), hand("C", 2, [7, 5, 3])],
      30,
      ["A", "B", "C"],
    );
    expect(result.payouts).toEqual({ A: 10, B: 10, C: 10 });
  });

  it("gives remainder chips one by one from the first player", () => {
    const payouts = splitPot(5, ["B", "C"], ["A", "B", "C"]);
    expect(payouts).toEqual({ B: 3, C: 2 });
  });
});

describe("deck and continuation", () => {
  it("builds exactly 35 cards with the specified counts", () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(35);
    expect(countValues(deck)).toEqual(CARD_COUNTS);
    expect(new Set(deck.map((c) => c.id)).size).toBe(35);
  });

  it("lets a player hit after exceeding the limit and recover with -1", () => {
    let state = createGame(
      [
        { id: "A", name: "A" },
        { id: "B", name: "B" },
      ],
      "over-limit",
    );
    state = applyAction(state, "A", { type: "reveal", index: 0 });
    state = applyAction(state, "B", { type: "reveal", index: 0 });
    while (state.phase === "bet1") {
      const actor = state.toAct!;
      const player = state.players.find((p) => p.id === actor)!;
      state = applyAction(state, actor, player.committed === state.currentBet ? { type: "check" } : { type: "call" });
    }
    expect(state.phase).toBe("hitstay");
    state.limit = 8;
    const actor = state.toAct!;
    const player = state.players.find((p) => p.id === actor)!;
    player.hole = [
      { id: "x1", value: 5 },
      { id: "x2", value: 3 },
      { id: "x3", value: 1 },
    ];
    player.hits = [];
    expect(handSum(player)).toBe(9);
    state.deck = [{ id: "minus", value: -1 }, ...state.deck];
    state = applyAction(state, actor, { type: "hit" });
    const after = state.players.find((p) => p.id === actor)!;
    expect(handSum(after)).toBe(8);
    expect(after.stayed).toBe(false);
    expect(state.phase === "hitstay" || state.phase === "bet2").toBe(true);
  });

  it("rebuilds a full 35-card deck each round", () => {
    const state = createGame(
      [
        { id: "A", name: "A" },
        { id: "B", name: "B" },
      ],
      "reset",
    );
    const dealt = state.players.reduce((n, p) => n + p.hole.length, 0);
    expect(state.deck.length + dealt).toBe(35);
    startRound(state);
    const dealtAgain = state.players.reduce((n, p) => n + p.hole.length, 0);
    expect(state.deck.length + dealtAgain).toBe(35);
    expect(countValues([...state.deck, ...state.players.flatMap((p) => p.hole)])).toEqual(CARD_COUNTS);
  });
});

describe("privacy", () => {
  it("never serializes another player's unrevealed cards", () => {
    const state = createGame(
      [
        { id: "A", name: "A" },
        { id: "B", name: "B" },
      ],
      "privacy",
    );
    const view = publicView(state, "A");
    const other = view.players.find((p) => p.id === "B")!;
    const hiddenIds = state.players.find((p) => p.id === "B")!.hole.map((c) => c.id);
    const payload = JSON.stringify(view);
    for (const id of hiddenIds) expect(payload.includes(id)).toBe(false);
    expect(other.hole.every((card) => card == null)).toBe(true);
    const ai = buildAiView(state, "A");
    assertAiBlind(ai);
    expect(JSON.stringify(ai)).not.toContain(hiddenIds[0]);
  });
});

function forceReveal(state: GameState): GameState {
  let next = state;
  for (const player of next.players) {
    if (!player.eliminated && player.revealIndex == null) next = applyAction(next, player.id, { type: "reveal", index: 0 });
  }
  return next;
}

describe("table flow", () => {
  it("opens betting only after every player has chosen a card", () => {
    let state = createGame(
      [
        { id: "A", name: "A" },
        { id: "B", name: "B" },
      ],
      "flow",
    );
    state = applyAction(state, "A", { type: "reveal", index: 1 });
    expect(state.phase).toBe("reveal");
    state = forceReveal(state);
    expect(state.phase).toBe("bet1");
  });
});
