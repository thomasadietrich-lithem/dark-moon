"""D176 (Thomas 2026-12-26 : « augmenter de 25 % la taille de tous les bâtiments sans provoquer de chaos ») :
contrôle automatique des chevauchements, sans rendu (génération seule).

    DM_GROW=1.25 [CARTE_VAR=…] python3 art/batiments/controle_taille.py <citadelle>   → résumé JSON sur stdout

Par scène : emprise de chaque bâtiment (rectangle tourné w × l), puis surfaces (px de sol 2560) de
bâtiment sur bâtiment, sur l'eau, sur une route peinte, hors de la région, dans la colonne du picto, sur un champ."""
import json, math, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
from exporter import TYPE, TAILLE
PICTO_DX, PICTO_HAUT, PICTO_BAS = 12, 32, 10
_carte = None


def emprise(o, T):
    im = Image.new("L", (T, T), 0)
    ca, sa = math.cos(o["ang"]), math.sin(o["ang"])
    w, l = o["w"] / 2, o["l"] / 2
    pts = [(o["x"] + u * ca - v * sa, o["y"] + u * sa + v * ca) for u, v in ((-w, -l), (w, -l), (w, l), (-w, l))]
    ImageDraw.Draw(im).polygon(pts, fill=1)
    return np.asarray(im).astype(bool)


def controler(tache):
    global _carte
    from geo import Carte
    from scene import GENERATEURS
    import scene2  # noqa: F401
    from scipy import ndimage
    rid, typ, N, nom = tache
    if _carte is None:
        _carte = Carte("ete")
    _carte.ajouts = []
    case = _carte.case(rid, TAILLE)
    g = 1000 + rid
    routes = case.masque_routes(4, avec_ajouts=False)
    S = GENERATEURS[typ](case, N, g, caserne=0) if typ == "citadelle" else GENERATEURS[typ](case, N, g)
    T = case.T
    bats = [o for o in S.objets if o["type"] == "bat"]
    tot = np.zeros((T, T), np.int16)
    for o in bats:
        tot += emprise(o, T)
    champs = np.zeros((T, T), bool)
    for sorte, msk, _ in S.sols:
        if sorte in ("champ",):
            champs |= np.asarray(msk) > 0
    occ = tot > 0
    reg = ndimage.binary_dilation(case.M, iterations=3)
    yy, xx = np.mgrid[0:T, 0:T]
    fx, fy = case.carte.info[rid]["x"] * 2 - case.x0, case.carte.info[rid]["y"] * 2 - case.y0
    e = ((xx - fx) / (PICTO_DX * 2)) ** 2 + ((yy - (fy - (PICTO_HAUT - PICTO_BAS))) / (PICTO_HAUT + PICTO_BAS)) ** 2
    picto = e < 1
    # enceintes de la citadelle : points du mur hors de la région (dilatée de 3 px)
    mur = 0
    for o in S.objets:
        if o["type"] == "enceinte":
            for k in range(360):
                a = k / 360 * 2 * math.pi
                X, Y = int(o["x"] + o["r"] * math.cos(a)), int(o["y"] + o["r"] * math.sin(a))
                if not (0 <= X < T and 0 <= Y < T) or not reg[Y, X]:
                    mur += 1
    r = {"nom": nom, "mur_hors": mur, "n_bat": len(bats), "surface": int(occ.sum()),
         "bat_bat": int((tot > 1).sum()), "eau": int((occ & case.eau).sum()), "route": int((occ & routes).sum()),
         "hors_region": int((occ & ~reg).sum()), "picto": int((occ & picto).sum()), "champ": int((occ & champs).sum())}
    return r


if __name__ == "__main__":
    cit = int(sys.argv[1])
    var = os.environ.get("CARTE_VAR", "")
    info = json.load(open((var or os.path.join(ICI, "..", "export") + "/") + "regions.json"))
    taches = [(r["id"], TYPE[r["ressource"]], N, f"case{r['id']}_{N}") for r in info if r["ressource"] in TYPE and r["id"] != cit for N in (1, 2, 3)]
    if not var:
        taches += [(cit, "citadelle", (C, M, 5), f"citadelle_{C}_{M}") for C in (1, 2, 3, 4, 5) for M in (0, 1, 2, 3, 4, 5)]
        for autre in [int(x) for x in os.environ.get("CITADELLES_EN_PLUS", "").split(",") if x.strip()]:
            taches += [(autre, "citadelle", (C, M), f"cit{autre}_{C}_{M}") for C in (1, 2, 3) for M in (0, 1, 2, 3, 4, 5)]
    with ProcessPoolExecutor(max_workers=int(os.environ.get("JOBS", "4"))) as ex:
        res = list(ex.map(controler, taches))
    json.dump(res, sys.stdout, ensure_ascii=False)
    # D176 : contrôle BLOQUANT (seuils absolus, px de sol 2560) : sortie 1 si une scène dépasse
    SEUILS = {"bat_bat": 30, "eau": 30, "route": 40, "hors_region": 12, "mur_hors": 0}
    mauvais = [(x["nom"], k, x[k]) for x in res for k, s_ in SEUILS.items() if x[k] > s_]
    print(f"\n{len(res)} scènes, {len(mauvais)} dépassements", file=sys.stderr)
    for m in mauvais[:40]:
        print("  ", *m, file=sys.stderr)
    sys.exit(1 if mauvais else 0)
