"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { sfx } from "@/audio/table";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import type { Action, Lang, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { BetPanel } from "./BetPanel";
import { CloseUp } from "./CloseUp";
import { HitCard } from "./HitCard";

type Props = {
  lang: Lang;
  view: PublicState;
  calm: boolean;
  onAct: (action: Action) => void;
  onHistory: () => void;
  /** Online only. */
  absent?: string[];
  ready?: string[];
  deadline?: number | null;
  onLeave?: () => void;
  /** Shown once the game is over. */
  children?: ReactNode;
};

const nameOf = (view: PublicState, id: string | null) => view.players.find((p) => p.id === id)?.name ?? "";

function useTableSounds(view: PublicState) {
  const previous = useRef(view);
  useEffect(() => {
    const before = previous.current;
    previous.current = view;
    if (view.turn === before.turn) return;
    if (view.round !== before.round) sfx("die");
    else if (view.phase === "showdown" && before.phase !== "showdown") sfx("drum");
    else sfx(view.pot > before.pot ? "chip" : "card");
  }, [view]);
}

export function Table({ lang, view, calm, onAct, onHistory, absent = [], ready = [], deadline = null, onLeave, children }: Props) {
  useTableSounds(view);
  const me = view.players.find((p) => p.id === view.you);
  if (!me) return null;

  return (
    <main className={`table${calm ? " calm" : ""}${view.phase === "showdown" ? " settled" : ""}`}>
      <section className="scene">
        <div className="round">
          {view.players.map((player, index) => (
            <Seat key={player.id} lang={lang} view={view} player={player} place={place(index, view.players.length)} isAbsent={absent.includes(player.id)} />
          ))}
        </div>
        <Centre lang={lang} view={view} />
        <CloseUp lang={lang} view={view} calm={calm} />
      </section>
      <Dock lang={lang} view={view} me={me} isReady={ready.includes(me.id)} deadline={deadline} onAct={onAct} onHistory={onHistory} onLeave={onLeave}>{children}</Dock>
    </main>
  );
}

/** Share of the table width used by the seats: the lowest ones, at both ends, need room for their cards. */
const SPREAD = 0.96;

/** Spreads all captains along the rim in playing order, the same for everyone, an ellipse as wide as the table: `--drop` is how far it falls below its top there. */
function place(index: number, count: number): CSSProperties {
  const t = 0.5 + ((index + 0.5) / count - 0.5) * SPREAD;
  const drop = 1 - Math.sqrt(1 - (2 * t - 1) ** 2);
  return { "--x": `${t * 100}%`, "--drop": drop.toFixed(3), "--seats": Math.max(count, 3) } as CSSProperties;
}

/** The narrowest seats lay their cards on two rows. */
const cardsLayout = (count: number) => ({ "--cards": Math.max(count, 4), "--half": Math.max(Math.ceil(count / 2), 3) }) as CSSProperties;

/** A seat shows what the whole table sees: your private cards stay in the hand below. */
function Seat({ lang, view, player, place: style, isAbsent }: { lang: Lang; view: PublicState; player: PublicPlayer; place: CSSProperties; isAbsent: boolean }) {
  const c = COPY[lang];
  const isActive = view.toAct === player.id || (view.phase === "reveal" && !player.revealed && !player.eliminated);
  const isOut = player.folded || player.eliminated;
  const payout = view.phase === "showdown" ? view.lastPayouts[player.id] : 0;
  const isHandOpen = player.shown.length > 0 && player.shown.every((card) => card !== null);
  const total = isHandOpen && !player.eliminated ? player.sum : null;
  return (
    <article className={`seat${isActive ? " active" : ""}${isOut ? " dim" : ""}${payout ? " winner" : ""}`} style={style}>
      <PirateAvatar look={player.avatar} label={player.name} />
      <div className="spot">
        <div className="plate">
          <b>{player.name}</b>
          {player.id === view.you && <small className="you">{c.you}</small>}
          <span className="chips" title={c.chips}>{player.chips}</span>
          {payout ? <em>+{payout}</em> : player.badge && <em>{c.badges[player.badge]}</em>}
          {isAbsent && <small>{c.absent}</small>}
        </div>
        {!player.eliminated && (
          <div className="mini" style={cardsLayout(player.shown.length + player.hits.length)}>
            {player.shown.map((card, i) => <HitCard key={i} value={card?.value} />)}
            {player.hits.map((card) => <HitCard key={card.id} value={card.value} />)}
          </div>
        )}
        {total !== null
          ? <span className={total > view.limit ? "total over" : "total"} title={c.sum}>{total}<small>/{view.limit}</small></span>
          : player.committed > 0 && <span className="stake">{player.committed}</span>}
      </div>
    </article>
  );
}

