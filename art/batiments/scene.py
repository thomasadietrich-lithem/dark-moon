"""Dark Moon — génération d'un « groupe de bâtiments » sur une case.

Un bâtiment du jeu (Champs, Scierie…) est en réalité un groupe : bâtiment principal, annexes, champs, enclos,
tas, habitants et lumières, posés librement selon la forme de la case et son point d'intérêt.
Même graine = même groupe ; le niveau (I à III) ajoute des éléments sans déplacer ceux déjà posés.
"""
import os
import math
import random

import numpy as np
from scipy import ndimage

from geo import tache, voronoi


GROW = float(os.environ.get("DM_GROW", "1"))
ECH = 1.35 * GROW      # taille des bâtiments par rapport au sol (lisibilité au zoom de jeu) ; DM_GROW = essais D176


def serpenter(pts, rng, amp=2.4, onde=70.0):
    """Ondulation douce perpendiculaire au tracé : un chemin de campagne n'est jamais droit."""
    if len(pts) < 4:
        return pts
    ph, ph2 = rng.uniform(0, 6.3), rng.uniform(0, 6.3)
    out, d = [], 0.0
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        if i:
            d += math.hypot(x - pts[i - 1][0], y - pts[i - 1][1])
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        L = math.hypot(tx, ty) or 1
        env = min(1.0, i / 3, (n - 1 - i) / 3)   # bouts fixes : raccord propre
        o = env * amp * (math.sin(d / onde * 6.283 + ph) + 0.3 * math.sin(d / onde * 13.7 + ph2))
        out.append((x - ty / L * o, y + tx / L * o))
    return out


class Scene:
    def __init__(self, case, niveau, graine):
        self.case, self.N, self.g = case, niveau, graine
        self.sols = []        # (type, masque ou étiquettes, options)
        self.chemins = []     # (points, largeur)
        self.objets = []      # dicts
        self.lumieres = []    # (x, y, z, sorte)
        self.fumees = []      # (x, y, z)

    def r(self, tag):
        """Un hasard propre à chaque élément : ajouter un niveau ne déplace pas le reste."""
        return random.Random(f"{self.g}-{tag}")

    # ---------- briques communes ----------
    def bat(self, x, y, w, l, ang, h, toit="pignon", mat="maison", **kw):
        w, l, h = w * ECH, l * ECH, h * ECH
        reserve = kw.pop("reserve", None)
        o = dict(type="bat", x=x, y=y, w=w, l=l, ang=ang, h=h, toit=toit, mat=mat, niveau=self.N)
        o.update(kw)
        self.objets.append(o)
        # D176 : la réservation garde la taille d'origine (même nombre de bâtiments) ; desserrer() écarte ensuite
        self.case.prendre(x, y, reserve if reserve is not None else max(w, l) / GROW * 0.62 + 2)
        return o

    def obj(self, type_, x, y, **kw):
        o = dict(type=type_, x=x, y=y)
        o.update(kw)
        self.objets.append(o)
        return o

    def gens(self, n, autour, rng, rayon=20, metier=None):
        for _ in range(n):
            for _ in range(30):
                a, r = rng.uniform(0, 6.28), rng.uniform(4, rayon)
                x, y = autour[0] + r * math.cos(a), autour[1] + r * math.sin(a)
                if self.case.libre(x, y, 1.2, marge=1):
                    self.obj("gens", x, y, ang=rng.uniform(0, 6.28), habit=rng.randrange(5), metier=metier,
                             porte=rng.random() < 0.4)
                    break

    def annexes(self, n, centre, ang, rng, dims, rmin=12, rmax=30, toit="pignon", mat="maison", masque=None):
        posees = []
        for i in range(n):
            w, l, h = dims[i % len(dims)]
            for _ in range(80):
                a = rng.uniform(0, 6.28)
                r = rng.uniform(rmin, rmax)
                x, y = centre[0] + r * math.cos(a), centre[1] + r * math.sin(a)
                if self.case.libre(x, y, max(w, l) * 0.62 * ECH / GROW + 1.5, masque=masque):
                    an = ang + rng.choice([0, math.pi / 2]) + rng.uniform(-0.12, 0.12)
                    posees.append(self.bat(x, y, w, l, an, h, toit=toit, mat=mat))
                    break
        return posees

    def chemin_vers_sortie(self, depart, rng, largeur=6.0):
        """Relie le groupe au réseau routier (routes de la carte et routes déjà posées par les autres groupes)."""
        c = self.case
        pts = c.relier(depart, c.occupe)
        if len(pts) > 2:
            pts = lisse(pts[::3] + [pts[-1]], 2)
            pts = serpenter(pts, rng)
            self.chemins.append((pts, largeur))
            c.carte.ajouts.append([(x + c.x0, y + c.y0) for x, y in pts])
            return pts
        return []

    def _ancien_chemin(self, depart, rng, largeur=6.0):
        c = self.case
        dx, dy = c.vers_centre
        x, y = depart
        pts = [(x, y)]
        for _ in range(200):
            x += dx * 3 + rng.uniform(-0.8, 0.8)
            y += dy * 3 + rng.uniform(-0.8, 0.8)
            pts.append((x, y))
            xi, yi = int(x), int(y)
            if not (0 <= xi < c.T and 0 <= yi < c.T) or not c.M[yi, xi] or c.eau[yi, xi]:
                break
        self.chemins.append((lisse(pts), largeur))
        return pts

    def sentier(self, a, b, largeur=6.0, rng=None):
        n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 5))
        pts = []
        for i in range(n + 1):
            t = i / n
            pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        # courbe douce en arc + ondulation : jamais de ligne droite
        L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        nx, ny = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
        arc = (rng.uniform(-0.12, 0.12) if rng else 0.08) * L
        pts = [(x + nx * arc * math.sin(math.pi * i / n), y + ny * arc * math.sin(math.pi * i / n))
               for i, (x, y) in enumerate(pts)]
        if rng:
            pts = serpenter(pts, rng, amp=1.2, onde=40.0)
        self.chemins.append((lisse(pts), largeur))

    def potager(self, x, y, ang, rng, w=6, l=9):
        T = self.case.T
        yy, xx = np.mgrid[0:T, 0:T].astype(float)
        u = (xx - x) * math.cos(ang) + (yy - y) * math.sin(ang)
        v = -(xx - x) * math.sin(ang) + (yy - y) * math.cos(ang)
        m = (abs(u) < l / 2) & (abs(v) < w / 2) & self.case.terre & ~self.case.occupe
        if m.sum() > 12:
            self.sols.append(("potager", m, {"ang": ang}))
            self.case.prendre_masque(m)

    def marcheurs(self, n, rng):
        """Habitants qui vont et viennent sur les chemins (animation)."""
        chemins = [c for c, w in self.chemins if len(c) > 8]
        for i in range(n):
            if not chemins:
                return
            pts = chemins[i % len(chemins)]
            self.obj("gens", pts[0][0], pts[0][1], ang=0, habit=rng.randrange(5), metier=None,
                     porte=rng.random() < 0.5, trajet=pts, t0=rng.random(), vitesse=rng.uniform(0.6, 1.0))

    def torches(self, pts, n, rng, sorte="torche"):
        if not pts:
            return
        for k in range(n):
            x, y = pts[int((k + 0.5) / n * len(pts)) % len(pts)]
            self.lumieres.append((x + rng.uniform(-2, 2), y + rng.uniform(-2, 2), 3, sorte))
            self.obj("poteau", x, y, sorte=sorte)


