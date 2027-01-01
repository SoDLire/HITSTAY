import { useCallback, useSyncExternalStore } from "react";
import type { AvatarLayer } from "./layers";

const RETRY_MS = 700;
const RETRY_MAX_MS = 10_000;

/** The pictures obtained so far. Held on to, so that the browser never has to ask for them again. */
const kept = new Map<string, HTMLImageElement>();
/** Who to tell when a picture comes: it is only asked for once, however many captains wear it. */
const waiting = new Map<string, Set<() => void>>();

export const filesOf = (layers: readonly AvatarLayer[]): string[] => layers.flatMap(({ file, mask }) => (mask ? [file, mask] : [file]));

function ask(file: string, losses: number): void {
  const image = new Image();
  // As a CSS mask asks: the drawing and the light that falls on it are then one and the same answer.
  image.crossOrigin = "anonymous";
  image.onload = async () => {
    // Ready to be painted at once. If it cannot be known, it is shown all the same.
    await image.decode().catch(() => undefined);
    kept.set(file, image);
    const all = waiting.get(file);
    waiting.delete(file);
    all?.forEach((tell) => tell());
  };
  image.onerror = () => {
    setTimeout(() => {
      if (waiting.get(file)?.size) ask(file, losses + 1);
      else waiting.delete(file);
    }, Math.min(RETRY_MAX_MS, RETRY_MS * 2 ** losses));
  };
  image.src = file;
}

/** Asks for a picture until it comes: a browser that failed to get one never asks again by itself. Returns how to give up. */
export function obtain(file: string, tell: () => void): () => void {
  const others = waiting.get(file);
  waiting.set(file, new Set([...(others ?? []), tell]));
  if (!others) ask(file, 0);
  return () => void waiting.get(file)?.delete(tell);
}

/** Whether all these pictures are here. Asks for those that are not. */
export function useKept(files: readonly string[]): boolean {
  const key = files.join(" ");
  const subscribe = useCallback((tell: () => void) => {
    const missing = key.split(" ").filter((file) => !kept.has(file));
    const stops = missing.map((file) => obtain(file, tell));
    return () => stops.forEach((stop) => stop());
  }, [key]);
  return useSyncExternalStore(subscribe, () => key.split(" ").every((file) => kept.has(file)), () => true);
}
