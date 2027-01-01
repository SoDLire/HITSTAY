import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { chipGeometry, clothGeometry, deckGeometry, dieGeometry, ringGeometry, strapsGeometry, strokeGeometry } from "./shapes";

const PATH = [0, 1, 2, 3].map((x) => new Vector3(x, 0, 0));
const EYE = new Vector3(1.5, 0, 10);

describe("the trail of a thrown chip", () => {
  it("runs beside the path, as thick as asked, and faces the eye", () => {
    const position = strokeGeometry(PATH, EYE, 0.2, 0.04).getAttribute("position");
    expect(position.count).toBe(PATH.length * 2);
    PATH.forEach((point, i) => {
      const [inner, outer] = [0, 1].map((edge) => new Vector3().fromBufferAttribute(position, i * 2 + edge));
      expect(inner.distanceTo(point)).toBeCloseTo(0.18);
      expect(outer.distanceTo(point)).toBeCloseTo(0.22);
      expect(outer.clone().sub(inner).dot(EYE.clone().sub(point))).toBeCloseTo(0);
    });
  });

  it("takes six indices a step, in order, so that part of it can be shown", () => {
    const index = Array.from(strokeGeometry(PATH, EYE, 0.2, 0.04).getIndex()!.array);
    expect(index).toHaveLength((PATH.length - 1) * 6);
    for (let step = 0; step < PATH.length - 1; step++) {
      expect([...new Set(index.slice(step * 6, step * 6 + 6))].sort((a, b) => a - b)).toEqual([0, 1, 2, 3].map((i) => step * 2 + i));
    }
  });
});

const box = (geometry: ReturnType<typeof deckGeometry>) => {
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};

describe("the die", () => {
  const { front, others, edges } = dieGeometry(0.5, 0.02);
  const facesOf = ({ attributes: { position } }: typeof front) => Array.from({ length: position.count / 3 }, (_, i) => [0, 1, 2].map((corner) => new Vector3().fromBufferAttribute(position, i * 3 + corner)));

  it("has eight faces, all seen from outside", () => {
    const faces = [front, others].flatMap(facesOf);
    expect(faces).toHaveLength(8);
    faces.forEach(([a, b, c]) => expect(b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().add(b).add(c))).toBeGreaterThan(0));
  });

  it("holds its number on its lower point, towards the player, and never as in a mirror", () => {
    const { position, uv, normal } = front.attributes;
    const corners = [0, 1, 2].map((i) => ({ x: position.getX(i), y: position.getY(i), u: uv.getX(i), v: uv.getY(i) }));
    expect(normal.getZ(0)).toBeGreaterThan(0.8);
    // The sheet is drawn with its point up: here it hangs head down, its left on the right.
    const tip = corners.find(({ v }) => v === 1)!;
    expect(tip.y).toBe(Math.min(...corners.map(({ y }) => y)));
    expect(corners.find(({ v, u }) => v === 0 && u === 0)!.x).toBeGreaterThan(corners.find(({ u }) => u === 1)!.x);
  });

  it("has brass along every edge, up to the corners", () => {
    edges.computeBoundingBox();
    const { min, max } = edges.boundingBox!;
    expect(max.y).toBeGreaterThanOrEqual(0.5);
    expect(max.y).toBeLessThan(0.56);
    expect(max.x - min.x).toBeGreaterThan(1.02);
  });
});

