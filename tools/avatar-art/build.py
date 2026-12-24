"""Cuts the illustrated edits into the superposable layers of public/assets/avatar/v1.

usage: python build.py <pictures folder> <output folder> [layer name filter]
The pictures are 1024x1024 edits of the same bust on flat green (see README.md).
"""
import sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from cutout import difference, is_skin, keep_large, load, luminance, save, saturation, soften, unmix

SKINS = {"ivory": (236, 200, 168), "warm": None, "bronze": (156, 105, 70), "ebony": (98, 64, 46)}
HAIRS = {"ink": None, "umber": (104, 62, 40), "ash": (150, 151, 154), "gold": (205, 158, 72), "vermilion": (158, 52, 42)}
CLOTHS = {"indigo": (44, 66, 108), "vermilion": (140, 40, 40), "carbon": (56, 59, 66), "ivory": (214, 203, 174), "teal": (36, 101, 106)}
NATIVE = {"noragi": "indigo", "captain": "vermilion", "shirt": "ivory"}
JAW = {"male": 455, "female": 470}
NECK = {"male": 372, "female": 380}
COLLAR = {"male": (430, 440), "female": (446, 512)}
BROW = {"male": 295, "female": 290}
SIDE = 535  # behind the face: temple, ear and nape
# (layer, picture, box holding it: left, top, right, bottom)
PARTS = {
    "male": [("cheek", "marksA", (470, 300, 541, 460)), ("brow", "marksB", (430, 215, 500, 306)), ("implant", "marksA", (541, 270, 660, 390)),
             ("eyepatch", "marksB", (380, 282, 612, 420)), ("headwear-tricorne", "hat", (0, 0, 1024, 400)), ("headwear-bandana", "bandana", (0, 0, 1024, 480))],
    "female": [("cheek", "marksA", (490, 300, 556, 470)), ("brow", "marksB", (440, 215, 510, 300)), ("implant", "marksA", (556, 290, 680, 410)),
               ("eyepatch", "eyepatch", (380, 262, 640, 410)), ("headwear-tricorne", "hat", (0, 0, 1024, 400)), ("headwear-bandana", "bandana", (0, 0, 1024, 480))],
}
OPEN_COLLAR = {"noragi": 640, "captain": 720, "shirt": 720}  # last row of bare chest
# Drawn in the same picture as the part, but belonging to something else.
SCAR_ABOVE_PATCH = {"male": (440, 270, 482, 308), "female": (0, 0, 0, 0)}
COAT_TIP = (405, 482, 484, 516)
MOUTH = (412, 385, 522, 480)
TROUSERS = (370, 940, 700, 1024)
CUT = 100  # below the jaw, every outfit brings its own neck and chest


def typical(rgb, mask):
    return np.median(rgb[mask], axis=0)


def tint(rgb, base, target, weight):
    """Moves flat areas from one colour to another; ink stays ink because it is scaled, not replaced."""
    scaled = np.clip(rgb * (np.array(target) / base), 0, 255)
    return rgb + (scaled - rgb) * weight[..., None]


def recloth(rgb, base, target, weight):
    """Same folds in another cloth: only the light of the original is kept, so that no hue shows through."""
    gain = luminance(np.array(target, float)) / luminance(base)
    source = nd.median_filter(rgb, (3, 3, 1)) if gain > 2 else rgb  # paper grain would be amplified
    light = np.minimum(luminance(source) / luminance(base), 1.16)
    return rgb + (np.clip(light[..., None] * np.array(target), 0, 255) - rgb) * weight[..., None]


