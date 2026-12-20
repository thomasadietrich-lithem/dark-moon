"""Dark Moon — lieux nommés posés sur la carte (fil BÂTIMENTS, « Lieux v2 »), exportés pour le jeu.

Tour de Malbuisson, piste C « tour de guet du nord », DÉCIDÉE par Thomas (2026-12-18 : « On va partir sur le C »,
puis « Tu peux pousser la tour de Malbuisson dans la campagne »). Générateurs copiés du fil bâtiments
(/mnt/project-files/batiments/src : lieux.py, rendu_lieux.py et leurs dépendances).

    python3 art/lieux/exporter_lieux.py        → art/export/batiments/lieu_malbuisson.webp + entrée dans batiments.json
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import rendu  # noqa: E402
from geo import Carte  # noqa: E402
from rendu_lieux import RenduLieux  # noqa: E402
import lieux  # noqa: E402

OUT = os.path.join(ICI, "..", "export", "batiments") + "/"
# lieu_final du scénario 1 = (1010, 120) en coordonnées d'atelier ; × 0,8 → (808, 96) sur la carte 1280, région 6, soit (1616, 192) en px sol
# (nom, générateur, région, centre, D de rendu, réduction, agrandissement à l'affichage)
# rayon : disque gardé autour du lieu (part de la demi-largeur du rendu)
LIEUX = [("lieu_malbuisson", lieux.malbuisson, 6, (1616, 192), 6, 1.0, 3.4, 0.36),  # C309 : même taille que la tour abandonnée
         # mission 4 (ÉVÉNEMENTS, 2026-12-19) : la tour abandonnée, affichée à peu près à la taille de la citadelle
         ("lieu_malbuisson_vide", lieux.malbuisson_vide, 6, (1616, 192), 6, 1.0, 3.4, 0.36),
         # C350 (s04 rév. 26) : la tour rénovée, affichée après le bouton « Rénover »
         ("lieu_malbuisson_renovee", lieux.malbuisson_renovee, 6, (1616, 192), 6, 1.0, 3.4, 0.36)]
TAILLE = 140

if __name__ == "__main__":
    carte = Carte("ete")
    meta_path = OUT + "batiments.json"
    meta = json.load(open(meta_path))
    for nom, fn, rid, centre, dr, red, agr, rayon in LIEUX:
        if len(sys.argv) > 1 and nom not in sys.argv[1:]:
            continue
        rendu.D = dr
        carte.ajouts = []
        case = carte.case(rid, TAILLE, centre)
        S = fn(case, 1000 + rid)
        im = RenduLieux(S, "peinte", 0.0).rendre().convert("RGB")
        D = rendu.D
        a = np.asarray(im).astype(float)
        sol = np.asarray(case.sol.resize(im.size, Image.LANCZOS).convert("RGB")).astype(float)
        # le lieu seul : on ignore le léger grain du rendu loin du centre (disque fondu autour du lieu)
        alpha = np.clip((ndimage.gaussian_filter(np.abs(a - sol).sum(-1), 1.2) - 14) / 22, 0, 1)
        H, W = alpha.shape
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.hypot(xx - W / 2, yy - H / 2) / (W / 2)
        alpha = alpha * np.clip((rayon - r) / 0.08, 0, 1)
        alpha = ndimage.binary_opening(alpha > 0.05, iterations=1) * alpha
        rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
        ys, xs = np.nonzero(alpha > 0.02)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        out = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")
        out = out.resize((max(1, round(out.width * red)), max(1, round(out.height * red))), Image.LANCZOS)
        q = np.array(out)
        q[q[..., 3] < 4] = 0
        Image.fromarray(q, "RGBA").save(OUT + nom + ".webp", quality=75, method=6, alpha_quality=65)
        lum = [[round((case.x0 + x) / 2, 1), round((case.y0 + y - z * rendu.TILT) / 2, 1), s] for x, y, z, s in S.lumieres]
        w, h = (x1 - x0) / D / 2, (y1 - y0) / D / 2
        cx, cy = (case.x0 + x0 / D) / 2 + w / 2, (case.y0 + y0 / D) / 2 + h / 2
        meta["images"][nom] = {"x": round(cx - w * agr / 2, 2), "y": round(cy - h * agr / 2, 2),
                               "w": round(w * agr, 2), "h": round(h * agr, 2), "lumieres": lum}
        print(nom, meta["images"][nom]["x"], meta["images"][nom]["y"], out.size)
    json.dump(meta, open(meta_path, "w"), indent=0)
