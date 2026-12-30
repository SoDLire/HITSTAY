import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AVATAR_OPTIONS, type AvatarConfig } from "./config";
import { CREW } from "./crew";
import { leanOf } from "./lean";

const missing = (files: (string | null)[]) => [...new Set(files)].filter((file) => file && !existsSync(path.join(process.cwd(), "public", file)));

/** Every body of the editor: the head is made of the same layers as the bust, covered by avatar.test.ts. */
const LOOKS: AvatarConfig[] = AVATAR_OPTIONS.base.flatMap((base) =>
  AVATAR_OPTIONS.outfit.flatMap((outfit) =>
    AVATAR_OPTIONS.outfitColor.flatMap((outfitColor) => AVATAR_OPTIONS.skin.map((skin) => ({ ...CREW.kaito.look, base, outfit, outfitColor, skin, hair: "locs", beard: "none" }) as AvatarConfig))));

describe("captain leaning over the table", () => {
  it("has a drawing for every body the editor can make, at both ends of the table", () => {
    const files = LOOKS.flatMap((look) => [-0.8, 0.8].flatMap((side) => {
      const { body, arm, armMask, head } = leanOf(look, side);
      return [...body, ...arm, armMask, ...head.map(({ file }) => file)];
    }));
    expect(missing(files)).toEqual([]);
  });

  it("keeps the head the player made: hair, face and accessories", () => {
    const look = { ...CREW.mori.look, hair: "locs", hairColor: "gold" } as AvatarConfig;
    const files = leanOf(look, 0.5).head.map(({ file }) => file).join(" ");
    expect(files).toContain("hair-locs-gold");
    expect(files).not.toMatch(/body-|cloth-/);
  });

  it("reaches towards the middle of the table", () => {
    const look = { ...CREW.kaito.look, outfitColor: "teal" } as AvatarConfig;
    const [left, right] = [leanOf(look, -0.8).pose, leanOf(look, 0.8).pose];
    expect(left.hand[0]).toBeGreaterThan(left.head[0]);
    expect(right.hand[0]).toBeLessThan(right.head[0]);
  });

  it("keeps the drawing and the announcement made for each captain of the crew at the seat they were made for", () => {
    Object.values(CREW).forEach(({ look, pose }, index) => expect(leanOf(look, (2 * index + 1) / 6 - 1).pose).toBe(pose));
  });

  it("never lets a captain of the crew reach away from the table anywhere else", () => {
    for (const { look } of Object.values(CREW)) for (const side of [-1, -0.25, 0, 0.25, 1]) {
      const { head, hand } = leanOf(look, side).pose;
      expect(hand[0] > head[0]).toBe(side <= 0);
    }
  });
});
