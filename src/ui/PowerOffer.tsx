"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Offer } from "@/hitstay/powers";
import type { Action, Lang, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import { RaiseForm } from "./BetPanel";
import { Emblem } from "./PowerMark";
import { SIGNATURES } from "./signatures";

type Props = { lang: Lang; view: PublicState; me: PublicPlayer; onAct: (action: Action) => void };

/** The table waits for this answer alone: nothing else can be played. */
export const isAnswering = (view: PublicState): boolean => view.isLastCall || view.phase === "tiebreak";

/**
 * What the player's own power would do right now, next to the other commands. Nobody else is told that it could be used.
 * It keeps its place once used or kept: the second click of a double click must not land on HIT.
 */
export function PowerOffer({ lang, view, me, onAct }: Props) {
  const c = POWER_COPY[lang];
  const [isKept, setIsKept] = useState(false);
  const { offer, peek } = view;
  const { special } = me;
  if (!special) return null;
  const isUsedNow = special.usedAt !== null && special.usedAt >= view.turn;
  if (!offer && !isUsedNow && !peek) return null;
  const style = { "--power": SIGNATURES[special.power].colour } as CSSProperties;
  const name = <b>{COPY[lang].powers[special.power]}</b>;
  if (!offer || isKept) {
    return <Said style={style}><Emblem power={special.power} /><span>{name}<small>{peek ? c.next(peek.value) : isKept ? c.kept : c.done}</small></span></Said>;
  }
  if (isAnswering(view)) return <Answer lang={lang} offer={offer} style={style} onAct={onAct} />;
  return (
    <div className="offer" style={style}>
      <button type="button" className="use" onClick={() => onAct({ type: "power" })}><Emblem power={special.power} /><span>{name}<small>{c.offer(offer)}</small></span></button>
      <button type="button" onClick={() => setIsKept(true)}>{c.keep}</button>
    </div>
  );
}

/** In place of the button that was just pressed: it takes its focus, which would be lost, and is read out. */
function Said({ style, children }: { style: CSSProperties; children: ReactNode }) {
  const row = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (document.activeElement === document.body) row.current?.focus({ preventScroll: true }); }, []);
  return <p className="offer said" ref={row} tabIndex={-1} style={style}>{children}</p>;
}

function Answer({ lang, offer, style, onAct }: { lang: Lang; offer: Offer; style: CSSProperties; onAct: Props["onAct"] }) {
  const c = POWER_COPY[lang];
  const keep = <button type="button" onClick={() => onAct({ type: "keep" })}>{c.keep}</button>;
  const said = <p className="offer said" style={style}><Emblem power={offer.power} /><span><b>{COPY[lang].powers[offer.power]}</b><small>{offer.power === "veteran" ? c.bonus : c.offer(offer)}</small></span></p>;
  if (offer.power === "lastWord") {
    return (
      <>
        <div className="offer">{said}{keep}</div>
        <div className="bet"><RaiseForm lang={lang} max={offer.max} isPrimary label={c.reopen} onRaise={(by) => onAct({ type: "power", by })} /></div>
      </>
    );
  }
  return <>{said}<div className="hitstay answer"><button type="button" className="primary" onClick={() => onAct({ type: "power" })}>{c.offer(offer)}</button>{keep}</div></>;
}
