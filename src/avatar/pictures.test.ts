import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtain } from "./pictures";

/** What the network answers to each request in turn: the last answer goes on. */
function answers(...results: ("lost" | "here")[]) {
  const asked: { src: string; crossOrigin: string | null }[] = [];
  vi.stubGlobal("Image", class {
    crossOrigin: string | null = null;
    onload: (() => Promise<void>) | null = null;
    onerror: (() => void) | null = null;
    decode = async () => undefined;
    set src(src: string) {
      const result = results[Math.min(asked.length, results.length - 1)];
      asked.push({ src, crossOrigin: this.crossOrigin });
      queueMicrotask(() => void (result === "here" ? this.onload?.() : this.onerror?.()));
    }
  });
  return asked;
}

describe("the pictures of a captain", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("are asked for again until the network comes back", async () => {
    const asked = answers("lost", "lost", "here");
    const tell = vi.fn();

    obtain("/hair.webp", tell);
    await vi.advanceTimersByTimeAsync(600);
    expect(asked).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(3_000);

    expect(asked).toHaveLength(3);
    expect(tell).toHaveBeenCalledOnce();
  });

  it("are asked for as a mask is, so that the light never comes without the drawing", async () => {
    const asked = answers("here");
    obtain("/face.webp", () => undefined);
    await vi.advanceTimersByTimeAsync(0);
    expect(asked).toEqual([{ src: "/face.webp", crossOrigin: "anonymous" }]);
  });

  it("are asked for once, however many captains wear them", async () => {
    const asked = answers("lost", "here");
    const [first, second] = [vi.fn(), vi.fn()];

    obtain("/body.webp", first);
    obtain("/body.webp", second);
    await vi.advanceTimersByTimeAsync(1_000);

    expect(asked).toHaveLength(2);
    expect([first, second].map((tell) => tell.mock.calls.length)).toEqual([1, 1]);
  });

  it("never flood the network, and are let go of with the captain", async () => {
    const asked = answers("lost");
    const giveUp = obtain("/hat.webp", () => undefined);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(asked.length).toBeLessThan(12);

    const before = asked.length;
    giveUp();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(asked).toHaveLength(before);
  });
});
