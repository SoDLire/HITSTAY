import { useFrame } from "@react-three/fiber";
import type { Camera } from "three";
import { shown } from "./link";

/** Seconds. Longer than any movement of the table. */
const SETTLED = 20;
/** A tab left in the background must not make everything jump. */
const STEP_MAX = 0.05;

/** Every movement of the scene goes through here: with the effects off, whatever moves by itself stands still and whatever was under way is over at once. */
export function useMotion(move: (time: number, delta: number, camera: Camera) => void): void {
  useFrame(({ clock, camera }, delta) => {
    if (shown.get()?.still) move(0, SETTLED, camera);
    else move(clock.elapsedTime, Math.min(delta, STEP_MAX), camera);
  });
}
