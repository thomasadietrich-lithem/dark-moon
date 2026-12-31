"""Dark Moon — groupes revus après les retours de Thomas (2026-12-16 soir) :
pêcheurs (structures sur l'eau, gel prévu, vie sur la glace), scierie (plusieurs clairières),
briqueterie (anneaux autour de chaque bassin), carrière (activité qui grandit vraiment).
"""
import math
import random

import numpy as np
from scipy import ndimage

from geo import tache
from scene import ECH, GROW, GENERATEURS, Scene, _lumieres_communes, point_ancre


# ======================= pêcheurs =======================
def _vers_citadelle(case):
    """D352 (Thomas, 30/12 : « on va construire du côté de la citadelle, et pas de l'autre côté dans la brume ») :
    position de la citadelle dans la fenêtre de la case (DM_CITADELLE, posé par l'export), sinon le centre de l'île."""
    import os
    # D364 : plusieurs citadelles possibles (une par chapitre, « 18,12,27 ») : la plus proche de la case
    ids = [int(v) for v in os.environ.get("DM_CITADELLE", "").split(",") if v.strip() and int(v) in case.carte.info]
    if not ids:
        return None
    pts = [(case.carte.info[i]["x"] * 2 - case.x0, case.carte.info[i]["y"] * 2 - case.y0) for i in ids]
    return min(pts, key=lambda p: (p[0] - case.cx) ** 2 + (p[1] - case.cy) ** 2)



