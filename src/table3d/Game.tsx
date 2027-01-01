import { useThree } from "@react-three/fiber";
import { Suspense, use, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AdditiveBlending, MathUtils, Vector3, type Group, type Sprite, type SpriteMaterial } from "three";
import { leanOf } from "@/avatar/lean";
import { CARD_COUNTS } from "@/hitstay/deck";
import { BET, PAYMENT, useLanded, type Flight } from "@/ui/motion";
import { DrawnCaptain, drawingsOf } from "./Captains";
import { layHand, onLeaning, seatsOf, shapeOf, sideOf, type Laid, type Point } from "./layout";
import type { Shown, ShownCard } from "./link";
import { Burst, Card, ChipPile, Deck, Die, TableTop, ThrownChip } from "./Props";
import { burstTexture, cardTexture, chipTexture, haloTexture } from "./textures";
import { useMotion } from "./useMotion";

/** Asked for at once: a picture first drawn when a card turns or a chip lands would blank the whole scene. */
const SOON = [null, ...Object.keys(CARD_COUNTS).map(Number)].map(cardTexture);
const chips = () => (["red", "teal", "brass"] as const).flatMap((kind) => [chipTexture(kind, "side"), chipTexture(kind, "top")]);

/** From one captain to the next when hands turn over (effects.css has the same). */
const TURN_S = 0.15;
const DEAL = { step: 0.07, duration: 0.5 };
/** Drawings of an arm are pulled towards the eye that much: see `Captains.tsx`. */
const NEAR_HAND = 0.61;

/** Comes from the deck, face down, then follows its place when the hand grows. */
function DealtCard({ card, laid, deck, turn, tilt, delay }: { card: ShownCard; laid: Laid; deck: Point; turn: number; tilt: number; delay: number }) {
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
      <group ref={paper} rotation-x={tilt - Math.PI / 2}><Card value={isDealt ? card.value : null} isLit={card.isExtra} delay={delay} /></group>
    </group>
  );
}

/** The lamp leans over whoever the table is waiting for, then over whoever wins. */
function Aura({ position, isOn, color }: { position: Point; isOn: boolean; color: string }) {
  const map = use(haloTexture());
  const sprite = useRef<Sprite>(null);
  useMotion((time, delta) => {
    if (!sprite.current) return;
    const material = sprite.current.material as SpriteMaterial;
    material.opacity = MathUtils.damp(material.opacity, isOn ? 0.62 + Math.sin(time * 3.4) * 0.1 : 0, 5, delta);
    sprite.current.visible = material.opacity > 0.01;
  });
  return <sprite ref={sprite} position={position} scale={3.6} visible={false}><spriteMaterial map={map} color={color} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} /></sprite>;
}

function Pot({ amount, isAnte, still, isGone }: { amount: number; isAnte: boolean; still: boolean; isGone: boolean }) {
  const initial = isAnte ? 0 : amount;
  const [first] = useState(initial);
  const landed = useLanded(amount, still, initial);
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
      {landed !== first && !isGone && <Burst key={landed} position={[0.15, 0.05, 0]} size={1.5} />}
    </>
  );
}

/** True `delay` milliseconds after it is known; null: not this time. */
function useAfter(delay: number | null, still: boolean): boolean {
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    setIsOver(false);
    if (delay === null) return;
    const timer = setTimeout(() => setIsOver(true), still ? 0 : delay);
    return () => clearTimeout(timer);
  }, [delay, still]);
  return isOver;
}

/** An arm that stays over the table hides the cards behind it: it goes back once its gesture is read. */
const REACH_MS = 1_300;

/** How lit a captain is while someone else acts, and once their hand has lost. */
const TONE = { aside: 0.62, lost: 0.6, out: 0.42 };

