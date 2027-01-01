"use client";

import { PirateAvatar } from "@/avatar/PirateAvatar";
import { LEVELS, type Level } from "@/hitstay/ai";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { Icon, MODE_ICONS } from "./HomeArt";
import type { Captain } from "./storage";
import { lineUp, type LocalMode } from "./useLocalGame";

const COUNTS = [2, 3, 4, 5, 6];

type Props = {
  lang: Lang;
  mode: LocalMode;
  count: number;
  level: Level;
  captains: Captain[];
  nameOf: (seat: number) => string;
  /** The table is being set: the game starts by itself. */
  isSetting: boolean;
  onCount: (count: number) => void;
  onLevel: (level: Level) => void;
  onEdit: (seat: number) => void;
  onStart: () => void;
};

/** Who sits down, before a game on this device. */
export function Setup({ lang, mode, count, level, captains, nameOf, isSetting, onCount, onLevel, onEdit, onStart }: Props) {
  const c = COPY[lang];
  const isSolo = mode === "solo";
  const crew = lineUp("solo", COUNTS.length + 1, captains);
  return (
    <main className="menu">
      <div className="panel">
        <h2><Icon name={MODE_ICONS[mode]} />{c[mode]}</h2>
        <p id="count">{c.players}</p>
        {/* Alone, you see who takes each seat. Together, everyone is drawn just below. */}
        <div className={isSolo ? "numbers crew" : "numbers"} role="group" aria-labelledby="count">
          {isSolo && <span><PirateAvatar look={crew[0].avatar} label="" className="face" /><b>{c.you}</b></span>}
          {COUNTS.map((n) => (
            <button key={n} type="button" aria-pressed={count === n} className={n <= count ? "seated" : undefined} onClick={() => onCount(n)}>
              {isSolo && <PirateAvatar look={crew[n - 1].avatar} label="" className="face" />}<b>{n}</b>
            </button>
          ))}
        </div>
        {isSolo ? (
          <>
            <p id="level">{c.level}</p>
            <div className="levels" role="group" aria-labelledby="level">
              {LEVELS.map((id) => <button key={id} type="button" aria-pressed={level === id} onClick={() => onLevel(id)}><b>{c.levels[id].name}</b><span>{c.levels[id].about}</span></button>)}
            </div>
          </>
        ) : (
          <>
            <p>{c.makeYours}</p>
            <div className="mates">
              {captains.slice(0, count).map((captain, seat) => (
                <button key={seat} type="button" onClick={() => onEdit(seat)}>
                  <PirateAvatar look={captain.look} label="" /><b>{nameOf(seat)}</b><span>{c.customize}</span>
                </button>
              ))}
            </div>
          </>
        )}
        <button type="button" className="primary" aria-disabled={isSetting} onClick={onStart}>{isSetting ? c.setting : c.start}</button>
      </div>
    </main>
  );
}
