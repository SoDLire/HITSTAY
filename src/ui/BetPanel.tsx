"use client";

import { useState } from "react";
import type { Action, Lang, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";

const QUICK = [1, 5, 10];

/** Any whole amount from 1 to the table cap: typed, dragged, or picked. */
export function BetPanel({ lang, view, me, onAct }: { lang: Lang; view: PublicState; me: PublicPlayer; onAct: (action: Action) => void }) {
  const c = COPY[lang];
  const [draft, setDraft] = useState("1");
  const due = view.currentBet - me.committed;
  const max = view.raise?.max ?? 0;
  const typed = Number(draft);
  const amount = Number.isSafeInteger(typed) && typed >= 1 && typed <= max ? typed : null;
  const pick = (value: number) => setDraft(String(Math.max(1, Math.min(max, value))));

  return (
    <div className="bet">
      {view.raise && (
        <form className="bet-amount" onSubmit={(event) => { event.preventDefault(); if (amount) onAct({ type: "raise", by: amount }); }}>
          <div className="stepper">
            <button type="button" aria-label="−1" onClick={() => pick((amount ?? 1) - 1)}>−</button>
            <input
              type="number" inputMode="numeric" min={1} max={max} step={1} value={draft}
              aria-label={c.amount} aria-invalid={amount === null}
              onChange={(event) => setDraft(event.target.value)} onFocus={(event) => event.target.select()}
            />
            <button type="button" aria-label="+1" onClick={() => pick((amount ?? 0) + 1)}>+</button>
          </div>
          <input type="range" min={1} max={max} value={amount ?? 1} aria-label={c.amount} onChange={(event) => setDraft(event.target.value)} />
          <div className="quick">
            {QUICK.filter((value) => value < max).map((value) => <button key={value} type="button" onClick={() => pick(value)}>{value}</button>)}
            <button type="button" onClick={() => pick(max)}>{c.max} {max}</button>
          </div>
          <button type="submit" className="primary" disabled={amount === null}>
            {amount === null ? `${c.between} ${max}` : due > 0 ? `${c.raiseBy} ${amount}` : `${c.bet} ${amount}`}
            {amount !== null && due > 0 && <small>{c.costs} {due + amount}</small>}
          </button>
        </form>
      )}
      <div className="bet-answer">
        {due > 0
          ? <button type="button" onClick={() => onAct({ type: "call" })}>{c.call} {due}</button>
          : <button type="button" onClick={() => onAct({ type: "check" })}>{c.check}</button>}
        <button type="button" className="danger" onClick={() => onAct({ type: "fold" })}>{c.fold}</button>
      </div>
    </div>
  );
}
