"""Dark Moon — bâtiments sur la carte : lecture de la carte et outils de placement.

Tout est en pixels du sol 2560 × 1440 (« px sol »), dans le repère d'un recadrage autour d'une case.
"""
import json
import math
import random

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage.graph import MCP_Geometric

import os
EXPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "export") + "/"


class Carte:
    """Le sol d'une saison et les masques (régions, eau, glace) agrandis au sol 2560 × 1440."""

    def __init__(self, saison="ete"):
        self.saison = saison
        # variation d'une carte (fil CARTE) : CARTE_VAR=art/export/cartes/avalune_1/ → son sol et ses biomes
        var = os.environ.get("CARTE_VAR", "")
        self.sol = Image.open((var or EXPORT) + f"carte_sol_{saison}.webp").convert("RGB")
        reg = np.array(Image.open(EXPORT + "regions.png"))
        self.regions = np.kron(reg, np.ones((2, 2), dtype=reg.dtype))
        eau = np.array(Image.open(EXPORT + "carte_eau.png").convert("L"))
        self.eau = np.kron(eau > 100, np.ones((2, 2), dtype=bool))
        gl = np.array(Image.open(EXPORT + "carte_glace.png").convert("L"))
        self.glace = np.kron(gl > 100, np.ones((2, 2), dtype=bool))
        self.info = {r["id"]: r for r in json.load(open((var or EXPORT) + "regions.json"))}
        # routes de la carte (tracé exact exporté par extraire_routes.py, en px sol 2560 × 1440)
        rj = json.load(open(os.path.join(os.path.dirname(__file__), "routes_carte.json")))
        self.routes = [[tuple(p) for p in r] for r in rj["routes"]]
        self.ponts = [(x * 2, y * 2) for x, y in json.load(open(EXPORT + "ponts.json"))]
        self.ajouts = []          # routes ajoutées par les groupes (px sol global)
        self.biome_px = np.zeros(self.regions.shape, dtype=np.uint8)
        codes = {"bois": 1, "montagne": 2, "lac": 3}
        for rid, inf in self.info.items():
            c = codes.get(inf["biome"])
            if c:
                self.biome_px[self.regions == rid + 1] = c

    def case(self, rid, taille=380, centre=None):
        return Case(self, rid, taille, centre)


