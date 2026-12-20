"""Dark Moon — lieux à poser sur la carte (ruines, tours, lieux nommés), rendu « maquette peinte ».

Chaque lieu apporte son propre sol (socle aux bords fondus) : on peut le poser librement sur n'importe quelle
case, il se mêle au paysage. Déterministe par sa graine. Le rendu des volumes est dans rendu_lieux.py.
"""
import math
import random

import numpy as np
from scipy import ndimage

from geo import tache
from scene import Scene


def _ancre(case, rive=False):
    """Le point de terre le plus proche du centre de la vignette."""
    terre = case.terre & ~case.eau
    de = ndimage.distance_transform_edt(~case.eau)
    ok = terre & ((de > 5) & (de < 9) if rive else (de > 12))
    ys, xs = np.nonzero(ok)
    if not len(xs):
        return case.T / 2, case.T / 2
    k = int(np.argmin((xs - case.T / 2) ** 2 + (ys - case.T / 2) ** 2))
    return float(xs[k]), float(ys[k])


def _bande(T, a, b, w):
    from PIL import Image, ImageDraw
    im = Image.new("L", (T, T), 0)
    ImageDraw.Draw(im).line([a, b], fill=255, width=int(w * 2))
    return np.asarray(im) > 0


def _socle(S, x, y, r, sol, rng, amp=0.3, **kw):
    m = tache(S.case.T, x, y, r, rng, bosses=7, amp=amp) & ~S.case.eau
    S.sols.append(("socle", m, dict(sol=sol, centre=(x, y), **kw)))
    return m


def _herbes(S, x, y, r, n, rng, c=(96, 110, 70), cailloux=0, cc=(150, 146, 150)):
    for _ in range(n):
        a, d = rng.uniform(0, 6.28), r * math.sqrt(rng.uniform(0.5, 1.2))
        S.obj("touffe", x + d * math.cos(a), y + d * math.sin(a), c=c)
    for _ in range(cailloux):
        a, d = rng.uniform(0, 6.28), r * math.sqrt(rng.uniform(0.2, 1.1))
        S.obj("caillou", x + d * math.cos(a), y + d * math.sin(a), s=rng.uniform(0.4, 0.9), c=cc)


def _ronces(S, cx, cy, r, n, rng, rmin=0.3):
    for _ in range(n):
        a, d = rng.uniform(0, 6.28), rng.uniform(rmin, 1) * r
        S.obj("ronce", cx + d * math.cos(a), cy + d * math.sin(a), t=rng.uniform(0.8, 1.4))


def _mur(S, p0, p1, h, mat="pierre"):
    S.objets.append(dict(type="mur", x=(p0[0] + p1[0]) / 2, y=(p0[1] + p1[1]) / 2, p0=p0, p1=p1, h=h, mat=mat))


def _maison_ruinee(S, x, y, w, l, a, h, rng, brulee=True):
    """Quatre murs à hauteurs cassées (un pignon tient encore), poutres calcinées dedans."""
    ca, sa = math.cos(a), math.sin(a)
    P = lambda u, v: (x + u * ca - v * sa, y + u * sa + v * ca)
    S.sols.append(("socle", tache(S.case.T, x, y, max(w, l) * 0.55, rng, amp=0.1), dict(sol="cendre", flou=0.8, force=0.85)))
    coins = [P(-l / 2, -w / 2), P(l / 2, -w / 2), P(l / 2, w / 2), P(-l / 2, w / 2)]
    for i in range(4):
        a0, b0 = coins[i], coins[(i + 1) % 4]
        for k in range(3):
            if rng.random() < 0.25:
                continue
            q0 = (a0[0] + (b0[0] - a0[0]) * k / 3, a0[1] + (b0[1] - a0[1]) * k / 3)
            q1 = (a0[0] + (b0[0] - a0[0]) * (k + 1) / 3, a0[1] + (b0[1] - a0[1]) * (k + 1) / 3)
            pignon = i in (1, 3) and k == 1
            _mur(S, q0, q1, h * (1.5 if pignon else rng.uniform(0.35, 0.9)), "brule" if brulee else "maison")
    for _ in range(3):
        S.obj("poutre", x + rng.uniform(-l / 4, l / 4), y + rng.uniform(-w / 4, w / 4), ang=a + rng.uniform(-0.5, 0.5),
              l=rng.uniform(l * 0.5, l * 0.9), z0=rng.uniform(0.2, 1), z1=rng.uniform(0.3, h * 1.2))


