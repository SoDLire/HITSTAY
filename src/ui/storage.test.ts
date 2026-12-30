import { afterEach, describe, expect, it, vi } from "vitest";
import { CREW } from "@/avatar/crew";
import { DEFAULT_PROFILE, loadProfile } from "./storage";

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
    expect(mates[0]).toEqual({ name: "Lina", look: { ...CREW.akane.look, hairColor: "gold" } });
    expect(mates[1]).toEqual(DEFAULT_PROFILE.mates[1]);
    expect(mates[2].name).toBe("");
  });
});
