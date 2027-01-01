import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { COPY } from "@/i18n/hitstay";
import { sentencesOf } from "./Drawer";
import { Setup } from "./Setup";
import { DEFAULT_PROFILE } from "./storage";

const nothing = () => undefined;
const render = (mode: "solo" | "local", count: number, hasPowers = false) =>
  renderToStaticMarkup(<Setup lang="fr" mode={mode} count={count} level="captain" captains={[DEFAULT_PROFILE, ...DEFAULT_PROFILE.mates]} nameOf={(seat) => `Capitaine ${seat + 1}`} isSetting={false} hasPowers={hasPowers} onPowers={nothing} onPower={nothing} onCount={nothing} onLevel={nothing} onEdit={nothing} onStart={nothing} />);
const pressedIn = (html: string) => [...html.matchAll(/<button[^>]*aria-pressed="true"[^>]*>.*?<b>(.*?)<\/b>/g)].map(([, name]) => name);

describe("who sits down", () => {
  it("lights the crew up to the number of captains chosen", () => {
    const html = render("solo", 4);

    expect(html.match(/class="seated"/g)).toHaveLength(3);
    expect(pressedIn(html)).toEqual(["4", COPY.fr.levels.captain.name, "Partie classique"]);
  });

  it("lets each captain of a shared device make their own, and asks for no level", () => {
    const html = render("local", 3);

    expect(html.match(/<span>personnaliser<\/span>/g)).toHaveLength(3);
    expect(pressedIn(html)).toEqual(["3", "Partie classique"]);
  });

  it("says who has which power, and shows none in the classic game", () => {
    const html = render("local", 3, true);

    expect(html).toContain("<b>Fausse donne</b><small>Capitaine 2</small>");
    expect(html).toContain("<b>Vigie</b></button>");
    expect(render("solo", 3)).not.toContain("Vigie");
  });
});

describe("the rules, one a line", () => {
  it.each(["fr", "en"] as const)("loses no word of them (%s)", (lang) => {
    const { rulesBody } = COPY[lang];

    expect(sentencesOf(rulesBody).length).toBeGreaterThan(5);
    expect(sentencesOf(rulesBody).join(" ")).toBe(rulesBody);
  });
});