# ======================= la tour de Malbuisson (piste C retenue) =======================
def malbuisson(case, g):
    """Tour de guet du nord : tour ronde crénelée, intacte mais silencieuse. Meurtrières, une seule lueur en haut,
    étendard déchiré, palissade avec porte entrouverte, appentis, charrette abandonnée, corbeaux."""
    S, rng = Scene(case, 1, g), random.Random(g)
    x, y = _ancre(case)
    _socle(S, x, y, 24, "terre", rng, usure=True)
    _socle(S, x, y, 9, "dalles", rng, amp=0.05, flou=0.8)
    S.objets.append(dict(type="tour", x=x, y=y, h=34, w=11, toit="creneaux", mat="donjon"))
    S.obj("fentes", x, y + 0.01, h=34, w=11, niveaux=(9, 18, 27), lueur=True)
    S.obj("etendard", x + 3, y - 3, h=44, c=(46, 50, 84))
    S.bat(x + 12, y + 3, 6, 11, math.pi / 2 + 0.1, 5, toit="appentis", mat="cabane")
    for k in range(4):
        S.obj("tas_bois", x + 15 + k * 0.4, y - 5 + k * 2.4, ang=0.1)
    n = 44
    for i in range(n):
        a = i / n * 2 * math.pi
        if 1.25 < a < 1.75:
            continue
        S.obj("poteau", x + 21 * math.cos(a), y + 19 * math.sin(a), sorte="pieu")
    S.obj("poutre", x + 2.5, y + 20.5, ang=0.9, l=4, z0=0.2, z1=2.6)
    S.obj("charrette", x - 9, y + 26, ang=0.6, plein="bois")
    S.chemins.append(([(x, y + 19), (x - 2, y + 30), (x + 3, y + 42), (x + 1, y + 56)], 1.6))
    S.objets.append(dict(type="gibet2", x=x - 16, y=y + 12, h=0.01, l=0.01, pendus=0, corbeaux=4))
    _ronces(S, x, y, 30, 18, rng, rmin=0.8)
    _herbes(S, x, y, 26, 30, rng, cailloux=12)
    S.lumieres.append((x, y, 27, "lanterne"))
    S.lumieres.append((x + 3, y - 3, 35, "brasero"))
    return S


def malbuisson_vide(case, g, x=None, y=None):
    """Tour de Malbuisson abandonnée (mission 4) : la même tour ronde crénelée, haute et étroite, mais vide.
    Aucune lumière, plus d'étendard (la hampe nue), porte noire béante, palissade dont la moitié est tombée,
    appentis effondré, herbe et ronces qui montent ; corbeaux sur le faîte."""
    S, rng = Scene(case, 1, g), random.Random(g)
    if x is None:
        x, y = _ancre(case)
    _socle(S, x, y, 24, "terre", rng, usure=False, force=0.7)
    _socle(S, x, y, 9, "dalles", rng, amp=0.05, flou=0.8, force=0.8)
    S.objets.append(dict(type="tour", x=x, y=y, h=34, w=11, toit="creneaux", mat="donjon"))
    S.obj("fentes", x, y + 0.01, h=34, w=11, niveaux=(9, 18, 27), lueur=False)
    S.obj("buche", x + 3, y - 3, ang=math.pi / 2, l=.1, z0=34, z1=42, r=.22, c=(70, 56, 46))      # hampe nue
    for k in range(5):                                         # l'appentis effondré : un tas de planches et de poutres
        S.obj("buche", x + 12 + rng.uniform(-2, 2), y + 1 + k * 1.3, ang=rng.uniform(-.5, .5) + (1.57 if k % 2 else 0),
              l=rng.uniform(4, 7), z0=.3 + k * .15, z1=.3 + rng.uniform(0, .8), r=.35, c=(96, 76, 58))
    n = 44
    for i in range(n):
        a = i / n * 2 * math.pi
        if 1.25 < a < 1.75:
            continue
        if math.sin(a * 3 + 1) > .35:                          # pans de palissade tombés : pieux couchés
            if i % 3 == 0:
                S.obj("buche", x + 21 * math.cos(a), y + 19 * math.sin(a), ang=a + 1.4, l=3, z0=.2, z1=.2, r=.25, c=(92, 72, 54))
            continue
        S.obj("poteau", x + 21 * math.cos(a), y + 19 * math.sin(a), sorte="pieu")
    S.chemins.append(([(x, y + 19), (x - 2, y + 30), (x + 3, y + 42), (x + 1, y + 56)], 1.2))
    S.objets.append(dict(type="gibet2", x=x - 16, y=y + 12, h=0.01, l=0.01, pendus=0, corbeaux=5))
    _ronces(S, x, y, 30, 30, rng, rmin=0.45)
    _herbes(S, x, y, 26, 44, rng, cailloux=14)
    return S


