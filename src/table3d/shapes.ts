import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from "three";

/** A profile (outwards, up) carried around an ellipse of half-axes `a` and `b`. */
export function ringGeometry(a: number, b: number, profile: readonly (readonly [number, number])[], repeat: number, steps = 128): BufferGeometry {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  const row = profile.length;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const normal = new Vector3(b * Math.cos(t), 0, a * Math.sin(t)).normalize();
    profile.forEach(([out, up], j) => {
      position.push(a * Math.cos(t) + normal.x * out, up, b * Math.sin(t) + normal.z * out);
      uv.push((i / steps) * repeat, j / (row - 1));
      if (i < steps && j < row - 1) {
        const at = i * row + j;
        index.push(at, at + 1, at + row, at + 1, at + row + 1, at + row);
      }
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export type DieFace = { geometry: BufferGeometry; /** Turns the die so that this face lies on top, its number read from the front. */ upright: Quaternion };

/** The eight faces of a regular octahedron whose corners are at `radius`. */
export function dieFaces(radius: number): DieFace[] {
  return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const [x, y, z] = [i & 1 ? -1 : 1, i & 2 ? -1 : 1, i & 4 ? -1 : 1];
    const normal = new Vector3(x, y, z).normalize();
    const tip = new Vector3(0, y * radius, 0);
    const sides = [new Vector3(x * radius, 0, 0), new Vector3(0, 0, z * radius)];
    const facesOut = new Vector3().crossVectors(sides[0].clone().sub(tip), sides[1].clone().sub(tip)).dot(normal) > 0;
    const [left, right] = facesOut ? sides : [sides[1], sides[0]];
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute([tip, left, right].flatMap((p) => p.toArray()), 3));
    geometry.setAttribute("uv", new Float32BufferAttribute([0.5, 1, 0, 0, 1, 0], 2));
    geometry.computeVertexNormals();
    const up = tip.clone().sub(normal.clone().multiplyScalar(radius / Math.sqrt(3))).normalize();
    const own = new Matrix4().makeBasis(new Vector3().crossVectors(up, normal), up, normal);
    const target = new Matrix4().makeBasis(new Vector3(1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, 1, 0));
    return { geometry, upright: new Quaternion().setFromRotationMatrix(target.multiply(own.invert())) };
  });
}

/** A beam cut by hand, longest along x: its edges wander a little, and the ink that follows them too. */
export function hewnGeometry([length, high, deep]: readonly [number, number, number], seed: number): BufferGeometry {
  const steps = Math.max(2, Math.round(length / 0.45));
  const box = new BoxGeometry(length, high, deep, steps, 1, 1);
  const { position } = box.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const wave = Math.sin(x * 5.3 + seed * 3.1 + Math.sign(y) * 1.7) + Math.sin(x * 9.7 + seed + Math.sign(z) * 2.3) * 0.6;
    position.setXYZ(i, x, y + Math.sign(y) * wave * high * 0.035, z + Math.sign(z) * wave * deep * 0.035);
  }
  box.computeVertexNormals();
  return box;
}

/** A flat line along a path, turned to the eye. `aside`: how far it runs from the path. Each step takes six indices, in order: part of it can be shown. */
export function strokeGeometry(path: readonly Vector3[], eye: Vector3, aside: number, thick: number): BufferGeometry {
  const position: number[] = [], index: number[] = [];
  path.forEach((point, i) => {
    const along = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]);
    const across = along.cross(eye.clone().sub(point)).normalize();
    for (const edge of [aside - thick / 2, aside + thick / 2]) position.push(...point.clone().addScaledVector(across, edge).toArray());
    if (i > 0) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}
