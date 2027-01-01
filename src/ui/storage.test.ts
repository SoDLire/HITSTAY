import { afterEach, describe, expect, it, vi } from "vitest";
import { CREW } from "@/avatar/crew";
import { DEFAULT_PROFILE, loadProfile, withPower } from "./storage";

const saved = (value: unknown) => vi.stubGlobal("window", { localStorage: { getItem: () => JSON.stringify(value) } });

describe("captains kept on this device", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("gives the other players a captain to start from when the profile is older than them", () => {
    saved({ name: "Sofiaan", look: CREW.mori.look });
    expect(loadProfile()).toMatchObject({ name: "Sofiaan", look: CREW.mori.look, mates: DEFAULT_PROFILE.mates });
  });

  it("brings back the captain each player made, and ignores what is not one", () => {
    saved({ mates: [{ name: "Lina", look: { ...CREW.akane.look, hairColor: "gold" } }, "?", { name: 3 }] });
    const { mates } = loadProfile();
    expect(mates).toHaveLength(5);
    expect(mates[0]).toEqual({ name: "Lina", look: { ...CREW.akane.look, hairColor: "gold" }, power: "falseDeal" });
    expect(mates[1]).toEqual(DEFAULT_PROFILE.mates[1]);
    expect(mates[2].name).toBe("");
  });

  it("never gives the same power twice: whoever had it takes the other one", () => {
    const swapped = withPower(DEFAULT_PROFILE, 0, "lookout");
    expect([swapped.power, ...swapped.mates.map(({ power }) => power)]).toEqual(["lookout", "falseDeal", "veteran", "lastWord", "secondWind", "countercurrent"]);
    const back = withPower(swapped, 4, "lookout");
    expect(back).toEqual(DEFAULT_PROFILE);
  });

  it("repairs a profile in which two captains have the same power", () => {
    saved({ power: "falseDeal", hasPowers: false });
    expect(loadProfile()).toMatchObject({ power: "secondWind", hasPowers: false, mates: DEFAULT_PROFILE.mates });
  });
});
