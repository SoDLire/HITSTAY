import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { use, useMemo, useRef, useState } from "react";
import { AdditiveBlending, MathUtils, Quaternion, Shape, ShapeGeometry, Vector2, Vector3, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { VALUES } from "@/ui/dieShape";
import { Cel } from "./Cel";
import { Ink } from "./Ink";
import { dieFaces, ringGeometry } from "./shapes";
import { burstTexture, cardTexture, chipTexture, clothTexture, dieTexture, INK, plateTexture, woodTexture } from "./textures";

export type Place = Pick<ThreeElements["group"], "position" | "rotation" | "scale">;

export const BRASS = "#c9962f";
/** Outer lip, rounded top, inner edge, then down to the cloth. */
const RAIL = [[0.36, -0.2], [0.41, -0.02], [0.38, 0.1], [0.27, 0.17], [0.1, 0.17], [0.02, 0.11], [-0.02, 0]] as const;
const SKIRT = [[0.02, -0.85], [0.16, -0.5], [0.24, -0.2], [0.36, -0.2]] as const;
/** Brass thread on the inner edge of the wood. */
const THREAD = [[0.05, 0.165], [0.01, 0.15], [-0.015, 0.11], [0, 0.075]] as const;

export function TableTop({ a, b }: { a: number; b: number }) {
  const cloth = use(clothTexture());
  const wood = use(woodTexture("#7a3f22"));
  const dark = use(woodTexture("#3c2524"));
  const [rail, skirt, thread] = useMemo(() => [ringGeometry(a, b, RAIL, 5), ringGeometry(a, b, SKIRT, 5), ringGeometry(a, b, THREAD, 1)], [a, b]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} scale={[a, b, 1]} receiveShadow>
        <circleGeometry args={[1, 96]} />
        <Cel isFlat map={cloth} />
      </mesh>
      <mesh geometry={rail} castShadow receiveShadow>
        <Cel map={wood} side={2} />
        <Ink width={0.026} />
      </mesh>
      <mesh geometry={thread} receiveShadow><Cel isFlat color={BRASS} side={2} /><Ink width={0.008} /></mesh>
      <mesh geometry={skirt}><Cel map={dark} side={2} /></mesh>
      {[0.12, 0.5, 0.88, 1.18, 1.5, 1.82].map((turn) => {
        const t = turn * Math.PI + Math.PI;
        const normal = new Vector2(b * Math.cos(t), a * Math.sin(t)).normalize();
        return (
          <group key={turn} position={[a * Math.cos(t) + normal.x * 0.19, 0.09, b * Math.sin(t) + normal.y * 0.19]} rotation-y={-Math.atan2(normal.y, normal.x)}>
            <RoundedBox args={[0.47, 0.18, 0.3]} radius={0.03}><Cel color={BRASS} /><Ink width={0.018} /></RoundedBox>
            <mesh position-y={0.09} scale-y={0.5}><sphereGeometry args={[0.07, 20, 12]} /><Cel color="#e8bd5c" /><Ink width={0.012} /></mesh>
          </group>
        );
      })}
    </group>
  );
}

const CARD = { width: 0.44, height: 0.64, thick: 0.012 };

function cardGeometry(): ShapeGeometry {
  const { width: w, height: h } = CARD;
  const r = 0.045, x = w / 2, y = h / 2;
  const shape = new Shape().moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y).lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  const geometry = new ShapeGeometry(shape, 6);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return geometry;
}
const CARD_SHAPE = cardGeometry();