def malbuisson_renovee(case, g, x=None, y=None):
    """Tour de Malbuisson rénovée (mission 4, après « Rénover ») : la même tour, pierres neuves et claires,
    toit conique refait en ardoise bleu nuit, étendard neuf, palissade relevée avec sa porte, appentis neuf ;
    les échafaudages sont retirés mais il reste un tas de pierres taillées, des madriers et un treuil.
    Lumières : lanterne en haut, brasero à la porte."""
    S, rng = Scene(case, 1, g), random.Random(g)
    if x is None:
        x, y = _ancre(case)
    _socle(S, x, y, 24, "terre", rng, usure=True)
    _socle(S, x, y, 10, "dalles", rng, amp=0.05, flou=0.8)
    S.objets.append(dict(type="tour", x=x, y=y, h=34, w=11, toit="cone", mat="neuve"))
    S.obj("fentes", x, y + 0.01, h=34, w=11, niveaux=(9, 18, 27), lueur=True)
    S.obj("etendard", x + 3, y - 3, h=50, c=(46, 50, 84))
    S.bat(x + 12, y + 3, 6, 11, math.pi / 2 + 0.1, 5, toit="appentis", mat="cabane")
    n = 44
    for i in range(n):
        a = i / n * 2 * math.pi
        if 1.25 < a < 1.75:
            continue
        S.obj("poteau", x + 21 * math.cos(a), y + 19 * math.sin(a), sorte="pieu")
    S.obj("poteau", x - 1.5, y + 20, sorte="brasero")
    S.obj("poteau", x + 3.5, y + 20, sorte="brasero")
    # chantier fini : pierres taillées en pile, madriers, treuil
    S.obj("stock", x - 12, y + 6, ang=.3, nx=3, ny=2, nz=2)
    for k in range(3):
        S.obj("buche", x - 12 + k * .2, y - 2 + k * 1.1, ang=.2, l=6, z0=.35 + k * .05, z1=.35, r=.35, c=(150, 116, 80))
    S.chemins.append(([(x, y + 19), (x - 2, y + 30), (x + 3, y + 42), (x + 1, y + 56)], 1.8))
    _herbes(S, x, y, 26, 18, rng, cailloux=6)
    S.lumieres.append((x, y, 27, "lanterne"))
    S.lumieres.append((x - 1.5, y + 20, 3, "brasero"))
    S.lumieres.append((x + 3.5, y + 20, 3, "brasero"))
    S.gens(2, (x, y + 22), rng, rayon=6)
    return S


# ======================= autres lieux =======================
def tour_guet(case, g):
    """Tour de guet en bois sur pilotis : croisillons, échelle, plateforme, toit en pyramide, feu de veille ;
    au pied une tente, un feu de camp, des pieux."""
    S, rng = Scene(case, 1, g), random.Random(g)
    x, y = _ancre(case)
    _socle(S, x, y, 15, "terre", rng, usure=True)
    S.obj("tour_bois", x, y, h=16, w=6)
    S.bat(x - 10, y + 7, 5, 7, 0.4, 3.2, toit="pignon", mat="cabane")
    S.lumieres.append((x + 6, y + 9, 1, "feu"))
    S.fumees.append((x + 6, y + 9, 1))
    S.obj("poteau", x + 6, y + 9, sorte="brasero")
    for k in range(3):
        S.obj("poteau", x - 3 + k * 1.2, y + 11, sorte="pieu")
    S.lumieres.append((x, y, 18, "brasero"))
    _herbes(S, x, y, 16, 20, rng, cailloux=6)
    return S


def ruines_village(case, g):
    """Hameau brûlé : maisons aux murs cassés et poutres calcinées, une maison encore couverte mais noircie,
    puits, charrette renversée, arbres morts, ronces qui reprennent."""
    S, rng = Scene(case, 1, g), random.Random(g)
    x, y = _ancre(case)
    _socle(S, x, y, 26, "terre", rng)
    S.chemins.append(([(x - 28, y + 6), (x - 10, y + 2), (x + 8, y + 4), (x + 28, y - 2)], 2.4))
    places = [(-16, -8, 0.05), (2, -9, -0.05), (18, -10, 0.1), (-12, 14, 0.0), (8, 15, -0.08)]
    for i, (u, v, a) in enumerate(places):
        if i == 2:
            S.bat(x + u, y + v, 7, 10, a, 5, toit="pignon", mat="brule")
        else:
            _maison_ruinee(S, x + u, y + v, 7, 10 + rng.uniform(-1, 2), a, 5, rng)
    S.obj("puits_eau", x - 2, y + 4)
    S.obj("charrette", x + 14, y + 6, ang=2.6, plein="bois")
    for _ in range(4):
        S.obj("arbre_mort", x + rng.uniform(-26, 26), y + rng.uniform(-22, 24), h=rng.uniform(7, 11))
    _ronces(S, x, y, 26, 26, rng)
    _herbes(S, x, y, 24, 30, rng, cailloux=14, cc=(120, 112, 108))
    return S


