import { use, useRef } from "react";
import { CustomBlending, MathUtils, type Group, type Sprite, type SpriteMaterial } from "three";
import { ALL_IN } from "@/ui/motion";
import { Halo, ORDER } from "./Halo";
import type { Point } from "./layout";
import { splashTexture } from "./surfaces";
import { useMotion } from "./useMotion";

/** Of the splash, as it is drawn. */
const SPLASH = { width: 3, height: 2 };

/** 0 before `from`, 1 after `to`, in milliseconds of the sequence. */
const during = (time: number, from: number, to: number): number => MathUtils.smoothstep(time, from, to);

/** Behind a captain who bets their last chip: a light, then vermilion ink thrown on the night, which dissolves once the chips have landed. Plays once, when it appears. */
export function AllInInk({ at, size }: { at: Point; size: number }) {
  const map = use(splashTexture());
  const root = useRef<Group>(null);
  const light = useRef<Sprite>(null);
  const ink = useRef<Sprite>(null);
  const time = useRef(0);
  useMotion((_, delta) => {
    if (!root.current || !light.current || !ink.current || time.current > ALL_IN.length) return;
    time.current += delta * 1000;
    const now = time.current;
    const leaving = during(now, ALL_IN.impact, ALL_IN.length);
    const thrown = 1 - (1 - during(now, 60, ALL_IN.word + 120)) ** 2;
    root.current.visible = now < ALL_IN.length;
    (light.current.material as SpriteMaterial).opacity = during(now, 0, ALL_IN.word) * (1 - leaving);
    (ink.current.material as SpriteMaterial).opacity = thrown * (1 - leaving) * 0.95;
    const spread = 0.45 + 0.55 * thrown + 0.12 * leaving;
    ink.current.scale.set(SPLASH.width * spread, SPLASH.height * spread, 1);
  });
  return (
    <group ref={root} position={at} scale={size} visible={false}>
      <Halo ref={light} scale={3.8} color="#ffb04a" opacity={0} isBehind />
      {/* Ink hides what is behind it, and still has to be there before the captains: blended, without being drawn last. */}
      <sprite ref={ink} renderOrder={ORDER.halo}><spriteMaterial map={map} opacity={0} transparent={false} depthWrite={false} blending={CustomBlending} /></sprite>
    </group>
  );
}
