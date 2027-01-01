import { useEffect, useRef, type RefObject } from "react";
import { sfx } from "@/audio/table";
import type { PublicState } from "@/hitstay/types";
import { mood, swellOf } from "./mood";

/* The view never moves: every captain is a real player, always in frame, at the same place. Only the captain who acts stands forward; light and sea answer the game. */

/** The sea follows the pot, a raise is answered by lightning far away, and an all-in strikes the ship. */
export function useWeather(scene: RefObject<HTMLElement | null>, view: PublicState, still: boolean) {
  const previous = useRef(view);
  useEffect(() => {
    const before = previous.current;
    previous.current = view;
    mood.swell = swellOf(view);
    if (view.round === before.round && view.currentBet > before.currentBet) mood.raisedAt = performance.now();
    const isNew = view.round === before.round && view.players.some((p) => p.allIn && !before.players.find((b) => b.id === p.id)?.allIn);
    const element = scene.current;
    if (!isNew || !element) return;
    sfx("thunder");
    if (still) return;
    mood.struckAt = performance.now();
    element.querySelector(".strike")?.animate([{ opacity: 0.75 }, { opacity: 0.75, offset: 0.09 }, { opacity: 0, offset: 0.18 }, { opacity: 0.4, offset: 0.21 }, { opacity: 0 }], { duration: 900, easing: "ease-out" });
  }, [scene, view, still]);
  useEffect(() => () => { mood.swell = 0; }, []);
}
