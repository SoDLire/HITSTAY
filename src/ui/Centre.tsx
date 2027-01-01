"use client";

import type { CSSProperties } from "react";
import type { Lang, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { ChipPile } from "./ChipPile";
import { Die } from "./Die";
import { HitCard } from "./HitCard";
import { landingOf, useCount, useLanded } from "./motion";

export function Centre({ lang, view, calm, spots }: { lang: Lang; view: PublicState; calm: boolean; /** Where the scene in three dimensions wants its words: it draws and rolls the die itself. */ spots?: CSSProperties }) {
  const c = COPY[lang];
  const won = Object.values(view.lastPayouts).reduce((sum, amount) => sum + amount, 0);
  const pot = view.phase === "showdown" ? won : view.pot;
  const landed = useLanded(pot, calm, pot, landingOf(view));
  const shownPot = useCount(landed, calm);
  // One share for each all-in: a captain without chips only plays for the first ones. Known once the chips are there.
  const shares = view.pots.length > 1 && landed === pot ? view.pots.map((share) => share.amount).join(" + ") : null;
  return (
    <div className="centre" style={spots}>
      <div className="pile" aria-label={`${c.deck} ${view.deckCount}`}><HitCard /><small>{view.deckCount}</small></div>
      <Die key={view.round} lang={lang} limit={view.limit} isThrown={view.phase === "reveal"} isElsewhere={!!spots} calm={calm} />
      {view.phase !== "over" && <div className={shares ? "pot split" : "pot"} aria-label={`${c.pot} ${pot}`}>
        <ChipPile key={view.round} amount={pot} isNew={view.phase === "reveal"} isLeaving={view.phase === "showdown"} landing={landingOf(view)} calm={calm} />
        <span className="amount"><strong key={pot}>{shownPot}</strong><small>{shares ? `${c.pots} ${shares}` : c.pot}</small></span>
      </div>}
    </div>
  );
}
