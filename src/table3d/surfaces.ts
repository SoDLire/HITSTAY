import { ART, dice, INK, once, picture, sheet, stroke } from "./textures";

type Ink2d = CanvasRenderingContext2D;
type Grain = { count: number; fill: string; thick: number; long: number };

const WOOD = { width: 1024, height: 256 };

/** Pen strokes along the grain: they tile along x. */
function grain(g: Ink2d, next: () => number, { count, fill, thick, long }: Grain): void {
  g.fillStyle = fill;
  for (let i = 0; i < count; i++) {
    const [x, y, length, bend, width] = [next() * WOOD.width, 10 + next() * (WOOD.height - 20), long * (0.5 + next()), (next() - 0.5) * 16, thick * (0.5 + next() * 0.5)];
    for (const shift of [0, -WOOD.width]) stroke(g, x + shift, y, length, width, bend);
  }
}

/** A knot, and the grain that parts around it. */
function knot(g: Ink2d, x: number, y: number, size: number): void {
  g.strokeStyle = INK;
  for (const [reach, width] of [[1, 3], [1.8, 2], [2.7, 1.4]]) {
    g.beginPath();
    g.ellipse(x, y, size * reach * 1.9, size * reach * 0.62, 0, 0, 7);
    g.lineWidth = width;
    g.stroke();
  }
  g.fillStyle = INK;
  g.beginPath();
  g.ellipse(x, y, size * 1.1, size * 0.36, 0, 0, 7);
  g.fill();
}

/** Flat colour, wide veins lighter and darker, then the pen: the grain runs along x and tiles. */
export const woodTexture = (colour: string, seed = 7) => once(`wood ${colour} ${seed}`, async () => {
  const [canvas, g] = sheet(WOOD.width, WOOD.height);
  const next = dice(seed);
  g.fillStyle = colour;
  g.fillRect(0, 0, WOOD.width, WOOD.height);
  grain(g, next, { count: 7, fill: "#ffcf9626", thick: 20, long: 460 });
  grain(g, next, { count: 8, fill: "#00000038", thick: 18, long: 420 });
  grain(g, next, { count: 10, fill: "#ffd9a82b", thick: 5, long: 300 });
  knot(g, 180 + next() * 660, 70 + next() * 110, 13);
  grain(g, next, { count: 24, fill: INK, thick: 3.4, long: 330 });
  return canvas;
}, true);

/** Where two lengths of the rail meet. */
function scarf(g: Ink2d, x: number): void {
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(x, 0);
  g.lineTo(x + 26, WOOD.height * 0.45);
  g.lineTo(x - 14, WOOD.height * 0.5);
  g.lineTo(x + 12, WOOD.height);
  g.stroke();
}

/** The rail is polished by the sleeves: the lamp runs along its shoulders, in strokes that break here and there. */
export const railTexture = (colour: string) => once(`rail ${colour}`, async () => {
  const [canvas, g] = sheet(WOOD.width, WOOD.height);
  g.drawImage((await woodTexture(colour)).image as HTMLCanvasElement, 0, 0);
  const next = dice(19);
  const shine = [[140, 15, "#d2763440"], [133, 6, "#f0a056a0"], [128, 3, "#ffe2b4b0"], [84, 9, "#d2763438"], [80, 3.4, "#f0b070a0"]] as const;
  for (const [y, thick, fill] of shine) {
    g.fillStyle = fill;
    for (let x = next() * 60; x < WOOD.width; x += 190 + next() * 260) {
      const [level, length, width, bend] = [y + (next() - 0.5) * 9, 110 + next() * 230, thick * (0.55 + next() * 0.45), (next() - 0.5) * 5];
      for (const shift of [0, -WOOD.width]) stroke(g, x + shift, level, length, width, bend);
    }
  }
  grain(g, next, { count: 16, fill: INK, thick: 3, long: 380 });
  scarf(g, 610);
  return canvas;
}, true);

/** Planks side by side, for the floor and the walls. */
export const planksTexture = (colour: string) => once(`planks ${colour}`, async () => {
  const [canvas, g] = sheet(1024, 1024);
  for (let i = 0; i < 8; i++) {
    g.drawImage((await woodTexture(colour, 11 + i * 31)).image as HTMLCanvasElement, 0, i * 128, 1024, 128);
    g.fillStyle = i % 3 ? "#0000001a" : "#ffffff0d";
    g.fillRect(0, i * 128, 1024, 128);
    const joint = (i * 397) % 1024;
    g.fillStyle = INK;
    g.fillRect(0, i * 128, 1024, 7);
    g.fillRect(joint, i * 128, 6, 128);
    for (const x of [joint - 16, joint + 22]) for (const y of [34, 98]) g.fillRect(x, i * 128 + y, 6, 6);
    // The edge the lamp catches.
    g.fillStyle = "#ffcf961f";
    g.fillRect(0, i * 128 + 7, 1024, 5);
  }
  return canvas;
}, true);

