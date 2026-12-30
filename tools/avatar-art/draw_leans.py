"""Draws the bald captains leaning over the table, from the bust of the same base and outfit. leans.py then cuts them.

    python tools/avatar-art/draw_leans.py male-captain-right ...

Writes pictures/lean/<base>-<outfit>-<side>.webp and keeps the ones already there: delete one to draw it again.
Uses the local ComfyUI, like generate.py.
"""
import sys
import tempfile
from pathlib import Path

from PIL import Image

import generate

BUSTS = generate.PICTURES / "v2"
OUT = generate.PICTURES / "lean"
W, H, BUST = 1248, 1024, 800
SLEEVE = {"captain": "coat sleeve", "noragi": "wide kimono sleeve", "shirt": "rolled-up shirt sleeve"}


def pad(base, outfit, side):
    """The bust in the corner away from the arm, on its own green, so that the arm has room."""
    bust = Image.open(BUSTS / f"{base[0]}_{outfit}.webp").convert("RGB").resize((BUST, BUST), Image.BICUBIC)
    picture = Image.new("RGB", (W, H), bust.getpixel((5, 5)))
    picture.paste(bust, (20 if side == "right" else W - BUST - 20, H - BUST))
    path = Path(tempfile.gettempdir()) / f"lean-{base}-{outfit}-{side}.png"
    picture.save(path)
    return str(path)


def prompt(base, outfit, side):
    who, whose = ("man", "his") if base == "male" else ("woman", "her")
    return (
        f"The bald {who} leans forward and reaches {whose} arm on the {side} side of the picture straight out toward the viewer, "
        f"strong foreshortening: the single open hand is huge and very close to the camera at the lower {side}, five fingers spread, "
        f"palm down, as if just letting go of something. The {SLEEVE[outfit]} opens around the forearm. "
        f"{whose.capitalize()} other arm stays down along the body. Only this one {who} on an empty plain flat green background, "
        "nothing else in the picture: no table, no object, no second hand. Keep exactly the same bald head, face, skin colour, "
        "clothes and colours. Hand-inked manga line art, expressive black outlines, flat two-tone shading, sparse hatching."
    )


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name in sys.argv[1:]:
        if (OUT / f"{name}.webp").exists():
            print(name, "already drawn")
            continue
        parts = name.split("-")
        generate.draw({"name": f"lean/{name}", "images": [pad(*parts)], "w": W, "h": H, "seed": 1, "prompt": prompt(*parts)})
