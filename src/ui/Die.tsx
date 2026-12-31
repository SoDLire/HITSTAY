"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { seenFaces, type SeenFace } from "./dieShape";

export const ROLL_MS = 1_350;
const TURNS = 5.2 * Math.PI;
/** The canvas is wider than the die: it comes rolling from the left. */
const WIDE = 4.2;
const HIGH = 2.2;
const INK = "#14110f";
const LIGHT = [-0.42, 0.68, 0.6];
/** Three flat tones: lit, side, shadow. */
const IVORY = ["#f1e8cf", "#dccfa9", "#a99873"];
const BRASS = ["#c39d49", "#98762f", "#66501f"];

function drawFace(g: CanvasRenderingContext2D, face: SeenFace, size: number, font: string) {
  const light = face.normal[0] * LIGHT[0] + face.normal[1] * LIGHT[1] + face.normal[2] * LIGHT[2];
  const tone = light > 0.55 ? 0 : light > 0.12 ? 1 : 2;
  const trace = (inset: number) => {
    g.beginPath();
    for (const p of face.points) g.lineTo((p[0] * inset + face.centre[0] * (1 - inset)) * size, -(p[1] * inset + face.centre[1] * (1 - inset)) * size);
    g.closePath();
  };
  trace(1);
  g.fillStyle = BRASS[tone];
  g.fill();
  g.lineWidth = size * 0.045;
  g.stroke();
  trace(0.8);
  g.fillStyle = IVORY[tone];
  g.fill();
  g.lineWidth = size * 0.028;
  g.stroke();
  if (face.normal[2] < 0.3) return;
  g.save();
  g.transform(face.right[0], -face.right[1], -face.up[0], face.up[1], face.centre[0] * size, -face.centre[1] * size);
  g.fillStyle = INK;
  g.font = `700 ${size * (face.value > 9 ? 0.77 : 1.06)}px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(face.value), 0, 0);
  g.restore();
}

/** Two bounces that die out, then the table. */
function heightAt(progress: number): number {
  if (progress < 0.4) return Math.sin((progress / 0.4) * Math.PI) * 0.62 + (0.4 - progress) * 0.6;
  if (progress < 0.66) return Math.sin(((progress - 0.4) / 0.26) * Math.PI) * 0.24;
  if (progress < 0.8) return Math.sin(((progress - 0.66) / 0.14) * Math.PI) * 0.06;
  return 0;
}

function drawRoll(canvas: HTMLCanvasElement, limit: number, progress: number, font: string) {
  const g = canvas.getContext("2d");
  if (!g) return;
  const die = canvas.height / HIGH;
  const size = (die / 2) * 0.96;
  const left = (1 - progress) ** 2.6;
  const x = canvas.width / 2 - left * die * 1.9;
  const y = canvas.height / 2;
  const height = heightAt(progress) * die;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = `rgba(8, 11, 18, ${0.5 - 0.3 * Math.min(1, height / die)})`;
  g.beginPath();
  g.ellipse(x + height * 0.25, y + die * 0.44, die * (0.44 + height / die / 5), die * 0.13, 0, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.translate(x, y - height);
  g.strokeStyle = INK;
  g.lineJoin = "round";
  for (const face of seenFaces(limit, left * TURNS)) drawFace(g, face, size, font);
  g.restore();
}

/** The limit is thrown at the start of each round: the die rolls in and lands on the real one. */
export function Die({ lang, limit, isThrown: isNew, isElsewhere, calm }: { lang: Lang; limit: number; isThrown: boolean; /** The scene in three dimensions throws it. */ isElsewhere: boolean; calm: boolean }) {
  const [isThrown, setIsThrown] = useState(isNew);
  // Thrown once: if the scene gives up in the middle of the round, it does not roll again.
  if (isElsewhere && isThrown) setIsThrown(false);
  const [isRolling, setIsRolling] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (calm || !isThrown || !element) return setIsRolling(false);
    setIsRolling(true);
    const box = element.getBoundingClientRect();
    const density = Math.min(2, window.devicePixelRatio);
    Object.assign(element, { width: Math.round(box.width * density), height: Math.round(box.height * density) });
    const font = getComputedStyle(element).fontFamily;
    const start = performance.now();
    let frame = requestAnimationFrame(function roll(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / ROLL_MS));
      drawRoll(element, limit, progress, font);
      if (progress < 1) frame = requestAnimationFrame(roll);
      else setIsRolling(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [limit, calm, isThrown]);

  return (
    <div className={isRolling ? "die rolling" : "die"} aria-label={`${COPY[lang].limit} ${limit}`}>
      <strong style={{ "--digits": String(limit).length } as CSSProperties} className={!calm && isThrown && !isRolling ? "landed" : undefined}>{limit}</strong>
      {!calm && isThrown && <canvas ref={canvas} aria-hidden="true" style={{ width: `${WIDE * 100}%`, aspectRatio: `${WIDE} / ${HIGH}` }} />}
      <small>{COPY[lang].limit}</small>
    </div>
  );
}
