"use client";

import type { ReactNode } from "react";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { Arrow, Icon } from "./HomeArt";

type Props = {
  lang: Lang;
  isMuted: boolean;
  /** The buttons of the settings, shared with the table. */
  settings: ReactNode;
  onTutorial: () => void;
  onLang: () => void;
  onMute: () => void;
};

/** The small buttons at the top of the screen: the same, at the same place, on every screen before the table. */
export function Utility({ lang, isMuted, settings, onTutorial, onLang, onMute }: Props) {
  const c = COPY[lang];
  const sound = isMuted ? c.soundOn : c.soundOff;
  return (
    <>
      <nav className="utility" aria-label={c.settings}>
        <button type="button" onClick={onLang} aria-label={c.switchLang} title={c.switchLang}><Icon name="globe" /><span lang={lang}>{lang.toUpperCase()}</span></button>
        <button type="button" onClick={onMute} aria-label={sound} title={sound}><Icon name={isMuted ? "muted" : "volume"} /></button>
        <button type="button" onClick={onTutorial} aria-haspopup="dialog"><Icon name="book" /><span>{c.tutorial}</span></button>
        <button type="button" popoverTarget="settings" aria-label={c.settings} title={c.settings}><Icon name="cog" /></button>
      </nav>
      <div id="settings" className="settings" popover="auto">{settings}</div>
    </>
  );
}

/** What stands above a screen that follows the menu. */
export function Bar({ onBack, ...utility }: Props & { onBack: () => void }) {
  return (
    <header className="bar">
      <button type="button" className="back" onClick={onBack}><Arrow /><span>{COPY[utility.lang].back}</span></button>
      <Utility {...utility} />
    </header>
  );
}
