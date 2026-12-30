"use client";

import { useEffect, useState } from "react";
import { setMute, sfx, unlockAudio } from "@/audio/table";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import { LEVELS } from "@/hitstay/ai";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { Ambience } from "./Ambience";
import { Creator } from "./Creator";
import { Drawer, History } from "./Drawer";
import { End } from "./End";
import { OnlineRoom } from "./OnlineRoom";
import { DEFAULT_PROFILE, loadProfile, loadSession, saveProfile, type Captain, type Profile } from "./storage";
import { Table } from "./Table";
import { useLocalGame, type LocalMode } from "./useLocalGame";

type Screen = "menu" | "avatar" | "solo" | "local" | "table" | "online";

export function HitStayApp() {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [screen, setScreen] = useState<Screen>("menu");
  const [count, setCount] = useState(4);
  /** Whose captain is in the editor, by seat, and where it was opened from. */
  const [editor, setEditor] = useState<{ seat: number; from: "menu" | "local" }>({ seat: 0, from: "menu" });
  const [drawer, setDrawer] = useState<"rules" | "history" | null>(null);
  const local = useLocalGame();
  const { lang, name, look, mates, calm, muted, level } = profile;
  const captains: Captain[] = [{ name, look }, ...mates];
  const edited = captains[editor.seat];
  const c = COPY[lang];
  const isAtSea = screen === "table" || screen === "online";

  /** Each game gets a table of its own: a new one starts by dealing, even if the last ended in its first round. */
  const [gameCount, setGameCount] = useState(0);
  useEffect(() => {
    setProfile(loadProfile());
    if (loadSession()) setScreen("online");
  }, []);
  useEffect(() => setMute(muted), [muted]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  function update(change: Partial<Profile>) {
    const next = { ...profile, ...change };
    setProfile(next);
    saveProfile(next);
  }

  /** The first captain is the owner of this device: the same one plays alone and online. */
  function dress(change: Partial<Captain>) {
    update(editor.seat === 0 ? change : { mates: mates.map((mate, i) => (i + 1 === editor.seat ? { ...mate, ...change } : mate)) });
  }

  function openEditor(seat: number, from: "menu" | "local") {
    setEditor({ seat, from });
    setScreen("avatar");
  }

  const nameOf = (seat: number) => captains[seat].name.trim() || (seat === 0 ? c.captain : `${c.captain} ${seat + 1}`);

  function start(mode: LocalMode) {
    setGameCount((played) => played + 1);
    sfx("die");
    local.start(mode, count, captains.map((captain, seat) => ({ ...captain, name: nameOf(seat) })), level);
    setScreen("table");
  }

  return (
    <div className={calm ? "sea calm" : "sea"} onPointerDown={unlockAudio}>
      <Ambience calm={calm} />
      <header className="topbar">
        <strong><span>Kuroshio</span> <i>HIT, STAY</i></strong>
        {isAtSea && <button type="button" className="icon" popoverTarget="settings" aria-label={c.settings} title={c.settings}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zM10.4 2.5h3.2l.5 2.7 1.9.8 2.3-1.6 2.2 2.3-1.5 2.2.8 1.9 2.7.5v3.3l-2.7.5-.8 1.9 1.5 2.2-2.2 2.3-2.3-1.6-1.9.8-.5 2.7h-3.2l-.5-2.7-1.9-.8-2.3 1.6-2.2-2.3L4.9 17l-.8-1.9-2.7-.5v-3.3l2.7-.5.8-1.9-1.5-2.2 2.2-2.3L8 6l1.9-.8z" /></svg></button>}
        <nav id="settings" popover={isAtSea ? "auto" : undefined}>
          <button type="button" onClick={() => update({ lang: lang === "en" ? "fr" : "en" })}>{lang === "en" ? "FR" : "EN"}</button>
          <button type="button" onClick={() => update({ muted: !muted })}>{muted ? c.unmute : c.mute}</button>
          <button type="button" aria-pressed={!calm} onClick={() => update({ calm: !calm })}>{c.effects}</button>
          <button type="button" onClick={() => setDrawer("rules")}>{c.rules}</button>
          {screen !== "menu" && <button type="button" onClick={() => { setScreen(screen === "avatar" ? editor.from : "menu"); local.quit(); }}>{c.back}</button>}
        </nav>
      </header>

      {screen === "menu" && <Menu lang={lang} profile={profile} onOpen={(next) => (next === "avatar" ? openEditor(0, "menu") : setScreen(next))} />}
      {screen === "avatar" && <Creator lang={lang} look={edited.look} name={edited.name} placeholder={nameOf(editor.seat)} onLook={(next) => dress({ look: next })} onName={(next) => dress({ name: next })} onDone={() => setScreen(editor.from)} />}
      {(screen === "solo" || screen === "local") && (
        <main className="menu">
          <div className="paper panel">
            <h2>{c[screen]}</h2>
            <p id="count">{c.players}</p>
            <div className="row" role="group" aria-labelledby="count">
              {[2, 3, 4, 5, 6].map((n) => <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}>{n}</button>)}
            </div>
            {screen === "solo" && (
              <>
                <p id="level">{c.level}</p>
                <div className="levels" role="group" aria-labelledby="level">
                  {LEVELS.map((id) => <button key={id} type="button" aria-pressed={level === id} onClick={() => update({ level: id })}><b>{c.levels[id].name}</b><span>{c.levels[id].about}</span></button>)}
                </div>
              </>
            )}
            {screen === "local" && (
              <>
                <p>{c.makeYours}</p>
                <div className="mates">
                  {captains.slice(0, count).map((captain, seat) => (
                    <button key={seat} type="button" onClick={() => openEditor(seat, "local")}>
                      <PirateAvatar look={captain.look} label="" /><b>{nameOf(seat)}</b><span>{c.customize}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <button type="button" className="primary" onClick={() => start(screen)}>{c.start}</button>
          </div>
        </main>
      )}
      {screen === "online" && <OnlineRoom profile={profile} />}
      {screen === "table" && local.passTo && (
        <main className="menu">
          <div className="paper panel">
            <p>{c.pass}</p>
            <h2>{local.passTo.name}</h2>
            <button type="button" className="primary" onClick={local.sit}>{c.ready}</button>
          </div>
        </main>
      )}
      {screen === "table" && local.view && (
        <Table key={gameCount} lang={lang} view={local.view} lastMove={local.lastMove} calm={calm} onAct={local.act} onHistory={() => setDrawer("history")}>
          <End lang={lang} view={local.view} onAgain={() => start(local.mode)} />
        </Table>
      )}

      {drawer === "history" && local.view && <History lang={lang} view={local.view} onClose={() => setDrawer(null)} />}
      {drawer === "rules" && <Drawer lang={lang} title={c.rules} onClose={() => setDrawer(null)}><p>{c.rulesBody}</p><p>{c.fictional}</p></Drawer>}
    </div>
  );
}

function Menu({ lang, profile, onOpen }: { lang: Lang; profile: Profile; onOpen: (screen: Screen) => void }) {
  const c = COPY[lang];
  return (
    <main className="menu home">
      <button type="button" className="portrait" onClick={() => onOpen("avatar")}>
        <PirateAvatar look={profile.look} label={profile.name || c.avatar} />
        <span>{profile.name || c.avatar} · {c.customize}</span>
      </button>
      <div className="menu-side">
        <h1>HIT, STAY</h1>
        <p>{c.tagline}</p>
        <div className="menu-grid">
          <button type="button" className="primary" onClick={() => onOpen("solo")}><b>{c.solo}</b><span>{c.soloSub}</span></button>
          <button type="button" onClick={() => onOpen("online")}><b>{c.online}</b><span>{c.onlineSub}</span></button>
          <button type="button" onClick={() => onOpen("local")}><b>{c.local}</b><span>{c.localSub}</span></button>
        </div>
        <p className="quiet">{c.fictional}</p>
        <p className="quiet">{c.credit}</p>
      </div>
    </main>
  );
}
