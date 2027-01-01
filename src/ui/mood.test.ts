import { describe, expect, it } from "vitest";
import { tensionAfter } from "./mood";

describe("the frame that tightens around an all-in", () => {
  it("is nine tenths of the way in 150 ms, then lets go as fast", () => {
    const tighten = [50, 50, 50].reduce((tension, elapsed) => tensionAfter(tension, 1, elapsed), 0);
    expect(tighten).toBeCloseTo(0.9, 1);
    expect([50, 50, 50].reduce((tension, elapsed) => tensionAfter(tension, 0, elapsed), tighten)).toBeCloseTo(0.1, 1);
  });

  // A device that freezes as the all-in starts is then given a frame dated from before it: the whole scene went out of sight.
  it.each([-8, -300, -60_000, 0, 16, 5_000])("stays between loose and tight when a frame says %i ms have passed", (elapsed) => {
    for (const [tension, goal] of [[0, 1], [1, 0], [0.4, 1]] as const) {
      const next = tensionAfter(tension, goal, elapsed);
      expect(next).toBeGreaterThanOrEqual(0);
      expect(next).toBeLessThanOrEqual(1);
    }
  });
});
