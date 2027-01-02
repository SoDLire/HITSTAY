import type { ThreeElements } from "@react-three/fiber";
import { celShade } from "./stage";

const FLAT = { TOON: "", FLAT_CEL: "" };
const FULL = { TOON: "" };
const METAL = { TOON: "", METAL_CEL: "" };
const GLOSS = { TOON: "", GLOSS_CEL: "" };
const IVORY = { TOON: "", FLAT_CEL: "", IVORY_CEL: "" };

/** The one material of the scene. `isFlat`: without hatching nor moonlight, for what must stay easy to read. `isMetal`: the room shines in it, in flat bands. `isGlossy`: painted, under a varnish where the lanterns run. `isIvory`: flat, and still light in the shadow. */
export function Cel({ isFlat = false, isMetal = false, isGlossy = false, isIvory = false, ...props }: ThreeElements["meshToonMaterial"] & { isFlat?: boolean; isMetal?: boolean; isGlossy?: boolean; isIvory?: boolean }) {
  return <meshToonMaterial defines={isMetal ? METAL : isGlossy ? GLOSS : isIvory ? IVORY : isFlat ? FLAT : FULL} onBeforeCompile={celShade} {...props} />;
}
