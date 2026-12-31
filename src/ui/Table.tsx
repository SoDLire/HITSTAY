"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { sfx } from "@/audio/table";
import type { Action, Lang, PublicState } from "@/hitstay/types";
import { useTable3d } from "@/table3d/useTable3d";
import { Centre } from "./Centre";
import { Dock } from "./Dock";
import { tiedHands } from "./explain";
import { HANDOFF_MS, isFresh, payTimeOf, proofTimeOf, useChipFlights, useIsPaid, useLastMove, useStill, type Move } from "./motion";
import { Seat } from "./Seat";
import { useWeather } from "./useStaging";

type Props = {
  lang: Lang;
  view: PublicState;
  /** Pass-and-play only: the raise that stood before this captain sat down. */
  lastMove?: Move;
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

function useTableSounds(view: PublicState) {
  const previous = useRef(view);
  useEffect(() => {
    const before = previous.current;
    previous.current = view;
    if (view.turn === before.turn) return;
    if (view.round !== before.round) { sfx("die"); sfx("deal"); }
    else if (view.phase === "showdown" && before.phase !== "showdown") { sfx("drum"); sfx(view.winners.includes(view.you ?? "") ? "win" : "deal"); }
    else sfx(view.pot > before.pot ? "chip" : "card");
  }, [view]);
}

export function Table({ lang, view, lastMove, calm: isQuiet, onAct, onHistory, absent = [], ready = [], deadline = null, onLeave, children }: Props) {
  const scene = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const calm = useStill(isQuiet);
  const [firstRound] = useState(isFresh(view) ? null : view.round);
  const [firstTurn] = useState(view.turn);
  const isLate = firstRound === view.round && firstTurn === view.turn;
  useTableSounds(view);
  useChipFlights(stage, view, calm);
  useWeather(scene, view, calm);
  const isPaid = useIsPaid(view, calm);
  const { raise, hasPaid, gesture } = useLastMove(view, lastMove);
  const spots = useTable3d(scene, view, { gesture, isLate, still: calm });
  const me = view.players.find((p) => p.id === view.you);
  if (!me) return null;
  const tied = tiedHands(view);
  const times = { "--proof": `${proofTimeOf(view)}ms`, "--pay": `${payTimeOf(view)}ms`, "--handoff": `${hasPaid ? HANDOFF_MS : 0}ms`, "--seats": Math.max(view.players.length, 3) } as CSSProperties;

  return (
    <main className={`table${calm ? " calm" : ""}${spots ? " deep" : ""}${view.phase === "showdown" ? " settled" : ""}`} data-late={isLate || undefined} style={times}>
      <section className="scene" ref={scene}>
        <div className="stage" ref={stage}>
          <span className="felt" aria-hidden="true" />
          <div className="round">
            {view.players.map((player, index) => <Seat key={player.id} lang={lang} view={view} player={player} index={index} spots={spots?.seats[index]} isAbsent={absent.includes(player.id)} isPaid={isPaid} tied={tied} raisedBy={raise?.id === player.id ? raise.by : null} gesture={gesture?.id === player.id ? gesture : null} />)}
          </div>
          <Centre lang={lang} view={view} calm={calm} spots={spots?.centre} />
        </div>
        <span className="strike" aria-hidden="true" />
      </section>
      <Dock lang={lang} view={view} me={me} calm={calm} isPaid={isPaid} isReady={ready.includes(me.id)} deadline={deadline} onAct={onAct} onHistory={onHistory} onLeave={onLeave}>{children}</Dock>
    </main>
  );
}