/** Old brass: worn bright where it is touched, brown where it is not. */
export const brassTexture = () => once("brass", async () => {
  const [canvas, g] = sheet(256, 256);
  const next = dice(53);
  g.fillStyle = "#a97c34";
  g.fillRect(0, 0, 256, 256);
  const marks: [number, string, number][] = [[14, "#6d481c66", 20], [10, "#e9c06a59", 14], [16, "#3a25124d", 3], [8, "#fff0c480", 2.4]];
  for (const [count, fill, thick] of marks) {
    g.fillStyle = fill;
    for (let i = 0; i < count; i++) stroke(g, next() * 256 - 40, next() * 256, 40 + next() * 120, thick * (0.5 + next() * 0.5), (next() - 0.5) * 20);
  }
  // Both edges of the strap, and the light that runs along them.
  for (const [x, width, colour] of [[0, 15, INK], [241, 15, INK], [15, 8, "#f6d48a"], [235, 6, "#5b3a17"]] as const) { g.fillStyle = colour; g.fillRect(x, 0, width, 256); }
  return canvas;
}, true);

/** The two groups of waves of `waves.webp`: where each one is in the picture, in thousandths of its width, and how wide for its height. */
const GROUPS = { left: { x: 0, width: 593, height: 1 }, right: { x: 598, width: 402, height: 0.772 } } as const;
type Wave = { group: keyof typeof GROUPS; x: number; y: number; width: number; isMirrored?: boolean; alpha: number };

/** The sheet of the cloth is square, the table is not: a wave is drawn that many times higher than wide, to be seen as it was painted. */
const CLOTHS: Record<"wide" | "long", { stretch: number; waves: Wave[] }> = {
  wide: { stretch: 3.2, waves: [
    { group: "left", x: 60, y: 640, width: 860, alpha: 0.62 }, { group: "right", x: 1230, y: 620, width: 700, alpha: 0.62 },
    { group: "right", x: 560, y: 1480, width: 560, alpha: 0.4 }, { group: "right", x: 300, y: 130, width: 400, alpha: 0.34, isMirrored: true }, { group: "right", x: 1330, y: 130, width: 400, alpha: 0.34 },
  ] },
  long: { stretch: 1.08, waves: [
    { group: "left", x: 90, y: 1270, width: 1010, alpha: 0.6 }, { group: "right", x: 1120, y: 1180, width: 800, alpha: 0.6 },
    { group: "right", x: 120, y: 700, width: 540, alpha: 0.42, isMirrored: true }, { group: "left", x: 1290, y: 640, width: 640, alpha: 0.42, isMirrored: true },
  ] },
};

/** The waves of the painted table, all in one colour. */
async function drawWaves(g: Ink2d, { stretch, waves }: (typeof CLOTHS)["wide"]): Promise<void> {
  const image = await picture(`${ART}/waves.webp`);
  const [own, h] = sheet(2048, 2048);
  for (const { group, x, y, width, isMirrored, alpha } of waves) {
    const { x: from, width: share, height } = GROUPS[group];
    const [sx, sw, sh] = [(from * image.width) / 1000, (share * image.width) / 1000, height * image.height];
    h.save();
    h.globalAlpha = alpha;
    h.translate(isMirrored ? x + width : x, y);
    h.scale(isMirrored ? -1 : 1, 1);
    h.drawImage(image, sx, 0, sw, sh, 0, 0, width, ((width * sh) / sw) * stretch);
    h.restore();
  }
  image.close();
  h.globalCompositeOperation = "source-in";
  const tint = h.createRadialGradient(1024, 1100, 200, 1024, 1024, 1024);
  for (const [at, colour] of [[0, "#8fb6dc"], [0.6, "#6c95c0"], [1, "#3f638c"]] as const) tint.addColorStop(at, colour);
  h.fillStyle = tint;
  h.fillRect(0, 0, 2048, 2048);
  g.drawImage(own, 0, 0);
}

