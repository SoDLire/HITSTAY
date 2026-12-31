import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import type { AvatarConfig } from "@/avatar/config";
import { avatarLayers, type AvatarLayer } from "@/avatar/layers";
import { LEAN_HEIGHT, LEAN_WIDTH, type Lean } from "@/avatar/lean";
import { VALUES } from "@/ui/dieShape";

export const INK = "#14110f";
const ART = "/assets/table";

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
function once(key: string, make: () => Promise<HTMLCanvasElement>, isTiled = false): Promise<CanvasTexture> {
  const made = cache.get(key) ?? textureOf(make(), isTiled);
  cache.set(key, made);
  return made;
}

/** Drawings of captains kept, three for each: a full table, and two more looks. The editor makes a new one at every change. */
export const DRAWINGS_KEPT = 24;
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
async function picture(src: string): Promise<ImageBitmap> {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`${src}: ${response.status}`);
  return createImageBitmap(await response.blob());
}

/** Draws it, then lets go of it: sixty layers would weigh 250 MB on a phone. */
function stamp(g: CanvasRenderingContext2D, image: ImageBitmap, width: number, height: number): void {
  g.drawImage(image, 0, 0, width, height);
  image.close();
}

function sheet(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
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
function cut(g: CanvasRenderingContext2D, mask: ImageBitmap): void {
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

/** One half of a captain leaning over the table: the body, or the arm that goes over the rail. Dressed as `Leaning` does it in the painted table. */
export const leanTexture = ({ head, headBox, armMask, ...lean }: Lean, part: "body" | "arm") => recent(JSON.stringify([part, lean[part], head, armMask]), async () => {
  const [wide, high] = [LEAN_WIDTH * detail(), LEAN_HEIGHT * detail()];
  const [canvas, g] = sheet(wide, high);
  for (const image of await Promise.all(lean[part].map(picture))) stamp(g, image, wide, high);
  if (headBox) {
    const [left, top, width] = headBox.map((percent) => percent / 100);
    g.drawImage(await flatten(head), left * wide, top * high, width * wide, width * wide);
  }
  if (part === "arm" && armMask) cut(g, await picture(armMask));
  return canvas;
});

/** The same strokes at every visit. */
function dice(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

/** A pen stroke along x: thin at both ends, and never quite straight. */
function stroke(g: CanvasRenderingContext2D, x: number, y: number, length: number, thick: number, bend: number): void {
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + length * 0.45, y + bend - thick, x + length, y + bend * 0.4);
  g.quadraticCurveTo(x + length * 0.5, y + bend + thick, x, y);
  g.fill();
}

/** Flat colour, two or three lighter veins and a few pen strokes: the grain runs along x and tiles. */
export const woodTexture = (colour: string, seed = 7) => once(`wood ${colour} ${seed}`, async () => {
  const [canvas, g] = sheet(1024, 128);
  const next = dice(seed);
  g.fillStyle = colour;
  g.fillRect(0, 0, 1024, 128);
  const strokes = (count: number, fill: string, thick: number) => {
    g.fillStyle = fill;
    for (let i = 0; i < count; i++) {
      const [x, y, length, bend] = [next() * 1024, 8 + next() * 112, 160 + next() * 420, (next() - 0.5) * 10];
      for (const shift of [0, -1024]) stroke(g, x + shift, y, length, thick * (0.6 + next() * 0.4), bend);
    }
  };
  strokes(4, "#ffd9a81f", 9);
  strokes(4, "#0000002e", 8);
  strokes(9, INK, 2.6);
  return canvas;
}, true);

/** The rail is polished by the sleeves: the lamp runs along its two edges, in strokes that break here and there. */
export const railTexture = (colour: string) => once(`rail ${colour}`, async () => {
  const [canvas, g] = sheet(1024, 128);
  g.drawImage((await woodTexture(colour)).image as HTMLCanvasElement, 0, 0);
  const next = dice(19);
  for (const [y, thick, fill] of [[72, 5, "#ffb868b0"], [66, 3, "#ffe2b4a0"], [40, 3.4, "#e8a25a90"]] as const) {
    g.fillStyle = fill;
    for (let x = next() * 60; x < 1024; x += 150 + next() * 190) {
      const [level, length, width, bend] = [y + (next() - 0.5) * 5, 90 + next() * 200, thick * (0.6 + next() * 0.5), (next() - 0.5) * 3];
      for (const shift of [0, -1024]) stroke(g, x + shift, level, length, width, bend);
    }
  }
  return canvas;
}, true);

/** Planks side by side, for the floor and the walls. */
export const planksTexture = (colour: string) => once(`planks ${colour}`, async () => {
  const [canvas, g] = sheet(1024, 1024);
  for (let i = 0; i < 8; i++) {
    g.drawImage((await woodTexture(colour, 11 + i * 31)).image as HTMLCanvasElement, 0, i * 128);
    g.fillStyle = i % 3 ? "#0000001a" : "#ffffff0d";
    g.fillRect(0, i * 128, 1024, 128);
    const joint = (i * 397) % 1024;
    g.fillStyle = INK;
    g.fillRect(0, i * 128, 1024, 6);
    g.fillRect(joint, i * 128, 6, 128);
    for (const x of [joint - 16, joint + 22]) for (const y of [34, 98]) g.fillRect(x, i * 128 + y, 6, 6);
  }
  return canvas;
}, true);

type Curl = { x: number; y: number; size: number; turn: number; way: 1 | -1 };

/** A wave as a brush leaves it: strands that sweep in together, swell, and wind up into a crest. */
function curl(g: CanvasRenderingContext2D, { x, y, size, turn, way }: Curl, colours: readonly string[]): void {
  const steps = 56;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(way, 1);
  colours.forEach((colour, strand) => {
    const from = strand * 0.3 - 0.95;
    const sides: [number, number][][] = [[], []];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = from + t * (6.6 - strand * 0.6);
      const reach = size * 0.9 ** strand * Math.exp(-0.33 * angle);
      const half = size * 0.052 * Math.sin(Math.PI * t ** 0.85) ** 0.75 * (1 - strand * 0.1);
      sides.forEach((side, s) => side.push([Math.cos(angle) * (reach + (s ? -half : half)), Math.sin(angle) * (reach + (s ? -half : half))]));
    }
    g.beginPath();
    for (const [px, py] of [...sides[0], ...sides[1].reverse()]) g.lineTo(px, py);
    g.fillStyle = colour;
    g.fill();
  });
  g.restore();
}

/** The table is about that much wider than deep: what is drawn on the cloth is squeezed first, to be seen round. */
const CLOTH_WIDE = 1.8;
const WAVES = 13;

/** Night-blue cloth, almost black under the rail: brushed waves around the edge, a gold thread, a compass under the pot. */
export const clothTexture = () => once("cloth", async () => {
  const [canvas, g] = sheet(2048, 2048);
  const next = dice(41);
  const depth = g.createRadialGradient(1024, 1080, 120, 1024, 1024, 1024);
  for (const [at, colour] of [[0, "#28507a"], [0.45, "#1c3a5e"], [0.8, "#122743"], [1, "#0b1830"]] as const) depth.addColorStop(at, colour);
  g.fillStyle = depth;
  g.fillRect(0, 0, 2048, 2048);
  // The weave catches the light here and there.
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = i % 2 ? "#9cc4ec0d" : "#00000022";
    g.fillRect(next() * 2048, next() * 2048, 5 + next() * 16, 2 + next() * 2);
  }
  for (let i = 0; i < WAVES; i++) {
    const angle = ((i + next() * 0.5) / WAVES) * Math.PI * 2;
    const reach = 600 + next() * 190;
    const size = 175 + next() * 130;
    g.save();
    g.translate(1024 + Math.cos(angle) * reach, 1024 + Math.sin(angle) * reach);
    g.scale(1 / CLOTH_WIDE, 1);
    curl(g, { x: 0, y: 0, size, turn: angle + 1.2 + next() * 0.8, way: i % 2 ? 1 : -1 }, ["#5d86b0b0", "#3a6089c0", "#6f99c38c", "#31557cc0", "#5d86b08c"]);
    g.restore();
  }
  const ring = (radius: number, width: number, colour: string) => {
    g.beginPath();
    g.arc(1024, 1024, radius, 0, 7);
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.stroke();
  };
  ring(948, 6, "#a37f3c");
  ring(930, 2.5, "#a37f3c");
  g.save();
  g.translate(1024, 1024);
  g.strokeStyle = g.fillStyle = "#3f6c9a59";
  for (const radius of [330, 312, 205]) { g.beginPath(); g.arc(0, 0, radius, 0, 7); g.lineWidth = radius === 330 ? 7 : 3; g.stroke(); }
  for (let i = 0; i < 16; i++) {
    const reach = i % 4 === 0 ? 300 : i % 2 === 0 ? 215 : 120;
    g.beginPath();
    g.moveTo(0, -reach);
    g.lineTo(reach * 0.12, -reach * 0.16);
    g.lineTo(0, 0);
    g.fill();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, -reach);
    g.lineTo(-reach * 0.12, -reach * 0.16);
    g.lineTo(0, 0);
    g.stroke();
    g.rotate(Math.PI / 8);
  }
  g.restore();
  return canvas;
});

