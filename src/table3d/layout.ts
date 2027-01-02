/**
 * Where everything stands around the table, and where the eye sees it. The scene places its objects with it and the
 * page lays names and numbers over them, before the scene is even loaded: nothing here may import three.js.
 */
export type Point = readonly [x: number, y: number, z: number];
/** The part of the page the table is framed in, in pixels: the scene goes on around it. */
export type Frame = { x: number; y: number; width: number; height: number; /** The hand and the buttons lie over its lower part. */ isUnderHud: boolean };

type Shape = {
  /** Half-axes of the table: across, away from the player, then towards them, where its edge leaves the screen. */
  a: number; b: number; near: number; /** Width of the wood the hands lie on, from the rail to the cloth, at the far end of the table. */ ledge: number;
  eye: Point; aim: Point; /** Vertical, in degrees. */ fov: number; /** Narrower than this (width over height), the view opens to keep the captains at both ends. */ ratio: number;
  captain: { away: number; scale: number };
  /** Angle the captains take around the table, on each side of its far end. Null: at equal distances from left to right. */
  arc: number | null;
  /** Hands are turned towards a point this far in front of the table: closer, long ones would run into each other. */
  reader: number;
  /** `inside`: from the rail to the middle of the first row, or to its top when cards are stacked. `tilt`: how far a card stands up from the cloth, towards the eye. `peek`: what shows of a hidden card beside its neighbour. `isStacked`: a long hand grows towards the middle of the table, each row over the foot of the one before, and keeps its size: its numbers are printed at the top of the cards. */
  cards: { inside: number; scale: number; tilt: number; peek: number; isStacked: boolean };
  plate: { out: number; up: number };
  deck: Point; die: Point; pot: Point; /** Of these three. */ small: number;
};

/** From one card to the next, in card widths: each lies on the margin of the one before, never on its number. */
const PITCH = { apart: 0.82, stacked: 0.7 };

/** The whole screen: your hand lies on the lower left, the decision on the lower right. */
const WIDE: Shape = {
  a: 3.8, b: 1.95, near: 3.4, ledge: 0.74, eye: [0, 3.7, 6.5], aim: [0, 0.32, -0.6], fov: 38, ratio: 1.77,
  arc: null, reader: 7, captain: { away: 0.62, scale: 1.32 }, cards: { inside: 0.44, scale: 0.92, tilt: 0.36, peek: PITCH.apart, isStacked: false }, plate: { out: 0.22, up: 0.26 },
  deck: [-0.97, 0, 0.91], die: [0, 0, 1.05], pot: [1.1, 0, 0.97], small: 1.4,
};
/** Above or beside the hand and the buttons, on a phone: captains sit all around a long table, the last ones lower. No name comes near a face. */
const SMALL: Shape = {
  a: 2.33, b: 2.91, near: 7, ledge: 0.5, eye: [0, 5.79, 6.55], aim: [0, 1.15, -0.73], fov: 36, ratio: 1.07,
  arc: 1.57, reader: 4, captain: { away: 0.4, scale: 1.4 }, cards: { inside: 0.15, scale: 1.35, tilt: 0.21, peek: 0.3, isStacked: true }, plate: { out: 0.35, up: 0.51 },
  deck: [-0.76, 0, 1.38], die: [0, 0, 1.46], pot: [0.9, 0, 1.28], small: 1.12,
};
/** The table of a screen, and that of a phone: their cloths are drawn to these measures. */
export const TABLES = { wide: WIDE, long: SMALL };
/** A frame wider than an upright phone's ends sooner: there the deck, the die and the pot stand farther, up to this, or their words would fall under it. */
const FARTHER = { from: 0.9, by: 2, most: 0.44 };
/** Names keep their size on the smallest phones too: under this height, in pixels, hands lie farther from them, for each pixel missing. */
const SHORT = { under: 300, by: 0.0043 };
/** Any larger, heads would leave by the top. */
const GROWN_MAX = 1.3;
/** A wide frame gets a wide table: captains and names keep the same share of the screen on a short phone. */
export function shapeOf({ width, height, isUnderHud }: Frame): Shape {
  const shape = isUnderHud ? WIDE : SMALL;
  const stretch = Math.max(1, width / height / shape.ratio);
  // Names keep their size on a short phone: captains grow with the table, or theirs would cover the faces.
  const scale = shape.captain.scale * (isUnderHud ? 1 : Math.min(stretch, GROWN_MAX));
  const back = isUnderHud ? 0 : Math.min(Math.max(0, (width / height - FARTHER.from) * FARTHER.by), FARTHER.most);
  const [deck, die, pot] = [shape.deck, shape.die, shape.pot].map(([x, y, z]): Point => [x, y, z - back]);
  const inside = shape.cards.inside + (isUnderHud ? 0 : Math.max(0, SHORT.under - height) * SHORT.by);
  return { ...shape, a: shape.a * stretch, captain: { ...shape.captain, scale }, cards: { ...shape.cards, inside }, deck, die, pot };
}

