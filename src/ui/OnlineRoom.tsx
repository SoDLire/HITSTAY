"use client";

import { useEffect, useState } from "react";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import { COPY } from "@/i18n/hitstay";
import { shown } from "@/table3d/link";
import { End } from "./End";
import { History } from "./Drawer";
import type { Profile } from "./storage";
import { Table } from "./Table";
import { useRoom } from "./useRoom";

export function OnlineRoom({ profile }: { profile: Profile }) {
  const { lang, name, look, calm } = profile;
  const c = COPY[lang];
  const { session, room, deadline, error, isLost, isBusy, enter, send, leave } = useRoom();
  const [code, setCode] = useState("");
  const [isHistoryOpen, setHistoryOpen] = useState(false);
  const me = { name: name || c.captain, avatar: look };
  const notice = isLost ? c.lost : error ? c.errors[error] ?? c.errors.unavailable : null;
  const alert = notice && <p className="notice" role="alert">{notice}</p>;

  // The table that was just left does not stay behind the menu.
  const isPlaying = Boolean(session && room?.game);
  useEffect(() => { if (!isPlaying) shown.set(null); }, [isPlaying]);

  if (!session) {
    return (
      <main className="menu">
        <div className="paper panel">
          <h2>{c.online}</h2>
          <button type="button" className="primary" disabled={isBusy} onClick={() => void enter(me)}>{c.create}</button>
          <form className="row" onSubmit={(event) => { event.preventDefault(); void enter({ action: "join", code, ...me }); }}>
            <input value={code} maxLength={5} aria-label={c.code} placeholder={c.code} autoCapitalize="characters" autoComplete="off" onChange={(event) => setCode(event.target.value.toUpperCase())} />
            <button type="submit" disabled={isBusy || code.length !== 5}>{c.join}</button>
          </form>
          {alert}
        </div>
      </main>
    );
  }
  if (!room) return <main className="menu"><div className="paper panel"><p>{session.code}…</p>{alert}<button type="button" onClick={() => leave()}>{c.leave}</button></div></main>;

  // The server lets anyone start once the host is gone.
  const canStart = room.you === room.hostId || room.absent.includes(room.hostId);
  if (!room.game) {
    return (
      <main className="menu">
        <div className="paper panel">
          <p>{c.code}</p>
          <h2 className="code">{room.code}</h2>
          <ul className="lobby">
            {room.seats.map((seat) => <li key={seat.id}><PirateAvatar look={seat.avatar} label={seat.name} /><b>{seat.name}</b>{room.absent.includes(seat.id) && <small>{c.absent}</small>}</li>)}
          </ul>
          {canStart && <button type="button" className="primary" disabled={room.seats.length < 2} onClick={() => void send({ type: "start" })}>{c.cast}</button>}
          {!(canStart && room.seats.length > 1) && <p>{c.waiting}…</p>}
          {alert}
          <button type="button" className="link" onClick={() => leave()}>{c.leave}</button>
        </div>
      </main>
    );
  }
  const game = room.game;
  return (
    <>
      <Table
        lang={lang} view={game} calm={calm} absent={room.absent} ready={room.ready} deadline={deadline} onLeave={() => leave()}
        onAct={(action) => void send({ type: "act", turn: game.turn, round: game.round, action })} onHistory={() => setHistoryOpen(true)}
      >
        <End lang={lang} view={game} onAgain={canStart ? () => void send({ type: "start" }) : undefined} />
      </Table>
      {alert}
      {isHistoryOpen && <History lang={lang} view={game} onClose={() => setHistoryOpen(false)} />}
    </>
  );
}
