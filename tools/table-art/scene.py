"""The scene of the game, from the pictures drawn after the reference image: cabin, storm, table, cards, chips, ink.

    python tools/table-art/scene.py [family ...]

Reads pictures/ and writes public/assets/table/. The first set (decor.webp, table.webp, die.webp) is left untouched.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "avatar-art"))
from cutout import keep_large, load, soften, unmix  # noqa: E402

PICTURES, OUT = HERE / "pictures", HERE.parents[1] / "public/assets/table"
# The far edge of the rail, read by eye every so often; the exact line is the strongest edge near it.
RAIL = np.array([(0, 408), (100, 378), (200, 352), (300, 334), (400, 325), (550, 320), (700, 318), (850, 322), (1000, 331), (1150, 345), (1250, 362), (1320, 383), (1400, 425)]) * 1664 / 1400
REACH = 30


def write(name, colour, alpha=None, width=None, quality=88):
    layers = colour if alpha is None else np.dstack([colour, alpha * 255])
    out = np.clip(layers, 0, 255).round().astype("uint8")
    if alpha is not None:
        out[out[..., 3] == 0] = 0
    im = Image.fromarray(out)
    if width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=quality, method=6)
    print(name, im.size, flush=True)


def trimmed(alpha, colour, margin=2):
    ys, xs = np.nonzero(alpha > 0.1)
    box = slice(max(0, ys.min() - margin), ys.max() + margin), slice(max(0, xs.min() - margin), xs.max() + margin)
    return colour[box], alpha[box]


def cutout(name):
    """A thing drawn alone on flat green, whatever green came out."""
    rgb = load(PICTURES / f"{name}.webp")
    edge = np.concatenate([rgb[4:40].reshape(-1, 3), rgb[-40:-4].reshape(-1, 3)])
    alpha, colour = unmix(rgb, np.median(edge, axis=0))
    solid = keep_large(alpha > 0.5, 3000)
    return alpha * nd.binary_dilation(solid, iterations=3), colour


def rail(light):
    """One height per column: the path with the strongest step from dark wall to lit wood."""
    columns = np.arange(light.shape[1])
    guide = np.interp(columns, RAIL[:, 0], RAIL[:, 1]).astype(int)
    smooth = nd.gaussian_filter(light, 1.2)
    step = np.roll(smooth, -3, 0) - np.roll(smooth, 3, 0)
    offsets = np.arange(2 * REACH + 1)
    gain = np.stack([step[np.clip(guide[x] - REACH + offsets, 0, light.shape[0] - 1), x] for x in columns], 1)
    best, back = gain[:, 0], np.zeros(gain.shape, int)
    for x in columns[1:]:
        moves = np.stack([np.where((offsets - d >= 0) & (offsets - d < len(offsets)), np.roll(best, d) - 3 * abs(d), -1e9) for d in (-1, 0, 1)])
        back[:, x] = moves.argmax(0) - 1
        best = moves.max(0) + gain[:, x]
    row, path = best.argmax(), np.zeros(len(columns), int)
    for x in columns[::-1]:
        path[x] = guide[x] - REACH + row
        row -= back[row, x]
    return path


def table():
    colour = load(PICTURES / "table.webp")
    path = rail(colour @ np.array([0.299, 0.587, 0.114], "float32"))
    alpha = np.clip(np.arange(colour.shape[0])[:, None] - path[None] + 0.5, 0, 1)
    write("rail", colour, soften(alpha, 0.6))
    print("RAIL =", [round(float(path[min(1663, i * 128)]) / 9.28, 1) for i in range(14)])


def cabin():
    """Panes cut out where the drawing made them green; the wood takes back the light of the picture it came from."""
    painted, keyed = load(PICTURES / "cabin.webp"), load(PICTURES / "cabin-keyed.webp")
    write("cabin-storm", painted, quality=84)
    green = keyed[..., 1] - np.maximum(keyed[..., 0], keyed[..., 2])
    pane = keep_large(green > 70, 120)
    pane = nd.binary_fill_holes(pane) & (nd.binary_dilation(pane, iterations=2))
    alpha = 1 - soften(nd.binary_dilation(pane, iterations=1), 0.7)
    wood = ~nd.binary_dilation(pane, iterations=6)
    out = keyed.copy()
    out[..., 1] = np.minimum(out[..., 1], np.maximum(out[..., 0], out[..., 2]) * 1.05)
    for i in range(3):
        a, b = keyed[..., i][wood], painted[..., i][wood]
        out[..., i] = (out[..., i] - a.mean()) * min(1.35, b.std() / a.std()) + b.mean()
    write("cabin-open", out, alpha, quality=86)
    write("storm", load(PICTURES / "storm.webp"), quality=86)
    lantern_alpha, lantern = cutout("lantern")
    write("lantern", *trimmed(lantern_alpha, lantern)[:1], trimmed(lantern_alpha, lantern)[1], width=300)


def repaint(colour, target):
    """The red of the chip becomes another colour; ivory and ink stay."""
    red = np.clip((colour[..., 0] - np.maximum(colour[..., 1], colour[..., 2])) / 110, 0, 1)[..., None]
    return colour * (1 - red) + np.array(target) * (colour[..., :1] / 225) * red


def props():
    for name, width in (("deck", 460), ("die-blank", 420)):
        alpha, colour = cutout(name)
        if name == "die-blank":  # its shadow is drawn by the game, which knows how high the die flies
            alpha = alpha * keep_large((colour.max(-1) > 0) & (alpha > 0.93), 3000)
        colour, alpha = trimmed(alpha, colour)
        write(name, colour, alpha, width)
    alpha, colour = cutout("chip")
    colour, alpha = trimmed(alpha, colour)
    for kind, tone in (("red", None), ("teal", (40, 132, 142)), ("brass", (200, 152, 74))):
        write(f"chip-{kind}", colour if tone is None else repaint(colour, tone), alpha, 180)
    alpha, colour = cutout("toss")
    colour, alpha = trimmed(alpha, colour)
    write("chip-toss", colour, alpha, 180)


# Corners of the top card in deck.webp, clockwise from the top left.
TOP_CARD = [(339, 102), (754, 98), (663, 549), (123, 532)]


def cards():
    alpha, colour = cutout("card")
    colour, alpha = trimmed(alpha, colour, 0)
    write("card-face", colour, alpha, 330)
    # The same back on the deck and in the hands: the top card of the painted deck, seen from above.
    size = (330, 480)
    corners = [(0, 0), (size[0], 0), size, (0, size[1])]
    rows = [row for (x, y), (u, v) in zip(corners, TOP_CARD) for row in ([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y])]
    flat = np.linalg.solve(np.array(rows, float), np.array(TOP_CARD, float).ravel())
    back = Image.open(PICTURES / "deck.webp").convert("RGB").transform(size, Image.PERSPECTIVE, flat, Image.BICUBIC)
    shape = Image.new("L", size, 0)
    ImageDraw.Draw(shape).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), 30, fill=255)
    write("card-back", np.array(back).astype("float32"), np.array(shape) / 255)


def ink():
    """Only their shape is kept: the game gives them their colour."""
    for name in ("splash", "stroke"):
        rgb = load(PICTURES / f"{name}.webp")
        cover = np.clip((255 - rgb[..., 1:].mean(-1) - 26) / 120, 0, 1)
        colour, alpha = trimmed(cover, np.zeros_like(rgb))
        write(f"ink-{name}", colour, alpha, 640)


if __name__ == "__main__":
    wanted = sys.argv[1:] or ["table", "cabin", "props", "cards", "ink"]
    for family in wanted:
        {"table": table, "cabin": cabin, "props": props, "cards": cards, "ink": ink}[family]()
