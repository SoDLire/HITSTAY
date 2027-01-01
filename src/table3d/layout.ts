/**
 * Where everything stands around the table, and where the eye sees it. The scene places its objects with it and the
 * page lays names and numbers over them, before the scene is even loaded: nothing here may import three.js.
 */
export type Point = readonly [x: number, y: number, z: number];
/** The part of the page the table is framed in, in pixels: the scene goes on around it. */
export type Frame = { x: number; y: number; width: number; height: number; /** The hand and the buttons lie over its lower part. */ isUnderHud: boolean };

type Shape = {
  /** Half-axes of the table. */
  a: number; b: number;
  eye: Point; aim: Point; /** Vertical, in degrees. */ fov: number; /** Narrower than this (width over height), the view opens to keep the captains at both ends. */ ratio: number;
  captain: { away: number; scale: number };
  /** Angle the captains take around the table, on each side of its far end. Null: at equal distances from left to right. */
  arc: number | null;
  /** Hands are turned towards a point this far in front of the table: closer, long ones would run into each other. */
  reader: number;
  /** `inside`: from the rail to the first row. `room`: width a hand may take. `tilt`: how far a card stands up from the cloth, towards the eye. `peek`: what shows of a hidden card beside its neighbour. */
  cards: { inside: number; scale: number; room: number; tilt: number; peek: number };
  plate: { out: number; up: number };
  deck: Point; die: Point; pot: Point; /** Of these three. */ small: number;
};

/** From one card to the next, in card widths: each lies on the margin of the one before, never on its number. */
const PITCH = 0.82;

/** The whole screen: your hand lies on the lower left, the decision on the lower right. */
const WIDE: Shape = {
  a: 3.8, b: 1.95, eye: [0, 3.7, 6.5], aim: [0, 0.32, -0.6], fov: 38, ratio: 1.77,
  arc: null, reader: 7, captain: { away: 0.62, scale: 1.32 }, cards: { inside: 0.5, scale: 0.92, room: 1.15, tilt: 0.36, peek: PITCH }, plate: { out: 0.22, up: 0.26 },
  deck: [-0.92, 0, 0.7], die: [0, 0, 0.7], pot: [0.9, 0, 0.7], small: 0.86,
};
/** Above or beside the hand and the buttons, on a phone: captains sit all around a long table, the last ones lower. No name comes near a face. */
const SMALL: Shape = {
  a: 2.33, b: 2.91, eye: [0, 5.79, 6.55], aim: [0, 1.15, -0.73], fov: 36, ratio: 1.07,
  arc: 1.57, reader: 3.28, captain: { away: 0.4, scale: 1.4 }, cards: { inside: 0.39, scale: 1, room: 0.73, tilt: 0.21, peek: 0.3 }, plate: { out: 0.35, up: 0.51 },
  deck: [-0.95, 0, 1], die: [0, 0, 0.96], pot: [0.86, 0, 1], small: 0.78,
};
/** Any larger, heads would leave by the top. */
const GROWN_MAX = 1.3;
/** A wide frame gets a wide table: captains and names keep the same share of the screen on a short phone. */
export function shapeOf({ width, height, isUnderHud }: Frame): Shape {
  const shape = isUnderHud ? WIDE : SMALL;
  const stretch = Math.max(1, width / height / shape.ratio);
  // Names keep their size on a short phone: captains grow with the table, or theirs would cover the faces.
  const scale = shape.captain.scale * (isUnderHud ? 1 : Math.min(stretch, GROWN_MAX));
  return { ...shape, a: shape.a * stretch, captain: { ...shape.captain, scale } };
}

/** From 0, the left end of the table, to 1: the same place for everyone, in playing order. */
const seatAt = (index: number, count: number): number => 0.5 + ((index + 0.5) / count - 0.5) * 0.96;
/** From -1, the left end of the table, to 1. */
export const sideOf = (index: number, count: number): number => 2 * seatAt(index, count) - 1;
/** Every portrait is drawn looking to the left: on that side of the table, it would turn its back on everyone. It is shown turned over. */
export const isTurnedOver = (index: number, count: number): boolean => sideOf(index, count) < 0;

/** At equal distances from left to right, both ends of the table are as readable as its middle. */
const SPREAD = 1.12;
export type Seat = { chair: Point; plate: Point; hand: Point; /** Which way the cards are turned, around the vertical. */ turn: number };

export function seatsOf({ a, b, arc, reader, captain, cards, plate }: Shape, count: number): Seat[] {
  return Array.from({ length: count }, (_, i) => {
    const side = sideOf(i, count);
    const cos = arc === null ? SPREAD * side : Math.sin(arc * side);
    const sin = -Math.sqrt(1 - cos * cos);
    const long = Math.hypot(b * cos, a * sin);
    const from = (distance: number, up: number): Point => [a * cos + (b * cos / long) * distance, up, b * sin + (a * sin / long) * distance];
    const hand = from(-cards.inside, 0);
    return { chair: from(captain.away, 0), plate: from(plate.out, plate.up), hand, turn: Math.atan2(-hand[0], reader - hand[2]) };
  });
}

