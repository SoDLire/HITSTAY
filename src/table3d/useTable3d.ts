import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { PublicState } from "@/hitstay/types";
import { flightsOf, type Gesture } from "@/ui/motion";
import { EYES, layHand, projector, seatsOf, shapeOf, wordsOf, writtenAt, type Frame, type Point } from "./layout";
import { hush, show, status, toShown, useCell } from "./link";

/** `.scene` in the page, and whether the hand and the buttons lie over it. */
function measure(scene: HTMLElement): Frame | null {
  const page = scene.closest(".sea")?.getBoundingClientRect();
  const dock = scene.parentElement?.querySelector(".dock")?.getBoundingClientRect();
  const box = scene.getBoundingClientRect();
  if (!page || !dock || !box.width || !box.height) return null;
  return { x: box.x - page.x, y: box.y - page.y, width: box.width, height: box.height, isUnderHud: dock.top < box.bottom - 1 && dock.left < box.right - 1 };
}

/** In percent of the width, from the side where a captain sits: what they say is between the lantern and the title, clear of every head that stands forward. */
const SAY = 31.5;

type Spots = { seats: CSSProperties[]; centre: CSSProperties };

function spotsOf(view: PublicState, frame: Frame): Spots {
  const shape = shapeOf(frame);
  const project = projector(shape, frame);
  const at = (name: string, point: Point) => {
    const [left, top] = project(point);
    return { [`--${name}-x`]: `${left.toFixed(2)}%`, [`--${name}-y`]: `${top.toFixed(2)}%` };
  };
  /** What a captain says is written on the windows, beside them: clear of the title, and of every face. */
  const say = (head: Point) => {
    const [left] = project(head);
    const x = left < 50 ? SAY : 100 - SAY;
    return { "--say-at-x": `${x.toFixed(2)}%`, "--speaks": x > left ? 1 : -1 };
  };
  const seats = seatsOf(shape, view.players.length).map((seat, i) => {
    const player = view.players[i];
    const { front } = layHand(shape, seat, [...player.shown.map((card) => card === null), ...player.hits.map(() => false)]);
    return { ...at("plate", seat.plate), ...at("front", writtenAt(shape, frame, front)), ...say([seat.chair[0], EYES.y * shape.captain.scale, seat.chair[2]]) } as CSSProperties;
  });
  const words = wordsOf(shape, frame);
  return { seats, centre: { ...at("deck", words.deck), ...at("die", words.die), ...at("pot", words.pot) } as CSSProperties };
}

/** Gives the scene what the table shows, and the page the places of its words. Null as long as the painted table does the work. */
export function useTable3d(scene: RefObject<HTMLElement | null>, view: PublicState, { gesture, isLate, since, still }: { gesture: Gesture | null; isLate: boolean; since: number; still: boolean }): Spots | null {
  const isReady = useCell(status) === "ready";
  // The painted table and the scene only change places between two rounds: never in the middle of a throw.
  const [set, setSet] = useState({ round: view.round, isLive: isReady });
  if (set.round !== view.round) setSet({ round: view.round, isLive: isReady });
  const { isLive } = set;
  const [frame, setFrame] = useState<Frame | null>(null);
  useLayoutEffect(() => {
    const element = scene.current;
    const dock = element?.parentElement?.querySelector(".dock");
    if (!element || !dock) return;
    const update = () => setFrame((last) => {
      const next = measure(element);
      return JSON.stringify(next) === JSON.stringify(last) ? last : next;
    });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(dock);
    update();
    return () => observer.disconnect();
  }, [scene]);
  const previous = useRef<PublicState | null>(null);
  useLayoutEffect(() => {
    if (!frame) return;
    show(toShown(view, { gesture, since, isLate, still, frame, isLive }), flightsOf(previous.current, view));
    previous.current = view;
  }, [view, gesture, since, isLate, still, frame, isLive]);
  useLayoutEffect(() => hush, []);
  return isReady && isLive && frame ? spotsOf(view, frame) : null;
}
