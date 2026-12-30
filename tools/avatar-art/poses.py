"""Cuts the six captains drawn leaning over the table: the whole body, and the arm alone, which the game lays over the rail.

    python tools/avatar-art/poses.py

Reads pictures/pose/<name>.webp (drawn on flat green by generate.py, from the bust of the same captain).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

from cutout import keep_large, load, soften, unmix

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "public/assets/avatar/pose"
LOW = 0.58  # above this line the rail never hides the body: the two pictures show the same thing there

# `palm`: a point of plain skin. `sleeve`: what else goes over the rail with the hand, in tenths of the picture.
ARMS = {
    "kaito": dict(palm=(7.0, 6.6), sleeve=[(5.2, 4), (10, 3), (10, 10), (6.6, 8.6), (6.0, 7.95), (5.8, 7.55), (5.5, 6.6)]),
    "akane": dict(palm=(6.6, 6.6), sleeve=[(5.3, 4), (10, 4), (10, 10), (7.2, 8.0), (6.6, 8.12), (6.1, 7.85), (5.75, 8.3), (5.35, 8.85), (5.08, 8.75), (5.1, 8.2), (5.5, 7.1), (5.3, 6)]),
    "genzo": dict(palm=(7.0, 7.0), sleeve=[(5.9, 4), (10, 3), (10, 10), (8.4, 10), (7.2, 8.4), (6.2, 7.6), (6.0, 6.6)]),
    "mori": dict(palm=(2.7, 6.7), sleeve=[(0, 3), (4.6, 3), (4.9, 6.2), (4.45, 7.4), (4.2, 8.1), (3.5, 8.45), (2.6, 8.2), (0, 10)]),
    "suzu": dict(palm=(7.0, 6.4), sleeve=[(4.6, 4), (10, 4), (10, 10), (7.4, 10), (6.7, 8.6), (5.75, 7.75), (5.35, 7.95), (4.95, 7.6), (5.05, 6.6)]),
    "renji": dict(palm=(2.8, 6.6), sleeve=[(0, 2), (4.6, 3), (5.0, 5.5), (4.85, 7.2), (4.2, 9.3), (2.6, 9.3), (0, 10)]),
}


def skin_of(colour, palm):
    """Skin joined to the palm: ink closes the hand, so neither a belt nor a collar of the same brown can follow."""
    x, y = int(palm[0] * colour.shape[1] / 10), int(palm[1] * colour.shape[0] / 10)
    tone = np.median(colour[y - 12:y + 13, x - 12:x + 13].reshape(-1, 3), axis=0)
    light = colour.sum(-1) / tone.sum()
    near = (np.abs(colour / np.maximum(light[..., None], 0.05) - tone).max(-1) < 34) & (light > 0.5)
    labels, _ = nd.label(nd.binary_opening(near, iterations=2))
    spots = np.bincount(labels[y - 30:y + 31, x - 30:x + 31].ravel())
    spots[0] = 0
    return nd.binary_dilation(labels == spots.argmax(), iterations=2) & near


def cut(name):
    rgb = load(HERE / "pictures/pose" / f"{name}.webp")
    green = np.median(rgb[4:60, 4:60].reshape(-1, 3), axis=0)
    alpha, colour = unmix(rgb, green)
    alpha = alpha * keep_large(alpha > 0.05, 400)
    height, width = alpha.shape
    arm = ARMS[name]
    hand = nd.binary_fill_holes(nd.binary_closing(skin_of(colour, arm["palm"]), iterations=6))
    hand = nd.binary_dilation(hand, iterations=6)  # with its outline
    shape = Image.new("L", (width, height))
    ImageDraw.Draw(shape).polygon([(x * width / 10, y * height / 10) for x, y in arm["sleeve"]], fill=255)
    over = keep_large((hand | (np.array(shape) > 0)) & (alpha > 0.02), 1500)
    fade = np.clip((np.arange(height)[:, None] / height - LOW + 0.1) / 0.06, 0, 1)
    for part, cover in (("body", alpha), ("arm", alpha * soften(over, 0.9) * fade)):
        out = np.dstack([colour, cover * 255]).round().clip(0, 255).astype("uint8")
        out[out[..., 3] == 0] = 0
        Image.fromarray(out).save(OUT / f"{name}-{part}.webp", quality=90, method=6)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or ARMS:
        cut(name)
        print(name, flush=True)