/** The table as everyone sees it. `isRehearsal`: nothing is played yet, but all of it gets ready together. */
export function Game({ view, isRehearsal }: { view: Shown; isRehearsal: boolean }) {
  const { seats: captains, frame, deal, turn, flights, still, isSettled } = view;
  const leans = captains.map(({ look }, i) => leanOf(look, sideOf(i, captains.length)));
  captains.forEach(({ look }, i) => drawingsOf(look, leans[i]));
  [...SOON, burstTexture(), ...chips()].forEach((picture) => use(picture));
  // With the effects off, a picture is only drawn when it is asked for: whose turn it is changes no object by itself.
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => invalidate());
  const shape = useMemo(() => shapeOf(frame), [frame]);
  const seats = useMemo(() => seatsOf(shape, captains.length), [shape, captains.length]);
  const isPaidOut = useAfter(isSettled ? view.payTime : null, still);
  const [rested, setRested] = useState(turn);
  useEffect(() => {
    const timer = setTimeout(() => setRested(turn), REACH_MS);
    return () => clearTimeout(timer);
  }, [turn]);
  const isReached = still || rested === turn;
  const isSomeoneActing = captains.some(({ isActing }) => isActing);
  const toneOf = ({ isOut, isActing, isWinner }: Shown["seats"][number]) => {
    if (isOut) return TONE.out;
    if (isSettled) return isPaidOut && !isWinner ? TONE.lost : 1;
    return isSomeoneActing && !isActing ? TONE.aside : 1;
  };

  function throwOf({ id, amount, isPayment }: Flight): ReactNode {
    const i = captains.findIndex((captain) => captain.id === id);
    if (i < 0) return null;
    const pace = isPayment ? PAYMENT : BET;
    const isHeld = !isPayment && captains[i].isReaching;
    const seat = isHeld ? onLeaning(leans[i], leans[i].pose.hand, seats[i].chair, shape.captain.scale) : seats[i].plate;
    return Array.from({ length: Math.min(pace.most, Math.max(1, Math.ceil(amount / 3))) }, (_, n) => {
      const pot: Point = [shape.pot[0] + Math.sin(n * 5) * 0.16, 0.1, shape.pot[2] + Math.cos(n * 7) * 0.12];
      return <ThrownChip key={`${turn} ${id} ${isPayment} ${n}`} from={isPayment ? pot : seat} to={isPayment ? seat : pot} near={isHeld ? NEAR_HAND : 1} scale={shape.small} delay={((isPayment ? view.payTime : 0) + pace.first + n * pace.step) / 1000} duration={pace.duration / 1000} />;
    });
  }

  return (
    <>
      <TableTop a={shape.a} b={shape.b} />
      {captains.map((captain, i) => {
        const seat = seats[i];
        const { cards } = layHand(shape, seat, captain.cards.map(({ value }) => value === null));
        const drawn = <DrawnCaptain look={captain.look} lean={leans[i]} order={i} position={seat.chair} scale={shape.captain.scale} isReaching={captain.isReaching && !isReached} isForward={captain.isActing || (isPaidOut && captain.isWinner)} isOut={captain.isOut} tone={toneOf(captain)} />;
        return (
          <group key={captain.id}>
            {/* Someone may join with a look nobody has seen yet: the table does not wait for it. */}
            {isRehearsal ? drawn : <Suspense fallback={null}>{drawn}</Suspense>}
            <Aura position={[seat.chair[0], 0.75, seat.chair[2] - 0.35]} isOn={captain.isActive || (isPaidOut && captain.isWinner)} color={captain.isWinner ? "#ffd27a" : "#ffb765"} />
            {captain.cards.map((card, n) => <DealtCard key={`${deal} ${card.key}`} card={card} laid={cards[n]} deck={shape.deck} turn={seat.turn} tilt={shape.cards.tilt} delay={isSettled ? i * TURN_S : 0} />)}
          </group>
        );
      })}
      <Deck count={view.deckCount} position={shape.deck} rotation={[0, 0.18, 0]} scale={shape.small} />
      <group position={shape.die} scale={shape.small}><Die key={deal} value={view.limit} isThrown={view.isAnte && !view.isLate} /></group>
      <group position={shape.pot} scale={shape.small}><Pot key={deal} amount={view.pot} isAnte={view.isAnte && !view.isLate} still={still} isGone={isPaidOut} /></group>
      {!still && flights.map(throwOf)}
    </>
  );
}