/** Strands twisted around each other: runs along x. */
export const ropeTexture = () => once("rope", async () => {
  const [canvas, g] = sheet(64, 64);
  g.fillStyle = "#a98a5c";
  g.fillRect(0, 0, 64, 64);
  g.lineWidth = 7;
  g.strokeStyle = INK;
  for (const x of [-64, 0, 64]) { g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + 40, 40, x + 64, 0); g.stroke(); }
  return canvas;
}, true);

/** Light around a flame: it melts into the dark of the room, so that no disc shows on the windows. */
export const haloTexture = () => once("halo", async () => {
  const [canvas, g] = sheet(512, 512);
  const glow = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (const [at, alpha] of [[0, 0.62], [0.22, 0.4], [0.5, 0.13], [0.78, 0.03], [1, 0]]) glow.addColorStop(at, `rgba(255, 142, 48, ${alpha})`);
  g.fillStyle = glow;
  g.fillRect(0, 0, 512, 512);
  return canvas;
});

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

export const cardTexture = (value: number | null) => once(`card ${value}`, async () => {
  const [canvas, g] = sheet(330, 480);
  stamp(g, await picture(value === null ? `${ART}/cardback.webp` : `${ART}/card-face.webp`), 330, 480);
  if (value === null) return canvas;
  g.fillStyle = value < 0 ? "#a5281f" : INK;
  g.font = `700 230px ${await fontOf("display")}`;
  g.textAlign = "center";
  g.fillText(value < 0 ? `−${-value}` : String(value), 165, 265);
  return canvas;
});

