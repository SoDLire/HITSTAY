import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { POWERS } from "@/hitstay/gauge";
import { ACTIVATION, freshPower, poseAt, rimAt, SIGNATURE_MS, SIGNATURES } from "./signatures";

describe("the signature of a power", () => {
  it.each(POWERS)("%s has its drawings, is complete after the gesture, and leaves nothing behind", (power) => {
    const { layers } = SIGNATURES[power];
    layers.forEach((layer) => {
      expect(existsSync(`public/assets/powers/${layer.art}.webp`), layer.art).toBe(true);
      expect(layer.poses.map(({ at }) => at)).toEqual(layer.poses.map(({ at }) => at).toSorted((a, b) => a - b));
      expect(poseAt(layer, 0).opacity).toBe(0);
      expect(poseAt(layer, SIGNATURE_MS).opacity).toBe(0);
    });
    expect(layers.some((layer) => poseAt(layer, ACTIVATION.length + 400).opacity > 0.5)).toBe(true);
  });

  it("has a shape of its own: no two powers share a drawing, but for the ink that rises", () => {
    const shapes = POWERS.flatMap((power) => [...new Set(SIGNATURES[power].layers.map(({ art }) => art))].filter((art) => art !== "rise"));
    expect(new Set(shapes).size).toBe(shapes.length);
  });

  it("lights the contour and lets it go", () => {
    expect(rimAt(ACTIVATION.length)).toBeGreaterThan(0.9);
    expect([rimAt(-1), rimAt(SIGNATURE_MS)]).toEqual([0, 0]);
  });

  it("is told once: not what was used before this table opened, nor a power still kept", () => {
    expect([freshPower({ usedAt: 12 }, 11), freshPower({ usedAt: 12 }, 12), freshPower({ usedAt: null }, 0), freshPower(null, 0)]).toEqual([12, null, null, null]);
  });
});
