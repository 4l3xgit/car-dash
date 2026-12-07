#!/usr/bin/env python3
"""Generate the Home Screen icons into public/icons/ (needs Pillow).

Run with: npm run icons
A black tile with a blue speed-gauge arc and needle. Drawn at 4x and scaled
down for smooth edges. The maskable icon keeps its artwork inside the safe zone.
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
BG = (0, 0, 0, 255)
TRACK = (42, 46, 51, 255)
BLUE = (76, 155, 255, 255)
INK = (243, 245, 247, 255)


def draw_icon(size: int, art_scale: float) -> Image.Image:
    s = size * 4
    img = Image.new("RGBA", (s, s), BG)
    d = ImageDraw.Draw(img)
    c = s / 2
    r = s * 0.5 * art_scale * 0.78  # outer radius of the arc
    w = s * 0.5 * art_scale * 0.16  # arc thickness
    box = [c - r, c - r, c + r, c + r]
    # Gauge: 270 degree sweep, open at the bottom (PIL angles run clockwise from 3 o'clock).
    start, end = 135, 405
    d.arc(box, start, end, fill=TRACK, width=int(w))
    fill_to = start + (end - start) * 0.62
    d.arc(box, start, fill_to, fill=BLUE, width=int(w))
    # Needle to the end of the blue arc.
    a = math.radians(fill_to)
    nr = r - w * 1.6
    d.line([(c, c), (c + nr * math.cos(a), c + nr * math.sin(a))], fill=INK, width=int(w * 0.5))
    hub = w * 0.7
    d.ellipse([c - hub, c - hub, c + hub, c + hub], fill=INK)
    return img.resize((size, size), Image.LANCZOS).convert("RGB")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    draw_icon(192, 1.0).save(OUT / "icon-192.png")
    draw_icon(512, 1.0).save(OUT / "icon-512.png")
    draw_icon(512, 0.8).save(OUT / "icon-maskable-512.png")
    draw_icon(180, 1.0).save(OUT / "apple-touch-icon.png")


if __name__ == "__main__":
    main()