/** Against the windows, straight behind a head as the eye sees it: nobody nearer, nor their cards, is ever covered. `size`: how much larger things must be there to look the same. */
const WALL = -3.6;
export function behind({ eye }: Shape, head: Point): { at: Point; size: number } {
  const size = (eye[2] - WALL) / (eye[2] - head[2]);
  return { at: [eye[0] + (head[0] - eye[0]) * size, eye[1] + (head[1] - eye[1]) * size, WALL], size };
}

/** A printed card, in the units of the scene. */
export const CARD = { width: 0.44, height: 0.64, thick: 0.012 };
const LIFT = 0.016;
/** From one row to the next, in card heights: standing up as they do, any closer and the first row would hide the numbers behind it. */
const ROW = 1.2;
/** Under this, a second row reads better than smaller cards. */
const SHRUNK = 0.86;

export type Laid = { at: Point; scale: number };

/** Where each card of a row stands, in card widths from its first one. A hidden card only has to be counted: it slides under its neighbours, without bringing closer the ones that can be read. */
function pitchesOf(row: readonly boolean[], peek: number): number[] {
  return row.reduce<number[]>((at, isHidden, i) => {
    if (i === 0) return [0];
    const read = isHidden ? -1 : row.lastIndexOf(false, i - 1);
    return [...at, Math.max(at[i - 1] + peek, read < 0 ? 0 : at[read] + PITCH)];
  }, []);
}

/** Lays a hand in front of a seat, whatever its length: a second row first, then smaller cards. `hidden`: its cards, true for those nobody else sees. `front`: the free cloth before it. */
export function layHand({ cards: { scale, room, tilt, peek } }: Shape, { hand, turn }: Seat, hidden: readonly boolean[]): { cards: Laid[]; front: Point } {
  const split = (rows: number) => {
    const inRow = Math.ceil(hidden.length / rows);
    return Array.from({ length: Math.ceil(hidden.length / inRow) }, (_, row) => pitchesOf(hidden.slice(row * inRow, (row + 1) * inRow), peek));
  };
  const fit = (lines: number[][]) => Math.min(1, room / ((Math.max(...lines.map((line) => line[line.length - 1])) + 1) * CARD.width * scale));
  const [oneLine, twoLines] = [split(1), split(2)];
  const lines = fit(oneLine) >= SHRUNK ? oneLine : twoLines;
  const size = scale * fit(lines);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [deep, rise] = [Math.cos(tilt) * CARD.height * size, Math.sin(tilt) * CARD.height * size];
  const place = (across: number, ahead: number, up: number): Point => [hand[0] + across * cos + ahead * sin, up, hand[2] - across * sin + ahead * cos];
  const cards = lines.flatMap((line, row) => line.map((at, n): Laid => {
    const isOver = !hidden[row * lines[0].length + n];
    // Under a pitch, whoever comes last covers the others: what can be read goes on top.
    const layer = n + (isOver && peek < PITCH ? line.length : 0);
    return { at: place((at - line[line.length - 1] / 2) * CARD.width * size, row * CARD.height * size * ROW, rise / 2 + 0.012 + layer * LIFT), scale: size };
  }));
  return { cards, front: place(0, (lines.length - 1) * CARD.height * size * ROW + deep * 0.62, 0) };
}

/** Height of the square every captain is drawn in, and how far it goes below the top of the table. */
export const BUST = { size: 1.9, below: -0.62 };
/** Between the eyes, in that square: the drawings all share it. Turned over, they are on the other side of its middle. */
export const EYES = { x: (0.459 - 0.5) * BUST.size, y: BUST.below + BUST.size * (1 - 0.22) };
/** A captain who acts, or wins, stands forward: how far up and towards the eye, and how much larger. */
export const FORWARD = { up: 0.1, near: 0.2, scale: 1.18 };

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

/** How high the die stands in its cup, before `Shape.small`. */
export const DIE_HIGH = 0.85;
/** Height of a bet as the page writes it: a share of the frame under the hand (globals.css), pixels on a phone. */
const writtenHeight = ({ height, isUnderHud }: Frame): number => (isUnderHud ? height * 0.026 : 17);
const BESIDE_DIE = 0.5;

/** Where the bet, then the total, of a hand is written: on the cloth before it, beside the die when it would be read on it. */
export function writtenAt(shape: Shape, frame: Frame, [x, y, z]: Point): Point {
  const project = projector(shape, frame);
  const bottom = project([x, y, z])[1] + (100 * writtenHeight(frame)) / frame.height;
  const tip = project([shape.die[0], DIE_HIGH * shape.small, shape.die[2]])[1];
  return Math.abs(x) < 0.1 && bottom > tip ? [BESIDE_DIE, y, z] : [x, y, z];
}
