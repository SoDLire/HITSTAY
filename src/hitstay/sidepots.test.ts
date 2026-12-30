import { describe, expect, it } from "vitest";
import { buildAiView, chooseAiAction, LEVELS } from "./ai";
import { applyAction, createGame, legalActions, publicView, raiseBounds } from "./game";
import { mulberry32 } from "./rng";
import { potsOf } from "./showdown";
import type { Action, GameState } from "./types";

/** Opens the first betting with p0 to act; `chips` are what each captain holds once the ante of 1 is paid. */
function betting(chips: number[], hands?: number[][]): GameState {
  let game = createGame(chips.map((_, i) => ({ id: `p${i}`, name: `P${i}` })), "side");
  game = {
    ...game, firstId: "p0", limit: 8,
    players: game.players.map((p, i) => ({ ...p, chips: chips[i], allIn: chips[i] === 0, hole: hands ? hands[i].map((value, k) => ({ id: `${i}-${k}`, value })) : p.hole })),
  };
  return chips.reduce((next, _, i) => applyAction(next, `p${i}`, { type: "reveal", index: 0 }), game);
}
const play = (game: GameState, ...moves: [string, Action][]) => moves.reduce((next, [id, action]) => applyAction(next, id, action), game);
const stayAll = (game: GameState) => {
  let next = game;
  while (next.phase === "hitstay") next = applyAction(next, next.toAct!, { type: "stay" });
  return next;
};
const chipsOf = (game: GameState) => game.players.map((p) => p.chips);
const raise = (by: number): Action => ({ type: "raise", by });
const call: Action = { type: "call" };
const check: Action = { type: "check" };
const fold: Action = { type: "fold" };
// Limit 8: totals of 8, 7 and 4.
const [BEST, SECOND, WORST] = [[4, 3, 1], [4, 2, 1], [2, 1, 1]];

describe("captains without chips do not stop the others", () => {
  it("still opens both rounds of betting when one captain is all-in from the ante", () => {
    let game = betting([20, 0, 20]);
    expect(game.phase).toBe("bet1");
    game = stayAll(play(game, ["p0", raise(5)], ["p2", call]));
    expect(game.phase).toBe("bet2");
    expect(legalActions(game, "p0")).toContain("raise");
  });

  it("lets a captain bet as much as a rival can match, not only the poorest", () => {
    expect(raiseBounds(betting([20, 3, 12]), "p0")).toEqual({ min: 1, max: 12 });
    expect(raiseBounds(betting([5, 3, 12]), "p0")).toEqual({ min: 1, max: 5 });
  });

  it("lets a short captain call with everything left, without a debt", () => {
    const game = play(betting([20, 3, 20]), ["p0", raise(10)], ["p1", call]);
    const short = game.players[1];
    expect([short.chips, short.committed, short.allIn, short.badge]).toEqual([0, 4, true, "ALL-IN"]);
    expect(game.toAct).toBe("p2");
  });

  it("closes the bets once fewer than two captains have chips", () => {
    const game = play(betting([20, 3]), ["p0", raise(3)], ["p1", call]);
    expect(stayAll(game).phase).toBe("showdown");
    expect(betting([20, 0]).phase).toBe("hitstay");
  });
});

