import { useThree, type ThreeElements } from "@react-three/fiber";
import { use, useMemo, useRef, useState } from "react";
import { AdditiveBlending, Euler, MathUtils, Quaternion, Shape, ShapeGeometry, Vector3, type Group, type Mesh, type MeshBasicMaterial, type Texture } from "three";
import { stacksOf } from "@/ui/ChipPile";
import { ROLL_MS } from "@/ui/Die";
import { Cel } from "./Cel";
import { Ink } from "./Ink";
import { CARD, CHIP, DECK, DIE, flightAt, LEDGE_HIGH, STACKS, type Point } from "./layout";
import { chipGeometry, clothGeometry, deckGeometry, dieGeometry, ringGeometry, strapsGeometry, strokeGeometry } from "./shapes";
import { brassTexture, clothTexture, railTexture, woodTexture } from "./surfaces";
import { burstTexture, cardTexture, CHIP_SHEET, chipTexture, dieTexture, INK, type ChipKind } from "./textures";
import { useDisposal } from "./useDisposal";
import { useMotion } from "./useMotion";

export type Place = Pick<ThreeElements["group"], "position" | "rotation" | "scale">;

export const BRASS = "#a67c36";
/** Outer lip, rounded top, inner edge, then down to the cloth. */
const RAIL = [[0.34, -0.22], [0.42, -0.13], [0.44, -0.01], [0.41, 0.09], [0.33, 0.16], [0.22, 0.185], [0.11, 0.165], [0.03, 0.105], [-0.01, 0.03], [-0.02, 0]] as const;
/** Just over the wood. */
const STRAP = [[0.355, -0.23], [0.437, -0.135], [0.458, -0.008], [0.426, 0.1], [0.342, 0.176], [0.222, 0.203], [0.1, 0.182], [0.014, 0.116], [-0.024, 0.03]] as const;
/** In half turns from the right end of the table, going towards the player. None in the middle: the hand is written there. */
const STRAPS = [0.18, 0.82, 1.06, 1.5, 1.94];
const SKIRT = [[0.02, -0.85], [0.16, -0.5], [0.24, -0.2], [0.36, -0.2]] as const;
/** From the rail to the cloth, and the dark line where it stops. */
const ledgeOf = (wide: number) => [[0, 0.06], [-0.05, LEDGE_HIGH + 0.008], [-wide / 2, LEDGE_HIGH], [-wide, LEDGE_HIGH], [-wide - 0.014, 0]] as const;
const seamOf = (wide: number) => [[-wide, 0.005], [-wide - 0.045, 0.005]] as const;
/** On both sides, the cloth comes closer to the rail. */
const SIDES = 0.3;

export function TableTop({ a, b, near, ledge }: { a: number; b: number; near: number; ledge: number }) {
  const cloth = use(clothTexture(b > a ? "long" : "wide"));
  const wood = use(railTexture("#331d16"));
  const plank = use(woodTexture("#3a2219"));
  const dark = use(woodTexture("#2c1a18"));
  const brass = use(brassTexture());
  const [flat, rail, skirt, shelf, seam, straps] = useMemo(() => {
    const ring = (profile: Parameters<typeof ringGeometry>[2], repeat: number, sides = 1) => ringGeometry(a, b, profile, repeat, 160, undefined, near, sides);
    return [clothGeometry(a, b, near), ring(RAIL, 6), ring(SKIRT, 6), ring(ledgeOf(ledge), 5, SIDES), ring(seamOf(ledge), 1, SIDES), strapsGeometry(a, b, STRAP, STRAPS, 0.34, near)];
  }, [a, b, near, ledge]);
  useDisposal(flat);
  useDisposal(rail);
  useDisposal(skirt);
  useDisposal(shelf);
  useDisposal(seam);
  useDisposal(straps);
  return (
    <group>
      <mesh geometry={flat} receiveShadow><Cel isFlat map={cloth} /></mesh>
      <mesh geometry={rail} castShadow receiveShadow>
        <Cel isGlossy map={wood} side={2} />
        <Ink width={0.026} />
      </mesh>
      <mesh geometry={shelf} receiveShadow><Cel map={plank} side={2} /></mesh>
      <mesh geometry={seam}><meshBasicMaterial color="#04070d" side={2} transparent opacity={0.8} depthWrite={false} /></mesh>
      <mesh geometry={skirt}><Cel map={dark} side={2} /></mesh>
      <mesh geometry={straps} castShadow receiveShadow><Cel isMetal map={brass} side={2} /><Ink width={0.016} /></mesh>
    </group>
  );
}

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

type CardProps = Place & { value: number | null; isTurned?: boolean; /** What makes it stand out: it settled a tie, or the table sees it. */ isLit?: boolean; /** Read before anything else, whatever the light. */ isHeld?: boolean; /** The next row lies over its lower half. */ isStacked?: boolean; /** Seconds before it turns over, once its value is known. */ delay?: number };

