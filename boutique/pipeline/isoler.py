"""Isole chaque article d'une photo de tenue (flat-lay) en PNG transparent, sans IA générative.

  python3 -I isoler.py <segments.json> <dossier des photos> <dossier de sortie> [ids…]

Segmentation SAM (rembg, local et gratuit) guidée par, pour chaque article :
  box : cadre autour de l'article (fractions 0 à 1 de la photo)
  pos : points sur l'article ; neg : points à exclure (montre, lunettes, main, autre pièce)
Les trous laissés par un accessoire posé dessus (lunettes sur un pull) sont rebouchés avec
la texture voisine, puis l'article est recadré au format des cases du site (10:13).
Rien n'est inventé : c'est le vrai vêtement de la photo, détouré.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image
from rembg import new_session
from rembg.sessions.sam import get_input_points  # noqa: F401  (format des points)

spec_path, src_dir, out_dir = sys.argv[1:4]
only = set(sys.argv[4:])
os.makedirs(out_dir, exist_ok=True)
specs = json.load(open(spec_path))
session = new_session("sam")
prepared = {}


def masks_for(photo, prompt):
    if photo not in prepared:
        img = Image.open(os.path.join(src_dir, photo)).convert("RGB")
        prepared[photo] = (img, session.prepare_image(img))
    img, prep = prepared[photo]
    return img, prep.predict(sam_prompt=prompt)


for item_id, s in specs.items():
    if only and item_id not in only:
        continue
    img0 = Image.open(os.path.join(src_dir, s["photo"]))
    W, H = img0.size
    x0, y0, x1, y1 = s["box"]
    box = [x0 * W, y0 * H, x1 * W, y1 * H]
    prompt = [{"type": "rectangle", "label": 0, "data": box}]
    prompt += [{"type": "point", "label": 1, "data": [x * W, y * H]} for x, y in s.get("pos", [])]
    prompt += [{"type": "point", "label": 0, "data": [x * W, y * H]} for x, y in s.get("neg", [])]
    img, masks = masks_for(s["photo"], prompt)
    rgb = np.array(img)

    # Le masque qui couvre le plus de surface sans déborder du cadre
    inside = np.zeros((H, W), bool)
    inside[int(box[1]):int(box[3]), int(box[0]):int(box[2])] = True
    best, best_area = None, -1
    for m in masks:
        a = np.array(m.convert("L")) > 127
        area, spill = a.sum(), (a & ~inside).sum()
        if spill < 0.04 * max(area, 1) and area > best_area:
            best, best_area = a, area
    if best is None:
        best = np.array(masks[0].convert("L")) > 127

    m = best.astype(np.uint8) * 255
    # garder la plus grande zone, puis boucher les trous
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 1:
        keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        m = np.where(lab == keep, 255, 0).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    filled = m.copy()
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(filled, cnts, -1, 255, -1)
    holes = cv2.subtract(filled, m)
    if s.get("fill", True) and holes.any():
        bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
        bgr = cv2.inpaint(bgr, cv2.dilate(holes, np.ones((5, 5), np.uint8)), 7, cv2.INPAINT_TELEA)
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        m = filled
    # bord adouci
    alpha = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3), np.uint8)), (5, 5), 0)
    rgba = np.dstack([rgb, alpha])
    ys, xs = np.where(alpha > 20)
    cut = Image.fromarray(rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    # format des cases du site : 10:13, centré, petite marge
    w, h = cut.size
    pad = int(max(w, h) * 0.05)
    Wc = max(w + 2 * pad, int((h + 2 * pad) * 10 / 13))
    Hc = int(Wc * 13 / 10)
    canvas = Image.new("RGBA", (Wc, Hc), (0, 0, 0, 0))
    canvas.paste(cut, ((Wc - w) // 2, (Hc - h) // 2))
    if canvas.height > 1000:
        canvas = canvas.resize((round(canvas.width * 1000 / canvas.height), 1000), Image.LANCZOS)
    canvas.save(os.path.join(out_dir, item_id + ".png"), optimize=True)
    print(f"{item_id}: {len(masks)} masque(s), trous bouchés : {int(holes.any())}")
