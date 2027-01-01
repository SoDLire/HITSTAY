import { afterEach, describe, expect, it, vi } from "vitest";
import { DRAWINGS_KEPT, picture, recent } from "./textures";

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

describe("pictures asked to the network", () => {
  const drawing = { width: 1 };
  const answers = (...results: (Error | number)[]) => {
    const ask = vi.fn(async () => {
      const result = results.length > 1 ? results.shift()! : results[0];
      if (result instanceof Error) throw result;
      return new Response("", { status: result });
    });
    vi.stubGlobal("fetch", ask);
    vi.stubGlobal("createImageBitmap", async () => drawing);
    return ask;
  };
  afterEach(() => vi.unstubAllGlobals());

  it("are asked again when the network drops, or when the server is busy", async () => {
    const ask = answers(new Error("offline"), 503, 200);

    await expect(picture("/a.webp", [0, 0, 0])).resolves.toBe(drawing);
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it("are given up after the last chance, so that the painted table can take over", async () => {
    const ask = answers(new Error("offline"));

    await expect(picture("/a.webp", [0, 0])).rejects.toThrow("offline");
    expect(ask).toHaveBeenCalledTimes(3);
  });
});