/** Its front looks along +z. A hidden card is given no value at all. */
export function Card({ value, isLit = false, isHeld = false, delay = 0, ...place }: Place & { value: number | null; isLit?: boolean; /** In the hand of the player: read before anything else. */ isHeld?: boolean; delay?: number }) {
  const back = use(cardTexture(null));
  const front = use(cardTexture(value));
  const flip = useRef<Group>(null);
  const turned = useRef({ wait: delay, angle: value === null ? Math.PI : 0 });
  useFrame((_, delta) => {
    const state = turned.current;
    const goal = value === null ? Math.PI : 0;
    if (!flip.current || (state.wait -= delta) > 0) return;
    state.angle = MathUtils.damp(state.angle, goal, 7, delta);
    flip.current.rotation.y = state.angle;
    flip.current.position.z = Math.sin(state.angle) * 0.3;
  });
  return (
    <group {...place}>
      <group ref={flip} rotation-y={value === null ? Math.PI : 0}>
        <mesh geometry={CARD_SHAPE} position-z={CARD.thick / 2} castShadow receiveShadow>{isHeld ? <meshBasicMaterial map={front} /> : <Cel isFlat map={front} />}</mesh>
        <mesh geometry={CARD_SHAPE} position-z={-CARD.thick / 2} rotation-y={Math.PI} castShadow receiveShadow><Cel isFlat map={back} /></mesh>
        <mesh geometry={CARD_SHAPE} scale={isLit ? [1.09, 1.06, 1] : [1.06, 1.04, 1]}><meshBasicMaterial color={isLit ? "#37b9ba" : INK} side={2} /></mesh>
      </group>
    </group>
  );
}

const CHIP = { radius: 0.15, thick: 0.05 };

export function Chip(place: Place) {
  const side = use(chipTexture("side"));
  const top = use(chipTexture("top"));
  return (
    <mesh {...place} castShadow receiveShadow>
      <cylinderGeometry args={[CHIP.radius, CHIP.radius, CHIP.thick, 32]} />
      <Cel attach="material-0" isFlat map={side} />
      <Cel attach="material-1" isFlat map={top} />
      <Cel attach="material-2" isFlat map={top} />
      <Ink width={0.012} />
    </mesh>
  );
}

/** Real stacks are never straight. */
export function ChipPile({ count, position }: { count: number; position: [number, number, number] }) {
  return Array.from({ length: count }, (_, i) => {
    const column = Math.floor(i / 6), level = i % 6;
    return <Chip key={i} position={[position[0] + column * 0.33 + Math.sin(i * 7) * 0.012, position[1] + CHIP.thick * (level + 0.5), position[2] + (column % 2) * 0.12 + Math.cos(i * 5) * 0.012]} rotation={[0, i * 1.7, 0]} />;
  });
}

const FLIGHT = 0.75;
/** A chip thrown to the pot from the hand of a captain. `near`: how far that hand is drawn between the eye (0) and the seat (1). */
export function ThrownChip({ from, near, to, onLanded }: { from: Vector3; near: number; to: Vector3; onLanded: () => void }) {
  const root = useRef<Group>(null);
  const time = useRef(-0.38);
  const start = useRef<Vector3>(null);
  useFrame(({ camera }, delta) => {
    if (!root.current || time.current >= FLIGHT) return;
    start.current ??= from.clone().lerp(camera.position, 1 - near);
    time.current += Math.min(delta, 0.05);
    const t = MathUtils.clamp(time.current / FLIGHT, 0, 1);
    root.current.visible = t > 0;
    root.current.position.lerpVectors(start.current, to, t);
    root.current.position.y += Math.sin(t * Math.PI) * 0.75;
    root.current.rotation.set(t * Math.PI * 4, t * 3, 0);
    if (time.current >= FLIGHT) onLanded();
  });
  return <group ref={root} visible={false}><Chip /></group>;
}

const DIE = 0.42;
const ROLL = 1.35;
const FACES = dieFaces(DIE);
const TUMBLE = new Vector3(0.3, 0.25, -1).normalize();
/** It comes to rest in a brass cup, leaning back: the drawn number looks at the player and no other face can be mistaken for it. */
const REST = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.98);
const CUP = [[0.02, 0.02], [0.2, 0.02], [0.31, 0.09], [0.37, 0.17], [0.4, 0.17], [0.4, 0.13], [0.33, 0.04], [0.3, 0]].map(([x, y]) => new Vector2(x, y));

