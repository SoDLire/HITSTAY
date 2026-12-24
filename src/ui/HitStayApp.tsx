"use client";

import { useEffect, useState } from "react";
import { setMute, sfx, unlockAudio } from "@/audio/table";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { Creator } from "./Creator";
import { Drawer, History } from "./Drawer";
import { End } from "./End";
import { OnlineRoom } from "./OnlineRoom";
import { DEFAULT_PROFILE, loadProfile, loadSession, saveProfile, type Profile } from "./storage";
import { Table } from "./Table";
import { useLocalGame, type LocalMode } from "./useLocalGame";

type Screen = "menu" | "avatar" | "solo" | "local" | "table" | "online";

export function HitStayApp() {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [screen, setScreen] = useState<Screen>("menu");
  const [count, setCount] = useState(4);
  const [drawer, setDrawer] = useState<"rules" | "history" | null>(null);
  const local = useLocalGame();
  const { lang, name, look, calm, muted } = profile;
  const c = COPY[lang];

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

  function start(mode: LocalMode) {
    sfx("die");
    local.start(mode, count, { name: name || c.captain, avatar: look }, c.captain);
    setScreen("table");
  }

  return (
    <div className="sea" onPointerDown={unlockAudio}>
      <header className="topbar">
        <strong><span>KUROSHIO · </span>HIT, STAY</strong>
        <nav>
          <button type="button" onClick={() => update({ lang: lang === "en" ? "fr" : "en" })}>{lang === "en" ? "FR" : "EN"}</button>
          <button type="button" onClick={() => update({ muted: !muted })}>{muted ? c.unmute : c.mute}</button>
          <button type="button" aria-pressed={!calm} onClick={() => update({ calm: !calm })}>{c.effects}</button>
          <button type="button" onClick={() => setDrawer("rules")}>{c.rules}</button>
          {screen !== "menu" && <button type="button" onClick={() => { setScreen("menu"); local.quit(); }}>{c.back}</button>}
        </nav>
      </header>

      {screen === "menu" && <Menu lang={lang} profile={profile} onOpen={setScreen} />}
      {screen === "avatar" && <Creator lang={lang} look={look} name={name} onLook={(next) => update({ look: next })} onName={(next) => update({ name: next })} onDone={() => setScreen("menu")} />}
      {(screen === "solo" || screen === "local") && (
        <main className="menu">
          <div className="paper panel">
            <h2>{c[screen]}</h2>
            <p id="count">{c.players}</p>
            <div className="row" role="group" aria-labelledby="count">
              {[2, 3, 4, 5, 6].map((n) => <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}>{n}</button>)}
            </div>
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
        <Table lang={lang} view={local.view} calm={calm} onAct={local.act} onHistory={() => setDrawer("history")}>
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
