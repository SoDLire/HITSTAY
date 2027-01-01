import type { ThreeElements } from "@react-three/fiber";
import { celShade } from "./stage";

const FLAT = { TOON: "", FLAT_CEL: "" };
const FULL = { TOON: "" };
const METAL = { TOON: "", METAL_CEL: "" };

/** The one material of the scene. `isFlat`: without hatching nor moonlight, for what must stay easy to read. `isMetal`: the room shines in it, in flat bands. */
export function Cel({ isFlat = false, isMetal = false, ...props }: ThreeElements["meshToonMaterial"] & { isFlat?: boolean; isMetal?: boolean }) {
  return <meshToonMaterial defines={isMetal ? METAL : isFlat ? FLAT : FULL} onBeforeCompile={celShade} {...props} />;
}
