import { parseAvatar, type AvatarConfig } from "./config";
import { POSES, type Pose } from "./crew";
import DRAWN from "./leans.json";
import { avatarLayers, DRAWN_CLOTH, type AvatarLayer } from "./layers";

const ROOT = "/assets/avatar/pose";
/** Size of every leaning drawing. */
export const LEAN_WIDTH = 1248;
export const LEAN_HEIGHT = 1024;

/**
 * A captain leaning over the table. `body` goes behind the rail and `arm` over it: same drawing, cut by `armMask`.
 * `head`: the layers of the editor, all drawn in one square laid at `headBox` (left, top and width, in percent).
 */
type Drawing = {
  pose: Pose;
  /** The centre of what is announced: clear of the face, of the fingers and of the title of the screen. */
  say: Pose["head"];
  body: string[];
  arm: string[];
  armMask: string | null;
  head: AvatarLayer[];
  headBox: number[] | null;
};
/** `isMirrored`: the portrait and the drawings are shown turned over. `pose` and `say` are where things are seen, once they are. */
export type Lean = Drawing & { isMirrored: boolean };

type Drawn = { head: number[]; hand: number[]; box: number[] };
const NEUTRAL: Record<string, Drawn> = DRAWN;

/** Looking and reaching to the left. Two captains of the crew have such a drawing of their own; any other look is dressed over a neutral one. */
function drawingOf(look: AvatarConfig, isAtEnd: boolean): Drawing {
  const say = isAtEnd ? ([0.32, 0.08] as const) : ([1.08, 0.16] as const);
  const own = POSES.get(JSON.stringify(look));
  // The four others reach to the right with a face that looks to the left: at any seat, one of the two would leave the table.
  if (own && own.hand[0] < own.head[0]) return { pose: own, say, body: [`${ROOT}/${own.name}-body.webp`], arm: [`${ROOT}/${own.name}-arm.webp`], armMask: null, head: [], headBox: null };
  const name = `${look.base}-${look.outfit}-left`;
  const { head, hand, box } = NEUTRAL[name];
  const files = [`${ROOT}/${name}-${look.skin}.webp`];
  if (DRAWN_CLOTH[look.outfit] !== look.outfitColor) files.push(`${ROOT}/${name}-cloth-${look.outfitColor}.webp`);
  return {
    pose: { name, head: [head[0], head[1]], hand: [hand[0], hand[1]] },
    say,
    body: files,
    arm: files,
    armMask: `${ROOT}/${name}-arm.webp`,
    head: avatarLayers(look).filter(({ slot }) => slot !== "body" && slot !== "cloth"),
    headBox: box,
  };
}

const turnedOver = ([x, y]: Pose["head"]) => [1 - x, y] as const;

/** From there on, `side` is the end of the table: what is said goes towards the middle. */
const END = 0.6;

/** Every captain faces the middle of the table and reaches for it. `side`: from -1, the left end of the table, to 1. */
export function leanOf(input: AvatarConfig, side: number): Lean {
  const drawing = drawingOf(parseAvatar(input), Math.abs(side) >= END);
  // Every portrait is drawn looking to the left: on that side of the table, it would turn its back on everyone.
  if (side >= 0) return { ...drawing, isMirrored: false };
  const { pose, say } = drawing;
  return { ...drawing, isMirrored: true, say: turnedOver(say), pose: { ...pose, head: turnedOver(pose.head), hand: turnedOver(pose.hand) } };
}