describe("side pots", () => {
  it("gives the main pot to the short captain and the side pot to the next best", () => {
    let game = play(betting([20, 3, 20], [SECOND, BEST, WORST]), ["p0", raise(10)], ["p1", call], ["p2", call]);
    expect(publicView(game, "p0").pots.map((pot) => pot.amount)).toEqual([12, 14]);
    game = play(stayAll(game), ["p0", check], ["p2", check]);
    expect(game.phase).toBe("showdown");
    expect(game.pots.map(({ amount, winners }) => [amount, winners])).toEqual([[12, ["p1"]], [14, ["p0"]]]);
    expect(game.lastPayouts).toEqual({ p1: 12, p0: 14 });
    expect(game.winners).toEqual(["p1", "p0"]);
    expect(chipsOf(game)).toEqual([24, 12, 10]);
  });

  it("gives everything to a rich captain with the best hand", () => {
    const game = play(stayAll(play(betting([20, 3, 20], [BEST, SECOND, WORST]), ["p0", raise(10)], ["p1", call], ["p2", call])), ["p0", check], ["p2", check]);
    expect(game.winners).toEqual(["p0"]);
    expect(game.lastPayouts).toEqual({ p0: 26 });
  });

  it("returns the part of a bet that nobody matched", () => {
    const game = play(betting([20, 3, 20], [WORST, BEST, SECOND]), ["p0", raise(10)], ["p1", call], ["p2", fold]);
    const bettor = game.players[0];
    expect([bettor.chips, bettor.committed, bettor.allIn]).toEqual([17, 4, false]);
    expect(game.pot).toBe(9);
    const end = stayAll(game);
    expect(end.phase).toBe("showdown");
    expect(chipsOf(end)).toEqual([17, 9, 20]);
  });

  it("keeps the chips of a folded captain in the pots", () => {
    const pots = potsOf([
      { id: "a", committed: 4, allIn: true, folded: false, eliminated: false },
      { id: "b", committed: 11, allIn: false, folded: false, eliminated: false },
      { id: "c", committed: 11, allIn: false, folded: false, eliminated: false },
      { id: "d", committed: 7, allIn: false, folded: true, eliminated: false },
    ]);
    expect(pots).toEqual([{ amount: 16, players: ["a", "b", "c"], winners: [] }, { amount: 17, players: ["b", "c"], winners: [] }]);
  });

  it("splits each pot on its own when every hand is over the limit", () => {
    const over = [6, 4, 3];
    const game = play(stayAll(play(betting([20, 3, 20], [over, over, over]), ["p0", raise(10)], ["p1", call], ["p2", call])), ["p0", check], ["p2", check]);
    expect(game.lastPayouts).toEqual({ p0: 11, p1: 4, p2: 11 });
  });
});

describe("uneven tables", () => {
  /** Any legal move, with big bets often enough to build several side pots. */
  function anyMove(state: GameState, id: string, rand: () => number): Action {
    const legal = legalActions(state, id);
    const type = legal[Math.floor(rand() * legal.length)];
    if (type === "reveal") return { type, index: Math.floor(rand() * 3) };
    if (type === "raise") return { type, by: 1 + Math.floor(rand() * raiseBounds(state, id)!.max) };
    return { type } as Action;
  }

  it.each([2, 3, 4, 5, 6])("never loses a chip, whatever %i captains play", { timeout: 20_000 }, (count) => {
    let deepest = 0;
    for (let seed = 0; seed < 16; seed++) {
      const rand = mulberry32(seed);
      let state = createGame(Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `P${i}` })), `any-${seed}`);
      for (let step = 0; state.phase !== "over" && step < 3000; step++) {
        const chips = state.players.reduce((sum, p) => sum + p.chips, 0) + state.pot;
        if (chips !== 30 * count || state.players.some((p) => p.chips < 0)) throw new Error(`chips lost, seed ${seed}`);
        const inPots = publicView(state, null).pots.reduce((sum, pot) => sum + pot.amount, 0);
        if (state.phase !== "showdown" && inPots !== state.pot) throw new Error(`pots do not add up, seed ${seed}`);
        if (state.phase === "showdown") {
          deepest = Math.max(deepest, state.pots.length);
          state = applyAction(state, "p0", { type: "continue" });
          continue;
        }
        const id = state.phase === "reveal" ? state.players.find((p) => !p.eliminated && p.revealIndex === null)!.id : state.toAct!;
        state = applyAction(state, id, anyMove(state, id, rand));
      }
    }
    expect(deepest).toBeGreaterThanOrEqual(Math.min(count - 1, 3));
  });

  it.each(LEVELS)("%s only plays legal moves with uneven chips", (level) => {
    const rand = mulberry32(5);
    for (let hand = 0; hand < 25; hand++) {
      let state = betting([1, 4, 12, 40].map((most) => Math.floor(rand() * (most + 1))));
      while (state.phase !== "showdown") {
        const id = state.toAct!;
        const action = chooseAiAction(buildAiView(state, id), rand, level);
        expect(legalActions(state, id)).toContain(action.type);
        state = applyAction(state, id, action);
      }
    }
  });
});
