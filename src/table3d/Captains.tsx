import { useThree } from "@react-three/fiber";
import { use, useLayoutEffect, useMemo, useRef } from "react";
import { DoubleSide, MathUtils, MeshBasicMaterial, type Camera, type Group, type Mesh, type Texture, type Vector3 } from "three";
import type { AvatarConfig } from "@/avatar/config";
import { BUST, FORWARD, type Point } from "./layout";
import { STAGE } from "./stage";
import { captainTexture } from "./textures";
import { useMotion } from "./useMotion";

type Props = {
  look: AvatarConfig; isTurnedOver: boolean; order: number; position: Point; scale: number;
  /** It is their move, or their pot. */
  isForward: boolean;
  /** How lit the drawing is, from 0 to 1. */
  tone: number; /** Out of the round: the colours are gone too. */ isOut?: boolean;
};

/** A drawing keeps its own two tones: it only takes the moon on its upper edge, the lightning, and the dark of the table below. */
function drawnMaterial(map: Texture) {
  const material = new MeshBasicMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide });
  const own = { uTone: { value: 1 }, uGrey: { value: 0 } };
  material.userData = own;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, { uFlash: STAGE.uFlash });
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTone, uGrey, uFlash;")
      .replace("#include <opaque_fragment>", `
        float edge = step(0.5, texture2D(map, vMapUv + vec2(0.0, 0.005)).a) * (1.0 - smoothstep(0.3, 0.6, texture2D(map, vMapUv + vec2(0.0, 0.017)).a));
        float sunk = 0.55 * smoothstep(0.31, 0.29, vMapUv.y) + 0.3 * smoothstep(0.2, 0.18, vMapUv.y);
        vec3 drawn = mix(outgoingLight, vec3(dot(outgoingLight, vec3(0.3, 0.59, 0.11))), uGrey) * uTone;
        outgoingLight = drawn * mix(vec3(1.06, 0.98, 0.86), vec3(0.16, 0.2, 0.36), sunk) + drawn * vec3(0.2, 0.3, 0.55) * uFlash;
        // Every drawing looks away from the lantern on its side: the flame falls on its back, whichever way it is turned, until its hand is lost.
        float back = step(0.5, texture2D(map, vMapUv + vec2(0.006, 0.0)).a) * (1.0 - smoothstep(0.3, 0.6, texture2D(map, vMapUv + vec2(0.021, 0.004)).a));
        outgoingLight += (drawn * 0.9 + 0.1) * vec3(1.0, 0.46, 0.12) * back * uTone * (1.0 - uGrey);
        outgoingLight += vec3(0.16, 0.36, 0.8) * edge * (0.6 + 1.6 * uFlash);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "drawn captain";
  return material;
}

/** To face the camera. Leaning back a little too: a camera high above would only see the top of the heads. */
export function towards({ position: eye }: Camera, { x, z }: Vector3): { turn: number; tilt: number } {
  const [ahead, aside] = [eye.z - z, eye.x - x];
  return { turn: Math.atan2(aside, ahead), tilt: -0.6 * Math.atan2(eye.y, Math.hypot(ahead, aside)) };
}

/** A flat drawing that always turns to the camera. */
export function DrawnCaptain({ look, isTurnedOver, order, position, scale, isForward, tone, isOut = false }: Props) {
  const portrait = use(captainTexture(look));
  const gl = useThree((state) => state.gl);
  // Sent to the graphics card at once: at the first image, the table would freeze.
  useLayoutEffect(() => gl.initTexture(portrait), [gl, portrait]);
  const material = useMemo(() => drawnMaterial(portrait), [portrait]);
  const root = useRef<Group>(null);
  const bust = useRef<Mesh>(null);
  const shown = useRef({ tone, grey: isOut ? 1 : 0, forward: 0 });
  useMotion((time, delta, camera) => {
    if (!root.current || !bust.current) return;
    const own = shown.current;
    own.tone = MathUtils.damp(own.tone, tone, 6, delta);
    own.grey = MathUtils.damp(own.grey, isOut ? 0.85 : 0, 6, delta);
    own.forward = MathUtils.damp(own.forward, isForward ? 1 : 0, 9, delta);
    const { turn, tilt } = towards(camera, root.current.parent!.position);
    root.current.rotation.set(tilt, turn, 0, "YXZ");
    root.current.position.y = Math.sin(time * 1.3 + order) * 0.008;
    bust.current.position.set(0, BUST.below + BUST.size / 2 + own.forward * FORWARD.up, own.forward * FORWARD.near);
    bust.current.scale.setScalar(MathUtils.lerp(1, FORWARD.scale, own.forward));
    material.userData.uTone.value = own.tone;
    material.userData.uGrey.value = own.grey;
  });
  return (
    <group position={position} scale={scale}>
      <group ref={root}>
        <group scale-x={isTurnedOver ? -1 : 1}>
          <mesh ref={bust} material={material}><planeGeometry args={[BUST.size, BUST.size]} /></mesh>
        </group>
      </group>
    </group>
  );
}
