# Avatar and table art

Illustrations are drawn once, cut once, and shipped as files. The game never calls an image generator: it only stacks layers.

```
masters (approved V3) -> jobs.json + generate.py -> pictures/v2/ -> busts.py -> public/assets/avatar/v2/   (shown in the game)
                                                 -> pictures/    -> build.py -> public/assets/avatar/v1/   (first set: source of scars, eyepatch, implant)
                                                                 -> props.py -> public/assets/table/
```

- `pictures/` holds the full illustrations: the same bust, at the same place, redrawn with one change (another hairstyle, outfit, scar...) on flat green. `*_master` is the approved V3 character, `*_body` the same one bald and bare-shouldered.
- `busts.py` lays every picture over the same reference head (`register.py`), then cuts it: `body-*` is the dressed bust in each skin, without a head, `cloth-*` only the repainted fabric, `face-*` a whole head cut along the ink of its own jaw, `beard-*` a beard drawn on that very face, `hair-*` one layer that falls over the collar. Never paste features into the outline of another head: skull, ear, jaw and features only share one perspective when they come from the same drawing.
- `build.py` did the first set: it keeps only what changed, frees the edges from the green light, and writes 1024x1024 transparent layers in every colour.
- Since 1 January 2027 the game no longer shows anyone leaning over the table: nothing loads what `poses.py`, `draw_leans.py` and `leans.py` write. The game code that did is in the history, up to commit `4b4a708`.
- `poses.py` cuts the six captains drawn leaning over the table (`pictures/pose/`) into a body, behind the rail, and an arm, in front of it: `python poses.py [name...]` writes `public/assets/avatar/pose/`.
- `leans.py` does the same for every captain made in the editor. `pictures/lean/<base>-<outfit>-<side>.webp` are twelve bald captains leaning, drawn by `draw_leans.py` from the busts of `pictures/v2/`. It gives them every skin and cloth, takes the drawn head away, and writes in `src/avatar/leans.json` where the head is, so that the game lays the layers of the editor there. Run it after `busts.py`: it reads the outline of the faces. `leans.drawings.json` holds what was read on each drawing. Check the result bald and at full size: hair hides a badly placed head.
- A new face needs its two beards: jobs `v2/beard_<style>_<face>_young`, which both ages wear. Give `generate.py` time and memory: about 75 s and up to 30 GB each.
- `src/avatar/config.ts` lists the choices, `src/avatar/layers.ts` their order.

```bash
python busts.py pictures/v2 ../../public/assets/avatar/v2 male             # everything for one base
python busts.py pictures/v2 ../../public/assets/avatar/v2 female face hat  # only some families
python props.py pictures ../../public/assets/table
```

Run `busts.py` for the man first: the woman wears his tricorne, resized.

Needs Python with `numpy`, `scipy` and `pillow`.

## Adding a choice

1. Add a job to `jobs.json` starting from `pictures/v2/mbody_201.webp` and `pictures/v2/fbody_201.webp`; ask to keep face, pose and framing.
2. `python generate.py`, then look at the picture: the face must not have moved.
3. Declare it at the end of `busts.py` and run it. It prints how well each head was matched: look closely below 0.5.
4. Add it to `src/avatar/config.ts`. `npm test` fails while an illustration is missing.
5. Look at it with every hairstyle and hat, large and at seat size.