class Case:
    """Un recadrage carré autour d'une case, avec ses masques locaux."""

    def __init__(self, carte, rid, taille, centre):
        self.carte, self.rid, self.T = carte, rid, taille
        inf = carte.info[rid]
        self.biome, self.ressource = inf["biome"], inf["ressource"]
        m = carte.regions == rid + 1
        ys, xs = np.nonzero(m)
        cx, cy = (centre if centre else (int(xs.mean()), int(ys.mean())))
        # cartes qui touchent le bord de l'image (campagne 2) : le recadrage reste dans l'image
        H, W = carte.regions.shape
        cx = min(max(cx, taille // 2), W - (taille - taille // 2)); cy = min(max(cy, taille // 2), H - (taille - taille // 2))
        self.x0, self.y0 = cx - taille // 2, cy - taille // 2
        sl = (slice(self.y0, self.y0 + taille), slice(self.x0, self.x0 + taille))
        self.M = m[sl].copy()
        self.eau = carte.eau[sl].copy()
        self.glace = carte.glace[sl].copy()
        self.sol = carte.sol.crop((self.x0, self.y0, self.x0 + taille, self.y0 + taille))
        self.rgb = np.asarray(self.sol).astype(float) / 255
        terre = self.M & ~self.eau
        self.terre = terre
        self.dbord = ndimage.distance_transform_edt(terre)          # distance au bord de la case ou à l'eau
        self.deau = ndimage.distance_transform_edt(~self.eau)        # distance à l'eau
        self.occupe = np.zeros_like(terre)
        self.biome = carte.biome_px[sl]
        self.ile = carte.regions[sl] > 0
        ys, xs = np.nonzero(terre)
        self.cx, self.cy = xs.mean(), ys.mean()
        self.routes_locales = []
        for r in carte.routes:
            pts = [(x - self.x0, y - self.y0) for x, y in r]
            if any(0 <= x < taille and 0 <= y < taille for x, y in pts):
                self.routes_locales.append(pts)
        self.couleur_route = self._couleur_route()
        self.occupe |= self.masque_routes(10, avec_ajouts=False)      # on ne bâtit pas sur les routes
        # direction vers le centre de l'île (là où arrivent les chemins)
        gx, gy = 1280 - (self.x0 + self.cx), 720 - (self.y0 + self.cy)
        n = math.hypot(gx, gy) or 1
        self.vers_centre = (gx / n, gy / n)

    # ---------- réseau routier ----------
    def masque_routes(self, largeur=7, avec_ajouts=True):
        im = Image.new("L", (self.T, self.T), 0)
        d = ImageDraw.Draw(im)
        for pts in self.routes_locales:
            d.line(pts, fill=255, width=largeur)
        if avec_ajouts:
            for r in self.carte.ajouts:
                d.line([(x - self.x0, y - self.y0) for x, y in r], fill=255, width=max(3, largeur - 3))
        return np.asarray(im) > 0

    def _couleur_route(self):
        m = self.masque_routes(4, avec_ajouts=False) & ~self.eau
        if m.sum() < 20:
            return (172, 148, 112)
        px = (self.rgb[m] * 255)
        return tuple(int(v) for v in np.median(px, axis=0))

    def relier(self, depart, occupe_extra=None):
        """Chemin le plus court du groupe vers le réseau (routes de la carte et routes déjà posées).
        L'eau ne se traverse que sur un pont ; la forêt et les cultures coûtent plus cher."""
        R = 2          # calcul à demi-résolution
        res = self.masque_routes()
        cost = np.ones((self.T, self.T))
        # relief doux : bruit basse fréquence fixe pour la carte (même tracé à chaque rendu)
        rs = np.random.RandomState((int(self.x0) * 7919 + int(self.y0) * 104729) % (2 ** 31))
        bruit = ndimage.gaussian_filter(rs.rand(self.T, self.T), self.T / 14)
        bruit = (bruit - bruit.min()) / (np.ptp(bruit) + 1e-9)
        cost += 2.2 * bruit ** 1.5
        # suivre le terrain : éviter les ruptures de teinte du sol peint
        lum = ndimage.gaussian_filter(self.rgb.mean(-1), 3)
        gr = np.hypot(ndimage.sobel(lum, 0), ndimage.sobel(lum, 1))
        cost += 4.0 * np.clip(gr / (np.percentile(gr, 95) + 1e-9), 0, 1)
        cost[self.biome == 1] = 3.0
        cost[self.biome == 2] = 1.6
        if occupe_extra is not None:
            cost[occupe_extra] = 5.0
        pont = np.zeros_like(res)
        yy, xx = np.ogrid[0:self.T, 0:self.T]
        for px, py in self.carte.ponts:
            pont |= (xx - (px - self.x0)) ** 2 + (yy - (py - self.y0)) ** 2 < 14 ** 2
        eau = ndimage.binary_dilation(self.eau, iterations=2)
        cost[eau & ~res & ~pont] = 1e6
        cost[~self.ile] = 1e6
        cost[res] = 0.15
        cs = cost[::R, ::R]
        cible = res[::R, ::R]
        s = (int(min(self.T - 1, max(0, depart[1])) // R), int(min(self.T - 1, max(0, depart[0])) // R))
        cs[s] = 1.0
        tg = np.argwhere(cible)
        if len(tg) == 0:
            return []
        m = MCP_Geometric(cs, fully_connected=True)
        costs, _ = m.find_costs([s])
        k = int(np.argmin(costs[tg[:, 0], tg[:, 1]]))
        if costs[tg[k, 0], tg[k, 1]] > 1e5:
            return []
        chemin = m.traceback(tuple(tg[k]))
        pts = [(x * R + R / 2, y * R + R / 2) for y, x in chemin]
        return pts

    # ---------- détection des points d'intérêt ----------
    def trous_d_eau(self):
        """Argilière : les trous d'eau boueuse peints dans le sol (bleu sombre entouré d'argile rouge)."""
        r, g, b = self.rgb[..., 0], self.rgb[..., 1], self.rgb[..., 2]
        trou = self.M & (b > r + 0.02) & (b > 0.25) & (r < 0.45)
        trou = ndimage.binary_opening(trou, iterations=1)
        lab, n = ndimage.label(trou)
        out = []
        for k in range(1, n + 1):
            ys, xs = np.nonzero(lab == k)
            if len(xs) < 25:
                continue
            out.append((xs.mean(), ys.mean(), math.sqrt(len(xs) / math.pi), lab == k))
        return out

    def sommet_plateau(self):
        """Plateau rocheux : le dessus clair et plat (sans la falaise)."""
        hsv_v = self.rgb.max(axis=2)
        sat = hsv_v - self.rgb.min(axis=2)
        top = self.terre & (hsv_v > 0.42) & (sat < 0.16)
        top = ndimage.binary_opening(top, iterations=2)
        lab, n = ndimage.label(top)
        if n == 0:
            return self.terre
        tailles = ndimage.sum(top, lab, range(1, n + 1))
        return lab == (1 + int(np.argmax(tailles)))

    def rive(self, eau_libre):
        """Points de terre de la case à 2-5 px de l'eau libre."""
        d = ndimage.distance_transform_edt(~eau_libre)
        return self.terre & (d > 2) & (d < 6)

    # ---------- occupation ----------
    def libre(self, x, y, r, masque=None, marge=4):
        xi, yi = int(round(x)), int(round(y))
        if not (0 <= xi < self.T and 0 <= yi < self.T):
            return False
        base = self.terre if masque is None else masque
        if not base[yi, xi] or self.dbord[yi, xi] < marge + r * 0.6:
            return False
        r = int(math.ceil(r))
        y0, y1, x0, x1 = max(0, yi - r), min(self.T, yi + r + 1), max(0, xi - r), min(self.T, xi + r + 1)
        yy, xx = np.ogrid[y0:y1, x0:x1]
        disque = (xx - x) ** 2 + (yy - y) ** 2 <= r * r
        return not (self.occupe[y0:y1, x0:x1] & disque).any()

    def prendre(self, x, y, r):
        r = int(math.ceil(r))
        yy, xx = np.ogrid[0:self.T, 0:self.T]
        self.occupe |= (xx - x) ** 2 + (yy - y) ** 2 <= r * r

    def prendre_masque(self, m):
        self.occupe |= m


def tache(T, cx, cy, r, rng, bosses=5, amp=0.25):
    """Masque d'une tache irrégulière (clairière, fosse, cour)."""
    yy, xx = np.mgrid[0:T, 0:T].astype(float)
    a = np.arctan2(yy - cy, xx - cx)
    rr = np.full_like(a, r)
    for k in range(2, 2 + bosses):
        rr += r * amp / k * np.cos(k * a + rng.uniform(0, 6.28))
    return np.hypot(xx - cx, yy - cy) <= rr


def voronoi(T, graines, zone):
    """Étiquettes 1..n des parcelles (cellule la plus proche), 0 hors zone."""
    yy, xx = np.mgrid[0:T, 0:T].astype(float)
    best = np.full((T, T), 1e9)
    lab = np.zeros((T, T), dtype=int)
    for k, (gx, gy) in enumerate(graines):
        d = (xx - gx) ** 2 + (yy - gy) ** 2
        sel = d < best
        best[sel] = d[sel]
        lab[sel] = k + 1
    lab[~zone] = 0
    return lab