def sanctuaire_lune(case, g):
    """Sanctuaire de la lune (aucune religion réelle) : esplanade dallée, piliers en anneau dont trois brisés,
    dais rond gravé d'un croissant qui luit la nuit, deux braseros, allée de dalles."""
    S, rng = Scene(case, 1, g), random.Random(g)
    x, y = _ancre(case)
    _socle(S, x, y, 20, "herbe_rase", rng)
    _socle(S, x, y, 14, "dalles", rng, amp=0.04, flou=0.9)
    S.sols.append(("socle", tache(case.T, x, y + 22, 4, rng, amp=0.05) | _bande(case.T, (x, y + 13), (x, y + 30), 3),
                   dict(sol="dalles", centre=(x, y + 22), flou=0.6)))
    for i in range(12):
        a = i / 12 * 2 * math.pi + 0.13
        px, py = x + 12 * math.cos(a), y + 11 * math.sin(a)
        if 1.35 < a < 1.85:
            continue
        if i in (3, 7, 10):
            S.obj("menhir", px, py, ang=a, h=2.2)
            S.obj("blocs", px + 2, py + 1.5, ang=a, n=1)
        else:
            S.obj("menhir", px, py, ang=a, h=9.5)
    S.obj("dais", x, y, r=5.5, h=1.6)
    for dx in (-4, 4):
        S.obj("poteau", x + dx, y + 8, sorte="brasero")
        S.lumieres.append((x + dx, y + 8, 3, "brasero"))
    S.lumieres.append((x, y, 2, "lune"))
    _ronces(S, x, y, 22, 10, rng, rmin=0.75)
    _herbes(S, x, y, 20, 24, rng, cailloux=6)
    return S


def cercle_pierres(case, g):
    """Cercle de pierres : herbe rase piétinée, anneau de menhirs avec deux trilithes, pierre couchée au centre,
    braise d'offrandes."""
    S, rng = Scene(case, 1, g), random.Random(g)
    x, y = _ancre(case)
    _socle(S, x, y, 19, "herbe_rase", rng, usure=True)
    _socle(S, x, y, 5, "terre", rng, amp=0.2, flou=1)
    n = 13
    for i in range(n):
        a = i / n * 2 * math.pi
        px, py = x + 13 * math.cos(a), y + 11.5 * math.sin(a)
        if i in (4, 9):
            S.obj("blocs", px, py, ang=a, n=2)
            continue
        S.obj("menhir", px, py, ang=a + math.pi / 2, h=rng.uniform(6, 8.5))
    S.obj("menhir", x, y, ang=0.4, h=1.4)
    S.lumieres.append((x, y, 2, "braise"))
    _herbes(S, x, y, 18, 40, rng, cailloux=10)
    return S


def gue_aux_pendus(case, g):
    """Gué-aux-Pendus : passage de galets à travers la rivière, grand gibet à deux pendus sur la rive, corbeaux,
    pieux à crânes, lanterne."""
    S, rng = Scene(case, 1, g), random.Random(g)
    T = case.T
    de = ndimage.distance_transform_edt(case.eau)
    ys, xs = np.nonzero(case.eau)
    if len(xs):
        k = int(np.argmin((xs - T / 2) ** 2 + (ys - T / 2) ** 2 + de[ys, xs] * 300))
        gx, gy = float(xs[k]), float(ys[k])
    else:
        gx, gy = T / 2, T / 2
    gyy, gxx = np.gradient(ndimage.gaussian_filter(case.eau.astype(float), 4))
    nx_, ny_ = gxx[int(gy), int(gx)], gyy[int(gy), int(gx)]
    n = math.hypot(nx_, ny_) or 1
    nx_, ny_ = nx_ / n, ny_ / n
    a0, a1 = (gx - nx_ * 12, gy - ny_ * 12), (gx + nx_ * 12, gy + ny_ * 12)
    S.sols.append(("gue", _bande(T, a0, a1, 4.5), {}))
    for t in np.linspace(-9, 9, 8):
        S.obj("caillou", gx + nx_ * t + rng.uniform(-.8, .8), gy + ny_ * t + rng.uniform(-.8, .8), s=rng.uniform(0.6, 0.8), c=(118, 114, 104))
    # rive du gibet : le bout du gué qui est sur la terre
    bx, by = a1 if not case.eau[int(min(T - 1, max(0, a1[1]))), int(min(T - 1, max(0, a1[0])))] else a0
    _socle(S, bx + 2, by + 1, 17, "herbe_rase", rng, force=1.0, melange=0.15, flou=2.4)
    _socle(S, bx, by, 10, "boue", rng)
    ox, oy = (a0 if (bx, by) == a1 else a1)
    _socle(S, ox, oy, 8, "terre", rng, force=1.0, melange=0.2, flou=2)
    S.objets.append(dict(type="gibet2", x=bx + 3, y=by + 2, h=16, l=10, ang=0.15, pendus=2, corbeaux=3))
    for k in range(3):
        S.obj("crane_pieu", bx - 7 + k * 2.2, by + 7 + k * .5)
    S.obj("poteau", bx - 4, by - 2, sorte="torche")
    S.lumieres.append((bx - 4, by - 2, 3, "lanterne"))
    S.obj("arbre_mort", bx + 11, by - 5, h=11)
    _herbes(S, bx, by, 12, 18, rng, c=(84, 96, 66))
    return S


