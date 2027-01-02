import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { anteForRound, CARD_COUNTS, DIE_FACES } from "@/hitstay/deck";
import { POWERS } from "@/hitstay/gauge";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import { CHAPTERS, lessonOf, PAGES } from "@/i18n/tutorial";
import { Lesson, Tutorial } from "./Tutorial";
import { EXAMPLES, sumOf, type Face } from "./TutorialArt";

const LANGS = ["fr", "en"] as const;
const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const read = (page: (typeof PAGES)[number], lang: (typeof LANGS)[number] = "fr") => plain(renderToStaticMarkup(<Lesson lang={lang} page={page} />));
/** Names and totals of a page with two hands, winner first. */
const winnersOn = (page: (typeof PAGES)[number]) => renderToStaticMarkup(<Lesson lang="fr" page={page} />).match(/class="sitter( winner)?"/g)?.map((found) => found.includes("winner"));

describe("the tutorial", () => {
  it.each(LANGS)("says something on every page (%s)", (lang) => {
    for (const page of PAGES) {
      const { title, lines } = lessonOf(lang, page);
      expect(title).not.toBe("");
      for (const line of lines) expect(read(page, lang)).toContain(plain(line));
    }
  });

  it("starts with the game, and leads to the cards and to the powers", () => {
    const html = renderToStaticMarkup(<Tutorial lang="fr" onClose={() => undefined} />);

    expect(html).toContain('<button type="button" aria-current="true">Le jeu</button>');
    expect(plain(html)).toMatch(/Les cartes Les pouvoirs/);
    expect(plain(html)).toContain("Le but, 1 sur 6");
  });

  it("shows every card of the deck, and how many there are", () => {
    for (const [value, count] of Object.entries(CARD_COUNTS)) expect(read("deck")).toContain(`${Number(value) < 0 ? `−${-Number(value)}` : value} ×${count}`);
  });

  it.each(LANGS)("explains each power with the words used to choose it (%s)", (lang) => {
    expect(CHAPTERS.powers).toEqual(["gauge", ...POWERS]);
    for (const power of POWERS) {
      expect(read(power, lang)).toContain(COPY[lang].powers[power]);
      expect(read(power, lang)).toContain(POWER_COPY[lang].rules[power].effect);
    }
  });
});

describe("what it says is what the game does", () => {
  it("has the right ante and the right limits", () => {
    expect([1, 10, 11, 20, 21].map(anteForRound)).toEqual([1, 1, 2, 2, 3]);
    expect(lessonOf("fr", "limit").lines[0]).toContain(`${Math.min(...DIE_FACES)} et ${Math.max(...DIE_FACES)}`);
    expect(CARD_COUNTS[7]).toBe(1);
  });

  it("only shows hands that the deck can deal", () => {
    const { goal, showdown, veteran, draw, minus, turned, secondWind, falseDeal } = EXAMPLES;
    const tables: (readonly Face[])[] = [...[goal, showdown, veteran].map((sitters) => sitters.flatMap(({ hand }) => [...hand])), [...draw.hand, ...draw.deck], ...[minus, turned, secondWind, falseDeal].flatMap(({ before, after }) => [before, after])];
    for (const cards of tables) {
      for (const [value, count] of Object.entries(CARD_COUNTS)) expect(cards.filter((face) => (face === "+1" ? -1 : face) === Number(value)).length).toBeLessThanOrEqual(count);
    }
  });

  it("lights one winner: the closest hand, then the one with more cards, then the Veteran", () => {
    expect(winnersOn("goal")).toEqual([true, false]);
    expect(winnersOn("showdown")).toEqual([true, false]);
    expect(winnersOn("veteran")).toEqual([true, false]);
    for (const sitters of [EXAMPLES.showdown, EXAMPLES.veteran]) expect(sitters.map(({ hand }) => sumOf(hand))).toEqual([EXAMPLES.limit, EXAMPLES.limit]);
  });

  it("goes over the limit, then back on it", () => {
    const { draw, minus, secondWind, limit } = EXAMPLES;

    expect(sumOf([...draw.hand, draw.deck[0]])).toBeGreaterThan(limit);
    expect(sumOf([...draw.hand, ...draw.deck])).toBe(limit);
    for (const { before, after } of [minus, secondWind]) expect([sumOf(before) > limit, sumOf(after) <= limit]).toEqual([true, true]);
  });
});
