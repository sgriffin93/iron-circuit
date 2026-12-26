#!/usr/bin/env python3
"""Pack photoreal company championship belts into public/belts/{promoId}.jpg."""
from pathlib import Path
from PIL import Image, ImageEnhance

SRC = Path("/workspace/artifacts/imagine_images")
OUT = Path("/workspace/public/belts")
OUT.mkdir(parents=True, exist_ok=True)

# Unique plate per company. Title name (world / women's / tag) is the caption.
BELTS = {
    "iva": "a2d1c056-eb84-49f5-8ad6-220a564bdca3.jpg",
    "frontier": "a09475ad-3abf-4e15-a5c3-b87ba734bf45.jpg",
    "pacific": "a1bd0188-a768-4e17-92f6-114949ab21f3.jpg",
    "steel": "709c7e12-cede-4274-9e79-f7d5ff5665d3.jpg",
    "ccw": "a5915115-689a-4686-81d4-da55d64a2e42.jpg",
    "hwa": "cf1c6693-7dee-41ff-9a04-b8079f281c50.jpg",
    "lucha": "20fb5abc-ab1c-454c-abd7-713a41d74195.jpg",
    "nexus": "af8512f5-4c73-4fad-87b5-afcd7c9e8492.jpg",
    "aaw": "606e61a8-3502-47ea-bd28-b3dcf48de52d.jpg",
    "wwa": "d3e8d671-605c-48da-8c61-dcba1c62c8f0.jpg",
    "jsw": "03312609-1111-401d-9b0a-46b17aa4f768.jpg",
    "saloon": "b7deccc8-ca1f-4d14-8215-afb940b901d7.jpg",
}

W, H = 768, 432


def pack(src_name: str, stem: str) -> None:
    im = Image.open(SRC / src_name).convert("RGB")
    w, h = im.size
    target = W / H
    if w / h > target:
        nw = int(h * target)
        left = (w - nw) // 2
        im = im.crop((left, 0, left + nw, h))
    elif w / h < target:
        nh = int(w / target)
        top = (h - nh) // 2
        im = im.crop((0, top, w, top + nh))
    im = im.resize((W, H), Image.Resampling.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    im = ImageEnhance.Color(im).enhance(1.05)
    dest = OUT / f"{stem}.jpg"
    im.save(dest, "JPEG", quality=88, optimize=True)
    print(f"{stem} {dest.stat().st_size} {im.size}")


missing = []
for stem, src in BELTS.items():
    path = SRC / src
    if not path.exists():
        missing.append(stem)
        continue
    pack(src, stem)

print(f"belts={len(list(OUT.glob('*.jpg')))} missing={missing}")
