import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { strokeGeometry } from "./shapes";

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
