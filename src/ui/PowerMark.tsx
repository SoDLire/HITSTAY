import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { GAUGE, type Power } from "@/hitstay/gauge";
import type { Lang, PublicPlayer } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import { SIGNATURE_MS, SIGNATURES } from "./signatures";

/** One shape for each power, still itself in twelve pixels: the same idea as its signature. */
const EMBLEMS: Record<Power, ReactNode> = {
  secondWind: <path d="M2 18c5 0 5-12 12-12 5 0 7 4 5.5 7-1.3 2.4-5 2-4.7-.8M5 21.5c5 0 7-2 15-1.5" />,
  falseDeal: <><path d="m4 7 7-3 5.5 13-7 3z" /><path d="m20 7-4.5-2M17.5 18.5 20 7M17.5 18.5l-2-.8" /></>,
  veteran: <><circle cx="12" cy="12" r="9.5" /><path d="M12 7v10M9 9.5h6M7.5 13c.5 3 2.5 4 4.5 4s4-1 4.5-4" /></>,
  lastWord: <path d="M7.5 4.3a9 9 0 1 0 9 0M12 2v6" />,
  lookout: <path d="M14.5 2.5a9.8 9.8 0 1 0 7 13.5A8.6 8.6 0 0 1 14.5 2.5z" />,
  countercurrent: <path d="M2 8c3-3.5 6 3 9.5 0S17 5 21 8M17.5 4 21.5 8l-4 3.5M22 16c-3 3.5-6-3-9.5 0S7 19 3 16M6.5 12.5 2.5 16l4 4" />,
};

export const Emblem = ({ power }: { power: Power }) => <svg className="emblem" viewBox="0 0 24 24" aria-hidden="true">{EMBLEMS[power]}</svg>;

type Special = NonNullable<PublicPlayer["special"]>;

/** A clasp on the lower edge of the name plate: six notches that fill up around the emblem, then the emblem alone once the power is spent. */
export function PowerMark({ lang, special: { power, gauge, usedAt, isLasting } }: { lang: Lang; special: Special }) {
  const c = COPY[lang];
  const isUsed = usedAt !== null;
  const isReady = !isUsed && gauge >= GAUGE.size;
  // The notches light up when the last one fills, not each time the plate is drawn again.
  const [wasReady] = useState(isReady);
  const state = isUsed ? "used" : isReady ? "ready" : "charging";
  const said = isLasting ? POWER_COPY[lang].active : c.powerStates[state](gauge, GAUGE.size);
  const notch = (i: number) => <i key={i} className={i < gauge ? "full" : undefined} style={{ "--nth": i } as CSSProperties} />;
  const notches = Array.from({ length: GAUGE.size }, (_, i) => notch(i));
  const half = Math.floor(GAUGE.size / 2);
  return (
    <span className={`power ${state}${isLasting ? " lasting" : ""}${isReady && !wasReady ? " filled" : ""}`} role="img" aria-label={`${c.powers[power]}, ${said}`} title={`${c.powers[power]} · ${said}`} style={{ "--power": SIGNATURES[power].colour } as CSSProperties}>
      {!isUsed && notches.slice(0, half)}
      <Emblem power={power} />
      {isUsed ? <small>{isLasting ? said : c.used}</small> : notches.slice(half)}
    </span>
  );
}

/** True while the use of a power is being told, with or without effects. `at`: the turn it was used, null if there is nothing to tell. */
export function useTold(at: number | null): boolean {
  const [told, setTold] = useState<number | null>(null);
  useEffect(() => {
    if (at === null) return;
    const timer = setTimeout(() => setTold(at), SIGNATURE_MS);
    return () => clearTimeout(timer);
  }, [at]);
  return at !== null && told !== at;
}
