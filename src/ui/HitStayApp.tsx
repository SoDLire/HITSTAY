"use client";

import { useEffect, useMemo, useState } from "react";
import { buildAiView, chooseAiAction } from "@/hitstay/ai";
import { applyAction, createGame, DEFAULT_AVATAR, handSum, legalActions, publicView } from "@/hitstay/game";
import type { Action, Avatar, GameState, Lang, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { setMute, sfx, unlockAudio } from "@/audio/table";
import { randomAvatar } from "./Avatar";
import { HitCard } from "./HitCard";
import { DEFAULT_MODULAR_LOOK, ModularPirateBust, OPPONENT_LOOKS, type ModularLook } from "./ModularPirateBust";
import { ModularCreatorControls, PrototypeLab } from "./PrototypeLab";
import { downloadBlob, victoryPng } from "./victoryHit";

const BOTS = [
  { name: "Akane", avatar: { skin: 1, face: 0, hat: "bandana", outfit: "kimono", beard: "none", accessory: "scar", accent: "#B91C30" } as Avatar },
  { name: "Genzo", avatar: { skin: 2, face: 1, hat: "kasa", outfit: "vest", beard: "stubble", accessory: "pipe", accent: "#C8A25A" } as Avatar },
  { name: "Mori", avatar: { skin: 0, face: 0, hat: "kabuto", outfit: "haori", beard: "goatee", accessory: "earring", accent: "#1F6F6A" } as Avatar },
  { name: "Suzu", avatar: { skin: 3, face: 1, hat: "tricorne", outfit: "leather", beard: "captain", accessory: "eyepatch", accent: "#3D4C6B" } as Avatar },
];

type Screen = "menu" | "avatar" | "setup" | "table" | "online" | "lab";

export function HitStayApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [screen, setScreen] = useState<Screen>("menu");
  const [name, setName] = useState("Captain");
  const [avatar] = useState<Avatar>(DEFAULT_AVATAR);
  const [look, setLook] = useState<ModularLook>(DEFAULT_MODULAR_LOOK);
  const [guides, setGuides] = useState(false);
  const [count, setCount] = useState(5);
  const [mode, setMode] = useState<"solo" | "local">("solo");
  const [game, setGame] = useState<GameState | null>(null);
  const [viewer, setViewer] = useState("p0");
  const [curtain, setCurtain] = useState<string | null>(null);
  const [history, setHistory] = useState(false);
  const [rules, setRules] = useState(false);
  const [muted, setMuted] = useState(false);
  const c = COPY[lang];

  const view = useMemo(() => (game ? publicView(game, viewer) : null), [game, viewer]);

  useEffect(() => {
    if (!game || mode !== "solo") return;
    const actorId = game.phase === "reveal"
      ? game.players.find((p) => p.isBot && p.revealIndex == null)?.id
      : game.toAct && game.players.find((p) => p.id === game.toAct)?.isBot
        ? game.toAct
        : null;
    if (!actorId) return;
    const timer = window.setTimeout(() => {
      const action = chooseAiAction(buildAiView(game, actorId), Math.random);
      try {
        setGame(applyAction(game, actorId, action));
        sfx(action.type === "hit" ? "card" : "chip");
      } catch {
        const legal = legalActions(game, actorId);
        if (legal[0] === "reveal") setGame(applyAction(game, actorId, { type: "reveal", index: 0 }));
        else if (legal.includes("check")) setGame(applyAction(game, actorId, { type: "check" }));
        else if (legal.includes("stay")) setGame(applyAction(game, actorId, { type: "stay" }));
        else if (legal.includes("call")) setGame(applyAction(game, actorId, { type: "call" }));
      }
    }, 550);
    return () => window.clearTimeout(timer);
  }, [game, mode]);

  useEffect(() => {
    if (!game || mode !== "local") return;
    if (game.phase === "reveal") {
      const pending = game.players.find((p) => !p.eliminated && p.revealIndex == null);
      if (pending && pending.id !== viewer) {
        setViewer(pending.id);
        setCurtain(pending.name);
      }
    } else if (game.toAct && game.toAct !== viewer) {
      const actor = game.players.find((p) => p.id === game.toAct);
      if (actor) {
        setViewer(actor.id);
        setCurtain(actor.name);
      }
    }
  }, [game, mode, viewer]);

  function start(nextMode: "solo" | "local") {
    unlockAudio();
    sfx("die");
    const seats = [{ id: "p0", name, avatar, isBot: false }];
    for (let i = 1; i < count; i++) {
      seats.push(nextMode === "solo"
        ? { id: `p${i}`, name: BOTS[i - 1].name, avatar: BOTS[i - 1].avatar, isBot: true }
        : { id: `p${i}`, name: `Captain ${i + 1}`, avatar: randomAvatar(), isBot: false });
    }
    setMode(nextMode);
    setGame(createGame(seats, `local-${Date.now()}`));
    setViewer("p0");
    setScreen("table");
    if (nextMode === "local") setCurtain(name);
  }

  function act(action: Action) {
    if (!game) return;
    try {
      setGame(applyAction(game, viewer, action));
      sfx(action.type === "hit" || action.type === "reveal" ? "card" : "chip");
    } catch {
      /* illegal clicks are ignored */
    }
  }

  const me = game?.players.find((p) => p.id === viewer);
  const mySum = me ? handSum(me) : 0;

  return (
    <div className="sea">
      <header className="topbar">
        <strong>KUROSHIO · HIT, STAY</strong>
        <div>
          <button type="button" onClick={() => setLang(lang === "en" ? "fr" : "en")}>{lang === "en" ? "FR" : "EN"}</button>
          <button type="button" onClick={() => { const next = !muted; setMute(next); setMuted(next); }}>{muted ? c.unmute : c.mute}</button>
          <button type="button" onClick={() => setRules(true)}>{c.rules}</button>
          <button type="button" onClick={() => setScreen("avatar")}>{c.avatar}</button>
          {screen !== "menu" && <button type="button" onClick={() => { setScreen("menu"); setGame(null); }}>{c.back}</button>}
        </div>
      </header>

      {screen === "menu" && (
        <main className="menu">
          <ModularPirateBust look={look} size={168} label="Votre pirate" />
          <h1>HIT, STAY</h1>
          <p>{c.tagline}</p>
          <p className="quiet">{c.credit}</p>
          <div className="menu-grid">
            <button type="button" onClick={() => { setMode("solo"); setScreen("setup"); }}><b>{c.solo}</b><span>{c.soloSub}</span></button>
            <button type="button" onClick={() => { setMode("local"); setScreen("setup"); }}><b>{c.local}</b><span>{c.localSub}</span></button>
            <button type="button" onClick={() => setScreen("online")}><b>{c.online}</b><span>{c.onlineSub}</span></button>
            <button type="button" className="primary" onClick={() => setScreen("lab")}><b>Prototype Modulaire PNG</b><span>Calques 512×512, éditeur et table réelle</span></button>
          </div>
          <p className="quiet">{c.fictional}</p>
        </main>
      )}

      {screen === "avatar" && (
        <main className="menu">
          <div className="panel">
            <ModularCreatorControls look={look} onChange={setLook} />
            <label>{c.name}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={18} /></label>
            <button type="button" onClick={() => setScreen("lab")}>Prototype Modulaire PNG</button>
            <button type="button" className="primary" onClick={() => setScreen("menu")}>{c.back}</button>
          </div>
        </main>
      )}

      {screen === "lab" && (
        <PrototypeLab look={look} guides={guides} onChange={setLook} onGuides={setGuides} onBack={() => setScreen("menu")} />
      )}

      {screen === "setup" && (
        <main className="menu">
          <div className="panel">
            <h2>{mode === "solo" ? c.solo : c.local}</h2>
            <div className="row">{[2, 3, 4, 5].map((n) => <button key={n} type="button" className={count === n ? "on" : ""} onClick={() => setCount(n)}>{n}</button>)}</div>
            <button type="button" className="primary" onClick={() => start(mode)}>{c.start}</button>
          </div>
        </main>
      )}

      {screen === "online" && <OnlineRoom lang={lang} name={name} avatar={avatar} look={look} />}

      {screen === "table" && game && view && me && (
        <Table
          lang={lang}
          view={view}
          mySum={mySum}
          myCount={me.hole.length + me.hits.length}
          canAct={mode === "solo" ? viewer === "p0" : !curtain}
          onAct={act}
          onHistory={() => setHistory(true)}
          curtain={curtain}
          onReady={() => setCurtain(null)}
          onContinue={() => act({ type: "continue" })}
          look={look}
        />
      )}

      {history && game && (
        <aside className="drawer">
          <button type="button" onClick={() => setHistory(false)}>{c.back}</button>
          <h2>{c.history}</h2>
          {game.history.slice().reverse().map((round) => (
            <article key={round.round}>
              <b>{c.round} {round.round} · {c.limit} {round.limit} · {c.pot} {round.pot}</b>
              {round.players.map((p) => <p key={p.id}>{p.name}: {p.folded ? "FOLD" : `${p.cards.join(" ")} = ${p.sum}`}</p>)}
              <p>{round.winners.map((id) => game.players.find((p) => p.id === id)?.name ?? id).join(", ")}</p>
            </article>
          ))}
        </aside>
      )}

      {rules && (
        <aside className="drawer">
          <button type="button" onClick={() => setRules(false)}>{c.back}</button>
          <h2>{c.rules}</h2>
          <p>{c.rulesBody}</p>
          <p>{c.fictional}</p>
        </aside>
      )}
    </div>
  );
}

