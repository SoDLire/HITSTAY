"""Carries the painted table on towards the viewer, down to the bottom of the screen.

    python tools/table-art/board.py

Reads public/assets/table/table.webp (left untouched) and writes board.webp: the far half as painted, then its own
wood and cloth unrolled towards us, the rim given a lit edge and a shadow on the cloth.
Also writes cloth.webp, where the cloth is (fainter far away), and felt.webp, its grain: a seamless tile laid at its
real size, because a grain baked in the board would blur each time the board is stretched.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ART = Path(__file__).resolve().parents[2] / "public/assets/table"
HEIGHT = 1180
MARGIN = 60  # painted then cut off: the bottom of the picture is not an edge of the cloth
SEAM = 392  # widest row: below it the picture starts to close, and its corners keep some green
TURN = 196  # rows above hold the brass corners, which must not be repeated


TILE = 360


def felt():
    """Short wool fibres in every direction, light and dark, over a fine dust. Drawn in frequencies, so it repeats without a seam."""
    rng = np.random.default_rng(12)
    fy, fx = np.meshgrid(np.fft.fftfreq(TILE), np.fft.fftfreq(TILE), indexing="ij")
    grain = np.zeros((TILE, TILE))
    for angle in np.linspace(0, np.pi, 14, endpoint=False):
        along, across = fx * np.cos(angle) + fy * np.sin(angle), fy * np.cos(angle) - fx * np.sin(angle)
        fibre = np.exp(-2 * np.pi**2 * ((along * 5.5) ** 2 + (across * 0.62) ** 2))
        seeds = (rng.random((TILE, TILE)) < 0.0035) * rng.choice([-1.0, 1.0], (TILE, TILE))
        grain += np.fft.ifft2(np.fft.fft2(seeds) * fibre).real
    dust = np.fft.ifft2(np.fft.fft2(rng.normal(size=(TILE, TILE))) * np.exp(-2 * np.pi**2 * (fx**2 + fy**2) * 0.55**2)).real
    grain = grain / grain.std() + 0.7 * dust / dust.std()
    strength = np.clip(np.abs(grain) / 2.6, 0, 1)
    tile = np.zeros((TILE, TILE, 4))
    tile[..., :3] = np.where(grain[..., None] > 0, [186, 208, 240], [4, 9, 18])
    tile[..., 3] = strength * np.where(grain > 0, 50, 110)
    out = ART / "felt.webp"
    Image.fromarray(tile.astype(np.uint8), "RGBA").save(out, quality=30, alpha_quality=60, method=6)
    print("felt", out.stat().st_size // 1024, "KB")


def edges(rgba, y):
    """Outer edge of the wood, inner edge of the wood, on the left then on the right."""
    row = rgba[y]
    wood = np.nonzero(row[:, 3] > 128)[0]
    cloth = np.nonzero((row[:, 2] > row[:, 0] + 15) & (row[:, 3] > 200))[0]
    return wood[0], cloth[0], cloth[-1], wood[-1]


def main():
    source = np.asarray(Image.open(ART / "table.webp").convert("RGBA")).astype(float)
    width = source.shape[1]
    height = HEIGHT + MARGIN
    board = np.zeros((height, width, 4))
    board[: SEAM + 1] = source[: SEAM + 1]
    goal = np.array(edges(source, SEAM), float)
    span = SEAM - TURN
    for y in range(SEAM + 1, height):
        # Back and forth over the same rows, so that no seam shows.
        away = (y - SEAM) % (2 * span)
        row = SEAM - (away if away <= span else 2 * span - away)
        x = np.interp(np.arange(width), [0, *goal, width - 1], [0, *edges(source, row), width - 1])
        for channel in range(4):
            board[y, :, channel] = np.interp(x, np.arange(width), source[row, :, channel])
        outside = (np.arange(width) < goal[0]) | (np.arange(width) > goal[3])
        board[y, outside, 3] = 0

    red, blue, alpha = board[..., 0], board[..., 2], board[..., 3]
    solid = alpha > 128
    # The cloth: what the wood encloses, waves included.
    cloth = nd.binary_opening(nd.binary_closing((blue > red + 8) & solid, iterations=6), iterations=6)
    labels, _ = nd.label(cloth)
    cloth = labels == labels[700, width // 2]
    cloth = nd.binary_fill_holes(cloth)
    wood = solid & ~cloth

    near = np.clip(0.4 + 0.6 * (np.arange(height) - 200) / 420, 0.4, 1)[:, None]
    mask = np.zeros((height, width, 4), np.uint8)
    mask[..., 3] = nd.gaussian_filter(cloth * near * 255, 1.5)
    Image.fromarray(mask[:HEIGHT], "RGBA").resize((width // 2, HEIGHT // 2)).save(ART / "cloth.webp", quality=40, alpha_quality=80, method=6)
    felt()

    # Waves fade towards us: this part carries the hand and the buttons.
    rows = np.arange(height)
    fade = np.clip((rows - 330) / 170, 0, 1)[:, None, None]
    calm = nd.gaussian_filter(board[..., :3], (70, 40, 0))
    board[..., :3] = np.where(cloth[..., None], board[..., :3] * (1 - fade) + calm * fade, board[..., :3])

    # Thickness: light catches the outer edge, the wood throws its shadow on the cloth.
    depth = nd.distance_transform_edt(wood)
    outer = nd.distance_transform_edt(solid)
    lit = np.exp(-(((outer - 9) / 3.2) ** 2)) * wood
    board[..., :3] += lit[..., None] * np.array([70, 48, 26])
    inner = nd.distance_transform_edt(cloth)
    lip = wood & (nd.distance_transform_edt(~cloth) < 9) & (depth > 0)
    board[..., :3] = np.where(lip[..., None], board[..., :3] * 0.62, board[..., :3])
    drop = nd.shift(inner, (10, 0), order=0, mode="nearest")
    shade = 1 - 0.55 * np.exp(-np.minimum(inner, drop) / 17)
    board[..., :3] = np.where(cloth[..., None], board[..., :3] * shade[..., None], board[..., :3])

    board[..., 1] = np.minimum(board[..., 1], np.maximum(board[..., 0], board[..., 2]) + 6)
    out = Image.fromarray(np.clip(board[:HEIGHT], 0, 255).astype(np.uint8), "RGBA")
    out.save(ART / "board.webp", quality=88, alpha_quality=95, method=6)
    left = np.array(out)
    green = (left[..., 1].astype(int) > left[..., 0].astype(int) + 50) & (left[..., 1].astype(int) > left[..., 2].astype(int) + 50) & (left[..., 3] > 30)
    assert not green.any(), f"{green.sum()} green pixels left"
    print(out.size, (ART / "board.webp").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
