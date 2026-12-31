import type { ThreeElements } from "@react-three/fiber";
import { celShade } from "./stage";

const FLAT = { TOON: "", FLAT_CEL: "" };
const FULL = { TOON: "" };

/** The one material of the scene. `isFlat`: without hatching nor moonlight, for what must stay easy to read. */
export function Cel({ isFlat = false, ...props }: ThreeElements["meshToonMaterial"] & { isFlat?: boolean }) {
  return <meshToonMaterial defines={isFlat ? FLAT : FULL} onBeforeCompile={celShade} {...props} />;
}
