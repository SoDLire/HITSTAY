import { describe, expect, it } from "vitest";
import { DENSITIES, FRESH, paceAfter, type Pace } from "./pace";

/** Plays measure after measure on a device whose rate depends on the density. */
function play(rateAt: (density: number) => number, measures = 12): Pace {
  let pace = FRESH;
  for (let i = 0; i < measures && !pace.isTooSlow; i++) pace = paceAfter(pace, rateAt(DENSITIES[pace.step]));
  return pace;
}

describe("the pace of the scene", () => {
  it("keeps the sharpest picture on a device that keeps up", () => {
    expect(play(() => 60)).toEqual(FRESH);
  });

  it("draws fewer pixels when they are what slows the device down", () => {
    const pace = play((density) => 40 / density);
    expect(DENSITIES[pace.step]).toBe(1);
    expect(pace.isTooSlow).toBe(false);
  });

  it("goes back to the sharp picture when a lighter one is no faster", () => {
    const pace = play(() => 24);
    expect(pace.step).toBe(0);
    expect(pace.isTooSlow).toBe(false);
  });

  it("gives the painted table back when nothing helps", () => {
    expect(play(() => 9).isTooSlow).toBe(true);
    expect(play((density) => 8 / density).isTooSlow).toBe(true);
  });

  it("does not give up on a sharp picture while a lighter one may do", () => {
    expect(paceAfter(FRESH, 9)).toMatchObject({ step: 1, isTooSlow: false });
  });
});
