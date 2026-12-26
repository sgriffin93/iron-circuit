#!/usr/bin/env python3
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

SRC = Path("/workspace/artifacts/imagine_images")
OUT_P = Path("/workspace/public/portraits")
OUT_L = Path("/workspace/public/logos")
OUT_P.mkdir(parents=True, exist_ok=True)
OUT_L.mkdir(parents=True, exist_ok=True)

PORTRAITS = {
    "loc-01": "4b99e031-b155-4e4a-a6ef-c27d310662fc.jpg",
    "loc-02": "0557c043-fcc9-4bc9-b84f-e862e10aca96.jpg",
    "loc-03": "7127982a-c9b4-4abb-be20-4b270c1e8d24.jpg",
    "loc-04": "671a5e56-6370-43b7-ad03-3ec449aff5ab.jpg",
    "loc-05": "40fac5a8-f068-465c-8302-5d9519259c8c.jpg",
    "loc-06": "4759da05-342c-4e28-9c83-ca36fdf7f29e.jpg",
    "loc-07": "2ac26acf-f0dc-47c8-9a3e-8db9dc753197.jpg",
    "loc-08": "ae35baa5-7b71-418f-93c5-35fdb2661c23.jpg",
    "loc-09": "d87086ab-8a32-4859-b0cc-ced97c66a0be.jpg",
    "loc-10": "9bcc61d9-8f08-4434-93f7-4865a14abc05.jpg",
    "loc-11": "265ce537-6683-4e04-b844-afa04d85e067.jpg",
    "loc-12": "68006ac0-b565-4ede-b30c-cfbc445e3021.jpg",
    "loc-13": "61ed59ad-e20d-4b26-90e2-9b3dcfa00589.jpg",
    "loc-14": "2995bb7d-5913-4dea-9a06-e2faaf69207e.jpg",
    "loc-15": "5a64188d-7785-40e4-8e2a-dcc84eb0d9f3.jpg",
    "loc-16": "d4bfd0a9-d711-4f59-841c-af1b1156accc.jpg",
    "loc-17": "48eb00e2-30b1-46cb-9d53-f3941269e04f.jpg",
    "loc-18": "d611b10f-71c4-404f-a481-9ef8cc2a6ae1.jpg",
    "loc-19": "d0e6f09c-ae3f-4508-b397-1f661631b297.jpg",
    "loc-20": "794c2990-8d43-4e0b-92da-957e11d31929.jpg",
    "loc-21": "369427cf-b869-4bcf-92ba-b41eaeb4ef74.jpg",
    "loc-22": "a84d812e-74d4-4e44-b88c-0dec29a0cd33.jpg",
    "loc-23": "05353534-284d-4263-a20e-75c32da4d4c7.jpg",
    "loc-24": "1369cdab-16cc-4fd8-8e6e-f45f76b6d065.jpg",
    "loc-25": "f1ad1fcc-596a-4a6c-8eaa-f9124fc3a0ff.jpg",
    "loc-26": "79e370f8-5943-4caf-ae2a-2d48c8375b5e.jpg",
    "loc-27": "308cba50-e618-4529-8bcd-681a7c6597ad.jpg",
    "loc-28": "68bfc110-3e38-489e-8b34-8b83a676ae06.jpg",
    "loc-29": "d384cc89-66ff-4d3b-a247-871c49e1bf6a.jpg",
    "loc-30": "bcaf16cd-6a33-4fd0-9306-4bba2ade95a7.jpg",
    "loc-31": "ef2ffa18-8ff5-42a9-8009-520b6ec386de.jpg",
    "loc-32": "4ddd57af-b88b-4e9a-aad9-89b9e9d17a34.jpg",
    "loc-33": "2349c071-d291-4b4c-a750-0c4271fab4fe.jpg",
    "loc-34": "9f702f64-6927-45c8-9ea6-9032df730357.jpg",
    "loc-35": "2857fc5b-abe2-4233-8fd6-25b3e7e4dcdc.jpg",
    "loc-36": "ebbd3abe-edd2-4d60-b9ee-6b5d8206b3ec.jpg",
    "loc-37": "49ddff23-4039-4dcc-80e4-b74a77effe46.jpg",
    "loc-38": "ac7d3fac-37be-4ec5-a537-33b5dca0a263.jpg",
    "loc-39": "069f0625-47a4-4e1a-a36f-e220dd812037.jpg",
    "loc-40": "d83919be-d7f3-41f7-9338-29dc78f35ed7.jpg",
    "loc-41": "6d309e24-a7dc-42f9-a4aa-8be357ca4069.jpg",
    "loc-42": "6d22fa35-5440-48b2-bfd7-e15abeb8c800.jpg",
    "loc-43": "2748cf1c-d10b-4a2b-a550-9292737745c2.jpg",
    "loc-44": "bddcc661-88c2-494c-8707-d16674e16b4e.jpg",
    "loc-45": "dc9cd3dc-594d-46c5-90b9-1c6404f95fd1.jpg",
    "loc-46": "c3db27eb-4ed1-473c-8ebc-969fd0f95f78.jpg",
    "loc-47": "ca0dba63-5490-4b8e-a36b-07374a2b943d.jpg",
    "loc-48": "5502af0d-1bed-458c-b3fc-70e904bb202b.jpg",
    "loc-49": "66ae8162-1cdb-40c8-8d21-5f14c2a33bb3.jpg",
    "loc-50": "c7fa51ae-7a47-4032-8902-21eb72acb512.jpg",
    "loc-51": "a4833e29-6222-42cc-a8d8-5fb5ea8cca7a.jpg",
    "loc-52": "ae99b1a4-d8f5-4b61-b334-e53e33423677.jpg",
    "loc-53": "08c50347-5179-4a4b-a55d-36293e2713a2.jpg",
    "loc-54": "4cb0d248-9745-4899-bb4d-d5daa69dd4c5.jpg",
    "loc-55": "40cf0616-5f34-40aa-87f7-7bd55857368f.jpg",
    "loc-56": "fb40446c-3ac3-43c6-8272-dcd5f94c681e.jpg",
    "loc-57": "72f0c70c-d2e4-49e1-b4d9-6360b3531b6e.jpg",
    "loc-58": "9e73caac-90f6-49b8-a5bc-5b44d5bc2ba9.jpg",
    "loc-59": "f219b0fb-e61e-4bb6-95b7-5cd913c8c52d.jpg",
    "loc-60": "2ea66ac0-7e5c-41c7-9b5c-a19fdc16c681.jpg",
    "loc-61": "a0509f2a-f413-4fd8-aaab-e812a6391cf0.jpg",
    "loc-62": "ecbaa1f0-76c3-4ecf-a23d-697db8b98271.jpg",
    "loc-63": "4e40acb0-5f86-40e4-b96c-8b20f5e86411.jpg",
    "loc-64": "2ed9295d-292a-4d42-b9bd-e3fef6000978.jpg",
    "loc-65": "7b8c56b9-4949-4596-ab1a-2e90933cd459.jpg",
    "loc-66": "9198020f-2602-42b7-9e05-bcbf6b449283.jpg",
    "loc-67": "51410bf0-e7e2-4c58-ba8c-a20b727d1e6b.jpg",
    "loc-68": "77a9fffc-db01-479c-9581-4503234bbbd7.jpg",
    "loc-69": "22a61361-7032-4ee7-a02c-697e40013b94.jpg",
    "loc-70": "86946dcb-302c-42e5-9279-b66f71ba73a9.jpg",
}

