"""
Terrains de la génération des parties libres (fil MODE LIBRE, Thomas 2026-12-20) : pour chaque carte peinte
(carte de base « avalune_0 » et variations art/export/cartes/avalune_N), les cases (biome, ressource, centre) et
leurs voisines, calculées comme dans le jeu (src/render/carte.ts : frontière d'au moins 14 points, ou pont).
Écrit src/data/terrains.json. À relancer quand une carte ou une variation change :  python3 scripts/terrains.py
"""
import json, os
from collections import Counter
import numpy as np
from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORT = os.path.join(RACINE, "art", "export")
ids = np.array(Image.open(os.path.join(EXPORT, "regions.png"))).astype(int)
H, W = ids.shape

bord = Counter()
for a, c in [(ids[:, :-1], ids[:, 1:]), (ids[:-1, :], ids[1:, :])]:
    m = (a > 0) & (c > 0) & (a != c)
    for x, y in zip(a[m], c[m]):
        bord[(int(min(x, y)) - 1, int(max(x, y)) - 1)] += 1


def voisines(n, ponts):
    v = [set() for _ in range(n)]
    for (x, y), k in bord.items():
        if k >= 14:
            v[x].add(y); v[y].add(x)
    for px, py in ponts:
        s = set()
        for dy in range(-14, 15):
            for dx in range(-14, 15):
                X, Y = round(px + dx), round(py + dy)
                if 0 <= X < W and 0 <= Y < H and ids[Y, X] > 0:
                    s.add(int(ids[Y, X]) - 1)
        for i in s:
            v[i] |= s - {i}
    return [sorted(x) for x in v]


def terrain(dossier, cle):
    fiches = json.load(open(os.path.join(dossier, "regions.json")))
    p = os.path.join(dossier, "ponts.json")
    ponts = json.load(open(p if os.path.exists(p) else os.path.join(EXPORT, "ponts.json")))
    return {
        "cle": cle,
        "cases": [{"b": f["biome"], "r": f["ressource"], "x": round(f["x"]), "y": round(f["y"])} for f in fiches],
        "voisins": voisines(len(fiches), ponts),
    }


sortie = {"_note": "Généré par scripts/terrains.py depuis art/export ; ne pas modifier à la main.", "terrains": [terrain(EXPORT, "avalune_0")]}
for nom in sorted(os.listdir(os.path.join(EXPORT, "cartes"))):
    sortie["terrains"].append(terrain(os.path.join(EXPORT, "cartes", nom), nom))
with open(os.path.join(RACINE, "src", "data", "terrains.json"), "w") as f:
    json.dump(sortie, f, ensure_ascii=False, separators=(",", ":"))
print("terrains :", [t["cle"] for t in sortie["terrains"]])
