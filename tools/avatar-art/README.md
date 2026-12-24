# Avatar and table art

Illustrations are drawn once, cut once, and shipped as files. The game never calls an image generator: it only stacks layers.

```
masters (approved V3) -> jobs.json + generate.py -> pictures/ -> build.py -> public/assets/avatar/v1/
                                                              -> props.py -> public/assets/table/
```

- `pictures/` holds the full illustrations: the same bust, at the same place, redrawn with one change (another hairstyle, outfit, scar...) on flat green. `*_master` is the approved V3 character, `*_body` the same one bald and bare-shouldered.
- `build.py` keeps only what changed, frees the edges from the green light, and writes 1024x1024 transparent layers in every colour.
- `src/avatar/config.ts` lists the choices, `src/avatar/layers.ts` their order.

```bash
python build.py pictures ../../public/assets/avatar/v1          # everything, about one minute
python build.py pictures ../../public/assets/avatar/v1 hair     # only layers whose name contains "hair"
python props.py pictures ../../public/assets/table
```

Needs Python with `numpy`, `scipy` and `pillow`.

## Adding a choice

1. Add a job to `jobs.json` starting from `pictures/male_body.webp` and `pictures/female_body.webp`; ask to keep face, pose and framing.
2. `python generate.py`, then look at the picture: the face must not have moved.
3. Declare it in `build.py` (`PARTS` or `steps`) and run it.
4. Add it to `src/avatar/config.ts`. `npm test` fails while an illustration is missing.
5. Look at it with every hairstyle and hat, large and at seat size.