LOGOS = {
    "iva": ("aa9ea981-adb8-4794-87a1-f7b01524e0cd.jpg", "IVA", (232, 168, 88)),
    "frontier": ("d4591fd2-1f4e-446f-bd91-e05d55ce919f.jpg", "FG", (214, 176, 96)),
    "pacific": ("eaf66db9-7b2c-49c9-be12-2331112342c6.jpg", "PCW", (64, 196, 196)),
    "steel": ("2ee3d141-f01f-4ab2-8490-c7bf33356dff.jpg", "SCP", (196, 84, 64)),
    "ccw": ("2506bdd3-a307-4134-9be1-72df43d1381d.jpg", "CCW", (212, 180, 92)),
    "hwa": ("0d762189-4e2f-4fb8-b17b-f108bd25d6b9.jpg", "HWA", (236, 210, 150)),
    "lucha": ("d37bd6c9-b0a3-4ae1-a298-fe96eaec69ce.jpg", "LLS", (240, 196, 64)),
    "nexus": ("d3efa511-e1d9-461f-a405-e0e893bbd8d5.jpg", "NP", (80, 220, 230)),
    "aaw": ("0a935e5a-c83c-4e7f-9d58-3a99e1a20819.jpg", "AAW", (240, 240, 244)),
    "wwa": ("2e5cfab0-1620-4367-9ab7-8d0954a32f8a.jpg", "WWA", (232, 196, 84)),
}

FONT_PATHS = [
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]


def font(size: int) -> ImageFont.FreeTypeFont:
    for p in FONT_PATHS:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def pack_portrait(src_name: str, dest_stem: str) -> None:
    im = Image.open(SRC / src_name).convert("RGB")
    w, h = im.size
    side = min(w, h)
    left = (w - side) // 2
    top = max(0, (h - side) // 2 - side // 12)
    im = im.crop((left, top, left + side, top + side))
    im = im.resize((384, 384), Image.Resampling.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.05)
    im.save(OUT_P / f"{dest_stem}.jpg", "JPEG", quality=88, optimize=True)


def pack_logo(src_name: str, dest_stem: str, label: str, color: tuple[int, int, int]) -> None:
    im = Image.open(SRC / src_name).convert("RGBA")
    w, h = im.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    im = im.crop((left, top, left + side, top + side)).resize((384, 384), Image.Resampling.LANCZOS)

    # Darken a bottom ribbon and stamp clean initials (image models garble type).
    overlay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    bar_h = 72
    draw.rectangle((0, 384 - bar_h, 384, 384), fill=(8, 7, 9, 210))
    f = font(42)
    bbox = draw.textbbox((0, 0), label, font=f)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = (384 - tw) // 2
    y = 384 - bar_h + (bar_h - th) // 2 - 4
    draw.text((x, y), label, font=f, fill=(*color, 255))
    out = Image.alpha_composite(im, overlay).convert("RGB")
    out.save(OUT_L / f"{dest_stem}.png", "PNG", optimize=True)


missing = []
for stem, src in PORTRAITS.items():
    path = SRC / src
    if not path.exists():
        missing.append(stem)
        continue
    pack_portrait(src, stem)

for stem, (src, label, color) in LOGOS.items():
    path = SRC / src
    if not path.exists():
        missing.append(stem)
        continue
    pack_logo(src, stem, label, color)

named = list(OUT_P.glob("*.jpg"))
local = [p for p in named if p.name.startswith("loc-")]
print(f"portraits dir jpgs={len(named)} locals={len(local)} logos={len(list(OUT_L.glob('*.png')))} missing={missing}")
