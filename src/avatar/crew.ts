import type { Power } from "@/hitstay/gauge";
import { parseAvatar, type AvatarConfig } from "./config";

const captain = (look: Partial<AvatarConfig>) => ({ look: parseAvatar(look) });

/** The six captains of the validated art. */
export const CREW = {
  kaito: captain({ base: "male", skin: "bronze", hair: "locs", hairColor: "vermilion", outfit: "captain", outfitColor: "indigo", marks: "both", eyepatch: "on" }),
  akane: captain({ base: "female", skin: "warm", hair: "signature", hairColor: "ink", outfit: "captain", outfitColor: "vermilion" }),
  genzo: captain({ base: "male", skin: "bronze", face: "two", age: "aged", hair: "none", beard: "full", hairColor: "ash", outfit: "shirt", outfitColor: "ivory", marks: "brow" }),
  mori: captain({ base: "male", skin: "ivory", hair: "second", hairColor: "ink", outfit: "captain", outfitColor: "carbon", eyepatch: "on" }),
  suzu: captain({ base: "female", skin: "ebony", face: "four", hair: "locs", hairColor: "umber", outfit: "noragi", outfitColor: "teal", implant: "on" }),
  renji: captain({ base: "male", skin: "warm", face: "one", hair: "signature", hairColor: "vermilion", outfit: "noragi", outfitColor: "indigo", marks: "cheek" }),
};

/** Who takes the seats nobody sits on, in this order. Each of them has a power of their own. */
export const BOTS: { name: string; avatar: AvatarConfig; power: Power }[] = [
  { name: "Akane", avatar: CREW.akane.look, power: "falseDeal" },
  { name: "Genzo", avatar: CREW.genzo.look, power: "veteran" },
  { name: "Mori", avatar: CREW.mori.look, power: "lastWord" },
  { name: "Suzu", avatar: CREW.suzu.look, power: "lookout" },
  { name: "Renji", avatar: CREW.renji.look, power: "countercurrent" },
];