function seatLook(playerId: string, you: string | null, look: ModularLook): ModularLook {
  if (playerId === you) return look;
  const index = Math.max(0, Number(playerId.replace(/\D/g, "")) - 1);
  return OPPONENT_LOOKS[index % OPPONENT_LOOKS.length];
}

function Table({
  lang, view, mySum, myCount, canAct, onAct, onHistory, curtain, onReady, onContinue, look,
}: {
  lang: Lang;
  view: PublicState;
  mySum: number;
  myCount: number;
  canAct: boolean;
  onAct: (a: Action) => void;
  onHistory: () => void;
  curtain: string | null;
  onReady: () => void;
  onContinue: () => void;
  look: ModularLook;
}) {
  const c = COPY[lang];
  const me = view.players.find((p) => p.id === view.you);
  const callout = view.phase === "reveal" ? c.croupierReveal : view.phase === "hitstay" ? c.croupierHit : view.phase === "showdown" || view.phase === "between" || view.phase === "over" ? c.croupierShow : c.croupierBet;
  const myTurn = canAct && (view.phase === "reveal" ? me && !me.revealed : view.toAct === view.you);

  return (
    <main className="table">
      <section className="croupier">
        <div className="dealer">番</div>
        <p>{callout}</p>
      </section>
      <section className="felt">
        <div className="die" aria-label={`Limit ${view.limit}`}>{view.die ?? "–"}</div>
        <div className="badge">{c.limit} {view.limit}</div>
        <div>{c.pot} {view.pot}</div>
        <div>{c.deck} {view.deckCount}</div>
        <div>{c.round} {view.round} · {c.ante} {view.ante}</div>
      </section>
      <section className="seats">
        {view.players.filter((p) => p.id !== view.you).map((p) => (
          <article key={p.id} className={p.folded || p.eliminated ? "seat dim" : "seat"}>
            <ModularPirateBust look={seatLook(p.id, view.you, look)} size={88} label={p.name} />
            <b>{p.name}</b>
            <span>{p.chips} {c.chips}</span>
            <span> · {p.committed}</span>
            {p.badge && <em>{p.badge}</em>}
            <div className="mini">
              {p.hole.map((card, i) => <HitCard key={i} value={card?.value} hidden={!card} />)}
              {p.hits.map((card) => <HitCard key={card.id} value={card.value} />)}
            </div>
          </article>
        ))}
      </section>
      <section className="dock">
        <div className="readout">
          {me && <ModularPirateBust look={look} size={88} label={me.name} />}
          <b>{me?.name}</b>
          <span>{me?.chips} {c.chips}</span>
          <span>{c.sum} {mySum} / {c.limit} {view.limit}</span>
          <span>{c.cards} {myCount}</span>
          {mySum > view.limit && <span className="warn">{c.over}</span>}
        </div>
        <div className="hand">
          {me?.hole.map((card, i) => (
            <HitCard key={i} value={card?.value} hidden={!card} onClick={myTurn && view.phase === "reveal" ? () => onAct({ type: "reveal", index: i }) : undefined} />
          ))}
          {me?.hits.map((card) => <HitCard key={card.id} value={card.value} />)}
        </div>
        {myTurn && view.phase === "reveal" && <p>{c.reveal}</p>}
        {myTurn && (view.phase === "bet1" || view.phase === "bet2") && me && (
          <div className="row">
            {me.committed === view.currentBet ? <button type="button" onClick={() => onAct({ type: "check" })}>{c.check}</button> : <button type="button" onClick={() => onAct({ type: "call" })}>{c.call}</button>}
            <button type="button" onClick={() => onAct({ type: "raise", by: 1 })}>{c.raise}</button>
            <button type="button" onClick={() => onAct({ type: "fold" })}>{c.fold}</button>
          </div>
        )}
        {myTurn && view.phase === "hitstay" && (
          <div className="row">
            <button type="button" className="primary" onClick={() => onAct({ type: "hit" })}>{c.hit}</button>
            <button type="button" onClick={() => onAct({ type: "stay" })}>{c.stay}</button>
          </div>
        )}
        {(view.phase === "showdown" || view.phase === "between") && (
          <div>
            <p>{view.winners.map((id) => view.players.find((p) => p.id === id)?.name).join(", ")}</p>
            <button type="button" className="primary" onClick={onContinue}>{c.next}</button>
          </div>
        )}
        {view.phase === "over" && (
          <End lang={lang} view={view} />
        )}
        <button type="button" onClick={onHistory}>{c.history}</button>
      </section>
      {curtain && (
        <div className="curtain">
          <div className="panel">
            <p>{c.pass}</p>
            <h2>{curtain}</h2>
            <button type="button" className="primary" onClick={onReady}>{c.ready}</button>
          </div>
        </div>
      )}
    </main>
  );
}

