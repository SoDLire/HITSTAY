import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { PublicPlayer, PublicState } from "@/hitstay/types";

const REDUCED = "(prefers-reduced-motion: reduce)";

function watchReduced(notify: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/** Effects are off for players who asked for calm, in the game or in their system. */
export function useStill(calm: boolean): boolean {
  const isReduced = useSyncExternalStore(watchReduced, () => window.matchMedia(REDUCED).matches, () => false);
  return calm || isReduced;
}

/** The same question, asked by an event or by a card: `Table` carries the answer. */
export const isStill = (element: Element): boolean => element.closest(".calm") !== null;

const centreOf = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2, width: box.width };
};

/** A new card leaves the deck and lands where it is laid out. `order` staggers the deal; undefined means the card was not dealt. */
export function useDealt(card: RefObject<HTMLElement | null>, order?: number) {
  useLayoutEffect(() => {
    const element = card.current;
    // Coming back to a table in the middle of a round (pass and play, reload) finds the cards already there.
    const isLate = element?.closest("[data-late]");
    const deck = document.querySelector(".pile .hit-card");
    if (order === undefined || !element || !deck || isLate || isStill(element)) return;
    const from = centreOf(deck);
    const to = centreOf(element);
    // The deck is painted with its thickness: its cards are narrower than the picture.
    const [dx, dy, size] = [from.x - to.x, from.y - to.y, (from.width * 0.55) / Math.max(1, to.width)];
    const lift = Math.min(90, Math.hypot(dx, dy) * 0.22);
    const spin = order % 2 ? -200 : 160;
    const timing = { duration: 540, delay: order * 70, fill: "backwards" } as const;
    const start = `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(${size})`;
    const flight = element.animate([
      { transform: start, opacity: 0, "--lift": 1, easing: "linear" },
      { transform: start, opacity: 1, offset: 0.04, easing: "cubic-bezier(0.3, 0.1, 0.6, 1)" },
      { transform: `translate(${dx * 0.32}px, ${dy * 0.32 - lift}px) rotate(${spin * 0.3}deg) scale(${(size + 1) * 0.6})`, "--lift": 1, offset: 0.52, easing: "cubic-bezier(0.4, 0, 0.7, 1)" },
      { transform: "translate(0, 0) rotate(0deg) scale(0.97)", "--lift": 0, offset: 0.88 },
      { transform: "none", "--lift": 0, opacity: 1 },
    ], timing);
    // It travels face down, and only turns over once it is in front of its reader.
    const paper = element.classList.contains("back") ? null : element.querySelector(".flip");
    const reveal = paper?.animate([{ transform: "rotateY(180deg)" }, { transform: "rotateY(180deg)", offset: 0.62 }, { transform: "rotateY(-14deg)", offset: 0.9 }, { transform: "none" }], { ...timing, duration: 780 });
    return () => { flight.cancel(); reveal?.cancel(); };
    // The deal belongs to the arrival of the card: a later change of order must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Every hand is open and counted: effects.css turns them over 150 ms apart, then shows each total. */
const TURN_MS = 150;
const COUNT_MS = 700;
/** Time to read why a hand wins before its chips move. */
const PROOF_MS = 650;

/** When the reason is underlined. Nothing to prove when everyone else folded. */
export const proofTimeOf = (view: PublicState): number => {
  if (view.uncontested) return 0;
  const last = view.players.reduce((order, p, i) => (p.folded || p.eliminated ? order : i), 0);
  return last * TURN_MS + COUNT_MS;
};

/** When the pot leaves for the winner. */
export const payTimeOf = (view: PublicState): number => (view.uncontested ? 200 : proofTimeOf(view) + PROOF_MS);

/** Who just raised, if that is what the last move was. */
export function raiserOf(before: PublicState | null, now: PublicState): PublicPlayer | null {
  if (!before || before.round !== now.round || now.currentBet <= before.currentBet) return null;
  // Online, a raise and the calls after it may arrive together: the raiser is the first in turn order.
  const next = Math.max(0, now.players.findIndex((p) => p.id === before.toAct));
  return [...now.players.slice(next), ...now.players.slice(0, next)].find((p) => p.committed === now.currentBet && before.players.find((b) => b.id === p.id)?.committed !== p.committed) ?? null;
}

/** Somebody's chips crossed the table. The pot cannot tell: an all-in that is not matched gives some back at the same time. */
export function hasAnyonePaid(before: { players: { id: string; chips: number }[] }, now: { players: { id: string; chips: number }[] }): boolean {
  return now.players.some((p) => p.chips < (before.players.find((q) => q.id === p.id)?.chips ?? 0));
}

/** What a captain just did, in front of everyone. `amount`: chips added to the bet by a raise, or else chips paid. */
export type Gesture = { id: string; act: NonNullable<PublicPlayer["badge"]>; amount: number | null };

/** Chips or a card cross the table: an arm goes with them. Checking, staying or folding only moves the captain. */
export const REACHING: Gesture["act"][] = ["REVEAL", "CALL", "RAISE", "ALL-IN", "HIT"];

/** Online, several moves may arrive together: the last one is shown. Hands are read alone: nobody leans over them at the showdown. */
export function gestureOf(before: PublicState, now: PublicState): Gesture | null {
  if (before.round !== now.round || now.phase === "showdown" || now.phase === "over") return null;
  const next = Math.max(0, now.players.findIndex((p) => p.id === before.toAct));
  const changes = [...now.players.slice(next), ...now.players.slice(0, next)].flatMap((player): Gesture[] => {
    const was = before.players.find((p) => p.id === player.id);
    if (!was) return [];
    const { id } = player;
    const paid = player.committed - was.committed;
    if (paid > 0) {
      const added = player.committed - Math.max(before.currentBet, was.committed);
      const act = player.allIn ? "ALL-IN" : added > 0 ? "RAISE" : "CALL";
      return [{ id, act, amount: act === "RAISE" ? added : paid }];
    }
    if (player.hits.length > was.hits.length) return [{ id, act: "HIT", amount: null }];
    if (player.folded && !was.folded) return [{ id, act: "FOLD", amount: null }];
    if (player.stayed && !was.stayed) return [{ id, act: "STAY", amount: null }];
    return player.revealed && !was.revealed ? [{ id, act: "REVEAL", amount: null }] : [];
  });
  return changes.at(-1) ?? (before.toAct ? { id: before.toAct, act: before.phase === "hitstay" ? "STAY" : "CHECK", amount: null } : null);
}

export type Move = { /** The bet everyone has to answer, and what it added. */ raise: { id: string; by: number } | null; /** Chips are on their way to the pot. */ hasPaid: boolean; /** Who stands forward until the next captain acts. */ gesture: Gesture | null };

/** What the last move leaves to read on the table. It is a fact, not an effect: it shows with the effects off too. */
export function moveAfter(move: Move, before: PublicState, now: PublicState): Move {
  // Online, the same view arrives again every second.
  if (before.turn === now.turn && before.round === now.round) return move;
  const isBetting = now.phase === "bet1" || now.phase === "bet2";
  const raiser = isBetting ? raiserOf(before, now) : null;
  const isSameBet = before.round === now.round && before.phase === now.phase && before.currentBet === now.currentBet;
  return { raise: raiser ? { id: raiser.id, by: now.currentBet - before.currentBet } : isSameBet ? move.raise : null, hasPaid: before.round === now.round && hasAnyonePaid(before, now), gesture: gestureOf(before, now) };
}

export const NO_MOVE: Move = { raise: null, hasPaid: false, gesture: null };

/** `lastMove`: what this table missed while the device was changing hands. Its chips have already landed. */
export function useLastMove(view: PublicState, lastMove: Move = NO_MOVE): Move {
  const [seen, setSeen] = useState<{ view: PublicState; move: Move }>({ view, move: { ...lastMove, hasPaid: false } });
  if (seen.view === view) return seen.move;
  const move = moveAfter(seen.move, seen.view, view);
  setSeen({ view, move });
  return move;
}

/** One gesture, read in order: the amount stands out, its chips cross the cloth, the pot grows. Only then does the next captain light up. */
export const BET = { most: 5, first: 230, step: 40, duration: 430 } as const;
export const CHIPS_LAND_MS = 580;
export const HANDOFF_MS = 760;
/** A payment takes its time. */
export const PAYMENT = { most: 7, first: 0, step: 55, duration: 640 } as const;
const PROPS = ".token, .wave";

/** Where an element stands in the stage. */
function spotIn(stage: HTMLElement, element: Element) {
  const frame = stage.getBoundingClientRect();
  const { x, y } = centreOf(element);
  return { x: x - frame.left, y: y - frame.top };
}

/** Adds a passing drawing to the stage, gone when its animation ends or is cancelled. */
function stageProp(stage: HTMLElement, className: string, style: Partial<CSSStyleDeclaration>) {
  const prop = document.createElement("i");
  prop.className = className;
  Object.assign(prop.style, style);
  stage.append(prop);
  return { prop, play: (frames: Keyframe[], timing: KeyframeAnimationOptions) => { const run = prop.animate(frames, timing); run.onfinish = run.oncancel = () => prop.remove(); } };
}

/** A stroke runs from one place to the other, then drains towards where it went: ink for a payment, a bent line in the air for a bet. */
function pourInk(stage: HTMLElement, from: Element, to: Element, isPayment: boolean, delay: number) {
  const [start, end] = [spotIn(stage, from), spotIn(stage, to)];
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const { play } = stageProp(stage, isPayment ? "wave gold" : "wave", { left: `${start.x}px`, top: `${start.y}px`, width: `${length}px`, transform: isPayment ? `translateY(-50%) rotate(${angle}rad)` : `rotate(${angle}rad) scaleY(${end.x < start.x ? -1 : 1}) translateY(-100%)` });
  play([
    { clipPath: "inset(0 100% 0 0)", opacity: 0.95, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
    { clipPath: "inset(0 0 0 0)", opacity: 0.95, offset: 0.5, easing: "ease-in" },
    { clipPath: "inset(0 0 0 100%)", opacity: 0.6 },
  ], { duration: isPayment ? 720 : 620, delay, fill: "backwards" });
}

/** A chip crosses the cloth: its shadow slides along it while the chip itself rises, spins and lands. */
function throwChips(stage: HTMLElement, from: Element, to: Element, amount: number, pace: typeof BET | typeof PAYMENT, delay = 0) {
  const start = spotIn(stage, from);
  const end = spotIn(stage, to);
  const count = Math.min(pace.most, Math.max(1, Math.ceil(amount / 3)));
  const height = 40 + Math.hypot(end.x - start.x, end.y - start.y) * 0.18;
  for (let i = 0; i < count; i++) {
    const { prop: token, play } = stageProp(stage, "token", { left: `${start.x}px`, top: `${start.y}px` });
    token.append(document.createElement("b"));
    const dx = end.x - start.x + (Math.random() - 0.5) * 34;
    const dy = end.y - start.y + (Math.random() - 0.5) * 16;
    const timing = { duration: pace.duration, delay: delay + pace.first + i * pace.step, fill: "backwards" } as const;
    token.firstElementChild?.animate([
      { transform: "translateY(0) rotateX(0deg)", easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
      { transform: `translateY(${-height}px) rotateX(420deg)`, offset: 0.42, easing: "cubic-bezier(0.6, 0, 0.9, 0.5)" },
      { transform: "translateY(0) rotateX(720deg)", offset: 0.76, easing: "ease-out" },
      { transform: "translateY(-9px) rotateX(720deg)", offset: 0.87, easing: "ease-in" },
      { transform: "translateY(0) rotateX(720deg)" },
    ], timing);
    play([
      { transform: "translate(0, 0)", opacity: 0 },
      { opacity: 1, offset: 0.08 },
      { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: 0.8 },
      { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: 0.94 },
      { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 },
    ], timing);
  }
}

/** The round starts under our eyes: nobody has shown a card yet. */
export const isFresh = (view: PublicState): boolean => view.phase === "reveal" && !view.players.some((p) => p.revealed);

/** Chips that change hands: from a captain to the pot or, for a payment, from the pot to a winner. */
export type Flight = { id: string; amount: number; isPayment: boolean };

export function flightsOf(before: PublicState | null, now: PublicState): Flight[] {
  // Pass and play: whoever sits down after the first reveal finds the antes already in the pot.
  if (before ? before.turn === now.turn : !isFresh(now)) return [];
  const isNewRound = before?.round !== now.round;
  return now.players.flatMap(({ id, committed }) => {
    const paid = committed - (isNewRound ? 0 : before?.players.find((p) => p.id === id)?.committed ?? 0);
    const won = now.phase === "showdown" && before?.phase !== "showdown" ? now.lastPayouts[id] ?? 0 : 0;
    return [{ id, amount: paid, isPayment: false }, { id, amount: won, isPayment: true }].filter(({ amount }) => amount > 0);
  });
}

/** Every chip that changes hands crosses the table: from a captain to the pot, then from the pot to the winners. */
export function useChipFlights(stage: RefObject<HTMLElement | null>, view: PublicState, still: boolean) {
  const previous = useRef<PublicState | null>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = view;
    const root = stage.current;
    // The front stack of the pot; its number when no chip is drawn yet, or when the screen is too small for them.
    const stack = root?.querySelector(".chip-pile > g:last-child");
    const pot = stack?.getClientRects().length ? stack : root?.querySelector(".pot strong");
    const flights = flightsOf(before, view);
    // In three dimensions, the scene throws its own chips.
    if (!root || !pot || isStill(root) || root.closest(".deep")) return;
    const chipsOf = (id: string) => root.querySelector(`[data-seat="${id}"] .chips`);
    /** Chips leave the open hand of the captain, or else what is written on the cloth in front of them. */
    const stakeOf = (id: string) => root.querySelector(`[data-seat="${id}"].reaching .grip`) ?? root.querySelector(`[data-seat="${id}"] .stake`) ?? chipsOf(id);
    const isNewRound = before?.round !== view.round;
    // The player went on before the pot was paid: nothing of the last round may cross the new one, or the final screen.
    if (isNewRound || before?.phase === "showdown") root.querySelectorAll(PROPS).forEach((prop) => prop.remove());
    const raiser = raiserOf(before, view);
    const start = raiser && stakeOf(raiser.id);
    if (start) pourInk(root, start, pot, false, BET.first - 40);
    for (const { id, amount, isPayment } of flights) {
      const seat = isPayment ? chipsOf(id) : stakeOf(id);
      if (!seat) continue;
      if (!isPayment) { throwChips(root, seat, pot, amount, BET); continue; }
      throwChips(root, pot, seat, amount, PAYMENT, payTimeOf(view));
      pourInk(root, pot, seat, true, payTimeOf(view));
    }
  }, [stage, view]);
  // Effects turned off in the middle of a gesture: the table is at rest at once.
  useEffect(() => {
    if (!still) return;
    stage.current?.querySelectorAll(PROPS).forEach((prop) => prop.remove());
    stage.current?.closest(".table")?.getAnimations({ subtree: true }).filter((run) => run.constructor === Animation).forEach((run) => run.finish());
  }, [stage, still]);
}

/** False while the winner's chips are still on the cloth: totals must not tell the result before the hands do. */
export function useIsPaid(view: PublicState, still: boolean): boolean {
  const [paidRound, setPaidRound] = useState(view.phase === "showdown" ? view.round : 0);
  useEffect(() => {
    if (view.phase !== "showdown") return setPaidRound(0);
    const timer = window.setTimeout(() => setPaidRound(view.round), payTimeOf(view) + PAYMENT.duration * 0.8);
    return () => window.clearTimeout(timer);
    // The same view arrives again and again online: only the round and the phase count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.phase, view.round]);
  return still || view.phase !== "showdown" || paidRound === view.round;
}

/** The pot keeps what it holds until the new chips land on it: an empty cloth would hide the gesture. */
export function useLanded(value: number, still: boolean, initial: number): number {
  const [landed, setLanded] = useState(initial);
  useEffect(() => {
    const timer = window.setTimeout(() => setLanded(value), still ? 0 : CHIPS_LAND_MS);
    return () => window.clearTimeout(timer);
  }, [value, still]);
  return still ? value : landed;
}

/** A number that runs to its new value, once whatever changes it has arrived. */
export function useCount(value: number, still: boolean, delay = 0): number {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    const from = current.current;
    if (still || from === value) {
      current.current = value;
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now() + delay;
    const step = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - start) / 400));
      current.current = Math.round(from + (value - from) * progress);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, still, delay]);
  return shown;
}
