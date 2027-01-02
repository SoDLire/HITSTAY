import { useThree } from "@react-three/fiber";
import { Suspense, use, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AdditiveBlending, MathUtils, Vector3, type Group, type Sprite, type SpriteMaterial } from "three";
import { CARD_COUNTS } from "@/hitstay/deck";
import { ALL_IN, BET, PAYMENT, useLanded } from "@/ui/motion";
import { VALUES } from "@/ui/dieShape";
import { SIGNATURES } from "@/ui/signatures";
import { AllInInk } from "./AllInInk";
import { DrawnCaptain } from "./Captains";
import { Halo, ORDER } from "./Halo";
import { behind, EYES, isTurnedOver, layHand, seatsOf, shapeOf, type Laid, type Point } from "./layout";
import type { Shown, ShownCard, ShownFlight } from "./link";
import { Burst, Card, ChipPile, Deck, Die, TableTop, ThrownChip } from "./Props";
import { Signature, SignaturesReady } from "./Signature";
import { STAGE } from "./stage";
import { clothTexture, splashTexture } from "./surfaces";
import { burstTexture, captainTexture, cardTexture, chipTexture, dieTexture } from "./textures";
import { useMotion } from "./useMotion";

/** Asked for at once: a picture first drawn when a card turns or a chip lands would blank the whole scene. */
const SOON = [cardTexture(null), ...[false, true].flatMap((isStacked) => [...Object.keys(CARD_COUNTS).map((value) => cardTexture(Number(value), false, isStacked)), cardTexture(1, true, isStacked)]), ...[null, ...VALUES].map(dieTexture)];
const chips = () => (["red", "teal", "brass"] as const).map(chipTexture);

/** From one captain to the next when hands turn over (effects.css has the same). */
const TURN_S = 0.15;
const DEAL = { step: 0.07, duration: 0.5 };

/** Comes from the deck, face down, then follows its place when the hand grows. */
function DealtCard({ card, laid, deck, turn, tilt, isStacked, delay }: { card: ShownCard; laid: Laid; deck: Point; turn: number; tilt: number; isStacked: boolean; delay: number }) {
  const root = useRef<Group>(null);
  const paper = useRef<Group>(null);
  const time = useRef(card.order === null ? DEAL.duration : -card.order * DEAL.step);
  const [from, to, at] = useMemo(() => [new Vector3(...deck).setY(0.3), new Vector3(), new Vector3()], [deck]);
  const [isDealt, setIsDealt] = useState(card.order === null);
  useLayoutEffect(() => {
    to.set(...laid.at);
    if (time.current < DEAL.duration) at.copy(from); else if (at.lengthSq() === 0) at.copy(to);
  }, [laid, from, to, at]);
  useMotion((_, delta) => {
    if (!root.current || !paper.current) return;
    time.current = Math.min(DEAL.duration, time.current + delta);
    const t = MathUtils.clamp(time.current / DEAL.duration, 0, 1);
    const isFlying = t < 1;
    if (isFlying) at.lerpVectors(from, to, MathUtils.smoothstep(t, 0, 1));
    else at.set(MathUtils.damp(at.x, to.x, 10, delta), MathUtils.damp(at.y, to.y, 10, delta), MathUtils.damp(at.z, to.z, 10, delta));
    root.current.visible = time.current > 0;
    root.current.position.copy(at);
    root.current.position.y += Math.sin(t * Math.PI) * 0.5;
    root.current.rotation.y = turn + (1 - t) * 3.4;
    root.current.scale.setScalar(MathUtils.damp(root.current.scale.x, laid.scale, 10, delta));
    paper.current.rotation.x = tilt * t - Math.PI / 2;
    if (!isFlying && !isDealt) setIsDealt(true);
  });
  return (
    <group ref={root} visible={card.order === null} position={card.order === null ? laid.at : deck} rotation-y={turn} scale={laid.scale}>
      <group ref={paper} rotation-x={tilt - Math.PI / 2}><Card value={isDealt ? card.value : null} isTurned={isDealt && card.isTurned} isLit={card.isExtra} isStacked={isStacked} delay={delay} /></group>
    </group>
  );
}

/** The lamp leans over whoever the table is waiting for. */
function Aura({ position, isOn }: { position: Point; isOn: boolean }) {
  const sprite = useRef<Sprite>(null);
  useMotion((time, delta) => {
    if (!sprite.current) return;
    const material = sprite.current.material as SpriteMaterial;
    material.opacity = MathUtils.damp(material.opacity, isOn ? 0.62 + Math.sin(time * 3.4) * 0.1 : 0, 5, delta);
    sprite.current.visible = material.opacity > 0.01;
  });
  return <Halo ref={sprite} position={position} scale={4} visible={false} color="#ffb765" opacity={0} isBehind />;
}

