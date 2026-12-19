"""Routes que chaque groupe peint ajoute pour rejoindre le réseau (chemin_vers_sortie), en coordonnées de carte 1280 × 720.
Le jeu s'en sert pour que les pistes vers la citadelle (C175) suivent ces chemins au lieu d'en tracer un second.

    python3 art/batiments/routes_groupes.py <citadelle>   → art/export/routes_groupes.json
"""
import json, os, sys
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
from exporter import TYPE  # noqa: E402

if __name__ == "__main__":
    from geo import Carte
    from scene import GENERATEURS
    import scene2  # noqa: F401
    cit = int(sys.argv[1])
    info = json.load(open(os.path.join(ICI, "..", "export", "regions.json")))
    carte = Carte("ete")
    out = {}
    taches = [(r["id"], TYPE[r["ressource"]], N, f"case{r['id']}_{N}") for r in info if r["ressource"] in TYPE and r["id"] != cit for N in (1, 2, 3)]
    sortie = os.path.join(ICI, "..", "export", "routes_groupes.json")
    var = os.environ.get("CARTE_VAR", "")
    if var:
        # variation d'une carte (fil CARTE) : seulement les cases dont la ressource change
        base = {r["id"]: r["ressource"] for r in info}
        vinfo = {r["id"]: r["ressource"] for r in json.load(open(var + "regions.json"))}
        taches = [(r, TYPE[vinfo[r]], N, f"case{r}_{N}") for r in sorted(vinfo) if vinfo[r] in TYPE and vinfo[r] != base[r] and r != cit for N in (1, 2, 3)]
        sortie = var + "routes_groupes.json"
    for rid, typ, N, nom in taches:
        carte.ajouts = []
        case = carte.case(rid, 340)
        try:
            GENERATEURS[typ](case, N, 1000 + rid)
        except Exception as e:  # un groupe qui échoue ne bloque pas les autres
            print(nom, "erreur", e, flush=True)
            continue
        out[nom] = [[[round(x / 2, 1), round(y / 2, 1)] for x, y in r[::2] + [r[-1]]] for r in carte.ajouts]
        print(nom, len(out[nom]), flush=True)
    json.dump(out, open(sortie, "w"))