function Centre({ lang, view }: { lang: Lang; view: PublicState }) {
  const c = COPY[lang];
  return (
    <div className="centre">
      <div className="pile" aria-label={`${c.deck} ${view.deckCount}`}><HitCard /><small>{view.deckCount}</small></div>
      <div className="die" aria-label={`${c.limit} ${view.limit}`}><strong>{view.limit}</strong><small>{c.limit}</small></div>
      <div className="pot" aria-label={`${c.pot} ${view.pot}`}><strong>{view.pot}</strong><small>{c.pot}</small></div>
    </div>
  );
}

function Dock({ lang, view, me, isReady, deadline, onAct, onHistory, onLeave, children }: {
  lang: Lang; view: PublicState; me: PublicPlayer; isReady: boolean; deadline: number | null;
  onAct: (action: Action) => void; onHistory: () => void; onLeave?: () => void; children?: ReactNode;
}) {
  const c = COPY[lang];
  const isRevealing = view.phase === "reveal" && !me.revealed && !me.eliminated;
  const isMyTurn = isRevealing || view.toAct === me.id;
  const sum = me.sum ?? 0;
  return (
    <section className="dock">
      <div className="status">
        <span>{c.round} {view.round} · {c.ante} {view.ante}</span>
        <strong aria-live="polite" className={isMyTurn ? "turn" : ""}>{callout(lang, view, me, isRevealing)}</strong>
        <Countdown deadline={view.phase === "over" ? null : deadline} />
        <button type="button" className="link" onClick={onHistory}>{c.history}</button>
        {onLeave && <button type="button" className="link" onClick={onLeave}>{c.leave}</button>}
      </div>
      {!me.eliminated && (
        <div className="mine">
          <div className="hand" style={{ "--cards": me.hole.length + me.hits.length } as CSSProperties}>
            {me.hole.map((card, i) => (
              <HitCard key={i} value={card?.value} shown={me.revealIndex === i} label={`${c.reveal} : ${card?.value}`} onClick={isRevealing ? () => onAct({ type: "reveal", index: i }) : undefined} />
            ))}
            {me.hits.map((card) => <HitCard key={card.id} value={card.value} shown />)}
          </div>
          <dl className="readout">
            <div className={sum > view.limit ? "over" : ""}><dt>{c.sum}</dt><dd>{sum}<small>/{view.limit}</small></dd></div>
            <div><dt>{c.you}</dt><dd className="chips">{me.chips}</dd></div>
          </dl>
        </div>
      )}
      <div className="actions">
        {isMyTurn && (view.phase === "bet1" || view.phase === "bet2") && <BetPanel key={view.turn} lang={lang} view={view} me={me} onAct={onAct} />}
        {isMyTurn && view.phase === "hitstay" && (
          <div className="hitstay">
            <button type="button" className="primary" onClick={() => onAct({ type: "hit" })}>{c.hit}</button>
            <button type="button" onClick={() => onAct({ type: "stay" })}>{c.stay}</button>
            {sum > view.limit && <p className="warn">{c.over}</p>}
          </div>
        )}
        {view.phase === "showdown" && (
          <button type="button" className="primary" disabled={isReady} onClick={() => onAct({ type: "continue" })}>{isReady ? c.waitReady : c.next}</button>
        )}
        {view.phase === "over" && children}
      </div>
    </section>
  );
}

function callout(lang: Lang, view: PublicState, me: PublicPlayer, isRevealing: boolean): string {
  const c = COPY[lang];
  if (view.phase === "over") return c.winner;
  if (view.phase === "showdown") return outcome(lang, view);
  if (isRevealing) return c.croupierReveal;
  if (view.phase === "reveal") return c.waitReady;
  if (view.toAct !== me.id) return `${nameOf(view, view.toAct)} ${c.playing}…`;
  return `${c.yourTurn}. ${view.phase === "hitstay" ? c.croupierHit : c.croupierBet}`;
}

function outcome(lang: Lang, view: PublicState): string {
  const c = COPY[lang];
  const names = view.winners.map((id) => nameOf(view, id)).join(", ");
  const shown = view.players.filter((p) => !p.folded && view.winners.includes(p.id));
  if (view.uncontested) return `${names} ${c.takes} ${view.lastPayouts[view.winners[0]]}. ${c.foldWin}`;
  if (shown.length > 1 && shown.every((p) => (p.sum ?? 0) > view.limit)) return c.allOver;
  if (view.winners.length > 1) return `${c.split} : ${names}`;
  return `${names} ${c.takes} ${view.lastPayouts[view.winners[0]]}`;
}

function Countdown({ deadline }: { deadline: number | null }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (deadline === null) return;
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);
  if (deadline === null || now === 0) return null;
  return <time>{Math.max(0, Math.ceil((deadline - now) / 1000))} s</time>;
}