class Bust:
    def __init__(self, base, pictures, out, only):
        self.base, self.pictures, self.out, self.only = base, pictures, out / base, only
        self.body = load(pictures / f"{base}_body.webp")
        self.alpha, self.colour = unmix(self.body)
        self.rows = np.arange(1024)[:, None] * np.ones((1, 1024))
        self.cols = self.rows.T
        self.tone = typical(self.colour, is_skin(self.colour) & (self.alpha > 0.9) & (self.rows > BROW[base]) & (self.rows < JAW[base]))

    def write(self, name, colour, alpha):
        if self.only in name:
            save(self.out / f"{name}.webp", colour, alpha)

    def picture(self, name):
        path = self.pictures / f"{self.base}_{name}.webp"
        return load(path) if path.exists() else None

    def skins(self, name, colour, alpha, weight):
        for skin, target in SKINS.items():
            self.write(f"{name}-{skin}", colour if target is None else tint(colour, self.tone, target, weight), alpha)

    def build_body(self):
        eyes = (saturation(self.colour) < 0.2) & (luminance(self.colour) > 150) & (self.rows > BROW[self.base]) & (self.rows < NECK[self.base] + 30)
        weight = 1 - soften(eyes, 1)
        self.skins("body", self.bare_scalp(eyes), self.alpha * (self.rows < NECK[self.base] + CUT), weight)

    def bare_scalp(self, eyes):
        """Paints the shaved shadow and the hairline marks as plain skin, inside the ink outline."""
        inner = nd.binary_erosion(self.alpha > 0.5, iterations=9)
        grey = (saturation(self.colour) < 0.27) & (luminance(self.colour) > 130) & (self.rows < NECK[self.base] + 20)
        inked = luminance(self.colour) < 125
        strokes = inked & ~keep_large(inked, 160) & (self.rows < NECK[self.base] - 20) & (self.rows > 120)
        top = nd.binary_dilation(strokes, iterations=2) | (self.rows < BROW[self.base] - 25) | (nd.binary_dilation(keep_large(grey & ~eyes, 400), iterations=3) & (self.rows < NECK[self.base]))
        weight = soften(inner & top & ~nd.binary_dilation(eyes, iterations=8), 1)[..., None]
        return self.colour * (1 - weight) + self.tone * weight

    def below_collar(self):
        return self.rows >= np.where(self.cols > 480, *COLLAR[self.base])

    def build_hair(self, name, picture):
        alpha, colour = unmix(picture)
        changed = difference(picture, self.body, 45)
        hairy = (luminance(colour) < 95) | (saturation(colour) < 0.3)
        shirt = (luminance(colour) > 130) & (self.rows > NECK[self.base] + CUT)
        mask = keep_large(changed & hairy & (alpha > 0.1) & ~shirt, 60)
        # The edit and the bald head are both black along the skull outline: the gap is closed there.
        dark = (luminance(colour) < 95) & (alpha > 0.05)
        above = self.rows < BROW[self.base] - 5
        side = self.cols > SIDE
        mask = nd.binary_closing(mask, iterations=2) | (nd.binary_closing(mask, iterations=7) & dark & (above | side | ~nd.binary_erosion(self.alpha > 0.5, iterations=12)))
        mask &= (alpha > 0.05) & ~(is_skin(colour) & (luminance(colour) > 110))
        if (self.base, name) == ("male", "locs"):  # this edit came with a beard
            mask &= ~(self.box(MOUTH) & nd.binary_erosion(self.alpha > 0.5, iterations=2))
        holes = nd.binary_fill_holes(mask) & ~mask
        holes &= ~keep_large(holes, 260 if name == "signature" else 900) & (alpha > 0.05)
        colour[nd.binary_dilation(holes, iterations=2)] = typical(colour, mask)
        mask |= holes
        if name == "signature":  # cut from the dressed master: stop at its collar
            mask &= ~self.below_collar()
            if self.base == "female":
                mask &= ~self.box(COAT_TIP)
            mask = keep_large(mask & ~(saturation(colour) > 0.55) | (mask & (luminance(colour) < 40)), 60)
        cover = np.minimum(alpha, soften(nd.binary_dilation(mask, iterations=1)))
        colour = without_skin(colour, cover)
        inside = nd.binary_dilation(self.alpha > 0.5, iterations=2)
        behind = ~inside & (self.rows > NECK[self.base])
        for tone, target in HAIRS.items():
            dyed = colour if target is None else dye(colour, cover, target)
            self.write(f"hair-{name}-back-{tone}", dyed, cover * behind)
            self.write(f"hair-{name}-front-{tone}", dyed, cover * ~behind)

    def build_beard(self, name, picture):
        alpha, colour = unmix(picture)
        mask = keep_large(difference(picture, self.body, 40) & (luminance(colour) < 100) & (self.rows > BROW[self.base] + 40), 40)
        mask |= nd.binary_closing(mask, iterations=5) & (luminance(colour) < 100)  # the jaw line, black in both pictures
        cover = np.minimum(alpha, soften(nd.binary_dilation(mask)))
        colour = without_skin(colour, cover)
        for tone, target in HAIRS.items():
            self.write(f"beard-{name}-{tone}", colour if target is None else dye(colour, cover, target), cover)

    def touching_neck_or_hands(self, skin, open_down_to):
        labels, _ = nd.label(skin)
        neck = NECK[self.base]
        wanted = np.unique(np.concatenate([labels[neck + 40:neck + 230, 440:600].ravel(), labels[1000:, :370].ravel(), labels[1000:, 590:].ravel()]))
        return np.isin(labels, wanted[wanted > 0]) & ((self.rows < open_down_to) | (self.rows > 880))

    def build_outfit(self, name, picture, cloth_of, start):
        alpha, colour = unmix(picture)
        skin = nd.binary_opening(is_skin(colour), iterations=2) & (self.rows > NECK[self.base] - 25)
        if name != "shirt":
            skin &= ~cloth_of(colour)
        skin = self.touching_neck_or_hands(skin, OPEN_COLLAR[name])
        changed = keep_large(difference(picture, self.body, 30) & (alpha > 0.1) & start, 400)
        area = nd.binary_fill_holes(nd.binary_closing(changed, iterations=6) | changed) & (alpha > 0.04) & start
        area |= (alpha > 0.04) & (self.rows > NECK[self.base] + CUT + 40)  # white cloth over the white undershirt
        fabric = area & ~nd.binary_dilation(skin, iterations=1)
        fabric = keep_large(fabric, 500)
        chest = nd.binary_dilation(~fabric & (self.rows > NECK[self.base] + CUT - 8), iterations=3)
        chest &= (self.rows > NECK[self.base] + CUT - 8) & (((self.cols > 420) & (self.cols < 660)) | (self.rows > 880))
        gain = self.tone / typical(colour, skin) if skin.any() else 1
        self.skins(f"chest-{name}", np.clip(colour * gain, 0, 255), np.minimum(alpha, soften(chest)), np.ones(alpha.shape))
        cloth = cloth_of(colour) & fabric
        if name == "shirt":
            cloth &= ~self.box(TROUSERS)
        weight = soften((nd.binary_closing(cloth, iterations=2) | cloth) & fabric, 0.8)
        base = typical(colour, cloth)
        for tone, target in CLOTHS.items():
            self.write(f"outfit-{name}-{tone}", colour if tone == NATIVE[name] else recloth(colour, base, target, weight), np.minimum(alpha, soften(fabric, 0.6)))


    def box(self, box):
        left, top, right, bottom = box
        return (self.cols >= left) & (self.cols < right) & (self.rows >= top) & (self.rows < bottom)

    def build_scar(self, name, picture, box):
        """Only the strokes are kept, as ink, so that the scar suits every skin."""
        _, colour = unmix(picture)
        before = nd.minimum_filter(luminance(self.colour), 3)
        depth = np.clip((before - luminance(colour) - 14) / 90, 0, 1)
        strokes = keep_large((depth > 0.12) & self.box(box), 12)
        self.write(f"mark-{name}", np.ones_like(colour) * (58, 20, 18), depth * soften(nd.binary_dilation(strokes), 0.5))

    def build_part(self, name, picture, box, with_mask=False):
        alpha, colour = unmix(picture)
        mask = keep_large(difference(picture, self.body, 34) & (alpha > 0.03) & self.box(box), 150)
        mask = nd.binary_fill_holes(nd.binary_closing(mask, iterations=4)) & (alpha > 0.03) & self.box(box)
        if name == "eyepatch":  # black over a black eye is no difference: the patch is closed over it
            ink = (luminance(colour) < 90) & (alpha > 0.03) & self.box(box)
            mask |= nd.binary_closing(mask, iterations=16) & ink
            mask |= nd.binary_dilation(mask, iterations=7) & ink
            mask = keep_large(mask & nd.binary_dilation(ink) & ~self.box(SCAR_ABOVE_PATCH[self.base]), 300)
            colour = np.where(ink[..., None], colour, np.array([20, 18, 18]))  # no skin left around it
        self.write(name, colour, np.minimum(alpha, soften(mask)))
        if with_mask:
            self.write(f"mask-{name.split('-')[1]}", np.zeros_like(colour), soften(~self.above(mask), 1.5))

    def above(self, hat):
        """Everything higher than the hat, where hair would stick out."""
        columns = np.flatnonzero(hat.any(0))
        every = np.arange(1024)
        beyond = np.maximum(columns[0] - every, 0) + np.maximum(every - columns[-1], 0)
        top = np.interp(every, columns, hat.argmax(0)[columns]) + beyond * 1.1  # hair falls from under the hat, it is not cut flat
        return self.rows < top + 3