def lisse(pts, it=2):
    for _ in range(it):
        q = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            q += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        q.append(pts[-1])
        pts = q
    return pts


def point_ancre(case, rng, masque=None, prefer=None, marge=14):
    """Un point libre assez loin du bord ; prefer = (x, y) vers lequel on tire."""
    m = case.terre if masque is None else masque
    d = ndimage.distance_transform_edt(m)
    ys, xs = np.nonzero(d > marge)
    if len(xs) == 0:
        ys, xs = np.nonzero(d >= d.max() * 0.7)
    score = d[ys, xs] * 0.5 + np.array([rng.random() * 8 for _ in xs])
    if prefer is not None:
        score -= np.hypot(xs - prefer[0], ys - prefer[1]) * 0.35
    k = int(np.argmax(score))
    return float(xs[k]), float(ys[k])


# ======================= les bâtiments =======================

def champs(case, N, g, elevage=False):
    rng = random.Random(g)
    S = Scene(case, N, g)
    T = case.T
    ax, ay = point_ancre(case, rng, prefer=(case.cx, case.cy), marge=30)
    ang = math.atan2(case.vers_centre[1], case.vers_centre[0]) + rng.uniform(-0.3, 0.3)
    cour = tache(T, ax, ay, 13 + 3 * N, rng, amp=0.15)
    S.sols.append(("cour", cour & case.terre, {}))
    case.prendre_masque(cour)
    ferme = S.bat(ax, ay, 9, 18, ang, 6, toit="pignon", mat="ferme")
    case.occupe &= ~cour
    case.prendre(ax, ay, 11)
    dims = [(8, 12, 5), (7, 10, 4), (10, 16, 7)]
    n_ann = [1, 2, 4][N - 1]
    S.annexes(n_ann, (ax, ay), ang, S.r("ann"), dims, rmin=12, rmax=26, mat="grange")
    sortie = S.chemin_vers_sortie((ax, ay), S.r("chemin"))
    rd = S.r("details")
    S.obj("puits_eau", ax + math.cos(ang + 1.9) * 9, ay + math.sin(ang + 1.9) * 9)
    S.obj("charrette", ax + math.cos(ang - 1.2) * 11, ay + math.sin(ang - 1.2) * 11, ang=ang + 0.4, plein="foin")
    S.potager(ax + math.cos(ang + 3.4) * (15 + 3 * N), ay + math.sin(ang + 3.4) * (15 + 3 * N), ang, rd, 7, 10)
    # parcelles : plusieurs zones agricoles de formes et tailles libres, semées au hasard autour de la ferme
    # (et non un disque découpé en parts de gâteau). Chaque niveau ajoute des zones sans déplacer les anciennes.
    R = [60, 86, 118][N - 1]
    rz = random.Random(g * 11)
    zone = np.zeros((T, T), bool)
    n_zones = [3, 5, 8][N - 1]
    centres_z = []
    for k in range(8):                       # tirage fixe des 8 zones possibles ; le niveau en garde n
        d_ = rz.uniform(0, 14) if k == 0 else (rz.uniform(26, 50) if k < 3 else rz.uniform(45, 112))
        a_ = rz.uniform(0, 6.28)
        rr_ = rz.uniform(20, 30) if k < 3 else rz.uniform(14, 27)
        centres_z.append((ax + d_ * math.cos(a_), ay + d_ * math.sin(a_), rr_, rz.random()))
    # zones rectangulaires, alignées sur la ferme (légère rotation par zone), découpées en parcelles carrées ou en lanières
    yy_, xx_ = np.mgrid[0:T, 0:T].astype(float)
    lab_r = np.zeros((T, T), int)
    rects = []
    for (zx, zy, zr, gr) in centres_z[:n_zones]:
        if math.hypot(zx - ax, zy - ay) > R:
            continue
        rr = random.Random(int(gr * 1e6))
        an = ang + rr.choice([0, math.pi / 2]) + rr.uniform(-0.12, 0.12)
        W_, H_ = zr * 2 * rr.uniform(0.95, 1.45), zr * 2 * rr.uniform(0.7, 1.05)
        ca_, sa_ = math.cos(an), math.sin(an)
        u = (xx_ - zx) * ca_ + (yy_ - zy) * sa_
        v = -(xx_ - zx) * sa_ + (yy_ - zy) * ca_
        dedans = (np.abs(u) < W_ / 2) & (np.abs(v) < H_ / 2) & (lab_r == 0)
        # découpe : colonnes de 11 à 19 px, chacune coupée en 1 ou 2
        x0 = -W_ / 2
        while x0 < W_ / 2 - 4:
            lw = rr.uniform(11, 19)
            x1 = min(W_ / 2, x0 + lw)
            cuts = [-H_ / 2, H_ / 2] if rr.random() < 0.5 else [-H_ / 2, rr.uniform(-H_ / 5, H_ / 5), H_ / 2]
            for y0, y1 in zip(cuts, cuts[1:]):
                m = dedans & (u >= x0) & (u < x1) & (v >= y0) & (v < y1)
                if m.any():
                    rects.append(m)
            x0 = x1 + 1.2                      # haie / chemin de terre entre parcelles
        zone |= dedans
    zone &= case.terre
    zone &= ndimage.binary_erosion(case.terre, iterations=4) & ~ndimage.binary_dilation(cour, iterations=3)
    zone &= case.deau > 4
    zone &= ~ndimage.binary_dilation(case.masque_routes(9), iterations=1)
    # îlots : d'autres fermes apparaissent au milieu des cultures avec le niveau (0, 1, puis 3)
    rh = S.r("ilots")
    ilots = []
    for k in range([0, 1, 3][N - 1]):
        for _ in range(120):
            a, rr = rh.uniform(0, 6.28), rh.uniform(38, 80)
            hx, hy = ax + rr * math.cos(a), ay + rr * math.sin(a)
            if case.libre(hx, hy, 16, marge=10) and not zone[max(0, int(hy) - 10):int(hy) + 11, max(0, int(hx) - 10):int(hx) + 11].any() and all(math.hypot(hx - p[0], hy - p[1]) > 34 for p in ilots):
                c2 = tache(T, hx, hy, 10, rh, amp=0.15) & case.terre
                S.sols.append(("cour", c2, {}))
                an2 = ang + rh.uniform(-0.6, 0.6)
                S.bat(hx, hy, 8, 14, an2, 5, mat="ferme")
                case.prendre_masque(c2)
                case.occupe &= ~c2
                case.prendre(hx, hy, 8)
                S.annexes(1 + (k % 2), (hx, hy), an2, rh, [(7, 11, 4), (6, 9, 4)], rmin=9, rmax=14, mat="grange")
                case.prendre_masque(ndimage.binary_dilation(c2, iterations=3))
                S.sentier((ax, ay), (hx, hy), 2.0, rh)
                S.fumees.append((hx, hy, 7))
                S.lumieres.append((hx + 3, hy + 4, 2, "feu"))
                ilots.append((hx, hy))
                break
    nb = len(rects)
    rng2 = random.Random(g * 7 + 1)
    lab = np.zeros((T, T), int)
    graines = []
    for m in rects:
        m = m & zone
        if m.sum() < 40:
            continue
        lab[m] = len(graines) + 1
        ys_, xs_ = np.nonzero(m)
        graines.append((float(xs_.mean()), float(ys_.mean())))

    if elevage:
        S.sols.append(("paturage", lab, {"n": len(graines), "graines": graines, "zone": zone}))
        n_betes = [6, 14, 26][N - 1]
        rng = S.r("betes")
        for _ in range(n_betes):
            for _ in range(50):
                x, y = rng.uniform(0, T), rng.uniform(0, T)
                if lab[int(y), int(x)] > 0 and ndimage.binary_erosion(lab == lab[int(y), int(x)], iterations=0) is not None:
                    S.obj("bete", x, y, sorte=rng.choice(["mouton", "mouton", "vache"]), ang=rng.uniform(0, 6.28))
                    break
        if N >= 3:
            S.annexes(1, (ax, ay), ang, S.r("bergerie"), [(9, 9, 4)], rmin=30, rmax=60, mat="grange", toit="croupe")
    else:
        cultures = [rng2.choice(["ble", "ble", "orge", "jachere", "chou", "foin"]) for _ in graines]
        rm = S.r("meules")
        if N >= 2:
            for k, (gx, gy) in enumerate(graines):
                if cultures[k] in ("ble", "foin") and rm.random() < 0.6:
                    for j in range(rm.randrange(2, 5)):
                        S.obj("meule_foin", gx + rm.uniform(-5, 5), gy + rm.uniform(-5, 5))
        S.sols.append(("champ", lab, {"rect": True, "graines": graines, "zone": zone, "cultures": cultures, "angles": [ang + rng2.choice([0, 1.57]) + rng2.uniform(-.2, .2) for _ in graines]}))
        if N >= 3:      # moulin à vent au bord des champs
            rng = S.r("moulin")
            for _ in range(60):
                a, r = rng.uniform(0, 6.28), rng.uniform(25, 45)
                x, y = ax + r * math.cos(a), ay + r * math.sin(a)
                if case.libre(x, y, 6):
                    S.bat(x, y, 7, 7, 0, 11, toit="cone", mat="moulin")
                    S.obj("ailes", x, y, h=13, phase=rng.uniform(0, 1))
                    S.sentier((ax, ay), (x, y), rng=rng)
                    break
    case.prendre_masque(lab > 0)
    for o in [o for o in S.objets if o["type"] == "bat"][1:]:
        S.sentier((ax, ay), (o["x"], o["y"]), 1.3, rng)
    S.gens([3, 6, 10][N - 1], (ax, ay), S.r("gens"), rayon=R * 0.7)
    S.marcheurs(N, S.r("marche"))
    _lumieres_communes(S, S.r("lum"), (ax, ay), sortie)
    S.fumees.append((ax, ay, 9))
    return S


