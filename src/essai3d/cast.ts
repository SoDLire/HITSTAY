import type { AvatarConfig } from "@/avatar/config";
import { CREW } from "@/avatar/crew";
import { leanOf, type Lean } from "@/avatar/lean";
import type { Lens } from "./ModelCaptain";

export type Seated = { name: string; look: AvatarConfig; lean: Lean; cards: [number, number, number]; chips: number; model: string; lens: Lens };

/** Each captain leans the way their own drawing was made. */
const homeOf = (id: keyof typeof CREW) => (2 * Object.keys(CREW).indexOf(id) + 1) / 6 - 1;
const seated = (id: keyof typeof CREW, chips: number, cards: Seated["cards"], lens: Lens): Seated =>
  ({ name: id[0].toUpperCase() + id.slice(1), look: CREW[id].look, lean: leanOf(CREW[id].look, homeOf(id)), chips, cards, model: `/assets/essai-3d/${id}.glb`, lens });

/** From left to right. Suzu reaches to the right: next to the middle, her hand stays over the table. */
export const SEATS: Seated[] = [
  seated("kaito", 31, [1, 4, 3], [1.5, 1.6373, -0.025, 0.0017]),
  seated("akane", 24, [5, 2, 1], [1.5, 1.6075, 0.0089, 0.015]),
  seated("genzo", 42, [3, 3, -1], [1.5, 1.5128, -0.0374, 0.0291]),
  seated("suzu", 27, [2, 6, 1], [1.5, 1.5813, -0.0482, 0.0122]),
  seated("mori", 18, [5, -2, 4], [1.5, 1.6417, -0.0234, -0.0009]),
  seated("renji", 36, [4, 1, 2], [1.5, 1.5624, -0.0291, 0.0097]),
];
export const HAND = [1, 2, -1];