/** Where each stack of the pot stands, before `Shape.small`: the red chips first, in front, where they stay when larger ones join them. They grow away from the amount, which is written on their right. */
export const STACKS = [[0, 0], [-0.34, 0.05], [-0.16, -0.29], [-0.5, -0.25], [-0.66, 0.08]] as const;
/** Cards in a full deck, how many sheets are drawn for them, and how far apart. */
export const DECK = { cards: 35, sheets: 20, step: 0.0165 };
export const CHIP = { radius: 0.15, thick: 0.05 };
/** How high a thrown chip goes, for its length: it skims over the cloth. Any higher, it would pass over the cards of the captains beside. */
const ARC = 0.04;
/** Where a thrown chip is, `t` going from 0 to 1. */
export function flightAt([x, y, z]: Point, to: Point, t: number): Point {
  const high = Math.sin(t * Math.PI) * Math.hypot(to[0] - x, to[1] - y, to[2] - z) * ARC;
  return [x + (to[0] - x) * t, y + (to[1] - y) * t + high, z + (to[2] - z) * t];
}

/** From 0, the left end of the table, to 1: the same place for everyone, in playing order. */
const seatAt = (index: number, count: number): number => 0.5 + ((index + 0.5) / count - 0.5) * 0.96;
/** From -1, the left end of the table, to 1. */
export const sideOf = (index: number, count: number): number => 2 * seatAt(index, count) - 1;
/** Every portrait is drawn looking to the left: on that side of the table, it would turn its back on everyone. It is shown turned over. */
export const isTurnedOver = (index: number, count: number): boolean => sideOf(index, count) < 0;

/** At equal distances from left to right, both ends of the table are as readable as its middle. */
const SPREAD = 1.12;
export type Seat = { chair: Point; plate: Point; hand: Point; /** Which way the cards are turned, around the vertical. */ turn: number; /** How wide a hand may be. */ room: number };
/** Between neighbours on a long table, for each number of captains from two. */
const ROOMS = [1.5, 1.25, 0.95, 0.76, 0.65];

export function seatsOf({ a, b, arc, reader, captain, cards, plate }: Shape, count: number): Seat[] {
  const room = cards.isStacked ? ROOMS[count - 2] : ROOM;
  return Array.from({ length: count }, (_, i) => {
    const side = sideOf(i, count);
    const cos = arc === null ? SPREAD * side : Math.sin(arc * side);
    const sin = -Math.sqrt(1 - cos * cos);
    const long = Math.hypot(b * cos, a * sin);
    const from = (distance: number, up: number): Point => [a * cos + (b * cos / long) * distance, up, b * sin + (a * sin / long) * distance];
    const hand = from(-cards.inside, 0);
    return { chair: from(captain.away, 0), plate: from(plate.out, plate.up), hand, turn: Math.atan2(-hand[0], reader - hand[2]), room };
  });
}

/** Against the windows, straight behind a head as the eye sees it: nobody nearer, nor their cards, is ever covered. `size`: how much larger things must be there to look the same. */
const WALL = -3.6;
export function behind({ eye }: Shape, head: Point): { at: Point; size: number } {
  const size = (eye[2] - WALL) / (eye[2] - head[2]);
  return { at: [eye[0] + (head[0] - eye[0]) * size, eye[1] + (head[1] - eye[1]) * size, WALL], size };
}

/** The wood the hands lie on stands this much over the cloth. */
export const LEDGE_HIGH = 0.02;
/** A printed card, in the units of the scene. */
export const CARD = { width: 0.44, height: 0.64, thick: 0.012 };
const LIFT = 0.016;
/** From one row to the next, in card heights: standing up as they do, any closer and the first row would hide the numbers behind it. */
const ROW = { apart: 1.2, stacked: 0.745 };
/** Without stacking: how wide a hand may be, and how small it gets before it takes a second row, which is no larger. */
const ROOM = 1.15;
const LEAST = 0.66;
/** Stacked: how far a hand may go towards the middle of the table, from its edge. */
const DEEP = 1.77;
/** Cards dealt to each captain, one of which is shown. */
const DEALT = 3;
/** The number of a stacked card, from the middle of the card, in parts of its width and height: above the next row, and left of the next card. */
export const CORNER = { across: -0.15, up: 0.175, wide: 0.64, high: 0.55 };
/** From the middle of a card to the plaque laid over its lower edge, in card heights: just under its number. */
const PLAQUE = 0.42;