def peche(case, N, g):
    rng = random.Random(g)
    S = Scene(case, N, g)
    hiver = case.carte.saison == "hiver"
    lab_e, n_e = ndimage.label(case.eau & case.M)
    if n_e:
        tailles = ndimage.sum(lab_e > 0, lab_e, range(1, n_e + 1))
        eau = lab_e == (1 + int(np.argmax(tailles)))          # le lac seul, pas la rivière voisine
    else:
        eau = case.eau & case.M
    libre = eau & ~case.glace if hiver else eau
    if libre.sum() < 30:
        libre = eau
    rive = case.rive(libre)
    ys, xs = np.nonzero(rive)
    # ancre : rive la plus proche de l'eau libre et du gros de la terre
    k = rng.randrange(len(xs))
    best = None
    for _ in range(60):
        k = rng.randrange(len(xs))
        sc = case.dbord[ys[k], xs[k]] * 0 + rng.random() + (4 if case.terre[ys[k], xs[k]] else 0)
        if best is None or sc > best[0]:
            best = (sc, xs[k], ys[k])
    ax, ay = best[1], best[2]
    n_cab = [2, 4, 7][N - 1]
    dwater = ndimage.distance_transform_edt(~libre)
    gy, gx = np.gradient(dwater)
    posees = []
    order = sorted(range(len(xs)), key=lambda i: math.hypot(xs[i] - ax, ys[i] - ay))
    for i in order:
        if len(posees) >= n_cab:
            break
        x, y = float(xs[i]), float(ys[i])
        # recule un peu dans les terres
        nx, ny = gx[int(y), int(x)], gy[int(y), int(x)]
        n = math.hypot(nx, ny) or 1
        x, y = x + nx / n * 6, y + ny / n * 6
        if case.libre(x, y, 6.5, marge=1):
            a = math.atan2(ny, nx)
            posees.append(S.bat(x, y, 7, 10, a, 4.5, toit="pignon", mat="cabane"))
    ponton = []
    for o in posees[: [1, 2, 3][N - 1]]:
        a = o["ang"] + math.pi
        L = [14, 18, 22][N - 1]
        S.obj("ponton", o["x"], o["y"], ang=a, l=L, gele=hiver)
        ponton.append((o["x"] + math.cos(a) * L, o["y"] + math.sin(a) * L))
        S.lumieres.append((ponton[-1][0], ponton[-1][1], 3, "lanterne"))
    rng = S.r("barques")
    for i in range([1, 3, 5][N - 1]):
        for _ in range(40):
            yy, xx = np.nonzero(libre & (dwater > 4) & (dwater < 14 + 4 * N))
            if len(xx) == 0:
                break
            j = rng.randrange(len(xx))
            S.obj("barque", float(xx[j]), float(yy[j]), ang=rng.uniform(0, 6.28))
            if i < N:
                S.lumieres.append((float(xx[j]), float(yy[j]), 1, "lanterne"))
            break
    rng = S.r("sechoirs")
    for o in posees[: [1, 2, 4][N - 1]]:
        for _ in range(20):
            a, r = rng.uniform(0, 6.28), rng.uniform(9, 14)
            x, y = o["x"] + r * math.cos(a), o["y"] + r * math.sin(a)
            if case.libre(x, y, 3, marge=1):
                S.obj("sechoir", x, y, ang=o["ang"])
                case.prendre(x, y, 3)
                break
    if N >= 3 and posees:
        S.annexes(1, (posees[0]["x"], posees[0]["y"]), posees[0]["ang"], rng, [(8, 8, 6)], 12, 25, mat="fumoir")
        S.fumees.append((S.objets[-1]["x"], S.objets[-1]["y"], 8))
    if hiver:      # pêcheurs sur la glace autour des trous
        yy, xx = np.nonzero(case.glace & eau)
        for i in range([2, 4, 6][N - 1]):
            if len(xx) == 0:
                break
            j = rng.randrange(len(xx))
            S.obj("trou_glace", float(xx[j]), float(yy[j]))
            S.obj("gens", float(xx[j]) + 2.5, float(yy[j]) + 1, ang=0, habit=rng.randrange(5), metier="peche")
    for a, b in zip(posees, posees[1:]):
        if math.hypot(a["x"] - b["x"], a["y"] - b["y"]) < 30:
            S.sentier((a["x"], a["y"]), (b["x"], b["y"]), 1.3, rng)
    sortie = S.chemin_vers_sortie((posees[0]["x"], posees[0]["y"]), S.r("chemin")) if posees else []
    S.gens([2, 5, 8][N - 1], (ax, ay), S.r("gens"), rayon=25)
    _lumieres_communes(S, S.r("lum"), (ax, ay), sortie)
    return S


