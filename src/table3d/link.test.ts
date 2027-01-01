import { describe, expect, it } from "vitest";
import { applyAction, createGame, publicView } from "@/hitstay/game";
import type { GameState } from "@/hitstay/types";
import { hush, show, shown, toShown } from "./link";

const STAGING = { gesture: null, since: 0, isLate: false, still: false, isLive: true, frame: { x: 0, y: 0, width: 1440, height: 810, isUnderHud: true } };
const valuesOf = (game: GameState, viewer: string) => toShown(publicView(game, viewer), STAGING).seats.map(({ cards }) => cards.map(({ value }) => value));

describe("what the scene is given", () => {
  const start = createGame([{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }]);

  it("knows no card before they are revealed, not even those of the viewer", () => {
    expect(valuesOf(start, "a").flat()).toEqual(Array(9).fill(null));
  });

  it("knows one card of each hand once they are", () => {
    const game = ["a", "b", "c"].reduce((state, id) => applyAction(state, id, { type: "reveal", index: 1 }), start);

    const values = valuesOf(game, "a");

    expect(values).toEqual(game.players.map(({ hole }) => [null, hole[1].value, null]));
  });

  it("keeps the light on the last captain standing, with nothing left to pay", () => {
    const over: GameState = { ...start, phase: "over", standings: [["b"], ["c"], ["a"]], players: start.players.map((p) => ({ ...p, eliminated: p.id !== "b" })) };

    const { seats, isSettled, payTime } = toShown(publicView(over, "a"), STAGING);

    expect(seats.filter(({ isWinner }) => isWinner).map(({ id }) => id)).toEqual(["b"]);
    expect([isSettled, payTime]).toEqual([true, 0]);
  });

  it("keeps chips in the air when the next captain answers at once", () => {
    const before = ["a", "b", "c"].reduce((state, id) => applyAction(state, id, { type: "reveal", index: 0 }), start);
    const first = applyAction(before, before.toAct!, { type: "raise", by: 4 });
    const second = applyAction(first, first.toAct!, { type: "call" });
    const flight = (id: string) => ({ id, amount: 4, isPayment: false, isAllIn: false });
    const given = (game: GameState, ids: string[]) => show(toShown(publicView(game, "a"), STAGING), ids.map(flight));

    given(before, []);
    given(first, [before.toAct!]);
    given(second, [first.toAct!]);
    given(second, [first.toAct!]);

    expect(shown.get()?.flights.map(({ id, turn }) => [id, turn])).toEqual([[before.toAct, first.turn], [first.toAct, second.turn]]);
    shown.set(null);
  });

  it("keeps no trace of a power used in secret once its captain leaves the screen", () => {
    const seats = [{ id: "a", name: "A", power: "countercurrent" as const }, { id: "b", name: "B", power: "lastWord" as const }];
    const game = createGame(seats);
    const open = ["a", "b"].reduce((state, id) => applyAction(state, id, { type: "reveal", index: 0 }), { ...game, firstId: "a" });
    const turning = (hole: number[]): GameState => ({ ...open, players: open.players.map((p) => ({ ...p, gauge: 6, hole: p.id === "a" ? hole.map((value, i) => ({ id: `a${i}`, value })) : p.hole })) });
    const sceneOf = (hole: number[]) => {
      show(toShown(publicView(applyAction(turning(hole), "a", { type: "power" }), "a"), STAGING), []);
      const before = shown.get()!.seats[0];
      hush();
      return [before, shown.get()!.seats[0]].map(({ powerAt, isLasting }) => [powerAt !== null, isLasting]);
    };

    expect(sceneOf([2, -1, 3])).toEqual([[true, true], [false, false]]);
    expect(sceneOf([-1, 2, 3])).toEqual([[true, true], [true, true]]);
  });

  it("lights nobody while the round is played", () => {
    expect(toShown(publicView(start, "a"), STAGING).seats.some(({ isWinner }) => isWinner)).toBe(false);
  });
});