/** Whoever takes the pot stands in lines of gold ink that turn slowly. */
function Glory({ at, size, isOn }: { at: Point; size: number; isOn: boolean }) {
  const map = use(burstTexture());
  const root = useRef<Group>(null);
  const lines = useRef<Sprite>(null);
  const shown = useRef(0);
  useMotion((time, delta) => {
    if (!root.current || !lines.current) return;
    shown.current = MathUtils.damp(shown.current, isOn ? 1 : 0, isOn ? 7 : 12, delta);
    root.current.visible = shown.current > 0.01;
    root.current.scale.setScalar(size * (0.4 + 0.6 * shown.current));
    root.current.children.forEach((child) => { ((child as Sprite).material as SpriteMaterial).opacity = shown.current * 0.9; });
    lines.current.material.rotation = time * 0.12;
  });
  return (
    <group ref={root} position={at} visible={false}>
      <Halo scale={3.4} color="#ffc766" opacity={0} isBehind />
      <sprite ref={lines} renderOrder={ORDER.halo} scale={3}><spriteMaterial map={map} color="#ffcf73" opacity={0} transparent={false} depthWrite={false} blending={AdditiveBlending} /></sprite>
    </group>
  );
}

/** The room goes quiet around the winner. */
function Hush({ isOn }: { isOn: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  useMotion((_, delta) => {
    const before = STAGE.uHush.value;
    STAGE.uHush.value = MathUtils.damp(before, isOn ? 1 : 0, 4, delta);
    // The sea has read it already. With the effects off, no other picture would come.
    if (STAGE.uHush.value !== before) invalidate();
  });
  return null;
}

function Pot({ amount, isAnte, still, landing, isAllIn, isGone }: { amount: number; isAnte: boolean; still: boolean; landing: number; /** The last chips of a captain are among those that land. */ isAllIn: boolean; isGone: boolean }) {
  const initial = isAnte ? 0 : amount;
  const [first] = useState(initial);
  const landed = useLanded(amount, still, initial, landing);
  const root = useRef<Group>(null);
  useMotion((_, delta) => {
    if (!root.current) return;
    const size = MathUtils.damp(root.current.scale.x, isGone ? 0 : 1, 9, delta);
    root.current.scale.setScalar(size);
    root.current.visible = size > 0.02;
  });
  return (
    <>
      <group ref={root}><ChipPile amount={landed} /></group>
      {landed !== first && !isGone && <Burst key={landed} position={[0.15, 0.05, 0]} size={isAllIn ? 2.6 : 1.5} color={isAllIn ? GOLD : undefined} />}
    </>
  );
}

const GOLD = "#ffc14d";

/** True `delay` milliseconds after it is known; null: not this time. */
function useAfter(delay: number | null, still: boolean): boolean {
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    setIsOver(delay === 0);
    if (delay === null) return;
    const timer = setTimeout(() => setIsOver(true), still ? 0 : delay);
    return () => clearTimeout(timer);
  }, [delay, still]);
  return isOver;
}

/** How lit a captain is while someone else acts, and once their hand has lost. */
const TONE = { won: 1.12, aside: 0.62, lost: 0.5, out: 0.42 };