def scierie(case, N, g):
    rng = random.Random(g)
    S = Scene(case, N, g)
    T = case.T
    # clairière ouverte du côté du centre de l'île, qui s'agrandit avec le niveau
    dx, dy = case.vers_centre
    base = point_ancre(case, rng, prefer=(case.cx + dx * 50, case.cy + dy * 50), marge=26)
    ax, ay = base
    R = [20, 32, 46][N - 1]
    clair = tache(T, ax, ay, R, random.Random(g * 3), bosses=6, amp=0.32) & case.M
    S.sols.append(("clairiere", clair, {}))
    ang = math.atan2(dy, dx) + rng.uniform(-0.4, 0.4)
    S.bat(ax, ay, 8, 12, ang, 5, mat="bucheron")
    inner = ndimage.binary_erosion(clair, iterations=3)
    if N >= 2:
        S.annexes(1, (ax, ay), ang, S.r("hangar"), [(9, 18, 5)], 10, 18, mat="scierie", toit="appentis", masque=inner)
    if N >= 3:
        S.annexes(2, (ax, ay), ang, S.r("halle"), [(10, 22, 7), (7, 9, 4)], 16, 30, mat="scierie", masque=inner)
        rng = S.r("charbon")
        for _ in range(40):
            x, y = rng.uniform(0, T), rng.uniform(0, T)
            if inner[int(y), int(x)] and case.libre(x, y, 5, masque=inner):
                S.obj("meule_charbon", x, y)
                S.fumees.append((x, y, 3))
                S.lumieres.append((x, y, 1, "braise"))
                case.prendre(x, y, 5)
                break
    rng = S.r("tas")
    for i in range([2, 5, 9][N - 1]):
        for _ in range(40):
            x, y = rng.uniform(0, T), rng.uniform(0, T)
            if inner[int(y), int(x)] and case.libre(x, y, 3.5, masque=inner, marge=0):
                S.obj("tas_bois", x, y, ang=ang + rng.uniform(-.3, .3))
                case.prendre(x, y, 3.5)
                break
    yy, xx = np.nonzero(clair & ~ndimage.binary_erosion(clair, iterations=2) | (inner & (rng.random() < 2)))
    rng = S.r("souches")
    for i in range([10, 22, 40][N - 1]):
        for _ in range(30):
            x, y = rng.uniform(0, T), rng.uniform(0, T)
            if clair[int(y), int(x)] and case.libre(x, y, 1.6, masque=clair, marge=0):
                S.obj("souche", x, y)
                break
    sortie = S.chemin_vers_sortie((ax, ay), S.r("chemin"))
    S.gens([2, 5, 9][N - 1], (ax, ay), S.r("gens"), rayon=R * 0.9, metier="bois")
    _lumieres_communes(S, S.r("lum"), (ax, ay), sortie)
    S.fumees.append((ax, ay, 7))
    return S


