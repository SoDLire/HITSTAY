"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { setMute, sfx, unlockAudio } from "@/audio/table";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import { LEVELS } from "@/hitstay/ai";
import { COPY } from "@/i18n/hitstay";
import { Curtain } from "@/table3d/Curtain";
import { isTurnedOver } from "@/table3d/layout";
import { whenSet } from "@/table3d/link";
import { Ambience } from "./Ambience";
import { Creator } from "./Creator";
import { Drawer, History } from "./Drawer";
import { End } from "./End";
import { Hero, Home, type Destination } from "./Home";
import { OnlineRoom } from "./OnlineRoom";
import { DEFAULT_PROFILE, loadProfile, loadSession, saveProfile, type Captain, type Profile } from "./storage";
import { Table } from "./Table";
import { lineUp, useLocalGame, type LocalMode } from "./useLocalGame";

type Screen = "menu" | "avatar" | "solo" | "local" | "table" | "online";

/** Longest wait for the table in three dimensions, in milliseconds: without it, the game starts on the painted one. */
const SETTING_MAX_MS = 6_000;

export function HitStayApp() {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  /** Until the profile is read, nobody stands at the bow: never someone else's captain. */
  const [isLoaded, setIsLoaded] = useState(false);
  const [screen, setScreen] = useState<Screen>("menu");
  const [count, setCount] = useState(4);
  /** Whose captain is in the editor, by seat, and where it was opened from. */
  const [editor, setEditor] = useState<{ seat: number; from: "menu" | "local" }>({ seat: 0, from: "menu" });
  /** Where the menu last sent us: it gives the focus back there. */
  const [lastOpened, setLastOpened] = useState<Destination | null>(null);
  const [drawer, setDrawer] = useState<"rules" | "history" | null>(null);
  const local = useLocalGame();
  const { lang, name, look, mates, calm, muted, level } = profile;
  const captains = useMemo((): Captain[] => [{ name, look }, ...mates], [name, look, mates]);
  const edited = captains[editor.seat];
  const c = COPY[lang];
  const isAtSea = screen === "table" || screen === "online";
  /** Who is about to sit down: the table gets ready behind the menus, from the first one on. Not while a captain is being drawn: every click would set it again. */
  const looks = useMemo(() => {
    if (!isLoaded || screen === "table" || screen === "avatar") return null;
    const isCounted = screen === "solo" || screen === "local";
    return lineUp(screen === "local" ? "local" : "solo", isCounted ? count : 6, captains).map(({ avatar }) => avatar);
  }, [isLoaded, screen, count, captains]);
  const [isSetting, setIsSetting] = useState(false);
  /** Whoever leaves the screen or changes the game while the table is being set is not seated by surprise. */
  const lastStart = useRef(0);
  useEffect(() => { lastStart.current += 1; setIsSetting(false); }, [screen, count, level]);

  /** Each game gets a table of its own: a new one starts by dealing, even if the last ended in its first round. */
  const [gameCount, setGameCount] = useState(0);
  useEffect(() => {
    setProfile(loadProfile());
    setIsLoaded(true);
    if (!loadSession()) return;
    setLastOpened("online");
    setScreen("online");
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

  function openFromMenu(destination: Destination) {
    setLastOpened(destination);
    if (destination === "avatar") openEditor(0, "menu");
    else setScreen(destination);
  }

  const nameOf = (seat: number) => captains[seat].name.trim() || (seat === 0 ? c.captain : `${c.captain} ${seat + 1}`);

  async function start(mode: LocalMode) {
    if (isSetting) return;
    const own = ++lastStart.current;
    setIsSetting(true);
    await whenSet(SETTING_MAX_MS);
    if (lastStart.current !== own) return;
    setIsSetting(false);
    setGameCount((played) => played + 1);
    sfx("die");
    local.start(mode, count, captains.map((captain, seat) => ({ ...captain, name: nameOf(seat) })), level);
    setScreen("table");
  }

  const switchLang = () => update({ lang: lang === "en" ? "fr" : "en" });
  const switchSound = () => update({ muted: !muted });
  const settings = (
    <>
      <button type="button" onClick={switchLang}>{lang === "en" ? "Français" : "English"}</button>
      <button type="button" onClick={switchSound}>{muted ? c.unmute : c.mute}</button>
      <button type="button" aria-pressed={!calm} onClick={() => update({ calm: !calm })}>{c.effects}</button>
    </>
  );

  return (
    <div className={calm ? "sea calm" : "sea"} onPointerDown={unlockAudio}>
      <Ambience calm={calm} />
      <Curtain isOn={isAtSea} looks={looks} />
      {isLoaded && (screen === "menu" || screen === "avatar") && <Hero look={screen === "menu" ? look : edited.look} label={screen === "menu" ? "" : edited.name || c.avatar} />}
      {screen !== "menu" && <header className="topbar">
        <strong><span>Kuroshio</span> <i>HIT, STAY</i></strong>
        {isAtSea && <button type="button" className="icon" popoverTarget="settings" aria-label={c.settings} title={c.settings}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zM10.4 2.5h3.2l.5 2.7 1.9.8 2.3-1.6 2.2 2.3-1.5 2.2.8 1.9 2.7.5v3.3l-2.7.5-.8 1.9 1.5 2.2-2.2 2.3-2.3-1.6-1.9.8-.5 2.7h-3.2l-.5-2.7-1.9-.8-2.3 1.6-2.2-2.3L4.9 17l-.8-1.9-2.7-.5v-3.3l2.7-.5.8-1.9-1.5-2.2 2.2-2.3L8 6l1.9-.8z" /></svg></button>}
        <nav id="settings" popover={isAtSea ? "auto" : undefined}>
          {settings}
          <button type="button" onClick={() => setDrawer("rules")}>{c.rules}</button>
          <button type="button" onClick={() => { setScreen(screen === "avatar" ? editor.from : "menu"); local.quit(); }}>{c.back}</button>
        </nav>
      </header>}

      {screen === "menu" && <Home lang={lang} profile={profile} from={lastOpened} settings={settings} onOpen={openFromMenu} onRules={() => setDrawer("rules")} onLang={switchLang} onMute={switchSound} />}
      {screen === "avatar" && <Creator lang={lang} look={edited.look} name={edited.name} placeholder={nameOf(editor.seat)} isMirrored={isTurnedOver(editor.seat, count)} onLook={(next) => dress({ look: next })} onName={(next) => dress({ name: next })} onDone={() => setScreen(editor.from)} />}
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
            <button type="button" className="primary" aria-disabled={isSetting} onClick={() => void start(screen)}>{isSetting ? c.setting : c.start}</button>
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
          <End lang={lang} view={local.view} onAgain={() => void start(local.mode)} />
        </Table>
      )}

      {drawer === "history" && local.view && <History lang={lang} view={local.view} onClose={() => setDrawer(null)} />}
      {drawer === "rules" && <Drawer lang={lang} title={c.rules} onClose={() => setDrawer(null)}><p>{c.rulesBody}</p><p>{c.fictional}</p></Drawer>}
    </div>
  );
}
