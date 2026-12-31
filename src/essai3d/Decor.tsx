import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { use, useMemo, useRef } from "react";
import { AdditiveBlending, CatmullRomCurve3, Float32BufferAttribute, PlaneGeometry, Vector2, Vector3, type Group, type Points } from "three";
import { Cel } from "./Cel";
import { Ink } from "./Ink";
import { BRASS, type Place } from "./Props";
import { STAGE } from "./stage";
import { haloTexture, INK, paperTexture, planksTexture, ropeTexture } from "./textures";

type Point = [number, number, number];
const profile = (points: [number, number][]) => points.map(([x, y]) => new Vector2(x, y));

const LAMP = profile([[0.02, -0.36], [0.17, -0.33], [0.27, -0.2], [0.3, 0], [0.27, 0.2], [0.17, 0.33], [0.02, 0.36]]);

/** Hangs from the ceiling and swings with the ship. `index`: which of the two lights of the scene moves with it. */
export function Lantern({ index, position, phase, scale = 1 }: { index: 0 | 1; position: Point; phase: number; scale?: number }) {
  const paper = use(paperTexture());
  const halo = use(haloTexture());
  const root = useRef<Group>(null);
  const flame = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!root.current || !flame.current) return;
    const t = clock.elapsedTime + phase;
    root.current.rotation.set(Math.sin(t * 0.7) * 0.05, 0, Math.sin(t * 0.9) * 0.09);
    flame.current.scale.setScalar(1 + Math.sin(t * 7) * 0.012 + Math.sin(t * 11.3) * 0.012);
    flame.current.getWorldPosition(STAGE.uGlows.value[index]);
  });
  return (
    <group ref={root} position={position} scale={scale}>
      <mesh position-y={-0.55}><cylinderGeometry args={[0.014, 0.014, 1.1]} /><meshBasicMaterial color={INK} /></mesh>
      <group ref={flame} position-y={-1.45}>
        <sprite scale={3.2}><spriteMaterial map={halo} transparent depthWrite={false} blending={AdditiveBlending} /></sprite>
        <mesh><latheGeometry args={[LAMP, 28]} /><meshBasicMaterial map={paper} side={2} /><Ink width={0.022} /></mesh>
        {[0.38, -0.38].map((y) => <mesh key={y} position-y={y}><cylinderGeometry args={[0.17, 0.17, 0.09, 20]} /><Cel color="#5b3520" /><Ink width={0.018} /></mesh>)}
        <mesh position-y={-0.5}><sphereGeometry args={[0.055, 14, 10]} /><Cel color={BRASS} /><Ink width={0.012} /></mesh>
        <mesh position-y={-0.7}><coneGeometry args={[0.075, 0.34, 10]} /><Cel color="#a8321f" /><Ink width={0.014} /></mesh>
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

const BARREL = profile([[0.02, 0], [0.36, 0], [0.44, 0.25], [0.48, 0.55], [0.44, 0.85], [0.36, 1.1], [0.33, 1.1], [0.33, 1.04], [0.02, 1.04]]);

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
      <mesh><latheGeometry args={[BARREL, 30]} /><Cel map={staves} side={2} /><Ink width={0.026} /></mesh>
      {[[0.16, 0.43], [0.36, 0.475], [0.74, 0.475], [0.94, 0.43]].map(([y, radius]) => <mesh key={y} position-y={y}><cylinderGeometry args={[radius, radius, 0.07, 30, 1, true]} /><Cel color="#4b5468" /><Ink width={0.01} /></mesh>)}
    </group>
  );
}

export function Crate({ size = 0.9, ...place }: Place & { size?: number }) {
  const planks = use(planksTexture("#7a4b2c"));
  const edge = size / 2;
  return (
    <group {...place}>
      <mesh position-y={edge}><boxGeometry args={[size * 0.94, size * 0.94, size * 0.94]} /><Cel map={planks} /><Ink width={0.024} /></mesh>
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => <RoundedBox key={`${x}${z}`} args={[0.12, size, 0.12]} radius={0.015} position={[x * (edge - 0.05), edge, z * (edge - 0.05)]}><Cel color="#8a5a34" /><Ink width={0.014} /></RoundedBox>))}
      {[0.06, size - 0.06].map((y) => <RoundedBox key={y} args={[size, 0.12, size]} radius={0.015} position-y={y}><Cel color="#8a5a34" /><Ink width={0.014} /></RoundedBox>)}
    </group>
  );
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
  const halo = use(haloTexture());
  const flame = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    flame.current?.scale.set(1 + Math.sin(t * 13) * 0.07, 1 + Math.sin(t * 9) * 0.1 + Math.sin(t * 17) * 0.05, 1);
  });
  return (
    <group {...place}>
      <mesh castShadow receiveShadow><latheGeometry args={[DISH, 30]} /><Cel color={BRASS} side={2} /><Ink width={0.012} /></mesh>
      <mesh position-y={0.025} castShadow><latheGeometry args={[WAX, 20]} /><Cel color="#f0e0b8" /><Ink width={0.012} /></mesh>
      <group ref={flame} position-y={0.36}>
        <sprite scale={0.95}><spriteMaterial map={halo} transparent depthWrite={false} blending={AdditiveBlending} /></sprite>
        <mesh><latheGeometry args={[FLAME, 14]} /><meshBasicMaterial color="#ffb53c" /></mesh>
        <mesh scale={0.55} position-y={-0.015} renderOrder={1}><latheGeometry args={[FLAME, 14]} /><meshBasicMaterial color="#fff6cf" depthTest={false} /></mesh>
      </group>
    </group>
  );
}

/** What the moon draws in the dust behind the captains: one flat strip per window. */
export function Moonlight({ from, bays }: { from: number; bays: number[] }) {
  const strips = useMemo(() => bays.map((x) => {
    const geometry = new PlaneGeometry(1, 1);
    geometry.setAttribute("position", new Float32BufferAttribute([x - 1.2, 3, from, x + 1.2, 3, from, x * 0.86 - 1.7, -2.3, from + 2.5, x * 0.86 + 0.9, -2.3, from + 2.5], 3));
    return geometry;
  }), [bays, from]);
  return strips.map((geometry, i) => <mesh key={bays[i]} geometry={geometry}><meshBasicMaterial color="#6f9be8" transparent opacity={0.055} depthWrite={false} side={2} blending={AdditiveBlending} /></mesh>);
}

const MOTES = new Float32Array(Array.from({ length: 80 }, (_, i) => [Math.sin(i * 12.9) * 4.6, 0.4 + ((i * 0.37) % 1) * 2.6, -3.6 + ((i * 0.61) % 1) * 5]).flat());

export function Dust() {
  const cloud = useRef<Points>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    cloud.current?.position.set(Math.sin(t * 0.11) * 0.5, Math.sin(t * 0.17) * 0.25, Math.cos(t * 0.09) * 0.4);
  });
  return <points ref={cloud}><bufferGeometry><bufferAttribute attach="attributes-position" args={[MOTES, 3]} /></bufferGeometry><pointsMaterial color="#ffcf8a" size={0.022} transparent opacity={0.55} depthWrite={false} /></points>;
}

