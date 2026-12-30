"use client";

import { useState } from "react";
import type { Action, Lang, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { dueOf } from "./explain";

const QUICK = [1, 5, 10];

/** Any whole amount from 1 to what a rival can still match: typed, dragged, or picked. */
export function BetPanel({ lang, view, me, onAct }: { lang: Lang; view: PublicState; me: PublicPlayer; onAct: (action: Action) => void }) {
  const c = COPY[lang];
  const [draft, setDraft] = useState("1");
  const due = dueOf(view, me);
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
          <button type="submit" className={due > 0 ? "raise-button" : "raise-button primary"} disabled={amount === null}>
            {amount === null ? `${c.between} ${max}` : due > 0 ? `${c.raiseBy} ${amount}` : `${c.bet} ${amount}`}
            {amount !== null && due > 0 && <small>{c.costs} <span className="cost">{due + amount}</span></small>}
          </button>
        </form>
      )}
      <div className="bet-answer">
        {due > 0
          ? <button type="button" className="primary" onClick={() => onAct({ type: "call" })}><b>{due === me.chips ? c.allIn : c.call} <span className="cost">{due}</span></b></button>
          : <button type="button" onClick={() => onAct({ type: "check" })}><b>{c.check}</b><small>{c.hints.check}</small></button>}
        <button type="button" className="danger" onClick={() => onAct({ type: "fold" })}><b>{c.fold}</b><small>{c.hints.fold}</small></button>
      </div>
    </div>
  );
}
