import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { avatarLayers } from "@/avatar/layers";
import { CREW } from "@/avatar/crew";
import { Hero, Home, type Destination } from "./Home";
import { DEFAULT_PROFILE, type Profile } from "./storage";

const nothing = () => undefined;
const render = (change: Partial<Profile> = {}, from: Destination | null = null) =>
  renderToStaticMarkup(<Home lang="fr" profile={{ ...DEFAULT_PROFILE, ...change }} from={from} settings={null} onOpen={nothing} onTutorial={nothing} onLang={nothing} onMute={nothing} />);
const selectedOf = (html: string) => html.match(/class="mode selected".*?<b>(.*?)<\/b>/)?.[1];

describe("the way in", () => {
  it.each([["suzu", CREW.suzu.look], ["genzo", CREW.genzo.look]])("shows the pirate of the player, not a painted hero (%s)", (_, look) => {
    const html = renderToStaticMarkup(<Hero look={look} />);
    for (const { file } of avatarLayers(look)) expect(html).toContain(`src="${file}"`);
  });

  it("names the button after the captain, and still says what it does", () => {
    expect(render()).toContain("<span>Personnaliser mon pirate</span>");
    expect(render({ name: "Nami" })).toContain('aria-label="Personnaliser mon pirate : Nami"');
  });

  it("puts the brush back on the mode the player comes from", () => {
    expect([null, "avatar", "online", "local"].map((from) => selectedOf(render({}, from as Destination | null)))).toEqual(["Table solo", "Table solo", "Salles du port", "Passer le pont"]);
  });

  it("shows the real state of the sound and names the action", () => {
    expect(render({ muted: true })).toContain('aria-label="Activer le son"');
    expect(render({ muted: false })).toContain('aria-label="Couper le son"');
  });
});