describe("shapes drawn in one go", () => {
  it("stacks the deck from the cloth up, one sheet above the other", () => {
    const step = 0.02;
    const { min, max } = box(deckGeometry(5, [0.6, step, 0.9]));
    expect(min.y).toBeGreaterThanOrEqual(0);
    expect(max.y).toBeLessThanOrEqual(5 * step);
    expect(max.y).toBeGreaterThan(4 * step);
  });

  it("keeps the edge of a chip and its faces apart in their one sheet", () => {
    const { uv, normal } = chipGeometry(0.2, 0.05, { side: 64, top: 512 }).attributes;
    const limit = 512 / (512 + 64);
    for (let i = 0; i < uv.count; i++) {
      const isFace = Math.abs(normal.getY(i)) > 0.5;
      if (isFace) expect(uv.getY(i)).toBeLessThanOrEqual(limit + 1e-6);
      else expect(uv.getY(i)).toBeGreaterThanOrEqual(limit - 1e-6);
    }
  });

  it("closes a whole ring, and stops a part of one where asked", () => {
    const profile = [[0, 0], [0.1, 0.1]] as const;
    const whole = ringGeometry(2, 1, profile, 1, 16).attributes.position;
    const [first, last] = [0, whole.count - profile.length].map((i) => new Vector3().fromBufferAttribute(whole, i));
    expect(first.distanceTo(last)).toBeCloseTo(0);
    const quarter = ringGeometry(2, 1, profile, 1, 16, [0, Math.PI / 2]).attributes.position;
    const end = new Vector3().fromBufferAttribute(quarter, quarter.count - profile.length);
    expect(end.distanceTo(new Vector3(0, 0, 1))).toBeCloseTo(0);
  });

  it("spreads the grain evenly along the edge, in the bends as on the long sides", () => {
    const { position, uv } = ringGeometry(4, 2, [[0, 0]], 6, 160, undefined, 3.4).attributes;
    const paces = Array.from({ length: position.count - 1 }, (_, i) => Math.hypot(position.getX(i + 1) - position.getX(i), position.getZ(i + 1) - position.getZ(i)) / (uv.getX(i + 1) - uv.getX(i)));
    expect(Math.max(...paces) / Math.min(...paces)).toBeLessThan(1.01);
    expect(uv.getX(position.count - 1)).toBeCloseTo(6);
  });

  it("keeps its full width at the far end of the table only, when its sides are narrower", () => {
    const { min, max } = box(ringGeometry(3, 2, [[-0.5, 0]], 1, 64, undefined, 5, 0.4));
    expect(min.z).toBeCloseTo(-1.5);
    expect(max.x).toBeCloseTo(2.8);
    expect(max.z).toBeCloseTo(4.8);
  });

  it("lays a strap of the asked width across the rail, where asked", () => {
    const { min, max } = box(strapsGeometry(3, 2, [[0, 0], [0.4, 0.1]], [0.5], 0.5));
    expect(min.z).toBeGreaterThan(1.9);
    expect(max.x).toBeCloseTo(-min.x);
    expect(max.x - min.x).toBeGreaterThan(0.45);
    expect(max.x - min.x).toBeLessThan(0.65);
  });

  it("is longer towards the player, without a break where both halves meet", () => {
    const around = ringGeometry(3, 2, [[0.3, 0]], 1, 64, undefined, 5).attributes.position;
    const points = Array.from({ length: around.count }, (_, i) => new Vector3().fromBufferAttribute(around, i));
    expect(Math.min(...points.map(({ z }) => z))).toBeCloseTo(-2.3);
    expect(Math.max(...points.map(({ z }) => z))).toBeCloseTo(5.3);
    points.slice(1).forEach((point, i) => expect(point.distanceTo(points[i])).toBeLessThan(0.6));
  });

  it("lays the cloth up to the rail, face up, and its sheet over it without stretching one half more than the other", () => {
    const cloth = clothGeometry(3, 2, 5);
    const { position, normal, uv } = cloth.attributes;
    const { min, max } = box(cloth);
    [min.x, max.x, min.z, max.z].forEach((side, i) => expect(side).toBeCloseTo([-3, 3, -2, 5][i], 2));
    for (let i = 0; i < position.count; i++) {
      expect(normal.getY(i)).toBeCloseTo(1);
      expect(uv.getX(i)).toBeCloseTo((position.getX(i) + 3) / 6);
      expect(uv.getY(i)).toBeCloseTo((5 - position.getZ(i)) / 7);
    }
  });
});
