import { describe, expect, it, vi } from "vitest";
import { DRAWINGS_KEPT, recent } from "./textures";

const draw = async () => ({ width: 1, height: 1 }) as HTMLCanvasElement;

describe("drawings of captains", () => {
  it("gives the same drawing at every render", () => {
    expect(recent("same", draw)).toBe(recent("same", draw));
  });

  it("lets go of the oldest one, never of one that was just asked for", async () => {
    const [kept, forgotten] = [recent("kept", draw), recent("forgotten", draw)];
    const [keepDisposed, forgetDisposed] = [vi.spyOn(await kept, "dispose"), vi.spyOn(await forgotten, "dispose")];

    for (let i = 0; i < DRAWINGS_KEPT; i++) {
      void recent(`look ${i}`, draw);
      void recent("kept", draw);
    }
    await Promise.resolve();

    expect(recent("kept", draw)).toBe(kept);
    expect(keepDisposed).not.toHaveBeenCalled();
    expect(forgetDisposed).toHaveBeenCalledOnce();
    expect(recent("forgotten", draw)).not.toBe(forgotten);
  });
});
