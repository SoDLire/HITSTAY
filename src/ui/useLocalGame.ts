"use client";

import { useEffect, useRef, useState } from "react";
import type { AvatarConfig } from "@/avatar/config";
import { CREW } from "@/avatar/crew";
import { playBot, type Level } from "@/hitstay/ai";
import type { Power } from "@/hitstay/gauge";
import { applyAction, createGame, publicView } from "@/hitstay/game";
import { RuleError, type Action, type GameState, type PublicState } from "@/hitstay/types";
import { hasAnyonePaid, moveAfter, NO_MOVE } from "./motion";
import { SIGNATURE_MS } from "./signatures";
import type { Captain } from "./storage";

export type LocalMode = "solo" | "local";

const BOT_DELAY_MS = 900;
/** Chips just crossed the table: time to see who paid, and how much, before the next captain answers. */
const AFTER_CHIPS_MS = 1_500;
/** Each of the crew has a power of their own. */
const BOTS: { name: string; avatar: AvatarConfig; power: Power }[] = [
  { name: "Akane", avatar: CREW.akane.look, power: "falseDeal" },
  { name: "Genzo", avatar: CREW.genzo.look, power: "veteran" },
  { name: "Mori", avatar: CREW.mori.look, power: "lastWord" },
  { name: "Suzu", avatar: CREW.suzu.look, power: "lookout" },
  { name: "Renji", avatar: CREW.renji.look, power: "countercurrent" },
];

/** The one nobody of the crew has: theirs, when the player takes their own. */
const SPARE: Power = "secondWind";

/** Who sits where. Alone, the crew takes the other seats. `captains`: the people who play. */
export function lineUp(mode: LocalMode, count: number, captains: Captain[]) {
  const people = captains.map(({ name, look, power }) => ({ name, avatar: look, power, isBot: false }));
  const crew = BOTS.map((bot) => ({ ...bot, power: bot.power === people[0].power ? SPARE : bot.power, isBot: true }));
  return (mode === "solo" ? [people[0], ...crew] : people).slice(0, count);
}

/** Whoever the table is waiting for: the next captain to reveal, or the one whose turn it is. */
function awaitedId(game: GameState, botsOnly: boolean): string | null {
  const isAwaited = (id: string) => !botsOnly || game.players.some((p) => p.id === id && p.isBot);
  if (game.phase === "reveal") return game.players.find((p) => !p.eliminated && p.revealIndex == null && isAwaited(p.id))?.id ?? null;
  return game.toAct && isAwaited(game.toAct) ? game.toAct : null;
}

/** On a shared screen, the end of a round shows only what the whole table may see. */
function sharedView(game: GameState, seated: string, mode: LocalMode): PublicState {
  const view = publicView(game, seated);
  if (mode === "solo" || game.phase !== "showdown") return view;
  return { ...view, players: publicView(game, null).players };
}

/** A game on this device: against the crew, or handed from captain to captain. */
export function useLocalGame() {
  const [mode, setMode] = useState<LocalMode>("solo");
  const [game, setGame] = useState<GameState | null>(null);
  const [seated, setSeated] = useState("");
  const [level, setLevel] = useState<Level>("sailor");

  const botId = game && mode === "solo" ? awaitedId(game, true) : null;
  const [lastMove, setLastMove] = useState(NO_MOVE);
  const before = useRef<GameState | null>(null);
  useEffect(() => {
    const hasPaid = !!game && !!before.current && hasAnyonePaid(before.current, game);
    before.current = game;
    if (!game || !botId) return;
    const isPowerTold = game.players.some((p) => p.powerToldAt === game.turn);
    const timer = window.setTimeout(() => setGame(playBot(game, botId, Math.random, level)), isPowerTold ? SIGNATURE_MS : hasPaid ? AFTER_CHIPS_MS : BOT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [game, botId, level]);

  const awaited = game && mode === "local" ? awaitedId(game, false) : null;
  const passTo = awaited && awaited !== seated ? game!.players.find((p) => p.id === awaited)! : null;

  function start(nextMode: LocalMode, count: number, captains: Captain[], nextLevel: Level, hasPowers: boolean) {
    const seats = lineUp(nextMode, count, captains).map(({ power, ...seat }, i) => ({ id: `p${i}`, ...seat, power: hasPowers ? power : undefined }));
    setMode(nextMode);
    setLevel(nextLevel);
    setSeated(nextMode === "solo" ? "p0" : "");
    setLastMove(NO_MOVE);
    setGame(createGame(seats));
  }

  function act(action: Action) {
    if (!game) return;
    try {
      const next = applyAction(game, seated, action);
      setGame(next);
      setLastMove(moveAfter(lastMove, publicView(game, null), publicView(next, null)));
      // A new hand was dealt: nobody is seated any more, not even the captain who pressed the button.
      if (mode === "local" && next.round !== game.round) setSeated("");
    } catch (error) {
      // A second click on a turn already played is harmless; anything else is a real bug.
      if (!(error instanceof RuleError)) throw error;
    }
  }

  return {
    mode,
    /** Never computed while the device changes hands: the next captain's cards stay out of the page. */
    view: game && !passTo ? sharedView(game, seated, mode) : null,
    passTo,
    /** The table closes while the device changes hands: the next captain still has to read what was just played. */
    lastMove,
    start,
    act,
    sit: () => passTo && setSeated(passTo.id),
    quit: () => setGame(null),
  };
}