def briqueterie(case, N, g):
    rng = random.Random(g)
    S = Scene(case, N, g)
    trous = case.trous_d_eau()
    trous.sort(key=lambda t: -t[2] + math.hypot(t[0] - case.cx, t[1] - case.cy) * 0.08)
    tx, ty, tr, tm = trous[0] if trous else (case.cx, case.cy, 8, None)
    if tm is not None:
        case.prendre_masque(ndimage.binary_dilation(tm, iterations=2))
    # anneaux de séchoirs à briques autour du trou d'eau, un par niveau
    for k in range(N):
        R = tr + 8 + k * 8
        n = int(2 * math.pi * R / 7)
        for i in range(n):
            a = i / n * 2 * math.pi + k * 0.3
            if (i + k) % 5 == 4:          # passages
                continue
            x, y = tx + R * math.cos(a), ty + R * math.sin(a)
            if case.libre(x, y, 2.2, marge=1):
                S.obj("briques", x, y, ang=a + math.pi / 2, haut=1 + (i % 2))
                case.prendre(x, y, 2.2)
    S.sols.append(("cour", tache(case.T, tx, ty, tr + 6 + N * 8, rng, amp=0.12) & case.terre & ~case.occupe, {"sorte": "argile"}))
    ang = rng.uniform(0, 3.14)
    Rb = tr + 14 + N * 8
    Rb = tr + 14 + 3 * 8
    hangar = S.annexes(1, (tx, ty), ang, S.r("hangar"), [(8, 16, 5)], Rb - 16, Rb + 4, mat="hangar", toit="appentis")
    fours = S.annexes(1, (tx, ty), ang, S.r("four1"), [(9, 9, 6)], Rb - 10, Rb + 10, toit="four", mat="four")
    if N >= 3:
        fours += S.annexes(1, (tx, ty), ang, S.r("four2"), [(9, 9, 6)], Rb - 10, Rb + 14, toit="four", mat="four")
    for f in fours:
        S.lumieres.append((f["x"], f["y"] + 3, 2, "four"))
        S.fumees.append((f["x"], f["y"], 9))
    if N >= 2:
        S.annexes(1, (tx, ty), ang, S.r("maison"), [(8, 12, 5)], Rb - 6, Rb + 18, mat="maison")
    if N >= 3:
        S.annexes(1, (tx, ty), ang, S.r("hangar2"), [(9, 18, 6)], Rb - 6, Rb + 22, mat="hangar", toit="appentis")
    for _ in range([2, 3, 5][N - 1]):
        for _ in range(30):
            a, r = rng.uniform(0, 6.28), tr + 3
            x, y = tx + r * math.cos(a), ty + r * math.sin(a)
            S.obj("tas_argile", x, y)
            break
    centre = (hangar[0]["x"], hangar[0]["y"]) if hangar else (tx, ty + Rb)
    sortie = S.chemin_vers_sortie(centre, S.r("chemin"))
    S.gens([3, 6, 10][N - 1], (tx, ty), S.r("gens"), rayon=Rb + 8, metier="argile")
    _lumieres_communes(S, S.r("lum"), centre, sortie)
    return S


