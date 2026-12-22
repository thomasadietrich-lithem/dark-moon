"""Ruines des bâtiments détruits : on rejoue le générateur du bâtiment (même case, même graine, même niveau),
puis on « ruine » la scène objet par objet. Tout reste à sa place exacte : le joueur reconnaît ce qui était là.
  - maisons, granges, ateliers → murs calcinés à hauteurs cassées (un pignon tient), poutres noires tombées dedans
  - tours rondes → moignon de pierre ; grues, ailes, échafaudages → poutres au sol
  - champs, pâturages, cours → sol en cendres (les parcelles se devinent encore)
  - bêtes, gens, lumières, fumées → disparus ; stocks et charrettes → tas noircis
Rendu avec le moteur du jeu (art/batiments/rendu.py), puis assombri et désaturé là où le feu est passé."""
import math, random, sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
import rendu
from rendu import Rendu, K

BRULE = (70, 60, 56)


class RenduRuine(Rendu):
    def mur(self, o):
        p0, p1, h = o["p0"], o["p1"], o["h"]
        ex, ey = p1[0] - p0[0], p1[1] - p0[1]
        n = math.hypot(ex, ey) or 1
        nx, ny = -ey / n * .9, ex / n * .9
        f = [(p0[0] - nx, p0[1] - ny), (p1[0] - nx, p1[1] - ny), (p1[0] + nx, p1[1] + ny), (p0[0] + nx, p0[1] + ny)]
        self.ombre(f, h)
        c = o.get("c", (120, 108, 100))
        for a, b, nx_, ny_ in rendu._faces_sud(f, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2):
            self.poly([a + (0,), b + (0,), b + (h,), a + (h,)], self.couleur(c, 0.62 + 0.5 * max(0, nx_ * rendu.LUM[0] + ny_ * rendu.LUM[1])))
        self.poly([p + (h,) for p in f], self.couleur((40, 34, 32), 1))         # arête noircie

    def petit(self, o):
        if o["type"] == "poutre":
            x, y, a, l = o["x"], o["y"], o["ang"], o["l"]
            p0 = self.P(x - math.cos(a) * l / 2, y - math.sin(a) * l / 2, o["z0"])
            p1 = self.P(x + math.cos(a) * l / 2, y + math.sin(a) * l / 2, o["z1"])
            self.d.line([p0, p1], fill=(34, 28, 26, 255), width=max(2, int(K * .55)))
            return
        if o["type"] == "gravats":
            X, Y = self.P(o["x"], o["y"], 0)
            r = o["r"] * K
            self.d.ellipse([X - r, Y - r * .6, X + r, Y + r * .6], fill=self.couleur(o.get("c", (96, 88, 84)), 1) + (255,))
            return
        super().petit(o)


def _murs_casses(S, o, rng, out):
    x, y, w, l, a, h = o["x"], o["y"], o["w"], o["l"], o["ang"], o["h"]
    ca, sa = math.cos(a), math.sin(a)
    P = lambda u, v: (x + u * ca - v * sa, y + u * sa + v * ca)
    coins = [P(-l / 2, -w / 2), P(l / 2, -w / 2), P(l / 2, w / 2), P(-l / 2, w / 2)]
    c = rendu.MURS.get(o.get("mat"), (150, 140, 130))
    c = tuple(int(v * .85 + 20) for v in c)                               # le mur garde sa couleur (on reconnaît le bâtiment)
    for i in range(4):
        a0, b0 = coins[i], coins[(i + 1) % 4]
        for k in range(3):
            if rng.random() < .15:
                continue
            q0 = (a0[0] + (b0[0] - a0[0]) * k / 3, a0[1] + (b0[1] - a0[1]) * k / 3)
            q1 = (a0[0] + (b0[0] - a0[0]) * (k + 1) / 3, a0[1] + (b0[1] - a0[1]) * (k + 1) / 3)
            pignon = i in (1, 3) and k == 1 and rng.random() < .6
            hh = h * (1.05 if pignon else rng.uniform(.45, .85))
            out.append(dict(type="mur", x=(q0[0] + q1[0]) / 2, y=(q0[1] + q1[1]) / 2, p0=q0, p1=q1, h=hh, c=c))
    for _ in range(3):
        out.append(dict(type="poutre", x=x + rng.uniform(-l / 4, l / 4), y=y + rng.uniform(-w / 4, w / 4),
                        ang=a + rng.uniform(-.6, .6), l=rng.uniform(l * .45, l * .85), z0=rng.uniform(.1, .8), z1=rng.uniform(.3, h * .9)))
    for _ in range(4):
        out.append(dict(type="gravats", x=x + rng.uniform(-l / 2, l / 2), y=y + rng.uniform(-w / 2, w / 2), r=rng.uniform(.6, 1.2), c=c))


