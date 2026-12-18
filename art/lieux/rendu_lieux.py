"""Dark Moon — rendu des lieux posés sur la carte (ruines, tours, lieux nommés).

Ajoute au rendu des bâtiments :
- le « socle » : un sol propre au lieu (terre battue, dalles, boue, herbe rase…) aux bords fondus,
  pour poser le lieu sur n'importe quel paysage ;
- des volumes nouveaux : rochers, tour de guet en bois, toits en pyramide, pendus, corbeaux,
  arbres morts, crânes sur pieux, dais gravé d'un croissant, étendard déchiré, ailes de moulin en squelette,
  meurtrières sur les tours rondes, gué de pierres.
"""
import math
import random

import numpy as np
from PIL import Image
from scipy import ndimage

from rendu import K, LUM, Rendu, _faces_sud, mix

SOCLES = {
    "terre": (122, 104, 82), "dalles": (150, 144, 140), "boue": (70, 66, 52), "herbe_rase": (118, 128, 92),
    "gravats": (132, 124, 122), "cendre": (84, 76, 72), "roche": (112, 108, 118), "sable": (176, 160, 124),
}


class RenduLieux(Rendu):
    # ---------- sols ----------
    def sols(self):
        arr = np.asarray(self.img).astype(float)
        W = self.W
        rs = np.random.RandomState(self.S.g % (2 ** 31))
        bruit = ndimage.gaussian_filter(rs.rand(W // 2, W // 2), 1.5)
        bruit = np.kron((bruit - bruit.mean()) / (bruit.std() + 1e-6), np.ones((2, 2)))[:W, :W]
        grain = ndimage.gaussian_filter(rs.rand(W, W), 0.8)
        grain = (grain - grain.mean()) / (grain.std() + 1e-6)
        for sorte, m, opt in self.S.sols:
            if sorte != "socle":
                continue
            big = np.kron(m.astype(float), np.ones((K, K)))
            # bord fondu et déchiqueté : le sol du lieu se mêle à celui de la case
            alpha = ndimage.gaussian_filter(big, K * opt.get("flou", 3.2))
            alpha = np.clip((alpha - 0.22 + 0.26 * bruit) * 1.7, 0, 1) * opt.get("force", 0.8)
            c = np.array(SOCLES[opt["sol"]], float)
            if self.hiver and opt["sol"] not in ("dalles", "roche"):
                c = np.array(mix(tuple(c), (214, 214, 222), 0.55), float)
            # une teinte qui suit le sol d'en dessous (intégration) + grain
            dessous = arr[..., :3]
            mel = opt.get("melange", 0.4)
            col = c[None, None, :] * (1 - mel) + dessous * mel
            col = col * (1 + 0.07 * bruit[..., None] + 0.05 * grain[..., None])
            if opt["sol"] == "dalles":           # dalles : joints en quinconce
                yy, xx = np.mgrid[0:W, 0:W].astype(float) / K
                cx, cy = opt.get("centre", (0, 0))
                rr = np.hypot(xx - cx, yy - cy)
                aa = np.arctan2(yy - cy, xx - cx)
                joint = (np.abs(np.sin(rr * math.pi / 2.4)) < 0.16) | \
                        (np.abs(np.sin(aa * (6 + np.floor(rr / 2.4) * 3) + np.floor(rr / 2.4))) < 0.09)
                col = col * np.where(joint[..., None], 0.72, 1.0)
            if opt.get("usure"):                  # passage piétiné plus clair vers le centre
                d = ndimage.distance_transform_edt(big > 0.5)
                col = col * (1 + 0.12 * np.clip(d / (K * 10), 0, 1)[..., None])
            arr[..., :3] = arr[..., :3] * (1 - alpha[..., None]) + col * alpha[..., None]
        for sorte, m, opt in self.S.sols:          # gué : bande de sable et de galets à travers l'eau
            if sorte != "gue":
                continue
            big = ndimage.gaussian_filter(np.kron(m.astype(float), np.ones((K, K))), K * 1.2)
            c = np.array((112, 108, 92), float)
            col = c[None, None, :] * (1 + 0.14 * bruit[..., None] + 0.1 * grain[..., None])
            arr[..., :3] = arr[..., :3] * (1 - big[..., None] * 0.7) + col * big[..., None] * 0.7
        self.img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")
        self.S.sols = [s for s in self.S.sols if s[0] not in ("socle", "gue")]
        super().sols()

    # ---------- volumes ----------
    def rocher(self, o):
        x, y, r, h = o["x"], o["y"], o["r"], o["h"]
        rr = random.Random(int(x * 97 + y * 13))
        n = 8
        base = [(x + r * rr.uniform(0.75, 1.15) * math.cos(a), y + r * 0.85 * rr.uniform(0.75, 1.15) * math.sin(a))
                for a in [i / n * 2 * math.pi + rr.uniform(-.2, .2) for i in range(n)]]
        top = [(x + (px - x) * 0.55 + rr.uniform(-.4, .4), y + (py - y) * 0.55 - 0.3) for px, py in base]
        self.ombre(base, h)
        c = o.get("c", (118, 112, 126))
        for i in range(n):
            p0, p1 = base[i], base[(i + 1) % n]
            q0, q1 = top[i], top[(i + 1) % n]
            ex, ey = p1[0] - p0[0], p1[1] - p0[1]
            L = math.hypot(ex, ey) or 1
            nx, ny = ey / L, -ex / L
            mx, my = (p0[0] + p1[0]) / 2 - x, (p0[1] + p1[1]) / 2 - y
            if nx * mx + ny * my < 0:
                nx, ny = -nx, -ny
            if ny < -0.2:
                continue
            sh = 0.55 + 0.55 * max(0, nx * LUM[0] + ny * LUM[1]) + 0.1 * rr.random()
            self.poly([p0 + (0,), p1 + (0,), q1 + (h,), q0 + (h,)], self.couleur(c, sh), trait=False)
        self.poly([p + (h,) for p in top], self.couleur(c, 1.12), trait=False)
        # fissures
        for _ in range(2):
            a = rr.uniform(0, 6.28)
            self.d.line([self.P(x + math.cos(a) * r * .2, y + math.sin(a) * r * .2, h),
                         self.P(x + math.cos(a) * r * .8, y + math.sin(a) * r * .7, h * .4)],
                        fill=self.couleur(c, 0.5) + (255,), width=2)

    def toit_pyr(self, x, y, w, z0, h, c, a=0.0):
        ca, sa = math.cos(a), math.sin(a)
        f = [(x + u * ca - v * sa, y + u * sa + v * ca) for u, v in ((-w / 2, -w / 2), (w / 2, -w / 2), (w / 2, w / 2), (-w / 2, w / 2))]
        apex = (x, y, z0 + h)
        for p0, p1, nx, ny in _faces_sud(f, x, y):
            sh = 0.7 + 0.5 * max(0, nx * LUM[0] + ny * LUM[1])
            self.poly([p0 + (z0,), p1 + (z0,), apex], self.couleur(c, sh, toit=True))
        # faces nord visibles au-dessus (vue plongeante) : un triangle plus sombre
        self.poly([f[0] + (z0,), f[1] + (z0,), apex], self.couleur(c, 0.62, toit=True), trait=False)
        self.poly([f[1] + (z0,), f[2] + (z0,), apex], self.couleur(c, 1.05, toit=True))
        self.poly([f[2] + (z0,), f[3] + (z0,), apex], self.couleur(c, 0.95, toit=True))

    def tour_bois(self, o):
        x, y, h = o["x"], o["y"], o["h"]
        w = o.get("w", 6)
        bois = (112, 84, 62)
        pieds = [(x - w / 2, y - w / 2), (x + w / 2, y - w / 2), (x + w / 2, y + w / 2), (x - w / 2, y + w / 2)]
        self.ombre(pieds, h + 4)
        for p in pieds[:2]:                                     # pieds du fond d'abord
            self.d.line([self.P(*p, 0), self.P(*p, h)], fill=self.couleur(bois, 0.7) + (255,), width=max(3, K // 2))
        for a, b in ((pieds[0], pieds[1]), (pieds[3], pieds[2]), (pieds[0], pieds[3]), (pieds[1], pieds[2])):
            for z0, z1 in ((0.5, h * 0.5), (h * 0.5, h - 0.5)):     # croix de Saint-André
                self.d.line([self.P(*a, z0), self.P(*b, z1)], fill=self.couleur(bois, 0.8) + (255,), width=2)
                self.d.line([self.P(*b, z0), self.P(*a, z1)], fill=self.couleur(bois, 0.8) + (255,), width=2)
        for p in pieds[2:]:
            self.d.line([self.P(*p, 0), self.P(*p, h)], fill=self.couleur(bois, 1.0) + (255,), width=max(3, K // 2))
        # échelle
        lx, ly = x + w / 2 + 1.5, y + 1
        for dx in (-0.6, 0.6):
            self.d.line([self.P(lx + dx, ly + 2, 0), self.P(lx + dx, ly, h)], fill=self.couleur(bois, 0.9) + (255,), width=2)
        for k in range(int(h / 1.4)):
            z = 1 + k * 1.4
            self.d.line([self.P(lx - 0.6, ly + 2 - 2 * z / h, z), self.P(lx + 0.6, ly + 2 - 2 * z / h, z)],
                        fill=self.couleur(bois, 0.9) + (255,), width=2)
        # plateforme, garde-corps, abri et toit
        W2 = w + 2.4
        self.boite_z(x, y, W2, W2, 0, h, 0.8, (130, 98, 70))
        for (u, v) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            self.d.line([self.P(x + u * W2 / 2, y + v * W2 / 2, h + .8), self.P(x + u * W2 / 2, y + v * W2 / 2, h + 3.2)],
                        fill=self.couleur(bois, 0.85) + (255,), width=2)
        rail = [(x - W2 / 2, y - W2 / 2), (x + W2 / 2, y - W2 / 2), (x + W2 / 2, y + W2 / 2), (x - W2 / 2, y + W2 / 2)]
        for i in range(4):
            self.d.line([self.P(*rail[i], h + 2.4), self.P(*rail[(i + 1) % 4], h + 2.4)], fill=self.couleur(bois, 1.0) + (255,), width=2)
        self.toit_pyr(x, y, W2 + 1.2, h + 4.2, 4.2, (88, 64, 50), 0)
        X, Y = self.P(x, y, h + 2)
        self.de.ellipse([X - K * 1.2, Y - K * 1.4, X + K * 1.2, Y + K * 0.2], fill=(255, 170, 70, 255 if self.nuit else 190))

    def gibet(self, o):
        x, y, h = o["x"], o["y"], o.get("h", 13)
        a = o.get("ang", 0)
        L = o.get("l", 8)
        bois = (64, 48, 38)
        p0 = (x - math.cos(a) * L / 2, y - math.sin(a) * L / 2)
        p1 = (x + math.cos(a) * L / 2, y + math.sin(a) * L / 2)
        self.ombre([p0, p1, (p1[0] + .5, p1[1] + .5), (p0[0] + .5, p0[1] + .5)], h)
        for p in (p0, p1):
            self.d.line([self.P(*p, 0), self.P(*p, h + .6)], fill=self.couleur(bois, 0.9) + (255,), width=max(4, int(K * .8)))
            self.d.line([self.P(*p, h - 3), self.P(p[0] + (x - p[0]) * .35, p[1] + (y - p[1]) * .35, h)],
                        fill=self.couleur(bois, 0.8) + (255,), width=3)
        self.d.line([self.P(p0[0], p0[1], h), self.P(p1[0], p1[1], h)], fill=self.couleur(bois, 1.0) + (255,), width=max(4, int(K * .8)))
        n = o.get("pendus", 2)
        rr = random.Random(int(x * 7))
        for k in range(n):
            t = (k + 1) / (n + 1)
            px, py = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t
            sw = math.sin(self.temps * 1.2 + k) * 0.3
            self.d.line([self.P(px, py, h), self.P(px + sw, py, h - 2.2)], fill=(150, 130, 100, 255), width=2)
            # silhouette : tête, corps, jambes
            X, Y = self.P(px + sw, py, h - 2.6)
            self.d.ellipse([X - K * .55, Y - K * .55, X + K * .55, Y + K * .55], fill=(52, 44, 44, 255))
            X2, Y2 = self.P(px + sw * 1.2, py, h - 6.2)
            self.d.polygon([(X - K * .8, Y + K * .4), (X + K * .8, Y + K * .4), (X2 + K * .5, Y2), (X2 - K * .5, Y2)], fill=(58, 50, 52, 255))
            self.d.line([(X2 - K * .25, Y2), (X2 - K * .3, Y2 + K * 1.6)], fill=(50, 44, 46, 255), width=3)
            self.d.line([(X2 + K * .25, Y2), (X2 + K * .3, Y2 + K * 1.6)], fill=(50, 44, 46, 255), width=3)
        if o.get("corbeaux"):
            for k in range(o["corbeaux"]):
                cx_ = x + rr.uniform(-L, L)
                X, Y = self.P(cx_, y + rr.uniform(-2, 2), h + rr.uniform(3, 9))
                s = K * 0.9
                self.d.line([(X - s, Y - s * .5), (X, Y), (X + s, Y - s * .5)], fill=(30, 26, 30, 255), width=3)

    def arbre_mort(self, o):
        x, y, h = o["x"], o["y"], o.get("h", 10)
        rr = random.Random(int(x * 11 + y * 5))
        c = (62, 54, 52)
        self.do.line([(x * K, y * K), ((x + h * .7) * K, (y + h * .55) * K)], fill=120, width=K)
        def branche(px, py, z, a, L, w):
            if L < 1.2 or w < 1:
                return
            ex, ey, ez = px + math.cos(a) * L * .5, py + math.sin(a) * L * .25, z + L * .8
            self.d.line([self.P(px, py, z), self.P(ex, ey, ez)], fill=c + (255,), width=int(w))
            for s in (-1, 1):
                branche(ex, ey, ez, a + s * rr.uniform(0.4, 0.9), L * rr.uniform(0.55, 0.72), w * 0.62)
        branche(x, y, 0, -math.pi / 2 + rr.uniform(-.2, .2), h * 0.45, K * 0.9)

    def crane_pieu(self, o):
        x, y = o["x"], o["y"]
        self.d.line([self.P(x, y, 0), self.P(x, y, 4.2)], fill=(80, 64, 50, 255), width=3)
        X, Y = self.P(x, y, 4.6)
        self.d.ellipse([X - K * .6, Y - K * .6, X + K * .6, Y + K * .5], fill=(222, 214, 196, 255))
        self.d.ellipse([X - K * .35, Y - K * .1, X - K * .05, Y + K * .2], fill=(40, 34, 34, 255))
        self.d.ellipse([X + K * .05, Y - K * .1, X + K * .35, Y + K * .2], fill=(40, 34, 34, 255))

    def dais(self, o):
        x, y, r, h = o["x"], o["y"], o["r"], o.get("h", 1.4)
        c = (172, 166, 170)
        X, Y0 = self.P(x, y, 0)
        _, Y1 = self.P(x, y, h)
        ry = r * K * 0.62
        self.d.ellipse([X - r * K, Y0 - ry, X + r * K, Y0 + ry], fill=self.couleur(c, 0.62) + (255,))
        self.d.rectangle([X - r * K, Y1, X + r * K, Y0], fill=self.couleur(c, 0.72) + (255,))
        self.d.ellipse([X - r * K, Y1 - ry, X + r * K, Y1 + ry], fill=self.couleur(c, 1.1) + (255,))
        self.d.ellipse([X - r * K * .86, Y1 - ry * .86, X + r * K * .86, Y1 + ry * .86], outline=self.couleur(c, 0.8) + (255,), width=2)
        # croissant de lune gravé (et luisant la nuit)
        R = r * K * 0.5
        self.d.ellipse([X - R, Y1 - R * .62, X + R, Y1 + R * .62], fill=self.couleur(c, 0.7) + (255,))
        self.d.ellipse([X - R * .55, Y1 - R * .72, X + R * 1.2, Y1 + R * .5], fill=self.couleur(c, 1.1) + (255,))
        self.de.ellipse([X - R, Y1 - R * .62, X + R, Y1 + R * .62], fill=(170, 200, 255, 150 if self.nuit else 0))
        self.de.ellipse([X - R * .55, Y1 - R * .72, X + R * 1.2, Y1 + R * .5], fill=(0, 0, 0, 0))

    def etendard(self, o):
        x, y, h = o["x"], o["y"], o.get("h", 14)
        self.d.line([self.P(x, y, 0), self.P(x, y, h)], fill=(70, 56, 46, 255), width=3)
        ph = math.sin(self.temps * 2.0) * 0.6
        pts = [(x, y, h - .3), (x + 5.5, y, h - .6 + ph), (x + 4.2, y, h - 2.0 + ph), (x + 5.0, y, h - 3.6 + ph * .5),
               (x + 2.4, y, h - 3.0), (x, y, h - 4.2)]
        self.poly(pts, o.get("c", (52, 56, 92)), trait=True)
        X, Y = self.P(x + 2, y, h - 2)
        self.d.arc([X - K * .8, Y - K * .8, X + K * .8, Y + K * .8], 60, 300, fill=(214, 182, 96, 255), width=2)

    def fentes(self, o):
        x, y, h, r = o["x"], o["y"], o["h"], o["w"] / 2
        for z in o.get("niveaux", (h * .3, h * .55, h * .8)):
            for u in (-0.45, 0.1, 0.55):
                X, Y = self.P(x + u * r, y + r * 0.5, z)
                self.d.rectangle([X - K * .22, Y - K * 1.1, X + K * .22, Y + K * 1.1], fill=(30, 26, 32, 255))
                if o.get("lueur") and u == 0.1 and z == o["niveaux"][-1]:
                    self.de.rectangle([X - K * .22, Y - K * 1.1, X + K * .22, Y + K * 1.1], fill=(255, 190, 100, 255 if self.nuit else 120))
        # porte
        X, Y = self.P(x, y + r * 0.6, 0)
        self.d.rectangle([X - K * 1.1, Y - K * 3.2, X + K * 1.1, Y], fill=(36, 30, 32, 255))
        self.d.pieslice([X - K * 1.1, Y - K * 4.3, X + K * 1.1, Y - K * 2.1], 180, 360, fill=(36, 30, 32, 255))

    def gueule(self, o):
        """Entrée de caverne vue de face : arche noire dans la roche, lèvre claire, fond qui s'enfonce."""
        x, y, w, h = o["x"], o["y"], o["w"], o["h"]
        def arche(wf, hf, z0=0):
            pts = []
            for t in np.linspace(0, math.pi, 18):
                pts.append(self.P(x - math.cos(t) * w / 2 * wf, y, z0 + math.sin(t) * h * hf))
            return pts
        self.d.polygon(arche(1.22, 1.18), fill=(96, 92, 102, 255))      # lèvre de roche
        self.d.polygon(arche(1.0, 1.0), fill=(30, 25, 30, 255))
        self.d.polygon(arche(0.62, 0.66), fill=(14, 11, 15, 255))       # le fond
        if self.nuit:
            self.de.polygon(arche(0.4, 0.35), fill=(255, 150, 70, 90))

    def squelette_ailes(self, o):
        X, Y = self.P(o["x"], o["y"], o["h"])
        a0 = o.get("phase", 0.1) * 6.28
        bois = (96, 76, 60)
        for k, L in enumerate((1.0, 0.45, 0.0, 0.8)):
            if L <= 0:
                continue
            a = a0 + k * math.pi / 2
            L *= 10 * K * o.get("l", 1.0)
            ex, ey = X + math.cos(a) * L, Y + math.sin(a) * L * 0.9
            px, py = -math.sin(a) * K * 1.6, math.cos(a) * K * 1.6 * 0.9
            self.d.line([(X, Y), (ex, ey)], fill=bois + (255,), width=8)
            self.d.line([(X + px * .2 + (ex - X) * .25, Y + py * .2 + (ey - Y) * .25), (ex + px, ey + py)], fill=bois + (255,), width=5)
            for t in np.linspace(0.3, 1.0, 5):
                self.d.line([(X + (ex - X) * t, Y + (ey - Y) * t), (X + (ex - X) * t + px, Y + (ey - Y) * t + py)], fill=bois + (255,), width=4)
            if k == 0:              # un lambeau de toile
                self.d.polygon([(X + (ex - X) * .55, Y + (ey - Y) * .55), (X + (ex - X) * .9, Y + (ey - Y) * .9),
                                (X + (ex - X) * .85 + px, Y + (ey - Y) * .85 + py)], fill=(196, 186, 164, 230))
        self.d.ellipse([X - K * .8, Y - K * .8, X + K * .8, Y + K * .8], fill=(70, 56, 46, 255))

    def poutre(self, o):
        x, y, a, l = o["x"], o["y"], o["ang"], o.get("l", 7)
        z0, z1 = o.get("z0", 0.3), o.get("z1", 0.3)
        p0 = (x - math.cos(a) * l / 2, y - math.sin(a) * l / 2)
        p1 = (x + math.cos(a) * l / 2, y + math.sin(a) * l / 2)
        self.d.line([self.P(*p0, z0), self.P(*p1, z1)], fill=(44, 36, 34, 255), width=max(3, int(K * .6)))

    def caillou(self, o):
        X, Y = self.P(o["x"], o["y"], 0.3)
        s = o.get("s", 0.7) * K
        self.d.ellipse([X - s, Y - s * .7, X + s, Y + s * .5], fill=self.couleur(o.get("c", (150, 146, 150)), 1.0) + (255,))
        self.d.ellipse([X - s * .6, Y - s * .7, X + s * .3, Y - s * .1], fill=self.couleur(o.get("c", (150, 146, 150)), 1.25) + (255,))

    def touffe(self, o):
        X, Y = self.P(o["x"], o["y"], 0)
        c = o.get("c", (96, 110, 70))
        for k in range(5):
            a = -math.pi / 2 + (k - 2) * 0.35
            self.d.line([(X, Y), (X + math.cos(a) * K * 1.4, Y + math.sin(a) * K * 1.6)], fill=self.couleur(c, 0.9 + 0.08 * k) + (255,), width=2)

    def petit(self, o):
        f = {"rocher": self.rocher, "tour_bois": self.tour_bois, "gibet2": self.gibet, "arbre_mort": self.arbre_mort,
             "crane_pieu": self.crane_pieu, "dais": self.dais, "etendard": self.etendard, "fentes": self.fentes,
             "squelette_ailes": self.squelette_ailes, "gueule": self.gueule, "poutre": self.poutre, "caillou": self.caillou, "touffe": self.touffe}.get(o["type"])
        if f:
            f(o)
        else:
            super().petit(o)
