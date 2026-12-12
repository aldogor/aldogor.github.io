"""Draws img/og.png, the 1200x630 image that link previews (WhatsApp, LinkedIn) show.

The image carries the pixel-art portrait, the name and the address, in the page's
black and white, and no photo. It reads the portrait from assets/sprite.js and the
fonts from fonts/, so it stays in step with the page.

Run from the repository root:  python -I scripts/make-og.py   (needs Pillow)
"""
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H = 1200, 630
BG, FG, MUTE = "#0e0e0e", "#ededea", "#9a9a94"

# The sprite object is plain JSON inside the JavaScript file: take the part between
# "root.SPRITE = " and the closing "};", then read it as JSON (keys need quoting).
js = (ROOT / "assets" / "sprite.js").read_text(encoding="utf-8")
body = js.split("root.SPRITE = ", 1)[1].rsplit("};", 1)[0] + "}"
body = re.sub(r"^(\s*)(\w+):", r'\1"\2":', body, flags=re.M)
sprite = json.loads(body)

img = Image.new("RGB", (W, H), BG)
draw = ImageDraw.Draw(img)

# Portrait at 8x, one square per cell, on the left.
scale, x0, y0 = 8, 110, (H - 64 * 8) // 2
for y, row in enumerate(sprite["rows"]):
    for x, key in enumerate(row):
        colour = sprite["palette"].get(key)
        if colour:
            draw.rectangle([x0 + x * scale, y0 + y * scale, x0 + (x + 1) * scale - 1, y0 + (y + 1) * scale - 1], fill=colour)

# Name and address on the right.
title = ImageFont.truetype(str(ROOT / "fonts" / "PixelifySans.ttf"), 104)
title.set_variation_by_name("SemiBold")
small = ImageFont.truetype(str(ROOT / "fonts" / "IBMPlexMono-Regular.ttf"), 34)
draw.text((440, 220), "Aldo Gorga", font=title, fill=FG)
draw.text((444, 360), "> aldogor.github.io", font=small, fill=MUTE)

img.save(ROOT / "img" / "og.png", optimize=True)
print("img/og.png written")
