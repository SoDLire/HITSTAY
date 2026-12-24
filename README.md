# KUROSHIO · HIT, STAY

Japanese pirate card game. Fictional chips only.

Created by @SoDLire. Built with Grok.

## Ruleset

Each captain starts with **30** fictional chips. The last captain with chips wins.

**Deck (35 cards)**

| Value | Count |
| --- | ---: |
| −1 | 7 |
| 1 | 7 |
| 2 | 6 |
| 3 | 5 |
| 4 | 4 |
| 5 | 3 |
| 6 | 2 |
| 7 | 1 |

**Round flow**

1. A die with faces `{5, 6, 7, 8, 9, 10, 11, 12}` sets the round **limit**.
2. Ante is `floor((round − 1) / 10) + 1`, capped by the shortest remaining stack.
3. Each captain is dealt **3** hole cards and chooses **one** to reveal together.
4. First betting round: check, call, raise by at least 1, or fold. The pot is capped by the shortest live stack.
5. **HIT** or **STAY**. Going over the limit does not stop a captain; HIT remains legal while the deck has cards. An empty deck forces STAY.
6. Final betting round, then showdown.
7. If every other live captain folds, the remaining captain takes the pot.

**Showdown**

- The highest total **at or under** the limit wins.
- A tie on that total is broken by **more cards**.
- Remaining ties split the pot; leftover chips go clockwise from the first player.
- If every remaining hand is **over** the limit, the pot is split.

Players at 0 chips after a round are eliminated. Modes: solo table, pass-the-deck local table, and 2–5 captain harbor rooms.

## Local development

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

## Modular PNG POC

Twelve transparent modular pirate layers live under [`public/assets/pirate-poc/`](public/assets/pirate-poc/):

- `skin-warm-ivory.png`, `skin-deep-bronze.png`
- `face-neutral.png`
- `hair-back-spiky.png`, `hair-front-spiky.png`
- `hair-back-bandana.png`, `hair-front-bandana.png`
- `outfit-noragi.png`, `outfit-captain-coat.png`
- `scar-cheek.png`, `scar-eyebrow.png`
- `accessory-eyepatch.png`

Each layer is a 512×512 RGBA PNG.

## Master character references

Approved V3 **1024×1024** transparent master references live under [`public/assets/masters/`](public/assets/masters/):

- `master-male-v3-1024.png`
- `master-female-v3-1024.png`
- `kaikaijin-reference-sheet.png`
