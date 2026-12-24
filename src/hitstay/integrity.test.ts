import { describe, expect, it } from "vitest";
import { chooseAiAction, buildAiView } from "./ai";
import { applyAction, createGame, legalActions, publicView, raiseBounds } from "./game";
import { mulberry32 } from "./rng";
import { resolveShowdown, splitPot } from "./showdown";
import type { Action, GameState } from "./types";

function table(count: number, seed = "integrity"): GameState {
  return createGame(Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `P${i}` })), seed);
}

function toBetting(state: GameState): GameState {
  return state.players.reduce((next, player) => applyAction(next, player.id, { type: "reveal", index: 0 }), state);
}

const hand = (id: string, seat: number, cards: number[]) => ({ id, seat, cards });

describe("acceptance examples", () => {
  it("R05 splits the pot when every hand is over the limit", () => {
    const hands = [hand("A", 0, [6, 5, 2]), hand("B", 1, [6, 5, 3]), hand("C", 2, [7, 5, 3])];
    expect(resolveShowdown(12, hands, 30, ["A", "B", "C"]).payouts).toEqual({ A: 10, B: 10, C: 10 });
  });

  it("R07 keeps only the best card count on a tied total", () => {
    const hands = [hand("A", 0, [4, 3, 1]), hand("B", 1, [5, 2, 1, -1, 1]), hand("C", 2, [6, 5, 2])];
    expect(resolveShowdown(8, hands, 9, ["A", "B", "C"]).winners).toEqual(["B"]);
  });

  it("R08 hands the odd chip to the first winner in turn order", () => {
    expect(splitPot(11, ["A", "B"], ["A", "B", "C"])).toEqual({ A: 6, B: 5 });
  });
});

describe("free raise amounts", () => {
  it("lets a player raise by 10 at once", () => {
    const state = toBetting(table(3));
    const actor = state.toAct!;
    const next = applyAction(state, actor, { type: "raise", by: 10 });
    expect(next.currentBet).toBe(state.currentBet + 10);
    expect(next.pot).toBe(state.pot + 10);
  });

  it("offers every amount up to the shortest active stack", () => {
    const state = toBetting(table(3));
    expect(raiseBounds(state, state.toAct!)).toEqual({ min: 1, max: 29 });
    const next = applyAction(state, state.toAct!, { type: "raise", by: 29 });
    expect(next.players.find((p) => p.id === state.toAct)!.chips).toBe(0);
    expect(raiseBounds(next, next.toAct!)).toBeNull();
    expect(legalActions(next, next.toAct!)).not.toContain("raise");
  });

  it("caps the raise on the poorest player still in the hand", () => {
    const state = toBetting(table(3));
    const poor = state.players.find((p) => p.id !== state.toAct)!;
    const short: GameState = { ...state, players: state.players.map((p) => (p.id === poor.id ? { ...p, chips: 4 } : p)) };
    expect(raiseBounds(short, short.toAct!)).toEqual({ min: 1, max: 4 });
    expect(() => applyAction(short, short.toAct!, { type: "raise", by: 5 })).toThrow();
  });

  it.each([undefined, Number.NaN, "10", 1.5, 0, -3, Infinity])("rejects the invalid raise %s", (by) => {
    const state = toBetting(table(2));
    expect(() => applyAction(state, state.toAct!, { type: "raise", by } as Action)).toThrow();
  });
});

describe("hidden information", () => {
  it.each([undefined, 0.5, "1", -1, 3])("rejects the invalid reveal index %s", (index) => {
    expect(() => applyAction(table(2), "p0", { type: "reveal", index } as Action)).toThrow();
  });

  it("hides an early reveal until every player has chosen", () => {
    const state = applyAction(table(3), "p1", { type: "reveal", index: 1 });
    const seen = publicView(state, "p0").players[1];
    expect(seen.hole).toEqual([null, null, null]);
    expect(seen.sum).toBeNull();
    expect(seen.revealed).toBe(true);
    expect(publicView(state, "p1").players[1].hole[1]).not.toBeNull();
    const opened = toBetting(table(3));
    expect(publicView(opened, "p0").players[1].hole[0]).not.toBeNull();
  });

  it("never shows the winning hand when everyone else folded", () => {
    const state = toBetting(table(2));
    const loser = state.toAct!;
    const done = applyAction(state, loser, { type: "fold" });
    const winner = publicView(done, loser).players.find((p) => p.id !== loser)!;
    expect(winner.hole.slice(1)).toEqual([null, null]);
  });

  it("does not expose the seed, the generator state or the deck", () => {
    const payload = JSON.stringify(publicView(table(2), "p0"));
    for (const secret of ["seed", "rngState", "\"deck\""]) expect(payload).not.toContain(secret);
  });

  it("draws from the secure generator when no seed is given", () => {
    const seats = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
    const states = Array.from({ length: 6 }, () => createGame(seats));
    expect(states.every((s) => s.seed === null)).toBe(true);
    expect(new Set(states.map((s) => s.deck.map((c) => c.id).join())).size).toBe(6);
  });
});

describe("end of game", () => {
  it("ranks simultaneous eliminations as a tie", () => {
    const state = table(3);
    const broke: GameState = { ...state, phase: "showdown", pot: 0, players: state.players.map((p) => ({ ...p, chips: p.id === "p2" ? 90 : 0 })) };
    const over = applyAction(broke, "p2", { type: "continue" });
    expect(over.phase).toBe("over");
    expect(over.standings).toEqual([["p2"], ["p0", "p1"]]);
  });
});

describe("complete games", () => {
  it.each([2, 3, 4, 5, 6])("conserves chips and cards with %i players", (count) => {
    for (let game = 0; game < 6; game++) {
      const rand = mulberry32(game * 977 + count);
      let state = table(count, `sim-${count}-${game}`);
      expect(state.deck).toHaveLength(35 - 3 * count);
      let guard = 0;
      while (state.phase !== "over") {
        if (guard++ > 9000) throw new Error("endless game");
        const chips = state.players.reduce((sum, p) => sum + p.chips, 0) + state.pot;
        if (chips !== 30 * count || state.players.some((p) => p.chips < 0)) throw new Error("chips lost");
        if (state.phase === "showdown") {
          state = applyAction(state, "p0", { type: "continue" });
          continue;
        }
        const inHand = state.players.filter((p) => !p.eliminated);
        const ids = [...state.deck, ...inHand.flatMap((p) => [...p.hole, ...p.hits])].map((c) => c.id);
        if (new Set(ids).size !== 35 || ids.length !== 35) throw new Error("cards lost");
        const actor = state.phase === "reveal" ? inHand.find((p) => p.revealIndex == null)!.id : state.toAct!;
        const action = chooseAiAction(buildAiView(state, actor), rand);
        state = applyAction(state, actor, action);
      }
    }
  });
});
