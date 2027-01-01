import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { stacksOf } from "@/ui/ChipPile";
import { FACES } from "@/ui/dieShape";
import { behind, BUST, CARD, CHIP, DECK, DIE, EYES, flightAt, FORWARD, isTurnedOver, layHand, openingOf, projector, sayAt, seatsOf, shapeOf, sideOf, STACKS, wordsOf, writtenAt, type Frame, type Laid, type Point, type Seat } from "./layout";

const DESKTOP: Frame = { x: 0, y: 0, width: 1440, height: 810, isUnderHud: true };
/** As phone.css frames the table above the hand, or beside it. */
const phone = (width: number, height: number): Frame => ({ x: 0, y: 0, width, height, isUnderHud: false });
const FRAMES = [["desktop", DESKTOP], ["phone", phone(390, 429)], ["tall phone", phone(360, 417)], ["short phone", phone(375, 307)], ["very small phone", phone(320, 262)], ["phone on its side", phone(506, 390)], ["phone on its side, under the bars of a browser", phone(506, 330)], ["small phone on its side", phone(367, 375)], ["tablet", phone(768, 526)]] as const;
const SEATED = [2, 3, 4, 5, 6];
/** Half the size of a name plate, in pixels: the largest deep.css gives it on such a screen. */
const plateSize = ({ width, height, isUnderHud }: Frame, count: number): Spot => {
  if (isUnderHud) return [75, 14];
  const letter = width > height * 1.3 && width < 600 ? 11.5 : Math.max(11.5, Math.min(width * 0.02564, 12) * 1.22);
  const seats = Math.max(count, 3);
  return [Math.min((7.6 - seats * 0.4) * letter, width / seats - 2) / 2, letter * 1.3];
};

type Spot = readonly [number, number];
/** How far two flat outlines are from each other, in pixels: under 0, they overlap. */
function gapBetween(p: Spot[], q: Spot[]): number {
  const gaps = [p, q].flatMap((shape) => shape.map(([x, y], i) => {
    const [nextX, nextY] = shape[(i + 1) % shape.length];
    const long = Math.hypot(nextX - x, nextY - y);
    const along = ([atX, atY]: Spot) => (atX * (nextY - y) - atY * (nextX - x)) / long;
    const [ofP, ofQ] = [p.map(along), q.map(along)];
    return Math.max(Math.min(...ofQ) - Math.max(...ofP), Math.min(...ofP) - Math.max(...ofQ));
  }));
  return Math.max(...gaps);
}

const box = (x: number, y: number, halfWidth: number, up: number, down: number): Spot[] => [[x - halfWidth, y - up], [x + halfWidth, y - up], [x + halfWidth, y + down], [x - halfWidth, y + down]];

