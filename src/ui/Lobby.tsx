import type { ReactNode } from "react";
import { BOTS } from "@/avatar/crew";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import type { RoomView } from "@/server/rooms";
import { Emblem } from "./PowerMark";
import { PowerMode, PowerPicker } from "./PowerPicker";
import { COUNTS } from "./Setup";

type Props = { lang: Lang; room: RoomView; canStart: boolean; onSend: (body: object) => void; onLeave: () => void; /** What went wrong. */ children: ReactNode };

/** An online room before the game: the code to share, how many sit down, and who is there. */
export function Lobby({ lang, room, canStart, onSend, onLeave, children }: Props) {
  const c = COPY[lang];
  const { seats, size, hasPowers } = room;
  const isHost = room.you === room.hostId;
  const crew = BOTS.slice(0, Math.max(0, (size ?? 0) - seats.length));
  const isReady = canStart && seats.length + crew.length > 1;
  const mine = seats.find(({ id }) => id === room.you)?.power ?? null;
  const owners = Object.fromEntries(seats.flatMap((seat) => (seat.power ? [[seat.power, seat.name]] : [])));
  return (
    <main className="menu">
      <div className="panel">
        <p>{c.code}</p>
        <h2 className="code">{room.code}</h2>
        <p id="size">{isHost ? c.players : c.tableOf(size ?? COUNTS[COUNTS.length - 1])}</p>
        {isHost && (
          <div className="numbers" role="group" aria-labelledby="size">
            {COUNTS.map((n) => <button key={n} type="button" aria-pressed={size === n} disabled={n < seats.length} onClick={() => onSend({ type: "size", size: n })}><b>{n}</b></button>)}
          </div>
        )}
        <ul className="lobby">
          {/* Seats are numbered again when someone leaves: the next captain must not wear the face of the last one. */}
          {seats.map((seat) => <li key={`${seat.id} ${seat.name}`}><PirateAvatar look={seat.avatar} label={seat.name} /><b>{seat.name}</b>{hasPowers && seat.power && <span className="has-power"><Emblem power={seat.power} />{c.powers[seat.power]}</span>}{room.absent.includes(seat.id) && <small>{c.absent}</small>}</li>)}
          {crew.map((bot) => <li key={bot.name} className="bot"><PirateAvatar look={bot.avatar} label="" /><b>{bot.name}</b><small>{c.bot}</small></li>)}
        </ul>
        {crew.length > 0 && <p className="about">{c.crewJoins}</p>}
        {isHost ? <PowerMode lang={lang} hasPowers={hasPowers} onChange={(next) => onSend({ type: "mode", hasPowers: next })} /> : !hasPowers && <p>{POWER_COPY[lang].without}</p>}
        {hasPowers && <PowerPicker lang={lang} label={POWER_COPY[lang].yours} value={mine} owners={owners} isLocked onPick={(power) => onSend({ type: "choose", power })} />}
        {canStart && <button type="button" className="primary" disabled={!isReady} onClick={() => onSend({ type: "start" })}>{c.cast}</button>}
        {!isReady && <p>{c.waiting}…</p>}
        {children}
        <button type="button" className="link" onClick={onLeave}>{c.leave}</button>
      </div>
    </main>
  );
}