function End({ lang, view }: { lang: Lang; view: PublicState }) {
  const c = COPY[lang];
  const order = view.standings.length ? view.standings : view.players.slice().sort((a, b) => b.chips - a.chips).map((p) => p.id);
  return (
    <div>
      <h2>{c.winner}</h2>
      {order.map((id, i) => <p key={id}>{i + 1}. {view.players.find((p) => p.id === id)?.name}</p>)}
      <button type="button" className="primary" onClick={() => void victoryPng(order.map((id, i) => `${i + 1}. ${view.players.find((p) => p.id === id)?.name}`), c.winner).then((b) => downloadBlob(b, "kuroshio-hit-stay.png"))}>{c.download}</button>
      <button type="button" onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`KUROSHIO HIT, STAY\n${order.map((id) => view.players.find((p) => p.id === id)?.name).join(" · ")}\n@SoDLire · Built with Grok`)}`, "_blank")}>{c.share}</button>
    </div>
  );
}

function OnlineRoom({ lang, name, avatar, look }: { lang: Lang; name: string; avatar: Avatar; look: ModularLook }) {
  const c = COPY[lang];
  const [code, setCode] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [room, setRoom] = useState<{ code: string; hostId: string; seats: { id: string; name: string }[]; game: PublicState | null } | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!room || !token) return;
    const id = window.setInterval(() => {
      void fetch(`/api/rooms/${room.code}`, { headers: { "x-player-token": token } }).then((r) => r.json()).then((data) => { if (!data.error) setRoom(data); });
    }, 900);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.code, token]);

  async function enter(join: boolean) {
    setError(null);
    const res = await fetch("/api/rooms", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(join ? { action: "join", code, name, avatar } : { name, avatar }) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Room unavailable"); return; }
    setToken(data.token);
    setPlayerId(data.playerId);
    setRoom(data.room);
  }

  async function send(body: object) {
    if (!room || !token) return;
    const res = await fetch(`/api/rooms/${room.code}`, { method: "POST", headers: { "content-type": "application/json", "x-player-token": token }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!data.error) setRoom(data);
  }

  const game = room?.game;
  const me = game?.players.find((p) => p.id === playerId);
  return (
    <main className={game ? "table" : "menu"}>
      {!room && (
        <div className="panel">
          <h2>{c.online}</h2>
          <button type="button" className="primary" onClick={() => void enter(false)}>{c.create}</button>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={c.code} />
          <button type="button" onClick={() => void enter(true)}>{c.join}</button>
          {error && <p>{error}</p>}
        </div>
      )}
      {room && !game && (
        <div className="panel">
          <p>{c.code}: {room.code}</p>
          <p>{c.waiting}: {room.seats.map((s) => s.name).join(", ")}</p>
          {playerId === room.hostId && <button type="button" className="primary" onClick={() => void send({ type: "start" })}>{c.cast}</button>}
        </div>
      )}
      {game && me && (
        <Table
          lang={lang}
          view={{ ...game, you: playerId }}
          mySum={me.sum ?? 0}
          myCount={me.count}
          canAct
          onAct={(action) => void send({ type: "act", action })}
          onHistory={() => undefined}
          curtain={null}
          onReady={() => undefined}
          onContinue={() => void send({ type: "act", action: { type: "continue" } })}
          look={look}
        />
      )}
    </main>
  );
}
