import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import type { AvatarConfig } from "@/avatar/config";
import { avatarLayers } from "@/avatar/layers";
import { LEAN_HEIGHT, LEAN_WIDTH } from "@/avatar/lean";

export const INK = "#14110f";
const ART = "/assets/table";

const cache = new Map<string, Promise<CanvasTexture>>();
/** `use()` needs the same promise at every render. */
function once(key: string, make: () => Promise<HTMLCanvasElement>, isTiled = false): Promise<CanvasTexture> {
  const known = cache.get(key);
  if (known) return known;
  const made = make().then((canvas) => {
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    if (isTiled) texture.wrapS = texture.wrapT = RepeatWrapping;
    return texture;
  });
  cache.set(key, made);
  return made;
}

async function picture(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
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

/** The captain as the editor shows it, flattened in one picture. */
export const captainTexture = (look: AvatarConfig) => once(JSON.stringify(look), async () => {
  const [canvas, g] = sheet(1024, 1024);
  const layers = await Promise.all(avatarLayers(look).map(async ({ file, mask }) => ({ image: await picture(file), mask: mask ? await picture(mask) : null })));
  for (const { image, mask } of layers) {
    const [cut, h] = sheet(1024, 1024);
    h.drawImage(image, 0, 0, 1024, 1024);
    if (mask) {
      h.globalCompositeOperation = "destination-in";
      h.drawImage(mask, 0, 0, 1024, 1024);
    }
    g.drawImage(cut, 0, 0);
  }
  return canvas;
});

/** One half of a captain leaning over the table: the body, or the arm that goes over the rail. */
export const leanTexture = (file: string) => once(file, async () => {
  const [canvas, g] = sheet(LEAN_WIDTH, LEAN_HEIGHT);
  g.drawImage(await picture(file), 0, 0);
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

/** Night-blue cloth: waves in ink that die towards the middle, a gold thread, a compass under the pot. */
export const clothTexture = () => once("cloth", async () => {
  const [canvas, g] = sheet(2048, 2048);
  // Darker towards the rail, in flat steps: the lamp hangs over the middle.
  for (const [radius, colour] of [[1500, "#163457"], [830, "#1e4670"], [610, "#285a88"], [400, "#326b9a"]] as const) {
    g.beginPath();
    g.arc(1024, 1024, radius, 0, 7);
    g.fillStyle = colour;
    g.fill();
  }
  const ring = (radius: number, width: number, colour: string) => {
    g.beginPath();
    g.arc(1024, 1024, radius, 0, 7);
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.stroke();
  };
  const step = 128;
  for (let row = -1; row < 34; row++) {
    for (let column = -1; column < 17; column++) {
      const x = column * step + (row % 2 ? step / 2 : 0), y = row * 62;
      const far = Math.hypot(x - 1024, y - 1024) / 1024;
      if (far < 0.5) continue;
      const alpha = Math.min(1, (far - 0.5) * 2.6);
      for (const radius of [62, 46, 30, 14]) {
        g.beginPath();
        g.arc(x, y + 62, radius, Math.PI * 1.02, Math.PI * 1.98);
        g.lineWidth = 3.4;
        g.strokeStyle = `rgba(10, 24, 48, ${alpha * 0.75})`;
        g.stroke();
      }
    }
  }
  ring(900, 5, "#c79b45");
  ring(882, 2.5, "#c79b45");
  g.save();
  g.translate(1024, 1024);
  g.strokeStyle = g.fillStyle = "#1f4c78";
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

/** Light around a flame, in flat steps. */
export const haloTexture = () => once("halo", async () => {
  const [canvas, g] = sheet(512, 512);
  for (const [radius, alpha] of [[250, 0.06], [180, 0.1], [118, 0.2]]) {
    g.beginPath();
    g.arc(256, 256, radius, 0, 7);
    g.fillStyle = `rgba(255, 150, 60, ${alpha})`;
    g.fill();
  }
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
  g.drawImage(await picture(value === null ? `${ART}/cardback.webp` : `${ART}/card-face.webp`), 0, 0, 330, 480);
  if (value === null) return canvas;
  g.fillStyle = value < 0 ? "#a5281f" : INK;
  g.font = `700 230px ${await fontOf("display")}`;
  g.textAlign = "center";
  g.fillText(value < 0 ? `−${-value}` : String(value), 165, 265);
  return canvas;
});

/** One face of the die: a triangle pointing up, brass around ivory. */
export const dieTexture = (value: number) => once(`die ${value}`, async () => {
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

export const chipTexture = (part: "side" | "top") => once(`chip ${part}`, async () => {
  const [canvas, g] = sheet(512, part === "side" ? 64 : 512);
  if (part === "side") {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? "#efe4c6" : "#c0261f";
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
    g.fillStyle = i % 2 ? "#efe4c6" : "#d9372c";
    g.fill();
  }
  for (const [radius, fill] of [[176, INK], [168, "#efe4c6"], [152, INK], [145, "#d9372c"]] as const) {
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
