import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import type { AvatarConfig } from "@/avatar/config";
import { avatarLayers, type AvatarLayer } from "@/avatar/layers";
import { VALUES } from "@/ui/dieShape";

export const INK = "#14110f";
/** A card whose sign was changed (globals.css has the same). */
const TURNED = "#1f5f86";
export const ART = "/assets/table";

/** Where the table is framed above the hand (globals.css has the same). */
export const SMALL_SCREEN = "(max-width: 860px), (max-height: 500px)";

async function textureOf(made: Promise<HTMLCanvasElement>, isTiled: boolean): Promise<CanvasTexture> {
  const texture = new CanvasTexture(await made);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (isTiled) texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

const cache = new Map<string, Promise<CanvasTexture>>();
/** `use()` needs the same promise at every render. */
export function once(key: string, make: () => Promise<HTMLCanvasElement>, isTiled = false): Promise<CanvasTexture> {
  const made = cache.get(key) ?? textureOf(make(), isTiled);
  cache.set(key, made);
  return made;
}

/** Drawings of captains kept: a full table, and two more looks. The editor makes a new one at every change. */
export const DRAWINGS_KEPT = 8;
const drawings = new Map<string, Promise<CanvasTexture>>();
/** As `once`, but lets go of the drawings asked for the longest ago: each weighs several megabytes. */
export function recent(key: string, make: () => Promise<HTMLCanvasElement>): Promise<CanvasTexture> {
  const made = drawings.get(key) ?? textureOf(make(), false);
  drawings.delete(key);
  drawings.set(key, made);
  for (const [oldest, drawing] of drawings) {
    if (drawings.size <= DRAWINGS_KEPT) break;
    drawings.delete(oldest);
    drawing.then((texture) => texture.dispose(), () => undefined);
  }
  return made;
}

/** Decoded away from the page, and only once: an `<img>` is decoded again when a canvas in main memory draws it. */
async function load(src: string): Promise<ImageBitmap> {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`${src}: ${response.status}`);
  return createImageBitmap(await response.blob());
}

/** One picture lost costs the whole scene until the next visit: a network that drops for a moment gets other chances. */
const RETRIES_MS = [400, 1200, 3000];

export async function picture(src: string, waits: readonly number[] = RETRIES_MS): Promise<ImageBitmap> {
  try {
    return await load(src);
  } catch (error) {
    if (waits.length === 0) throw error;
    await new Promise((next) => setTimeout(next, waits[0]));
    return picture(src, waits.slice(1));
  }
}

/** Draws it, then lets go of it: sixty layers would weigh 250 MB on a phone. */
export function stamp(g: CanvasRenderingContext2D, image: ImageBitmap, width: number, height: number): void {
  g.drawImage(image, 0, 0, width, height);
  image.close();
}

export function sheet(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  // Kept in main memory: every sheet is read back once, to be sent to WebGL.
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("2D canvas unavailable");
  return [canvas, g];
}

async function fontOf(name: "display" | "capitals"): Promise<string> {
  const family = getComputedStyle(document.body).getPropertyValue(`--font-${name}`);
  await document.fonts.load(`700 40px ${family}`);
  return family;
}

/** Keeps of `canvas` what `mask` covers. */
export function cut(g: CanvasRenderingContext2D, mask: ImageBitmap): void {
  g.globalCompositeOperation = "destination-in";
  stamp(g, mask, g.canvas.width, g.canvas.height);
  g.globalCompositeOperation = "source-over";
}

/** A captain is two or three hundred pixels high on a phone: a quarter of the drawing is enough, and is ready four times sooner. */
const detail = (): number => (window.matchMedia(SMALL_SCREEN).matches ? 0.5 : 1);

