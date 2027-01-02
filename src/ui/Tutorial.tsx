"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { sfx } from "@/audio/table";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { CHAPTER_NAMES, CHAPTERS, chapterOf, lessonOf, PAGES, TUTORIAL_COPY, type Page } from "@/i18n/tutorial";
import { Art } from "./TutorialArt";

/** One idea, its picture and its words. */
export function Lesson({ lang, page }: { lang: Lang; page: Page }) {
  const { title, lines } = lessonOf(lang, page);
  return (
    <article className="lesson" data-page={page}>
      <Art lang={lang} page={page} />
      <div className="words">
        <h3>{title}</h3>
        {lines.map((line) => <p key={line}>{line}</p>)}
      </div>
    </article>
  );
}

/** The game, its cards and its powers, one page at a time. Opened over any screen, and during a game. */
export function Tutorial({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const c = COPY[lang];
  const copy = TUTORIAL_COPY[lang];
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState(0);
  const page = PAGES[at];
  const chapter = chapterOf(page);
  const pages: readonly Page[] = CHAPTERS[chapter];
  const rank = pages.indexOf(page);
  const isLast = at === PAGES.length - 1;
  useEffect(() => {
    dialog.current?.showModal();
    next.current?.focus();
  }, []);

  function goTo(to: number) {
    if (to < 0 || to >= PAGES.length || to === at) return;
    sfx("card");
    setAt(to);
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    goTo(at + step);
  }

  return (
    <dialog ref={dialog} className="tuto" aria-label={c.tutorial} onClose={onClose} onKeyDown={onKeyDown}>
      <header>
        <nav aria-label={c.tutorial}>
          {CHAPTER_NAMES.map((name) => <button key={name} type="button" aria-current={name === chapter || undefined} onClick={() => goTo(PAGES.indexOf(CHAPTERS[name][0]))}>{copy.chapters[name]}</button>)}
        </nav>
        <button type="button" className="shut" aria-label={c.close} title={c.close} onClick={() => dialog.current?.close()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg></button>
      </header>
      <p className="said" aria-live="polite">{lessonOf(lang, page).title}, {copy.progress(rank + 1, pages.length)}</p>
      <Lesson key={page} lang={lang} page={page} />
      <footer>
        <button type="button" disabled={at === 0} onClick={() => goTo(at - 1)}>{copy.previous}</button>
        <span className="progress" aria-hidden="true">{pages.map((name, i) => <i key={name} className={i <= rank ? "seen" : undefined} />)}</span>
        <button ref={next} type="button" className="brush" onClick={() => (isLast ? dialog.current?.close() : goTo(at + 1))}>{isLast ? copy.finish : copy.next}</button>
      </footer>
    </dialog>
  );
}