def hutte_sorciere(case, g):
    """Hutte de sorcière : hutte de travers sur pilotis près d'une mare, chaudron à la lueur verte et fumée verte,
    arbres morts tordus, pieux à crânes, herbes qui sèchent."""
    S, rng = Scene(case, 1, g), random.Random(g)
    x, y = _ancre(case)
    _socle(S, x, y, 26, "herbe_rase", rng, amp=0.35, force=1.0, melange=0.12, flou=2.4)
    _socle(S, x, y, 15, "boue", rng, amp=0.4, force=0.9, melange=0.2)
    mare = tache(case.T, x - 10, y + 7, 5, rng, amp=0.3)
    S.sols.append(("fosse", [mare, tache(case.T, x - 10, y + 7, 3.5, rng, amp=0.2)], {}))
    for (u, v) in ((-3, -3), (3, -3), (3, 3), (-3, 3)):
        S.obj("poteau", x + u, y + v, sorte="pieu")
    S.bat(x, y - 1.5, 7, 8, 0.35, 5.5, toit="pignon", mat="sombre")
    S.obj("chaudron", x + 8, y + 7)
    S.fumees.append((x + 8, y + 7, 1.5, "verte"))
    S.lumieres.append((x + 8, y + 7, 1, "sort"))
    S.lumieres.append((x + 1, y + 1, 3, "sort"))
    for k in range(5):
        a = rng.uniform(0, 6.28)
        S.obj("crane_pieu", x + 14 * math.cos(a), y + 12 * math.sin(a))
    for _ in range(5):
        a = rng.uniform(0, 6.28)
        S.obj("arbre_mort", x + 17 * math.cos(a), y + 15 * math.sin(a), h=rng.uniform(9, 14))
    S.obj("sechoir", x - 7, y - 6, ang=0.3)
    _ronces(S, x, y, 20, 14, rng, rmin=0.7)
    _herbes(S, x, y, 18, 20, rng, c=(74, 88, 58))
    return S


def caverne(case, g):
    """Caverne : éperon rocheux (rochers empilés en colline), gueule sombre étayée de poutres, éboulis, torche, sentier."""
    S, rng = Scene(case, 1, g), random.Random(g)
    x, y = _ancre(case)
    _socle(S, x, y + 2, 22, "roche", rng, amp=0.35)
    _socle(S, x, y + 10, 8, "gravats", rng, amp=0.2, flou=1)
    for k in range(14):
        a = rng.uniform(math.pi * 0.95, math.pi * 2.05)
        d = rng.uniform(4, 15)
        S.obj("rocher", x + d * math.cos(a), y - 2 + d * math.sin(a) * 0.8, r=rng.uniform(3.5, 6), h=rng.uniform(5, 12) * (1.2 - d / 25))
    S.obj("rocher", x - 8.5, y + 3, r=4.5, h=9)
    S.obj("rocher", x + 8.5, y + 3, r=4.5, h=8)
    S.sols.append(("fosse", [tache(case.T, x, y + 3, 4.5, rng, amp=0.15), tache(case.T, x, y + 2.5, 3, rng, amp=0.1)], {}))
    S.obj("gueule", x, y + 4.5, w=8, h=7)
    S.obj("poutre", x - 4.3, y + 4.7, ang=math.pi / 2, l=0.1, z0=0, z1=6.5)
    S.obj("poutre", x + 4.3, y + 4.7, ang=math.pi / 2, l=0.1, z0=0, z1=6.5)
    S.obj("poutre", x, y + 4.7, ang=0, l=10, z0=6.5, z1=6.5)
    for _ in range(8):
        S.obj("caillou", x + rng.uniform(-8, 8), y + rng.uniform(6, 14), s=rng.uniform(0.6, 1.2), c=(120, 116, 126))
    S.obj("poteau", x + 6, y + 7, sorte="torche")
    S.lumieres.append((x + 6, y + 7, 3, "torche"))
    S.chemins.append(([(x, y + 6), (x + 3, y + 16), (x - 1, y + 28)], 1.6))
    _herbes(S, x, y + 6, 18, 14, rng, c=(110, 112, 96))
    return S


