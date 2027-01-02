"use client";

import { useState } from "react";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import { LEVELS, type Level } from "@/hitstay/ai";
import type { Power } from "@/hitstay/gauge";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import { Icon, MODE_ICONS } from "./HomeArt";
import { Emblem } from "./PowerMark";
import { PowerMode, PowerPicker } from "./PowerPicker";
import type { Captain } from "./storage";
import { lineUp, type LocalMode } from "./useLocalGame";

export const COUNTS = [2, 3, 4, 5, 6];

type Props = {
  lang: Lang;
  mode: LocalMode;
  count: number;
  level: Level;
  captains: Captain[];
  nameOf: (seat: number) => string;
  /** The table is being set: the game starts by itself. */
  isSetting: boolean;
  hasPowers: boolean;
  onPowers: (hasPowers: boolean) => void;
  onPower: (seat: number, power: Power) => void;
  onCount: (count: number) => void;
  onLevel: (level: Level) => void;
  onEdit: (seat: number) => void;
  onStart: () => void;
};

/** Who sits down, before a game on this device. */
export function Setup({ lang, mode, count, level, captains, nameOf, isSetting, hasPowers, onPowers, onPower, onCount, onLevel, onEdit, onStart }: Props) {
  const c = COPY[lang];
  const isSolo = mode === "solo";
  /** Together, whose power is being chosen. */
  const [chooser, setChooser] = useState(0);
  const seat = isSolo || chooser >= count ? 0 : chooser;
  const people = captains.slice(0, count);
  const owners = isSolo ? {} : Object.fromEntries(people.map((captain, i) => [captain.power, nameOf(i)]));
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
              {people.map((captain, i) => (
                <div key={i}>
                  <button type="button" onClick={() => onEdit(i)}><PirateAvatar look={captain.look} label="" /><b>{nameOf(i)}</b><span>{c.customize}</span></button>
                  {hasPowers && <button type="button" className="pick-power" aria-pressed={i === seat} aria-label={`${POWER_COPY[lang].of(nameOf(i))} : ${c.powers[captain.power]}`} onClick={() => setChooser(i)}><Emblem power={captain.power} /><span>{c.powers[captain.power]}</span></button>}
                </div>
              ))}
            </div>
          </>
        )}
        <PowerMode lang={lang} hasPowers={hasPowers} onChange={onPowers} />
        {hasPowers
          ? <PowerPicker lang={lang} label={isSolo ? POWER_COPY[lang].yours : POWER_COPY[lang].of(nameOf(seat))} value={captains[seat].power} owners={owners} onPick={(power) => onPower(seat, power)} />
          : <p className="about">{POWER_COPY[lang].classic}</p>}
        <button type="button" className="primary" aria-disabled={isSetting} onClick={onStart}>{isSetting ? c.setting : c.start}</button>
      </div>
    </main>
  );
}