export type Laid = { at: Point; scale: number };

/** Where each card of a row stands, in card widths from its first one. A hidden card only has to be counted: it slides under its neighbours, without bringing closer the ones that can be read. */
function pitchesOf(row: readonly boolean[], peek: number, pitch: number): number[] {
  return row.reduce<number[]>((at, isHidden, i) => {
    if (i === 0) return [0];
    const read = isHidden ? -1 : row.lastIndexOf(false, i - 1);
    return [...at, Math.max(at[i - 1] + peek, read < 0 ? 0 : at[read] + pitch)];
  }, []);
}

type Rows = { lines: number[][]; size: number; step: number };

/** Of the longest row, in card widths. A captain who is out holds no card. */
const widthOf = (lines: number[][]): number => Math.max(0, ...lines.map((line) => line.at(-1) ?? 0)) + 1;

/** One row, then two, then smaller cards. */
function rowsApart({ scale, peek }: Shape["cards"], hidden: readonly boolean[], room: number): Rows {
  const split = (rows: number) => {
    const inRow = Math.ceil(hidden.length / rows);
    return Array.from({ length: Math.ceil(hidden.length / inRow) }, (_, row) => pitchesOf(hidden.slice(row * inRow, (row + 1) * inRow), peek, PITCH.apart));
  };
  const fit = (lines: number[][]) => Math.min(1, room / (widthOf(lines) * CARD.width * scale));
  const [oneLine, twoLines] = [split(1), split(2)];
  const isShort = fit(oneLine) >= LEAST;
  return { lines: isShort ? oneLine : twoLines, size: scale * (isShort ? fit(oneLine) : Math.min(LEAST, fit(twoLines))), step: ROW.apart };
}

/** The cards dealt together as long as some are secret, then row after row: as many in each as makes them the largest. */
function rowsStacked({ inside, scale, peek }: Shape["cards"], hidden: readonly boolean[], room: number): Rows {
  const split = (columns: number): Rows => {
    const first = hidden.includes(true) ? DEALT : columns;
    const others = Array.from({ length: Math.ceil(Math.max(0, hidden.length - first) / columns) }, (_, row) => hidden.slice(first + row * columns, first + (row + 1) * columns));
    const lines = [hidden.slice(0, first), ...others].map((row) => pitchesOf(row, peek, PITCH.stacked));
    const deep = (lines.length - 1) * ROW.stacked + 1;
    return { lines, size: Math.min(scale, room / (widthOf(lines) * CARD.width), (DEEP - inside) / (deep * CARD.height)), step: ROW.stacked };
  };
  return [2, 3, 4].map(split).reduce((best, next) => (next.size > best.size ? next : best));
}

/** Lays a hand in front of a seat, whatever its length. `hidden`: its cards, true for those nobody else sees. `front`: where its bet, then its total, is written. */
export function layHand({ cards: shape }: Shape, { hand, turn, room }: Seat, hidden: readonly boolean[]): { cards: Laid[]; front: Point } {
  const { tilt, isStacked } = shape;
  const { lines, size, step } = (isStacked ? rowsStacked : rowsApart)(shape, hidden, room);
  const start = isStacked ? 0.5 : 0;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [deep, rise] = [Math.cos(tilt) * CARD.height * size, Math.sin(tilt) * CARD.height * size];
  const place = (across: number, ahead: number, up: number): Point => [hand[0] + across * cos + ahead * sin, up, hand[2] - across * sin + ahead * cos];
  const cards = lines.flatMap((line, row) => line.map((at, n): Laid => {
    const isOver = !hidden[lines.slice(0, row).flat().length + n];
    // Under a pitch, whoever comes last covers the others: what can be read goes on top.
    const layer = n + (isOver && isStacked ? line.length : 0);
    return { at: place((at - line[line.length - 1] / 2) * CARD.width * size, (row * step + start) * CARD.height * size, LEDGE_HIGH + rise / 2 + 0.012 + layer * LIFT), scale: size };
  }));
  return { cards, front: place(0, ((lines.length - 1) * step + start) * CARD.height * size + deep * PLAQUE, 0) };
}

