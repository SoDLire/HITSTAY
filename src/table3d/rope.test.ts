import { describe, expect, it } from "vitest";
import { ropeOf } from "./rope";

describe("ropeOf", () => {
  it("lays its strands around the path, without straying from it", () => {
    const rope = ropeOf([[0, 0], [0, -2]]);
    rope.computeBoundingBox();
    const { min, max } = rope.boundingBox!;
    expect(rope.getAttribute("position").count).toBeGreaterThan(0);
    expect(min.y).toBeCloseTo(-2, 1);
    expect(max.y).toBeCloseTo(0, 1);
    for (const side of [min.x, max.x, min.z, max.z]) {
      expect(Math.abs(side)).toBeGreaterThan(0.04);
      expect(Math.abs(side)).toBeLessThan(0.051);
    }
  });
});
