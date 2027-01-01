import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PerspectiveCamera, type Group } from "three";
import type { AvatarConfig } from "@/avatar/config";
import { Cabin } from "./Cabin";
import { Game } from "./Game";
import { openingOf, shapeOf, type Frame } from "./layout";
import { mood, TIGHTER } from "@/ui/mood";
import { covers, shown, status, useCell, type Shown } from "./link";
import { DENSITIES, FRESH, paceAfter, type Pace } from "./pace";
import { STAGE } from "./stage";
import { SMALL_SCREEN } from "./textures";
import { useMotion } from "./useMotion";

/** The frame rate is measured over the first. The very first frames say nothing: the page is still settling down. */
const WINDOW_S = 1.5;
const WARM_UP_S = 2;
/** Longer than this, the tab was hidden: it says nothing about the device. */
const HIDDEN_S = 0.5;

function canDraw(): boolean {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

/** The view stays where it is, and only tightens a little around an all-in: the words of the page follow (useStaging.ts). The table is framed in `frame`, and the room goes on around it, under the title and the hand. */
function Eye({ frame }: { frame: Frame }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const shape = shapeOf(frame);
    camera.position.set(...shape.eye);
    camera.lookAt(...shape.aim);
    camera.fov = (Math.atan(openingOf(shape, frame)) * 360) / Math.PI;
    camera.setViewOffset(frame.width, frame.height, -frame.x, -frame.y, size.width, size.height);
    invalidate();
  }, [camera, frame, size, invalidate]);
  useMotion(() => {
    const zoom = 1 + TIGHTER * mood.tension;
    if (!(camera instanceof PerspectiveCamera) || camera.zoom === zoom) return;
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  });
  return null;
}

/** Shown once the graphics card has prepared every material, all at the same time: one after the other, the page would freeze. */
function Prepared({ children }: { children: ReactNode }) {
  const root = useRef<Group>(null);
  const { gl, camera, scene } = useThree();
  useLayoutEffect(() => {
    const group = root.current;
    if (!group) return;
    let isCurrent = true;
    group.visible = false;
    const open = () => {
      if (!isCurrent) return;
      group.visible = true;
      // Two frames behind the curtain: every picture has reached the graphics card.
      requestAnimationFrame(() => requestAnimationFrame(() => { if (isCurrent && status.get() === "loading") status.set("ready"); }));
    };
    gl.compileAsync(group, camera, scene).then(open, open);
    return () => {
      isCurrent = false;
      if (status.get() === "ready") status.set("loading");
    };
  }, [gl, camera, scene]);
  return <group ref={root}>{children}</group>;
}

/** Keeps the game playable on any device. */
function Watch({ pace, onPace }: { pace: Pace; onPace: (next: Pace) => void }) {
  const seen = useRef({ time: -WARM_UP_S, frames: 0 });
  useFrame((_, delta) => {
    const own = seen.current;
    if (delta > HIDDEN_S) return;
    own.time += delta;
    if (own.time > 0) own.frames += 1;
    if (own.time < WINDOW_S) return;
    const next = paceAfter(pace, own.frames / own.time);
    seen.current = { time: 0, frames: 0 };
    if (next.isTooSlow) fail("too slow");
    else if (next !== pace) onPace(next);
  });
  return null;
}

function fail(why: string) {
  console.warn("The painted table takes over:", why);
  status.set("failed");
}

/** Nobody plays yet: everything that will be needed is on the table, behind the curtain. */
function rehearsalOf(looks: AvatarConfig[]): Shown {
  const isUnderHud = !window.matchMedia(SMALL_SCREEN).matches;
  return {
    deal: 0, turn: 0, round: 0, limit: 8, deckCount: 35, pot: 40, isAnte: false, flights: [], landing: 0, isOpen: false, isSettled: false, hold: 0, payTime: 0, isLate: true, still: false, isLive: false,
    frame: { x: 0, y: 0, width: window.innerWidth, height: isUnderHud ? window.innerHeight : Math.min(window.innerHeight, window.innerWidth * 1.1), isUnderHud },
    seats: looks.map((look, i) => ({ id: `rehearsal-${i}`, look, cards: [{ key: "hole-0", value: null, isTurned: false, order: null, isExtra: false }], isOut: false, isActive: true, isWinner: false, isActing: true, allInAt: null, power: null, powerAt: null, isLasting: false, isSecret: false })),
  };
}

/** The table in three dimensions, under every screen of a game. `looks`: who is about to sit down, in order; null when nobody is. */
export function World({ isOn, looks }: { isOn: boolean; looks: AvatarConfig[] | null }) {
  const state = useCell(status);
  const played = useCell(shown);
  const rehearsal = useMemo(() => looks && rehearsalOf(looks), [looks]);
  // While the device goes to the first captain, or a look is being drawn, nobody plays: the table stays set as it was.
  const [last, setLast] = useState<Shown | null>(null);
  const current = played ?? rehearsal;
  if (current && current !== last) setLast(current);
  const [pace, setPace] = useState(FRESH);
  const [shadow] = useState(() => (window.matchMedia(SMALL_SCREEN).matches ? 2048 : 4096));
  useEffect(() => { if (!canDraw()) fail("no graphics card"); }, []);
  useEffect(() => {
    if (isOn) return;
    shown.set(null);
    // Nothing moves any more off screen: the next game must not start in the dark of this one.
    STAGE.uHush.value = 0;
  }, [isOn]);
  const isCovering = isOn && state === "ready" && played !== null && played.isLive;
  useLayoutEffect(() => { covers.set(isCovering); return () => covers.set(false); }, [isCovering]);
  if (state === "failed") return null;
  const view = current ?? last;
  const frameloop = isCovering ? (played.still ? "demand" : "always") : state === "ready" ? "never" : "always";
  return (
    <div className={isCovering ? "world on" : "world"} aria-hidden="true">
      <Canvas
        shadows="percentage" flat frameloop={frameloop} dpr={[0.5, DENSITIES[pace.step]]} camera={{ manual: true, near: 0.1, far: 60 }}
        gl={{ powerPreference: "high-performance" }} onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", () => fail("context lost"))}
      >
        {/* Only asked where its shadows fall: `stage.ts` decides of every colour. */}
        <spotLight position={STAGE.uLamp.value} angle={0.74} penumbra={0} decay={0} intensity={Math.PI} castShadow shadow-mapSize={[shadow, shadow]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-near={2} shadow-camera-far={12} />
        {view && <Eye frame={view.frame} />}
        <Suspense fallback={null}>
          {view && (
            <Prepared>
              <Cabin frame={view.frame} />
              <Game view={view} isRehearsal={view.deal === 0} />
            </Prepared>
          )}
        </Suspense>
        {isCovering && !played.still && <Watch pace={pace} onPace={setPace} />}
      </Canvas>
    </div>
  );
}
