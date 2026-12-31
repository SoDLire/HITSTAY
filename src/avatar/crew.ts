import { parseAvatar, type AvatarConfig } from "./config";

type Point = readonly [x: number, y: number];
/**
 * The same captain, drawn leaning over the table with an arm stretched towards us.
 * `head` (between the eyes) and `hand`: where they are in that drawing, from 0 to 1.
 */
export type Pose = { name: string; head: Point; hand: Point };

const captain = (name: string, head: Point, hand: Point, look: Partial<AvatarConfig>) => ({ look: parseAvatar(look), pose: { name, head, hand } });

/** The six captains of the validated art. */
export const CREW = {
  kaito: captain("kaito", [0.24, 0.265], [0.7, 0.66], { base: "male", skin: "bronze", hair: "locs", hairColor: "vermilion", outfit: "captain", outfitColor: "indigo", marks: "both", eyepatch: "on" }),
  akane: captain("akane", [0.235, 0.25], [0.72, 0.66], { base: "female", skin: "warm", hair: "signature", hairColor: "ink", outfit: "captain", outfitColor: "vermilion" }),
  genzo: captain("genzo", [0.27, 0.27], [0.74, 0.68], { base: "male", skin: "bronze", face: "two", age: "aged", hair: "none", beard: "full", hairColor: "ash", outfit: "shirt", outfitColor: "ivory", marks: "brow" }),
  mori: captain("mori", [0.645, 0.265], [0.31, 0.6], { base: "male", skin: "ivory", hair: "second", hairColor: "ink", outfit: "captain", outfitColor: "carbon", eyepatch: "on" }),
  suzu: captain("suzu", [0.225, 0.253], [0.74, 0.66], { base: "female", skin: "ebony", face: "four", hair: "locs", hairColor: "umber", outfit: "noragi", outfitColor: "teal", implant: "on" }),
  renji: captain("renji", [0.645, 0.288], [0.28, 0.6], { base: "male", skin: "warm", face: "one", hair: "signature", hairColor: "vermilion", outfit: "noragi", outfitColor: "indigo", marks: "cheek" }),
};

/** By look: only these six have a drawing of their own. */
export const POSES = new Map(Object.values(CREW).map(({ look, pose }) => [JSON.stringify(look), pose]));

