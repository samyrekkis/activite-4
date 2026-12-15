"""Finitions d'image pour photo-ia.mjs (Pillow, installé avec rembg).

  python3 -I finish.py frame <detoure.png>            recadre au format des cases du site (10:13), vêtement en haut
  python3 -I finish.py compare <sortie.jpg> <img>...  planche avant / après sur le fond du site
"""
import sys
from PIL import Image

BG = (239, 235, 228)  # --bg du site


def frame(path):
    im = Image.open(path).convert("RGBA")
    box = im.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox()
    if not box:
        return
    im = im.crop(box)
    w, h = im.size
    margin = int(max(w, h) * 0.04)
    # 10:13 comme les silhouettes du site ; centré, avec le crochet du cintre près du haut.
    W = max(w + 2 * margin, int((h + 2 * margin) * 10 / 13))
    H = int(W * 13 / 10)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.paste(im, ((W - w) // 2, margin))
    out.save(path)


def compare(dest, paths):
    tiles = []
    for p in paths:
        im = Image.open(p).convert("RGBA")
        im = im.resize((round(im.width * 900 / im.height), 900))
        bg = Image.new("RGBA", im.size, BG + (255,))
        tiles.append(Image.alpha_composite(bg, im).convert("RGB"))
    gap = 20
    out = Image.new("RGB", (sum(t.width for t in tiles) + gap * (len(tiles) + 1), 900 + 2 * gap), (255, 255, 255))
    x = gap
    for t in tiles:
        out.paste(t, (x, gap))
        x += t.width + gap
    out.save(dest, quality=88)


if __name__ == "__main__":
    if sys.argv[1] == "frame":
        frame(sys.argv[2])
    elif sys.argv[1] == "compare":
        compare(sys.argv[2], sys.argv[3:])