def carriere(case, N, g, fer=False):
    rng = random.Random(g)
    S = Scene(case, N, g)
    T = case.T
    top = case.sommet_plateau()
    ax, ay = point_ancre(case, rng, masque=top, marge=18)
    R = [14, 20, 27][N - 1]
    if not fer:
        marches = []
        for k in range(N + 1):
            r = R * (1 - k / (N + 1.4))
            marches.append(tache(T, ax, ay, r, random.Random(g * 5 + k), amp=0.18) & top)
        S.sols.append(("fosse", marches, {}))
        case.prendre_masque(marches[0])
        ang = rng.uniform(0, 3.14)
        rng = S.r("blocs")
        for i in range([3, 6, 10][N - 1]):
            for _ in range(40):
                a, r = rng.uniform(0, 6.28), rng.uniform(R + 3, R + 14)
                x, y = ax + r * math.cos(a), ay + r * math.sin(a)
                if case.libre(x, y, 2.5, masque=top, marge=1):
                    S.obj("blocs", x, y, ang=ang + rng.uniform(-.3, .3), n=1 + rng.randrange(3))
                    case.prendre(x, y, 2.5)
                    break
        loge = S.annexes(1, (ax, ay), ang, S.r("loge"), [(8, 12, 5)], 36, 46, mat="pierre", masque=top)
        if N >= 2:
            S.obj("chevre", ax + R * 0.7, ay - R * 0.5, ang=ang, h=12)      # chèvre de levage
        if N >= 3:
            for k in range(2):
                a = ang + k * 2.6
                S.obj("grue", ax + (R + 2) * math.cos(a), ay + (R + 2) * math.sin(a), ang=a + math.pi, h=16)
                case.prendre(ax + (R + 2) * math.cos(a), ay + (R + 2) * math.sin(a), 6)
            S.annexes(1, (ax, ay), ang, S.r("atelier"), [(10, 20, 7)], 36, 56, mat="pierre", masque=top)
    else:
        ang = rng.uniform(0, 3.14)
        S.sols.append(("cour", tache(T, ax, ay, 10 + 5 * N, rng, amp=0.2) & top, {"sorte": "mine"}))
        S.obj("puits", ax, ay, h=[6, 13, 16][N - 1], niveau=N)
        S.fumees.append((ax + 3, ay, 4, "noire"))
        if N >= 2:
            S.obj("four_fer", ax - 9, ay + 6)
            S.fumees.append((ax - 9, ay + 6, 7, "noire"))
            S.lumieres.append((ax - 9, ay + 7, 2, "four"))
        S.lumieres.append((ax, ay, 2, "brasero"))
        case.prendre(ax, ay, 7)
        rng = S.r("terrils")
        for i in range([1, 2, 4][N - 1]):
            for _ in range(40):
                a, r = rng.uniform(0, 6.28), rng.uniform(10, 30)
                x, y = ax + r * math.cos(a), ay + r * math.sin(a)
                if case.libre(x, y, 4, masque=top, marge=1):
                    S.obj("terril", x, y, r=3 + N)
                    case.prendre(x, y, 3 + N)
                    break
        rail_a = ang
        pts = [(ax + math.cos(rail_a) * t, ay + math.sin(rail_a) * t) for t in range(5, 16 + 6 * N, 2)]
        S.obj("rails", ax, ay, pts=pts)
        S.obj("wagonnet", *pts[len(pts) // 2], ang=rail_a)
        loge = S.annexes(1, (ax, ay), ang, S.r("loge"), [(8, 12, 5)], 14, 24, mat="pierre", masque=top)
        # levage : chèvre au II, grues au III (deux puis trois)
        rl = S.r("levage")
        for k in range([0, 1, 3][N - 1]):
            for _ in range(40):
                a, r = rl.uniform(0, 6.28), rl.uniform(12, 26)
                x, y = ax + r * math.cos(a), ay + r * math.sin(a)
                if case.libre(x, y, 4, masque=top, marge=1):
                    if k == 0:
                        S.obj("chevre", x, y, ang=a, h=11)
                    else:
                        S.obj("grue", x, y, ang=a + math.pi, h=15)
                    case.prendre(x, y, 5)
                    break
        # cabanes de mineurs : 1, 3 puis 5
        S.annexes([1, 3, 5][N - 1], (ax, ay), ang, S.r("cabanes"), [(6, 9, 4), (7, 10, 4), (6, 8, 3.5)], 18, 34 + 4 * N,
                  mat="cabane", masque=top)
        # matériel : étais (tas de bois), minerai en stock, charrettes, wagonnets
        rmat = S.r("materiel")
        objets = (["tas_bois"] * 2 + ["stock"] * 2 + ["charrette"]) * N + ["wagonnet"] * (N - 1)
        for t in objets:
            for _ in range(40):
                a, r = rmat.uniform(0, 6.28), rmat.uniform(8, 22 + 6 * N)
                x, y = ax + r * math.cos(a), ay + r * math.sin(a)
                if case.libre(x, y, 2.5, masque=top, marge=1):
                    if t == "charrette":
                        S.obj(t, x, y, ang=rmat.uniform(0, 6.28), plein="minerai")
                    elif t == "stock":
                        S.obj(t, x, y, ang=ang + rmat.uniform(-.3, .3), nx=2, ny=2, nz=1 + rmat.randrange(2), teinte="minerai")
                    else:
                        S.obj(t, x, y, ang=ang + rmat.uniform(-.3, .3))
                    case.prendre(x, y, 2.5)
                    break
        if N >= 3:
            f = S.annexes(1, (ax, ay), ang, S.r("forge"), [(9, 12, 6)], 14, 28, mat="forge", masque=top)
            for o in f:
                S.lumieres.append((o["x"], o["y"] + 3, 2, "four"))
                S.fumees.append((o["x"], o["y"], 10, "noire"))
    dep = (loge[0]["x"], loge[0]["y"]) if loge else (ax, ay)
    sortie = S.chemin_vers_sortie(dep, S.r("chemin"))
    S.gens([3, 6, 10][N - 1], (ax, ay), S.r("gens"), rayon=R + 14, metier="pierre")
    _lumieres_communes(S, S.r("lum"), dep, sortie)
    return S


def citadelle(case, N, g, caserne=1):
    """Citadelle : donjon et enceinte, Maisons I à V autour, Caserne I à III."""
    rng = random.Random(g)
    S = Scene(case, N, g)
    T = case.T
    rm = case.masque_routes(9, avec_ajouts=False)
    proche = ndimage.distance_transform_edt(~rm)
    zone = case.terre & (proche > 26) & (proche < 34)
    if zone.sum() < 50:
        zone = case.terre
    ax, ay = point_ancre(case, rng, masque=zone, prefer=(case.cx, case.cy), marge=2)
    ang = rng.uniform(-0.25, 0.25)
    R = 17
    S.obj("enceinte", ax, ay, r=R, ang=ang, h=6)
    S.sols.append(("cour", tache(T, ax, ay, R + 2, rng, amp=0.05) & case.terre, {"sorte": "pave"}))
    case.prendre(ax, ay, R + 4)
    S.bat(ax, ay - 2, 12, 12, ang, 18, toit="croupe", mat="donjon")
    S.lumieres += [(ax + R * math.cos(a), ay + R * math.sin(a), 7, "brasero") for a in (0.8, 2.4, 3.9, 5.5)]
    # caserne contre l'enceinte, cour d'exercice
    cx_, cy_ = ax + (R + 14) * math.cos(ang + 0.3), ay + (R + 14) * math.sin(ang + 0.3)
    cas = S.bat(cx_, cy_, 8, 14 + 4 * caserne, ang + math.pi / 2, 6, mat="caserne")
    S.sols.append(("cour", tache(T, cx_ + 8, cy_ + 10, 7 + 2 * caserne, rng, amp=0.1) & case.terre, {"sorte": "terre"}))
    for i in range(2 + 2 * caserne):
        S.obj("gens", cx_ + 6 + (i % 4) * 3, cy_ + 9 + (i // 4) * 3, ang=0, habit=4, metier="soldat")
    # maisons I à V : elles s'alignent le long des vraies routes qui passent près de la citadelle
    lien = S.chemin_vers_sortie((ax, ay + R), rng)
    sorties = [p for p in case.routes_locales] + ([lien] if lien else [])
    Rv = 34 + 16 * N
    cand = []
    for pts in sorties:
        pts = [p for p in pts]
        for i in range(len(pts) - 1):
            px, py = pts[i]
            if not (0 <= int(px) < T and 0 <= int(py) < T) or not case.M[int(py), int(px)]:
                continue
            dist = math.hypot(px - ax, py - ay)
            if R + 6 < dist < Rv:
                cand.append((px, py, pts[i + 1][0] - px, pts[i + 1][1] - py, dist))
    n_maisons = [4, 9, 15, 22, 32][N - 1]
    posees = 0
    poids = [math.exp(-c[4] / (10 + 7 * N)) for c in cand]
    for essai in range(n_maisons * 40 if cand else 0):
        if posees >= n_maisons:
            break
        px, py, dx, dy, _ = rng.choices(cand, poids)[0]
        side = rng.choice([-1, 1])
        n = math.hypot(dx, dy) or 1
        nx, ny = -dy / n * side, dx / n * side
        off = rng.uniform(10.5, 13)
        x, y = px + nx * off, py + ny * off
        if case.libre(x, y, 4.6 * ECH, marge=3):
            S.bat(x, y, 6 + rng.uniform(0, 2), 8 + rng.uniform(0, 4), math.atan2(dy, dx), 4.5 + rng.uniform(0, 1.5),
                  mat="maison")
            posees += 1
            if rng.random() < 0.35:
                S.fumees.append((x, y, 6))
            if rng.random() < 0.45:
                S.potager(x + nx * 9 * ECH, y + ny * 9 * ECH, math.atan2(dy, dx), rng, 5, 8)
    S.obj("puits_eau", ax + R + 4, ay + R * 0.3)
    rc = S.r("charrettes")
    for _ in range(min(2, len(cand))):
        p = rc.choice(cand)
        S.obj("charrette", p[0] + 1.5, p[1], ang=math.atan2(p[3], p[2]), plein=rc.choice(["foin", "bois", "tonneaux"]))
    S.marcheurs(2 + N, S.r("marche"))
    S.gens([4, 7, 11, 15, 20][N - 1], (ax, ay), rng, rayon=30 + 8 * N)
    proches = sorted(cand, key=lambda c: c[4])
    for c in proches[: 6 * N: 3]:
        S.lumieres.append((c[0], c[1], 3, "torche"))
        S.obj("poteau", c[0] + 2.5, c[1], sorte="torche")
    return S


def _lumieres_communes(S, rng, centre, sortie):
    N = S.N
    if not any(o.get("trajet") for o in S.objets):
        S.marcheurs(N, S.r("marche"))
    S.lumieres.append((centre[0] + 4, centre[1] + 5, 2, "brasero" if N >= 2 else "feu"))
    if sortie:
        S.torches(sortie[3::max(4, 20 - 5 * N)][: [1, 2, 4][min(N, 3) - 1]], [1, 2, 4][min(N, 3) - 1], rng)


GENERATEURS = {
    "champs": lambda c, n, g: champs(c, n, g),
    "elevage": lambda c, n, g: champs(c, n, g, elevage=True),
    "peche": peche,
    "scierie": scierie,
    "briqueterie": briqueterie,
    "carriere": carriere,
    "mine": lambda c, n, g: carriere(c, n, g, fer=True),
    "citadelle": citadelle,
}



def desserrer(S, iters=120):
    """D176 : écarte les bâtiments qui se chevauchent (ou mordent l'eau, une route, le bord de la région) après
    l'agrandissement. Petits pas, jamais plus de ~6 px de sol par bâtiment ; les objets proches suivent."""
    from scipy import ndimage
    case = S.case
    bats = [o for o in S.objets if o["type"] == "bat"]
    if not bats:
        return
    interdit = case.eau | case.masque_routes(4, avec_ajouts=False) | ~ndimage.binary_dilation(case.M, iterations=2)
    dist = ndimage.distance_transform_edt(~interdit)
    gy, gx = np.gradient(dist)
    orig = [(o["x"], o["y"]) for o in bats]
    T = case.T
    for _ in range(iters):
        bouge = False
        for i, a in enumerate(bats):
            fx = fy = 0.0
            ra = math.hypot(a["w"], a["l"]) * 0.5        # demi-diagonale : les coins tournés comptent aussi
            for j, b in enumerate(bats):
                if i == j:
                    continue
                rb = math.hypot(b["w"], b["l"]) * 0.5
                dx, dy = a["x"] - b["x"], a["y"] - b["y"]
                d = math.hypot(dx, dy) or 0.01
                pen = (ra + rb) * 0.9 + 0.8 - d
                if pen > 0:
                    fx += dx / d * pen * 0.5
                    fy += dy / d * pen * 0.5
            xi, yi = int(min(T - 1, max(0, a["x"]))), int(min(T - 1, max(0, a["y"])))
            if dist[yi, xi] < ra + 0.5:
                pen = ra + 0.5 - dist[yi, xi]
                n = math.hypot(gx[yi, xi], gy[yi, xi]) or 1
                fx += gx[yi, xi] / n * pen * 0.5
                fy += gy[yi, xi] / n * pen * 0.5
            if a.get("mat") == "donjon":          # le donjon tient le centre de la citadelle : il ne bouge jamais
                continue
            if abs(fx) + abs(fy) > 0.05:
                ox, oy = orig[i]
                nx, ny = a["x"] + max(-1, min(1, fx)), a["y"] + max(-1, min(1, fy))
                k = math.hypot(nx - ox, ny - oy)
                if k > 12:
                    nx, ny = ox + (nx - ox) * 12 / k, oy + (ny - oy) * 12 / k
                a["x"], a["y"] = nx, ny
                bouge = True
        if not bouge:
            break
    # dernière passe : un bâtiment encore en conflit cherche la place libre la plus proche (anneaux jusqu'à 20 px)
    from PIL import Image as _I0, ImageDraw as _D0

    def _pied(o, x, y, marge=0.0):
        im = _I0.new("L", (T, T), 0)
        ca_, sa_ = math.cos(o["ang"]), math.sin(o["ang"])
        w_, l_ = o["w"] / 2 + marge, o["l"] / 2 + marge
        _D0.Draw(im).polygon([(x + u * ca_ - v * sa_, y + u * sa_ + v * ca_) for u, v in ((-w_, -l_), (w_, -l_), (w_, l_), (-w_, l_))], fill=1)
        return np.asarray(im).astype(bool)
    interdit2 = ndimage.binary_dilation(interdit, iterations=1)
    for i, a in enumerate(bats):
        autres = np.zeros((T, T), bool)
        for j, b in enumerate(bats):
            if j != i:
                autres |= _pied(b, b["x"], b["y"])
        bloque = interdit2 | autres
        if a.get("mat") == "donjon" or not (_pied(a, a["x"], a["y"]) & bloque).any():
            continue
        trouve = None
        for rr in range(1, 21):
            for k in range(max(8, rr * 4)):
                t = k / max(8, rr * 4) * 2 * math.pi
                x, y = a["x"] + rr * math.cos(t), a["y"] + rr * math.sin(t)
                if (_pied(a, x, y, 0.5) & bloque).sum() == 0:
                    trouve = (x, y)
                    break
            if trouve:
                break
        if trouve:
            a["x"], a["y"] = trouve
        elif (_pied(a, a["x"], a["y"]) & bloque).sum() > 20:
            a["_retire"] = True          # aucune place propre : une cabane de moins plutôt qu'un toit dans l'eau
    for o0, b in zip(orig, bats):
        b["_o"] = o0
    for a in [b for b in bats if b.get("_retire")]:
        S.objets.remove(a)
        rr = max(a["w"], a["l"]) * 0.75
        S.lumieres = [L for L in S.lumieres if math.hypot(L[0] - a["x"], L[1] - a["y"]) > rr]
        S.fumees = [F for F in S.fumees if math.hypot(F[0] - a["x"], F[1] - a["y"]) > rr]
    bats = [b for b in bats if not b.get("_retire")]
    # les champs reculent autour des bâtiments agrandis (jamais un toit posé sur les sillons)
    from PIL import Image as _I, ImageDraw as _D
    pied = _I.new("L", (T, T), 0); dr = _D.Draw(pied)
    for o in bats:
        ca_, sa_ = math.cos(o["ang"]), math.sin(o["ang"])
        w_, l_ = o["w"] / 2 + 1.5, o["l"] / 2 + 1.5
        dr.polygon([(o["x"] + u * ca_ - v * sa_, o["y"] + u * sa_ + v * ca_) for u, v in ((-w_, -l_), (w_, -l_), (w_, l_), (-w_, l_))], fill=1)
    pied = np.asarray(pied).astype(bool)
    for k, (sorte, msk, opt) in enumerate(S.sols):
        if sorte == "champ" and isinstance(msk, np.ndarray):
            if msk.dtype == bool:
                S.sols[k] = (sorte, msk & ~pied, opt)
            else:
                m2 = msk.copy(); m2[pied] = 0; S.sols[k] = (sorte, m2, opt)
    # les petits objets posés contre un bâtiment le suivent ; les lumières des fenêtres aussi
    for a in bats:
        o0 = a.pop("_o")
        dx, dy = a["x"] - o0[0], a["y"] - o0[1]
        if abs(dx) + abs(dy) < 0.01:
            continue
        rr = max(a["w"], a["l"]) * 0.75
        for o in S.objets:
            if o["type"] not in ("bat", "enceinte") and math.hypot(o["x"] - o0[0], o["y"] - o0[1]) < rr:
                o["x"] += dx; o["y"] += dy
        S.lumieres = [(x + dx, y + dy, z, s) if math.hypot(x - o0[0], y - o0[1]) < rr else (x, y, z, s) for x, y, z, s in S.lumieres]
        S.fumees = [(F[0] + dx, F[1] + dy) + tuple(F[2:]) if math.hypot(F[0] - o0[0], F[1] - o0[1]) < rr else F for F in S.fumees]
