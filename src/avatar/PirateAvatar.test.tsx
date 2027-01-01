import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEFAULT_AVATAR } from "./config";
import { avatarLayers } from "./layers";
import { Lights, PirateAvatar } from "./PirateAvatar";

const APP = path.join(process.cwd(), "src", "app");
const css = readdirSync(APP).filter((name) => name.endsWith(".css")).map((name) => readFileSync(path.join(APP, name), "utf8")).join("\n");
const named = (text: string, pattern: RegExp) => [...new Set([...text.matchAll(pattern)].map(([, name]) => name))].sort();

describe("the light on a captain", () => {
  it("lies over a whole drawing that needs none of it", () => {
    const html = renderToStaticMarkup(<PirateAvatar look={DEFAULT_AVATAR} label="Akane" isLit />);

    const [beneath, light] = html.split('class="light"');

    expect(light).toContain("<img");
    expect(named(beneath, /src="([^"]+)"/g)).toEqual(avatarLayers(DEFAULT_AVATAR).map(({ file }) => file).sort());
  });

  // Seen on a laptop: "overlay" wiped out the captains, and left only their light.
  it("asks for no blend mode that has the graphics card read back what it just painted", () => {
    expect(named(css, /mix-blend-mode:\s*([a-z-]+)/g)).toEqual(["screen"]);
    expect(css).not.toMatch(/backdrop-filter/);
  });

  it("finds every colour it asks for", () => {
    expect(named(renderToStaticMarkup(<Lights />), / id="(light-[a-z]+)"/g)).toEqual(named(css, /url\(#(light-[a-z]+)\)/g));
  });
});

describe("the animations", () => {
  // The last one of a name replaces the others: captains once faded in and out with the light of a power.
  it("never share a name", () => {
    const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(([, name]) => name);

    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });
});
