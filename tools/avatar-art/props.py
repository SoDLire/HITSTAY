"""Prepares the room, table, card back and die for the web.

usage: python props.py <pictures folder> <output folder>
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from cutout import load, soften, unmix

# Outer edge of the rim's top surface in table2: the side face below it cannot be seen from the dealer's place.
CENTRE, RADIUS = (763, 650), (729, 362)
TABLE = (32, 284, 1494, 762)


def cut(picture):
    green = np.median(picture[:20].reshape(-1, 3), axis=0)
    return unmix(picture, green)


def write(path, colour, alpha, box, width):
    pixels = np.dstack([colour, alpha * 255]).clip(0, 255).round().astype("uint8")
    image = Image.fromarray(pixels, "RGBA").crop(box)
    image.resize((width, round(width * image.height / image.width)), Image.LANCZOS).save(path, "WEBP", quality=88, method=6)


def table(picture, path):
    colour, (cx, cy), (rx, ry) = picture.copy(), CENTRE, RADIUS
    rows, cols = np.mgrid[:picture.shape[0], :picture.shape[1]]
    inside = ((cols - cx) / rx) ** 2 + (np.minimum(rows - cy, 0) / ry) ** 2 <= 1
    image = Image.fromarray(colour.astype("uint8"))
    ImageDraw.Draw(image).arc((cx - rx, cy - ry, cx + rx, cy + ry), 180, 360, fill=(16, 13, 12), width=5)
    write(path, np.array(image), soften(inside), TABLE, 1462)


def die(picture, path):
    alpha, colour = cut(picture)
    ys, xs = np.nonzero(alpha > 0.5)
    side = max(np.ptp(xs), np.ptp(ys)) // 2 + 6
    x, y = (xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2
    write(path, colour, alpha, (x - side, y - side, x + side, y + side), 320)


if __name__ == "__main__":
    pictures, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    table(load(pictures / "table2.webp"), out / "table.webp")
    Image.open(pictures / "decor.webp").save(out / "decor.webp", quality=86, method=6)
    back = Image.open(pictures / "cardback.webp")
    back.resize((220, 320), Image.LANCZOS).save(out / "cardback.webp", quality=90, method=6)
    die(load(pictures / "die.webp"), out / "die.webp")