def _peche_pilotis(S, case, N, lac, libre, d_in, hiver):
    """D352 : hameau sur pilotis le long d'une passerelle qui part de la rive et s'avance dans le lac, en coude,
    cabanes de tailles et d'angles différents de part et d'autre, halle au bout ; barques amarrées et au travail."""
    r = S.r("pilotis")
    T = case.T
    terre = case.terre
    d_terre = ndimage.distance_transform_edt(~terre) if terre.any() else None
    # départ : l'eau au ras de la rive, du côté où la terre de la région est la plus large
    ys, xs = np.nonzero(lac & (d_in > 1) & (d_in < 4))
    cit = _vers_citadelle(case)
    if cit is not None and len(xs):
        k = int(np.argmin(np.hypot(xs - cit[0], ys - cit[1])))          # la rive tournée vers la citadelle
    elif d_terre is not None and len(xs):
        dens = ndimage.uniform_filter(terre.astype(float), 41)
        k = int(np.argmax(dens[ys, xs] + r.random() * 0.01))
    else:
        k = r.randrange(len(xs)) if len(xs) else 0
    if not len(xs):
        return S
    x, y = float(xs[k]), float(ys[k])
    gy, gx = np.gradient(d_in)
    a = math.atan2(gy[int(y), int(x)], gx[int(y), int(x)])          # vers le large
    pas = 7.5 * ECH
    n_cab = [2, 4, 6][N - 1]
    posees, cote = [], 1
    chemin = [(x, y)]
    for i in range(3 + n_cab):
        a += r.uniform(-0.45, 0.45)
        nx_, ny_ = x + math.cos(a) * pas, y + math.sin(a) * pas
        xi, yi = int(nx_), int(ny_)
        if not (0 <= xi < T and 0 <= yi < T and lac[yi, xi] and d_in[yi, xi] > 3):
            a += 1.2 * cote
            continue
        S.obj("ponton", x, y, ang=math.atan2(ny_ - y, nx_ - x), l=math.hypot(nx_ - x, ny_ - y), gele=hiver)
        x, y = nx_, ny_
        chemin.append((x, y))
        if i >= 1 and len(posees) < n_cab:
            ab = a + cote * (math.pi / 2 + r.uniform(-0.35, 0.35))
            dd = r.uniform(6, 8.5) * ECH
            hx, hy = x + math.cos(ab) * dd, y + math.sin(ab) * dd
            hxi, hyi = int(hx), int(hy)
            if 0 <= hxi < T and 0 <= hyi < T and lac[hyi, hxi]:
                S.obj("ponton", x, y, ang=ab, l=dd - 3 * ECH, gele=hiver)
                w, l = r.uniform(6, 8) * ECH, r.uniform(8, 10.5) * ECH
                S.obj("pilotis", hx, hy, ang=ab + r.uniform(-0.5, 0.5), w=w, l=l, h=r.uniform(3.8, 4.8) * ECH)
                case.prendre(hx, hy, 6 * ECH)
                posees.append(dict(x=hx, y=hy, ang=ab))
                if len(posees) % 2:
                    S.lumieres.append((hx, hy, 3, "lanterne"))
            cote = -cote
    # la halle aux poissons au bout de la passerelle
    S.obj("pilotis", x, y, ang=a, w=9 * ECH, l=12 * ECH, h=5 * ECH)
    case.prendre(x, y, 8 * ECH)
    posees.append(dict(x=x, y=y, ang=a))
    S.lumieres.append((x, y, 4, "feu"))
    S.fumees.append((x, y, 7))
    S.gens([2, 3, 5][N - 1], chemin[len(chemin) // 2], r, rayon=3 * ECH)
    eau = libre if hiver else lac
    # barques : amarrées le long de la passerelle, et d'autres au large qui pêchent
    for i in range([3, 6, 9][N - 1]):
        for _ in range(40):
            if i % 3 == 0:
                cx_, cy_ = chemin[r.randrange(len(chemin))]
                a2, d2 = r.uniform(0, 6.28), r.uniform(4, 7) * ECH
            else:
                o = posees[r.randrange(len(posees))]
                cx_, cy_ = o["x"], o["y"]
                a2, d2 = r.uniform(0, 6.28), r.uniform(14, 40) * ECH
            bx, by = cx_ + math.cos(a2) * d2, cy_ + math.sin(a2) * d2
            bxi, byi = int(bx), int(by)
            if 0 <= bxi < T and 0 <= byi < T and eau[byi, bxi] and d_in[byi, bxi] > 4 and all(math.hypot(bx - o["x"], by - o["y"]) > 6 * ECH for o in posees):
                S.obj("barque", bx, by, ang=r.uniform(0, 6.28), derive=None if i % 3 == 0 else r.random(), rame=(i % 3 == 1))
                break
    pl = np.argwhere(lac & (d_in > 7))
    for i in range([1, 2, 4][N - 1] if not hiver and len(pl) else 0):
        yy, xx = pl[r.randrange(len(pl))]
        S.obj("filet", float(xx), float(yy), r=5 + 1.5 * N, ang=r.uniform(0, 6.28), phase=r.random())
    bord = np.argwhere(lac & (d_in > 2) & (d_in < 12))
    for i in range([3, 6, 10][N - 1]):
        if len(bord):
            yy, xx = bord[r.randrange(len(bord))]
            S.obj("nasse", float(xx), float(yy))
    for i in range([1, 2, 3][N - 1]):
        if len(bord):
            yy, xx = bord[r.randrange(len(bord))]
            S.obj("parc_poissons", float(xx), float(yy), ang=math.atan2(gy[yy, xx], gx[yy, xx]), l=9 + 2 * N)
    return S



def peche(case, N, g):
    """Les cabanes se posent là où l'eau reste libre l'hiver (calque de glace de la carte) :
    la même disposition sert toute l'année, et l'hiver la pêche continue sur la glace."""
    S = Scene(case, N, g)
    hiver = case.carte.saison == "hiver"
    lab_e, n_e = ndimage.label(case.eau & case.M)
    if n_e:
        tailles = ndimage.sum(lab_e > 0, lab_e, range(1, n_e + 1))
        lac = lab_e == (1 + int(np.argmax(tailles)))
    else:
        lac = case.eau & case.M
    libre = lac & ~case.glace                  # eau qui ne gèle jamais : rives, trous d'eau libre
    if libre.sum() < 30:
        libre = lac
    glace = lac & case.glace
    d_libre = ndimage.distance_transform_edt(~libre)
    d_lac = ndimage.distance_transform_edt(~lac)          # hors du lac : distance à la rive
    d_in = ndimage.distance_transform_edt(lac)            # dans le lac : distance à la rive
    rive = case.terre & (d_lac > 2) & (d_lac < 7)
    ys, xs = np.nonzero(rive)
    if lac.sum() > 400 and (len(xs) < 40 or lac.sum() > 0.85 * (case.M & ~case.hors).sum() if hasattr(case, "hors") else lac.sum() > 0.85 * case.M.sum()):
        # D352 (Thomas, 30/12 : « je les vois absolument pas ») : un lac qui couvre toute sa région (D322) n'a pas de rive
        # à lui ; le hameau se bâtit alors sur pilotis, au milieu de l'eau, relié par des passerelles
        return _peche_pilotis(S, case, N, lac, libre, d_in, hiver)
    if len(xs) == 0:
        return S
    # ancre : la rive la plus proche de l'eau libre, du côté du centre de l'île
    cit = _vers_citadelle(case)
    if cit is not None:          # D352 : la rive du côté de la citadelle, jamais de l'autre côté dans la brume
        sc = -d_libre[ys, xs] * 0.3 - np.hypot(xs - cit[0], ys - cit[1]) * 0.5
    else:
        sc = -d_libre[ys, xs] * 1.0 - np.hypot(xs - case.cx, ys - case.cy) * 0.05
    k = int(np.argmax(sc))
    ax, ay = float(xs[k]), float(ys[k])
    # D364 (Thomas, 31/12 : « les cabanes de pêcheurs sont sur la rive opposée ») : aucune cabane plus loin de la
    # citadelle que le milieu du lac (marge de 8 px pour la cabane elle-même)
    if cit is not None:
        ly_, lx_ = np.nonzero(lac)
        d_lac_cit = math.hypot(lx_.mean() - cit[0], ly_.mean() - cit[1])
        cote_cit = lambda x, y: math.hypot(x - cit[0], y - cit[1]) < d_lac_cit - 8
    else:
        cote_cit = lambda x, y: True
    gy, gx = np.gradient(d_lac)
    n_cab = [2, 4, 7][N - 1]
    posees = []
    for i in np.argsort(np.hypot(xs - ax, ys - ay)):
        if len(posees) >= n_cab:
            break
        x, y = float(xs[i]), float(ys[i])
        if any(math.hypot(x - o["x"], y - o["y"]) < 15 for o in posees) or not cote_cit(x, y):
            continue
        nx, ny = gx[int(y), int(x)], gy[int(y), int(x)]
        n = math.hypot(nx, ny) or 1
        nx, ny = nx / n, ny / n
        recul = 3 + 6 * ((len(posees) * 7) % 3) / 2          # pas tous alignés sur la rive
        if case.libre(x + nx * recul, y + ny * recul, 6.5, marge=1):
            a_ = math.atan2(ny, nx) + S.r(f"cab{len(posees)}").uniform(-0.35, 0.35)
            posees.append(S.bat(x + nx * recul, y + ny * recul, 7, 9 + (len(posees) % 3), a_, 4.5, toit="pignon", mat="cabane"))
    # autres villages de pêcheurs le long des rives : 0, 2 puis 4 (chacun 2 à 3 cabanes, un ponton)
    rv = S.r("villages")
    centres = [(ax, ay)]
    villages = []
    ordre = list(range(len(xs)))
    rv.shuffle(ordre)
    if cit is not None:          # D364 : les autres villages aussi, seulement sur la moitié du lac tournée vers la citadelle
        ordre = [i for i in ordre if cote_cit(xs[i], ys[i])]
    for i in ordre:
        if len(villages) >= [0, 2, 4][N - 1]:
            break
        x, y = float(xs[i]), float(ys[i])
        if min(math.hypot(x - cx_, y - cy_) for cx_, cy_ in centres) < 55 or d_libre[int(y), int(x)] > 25:
            continue
        cab = []
        for j in np.argsort(np.hypot(xs - x, ys - y))[:200]:
            if len(cab) >= 2 + len(villages) % 2:
                break
            hx, hy = float(xs[j]), float(ys[j])
            if any(math.hypot(hx - o["x"], hy - o["y"]) < 13 for o in cab + posees) or not cote_cit(hx, hy):
                continue
            nx, ny = gx[int(hy), int(hx)], gy[int(hy), int(hx)]
            n = math.hypot(nx, ny) or 1
            nx, ny = nx / n, ny / n
            rec = 3 + 3 * (len(cab) % 2)
            if case.libre(hx + nx * rec, hy + ny * rec, 6.5, marge=1):
                a_ = math.atan2(ny, nx) + rv.uniform(-0.35, 0.35)
                cab.append(S.bat(hx + nx * rec, hy + ny * rec, 7, 9 + len(cab) % 2, a_, 4.5, toit="pignon", mat="cabane"))
        if not cab:
            continue
        centres.append((x, y))
        villages.append(cab)
        o = cab[0]
        a = o["ang"] + math.pi
        S.obj("ponton", o["x"], o["y"], ang=a, l=12, gele=hiver)
        S.lumieres.append((o["x"] + math.cos(a) * 16, o["y"] + math.sin(a) * 16, 3, "lanterne"))
        if hiver:
            S.obj("barque", o["x"] + math.cos(o["ang"] + 1.3) * 7, o["y"] + math.sin(o["ang"] + 1.3) * 7, ang=o["ang"], retournee=True)
        for c in cab:
            for _ in range(15):
                aa, rr = rv.uniform(0, 6.28), rv.uniform(8, 12)
                px_, py_ = c["x"] + rr * math.cos(aa), c["y"] + rr * math.sin(aa)
                if case.libre(px_, py_, 3, marge=1):
                    S.obj("sechoir", px_, py_, ang=c["ang"])
                    case.prendre(px_, py_, 3)
                    break
        for a_, b_ in zip(cab, cab[1:]):
            S.sentier((a_["x"], a_["y"]), (b_["x"], b_["y"]), 1.3, rv)
        S.fumees.append((cab[-1]["x"], cab[-1]["y"], 6))
        S.lumieres.append((cab[0]["x"] + 3, cab[0]["y"] + 3, 2, "feu"))
        S.gens(2, (x, y), rv, rayon=10)
    eau_pts = lambda m: np.argwhere(m)
    r = S.r("eau")
    # pontons vers l'eau libre, le dernier porte une cabane sur pilotis au niveau III
    for j, o in enumerate(posees[: [1, 2, 3][N - 1]]):
        a = o["ang"] + math.pi
        L = [14, 18, 22][N - 1]
        S.obj("ponton", o["x"], o["y"], ang=a, l=L, gele=hiver)
        bout = (o["x"] + math.cos(a) * (L + 5), o["y"] + math.sin(a) * (L + 5))
        S.lumieres.append((bout[0], bout[1], 3, "lanterne"))
        if N >= 3 and j == 0:
            S.obj("pilotis", bout[0], bout[1], ang=a, w=7 * ECH, l=9 * ECH, h=4 * ECH)
    # parcs à poissons (rangées de pieux en V dans l'eau peu profonde) et nasses
    bord = libre & (d_in > 2) & (d_in < 12)
    pts = eau_pts(bord)
    for i in range([1, 2, 3][N - 1]):
        if not len(pts):
            break
        y, x = pts[r.randrange(len(pts))]
        gyi, gxi = np.gradient(d_in)
        a = math.atan2(gyi[y, x], gxi[y, x])
        S.obj("parc_poissons", float(x), float(y), ang=a, l=9 + 2 * N)
    for i in range([2, 5, 9][N - 1]):
        if not len(pts):
            break
        y, x = pts[r.randrange(len(pts))]
        S.obj("nasse", float(x), float(y))
    # filets tendus entre des flotteurs, au large
    large = (libre if hiver else lac) & (d_in > 7)
    pl = eau_pts(large)
    for i in range([1, 2, 4][N - 1] if not hiver else 0):
        if not len(pl):
            break
        y, x = pl[r.randrange(len(pl))]
        S.obj("filet", float(x), float(y), r=5 + 1.5 * N, ang=r.uniform(0, 6.28), phase=r.random())
    # barques : sur l'eau l'été (animées), tirées sur la rive l'hiver
    rb = S.r("barques")
    nb = [1, 3, 5][N - 1]
    for i in range(nb):
        if hiver:
            o = posees[i % len(posees)] if posees else None
            if o:
                a = o["ang"]
                S.obj("barque", o["x"] + math.cos(a + 1.3) * 7, o["y"] + math.sin(a + 1.3) * 7, ang=a, retournee=True)
        elif len(pl):
            y, x = pl[rb.randrange(len(pl))]
            S.obj("barque", float(x), float(y), ang=rb.uniform(0, 6.28), derive=rb.random(), rame=i % 2 == 0)
            if i < N:
                S.lumieres.append((float(x), float(y), 1, "lanterne"))
    # séchoirs, fumoir
    rs = S.r("sechoirs")
    for o in posees[: [1, 2, 4][N - 1]]:
        for _ in range(20):
            a, rr = rs.uniform(0, 6.28), rs.uniform(9, 14)
            x, y = o["x"] + rr * math.cos(a), o["y"] + rr * math.sin(a)
            if case.libre(x, y, 3, marge=1):
                S.obj("sechoir", x, y, ang=o["ang"])
                case.prendre(x, y, 3)
                break
    if N >= 2 and posees:
        f = S.annexes(1, (posees[0]["x"], posees[0]["y"]), posees[0]["ang"], S.r("fumoir"), [(8, 8, 6)], 12, 26, mat="fumoir")
        for o in f:
            S.fumees.append((o["x"], o["y"], 8))
    # l'hiver : trous dans la glace, abris de toile, traîneaux, pêcheurs assis
    if hiver and glace.any():
        dg = ndimage.distance_transform_edt(glace)
        pg = np.argwhere(glace & (dg > 4) & (d_lac < 40))
        rg = S.r("glace")
        for i in range([3, 6, 10][N - 1]):
            if not len(pg):
                break
            y, x = pg[rg.randrange(len(pg))]
            S.obj("trou_glace", float(x), float(y))
            S.obj("gens", float(x) + 2.2, float(y) + 0.8, ang=0, habit=rg.randrange(5), metier="peche")
            if i % 3 == 1:
                S.obj("abri_glace", float(x) - 3, float(y) - 2)
            if i % 4 == 2:
                S.obj("traineau", float(x) + 4, float(y) + 3, ang=rg.uniform(0, 3))
        if posees:          # un sentier battu dans la neige vers les trous
            y, x = pg[0] if len(pg) else (ay, ax)
            S.sentier((posees[0]["x"], posees[0]["y"]), (float(x), float(y)), 1.2, rg)
    for a, b in zip(posees, posees[1:]):
        if math.hypot(a["x"] - b["x"], a["y"] - b["y"]) < 30:
            S.sentier((a["x"], a["y"]), (b["x"], b["y"]), 1.3, r)
    sortie = S.chemin_vers_sortie((posees[0]["x"], posees[0]["y"]), S.r("chemin")) if posees else []
    for cab in villages:          # chaque village rejoint le réseau (autour de l'eau, jamais dedans)
        S.chemin_vers_sortie((cab[0]["x"], cab[0]["y"]), S.r(f"chv{cab[0]['x']:.0f}"))
    S.gens([2, 5, 9][N - 1], (ax, ay), S.r("gens"), rayon=22)
    _lumieres_communes(S, S.r("lum"), (ax, ay), sortie)
    return S


# ======================= scierie =======================
def scierie(case, N, g):
    """Plusieurs clairières : la principale (scierie, maisons) et des coupes de plus en plus nombreuses
    reliées par des sentiers de débardage."""
    S = Scene(case, N, g)
    T = case.T
    dx, dy = case.vers_centre
    rng = S.r("ancre")
    ax, ay = point_ancre(case, rng, prefer=(case.cx + dx * 50, case.cy + dy * 50), marge=26)
    ang = math.atan2(dy, dx) + rng.uniform(-0.4, 0.4)
    R = [18, 26, 32][N - 1]
    clair = tache(T, ax, ay, R, random.Random(g * 3), bosses=6, amp=0.3) & case.M
    S.sols.append(("clairiere", clair, {}))
    inner = ndimage.binary_erosion(clair, iterations=3)
    S.bat(ax, ay, 8, 12, ang, 5, mat="bucheron")
    batis = [((9, 18, 5), "scierie", "appentis")] if N >= 2 else []
    batis += [((8, 11, 5), "maison", "pignon")] if N >= 2 else []
    batis += [((10, 22, 7), "scierie", "pignon"), ((8, 11, 5), "maison", "pignon"), ((7, 10, 4), "maison", "pignon")] if N >= 3 else []
    for k, (dims, mat, toit) in enumerate(batis):
        S.annexes(1, (ax, ay), ang, S.r(f"bat{k}"), [dims], 10, R - 4, mat=mat, toit=toit, masque=inner)
    # coupes satellites
    rc = S.r("coupes")
    coupes = []
    for k in range([0, 2, 4][N - 1]):
        for _ in range(80):
            a = rc.uniform(0, 6.28)
            rr = rc.uniform(R + 16, R + 46)
            x, y = ax + rr * math.cos(a), ay + rr * math.sin(a)
            if 0 <= x < T and 0 <= y < T and case.terre[int(y), int(x)] and case.dbord[int(y), int(x)] > 12 and \
                    all(math.hypot(x - c[0], y - c[1]) > 26 for c in coupes):
                rr_ = rc.uniform(9, 14)
                m = tache(T, x, y, rr_, random.Random(g * 17 + k), bosses=5, amp=0.35) & case.M
                S.sols.append(("clairiere", m, {}))
                coupes.append((x, y, rr_, m))
                S.sentier((ax, ay), (x, y), 1.8, rc)
                break
    for x, y, rr_, m in coupes:
        S.obj("tas_bois", x + rc.uniform(-3, 3), y + rc.uniform(-3, 3), ang=rc.uniform(0, 3))
        for _ in range(int(rr_ * 1.2)):
            px, py = x + rc.uniform(-rr_, rr_), y + rc.uniform(-rr_, rr_)
            if m[int(min(T - 1, max(0, py))), int(min(T - 1, max(0, px)))]:
                S.obj("souche", px, py)
        S.obj("gens", x + 2, y + 1, ang=0, habit=rc.randrange(5), metier="bois")
        S.obj("gens", x - 2, y + 2, ang=0, habit=rc.randrange(5), metier="bois")
        S.obj("charrette", x + 4, y - 2, ang=rc.uniform(0, 3), plein="bois")
    if N >= 3:
        for k in range(2):
            for _ in range(40):
                x, y = rc.uniform(0, T), rc.uniform(0, T)
                if inner[int(y), int(x)] and case.libre(x, y, 5, masque=inner):
                    S.obj("meule_charbon", x, y)
                    S.fumees.append((x, y, 3))
                    S.lumieres.append((x, y, 1, "braise"))
                    case.prendre(x, y, 5)
                    break
    rt = S.r("tas")
    for i in range([2, 5, 9][N - 1]):
        for _ in range(40):
            x, y = rt.uniform(0, T), rt.uniform(0, T)
            if inner[int(y), int(x)] and case.libre(x, y, 3.5, masque=inner, marge=0):
                S.obj("tas_bois", x, y, ang=ang + rt.uniform(-.3, .3))
                case.prendre(x, y, 3.5)
                break
    for i in range([8, 16, 26][N - 1]):
        for _ in range(30):
            x, y = rt.uniform(0, T), rt.uniform(0, T)
            if clair[int(y), int(x)] and case.libre(x, y, 1.6, masque=clair, marge=0):
                S.obj("souche", x, y)
                break
    sortie = S.chemin_vers_sortie((ax, ay), S.r("chemin"))
    S.gens([2, 6, 11][N - 1], (ax, ay), S.r("gens"), rayon=R * 0.9, metier="bois")
    _lumieres_communes(S, S.r("lum"), (ax, ay), sortie)
    S.fumees.append((ax, ay, 7))
    return S


# ======================= briqueterie =======================
def briqueterie(case, N, g):
    """Chaque bassin exploité est entouré de ses anneaux de briques à sécher, au-delà de sa berge rouge.
    Niveau N : N bassins exploités, et le premier porte N anneaux."""
    S = Scene(case, N, g)
    trous = case.trous_d_eau()
    trous.sort(key=lambda t: math.hypot(t[0] - case.cx, t[1] - case.cy) - t[2] * 2)
    if not trous:
        trous = [(case.cx, case.cy, 8, None)]
    for t in trous:          # aucun bassin n'est recouvert, exploité ou non
        if t[3] is not None:
            case.prendre_masque(ndimage.binary_dilation(t[3], iterations=int(t[2] * 0.6) + 6))
    exploites = trous[: min(N, len(trous))]
    rings = []
    for j, (tx, ty, tr, tm) in enumerate(exploites):
        berge = tr * 1.45 + 7
        n_ann = max(1, N - j)
        for k in range(n_ann):
            R = berge + 2 + k * 6.5
            n = int(2 * math.pi * R / 5.5)
            for i in range(n):
                a = i / n * 2 * math.pi + k * 0.35
                if (i + k) % 6 == 5:          # passages pour les brouettes
                    continue
                x, y = tx + R * math.cos(a), ty + R * math.sin(a)
                if case.libre(x, y, 1.9, marge=1):
                    S.obj("briques", x, y, ang=a + math.pi / 2, haut=1 + (i % 2))
                    rings.append((x, y))
        for i in range([2, 3, 4][N - 1]):          # mottes d'argile tirées du bassin
            a = random.Random(g + j * 7 + i).uniform(0, 6.28)
            S.obj("tas_argile", tx + (berge - 2) * math.cos(a), ty + (berge - 2) * math.sin(a))
        for _ in range(2 + N):
            a = random.Random(g + j * 13 + _).uniform(0, 6.28)
            S.obj("gens", tx + (berge + 1) * math.cos(a), ty + (berge + 1) * math.sin(a), ang=0, habit=_ % 5, metier="argile")
    for x, y in rings:
        case.prendre(x, y, 2.2)
    tx, ty, tr, _ = exploites[0]
    ang = S.r("ang").uniform(0, 3.14)
    Rb = tr * 1.45 + 7 + N * 6.5 + 10
    hangar = S.annexes(1, (tx, ty), ang, S.r("hangar"), [(8, 16, 5)], Rb, Rb + 16, mat="hangar", toit="appentis")
    fours = []
    for k in range([1, 2, 3][N - 1]):
        fours += S.annexes(1, (tx, ty), ang, S.r(f"four{k}"), [(9, 9, 6)], Rb, Rb + 20, toit="four", mat="four")
    for f in fours:
        S.lumieres.append((f["x"], f["y"] + 3, 2, "four"))
        S.fumees.append((f["x"], f["y"], 9))
        for i in range(3):
            S.obj("briques", f["x"] + 7 + i * 2.2, f["y"] + 5, ang=0, haut=2)
    if N >= 2:
        S.annexes(1, (tx, ty), ang, S.r("maison"), [(8, 12, 5)], Rb, Rb + 24, mat="maison")
    if N >= 3:
        S.annexes(2, (tx, ty), ang, S.r("hangar2"), [(9, 18, 6), (8, 11, 5)], Rb, Rb + 30, mat="hangar", toit="appentis")
    centre = (hangar[0]["x"], hangar[0]["y"]) if hangar else (tx, ty + Rb)
    sortie = S.chemin_vers_sortie(centre, S.r("chemin"))
    S.gens([2, 5, 9][N - 1], centre, S.r("gens"), rayon=18, metier="argile")
    _lumieres_communes(S, S.r("lum"), centre, sortie)
    return S


# ======================= carrière =======================
def carriere(case, N, g):
    """Niveau I : un petit front de taille. II : fosse en gradins, rampe, chèvre de levage, chantier de taille.
    III : deux fosses, deux grues à roue, loge des tailleurs, charrettes et traîneaux de blocs."""
    S = Scene(case, N, g)
    T = case.T
    top = case.sommet_plateau()
    rng = S.r("ancre")
    ax, ay = point_ancre(case, rng, masque=top, marge=20)
    fosses = [(ax, ay, [12, 20, 26][N - 1], N + 1)]
    if N >= 3:
        for _ in range(60):
            a, rr = rng.uniform(0, 6.28), rng.uniform(36, 50)
            x, y = ax + rr * math.cos(a), ay + rr * math.sin(a)
            if 0 <= x < T and 0 <= y < T and top[int(y), int(x)] and ndimage.distance_transform_edt(top)[int(y), int(x)] > 14:
                fosses.append((x, y, 14, 2))
                break
    for k, (fx, fy, R, prof) in enumerate(fosses):
        marches = []
        for j in range(prof):
            rr = R * (1 - j / (prof + 0.6))
            marches.append(tache(T, fx, fy, rr, random.Random(g * 5 + j + 10 * k), amp=0.16) & top)
        S.sols.append(("fosse", marches, {}))
        case.prendre_masque(marches[0])
        for i in range(prof * 2):          # ouvriers au fond et sur les gradins
            a = (i / (prof * 2)) * 6.28
            rr = R * (0.25 + 0.5 * (i % 2))
            S.obj("gens", fx + rr * math.cos(a), fy + rr * math.sin(a) * 0.8, ang=0, habit=i % 5, metier="pierre")
        for i in range(prof):
            a = 0.6 + i * 1.7
            S.obj("blocs", fx + R * 0.5 * math.cos(a), fy + R * 0.45 * math.sin(a), ang=a, n=1)
    ang = rng.uniform(0, 3.14)
    R = fosses[0][2]
    rb = S.r("blocs")
    for i in range([3, 9, 16][N - 1]):
        for _ in range(40):
            a, rr = rb.uniform(0, 6.28), rb.uniform(R + 4, R + 18)
            x, y = ax + rr * math.cos(a), ay + rr * math.sin(a)
            if case.libre(x, y, 2.5, masque=top, marge=1):
                S.obj("blocs", x, y, ang=ang + rb.uniform(-.3, .3), n=1 + rb.randrange(3))
                case.prendre(x, y, 2.5)
                break
    # stocks de pierre taillée : des rangées de blocs empilés, de plus en plus nombreuses
    rs = S.r("stocks")
    for i in range([2, 6, 12][N - 1]):
        for _ in range(60):
            a, rr = rs.uniform(0, 6.28), rs.uniform(R + 6, R + 30)
            x, y = ax + rr * math.cos(a), ay + rr * math.sin(a)
            if case.libre(x, y, 4.5, masque=top, marge=1):
                S.obj("stock", x, y, ang=ang + rs.choice([0, 1.57]), nx=2 + rs.randrange(2) + (N >= 3), ny=2 + rs.randrange(2),
                      nz=1 + (N >= 2) + (N >= 3 and rs.random() < 0.5))
                case.prendre(x, y, 4.5)
                break
    loge = S.annexes(1, (ax, ay), ang, S.r("loge"), [(8, 12, 5)], R + 14, R + 26, mat="pierre", masque=top)
    if N >= 2:
        S.obj("chevre", ax + R * 0.8, ay - R * 0.55, ang=ang, h=12)
        S.annexes(1, (ax, ay), ang, S.r("atelier"), [(9, 16, 5)], R + 12, R + 30, mat="pierre", toit="appentis", masque=top)
        S.obj("charrette", ax - R - 5, ay + 3, ang=ang, plein="tonneaux")
    if N >= 3:
        for k, (fx, fy, Rf, _) in enumerate(fosses):
            a = ang + k * 2.6
            gx_, gy_ = fx + (Rf + 2) * math.cos(a), fy + (Rf + 2) * math.sin(a)
            S.obj("grue", gx_, gy_, ang=a + math.pi, h=16)
            case.prendre(gx_, gy_, 6)
        S.annexes(1, (ax, ay), ang, S.r("loge2"), [(10, 20, 7)], R + 14, R + 34, mat="pierre", masque=top)
        S.annexes(1, (ax, ay), ang, S.r("maison"), [(8, 11, 5)], R + 16, R + 40, mat="maison", masque=top)
        for i in range(3):
            S.obj("traineau", ax + R + 6 + i * 4, ay + R * 0.3 + i * 2, ang=ang, charge="bloc")
        if len(fosses) > 1:
            S.sentier((ax, ay), fosses[1][:2], 2.2, rng)
    dep = (loge[0]["x"], loge[0]["y"]) if loge else (ax, ay)
    S.sentier(dep, (ax + R * 0.7, ay), 2.0, rng)          # rampe d'accès à la fosse
    sortie = S.chemin_vers_sortie(dep, S.r("chemin"))
    S.gens([2, 6, 11][N - 1], (ax, ay), S.r("gens"), rayon=R + 16, metier="pierre")
    _lumieres_communes(S, S.r("lum"), dep, sortie)
    return S


# ======================= citadelle =======================
def citadelle(case, N, g, caserne=1):
    """Couches qui alternent depuis la tour centrale : mur, maisons, mur, maisons, mur, maisons…
    Deux niveaux indépendants : N = (C, M). C (1 à 3) = nombre d'enceintes, leur hauteur et leurs tours.
    M (1 à 5) = nombre de maisons ; elles remplissent les cours de l'intérieur vers l'extérieur,
    et débordent hors du dernier mur quand les cours sont pleines. Citadelle haute + peu de maisons
    = cours vides."""
    C, M = N[:2] if isinstance(N, tuple) else (min(3, (N + 1) // 2), N)
    # C320 (Thomas, 2026-12-19 21 h 14) : citadelle sur 5 niveaux, N = (L, M, 5). Les niveaux impairs ajoutent une
    # enceinte (1, 3, 5 -> 1, 2, 3 murs, comme les anciens niveaux I a III) ; les niveaux pairs renforcent les murs
    # existants (plus hauts, plus de tours, donjon plus grand) : la croissance est plus progressive.
    renfort = 0
    if isinstance(N, tuple) and len(N) == 3:
        L = max(1, min(5, C))
        C = (L + 1) // 2
        renfort = 1 if L % 2 == 0 else 0
    S = Scene(case, max(1, M), g)
    T = case.T
    rng = S.r("ancre")
    rm = case.masque_routes(9, avec_ajouts=False)
    proche = ndimage.distance_transform_edt(~rm)
    zone = case.terre & (proche > 30 * GROW) & (proche < 40 * GROW)
    if zone.sum() < 50:
        zone = case.terre
    # D176 bis (Thomas 2026-12-27 : « la citadelle, l'âge 5, on a perdu les maisons ») : le centre est choisi pour que
    # la plus grande citadelle (3 enceintes) tienne dans la case sans resserrer ses cours ; même centre à tous les âges
    besoin = 12 * GROW + 30 * GROW * 2 + 5
    if GROW != 1:
        large = case.terre & (case.dbord >= besoin)
        if (large & zone).sum() >= 4:
            zone = large & zone
        elif large.sum() >= 1:
            zone = large
    ax, ay = point_ancre(case, rng, masque=zone, prefer=(case.cx, case.cy), marge=0 if GROW != 1 else 2)
    PAS = 30 * GROW                            # largeur d'une couche (mur + cour de maisons) ; D176 : suit la taille
    # D176 : l'enceinte extérieure reste dans la case (jamais sur la case voisine) : on resserre les couches s'il le faut
    lim = min(case.dbord[int(ay), int(ax)], 999) - 4
    if C > 1 and 12 * GROW + PAS * (C - 1) > lim:
        PAS = max(18.0, (lim - 12 * GROW) / (C - 1))
    murs = [12 * GROW + PAS * k for k in range(C)]    # rayons des enceintes
    h_mur = 4 + 1.4 * C + 0.9 * renfort
    portes = [0.2 + math.pi * 0.5, 0.2 + math.pi * 1.25, 0.2 + math.pi * 1.85]
    S.sols.append(("cour", tache(T, ax, ay, murs[0] + 1, rng, amp=0.03) & case.terre, {"sorte": "pave"}))
    for k, R in enumerate(murs):
        ext = k == len(murs) - 1
        S.obj("enceinte", ax, ay, r=R, ang=0.1 * k, h=h_mur + (C - 1 - k) * 1.2, n=7 + 3 * k + C + 2 * renfort,
              h_tour=h_mur + 4 + C + (C - 1 - k) + 1.5 * renfort, portes=portes if k else portes[:1])
        for a in portes if k else portes[:1]:
            S.lumieres.append((ax + R * math.cos(a), ay + R * math.sin(a) + 1, 3, "torche"))
        if ext:
            S.lumieres += [(ax + R * math.cos(a), ay + R * math.sin(a), h_mur + 2, "brasero")
                           for a in np.linspace(0.4, 6.68, 3 + C + renfort, endpoint=False)]
    case.prendre(ax, ay, murs[0] + 3)
    S.bat(ax, ay - 1, 9 + 0.8 * C + 0.4 * renfort, 9 + 0.8 * C + 0.4 * renfort, 0, 20 + 4 * C + 2 * renfort, toit="cone", mat="donjon")
    # rues : une rue en anneau au milieu de chaque cour, puis hors les murs
    anneaux = [R + PAS / 2 for R in murs] + [murs[-1] + (14 + 16 * j) * GROW for j in range(3)]
    # combien d'anneaux faut-il pour loger les maisons de ce niveau ?
    # M = 0 : pas encore de Maisons, les cours sont vides (Thomas, 2026-12-18 : bâtir les Maisons doit se voir)
    # M = 1 : le camp de départ, quelques maisons éparses (Thomas, 2026-12-18 13 h 46 : « on comprend que c'est le camp »)
    n_maisons = [0, 5, 26, 40, 58, 80][M]
    cap, n_ann = 0, 0
    for i, rr in enumerate(anneaux):
        cap += int(2 * 2 * math.pi * rr / (13 * GROW) * 0.7)
        n_ann = i + 1
        if cap >= n_maisons and i >= C - 1:
            break
    anneaux = anneaux[:n_ann]
    rues = []
    for rr in anneaux:
        seg = []
        for k in range(121):
            a = k / 120 * 2 * math.pi
            x, y = ax + rr * math.cos(a), ay + rr * math.sin(a)
            ok = 0 <= int(x) < T and 0 <= int(y) < T and case.terre[int(y), int(x)] and case.dbord[int(y), int(x)] > 4
            if ok:
                seg.append((x, y))
            else:
                if len(seg) > 3:
                    rues.append(seg)
                seg = []
        if len(seg) > 3:
            rues.append(seg)
    for sg in rues:
        S.chemins.append((sg, 6.0))
        case.prendre_masque(_trace(T, sg, 3.2))
    # les cours entre les murs sont pavées de terre battue
    for R in murs[1:]:
        S.sols.append(("cour", tache(T, ax, ay, R - 1, rng, amp=0.0) & ~tache(T, ax, ay, R - PAS + 3, rng, amp=0.0) & case.terre,
                       {"sorte": "terre"}))
    # rues qui passent par les portes
    radiales = []
    for a in portes[: 1 + min(2, C)]:
        pts = [(ax + t * math.cos(a), ay + t * math.sin(a)) for t in range(int(murs[0]) - 1, int(anneaux[-1]) + 4, 2)]
        pts = [p for p in pts if 0 <= int(p[0]) < T and 0 <= int(p[1]) < T and case.terre[int(p[1]), int(p[0])]]
        if len(pts) > 3:
            S.chemins.append((pts, 6.0))
            case.prendre_masque(_trace(T, [p for p in pts if all(abs(math.hypot(p[0] - ax, p[1] - ay) - R) > 4 for R in murs)], 3.2))
            radiales.append(a)
    S.chemin_vers_sortie((ax + anneaux[-1] * math.cos(portes[0]), ay + anneaux[-1] * math.sin(portes[0])), rng)
    # caserne dans la première cour (ou hors les murs si une seule enceinte)
    a_c = 0.2 + math.pi * 0.05
    rc = murs[0] + 9
    cx_, cy_ = ax + rc * math.cos(a_c), ay + rc * math.sin(a_c)
    # caserne RETIRÉE (Thomas, 2026-12-16 : « Retire la caserne. ») : le jeu appelle citadelle(..., caserne=0)
    if caserne > 0:
        S.bat(cx_, cy_, 5, 8 + 2 * caserne, a_c + math.pi / 2, 5, mat="caserne")
        for i in range(2 + 2 * caserne):
            S.obj("gens", cx_ - 3 + (i % 3) * 2, cy_ + 5 + (i // 3) * 2, ang=0, habit=4, metier="soldat")
    # maisons : de l'intérieur vers l'extérieur, rangées le long de chaque rue
    rh = S.r("maisons")
    posees = 0
    for i_r, rr0 in enumerate(anneaux):
        for cote in (-1, 1):
            rr = rr0 + cote * 8.4
            if any(abs(rr - R) < 6.5 for R in murs):
                continue
            a = rh.uniform(0, 6.28)
            parcours = 0.0
            while parcours < 2 * math.pi and posees < n_maisons:
                l = 7 + rh.uniform(0, 2.5)
                pas = (l * ECH + 3.2 + (6 if rh.random() < 0.22 else 0)) / rr
                if M == 1:
                    pas *= 3.2  # camp : maisons espacées autour de la tour
                a += pas
                parcours += pas
                if any(abs((a - p + math.pi) % (2 * math.pi) - math.pi) < 9 / rr for p in radiales):
                    continue
                if rh.random() > 0.9:
                    continue
                x, y = ax + rr * math.cos(a), ay + rr * math.sin(a)
                if case.libre(x, y, 2.6 * ECH, marge=0):
                    S.bat(x, y, 6 + rh.uniform(0, 1.5), l, a + math.pi / 2 + rh.uniform(-0.08, 0.08), 4.5 + rh.uniform(0, 1.5),
                          mat="maison", reserve=l * ECH * 0.5)
                    posees += 1
                    if rh.random() < 0.3:
                        S.fumees.append((x, y, 6))
    S.obj("puits_eau", ax + murs[0] + 5, ay - 4)
    S.marcheurs(2 + M, S.r("marche"))
    S.gens([2, 4, 7, 11, 15, 20][M], (ax, ay), rng, rayon=anneaux[-1])
    for sg in rues:
        for p in sg[:: max(5, 16 - 2 * M)]:
            S.lumieres.append((p[0], p[1], 3, "torche"))
            S.obj("poteau", p[0], p[1], sorte="torche")
    return S


def _trace(T, pts, w):
    from PIL import Image, ImageDraw
    im = Image.new("L", (T, T), 0)
    ImageDraw.Draw(im).line(pts, fill=255, width=int(w * 2))
    return np.asarray(im) > 0



def _enclos(S, case, centre, ang, n, rng, lab, k0, taille=(24, 17), allee=5, rmax=4):
    """Pose n enclos rectangulaires clôturés, en damier aligné sur la ferme, du plus proche au plus loin.
    Renvoie les centres posés ; lab reçoit un numéro par enclos."""
    T = case.T
    cx, cy = centre
    ca, sa = math.cos(ang), math.sin(ang)
    L, W = taille
    pu, pv = L + allee, W + allee
    libre = case.terre & ~case.occupe & (case.deau > 3)
    libre &= ~ndimage.binary_dilation(case.masque_routes(8), iterations=1)
    yy, xx = np.mgrid[0:T, 0:T].astype(float)
    du, dv = (xx - cx) * ca + (yy - cy) * sa, -(xx - cx) * sa + (yy - cy) * ca
    cellules = [(i, j) for i in range(-rmax, rmax + 1) for j in range(-rmax, rmax + 1) if (i, j) != (0, 0)]
    cellules.sort(key=lambda c: (abs(c[0]) * pu) ** 2 + (abs(c[1]) * pv) ** 2 + rng.uniform(0, 60))
    poses = []
    for (i, j) in cellules:
        if len(poses) >= n:
            break
        uc, vc = i * pu, j * pv
        m = (np.abs(du - uc) < L / 2) & (np.abs(dv - vc) < W / 2)
        if m.sum() < 0.8 * L * W or (m & ~libre).sum() > 0.04 * m.sum():
            continue
        if (lab[m] > 0).any():
            continue
        k = k0 + len(poses) + 1
        lab[m] = k
        x, y = cx + uc * ca - vc * sa, cy + uc * sa + vc * ca
        poses.append((x, y, k))
    return poses


def elevage(case, N, g):
    """Élevage : une ferme, une grande grange, et des enclos clôturés qui se multiplient avec le niveau."""
    rng = random.Random(g)
    S = Scene(case, N, g)
    T = case.T
    ax, ay = point_ancre(case, rng, prefer=(case.cx, case.cy), marge=34)
    ang = math.atan2(case.vers_centre[1], case.vers_centre[0]) + rng.uniform(-0.3, 0.3)
    ang = round(ang / (math.pi / 2)) * (math.pi / 2) + rng.uniform(-0.25, 0.25)
    ca, sa = math.cos(ang), math.sin(ang)
    cour = tache(T, ax, ay, 15 + 2 * N, rng, amp=0.12)
    S.sols.append(("cour", cour & case.terre, {}))
    case.prendre_masque(cour)
    case.occupe &= ~cour
    # ferme + grange (toujours) + bergerie (II) + étable (III)
    S.bat(ax - sa * 15 * GROW, ay + ca * 15 * GROW, 9, 15, ang, 6, mat="ferme")
    S.bat(ax + sa * 13 * GROW, ay - ca * 13 * GROW, 13, 24, ang, 9, mat="grange", toit="pignon")
    if N >= 2:
        S.bat(ax + ca * 28 * GROW + sa * 6 * GROW, ay + sa * 28 * GROW - ca * 6 * GROW, 8, 20, ang + math.pi / 2, 5, mat="grange", toit="appentis")
    if N >= 3:
        S.bat(ax - ca * 28 * GROW + sa * 6 * GROW, ay - sa * 28 * GROW - ca * 6 * GROW, 9, 18, ang + math.pi / 2, 6, mat="grange", toit="croupe")
    case.prendre(ax, ay, 34)
    rd = S.r("details")
    for j in range(2 + N):
        S.obj("meule_foin", ax + sa * 8 + ca * (15 + 3 * j) + rd.uniform(-1, 1), ay - ca * 8 + sa * (15 + 3 * j))
    S.obj("puits_eau", ax + ca * 9 - sa * 2, ay + sa * 9 + ca * 2)
    S.obj("charrette", ax - ca * 10 * GROW + sa * 3 * GROW, ay - sa * 10 * GROW - ca * 3 * GROW, ang=ang, plein="foin")
    sortie = S.chemin_vers_sortie((ax, ay), S.r("chemin"))
    # enclos : 3, 6, puis 10 autour de la ferme
    lab = np.zeros((T, T), int)
    re = S.r("enclos")
    poses = _enclos(S, case, (ax, ay), ang, [3, 6, 10][N - 1], re, lab, 0)
    # hameaux d'élevage plus loin : 0, 1 puis 2, chacun avec sa grange et ses enclos
    rh = S.r("hameaux")
    for h in range([0, 1, 2][N - 1]):
        for _ in range(150):
            a, rr = rh.uniform(0, 6.28), rh.uniform(70, 110)
            hx, hy = ax + rr * math.cos(a), ay + rr * math.sin(a)
            if 0 < hx < T and 0 < hy < T and case.libre(hx, hy, 14, marge=12) and lab[int(hy), int(hx)] == 0:
                an2 = ang + rh.uniform(-0.3, 0.3)
                c2 = tache(T, hx, hy, 10, rh, amp=0.12) & case.terre
                S.sols.append(("cour", c2, {}))
                case.prendre_masque(c2)
                case.occupe &= ~c2
                S.bat(hx, hy, 11, 18, an2, 7, mat="grange")
                case.prendre(hx, hy, 14)
                p2 = _enclos(S, case, (hx, hy), an2, 2 + h, rh, lab, int(lab.max()), rmax=2)
                poses += p2
                S.sentier((ax, ay), (hx, hy), 2.2, rh)
                S.fumees.append((hx, hy, 6))
                S.lumieres.append((hx, hy + 6, 2, "feu"))
                break
    S.sols.append(("paturage", lab, {}))
    case.prendre_masque(lab > 0)
    # bêtes : une espèce par enclos, 2 à 5 bêtes
    rb = S.r("betes")
    for (x, y, k) in poses:
        sorte = rb.choice(["mouton", "mouton", "vache", "vache", "mouton"])
        ys, xs = np.nonzero(lab == k)
        for _ in range(rb.randrange(2, 4 + N)):
            i = rb.randrange(len(xs))
            S.obj("bete", float(xs[i]), float(ys[i]), sorte=sorte, ang=rb.uniform(0, 6.28))
        S.obj("puits_eau", x, y) if rb.random() < 0.25 else None
    S.gens([2, 4, 7][N - 1], (ax, ay), S.r("gens"), rayon=40)
    S.marcheurs(N, S.r("marche"))
    _lumieres_communes(S, S.r("lum"), (ax, ay), sortie)
    S.fumees.append((ax - sa * 15 * GROW, ay + ca * 15 * GROW, 8))
    return S


GENERATEURS.update({"elevage": elevage, "citadelle": citadelle, "peche": peche, "scierie": scierie, "briqueterie": briqueterie, "carriere": carriere})


# ======================= maisons d'ouvriers (tous les bâtiments de production) =======================
def _lanternes_routes(S, centre, N):
    """Lanternes sur poteaux le long des chemins, près du lieu : plus serrées et plus loin avec le niveau."""
    rayon = 40 + 15 * N
    pas = [16, 12, 9][min(N, 3) - 1]
    cx, cy = centre
    for pts, larg in S.chemins:
        if larg < 2:
            continue
        reste, cote = pas * 0.5, 1
        for p, q in zip(pts, pts[1:]):
            d = math.hypot(q[0] - p[0], q[1] - p[1])
            reste -= d
            if reste <= 0 and math.hypot(p[0] - cx, p[1] - cy) < rayon and 0 <= p[0] < S.case.T and 0 <= p[1] < S.case.T:
                reste = pas
                nx, ny = -(q[1] - p[1]) / (d or 1), (q[0] - p[0]) / (d or 1)
                x, y = p[0] + nx * (larg / 2 + 1.2) * cote, p[1] + ny * (larg / 2 + 1.2) * cote
                cote = -cote
                S.obj("poteau", x, y, sorte="torche")
                S.lumieres.append((x, y, 3, "lanterne"))


def _avec_maisons(gen):
    """Autour de chaque bâtiment de production, des maisons d'ouvriers : 2, 5 puis 9, reliées par des sentiers."""
    def f(case, N, g):
        S = gen(case, N, g)
        bats = [o for o in S.objets if o["type"] == "bat"]
        if not bats:
            return S
        o0 = bats[0]
        rm = S.r("ouvriers")
        dims = [(7, 10, 5), (8, 11, 5.5), (7, 9, 4.5)]
        maisons = S.annexes([2, 5, 9][N - 1], (o0["x"], o0["y"]), o0["ang"], rm, dims, rmin=22, rmax=40 + 8 * N, mat="maison")
        for k, m in enumerate(maisons):
            if not any(case.eau[int(o0["y"] + (m["y"] - o0["y"]) * t / 10), int(o0["x"] + (m["x"] - o0["x"]) * t / 10)]
                       for t in range(11)):
                S.sentier((o0["x"], o0["y"]), (m["x"], m["y"]), 1.3, rm)
            if k % 2 == 0:
                S.fumees.append((m["x"], m["y"], 6))
            S.lumieres.append((m["x"] + 2, m["y"] + 3, 2, "feu"))
        _lanternes_routes(S, (o0["x"], o0["y"]), N)
        return S
    return f


for _k in ("champs", "elevage", "peche", "scierie", "briqueterie", "carriere", "mine"):
    GENERATEURS[_k] = _avec_maisons(GENERATEURS[_k])



# D176 : bâtiments agrandis (DM_GROW ≠ 1) : chaque scène est desserrée à la sortie du générateur
# (exporter.py, exporter_ruines.py et controle_taille.py voient donc exactement la même scène)
if GROW != 1:
    from scene import desserrer as _desserrer

    def _desserre(gen):
        def f(*a, **k):
            S = gen(*a, **k)
            _desserrer(S)
            return S
        return f
    for _k in list(GENERATEURS):
        GENERATEURS[_k] = _desserre(GENERATEURS[_k])
