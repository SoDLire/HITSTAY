"""Cuts the neutral captains drawn leaning over the table, which the game dresses with any head, skin and cloth.

    python tools/avatar-art/leans.py [male-captain-right ...]

Reads pictures/lean/<base>-<outfit>-<side>.webp (drawn by draw_leans.py from the bald bust of the same base and outfit) and
writes public/assets/avatar/pose/<name>-{skin,cloth-colour,arm}.webp, and src/avatar/leans.json: where the eyes, the
hand and the head are. The drawn head is taken away: the game lays the one of the bust there, with every layer of the editor.
"""
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

HERE = Path(__file__).resolve().parent
NAMES, sys.argv[1:] = sys.argv[1:], [str(HERE / "pictures/v2"), str(HERE), "male"]  # busts.py reads its own arguments
from busts import CLOTHS, MARKS, SKINS, blue, pale, recloth, red, typical
from cutout import keep_large, load, luminance, saturation, soften, unmix
from poses import skin_of

PUBLIC = HERE.parents[1] / "public/assets/avatar"
TABLE = Path(os.environ.get("LEANS_TABLE", HERE.parents[1] / "src/avatar/leans.json"))
W, H = 1248, 1024
LOW = 0.58  # above this line the rail never hides the body: the two halves show the same thing there
EYES = {"male": (462, 232), "female": (478, 218)}  # in the bust
EAR = 72  # from the brow to the bottom of the ear, in the bust
CLOTH = {"captain": red, "noragi": blue, "shirt": pale}
NATIVE = {"noragi": "indigo", "shirt": "ivory"}
IVORY = np.array([244, 239, 218])  # of every shirt, as in busts.py
rows, cols = np.mgrid[:H, :W]

# In tenths of the picture. `palm`: a point of plain skin. `skin`: boxes where skin was drawn.
# `head`: scale and shift that lay the head of the bust over the drawn one (register.fit gives a start, chin and skull settle it).
# `sleeve`: what goes over the rail with the hand. `clear`: scraps of the drawn head to take away; the cut gets an ink line.
DRAWINGS = json.loads((HERE / "leans.drawings.json").read_text())


def skin_in(colour, alpha, cloth, spec):
    """Skin, by the tint of the palm, only where some was drawn; with its hatching, so that no speck keeps the first tone."""
    x, y = (int(v * k / 10) for v, k in zip(spec["palm"], (W, H)))
    tone = np.median(colour[y - 12:y + 13, x - 12:x + 13].reshape(-1, 3), axis=0)
    light = colour.sum(-1) / tone.sum()
    near = (np.abs(colour / np.maximum(light[..., None], 0.05) - tone).max(-1) < 42) & (light > 0.5) & (light < 1.45)
    near &= (saturation(colour) > 0.17) & (alpha > 0.4) & ~cloth & (colour[..., 2] > colour[..., 0] * 0.51)  # not gold
    zone = np.zeros((H, W), bool)
    for l, t, r, b in spec["skin"]:
        zone[int(t * H / 10):int(b * H / 10), int(l * W / 10):int(r * W / 10)] = True
    skin = keep_large(nd.binary_opening(near & zone, iterations=1), 260)
    skin = nd.binary_closing(skin, iterations=5) & ~cloth & (colour[..., 2] > colour[..., 0] * 0.47) & ((saturation(colour) > 0.12) | (luminance(colour) < 110))
    patches, _ = nd.label(nd.binary_dilation(skin, iterations=3))  # the hand, the head, the other arm: not always the same tone
    toned = np.zeros_like(colour) + tone
    for i in np.flatnonzero(np.bincount(patches.ravel()) > 2500)[1:]:
        lit = (patches == i) & near
        toned[patches == i] = np.median(colour[lit & (light >= np.median(light[lit]))], axis=0)
    return skin, toned


# From the lobe to under the collar, on the bust: it goes on from the two lines that the head leaves under its ear.
NECK = {"male": [(500, 280), (592, 280), (596, 325), (612, 385), (500, 385)], "female": [(500, 270), (596, 270), (600, 310), (612, 350), (500, 350)]}
SHADE = 0.8


def under_head(base, place):
    """Where any head of the bust will be laid over the drawing."""
    s, dx, dy = place
    heads = [Image.open(PUBLIC / "v2" / base / f"face-{face}-young-warm.webp").getchannel("A") for face in ("one", "two", "three", "four")]
    laid = [np.array(head.transform((W, H), Image.AFFINE, (1 / s, 0, -dx / s, 0, 1 / s, -dy / s), Image.BICUBIC)) for head in heads]
    return np.max(laid, axis=0) > 127


def round_off(colour, alpha):
    """A finger that ran out of the picture on the left gets a round inked tip."""
    colour, alpha = colour.copy(), alpha.copy()
    runs, count = nd.label(alpha[:, 1] > 0.5)
    for i in range(1, count + 1):
        y = np.flatnonzero(runs == i)
        if y[-1] == H - 1:
            continue
        half = len(y) / 2
        edge = half * 0.8 * (1 - np.sqrt(np.clip(1 - ((y - y.mean()) / half) ** 2, 0, 1)))
        for row, start in zip(y, edge):
            alpha[row, :int(start)] = 0
            colour[row, int(start):int(start) + 7] = (20, 18, 24)
    return colour, alpha


def write(name, colour, alpha):
    out = np.dstack([colour, alpha * 255]).round().clip(0, 255).astype("uint8")
    out[out[..., 3] == 0] = 0
    Image.fromarray(out).save(PUBLIC / "pose" / f"{name}.webp", quality=86, method=4)


