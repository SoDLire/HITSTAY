import type { AvatarConfig } from "./config";

export const AVATAR_ROOT = "/assets/avatar/v1";

export type AvatarLayer = {
  /** Position in the stack, unique per avatar. */
  slot: "hairBack" | "body" | "marks" | "brow" | "chest" | "outfit" | "beard" | "hairFront" | "implant" | "eyepatch" | "headwear";
  file: string;
  /** Hides the hair that would stick out above a hat. */
  mask?: string;
};

/**
 * The only place that knows how an avatar is stacked, from back to front. Every file is a 1024x1024
 * transparent image drawn on the same landmarks, so that no layer needs its own offset.
 */
export function avatarLayers(look: AvatarConfig): AvatarLayer[] {
  const at = (path: string) => `${AVATAR_ROOT}/${look.base}/${path}.webp`;
  const mask = look.headwear === "none" ? undefined : at(`mask-${look.headwear}`);
  const layers: (AvatarLayer | false)[] = [
    look.hair !== "none" && { slot: "hairBack", file: at(`hair-${look.hair}-back-${look.hairColor}`), mask },
    { slot: "body", file: at(`body-${look.skin}`) },
    (look.marks === "cheek" || look.marks === "both") && { slot: "marks", file: at("mark-cheek") },
    (look.marks === "brow" || look.marks === "both") && { slot: "brow", file: at("mark-brow") },
    { slot: "chest", file: at(`chest-${look.outfit}-${look.skin}`) },
    { slot: "outfit", file: at(`outfit-${look.outfit}-${look.outfitColor}`) },
    look.beard !== "none" && { slot: "beard", file: at(`beard-${look.beard}-${look.hairColor}`) },
    look.eyepatch === "on" && { slot: "eyepatch", file: at("eyepatch") },
    look.hair !== "none" && { slot: "hairFront", file: at(`hair-${look.hair}-front-${look.hairColor}`), mask },
    look.implant === "on" && { slot: "implant", file: at("implant") },
    look.headwear !== "none" && { slot: "headwear", file: at(`headwear-${look.headwear}`) },
  ];
  return layers.filter((layer): layer is AvatarLayer => layer !== false);
}