GARDER = {"puits_eau", "puits", "rails", "pilotis", "ponton", "terril", "trou_glace", "four_fer", "blocs", "briques", "tas_argile"}


def ruiner(S, seed):
    """Transforme la scène en place. Renvoie le masque (T × T) des endroits brûlés."""
    rng = random.Random(seed)
    T = S.case.T
    brule = np.zeros((T, T), bool)
    out = []
    yy, xx = np.mgrid[0:T, 0:T]
    def tache(x, y, r):
        brule[((xx - x) ** 2 + ((yy - y) / .8) ** 2) < r * r] = True
    for o in S.objets:
        t = o["type"]
        if t == "bat":
            _murs_casses(S, o, rng, out); tache(o["x"], o["y"], max(o["w"], o["l"]) * .75)
        elif t in ("tour",) or (t == "rond"):
            o2 = dict(o); o2["h"] = o.get("h", 6) * .35; out.append(o2); tache(o["x"], o["y"], 4)
        elif t == "enceinte":
            out.append(o)
        elif t in ("grue", "ailes", "sechoir", "pilotis_", "filet", "nasse", "abri_glace", "meule_charbon"):
            for _ in range(2):
                out.append(dict(type="poutre", x=o["x"] + rng.uniform(-2, 2), y=o["y"] + rng.uniform(-2, 2), ang=rng.uniform(0, 3.14), l=rng.uniform(3, 6), z0=.2, z1=.4))
            tache(o["x"], o["y"], 3)
        elif t in ("stock", "tas_bois", "meule_foin", "charrette", "wagonnet"):
            out.append(dict(type="gravats", x=o["x"], y=o["y"], r=2.2, c=(52, 46, 44))); tache(o["x"], o["y"], 3)
        elif t in GARDER:
            out.append(o)
        elif t in ("barque",):
            o2 = dict(o); out.append(o2)
        # bêtes, gens, chèvres, poteaux, souches… disparaissent
    S.objets = out
    sols = []
    for sorte, m, opt in S.sols:
        if sorte in ("champ", "paturage", "potager"):
            brule |= (m > 0)
        sols.append((sorte, m, opt))
    S.sols = sols
    S.lumieres = []
    S.fumees = []
    if hasattr(S, "chemins"):
        pass
    return ndimage.binary_dilation(brule, iterations=1)


def assombrir(im, brule, D, objets=None):
    """Cendre : désature, assombrit et refroidit là où le feu est passé (bord adouci)."""
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    m = np.kron(brule.astype(np.float32), np.ones((D, D), np.float32))[:a.shape[0], :a.shape[1]]
    m = ndimage.gaussian_filter(m, D * 1.2)
    if objets is not None:
        m = m * (1 - objets)
    m = m[..., None]
    g = a.mean(-1, keepdims=True)
    cendre = g * .42 + np.array([30, 28, 34], np.float32)
    return Image.fromarray(np.clip(a * (1 - m * .85) + cendre * m * .85, 0, 255).astype(np.uint8))
