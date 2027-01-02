import { CARD_COUNTS, DIE_FACES } from "@/hitstay/deck";
import { STARTING_CHIPS } from "@/hitstay/game";
import { POWERS, type Power } from "@/hitstay/gauge";
import type { Lang } from "@/hitstay/types";
import { COPY } from "./hitstay";
import { POWER_COPY } from "./powers";

/** What the tutorial goes through, in order. */
export const CHAPTERS = {
  game: ["goal", "limit", "deal", "bets", "draw", "showdown"],
  cards: ["deck", "minus", "seven", "turned"],
  powers: ["gauge", ...POWERS],
} as const;
export type Chapter = keyof typeof CHAPTERS;
export type Page = (typeof CHAPTERS)[Chapter][number];
export const CHAPTER_NAMES = Object.keys(CHAPTERS) as Chapter[];
export const PAGES: readonly Page[] = CHAPTER_NAMES.flatMap((chapter) => CHAPTERS[chapter]);
export const chapterOf = (page: Page): Chapter => CHAPTER_NAMES.find((chapter) => (CHAPTERS[chapter] as readonly Page[]).includes(page)) ?? "game";

type Lesson = { title: string; lines: readonly string[] };
type TutorialCopy = {
  chapters: Record<Chapter, string>;
  previous: string; next: string; finish: string; again: string;
  progress: (page: number, count: number) => string;
  you: string; others: string; before: string; after: string;
  lessons: Record<Exclude<Page, Power>, Lesson>;
};

const [LOWEST, HIGHEST] = [DIE_FACES[0], DIE_FACES[DIE_FACES.length - 1]];
const DECK = Object.values(CARD_COUNTS).reduce((sum, count) => sum + count, 0);

const fr: TutorialCopy = {
  chapters: { game: "Le jeu", cards: "Les cartes", powers: "Les pouvoirs" },
  previous: "Précédent", next: "Suivant", finish: "J'ai compris", again: "Recommencer",
  progress: (page, count) => `${page} sur ${count}`,
  you: "Vous", others: "Les autres voient", before: "Avant", after: "Après",
  lessons: {
    goal: { title: "Le but", lines: ["À chaque manche, approchez-vous de la limite sans la dépasser. La main la plus proche gagne le pot.", `Vous commencez avec ${STARTING_CHIPS} jetons fictifs. Le dernier capitaine à en avoir gagne la partie.`, COPY.fr.fictional] },
    limit: { title: "La limite", lines: [`Au début de chaque manche, le dé fixe la limite de toute la table, entre ${LOWEST} et ${HIGHEST}.`, "Chacun paie aussi l'ante, la mise de départ : 1 jeton, puis 1 de plus toutes les 10 manches."] },
    deal: { title: "Vos trois cartes", lines: ["Choisissez celle que vous montrez. Toute la table retourne la sienne en même temps.", "Les deux autres restent secrètes jusqu'à l'abattage."] },
    bets: { title: "Miser", lines: ["Suivez, relancez ou couchez-vous. Se coucher, c'est quitter la manche et laisser ses jetons dans le pot.", "Tapis : sans jetons, vous restez en jeu pour votre part du pot. Les autres continuent à miser entre eux, dans un pot secondaire.", "Ce que personne n'a suivi revient à celui qui l'a misé."] },
    draw: { title: "HIT ou STAY", lines: ["HIT : vous piochez une carte, et toute la table la voit. STAY : vous gardez votre main jusqu'à la fin de la manche.", "Dépasser la limite ne vous arrête pas : un −1 peut encore vous ramener. Essayez."] },
    showdown: { title: "L'abattage", lines: ["On mise une seconde fois, puis les mains se retournent. La plus haute somme sans dépasser la limite gagne.", "À somme égale, le plus de cartes l'emporte. Encore égalité, ou toutes les mains au-dessus : le pot est partagé.", "Si tous les autres se couchent, vous gagnez sans montrer votre main."] },
    deck: { title: "La pioche", lines: [`${DECK} cartes, les mêmes à chaque manche. Plus une carte est forte, plus elle est rare.`, "Une seule est à part : le −1. Il n'y a ni joker ni figure."] },
    minus: { title: "Le −1", lines: ["La seule carte qui fait baisser votre somme. Elle peut vous ramener sous la limite quand vous avez trop pioché.", "Elle compte quand même comme une carte : à somme égale, elle peut vous faire gagner."] },
    seven: { title: "Le 7", lines: ["La carte la plus forte, et il n'y en a qu'une : quand vous la voyez, personne d'autre ne peut l'avoir.", "Avec une limite de 5 ou 6, elle dépasse à elle seule."] },
    turned: { title: "Le −1 retourné", lines: [`Avec le pouvoir ${COPY.fr.powers.countercurrent}, votre −1 devient bleu.`, POWER_COPY.fr.rules.countercurrent.effect] },
    gauge: { title: "La jauge", lines: POWER_COPY.fr.gauge },
  },
};

