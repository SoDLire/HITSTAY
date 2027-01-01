import type { CSSProperties } from "react";
import { useLanded } from "./motion";

/** Fictional chips, sorted like a croupier would. */
const KINDS = [{ worth: 25, name: "brass" }, { worth: 5, name: "teal" }, { worth: 1, name: "red" }] as const;
const STACK_MAX = 9;
/** Small change always left on top of bigger chips: a pot of 5 is five chips, not one. */
const CHANGE = 4;
const THICKNESS = 6;
/** Where each stack stands, the first ones nearest to the number. */
const SPOTS = [[98, 54], [57, 53], [79, 39], [37, 38], [18, 52]] as const;

export type Stack = { kind: (typeof KINDS)[number]["name"]; count: number };

export function stacksOf(amount: number): Stack[] {
  let rest = Math.max(0, Math.floor(amount));
  const stacks: Stack[] = [];
  for (const { worth, name } of KINDS) {
    let count = worth === 1 ? rest : Math.floor(Math.max(0, rest - CHANGE) / worth);
    rest -= count * worth;
    for (; count > 0; count -= STACK_MAX) stacks.push({ kind: name, count: Math.min(STACK_MAX, count) });
  }
  return stacks.slice(0, SPOTS.length);
}

/** The pot as it lies on the cloth. New chips drop onto it, so its keys must follow the stacks. `isNew`: the antes are still in the air. */
export function ChipPile({ amount, isNew, isLeaving, landing, calm }: { amount: number; isNew: boolean; isLeaving: boolean; /** When the last chips thrown lie on it. */ landing: number; calm: boolean }) {
  const landed = useLanded(amount, calm, isNew ? 0 : amount, landing);
  return (
    <svg className={isLeaving ? "chip-pile leaving" : "chip-pile"} viewBox="0 0 124 72" aria-hidden="true">
      {stacksOf(landed).map((stack, s) => ({ ...stack, s })).sort((a, b) => SPOTS[a.s][1] - SPOTS[b.s][1]).map(({ kind, count, s }) => (
        <g key={s} transform={`translate(${SPOTS[s][0]} ${SPOTS[s][1]})`}>
          <ellipse cx="3" cy="9" rx="22" ry="9" className="shade" />
          {Array.from({ length: count }, (_, i) => (
            <g key={`${kind}-${i}`} transform={`translate(${((i * 7 + s * 3) % 5) - 2} ${-i * THICKNESS})`}>
              <g className={`chip ${kind}`} style={{ "--drop-order": i + s } as CSSProperties}>
                <image href={`/assets/table/chip-${kind}.webp`} x="-23" y="-11" width="46" height="25" />
              </g>
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