def moulin_ruine(case, g):
    """Moulin en ruine : tour de pierre au toit crevé, ailes réduites à leur squelette (un lambeau de toile),
    meunerie effondrée, meules de pierre au sol, ronces."""
    S, rng = Scene(case, 1, g), random.Random(g)
    x, y = _ancre(case)
    _socle(S, x, y, 24, "terre", rng, usure=True)
    S.objets.append(dict(type="tour", x=x, y=y, h=22, w=12, toit="cone_creve", mat="moulin"))
    S.obj("fentes", x, y + 0.01, h=22, w=12, niveaux=(8, 15))
    S.obj("squelette_ailes", x, y + 6.2, h=20, phase=0.12, l=1.45)
    _maison_ruinee(S, x + 17, y + 6, 8, 13, 0.3, 5, rng, brulee=False)
    for k in range(2):
        S.obj("caillou", x - 9 + k * 4, y + 10 + k * 2, s=1.8, c=(170, 166, 160))
    _ronces(S, x, y, 18, 16, rng, rmin=0.5)
    _herbes(S, x, y, 18, 26, rng, cailloux=8)
    return S


def cairn(case, g, x=None, y=None):
    """Cairn de la mission 3 : grand tertre de pierres sèches levé en cône, le manteau plié de messire Aymeric
    posé au sommet ; à côté, la terre fraîchement fouillée et une fosse sombre d'où sortent les morts, ossements,
    pioche et pelle ; deux petits cairns de bornage. La nuit, une lueur froide monte de la fosse."""
    S, rng = Scene(case, 1, g), random.Random(g)
    if x is None:
        x, y = _ancre(case)
    _socle(S, x, y + 3, 22, "herbe_rase", rng, amp=0.35, force=0.75)
    fx, fy = x + 11, y + 9                                                    # la fouille, au sud-est
    _socle(S, fx, fy, 9, "terre", rng, amp=0.4, force=0.95)
    _socle(S, fx, fy, 4.5, "boue", rng, amp=0.3, force=1.0, melange=0.1, flou=1.2)
    _socle(S, fx, fy - .3, 2.6, "cendre", rng, amp=0.25, force=1.0, melange=0.0, flou=0.8)
    pierre = [(150, 144, 136), (138, 134, 130), (160, 152, 140), (126, 124, 124), (144, 140, 128)]
    zc = 0
    for k, (R, n) in enumerate(((9.5, 18), (8.0, 15), (6.5, 12), (5.0, 10), (3.6, 7), (2.2, 5))):
        for i in range(n):
            a = i / n * 2 * math.pi + rng.uniform(-.12, .12) + k * .4
            S.obj("rocher", x + R * math.cos(a), y + R * 0.85 * math.sin(a), r=rng.uniform(1.8, 2.5) * (1 - k * .06),
                  h=rng.uniform(1.8, 2.4), z0=zc, c=rng.choice(pierre))
        zc += 1.9
    for i in range(3):                                                        # cœur du tas (le haut se lit plein)
        S.obj("rocher", x + rng.uniform(-1, 1), y + rng.uniform(-1, 1), r=2.0, h=1.9, z0=zc - 1.9, c=rng.choice(pierre))
    S.obj("rocher", x, y, r=1.7, h=1.6, z0=zc, c=(168, 160, 150))            # pierre de faîte
    S.obj("manteau", x, y + .2, z=zc + 1.4, ang=0.35, e=1.6)
    for _ in range(10):                                                       # pierres arrachées autour de la fosse
        a, d = rng.uniform(0, 6.28), rng.uniform(5, 9)
        S.obj("rocher", fx + d * math.cos(a), fy + d * 0.8 * math.sin(a), r=rng.uniform(.8, 1.4), h=rng.uniform(.6, 1.1), c=rng.choice(pierre))
    for _ in range(8):                                                        # ossements
        S.obj("caillou", fx + rng.uniform(-6, 6), fy + rng.uniform(-3, 6), s=rng.uniform(.35, .55), c=(226, 218, 198))
    S.obj("crane_pieu", fx + 6, fy - 4)
    S.obj("poutre", fx - 6, fy + 5, ang=0.6, l=4.5, z0=0.3, z1=0.3)          # pelle et pioche abandonnées
    S.obj("poutre", fx - 8, fy + 3, ang=2.2, l=3.8, z0=0.3, z1=0.3)
    for (u, v) in ((-19, 8), (16, -12)):                                      # petits cairns de bornage
        for k in range(3):
            S.obj("rocher", x + u, y + v, r=1.6 - k * .4, h=1.2, z0=k * 1.2, c=rng.choice(pierre))
    S.lumieres.append((fx, fy, 1, "sort"))
    _herbes(S, x, y, 22, 28, rng, c=(104, 112, 80), cailloux=10, cc=(140, 134, 128))
    return S

