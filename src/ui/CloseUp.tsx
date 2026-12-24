"use client";

import { useEffect, useRef, useState } from "react";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import type { Lang, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";

type Shot = { kind: "hesitates" | "bold" | "wins" | "falls"; player: PublicPlayer; key: string };

const HESITATION_MS = 8_000;
const SHOT_MS = 1_900;
const BOLD_RAISE = 5;

function findShot(before: PublicState, now: PublicState): Shot | null {
  const key = `${now.round}-${now.turn}`;
  if (now.phase === "showdown" && before.phase !== "showdown") {
    const player = now.players.find((p) => p.id === now.winners[0]);
    return player ? { kind: "wins", player, key } : null;
  }
  const fallen = now.players.find((p) => p.eliminated && !before.players.find((b) => b.id === p.id)?.eliminated);
  if (fallen) return { kind: "falls", player: fallen, key };
  if (now.round === before.round && now.currentBet - before.currentBet >= BOLD_RAISE) {
    const player = now.players.find((p) => p.committed === now.currentBet && before.players.find((b) => b.id === p.id)?.committed !== p.committed);
    if (player) return { kind: "bold", player, key };
  }
  return null;
}

/** Short manga panels. Pure staging: they never take a click and only use what the viewer already sees. */
export function CloseUp({ lang, view, calm }: { lang: Lang; view: PublicState; calm: boolean }) {
  const [shot, setShot] = useState<Shot | null>(null);
  const previous = useRef(view);

  useEffect(() => {
    const next = findShot(previous.current, view);
    previous.current = view;
    if (next) setShot(next);
  }, [view]);

  useEffect(() => {
    if (!view.toAct) return;
    const timer = window.setTimeout(() => {
      const player = previous.current.players.find((p) => p.id === view.toAct);
      if (player) setShot({ kind: "hesitates", player, key: `wait-${view.turn}` });
    }, HESITATION_MS);
    return () => window.clearTimeout(timer);
  }, [view.toAct, view.turn]);

  useEffect(() => {
    if (!shot) return;
    const timer = window.setTimeout(() => setShot(null), SHOT_MS);
    return () => window.clearTimeout(timer);
  }, [shot]);

  if (!shot || calm) return null;
  return (
    <div key={shot.key} className={`closeup ${shot.kind}`} aria-hidden="true">
      <PirateAvatar look={shot.player.avatar} label={shot.player.name} className="face" />
      <p><b>{shot.player.name}</b>{COPY[lang].shots[shot.kind]}</p>
    </div>
  );
}
