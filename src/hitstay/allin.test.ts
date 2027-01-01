import { describe, expect, it } from "vitest";
import { applyAction, createGame, publicView } from "./game";
import type { Action, GameState } from "./types";

const seats = ["a", "b", "c"].map((id) => ({ id, name: id }));

/** Everyone has revealed, `a` speaks first. */
function betting(chips: number[], seed = "all-in"): GameState {
  const dealt = createGame(seats, seed);
  const set = { ...dealt, firstId: "a", players: dealt.players.map((p, i) => ({ ...p, chips: chips[i] })) };
  return seats.reduce((state, { id }) => applyAction(state, id, { type: "reveal", index: 0 }), set);
}
const play = (state: GameState, ...moves: [string, Action][]) => moves.reduce((now, [id, action]) => applyAction(now, id, action), state);
const at = (state: GameState, id: string) => publicView(state, null).players.find((p) => p.id === id)!;

describe("when a captain goes all-in", () => {
  it("keeps the turn it happened, by raising or by calling, until the next round", () => {
    const raised = play(betting([30, 12, 9]), ["a", { type: "check" }], ["b", { type: "raise", by: 12 }]);
    expect(at(raised, "b").allInAt).toBe(raised.turn);

    const called = play(raised, ["c", { type: "call" }]);
    expect([at(called, "b").allInAt, at(called, "c").allInAt]).toEqual([raised.turn, called.turn]);

    const later = play(called, ["a", { type: "call" }], ["a", { type: "stay" }], ["b", { type: "stay" }], ["c", { type: "stay" }]);
    expect(later.phase).toBe("showdown");
    expect([at(later, "b").allInAt, at(later, "c").allInAt]).toEqual([raised.turn, called.turn]);

    const next = play(later, ["a", { type: "continue" }]);
    expect(next.players.filter((p) => p.chips > 0).every((p) => p.allInAt === null)).toBe(true);
  });

  it("forgets it when nobody matched: those chips were never at stake", () => {
    const short = play(betting([30, 30, 10]), ["a", { type: "raise", by: 30 }]);
    expect(at(short, "a").allInAt).toBe(short.turn);
    const closed = play(short, ["b", { type: "fold" }], ["c", { type: "call" }]);
    expect(at(closed, "a")).toMatchObject({ allIn: false, allInAt: null, chips: 20 });
    expect(at(closed, "c").allInAt).toBe(closed.turn);
  });

  it("counts an ante that takes the last chip", () => {
    const won = play(betting([30, 30, 30]), ["a", { type: "fold" }], ["b", { type: "fold" }]);
    const poor = { ...won, players: won.players.map((p) => (p.id === "b" ? { ...p, chips: 1 } : p)) };
    const next = play(poor, ["a", { type: "continue" }]);
    expect(at(next, "b").allInAt).toBe(next.turn);
  });

  it("reads rooms saved before it was kept", () => {
    const old = JSON.parse(JSON.stringify(betting([30, 12, 9]), (key, value) => (key === "allInAt" ? undefined : value))) as GameState;
    expect(at(old, "b").allInAt).toBeNull();
  });
});
