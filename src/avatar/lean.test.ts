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

  const OWN_LOOK = { ...CREW.kaito.look, outfitColor: "teal" } as AvatarConfig;
  const EVERYONE = [...Object.values(CREW).map(({ look }) => look), OWN_LOOK];

  it("looks and reaches towards the middle of the table, from every seat", () => {
    for (const look of EVERYONE) for (const side of [-1, -0.6, -0.2, 0, 0.2, 0.6, 1]) {
      const { isMirrored, pose: { head, hand } } = leanOf(look, side);
      // Every portrait is drawn looking to the left.
      expect(isMirrored).toBe(side < 0);
      expect(hand[0] > head[0]).toBe(side < 0);
    }
  });

  it("is the same drawing on both sides of the table, turned over", () => {
    for (const look of EVERYONE) {
      const [left, right] = [leanOf(look, -0.6), leanOf(look, 0.6)];
      expect([left.body, left.arm, left.head]).toEqual([right.body, right.arm, right.head]);
      expect(left.pose.head[0]).toBeCloseTo(1 - right.pose.head[0]);
      expect(left.pose.hand[0]).toBeCloseTo(1 - right.pose.hand[0]);
      expect(left.pose.hand[1]).toBe(right.pose.hand[1]);
      expect(left.say[0]).toBeCloseTo(1 - right.say[0]);
    }
  });

  it("keeps the drawing made for a captain of the crew when it reaches where it looks", () => {
    for (const side of [-0.6, 0.6]) {
      expect(leanOf(CREW.mori.look, side).body).toEqual(["/assets/avatar/pose/mori-body.webp"]);
      expect(leanOf(CREW.suzu.look, side).headBox).not.toBeNull();
    }
  });
});
