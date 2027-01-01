import { useThree } from "@react-three/fiber";
import { use, useLayoutEffect, useRef } from "react";
import { AdditiveBlending, CustomBlending, MathUtils, type Group, type Sprite, type SpriteMaterial } from "three";
import { POWERS, type Power } from "@/hitstay/gauge";
import { poseAt, SIGNATURE_MS, SIGNATURES, type Layer } from "@/ui/signatures";
import { ORDER } from "./Halo";
import { BUST, type Point } from "./layout";
import { powerTexture } from "./surfaces";
import { useMotion } from "./useMotion";

function Drawn({ layer }: { layer: Layer }) {
  const map = use(powerTexture(layer.art, layer.isFlipped));
  return (
    <sprite renderOrder={layer.isLight ? ORDER.captain + 1 : ORDER.halo} visible={false}>
      <spriteMaterial map={map} color={layer.tint} opacity={0} transparent={false} depthTest={!layer.isLight} depthWrite={false} blending={layer.isLight ? AdditiveBlending : CustomBlending} />
    </sprite>
  );
}

/** Straight behind the captain who uses a power: it stays there when the camera moves. Plays once, when it appears. */
export function Signature({ power, at, size }: { power: Power; at: Point; size: number }) {
  const root = useRef<Group>(null);
  const time = useRef(0);
  const { layers } = SIGNATURES[power];
  useMotion((_, delta) => {
    if (!root.current || time.current > SIGNATURE_MS) return;
    time.current += delta * 1000;
    layers.forEach((layer, i) => {
      const sprite = root.current!.children[i] as Sprite;
      const pose = poseAt(layer, time.current);
      const material = sprite.material as SpriteMaterial;
      sprite.visible = pose.opacity > 0.01 && time.current < SIGNATURE_MS;
      sprite.position.set((layer.isInwards && at[0] > 0 ? -pose.x : pose.x) * BUST.size, pose.y * BUST.size, i * 0.01);
      sprite.scale.set(pose.size * pose.wide * BUST.size, pose.size * BUST.size, 1);
      material.opacity = pose.opacity;
      material.rotation = pose.turn * MathUtils.DEG2RAD;
    });
  });
  return <group ref={root} position={at} scale={size}>{layers.map((layer, i) => <Drawn key={i} layer={layer} />)}</group>;
}

/** The drawings of the powers at this table, sent to the graphics card before anyone uses one: the table would freeze. */
export function SignaturesReady({ powers }: { powers: readonly Power[] }) {
  const gl = useThree((state) => state.gl);
  const pictures = POWERS.filter((power) => powers.includes(power)).flatMap((power) => SIGNATURES[power].layers).map(({ art, isFlipped }) => powerTexture(art, isFlipped));
  const ready = pictures.map((picture) => use(picture));
  useLayoutEffect(() => ready.forEach((picture) => gl.initTexture(picture)));
  return null;
}
