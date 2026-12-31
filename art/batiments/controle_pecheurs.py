"""D352, D364 : contrôle bloquant ; sur chaque région de Pêcheurs, le hameau (cabanes, pilotis) est du côté de la
citadelle la plus proche (DM_CITADELLE=18,12,…, comme à l'export). Lancer depuis art/batiments (ou un bac à sable)."""
import sys, os, math
sys.path.insert(0, os.getcwd())
import numpy as np
import scene2  # noqa
from geo import Carte
from scene import GENERATEURS
if len(sys.argv) > 1:
    os.environ["DM_CITADELLE"] = sys.argv[1]
c = Carte("ete"); defauts = 0
for rid, inf in c.info.items():
    if inf.get("ressource") not in ("peche", "poisson"):
        continue
    for N in (1, 2, 3):
        case = c.case(rid, 340)
        cit = scene2._vers_citadelle(case)
        if cit is None:
            print("DM_CITADELLE manquant"); sys.exit(2)
        S = GENERATEURS["peche"](case, N, 1000 + rid)
        maisons = [o for o in S.objets if o["type"] in ("bat", "pilotis")]
        if not maisons:
            print(f"région {rid} niveau {N} : AUCUNE cabane"); defauts += 1; continue
        hx, hy = np.mean([o["x"] for o in maisons]), np.mean([o["y"] for o in maisons])
        ys, xs = np.nonzero(case.eau & case.M)
        lx, ly = (xs.mean(), ys.mean()) if len(xs) else (case.cx, case.cy)
        dl = math.hypot(lx - cit[0], ly - cit[1])
        # D364 : chaque cabane, pas seulement leur moyenne (le 30/12, les villages secondaires passaient inaperçus)
        loin = sum(math.hypot(o["x"] - cit[0], o["y"] - cit[1]) >= dl for o in maisons)
        ok = loin == 0
        print(f"région {rid} niveau {N} : {len(maisons)} cabanes, {'du côté de la citadelle' if ok else f'{loin} DU MAUVAIS CÔTÉ'}")
        defauts += not ok
print("Pêcheurs :", "tout est du côté de la citadelle." if not defauts else f"{defauts} défaut(s).")
sys.exit(1 if defauts else 0)
