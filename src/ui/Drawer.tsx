"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Lang, PublicState } from "@/hitstay/types";
import { POWERS } from "@/hitstay/gauge";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import { Emblem } from "./PowerMark";

export function Drawer({ lang, title, onClose, children }: { lang: Lang; title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="drawer" aria-label={title} onClose={onClose}>
      <button type="button" onClick={() => dialog.current?.close()}>{COPY[lang].close}</button>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}

/** One rule a line: a wall of text is not read. */
export const sentencesOf = (text: string): string[] => (text.match(/[^.]+\.?/g) ?? []).map((sentence) => sentence.trim());

export function Rules({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const c = COPY[lang];
  const powers = POWER_COPY[lang];
  return (
    <Drawer lang={lang} title={c.rules} onClose={onClose}>
      <ul className="rules">{sentencesOf(c.rulesBody).map((sentence) => <li key={sentence}>{sentence}</li>)}</ul>
      <h3>{powers.title}</h3>
      <ul className="rules">{powers.gauge.map((sentence) => <li key={sentence}>{sentence}</li>)}</ul>
      <ul className="rules powers">{POWERS.map((power) => <li key={power}><Emblem power={power} /><span><b>{c.powers[power]}.</b> {powers.rules[power].when} {powers.rules[power].effect}</span></li>)}</ul>
      <p>{c.fictional}</p>
    </Drawer>
  );
}

export function History({ lang, view, onClose }: { lang: Lang; view: PublicState; onClose: () => void }) {
  const c = COPY[lang];
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? id;
  return (
    <Drawer lang={lang} title={c.history} onClose={onClose}>
      {view.history.slice().reverse().map((round) => (
        <article key={round.round}>
          <b>{c.round} {round.round} · {c.limit} {round.limit} · {c.pot} {round.pot}</b>
          {round.players.map((p) => <p key={p.id}>{p.name} : {p.folded ? c.badges.FOLD : p.cards.length ? `${p.cards.join(" ")} = ${p.sum}` : "?"}</p>)}
          <p className="winner">{round.winners.map((id) => `${nameOf(id)} +${round.payouts[id]}`).join(", ")}</p>
        </article>
      ))}
    </Drawer>
  );
}
