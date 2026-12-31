"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { sfx } from "@/audio/table";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import type { AvatarConfig } from "@/avatar/config";
import { avatarLayers } from "@/avatar/layers";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { Arrow, Icon, Logo } from "./HomeArt";
import type { Profile } from "./storage";

const MODES = ["solo", "online", "local"] as const;
const ICONS = { solo: "ship", online: "anchor", local: "cards" } as const;
type Mode = (typeof MODES)[number];
export type Destination = Mode | "avatar";

const isMode = (destination: Destination | null): destination is Mode => destination !== null && destination !== "avatar";
const step = (key: string, at: number): number | undefined => ({ ArrowDown: (at + 1) % MODES.length, ArrowUp: (at + MODES.length - 1) % MODES.length, Home: 0, End: MODES.length - 1 })[key];

type HomeProps = {
  lang: Lang;
  profile: Profile;
  /** The screen we come back from: its button takes the focus again. */
  from: Destination | null;
  /** The buttons of the settings, shared with the bar of the other screens. */
  settings: ReactNode;
  onOpen: (destination: Destination) => void;
  onRules: () => void;
  onLang: () => void;
  onMute: () => void;
};

/** The last look fades out over the new one: `.hero .before` in home.css. */
const FADE_MS = 280;

/** The captain at the bow. The menu and the editor share this one figure: going from one to the other, it neither moves nor turns. */
export function Hero({ look, label = "" }: { look: AvatarConfig; label?: string }) {
  const { now, before } = useDressed(look);
  return (
    <div className="bow" aria-hidden={!label}>
      <div className="hero">
        <PirateAvatar look={now} label={label} isLit />
        {before && <span className="before" aria-hidden="true" key={JSON.stringify([before, now])}><PirateAvatar look={before} label="" isLit /></span>}
      </div>
    </div>
  );
}

/** A new look is put on in one go, once all its drawings are there: never a head without its skin, or a hat before its hair. */
function useDressed(look: AvatarConfig): { now: AvatarConfig; before: AvatarConfig | null } {
  const [worn, setWorn] = useState<{ now: AvatarConfig; before: AvatarConfig | null }>({ now: look, before: null });
  useEffect(() => {
    let isLatest = true;
    const files = avatarLayers(look).flatMap(({ file, mask }) => (mask ? [file, mask] : [file]));
    // A drawing that fails to load must not keep the others from showing.
    void Promise.allSettled(files.map((file) => Object.assign(new Image(), { src: file }).decode?.())).then(() => {
      if (isLatest) setWorn((last) => (last.now === look ? last : { now: look, before: last.now }));
    });
    return () => { isLatest = false; };
  }, [look]);
  useEffect(() => {
    if (!worn.before) return;
    const id = setTimeout(() => setWorn((last) => ({ ...last, before: null })), FADE_MS);
    return () => clearTimeout(id);
  }, [worn]);
  return worn;
}

/** The way in: who you are, the name of the game, how to play. */
export function Home({ lang, profile, from, settings, onOpen, onRules, onLang, onMute }: HomeProps) {
  const c = COPY[lang];
  const [selected, setSelected] = useState<Mode>(isMode(from) ? from : "solo");
  const modes = useRef<Partial<Record<Mode, HTMLButtonElement | null>>>({});
  const pirate = useRef<HTMLButtonElement>(null);

  function open(destination: Destination) {
    sfx("card");
    onOpen(destination);
  }

  useEffect(() => {
    const opened = isMode(from) ? modes.current[from] : from && pirate.current;
    opened?.focus({ preventScroll: true });
    // Only on the way back: what happens next on this screen must not move the focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      // Enter still held from the last screen must not open it again.
      if (event.key === "Enter" && event.repeat) event.preventDefault();
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector("dialog[open], :popover-open")) return;
      const next = step(event.key, MODES.indexOf(selected));
      if (next !== undefined) {
        event.preventDefault();
        setSelected(MODES[next]);
        modes.current[MODES[next]]?.focus();
      } else if (event.key === "Enter" && !event.repeat && document.activeElement === document.body) {
        event.preventDefault();
        modes.current[selected]?.click();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  /** The brush never shows another mode than the one Enter would open: when a mode has the focus, it follows the mouse. */
  function point(mode: Mode) {
    setSelected(mode);
    if (MODES.some((other) => modes.current[other] === document.activeElement)) modes.current[mode]?.focus();
  }

  return (
    <main className="deck">
      <nav className="utility" aria-label={c.settings}>
        <button type="button" onClick={onLang} aria-label={c.switchLang} title={c.switchLang}><Icon name="globe" /><span lang={lang}>{lang.toUpperCase()}</span></button>
        <button type="button" onClick={onMute} aria-label={profile.muted ? c.soundOn : c.soundOff} title={profile.muted ? c.soundOn : c.soundOff}><Icon name={profile.muted ? "muted" : "volume"} /></button>
        <button type="button" onClick={onRules} aria-haspopup="dialog"><Icon name="book" /><span>{c.rules}</span></button>
        <button type="button" popoverTarget="settings" aria-label={c.settings} title={c.settings}><Icon name="cog" /></button>
      </nav>
      <div id="settings" className="settings" popover="auto">{settings}</div>

      <button ref={pirate} type="button" className="my-pirate" onClick={() => open("avatar")} aria-label={profile.name ? `${c.myPirate} : ${profile.name}` : undefined}>
        <Icon name="quill" /><span>{profile.name || c.myPirate}</span><Arrow />
      </button>

      <section className="choice">
        <header>
          <p className="mark"><Icon name="wave" /><span>{c.brand}</span></p>
          <h1><Logo title={c.title} /></h1>
          <p className="tagline">{c.tagline}</p>
        </header>
        <nav className="modes" aria-label={c.modes}>
          {MODES.map((mode) => (
            <button key={mode} ref={(button) => { modes.current[mode] = button; }} type="button" className={mode === selected ? "mode selected" : "mode"} onFocus={() => setSelected(mode)} onPointerEnter={(event) => { if (event.pointerType === "mouse") point(mode); }} onClick={() => open(mode)}>
              <Icon name={ICONS[mode]} /><span><b>{c[mode]}</b><small>{c[`${mode}Sub`]}</small></span><Arrow />
            </button>
          ))}
        </nav>
      </section>

      <footer><p>{c.credit}</p><p>{c.fictional}</p></footer>
    </main>
  );
}
