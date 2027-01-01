import type { Lang, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { freshAllIn } from "./motion";
import { freshPower } from "./signatures";

/** What the effects show, in words, for whoever cannot see them. The region is always there: one that arrives already written is not read out. */
export function Told({ lang, view, since }: { lang: Lang; view: PublicState; /** The last turn played before this table opened. */ since: number }) {
  const c = COPY[lang];
  const events = view.players.flatMap((player) => {
    const { name, special } = player;
    const powerAt = freshPower(special, since);
    const allInAt = freshAllIn(player, since);
    return [
      ...(special && powerAt !== null ? [{ at: powerAt, text: `${name}, ${c.powers[special.power]}.` }] : []),
      ...(allInAt !== null ? [{ at: allInAt, text: `${name}, ${c.badges["ALL-IN"]}.` }] : []),
    ];
  });
  const last = Math.max(...events.map(({ at }) => at));
  return <p className="told" role="status">{events.filter(({ at }) => at === last).map(({ text }) => text).join(" ")}</p>;
}
