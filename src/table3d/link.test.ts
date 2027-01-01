import { describe, expect, it } from "vitest";
import { applyAction, createGame, publicView } from "@/hitstay/game";
import type { GameState } from "@/hitstay/types";
import { toShown } from "./link";

const STAGING = { gesture: null, isLate: false, still: false, isLive: true, frame: { x: 0, y: 0, width: 1440, height: 810, isUnderHud: true } };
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

  it("lights nobody while the round is played", () => {
    expect(toShown(publicView(start, "a"), STAGING).seats.some(({ isWinner }) => isWinner)).toBe(false);
  });
});
