"use client";

import type { Lang, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { downloadBlob, victoryPng } from "./victoryHit";

/** "1. Akane", "2. Mori, Suzu": captains eliminated together share their rank. */
function ranking(view: PublicState): string[] {
  const names = view.standings.map((group) => group.map((id) => view.players.find((p) => p.id === id)?.name ?? id).join(", "));
  return names.map((name, i) => `${1 + view.standings.slice(0, i).flat().length}. ${name}`);
}

export function End({ lang, view, onAgain }: { lang: Lang; view: PublicState; onAgain?: () => void }) {
  const c = COPY[lang];
  const lines = ranking(view);
  const tweet = `KUROSHIO HIT, STAY\n${lines.join("\n")}\n@SoDLire · Built with Grok`;
  return (
    <div className="end">
      <ol>{lines.map((line) => <li key={line}>{line}</li>)}</ol>
      <div className="row">
        {onAgain && <button type="button" className="primary" onClick={onAgain}>{c.again}</button>}
        <button type="button" onClick={() => void victoryPng(lines, c.winner).then((blob) => downloadBlob(blob, "kuroshio-hit-stay.png"))}>{c.download}</button>
        <a className="button" target="_blank" rel="noopener noreferrer" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(tweet)}`}>{c.share}</a>
      </div>
    </div>
  );
}
