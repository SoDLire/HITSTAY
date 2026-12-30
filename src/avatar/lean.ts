import { parseAvatar, type AvatarConfig } from "./config";
import { CREW, POSES, type Pose } from "./crew";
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
export type Lean = {
  pose: Pose;
  body: string[];
  arm: string[];
  armMask: string | null;
  head: AvatarLayer[];
  headBox: number[] | null;
};

type Drawn = { head: number[]; hand: number[]; box: number[] };
const NEUTRAL: Record<string, Drawn> = DRAWN;

/** Clear of the face and of the title of the screen, above whoever sits in the middle. `side`: from -1, the left end of the table, to 1. */
function sayAt(side: number): Pose["say"] {
  if (Math.abs(side) >= 0.6) return side < 0 ? [0.68, 0.08] : [0.32, 0.08];
  if (Math.abs(side) < 0.1) return [-0.16, 0.18]; // right under the title
  return side <= 0 ? [-0.08, 0.16] : [1.08, 0.16];
}

/** Where the six captains of the crew sit when they play together, in the order of `CREW`: their drawings were made for there. */
const HOMES = Object.values(CREW).map(({ pose }, index, all) => ({ pose, side: (2 * index + 1) / all.length - 1 }));
const isHome = (pose: Pose, side: number) => HOMES.some((home) => home.pose === pose && Math.abs(home.side - side) < 0.1);

/** Every arm reaches towards the middle of the table. The crew has drawings of its own; any other look is dressed over a neutral one. */
export function leanOf(input: AvatarConfig, side: number): Lean {
  const look = parseAvatar(input);
  const own = POSES.get(JSON.stringify(look));
  const atHome = own && isHome(own, side);
  const isInward = own && own.hand[0] > own.head[0] === side <= 0;
  if (own && (atHome || isInward)) return { pose: atHome ? own : { ...own, say: sayAt(side) }, body: [`${ROOT}/${own.name}-body.webp`], arm: [`${ROOT}/${own.name}-arm.webp`], armMask: null, head: [], headBox: null };
  const name = `${look.base}-${look.outfit}-${side <= 0 ? "right" : "left"}`;
  const { head, hand, box } = NEUTRAL[name];
  const files = [`${ROOT}/${name}-${look.skin}.webp`];
  if (DRAWN_CLOTH[look.outfit] !== look.outfitColor) files.push(`${ROOT}/${name}-cloth-${look.outfitColor}.webp`);
  return {
    pose: { name, head: [head[0], head[1]], hand: [hand[0], hand[1]], say: sayAt(side) },
    body: files,
    arm: files,
    armMask: `${ROOT}/${name}-arm.webp`,
    head: avatarLayers(look).filter(({ slot }) => slot !== "body" && slot !== "cloth"),
    headBox: box,
  };
}
