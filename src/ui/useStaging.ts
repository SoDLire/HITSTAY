import { useEffect, useRef, type RefObject } from "react";
import { sfx } from "@/audio/table";
import type { PublicState } from "@/hitstay/types";
import { ALL_IN, freshAllIn, raiserOf } from "./motion";
import { mood, swellOf, TIGHTER } from "./mood";

/* Every captain is a real player, always in frame, at the same place. Only the captain who acts stands forward; light and sea answer the game. */

/** The sea follows the pot, and a raise is answered by lightning far away. An all-in has its own sequence instead. */
export function useWeather(view: PublicState) {
  const previous = useRef(view);
  useEffect(() => {
    const raiser = raiserOf(previous.current, view);
    previous.current = view;
    mood.swell = swellOf(view);
    if (raiser && !raiser.allIn) mood.raisedAt = performance.now();
  }, [view]);
  useEffect(() => () => { mood.swell = 0; }, []);
}

/** How fast the frame tightens, then lets go: nine tenths of the way in 150 ms. */
const TENSING = 15;

/** The frame tightens a little while an all-in is told. One value for everyone: a second all-in holds it longer, it never fights the first. */
export function useTension(stage: RefObject<HTMLElement | null>, view: PublicState, since: number, still: boolean) {
  const told = useRef(since);
  const latest = Math.max(since, ...view.players.map((player) => freshAllIn(player, since) ?? since));
  const until = useRef(0);
  const frame = useRef(0);
  useEffect(() => {
    if (latest <= told.current) return;
    told.current = latest;
    sfx("allin");
    if (still) return;
    until.current = performance.now() + ALL_IN.impact;
    if (frame.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const goal = now < until.current ? 1 : 0;
      mood.tension = goal + (mood.tension - goal) * Math.exp((-TENSING * Math.min(50, now - last)) / 1000);
      last = now;
      const isOver = goal === 0 && mood.tension < 0.002;
      if (isOver) mood.tension = 0;
      if (stage.current) stage.current.style.scale = isOver ? "" : String(1 + TIGHTER * mood.tension);
      frame.current = isOver ? 0 : requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [latest, stage, still]);
  const release = useRef(() => {
    cancelAnimationFrame(frame.current);
    frame.current = mood.tension = 0;
    if (stage.current) stage.current.style.scale = "";
  });
  useEffect(() => {
    const end = release.current;
    if (still) end();
    return end;
  }, [still]);
}
