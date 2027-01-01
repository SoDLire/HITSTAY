import { use, useMemo, useRef } from "react";
import { AdditiveBlending, CatmullRomCurve3, CircleGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, PlaneGeometry, Vector2, Vector3, type Group, type Points } from "three";
import { mood } from "@/ui/mood";
import { Cel } from "./Cel";
import { Halo, ORDER } from "./Halo";
import { Ink } from "./Ink";
import { BRASS, type Place } from "./Props";
import { beamsGeometry, joined, type Box } from "./shapes";
import { STAGE } from "./stage";
import { emberTexture, paperTexture, planksTexture, ropeTexture, shaftTexture } from "./surfaces";
import { INK } from "./textures";
import { useMotion } from "./useMotion";

type Point = [number, number, number];
const profile = (points: [number, number][]) => points.map(([x, y]) => new Vector2(x, y));

const LAMP = profile([[0.17, -0.34], [0.27, -0.29], [0.325, -0.17], [0.34, 0], [0.325, 0.17], [0.27, 0.29], [0.17, 0.34]]);
/** What holds the paper, above and below, down to the tassel. Turned from the bottom up, or it would face inwards. */
const MOUNT = joined([
  [[0, 0.52], [0.045, 0.52], [0.06, 0.45], [0.16, 0.43], [0.21, 0.38], [0.21, 0.32], [0.02, 0.32]],
  [[0.02, -0.32], [0.21, -0.32], [0.21, -0.38], [0.14, -0.43], [0.06, -0.45], [0.05, -0.52], [0.08, -0.55], [0.05, -0.59], [0.045, -0.72], [0.07, -0.75], [0.085, -0.98], [0, -0.98]],
].map((points) => new LatheGeometry(profile(points as [number, number][]).reverse(), 24)));

/** Hangs from the ceiling and swings with the ship. `index`: which of the two lights of the scene moves with it. */
export function Lantern({ index, position, phase, scale = 1 }: { index: 0 | 1; position: Point; phase: number; scale?: number }) {
  const [paper, ember] = [use(paperTexture()), use(emberTexture())];
  const root = useRef<Group>(null);
  const flame = useRef<Group>(null);
  useMotion((time) => {
    if (!root.current || !flame.current) return;
    const t = time + phase;
    const swing = 1 + mood.swell * 1.6;
    root.current.rotation.set(Math.sin(t * 0.7) * 0.05 * swing, 0, Math.sin(t * 0.9) * 0.09 * swing);
    flame.current.scale.setScalar(1 + Math.sin(t * 7) * 0.012 + Math.sin(t * 11.3) * 0.012);
    flame.current.getWorldPosition(STAGE.uGlows.value[index]);
  });
  return (
    <group ref={root} position={position} scale={scale}>
      <mesh position-y={-0.48}><cylinderGeometry args={[0.014, 0.014, 0.96]} /><meshBasicMaterial color={INK} /></mesh>
      <group ref={flame} position-y={-1.45}>
        <Halo scale={4.6} opacity={0.7} />
        <mesh renderOrder={ORDER.captain}><latheGeometry args={[LAMP, 28]} /><meshMatcapMaterial map={paper} matcap={ember} side={2} /><Ink width={0.022} renderOrder={ORDER.captain} /></mesh>
        <mesh geometry={MOUNT} renderOrder={ORDER.captain}><Cel isMetal color="#7d5526" side={2} /><Ink width={0.018} renderOrder={ORDER.captain} /></mesh>
      </group>
    </group>
  );
}

/** Hangs between its points. */
export function Rope({ through, width = 0.045 }: { through: Point[]; width?: number }) {
  const twist = use(ropeTexture());
  const [curve, map] = useMemo(() => {
    const line = new CatmullRomCurve3(through.map((point) => new Vector3(...point)));
    const own = twist.clone();
    own.repeat.set(line.getLength() / (width * 5), 2);
    own.needsUpdate = true;
    return [line, own];
  }, [through, twist, width]);
  return <mesh><tubeGeometry args={[curve, 60, width, 8]} /><Cel map={map} /><Ink width={0.014} /></mesh>;
}

const STAVES = new LatheGeometry(profile([[0.02, 0], [0.36, 0], [0.44, 0.25], [0.48, 0.55], [0.44, 0.85], [0.36, 1.1], [0.33, 1.1], [0.33, 1.04]]), 30);
/** Three planks wide. */
const LID = new CircleGeometry(0.33, 30).rotateX(-Math.PI / 2).translate(0, 1.04, 0);
for (let i = 0; i < LID.attributes.uv.count; i++) LID.attributes.uv.setXY(i, LID.attributes.uv.getX(i) * 0.4, LID.attributes.uv.getY(i) * 0.2);
const BARREL = joined([STAVES, LID]);
/** Iron, as wide as the staves where each one sits. */
const HOOPS = joined([[0.13, 0.41, 0.435], [0.34, 0.462, 0.474], [0.69, 0.474, 0.462], [0.9, 0.435, 0.41]].map(([y, low, high]) => new CylinderGeometry(high + 0.012, low + 0.012, 0.08, 30, 1, true).translate(0, y + 0.04, 0)));