/** Its front looks along +z. A hidden card is given no value at all. */
export function Card({ value, isTurned = false, isLit = false, isHeld = false, isStacked = false, delay = 0, ...place }: CardProps) {
  const back = use(cardTexture(null));
  const front = use(value === null ? cardTexture(null) : cardTexture(value, isTurned, isStacked));
  const flip = useRef<Group>(null);
  const goal = value === null ? Math.PI : 0;
  const turned = useRef({ goal, wait: 0, angle: goal });
  // Given once: a prop that followed the goal would show the front at once, before its turn to be shown.
  const [start] = useState(goal);
  useMotion((_, delta) => {
    const state = turned.current;
    if (state.goal !== goal) { state.goal = goal; state.wait = delay; }
    if (!flip.current || (state.wait -= delta) > 0) return;
    state.angle = MathUtils.damp(state.angle, goal, 9, delta);
    flip.current.rotation.y = state.angle;
    flip.current.position.z = Math.sin(state.angle) * 0.3;
  });
  return (
    <group {...place}>
      <group ref={flip} rotation-y={start}>
        <mesh geometry={CARD_SHAPE} position-z={CARD.thick / 2} castShadow receiveShadow>{isHeld ? <meshBasicMaterial map={front} /> : <Cel isFlat map={front} />}</mesh>
        <mesh geometry={CARD_SHAPE} position-z={-CARD.thick / 2} rotation-y={Math.PI} castShadow receiveShadow><Cel isFlat map={back} /></mesh>
        <mesh geometry={CARD_SHAPE} scale={isLit ? [1.12, 1.08, 1] : [1.06, 1.04, 1]}><meshBasicMaterial color={isLit ? "#37d6c6" : INK} side={2} /></mesh>
      </group>
    </group>
  );
}

const CHIP_SHAPE = chipGeometry(CHIP.radius, CHIP.thick, CHIP_SHEET);

export function Chip({ kind = "red", ...place }: Place & { kind?: ChipKind }) {
  const map = use(chipTexture(kind));
  return <mesh {...place} geometry={CHIP_SHAPE} castShadow receiveShadow><Cel isFlat map={map} /><Ink width={0.012} /></mesh>;
}

/** Sorted like a croupier would, as on the painted table. Real stacks are never straight. */
export function ChipPile({ amount }: { amount: number }) {
  return stacksOf(amount).reverse().flatMap(({ kind, count }, s) => Array.from({ length: count }, (_, i) => (
    <Chip key={`${s} ${kind} ${i}`} kind={kind} position={[STACKS[s][0] + Math.sin(i * 7 + s) * 0.012, CHIP.thick * (i + 0.5), STACKS[s][1] + Math.cos(i * 5 + s) * 0.012]} rotation={[0, i * 1.7 + s, 0]} />
  )));
}

type Throw = {
  from: Point; to: Point;
  /** Where it touches the cloth halfway. */
  via?: Point;
  /** Where the flight starts, between the eye (0) and `from` (1). */
  near?: number;
  /** Seconds. */
  delay: number; duration: number;
  scale?: number; onLanded?: () => void;
};

/** What a thrown chip leaves in the air, as an inker draws speed: how far from its middle, how thick, and how much of the way it covers. */
const TRAILS = [{ aside: 0.11, thick: 0.022, share: 0.42 }, { aside: -0.1, thick: 0.014, share: 0.3 }] as const;
const FLIGHT_STEPS = 32;

/** A chip that changes hands: it skims over the cloth, spins, lands, and is gone. */
export function ThrownChip({ from, via, to, near = 1, delay, duration, scale = 1, onLanded }: Throw) {
  const root = useRef<Group>(null);
  const trails = useRef<Group>(null);
  const time = useRef(-delay);
  const camera = useThree((state) => state.camera);
  const [placeAt, strokes] = useMemo(() => {
    const stops: Point[] = [new Vector3(...from).lerp(camera.position, 1 - near).toArray(), ...(via ? [via] : []), to];
    const legs = stops.length - 1;
    const place = (at: Vector3, t: number) => {
      const leg = Math.min(legs - 1, Math.floor(t * legs));
      return at.set(...flightAt(stops[leg], stops[leg + 1], t * legs - leg));
    };
    const path = Array.from({ length: FLIGHT_STEPS + 1 }, (_, i) => place(new Vector3(), i / FLIGHT_STEPS));
    return [place, TRAILS.map(({ aside, thick }) => strokeGeometry(path, camera.position, aside * scale, thick * scale))] as const;
  }, [from, via, to, near, scale, camera]);
  useDisposal(strokes[0]);
  useDisposal(strokes[1]);
  useMotion((_, delta) => {
    if (!root.current || !trails.current || time.current >= duration) return;
    time.current += delta;
    const t = MathUtils.clamp(time.current / duration, 0, 1);
    root.current.visible = trails.current.visible = t > 0 && t < 1;
    placeAt(root.current.position, t);
    root.current.rotation.set(Math.sin(t * Math.PI) * 0.35, t * 9, 0);
    const last = Math.floor(t * FLIGHT_STEPS);
    strokes.forEach((stroke, i) => {
      const first = Math.max(0, last - Math.round(TRAILS[i].share * FLIGHT_STEPS));
      stroke.setDrawRange(first * 6, (last - first) * 6);
    });
    if (t === 1) onLanded?.();
  });
  return (
    <>
      <group ref={root} visible={false} scale={scale}><Chip /></group>
      <group ref={trails} visible={false}>{strokes.map((stroke, i) => <mesh key={i} geometry={stroke}><meshBasicMaterial color="#f4ecd9" side={2} transparent opacity={0.7} depthWrite={false} /></mesh>)}</group>
    </>
  );
}