def mine_ruine(case, g, x=None, y=None):
    """La vieille mine de fer (mission 5) : un éperon rocheux, l'entrée d'une galerie étayée de rondins dont la
    poutre maîtresse a cédé et dont la moitié est bouchée d'éboulis ; rails rouillés qui sortent, wagonnet renversé,
    terril de déblais rouille, outils abandonnés, arbre mort. Pas de lumière : la mine est morte."""
    S, rng = Scene(case, 1, g), random.Random(g)
    if x is None:
        x, y = _ancre(case)
    _socle(S, x, y + 4, 20, "gravats", rng, amp=0.35, force=0.8)
    _socle(S, x + 9, y + 11, 7, "terre", rng, amp=0.4, force=0.9)
    _socle(S, x - 10, y + 10, 6, "boue", rng, amp=0.4, force=0.85, melange=0.3)
    roc = [(96, 90, 98), (108, 100, 104), (88, 84, 94), (116, 106, 102)]
    for k in range(18):                                       # l'éperon : rochers en colline derrière l'entrée
        a = rng.uniform(math.pi * 0.92, math.pi * 2.08)
        d = rng.uniform(4, 16)
        S.obj("rocher", x + d * math.cos(a), y - 2 + d * math.sin(a) * 0.8, r=rng.uniform(3.5, 6.2), h=rng.uniform(5, 12) * (1.2 - d / 26), c=rng.choice(roc))
    S.obj("rocher", x - 8.5, y + 3, r=4.6, h=8.5, c=roc[0])
    S.obj("rocher", x + 8.5, y + 3, r=4.4, h=7.5, c=roc[2])
    S.obj("gueule", x, y + 4.6, w=9.5, h=8, lueur=False)
    # étais : deux montants, la poutre maîtresse cassée qui pend en biais
    S.obj("buche", x - 4.3, y + 4.8, ang=math.pi / 2, l=.1, z0=0, z1=6.8, r=.5)
    S.obj("buche", x + 4.3, y + 4.8, ang=math.pi / 2, l=.1, z0=0, z1=4.5, r=.5)
    S.obj("buche", x - 1.2, y + 4.9, ang=0.15, l=6.6, z0=6.8, z1=3.2, r=.48)
    S.obj("buche", x + 4.6, y + 6.3, ang=2.4, l=4.0, z0=.3, z1=.3, r=.45)
    for _ in range(9):                                        # éboulis qui bouche la moitié droite
        S.obj("rocher", x + rng.uniform(.5, 4), y + 5 + rng.uniform(-.3, 1.2), r=rng.uniform(.9, 1.6), h=rng.uniform(.8, 2.2), c=rng.choice(roc))
    # rails rouillés qui sortent de la galerie, une traverse sur deux arrachée
    for s_ in (-1, 1):
        S.chemins.append(([(x - 1.5 + s_ * .9, y + 6), (x - 2 + s_ * .9, y + 12), (x - 4 + s_ * .9, y + 20)], .35))
    for k in range(6):
        if k % 2 == 0 or rng.random() < .4:
            t = k / 5
            S.obj("buche", x - 1.5 - t * 2.5, y + 6.5 + t * 13, ang=0.1, l=2.6, z0=.15, z1=.15, r=.25, c=(96, 74, 56))
    S.obj("wagonnet", x - 7, y + 14, ang=0.5)
    for _ in range(10):                                       # minerai répandu, rouge rouille
        S.obj("caillou", x - 7 + rng.uniform(-3, 3), y + 16 + rng.uniform(-1, 3), s=rng.uniform(.4, .7), c=(128, 72, 52))
    for _ in range(12):                                       # terril de déblais
        a, d = rng.uniform(0, 6.28), rng.uniform(0, 4)
        S.obj("rocher", x + 10 + d * math.cos(a), y + 12 + d * .8 * math.sin(a), r=rng.uniform(.8, 1.4), h=rng.uniform(.6, 1.4) * (1.3 - d / 5), c=(120, 84, 66))
    S.obj("poutre", x + 6, y + 17, ang=0.9, l=4, z0=0.3, z1=0.3)              # pioche abandonnée
    S.obj("arbre_mort", x - 15, y + 4, h=10)
    _herbes(S, x, y + 6, 18, 14, rng, c=(104, 106, 90), cailloux=8, cc=(126, 118, 116))
    return S

def _assise(S, p0, p1, rng, pierre, h=.8):
    """Assise de mur rasée : une file de pierres inégales qui affleurent, avec des manques."""
    L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    k = max(2, int(L / 1.5))
    for i in range(k + 1):
        if rng.random() < .15:
            continue
        t = i / k
        S.obj("rocher", p0[0] + (p1[0] - p0[0]) * t + rng.uniform(-.3, .3), p0[1] + (p1[1] - p0[1]) * t + rng.uniform(-.3, .3),
              r=rng.uniform(.8, 1.15), h=h * rng.uniform(.6, 1.3), c=rng.choice(pierre))