/** The layers of the editor, flattened in one square. */
async function flatten(layers: AvatarLayer[]): Promise<HTMLCanvasElement> {
  const size = 1024 * detail();
  const [canvas, g] = sheet(size, size);
  const pictures = await Promise.all(layers.map(async ({ file, mask }) => ({ image: await picture(file), mask: mask ? await picture(mask) : null })));
  for (const { image, mask } of pictures) {
    if (!mask) {
      stamp(g, image, size, size);
      continue;
    }
    const [layer, h] = sheet(size, size);
    stamp(h, image, size, size);
    cut(h, mask);
    g.drawImage(layer, 0, 0);
  }
  return canvas;
}

/** The captain as the editor shows it. */
export const captainTexture = (look: AvatarConfig) => recent(JSON.stringify(look), () => flatten(avatarLayers(look)));

/** The same strokes at every visit. */
export function dice(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

/** A pen stroke along x: thin at both ends, and never quite straight. */
export function stroke(g: CanvasRenderingContext2D, x: number, y: number, length: number, thick: number, bend: number): void {
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + length * 0.45, y + bend - thick, x + length, y + bend * 0.4);
  g.quadraticCurveTo(x + length * 0.5, y + bend + thick, x, y);
  g.fill();
}

/** Speed lines drawn where something lands. */
export const burstTexture = () => once("burst", async () => {
  const [canvas, g] = sheet(512, 512);
  const next = dice(23);
  g.translate(256, 256);
  g.fillStyle = "#fff3d2";
  for (let i = 0; i < 26; i++) {
    g.rotate((Math.PI * 2) / 26);
    stroke(g, 120 + next() * 50, 0, 70 + next() * 70, 5 + next() * 5, 0);
  }
  return canvas;
});

/** `isTurned`: a −1 that a power makes count +1. */
export const cardTexture = (value: number | null, isTurned = false) => once(`card ${value} ${isTurned}`, async () => {
  const [canvas, g] = sheet(330, 480);
  stamp(g, await picture(value === null ? `${ART}/card-back-flat.webp` : `${ART}/card-face.webp`), 330, 480);
  if (value === null) return canvas;
  g.fillStyle = value < 0 ? "#a5281f" : isTurned ? TURNED : INK;
  g.font = `700 230px ${await fontOf("display")}`;
  g.textAlign = "center";
  g.fillText(value < 0 ? `−${-value}` : isTurned ? `+${value}` : String(value), 165, 265);
  return canvas;
});

/** Waves cut in the ivory: in the lower corners only, and pale enough, where a number comes first. */
function engrave(g: CanvasRenderingContext2D, isBlank: boolean): void {
  g.save();
  g.beginPath();
  for (const [x, y] of [[256, 62], [458, 412], [54, 412]]) g.lineTo(x, y);
  g.clip();
  g.strokeStyle = "#c9ab70";
  g.lineWidth = 3;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) for (const radius of [34, 24, 14]) {
    const x = 32 + i * 56 + (row % 2) * 28;
    if (!isBlank && Math.abs(x - 256) < 70 + row * 26) continue;
    g.beginPath();
    g.arc(x, 412 - row * 24, radius, Math.PI, 0);
    g.stroke();
  }
  g.restore();
}

/** One face of the die: a triangle pointing up, brass around ivory. Null: one that was not drawn. */
const dieTexture = (value: number | null) => once(`die ${value}`, async () => {
  const [canvas, g] = sheet(512, 444);
  const triangle = (inset: number, fill: string) => {
    const cx = 256, cy = 296;
    g.beginPath();
    for (const [x, y] of [[256, 0], [512, 444], [0, 444]]) g.lineTo(cx + (x - cx) * inset, cy + (y - cy) * inset);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 9;
    g.stroke();
  };
  triangle(0.98, "#b98c38");
  triangle(0.85, "#f4ead0");
  engrave(g, value === null);
  // The brass catches the light on its left edge.
  g.fillStyle = "#ffe7a8";
  g.beginPath();
  for (const [x, y] of [[250, 30], [22, 426], [36, 426], [252, 52]]) g.lineTo(x, y);
  g.fill();
  if (value === null) return canvas;
  g.fillStyle = INK;
  g.font = `700 ${value > 9 ? 190 : 236}px ${await fontOf("display")}`;
  g.textAlign = "center";
  g.fillText(String(value), 256, 375);
  return canvas;
});

