#!/usr/bin/env python3
"""Matched 1:1 promotion marks — same frame, padding, materials; unique emblems."""
from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path("/workspace/public/logos")
SIZE = 512
GOLD = (209, 176, 106, 255)
GOLD_DIM = (168, 138, 78, 255)
CREAM = (239, 236, 230, 255)
RUST = (196, 92, 74, 255)
LEATHER = (12, 11, 10, 255)
INK = (8, 7, 6, 255)
FONT_PATH = "/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf"
SMALL_PATH = "/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Regular.ttf"


def font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_PATH, size)


def small_font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(SMALL_PATH, size)


def leather_base() -> Image.Image:
    img = Image.new("RGBA", (SIZE, SIZE), LEATHER)
    rnd = random.Random(42)
    px = img.load()
    for y in range(SIZE):
        for x in range(SIZE):
            n = rnd.randint(-7, 7)
            r, g, b, a = px[x, y]
            px[x, y] = (max(0, r + n), max(0, g + n - 1), max(0, b + n - 2), 255)
    overlay = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for i in range(40):
        alpha = int(8 + i * 1.4)
        inset = int(i * 6.4)
        d.ellipse((inset, inset, SIZE - inset, SIZE - inset), outline=(0, 0, 0, alpha))
    return Image.alpha_composite(img, overlay)


def frame(draw: ImageDraw.ImageDraw) -> None:
    m = 22
    draw.rounded_rectangle((m, m, SIZE - m, SIZE - m), radius=18, outline=GOLD_DIM, width=3)
    inner = m + 10
    draw.rounded_rectangle((inner, inner, SIZE - inner, SIZE - inner), radius=12, outline=GOLD, width=2)
    tick = 18
    for x0, y0, dx, dy in (
        (inner + 8, inner + 8, 1, 1),
        (SIZE - inner - 8, inner + 8, -1, 1),
        (inner + 8, SIZE - inner - 8, 1, -1),
        (SIZE - inner - 8, SIZE - inner - 8, -1, -1),
    ):
        draw.line((x0, y0, x0 + dx * tick, y0), fill=GOLD, width=2)
        draw.line((x0, y0, x0, y0 + dy * tick), fill=GOLD, width=2)


def centered_text(draw: ImageDraw.ImageDraw, text: str, y: int, size: int, fill=CREAM) -> None:
    f = font(size)
    bbox = draw.textbbox((0, 0), text, font=f)
    w = bbox[2] - bbox[0]
    draw.text(((SIZE - w) / 2 - bbox[0], y), text, font=f, fill=fill)


def caption(draw: ImageDraw.ImageDraw, text: str, y: int) -> None:
    f = small_font(22)
    bbox = draw.textbbox((0, 0), text, font=f)
    w = bbox[2] - bbox[0]
    draw.text(((SIZE - w) / 2 - bbox[0], y), text, font=f, fill=GOLD_DIM)


def poly(draw: ImageDraw.ImageDraw, pts, outline=GOLD, width=4, fill=None) -> None:
    draw.polygon(pts, outline=outline, fill=fill)
    if width > 1 and outline:
        draw.line(pts + [pts[0]], fill=outline, width=width)


def star(draw: ImageDraw.ImageDraw, cx: float, cy: float, r: float, fill) -> None:
    pts = []
    for i in range(10):
        ang = math.radians(-90 + i * 36)
        rad = r if i % 2 == 0 else r * 0.42
        pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    draw.polygon(pts, outline=GOLD, fill=fill)