def cut(name):
    base, outfit, side = name.split("-")
    spec = DRAWINGS[name]
    rgb = load(HERE / "pictures/lean" / f"{name}.webp")
    green = np.median(rgb[4:60, 4:60].reshape(-1, 3), axis=0)
    alpha, colour = unmix(rgb, green)
    alpha = alpha * keep_large(alpha > 0.05, 400)
    colour, alpha = round_off(colour, alpha)
    place = s, dx, dy = spec["head"]

    cloth = CLOTH[outfit](colour) & (alpha > 0.3)
    if outfit == "shirt":
        weight = soften(cloth, 0.7)[..., None]
        colour = colour * (1 - weight) + np.clip(colour * (IVORY / typical(colour, cloth)), 0, 255) * weight
    m = MARKS[base]
    chin, ear = m["jaw"] * s + dy, m["ear"] * s + dx
    covered = under_head(base, place)
    cloth &= (rows > m["brow"] * s + dy) & ~covered  # a pale scalp is not linen
    skin, toned = skin_in(colour, alpha, cloth, spec)
    cloth = keep_large(cloth & ~nd.binary_dilation(skin, iterations=2), 40)
    # The head that was drawn goes away with its outline, also under the one of the bust: some are narrower than others.
    # In front of the clothes it leaves a shadow, not a hole.
    around = (cols > (m["head"][0] - 60) * s + dx) & (cols < (m["head"][2] + 60) * s + dx)
    face, _ = nd.label(nd.binary_closing(skin & around & (rows < chin), iterations=6))
    sizes = np.bincount(face.ravel())
    sizes[0] = 0
    drawn = nd.binary_dilation(nd.binary_fill_holes((face == sizes.argmax()) | skin & around & (rows < chin - 70 * s)), iterations=14) & ~nd.binary_dilation(cloth, iterations=5)
    line = chin - 10 - np.maximum(0, cols - ((m["head"][0] + 125) * s + dx)) * 0.95
    drawn &= (rows < line + 24) & (cols < ear - 14) | (rows < (m["brow"] + EAR) * s + dy - 6)
    drawn |= covered
    clothes = keep_large((alpha > 0.3) & ~drawn, 3000)  # not the scraps of an outline
    to_air = nd.distance_transform_edt(alpha > 0.3)
    to_clothes = nd.distance_transform_edt(~clothes)
    outside = (to_air < to_clothes) | (rows < m["brow"] * s + dy)
    colour = np.where((drawn & ~outside)[..., None], np.array([20.0, 18, 24]), colour)
    drawn &= outside
    kept = alpha * (1 - soften(drawn, 0.8))
    for points in spec.get("clear", []):
        shape = Image.new("L", (W, H))
        ImageDraw.Draw(shape).polygon([(x * W / 10, y * H / 10) for x, y in points], fill=255)
        gone = np.array(shape) > 0
        line = soften(nd.binary_dilation(gone, iterations=4) & ~gone, 0.7)[..., None]
        colour = colour * (1 - line) + np.array([20.0, 18, 24]) * line
        kept = kept * (1 - soften(gone, 0.7))
    # Behind the jaw the bust goes on into its neck. Where the head that went away hid it, there is only air: down to the collar, it is skin in the shade.
    shape = Image.new("L", (W, H))
    ImageDraw.Draw(shape).polygon([(x * s + dx, y * s + dy) for x, y in NECK[base]], fill=255)
    neck = np.array(shape) > 0
    inner = soften(nd.binary_erosion(neck, iterations=5), 0.7)[..., None]
    drawn_neck = toned * SHADE * inner + np.array([20.0, 18, 24]) * (1 - inner)
    under = kept[..., None]
    colour = np.where((neck & (kept < 0.98))[..., None], colour * under + drawn_neck * (1 - under), colour)
    weight = soften(skin, 0.6)[..., None]
    weight = np.maximum(weight, inner * (1 - under))
    kept = kept + soften(neck, 0.7) * (1 - kept)
    for key, target in SKINS.items():
        tinted = np.clip(colour * (np.array(target) / toned), 0, 255)
        write(f"{name}-{key}", colour * (1 - weight) + tinted * weight, kept * keep_large(kept > 0.05, 3000))
    natural = typical(colour, cloth)
    for key, target in CLOTHS.items():
        if NATIVE.get(outfit) != key:
            write(f"{name}-cloth-{key}", recloth(colour, natural, target), np.minimum(alpha, soften(nd.binary_closing(cloth, iterations=1) | cloth, 0.7)))

    hand = nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(skin_of(colour, spec["palm"]), iterations=6)), iterations=6)  # with its outline
    shape = Image.new("L", (W, H))
    ImageDraw.Draw(shape).polygon([(x * W / 10, y * H / 10) for x, y in spec["sleeve"]], fill=255)
    over = keep_large((hand | (np.array(shape) > 0)) & (alpha > 0.02), 1500)
    fade = np.clip((rows / H - LOW + 0.1) / 0.06, 0, 1)
    write(f"{name}-arm", colour * 0, soften(over, 0.9) * fade)
    px, py = (int(v * k / 10) for v, k in zip(spec["palm"], (W, H)))
    ex, ey = EYES[base]
    share = lambda x, y: [round(x / W, 3), round(y / H, 3)]
    return {"head": share(ex * s + place[1], ey * s + dy), "hand": share(px, py), "box": [round(place[1] / W * 100, 3), round(dy / H * 100, 3), round(s * 1024 / W * 100, 3)]}


if __name__ == "__main__":
    table = json.loads(TABLE.read_text()) if TABLE.exists() else {}
    for name in NAMES or DRAWINGS:
        table[name] = cut(name)
    TABLE.write_text(json.dumps(dict(sorted(table.items())), indent=2) + "\n")
