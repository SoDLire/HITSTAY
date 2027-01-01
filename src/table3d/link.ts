import { useSyncExternalStore } from "react";
import type { AvatarConfig } from "@/avatar/config";
import type { PublicState } from "@/hitstay/types";
import { isLastStanding, tiedHands } from "@/ui/explain";
import { payTimeOf, type Flight, type Gesture } from "@/ui/motion";
import type { Frame } from "./layout";

/** `order`: its rank in the deal, null when it was already on the table. */
export type ShownCard = { key: string; value: number | null; order: number | null; isExtra: boolean };
export type ShownSeat = { id: string; look: AvatarConfig; cards: ShownCard[]; isOut: boolean; isActive: boolean; isWinner: boolean; isActing: boolean };
/** What the scene draws. Only what the whole table sees: the private cards of the viewer never come here. */
export type Shown = {
  /** Changes each time cards are dealt. 0: nobody plays yet. */
  deal: number;
  turn: number; round: number; limit: number; deckCount: number;
  /** Chips on the cloth; `isAnte`: they are still in the air. */
  pot: number; isAnte: boolean;
  seats: ShownSeat[];
  flights: Flight[];
  isSettled: boolean; /** When the pot leaves for the winners, in milliseconds after the showdown. */ payTime: number;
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

type Staging = Pick<Shown, "isLate" | "still" | "frame" | "isLive"> & { gesture: Gesture | null };

export function toShown(view: PublicState, { gesture, isLate, still, frame, isLive }: Staging): Omit<Shown, "deal" | "flights"> {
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
        ...player.shown.map((card, i): ShownCard => ({ key: `hole-${i}`, value: card?.value ?? null, order: isLate ? null : i * view.players.length + index, isExtra: isExtra(i) })),
        ...player.hits.map((card, i): ShownCard => ({ key: card.id, value: card.value, order: isLate ? null : 0, isExtra: isExtra(player.shown.length + i) })),
      ],
      isOut: player.folded || player.eliminated,
      isActive: view.toAct === player.id || (view.phase === "reveal" && !player.revealed && !player.eliminated),
      isWinner: isOver ? isLastStanding(view, player.id) : won > 0,
      isActing,
    };
  });
  const paid = Object.values(view.lastPayouts).reduce((sum, amount) => sum + amount, 0);
  return { turn: view.turn, round: view.round, limit: view.limit, deckCount: view.deckCount, pot: isSettled ? paid : view.pot, isAnte: view.phase === "reveal", seats, isSettled, payTime: isOver ? 0 : payTimeOf(view), isLate, still, frame, isLive };
}

/** Online, the same table arrives again every second: only what changed is drawn again. */
export function show(next: Omit<Shown, "deal" | "flights">, flights: Flight[]): void {
  const before = shown.get();
  const isSameDeal = before !== null && before.round === next.round && next.turn >= before.turn;
  const isSameTurn = isSameDeal && before.turn === next.turn;
  const full: Shown = { ...next, deal: isSameDeal ? before.deal : (before?.deal ?? 0) + 1, flights: isSameTurn ? before.flights : flights };
  if (JSON.stringify(full) !== JSON.stringify(before)) shown.set(full);
}
