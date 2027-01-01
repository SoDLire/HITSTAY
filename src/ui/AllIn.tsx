import { useLayoutEffect, useRef, type RefObject } from "react";
import { ALL_IN, isStill } from "./motion";

const share = (ms: number): number => ms / ALL_IN.length;
const INWARDS = "translateX(calc(var(--side) * -1em))";
/** How large the word is thrown. Smaller on a phone, where it would hide a face (allin.css). */
const said = (size: number): string => `scale(calc(var(--said) * ${size}))`;
/** Large, the word is written in the ink itself: its label only comes with the plate. */
const BARE = { backgroundColor: "#a8251d00", boxShadow: "0 0 0 1px #ffcf7a00, 0 2px 4px #0000" };

/** Plays once, when it appears, and never again: effects turned off or on later do not start it over. */
function useOnce(root: RefObject<HTMLElement | null>, isFresh: boolean, play: (root: HTMLElement, timing: KeyframeAnimationOptions) => Animation[]) {
  useLayoutEffect(() => {
    const element = root.current;
    if (!isFresh || !element || isStill(element)) return;
    const runs = play(element, { duration: ALL_IN.length, fill: "backwards" });
    return () => runs.forEach((run) => run.cancel());
    // It belongs to the moment the last chip left.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** What a plate says as long as its captain has no chip left. `isFresh`: it has just happened. The word is thrown in ink above the plate, then settles there. */
export function AllInMark({ label, isFresh }: { label: string; isFresh: boolean }) {
  const root = useRef<HTMLElement>(null);
  useOnce(root, isFresh, (mark, timing) => {
    const [ink, sparks] = mark.querySelectorAll("i");
    return [
      mark.animate([
        { ...BARE, transform: `${INWARDS} ${said(1.5)}`, opacity: 0 },
        { ...BARE, transform: `${INWARDS} ${said(1.5)}`, opacity: 0, offset: share(ALL_IN.word), easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
        { ...BARE, transform: `${INWARDS} ${said(0.95)}`, opacity: 1, offset: share(ALL_IN.word + 90) },
        { ...BARE, transform: `${INWARDS} ${said(1)}`, opacity: 1, offset: share(ALL_IN.impact + 60), easing: "cubic-bezier(0.5, 0, 0.2, 1)" },
        { transform: "none", opacity: 1 },
      ], timing),
      ink.animate([
        { opacity: 0, transform: "scale(0.5)" },
        { opacity: 0, transform: "scale(0.5)", offset: share(ALL_IN.word), easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
        { opacity: 1, transform: "scale(1)", offset: share(ALL_IN.word + 110) },
        { opacity: 1, transform: "scale(1.06)", offset: share(ALL_IN.impact) },
        { opacity: 0, transform: "scale(1.22)" },
      ], timing),
      sparks.animate([
        { opacity: 0, transform: "scale(0.2)" },
        { opacity: 0, transform: "scale(0.2)", offset: share(ALL_IN.word), easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
        { opacity: 1, transform: "scale(0.8)", offset: share(ALL_IN.word + 80) },
        { opacity: 1, transform: "scale(1)", offset: share(ALL_IN.impact) },
        { opacity: 0, transform: "scale(1.3)" },
      ], timing),
    ];
  });
  return <em ref={root} className="all-in" data-act="ALL-IN"><i className="ink" aria-hidden="true" /><i className="sparks" aria-hidden="true" /><span>{label}</span></em>;
}

/** The painted table only: the light that rises behind the captain. The scene in three dimensions lights its own. */
export function AllInFlare() {
  const root = useRef<HTMLElement>(null);
  useOnce(root, true, (flare, timing) => [flare.animate([
    { opacity: 0, transform: "scale(0.6)", easing: "ease-out" },
    { opacity: 1, transform: "scale(0.9)", offset: share(ALL_IN.word) },
    { opacity: 1, transform: "scale(1)", offset: share(ALL_IN.impact) },
    { opacity: 0, transform: "scale(1.1)" },
  ], timing)]);
  return <i ref={root} className="flare" aria-hidden="true" />;
}