/** Height of the square every captain is drawn in, and how far it goes below the top of the table. */
export const BUST = { size: 1.9, below: -0.62 };
/** Between the eyes, in that square: the drawings all share it. Turned over, they are on the other side of its middle. */
export const EYES = { x: (0.459 - 0.5) * BUST.size, y: BUST.below + BUST.size * (1 - 0.22) };
/** A captain who acts, or wins, stands forward: how far up and towards the eye, and how much larger. */
export const FORWARD = { up: 0.1, near: 0.2, scale: 1.3 };

const minus = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const dot = (p: Point, q: Point): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p: Point, q: Point): Point => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (p: Point): Point => { const long = Math.hypot(...p); return [p[0] / long, p[1] / long, p[2] / long]; };

/** Half of the vertical angle of view, as a tangent. */
export const openingOf = ({ fov, ratio }: Shape, { width, height }: Frame): number => Math.tan((fov * Math.PI) / 360) * Math.max(1, (ratio * height) / width);

/** From a place of the scene to the frame, in percent of its width and height. */
export function projector(shape: Shape, frame: Frame): (point: Point) => readonly [left: number, top: number] {
  const ahead = unit(minus(shape.aim, shape.eye));
  const right = unit(cross(ahead, [0, 1, 0]));
  const up = cross(right, ahead);
  const opening = openingOf(shape, frame);
  return (point) => {
    const to = minus(point, shape.eye);
    const reach = dot(to, ahead) * opening;
    return [50 + (50 * dot(to, right) * frame.height) / (reach * frame.width), 50 - (50 * dot(to, up)) / reach];
  };
}

/** The die stands on its lower point, and leans back until its number faces the eye. From its middle to both its points, before `Shape.small`. */
export const DIE = { size: 0.33, lean: 0.44 };
/** Its upper point: higher, and a little behind the one it stands on. */
const TOP_OF_DIE = { up: 2 * DIE.size * Math.cos(DIE.lean), away: 2 * DIE.size * Math.sin(DIE.lean) };
/** Height of a bet as the page writes it: a share of the frame under the hand (globals.css), pixels on a phone. */
const writtenHeight = ({ height, isUnderHud }: Frame): number => (isUnderHud ? height * 0.026 : 17);
/** From its middle to the first word beside it, before `Shape.small`. */
const BESIDE_DIE = DIE.size + 0.1;

/** From where they stand to their words, before `Shape.small`. */
const BEFORE = { deck: 0.36, die: 0.17, pot: 0.26 };
const BESIDE = { deck: { right: -0.33, near: 0.16 }, pot: { right: 0.2, near: -0.11 } };
/** Where the words of the deck, of the die and of the pot start: before them on the cloth, or beside them when the hand lies just below: that of the deck ends on its left, away from the die. */
export function wordsOf(shape: Shape, { isUnderHud }: Frame): Record<"deck" | "die" | "pot", Point> {
  const from = ([x, y, z]: Point, right: number, near: number): Point => [x + right * shape.small, y, z + near * shape.small];
  const pile = (name: "deck" | "pot"): Point => (isUnderHud ? from(shape[name], BESIDE[name].right, BESIDE[name].near) : from(shape[name], 0, BEFORE[name]));
  return { deck: pile("deck"), die: from(shape.die, 0, BEFORE.die), pot: pile("pot") };
}

/** Across the screen, in percent: from a head to the middle of what it says, and where that may be, between the logo and the title, then between the title and the menu. */
const SAY = { beside: 14.5, left: [20.5, 37.5], right: [62.5, 84.5] } as const;
/** What a captain says is written beside the head, away from the middle of the table: on the other side for those at both ends, who have no room there. */
export function sayAt(head: number): number {
  const [from, to] = head < 50 ? SAY.left : SAY.right;
  const [before, after] = [-SAY.beside, SAY.beside].map((aside) => Math.min(Math.max(head + aside, from), to));
  const [out, back] = head < 50 ? [before, after] : [after, before];
  return Math.abs(out - head) >= Math.min(Math.abs(back - head), SAY.beside - 5) ? out : back;
}

/** Where the bet, then the total, of a hand is written: on the cloth before it, beside the die when it would be read on it. */
export function writtenAt(shape: Shape, frame: Frame, [x, y, z]: Point): Point {
  const project = projector(shape, frame);
  const bottom = project([x, y, z])[1] + (100 * writtenHeight(frame)) / frame.height;
  const tip = project([shape.die[0], TOP_OF_DIE.up * shape.small, shape.die[2] - TOP_OF_DIE.away * shape.small])[1];
  return Math.abs(x) < 0.1 && bottom > tip ? [BESIDE_DIE * shape.small, y, z] : [x, y, z];
}
