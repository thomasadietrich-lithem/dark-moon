"""Moon Crown — ruines des bâtiments détruits (validées par Thomas le 2026-12-22 : « Ok pour moi, mais attention
aux collisions avec les autres éléments, la superposition avec les pictogrammes »).

Pour chaque image de bâtiment de case à ressource (caseR_N), rend la même scène (même case, même graine) puis la
ruine : murs cassés de même plan et de même couleur, toits tombés, poutres, gravats, champs et prés brûlés.
Le sol en cendres reste celui du jeu (filtre de cendre) : la ruine ne déborde jamais du bâtiment intact.
Sécurités : rien hors de la région de la case, rien dans la colonne du picto (picto de ressource, picto « en
cendres », compte des jours).

    python3 art/batiments/exporter_ruines.py [noms...]
      → art/export/batiments/caseR_N.webp (intact refait sur la carte actuelle, pour que ruine et intact coïncident)
        art/export/batiments/caseR_N_ruine.webp + ruines.json (x, y, w, h en unités de carte, fumees = foyers de fumée)
    INTACT=0 : ne réécrit pas les images intactes (la ruine peut alors ne pas tomber pile sur l'ancien bâtiment).
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
from exporter import OUT, TYPE, TAILLE  # noqa: E402

PICTO_DX, PICTO_HAUT, PICTO_BAS = 12, 32, 10      # colonne du picto, en unités de carte (1280 × 720)
_carte = None


def _alpha(im, case):
    from scipy import ndimage
    a = np.asarray(im.convert("RGB")).astype(float)
    sol = np.asarray(case.sol.resize(im.size, Image.LANCZOS).convert("RGB")).astype(float)
    al = np.clip((np.abs(a - sol).sum(-1) - 6) / 18, 0, 1)
    return np.maximum(al, ndimage.maximum_filter(al, 3) * 0.6), a


def _ecrire(a, al, box, nom):
    x0, x1, y0, y1 = box
    rgba = np.dstack([a, al * 255]).astype(np.uint8)[y0:y1, x0:x1]
    o = Image.fromarray(rgba, "RGBA")
    o = o.resize((max(1, round(o.width * .75)), max(1, round(o.height * .75))), Image.LANCZOS)
    q = np.array(o); q[q[..., 3] < 4] = 0
    Image.fromarray(q, "RGBA").save(OUT + nom + ".webp", quality=75, method=6, alpha_quality=65)


def rendre(tache):
    global _carte
    import rendu, ruines
    from geo import Carte
    from scene import GENERATEURS
    import scene2  # noqa: F401
    from scipy import ndimage
    rid, typ, N, nom = tache
    if _carte is None:
        _carte = Carte("ete")
    D = rendu.D
    g = 1000 + rid

    def scene():
        _carte.ajouts = []
        c = _carte.case(rid, TAILLE)
        return c, GENERATEURS[typ](c, N, g)

    case, S = scene()
    im = rendu.Rendu(S, "peinte", 0.0).rendre().convert("RGB")
    al, a = _alpha(im, case)
    ys, xs = np.nonzero(al > .02)
    if len(xs) == 0:
        return nom, None
    box = (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1)

    case2, S2 = scene()
    brule = ruines.ruiner(S2, g)
    fumees = [(o["x"], o["y"]) for o in S2.objets if o["type"] == "mur"]
    im2 = ruines.RenduRuine(S2, "peinte", 0.0).rendre().convert("RGB")
    case3, S3 = scene(); ruines.ruiner(S3, g); S3.objets = []
    nu = np.asarray(ruines.RenduRuine(S3, "peinte", 0.0).rendre().convert("RGB")).astype(float)
    obj = ndimage.gaussian_filter((np.abs(np.asarray(im2).astype(float) - nu).sum(-1) > 30).astype(float), 1)
    im2 = ruines.assombrir(im2, brule, D, np.clip(obj * 1.5, 0, 1))
    al2, a2 = _alpha(im2, case2)
    # sécurités : dans la région, jamais plus loin que le bâtiment intact, jamais dans la colonne du picto
    reg = np.kron(ndimage.binary_dilation(case.M, iterations=2).astype(float), np.ones((D, D)))[:al2.shape[0], :al2.shape[1]]
    dedans = ndimage.maximum_filter(al, 7 * D) > .02
    yy, xx = np.mgrid[0:al2.shape[0], 0:al2.shape[1]]
    fx, fy = (case.carte.info[rid]["x"] * 2 - case.x0) * D, (case.carte.info[rid]["y"] * 2 - case.y0) * D
    # autour du picto : la ruine s'efface en douceur (reste 35 %) pour que le picto et le compte des jours se lisent
    cy_ = fy - (PICTO_HAUT - PICTO_BAS) * D
    ry_ = (PICTO_HAUT + PICTO_BAS) * D
    e = ((xx - fx) / (PICTO_DX * 2 * D)) ** 2 + ((yy - cy_) / ry_) ** 2
    picto = np.clip((1.35 - e) / .7, 0, 1)
    # la ruine ne porte que ses murs, poutres, gravats et champs brûlés : ailleurs le sol est celui du jeu (cendre)
    champs = np.zeros(case2.M.shape, float)
    for sorte, msk, _ in S2.sols:
        if sorte in ("champ", "paturage", "potager"):
            champs = np.maximum(champs, (np.asarray(msk) > 0).astype(float))
    champs = ndimage.gaussian_filter(np.kron(champs, np.ones((D, D))), D * .8)[:al2.shape[0], :al2.shape[1]]
    garde = np.clip(np.maximum(ndimage.gaussian_filter(obj, D * .6) * 1.8, champs), 0, 1)
    al2 = al2 * garde * reg * dedans * (1 - .65 * picto)
    if os.environ.get("INTACT", "1") == "1":
        _ecrire(a, al, box, nom)
    _ecrire(a2, al2, box, nom + "_ruine")
    # 3 foyers de fumée au plus, en unités de carte, hors de la colonne du picto
    fu = []
    for x, y in fumees:
        X, Y = (case.x0 + x) / 2, (case.y0 + y) / 2
        if abs(X - case.carte.info[rid]["x"]) < PICTO_DX and case.carte.info[rid]["y"] - PICTO_HAUT < Y < case.carte.info[rid]["y"] + PICTO_BAS:
            continue
        if all((X - u) ** 2 + (Y - v) ** 2 > 225 for u, v in fu):
            fu.append((round(X, 1), round(Y, 1)))
    x0, x1, y0, y1 = box
    pos = {"x": round(float((case.x0 + x0 / D) / 2), 2), "y": round(float((case.y0 + y0 / D) / 2), 2),
           "w": round(float((x1 - x0) / D / 2), 2), "h": round(float((y1 - y0) / D / 2), 2)}
    lum = [[round(float((case.x0 + x) / 2), 1), round(float((case.y0 + y - z * rendu.TILT) / 2), 1), s_] for x, y, z, s_ in S.lumieres]
    return nom, dict(pos, fumees=[[float(u), float(v)] for u, v in fu[:3]], intact=dict(pos, lumieres=lum))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    var = os.environ.get("CARTE_VAR", "")
    info = json.load(open((var or os.path.join(ICI, "..", "export") + "/") + "regions.json"))
    taches = [(r["id"], TYPE[r["ressource"]], N, f"case{r['id']}_{N}") for r in info if r.get("ressource") in TYPE for N in (1, 2, 3)]
    if var:          # variation : seulement les cases dont la ressource change (comme exporter.py)
        base = {r["id"]: r.get("ressource") for r in json.load(open(os.path.join(ICI, "..", "export", "regions.json")))}
        taches = [t for t in taches if base.get(t[0]) != next(r.get("ressource") for r in info if r["id"] == t[0])]
    if len(sys.argv) > 1:
        taches = [t for t in taches if t[3] in sys.argv[1:]]
    # D364 : variante d'une case pour une autre citadelle (pêcheurs du côté de la citadelle du chapitre) : DM_SUFFIXE=_c5
    if os.environ.get("DM_SUFFIXE"):
        taches = [t[:3] + (t[3] + os.environ["DM_SUFFIXE"],) for t in taches]
    p = OUT + "ruines.json"
    res = json.load(open(p)) if os.path.exists(p) else {}
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) - 1)) as ex:
        for nom, m in ex.map(rendre, taches):
            if m:
                res[nom] = m; print(nom, m, flush=True)
    if os.environ.get("INTACT", "1") == "1":       # les images intactes ont été refaites : leur place aussi
        pb = OUT + "batiments.json"
        bj = json.load(open(pb))
        for nom, m in res.items():
            if nom in bj["images"] and "intact" in m:
                bj["images"][nom] = m["intact"]
        json.dump(bj, open(pb, "w"), ensure_ascii=False, indent=0)
    json.dump({k: {c: v for c, v in m.items() if c != "intact"} for k, m in res.items()}, open(p, "w"), indent=1)
