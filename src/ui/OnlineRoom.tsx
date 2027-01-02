"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { COPY } from "@/i18n/hitstay";
import { shown } from "@/table3d/link";
import { End } from "./End";
import { History } from "./Drawer";
import { Icon, MODE_ICONS } from "./HomeArt";
import { Lobby } from "./Lobby";
import type { Profile } from "./storage";
import { Table } from "./Table";
import { useRoom } from "./useRoom";

/** A table as it opens: the host changes it before casting off. */
const SIZE = 4;

export function OnlineRoom({ profile, onPlaying }: { profile: Profile; /** A table takes the screen, or leaves it. */ onPlaying: (isPlaying: boolean) => void }) {
  const { lang, name, look, power, calm } = profile;
  const c = COPY[lang];
  const { session, room, deadline, error, isLost, isBusy, enter, send, leave } = useRoom();
  const [code, setCode] = useState("");
  const [isHistoryOpen, setHistoryOpen] = useState(false);
  // A rematch counts its turns from the start: nothing the last table remembers holds for it.
  const turn = room?.game?.turn ?? 0;
  const [played, setPlayed] = useState({ turn, games: 0 });
  if (turn !== played.turn) setPlayed({ turn, games: played.games + (turn < played.turn ? 1 : 0) });
  const me = { name: name || c.captain, avatar: look, power };
  const notice = isLost ? c.lost : error ? c.errors[error] ?? c.errors.unavailable : null;
  const alert = notice && <p className="notice" role="alert">{notice}</p>;

  // The table that was just left does not stay behind the menu.
  const isPlaying = Boolean(session && room?.game);
  useEffect(() => { if (!isPlaying) shown.set(null); }, [isPlaying]);
  useLayoutEffect(() => {
    onPlaying(isPlaying);
    return () => onPlaying(false);
  }, [isPlaying, onPlaying]);

  if (!session) {
    return (
      <main className="menu">
        <div className="panel">
          <h2><Icon name={MODE_ICONS.online} />{c.online}</h2>
          <button type="button" className="primary" disabled={isBusy} onClick={() => void enter({ ...me, size: SIZE })}>{c.create}</button>
          <form className="join" onSubmit={(event) => { event.preventDefault(); void enter({ action: "join", code, ...me }); }}>
            <input value={code} maxLength={5} aria-label={c.code} placeholder={c.code} autoCapitalize="characters" autoComplete="off" onChange={(event) => setCode(event.target.value.toUpperCase())} />
            <button type="submit" disabled={isBusy || code.length !== 5}>{c.join}</button>
          </form>
          {alert}
        </div>
      </main>
    );
  }
  if (!room) return <main className="menu"><div className="panel"><p className="code">{session.code}…</p>{alert}<button type="button" onClick={() => leave()}>{c.leave}</button></div></main>;

  // The server lets anyone start once the host is gone.
  const canStart = room.you === room.hostId || room.absent.includes(room.hostId);
  if (!room.game) return <Lobby lang={lang} room={room} canStart={canStart} onSend={(body) => void send(body)} onLeave={() => leave()}>{alert}</Lobby>;
  const game = room.game;
  return (
    <>
      <Table
        key={played.games} lang={lang} view={game} calm={calm} absent={room.absent} ready={room.ready} deadline={deadline} onLeave={() => leave()}
        onAct={(action) => void send({ type: "act", turn: game.turn, round: game.round, action })} onHistory={() => setHistoryOpen(true)}
      >
        <End lang={lang} view={game} onAgain={canStart ? () => void send({ type: "start" }) : undefined} />
      </Table>
      {alert}
      {isHistoryOpen && <History lang={lang} view={game} onClose={() => setHistoryOpen(false)} />}
    </>
  );
}
