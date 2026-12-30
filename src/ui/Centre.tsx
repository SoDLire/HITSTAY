"use client";

import type { Lang, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { ChipPile } from "./ChipPile";
import { Die } from "./Die";
import { HitCard } from "./HitCard";
import { CHIPS_LAND_MS, useCount } from "./motion";

export function Centre({ lang, view, calm }: { lang: Lang; view: PublicState; calm: boolean }) {
  const c = COPY[lang];
  const won = Object.values(view.lastPayouts).reduce((sum, amount) => sum + amount, 0);
  const pot = view.phase === "showdown" ? won : view.pot;
  // One share for each all-in: a captain without chips only plays for the first ones.
  const shares = view.pots.length > 1 ? view.pots.map((share) => share.amount).join(" + ") : null;
  const shownPot = useCount(pot, calm, CHIPS_LAND_MS);
  return (
    <div className="centre">
      <div className="pile" aria-label={`${c.deck} ${view.deckCount}`}><HitCard /><small>{view.deckCount}</small></div>
      <Die key={view.round} lang={lang} limit={view.limit} isThrown={view.phase === "reveal"} calm={calm} />
      <div className={shares ? "pot split" : "pot"} aria-label={`${c.pot} ${pot}`}>
        <ChipPile key={view.round} amount={pot} isNew={view.phase === "reveal"} isLeaving={view.phase === "showdown"} calm={calm} />
        <span className="amount"><strong key={pot}>{shownPot}</strong><small>{shares ? `${c.pots} ${shares}` : c.pot}</small></span>
      </div>
    </div>
  );
}
