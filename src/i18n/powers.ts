import { GAUGE, type Power } from "@/hitstay/gauge";
import type { Offer } from "@/hitstay/powers";
import type { Lang } from "@/hitstay/types";

const signed = (value: number): string => (value < 0 ? `−${-value}` : String(value));

/** What the button does, exactly: the card, the total, the outcome. */
function offerEn(offer: Offer): string {
  switch (offer.power) {
    case "secondWind": return `Give back the ${signed(offer.card)} and stay at ${signed(offer.sum)}`;
    case "falseDeal": return `Swap a ${signed(offer.card)} for a card of the deck${offer.isSecret ? ", in secret" : ""}`;
    case "veteran": return offer.gain === "alone" ? "Win alone instead of sharing" : "Share instead of losing";
    case "lastWord": return "Open the bets again with a raise";
    case "lookout": return "See the next card, you alone";
    case "countercurrent": return `Your −1 counts +1: total ${signed(offer.sum)}${offer.isSecret ? ", in secret" : ""}`;
  }
}

function offerFr(offer: Offer): string {
  switch (offer.power) {
    case "secondWind": return `Rendre le ${signed(offer.card)} et rester à ${signed(offer.sum)}`;
    case "falseDeal": return `Échanger un ${signed(offer.card)} contre la pioche${offer.isSecret ? ", en secret" : ""}`;
    case "veteran": return offer.gain === "alone" ? "Gagner seul au lieu de partager" : "Partager au lieu de perdre";
    case "lastWord": return "Rouvrir les mises avec une relance";
    case "lookout": return "Voir la prochaine carte, vous seul";
    case "countercurrent": return `Votre −1 compte +1 : total ${signed(offer.sum)}${offer.isSecret ? ", en secret" : ""}`;
  }
}

type Rule = { when: string; effect: string };
type PowerCopy = {
  title: string;
  with: string; without: string;
  /** Before the game. */
  yours: string; of: (name: string) => string; dealt: string; classic: string;
  rules: Record<Power, Rule>;
  gauge: string[];
  offer: (offer: Offer) => string;
  /** What the Veteran adds. */
  bonus: string;
  keep: string; kept: string; done: string; reopen: (by: number) => string;
  next: (value: number) => string;
  /** For those who wait. */
  lastCall: (name: string) => string; tiebreak: (name: string) => string;
  /** For whoever decides. */
  decide: string;
  tieAlone: (sum: number, limit: number, names: string) => string; tieShared: (sum: number, limit: number, name: string) => string;
  active: string;
};

const { size, played, valid, exact } = GAUGE;

const en: PowerCopy = {
  title: "Powers",
  with: "With powers", without: "Classic game",
  yours: "Your power", of: (name) => `Power of ${name}`, dealt: "Without a choice, one is drawn for you.", classic: "No power, no gauge: the cards alone.",
  rules: {
    secondWind: { when: "A HIT has just taken you over the limit.", effect: "You give that card back and stay." },
    falseDeal: { when: "On your turn, you hold two identical cards.", effect: "You swap one of them for a card of the deck. The table only learns it if this hand is shown at the showdown." },
    veteran: { when: "Before the payment, if it changes the main pot.", effect: "Your hand counts one more card to break the tie." },
    lastWord: { when: "The last round of bets has just closed.", effect: "You open it again with a raise." },
    lookout: { when: "When you choose between HIT and STAY.", effect: "You alone see the next card of the deck." },
    countercurrent: { when: "You hold a −1.", effect: "It counts +1 for this round. If it is hidden, the table only learns it if this hand is shown at the showdown." },
  },
  gauge: [
    `Each captain has one power, and uses it once in the whole game.`,
    `Its gauge has ${size} notches: +${played} when you decided something in the round, +${valid} more if you show a hand within the limit, +${exact} more if it is exactly at the limit.`,
    "Once full, the power is yours from the next round on. It never goes off by itself: you choose when, or keep it.",
  ],
  offer: offerEn,
  bonus: "One more card in the count", keep: "Keep it", kept: "Kept for later", done: "Used", reopen: (by) => `Raise by ${by}`,
  next: (value) => `The next card is ${signed(value)}`,
  lastCall: (name) => `${name} may open the bets again…`, tiebreak: (name) => `${name} may change who wins…`,
  decide: "Use your power, or keep it for another round.",
  tieAlone: (sum, limit, names) => `${sum} out of ${limit} like ${names}, but the Veteran counts one more card.`,
  tieShared: (sum, limit, name) => `${sum} out of ${limit}: the Veteran gives ${name} one more card, and the pot is shared.`,
  active: "active",
};

const fr: PowerCopy = {
  title: "Pouvoirs",
  with: "Avec pouvoirs", without: "Partie classique",
  yours: "Votre pouvoir", of: (name) => `Pouvoir de ${name}`, dealt: "Sans choix, le sort en donne un.", classic: "Ni pouvoir ni jauge : rien que les cartes.",
  rules: {
    secondWind: { when: "Un HIT vient de vous faire dépasser la limite.", effect: "Vous rendez cette carte et restez sur votre main." },
    falseDeal: { when: "À votre tour, vous avez deux cartes identiques.", effect: "Vous échangez l'une contre une carte de la pioche. La table ne l'apprend que si cette main est montrée à l'abattage." },
    veteran: { when: "Avant le paiement, si cela change le pot principal.", effect: "Votre main compte une carte de plus au départage." },
    lastWord: { when: "Le dernier tour de mises vient de se fermer.", effect: "Vous le rouvrez avec une relance." },
    lookout: { when: "Au moment de choisir HIT ou STAY.", effect: "Vous seul voyez la prochaine carte de la pioche." },
    countercurrent: { when: "Vous avez un −1.", effect: "Il compte +1 pour cette manche. S'il est caché, la table ne l'apprend que si cette main est montrée à l'abattage." },
  },
  gauge: [
    `Chaque capitaine a un pouvoir, et ne s'en sert qu'une fois dans toute la partie.`,
    `Sa jauge a ${size} crans : +${played} si vous avez pris une décision dans la manche, +${valid} de plus si vous montrez une main dans la limite, +${exact} de plus si elle tombe pile sur la limite.`,
    "Une fois pleine, le pouvoir est à vous dès la manche suivante. Il ne part jamais tout seul : vous choisissez quand, ou vous le gardez.",
  ],
  offer: offerFr,
  bonus: "Une carte de plus au départage", keep: "Garder", kept: "Gardé pour plus tard", done: "Utilisé", reopen: (by) => `Relancer de ${by}`,
  next: (value) => `La prochaine carte est un ${signed(value)}`,
  lastCall: (name) => `${name} peut rouvrir les mises…`, tiebreak: (name) => `${name} peut changer le départage…`,
  decide: "Utilisez votre pouvoir, ou gardez-le pour une autre manche.",
  tieAlone: (sum, limit, names) => `${sum} sur ${limit} comme ${names}, mais le Vétéran compte une carte de plus.`,
  tieShared: (sum, limit, name) => `${sum} sur ${limit} : le Vétéran donne une carte de plus à ${name}, et le pot est partagé.`,
  active: "actif",
};

export const POWER_COPY: Record<Lang, PowerCopy> = { en, fr };
