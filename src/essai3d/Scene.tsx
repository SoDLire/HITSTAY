import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, use, useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PerspectiveCamera, Vector3, type Group } from "three";
import { Cabin } from "@/table3d/Cabin";
import { DrawnCaptain } from "@/table3d/Captains";
import { Candle } from "@/table3d/Decor";
import { onLeaning, type Point } from "@/table3d/layout";
import { Burst, Card, Chip, ChipPile, Deck, Die, TableTop, ThrownChip, type Place } from "@/table3d/Props";
import { STAGE } from "@/table3d/stage";
import { burstTexture, cardTexture, plateTexture } from "@/table3d/textures";
import { HAND, SEATS } from "./cast";
import { ModelCaptain } from "./ModelCaptain";

type Props = { bets: number; acting: number | null; roll: number; limit: number; isOpen: boolean; isModelled: boolean };
type Stage = {
  /** Half-axes of the table, and where the captains sit around it, in half turns. */
  a: number; b: number; seats: number[];
  eye: Point; aim: Point; fov: number;
  captain: { away: number; scale: number }; cards: { in: number; scale: number }; stake: { in: number; front: number; scale: number }; plate: { out: number; front: number; scale: number };
  middle: Point; small: number; hand: Point; held: number; candle: Point | null;
};

/** Where the seats are: on the far side of the table, in playing order from left to right. */
const seatAngles = (count: number): number[] => Array.from({ length: count }, (_, i) => Math.PI + (0.09 + (0.82 * i) / (count - 1)) * Math.PI);

/** A wide table on a computer; a long one on a phone held upright, with three captains on each side. */
const WIDE: Stage = {
  a: 3.25, b: 1.95, seats: seatAngles(6), eye: [0, 3.2, 6.7], aim: [0, 0.6, -0.6], fov: 38,
  captain: { away: 0.66, scale: 1.32 }, cards: { in: 0.56, scale: 0.76 }, stake: { in: 1.14, front: 0, scale: 0.9 }, plate: { out: 0.2, front: 0, scale: 1 },
  middle: [0, 0, 0.12], small: 0.86, hand: [0, 0.5, 2.2], held: 0.92, candle: [2.25, 0, 0.95],
};
const TALL: Stage = {
  a: 1.12, b: 3.3, seats: [0.88, 1.08, 1.31, 1.69, 1.92, 2.12].map((turn) => turn * Math.PI), eye: [0, 7.5, 8.9], aim: [0, 0.3, -0.5], fov: 45,
  captain: { away: 0.4, scale: 0.74 }, cards: { in: 0.5, scale: 0.56 }, stake: { in: 0.42, front: 0.42, scale: 0.6 }, plate: { out: 0.36, front: 0.3, scale: 0.84 },
  middle: [0, 0, 0.25], small: 0.66, hand: [0, 0.45, 2.95], held: 1.12, candle: null,
};

function useStage(): Stage {
  const isTall = useThree(({ size }) => size.width < size.height);
  return isTall ? TALL : WIDE;
}

function Eye() {
  const { eye, aim, fov } = useStage();
  const camera = useThree((state) => state.camera);
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    camera.position.set(eye[0], eye[1], eye[2]);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }, [camera, eye, fov]);
  return <OrbitControls makeDefault target={aim} enablePan={false} enableDamping minDistance={4} maxDistance={12.5} minAzimuthAngle={-0.65} maxAzimuthAngle={0.65} minPolarAngle={0.55} maxPolarAngle={1.45} />;
}

/** Asked for at once: a picture first drawn when a card turns or a chip lands would blank the whole scene. */
const SOON = [...[...new Set([...HAND, ...SEATS.flatMap(({ cards }) => cards)])].map(cardTexture), burstTexture()];
const POT: Point = [1, 0, 0];

function Plate({ name, chips, isActive, ...place }: Place & { name: string; chips: number; isActive: boolean }) {
  const texture = use(plateTexture(name, chips));
  return <mesh {...place}><planeGeometry args={[0.84, 0.224]} /><meshBasicMaterial map={texture} transparent color={isActive ? "#ffc9b8" : "#ffffff"} /></mesh>;
}

