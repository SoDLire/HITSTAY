"use client";

import { useEffect, useState } from "react";
import { parseAvatar, randomAvatar, type AvatarConfig } from "@/avatar/config";
import { buildAiView, chooseAiAction } from "@/hitstay/ai";
import { applyAction, createGame, publicView } from "@/hitstay/game";
import { RuleError, type Action, type GameState, type PublicState } from "@/hitstay/types";

export type LocalMode = "solo" | "local";

const BOT_DELAY_MS = 900;
const BOTS: { name: string; avatar: AvatarConfig }[] = [
  { name: "Akane", avatar: parseAvatar({ base: "female", skin: "warm", hair: "signature", hairColor: "ink", outfit: "captain", outfitColor: "vermilion" }) },
  { name: "Genzo", avatar: parseAvatar({ base: "male", skin: "bronze", hair: "none", beard: "full", hairColor: "ash", outfit: "shirt", outfitColor: "ivory", marks: "brow" }) },
  { name: "Mori", avatar: parseAvatar({ base: "male", skin: "ivory", hair: "second", hairColor: "ink", outfit: "captain", outfitColor: "carbon", eyepatch: "on" }) },
  { name: "Suzu", avatar: parseAvatar({ base: "female", skin: "ebony", hair: "locs", hairColor: "umber", outfit: "noragi", outfitColor: "teal", implant: "on" }) },
  { name: "Renji", avatar: parseAvatar({ base: "male", skin: "warm", hair: "signature", hairColor: "vermilion", outfit: "noragi", outfitColor: "indigo", marks: "cheek" }) },
];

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

  const botId = game && mode === "solo" ? awaitedId(game, true) : null;
  useEffect(() => {
    if (!game || !botId) return;
    const timer = window.setTimeout(() => setGame(applyAction(game, botId, chooseAiAction(buildAiView(game, botId), Math.random))), BOT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [game, botId]);

  const awaited = game && mode === "local" ? awaitedId(game, false) : null;
  const passTo = awaited && awaited !== seated ? game!.players.find((p) => p.id === awaited)! : null;

  function start(nextMode: LocalMode, count: number, me: { name: string; avatar: AvatarConfig }, captain: string) {
    const others = Array.from({ length: count - 1 }, (_, i) => nextMode === "solo"
      ? { id: `p${i + 1}`, ...BOTS[i], isBot: true }
      : { id: `p${i + 1}`, name: `${captain} ${i + 2}`, avatar: randomAvatar(), isBot: false });
    setMode(nextMode);
    setSeated(nextMode === "solo" ? "p0" : "");
    setGame(createGame([{ id: "p0", ...me, isBot: false }, ...others]));
  }

  function act(action: Action) {
    if (!game) return;
    try {
      const next = applyAction(game, seated, action);
      setGame(next);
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
    start,
    act,
    sit: () => passTo && setSeated(passTo.id),
    quit: () => setGame(null),
  };
}