def without_skin(colour, cover):
    """The rim of a cut-out strand still holds the skin it was drawn on: it becomes ink."""
    rim = (luminance(colour) > 80) & (saturation(colour) > 0.12) & (colour[..., 0] > colour[..., 2]) & (cover > 0)
    return np.where(rim[..., None], typical(colour, (cover > 0.9) & (luminance(colour) < 70)), colour)


def dye(colour, cover, target):
    """Black hair has no visible outline: one is kept on its border before the fill is coloured."""
    light = nd.median_filter(luminance(colour), 3)[..., None] / 255
    usual = max(np.median(light[cover > 0.5]), 0.02)
    target = np.array(target, float)
    fill = target * (0.62 + 0.38 * np.clip(light / usual, 0, 1.2)) + (255 - target) * np.clip(light - 0.35, 0, 1) * 0.7
    edge = soften(nd.binary_erosion(cover > 0.5, iterations=2), 0.8)[..., None]
    return np.array([20, 18, 24]) * (1 - edge) + fill * edge


def blue(c): return (c[..., 2] > c[..., 0] + 3) & (luminance(c) > 14)
def red(c): return (c[..., 0] > c[..., 1] * 1.7) & (c[..., 0] > 38)
def pale(c): return (luminance(c) > 135) & (saturation(c) < 0.24)