type DieTextures = { numbers: CanvasTexture[]; blank: CanvasTexture };
let faces: Promise<DieTextures> | undefined;
export const dieTextures = (): Promise<DieTextures> => (faces ??= Promise.all([Promise.all(VALUES.map(dieTexture)), dieTexture(null)]).then(([numbers, blank]) => ({ numbers, blank })));

const CHIP_COLOURS = { red: ["#c0261f", "#d9372c"], teal: ["#17706f", "#239694"], brass: ["#a9781f", "#d3a03a"] } as const;
export type ChipKind = keyof typeof CHIP_COLOURS;

/** The top in a square, and the edge in a strip above it: a chip is drawn in one go (`chipGeometry` has the same). */
export const CHIP_SHEET = { side: 64, top: 512 };

export const chipTexture = (kind: ChipKind) => once(`chip ${kind}`, async () => {
  const [dark, light] = CHIP_COLOURS[kind];
  const [canvas, g] = sheet(CHIP_SHEET.top, CHIP_SHEET.top + CHIP_SHEET.side);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? "#efe4c6" : dark;
    g.fillRect(i * 32, 0, 32, 64);
    g.fillStyle = INK;
    g.fillRect(i * 32, 0, 3, 64);
  }
  g.fillStyle = "#ffffff59";
  g.fillRect(0, 7, 512, 9);
  g.fillStyle = INK;
  g.fillRect(0, 0, 512, 7);
  g.fillRect(0, 57, 512, 7);
  g.translate(256, 64 + 256);
  const disc = (radius: number, fill: string) => { g.beginPath(); g.arc(0, 0, radius, 0, 7); g.fillStyle = fill; g.fill(); };
  for (let i = 0; i < 16; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 256, (i * Math.PI) / 8, ((i + 1) * Math.PI) / 8);
    g.fillStyle = i % 2 ? "#efe4c6" : light;
    g.fill();
  }
  for (const [radius, fill] of [[176, INK], [168, "#efe4c6"], [152, INK], [145, light], [118, dark], [111, light]] as const) disc(radius, fill);
  const ring = (radius: number, width: number, colour: string, from = 0, to = 7) => { g.beginPath(); g.arc(0, 0, radius, from, to); g.lineWidth = width; g.strokeStyle = colour; g.stroke(); };
  ring(132, 7, "#ffffff66", 3.4, 4.9);
  ring(250, 12, INK);
  return canvas;
});

export const plateTexture = (name: string, chips: number) => once(`plate ${name} ${chips}`, async () => {
  const [canvas, g] = sheet(480, 128);
  g.beginPath();
  g.roundRect(7, 7, 466, 114, 16);
  g.fillStyle = "#0f1a2b";
  g.fill();
  g.lineWidth = 12;
  g.strokeStyle = INK;
  g.stroke();
  g.lineWidth = 5;
  g.strokeStyle = "#c79b45";
  g.stroke();
  g.fillStyle = "#f6ead0";
  g.font = `700 70px ${await fontOf("capitals")}`;
  g.textAlign = "left";
  g.fillText(name, 32, 88);
  g.textAlign = "right";
  g.fillStyle = "#ffc266";
  g.fillText(String(chips), 448, 88);
  return canvas;
});

/** A picture of the project, as it is painted. */
const painted = (src: string) => once(src, async () => {
  const image = await picture(src);
  const [canvas, g] = sheet(image.width, image.height);
  stamp(g, image, canvas.width, canvas.height);
  return canvas;
});

/** The room, without what is seen through its windows. */
export const cabinTexture = () => painted(`${ART}/cabin-open.webp`);

/** The sky and the sea, with the lightning or without it. */
export const stormTexture = (hasBolt: boolean) => painted(hasBolt ? `${ART}/storm.webp` : "/assets/essai-3d/storm-calm.webp");
