import { useThree } from "@react-three/fiber";
import { use, useLayoutEffect, useMemo, useRef } from "react";
import { Color, DoubleSide, MathUtils, MeshBasicMaterial, Vector2, type Camera, type Group, type Mesh, type Texture, type Vector3 } from "three";
import type { AvatarConfig } from "@/avatar/config";
import { mood } from "@/ui/mood";
import { auraAt, rimAt, SIGNATURE_MS } from "@/ui/signatures";
import { BUST, FORWARD, type Point } from "./layout";
import { STAGE } from "./stage";
import { captainTexture } from "./textures";
import { ORDER } from "./Halo";
import { useMotion } from "./useMotion";

type Props = {
  look: AvatarConfig; isTurnedOver: boolean; order: number; position: Point; scale: number;
  /** The power they are using, when it was used if that has to be told, whether it is still acting, and whether only they know. */
  spell?: { colour: string; turn: number | null; isLasting: boolean; isSecret: boolean } | null;
  /** It is their move, or their pot. */
  isForward: boolean;
  /** How lit the drawing is, from 0 to 1. */
  tone: number; /** Out of the round: the colours are gone too. */ isOut?: boolean;
};

/** How far a lock of hair goes, in metres: the more there is at stake, the more the wind comes in. */
const WIND = { calm: 0.017, storm: 0.02 };
/** How finely a drawing bends. */
const FOLDS = 24;
/** The chest rises and carries the head along, unchanged; then the draught of the cabin plays with what hangs or floats around the face. */
const ALIVE = /* glsl */ `
  float chest = smoothstep(0.04, 0.34, uv.y);
  transformed.y += uBreath * 0.016 * chest;
  transformed.x += uBreath * 0.03 * (uv.x - 0.46) * smoothstep(0.0, 0.18, uv.y) * smoothstep(0.42, 0.24, uv.y);
  float loose = smoothstep(0.17, 0.4, length((uv - vec2(0.46, 0.7)) * vec2(1.15, 0.9))) * smoothstep(0.12, 0.4, uv.y);
  transformed.x += uWind * loose * (sin(uGust + uv.y * 7.0) + 0.5 * sin(uGust * 1.7 + uv.y * 13.0 + uv.x * 5.0));
  transformed.y += uWind * 0.35 * loose * sin(uGust * 1.3 + uv.x * 9.0);`;

/** From a lantern to the captains it still lights. */
const LANTERN_REACH = 3;

