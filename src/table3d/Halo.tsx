import type { ThreeElements } from "@react-three/fiber";
import { use } from "react";
import { AdditiveBlending } from "three";
import { haloTexture } from "./surfaces";

/** The room first, then the light in its air, then whoever stands before it: a halo is flat, and would cut a captain who leans back in two. */
export const ORDER = { halo: 1, captain: 2 };

type Props = ThreeElements["sprite"] & { color?: string; opacity?: number; /** Hidden by what stands closer, like the table. */ isBehind?: boolean };

/** `transparent` would draw it last, over the captains: additive light needs no more than its own turn. */
export function Halo({ color, opacity = 1, isBehind = false, ...place }: Props) {
  const map = use(haloTexture());
  return <sprite renderOrder={ORDER.halo} {...place}><spriteMaterial map={map} color={color} opacity={opacity} transparent={false} depthTest={isBehind} depthWrite={false} blending={AdditiveBlending} /></sprite>;
}
