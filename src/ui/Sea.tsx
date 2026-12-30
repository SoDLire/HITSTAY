"use client";

import { useEffect, useRef, useState } from "react";
import { mood } from "./mood";
import { FRAGMENT, VERTEX } from "./seaShader";

const STORM = "/assets/table/storm.webp";
/** Seen through panes, a drawn sea does not need more, and phones thank us. */
const FRAME_MS = 1000 / 30;
const WIDTH_MAX = 1440;
/** The cabin overflows a phone held upright: pixels it does not show are not worth drawing. */
const SCREENS_MAX = 1.75;
/** Browsers do not always admit they draw without a graphics card: too many slow frames, and the painted sea comes back. */
const SLOW_MS = 66;
const SLOW_FRAMES_MAX = 24;
/** Longer than this, the tab was hidden: it says nothing about the device. */
const HIDDEN_MS = 500;
const EASE_MS = 2200;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/** Returns a function that draws one frame, or null when this device cannot. */
function createSea(canvas: HTMLCanvasElement, storm: HTMLImageElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  const program = gl?.createProgram();
  const vertex = gl && compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = gl && compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!gl || !program || !vertex || !fragment) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("The sea could not be drawn:", gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, storm);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  const [time, swell, flash] = ["time", "swell", "flash"].map((name) => gl.getUniformLocation(program, name));
  return (seconds: number, roughness: number, light: number) => {
    const width = Math.round(Math.min(WIDTH_MAX, canvas.clientWidth, window.innerWidth * SCREENS_MAX));
    const height = Math.round(width * 928 / 1664);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    gl.uniform1f(time, seconds);
    gl.uniform1f(swell, roughness);
    gl.uniform1f(flash, light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/** Lightning: a hard flash, a short dark, then a slower echo. */
function flashAt(elapsed: number, fade: number): number {
  if (elapsed < 0 || elapsed > fade * 5) return 0;
  const echo = elapsed > 170 ? 0.7 * Math.exp(-(elapsed - 170) / fade) : 0;
  return elapsed < 90 ? 1 : echo;
}

/** Far lightning comes and goes by itself; the one of an all-in is stronger, and lights the whole table. */
const STRIKE_FADE_MS = 240;
/** A raise is answered by lightning that lasts as long as its chips fly. */
const RAISE_FADE_MS = 1_600;
const DISTANT = { every: 6_400, light: 0.75, fade: 620 };

/** `onReady` tells that the painted window can give way to the live one. */
export function Sea({ still, onReady }: { still: boolean; onReady: (isReady: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [draw, setDraw] = useState<ReturnType<typeof createSea>>(null);
  useEffect(() => {
    let isCurrent = true;
    const image = new Image();
    image.src = STORM;
    image.decode().then(() => { if (isCurrent && canvas.current) setDraw(() => createSea(canvas.current!, image)); }).catch((error: unknown) => console.error("The sea stays painted:", error));
    return () => { isCurrent = false; };
  }, []);
  useEffect(() => {
    const element = canvas.current;
    if (!element || !draw) return;
    onReady(true);
    let frame = 0;
    const lost = (event: Event) => { event.preventDefault(); cancelAnimationFrame(frame); setDraw(null); onReady(false); };
    element.addEventListener("webglcontextlost", lost);
    const START_S = 40;
    if (still) {
      const once = () => draw(START_S, mood.swell, DISTANT.light);
      once();
      window.addEventListener("resize", once);
      return () => { window.removeEventListener("resize", once); element.removeEventListener("webglcontextlost", lost); };
    }
    let last = performance.now();
    let seconds = START_S;
    let roughness = mood.swell;
    let slowFrames = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const elapsed = now - last;
      if (elapsed < FRAME_MS - 2) return;
      last = now;
      if (elapsed < HIDDEN_MS) slowFrames = Math.max(0, slowFrames + (elapsed > SLOW_MS ? 1 : -1));
      if (slowFrames > SLOW_FRAMES_MAX) {
        cancelAnimationFrame(frame);
        return onReady(false);
      }
      const step = Math.min(elapsed, 100);
      roughness += (mood.swell - roughness) * (1 - Math.exp(-step / EASE_MS));
      seconds += (step / 1000) * (1 + roughness * 0.8);
      element.parentElement?.style.setProperty("--swell", roughness.toFixed(2));
      draw(seconds, roughness, Math.max(flashAt(now - mood.struckAt, STRIKE_FADE_MS), DISTANT.light * Math.max(flashAt(now - mood.raisedAt, RAISE_FADE_MS), flashAt(now % DISTANT.every, DISTANT.fade))));
    };
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); element.removeEventListener("webglcontextlost", lost); };
  }, [still, onReady, draw]);
  return <canvas ref={canvas} className="live-sea" />;
}
