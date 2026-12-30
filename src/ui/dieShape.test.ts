import { describe, expect, it } from "vitest";
import { seenFaces, VALUES } from "./dieShape";

const frontOf = (limit: number, angle: number) => seenFaces(limit, angle).at(-1)!;

describe("the die", () => {
  it.each(VALUES)("lands on %i, facing the player and upright, on its lower point", (limit) => {
    const front = frontOf(limit, 0);
    expect(front.value).toBe(limit);
    expect(front.up[1]).toBeGreaterThan(0.8);
    expect(front.right[0]).toBeCloseTo(1);
    const heights = front.points.map((p) => p[1]).sort((a, b) => a - b);
    expect(heights[0]).toBe(-1);
    expect(heights[1]).toBeCloseTo(heights[2]);
  });

  it("carries each limit once", () => {
    const seen = new Set([...seenFaces(9, 0), ...seenFaces(9, Math.PI, [0, 1, 0])].map((face) => face.value));
    expect([...seen].sort((a, b) => a - b)).toEqual([...VALUES]);
  });

  it("has other faces in front while it rolls", () => {
    expect(new Set([1, 2, 3, 4].map((angle) => frontOf(9, angle).value)).size).toBeGreaterThan(1);
  });
});
