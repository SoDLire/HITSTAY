import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { AvatarConfig } from "@/avatar/config";
import { silhouetteOf } from "@/avatar/PirateAvatar";
import type { Power } from "@/hitstay/gauge";
import { isStill } from "./motion";
import { rimAt, SIGNATURE_MS, SIGNATURES, type Layer, type Pose } from "./signatures";

const ART = "/assets/powers";
/** Of the light on the contour: it has no curve of its own. */
const STEPS = 16;

const placed = ({ x, y, size, wide, turn }: Pose, isFlipped: boolean, way: number): string =>
  `translate(${(x * way * 100).toFixed(1)}cqw, ${(-y * 100).toFixed(1)}cqw) rotate(${-turn}deg) scale(${(size * wide * (isFlipped ? -1 : 1)).toFixed(3)}, ${size.toFixed(3)})`;

const framesOf = ({ poses, isFlipped, isInwards }: Layer, isOnRight: boolean): Keyframe[] => {
  const first = poses[0];
  const way = isInwards && isOnRight ? -1 : 1;
  return [
    { offset: 0, opacity: 0, transform: placed(first, isFlipped, way) },
    ...poses.map((pose) => ({ offset: pose.at / SIGNATURE_MS, opacity: pose.opacity, transform: placed(pose, isFlipped, way), easing: "ease-in-out" })),
  ];
};

/** The contour of the captain, lit by the power: their silhouette, a little larger, behind them. A filter would freeze the table. */
const RIM: Keyframe[] = Array.from({ length: STEPS + 1 }, (_, i) => ({ offset: i / STEPS, opacity: i === STEPS ? 0 : rimAt((i / STEPS) * SIGNATURE_MS) }));

/** Decoded before anyone uses a power: the painted table would freeze for half a second. */
export function usePaintedArt(powers: readonly Power[]): void {
  const wanted = [...new Set(powers.flatMap((power) => SIGNATURES[power].layers.map(({ art }) => art)))].join(" ");
  const kept = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    kept.current = wanted.split(" ").filter(Boolean).map((art) => Object.assign(new Image(), { src: `${ART}/${art}.webp` }));
    // A drawing that does not come only costs its own layer.
    kept.current.forEach((image) => { image.decode().catch(() => undefined); });
  }, [wanted]);
}

const maskOf = (look: AvatarConfig, colour: string): CSSProperties => {
  const silhouette = silhouetteOf(look);
  return { background: colour, maskImage: silhouette, WebkitMaskImage: silhouette };
};

/** The painted table only: what stays around a captain while their power is still acting. */
export const PaintedAura = ({ power, look }: { power: Power; look: AvatarConfig }) => <div className="signature lasting" aria-hidden="true"><b style={maskOf(look, SIGNATURES[power].colour)} /></div>;

/** The painted table only: plays once, when it appears, behind the captain who uses a power. The scene in three dimensions draws its own. */
export function PaintedSignature({ power, look, isOnRight }: { power: Power; look: AvatarConfig; /** Of the table. */ isOnRight: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { colour, layers } = SIGNATURES[power];
  useLayoutEffect(() => {
    const element = root.current;
    if (!element || isStill(element)) return;
    const timing = { duration: SIGNATURE_MS, fill: "both" } as const;
    const pictures = [...element.querySelectorAll("i"), ...(element.nextElementSibling?.querySelectorAll("i") ?? [])];
    const runs = [...layers.filter(({ isLight }) => !isLight), ...layers.filter(({ isLight }) => isLight)].map((layer, i) => pictures[i].animate(framesOf(layer, isOnRight), timing));
    element.querySelectorAll("b").forEach((rim) => runs.push(rim.animate(RIM, timing)));
    return () => runs.forEach((run) => run.cancel());
  }, [layers, isOnRight]);
  const rim = maskOf(look, colour);
  const pictureOf = ({ art, tint }: Layer, i: number) => <i key={i} className={tint ? "tinted" : undefined} style={(tint ? { "--art": `url(${ART}/${art}.webp)`, background: tint } : { backgroundImage: `url(${ART}/${art}.webp)` }) as CSSProperties} />;
  return (
    <>
      <div ref={root} className="signature" aria-hidden="true"><span>{layers.filter(({ isLight }) => !isLight).map(pictureOf)}</span><b className="glow" style={rim} /><b style={rim} /></div>
      <div className="signature light" aria-hidden="true"><span>{layers.filter(({ isLight }) => isLight).map(pictureOf)}</span></div>
    </>
  );
}