def iva(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = SIZE // 2, 250
    draw.ellipse((cx - 156, cy - 156, cx + 156, cy + 156), outline=GOLD, width=5)
    draw.ellipse((cx - 142, cy - 142, cx + 142, cy + 142), outline=GOLD_DIM, width=2)
    # small gym ring above the letters
    rx, ry = cx, 142
    draw.rectangle((rx - 34, ry, rx + 34, ry + 28), outline=GOLD, width=2)
    draw.line((rx - 34, ry + 9, rx + 34, ry + 9), fill=RUST, width=2)
    draw.line((rx - 34, ry + 19, rx + 34, ry + 19), fill=GOLD, width=2)
    centered_text(draw, "IVA", 210, 96)
    caption(draw, "ACADEMY", 330)
    # laurel under the word, not through it
    for side in (-1, 1):
        for i in range(5):
            y = 360 + i * 10
            x = cx + side * (48 + i * 8)
            draw.ellipse((x - 7, y, x + 7, y + 14), outline=GOLD_DIM, width=2)


def frontier(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = SIZE // 2, 250
    shield = [
        (cx, 88),
        (cx + 122, 140),
        (cx + 122, 300),
        (cx, 400),
        (cx - 122, 300),
        (cx - 122, 140),
    ]
    poly(draw, shield, width=5)
    star(draw, cx, 150, 22, GOLD)
    centered_text(draw, "FG", 210, 100)
    caption(draw, "GRAPPLE", 330)


def pacific(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = SIZE // 2, 168
    draw.ellipse((cx - 40, cy - 40, cx + 40, cy + 40), outline=GOLD, width=4)
    draw.ellipse((cx - 16, cy - 16, cx + 16, cy + 16), fill=GOLD)
    for i in range(12):
        ang = math.radians(i * 30 - 90)
        x1 = cx + math.cos(ang) * 48
        y1 = cy + math.sin(ang) * 48
        x2 = cx + math.cos(ang) * 78
        y2 = cy + math.sin(ang) * 78
        draw.line((x1, y1, x2, y2), fill=GOLD, width=3)
    centered_text(draw, "PCW", 250, 96)
    for i, y in enumerate((360, 378, 396)):
        pts = [(x, y + math.sin((x + i * 20) / 16.0) * 6) for x in range(120, 393, 6)]
        draw.line(pts, fill=GOLD if i == 1 else GOLD_DIM, width=3)
    caption(draw, "PACIFIC COAST", 424)


def steel(draw: ImageDraw.ImageDraw) -> None:
    cx = SIZE // 2
    box = (cx - 150, 110, cx + 150, 400)
    draw.rounded_rectangle(box, radius=8, outline=GOLD, width=5)
    draw.rounded_rectangle((box[0] + 12, box[1] + 12, box[2] - 12, box[3] - 12), radius=4, outline=GOLD_DIM, width=2)
    for x, y in (
        (box[0] + 28, box[1] + 28),
        (box[2] - 28, box[1] + 28),
        (box[0] + 28, box[3] - 28),
        (box[2] - 28, box[3] - 28),
    ):
        draw.ellipse((x - 8, y - 8, x + 8, y + 8), outline=GOLD, width=2)
        draw.ellipse((x - 3, y - 3, x + 3, y + 3), fill=GOLD_DIM)
    # I-beam motif above the letters
    draw.rectangle((cx - 48, 150, cx + 48, 160), fill=RUST)
    draw.rectangle((cx - 7, 150, cx + 7, 198), fill=RUST)
    draw.rectangle((cx - 48, 188, cx + 48, 198), fill=RUST)
    centered_text(draw, "SCP", 220, 96)
    caption(draw, "STEEL CITY", 340)


def ccw(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = SIZE // 2, 150
    pts = [
        (cx - 108, cy + 40),
        (cx - 108, cy + 12),
        (cx - 70, cy - 40),
        (cx - 34, cy + 8),
        (cx, cy - 56),
        (cx + 34, cy + 8),
        (cx + 70, cy - 40),
        (cx + 108, cy + 12),
        (cx + 108, cy + 40),
    ]
    poly(draw, pts, width=4, fill=(40, 32, 22, 255))
    draw.rectangle((cx - 116, cy + 40, cx + 116, cy + 56), fill=GOLD)
    for x, bump in ((cx - 70, -32), (cx, -48), (cx + 70, -32)):
        draw.ellipse((x - 8, cy + bump - 8, x + 8, cy + bump + 8), fill=RUST)
    centered_text(draw, "CCW", 230, 100)
    caption(draw, "COMMONWEALTH", 350)


def hwa(draw: ImageDraw.ImageDraw) -> None:
    cx = SIZE // 2

    def stalk(ox: int, lean: float) -> None:
        top = 118
        base = 230
        draw.line((cx + ox, top, cx + ox + lean * 12, base), fill=GOLD, width=3)
        for i in range(6):
            t = i / 5
            x = cx + ox + lean * 12 * t
            y = top + (base - top) * t * 0.7
            draw.line((x, y, x - 16, y - 8), fill=GOLD_DIM, width=2)
            draw.line((x, y, x + 16, y - 8), fill=GOLD_DIM, width=2)

    stalk(-58, -1.2)
    stalk(0, 0)
    stalk(58, 1.2)
    centered_text(draw, "HWA", 250, 96)
    caption(draw, "HEARTLAND", 368)


def lucha(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = SIZE // 2, 200
    for i in range(16):
        ang = math.radians(i * 22.5)
        x2 = cx + math.cos(ang) * 128
        y2 = cy + math.sin(ang) * 128
        draw.line((cx, cy, x2, y2), fill=GOLD_DIM, width=2)
    draw.ellipse((cx - 88, cy - 104, cx + 88, cy + 112), outline=GOLD, width=5)
    draw.ellipse((cx - 74, cy - 90, cx + 74, cy + 98), outline=GOLD_DIM, width=2)
    for side in (-1, 1):
        ex = cx + side * 30
        draw.polygon(
            [(ex, cy - 36), (ex + side * 26, cy - 6), (ex, cy + 16), (ex - side * 14, cy - 6)],
            outline=GOLD,
            fill=INK,
        )
        draw.polygon(
            [(ex, cy - 24), (ex + side * 12, cy - 6), (ex, cy + 6), (ex - side * 6, cy - 6)],
            fill=RUST,
        )
    draw.line((cx, cy - 82, cx, cy + 28), fill=GOLD, width=3)
    draw.arc((cx - 32, cy + 24, cx + 32, cy + 72), 20, 160, fill=GOLD, width=3)
    centered_text(draw, "LLS", 360, 72)
    caption(draw, "DEL SOL", 432)


def nexus(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = SIZE // 2, 236

    def hexagon(r: int, width: int, col=GOLD) -> None:
        pts = []
        for i in range(6):
            ang = math.radians(30 + i * 60)
            pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
        poly(draw, pts, outline=col, width=width)

    hexagon(148, 5)
    hexagon(118, 2, GOLD_DIM)
    hexagon(78, 3)
    centered_text(draw, "NP", 196, 100)
    caption(draw, "NEXUS PRO", 360)


def aaw(draw: ImageDraw.ImageDraw) -> None:
    cx = SIZE // 2
    star(draw, cx, 196, 86, GOLD)
    star(draw, cx, 196, 42, (40, 32, 22, 255))
    draw.rectangle((cx - 140, 310, cx + 140, 322), fill=RUST)
    draw.rectangle((cx - 140, 328, cx + 140, 340), fill=GOLD)
    draw.rectangle((cx - 140, 346, cx + 140, 358), fill=RUST)
    centered_text(draw, "AAW", 372, 72)
    caption(draw, "ALL-AMERICAN", 448)


def wwa(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = SIZE // 2, 200
    draw.ellipse((cx - 118, cy - 118, cx + 118, cy + 118), outline=GOLD, width=5)
    draw.ellipse((cx - 70, cy - 118, cx + 70, cy + 118), outline=GOLD_DIM, width=2)
    draw.ellipse((cx - 28, cy - 118, cx + 28, cy + 118), outline=GOLD_DIM, width=2)
    draw.line((cx - 118, cy, cx + 118, cy), fill=GOLD, width=3)
    draw.ellipse((cx - 118, cy - 46, cx + 118, cy + 46), outline=GOLD_DIM, width=2)
    draw.ellipse((cx - 118, cy - 86, cx + 118, cy + 86), outline=GOLD_DIM, width=2)
    centered_text(draw, "WWA", 348, 84)
    caption(draw, "WORLD", 430)


def jsw(draw: ImageDraw.ImageDraw) -> None:
    cx = SIZE // 2
    poly(
        draw,
        [
            (cx, 96),
            (cx + 122, 214),
            (cx + 30, 200),
            (cx + 20, 258),
            (cx, 236),
            (cx - 20, 258),
            (cx - 30, 200),
            (cx - 122, 214),
        ],
        width=4,
        fill=(40, 32, 22, 255),
    )
    draw.ellipse((cx - 14, 128, cx + 14, 168), outline=GOLD, width=2)
    draw.polygon([(cx, 118), (cx + 8, 148), (cx - 8, 148)], fill=RUST)
    centered_text(draw, "JSW", 276, 92)
    caption(draw, "JET SET", 378)


def saloon(draw: ImageDraw.ImageDraw) -> None:
    cx = SIZE // 2
    draw.rectangle((cx - 118, 100, cx + 118, 308), outline=GOLD, width=5)
    draw.line((cx, 100, cx, 308), fill=GOLD, width=4)
    for side in (-1, 1):
        mx = cx + side * 58
        draw.ellipse((mx - 24, 132, mx + 24, 180), outline=GOLD, width=3)
        draw.ellipse((mx - 24, 204, mx + 24, 252), outline=GOLD, width=3)
        hx = cx + side * 118
        for y in (128, 196, 268):
            draw.line((hx, y, hx - side * 12, y), fill=GOLD_DIM, width=3)
    centered_text(draw, "SLN", 324, 64)
    caption(draw, "THE SALOON", 400)


MARKS = {
    "iva": iva,
    "frontier": frontier,
    "pacific": pacific,
    "steel": steel,
    "ccw": ccw,
    "hwa": hwa,
    "lucha": lucha,
    "nexus": nexus,
    "aaw": aaw,
    "wwa": wwa,
    "jsw": jsw,
    "saloon": saloon,
}


def render(promo_id: str, fn) -> None:
    img = leather_base()
    layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    frame(draw)
    fn(draw)
    out = Image.alpha_composite(img, layer).filter(ImageFilter.SMOOTH)
    path = OUT / f"{promo_id}.png"
    out.save(path, "PNG", optimize=True)
    print("wrote", path)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for pid, fn in MARKS.items():
        render(pid, fn)


if __name__ == "__main__":
    main()