def build(base):
    pictures, out = Path(sys.argv[1]), Path(sys.argv[2])
    only = sys.argv[3] if len(sys.argv) > 3 else ""
    bust = Bust(base, pictures, out, only)
    bust.build_body()
    steps = [("signature", "master", bust.build_hair), ("second", "hair2", bust.build_hair), ("locs", "hair3", bust.build_hair),
             ("goatee", "beard1", bust.build_beard), ("full", "beard2", bust.build_beard)]
    for name, file, box in PARTS[base]:
        picture = bust.picture(file)
        if picture is not None and name in ("cheek", "brow"):
            bust.build_scar(name, picture, box)
        elif picture is not None:
            bust.build_part(name, picture, box, with_mask=name.startswith("headwear"))
    for name, file, step in steps:
        picture = bust.picture(file)
        if picture is not None:
            step(name, picture)
    own, other = ("noragi", "captain") if base == "male" else ("captain", "noragi")
    cloths = {"noragi": blue, "captain": red, "shirt": pale}
    for name, file in ((own, "master"), (other, "outfit2"), ("shirt", "outfit3")):
        picture = bust.picture(file)
        if picture is not None:
            start = bust.below_collar() if file == "master" else bust.rows > NECK[base] - 25
            bust.build_outfit(name, picture, cloths[name], start)


if __name__ == "__main__":
    for name in ("male", "female"):
        build(name)
