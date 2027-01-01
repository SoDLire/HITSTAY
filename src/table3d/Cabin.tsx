import { useThree } from "@react-three/fiber";
import { use, useLayoutEffect, useMemo, useRef } from "react";
import { MathUtils, Vector4, type ShaderMaterial } from "three";
import { answerAt, mood } from "@/ui/mood";
import { Dust, Lantern } from "./Decor";
import type { Frame } from "./layout";
import { STAGE } from "./stage";
import { cabinTexture, stormTexture } from "./textures";
import { useMotion } from "./useMotion";

type Point = [number, number, number];

/** Where the lanterns hang: clear of the title and of the buttons, close enough to light the table, and behind every head, which leans back towards them. */
const LANTERNS: Record<"wide" | "alone", [Point, Point]> = { wide: [[-3.3, 3.5, -3], [3.25, 3.57, -3]], alone: [[-3.05, 3.34, -4.1], [3.05, 3.34, -4.1]] };

/** The painted cabin, in pixels. */
const PAINTED = { width: 1664, height: 928 };

const VERTEX = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
/** The painted room, and behind its panes a sea that breathes, rain that falls, and lightning that only shows when it strikes. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D uCabin, uCalm, uBolt;
  /** From the screen to the painting: how much of it is seen, then where it starts. */
  uniform vec4 uPlace;
  uniform float uTime, uFlash, uHush, uSwell;
  varying vec2 vUv;
  /** The moon hangs in the widest window, between the title and a lantern; the sky is seen from further than it was painted. */
  const vec2 MOON = vec2(0.5, 0.82), HUNG = vec2(0.61, 0.87);
  const float FURTHER = 1.5;
  float dice(float n) { return fract(sin(n * 91.7) * 4375.5); }
  /** Long thin strokes, each at its own pace; the seed tells one curtain of rain from another. */
  float rain(vec2 at, float seed) {
    at.x += at.y * 0.3;
    float column = floor(at.x);
    float own = dice(column * 3.1 + seed);
    float fall = fract(at.y * (0.1 + 0.08 * own) + uTime * (1.5 + own) + dice(column * 1.7 + seed));
    float thin = 1.0 - smoothstep(0.03, 0.09, abs(fract(at.x) - 0.5));
    return step(0.45, own) * thin * smoothstep(0.0, 0.04, fall) * (1.0 - smoothstep(0.08, 0.24, fall));
  }
  vec3 outside(vec2 pane) {
    vec2 at = (pane - HUNG) * FURTHER + MOON;
    at.y += sin(uTime * 0.6) * (0.006 + 0.012 * uSwell) + (at.x - 0.5) * sin(uTime * 0.45) * (0.014 + 0.03 * uSwell);
    // Past both ends of the painting, the sky goes on as in a mirror: the bolt strikes once all the same.
    float struck = step(0.2, uFlash);
    float bolt = struck * step(0.0, at.x);
    at.x = 1.0 - abs(1.0 - abs(at.x));
    float sea = smoothstep(0.515, 0.42, at.y);
    at += sea * vec2(sin(at.y * 70.0 + uTime * 1.3) * 0.002, sin(at.x * 46.0 + uTime * 0.9) * 0.006 + sin(at.x * 20.0 - uTime * 0.6) * 0.008);
    vec3 colour = mix(texture2D(uCalm, at), texture2D(uBolt, at), bolt).rgb * mix(0.7, 1.0 + 0.5 * uFlash, struck) + vec3(0.05, 0.09, 0.16) * uFlash;
    float drops = rain(pane * vec2(210.0, 46.0), 1.0) * 0.35 + rain(pane * vec2(130.0, 30.0), 5.0) * 0.55 + rain(pane * vec2(76.0, 19.0), 9.0) * 0.8;
    return mix(colour, vec3(0.5, 0.68, 0.92), min(1.0, drops) * 0.5) * (1.0 - 0.45 * uHush);
  }
  void main() {
    vec2 at = vUv * uPlace.xy + uPlace.zw;
    vec4 room = texture2D(uCabin, at);
    vec3 wood = room.rgb * (1.0 - 0.3 * uHush) + room.rgb * vec3(0.5, 0.75, 1.3) * uFlash;
    gl_FragColor = vec4(mix(outside(at), wood, room.a) * smoothstep(-0.25, 0.0, at.y), 1.0);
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

/** The view never moves: the room is a painting, as large as what is seen above the hand, and everything else stands before it. */
function Room({ below }: { /** Share of the screen under the table's own part. */ below: number }) {
  const [cabin, calm, bolt] = [use(cabinTexture()), use(stormTexture(false)), use(stormTexture(true))];
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uCabin: { value: cabin }, uCalm: { value: calm }, uBolt: { value: bolt }, uPlace: { value: new Vector4(1, 1, 0, 0) },
    uTime: { value: 0 }, uSwell: { value: 0 }, uFlash: { value: 0 }, uHush: { value: 0 },
  }), [cabin, calm, bolt]);
  useLayoutEffect(() => {
    const scale = Math.max(size.width / PAINTED.width, (size.height * (1 - below)) / PAINTED.height);
    const [across, down] = [size.width / (PAINTED.width * scale), size.height / (PAINTED.height * scale)];
    uniforms.uPlace.value.set(across, down, (1 - across) / 2, 1 - down);
    invalidate();
  }, [size, below, uniforms, invalidate]);
  useMotion((t, delta) => {
    if (!material.current) return;
    const own = material.current.uniforms;
    own.uSwell.value = MathUtils.damp(own.uSwell.value, mood.swell, 0.5, delta);
    own.uTime.value = t;
    // Far lightning comes by itself; a raise and an all-in are answered at once.
    STAGE.uFlash.value = t === 0 ? 0 : Math.max(strike(t), answerAt(performance.now()));
    own.uFlash.value = STAGE.uFlash.value;
    own.uHush.value = STAGE.uHush.value;
  });
  return <mesh renderOrder={-1} frustumCulled={false}><planeGeometry args={[2, 2]} /><shaderMaterial ref={material} uniforms={uniforms} vertexShader={VERTEX} fragmentShader={FRAGMENT} depthTest={false} depthWrite={false} /></mesh>;
}

/** What is around the table. `frame`: the part of the page the table has; the whole of it by default. */
export function Cabin({ frame }: { frame?: Frame }) {
  const height = useThree((state) => state.size.height);
  const isAlone = frame !== undefined && !frame.isUnderHud;
  const [left, right] = LANTERNS[isAlone ? "alone" : "wide"];
  return (
    <group>
      <Room below={isAlone ? Math.max(0, 1 - (frame.y + frame.height) / height) : 0} />
      <Lantern index={0} position={left} scale={1.1} phase={0} />
      <Lantern index={1} position={right} scale={1.1} phase={2.1} />
      <Dust />
    </group>
  );
}
