"""Prépare les images de TCHIKI à partir des captures de son Instagram (@tchiki.mode).

  python3 -I prepare.py <dossier des captures> <dossier de sortie img/>

Les captures sont nommées comme sur le téléphone (IMG_3376.png …). Pour chacune :
la photo du post est isolée de l'interface Instagram, le compteur « n/9 » et le bouton
du son sont effacés, puis chaque article est découpé (coordonnées en px sur la photo 1170 px).
Les images ne vont pas dans git (dépôt public) : elles restent sur le site publié.
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

# Article → (capture, boîte x0, y0, x1, y1) sur la photo du post
CROPS = {
    "pull-gris-grosse-maille": ("3377", (20, 170, 1150, 1500)),
    "bonnet-marine": ("3377", (760, 380, 1170, 820)),
    "lunettes-miroir": ("3377", (330, 330, 720, 580)),
    "baskets-noires": ("3376", (430, 740, 1110, 1120)),
    "jean-effiloche": ("3376", (0, 400, 580, 1330)),
    "pull-beige": ("3378", (380, 230, 1170, 1460)),
    "jean-noir": ("3378", (0, 380, 600, 1300)),
    "baskets-blanches": ("3378", (320, 860, 1030, 1270)),
    "lunettes-noires": ("3378", (740, 560, 1060, 780)),
    "pull-marron": ("3379", (380, 180, 1170, 1460)),
    "jean-clair": ("3379", (0, 420, 640, 1400)),
    "baskets-camel": ("3379", (500, 990, 1170, 1450)),
    "pull-anthracite": ("3380", (0, 230, 1170, 1460)),
    "jean-brut": ("3380", (0, 480, 520, 1561)),
    "veste-zippee-grise": ("3384", (0, 120, 1170, 1561)),
    "tshirt-imprime": ("3384", (510, 270, 830, 1000)),
    "jogging-gris": ("3384", (0, 480, 440, 1561)),
    "baskets-noir-blanc": ("3384", (390, 850, 720, 1410)),
    "pull-raye-marine": ("3381", (40, 680, 720, 1420)),
    "pull-raye-vert": ("3381", (370, 230, 1010, 920)),
    "ensemble-creme": ("3383", (400, 480, 680, 1340)),
    "doudoune": ("3383", (110, 440, 500, 1000)),
}
# Tenues : photo entière du post
LOOKS = {"look-gris": "3376", "look-beige": "3378", "look-marron": "3379", "look-anthracite": "3380",
         "look-zip": "3384", "look-rayures": "3381", "look-boutique": "3383",
         "look-gris-proche": "3377"}  # source du pull gris isolé (isoler.py)


def post_photo(k):
    """Photo du post : la bande non blanche la plus haute de la capture, sans compteur ni bouton son."""
    names = [f for f in os.listdir(SRC) if k in f]
    im = Image.open(os.path.join(SRC, names[0])).convert("RGB")
    W, H = im.size
    px = im.load()
    rows = [sum(1 for x in range(0, W, 8) if sum(px[x, y]) < 720) > W / 16 for y in range(H)]
    best, start = (0, 0), None
    for y, r in enumerate(rows + [False]):
        if r and start is None:
            start = y
        if not r and start is not None:
            if y - start > best[1] - best[0]:
                best = (start, y)
            start = None
    photo = cv2.cvtColor(np.array(im.crop((0, best[0], W, best[1]))), cv2.COLOR_RGB2BGR)
    mask = np.zeros(photo.shape[:2], np.uint8)
    cv2.rectangle(mask, (1015, 30), (1135, 120), 255, -1)   # compteur « 2/9 »
    cv2.circle(mask, (1088, 1488), 48, 255, -1)              # bouton son
    return Image.fromarray(cv2.cvtColor(cv2.inpaint(photo, mask, 9, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB))


def save(img, name, max_h):
    if img.height > max_h:
        img = img.resize((round(img.width * max_h / img.height), max_h), Image.LANCZOS)
    img.save(os.path.join(OUT, name + ".jpg"), quality=82, optimize=True, progressive=True)


cache = {}
def photo(k):
    if k not in cache:
        cache[k] = post_photo(k)
    return cache[k]


for name, k in LOOKS.items():
    save(photo(k), name, 1200)
for name, (k, box) in CROPS.items():
    save(photo(k).crop(box), name, 900)
# Bandeau : la façade avec l'enseigne
save(photo("3383").crop((0, 0, 1170, 1000)), "facade", 1000)
print(f"{len(LOOKS) + len(CROPS) + 1} images dans {OUT}")