const ROLL = ROLL_MS / 1000;
const DIE_SHAPE = dieGeometry(DIE.size, 0.017);
const TUMBLE = new Vector3(0.3, 0.25, -1).normalize();
/** It comes to rest on its point: the face that looks at the player is the only one with a number. */
const REST = new Quaternion().setFromEuler(new Euler(-DIE.lean, 0, 0));
const STANDS = { up: DIE.size * Math.cos(DIE.lean), near: -DIE.size * Math.sin(DIE.lean) };

/** Rolls in from the left and stops with the drawn number in front: the game decides, not the physics. Each throw is a new die. */
export function Die({ value, isThrown }: { value: number; isThrown: boolean }) {
  const root = useRef<Group>(null);
  const shade = useRef<Mesh>(null);
  const time = useRef(isThrown ? 0 : ROLL);
  const [hasLanded, setHasLanded] = useState(false);
  const [number, blank] = [use(dieTexture(value)), use(dieTexture(null))];
  const spin = useMemo(() => new Quaternion(), []);
  useMotion((_, delta) => {
    if (!root.current || !shade.current) return;
    time.current = Math.min(ROLL, time.current + delta);
    const t = time.current / ROLL;
    const left = (1 - t) ** 2;
    const bounce = Math.abs(Math.cos(t * Math.PI * 3.5)) * (1 - t) ** 1.6;
    spin.setFromAxisAngle(TUMBLE, left * 11);
    root.current.quaternion.copy(spin).multiply(REST);
    root.current.position.set(-left * 2.6, STANDS.up + bounce * 0.9, STANDS.near + left * 0.5);
    shade.current.position.set(0.1 - left * 2.6, 0.012, left * 0.5 - 0.02);
    shade.current.scale.set(1, 0.5, 1).multiplyScalar(1 - bounce * 0.35);
    if (t === 1 && isThrown && !hasLanded) setHasLanded(true);
  });
  return (
    <>
      <group ref={root}>
        {/* Read before anything else, whatever the light. */}
        <mesh geometry={DIE_SHAPE.front}><meshBasicMaterial map={number} /></mesh>
        <mesh geometry={DIE_SHAPE.others}><Cel isIvory map={blank} /></mesh>
        <mesh geometry={DIE_SHAPE.edges}><Cel isMetal color={BRASS} /><Ink width={0.014} /></mesh>
      </group>
      {/* Its own shadow would be that of its waist: a slab, away from the point it stands on. */}
      <mesh ref={shade} rotation-x={-Math.PI / 2}><circleGeometry args={[0.42, 40]} /><meshBasicMaterial color="#020814" transparent opacity={0.62} depthWrite={false} /></mesh>
      {hasLanded && <Burst position={[0, 0.06, 0]} size={1.7} />}
    </>
  );
}

const BURST = 0.38;
/** Lines of ink that fly off where something lands, then nothing. */
export function Burst({ position, size, color = "#ffffff" }: { position: [number, number, number]; size: number; color?: string }) {
  const map = use(burstTexture());
  const mesh = useRef<Mesh>(null);
  const time = useRef(0);
  useMotion((_, delta) => {
    if (!mesh.current || time.current > BURST) return;
    time.current += delta;
    const t = Math.min(1, time.current / BURST);
    mesh.current.scale.setScalar(size * (0.35 + 0.65 * (1 - (1 - t) ** 3)));
    (mesh.current.material as MeshBasicMaterial).opacity = 1 - t * t;
    mesh.current.visible = t < 1;
  });
  return <mesh ref={mesh} position={position} rotation-x={-Math.PI / 2} scale={0}><planeGeometry /><meshBasicMaterial map={map} color={color} transparent depthWrite={false} blending={AdditiveBlending} /></mesh>;
}

export function Deck({ count, ...place }: Place & { count: number }) {
  const back = use(cardTexture(null));
  const sheets = Math.ceil((count / DECK.cards) * DECK.sheets);
  return <group {...place}>{sheets > 0 && <Sheets count={sheets} back={back} />}</group>;
}

function Sheets({ count, back }: { count: number; back: Texture }) {
  const pile = useMemo(() => deckGeometry(count, [CARD.width, DECK.step, CARD.height]), [count]);
  useDisposal(pile);
  return (
    <>
      <mesh geometry={pile} castShadow><Cel isFlat color="#ecd9a8" /><Ink width={0.005} /></mesh>
      <mesh geometry={CARD_SHAPE} position-y={count * DECK.step + 0.003} rotation-x={-Math.PI / 2} receiveShadow><Cel isFlat map={back} /></mesh>
    </>
  );
}