/** One face of the die: a triangle pointing up, brass around ivory. */
const dieTexture = (value: number) => once(`die ${value}`, async () => {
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
  triangle(0.98, "#c39d49");
  triangle(0.8, "#f1e8cf");
  g.fillStyle = INK;
  g.font = `700 ${value > 9 ? 170 : 210}px ${await fontOf("display")}`;
  g.textAlign = "center";
  g.fillText(String(value), 256, 365);
  return canvas;
});

let faces: Promise<CanvasTexture[]> | undefined;
export const dieTextures = (): Promise<CanvasTexture[]> => (faces ??= Promise.all(VALUES.map(dieTexture)));

const CHIP_COLOURS = { red: ["#c0261f", "#d9372c"], teal: ["#17706f", "#239694"], brass: ["#a9781f", "#d3a03a"] } as const;
export type ChipKind = keyof typeof CHIP_COLOURS;

export const chipTexture = (kind: ChipKind, part: "side" | "top") => once(`chip ${kind} ${part}`, async () => {
  const [dark, light] = CHIP_COLOURS[kind];
  const [canvas, g] = sheet(512, part === "side" ? 64 : 512);
  if (part === "side") {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? "#efe4c6" : dark;
      g.fillRect(i * 32, 0, 32, 64);
      g.fillStyle = INK;
      g.fillRect(i * 32, 0, 3, 64);
    }
    g.fillRect(0, 0, 512, 7);
    g.fillRect(0, 57, 512, 7);
    return canvas;
  }
  g.translate(256, 256);
  for (let i = 0; i < 16; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 256, (i * Math.PI) / 8, ((i + 1) * Math.PI) / 8);
    g.fillStyle = i % 2 ? "#efe4c6" : light;
    g.fill();
  }
  for (const [radius, fill] of [[176, INK], [168, "#efe4c6"], [152, INK], [145, light]] as const) {
    g.beginPath();
    g.arc(0, 0, radius, 0, 7);
    g.fillStyle = fill;
    g.fill();
  }
  g.beginPath();
  g.arc(0, 0, 250, 0, 7);
  g.lineWidth = 12;
  g.strokeStyle = INK;
  g.stroke();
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

/** Paper stretched over hoops, lit from inside. */
export const paperTexture = () => once("paper", async () => {
  const [canvas, g] = sheet(512, 256);
  [["#e07a22", 0], ["#ffa63a", 34], ["#ffd06a", 78], ["#fff0b0", 112], ["#ffd06a", 176], ["#ffa63a", 214], ["#d96c1e", 238]].forEach(([colour, y]) => {
    g.fillStyle = colour as string;
    g.fillRect(0, y as number, 512, 256);
  });
  g.fillStyle = "#5a2a10";
  for (let i = 0; i < 12; i++) g.fillRect(i * 42.7, 0, 4, 256);
  for (let i = 1; i < 7; i++) g.fillRect(0, i * 36.5, 512, 3);
  return canvas;
});

/** The painted sky, with its lightning or without it. */
export const stormTexture = (hasBolt: boolean) => once(`storm ${hasBolt}`, async () => {
  const calm = await picture("/assets/essai-3d/storm-calm.webp");
  const image = hasBolt ? await picture(`${ART}/storm.webp`) : calm;
  const [canvas, g] = sheet(3600, 669);
  // The sky goes on at both ends, folded back and forth over a part without the moon nor the lightning.
  const [scale, tall] = [calm.width / 1200, calm.height];
  for (const [from, width, start, way] of [[0, 480, 1200, -1], [960, 240, 2400, 1]]) {
    for (let fold = 0; fold * width < 1200; fold++) {
      const x = start + way * fold * width - (way < 0 ? width : 0);
      g.setTransform(fold % 2 ? 1 : -1, 0, 0, 1, fold % 2 ? x : x + width, 0);
      g.drawImage(calm, from * scale, 0, width * scale, tall, 0, 0, width, 669);
    }
  }
  g.setTransform(1, 0, 0, 1, 1200, 0);
  g.drawImage(image, 0, 0, 1200, 669);
  return canvas;
});
