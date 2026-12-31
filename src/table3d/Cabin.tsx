import { use, useMemo, useRef } from "react";
import { MathUtils, type Group, type ShaderMaterial } from "three";
import { answerAt, mood } from "@/ui/mood";
import { Cel } from "./Cel";
import { Barrel, Coil, Crate, Dust, Lantern, Moonlight, Rope } from "./Decor";
import { Ink } from "./Ink";
import { hewnGeometry } from "./shapes";
import { STAGE } from "./stage";
import { planksTexture, stormTexture, woodTexture } from "./textures";
import { useDisposal } from "./useDisposal";
import { useMotion } from "./useMotion";

type Point = [number, number, number];
type Box = { at: Point; size: Point; tilt?: number };

const BACK = -5.2;
const POSTS = [-6.6, -3.3, 0, 3.3, 6.6];
const BAYS = [-4.95, -1.65, 1.65, 4.95];
/** Posts, the two rails that hold the windows, their thin bars, then the frame of the ceiling. */
const BEAMS: Box[] = [
  ...POSTS.map((x): Box => ({ at: [x, 1.1, BACK + 0.12], size: [0.44, 7, 0.44] })),
  { at: [0, 0.55, BACK + 0.14], size: [14, 0.3, 0.46] },
  { at: [0, 3.1, BACK + 0.1], size: [14, 0.42, 0.4] },
  { at: [0, 1.95, BACK], size: [14, 0.1, 0.1] },
  ...BAYS.flatMap((x) => [-0.52, 0.52].map((side): Box => ({ at: [x + side, 1.8, BACK], size: [0.09, 2.5, 0.09] }))),
  ...POSTS.map((x): Box => ({ at: [x * 0.92, 3.75, -3.4], size: [0.42, 0.42, 3.4] })),
  { at: [0, 3.5, -2], size: [14, 0.4, 0.44] },
  { at: [-5.7, 1.4, -1.9], size: [0.52, 8, 0.52], tilt: -0.12 },
  { at: [5.7, 1.4, -1.9], size: [0.52, 8, 0.52], tilt: 0.12 },
];
/** Struts at the top of each post. */
const STRUTS: Box[] = POSTS.slice(1, 4).flatMap((x) => [-1, 1].map((side): Box => ({ at: [x + side * 0.42, 2.72, BACK + 0.16], size: [0.95, 0.2, 0.24], tilt: side * 0.78 })));
const ROPES: Point[][] = [
  [[-5.6, 3.3, -1.7], [-4.7, 2.35, -2], [-3.7, 2.2, -2.2], [-2.9, 3.4, -2]],
  [[5.6, 3.3, -1.7], [4.9, 2.2, -2], [4.1, 2.05, -2.2], [3.2, 3.4, -2]],
  [[-5.45, 2.4, -1.6], [-5.5, 1.1, -1.35], [-5.3, 0.1, -1.4], [-5.5, -1.2, -1.5]],
];

function Beam({ at, size, tilt = 0 }: Box) {
  const wood = use(woodTexture("#5a3327"));
  // The grain follows the longest side.
  const long = size.indexOf(Math.max(...size));
  const [geometry, map] = useMemo(() => {
    const [length, high, deep] = long === 0 ? size : long === 1 ? [size[1], size[0], size[2]] : [size[2], size[1], size[0]];
    const own = wood.clone();
    own.repeat.set(length / 3, 1);
    own.offset.x = at[0] * 0.37;
    own.needsUpdate = true;
    return [hewnGeometry([length, high, deep], at[0] + at[1]), own];
  }, [at, size, long, wood]);
  useDisposal(geometry);
  return (
    <mesh geometry={geometry} position={at} rotation={long === 0 ? [0, 0, tilt] : long === 1 ? [0, 0, Math.PI / 2 + tilt] : [0, Math.PI / 2, 0]}>
      <Cel map={map} />
      <Ink width={Math.min(...size) > 0.2 ? 0.032 : 0.016} />
    </mesh>
  );
}

const SEA_VERTEX = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
/** The painted sea breathes, the rain falls, and the painted lightning only shows when it strikes. */
const SEA_FRAGMENT = /* glsl */ `
  uniform sampler2D uCalm, uBolt;
  uniform float uTime, uFlash;
  varying vec2 vUv;
  float dice(float n) { return fract(sin(n * 91.7) * 4375.5); }
  float rain(vec2 at, float seed) {
    at.x += at.y * 0.22;
    float column = floor(at.x);
    float speed = 1.6 + dice(column + seed);
    float fall = fract(at.y * 0.16 + uTime * speed + dice(column * 1.7 + seed));
    return step(0.62, dice(column * 3.1 + seed)) * step(abs(fract(at.x) - 0.5), 0.07) * step(fall, 0.2);
  }
  void main() {
    vec2 at = vUv;
    float sea = smoothstep(0.515, 0.42, at.y);
    at.x += sea * sin(at.y * 70.0 + uTime * 1.3) * 0.0011;
    at.y += sea * (sin(vUv.x * 85.0 + uTime * 0.9) * 0.006 + sin(vUv.x * 37.0 - uTime * 0.6) * 0.008);
    float strike = step(0.2, uFlash);
    vec3 colour = mix(texture2D(uCalm, at).rgb * 0.42, texture2D(uBolt, at).rgb * (1.0 + 0.5 * uFlash), strike);
    colour += vec3(0.05, 0.09, 0.16) * uFlash;
    float drops = rain(vUv * vec2(210.0, 26.0), 1.0) * 0.5 + rain(vUv * vec2(130.0, 17.0), 5.0) * 0.8;
    colour = mix(colour, vec3(0.42, 0.62, 0.86), min(1.0, drops) * 0.42);
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }`;

