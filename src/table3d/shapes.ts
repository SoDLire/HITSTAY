import { BoxGeometry, BufferGeometry, CircleGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FACES, type Vec } from "@/ui/dieShape";

type Profile = readonly (readonly [out: number, up: number])[];

/** Around the table: an ellipse of half-axes `a` and `b`, longer towards the player. Where its edge is at `t`, in radians, and which way is out. */
function edgeAt(a: number, b: number, near: number, t: number): { x: number; z: number; out: Vector3 } {
  const deep = Math.sin(t) > 0 ? near : b;
  return { x: a * Math.cos(t), z: deep * Math.sin(t), out: new Vector3(deep * Math.cos(t), 0, a * Math.sin(t)).normalize() };
}

/** The cloth, flat. Its sheet covers it as seen from above, without stretching one half more than the other. */
export function clothGeometry(a: number, b: number, near: number): BufferGeometry {
  const geometry = new CircleGeometry(1, 128);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, up] = [position.getX(i), position.getY(i)];
    const z = up > 0 ? -up * b : -up * near;
    position.setXYZ(i, x * a, 0, z);
    uv.setXY(i, (x + 1) / 2, (near - z) / (b + near));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A profile carried around the edge of the table. `arc`: only that part of the turn, in radians. `sides`: what it keeps of its width anywhere but at the far end, in front of the captains. */
export function ringGeometry(a: number, b: number, profile: Profile, repeat: number, steps = 128, [start, end]: readonly [number, number] = [0, Math.PI * 2], near = b, sides = 1): BufferGeometry {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  const row = profile.length;
  const edges = Array.from({ length: steps + 1 }, (_, i) => edgeAt(a, b, near, start + (i / steps) * (end - start)));
  // By distance and not by angle: the grain would stretch on the long sides.
  const along = edges.reduce<number[]>((sums, { x, z }, i) => [...sums, i === 0 ? 0 : sums[i - 1] + Math.hypot(x - edges[i - 1].x, z - edges[i - 1].z)], []);
  edges.forEach((edge, i) => {
    const wide = sides + (1 - sides) * Math.max(0, -edge.out.z) ** 2;
    profile.forEach(([out, up], j) => {
      position.push(edge.x + edge.out.x * out * wide, up, edge.z + edge.out.z * out * wide);
      uv.push((along[i] / along[steps]) * repeat, j / (row - 1));
      if (i < steps && j < row - 1) {
        const at = i * row + j;
        index.push(at, at + 1, at + row, at + 1, at + row + 1, at + row);
      }
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The die as it is painted (ui/dieShape.ts), its middle at the origin: the face of the limit, the seven others, and the brass along its edges. */
export function dieGeometry(size: number, thick: number): Record<"front" | "others" | "edges", BufferGeometry> {
  const corner = ([x, y, z]: Vec) => new Vector3(x, y, z).multiplyScalar(size);
  const faces = FACES.map((points) => {
    const [tip, left, right] = points.map(corner);
    const facesOut = left.clone().sub(tip).cross(right.clone().sub(tip)).dot(tip.clone().add(left).add(right)) > 0;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute([tip, ...(facesOut ? [left, right] : [right, left])].flatMap((p) => p.toArray()), 3));
    geometry.setAttribute("uv", new Float32BufferAttribute([0.5, 1, 0, 0, 1, 0], 2));
    geometry.computeVertexNormals();
    return geometry;
  });
  const sides = new Map(FACES.flatMap((points) => points.map((point, i) => [point, points[(i + 1) % 3]])).map((pair) => [pair.map(String).sort().join(), pair]));
  const rods = [...sides.values()].map((pair) => {
    const [from, to] = pair.map(corner);
    const along = to.clone().sub(from);
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize());
    return new CylinderGeometry(thick, thick, along.length(), 8).applyQuaternion(turn).translate(...from.lerp(to, 0.5).toArray());
  });
  const knobs = [...new Set(FACES.flat())].map((point) => new SphereGeometry(thick * 1.25, 10, 8).translate(...corner(point).toArray()));
  return { front: faces[0], others: joined(faces.slice(1)), edges: joined([...rods, ...knobs]) };
}

/** Brass straps over the rail, each with a rivet on both shoulders: all in one, they are drawn in one go. `turns`: where, in half turns. `wide`: in metres. */
export function strapsGeometry(a: number, b: number, profile: Profile, turns: readonly number[], wide: number, near = b): BufferGeometry {
  const parts = turns.flatMap((turn) => {
    const t = turn * Math.PI;
    const edge = edgeAt(a, b, near, t);
    const half = wide / 2 / Math.hypot(a * Math.sin(t), (Math.sin(t) > 0 ? near : b) * Math.cos(t));
    const rivets = [0.3, 0.1].map((out) => {
      const rivet = new SphereGeometry(0.042, 14, 8);
      return rivet.scale(1, 0.7, 1).translate(edge.x + edge.out.x * out, 0.195, edge.z + edge.out.z * out);
    });
    return [ringGeometry(a, b, profile, 1, 8, [t - half, t + half], near), ...rivets];
  });
  return joined(parts);
}

/** One shape out of several, which are let go of. */
export function joined(parts: BufferGeometry[]): BufferGeometry {
  const whole = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return whole;
}

/** A chip, its edge and both its faces in one sheet: `side` is the height of the strip kept for the edge, `top` that of the square of the face. */
export function chipGeometry(radius: number, thick: number, { side, top }: { side: number; top: number }): BufferGeometry {
  const geometry = new CylinderGeometry(radius, radius, thick, 32);
  const { uv } = geometry.attributes;
  const edge = geometry.groups[0].count / 6 * 2 + 2;
  const face = top / (top + side);
  for (let i = 0; i < uv.count; i++) uv.setY(i, i < edge ? face + uv.getY(i) * (1 - face) : uv.getY(i) * face);
  geometry.clearGroups();
  return geometry;
}

/** What is left of the deck: sheets that never lie quite straight. Seen from the side, each stands for a few cards. */
export function deckGeometry(sheets: number, [width, step, height]: readonly [number, number, number]): BufferGeometry {
  return joined(Array.from({ length: sheets }, (_, i) =>
    new BoxGeometry(width, step * 0.72, height).rotateY(Math.sin(i * 5.3) * 0.016).translate(Math.sin(i * 9) * 0.009, step * (i + 0.5), Math.cos(i * 6) * 0.009)));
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
