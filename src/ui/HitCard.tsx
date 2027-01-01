"use client";

import { useRef, type CSSProperties, type PointerEvent } from "react";
import { isStill, useDealt } from "./motion";

type Props = { value?: number | null; /** A −1 that a power makes count +1. */ isTurned?: boolean; onClick?: () => void; /** Printed above a card that the whole table sees. */ tag?: string; label?: string; /** Rank in the deal, for a card that comes from the deck. */ dealt?: number; /** It made the difference between two equal totals. */ isExtra?: boolean; style?: CSSProperties };

/** The card leans under the finger or the mouse, like a real one held by its edge. */
function lean(event: PointerEvent<HTMLElement>) {
  if (isStill(event.currentTarget)) return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--lean-y", `${((event.clientX - box.left) / box.width - 0.5) * 26}deg`);
  event.currentTarget.style.setProperty("--lean-x", `${((event.clientY - box.top) / box.height - 0.5) * -20}deg`);
}

function release(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--lean-y");
  event.currentTarget.style.removeProperty("--lean-x");
}

export function HitCard({ value, isTurned, onClick, tag, label, dealt, isExtra, style }: Props) {
  const card = useRef<HTMLElement>(null);
  useDealt(card, dealt);
  const hidden = value == null;
  const className = ["hit-card", hidden ? "back" : value < 0 ? "minus" : isTurned ? "turned" : "", tag ? "shown" : "", isExtra ? "extra" : ""].filter(Boolean).join(" ");
  const text = hidden ? "" : value < 0 ? `−${-value}` : isTurned ? `+${value}` : value;
  const faces = (
    <>
      <span className="flip">
        <span className="reverse" />
        <span className="face-up">{!hidden && <strong>{text}</strong>}</span>
      </span>
      {tag && <small className="tag">{tag}</small>}
    </>
  );
  if (!onClick) return <span ref={card} className={className} role="img" aria-label={hidden ? "?" : tag ? `${value}, ${tag}` : String(value)} style={style} onPointerMove={lean} onPointerLeave={release}>{faces}</span>;
  return <button ref={(node) => { card.current = node; }} type="button" className={className} aria-label={label} style={style} onClick={onClick} onPointerMove={lean} onPointerLeave={release}>{faces}</button>;
}
