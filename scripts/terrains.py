"""
Terrains de la génération des parties libres (fil MODE LIBRE, Thomas 2026-12-20) : pour chaque carte peinte
(carte de base « avalune_0 » et variations art/export/cartes/avalune_N), les cases (biome, ressource, centre) et
leurs voisines, calculées comme dans le jeu (src/render/carte.ts) : depuis C471 (plus de barques, Thomas 2026-12-21),
on passe d'une case de terre à l'autre par une frontière d'au moins 14 points HORS DE L'EAU, ou par un pont ; un lac
touche les cases de sa rive (pêche), sans relier les rives entre elles (le moteur ne traverse jamais un lac).
Écrit src/data/terrains.json. À relancer quand une carte ou une variation change :  python3 scripts/terrains.py
"""
import hashlib, json, os
from collections import Counter
import numpy as np
from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORT = os.path.join(RACINE, "art", "export")
# D379 (Thomas, 2026-12-31) : îles des parties libres (art/export/iles) ; plaine_3_libre = la plaine de la campagne 2, huit régions changées
ILES_LIBRES = ["plaine_3_libre"]


def charger(regions):
    global ids, H, W, paires
    ids = np.array(Image.open(regions)).astype(int)
    H, W = ids.shape
    paires = [(ids[:, :-1], ids[:, 1:]), (ids[:-1, :], ids[1:, :])]


# frontières entre cases : toutes (voisinage, rive d'un lac) et par paires de points
charger(os.path.join(EXPORT, "regions.png"))


def voisines(n, ponts, eau, lacs):
    bord, terre = Counter(), Counter()
    for k, (a, c) in enumerate(paires):
        m = (a > 0) & (c > 0) & (a != c)
        sec = (eau[:, :-1] < 76) & (eau[:, 1:] < 76) if k == 0 else (eau[:-1, :] < 76) & (eau[1:, :] < 76)
        for x, y, s in zip(a[m], c[m], sec[m]):
            cle = (int(min(x, y)) - 1, int(max(x, y)) - 1)
            bord[cle] += 1
            if s:
                terre[cle] += 1
    v = [set() for _ in range(n)]
    voisin = [set() for _ in range(n)]
    for (x, y), k in bord.items():
        voisin[x].add(y); voisin[y].add(x)
        # rive d'un lac : la case de terre touche le lac (jamais lac contre lac)
        if k >= 14 and (x in lacs) != (y in lacs):
            v[x].add(y); v[y].add(x)
    for (x, y), k in terre.items():
        if k >= 14 and x not in lacs and y not in lacs:
            v[x].add(y); v[y].add(x)
    for px, py in ponts:
        s = set()
        for dy in range(-14, 15):
            for dx in range(-14, 15):
                X, Y = round(px + dx), round(py + dy)
                if 0 <= X < W and 0 <= Y < H and ids[Y, X] > 0:
                    s.add(int(ids[Y, X]) - 1)
        terres = [a for a in s if a not in lacs]   # pont sur un chenal : relie aussi deux rives qui ne se touchent pas (comme carte.ts)
        for a in s:
            for b in s:
                if a < b and (b in voisin[a] or len(terres) == 2) and a not in lacs and b not in lacs:
                    v[a].add(b); v[b].add(a)
    return [sorted(x) for x in v]


def terrain(dossier, cle, ile=False):
    regions = os.path.join(dossier if ile else EXPORT, "regions.png")
    charger(regions)
    fiches = json.load(open(os.path.join(dossier, "regions.json")))
    p = os.path.join(dossier, "ponts.json")
    ponts = json.load(open(p if os.path.exists(p) else os.path.join(EXPORT, "ponts.json")))
    e = os.path.join(dossier, "carte_eau.png")
    eau = np.array(Image.open(e if os.path.exists(e) else os.path.join(EXPORT, "carte_eau.png")).convert("L")).astype(int)
    lacs = {i for i, f in enumerate(fiches) if f["biome"] == "lac"}
    # empreinte des fichiers lus : le test « terrains » vérifie qu'on a relancé ce script après un changement de carte
    h = hashlib.sha1()
    for f in (regions, os.path.join(dossier, "regions.json"), p if os.path.exists(p) else os.path.join(EXPORT, "ponts.json"), e if os.path.exists(e) else os.path.join(EXPORT, "carte_eau.png")):
        h.update(open(f, "rb").read())
    return {
        "cle": cle,
        **({"ile": cle} if ile else {}),
        "empreinte": h.hexdigest()[:16],
        "cases": [{"b": f["biome"], "r": f["ressource"], "x": round(f["x"]), "y": round(f["y"])} for f in fiches],
        "voisins": voisines(len(fiches), ponts, eau, lacs),
    }


sortie = {"_note": "Généré par scripts/terrains.py depuis art/export ; ne pas modifier à la main.", "terrains": [terrain(EXPORT, "avalune_0")]}
for nom in sorted(os.listdir(os.path.join(EXPORT, "cartes"))):
    sortie["terrains"].append(terrain(os.path.join(EXPORT, "cartes", nom), nom))
for nom in ILES_LIBRES:
    sortie["terrains"].append(terrain(os.path.join(EXPORT, "iles", nom), nom, True))
with open(os.path.join(RACINE, "src", "data", "terrains.json"), "w") as f:
    json.dump(sortie, f, ensure_ascii=False, separators=(",", ":"))
print("terrains :", [t["cle"] for t in sortie["terrains"]])
