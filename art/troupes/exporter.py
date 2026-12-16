import math
"""Images du combat pour le jeu (fil troupes validé par Thomas le 2026-12-16 : « implémente »).

Un homme seul par type (debout, en frappe, à terre) et le porteur de chaque type (6 images, l'étendard ondule),
dessinés par art/troupes/troupes.py (copie de troupes/src/escouades.py). Chaque image est rognée ; l'ancre est le pied.

    python3 art/troupes/exporter.py
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from troupes import Escouade  # noqa: E402

OUT = "art/export/troupes/"
U = 24
TYPES = ["milice", "soldats", "chevaliers", "morts", "betes", "brigands", "engeance"]
os.makedirs(OUT, exist_ok=True)
meta = {"u": U, "images": {}}


def garder(nom, im, anc):
    bb = im.getbbox()
    if not bb:
        return
    im = im.crop(bb)
    im.save(OUT + nom + ".webp", "WEBP", quality=80, method=6)
    meta["images"][nom] = {"w": im.width, "h": im.height, "ax": round(anc[0] - bb[0], 1), "ay": round(anc[1] - bb[1], 1)}


NP = 16
for t in TYPES:
    e = Escouade(t, force=1, u=U)
    e.membres, e.n = [(0.0, 0.0)], 1
    garder(f"{t}_homme0", *e.rendre(vivants={0}, porteur=False))
    garder(f"{t}_homme1", *e.rendre(vivants={0}, attaque={0: 1.0}, porteur=False))
    garder(f"{t}_mort", *e.rendre(vivants=set(), morts={0: 0.55}, porteur=False))
    e.membres, e.n = [], 0
    # 16 images par tour (Thomas, 2026-12-16 : les chouettes de l'étendard étaient saccadées avec 6)
    for k in range(NP):
        garder(f"{t}_porteur{k}", *e.rendre(vivants=set(), phase=k * 2 * math.pi / NP, porteur=True))
json.dump(meta, open(OUT + "troupes.json", "w"), indent=1)
print(len(meta["images"]), "images", sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, "Ko")
