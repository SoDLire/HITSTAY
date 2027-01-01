/**
 * The die of the painted table has eight faces, one for each limit from 5 to 12. It is held as it was painted:
 * on its lower point, the drawn number on the front face, and it stops rolling exactly there.
 */
export type Vec = readonly [number, number, number];
export type SeenFace = { points: Vec[]; normal: Vec; value: number; centre: Vec; up: Vec; right: Vec };

export const VALUES = [5, 6, 7, 8, 9, 10, 11, 12] as const;

/** Corners as painted (x right, y up, z towards us): top, bottom, the two of the front edge, the two outer ones. */
const TOP: Vec = [0, 1, 0], BOTTOM: Vec = [0, -1, 0];
const FRONT: Vec[] = [[-0.55, 0.32, 0.72], [0.55, 0.32, 0.72]];
const OUTER: Vec[] = [[-1.02, -0.02, -0.5], [1.02, -0.02, -0.5]];
/** The first one carries the limit. */
export const FACES: readonly (readonly [Vec, Vec, Vec])[] = [
  [BOTTOM, FRONT[1], FRONT[0]], [TOP, FRONT[0], FRONT[1]],
  [TOP, OUTER[0], FRONT[0]], [TOP, FRONT[1], OUTER[1]], [BOTTOM, FRONT[0], OUTER[0]], [BOTTOM, OUTER[1], FRONT[1]],
  [TOP, OUTER[1], OUTER[0]], [BOTTOM, OUTER[0], OUTER[1]],
];

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const unit = (a: Vec): Vec => scale(a, 1 / Math.hypot(...a));

/** Turns around `axis` (Rodrigues). */
function turn(v: Vec, axis: Vec, angle: number): Vec {
  const c = Math.cos(angle);
  return add(add(scale(v, c), scale(cross(axis, v), Math.sin(angle))), scale(axis, dot(axis, v) * (1 - c)));
}

/** Faces turned towards us, the front one last, with `angle` left to roll before `limit` comes to rest. */
export function seenFaces(limit: number, angle: number, axis: Vec = unit([0.25, 0.85, -0.45])): SeenFace[] {
  const values = [limit, ...VALUES.filter((value) => value !== limit)];
  return FACES.map((corners, i) => {
    const points = corners.map((corner) => turn(corner, axis, -angle));
    const centre = scale(points.reduce((sum, point) => add(sum, point)), 1 / 3);
    const flat = unit(cross(add(points[1], scale(points[0], -1)), add(points[2], scale(points[0], -1))));
    const normal = dot(flat, centre) < 0 ? scale(flat, -1) : flat;
    // Numbers are read from the point of the die that their face touches.
    const up = unit(scale(add(points[0], scale(centre, -1)), i === 0 || corners[0] === BOTTOM ? -1 : 1));
    return { points, normal, value: values[i], centre, up, right: cross(up, normal) };
  }).filter((face) => face.normal[2] > 0.02).sort((a, b) => a.normal[2] - b.normal[2]);
}
