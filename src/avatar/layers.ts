import { parseAvatar, type AvatarConfig } from "./config";

export const AVATAR_ROOT = "/assets/avatar/v2";

export type AvatarLayer = {
  /** Position in the stack, unique per avatar. */
  slot: "body" | "cloth" | "face" | "marks" | "brow" | "beard" | "eyepatch" | "hair" | "implant" | "headwear";
  file: string;
  /** Hides the hair that would stick out above a hat. */
  mask?: string;
};

/** The colour each outfit was drawn in: it needs no layer of its own. */
export const DRAWN_CLOTH: Partial<Record<AvatarConfig["outfit"], AvatarConfig["outfitColor"]>> = { noragi: "indigo", shirt: "ivory" };

/**
 * The only place that knows how an avatar is stacked, from back to front. Every file is a 1024x1024
 * transparent image drawn on the same landmarks, so that no layer needs its own offset.
 * The body comes dressed and without a head: a face is a whole head, with its own skull, ear and jaw, so that
 * its features always share one perspective. A cloth only repaints the fabric. Beards are drawn on each face.
 */
export function avatarLayers(input: AvatarConfig): AvatarLayer[] {
  const look = parseAvatar(input); // rooms and browsers may still hold a look saved before faces existed
  const at = (path: string) => `${AVATAR_ROOT}/${look.base}/${path}.webp`;
  const mask = look.headwear === "none" ? undefined : at(`mask-${look.headwear}`);
  const layers: (AvatarLayer | false)[] = [
    { slot: "body", file: at(`body-${look.outfit}-${look.skin}`) },
    // Under the jaw, which may be wider than the collar expects.
    DRAWN_CLOTH[look.outfit] !== look.outfitColor && { slot: "cloth", file: at(`cloth-${look.outfit}-${look.outfitColor}`) },
    { slot: "face", file: at(`face-${look.face}-${look.age}-${look.skin}`) },
    (look.marks === "cheek" || look.marks === "both") && { slot: "marks", file: at("mark-cheek") },
    (look.marks === "brow" || look.marks === "both") && { slot: "brow", file: at("mark-brow") },
    look.beard !== "none" && { slot: "beard", file: at(`beard-${look.beard}-${look.face}-${look.hairColor}`) },
    look.eyepatch === "on" && { slot: "eyepatch", file: at("eyepatch") },
    look.hair !== "none" && { slot: "hair", file: at(`hair-${look.hair}-${look.hairColor}`), mask },
    look.implant === "on" && { slot: "implant", file: at("implant") },
    look.headwear !== "none" && { slot: "headwear", file: at(`headwear-${look.headwear}`) },
  ];
  return layers.filter((layer): layer is AvatarLayer => layer !== false);
}