function Game({ bets, acting, roll, limit, isOpen, isModelled }: Props) {
  SOON.forEach((picture) => use(picture));
  const stage = useStage();
  const { a, b, captain, middle, small, candle } = stage;
  const [landed, setLanded] = useState(0);
  const onLanded = useCallback(() => setLanded(bets), [bets]);
  const seats = useMemo(() => stage.seats.map((t) => {
    const out = new Vector3(stage.b * Math.cos(t), 0, stage.a * Math.sin(t)).normalize();
    const edge = new Vector3(stage.a * Math.cos(t), 0, stage.b * Math.sin(t));
    const at = (distance: number, up: number) => edge.clone().addScaledVector(out, distance).setY(up);
    const cards = at(-stage.cards.in, 0.012);
    // At the far end of the long table two hands face each other: neither may cover the other.
    cards.x = Math.sign(cards.x) * Math.max(Math.abs(cards.x), 0.58 * stage.cards.scale);
    return {
      cards, plate: at(stage.plate.out, 0.3).add(new Vector3(0, 0, stage.plate.front)), chair: at(stage.captain.away, 0), back: at(stage.captain.away + 0.3 * stage.captain.scale, 0), nearPlate: at(stage.plate.out - 0.16, 0.32).add(new Vector3(0, 0, stage.plate.front)),
      stake: at(-stage.stake.in, 0).add(new Vector3(0, 0, stage.stake.front)), facing: Math.atan2(-edge.x, 2.4 - edge.z),
    };
  }), [stage]);
  const pot = useMemo((): Point => [POT[0] * small + middle[0], middle[1], POT[2] * small + middle[2]], [middle, small]);
  const thrower = acting === null ? null : seats[acting];
  const throwing = acting === null || isModelled ? null : SEATS[acting].lean.pose;
  const from = useMemo((): Point | null => {
    if (acting === null) return null;
    const { x, y, z } = seats[acting].chair;
    // A volume has no hand to show and throws from the chest.
    return isModelled ? [x, y + 0.45 * captain.scale, z + 0.5 * captain.scale] : onLeaning(SEATS[acting].lean, SEATS[acting].lean.pose.hand, [x, y, z], captain.scale);
  }, [acting, isModelled, seats, captain.scale]);
  /** The arm passes over the plate of whoever sits on that side. */
  const reached = throwing && acting! + Math.sign(throwing.hand[0] - throwing.head[0]);
  return (
    <>
      <TableTop a={a} b={b} />
      {SEATS.map(({ name, look, lean, chips, cards, model, lens }, i) => {
        const { chair, back, plate, nearPlate, cards: spot, stake, facing } = seats[i];
        const isActing = acting === i;
        const isUnderArm = reached === i && Math.abs(chair.z - thrower!.chair.z) < 1;
        const target = thrower?.chair ?? new Vector3(0, 0, 4);
        const shared = { look, order: i, position: chair, scale: captain.scale, isActing, isAside: acting !== null && !isActing };
        const drawn = <DrawnCaptain look={look} lean={lean} order={i} position={[chair.x, chair.y, chair.z]} scale={captain.scale} isReaching={isActing} tone={shared.isAside ? 0.56 : 1} />;
        return (
          <group key={name}>
            {isModelled
              ? <Suspense fallback={drawn}><ModelCaptain {...shared} position={back} model={model} lens={lens} facing={facing * 0.55 + 0.12} gaze={isActing ? 0 : Math.atan2(target.x - chair.x, target.z - chair.z)} /></Suspense>
              : drawn}
            {!isUnderArm && <Plate name={name} chips={chips} isActive={isActing} position={isModelled || isActing ? nearPlate : plate} rotation={[-0.42, facing * 0.3, 0]} scale={stage.plate.scale} />}
            <group position={spot} rotation-y={facing * 0.5} scale={stage.cards.scale}>
              {cards.map((value, card) => <Card key={card} value={card === 0 || isOpen ? value : null} delay={(i * 3 + card) * 0.05} position={[(card - 1) * 0.36, 0.004 + card * 0.014, 0]} rotation={[-Math.PI / 2, 0, (1 - card) * 0.07]} />)}
            </group>
            <Chip position={[stake.x, 0.025, stake.z]} scale={stage.stake.scale} />
          </group>
        );
      })}
      <group position={middle} scale={small}>
        <Deck count={35} position={[-1, 0, 0]} />
        <Die key={roll} value={limit} isThrown={roll > 0} />
        <group position={POT}><ChipPile amount={8 + landed} /></group>
      </group>
      {from && landed < bets && <ThrownChip key={bets} from={from} near={isModelled ? 0.9 : 0.61} to={pot} delay={0.38} duration={0.75} onLanded={onLanded} />}
      {landed > 0 && <Burst key={landed} position={[pot[0], 0.05, pot[2]]} size={1.5 * small} />}
      {candle && <Candle position={candle} />}
      <group position={stage.hand} rotation-x={-0.75} scale={stage.held}>
        {HAND.map((value, i) => <Card key={i} value={value} isHeld isLit={i === 0} position={[(i - 1) * 0.47, -Math.abs(i - 1) * 0.02, i * 0.012]} rotation={[0, 0, (1 - i) * 0.06]} />)}
      </group>
    </>
  );
}

/** Shown once the graphics card has prepared every material, all at the same time: one after the other, the page would freeze. */
function Prepared({ children }: { children: ReactNode }) {
  const root = useRef<Group>(null);
  const { gl, camera, scene } = useThree();
  useLayoutEffect(() => {
    const group = root.current;
    if (!group) return;
    group.visible = false;
    const show = () => { group.visible = true; };
    gl.compileAsync(group, camera, scene).then(show, show);
  }, [gl, camera, scene]);
  return <group ref={root}>{children}</group>;
}

/** A phone looks from higher up. */
const Room = () => <Cabin sea={useStage() === TALL ? -1.1 : 1} />;

export function Scene(props: Props) {
  return (
    <Canvas shadows="percentage" flat dpr={[1, 2]} camera={{ position: WIDE.eye, fov: WIDE.fov, near: 0.1, far: 60 }}>
      <Eye />
      {/* Only asked where its shadows fall: `stage.ts` decides of every colour. */}
      <spotLight position={STAGE.uLamp.value} angle={0.74} penumbra={0} decay={0} intensity={Math.PI} castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-near={2} shadow-camera-far={12} />
      <Suspense fallback={null}>
        <Prepared>
          <Room />
          <Game {...props} />
        </Prepared>
      </Suspense>
    </Canvas>
  );
}
