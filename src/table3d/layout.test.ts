import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CREW } from "@/avatar/crew";
import { leanOf } from "@/avatar/lean";
import { CARD, DIE_HIGH, EYES, layHand, onLeaning, openingOf, projector, seatsOf, shapeOf, writtenAt, type Frame, type Laid } from "./layout";

const DESKTOP: Frame = { x: 0, y: 0, width: 1440, height: 810, isUnderHud: true };
const PHONE: Frame = { x: 0, y: 53, width: 390, height: 299, isUnderHud: false };
const FRAMES = [["desktop", DESKTOP], ["phone", PHONE], ["short phone", { ...PHONE, width: 375, height: 207 }]] as const;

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

/** What its number takes of a card, at most: "-1". */
const NUMBER: Spot = [0.5, 0.34];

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

  it.each([2, 3, 4, 5, 6])("keeps the names of %i captains in the frame, from left to right", (count) => {
    const lefts = seatsOf(shape, count).map(({ plate }) => projector(shape, frame)(plate)[0]);
    expect(lefts).toEqual([...lefts].sort((p, q) => p - q));
    expect(Math.min(...lefts)).toBeGreaterThan(4);
    expect(Math.max(...lefts)).toBeLessThan(96);
  });

  it.each([3, 4, 6, 9, 13])("lays %i cards without one covering the number of another", (count) => {
    const seats = seatsOf(shape, 6);
    for (const seat of seats) {
      const { cards } = layHand(shape, seat, count);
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
    const hands = seatsOf(shape, 6).map((seat) => layHand(shape, seat, count).cards.map((card) => outline(card, seat.turn)));
    hands.slice(1).forEach((hand, i) => {
      const gaps = hand.flatMap((card) => hands[i].map((other) => gapBetween(card, other)));
      expect(Math.min(...gaps)).toBeGreaterThan(0);
    });
  });

  it.each([3, 4, 6, 9, 13])("never hides the number of one of %i cards, behind another or behind a name", (count) => {
    const [halfWidth, halfHeight] = frame.isUnderHud ? [75, 14] : [frame.width / 14, 16];
    for (const seat of seatsOf(shape, 6)) {
      const [left, top] = projector(shape, frame)(seat.plate);
      const [x, y] = [(left * frame.width) / 100, (top * frame.height) / 100];
      const plate: Spot[] = [[x - halfWidth, y - halfHeight], [x + halfWidth, y - halfHeight], [x + halfWidth, y + halfHeight], [x - halfWidth, y + halfHeight]];
      const { cards } = layHand(shape, seat, count);
      cards.forEach((card, i) => {
        const inFront = [plate, ...cards.slice(i + 1).map((other) => outline(other, seat.turn))];
        const number = outline(card, seat.turn, NUMBER);
        expect(Math.min(...inFront.map((cover) => gapBetween(number, cover)))).toBeGreaterThan(-1);
      });
    }
  });

  const seen = (point: readonly [number, number, number]): Spot => {
    const [left, top] = projector(shape, frame)([...point]);
    return [(left * frame.width) / 100, (top * frame.height) / 100];
  };
  /** As high as it stands in its cup, and as wide. */
  const outlineOfDie = (): Spot[] => {
    const [halfWidth, height] = [0.42 * shape.small, DIE_HIGH * shape.small];
    const [x, , z] = shape.die;
    return ([[x - halfWidth, 0, z], [x + halfWidth, 0, z], [x, height, z]] as const).map(seen);
  };

  it.each([3, 4, 5, 6, 8, 9])("never writes the bet of the captain in the middle on the die, with %i cards", (count) => {
    const [halfWidth, height] = frame.isUnderHud ? [24, 20] : [20, 15];
    for (const seats of [3, 5]) {
      const seat = seatsOf(shape, seats)[(seats - 1) / 2];
      const [x, y] = seen(writtenAt(shape, frame, layHand(shape, seat, count).front));
      const bet: Spot[] = [[x - halfWidth, y], [x + halfWidth, y], [x + halfWidth, y + height], [x - halfWidth, y + height]];
      expect(gapBetween(bet, outlineOfDie())).toBeGreaterThan(-1);
    }
  });

  it.each([3, 4, 6, 9])("keeps %i cards of the captain in the middle clear of the die", (count) => {
    const die = outlineOfDie();
    for (const seats of [3, 5]) {
      const seat = seatsOf(shape, seats)[(seats - 1) / 2];
      const gaps = layHand(shape, seat, count).cards.map((card) => gapBetween(outline(card, seat.turn, NUMBER), die));
      expect(Math.min(...gaps)).toBeGreaterThan(-1);
    }
  });

  it("keeps the eyes of a captain where they are when they lean, turned over or not", () => {
    for (const [side, way] of [[-0.6, -1], [0.6, 1]]) {
      const lean = leanOf(CREW.kaito.look, side);
      const [x, y] = onLeaning(lean, lean.pose.head, [0, 0, 0], 1);
      expect(x).toBeCloseTo(EYES.x * way);
      expect(y).toBeCloseTo(EYES.y);
    }
  });

  it("throws chips from the hand that is drawn: towards the middle on both sides", () => {
    const [left, right] = [-0.6, 0.6].map((side) => { const lean = leanOf(CREW.kaito.look, side); return onLeaning(lean, lean.pose.hand, [0, 0, 0], 1); });
    expect(left[0]).toBeGreaterThan(0.5);
    expect(right[0]).toBeCloseTo(-left[0]);
    expect(right[1]).toBeCloseTo(left[1]);
  });

  it("leaves each of six captains the width of a name", () => {
    const lefts = seatsOf(shape, 6).map(({ plate }) => (projector(shape, frame)(plate)[0] * frame.width) / 100);
    const nameWidth = frame.isUnderHud ? 150 : frame.width / 7;
    lefts.slice(1).forEach((left, i) => expect(left - lefts[i]).toBeGreaterThan(nameWidth));
  });
});