export function Barrel(place: Place) {
  const planks = use(planksTexture("#6a3c26"));
  const staves = useMemo(() => {
    const own = planks.clone();
    own.repeat.set(0.5, 2);
    own.rotation = Math.PI / 2;
    own.needsUpdate = true;
    return own;
  }, [planks]);
  return (
    <group {...place}>
      <mesh geometry={BARREL}><Cel map={staves} side={2} /><Ink width={0.026} /></mesh>
      <mesh geometry={HOOPS}><Cel isMetal color="#4c4a52" side={2} /><Ink width={0.01} /></mesh>
    </group>
  );
}

/** One metre wide: a box, and the laths nailed on its edges. */
const CRATE = beamsGeometry([
  { at: [0, 0.5, 0], size: [0.94, 0.94, 0.95] },
  ...[-1, 1].flatMap((x) => [-1, 1].map((z): Box => ({ at: [x * 0.45, 0.5, z * 0.45], size: [0.12, 1, 0.12] }))),
  ...[0.06, 0.94].flatMap((y) => [-1, 1].map((z): Box => ({ at: [0, y, z * 0.455], size: [1.01, 0.12, 0.12] }))),
  ...[0.06, 0.94].flatMap((y) => [-1, 1].map((x): Box => ({ at: [x * 0.455, y, 0], size: [0.12, 0.12, 1.01] }))),
]);

export function Crate({ size = 0.9, ...place }: Place & { size?: number }) {
  const planks = use(planksTexture("#7a4b2c"));
  return <group {...place}><mesh geometry={CRATE} scale={size}><Cel map={planks} /><Ink width={0.024 / size} /></mesh></group>;
}

export function Coil({ turns = 4, ...place }: Place & { turns?: number }) {
  const twist = use(ropeTexture());
  const map = useMemo(() => {
    const own = twist.clone();
    own.repeat.set(16, 2);
    own.needsUpdate = true;
    return own;
  }, [twist]);
  return <group {...place}>{Array.from({ length: turns }, (_, i) => <mesh key={i} position-y={0.07 + i * 0.12} rotation-x={Math.PI / 2}><torusGeometry args={[0.36 - (i % 2) * 0.03, 0.07, 10, 40]} /><Cel map={map} /><Ink width={0.014} /></mesh>)}</group>;
}

const DISH = profile([[0.02, 0], [0.17, 0], [0.24, 0.05], [0.22, 0.06], [0.16, 0.025], [0.02, 0.025]]);
const WAX = profile([[0.02, 0], [0.085, 0], [0.09, 0.1], [0.078, 0.2], [0.082, 0.25], [0.05, 0.27], [0.02, 0.25]]);
const FLAME = profile([[0, -0.06], [0.035, -0.03], [0.042, 0.01], [0.022, 0.07], [0, 0.13]]);

export function Candle(place: Place) {
  const flame = useRef<Group>(null);
  useMotion((t) => {
    flame.current?.scale.set(1 + Math.sin(t * 13) * 0.07, 1 + Math.sin(t * 9) * 0.1 + Math.sin(t * 17) * 0.05, 1);
  });
  return (
    <group {...place}>
      <mesh castShadow receiveShadow><latheGeometry args={[DISH, 30]} /><Cel color={BRASS} side={2} /><Ink width={0.012} /></mesh>
      <mesh position-y={0.025} castShadow><latheGeometry args={[WAX, 20]} /><Cel color="#f0e0b8" /><Ink width={0.012} /></mesh>
      <group ref={flame} position-y={0.36}>
        <Halo scale={0.95} />
        <mesh><latheGeometry args={[FLAME, 14]} /><meshBasicMaterial color="#ffb53c" /></mesh>
        <mesh scale={0.55} position-y={-0.015} renderOrder={1}><latheGeometry args={[FLAME, 14]} /><meshBasicMaterial color="#fff6cf" depthTest={false} /></mesh>
      </group>
    </group>
  );
}

/** What the moon draws in the dust behind the captains: one soft strip per window. */
export function Moonlight({ from, bays }: { from: number; bays: number[] }) {
  const shaft = use(shaftTexture());
  const strips = useMemo(() => bays.map((x) => {
    const geometry = new PlaneGeometry(1, 1);
    geometry.setAttribute("position", new Float32BufferAttribute([x - 1.5, 3, from, x + 1.5, 3, from, x * 0.86 - 2.1, -2.3, from + 2.5, x * 0.86 + 1.3, -2.3, from + 2.5], 3));
    return geometry;
  }), [bays, from]);
  return strips.map((geometry, i) => <mesh key={bays[i]} geometry={geometry}><meshBasicMaterial map={shaft} transparent opacity={0.2} depthWrite={false} side={2} blending={AdditiveBlending} /></mesh>);
}

const MOTES = new Float32Array(Array.from({ length: 80 }, (_, i) => [Math.sin(i * 12.9) * 4.6, 0.4 + ((i * 0.37) % 1) * 2.6, -3.6 + ((i * 0.61) % 1) * 5]).flat());

export function Dust() {
  const cloud = useRef<Points>(null);
  useMotion((t) => {
    cloud.current?.position.set(Math.sin(t * 0.11) * 0.5, Math.sin(t * 0.17) * 0.25, Math.cos(t * 0.09) * 0.4);
  });
  return <points ref={cloud}><bufferGeometry><bufferAttribute attach="attributes-position" args={[MOTES, 3]} /></bufferGeometry><pointsMaterial color="#ffcf8a" size={0.022} transparent opacity={0.55} depthWrite={false} /></points>;
}

