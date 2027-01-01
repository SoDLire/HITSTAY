"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Action, Lang, Phase, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import { BetPanel } from "./BetPanel";
import { advise, betLock, explain, skippedSteps } from "./explain";
import { Gauge } from "./Gauge";
import { HitCard } from "./HitCard";
import { useCount } from "./motion";
import { isAnswering, PowerOffer } from "./PowerOffer";


type Props = {
  lang: Lang; view: PublicState; me: PublicPlayer; calm: boolean; isPaid: boolean; isReady: boolean; deadline: number | null;
  onAct: (action: Action) => void; onHistory: () => void; onLeave?: () => void; children?: ReactNode;
};

/** Two clicks closer than this are one decision. */
const DOUBLE_CLICK_MS = 500;

/** What belongs to the player alone: the hand, the current decision, and nothing else. */
export function Dock({ lang, view, me, calm, isPaid, isReady, deadline, onAct: play, onHistory, onLeave, children }: Props) {
  const c = COPY[lang];
  // What is played changes the commands at once: the second click must not land on the one that takes the place of the first.
  const playedAt = useRef(-DOUBLE_CLICK_MS);
  const onAct = (action: Action) => {
    const now = performance.now();
    if (now - playedAt.current < DOUBLE_CLICK_MS) return;
    playedAt.current = now;
    play(action);
  };
  const isRevealing = view.phase === "reveal" && !me.revealed && !me.eliminated;
  const isMyTurn = isRevealing || view.toAct === me.id;
  const isChoosing = isMyTurn && !isAnswering(view);
  const lock = betLock(lang, view);
  const chips = useCount(me.chips - (isPaid ? 0 : view.lastPayouts[me.id] ?? 0), calm);
  return (
    <section className="dock">
      <div className="status">
        <Steps lang={lang} view={view} />
        <span className="round-info">{c.round} {view.round} · {c.ante} {view.ante}</span>
        <span className="tools">
          <Countdown deadline={view.phase === "over" ? null : deadline} />
          <button type="button" className="icon" aria-label={c.history} title={c.history} onClick={onHistory}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 21 8l-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5" /></svg></button>
          {onLeave && <button type="button" className="link" onClick={onLeave}>{c.leave}</button>}
        </span>
      </div>
      {!me.eliminated && (
        <div className="mine">
          <Hand lang={lang} view={view} me={me} isRevealing={isRevealing} onAct={onAct} />
          <div className="readout">
            <span className="you">{c.you}</span>
            <Gauge lang={lang} sum={me.sum ?? 0} limit={view.limit} />
            <span className="purse"><small>{c.reserve}</small><b className="chips">{chips}</b></span>
          </div>
        </div>
      )}
      <div className="actions">
        <div aria-live="polite"><Callout lang={lang} view={view} me={me} isMyTurn={isMyTurn} />{lock && <p className="lock">{lock}</p>}</div>
        {isMyTurn && <PowerOffer key={`power ${view.turn}`} lang={lang} view={view} me={me} onAct={onAct} />}
        {isChoosing && (view.phase === "bet1" || view.phase === "bet2") && <BetPanel key={view.turn} lang={lang} view={view} me={me} onAct={onAct} />}
        {isChoosing && view.phase === "hitstay" && (
          <div className="hitstay">
            <button type="button" className="primary" onClick={() => onAct({ type: "hit" })}><b>{c.hit}</b><small>{c.hints.hit}</small></button>
            <button type="button" onClick={() => onAct({ type: "stay" })}><b>{c.stay}</b><small>{c.hints.stay}</small></button>
          </div>
        )}
        {view.phase === "showdown" && (
          <button type="button" className="primary next" disabled={isReady} onClick={() => onAct({ type: "continue" })}>{isReady ? c.waitReady : c.next}</button>
        )}
        {view.phase === "over" && children}
      </div>
    </section>
  );
}

/** Held like a real hand: slightly fanned, new cards arriving from the deck. */
function Hand({ lang, view, me, isRevealing, onAct }: { lang: Lang; view: PublicState; me: PublicPlayer; isRevealing: boolean; onAct: (action: Action) => void }) {
  const count = me.hole.length + me.hits.length;
  const fan = (i: number) => ({ "--fan": i - (count - 1) / 2 }) as CSSProperties;
  return (
    <div className={isRevealing ? "hand choosing" : "hand"} style={{ "--cards": count } as CSSProperties}>
      {me.hole.map((card, i) => (
        <HitCard
          key={card?.mark ? card.id : `${view.round}-${i}`} value={card?.value} isTurned={card?.mark === "turned"} tag={me.revealIndex === i ? COPY[lang].visible : undefined} dealt={card?.mark ? (card.mark === "swapped" ? 0 : undefined) : i * view.players.length} style={fan(i)}
          label={`${COPY[lang].reveal} : ${card?.value}`} onClick={isRevealing ? () => onAct({ type: "reveal", index: i }) : undefined}
        />
      ))}
      {me.hits.map((card, i) => <HitCard key={card.id} value={card.value} isTurned={card.mark === "turned"} tag={COPY[lang].visible} dealt={0} style={fan(me.hole.length + i)} />)}
    </div>
  );
}

const STEPS = ["reveal", "bet1", "hitstay", "bet2", "showdown"] as const satisfies Phase[];

function Steps({ lang, view }: { lang: Lang; view: PublicState }) {
  const now = STEPS.findIndex((step) => step === (view.phase === "tiebreak" ? "showdown" : view.phase));
  const skipped = skippedSteps(view);
  if (now < 0) return null;
  return (
    <ol className="steps">
      {STEPS.map((step, i) => <li key={step} aria-current={i === now ? "step" : undefined} className={skipped.includes(step) ? "skipped" : i < now ? "past" : ""}><span>{COPY[lang].steps[step]}</span></li>)}
    </ol>
  );
}

/** Always says two things: what is happening, and what it means for the viewer. */
function Callout({ lang, view, me, isMyTurn }: { lang: Lang; view: PublicState; me: PublicPlayer; isMyTurn: boolean }) {
  const c = COPY[lang];
  if (view.phase === "showdown") {
    const { title, reason, mine } = explain(lang, view);
    return <div className="callout verdict"><strong>{title}</strong><p>{reason} {mine}</p></div>;
  }
  if (view.phase === "over") return <div className="callout"><strong>{c.winner}</strong></div>;
  if (isMyTurn && isAnswering(view)) return <div className="callout turn" key="answer"><strong>{c.yourTurn}</strong><p>{POWER_COPY[lang].decide}</p></div>;
  if (isMyTurn) return <div className="callout turn" key={view.phase}><strong>{c.yourTurn}</strong><p>{advise(lang, view, me)}</p></div>;
  const awaited = view.players.find((p) => p.id === view.toAct);
  if (awaited && isAnswering(view)) return <div className="callout"><strong>{POWER_COPY[lang][view.isLastCall ? "lastCall" : "tiebreak"](awaited.name)}</strong></div>;
  return <div className="callout"><strong>{awaited ? `${awaited.name} ${c.playing}…` : c.waitReady}</strong></div>;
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
