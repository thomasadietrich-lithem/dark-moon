"""Dark Moon — bâtiments peints de la carte, pour le jeu (orientation A « Maquette peinte », validée par Thomas le
2026-12-16 : « Parfait implémente tout »). Générateur du fil bâtiments (geo.py, scene.py, scene2.py, rendu.py), copié ici.

Pour chaque case à ressource : niveaux I à III ; pour la citadelle : Citadelle I à III × Maisons I à V.
Chaque image = ce que le groupe change sur le sol (bâtiments, champs, cours, chemins, ombres), en RGBA, recadrée.
Les lumières (fenêtres, torches, braseros) sont exportées à part (positions en unités de carte) : le jeu les allume
une à une quand la nuit tombe. Saison : été (l'hiver viendra ensuite).

    python3 art/batiments/exporter.py <citadelle> [tâches...]      → art/export/batiments/*.webp + batiments.json
"""
import json, os, sys, time
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
OUT = (os.environ["CARTE_VAR"] + "batiments/") if os.environ.get("CARTE_VAR") else os.path.join(ICI, "..", "export", "batiments") + "/"
TYPE = {"nourriture": "champs", "elevage": "elevage", "peche": "peche", "bois": "scierie", "argile": "briqueterie",
        "pierre": "carriere", "fer": "mine"}
TAILLE = 340          # fenêtre carrée autour de la case, en px de sol (2560 × 1440)
_carte = None


def rendre(tache):
    global _carte
    import rendu
    from geo import Carte
    from scene import GENERATEURS
    import scene2  # noqa: F401
    rid, typ, N, nom = tache
    if _carte is None:
        _carte = Carte("ete")
    _carte.ajouts = []
    case = _carte.case(rid, TAILLE)
    g = 1000 + rid
    S = GENERATEURS[typ](case, N, g, caserne=0) if typ == "citadelle" else GENERATEURS[typ](case, N, g)
    im = rendu.Rendu(S, "peinte", 0.0).rendre().convert("RGB")
    D = rendu.D
    a = np.asarray(im).astype(float)
    sol = np.asarray(case.sol.resize(im.size, Image.LANCZOS).convert("RGB")).astype(float)
    diff = np.abs(a - sol).sum(-1)
    alpha = np.clip((diff - 6) / 18, 0, 1)
    from scipy import ndimage
    alpha = np.maximum(alpha, ndimage.maximum_filter(alpha, 3) * 0.6)
    rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
    ys, xs = np.nonzero(alpha > 0.02)
    if len(xs) == 0:
        return nom, None
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    # 3 px d'image par unité de carte (assez net au zoom ×4, et la démo reste légère)
    out = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")
    out = out.resize((max(1, round(out.width * 0.75)), max(1, round(out.height * 0.75))), Image.LANCZOS)
    q = np.array(out)
    q[q[..., 3] < 4] = 0          # pixels transparents vidés : l'image se compresse bien mieux
    Image.fromarray(q, "RGBA").save(OUT + nom + ".webp", quality=75, method=6, alpha_quality=65)
    TILT = rendu.TILT
    lum = [[round((case.x0 + x) / 2, 1), round((case.y0 + y - z * TILT) / 2, 1), s] for x, y, z, s in S.lumieres]
    # position en unités de carte (1280 × 720) : 1 unité = 2 px de sol = 2·D px d'image
    return nom, {"x": round((case.x0 + x0 / D) / 2, 2), "y": round((case.y0 + y0 / D) / 2, 2), "w": round((x1 - x0) / D / 2, 2),
                 "h": round((y1 - y0) / D / 2, 2), "lumieres": lum}


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    cit = int(sys.argv[1])
    # D364 : le hameau de pêcheurs se bâtit du côté de la citadelle la plus proche (celle de ce chapitre ou une autre)
    os.environ.setdefault("DM_CITADELLE", ",".join([str(cit)] + [x for x in os.environ.get("CITADELLES_EN_PLUS", "").split(",") if x.strip()]))
    info = json.load(open(os.path.join(ICI, "..", "export", "regions.json")))
    taches = []
    for r in info:
        if r["ressource"] in TYPE and r["id"] != cit:
            for N in (1, 2, 3):
                taches.append((r["id"], TYPE[r["ressource"]], N, f"case{r['id']}_{N}"))
    # C320 (Thomas, 2026-12-20) : citadelle en 5 niveaux, un par âge (N = (L, M, 5))
    for C in (1, 2, 3, 4, 5):
        for M in (0, 1, 2, 3, 4, 5):
            taches.append((cit, "citadelle", (C, M, 5), f"citadelle_{C}_{M}"))
    # citadelles d'autres missions (base posée ailleurs dans l'atelier) : CITADELLES_EN_PLUS=27,… → cit27_C_M
    for autre in [int(x) for x in os.environ.get("CITADELLES_EN_PLUS", "").split(",") if x.strip()]:
        for C in (1, 2, 3):
            for M in (0, 1, 2, 3, 4, 5):
                taches.append((autre, "citadelle", (C, M), f"cit{autre}_{C}_{M}"))
    if len(sys.argv) > 2:
        taches = [t for t in taches if t[3] in sys.argv[2:]]
    var = os.environ.get("CARTE_VAR", "")
    if var:
        # variation d'une carte (fil CARTE) : seulement les cases dont la ressource change, dans <variation>/batiments/
        base = {r["id"]: r["ressource"] for r in json.load(open(os.path.join(ICI, "..", "export", "regions.json")))}
        vinfo = {r["id"]: r["ressource"] for r in json.load(open(var + "regions.json"))}
        taches = [(r, TYPE[vinfo[r]], N, f"case{r}_{N}") for r in sorted(vinfo) if vinfo[r] in TYPE and vinfo[r] != base[r] and r != cit for N in (1, 2, 3)]
    # D364 : variante d'une case pour une autre citadelle (pêcheurs du côté de la citadelle du chapitre) : DM_SUFFIXE=_c5
    if os.environ.get("DM_SUFFIXE"):
        taches = [t[:3] + (t[3] + os.environ["DM_SUFFIXE"],) for t in taches]
    meta_path = OUT + "batiments.json"
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    meta["citadelle"] = cit
    meta.setdefault("images", {})
    t0 = time.time()
    with ProcessPoolExecutor(max_workers=int(os.environ.get("JOBS", "4"))) as ex:
        for nom, m in ex.map(rendre, taches):
            if m:
                meta["images"][nom] = m
            print(nom, round(time.time() - t0), flush=True)
    json.dump(meta, open(meta_path, "w"), indent=0)
