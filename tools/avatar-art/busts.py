"""Cuts the illustrated edits into the superposable layers of public/assets/avatar/v2.

usage: python busts.py <pictures/v2> <avatar/v2> <male|female> [captain noragi shirt face beard hair hat v1]

Two ideas keep the joints clean. Every drawing is first laid over the same reference head (register.py).
Then a face is always a whole head, cut along the ink of its own jaw: skull, ear, cheek and features keep the
perspective they were drawn in. The dressed bodies have no head, and a cloth colour only repaints the cloth.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from cutout import difference, is_skin, keep_large, load, luminance, save, saturation, soften, unmix
from register import fit, warp

HERE = Path(__file__).parent
V1, OLD = HERE / "../../public/assets/avatar/v1", HERE / "pictures"  # scars, eyepatch and implant still come from there
ART, OUT, ONLY = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[4:]
SKINS = {"ivory": (236, 200, 168), "warm": (212, 165, 128), "bronze": (156, 105, 70), "ebony": (98, 64, 46)}
HAIRS = {"ink": None, "umber": (104, 62, 40), "ash": (150, 151, 154), "gold": (205, 158, 72), "vermilion": (158, 52, 42)}
CLOTHS = {"indigo": (44, 66, 108), "vermilion": (140, 40, 40), "carbon": (56, 59, 66), "ivory": (214, 203, 174), "teal": (36, 101, 106)}
# Landmarks of the reference drawing (the captain coat): head box, brow line, jaw line, front of the ear.
MARKS = {"male": dict(head=(350, 50, 625, 395), face=(375, 185, 590, 395), brow=205, jaw=385, ear=545, lobe=290, chest=(400, 380, 640, 790)),
         "female": dict(head=(375, 60, 635, 365), face=(390, 170, 610, 365), brow=190, jaw=357, ear=560, lobe=278, chest=(390, 340, 620, 660))}
# Read on each drawn head. `traces`: lines to erase, left by the shaved hair or crossing the wrinkles. `level`: slope to take off the line of the eyes, and where it stops.
FACES = {
    "male": {
        "one-young": dict(traces=[[(372, 142), (420, 141), (497, 124), (516, 136), (517, 180), (545, 205), (549, 250)]]),
        "two-young": dict(traces=[[(520, 130), (508, 180)], [(522, 176), (540, 196), (552, 225)]]),
        "three-young": dict(level=(.2, 520)),
        "four-young": dict(traces=[[(368, 139), (420, 139), (500, 126), (525, 135), (530, 180), (550, 200), (557, 222)], [(518, 138), (508, 190)], [(384, 145), (378, 185)]]),
        "one-aged": dict(traces=[[(372, 140), (420, 141), (497, 124), (516, 136), (508, 180), (517, 196)], [(512, 178), (540, 200), (548, 228)], [(515, 150), (530, 155)]]),
        "two-aged": dict(traces=[[(520, 130), (508, 185), (518, 196)], [(532, 128), (527, 182), (550, 220)], [(474, 138), (470, 185)], [(392, 158), (396, 190), (408, 200)]]),
        "three-aged": dict(traces=[[(521, 130), (510, 172), (520, 196)], [(534, 178), (552, 204)], [(480, 155), (472, 190), (480, 188)], [(386, 145), (390, 180), (400, 204)]]),
        "four-aged": dict(traces=[[(368, 137), (420, 137), (500, 124), (525, 135), (530, 178), (545, 195), (555, 218)], [(518, 138), (508, 180), (518, 196)], [(384, 140), (378, 180)]]),
    },
    "female": {
        "one-young": dict(level=(.1, 530), traces=[[(398, 141), (460, 118), (500, 115), (522, 125), (527, 165), (550, 185), (561, 222)]]),
        "two-young": dict(traces=[[(474, 122), (510, 126), (524, 165), (552, 190), (566, 222)]]),
        "three-young": dict(traces=[[(428, 133), (480, 118)], [(530, 136), (532, 168), (555, 190), (566, 222)]]),
        "four-young": dict(traces=[[(400, 142), (440, 130), (495, 120), (530, 132), (535, 165), (560, 190), (568, 220)]]),
        "one-aged": dict(traces=[[(530, 132), (518, 175)], [(561, 198), (561, 215)]]),
        "two-aged": dict(traces=[[(474, 121), (518, 132)], [(532, 132), (524, 172)]]),
        "three-aged": dict(traces=[[(428, 133), (478, 119)], [(532, 134), (524, 170)], [(564, 198), (563, 220)]]),
        "four-aged": dict(traces=[[(400, 142), (440, 130), (495, 120), (530, 132), (535, 165), (560, 190), (568, 220)]]),
    },
}
BODY = {"male": "mbody_201", "female": "fbody_201"}
rows = np.arange(1024)[:, None] * np.ones((1, 1024)); cols = rows.T

def typical(rgb, mask): return np.median(rgb[mask], axis=0)
def inside(alpha, by): return nd.binary_erosion(nd.binary_fill_holes(alpha > .5), iterations=by)
def blue(c): return (c[..., 2] > c[..., 0] + 3) & (luminance(c) > 14)
def red(c): return (c[..., 0] > c[..., 1] * 1.7) & (c[..., 0] > 38)
def pale(c): return (luminance(c) > 135) & (saturation(c) < .24)

def recloth(rgb, base, target):
    gain = luminance(np.array(target, float)) / luminance(base)
    source = nd.median_filter(rgb, (3, 3, 1)) if gain > 2 else rgb
    return np.clip(np.minimum(luminance(source) / luminance(base), 1.16)[..., None] * np.array(target), 0, 255)

def dye(colour, cover, target):
    light = nd.median_filter(luminance(colour), 3)[..., None] / 255
    usual = max(np.median(light[cover > .5]), .02); target = np.array(target, float)
    # far from any highlight the drawing is solid ink: the depth of the hair, not a flat patch of dye
    depth = nd.gaussian_filter((light[..., 0] > usual * 1.25).astype(float), 9) / np.maximum(nd.gaussian_filter((cover > .5).astype(float), 9), .1)
    deep = keep_large(nd.binary_opening((depth <= .07) & (cover > .5) & (rows > 200), iterations=5), 3500)  # small patches read as stains
    fill = target * (.55 + .45 * soften(~deep, .8))[..., None] * (.62 + .38 * np.clip(light / usual, 0, 1.2)) + (255 - target) * np.clip(light - .35, 0, 1) * .7
    edge = soften(nd.binary_erosion(cover > .5, iterations=2), .8)[..., None]
    return np.array([20, 18, 24]) * (1 - edge) + fill * edge

def dye_beard(cover, target, depth):
    """A beard is drawn in solid ink. In colour it gets one flat shadow, below and away from the light, whose edge repeats its own ragged fringe."""
    solid = cover > .5; inside = soften(nd.binary_erosion(solid, iterations=2), .8)[..., None]
    lit = nd.shift(nd.binary_fill_holes(solid).astype(float), (-depth, -depth // 2), order=0) > .5
    fill = np.array(target, float) * (.62 + .38 * soften(lit, .7))[..., None]
    return np.array([20, 18, 24]) * (1 - inside) + fill * inside

class Bust:
    def __init__(self, base):
        self.base, self.m = base, MARKS[base]; self.k = base[0]
        self.ref = load(ART / f"{self.k}_captain.webp"); self.cache = {}
        self.body = self.picture(BODY[base], True)
    def picture(self, name, must=False):
        path = ART / f"{name}.webp"
        if not path.exists():
            if must: raise SystemExit(name)
            return None
        rgb = load(path)
        if name.endswith("captain"): return rgb
        if name == BODY[self.base]:
            s, dx, dy, score = self.pose = fit(rgb, self.ref, self.m["head"], [.95, 1, 1.05, 1.12, 1.18, 1.24])
        elif name.endswith(("tricorne", "bandana")):  # framed freely by the drawing model
            l, t, r, b = self.m["face"]; close = name.endswith("tricorne")  # the brim hides the brows
            s, dx, dy, score = fit(rgb, self.body, (l, t + 40, r, b) if close else (l, t, r, b), list(np.arange(.46, .7, .03)))
        elif name == "f_signature":  # drawn as a close-up
            s, dx, dy, score = fit(rgb, self.body, self.m["face"], list(np.arange(.46, .8, .03)))
        else:  # drawn from the body: hair and hats hide the skull, so the face alone is matched, near where the body was
            target = self.ref if name.endswith(("shirt", "noragi")) else self.body
            bald = any(w in name for w in ("north", "south", "east", "levant"))
            s, dx, dy, score = fit(rgb, target, self.m["head" if bald else "face"], [self.pose[0] * k for k in (.92, .96, 1, 1.04)], self.pose[1:3])
        print(name, round(s, 3), dx, dy, round(score, 2), flush=True)
        if name.endswith(("second", "locs", "signature", "signature2")): return self.lowered(rgb, s, dx, dy)
        return warp(rgb, s, dx, dy)
    def lowered(self, rgb, s, dx, dy, room=80, fixed=110):
        """A bun that would leave the picture is pressed down, above the hairline only."""
        tall = warp(rgb, s, dx, dy + room); top = np.flatnonzero((unmix(tall)[0] > .3).any(1))[0]
        if top >= room + 4: return warp(rgb, s, dx, dy)
        y = np.arange(1024, dtype=float); source = np.where(y < fixed, fixed + room - (fixed - y) * (fixed + room - top + 2) / (fixed - 4), y + room)
        out = tall[np.clip(np.round(source), 0, 1023).astype(int)]; out[1024 - room:] = warp(rgb, s, dx, dy)[1024 - room:]
        return out
    def write(self, name, colour, alpha): save(OUT / self.base / f"{name}.webp", colour, alpha)

    def outfit(self, name, picture, cloth_of, native):
        m = self.m; alpha, colour = unmix(picture)
        if name == "shirt":  # one ivory for both busts, whatever white was drawn
            linen = pale(colour) & (alpha > .3) & (rows > m["jaw"] - 40)
            weight = soften(linen, .7)[..., None]; colour = colour * (1 - weight) + np.clip(colour * (np.array([244, 239, 218]) / typical(colour, linen)), 0, 255) * weight
        skin = is_skin(colour) & (alpha > .5) & ~cloth_of(colour)
        l, t, r, b = m["chest"]; near = (rows < m["jaw"]) | ((cols > l) & (cols < r) & (rows >= t) & (rows < b))
        if name != "captain" and self.base == "female": near |= rows > 880  # the forearms come out of the sleeves
        core = nd.binary_opening(skin, iterations=2)
        labels, count = nd.label(core)
        within = nd.mean(near, labels, np.arange(count + 1)); within[0] = 0
        labels = np.where((within > .8)[labels], labels, 0)  # a patch or a rope that only crosses the chest is not skin
        face = labels[m["brow"]:m["jaw"] - 60, m["head"][0] + 60:m["ear"]]
        big = np.bincount(labels.ravel()); big[0] = 0
        keep = np.isin(labels, np.flatnonzero(big > 500))
        # gold trims and beige patches are skin coloured too: only what has the tone of the face stays
        tone = typical(colour, labels == np.bincount(face[face > 0]).argmax())
        for i in np.unique(labels[keep]):
            if np.abs(typical(colour, labels == i) - tone).max() > 26: keep &= labels != i
        # slivers of skin between the hatching strokes of the neck
        neck = (rows > m["jaw"] - 130) & (rows < m["jaw"] + 130) & (cols > m["head"][0] + 40) & (cols < m["ear"] + 25)
        slivers = is_skin(colour) & neck & nd.binary_dilation(keep, iterations=45) & (np.abs(colour - tone).max(-1) < 60) & (luminance(colour) < luminance(tone) * 1.06) & (saturation(colour) < .5)  # not the gold of a collar
        slivers &= nd.gaussian_filter((luminance(colour) < 90).astype(float), 6) > .12  # only where strokes are dense
        if name != "captain" and self.base == "male":  # forearms: whatever is warm beside the belt and runs out of the picture
            warm = (colour[..., 0] > colour[..., 2] + 18) & (luminance(colour) > 60) & (alpha > .5) & ~cloth_of(colour) & (rows > 925) & ((cols < 345) | (cols > 725) & (cols < 862))
            arms, _ = nd.label(nd.binary_closing(warm, iterations=2) | warm)
            slivers |= warm & np.isin(arms, np.setdiff1d(arms[1018:], [0]))
        keep |= slivers
        skin = nd.binary_dilation(keep, iterations=3) & (skin | slivers | (luminance(colour) < 120))
        # nothing on the head is paler than skin: glints of the ear and of the outline
        pale_head = (rows < m["jaw"] - 110) & (cols < m["head"][2]) & (alpha > .3) & (luminance(colour) > 110)
        if name != "captain": skin |= pale_head; colour = np.where((pale_head & (luminance(colour) > luminance(tone)))[..., None], tone, colour)
        # the scalp: shaved shadow and hairline marks become plain skin, inside the ink outline
        inner = inside(alpha * (rows < m["jaw"]), 9) & (rows < m["brow"] - 6)
        side = inside(alpha * (rows < m["jaw"] - 60), 9) & (cols < m["ear"] + 8) & (rows < m["jaw"] - 100)
        scalp = soften(inner | side, 1.2)[..., None]
        flat = colour * (1 - scalp) + tone * scalp
        weight = soften(nd.binary_closing(skin | (inner | side), iterations=2) | skin, .6)[..., None]
        flat, bodied = self.beheaded(flat, alpha, name != "captain")
        for key, target in SKINS.items():
            self.write(f"body-{name}-{key}", flat * (1 - weight) + np.clip(flat * (np.array(target) / tone), 0, 255) * weight, bodied)
        cloth = keep_large(cloth_of(colour) & (alpha > .3) & (rows > m["jaw"] - 130), 40)
        cloth &= ~(nd.binary_dilation(keep, iterations=2) | (rows < m["jaw"] - (110 if name == "captain" else 60)) & (cols < m["ear"]))
        if name == "shirt": cloth &= ~((rows > 962) & (cols > (300 if self.base == "male" else 352)) & (cols < 720))
        base = typical(colour, cloth)
        for key, target in CLOTHS.items():
            if key == native and name != "captain": self.write(f"cloth-{name}-{key}", colour * 0, alpha * 0); continue
            self.write(f"cloth-{name}-{key}", recloth(colour, base, target), np.minimum(alpha, soften(nd.binary_closing(cloth, iterations=1) | cloth, .7)))

    def head(self, alpha, colour):
        """The whole head: what the ink of the jaw, the ear and the skull encloses, with that ink. Nothing stands behind the chin."""
        m = self.m; left = m["head"][0]
        light = nd.gaussian_filter(luminance(colour), .6)
        free = (alpha > .6) & (light > 70) & (rows < m["jaw"] + 20) & ~((cols > m["ear"] + 12) & (rows > m["lobe"]))
        patches, _ = nd.label(free)
        cheek = patches[m["brow"] + 60:m["brow"] + 75, left + 95:left + 150]
        skull = nd.binary_fill_holes((alpha > .5) & (rows < m["brow"] + 30)) & (rows < m["brow"] + 28)
        ear = (cols > m["ear"] - 8) & (rows < m["lobe"] - 4); front = (cols < left + 108) & (rows < m["jaw"] - 6)
        whole = nd.binary_fill_holes((patches == np.bincount(cheek[cheek > 0]).argmax()) | skull | (alpha > .5) & (ear | front))
        whole = nd.binary_opening(whole, iterations=4)
        ink = nd.binary_dilation(whole, iterations=7) & (light < 90) & (alpha > .5)
        return whole | ink & ((rows < m["lobe"] + 4) | (cols < m["ear"] + 10))

    def beheaded(self, colour, alpha, low_collar):
        """Every face brings its own head: the one of the body goes, or turns to shadow where clothes and neck stand behind it."""
        gone = nd.binary_dilation(self.head(*unmix(self.body)), iterations=4)
        if low_collar: gone |= rows < self.m["lobe"]
        rest = (alpha > .3) & ~gone
        outer = gone & ((nd.distance_transform_edt(alpha > .3) < nd.distance_transform_edt(~rest)) | (rows < self.m["brow"]))
        return np.where((gone & ~outer & (cols < self.m["ear"]))[..., None], np.array([20., 18, 24]), colour), alpha * (1 - soften(outer, .7))

    def levelled(self, name, picture):
        """Some eyes were drawn on a steeper line than the mouth: they come back to the perspective of the face."""
        if "level" not in FACES[self.base][name]: return picture
        slope, pivot = FACES[self.base][name]["level"]; brow = self.m["brow"]
        fade = np.interp(rows, [brow - 45, brow + 5, brow + 70, brow + 130], [0, 1, 1, 0])
        return np.dstack([nd.map_coordinates(picture[..., i], [rows + slope * np.maximum(0, pivot - cols) * fade, cols], order=1) for i in range(3)])

    def face(self, name, picture):
        m = self.m; spec = FACES[self.base][name]
        alpha, colour = unmix(self.levelled(name, picture))
        head = self.head(alpha, colour)
        skin = is_skin(colour) & head & (rows > m["brow"]) & (cols < m["ear"]); tone = typical(colour, skin); usual = luminance(tone)
        eyes = (saturation(colour) < .2) & (luminance(colour) > 150) & head & (rows > m["brow"] - 10) & (rows < m["jaw"] - 40) & (cols < m["ear"] - 20)
        # flat shading: no glossy highlight, except on the lips
        lips = (rows > m["jaw"] - 78) & (cols < m["head"][0] + 160)
        shiny = soften(is_skin(colour) & (luminance(colour) > usual * 1.03) & ~lips, .8)[..., None] > .3
        colour = np.where(shiny, tone, colour)
        # the shaved scalp takes the tone of the face, and keeps only its shadow
        flat = nd.median_filter(luminance(colour), 9)
        scalp = np.median(flat[95:120, m["head"][0] + 110:m["head"][0] + 190])
        upper = (rows < m["brow"] - 14) | (cols > m["ear"] - 26) & (rows < np.where(cols < m["ear"] + 14, m["lobe"] - 38, m["brow"] + 8))
        shade = nd.binary_opening((flat < min(scalp, usual) * .84) & (flat > 45), iterations=2) & upper
        level = 1 - .22 * soften(shade, 1)
        bare = np.clip((luminance(colour) / np.maximum(np.where(shade, flat, min(scalp, usual)), 1) - .45) / .4, 0, 1) * soften(upper, 6)
        # traces of the hairline, and strokes that cut across the wrinkles
        traces = Image.new("L", (1024, 1024))
        for line in spec.get("traces", []): ImageDraw.Draw(traces).line(line, 255, 15, "curve")
        bare = np.maximum(bare, nd.gaussian_filter(np.array(traces) / 255. * inside(alpha, 7), 1))[..., None]
        colour = colour * (1 - bare) + tone * level[..., None] * bare
        weight = 1 - soften(eyes, 1)[..., None]; cover = np.minimum(alpha, soften(head, .8))
        for key, target in SKINS.items():
            tinted = np.clip(colour * (np.array(target) / tone), 0, 255)
            self.write(f"face-{name}-{key}", colour * (1 - weight) + tinted * weight, cover)

    def beard(self, style, name, shaved):
        """Drawn on this very face, for both ages: what is dark there and was not on the shaved one."""
        m = self.m; rgb = load(ART / f"beard_{style}_{name}_young.webp"); l, t, r, b = m["head"]
        s, dx, dy, score = fit(rgb, shaved, (l, t, r, m["brow"] + 65), [self.pose[0] * k for k in (.96, 1, 1.04)], self.pose[1:3]); print("beard", style, name, round(s, 3), dx, dy, round(score, 2), flush=True)
        alpha, colour = unmix(self.levelled(f"{name}-young", warp(rgb, s, dx, dy))); before, plain = unmix(self.levelled(f"{name}-young", shaved))
        dark = (luminance(colour) < 62) & (alpha > .3); was_dark = nd.binary_dilation((luminance(plain) < 62) & (before > .3), iterations=1 if style == "goatee" else 3)  # a thin moustache follows the lines of the mouth
        zone = (rows > m["brow"] + np.where(cols > m["ear"] - 60, 12 if style == "goatee" else -45, 45)) & (cols < m["ear"] + np.where(rows > m["lobe"] + 12, 60, 14)) & (rows < m["jaw"] + 130)
        new = keep_large(nd.binary_opening(dark & ~was_dark & zone, iterations=1), 25 if style == "goatee" else 60)
        solid = nd.binary_opening(dark, iterations=3) & zone  # not the thin lines of the jaw and of the mouth
        if style == "goatee":  # nor the thick ones under the chin, which it touches
            tall = np.flatnonzero(nd.binary_opening(new, iterations=2).any(1)); wide = np.flatnonzero((new & (rows < m["jaw"] - 25)).any(0))
            new &= (rows < tall[-1] + 14) & (cols < wide[-1] + 6); solid &= nd.binary_dilation(new, iterations=7) & (cols < wide[-1] + 6)
        mask = nd.binary_propagation(new, mask=solid | new)
        mask = keep_large(nd.binary_closing(mask, iterations=2) & dark, 40 if style == "goatee" else 5000)
        if style == "full":
            mask &= nd.binary_dilation(nd.binary_opening(mask, iterations=4), iterations=9)  # not the edge of the collar that it touches
            # Drawn cut off square: in front of the ear it ends in a ragged point.
            side = mask & (cols > m["ear"] - 90); edge = np.where(side, cols, 0).max(1, keepdims=True); top = m["brow"] + 28
            width = np.where(side & (abs(rows - m["lobe"]) < 6), edge - cols, 0).max()
            mask &= ~side | (rows > m["lobe"]) | (edge - cols < width * (rows - top) / (m["lobe"] - top) + 5 * (rows % 15 / 15 - .5)) & (rows > top)
        cover = np.minimum(alpha, soften(nd.binary_dilation(mask, iterations=1), .8)); ink = np.where(mask[..., None], colour, np.array([22., 19, 24]))
        for key, target in HAIRS.items(): self.write(f"beard-{style}-{name}-{key}", ink if target is None else dye_beard(cover, target, 44 if style == "full" else 12), cover)

    def hair(self, name, picture):
        m = self.m; alpha, colour = unmix(picture); body_alpha, body = unmix(self.body)
        dark = (luminance(colour) < 105) & (alpha > .08)
        was_dark = nd.binary_dilation(luminance(body) * (body_alpha > .3) + 255 * (body_alpha <= .3) < 95, iterations=3)
        grey = (saturation(colour) < .22) & (luminance(colour) < 190) & (alpha > .3)
        new = dark & ~was_dark
        seed = nd.binary_opening(new, iterations=1)
        seed = keep_large(seed, 90)
        grown = nd.binary_propagation(seed, mask=nd.binary_opening(dark, iterations=2) | seed)
        # body outlines touched by hair must not come along
        thin = was_dark & ~nd.binary_dilation(nd.binary_opening(dark, iterations=5), iterations=6)
        mask = (grown & ~thin) | seed
        # over the face only real strands count: the eyes and brows underneath are not hair
        zone = (rows > m["brow"] - 25) & (rows < m["jaw"]) & (cols > m["head"][0] + 25) & (cols < m["ear"])
        strands = keep_large(nd.binary_opening(new, iterations=2), 260)
        mask &= ~zone | (nd.binary_dilation(strands, iterations=4) & dark)
        closed = nd.binary_closing(mask, iterations=4)
        gold = (saturation(colour) > .4) & (colour[..., 0] > 140) & ~is_skin(self.body) & nd.binary_dilation(mask, iterations=3)
        shine = closed & (grey | gold)
        mask |= shine
        holes = nd.binary_fill_holes(mask) & ~mask
        mask |= holes & ~keep_large(holes, 60)
        beading = holes & difference(picture, self.body, 34) & (alpha > .5)  # beads and rings, not the gaps between strands
        mask |= nd.binary_fill_holes(nd.binary_dilation(beading, iterations=1) & (mask | beading)) & holes | beading
        if self.base == "female" and name != "signature":
            mask &= ~((rows > (625 if name == "locs" else 540)) & (cols > 596) & (cols < 752))  # drawn behind the bare arm: it would cross a sleeve
        if (self.base, name) == ("male", "signature"): mask &= rows < m["jaw"] - 42  # short hair, drawn on a dressed bust
        if (self.base, name) == ("male", "second"): mask &= ~((rows > m["jaw"] - 30) & (cols > 420) & (cols < m["ear"] + 8))  # shadow of the chin
        mask = keep_large(mask, 700)
        cover = np.minimum(alpha, soften(nd.binary_dilation(mask, iterations=1), .8))
        skinrim = is_skin(colour) & ~gold; colour = np.where(skinrim[..., None], np.array([24, 21, 24]), colour)
        beads = soften(nd.binary_dilation(gold & closed), .6)[..., None]
        if (self.base, name) == ("male", "signature"):  # its solid ink hides the locks: the dyes use a grey redraw of the same haircut
            grey_hair = unmix(self.picture("m_signature2"))[1]; ink_hair, colour = colour, np.where(is_skin(grey_hair)[..., None], colour, grey_hair)
        else: ink_hair = colour
        for key, target in HAIRS.items():
            dyed = ink_hair if target is None else dye(colour, cover, target) * (1 - beads) + colour * beads
            self.write(f"hair-{name}-{key}", dyed, cover)

    def hat(self, name, picture):
        m = self.m; alpha, colour = unmix(picture)
        zone = rows < (m["brow"] + 42 if name == "tricorne" else m["jaw"] + 60)
        mask = keep_large(difference(picture, self.body, 34) & (alpha > .05) & zone, 600)
        mask = nd.binary_fill_holes(nd.binary_closing(mask, iterations=5)) & (alpha > .05) & zone
        face = is_skin(colour) & (rows > m["brow"]) & (rows < m["jaw"] - 40) & (cols > m["head"][0] + 40) & (cols < m["ear"])
        flesh = is_skin(colour) & (np.abs(colour - typical(colour, face)).max(-1) < 45) & (rows > m["brow"] - 75)
        flesh = nd.binary_closing(keep_large(flesh, 120), iterations=5)  # the forehead under the brim keeps the skin of the player
        mask = nd.binary_fill_holes(keep_large(nd.binary_opening(mask & ~flesh, iterations=2), 900))  # a tear in the felt is not skin
        if name == "bandana":  # only the red cloth and its outline: this drawing also shows bare shoulders
            cloth = keep_large(nd.binary_fill_holes(nd.binary_closing(red(colour) & mask, iterations=4)), 600)
            mask &= nd.binary_dilation(cloth, iterations=4)
            if self.base == "male":  # the picture ends before the tail does: bring it to a point
                end = np.flatnonzero(mask.any(0))[-1]; edge = np.flatnonzero(mask[:, end - 34]); left = (end - cols) / 34
                mask &= (cols < end - 34) | (np.abs(rows - edge.mean() - (1 - left) * 8) < left * (edge[-1] - edge[0]) / 2)
        if name == "tricorne":  # what is left of the drawn forehead becomes the shadow under the brim
            below = np.cumsum(mask[::-1], 0)[::-1] < 30
            shade = mask & below & (luminance(colour) > 30) & (cols > m["head"][0] - 10) & (cols < m["head"][2])
            colour = np.where(nd.binary_dilation(shade, iterations=2)[..., None], np.array([6.0, 6, 9]), colour)
        alpha = np.minimum(alpha, soften(mask))
        if (self.base, name) == ("female", "tricorne"):  # her drawing caught locks of hair: she wears the same hat as the men, at her size
            s, dx, dy = .9555, 32.4, -1.3
            his = np.array(Image.open(OUT / "male/headwear-tricorne.webp").convert("RGBA").transform((1024, 1024), Image.AFFINE, (1/s, 0, -dx/s, 0, 1/s, -dy/s), Image.BICUBIC)).astype("float32")
            colour, alpha = his[..., :3], his[..., 3] / 255; mask = alpha > .5
        self.write(f"headwear-{name}", colour, alpha)
        if name == "bandana": mask &= cols < m["ear"] + 45  # hair passes behind the knot, not behind its tails
        columns = np.flatnonzero(mask.any(0)); every = np.arange(1024)
        beyond = np.maximum(columns[0] - every, 0) + np.maximum(every - columns[-1], 0)
        middle = np.interp(every, columns, (mask.argmax(0) * .35 + (1023 - mask[::-1].argmax(0)) * .65)[columns]) + beyond * 1.1
        self.write(f"mask-{name}", colour * 0, soften(rows >= middle, 1.5))

    def heritage(self):
        """Scars, eyepatch and implant were drawn on the first bust: they follow its head."""
        old = load(OLD / f"{self.base}_body.webp")
        s, dx, dy, score = fit(old, self.ref, self.m["head"], [.95, 1, 1.05, 1.12, 1.18, 1.24]); print("v1", s, dx, dy, score)
        for path in (V1 / self.base).glob("*.webp"):
            if not path.stem.startswith(("mark-", "eyepatch", "implant")): continue
            im = Image.open(path).convert("RGBA").transform((1024, 1024), Image.AFFINE, (1/s, 0, -dx/s, 0, 1/s, -dy/s), Image.BICUBIC)
            a = np.array(im).astype("float32"); a[..., 3] *= rows < self.m["jaw"]
            colour, alpha = a[..., :3], a[..., 3] / 255
            if path.stem == "eyepatch" and self.base == "male":
                patch = nd.binary_dilation(nd.binary_opening(alpha > .5, iterations=12), iterations=2)
                alpha *= patch | (cols < 490) & (rows < 330) | (rows < 222)  # no loose strings on the cheek
            if path.stem == "eyepatch": alpha *= nd.binary_dilation(keep_large(alpha > .2, 1500), iterations=2)
            self.write(path.stem, colour, alpha)

if __name__ == "__main__":
    base = sys.argv[3]; b = Bust(base); k = base[0]
    want = lambda n: not ONLY or any(n.startswith(o) for o in ONLY)
    for name, file, cloth, native in (("captain", f"{k}_captain", red, "vermilion"), ("noragi", f"{k}_noragi" if k == "m" else "f_noragi", blue, "indigo"), ("shirt", f"{k}_shirt", pale, "ivory")):
        if want(name) and (p := b.picture(file)) is not None: b.outfit(name, p, cloth, native)
    first = "east" if k == "m" else "north"
    for number, face in zip(("one", "two", "three", "four"), ("north", "levant", "east", "south")):
        for age, tail in (("young", ""), ("aged", "_old")):
            file = BODY[base] if face == first and not tail else f"{k}_{face}{tail}"
            if not (want("face") or want("beard")): continue
            p = b.picture(file, True)
            if want("face"): b.face(f"{number}-{age}", p)
            if want("beard") and base == "male" and age == "young":
                for style in ("goatee", "full"): b.beard(style, number, p)
    for name in ("signature", "second", "locs"):
        if want("hair") and (p := b.picture(f"{k}_{name}")) is not None: b.hair(name, p)
    for name in ("tricorne", "bandana"):
        if want("hat") and (p := b.picture(f"{k}_{name}")) is not None: b.hat(name, p)
    if want("v1"): b.heritage()
