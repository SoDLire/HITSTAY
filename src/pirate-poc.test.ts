import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const FILES = [
  "hair-back-spiky.png",
  "hair-back-bandana.png",
  "skin-warm-ivory.png",
  "skin-deep-bronze.png",
  "face-neutral.png",
  "scar-cheek.png",
  "scar-eyebrow.png",
  "outfit-noragi.png",
  "outfit-captain-coat.png",
  "accessory-eyepatch.png",
  "hair-front-spiky.png",
  "hair-front-bandana.png",
];

describe("pirate modular PNG layers", () => {
  it("ships 11 transparent 512×512 RGBA layers", () => {
    expect(FILES).toHaveLength(12);
    for (const file of FILES) {
      const full = path.join(process.cwd(), "public/assets/pirate-poc", file);
      expect(existsSync(full), file).toBe(true);
      const png = readFileSync(full);
      expect(png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), file).toBe(true);
      expect(png.readUInt32BE(16), file).toBe(512);
      expect(png.readUInt32BE(20), file).toBe(512);
      expect(png[25], file).toBe(6);
    }
  });
});
