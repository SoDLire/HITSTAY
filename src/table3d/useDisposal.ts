import { useEffect } from "react";
import type { BufferGeometry } from "three";

/** React Three Fiber only cleans up what it has made itself. Materials are left alone: the next captain needs the same compiled program at once. */
export function useDisposal(shape: BufferGeometry): void {
  useEffect(() => () => shape.dispose(), [shape]);
}