/** The table as everyone sees it. `isRehearsal`: nothing is played yet, but all of it gets ready together. */
export function Game({ view, isRehearsal }: { view: Shown; isRehearsal: boolean }) {
  const { seats: captains, frame, deal, flights, still, isSettled } = view;
  captains.forEach(({ look }) => captainTexture(look));
  // Both cloths: a phone that turns on its side goes from one to the other.
  [...SOON, burstTexture(), splashTexture(), ...chips(), clothTexture("wide"), clothTexture("long")].forEach((picture) => use(picture));
  // With the effects off, a picture is only drawn when it is asked for: whose turn it is changes no object by itself.
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => invalidate());
  const shape = useMemo(() => shapeOf(frame), [frame]);
  const seats = useMemo(() => seatsOf(shape, captains.length), [shape, captains.length]);
  const isPaidOut = useAfter(isSettled ? view.payTime : null, still);
  const isSomeoneActing = captains.some(({ isActing }) => isActing);
  const toneOf = ({ isOut, isActing, isWinner }: Shown["seats"][number]) => {
    if (isOut) return TONE.out;
    if (isPaidOut) return isWinner ? TONE.won : TONE.lost;
    if (isSettled) return 1;
    return isSomeoneActing && !isActing ? TONE.aside : 1;
  };

  const handOf = (i: number) => layHand(shape, seats[i], captains[i].cards.map(({ value }) => value === null));

  function throwOf({ id, amount, isPayment, isAllIn, turn }: ShownFlight): ReactNode {
    const i = captains.findIndex((captain) => captain.id === id);
    if (i < 0) return null;
    const pace = isPayment ? PAYMENT : isAllIn ? ALL_IN.chips : BET;
    // A bet leaves the cloth where it is written. Their last chips leave the reserve, touch the cloth there, and go on to the pot.
    const { front } = handOf(i);
    const stake = isAllIn ? front : undefined;
    const seat = isPayment || isAllIn ? seats[i].plate : front;
    return Array.from({ length: Math.min(pace.most, Math.max(1, Math.ceil(amount / 3))) }, (_, n) => {
      const pot: Point = [shape.pot[0] + Math.sin(n * 5) * 0.16, 0.1, shape.pot[2] + Math.cos(n * 7) * 0.12];
      return <ThrownChip key={`${turn} ${id} ${isPayment} ${n}`} from={isPayment ? pot : seat} via={stake} to={isPayment ? seat : pot} scale={shape.small} delay={((isPayment ? view.payTime : 0) + pace.first + n * pace.step) / 1000} duration={pace.duration / 1000} />;
    });
  }

  return (
    <>
      <Hush isOn={isPaidOut} />
      <Suspense fallback={null}><SignaturesReady powers={captains.flatMap(({ power }) => power ?? [])} /></Suspense>
      <TableTop a={shape.a} b={shape.b} near={shape.near} ledge={shape.ledge} />
      {captains.map((captain, i) => {
        const seat = seats[i];
        const { cards } = handOf(i);
        const glory = behind(shape, [seat.chair[0], EYES.y * shape.captain.scale, seat.chair[2]]);
        const drawn = <DrawnCaptain look={captain.look} isTurnedOver={isTurnedOver(i, captains.length)} order={i} position={seat.chair} scale={shape.captain.scale} spell={captain.power && (captain.powerAt !== null || captain.isLasting) ? { colour: SIGNATURES[captain.power].colour, turn: captain.powerAt, isLasting: captain.isLasting, isSecret: captain.isSecret } : null} isForward={captain.isActing || (isPaidOut && captain.isWinner)} isOut={captain.isOut} tone={toneOf(captain)} />;
        return (
          <group key={captain.id}>
            {/* Someone may join with a look nobody has seen yet: the table does not wait for it. */}
            {isRehearsal ? drawn : <Suspense fallback={null}>{drawn}</Suspense>}
            <Aura position={[seat.chair[0], 0.9, seat.chair[2] - 1.2]} isOn={captain.isActive} />
            {(isRehearsal || captain.allInAt !== null) && <AllInInk key={captain.allInAt} at={glory.at} size={glory.size * shape.captain.scale} />}
            {captain.power && captain.powerAt !== null && <Suspense fallback={null}><Signature key={captain.powerAt} power={captain.power} at={glory.at} size={glory.size * shape.captain.scale} /></Suspense>}
            <Glory at={glory.at} size={glory.size * shape.captain.scale} isOn={isRehearsal || (isPaidOut && captain.isWinner)} />
            {captain.cards.map((card, n) => <DealtCard key={`${deal} ${card.key}`} card={card} laid={cards[n]} deck={shape.deck} turn={seat.turn} tilt={shape.cards.tilt} isStacked={shape.cards.isStacked} delay={view.isOpen ? view.hold / 1000 + i * TURN_S : 0} />)}
          </group>
        );
      })}
      <Deck count={view.deckCount} position={shape.deck} rotation={[0, 0.18, 0]} scale={shape.small} />
      <group position={shape.die} scale={shape.small}><Die key={deal} value={view.limit} isThrown={view.isAnte && !view.isLate} /></group>
      <group position={shape.pot} scale={shape.small}><Pot key={deal} amount={view.pot} isAnte={view.isAnte && !view.isLate} still={still} landing={view.landing} isAllIn={flights.some(({ isAllIn }) => isAllIn)} isGone={isPaidOut} /></group>
      {!still && flights.map(throwOf)}
    </>
  );
}
