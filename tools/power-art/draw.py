"""The six signatures of the powers, cut from the ink already drawn for the table: waves of the cloth, brush strokes, cards, anchor.

    python tools/power-art/draw.py [waves cards circles moon figures]

Reads public/assets/table/ and writes public/assets/powers/. Each layer is a square, moved by src/ui/signatures.ts.
"""
import sys
from functools import cache
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ASSETS = Path(__file__).resolve().parents[2] / "public/assets"
TABLE, OUT = ASSETS / "table", ASSETS / "powers"
SIZE, WORK = 512, 1024
INK = (16, 14, 20)


def alpha_of(name):
    return np.asarray(Image.open(TABLE / f"{name}.webp").convert("RGBA"))[..., 3] / 255


def square(mask, fill=0.94):
    """The drawing alone, as large as it can be in a square."""
    ys, xs = np.nonzero(mask > 0.1)
    part = Image.fromarray((mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1] * 255).astype("uint8"))
    scale = WORK * fill / max(part.size)
    part = part.resize((round(part.width * scale), round(part.height * scale)), Image.LANCZOS)
    sheet = Image.new("L", (WORK, WORK))
    sheet.paste(part, ((WORK - part.width) // 2, (WORK - part.height) // 2))
    return np.asarray(sheet) / 255


def island(mask, x, y):
    """Only what touches this point: the waves were drawn on one sheet."""
    near, _ = nd.label(nd.binary_dilation(mask > 0.3, iterations=7))
    return mask * (near == near[y, x])


@cache
def unevenness():
    small = nd.gaussian_filter(np.random.default_rng(5).normal(size=(WORK // 8, WORK // 8)), 3.2)
    return nd.zoom(small / np.abs(small).max(), 8, order=1)


def paint(mask, tones, contour=7):
    """Flat tones from top to bottom, and a black contour that is never quite even: how the captains are drawn."""
    wobble = unevenness()
    height = np.linspace(0, 1, WORK)[:, None] + 0.22 * wobble
    steps = np.clip((height * len(tones)).astype(int), 0, len(tones) - 1)
    colour = np.array(tones, float)[steps]
    far = nd.distance_transform_edt(mask < 0.5)
    edge = np.clip(contour * (1 + 0.5 * wobble) - far, 0, 1)
    body = mask[..., None]
    out = np.dstack([colour * body + np.array(INK, float) * (1 - body), np.maximum(mask, edge) * 255])
    return out


def write(name, layer):
    OUT.mkdir(exist_ok=True)
    out = np.clip(layer, 0, 255).round().astype("uint8")
    image = Image.fromarray(out, "RGBA").resize((SIZE, SIZE), Image.LANCZOS)
    image.save(OUT / f"{name}.webp", quality=86, method=6)
    print(name, (OUT / f"{name}.webp").stat().st_size // 1024, "kB", flush=True)


def ring(stroke, radius, thick, start, sweep):
    """A brush stroke bent around a circle. Angles in turns, clockwise from the top."""
    y, x = np.mgrid[0:WORK, 0:WORK] - WORK / 2
    turn = (np.arctan2(x, -y) / (2 * np.pi) - start) % 1
    along, across = turn / sweep, (np.hypot(x, y) - radius) / thick + 0.5
    rows, cols = stroke.shape
    inside = (along <= 1) & (across >= 0) & (across <= 1)
    return nd.map_coordinates(stroke, [across * (rows - 1), np.clip(along, 0, 1) * (cols - 1)], order=1) * inside


def laid(mask, angle=0, scale=1.0, dx=0, dy=0):
    """Turned, resized and moved on its own sheet. Angle in degrees, moves in shares of it."""
    image = Image.fromarray((mask * 255).astype("uint8"))
    size = round(WORK * scale)
    image = image.resize((size, size), Image.LANCZOS).rotate(angle, Image.BICUBIC, expand=True)
    sheet = Image.new("L", (WORK, WORK))
    sheet.paste(image, (round(WORK * (0.5 + dx) - image.width / 2), round(WORK * (0.5 + dy) - image.height / 2)))
    return np.asarray(sheet) / 255


def over(below, above):
    alpha = above[..., 3:] / 255
    return np.dstack([above[..., :3] * alpha + below[..., :3] * (1 - alpha), np.maximum(below[..., 3], above[..., 3])])


def waves():
    sheet = alpha_of("waves")
    teal = [(214, 250, 243), (88, 222, 205), (28, 158, 160), (18, 92, 116)]
    write("second-wind", paint(square(island(sheet, 1500, 280)), teal))
    current = square(island(sheet, 600, 480), 0.98)
    write("current", paint(current, [(198, 226, 255), (92, 156, 232), (40, 86, 176)]))
    write("counter", paint(current, [(255, 226, 190), (240, 122, 70), (176, 48, 34)]))


def cards():
    y, x = np.mgrid[0:WORK, 0:WORK] / WORK - 0.5
    corner = np.hypot(np.maximum(np.abs(x) - 0.25, 0), np.maximum(np.abs(y) - 0.39, 0))
    body = np.clip((0.05 - corner) * WORK / 2, 0, 1)
    line = np.clip((0.008 - np.abs(corner - 0.022)) * WORK / 3, 0, 1)
    art = np.asarray(Image.open(TABLE / "card-back.webp").convert("RGB").crop((70, 90, 250, 372)).resize((420, 658), Image.LANCZOS)).astype(float)
    anchor = np.zeros((WORK, WORK))
    anchor[183:841, 302:722] = np.clip((art[..., 0] - 110) / 70, 0, 1)
    card = paint(body, [(126, 72, 190), (92, 46, 158), (62, 28, 118)], 9)
    marks = np.maximum(line, anchor * (body > 0))
    write("false-deal", over(card, np.dstack([np.full((WORK, WORK, 3), (232, 206, 255), float), marks * 255])))
    puff = square(alpha_of("ink-splash"))
    write("smoke", paint(np.maximum(puff, laid(puff, 155, 0.8)), [(190, 142, 236), (118, 66, 186), (58, 26, 104)], 0))


def circles():
    stroke, brush = alpha_of("ink-stroke"), alpha_of("brush-red")
    gold = [(255, 240, 190), (250, 198, 92), (214, 144, 40), (150, 88, 22)]
    half = np.maximum(ring(brush, 430, 120, 0.005, 0.49), ring(brush, 318, 40, 0.005, 0.49))
    write("veteran", paint(half, gold))
    art = np.asarray(Image.open(TABLE / "card-back.webp").convert("RGB").crop((70, 90, 250, 372)).resize((420, 658), Image.LANCZOS)).astype(float)
    anchor = np.zeros((WORK, WORK))
    anchor[183:841, 302:722] = np.clip((art[..., 0] - 110) / 70, 0, 1)
    write("seal", paint(square(anchor, 0.9), gold, 14))
    dark = [(104, 88, 128), (58, 46, 78), (26, 20, 36)]
    enso = ring(stroke, 380, 170, 0.07, 0.86)
    lit = paint(enso, dark, 0)
    halo = np.clip(1 - nd.distance_transform_edt(enso < 0.5) / 26, 0, 1)
    light = np.dstack([np.full((WORK, WORK, 3), (255, 240, 214), float), halo * 255])
    write("last-word", over(light, lit))
    stroke_up = np.asarray(Image.fromarray((stroke * 255).astype("uint8")).resize((1000, 300), Image.LANCZOS).rotate(90, expand=True)) / 255
    rise = np.zeros((WORK, WORK))
    rise[12:1012, 362:662] = stroke_up
    write("rise", np.dstack([np.full((WORK, WORK, 3), 255.0), rise * 255]))
    latch = ring(stroke, 380, 165, 0.925, 0.15)
    halo = np.clip(1 - nd.distance_transform_edt(latch < 0.5) / 26, 0, 1)
    write("latch", over(np.dstack([np.full((WORK, WORK, 3), (255, 240, 214), float), halo * 255]), paint(latch, dark, 0)))


def moon():
    y, x = np.mgrid[0:WORK, 0:WORK] - WORK / 2
    rng = np.random.default_rng(9)
    rough = nd.gaussian_filter(rng.normal(size=(WORK, WORK)), 5)
    rough = rough / np.abs(rough).max() * 14
    disc = np.clip(440 - np.hypot(x, y) + rough, 0, 1) * (1 - np.clip(372 - np.hypot(x - 150, y + 60) + rough, 0, 1))
    write("lookout", paint(disc, [(240, 250, 255), (176, 214, 255), (92, 140, 224), (48, 78, 160)]))
    streak = np.zeros((WORK, WORK))
    part = np.asarray(Image.fromarray((alpha_of("ink-stroke") * 255).astype("uint8")).resize((1000, 96), Image.LANCZOS)) / 255
    streak[464:560, 12:1012] = part
    fade = np.clip(1.25 * np.cos(np.linspace(-np.pi / 2, np.pi / 2, WORK)), 0, 1)[None, :]
    write("glint", np.dstack([np.full((WORK, WORK, 3), (206, 232, 255), float), streak * fade * 255]))


def figures():
    """-1 and +1, in three strokes of the same brush."""
    stroke = np.asarray(Image.fromarray((alpha_of("ink-stroke") * 255).astype("uint8")).resize((420, 110), Image.LANCZOS)) / 255
    flat = np.zeros((WORK, WORK))
    flat[457:567, 302:722] = stroke
    one = np.maximum(laid(flat, 90, 1.7, 0.24, 0), laid(flat, 38, 0.62, 0.155, -0.25))
    minus = np.maximum(laid(flat, 0, 0.95, -0.22, 0.03), one)
    plus = np.maximum(minus, laid(flat, 90, 0.95, -0.22, 0.03))
    write("minus-one", paint(minus, [(255, 206, 190), (226, 74, 52), (150, 30, 26)], 16))
    write("plus-one", paint(plus, [(255, 246, 204), (252, 208, 104), (222, 150, 42)], 16))


if __name__ == "__main__":
    families = {f.__name__: f for f in (waves, cards, circles, moon, figures)}
    for family in sys.argv[1:] or families:
        families[family]()
