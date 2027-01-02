import { use, useRef } from "react";
import { LatheGeometry, Vector2, type Group, type Points } from "three";
import { mood } from "@/ui/mood";
import { Cel } from "./Cel";
import { Halo, ORDER } from "./Halo";
import { Ink } from "./Ink";
import { BRASS, type Place } from "./Props";
import { ropeOf } from "./rope";
import { joined } from "./shapes";
import { STAGE } from "./stage";
import { emberTexture, paperTexture } from "./surfaces";
import { useMotion } from "./useMotion";

type Point = [number, number, number];
const profile = (points: [number, number][]) => points.map(([x, y]) => new Vector2(x, y));

const LAMP = profile([[0.17, -0.34], [0.27, -0.29], [0.325, -0.17], [0.34, 0], [0.325, 0.17], [0.27, 0.29], [0.17, 0.34]]);
/** What holds the paper, above and below, down to the tassel. Turned from the bottom up, or it would face inwards. */
const MOUNT = joined([
  [[0, 0.52], [0.045, 0.52], [0.06, 0.45], [0.16, 0.43], [0.21, 0.38], [0.21, 0.32], [0.02, 0.32]],
  [[0.02, -0.32], [0.21, -0.32], [0.21, -0.38], [0.14, -0.43], [0.06, -0.45], [0.05, -0.52], [0.08, -0.55], [0.05, -0.59], [0.045, -0.72], [0.07, -0.75], [0.085, -0.98], [0, -0.98]],
].map((points) => new LatheGeometry(profile(points as [number, number][]).reverse(), 24)));

/** How far the air is lit around a flame: a larger lantern would put a brown mist on the windows. */
const GLARE = 4.6;
const HEMP = "#8c6238";
/** Above the picture, even in a window taller than it is wide: no rope may end in mid-air. */
const BEAM = 2.4;
const SLACK = [[0, -2.17], [0.09, -2.5], [0.36, -2.72], [0.66, -2.42], [0.82, -1.7], [0.95, -0.6], [1.25, BEAM]] as const;
/** What each lantern hangs by, and the slack end that goes back up to the beams, away from the table: all in one, they are drawn in one go. */
const ROPES = [-1, 1].map((side) => joined([ropeOf([[0, BEAM], [0, -0.95]]), ropeOf(SLACK.map(([x, y]) => [x * side, y]))]));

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
      <mesh geometry={ROPES[index]} renderOrder={ORDER.captain}><Cel color={HEMP} /><Ink width={0.016} renderOrder={ORDER.captain} /></mesh>
      <group ref={flame} position-y={-1.45}>
        <Halo scale={GLARE / scale} opacity={0.7} />
        <mesh renderOrder={ORDER.captain}><latheGeometry args={[LAMP, 28]} /><meshMatcapMaterial map={paper} matcap={ember} side={2} /><Ink width={0.022} renderOrder={ORDER.captain} /></mesh>
        <mesh geometry={MOUNT} renderOrder={ORDER.captain}><Cel isMetal color="#7d5526" side={2} /><Ink width={0.018} renderOrder={ORDER.captain} /></mesh>
      </group>
    </group>
  );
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

const MOTES = new Float32Array(Array.from({ length: 80 }, (_, i) => [Math.sin(i * 12.9) * 4.6, 0.4 + ((i * 0.37) % 1) * 2.6, -3.6 + ((i * 0.61) % 1) * 5]).flat());

export function Dust() {
  const cloud = useRef<Points>(null);
  useMotion((t) => {
    cloud.current?.position.set(Math.sin(t * 0.11) * 0.5, Math.sin(t * 0.17) * 0.25, Math.cos(t * 0.09) * 0.4);
  });
  return <points ref={cloud}><bufferGeometry><bufferAttribute attach="attributes-position" args={[MOTES, 3]} /></bufferGeometry><pointsMaterial color="#ffcf8a" size={0.022} transparent opacity={0.55} depthWrite={false} /></points>;
}

