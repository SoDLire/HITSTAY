import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AVATAR_FIELDS, AVATAR_LABELS, AVATAR_OPTIONS, DEFAULT_AVATAR, isAvailable, parseAvatar, randomAvatar, type AvatarConfig } from "./config";
import { avatarLayers } from "./layers";

const variants = (AVATAR_OPTIONS.base as readonly string[]).flatMap((base) =>
  AVATAR_FIELDS.flatMap((field) => AVATAR_OPTIONS[field].map((value) => ({ ...DEFAULT_AVATAR, base, [field]: value }) as AvatarConfig)),
);

describe("avatar configuration", () => {
  it("keeps a valid look and repairs an invalid one", () => {
    const look = randomAvatar(() => 0.42);
    expect(parseAvatar(JSON.parse(JSON.stringify(look)))).toEqual(look);
    for (const bad of [null, 3, "x", [], { base: "dragon" }, { skin: { toString: () => "warm" } }]) expect(parseAvatar(bad)).toEqual(DEFAULT_AVATAR);
  });

  it("does not offer a beard that was not drawn", () => {
    expect(parseAvatar({ base: "female", beard: "full" }).beard).toBe("none");
    expect(isAvailable({ ...DEFAULT_AVATAR, base: "female" }, "beard", "full")).toBe(false);
  });

  it("names every choice in both languages", () => {
    for (const labels of Object.values(AVATAR_LABELS))
      for (const field of AVATAR_FIELDS) expect(Object.keys(labels[field].values).sort()).toEqual([...AVATAR_OPTIONS[field]].sort());
  });
});

describe("avatar layers", () => {
  it("ships an illustration for every choice of both bases", () => {
    const colours = AVATAR_OPTIONS.base.flatMap((base) => [
      ...AVATAR_OPTIONS.hair.flatMap((hair) => AVATAR_OPTIONS.hairColor.map((hairColor) => ({ ...DEFAULT_AVATAR, base, hair, hairColor }))),
      ...AVATAR_OPTIONS.outfit.flatMap((outfit) => AVATAR_OPTIONS.skin.map((skin) => ({ ...DEFAULT_AVATAR, base, outfit, skin }))),
      ...AVATAR_OPTIONS.face.flatMap((face) => AVATAR_OPTIONS.age.flatMap((age) => AVATAR_OPTIONS.skin.map((skin) => ({ ...DEFAULT_AVATAR, base, face, age, skin })))),
      ...AVATAR_OPTIONS.beard.flatMap((beard) => AVATAR_OPTIONS.face.flatMap((face) => AVATAR_OPTIONS.hairColor.map((hairColor) => ({ ...DEFAULT_AVATAR, base, beard, face, hairColor })))),
      ...AVATAR_OPTIONS.outfit.flatMap((outfit) => AVATAR_OPTIONS.outfitColor.map((outfitColor) => ({ ...DEFAULT_AVATAR, base, outfit, outfitColor }))),
    ]);
    const files = [...variants, ...colours].map(parseAvatar).flatMap((look) => avatarLayers(look).flatMap(({ file, mask }) => (mask ? [file, mask] : [file])));
    const missing = [...new Set(files)].filter((file) => !existsSync(path.join(process.cwd(), "public", file)));
    expect(missing).toEqual([]);
  });

  it("draws the whole head over the clothes, and the hair over both", () => {
    const slots = (look: AvatarConfig) => avatarLayers(look).map((layer) => layer.slot);
    expect(slots(DEFAULT_AVATAR)).toEqual(["body", "face", "hair"]);
    expect(slots({ ...DEFAULT_AVATAR, outfitColor: "teal", headwear: "tricorne" })).toEqual(["body", "cloth", "face", "hair", "headwear"]);
  });

  it("still draws a look saved before faces existed", () => {
    const saved = { ...DEFAULT_AVATAR, face: undefined, age: undefined } as unknown as AvatarConfig;
    expect(avatarLayers(saved)).toEqual(avatarLayers(DEFAULT_AVATAR));
  });
});
