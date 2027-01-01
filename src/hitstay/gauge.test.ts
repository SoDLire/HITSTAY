import { describe, expect, it } from "vitest";
import { applyAction, autoAction, createGame, publicView } from "./game";
import { GAUGE, POWERS } from "./gauge";
import type { Action, GameState } from "./types";

const IDS = ["a", "b", "c"];
const seated = () => createGame(IDS.map((id, i) => ({ id, name: id, power: POWERS[i] })), "gauge");
const play = (state: GameState, ...moves: [string, Action][]) => moves.reduce((now, [id, action]) => applyAction(now, id, action), state);
const gaugesOf = (state: GameState) => publicView(state, null).players.map((p) => p.special?.gauge ?? null);

/** Everyone has revealed, `a` speaks first, and the three hands add up to `sums`. */
function dealt(sums: number[], limit = 9, from = seated()): GameState {
  const open = IDS.reduce((state, id) => applyAction(state, id, { type: "reveal", index: 0 }), { ...from, firstId: "a" });
  return { ...open, limit, players: open.players.map((p, i) => ({ ...p, hole: [sums[i] - 2, 1, 1].map((value, n) => ({ id: `${p.id}${n}`, value })) })) };
}
const round = (type: "check" | "stay"): [string, Action][] => IDS.map((id) => [id, { type }]);
const toShowdown = (state: GameState) => play(state, ...round("check"), ...round("stay"), ...round("check"));

describe("the gauge of a captain", () => {
  it("starts empty, and is not there at all in a classic game", () => {
    expect(gaugesOf(seated())).toEqual([0, 0, 0]);
    const classic = createGame(IDS.map((id) => ({ id, name: id })), "gauge");
    expect(gaugesOf(toShowdown(dealt([8, 9, 12], 9, classic)))).toEqual([null, null, null]);
  });

  it("gains 2 for 8 out of 9, 3 for 9 out of 9, and 1 beyond the limit, once the pots are settled", () => {
    const before = play(dealt([8, 9, 12]), ...round("check"), ...round("stay"), ["a", { type: "check" }], ["b", { type: "check" }]);
    expect(gaugesOf(before)).toEqual([0, 0, 0]);
    const after = play(before, ["c", { type: "check" }]);
    expect(after.pot).toBe(0);
    expect(gaugesOf(after)).toEqual([2, 3, 1]);
  });

  it("says nothing of a hand that stays hidden: folding, or winning because the others did, is one notch", () => {
    const won = play(dealt([8, 9, 9]), ["a", { type: "fold" }], ["b", { type: "raise", by: 2 }], ["c", { type: "fold" }]);
    expect(won.uncontested).toBe(true);
    expect(gaugesOf(won)).toEqual([1, 1, 1]);
  });

  it("gives nothing to whoever decided nothing: the ante, the first card and what the table plays alone do not count", () => {
    const won = play(dealt([8, 9, 9]), ["a", { type: "fold" }], ["b", { type: "fold" }]);
    expect(gaugesOf(won)).toEqual([1, 1, 0]);
    let state = dealt([9, 9, 9]);
    while (state.phase !== "showdown") {
      const id = state.toAct!;
      state = applyAction(state, id, autoAction(state, id), id === "b");
    }
    expect(gaugesOf(state)).toEqual([3, 0, 3]);
  });

  it("stops when it is full", () => {
    const from = seated();
    const almost = { ...from, players: from.players.map((p) => ({ ...p, gauge: GAUGE.size - 1 })) };
    expect(gaugesOf(toShowdown(dealt([8, 9, 12], 9, almost)))).toEqual([6, 6, 6]);
  });

  it("is kept from round to round, once out of the game, and through a save", () => {
    const start = seated();
    const poor = { ...start, players: start.players.map((p) => (p.id === "c" ? { ...p, chips: 0, gauge: 4 } : { ...p, gauge: 4 })) };
    const ab: [string, Action][] = [["a", { type: "check" }], ["b", { type: "check" }]];
    const next = play(dealt([8, 9, 12], 9, poor), ...ab, ...round("stay"), ...ab, ["a", { type: "continue" }]);
    expect(next.players[2].eliminated).toBe(true);
    expect(gaugesOf(JSON.parse(JSON.stringify(next)) as GameState)).toEqual([6, 6, 5]);
    expect(next.players.every((p) => !p.hasPlayed)).toBe(true);
  });
});
