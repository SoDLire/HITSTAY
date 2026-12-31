"use client";

import { useEffect, useState } from "react";
import { covers, useCell } from "@/table3d/link";
import { useStill } from "./motion";
import { Sea } from "./Sea";

/** Hung where the reference picture has them: left, top and width, in percent of the cabin (which is SHAPE times as wide as it is high). */
const LANTERNS = [{ id: 1, left: 14.9, top: 8, width: 6.8 }, { id: 2, left: 74.2, top: -13, width: 10.8 }] as const;
const SHAPE = 1664 / 928;
/** Height of the lantern for a width of 1. */
const LONG = 741 / 300;
const DUST = Array.from({ length: 16 }, (_, i) => ({ left: (i * 37 + 11) % 100, delay: -(i * 1.7), duration: 13 + (i % 5) * 3, size: 2 + (i % 3) }));
const PLANES = ["/assets/table/cabin-open.webp", "/assets/table/lantern.webp"];

/** The painted room only gives way once every plane that replaces it has arrived. */
function usePlanes(isDrawn: boolean): boolean {
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    if (!isDrawn) return;
    let isCurrent = true;
    const load = (src: string) => { const image = new Image(); image.src = src; return image.decode(); };
    Promise.all(PLANES.map(load)).then(() => { if (isCurrent) setIsLoaded(true); }).catch((error: unknown) => console.error("The cabin stays painted:", error));
    return () => { isCurrent = false; };
  }, [isDrawn]);
  return isDrawn && isLoaded;
}

/** The cabin behind every screen: a live sea, lanterns that swing with the ship. Pure decoration. */
export function Ambience({ calm }: { calm: boolean }) {
  const still = useStill(calm);
  const isCovered = useCell(covers);
  const [isDrawn, setIsDrawn] = useState(false);
  const isLive = usePlanes(isDrawn);
  return (
    <div className={isLive ? "ambience live" : "ambience"} hidden={isCovered} aria-hidden="true">
      <div className="cabin">
        <Sea still={still} isHidden={isCovered} onReady={setIsDrawn} />
        <div className="room">
          {isLive && LANTERNS.map(({ id, left, top, width }) => (
            <span key={id} className="lantern" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${width * LONG * SHAPE}%`, animationDelay: `${-id * 1.9}s` }}><i style={{ animationDelay: `${-id * 1.3}s` }} /></span>
          ))}
        </div>
      </div>
      {DUST.map(({ left, delay, duration, size }) => <span key={left} className="dust" style={{ left: `${left}%`, width: size, height: size, animationDelay: `${delay}s`, animationDuration: `${duration}s` }} />)}
    </div>
  );
}