def fondations(case, g, x=None, y=None):
    """Fondations de la vieille enceinte (mission 4) : le tracé d'une enceinte rasée au ras du sol, assises de
    pierre qui affleurent dans l'herbe, bases de tours rondes, seuil de la porte ; un seul pan de mur encore
    debout, cassé en escalier ; pierres tombées, ronces et herbes qui reprennent tout."""
    S, rng = Scene(case, 1, g), random.Random(g)
    if x is None:
        x, y = _ancre(case)
    _socle(S, x, y, 24, "herbe_rase", rng, amp=0.3, force=0.7)
    pierre = [(150, 144, 134), (138, 132, 126), (160, 152, 140)]
    n, R = 11, 18
    pts = [(x + R * math.cos(i / n * 2 * math.pi + .2) * rng.uniform(.95, 1.05), y + R * .86 * math.sin(i / n * 2 * math.pi + .2) * rng.uniform(.95, 1.05)) for i in range(n)]
    debout = min(range(n), key=lambda i: pts[i][1] + pts[(i + 1) % n][1])   # le pan resté debout : au nord, il se voit
    for i in range(n):
        p0, p1 = pts[i], pts[(i + 1) % n]
        if i == 8:                                                # la porte : un seuil de dalles, pas de mur
            S.obj("rocher", (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, r=1.6, h=.3, c=(166, 158, 146))
            continue
        if i == debout:
            m = (p0[0] * .45 + p1[0] * .55, p0[1] * .45 + p1[1] * .55)
            _mur(S, p0, m, 8.5, "vieille")                      # pleine hauteur
            q = (p0[0] * .25 + p1[0] * .75, p0[1] * .25 + p1[1] * .75)
            _mur(S, m, q, 5.0, "vieille")                       # cassé en escalier
            _assise(S, q, p1, rng, pierre)
            for _ in range(7):                                    # pierres tombées au pied
                t = rng.uniform(.4, 1)
                S.obj("rocher", p0[0] + (p1[0] - p0[0]) * t + rng.uniform(-1, 3), p0[1] + (p1[1] - p0[1]) * t + rng.uniform(1, 4),
                      r=rng.uniform(.8, 1.4), h=rng.uniform(.6, 1.2), c=rng.choice(pierre))
            continue
        if rng.random() < .2:                                    # une assise disparue sous l'herbe
            continue
        _assise(S, p0, p1, rng, pierre)
    for i in (0, 4, 7):                                           # bases de tours rondes, rasées
        S.objets.append(dict(type="tour", x=pts[i][0], y=pts[i][1], h=rng.uniform(.8, 1.6), w=5, toit="ruine", mat="vieille"))
    # fondation d'un bâtiment intérieur
    bx, by = x - 3, y - 2
    for (a, b) in (((-5, -3), (5, -3)), ((5, -3), (5, 4)), ((-5, 4), (1, 4)), ((-5, -3), (-5, 4))):
        _assise(S, (bx + a[0], by + a[1]), (bx + b[0], by + b[1]), rng, pierre, h=.5)
    for _ in range(14):
        a, d = rng.uniform(0, 6.28), rng.uniform(4, 22)
        S.obj("rocher", x + d * math.cos(a), y + d * .86 * math.sin(a), r=rng.uniform(.6, 1.1), h=rng.uniform(.4, .9), c=rng.choice(pierre))
    _ronces(S, x, y, 22, 22, rng, rmin=0.5)
    _herbes(S, x, y, 24, 50, rng, c=(98, 112, 74), cailloux=12, cc=(146, 140, 132))
    return S

LIEUX = [
    ("Tour de guet", "pilotis, échelle, feu de veille", tour_guet, 42),
    ("Hameau brûlé", "murs cassés, poutres calcinées", ruines_village, 41),
    ("Sanctuaire de la lune", "piliers, dais au croissant", sanctuaire_lune, 24),
    ("Cercle de pierres", "menhirs sur herbe rase", cercle_pierres, 19),
    ("Gué-aux-Pendus", "gué de galets, gibet, corbeaux", gue_aux_pendus, 11, (894, 355)),
    ("Hutte de sorcière", "pilotis, mare, lueur verte", hutte_sorciere, 11),
    ("Caverne", "éperon rocheux, gueule étayée", caverne, 23),
    ("Moulin en ruine", "ailes en squelette, toit crevé", moulin_ruine, 34),
    ("Vieille mine de fer", "galerie effondrée, wagonnet renversé", mine_ruine, 30),
    ("Fondations de la vieille enceinte", "murs rasés, un pan debout", fondations, 17),
    ("Cairn d'Aymeric", "manteau plié, fosse des morts", cairn, 10),
]
