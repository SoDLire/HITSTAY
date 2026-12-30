import type { Lang } from "@/hitstay/types";

/** Every choice a captain can make. Ids are stored in rooms and in the browser: rename with care. */
export const AVATAR_OPTIONS = {
  base: ["male", "female"],
  skin: ["ivory", "warm", "bronze", "ebony"],
  face: ["one", "two", "three", "four"],
  age: ["young", "aged"],
  hair: ["signature", "second", "locs", "none"],
  hairColor: ["ink", "umber", "ash", "gold", "vermilion"],
  beard: ["none", "goatee", "full"],
  outfit: ["noragi", "captain", "shirt"],
  outfitColor: ["indigo", "vermilion", "carbon", "ivory", "teal"],
  marks: ["none", "cheek", "brow", "both"],
  headwear: ["none", "tricorne", "bandana"],
  eyepatch: ["off", "on"],
  implant: ["off", "on"],
} as const;

export type AvatarField = keyof typeof AVATAR_OPTIONS;
export type AvatarConfig = { [K in AvatarField]: (typeof AVATAR_OPTIONS)[K][number] };

export const AVATAR_FIELDS = Object.keys(AVATAR_OPTIONS) as AvatarField[];

export const DEFAULT_AVATAR: AvatarConfig = {
  base: "male",
  skin: "warm",
  face: "three",
  age: "young",
  hair: "signature",
  hairColor: "ink",
  beard: "none",
  outfit: "noragi",
  outfitColor: "indigo",
  marks: "none",
  headwear: "none",
  eyepatch: "off",
  implant: "off",
};

/** Beards were only drawn for the male bust. */
export function isAvailable(config: AvatarConfig, field: AvatarField, value: string): boolean {
  return field !== "beard" || value === "none" || config.base === "male";
}

/** Trust boundary: unknown fields are dropped and unknown values fall back to the default. */
export function parseAvatar(input: unknown): AvatarConfig {
  const source = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const entries = AVATAR_FIELDS.map((field) => {
    const allowed: readonly string[] = AVATAR_OPTIONS[field];
    const value = Object.hasOwn(source, field) ? source[field] : undefined;
    return [field, typeof value === "string" && allowed.includes(value) ? value : DEFAULT_AVATAR[field]];
  });
  const config = Object.fromEntries(entries) as AvatarConfig;
  return isAvailable(config, "beard", config.beard) ? config : { ...config, beard: "none" };
}

export function randomAvatar(rand: () => number = Math.random): AvatarConfig {
  const pick = (values: readonly string[]) => values[Math.floor(rand() * values.length)];
  const rare = (field: AvatarField) => (rand() < 0.3 ? pick(AVATAR_OPTIONS[field]) : DEFAULT_AVATAR[field]);
  return parseAvatar({
    ...Object.fromEntries(AVATAR_FIELDS.map((field) => [field, pick(AVATAR_OPTIONS[field])])),
    headwear: rare("headwear"),
    eyepatch: rare("eyepatch"),
    implant: rare("implant"),
  });
}

type Labels = { [K in AvatarField]: { title: string; values: Record<(typeof AVATAR_OPTIONS)[K][number], string> } };

const fr: Labels = {
  base: { title: "Base", values: { male: "Homme", female: "Femme" } },
  skin: { title: "Peau", values: { ivory: "Ivoire", warm: "Miel", bronze: "Bronze", ebony: "Ébène" } },
  face: { title: "Visage", values: { one: "Visage 1", two: "Visage 2", three: "Visage 3", four: "Visage 4" } },
  age: { title: "Âge", values: { young: "Jeune", aged: "Vieilli" } },
  hair: { title: "Coiffure", values: { signature: "Signature", second: "Alternative", locs: "Locks", none: "Rasé" } },
  hairColor: { title: "Couleur des cheveux", values: { ink: "Encre", umber: "Brun", ash: "Cendre", gold: "Or", vermilion: "Vermillon" } },
  beard: { title: "Barbe", values: { none: "Aucune", goatee: "Bouc", full: "Pleine" } },
  outfit: { title: "Tenue", values: { noragi: "Noragi rapiécé", captain: "Manteau de capitaine", shirt: "Chemise et harnais" } },
  outfitColor: { title: "Couleur du tissu", values: { indigo: "Indigo", vermilion: "Vermillon", carbon: "Carbone", ivory: "Ivoire", teal: "Mer" } },
  marks: { title: "Cicatrices", values: { none: "Aucune", cheek: "Balafre", brow: "Front", both: "Les deux" } },
  headwear: { title: "Couvre-chef", values: { none: "Aucun", tricorne: "Tricorne", bandana: "Bandana" } },
  eyepatch: { title: "Cache-œil", values: { off: "Sans", on: "Avec" } },
  implant: { title: "Implant", values: { off: "Sans", on: "Avec" } },
};

const en: Labels = {
  base: { title: "Base", values: { male: "Man", female: "Woman" } },
  skin: { title: "Skin", values: { ivory: "Ivory", warm: "Honey", bronze: "Bronze", ebony: "Ebony" } },
  face: { title: "Face", values: { one: "Face 1", two: "Face 2", three: "Face 3", four: "Face 4" } },
  age: { title: "Age", values: { young: "Young", aged: "Aged" } },
  hair: { title: "Hair", values: { signature: "Signature", second: "Alternate", locs: "Locs", none: "Shaved" } },
  hairColor: { title: "Hair colour", values: { ink: "Ink", umber: "Brown", ash: "Ash", gold: "Gold", vermilion: "Vermilion" } },
  beard: { title: "Beard", values: { none: "None", goatee: "Goatee", full: "Full" } },
  outfit: { title: "Outfit", values: { noragi: "Patched noragi", captain: "Captain coat", shirt: "Shirt and harness" } },
  outfitColor: { title: "Cloth colour", values: { indigo: "Indigo", vermilion: "Vermilion", carbon: "Carbon", ivory: "Ivory", teal: "Sea" } },
  marks: { title: "Scars", values: { none: "None", cheek: "Cheek", brow: "Forehead", both: "Both" } },
  headwear: { title: "Headwear", values: { none: "None", tricorne: "Tricorne", bandana: "Bandana" } },
  eyepatch: { title: "Eyepatch", values: { off: "Without", on: "With" } },
  implant: { title: "Implant", values: { off: "Without", on: "With" } },
};

export const AVATAR_LABELS: Record<Lang, Labels> = { en, fr };