const en: TutorialCopy = {
  chapters: { game: "The game", cards: "The cards", powers: "The powers" },
  previous: "Previous", next: "Next", finish: "Got it", again: "Start again",
  progress: (page, count) => `${page} of ${count}`,
  you: "You", others: "The others see", before: "Before", after: "After",
  lessons: {
    goal: { title: "The goal", lines: ["Each round, get close to the limit without going over it. The closest hand wins the pot.", `You start with ${STARTING_CHIPS} fictional chips. The last captain with chips wins the game.`, COPY.en.fictional] },
    limit: { title: "The limit", lines: [`At the start of each round, the die sets the limit of the whole table, from ${LOWEST} to ${HIGHEST}.`, "Everyone also pays the ante, the opening bet: 1 chip, then 1 more every 10 rounds."] },
    deal: { title: "Your three cards", lines: ["Choose the one you show. The whole table turns theirs over at the same time.", "The other two stay secret until the showdown."] },
    bets: { title: "Betting", lines: ["Call, raise or fold. To fold is to leave the round, and your chips in the pot.", "All in: without chips, you stay in for your share of the pot. The others keep betting between them, in a side pot.", "What nobody matched goes back to the bettor."] },
    draw: { title: "HIT or STAY", lines: ["HIT: you draw a card, and the whole table sees it. STAY: you keep your hand until the end of the round.", "Going over the limit does not stop you: a −1 can still bring you back. Try it."] },
    showdown: { title: "The showdown", lines: ["Everyone bets a second time, then hands turn over. The highest total without going over the limit wins.", "On equal totals, more cards win. Still equal, or every hand over: the pot is shared.", "If all the others fold, you win without showing your hand."] },
    deck: { title: "The deck", lines: [`${DECK} cards, the same ones every round. The stronger a card, the rarer it is.`, "Only one is special: the −1. There is no joker and no face card."] },
    minus: { title: "The −1", lines: ["The only card that lowers your total. It can bring you back under the limit when you drew too much.", "It still counts as a card: on equal totals, it can make you win."] },
    seven: { title: "The 7", lines: ["The strongest card, and there is only one: when you see it, nobody else can have it.", "With a limit of 5 or 6, it goes over all by itself."] },
    turned: { title: "The turned −1", lines: [`With the power ${COPY.en.powers.countercurrent}, your −1 turns blue.`, POWER_COPY.en.rules.countercurrent.effect] },
    gauge: { title: "The gauge", lines: POWER_COPY.en.gauge },
  },
};

export const TUTORIAL_COPY: Record<Lang, TutorialCopy> = { en, fr };

const isPower = (page: Page): page is Power => POWERS.some((power) => power === page);

/** What a page says. The powers are explained in the same words as where they are chosen. */
export function lessonOf(lang: Lang, page: Page): Lesson {
  if (!isPower(page)) return TUTORIAL_COPY[lang].lessons[page];
  const { when, effect } = POWER_COPY[lang].rules[page];
  return { title: COPY[lang].powers[page], lines: [when, effect] };
}