/** The outline of points as they are seen. */
function around(points: Spot[]): Spot[] {
  const sorted = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const half = (line: Spot[]): Spot[] => line.reduce<Spot[]>((kept, point) => {
    const turn = ([[ax, ay], [bx, by]]: Spot[]) => (bx - ax) * (point[1] - ay) - (by - ay) * (point[0] - ax);
    const last = kept.findLastIndex((_, i) => i < 1 || turn(kept.slice(i - 1, i + 1)) > 0);
    return [...kept.slice(0, last + 1), point];
  }, []).slice(0, -1);
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** The corners of the die as it stands, from its lower point. */
const DIE_CORNERS = [...new Set(FACES.flat())].map(([x, y, z]): Point => {
  const [cos, sin] = [Math.cos(DIE.lean), Math.sin(DIE.lean)];
  return [x * DIE.size, (cos + y * cos + z * sin) * DIE.size, (z * cos - y * sin - sin) * DIE.size];
});

/** What its number takes of a card, at most: "-1". */
const NUMBER: Spot = [0.5, 0.34];

/** Hands as they are played, true for a hidden card: one of the first three is shown, then every card drawn is. */
const PLAYED = [0, 1, 2].flatMap((shown) => [0, 1, 2, 3, 5].map((drawn) => [0, 1, 2].map((i) => i !== shown).concat(Array<boolean>(drawn).fill(false))));

describe.each(FRAMES)("the table on a %s", (_, frame) => {
  const shape = shapeOf(frame);

  it("puts names where the camera of the scene sees the seats", () => {
    const camera = new PerspectiveCamera((Math.atan(openingOf(shape, frame)) * 360) / Math.PI, frame.width / frame.height);
    camera.position.set(...shape.eye);
    camera.lookAt(...shape.aim);
    camera.updateMatrixWorld();
    const project = projector(shape, frame);
    for (const { plate } of seatsOf(shape, 6)) {
      const seen = new Vector3(...plate).project(camera);
      expect(project(plate)[0]).toBeCloseTo(50 + 50 * seen.x, 4);
      expect(project(plate)[1]).toBeCloseTo(50 - 50 * seen.y, 4);
    }
  });

  it.each(SEATED)("keeps the names of %i captains in the frame, from left to right", (count) => {
    const lefts = seatsOf(shape, count).map(({ plate }) => projector(shape, frame)(plate)[0]);
    expect(lefts).toEqual([...lefts].sort((p, q) => p - q));
    expect(Math.min(...lefts)).toBeGreaterThan(4);
    expect(Math.max(...lefts)).toBeLessThan(96);
  });

  const shown = (count: number): boolean[] => Array<boolean>(count).fill(false);
  const seen = (point: readonly [number, number, number]): Spot => {
    const [left, top] = projector(shape, frame)([...point]);
    return [(left * frame.width) / 100, (top * frame.height) / 100];
  };
  const plateOf = (seat: Seat, count: number): Spot[] => {
    const [halfWidth, halfHeight] = plateSize(frame, count);
    const [x, y] = seen(seat.plate);
    // At both ends, the page moves a name back into the screen.
    return box(Math.min(Math.max(x, halfWidth + 3), frame.width - halfWidth - 3), y, halfWidth, halfHeight, halfHeight);
  };

  it.each(SEATED)("lays none of %i names over another", (count) => {
    const plates = seatsOf(shape, count).map((seat) => plateOf(seat, count));
    plates.slice(1).forEach((plate, i) => expect(gapBetween(plate, plates[i])).toBeGreaterThan(-1));
  });

  /** From the brows to the mouth. */
  const faceOf = ({ chair: [x, , z] }: Seat, side: number, forward = 0): Spot[] => {
    const scale = shape.captain.scale * (1 + (FORWARD.scale - 1) * forward);
    const middle = BUST.below + BUST.size / 2;
    const up = (middle + FORWARD.up * forward) * shape.captain.scale + (EYES.y - middle) * scale;
    const eyes: readonly [number, number, number] = [x + EYES.x * scale * (side < 0 ? -1 : 1), up, z + FORWARD.near * forward * shape.captain.scale];
    const [left, top] = seen(eyes);
    const size = BUST.size * scale * (seen([eyes[0] + 1, eyes[1], z])[0] - left);
    return box(left, top, size * 0.08, size * 0.05, size * 0.1);
  };

  it.each(SEATED)("lays none of %i names over a face, standing forward or not, and keeps faces in the frame", (count) => {
    const seats = seatsOf(shape, count);
    const faces = [0, 1].flatMap((forward) => seats.map((seat, i) => faceOf(seat, sideOf(i, count), forward)));
    faces.forEach((face) => {
      expect(Math.min(...face.map(([x]) => x))).toBeGreaterThan(4);
      expect(Math.max(...face.map(([x]) => x))).toBeLessThan(frame.width - 4);
      seats.forEach((seat) => expect(gapBetween(plateOf(seat, count), face)).toBeGreaterThan(-1));
    });
  });

  /** Lower than another one of the same row, a card lies under it. */
  const isUnder = (card: Laid, other: Laid, turn: number): boolean =>
    card.at[1] < other.at[1] && Math.abs((card.at[0] - other.at[0]) * Math.sin(turn) + (card.at[2] - other.at[2]) * Math.cos(turn)) < 0.01;

  it("never hides a card that can be read, whatever is hidden beside it", () => {
    for (const hidden of PLAYED) for (const seat of seatsOf(shape, 6)) {
      const { cards } = layHand(shape, seat, hidden);
      cards.filter((_, i) => !hidden[i]).forEach((card) => {
        const number = outline(card, seat.turn, NUMBER);
        const inFront = cards.filter((other) => other !== card && !isUnder(other, card, seat.turn));
        inFront.forEach((other) => expect(gapBetween(number, outline(other, seat.turn)), hidden.join()).toBeGreaterThan(-1));
      });
    }
  });

  it.each([3, 4, 6, 9, 13])("lays %i cards without one covering the number of another", (count) => {
    const seats = seatsOf(shape, 6);
    for (const seat of seats) {
      const { cards } = layHand(shape, seat, shown(count));
      expect(cards).toHaveLength(count);
      cards.forEach((card, i) => cards.slice(i + 1).forEach((other) => {
        const apart = Math.hypot(card.at[0] - other.at[0], card.at[2] - other.at[2]);
        expect(apart).toBeGreaterThan(CARD.width * card.scale * 0.78);
      }));
    }
  });

  /** The four corners of a card, or of its number, as they are seen. */
  const outline = ({ at, scale }: Laid, turn: number, [wide, high]: Spot = [1, 1]): Spot[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([side, end]) => {
    const [across, up] = [(side * wide * CARD.width * scale) / 2, (end * high * CARD.height * scale) / 2];
    const flat = up * Math.cos(shape.cards.tilt);
    const [left, top] = projector(shape, frame)([at[0] + across * Math.cos(turn) - flat * Math.sin(turn), at[1] + up * Math.sin(shape.cards.tilt), at[2] - across * Math.sin(turn) - flat * Math.cos(turn)]);
    return [(left * frame.width) / 100, (top * frame.height) / 100];
  });

  it.each([3, 4, 6, 9, 13])("keeps %i cards apart from those of the next captain", (count) => {
    const hands = seatsOf(shape, 6).map((seat) => layHand(shape, seat, shown(count)).cards.map((card) => outline(card, seat.turn)));
    hands.slice(1).forEach((hand, i) => {
      const gaps = hand.flatMap((card) => hands[i].map((other) => gapBetween(card, other)));
      expect(Math.min(...gaps)).toBeGreaterThan(0);
    });
  });

  it.each([3, 4, 6, 9, 13])("never hides the number of one of %i cards, behind another or behind a name", (count) => {
    for (const seat of seatsOf(shape, 6)) {
      const plate = plateOf(seat, 6);
      const { cards } = layHand(shape, seat, shown(count));
      cards.forEach((card, i) => {
        const inFront = [plate, ...cards.slice(i + 1).map((other) => outline(other, seat.turn))];
        const number = outline(card, seat.turn, NUMBER);
        expect(Math.min(...inFront.map((cover) => gapBetween(number, cover)))).toBeGreaterThan(-1);
      });
    }
  });

  it.each(SEATED)("throws a bet without passing over the cards of the others, at a table of %i", (count) => {
    const hands = seatsOf(shape, count).map((seat) => ({ seat, ...layHand(shape, seat, shown(3)) }));
    hands.forEach(({ front }, i) => {
      const others = hands.filter((_, j) => j !== i).flatMap(({ seat, cards }) => cards.map((card) => outline(card, seat.turn)));
      for (let t = 0; t <= 1; t += 1 / 16) {
        const [x, y, z] = flightAt(front, shape.pot, t);
        const [middle, high] = seen([x, y, z]);
        const radius = seen([x + CHIP.radius * shape.small, y, z])[0] - middle;
        others.forEach((card) => expect(gapBetween(box(middle, high, radius, radius / 2, radius / 2), card)).toBeGreaterThan(-1));
      }
    });
  });

  const outlineOfDie = (): Spot[] => around(DIE_CORNERS.map(([x, y, z]) => seen([shape.die[0] + x * shape.small, y * shape.small, shape.die[2] + z * shape.small])));

  it.each([3, 4, 5, 6, 8, 9])("never writes the bet of the captain in the middle on the die, with %i cards", (count) => {
    const [halfWidth, height] = frame.isUnderHud ? [24, 20] : [20, 15];
    for (const seats of [3, 5]) {
      const seat = seatsOf(shape, seats)[(seats - 1) / 2];
      const [x, y] = seen(writtenAt(shape, frame, layHand(shape, seat, shown(count)).front));
      expect(gapBetween(box(x, y, halfWidth, 0, height), outlineOfDie())).toBeGreaterThan(-1);
    }
  });

  it.each([3, 4, 6, 9])("keeps %i cards of the captain in the middle clear of the die", (count) => {
    const die = outlineOfDie();
    for (const seats of [3, 5]) {
      const seat = seatsOf(shape, seats)[(seats - 1) / 2];
      const gaps = layHand(shape, seat, shown(count)).cards.map((card) => gapBetween(outline(card, seat.turn, NUMBER), die));
      expect(Math.min(...gaps)).toBeGreaterThan(-1);
    }
  });
});

describe("the deck, the die and the pot", () => {
  const SQUARE: Spot[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const ROUND: Spot[] = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]);
  const LONGEST = 9;
  const scene = (frame: Frame) => {
    const shape = shapeOf(frame);
    const project = projector(shape, frame);
    const seen = (point: Point): Spot => [(project(point)[0] * frame.width) / 100, (project(point)[1] * frame.height) / 100];
    const standing = ([x, , z]: Point, [aside, ahead]: Spot, foot: Spot[], [halfWidth, halfDepth]: Spot, high: number): Spot[] => around([0, high].flatMap((y) => foot.map(([i, j]) =>
      seen([x + (aside + i * halfWidth) * shape.small, y * shape.small, z + (ahead + j * halfDepth) * shape.small]))));
    const deck = (count: number) => standing(shape.deck, [0, 0], SQUARE, [CARD.width / 2 + 0.05, CARD.height / 2 + 0.04], Math.ceil((count / DECK.cards) * DECK.sheets) * DECK.step);
    /** Each place at its highest, over every pot a table can hold. */
    const pot = (captains: number) => {
      const highest = Array.from({ length: 29 * captains }, (_, i) => stacksOf(i + 1).reverse()).reduce<number[]>((most, stacks) => STACKS.map((_, k) => Math.max(most[k] ?? 0, stacks[k]?.count ?? 0)), []);
      return highest.flatMap((count, k) => (count ? [standing(shape.pot, STACKS[k], ROUND, [CHIP.radius, CHIP.radius], count * CHIP.thick)] : []));
    };
    const hands = (captains: number) => seatsOf(shape, captains).flatMap((seat) => Array.from({ length: LONGEST - 2 }, (_, i) => ({ seat, ...layHand(shape, seat, Array<boolean>(3 + i).fill(false)) })));
    const bets = (captains: number) => hands(captains).map(({ front }) => seen(writtenAt(shape, frame, front)));
    const cards = (captains: number) => hands(captains).flatMap(({ seat: { turn }, cards: laid }) => laid.map(({ at: [x, y, z], scale }) => around(SQUARE.map(([i, j]) => {
      const [across, ahead] = [(i * CARD.width * scale) / 2, (j * CARD.height * scale) / 2];
      const flat = ahead * Math.cos(shape.cards.tilt);
      return seen([x + across * Math.cos(turn) + flat * Math.sin(turn), y - ahead * Math.sin(shape.cards.tilt), z - across * Math.sin(turn) + flat * Math.cos(turn)]);
    }))));
    const die = around(DIE_CORNERS.map(([x, y, z]) => seen([shape.die[0] + x * shape.small, y * shape.small, shape.die[2] + z * shape.small])));
    return { shape, seen, die, deck, pot, bets, cards, words: wordsOf(shape, frame) };
  };

  it.each(FRAMES.flatMap(([name, frame]) => SEATED.map((count) => [count, name, frame] as const)))("leave the cards and the bets of %i captains to be read on a %s, however long the hands and large the pot", (count, _, frame) => {
    const { deck, pot, bets, cards } = scene(frame);
    const piles = [deck(DECK.cards - 3 * count), ...pot(count)];
    const [halfWidth, high] = frame.isUnderHud ? [22, 18] : [17, 14];
    for (const pile of piles) {
      for (const [x, y] of bets(count)) expect(gapBetween(box(x, y, halfWidth, 0, high), pile)).toBeGreaterThan(-1.5);
      for (const card of cards(count)) expect(gapBetween(card, pile)).toBeGreaterThan(0);
    }
  });

  it.each(FRAMES)("stand clear of the die on a %s", (_, frame) => {
    const { die, deck, pot } = scene(frame);
    for (const pile of [deck(DECK.cards), ...pot(6)]) expect(gapBetween(die, pile)).toBeGreaterThan(0);
  });

  it("have their words beside them on a desktop: clear of the die, of the hand, of the buttons and of every bet", () => {
    /** As the styles give them, in parts of the screen: how high the hand and the buttons reach. */
    const HUD = { hand: 0.735, buttons: 0.695 } as const;
    /** Your hand may cover the foot of the deck, seen from above: never its back. */
    const FOOT = 0.04;
    const { die: dieAt, deck, pot, seen, bets, words } = scene(DESKTOP);
    const [deckAt, potAt] = [seen(words.deck), seen(words.pot)];
    const die = Math.min(...dieAt.map(([x]) => x));
    for (const pile of [deck(DECK.cards), ...pot(6)]) expect(Math.max(...pile.map(([, y]) => y))).toBeLessThan((HUD.hand + FOOT) * DESKTOP.height);
    /** Its number ends there, and your hand starts below it. */
    expect(deckAt[0]).toBeLessThan(Math.min(...deck(DECK.cards).map(([x]) => x)) + 8);
    expect(deckAt[1]).toBeLessThan(HUD.hand * DESKTOP.height);
    expect(potAt[0]).toBeGreaterThan(DESKTOP.width - die);
    expect(potAt[1]).toBeLessThan(HUD.buttons * DESKTOP.height);
    /** With the largest pot of a table. */
    const amount = box(potAt[0] + 72, potAt[1], 72, 42, 0);
    for (const count of SEATED) for (const [x, y] of bets(count)) expect(gapBetween(box(x, y, 24, 0, 20), amount), `${count} captains`).toBeGreaterThan(-1);
  });

  it.each(FRAMES.filter(([name]) => name.includes("on its side")))("keep their words in the screen of a %s", (_, frame) => {
    const { seen, words } = scene(frame);
    expect(seen(words.deck)[1] + 15).toBeLessThan(frame.height);
    expect(seen(words.pot)[1] + 34).toBeLessThan(frame.height);
    /** "POT 174", most of it on the right of its place. */
    expect(seen(words.pot)[0] + 80).toBeLessThan(frame.width);
  });
});