/** A drawing keeps its own two tones: it only takes the moon and a lantern along its contour, the lightning, and the dark of the table below. */
function drawnMaterial(map: Texture) {
  const material = new MeshBasicMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide });
  const own = { uTone: { value: 1 }, uGrey: { value: 0 }, uSide: { value: new Vector2(1, 0) }, uRim: { value: new Color(0, 0, 0) }, uBreath: { value: 0 }, uWind: { value: 0 }, uGust: { value: 0 } };
  material.userData = own;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, { uFlash: STAGE.uFlash });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uBreath, uWind, uGust;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${ALIVE}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTone, uGrey, uFlash;\nuniform vec2 uSide;\nuniform vec3 uRim;")
      .replace("#include <map_pars_fragment>", `#include <map_pars_fragment>
        /** From 0, inside the drawing, to 1 when nothing is drawn that far away: read in a small copy of it, where a lock of hair does not count. */
        float bare(vec2 away) { return 1.0 - smoothstep(0.25, 0.7, texture2D(map, vMapUv + away, 2.0).a); }`)
      .replace("#include <opaque_fragment>", `
        float sunk = 0.55 * smoothstep(0.31, 0.29, vMapUv.y) + 0.3 * smoothstep(0.2, 0.18, vMapUv.y);
        vec3 drawn = mix(outgoingLight, vec3(dot(outgoingLight, vec3(0.3, 0.59, 0.11))), uGrey) * uTone;
        outgoingLight = drawn * mix(vec3(1.06, 0.98, 0.86), vec3(0.16, 0.2, 0.36), sunk) + drawn * vec3(0.2, 0.3, 0.55) * uFlash;
        // Light runs inside the contour, which stays black: the moon from above, and the nearest lantern on its own side until the hand is lost.
        float edge = bare(vec2(0.0, 0.022)) * (1.0 - bare(vec2(0.0, 0.008)));
        outgoingLight += (drawn * 0.5 + 0.06) * vec3(0.45, 0.75, 1.4) * edge * (0.7 + 1.6 * uFlash);
        float lamp = uSide.y * uTone * (1.0 - uGrey);
        float flank = bare(vec2(uSide.x * 0.026, 0.006)) * (1.0 - bare(vec2(uSide.x * 0.008, 0.0)));
        outgoingLight += ((drawn * 0.6 + 0.05) * flank + drawn * 0.35 * bare(vec2(uSide.x * 0.06, 0.02))) * vec3(1.0, 0.52, 0.16) * lamp;
        // A power: its light follows the whole silhouette, over the black of the contour.
        float around = max(max(bare(vec2(0.012, 0.0)), bare(vec2(-0.012, 0.0))), max(bare(vec2(0.009, 0.009)), max(bare(vec2(-0.009, 0.009)), bare(vec2(0.0, 0.012)))));
        outgoingLight = mix(outgoingLight, uRim * 1.25, around * min(1.0, max(uRim.r, max(uRim.g, uRim.b))) * (1.0 - step(vMapUv.y, 0.02)));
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
export function DrawnCaptain({ look, isTurnedOver, order, position, scale, spell = null, isForward, tone, isOut = false }: Props) {
  const portrait = use(captainTexture(look));
  const gl = useThree((state) => state.gl);
  // Sent to the graphics card at once: at the first image, the table would freeze.
  useLayoutEffect(() => gl.initTexture(portrait), [gl, portrait]);
  const material = useMemo(() => drawnMaterial(portrait), [portrait]);
  const root = useRef<Group>(null);
  const bust = useRef<Mesh>(null);
  const spellTime = useRef(SIGNATURE_MS);
  const spellTurn = spell?.turn ?? null;
  // The light of a power that stops acting goes out in its own colour.
  const colour = useRef(new Color());
  useLayoutEffect(() => { if (spell) colour.current.set(spell.colour); }, [spell]);
  // Used just now: a captain drawn again later does not start over.
  useLayoutEffect(() => { if (spellTurn !== null) spellTime.current = 0; }, [spellTurn]);
  const shown = useRef({ tone, grey: isOut ? 1 : 0, forward: 0, aura: 0, wind: WIND.calm });
  const wasSecret = useRef(false);
  useLayoutEffect(() => {
    // A secret does not fade: the device may already be in other hands.
    if (!spell && wasSecret.current) { shown.current.aura = 0; spellTime.current = SIGNATURE_MS; }
    wasSecret.current = spell?.isSecret ?? false;
  }, [spell]);
  useMotion((time, delta, camera) => {
    if (!root.current || !bust.current) return;
    const own = shown.current;
    own.tone = MathUtils.damp(own.tone, tone, 6, delta);
    own.grey = MathUtils.damp(own.grey, isOut ? 0.85 : 0, 6, delta);
    own.forward = MathUtils.damp(own.forward, isForward ? 1 : 0, 9, delta);
    const place = root.current.parent!.position;
    const { turn, tilt } = towards(camera, place);
    const lantern = STAGE.uGlows.value[place.x < 0 ? 0 : 1];
    const aside = lantern.x - place.x;
    material.userData.uSide.value.set(Math.sign(aside) * (isTurnedOver ? -1 : 1), Math.max(0, 1 - Math.abs(aside) / LANTERN_REACH));
    root.current.rotation.set(tilt, turn, 0, "YXZ");
    material.userData.uBreath.value = time && Math.sin(time * 1.45 + order * 1.9);
    own.wind = MathUtils.damp(own.wind, WIND.calm + WIND.storm * mood.swell, 1, delta);
    material.userData.uWind.value = time && own.wind;
    material.userData.uGust.value = time * 1.9 + order * 2.3;
    bust.current.position.set(0, BUST.below + BUST.size / 2 + own.forward * FORWARD.up, own.forward * FORWARD.near);
    bust.current.scale.setScalar(MathUtils.lerp(1, FORWARD.scale, own.forward));
    material.userData.uTone.value = own.tone;
    material.userData.uGrey.value = own.grey;
    if (spellTime.current < SIGNATURE_MS) spellTime.current += delta * 1000;
    own.aura = MathUtils.damp(own.aura, spell?.isLasting ? 1 : 0, 4, delta);
    material.userData.uRim.value.copy(colour.current).multiplyScalar(Math.max(rimAt(spellTime.current), own.aura * auraAt(time)));
  });
  return (
    <group position={position} scale={scale}>
      <group ref={root}>
        <group scale-x={isTurnedOver ? -1 : 1}>
          <mesh ref={bust} material={material} renderOrder={ORDER.captain}><planeGeometry args={[BUST.size, BUST.size, FOLDS, FOLDS]} /></mesh>
        </group>
      </group>
    </group>
  );
}
