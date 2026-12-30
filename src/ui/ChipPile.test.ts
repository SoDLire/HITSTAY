import { describe, expect, it } from "vitest";
import { stacksOf } from "./ChipPile";

const WORTH = { brass: 25, teal: 5, red: 1 };
const total = (amount: number) => stacksOf(amount).reduce((sum, { kind, count }) => sum + WORTH[kind] * count, 0);

describe("the pot on the cloth", () => {
  it("shows exactly what is at stake, up to six captains all in", () => {
    for (let amount = 0; amount <= 180; amount++) expect(total(amount)).toBe(amount);
  });

  it("is made of several chips, even when small", () => {
    expect(stacksOf(5)).toEqual([{ kind: "red", count: 5 }]);
  });
});