/** Night-blue cloth, almost black under the rail: painted waves towards the edge, a gold thread. */
export const clothTexture = (kind: keyof typeof CLOTHS) => once(`cloth ${kind}`, async () => {
  const [canvas, g] = sheet(2048, 2048);
  const next = dice(41);
  const depth = g.createRadialGradient(1024, 1120, 60, 1024, 1024, 1024);
  for (const [at, colour] of [[0, "#2f5d8c"], [0.35, "#204467"], [0.72, "#122b49"], [0.93, "#0a1a31"], [1, "#050d1b"]] as const) depth.addColorStop(at, colour);
  g.fillStyle = depth;
  g.fillRect(0, 0, 2048, 2048);
  // Brushed, as the painted table: wide strokes first, then the weave that catches the light.
  for (let i = 0; i < 70; i++) {
    g.fillStyle = i % 2 ? "#8fc0f009" : "#00081a12";
    stroke(g, next() * 2048 - 300, next() * 2048, 500 + next() * 700, 40 + next() * 60, (next() - 0.5) * 120);
  }
  for (let i = 0; i < 7000; i++) {
    g.fillStyle = i % 2 ? "#a8cef20d" : "#00000026";
    g.fillRect(next() * 2048, next() * 2048, 4 + next() * 12, 2 + next() * 2);
  }
  await drawWaves(g, CLOTHS[kind]);
  for (const [radius, width, colour] of [[962, 9, "#050b16"], [958, 5, "#b98d42"], [940, 2, "#b98d42a0"]] as const) {
    g.beginPath();
    g.arc(1024, 1024, radius, 0, 7);
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.stroke();
  }
  return canvas;
});

/** Strands twisted around each other: runs along x. */
export const ropeTexture = () => once("rope", async () => {
  const [canvas, g] = sheet(64, 64);
  g.fillStyle = "#8a6a42";
  g.fillRect(0, 0, 64, 64);
  const strand = (colour: string, width: number, aside: number) => {
    g.lineWidth = width;
    g.strokeStyle = colour;
    for (const x of [-64, 0, 64]) { g.beginPath(); g.moveTo(x + aside, 64); g.quadraticCurveTo(x + 40 + aside, 40, x + 64 + aside, 0); g.stroke(); }
  };
  strand("#c49d64", 14, 24);
  strand(INK, 8, 0);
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

/** Paper stretched over hoops. */
export const paperTexture = () => once("paper", async () => {
  const [canvas, g] = sheet(512, 256);
  const tall = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, colour] of [[0, "#e79a45"], [0.2, "#ffe2a6"], [0.5, "#fffaea"], [0.8, "#ffe2a6"], [1, "#e08a35"]] as const) tall.addColorStop(at, colour);
  g.fillStyle = tall;
  g.fillRect(0, 0, 512, 256);
  for (let y = 18; y < 250; y += 36.6) {
    g.fillStyle = "#a65a1c";
    g.fillRect(0, y, 512, 3.4);
    g.fillStyle = "#fff6dc80";
    g.fillRect(0, y + 4, 512, 4);
  }
  g.fillStyle = "#7a3d14";
  for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 4, 256);
  return canvas;
});

/** What the eye sees of a lit paper ball: almost white in the middle, where the flame is, and orange where the paper turns away. */
export const emberTexture = () => once("ember", async () => {
  const [canvas, g] = sheet(128, 128);
  const ember = g.createRadialGradient(64, 70, 4, 64, 64, 64);
  for (const [at, colour] of [[0, "#fffbe8"], [0.45, "#ffe9ae"], [0.75, "#ffbe5a"], [1, "#d06a1c"]] as const) ember.addColorStop(at, colour);
  g.fillStyle = ember;
  g.fillRect(0, 0, 128, 128);
  return canvas;
});

/** What the moon draws in the dust: soft on both sides, gone before the floor. */
export const shaftTexture = () => once("shaft", async () => {
  const [canvas, g] = sheet(64, 128);
  const across = g.createLinearGradient(0, 0, 64, 0);
  for (const [at, alpha] of [[0, 0], [0.3, 1], [0.7, 1], [1, 0]]) across.addColorStop(at, `rgba(120, 170, 240, ${alpha})`);
  g.fillStyle = across;
  g.fillRect(0, 0, 64, 128);
  g.globalCompositeOperation = "destination-in";
  const down = g.createLinearGradient(0, 0, 0, 128);
  for (const [at, alpha] of [[0, 1], [0.5, 0.5], [1, 0]]) down.addColorStop(at, `rgba(0, 0, 0, ${alpha})`);
  g.fillStyle = down;
  g.fillRect(0, 0, 64, 128);
  return canvas;
});