const EVERY = 11;
const FIRST = 5;
/** Two soft beats, then the dark again. */
function strike(time: number): number {
  const t = (time % EVERY) - FIRST;
  if (t < 0 || t > 0.9) return 0;
  return t < 0.14 ? MathUtils.lerp(0.4, 0.7, t / 0.14) : t < 0.24 ? 0.25 : Math.max(0, 1 - (t - 0.24) / 0.66);
}

/** `height`: seen from higher up, the moon has to come down to stay in the windows. */
function Sea({ height }: { height: number }) {
  const [calm, bolt] = [use(stormTexture(false)), use(stormTexture(true))];
  const root = useRef<Group>(null);
  const water = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uCalm: { value: calm }, uBolt: { value: bolt }, uTime: { value: 0 }, uFlash: { value: 0 } }), [calm, bolt]);
  const swell = useRef(0);
  useMotion((t, delta) => {
    if (!root.current || !water.current) return;
    swell.current = MathUtils.damp(swell.current, mood.swell, 0.5, delta);
    // Far lightning comes by itself; a raise and an all-in are answered at once.
    STAGE.uFlash.value = t === 0 ? 0 : Math.max(strike(t), answerAt(performance.now()));
    water.current.uniforms.uTime.value = t;
    water.current.uniforms.uFlash.value = STAGE.uFlash.value;
    root.current.rotation.z = Math.sin(t * 0.45) * (0.014 + swell.current * 0.03);
    root.current.position.y = height + Math.sin(t * 0.6) * (0.06 + swell.current * 0.12);
  });
  return (
    <group ref={root} position={[1.35, height, -8]}>
      <mesh><planeGeometry args={[27.6, 5.13]} /><shaderMaterial ref={water} uniforms={uniforms} vertexShader={SEA_VERTEX} fragmentShader={SEA_FRAGMENT} /></mesh>
    </group>
  );
}

/** A real room: its windows, posts and beams slide over the storm when the camera moves. */
export function Cabin({ sea = 1 }: { sea?: number }) {
  const planks = use(planksTexture("#452a2a"));
  const [floor, wall] = useMemo(() => [[5, 4, Math.PI / 2], [2.4, 1, Math.PI / 2]].map(([x, y, turn]) => {
    const map = planks.clone();
    map.repeat.set(x, y);
    map.rotation = turn;
    map.needsUpdate = true;
    return map;
  }), [planks]);
  return (
    <group>
      <Sea height={sea} />
      <Moonlight from={BACK + 0.3} bays={BAYS} />
      <mesh position={[0, -2.3, 1]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[18, 16]} /><Cel map={floor} /></mesh>
      <mesh position={[0, -0.9, BACK]}><planeGeometry args={[14, 3]} /><Cel map={wall} /></mesh>
      {[-1, 1].map((side) => <mesh key={side} position={[side * 6.9, 1, -0.5]} rotation-y={(-side * Math.PI) / 2}><planeGeometry args={[12, 7]} /><Cel map={wall} /></mesh>)}
      {/* What is above the windows and the beams stays in the dark. */}
      <mesh position={[0, 4.6, BACK]}><planeGeometry args={[14, 3]} /><meshBasicMaterial color="#070b14" /></mesh>
      {[...BEAMS, ...STRUTS].map((beam) => <Beam key={beam.at.join()} {...beam} />)}
      {ROPES.map((through) => <Rope key={through[0].join()} through={through} />)}
      <Barrel position={[-5.35, -2.3, -3.9]} scale={2.3} />
      <Barrel position={[-4.2, -2.3, -4.5]} scale={2} rotation={[0, 1, 0]} />
      <Crate position={[5.2, -2.3, -4]} size={1.9} rotation={[0, -0.3, 0]} />
      <Crate position={[5.15, -0.4, -4.1]} size={1} rotation={[0, 0.35, 0]} />
      <Coil position={[-5.35, 0.24, -3.9]} />
      <Lantern index={0} position={[-4.35, 3.7, -2]} phase={0} />
      <Lantern index={1} position={[4.35, 3.8, -2]} phase={2.1} />
      <Dust />
    </group>
  );
}