/** Rolls in from the left and stops with the drawn number in front: the game decides, not the physics. */
export function Die({ value, roll, position }: { value: number; roll: number; position: [number, number, number] }) {
  const root = useRef<Group>(null);
  const time = useRef(ROLL);
  const started = useRef(roll);
  const [landed, setLanded] = useState(roll);
  const textures = use(useMemo(() => Promise.all(VALUES.map(dieTexture)), []));
  const spin = useMemo(() => new Quaternion(), []);
  useFrame((_, delta) => {
    if (!root.current) return;
    if (started.current !== roll) { started.current = roll; time.current = 0; }
    time.current = Math.min(ROLL, time.current + Math.min(delta, 0.05));
    const t = time.current / ROLL;
    const left = (1 - t) ** 2;
    const bounce = Math.abs(Math.cos(t * Math.PI * 3.5)) * (1 - t) ** 1.6;
    spin.setFromAxisAngle(TUMBLE, left * 11);
    root.current.quaternion.copy(spin).multiply(REST).multiply(FACES[VALUES.indexOf(value as (typeof VALUES)[number])].upright);
    root.current.position.set(position[0] - left * 2.6, position[1] + 0.43 + bounce * 0.9, position[2] + left * 0.5);
    if (t === 1 && landed !== roll) setLanded(roll);
  });
  return (
    <>
      <group ref={root}>
        {FACES.map(({ geometry }, i) => <mesh key={i} geometry={geometry} castShadow><Cel isFlat map={textures[i]} /></mesh>)}
        <mesh><octahedronGeometry args={[DIE * 0.99]} /><meshBasicMaterial color={INK} /><Ink width={0.022} /></mesh>
      </group>
      <mesh position={position} castShadow receiveShadow><latheGeometry args={[CUP, 40]} /><Cel color={BRASS} side={2} /><Ink width={0.014} /></mesh>
      {landed > 0 && <Burst key={landed} position={[position[0], position[1] + 0.06, position[2]]} size={1.7} />}
    </>
  );
}

const BURST = 0.38;
/** Lines of ink that fly off where something lands, then nothing. */
export function Burst({ position, size }: { position: [number, number, number]; size: number }) {
  const map = use(burstTexture());
  const mesh = useRef<Mesh>(null);
  const time = useRef(0);
  useFrame((_, delta) => {
    if (!mesh.current || time.current > BURST) return;
    time.current += delta;
    const t = Math.min(1, time.current / BURST);
    mesh.current.scale.setScalar(size * (0.35 + 0.65 * (1 - (1 - t) ** 3)));
    (mesh.current.material as MeshBasicMaterial).opacity = 1 - t * t;
    mesh.current.visible = t < 1;
  });
  return <mesh ref={mesh} position={position} rotation-x={-Math.PI / 2} scale={0}><planeGeometry /><meshBasicMaterial map={map} transparent depthWrite={false} blending={AdditiveBlending} /></mesh>;
}

export function Deck({ position }: { position: [number, number, number] }) {
  const back = use(cardTexture(null));
  return (
    <group position={position} rotation-y={0.18}>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[Math.sin(i * 9) * 0.008, 0.013 + i * 0.026, Math.cos(i * 6) * 0.008]} castShadow>
          <boxGeometry args={[CARD.width, 0.018, CARD.height]} />
          <Cel isFlat color={i % 2 ? "#d9c491" : "#f1e8cf"} />
          <Ink width={0.008} />
        </mesh>
      ))}
      <mesh geometry={CARD_SHAPE} position-y={0.24} rotation-x={-Math.PI / 2} receiveShadow><Cel isFlat map={back} /></mesh>
    </group>
  );
}

export function Plate({ name, chips, isActive, ...place }: Place & { name: string; chips: number; isActive: boolean }) {
  const texture = use(plateTexture(name, chips));
  return <mesh {...place}><planeGeometry args={[0.84, 0.224]} /><meshBasicMaterial map={texture} transparent color={isActive ? "#ffc9b8" : "#ffffff"} /></mesh>;
}
