import { useThree } from "@react-three/fiber";
import { use, useLayoutEffect, useMemo, useRef } from "react";
import { DoubleSide, MathUtils, MeshBasicMaterial, PlaneGeometry, type Camera, type Group, type Mesh, type Texture, type Vector3 } from "three";
import type { AvatarConfig } from "@/avatar/config";
import type { Lean } from "@/avatar/lean";
import { BUST, EYES, LEAN, REST, type Point } from "./layout";
import { STAGE } from "./stage";
import { captainTexture, leanTexture } from "./textures";
import { useDisposal } from "./useDisposal";
import { useMotion } from "./useMotion";

type Props = {
  look: AvatarConfig; lean: Lean; order: number; position: Point; scale: number;
  /** An arm crosses the table; standing forward is enough when nothing is given nor taken. */
  isReaching: boolean; isForward?: boolean;
  /** How lit the drawing is, from 0 to 1. */
  tone: number; /** Out of the round: the colours are gone too. */ isOut?: boolean;
};

/** A drawing keeps its own two tones: it only takes the moon on its upper edge, the lightning, and the dark of the table below. */
function drawnMaterial(map: Texture, part: "bust" | "body" | "arm") {
  const material = new MeshBasicMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide });
  const own = { uTone: { value: 1 }, uGrey: { value: 0 } };
  material.userData = own;
  // As thick on the wide drawing as on the portrait.
  const backScale = (part === "body" ? BUST.size / LEAN.width : 1).toFixed(3);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, { uFlash: STAGE.uFlash });
    // Brought towards the eye without moving on the screen: the arm passes over the rail, and no finger goes under the cloth.
    if (part === "arm") shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nmvPosition.xyz *= 0.62; gl_Position = projectionMatrix * mvPosition;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTone, uGrey, uFlash;")
      .replace("#include <opaque_fragment>", `
        float edge = step(0.5, texture2D(map, vMapUv + vec2(0.0, 0.005)).a) * (1.0 - smoothstep(0.3, 0.6, texture2D(map, vMapUv + vec2(0.0, 0.017)).a));
        float sunk = ${part === "bust" ? "0.55 * smoothstep(0.31, 0.29, vMapUv.y) + 0.3 * smoothstep(0.2, 0.18, vMapUv.y)" : part === "body" ? "0.6 * smoothstep(0.36, 0.34, vMapUv.y)" : "0.0"};
        vec3 drawn = mix(outgoingLight, vec3(dot(outgoingLight, vec3(0.3, 0.59, 0.11))), uGrey) * uTone;
        outgoingLight = drawn * mix(vec3(1.06, 0.98, 0.86), vec3(0.16, 0.2, 0.36), sunk) + drawn * vec3(0.2, 0.3, 0.55) * uFlash;
        // Every drawing looks away from the lantern on its side: the flame falls on its back, whichever way it is turned, until its hand is lost.
        float back = step(0.5, texture2D(map, vMapUv + vec2(0.006, 0.0) * ${backScale}).a) * (1.0 - smoothstep(0.3, 0.6, texture2D(map, vMapUv + vec2(0.021, 0.004) * ${backScale}).a));
        outgoingLight += (drawn * 0.9 + 0.1) * vec3(1.0, 0.46, 0.12) * ${part === "arm" ? "0.0" : "back"} * uTone * (1.0 - uGrey);
        outgoingLight += vec3(0.16, 0.36, 0.8) * ${part === "arm" ? "0.0" : "edge"} * (0.6 + 1.6 * uFlash);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `drawn ${part}`;
  return material;
}

/** The hand throws a flat shadow on what lies under it. */
function armShadow(map: Texture) {
  const material = new MeshBasicMaterial({ map, color: "#000000", transparent: true, opacity: 0.42, depthWrite: false, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nmvPosition.xyz *= 0.63; gl_Position = projectionMatrix * mvPosition;");
  };
  material.customProgramCacheKey = () => "arm shadow";
  return material;
}

/** To face the camera. Leaning back a little too: a camera high above would only see the top of the heads. */
export function towards({ position: eye }: Camera, { x, z }: Vector3): { turn: number; tilt: number } {
  const [ahead, aside] = [eye.z - z, eye.x - x];
  return { turn: Math.atan2(aside, ahead), tilt: -0.6 * Math.atan2(eye.y, Math.hypot(ahead, aside)) };
}

/** Asks for the three drawings of a captain together: `use` stops at the first one missing, and would only ask for the next once it is there. */
export const drawingsOf = (look: AvatarConfig, lean: Lean) => [captainTexture(look), leanTexture(lean, "body"), leanTexture(lean, "arm")] as const;

/** Flat drawings that always turn to the camera: at rest the portrait, to act the captain leaning over the table. */
export function DrawnCaptain({ look, lean, order, position, scale, isReaching, isForward = false, tone, isOut = false }: Props) {
  const drawings = drawingsOf(look, lean);
  const [portrait, body, arm] = [use(drawings[0]), use(drawings[1]), use(drawings[2])];
  const gl = useThree((state) => state.gl);
  // Sent to the graphics card at once: at the first gesture, the table would freeze.
  useLayoutEffect(() => { for (const map of [portrait, body, arm]) gl.initTexture(map); }, [gl, portrait, body, arm]);
  const { isMirrored, pose: { head: [seenX, headY] } } = lean;
  const headX = isMirrored ? 1 - seenX : seenX;
  const sheet = useMemo(() => new PlaneGeometry(LEAN.width, LEAN.height).translate((0.5 - headX) * LEAN.width, (headY - 0.5) * LEAN.height, 0), [headX, headY]);
  useDisposal(sheet);
  const parts = useMemo(() => ({ bust: drawnMaterial(portrait, "bust"), body: drawnMaterial(body, "body"), arm: drawnMaterial(arm, "arm"), shadow: armShadow(arm) }), [portrait, body, arm]);
  const root = useRef<Group>(null);
  const bust = useRef<Mesh>(null);
  const leaning = useRef<Group>(null);
  const spring = useRef({ at: 0, speed: 0, tone, grey: isOut ? 1 : 0, forward: 0 });
  useMotion((time, delta, camera) => {
    if (!root.current || !bust.current || !leaning.current) return;
    const own = spring.current;
    for (let left = delta; left > 0; left -= 0.01) {
      own.speed += ((isReaching ? 1 : 0) - own.at) * 1.9 - own.speed * 0.17;
      own.at += own.speed * 0.01;
    }
    own.tone = MathUtils.damp(own.tone, tone, 6, delta);
    own.grey = MathUtils.damp(own.grey, isOut ? 0.85 : 0, 6, delta);
    own.forward = MathUtils.damp(own.forward, isForward ? 1 : 0, 9, delta);
    const { turn, tilt } = towards(camera, root.current.parent!.position);
    root.current.rotation.set(tilt, turn, 0, "YXZ");
    root.current.position.y = Math.sin(time * 1.3 + order) * 0.008;
    // Pose to pose: they change places when the eyes are over the eyes.
    const isUp = isReaching || own.at > 0.05;
    bust.current.visible = !isUp;
    bust.current.position.set(0, BUST.below + BUST.size / 2 + own.forward * 0.06, own.forward * 0.12);
    bust.current.scale.setScalar(1 + own.forward * 0.1);
    leaning.current.visible = isUp;
    leaning.current.position.set(EYES.x, EYES.y - own.at * 0.05, own.at * 0.3);
    leaning.current.scale.setScalar(MathUtils.lerp(REST, 1.04, own.at));
    for (const { userData } of [parts.bust, parts.body, parts.arm]) { userData.uTone.value = own.tone; userData.uGrey.value = own.grey; }
  });
  return (
    <group position={position} scale={scale}>
      <group ref={root}>
        <group scale-x={isMirrored ? -1 : 1}>
          <mesh ref={bust} material={parts.bust}><planeGeometry args={[BUST.size, BUST.size]} /></mesh>
          <group ref={leaning} visible={false}>
            <mesh geometry={sheet} material={parts.body} />
            <mesh geometry={sheet} material={parts.shadow} position={[isMirrored ? -0.05 : 0.05, -0.12, 0]} renderOrder={3} />
            <mesh geometry={sheet} material={parts.arm} renderOrder={4} />
          </group>
        </group>
      </group>
    </group>
  );
}