describe("what a captain says, on a desktop", () => {
  const shape = shapeOf(DESKTOP);
  const project = projector(shape, DESKTOP);
  /** The splash of ink it is written on, without its thin ends, in percent of the screen. */
  const INK = { half: 6, bottom: 17 };
  /** At the height of the ink, standing forward: hair goes that far on each side of the eyes. */
  const HAIR = 3;

  it.each(SEATED)("is written beside the head of each of %i captains, never on it, and clear of the title, of the logo and of the menu", (count) => {
    for (const [i, { chair: [x, , z] }] of seatsOf(shape, count).entries()) {
      const head = project([x, EYES.y * shape.captain.scale, z])[0];
      const at = sayAt(head);
      expect(Math.abs(at - head), `captain ${i}`).toBeGreaterThan(INK.half + HAIR);
      expect(Math.abs(at - head), `captain ${i}`).toBeLessThan(16);
      expect(Math.abs(at - 50)).toBeGreaterThan(INK.half + 6);
      expect(at - INK.half).toBeGreaterThan(14);
      expect(at + INK.half).toBeLessThan(91.5);
    }
  });

  it.each(SEATED)("covers none of the faces of %i captains", (count) => {
    for (const { chair: [x, , z] } of seatsOf(shape, count)) expect(project([x, EYES.y * shape.captain.scale, z])[1] - 6).toBeGreaterThan(INK.bottom);
  });
});

describe("which way captains look", () => {
  it("turns over those on the left only: everyone faces the middle of the table", () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => isTurnedOver(i, 6))).toEqual([true, true, true, false, false, false]);
    expect([0, 1, 2].map((i) => isTurnedOver(i, 3))).toEqual([true, false, false]);
  });

  it.each(FRAMES)("puts the light of the winner straight behind the head, farther than every chair (%s)", (_, frame) => {
    const shape = shapeOf(frame);
    const project = projector(shape, frame);

    for (const { chair } of SEATED.flatMap((count) => seatsOf(shape, count))) {
      const head = [chair[0], EYES.y * shape.captain.scale, chair[2]] as const;
      const { at } = behind(shape, head);
      project(at).forEach((spot, axis) => expect(spot).toBeCloseTo(project(head)[axis], 3));
      expect(at[2]).toBeLessThan(chair[2]);
    }
  });
});
