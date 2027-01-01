import { useSyncExternalStore } from "react";
import type { AvatarConfig } from "@/avatar/config";
import type { Power } from "@/hitstay/gauge";
import type { PublicState } from "@/hitstay/types";
import { isLastStanding, tiedHands } from "@/ui/explain";
import { freshPower } from "@/ui/signatures";
import { ALL_IN, freshAllIn, holdOf, landingOf, PAYMENT, payTimeOf, type Flight, type Gesture } from "@/ui/motion";
import type { Frame } from "./layout";

/** `order`: its rank in the deal, null when it was already on the table. */
export type ShownCard = { key: string; value: number | null; /** A −1 that a power makes count +1. */ isTurned: boolean; order: number | null; isExtra: boolean };
export type ShownSeat = { id: string; look: AvatarConfig; cards: ShownCard[]; isOut: boolean; isActive: boolean; isWinner: boolean; isActing: boolean; /** When they went all-in, if it has to be told. */ allInAt: number | null; power: Power | null; /** When they used it, if it has to be told. */ powerAt: number | null; /** It is still acting. */ isLasting: boolean; /** Only its owner knows, and looks at the screen. */ isSecret: boolean };
/** `turn`: the move it belongs to. `until`: when its chips have landed, on the clock of the page. */
export type ShownFlight = Flight & { turn: number; until: number };
/** What the scene draws. Only what the whole table sees: the private cards of the viewer never come here. */
export type Shown = {
  /** Changes each time cards are dealt. 0: nobody plays yet. */
  deal: number;
  turn: number; round: number; limit: number; deckCount: number;
  /** Chips on the cloth; `isAnte`: they are still in the air. */
  pot: number; isAnte: boolean;
  seats: ShownSeat[];
  /** Chips in the air, those of the moves before included: a captain who answers at once does not take them out of the sky. */
  flights: ShownFlight[];
  /** When the chips of the last move lie in the pot, in milliseconds. */
  landing: number;
  /** Hands are open. */
  isOpen: boolean; /** And the pot is paid. */ isSettled: boolean; /** When hands start to turn over, then when the pot leaves for the winners, in milliseconds after the showdown. */ hold: number; payTime: number;
  isLate: boolean; still: boolean; frame: Frame;
  /** This round is played in three dimensions; if not, on the painted table. */
  isLive: boolean;
};

function cell<T>(first: T) {
  let value = first;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      if (next === value) return;
      value = next;
      listeners.forEach((notify) => notify());
    },
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => { listeners.delete(notify); };
    },
    first,
  };
}
type Cell<T> = ReturnType<typeof cell<T>>;
export const useCell = <T,>({ subscribe, get, first }: Cell<T>): T => useSyncExternalStore(subscribe, get, () => first);

/** The table writes it, the scene reads it. They live apart: the scene stays while the device changes hands, and gets ready before the game. */
export const shown = cell<Shown | null>(null);
/** "failed": this device cannot draw it, or not fast enough. The painted table then does everything, as before. */
export const status = cell<"loading" | "ready" | "failed">("loading");

/** The scene hides everything that is painted behind the table: no need to draw it. */
export const covers = cell(false);

/** Resolves once the scene is ready or given up, or after `most` milliseconds: nobody waits for a picture. */
export function whenSet(most: number): Promise<void> {
  return new Promise((resolve) => {
    if (status.get() !== "loading") return resolve();
    const end = () => { clearTimeout(timer); stop(); resolve(); };
    const timer = setTimeout(end, most);
    const stop = status.subscribe(end);
  });
}

type Staging = Pick<Shown, "isLate" | "still" | "frame" | "isLive"> & { gesture: Gesture | null; /** The last turn played before this table opened. */ since: number };

export function toShown(view: PublicState, { gesture, since, isLate, still, frame, isLive }: Staging): Omit<Shown, "deal" | "flights"> {
  const tied = tiedHands(view);
  const isOver = view.phase === "over";
  const isSettled = isOver || view.phase === "showdown";
  const seats = view.players.map((player, index): ShownSeat => {
    const won = isSettled ? view.lastPayouts[player.id] ?? 0 : 0;
    // The cards that made the difference: those beyond the longest hand beaten.
    const beaten = won && tied.some((p) => p.id === player.id) ? tied.filter((p) => p.count < player.count).map((p) => p.count) : [];
    const isExtra = (rank: number) => beaten.length > 0 && rank >= Math.max(...beaten);
    const isActing = gesture?.id === player.id;
    return {
      id: player.id,
      look: player.avatar,
      cards: player.eliminated ? [] : [
        ...player.shown.map((card, i): ShownCard => ({ key: `hole-${i}`, value: card?.value ?? null, isTurned: card?.mark === "turned", order: isLate ? null : i * view.players.length + index, isExtra: isExtra(i) })),
        ...player.hits.map((card, i): ShownCard => ({ key: card.id, value: card.value, isTurned: card.mark === "turned", order: isLate ? null : 0, isExtra: isExtra(player.shown.length + i) })),
      ],
      isOut: player.folded || player.eliminated,
      isActive: view.toAct === player.id || (view.phase === "reveal" && !player.revealed && !player.eliminated),
      isWinner: isOver ? isLastStanding(view, player.id) : won > 0,
      isActing,
      allInAt: freshAllIn(player, since),
      power: player.special?.power ?? null,
      powerAt: freshPower(player.special, since),
      isLasting: player.special?.isLasting ?? false,
      isSecret: !Number.isInteger(player.special?.usedAt ?? 0),
    };
  });
  const paid = Object.values(view.lastPayouts).reduce((sum, amount) => sum + amount, 0);
  return { turn: view.turn, round: view.round, limit: view.limit, deckCount: view.deckCount, pot: isSettled ? paid : view.pot, isAnte: view.phase === "reveal", seats, landing: landingOf(view), isOpen: view.phase === "showdown" || view.phase === "tiebreak", isSettled, hold: holdOf(view), payTime: isOver ? 0 : payTimeOf(view), isLate, still, frame, isLive };
}

/** The captain leaves the screen, and the scene stays in sight of the others: no trace of what was used in secret. */
export function hush(): void {
  const now = shown.get();
  if (now?.seats.some(({ isSecret }) => isSecret)) shown.set({ ...now, seats: now.seats.map((seat) => (seat.isSecret ? { ...seat, powerAt: null, isLasting: false, isSecret: false } : seat)) });
}

/** How long the chips of a move may stay in the air, in milliseconds. */
const airTimeOf = ({ isPayment }: Flight, payTime: number): number => (isPayment ? payTime + PAYMENT.duration + PAYMENT.most * PAYMENT.step : ALL_IN.length) + 200;

/** Online, the same table arrives again every second: only what changed is drawn again. */
export function show(next: Omit<Shown, "deal" | "flights">, flights: Flight[]): void {
  const before = shown.get();
  const isSameDeal = before !== null && before.round === next.round && next.turn >= before.turn;
  const isSameTurn = isSameDeal && before.turn === next.turn;
  const now = performance.now();
  const inAir = isSameDeal ? before.flights.filter(({ until }) => until > now) : [];
  const thrown = isSameTurn ? [] : flights.map((flight): ShownFlight => ({ ...flight, turn: next.turn, until: now + airTimeOf(flight, next.payTime) }));
  const full: Shown = { ...next, deal: isSameDeal ? before.deal : (before?.deal ?? 0) + 1, flights: [...inAir, ...thrown] };
  if (JSON.stringify(full) !== JSON.stringify(before)) shown.set(full);
}
