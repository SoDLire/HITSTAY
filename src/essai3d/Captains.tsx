import { useGLTF } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { use, useMemo, useRef } from "react";
import { BackSide, Bone, DoubleSide, Float32BufferAttribute, LinearFilter, MathUtils, Mesh, MeshBasicMaterial, MeshToonMaterial, PlaneGeometry, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3, type BufferGeometry, type Camera, type Group, type MeshStandardMaterial, type Texture } from "three";
import type { AvatarConfig } from "@/avatar/config";
import { LEAN_HEIGHT, LEAN_WIDTH, type Lean } from "@/avatar/lean";
import { withStage, STAGE } from "./stage";
import { captainTexture, INK, leanTexture } from "./textures";

/** Height of the square every captain is drawn in, and how far it goes below the top of the table. */
const TALL = 1.9;
const BELOW = -0.62;
/** Between the eyes, in that square: the drawings all share it. */
const EYES = { x: (0.459 - 0.5) * TALL, y: BELOW + TALL * (1 - 0.22) };
/** The leaning drawings are 1.75 times as wide, as in the game: at `REST` both heads have the same size. */
const LEAN = { width: TALL * 1.75, height: (TALL * 1.75 * LEAN_HEIGHT) / LEAN_WIDTH };
const REST = 0.88;

/** Where the outstretched hand is, once the captain leans; a volume has no hand to show and throws from the chest. */
export function handOf({ pose: { head, hand } }: Lean, chair: Vector3, scale: number, isModelled: boolean): Vector3 {
  if (isModelled) return new Vector3(0, 0.45, 0.5).multiplyScalar(scale).add(chair);
  return new Vector3(EYES.x + (hand[0] - head[0]) * LEAN.width, EYES.y - (hand[1] - head[1]) * LEAN.height, 0.3).multiplyScalar(scale).add(chair);
}

type Props = { look: AvatarConfig; isActing: boolean; /** Someone else is acting. */ isAside: boolean; order: number } & Pick<ThreeElements["group"], "position" | "scale">;

