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
4. First betting round: check, call, fold, or raise by any whole amount. A captain out of chips stays in for the main pot; the others keep betting in side pots. What nobody matched goes back to the bettor.
5. **HIT** or **STAY**. Going over the limit does not stop a captain; HIT remains legal while the deck has cards. An empty deck forces STAY.
6. Final betting round, then showdown.
7. If every other live captain folds, the remaining captain takes the pot.

**Showdown**

- The highest total **at or under** the limit wins.
- A tie on that total is broken by **more cards**.
- Remaining ties split the pot; leftover chips go clockwise from the first player.
- If every remaining hand is **over** the limit, the pot is split.

Players at 0 chips after a round are eliminated. Modes: solo table, pass-the-deck local table, and 2–6 captain harbor rooms.

## Local development

On Windows, double-click `Jouer.cmd`: it starts the game and opens it in the browser.

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

Rooms are stored in PostgreSQL when `DATABASE_URL` is set. Without it, a local database is used (kept in `.pglite/` in development, in memory otherwise): enough to play on one server, but rooms are lost when it restarts in production.

## How it fits together

| Folder | Role |
| --- | --- |
| `src/hitstay/` | Rules, with no screen and no network. `publicView` is the only thing players receive: other hands are blank. |
| `src/server/` | Rooms. The server deals, checks every action against the secret token of the seat, and plays for absent captains. |
| `src/avatar/` | Choices of the pirate, order of its layers, component used in the editor, the lobby and at the table. |
| `src/ui/` | Screens. `Table` is shared by the three modes. |
| `src/table3d/` | The table in three dimensions, drawn under `Table`, which keeps every word and button. It only receives what the whole table sees. Without WebGL, or if it is too slow, the painted table takes over. |
| `src/essai3d/` | Trial page of the 3D table (`/essai-3d`). Plays no game. |
| `tools/table-art/` | Cuts the painted cabin into planes (room, windows, lanterns) and carries the painted table on towards the viewer. Also makes the felt grain and its mask. |
| `tools/avatar-art/` | Source illustrations and the scripts that cut them ([how to add one](tools/avatar-art/README.md)). |

Online timing: 60 s per turn, 20 s of silence to be counted absent, then 4 s before the server plays. It never spends a chip for anyone beyond the ante.

## Art

Avatars are 1024x1024 transparent WebP layers in [`public/assets/avatar/v2/`](public/assets/avatar/v2/) (`v1/` is the first set, no longer shown), the room and table in [`public/assets/table/`](public/assets/table/). The first proof of concept (`public/assets/pirate-poc/`) is kept but no longer used.

## Master character references

Approved V3 **1024×1024** transparent master references live under [`public/assets/masters/`](public/assets/masters/):

- `master-male-v3-1024.png`
- `master-female-v3-1024.png`
- `kaikaijin-reference-sheet.png`
