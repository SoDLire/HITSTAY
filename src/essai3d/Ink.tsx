import { Outlines } from "@react-three/drei";
import { INK } from "./textures";

/** The outer contour of the drawings, in metres of the scene: `screenspace` is drei's name for that. */
export function Ink({ width = 0.016 }: { width?: number }) {
  return <Outlines screenspace thickness={width} color={INK} />;
}