/** A drawing keeps its own two tones: it only takes the moon on its upper edge, the lightning, and the dark of the table below. */
function drawnMaterial(map: Texture, part: "bust" | "body" | "arm") {
  const material = new MeshBasicMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide });
  const own = { uTone: { value: 1 } };
  material.userData = own;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, { uFlash: STAGE.uFlash });
    // Brought towards the eye without moving on the screen: the arm passes over the rail, and no finger goes under the cloth.
    if (part === "arm") shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nmvPosition.xyz *= 0.62; gl_Position = projectionMatrix * mvPosition;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTone, uFlash;")
      .replace("#include <opaque_fragment>", `
        float edge = step(0.5, texture2D(map, vMapUv + vec2(0.0, 0.005)).a) * (1.0 - smoothstep(0.3, 0.6, texture2D(map, vMapUv + vec2(0.0, 0.017)).a));
        float sunk = ${part === "bust" ? "0.55 * smoothstep(0.31, 0.29, vMapUv.y) + 0.3 * smoothstep(0.2, 0.18, vMapUv.y)" : part === "body" ? "0.6 * smoothstep(0.36, 0.34, vMapUv.y)" : "0.0"};
        vec3 drawn = outgoingLight * uTone;
        outgoingLight = drawn * mix(vec3(1.06, 0.98, 0.86), vec3(0.16, 0.2, 0.36), sunk) + drawn * vec3(0.2, 0.3, 0.55) * uFlash;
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
function towards({ position: eye }: Camera, { x, z }: Vector3): { turn: number; tilt: number } {
  const [ahead, aside] = [eye.z - z, eye.x - x];
  return { turn: Math.atan2(aside, ahead), tilt: -0.6 * Math.atan2(eye.y, Math.hypot(ahead, aside)) };
}

/** Flat drawings that always turn to the camera: at rest the portrait, to act the captain leaning over the table. */
export function DrawnCaptain({ look, lean, isActing, isAside, order, position, scale }: Props & { lean: Lean }) {
  const [portrait, body, arm] = [use(captainTexture(look)), use(leanTexture(lean.body[0])), use(leanTexture(lean.arm[0]))];
  const parts = useMemo(() => {
    const { head } = lean.pose;
    const sheet = new PlaneGeometry(LEAN.width, LEAN.height).translate((0.5 - head[0]) * LEAN.width, (head[1] - 0.5) * LEAN.height, 0);
    return { sheet, bust: drawnMaterial(portrait, "bust"), body: drawnMaterial(body, "body"), arm: drawnMaterial(arm, "arm"), shadow: armShadow(arm) };
  }, [lean, portrait, body, arm]);
  const root = useRef<Group>(null);
  const bust = useRef<Mesh>(null);
  const leaning = useRef<Group>(null);
  const spring = useRef({ at: 0, speed: 0, tone: 1 });
  useFrame(({ camera, clock }, delta) => {
    if (!root.current || !bust.current || !leaning.current) return;
    const { turn, tilt } = towards(camera, root.current.parent!.position);
    root.current.rotation.set(tilt, turn, 0, "YXZ");
    root.current.position.y = Math.sin(clock.elapsedTime * 1.3 + order) * 0.008;
    const own = spring.current;
    for (let left = Math.min(delta, 0.06); left > 0; left -= 0.01) {
      own.speed += ((isActing ? 1 : 0) - own.at) * 1.9 - own.speed * 0.17;
      own.at += own.speed * 0.01;
    }
    own.tone = MathUtils.damp(own.tone, isAside ? 0.56 : 1, 6, delta);
    // Pose to pose: they change places when the eyes are over the eyes.
    const isUp = isActing || own.at > 0.05;
    bust.current.visible = !isUp;
    leaning.current.visible = isUp;
    leaning.current.position.set(EYES.x, EYES.y - own.at * 0.05, own.at * 0.3);
    leaning.current.scale.setScalar(MathUtils.lerp(REST, 1.04, own.at));
    for (const material of [parts.bust, parts.body, parts.arm]) material.userData.uTone.value = own.tone;
  });
  return (
    <group position={position} scale={scale}>
      <group ref={root}>
        <mesh ref={bust} position-y={BELOW + TALL / 2} material={parts.bust}><planeGeometry args={[TALL, TALL]} /></mesh>
        <group ref={leaning} visible={false}>
          <mesh geometry={parts.sheet} material={parts.body} />
          <mesh geometry={parts.sheet} material={parts.shadow} position={[0.05, -0.12, 0]} renderOrder={3} />
          <mesh geometry={parts.sheet} material={parts.arm} renderOrder={4} />
        </group>
      </group>
    </group>
  );
}

/** Where the drawing was seen from, in the space of the model: distance, focal length, then the middle of the picture. */
export type Lens = readonly [distance: number, focal: number, x: number, y: number];
/** The drawing fills 93.5 % of its square, the model 0.898 of its own unit. */
const MODEL_SCALE = (TALL * 0.935) / 0.898;
const MODEL_FOOT = -0.457;

const GRID = 210;
/** 1 for the points the drawing shows, 0 for those behind something else. */
function seenThrough([distance, focal, cx, cy]: Lens, geometry: BufferGeometry): Float32BufferAttribute {
  const { position } = geometry.attributes;
  const index = geometry.index!;
  const nearest = new Float32Array(GRID * GRID).fill(Infinity);
  const cell = (x: number, y: number, z: number) => {
    const w = distance - z;
    const place = (k: number) => MathUtils.clamp(Math.floor((0.5 + (focal * k) / w) * GRID), 0, GRID - 1);
    return place(y - cy) * GRID + place(x - cx);
  };
  const mix = [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
  // Hundreds of thousands of points at the click: plain numbers, or the page freezes.
  const points = Float32Array.from({ length: position.count * 3 }, (_, i) => position.getComponent((i / 3) | 0, i % 3));
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [index.getX(i) * 3, index.getX(i + 1) * 3, index.getX(i + 2) * 3];
    for (const [p, q, r] of mix) {
      const z = points[a + 2] * p + points[b + 2] * q + points[c + 2] * r;
      const at = cell(points[a] * p + points[b] * q + points[c] * r, points[a + 1] * p + points[b + 1] * q + points[c + 1] * r, z);
      nearest[at] = Math.min(nearest[at], distance - z);
    }
  }
  const seen = Array.from({ length: position.count }, (_, i) => {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    return distance - z < nearest[cell(x, y, z)] + 0.05 ? 1 : 0;
  });
  return new Float32BufferAttribute(seen, 1);
}

/** The drawing itself laid back on the volume, wherever it showed it; elsewhere the model has its own colours. */
function modelMaterial(map: Texture | null, drawing: Texture, lens: Lens) {
  const material = new MeshToonMaterial({ map });
  const own = { uTone: { value: 1 }, uDrawing: { value: drawing }, uLens: { value: lens } };
  material.userData = own;
  material.onBeforeCompile = (shader) => {
    withStage(shader);
    Object.assign(shader.uniforms, own);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float seen; uniform vec4 uLens; varying vec3 vRest; varying vec2 vSeen;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position; vSeen = vec2(seen, dot(normal, normalize(vec3(uLens.zw, uLens.x) - position)));");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTone; uniform sampler2D uDrawing; uniform vec4 uLens; varying vec3 vRest; varying vec2 vSeen;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec4 drawn = texture2D(uDrawing, 0.5 + uLens.y * (vRest.xy - uLens.zw) / (uLens.x - vRest.z));
        diffuseColor.rgb = mix(diffuseColor.rgb, drawn.rgb, smoothstep(0.35, 0.7, vSeen.x) * smoothstep(0.0, 0.16, vSeen.y) * smoothstep(0.6, 0.95, drawn.a));`)
      .replace("#include <opaque_fragment>", `
        vec3 n = normalize(vNormal);
        vec3 at = cameraPosition - vViewPosition * mat3(viewMatrix);
        float lit = smoothstep(0.02, 0.08, dot(n, normalize((viewMatrix * vec4(-0.35, 0.45, 0.8, 0.0)).xyz)));
        vec3 painted = diffuseColor.rgb * uTone;
        outgoingLight = painted * mix(vec3(0.34, 0.38, 0.6), vec3(1.06, 0.98, 0.86), lit) * (1.0 - 0.75 * smoothstep(0.12, 0.1, at.y));
        float rim = smoothstep(0.62, 0.68, 1.0 - max(dot(n, normalize(vViewPosition)), 0.0)) * smoothstep(0.1, 0.25, dot(n, normalize((viewMatrix * vec4(0.15, 0.8, -0.8, 0.0)).xyz)));
        outgoingLight += vec3(0.08, 0.18, 0.42) * rim * (0.6 + 1.6 * uFlash) + painted * vec3(0.2, 0.3, 0.55) * uFlash;
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "model";
  return material;
}

/** Drawn before the model and leaving no depth, so that only its silhouette shows: never through a fold. */
function contourMaterial(): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color: INK, side: BackSide, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += normal * 0.0065;");
  };
  material.customProgramCacheKey = () => "contour";
  return material;
}

const step = MathUtils.smoothstep;

/** The model comes in one piece: three bones are enough to breathe, lean and look at someone. */
function rig(source: Mesh, drawing: Texture, lens: Lens) {
  const geometry = source.geometry.clone();
  const { position } = geometry.attributes;
  const index: number[] = [], weight: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) - lens[3];
    const inHead = step(y, 0.1, 0.19);
    const inSpine = step(y, -0.41, -0.15) * (1 - inHead);
    index.push(0, 1, 2, 0);
    weight.push(1 - inHead - inSpine, inSpine, inHead, 0);
  }
  geometry.setAttribute("skinIndex", new Uint16BufferAttribute(index, 4));
  geometry.setAttribute("skinWeight", new Float32BufferAttribute(weight, 4));
  geometry.setAttribute("seen", seenThrough(lens, geometry));
  const [hips, spine, head] = [new Bone(), new Bone(), new Bone()];
  hips.position.y = -0.4;
  spine.position.y = 0.15;
  head.position.set(-0.03, 0.42, 0);
  hips.add(spine);
  spine.add(head);
  const map = (source.material as MeshStandardMaterial).map;
  // Smaller copies of the picture would mix pieces that only touch in the file.
  if (map) { map.minFilter = LinearFilter; map.generateMipmaps = false; map.needsUpdate = true; }
  const material = modelMaterial(map, drawing, lens);
  const mesh = new SkinnedMesh(geometry, material);
  mesh.add(hips);
  mesh.bind(new Skeleton([hips, spine, head]));
  const contour = new SkinnedMesh(geometry, contourMaterial());
  contour.bind(mesh.skeleton, mesh.bindMatrix);
  contour.frustumCulled = mesh.frustumCulled = false;
  contour.renderOrder = 1;
  mesh.renderOrder = 2;
  mesh.add(contour);
  return { mesh, material, spine, head };
}

/** The same captain as a real volume. `gaze`: which way the table is looking, in radians from straight ahead. */
export function ModelCaptain({ look, model, lens, isActing, isAside, order, position, scale, facing, gaze }: Props & { model: string; lens: Lens; facing: number; gaze: number }) {
  const { scene } = useGLTF(model);
  const drawing = use(captainTexture(look));
  const { mesh, material, spine, head } = useMemo(() => {
    let found: Mesh | undefined;
    scene.traverse((node) => { if (node instanceof Mesh) found = node; });
    if (!found) throw new Error(`No mesh in ${model}`);
    return rig(found, drawing, lens);
  }, [scene, model, drawing, lens]);
  const root = useRef<Group>(null);
  useFrame(({ camera, clock }, delta) => {
    if (root.current) root.current.rotation.set(towards(camera, root.current.position).tilt, facing, 0, "YXZ");
    const t = clock.elapsedTime + order;
    const tone = material.userData.uTone;
    tone.value = MathUtils.damp(tone.value, isAside ? 0.56 : 1, 6, delta);
    spine.rotation.x = MathUtils.damp(spine.rotation.x, (isActing ? 0.36 : 0.03) + Math.sin(t * 1.3) * 0.012, 5, delta);
    mesh.position.z = MathUtils.damp(mesh.position.z, isActing ? 0.14 : 0, 5, delta);
    head.rotation.x = MathUtils.damp(head.rotation.x, isActing ? -0.5 : -0.08, 5, delta);
    // Every portrait is turned to the left: the other cheek was never drawn, so it stays out of sight.
    head.rotation.y = MathUtils.damp(head.rotation.y, MathUtils.clamp(gaze - facing, -0.32, 0.1) + Math.sin(t * 0.4) * 0.05, 3.5, delta);
  });
  return (
    <group ref={root} position={position} scale={scale}>
      <primitive object={mesh} scale={MODEL_SCALE} position-y={BELOW - MODEL_FOOT * MODEL_SCALE} />
    </group>
  );
}
