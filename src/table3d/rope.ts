import { CatmullRomCurve3, Curve, TubeGeometry, Vector3, type BufferGeometry } from "three";
import { joined } from "./shapes";

const STRANDS = 3;
/** Of one strand, and from the heart of the rope to the heart of a strand. */
const THICK = 0.026;
const APART = 0.024;
/** Length over which a strand goes once around. */
const LAY = 0.2;

/** One strand, turning around a path drawn in the plane of the picture. */
class Strand extends Curve<Vector3> {
  constructor(private readonly path: CatmullRomCurve3, private readonly turns: number, private readonly phase: number) { super(); }
  override getPoint(t: number, target = new Vector3()): Vector3 {
    const along = this.path.getTangentAt(t);
    const angle = (this.turns * t + this.phase) * Math.PI * 2;
    const aside = Math.cos(angle) * APART;
    return target.copy(this.path.getPointAt(t)).add(new Vector3(-along.y * aside, along.x * aside, Math.sin(angle) * APART));
  }
}

/** A laid rope through these points. */
export function ropeOf(points: readonly (readonly [number, number])[]): BufferGeometry {
  const path = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)));
  const turns = path.getLength() / LAY;
  return joined(Array.from({ length: STRANDS }, (_, i) => new TubeGeometry(new Strand(path, turns, i / STRANDS), Math.ceil(turns * 9), THICK, 6)));
}
