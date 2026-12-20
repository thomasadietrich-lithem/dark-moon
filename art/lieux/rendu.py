"""Dark Moon — rendu d'une scène de bâtiments sur le sol de la carte, en plusieurs styles, de jour ou de nuit.

Vue de dessus légèrement inclinée (3/4) : la hauteur z remonte à l'écran de 0,6 px par px.
Lumière du nord-ouest, comme la carte (ombres vers le sud-est).
Styles : « peinte », « encre », « ivoire », « lanternes ».
"""
import math
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

K = 6          # px de travail par px de sol (sur-échantillonnage, réduit ensuite à D)
D = 2          # px d'image finale par px de sol (= zoom ×4 du jeu)
TILT = 0.6
LUM = np.array([-0.55, -0.45, 0.75])
LUM = LUM / np.linalg.norm(LUM)

# ---------------- palettes ----------------
MURS = {"maison": (196, 178, 150), "ferme": (200, 184, 152), "grange": (150, 112, 80), "cabane": (128, 100, 76),
        "fumoir": (110, 92, 80), "bucheron": (130, 98, 70), "scierie": (140, 104, 72), "hangar": (136, 100, 72),
        "four": (168, 92, 64), "pierre": (156, 152, 160), "forge": (110, 104, 112), "donjon": (166, 160, 168),
        "caserne": (150, 144, 150), "moulin": (196, 184, 160), "brule": (92, 80, 72), "neuve": (196, 188, 172), "vieille": (132, 124, 114), "bois": (120, 92, 66),
        "sombre": (70, 66, 74)}
TOITS = {1: (178, 148, 96), 2: (146, 104, 74), 3: (156, 92, 72)}          # chaume, bardeaux, tuiles
TOITS_FIXES = {"neuve": (70, 82, 112), "brule": (58, 48, 46), "bois": (96, 74, 56), "sombre": (52, 58, 50), "grange": None, "four": (150, 84, 60), "donjon": (74, 78, 100), "caserne": (88, 70, 66),
               "pierre": None, "forge": (60, 60, 72), "moulin": (120, 90, 66)}
HABITS = [(120, 70, 60), (70, 90, 120), (110, 110, 80), (150, 130, 100), (80, 80, 92)]
PEAU = (214, 176, 140)
CULTURES = {"ble": (170, 150, 96), "orge": (150, 148, 102), "jachere": (118, 102, 82), "chou": (92, 118, 90),
            "foin": (136, 146, 96)}

STYLES = {
    "peinte": dict(trait=None, hachures=False, ivoire=False, sombre=False, grain=0.05, epais=2),
    "encre": dict(trait=(34, 26, 32), hachures=True, ivoire=False, sombre=False, grain=0.0, epais=5),
    "ivoire": dict(trait=(70, 66, 74), hachures=False, ivoire=True, sombre=False, grain=0.0, epais=3),
    "lanternes": dict(trait=None, hachures=False, ivoire=False, sombre=True, grain=0.04, epais=2),
}


def mix(a, b, t):
    return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))


def mul(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


class Rendu:
    def __init__(self, scene, style="peinte", nuit=False, temps=0.0):
        self.S, self.case = scene, scene.case
        self.st = STYLES[style]
        self.style = style
        self.f = float(nuit)              # 0 = jour, 1 = nuit ; entre les deux : crépuscule
        self.nuit = self.f > 0.2
        self.temps = temps
        self.hiver = self.case.carte.saison == "hiver"
        self.T = self.case.T
        self.W = self.T * K
        self.rng = random.Random(scene.g * 31 + 7)
        self.img = self.case.sol.resize((self.W, self.W), Image.BICUBIC).convert("RGBA")
        self.ombres = Image.new("L", (self.W, self.W), 0)
        self.calque = Image.new("RGBA", (self.W, self.W), (0, 0, 0, 0))
        self.emissif = Image.new("RGBA", (self.W, self.W), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.calque, "RGBA")
        self.do = ImageDraw.Draw(self.ombres)
        self.de = ImageDraw.Draw(self.emissif, "RGBA")
        self.lum_gens = []
        self.clotures = []

    # ---------- couleurs selon le style ----------
    def couleur(self, c, face=1.0, toit=False):
        st = self.st
        if st["ivoire"]:
            c = (236, 230, 218) if not toit else (226, 220, 210)
        elif st["sombre"]:
            c = mix(c, (40, 36, 52), 0.72 if toit else 0.55)
        elif self.style == "encre":
            c = mix(c, (222, 206, 172), 0.45)
        if self.hiver and toit:
            c = mix(c, (232, 236, 244), 0.78)
        return mul(c, face)

    def P(self, x, y, z=0.0):
        return (x * K, (y - z * TILT) * K)

    def poly(self, pts3, c, trait=True, hach=False):
        pts = [self.P(*p) for p in pts3]
        self.d.polygon(pts, fill=c + (255,))
        if hach and self.st["hachures"]:
            self._hachures(pts)
        if trait and self.st["trait"]:
            self.d.line(pts + [pts[0]], fill=self.st["trait"] + (255,), width=self.st["epais"], joint="curve")

    def _hachures(self, pts):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        m = Image.new("L", (self.W, self.W), 0)
        ImageDraw.Draw(m).polygon(pts, fill=255)
        bx0, by0, bx1, by1 = int(min(xs)), int(min(ys)), int(max(xs)) + 1, int(max(ys)) + 1
        h = Image.new("L", (bx1 - bx0, by1 - by0), 0)
        dh = ImageDraw.Draw(h)
        for t in range(-(by1 - by0), bx1 - bx0, 5):
            dh.line([(t, by1 - by0), (t + by1 - by0, 0)], fill=110, width=1)
        mm = Image.new("L", (self.W, self.W), 0)
        mm.paste(h, (bx0, by0))
        mm = Image.fromarray((np.asarray(mm).astype(int) * (np.asarray(m) > 0)).astype(np.uint8))
        enc = Image.new("RGBA", (self.W, self.W), self.st["trait"] + (0,))
        enc.putalpha(mm)
        self.calque.alpha_composite(enc)

    def ombre(self, pts2, h):
        """Ombre portée d'un volume au sol : empreinte étirée vers le sud-est."""
        dx, dy = 0.75 * h, 0.6 * h
        allp = list(pts2) + [(x + dx, y + dy) for x, y in pts2]
        hull = _enveloppe(allp)
        self.do.polygon([(x * K, y * K) for x, y in hull], fill=150)

    # ---------- sols ----------
    def sols(self):
        arr = np.asarray(self.img).astype(float)
        T, W = self.T, self.W
        noise = ndimage.gaussian_filter(np.random.RandomState(self.S.g).rand(T, T), 1.2)
        noise = (noise - noise.mean()) / (noise.std() + 1e-6)
        nz = np.kron(noise, np.ones((K, K)))
        yy, xx = np.mgrid[0:W, 0:W].astype(float) / K
        for sorte, m, opt in self.S.sols:
            if sorte in ("champ", "paturage"):
                if "graines" in opt and not opt.get("rect"):          # parcelles recalculées finement (bords nets)
                    zf = ndimage.zoom(opt["zone"].astype(float), K, order=1) > 0.5
                    g2 = [(gx * K + K / 2, gy * K + K / 2) for gx, gy in opt["graines"]]
                    from geo import voronoi
                    lab = voronoi(W, g2, zf)
                else:
                    lab = np.kron(m, np.ones((K, K), dtype=int))
                bord = (lab != np.roll(lab, 3, 0)) | (lab != np.roll(lab, 3, 1))
                bord &= (lab > 0) & (np.roll(lab, 3, 0) > 0) & (np.roll(lab, 3, 1) > 0)
                zs = ndimage.gaussian_filter((lab > 0).astype(float), K * 1.4)
                for k in range(1, m.max() + 1):
                    sel = lab == k
                    if not sel.any():
                        continue
                    if sorte == "champ":
                        cul = opt["cultures"][k - 1]
                        c = np.array(CULTURES[cul], float)
                        if self.hiver:
                            c = np.array((222, 226, 234), float) if cul != "jachere" else np.array((200, 200, 208), float)
                        a = opt["angles"][k - 1]
                        rayure = np.sin((xx * math.cos(a) + yy * math.sin(a)) * 2 * math.pi / 3.2)
                        col = c[None, :] * (1 + 0.07 * rayure[sel][:, None] + 0.03 * nz[sel][:, None])
                        wgt = (zs[sel] * 0.74)[:, None]
                        arr[sel, :3] = arr[sel, :3] * (1 - wgt) + col * wgt
                    else:
                        tint = np.array((112, 140, 92) if not self.hiver else (230, 232, 238), float)
                        wgt = (zs[sel] * 0.4)[:, None]
                        arr[sel, :3] = arr[sel, :3] * (1 - wgt) + tint * wgt * (1 + 0.04 * nz[sel][:, None])
                zone = lab > 0
                haie = bord
                if sorte == "champ":
                    hc = np.array((72, 84, 60) if not self.hiver else (150, 150, 160), float)
                    arr[haie, :3] = arr[haie, :3] * 0.45 + hc * 0.55
                else:
                    self.clotures.append(lab)
            elif sorte == "potager":
                big = ndimage.zoom(m.astype(float), K, order=1) > 0.5
                a = opt["ang"]
                rang = np.sin((-xx * math.sin(a) + yy * math.cos(a)) * 2 * math.pi / 1.6) > 0.1
                c1 = np.array((92, 76, 60) if not self.hiver else (190, 190, 198), float)
                c2 = np.array((96, 132, 80) if not self.hiver else (206, 208, 216), float)
                col = np.where(rang[..., None], c2, c1)
                arr[big, :3] = arr[big, :3] * 0.1 + col[big] * 0.9
                bord = big & ~ndimage.binary_erosion(big, iterations=max(1, K // 2))
                arr[bord, :3] = np.array((110, 84, 60), float)
            elif sorte == "clairiere":
                mm = ndimage.gaussian_filter(np.kron(m.astype(float), np.ones((K, K))), K * 0.8)
                c = np.array((90, 96, 74) if not self.hiver else (226, 230, 238), float)
                dist = ndimage.distance_transform_edt(m)
                bordure = np.kron(np.clip(1 - dist / 6, 0, 1), np.ones((K, K)))
                col = c[None, None, :] * (1 + 0.05 * nz[..., None]) * (1 - 0.35 * bordure[..., None])
                arr[..., :3] = arr[..., :3] * (1 - mm[..., None]) + col * mm[..., None]
            elif sorte == "cour":
                tint = {"argile": (150, 96, 76), "pave": (138, 132, 136), "mine": (88, 84, 90), "terre": (130, 112, 88)}.get(opt.get("sorte"), (128, 112, 90))
                if self.hiver and opt.get("sorte") != "pave":
                    tint = mix(tint, (210, 210, 218), 0.5)
                mm = ndimage.gaussian_filter(np.kron(m.astype(float), np.ones((K, K))), K * 1.2) * 0.75
                col = np.array(tint, float)[None, None, :] * (1 + 0.06 * nz[..., None])
                arr[..., :3] = arr[..., :3] * (1 - mm[..., None]) + col * mm[..., None]
            elif sorte == "fosse":
                for k, mk in enumerate(m):
                    big = np.kron(mk, np.ones((K, K), dtype=bool))
                    c = np.array(mix((120, 114, 128), (62, 58, 72), k / max(1, len(m) - 1)), float)
                    if self.hiver and k == 0:
                        c = np.array((200, 204, 214), float)
                    arr[big, :3] = c * (1 + 0.04 * nz[big][:, None])
                    # paroi du nord (vue de face), avec strates
                    paroi = big & ~np.roll(big, int(3.5 * K), 0)
                    strate = (np.sin(yy * 5.0) > 0.4)
                    arr[paroi, :3] = np.array((104, 98, 112), float) * (1 - 0.15 * strate[paroi][:, None])
                    sud = big & ~np.roll(big, -K, 0)
                    arr[sud, :3] = arr[sud, :3] * 0.75 + np.array((170, 166, 178)) * 0.25
        self.img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")
        for lab in self.clotures:
            self.cloture(lab)
        # chemins
        dc = ImageDraw.Draw(self.img, "RGBA")
        cc = self.case.couleur_route          # la couleur exacte des routes de la carte, à cette saison
        for pts, w in sorted(self.S.chemins, key=lambda c: -c[1]):
            p = [(x * K, y * K) for x, y in pts]
            dc.line(p, fill=mul(cc, 0.92) + (70,), width=int((w + 1.0) * K), joint="curve")
        for pts, w in sorted(self.S.chemins, key=lambda c: -c[1]):
            p = [(x * K, y * K) for x, y in pts]
            dc.line(p, fill=cc + (215,), width=int(w * K), joint="curve")

    def cloture(self, lab):
        """Clôture de bois autour et entre les pâturages : poteaux, deux barres, ombre portée."""
        zone = lab > 0
        bord = (lab != np.roll(lab, K, 0)) | (lab != np.roll(lab, K, 1)) | (lab != np.roll(lab, -K, 0)) | (lab != np.roll(lab, -K, 1))
        bord &= zone
        bord = ndimage.binary_erosion(bord, iterations=0) if False else bord
        fin = bord & ~ndimage.binary_erosion(bord, iterations=max(1, K // 3))
        h1, h2 = int(0.7 * TILT * K * 1.0), int(1.5 * TILT * K * 1.0)
        a = np.asarray(self.img).astype(float)
        om = np.roll(np.roll(fin, int(1.1 * K), 1), int(0.9 * K), 0)
        a[om, :3] *= 0.72
        bois = np.array((112, 84, 60) if not self.hiver else (98, 76, 60), float)
        for h, k in ((h1, 0.8), (h2, 1.0)):
            m = np.roll(fin, -h, 0)
            a[m, :3] = bois * k
        a = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
        d = ImageDraw.Draw(a)
        ys, xs = np.nonzero(fin[::int(K * 2.6), ::int(K * 2.6)])
        st = int(K * 2.6)
        for x, y in zip(xs, ys):
            X, Y = x * st, y * st
            if not fin[max(0, Y - 2):Y + 3, max(0, X - 2):X + 3].any():
                continue
            d.line([(X, Y), (X, Y - int(1.9 * TILT * K))], fill=(86, 64, 48, 255), width=max(2, K // 2))
        self.img = a

    # ---------- volumes ----------
    def batiment(self, o):
        x, y, w, l, a, h = o["x"], o["y"], o["w"], o["l"], o["ang"], o["h"]
        mat, toit = o["mat"], o["toit"]
        if toit in ("cone", "four"):
            return self.rond(o)
        ca, sa = math.cos(a), math.sin(a)

        def pt(u, v):          # u le long, v en travers
            return (x + u * ca - v * sa, y + u * sa + v * ca)
        hl, hw = l / 2, w / 2
        foot = [pt(-hl, -hw), pt(hl, -hw), pt(hl, hw), pt(-hl, hw)]
        rh = {"pignon": w * 0.55, "croupe": w * 0.5, "appentis": w * 0.3}[toit]
        if mat == "donjon":
            rh = w * 0.7
        self.ombre(foot, h + rh * 0.6)
        mur = MURS.get(mat, (180, 160, 130))
        tc = TOITS_FIXES.get(mat) or TOITS[min(3, o.get("niveau", 1))]
        if mat in ("grange", "cabane", "bucheron", "scierie", "hangar"):
            tc = mix(TOITS[min(3, o.get("niveau", 1))], (110, 80, 60), 0.35)
        # murs vus de face (normale vers le sud)
        faces = []
        for i in range(4):
            p0, p1 = foot[i], foot[(i + 1) % 4]
            ex, ey = p1[0] - p0[0], p1[1] - p0[1]
            nx, ny = ey, -ex
            n = math.hypot(nx, ny)
            nx, ny = nx / n, ny / n
            mx, my = (p0[0] + p1[0]) / 2 - x, (p0[1] + p1[1]) / 2 - y
            if nx * mx + ny * my < 0:
                nx, ny = -nx, -ny
            if ny > -0.05:
                faces.append((ny, p0, p1, nx, ny))
        faces.sort()
        for _, p0, p1, nx, ny in faces:
            sh = 0.8 + 0.4 * max(0, nx * LUM[0] + ny * LUM[1])
            self.poly([(p0[0], p0[1], 0), (p1[0], p1[1], 0), (p1[0], p1[1], h), (p0[0], p0[1], h)], self.couleur(mur, sh))
            if mat in ("maison", "ferme", "caserne") and not self.st["ivoire"] and not self.st["sombre"]:
                self.colombages(p0, p1, h, sh)
            self.fenetres(p0, p1, h, mat, o)
        # toit
        ov = 0.7
        hl2, hw2 = hl + ov, hw + ov
        if toit == "appentis":
            q = [pt(-hl2, -hw2) + (h + rh,), pt(hl2, -hw2) + (h + rh,), pt(hl2, hw2) + (h,), pt(-hl2, hw2) + (h,)]
            self._pan(q, tc)
        else:
            rl = hl2 if toit == "pignon" else max(0.0, hl2 - hw2 * 0.9)
            r0, r1 = pt(-rl, 0) + (h + rh,), pt(rl, 0) + (h + rh,)
            e = [pt(-hl2, -hw2) + (h,), pt(hl2, -hw2) + (h,), pt(hl2, hw2) + (h,), pt(-hl2, hw2) + (h,)]
            pans = [[e[0], e[1], r1, r0], [e[2], e[3], r0, r1]]
            if toit == "croupe":
                pans += [[e[1], e[2], r1], [e[3], e[0], r0]]
            else:          # pignons triangulaires (murs)
                for tri in ([e[1], e[2], r1], [e[3], e[0], r0]):
                    self._pan(tri, mur, mur=True)
            pans.sort(key=lambda q: _normale(q)[1])
            for q in pans:
                self._pan(q, tc)
        if mat in ("maison", "ferme", "bucheron", "donjon", "caserne") and toit != "appentis":
            cx_, cy_ = pt(hl * 0.45, hw * 0.1)
            self.poly([(cx_ - .7, cy_, h + rh * .7), (cx_ + .7, cy_, h + rh * .7), (cx_ + .7, cy_, h + rh + 1.6), (cx_ - .7, cy_, h + rh + 1.6)],
                      self.couleur((120, 100, 96), 0.9))

    def _pan(self, q, c, mur=False):
        n = _normale(q)
        if n[2] < 0:
            n = -n
        if mur:
            if n[1] < -0.05:
                return
            sh = 0.62 + 0.5 * max(0, n[0] * LUM[0] + n[1] * LUM[1]) + 0.1
            self.poly(q, self.couleur(c, sh))
            return
        sh = 0.66 + 0.55 * max(0, float(n @ LUM))
        self.poly(q, self.couleur(c, sh, toit=True), hach=sh < 0.9)
        if len(q) == 4 and not self.st["ivoire"] and not self.st["hachures"]:      # rangs de chaume ou de tuiles
            e0, e1, r1, r0 = [np.array(v, float) for v in q]
            L = float(np.linalg.norm(r0 - e0))
            n_r = max(2, int(L / 1.1))
            lc = self.couleur(c, sh * 0.82, toit=True) + (170,)
            for i in range(1, n_r):
                t = i / n_r
                a, b = e0 + (r0 - e0) * t, e1 + (r1 - e1) * t
                self.d.line([self.P(*a), self.P(*b)], fill=lc, width=max(1, K // 3))

    def colombages(self, p0, p1, h, sh):
        bois = self.couleur((84, 62, 50), sh) + (235,)
        L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        n = max(2, int(L / 3.2))
        lw = max(2, K // 3)
        self.d.line([self.P(p0[0], p0[1], h * .5), self.P(p1[0], p1[1], h * .5)], fill=bois, width=lw)
        self.d.line([self.P(p0[0], p0[1], h * .04), self.P(p1[0], p1[1], h * .04)], fill=bois, width=lw)
        for i in range(n + 1):
            t = i / n
            x, y = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t
            self.d.line([self.P(x, y, 0), self.P(x, y, h)], fill=bois, width=lw)
            if i < n and i % 2 == 0:
                t2 = (i + 1) / n
                x2, y2 = p0[0] + (p1[0] - p0[0]) * t2, p0[1] + (p1[1] - p0[1]) * t2
                self.d.line([self.P(x, y, h * .5), self.P(x2, y2, h)], fill=bois, width=lw)

    def fenetres(self, p0, p1, h, mat, o):
        if mat in ("grange", "four", "hangar", "scierie", "moulin"):
            return
        L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        n = int(L / 4.5)
        r = random.Random(int(o["x"] * 13 + o["y"] * 7))
        for i in range(n):
            t = (i + 0.5) / n
            x, y = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t
            X, Y = self.P(x, y, h * 0.55)
            allume = r.random() < [0.35, 0.55, 0.8][min(3, o.get("niveau", 1)) - 1]
            if self.st["ivoire"]:
                fc = (90, 86, 96)
            else:
                fc = (52, 44, 50)
            s = 4 if self.st["sombre"] else 3
            self.d.rectangle([X - s, Y - s - 1, X + s, Y + s + 1], fill=fc + (255,))
            if (allume or self.st["sombre"]) and (self.nuit or self.st["sombre"]):
                self.de.rectangle([X - s, Y - s - 1, X + s, Y + s + 1], fill=(255, 196, 110, 255 if self.nuit else 230))

    def rond(self, o):
        x, y, h = o["x"], o["y"], o["h"]
        r = o["w"] / 2
        self.ombre([(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(0, 6.28, 12)], h + r)
        c = MURS[o["mat"]]
        X, Y0 = self.P(x, y, 0)
        _, Y1 = self.P(x, y, h)
        ry = r * K * 0.55
        # corps cylindrique, ombré de gauche à droite
        for i in range(24):
            t0, t1 = i / 24, (i + 1) / 24
            xa, xb = X - r * K + 2 * r * K * t0, X - r * K + 2 * r * K * t1
            sh = 1.15 - 0.6 * t0
            self.d.rectangle([xa, Y1, xb + 1, Y0], fill=self.couleur(c, sh) + (255,))
        self.d.ellipse([X - r * K, Y0 - ry, X + r * K, Y0 + ry], fill=self.couleur(c, 0.75) + (255,))
        for i in range(24):
            t0 = i / 24
            xa = X - r * K + 2 * r * K * t0
            self.d.rectangle([xa, Y1, xa + 2 * r * K / 24 + 1, Y0], fill=self.couleur(c, 1.15 - 0.6 * t0) + (255,))
        if self.st["trait"]:
            self.d.line([(X - r * K, Y1), (X - r * K, Y0)], fill=self.st["trait"] + (255,), width=2)
            self.d.line([(X + r * K, Y1), (X + r * K, Y0)], fill=self.st["trait"] + (255,), width=2)
            self.d.arc([X - r * K, Y0 - ry, X + r * K, Y0 + ry], 0, 180, fill=self.st["trait"] + (255,), width=2)
        tc = TOITS_FIXES.get(o["mat"]) or TOITS[min(3, o.get("niveau", 1))]
        if o["toit"] == "cone":
            apex = (X, Y1 - r * K * 1.4)
            for i in range(16):
                t0, t1 = i / 16 * math.pi, (i + 1) / 16 * math.pi
                pa = (X - r * 1.15 * K * math.cos(t0), Y1 + ry * math.sin(t0))
                pb = (X - r * 1.15 * K * math.cos(t1), Y1 + ry * math.sin(t1))
                self.d.polygon([pa, pb, apex], fill=self.couleur(tc, 1.2 - 0.6 * i / 16, toit=True) + (255,))
            if self.st["trait"]:
                self.d.line([(X - r * 1.15 * K, Y1), apex, (X + r * 1.15 * K, Y1)], fill=self.st["trait"] + (255,), width=2)
        elif o["toit"] == "cone_creve":
            # toit conique dont un pan s'est effondré : chevrons à nu sur le trou, sablière, bardeaux arrachés
            apex = (X, Y1 - r * K * 1.5)
            self.d.ellipse([X - r * 1.15 * K, Y1 - ry, X + r * 1.15 * K, Y1 + ry], fill=(38, 32, 36, 255))
            trou = range(8, 14)
            for i in range(16):
                t0, t1 = i / 16 * math.pi, (i + 1) / 16 * math.pi
                pa = (X - r * 1.15 * K * math.cos(t0), Y1 + ry * math.sin(t0))
                pb = (X - r * 1.15 * K * math.cos(t1), Y1 + ry * math.sin(t1))
                if i in trou:
                    continue
                ap = apex if i < 7 or i > 14 else (X + (pa[0] - X) * .35, apex[1] + (Y1 - apex[1]) * .5)
                self.d.polygon([pa, pb, ap], fill=self.couleur(tc, 1.2 - 0.6 * i / 16, toit=True) + (255,))
            # le trou : intérieur sombre, bords de bardeaux déchiquetés
            ptsh = [apex] + [(X - r * 1.15 * K * math.cos(i / 16 * math.pi), Y1 + ry * math.sin(i / 16 * math.pi)) for i in range(8, 15)]
            self.d.polygon(ptsh, fill=(34, 28, 32, 255))
            rj = random.Random(int(x * 31 + y))
            for i in (8, 14):
                t = i / 16 * math.pi
                pa = (X - r * 1.15 * K * math.cos(t), Y1 + ry * math.sin(t))
                for f in np.linspace(0.1, 0.9, 6):
                    qx, qy = pa[0] + (apex[0] - pa[0]) * f, pa[1] + (apex[1] - pa[1]) * f
                    dx = (1 if i == 8 else -1) * K * rj.uniform(0.6, 1.6)
                    self.d.polygon([(qx, qy - K * .8), (qx + dx, qy), (qx, qy + K * .8)], fill=self.couleur(tc, 0.75, toit=True) + (255,))
            bois = self.couleur((92, 72, 56), 1.0) + (255,)
            for i in (9.5, 11.5):
                t = i / 16 * math.pi
                pa = (X - r * 1.15 * K * math.cos(t), Y1 + ry * math.sin(t))
                self.d.line([pa, apex], fill=bois, width=max(3, K // 2))
            for f in (0.45,):     # une latte encore clouée en travers
                qa = [(X - r * 1.15 * K * math.cos(i / 16 * math.pi) * (1 - f) + apex[0] * f,
                       (Y1 + ry * math.sin(i / 16 * math.pi)) * (1 - f) + apex[1] * f) for i in (8, 13)]
                self.d.line(qa, fill=bois, width=max(2, K // 3))
            self.d.arc([X - r * 1.15 * K, Y1 - ry, X + r * 1.15 * K, Y1 + ry], 0, 180, fill=bois, width=max(3, K // 2))
            if self.st["trait"]:
                self.d.line([(X - r * 1.15 * K, Y1), apex], fill=self.st["trait"] + (255,), width=2)
        elif o["toit"] in ("ruine", "creneaux"):
            # sommet ouvert : intérieur sombre, merlons (intacts ou brisés)
            self.d.ellipse([X - r * K, Y1 - ry, X + r * K, Y1 + ry], fill=self.couleur(c, 0.45) + (255,))
            self.d.ellipse([X - r * K * .78, Y1 - ry * .78, X + r * K * .78, Y1 + ry * .78], fill=(40, 36, 44, 255))
            n = 10
            rr_ = random.Random(int(x * 13 + y * 7))
            for i in range(n):
                t = math.pi + i / n * 2 * math.pi
                if o["toit"] == "ruine" and rr_.random() < 0.45:
                    continue
                mh = (r * 0.55 if o["toit"] == "creneaux" else r * rr_.uniform(0.2, 1.4)) * K
                px_ = X + r * K * 0.9 * math.cos(t)
                py_ = Y1 + ry * 0.9 * math.sin(t)
                w_ = r * K * 0.28
                self.d.rectangle([px_ - w_, py_ - mh, px_ + w_, py_], fill=self.couleur(c, 1.1 - 0.5 * (math.cos(t) + 1) / 2) + (255,))
        else:          # four : dôme et gueule rougeoyante
            self.d.pieslice([X - r * K, Y1 - r * K * 0.9, X + r * K, Y1 + r * K * 0.9], 180, 360, fill=self.couleur(tc, 1.05, toit=True) + (255,))
            self.d.ellipse([X - r * K * .35, Y0 - ry * .2 - K * 3, X + r * K * .35, Y0 - ry * .2], fill=(60, 30, 26, 255))
            self.de.ellipse([X - r * K * .3, Y0 - ry * .2 - K * 2.6, X + r * K * .3, Y0 - ry * .2 - K * .4],
                            fill=(255, 140, 60, 255 if self.nuit else 200))

    def ailes(self, o):
        X, Y = self.P(o["x"], o["y"], o["h"])
        a0 = o["phase"] * 6.28 + (0 if o.get("brisees") else self.temps * 1.4)
        for k in range(4):
            a = a0 + k * math.pi / 2
            L = 9 * K * ((0.35, 1.0, 0.0, 0.6)[k] if o.get("brisees") else 1)
            if L <= 0:
                continue
            ex, ey = X + math.cos(a) * L, Y + math.sin(a) * L * 0.9
            px, py = -math.sin(a) * K * 1.4, math.cos(a) * K * 1.4 * 0.9
            c = self.couleur((214, 204, 184), 1.0)
            self.d.polygon([(X + (ex - X) * .2, Y + (ey - Y) * .2), (ex, ey), (ex + px, ey + py), (X + (ex - X) * .2 + px, Y + (ey - Y) * .2 + py)], fill=c + (230,))
            self.d.line([(X, Y), (ex, ey)], fill=self.couleur((90, 70, 56), 1) + (255,), width=3)
        self.do.line([(o["x"] * K + 6 * K, o["y"] * K + 4 * K), (o["x"] * K + 14 * K, o["y"] * K + 9 * K)], fill=110, width=K)

    # ---------- petits objets ----------
    def boite(self, x, y, w, l, a, h, c, trait=True):
        ca, sa = math.cos(a), math.sin(a)
        f = [(x + u * ca - v * sa, y + u * sa + v * ca) for u, v in ((-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2))]
        self.ombre(f, h)
        for p0, p1, nx, ny in _faces_sud(f, x, y):
            sh = 0.62 + 0.5 * max(0, nx * LUM[0] + ny * LUM[1])
            self.poly([p0 + (0,), p1 + (0,), p1 + (h,), p0 + (h,)], self.couleur(c, sh), trait)
        self.poly([p + (h,) for p in f], self.couleur(c, 1.08), trait)

    def boite_z(self, x, y, w, l, a, z0, h, c):
        """Une boîte posée à la hauteur z0 (pour les piles)."""
        ca, sa = math.cos(a), math.sin(a)
        f = [(x + u * ca - v * sa, y + u * sa + v * ca) for u, v in ((-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2))]
        if z0 == 0:
            self.ombre(f, h)
        for p0, p1, nx, ny in _faces_sud(f, x, y):
            sh = 0.62 + 0.5 * max(0, nx * LUM[0] + ny * LUM[1])
            self.poly([p0 + (z0,), p1 + (z0,), p1 + (z0 + h,), p0 + (z0 + h,)], self.couleur(c, sh))
        self.poly([p + (z0 + h,) for p in f], self.couleur(c, 1.08))

    def petit(self, o):
        t = o["type"]
        x, y = o["x"], o["y"]
        d = self.d
        if t == "gens" and o.get("trajet"):
            pts = o["trajet"]
            n = len(pts)
            u = (o["t0"] + self.temps * o["vitesse"] * 0.08) % 2
            u = u if u < 1 else 2 - u
            i = min(n - 2, int(u * (n - 1)))
            fr = u * (n - 1) - i
            x = pts[i][0] * (1 - fr) + pts[i + 1][0] * fr
            y = pts[i][1] * (1 - fr) + pts[i + 1][1] * fr
            pas = math.sin(self.temps * 9 + o["t0"] * 20) * 0.25
            y += pas * 0.3
        if t == "gens":
            self.do.ellipse([(x + .3) * K, (y + .2) * K, (x + 2.2) * K, (y + 1.2) * K], fill=120)
            c = HABITS[o["habit"]] if o.get("metier") != "soldat" else (110, 112, 128)
            if self.st["ivoire"]:
                c = (236, 230, 218)
            if self.st["sombre"]:
                c = (40, 36, 48)
            X, Y = self.P(x, y, 1.3)
            d.ellipse([X - 1.25 * K, Y - 1.0 * K, X + 1.25 * K, Y + 1.6 * K], fill=(36, 30, 38, 150))
            d.ellipse([X - 1.05 * K, Y - .8 * K, X + 1.05 * K, Y + 1.4 * K], fill=mul(c, 1.0) + (255,))
            hc = PEAU if not self.st["ivoire"] else (246, 242, 234)
            if self.st["sombre"]:
                hc = (70, 62, 70)
            d.ellipse([X - .7 * K, Y - 1.8 * K, X + .7 * K, Y - .4 * K], fill=hc + (255,))
            if self.st["trait"]:
                d.ellipse([X - .9 * K, Y - .7 * K, X + .9 * K, Y + 1.2 * K], outline=self.st["trait"] + (255,), width=1)
            if o.get("metier") == "soldat":
                d.line([(X + K, Y - 2.4 * K), (X + K, Y + K)], fill=(180, 180, 190, 255), width=2)
            if o.get("porte") and (self.nuit or self.st["sombre"]) and self.rng.random() < 0.5:
                self.S.lumieres.append((x + 0.8, y, 1.5, "lanterne"))
        elif t == "bete":
            self.bete(o, x, y)
        elif t == "poteau":
            X, Y0 = self.P(x, y, 0)
            _, Y1 = self.P(x, y, 3)
            self.do.line([(x * K, y * K), ((x + 2.2) * K, (y + 1.8) * K)], fill=120, width=4)
            d.line([(X, Y0), (X, Y1)], fill=(70, 56, 46, 255), width=4)
            if o["sorte"] == "brasero":
                d.ellipse([X - 6, Y1 - 4, X + 6, Y1 + 4], fill=(60, 54, 56, 255))
            if o["sorte"] != "pieu":
                self.de.ellipse([X - 3, Y1 - 7, X + 3, Y1 + 1], fill=(255, 190, 90, 255 if self.nuit else 170))
        elif t == "ponton":
            a, L = o["ang"], o["l"]
            ca, sa = math.cos(a), math.sin(a)
            for s in (0.15, 0.5, 0.85):
                px, py = x + ca * L * s, y + sa * L * s
                for v in (-1.3, 1.3):
                    self.poly_pts([(px - sa * v - .3, py + ca * v - .3, 0), (px - sa * v + .3, py + ca * v - .3, 0),
                                   (px - sa * v + .3, py + ca * v, 1.2), (px - sa * v - .3, py + ca * v, 1.2)], (70, 56, 44))
            q = [(x - sa * 1.6, y + ca * 1.6, 1.2), (x + sa * 1.6, y - ca * 1.6, 1.2), (x + ca * L + sa * 1.6, y + sa * L - ca * 1.6, 1.2), (x + ca * L - sa * 1.6, y + sa * L + ca * 1.6, 1.2)]
            self.poly(q, self.couleur((150, 116, 82), 1.0))
            self.do.polygon([((p[0] + 1) * K, (p[1] + 1) * K) for p in q], fill=90)
        elif t == "barque":
            a = o["ang"]
            if o.get("derive") is not None and not o.get("retournee"):
                ph = o["derive"] * 6.28 + self.temps * 0.35
                x += math.cos(ph) * 3.5
                y += math.sin(ph) * 2.0
                a += math.sin(self.temps * 0.5 + o["derive"] * 5) * 0.3
                # sillage
                for k in range(3):
                    rr = (1.5 + k * 1.6 + (self.temps * 0.8) % 1.6) * K
                    Xs, Ys = self.P(x - math.cos(a) * 3.5, y - math.sin(a) * 3.5, 0)
                    d.ellipse([Xs - rr, Ys - rr * .5, Xs + rr, Ys + rr * .5], outline=(200, 214, 226, max(0, 90 - k * 28)), width=2)
            ca, sa = math.cos(a), math.sin(a)
            pts = [(x + ca * 3.2, y + sa * 3.2), (x - sa * 1.1, y + ca * 1.1), (x - ca * 3.2, y - sa * 3.2), (x + sa * 1.1, y - ca * 1.1)]
            self.do.polygon([((p[0] + .8) * K, (p[1] + .8) * K) for p in pts], fill=100)
            if o.get("retournee"):
                self.poly([p + (0.9,) for p in pts], self.couleur((96, 70, 52), 0.9, toit=True))
            else:
                self.poly([p + (0.4,) for p in pts], self.couleur((120, 88, 62), 1.0))
                X, Y = self.P(x, y, 1.0)
                d.ellipse([X - .6 * K, Y - .6 * K, X + .6 * K, Y + .6 * K], fill=PEAU + (255,))
                if o.get("rame"):
                    rm = math.sin(self.temps * 3 + (o.get("derive") or 0) * 9) * 0.6
                    for s_ in (-1, 1):
                        ex, ey = x - math.sin(a) * 2.8 * s_ + math.cos(a) * rm, y + math.cos(a) * 2.8 * s_ + math.sin(a) * rm
                        d.line([self.P(x, y, .8), self.P(ex, ey, 0)], fill=(90, 68, 50, 255), width=max(2, K // 2))
        elif t == "sechoir":
            a = o["ang"] + 1.57
            ca, sa = math.cos(a), math.sin(a)
            p0, p1 = (x - ca * 3, y - sa * 3), (x + ca * 3, y + sa * 3)
            for p in (p0, p1):
                X, Y0 = self.P(*p, 0)
                _, Y1 = self.P(*p, 3.5)
                d.line([(X, Y0), (X, Y1)], fill=(80, 64, 50, 255), width=3)
            self.poly([p0 + (3.4,), p1 + (3.4,), p1 + (1.2,), p0 + (1.2,)], self.couleur((150, 140, 120), 0.9))
            for k in range(1, 6):
                xa = p0[0] + (p1[0] - p0[0]) * k / 6
                ya = p0[1] + (p1[1] - p0[1]) * k / 6
                d.line([self.P(xa, ya, 3.4), self.P(xa, ya, 1.2)], fill=(80, 72, 66, 200), width=1)
        elif t == "tas_bois":
            a = o["ang"]
            for k, (u, z) in enumerate(((-.9, 0), (.9, 0), (0, 1.3))):
                xx, yy = x - math.sin(a) * u, y + math.cos(a) * u
                self.boite(xx, yy, 1.5, 6, a, z + 1.4, (128, 92, 62), trait=True)
                X, Y = self.P(xx - math.cos(a) * 3, yy - math.sin(a) * 3, z + .7)
                d.ellipse([X - .7 * K, Y - .7 * K, X + .7 * K, Y + .7 * K], fill=self.couleur((200, 170, 120), 1) + (255,))
        elif t == "ronce":
            X, Y = self.P(x, y, 0)
            rr_ = random.Random(int(x * 31 + y * 17))
            for _ in range(7):
                dx, dy, s_ = rr_.uniform(-1.6, 1.6) * K, rr_.uniform(-1.2, 0.4) * K, rr_.uniform(0.9, 1.7) * K * o.get("t", 1)
                d.ellipse([X + dx - s_, Y + dy - s_ * .8, X + dx + s_, Y + dy + s_ * .8],
                          fill=self.couleur((46, 70, 52), rr_.uniform(0.7, 1.15)) + (255,))
        elif t == "menhir":
            self.boite(x, y, 1.6, 2.2, o.get("ang", 0), o.get("h", 5), (150, 146, 156))
        elif t == "gibet":
            a = o.get("ang", 0)
            p0 = (x - math.cos(a) * 3, y - math.sin(a) * 3)
            p1 = (x + math.cos(a) * 3, y + math.sin(a) * 3)
            for p in (p0, p1):
                d.line([self.P(p[0], p[1], 0), self.P(p[0], p[1], 9)], fill=(70, 52, 40, 255), width=max(3, K // 2))
            d.line([self.P(p0[0], p0[1], 9), self.P(p1[0], p1[1], 9)], fill=(70, 52, 40, 255), width=max(3, K // 2))
            for k in range(o.get("cordes", 2)):
                px_ = p0[0] + (p1[0] - p0[0]) * (k + 1) / (o.get("cordes", 2) + 1)
                py_ = p0[1] + (p1[1] - p0[1]) * (k + 1) / (o.get("cordes", 2) + 1)
                d.line([self.P(px_, py_, 9), self.P(px_, py_, 6)], fill=(120, 104, 80, 255), width=2)
                X, Y = self.P(px_, py_, 6)
                d.ellipse([X - K * .5, Y - K * .5, X + K * .5, Y + K * .5], outline=(120, 104, 80, 255), width=2)
        elif t == "chaudron":
            X, Y = self.P(x, y, 1)
            d.ellipse([X - K * 1.3, Y - K * .8, X + K * 1.3, Y + K * .8], fill=(34, 32, 36, 255))
            self.de.ellipse([X - K * .9, Y - K * .5, X + K * .9, Y + K * .3], fill=(120, 220, 110, 230))
        elif t == "souche":
            X, Y = self.P(x, y, .5)
            d.ellipse([X - K, Y - .7 * K, X + K, Y + .7 * K], fill=self.couleur((168, 140, 100), 1) + (255,), outline=(90, 70, 52, 255))
        elif t == "briques":
            self.boite(x, y, 1.5, 3.8, o["ang"], 1.2 * o["haut"], (176, 88, 64))
        elif t == "tas_argile":
            X, Y = self.P(x, y, 0)
            d.ellipse([X - 2 * K, Y - 1.6 * K, X + 2 * K, Y + .6 * K], fill=self.couleur((160, 86, 66), 0.95) + (255,))
        elif t == "meule_charbon":
            X, Y = self.P(x, y, 0)
            self.do.ellipse([(x - 2) * K, (y - 1) * K, (x + 6) * K, (y + 5) * K], fill=120)
            d.pieslice([X - 4.5 * K, Y - 4 * K, X + 4.5 * K, Y + 2.5 * K], 180, 360, fill=self.couleur((52, 48, 52), 1) + (255,))
            d.ellipse([X - 4.5 * K, Y - 1.2 * K, X + 4.5 * K, Y + 1.2 * K], fill=self.couleur((44, 40, 44), 1) + (255,))
            self.de.ellipse([X - K, Y - 2 * K, X + K, Y - K], fill=(255, 120, 50, 230 if self.nuit else 120))
        elif t == "blocs":
            for k in range(o["n"]):
                self.boite(x + k * 1.3, y + (k % 2) * 1.1, 2.2, 2.4, o["ang"], 1.8 + (k == 2) * 1.8, (176, 172, 180))
        elif t == "chevre":
            X, Y = self.P(x, y, o["h"])
            for dx, dy in ((-2.5, 1.5), (2.5, 1.5), (0, -2.5)):
                d.line([(X, Y), self.P(x + dx, y + dy, 0)], fill=(96, 74, 56, 255), width=4)
            d.line([(X, Y), self.P(x, y + 1, 1)], fill=(60, 56, 56, 255), width=2)
            self.do.line([((x) * K, y * K), ((x + o["h"] * .75) * K, (y + o["h"] * .6) * K)], fill=110, width=K)
        elif t == "grue":
            a, h = o["ang"], o["h"]
            # roue à cage (vue de profil) + flèche
            self.boite(x, y, 3, 5, a, 1.5, (110, 84, 62))
            X, Y = self.P(x, y, 4.5)
            rr = 3.8 * K
            d.ellipse([X - rr * .45, Y - rr, X + rr * .45, Y + rr], outline=self.couleur((120, 90, 64), 1) + (255,), width=5)
            d.line([(X, Y - rr), (X, Y + rr)], fill=(100, 76, 56, 255), width=3)
            top = self.P(x, y, h)
            tip = self.P(x + math.cos(a) * 10, y + math.sin(a) * 10, h * 0.85)
            d.line([self.P(x, y, 1.5), top], fill=(96, 74, 56, 255), width=5)
            d.line([top, tip], fill=(96, 74, 56, 255), width=4)
            d.line([tip, (tip[0], tip[1] + 6 * K)], fill=(50, 46, 46, 255), width=2)
            self.boite(x + math.cos(a) * 10, y + math.sin(a) * 10 + 0.0, 2, 2, a, 1.6, (176, 172, 180))
            self.do.line([(x * K, y * K), ((x + h * .75) * K, (y + h * .6) * K)], fill=110, width=int(1.2 * K))
        elif t == "puits":
            N, h = o["niveau"], o["h"]
            X, Y = self.P(x, y, 0)
            d.ellipse([X - 3 * K, Y - 2 * K, X + 3 * K, Y + 2 * K], fill=(28, 24, 30, 255))
            if N == 1:
                d.line([self.P(x - 3, y, 2.5), self.P(x + 3, y, 2.5)], fill=(100, 76, 56, 255), width=4)
            else:
                for dx in (-3, 3):
                    d.line([self.P(x + dx, y + 2, 0), self.P(x, y, h)], fill=(96, 74, 56, 255), width=4)
                    d.line([self.P(x + dx, y - 2, 0), self.P(x, y, h)], fill=(80, 62, 48, 255), width=3)
                X2, Y2 = self.P(x, y, h)
                d.ellipse([X2 - 2.2 * K, Y2 - 2.2 * K, X2 + 2.2 * K, Y2 + 2.2 * K], outline=(110, 84, 60, 255), width=4)
                self.do.line([(x * K, y * K), ((x + h * .75) * K, (y + h * .6) * K)], fill=110, width=int(1.5 * K))
        elif t == "terril":
            r = o["r"]
            X, Y = self.P(x, y, 0)
            self.do.ellipse([(x - r) * K, (y - r * .5) * K, (x + r * 1.8) * K, (y + r * 1.3) * K], fill=120)
            d.polygon([(X - r * K, Y), (X + r * K, Y), (X, Y - r * K * 1.1)], fill=self.couleur((70, 64, 70), 1.0) + (255,))
            d.polygon([(X, Y), (X + r * K, Y), (X, Y - r * K * 1.1)], fill=self.couleur((70, 64, 70), 0.72) + (255,))
        elif t == "rails":
            p = [(a * K, b * K) for a, b in o["pts"]]
            for k in range(0, len(p), 1):
                d.line([(p[k][0] - 5, p[k][1] - 5), (p[k][0] + 5, p[k][1] + 5)], fill=(90, 72, 56, 255), width=3)
            d.line(p, fill=(60, 58, 64, 255), width=3)
        elif t == "wagonnet":
            self.boite(x, y, 2.4, 3, o["ang"], 1.8, (90, 80, 76))
        elif t == "puits_eau":
            X, Y = self.P(x, y, 0)
            self.do.ellipse([(x) * K, (y) * K, (x + 4) * K, (y + 3) * K], fill=120)
            d.ellipse([X - 1.8 * K, Y - 2.4 * K, X + 1.8 * K, Y + .4 * K], fill=self.couleur((150, 146, 150), .8) + (255,))
            d.ellipse([X - 1.8 * K, Y - 3.4 * K, X + 1.8 * K, Y - .8 * K], fill=self.couleur((168, 164, 170), 1.05) + (255,))
            d.ellipse([X - 1.0 * K, Y - 2.8 * K, X + 1.0 * K, Y - 1.4 * K], fill=(30, 40, 56, 255))
            for dx in (-1.6, 1.6):
                d.line([(X + dx * K, Y - 2.2 * K), (X + dx * K, Y - 5.5 * K)], fill=(84, 64, 50, 255), width=max(2, K // 2))
            d.line([(X - 2 * K, Y - 5.5 * K), (X + 2 * K, Y - 5.5 * K)], fill=(100, 76, 58, 255), width=max(2, K // 2))
        elif t == "charrette":
            a = o["ang"]
            ca, sa = math.cos(a), math.sin(a)
            for s_ in (-1, 1):
                wx, wy = x - sa * 1.6 * s_, y + ca * 1.6 * s_
                X, Y = self.P(wx, wy, .8)
                d.ellipse([X - .9 * K, Y - .9 * K, X + .9 * K, Y + .9 * K], fill=(62, 48, 40, 255))
            self.boite(x, y, 2.8, 4.4, a, 1.6, (134, 100, 70))
            X, Y = self.P(x, y, 2.2)
            cc = {"foin": (196, 170, 96), "bois": (130, 94, 64), "tonneaux": (112, 80, 56), "minerai": (70, 64, 66)}[o.get("plein", "foin")]
            d.ellipse([X - 1.6 * K, Y - 1.3 * K, X + 1.6 * K, Y + .7 * K], fill=self.couleur(cc, 1.05) + (255,))
            X2, Y2 = self.P(x + ca * 3.6, y + sa * 3.6, .8)
            d.line([self.P(x + ca * 2, y + sa * 2, 1), (X2, Y2)], fill=(84, 64, 50, 255), width=max(2, K // 2))
        elif t == "meule_foin":
            X, Y = self.P(x, y, 0)
            self.do.ellipse([(x - .5) * K, (y) * K, (x + 3.5) * K, (y + 2.5) * K], fill=110)
            c = (204, 176, 100) if not self.hiver else (232, 234, 240)
            d.pieslice([X - 1.8 * K, Y - 3 * K, X + 1.8 * K, Y + 1.2 * K], 180, 360, fill=self.couleur(c, 1.0) + (255,))
            d.ellipse([X - 1.8 * K, Y - 1.1 * K, X + 1.8 * K, Y + .6 * K], fill=self.couleur(c, .8) + (255,))
            d.pieslice([X - 1.4 * K, Y - 2.8 * K, X + .6 * K, Y - .4 * K], 200, 300, fill=self.couleur(c, 1.18) + (255,))
        elif t == "stock":
            a = o["ang"]
            ca, sa = math.cos(a), math.sin(a)
            for z in range(o["nz"]):
                for i in range(o["nx"] - z):
                    for j in range(o["ny"]):
                        u, v = (i - (o["nx"] - z - 1) / 2) * 2.3, (j - (o["ny"] - 1) / 2) * 2.3
                        self.boite_z(x + u * ca - v * sa, y + u * sa + v * ca, 2.1, 2.1, a, z * 1.7, 1.7, {"minerai": (76, 70, 74), "bois": (124, 92, 64)}.get(o.get("teinte"), (182, 178, 186)))
        elif t == "pilotis":
            a = o["ang"]
            for u in (-1, 1):
                for v in (-1, 1):
                    px_ = x + math.cos(a) * u * o["l"] * .4 - math.sin(a) * v * o["w"] * .4
                    py_ = y + math.sin(a) * u * o["l"] * .4 + math.cos(a) * v * o["w"] * .4
                    d.line([self.P(px_, py_, -0.5), self.P(px_, py_, 2.2)], fill=(70, 54, 42, 255), width=max(3, K // 2))
            self.batiment(dict(x=x, y=y - 1.3, w=o["w"], l=o["l"], ang=a, h=o["h"], toit="pignon", mat="cabane", niveau=3))
        elif t == "parc_poissons":
            a, L = o["ang"], o["l"]
            for s_ in (-0.5, 0.5):
                b = a + s_
                for k in range(int(L / 1.4)):
                    px_, py_ = x + math.cos(b) * k * 1.4, y + math.sin(b) * k * 1.4
                    X, Y = self.P(px_, py_, 0)
                    d.line([(X, Y), (X, Y - 1.3 * K)], fill=(88, 66, 50, 255), width=max(2, K // 2))
                    d.ellipse([X - .5 * K, Y - .25 * K, X + .5 * K, Y + .25 * K], outline=(190, 206, 220, 120), width=1)
        elif t == "nasse":
            X, Y = self.P(x, y, 0.3 + 0.2 * math.sin(self.temps * 2 + x))
            d.ellipse([X - .8 * K, Y - .6 * K, X + .8 * K, Y + .6 * K], fill=(150, 120, 80, 255), outline=(90, 70, 52, 255))
        elif t == "filet":
            n = 12
            pts_ = []
            for k in range(n):
                b = o["ang"] + k / (n - 1) * 3.6
                bob = 0.25 * math.sin(self.temps * 2.2 + k * .9 + o["phase"] * 6)
                pts_.append((x + math.cos(b) * o["r"], y + math.sin(b) * o["r"] * .8, bob))
            d.line([self.P(*p) for p in pts_], fill=(200, 196, 184, 150), width=max(1, K // 3))
            for p in pts_[::2]:
                X, Y = self.P(*p)
                d.ellipse([X - .55 * K, Y - .45 * K, X + .55 * K, Y + .45 * K], fill=(214, 150, 80, 255))
        elif t == "abri_glace":
            X, Y = self.P(x, y, 0)
            self.do.polygon([(x * K, y * K), ((x + 4) * K, (y + 3) * K), ((x + 1) * K, (y + 3) * K)], fill=110)
            d.polygon([(X - 1.8 * K, Y), (X + 1.8 * K, Y), (X, Y - 3.2 * K)], fill=self.couleur((150, 120, 96), 1.05) + (255,))
            d.polygon([(X, Y), (X + 1.8 * K, Y), (X, Y - 3.2 * K)], fill=self.couleur((150, 120, 96), .8) + (255,))
        elif t == "traineau":
            self.boite(x, y, 1.6, 4, o["ang"], 0.8, (120, 92, 66))
            if o.get("charge") == "bloc":
                self.boite(x, y, 1.6, 2.2, o["ang"], 1.9, (176, 172, 180))
        elif t == "four_fer":
            X, Y = self.P(x, y, 0)
            self.do.ellipse([x * K, y * K, (x + 6) * K, (y + 4) * K], fill=120)
            d.polygon([(X - 2.6 * K, Y), (X + 2.6 * K, Y), (X + 1.4 * K, Y - 6 * K), (X - 1.4 * K, Y - 6 * K)], fill=self.couleur((92, 84, 88), 1.0) + (255,))
            d.polygon([(X, Y), (X + 2.6 * K, Y), (X + 1.4 * K, Y - 6 * K), (X, Y - 6 * K)], fill=self.couleur((92, 84, 88), .75) + (255,))
            self.de.ellipse([X - K, Y - 1.8 * K, X + K, Y - .4 * K], fill=(255, 120, 40, 255 if self.nuit else 210))
        elif t == "trou_glace":
            X, Y = self.P(x, y, 0)
            d.ellipse([X - 1.6 * K, Y - 1.1 * K, X + 1.6 * K, Y + 1.1 * K], fill=(40, 58, 80, 255))

    def poly_pts(self, q, c):
        self.poly(q, self.couleur(c, 0.9), trait=False)

    def enceinte(self, o):
        """Enceinte découpée en segments pour être triée avec les autres volumes."""
        x, y, r, a, h = o["x"], o["y"], o["r"], o["ang"], o["h"]
        n = o.get("n", 8)
        ht = o.get("h_tour", h + 4)
        pts = [(x + r * math.cos(a + i * 2 * math.pi / n), y + r * math.sin(a + i * 2 * math.pi / n)) for i in range(n)]
        out = []
        portes = o.get("portes", [])
        for i in range(n):
            p0, p1 = pts[i], pts[(i + 1) % n]
            mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            am = math.atan2(my - y, mx - x)
            porte = None
            for ap in portes:
                if abs((am - ap + math.pi) % (2 * math.pi) - math.pi) < math.pi / n:
                    porte = ap
            if porte is not None:
                # porte : châtelet à cheval sur le mur, au point exact de la rue
                gx_, gy_ = x + r * math.cos(porte), y + r * math.sin(porte)
                for q0, q1 in ((p0, (gx_, gy_)), ((gx_, gy_), p1)):
                    d_ = math.hypot(q1[0] - q0[0], q1[1] - q0[1])
                    if d_ > 5:
                        u = 3.2 / d_
                        if q1 == (gx_, gy_):
                            q1 = (q1[0] - (q1[0] - q0[0]) * u, q1[1] - (q1[1] - q0[1]) * u)
                        else:
                            q0 = (q0[0] + (q1[0] - q0[0]) * u, q0[1] + (q1[1] - q0[1]) * u)
                        out.append(dict(type="mur", x=(q0[0] + q1[0]) / 2, y=(q0[1] + q1[1]) / 2, p0=q0, p1=q1, h=h))
                out.append(dict(type="porte", x=gx_, y=gy_, ang=porte + math.pi / 2, h=h + 2.5, w=5.5, l=8))
            else:
                out.append(dict(type="mur", x=mx, y=my, p0=p0, p1=p1, h=h))
            out.append(dict(type="tour", x=p0[0], y=p0[1], h=ht, w=4 + 0.25 * (ht - h)))
        return out

    def porte(self, o):
        """Châtelet : bloc de pierre plus haut que le mur, toit d'ardoise, passage voûté sombre."""
        x, y, a = o["x"], o["y"], o["ang"]
        self.batiment(dict(x=x, y=y, w=o["w"], l=o["l"], ang=a, h=o["h"], toit="croupe", mat="donjon", niveau=3))
        ca, sa = math.cos(a + math.pi / 2), math.sin(a + math.pi / 2)
        # arche : du côté sud (vers la caméra), au pied
        if sa < 0:
            ca, sa = -ca, -sa
        fx, fy = x + ca * o["w"] / 2 + 0.1, y + sa * o["w"] / 2 + 0.1
        ex, ey = math.cos(a) * 1.6, math.sin(a) * 1.6
        hh = o["h"] * 0.55
        self.poly([(fx - ex, fy - ey, 0), (fx + ex, fy + ey, 0), (fx + ex, fy + ey, hh), (fx, fy, hh * 1.25), (fx - ex, fy - ey, hh)],
                  (34, 28, 30), trait=False)

    def mur(self, o):
        p0, p1, h = o["p0"], o["p1"], o["h"]
        ex, ey = p1[0] - p0[0], p1[1] - p0[1]
        n = math.hypot(ex, ey)
        nx, ny = -ey / n * 1.2, ex / n * 1.2
        f = [(p0[0] - nx, p0[1] - ny), (p1[0] - nx, p1[1] - ny), (p1[0] + nx, p1[1] + ny), (p0[0] + nx, p0[1] + ny)]
        self.ombre(f, h)
        c = MURS[o.get("mat", "donjon")]
        for a, b, nx_, ny_ in _faces_sud(f, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2):
            self.poly([a + (0,), b + (0,), b + (h,), a + (h,)], self.couleur(c, 0.62 + 0.5 * max(0, nx_ * LUM[0] + ny_ * LUM[1])))
        self.poly([p + (h,) for p in f], self.couleur(c, 1.1))

    def tour(self, o):
        self.rond(dict(x=o["x"], y=o["y"], h=o["h"], w=o.get("w", 5), mat=o.get("mat", "donjon"), toit=o.get("toit", "cone"), niveau=3))

    # ---------- composition ----------
    def bete(self, o, x, y):
        """Bête vue de 3/4 : silhouette organique (épaules, hanches, ventre), pattes, tête, oreilles, queue ;
        vache brune pie à taches irrégulières, mouton en toison bouclée. Pas de formes géométriques."""
        d = self.d
        vache = o["sorte"] == "vache"
        a = o["ang"]
        ca, sa = math.cos(a), math.sin(a)
        rr = random.Random(int(x * 131 + y * 17))
        e = 1.0 if vache else 0.78
        def Q(u, v, z):
            return self.P(x + (u * ca - v * sa) * e, y + (u * sa + v * ca) * e, z)
        # ombre douce au sol
        self.do.ellipse([(x - 1.6 * e + .5) * K, (y - .9 * e + .5) * K, (x + 1.8 * e + .5) * K, (y + 1.1 * e + .5) * K], fill=110)
        if vache:
            robe = rr.choice([(122, 88, 64), (138, 104, 76), (96, 70, 54)])
            tache = (232, 224, 210)
        else:
            robe = (222, 214, 198)
            tache = robe
        if self.st["ivoire"]:
            robe = tache = (236, 230, 218)
        # pattes : 4 traits courts, un peu de biais (les pattes du fond d'abord)
        for (u, v) in ((-1.3, -.55), (1.0, -.55), (-1.3, .55), (1.0, .55)):
            pas = math.sin(self.temps * 2 + u * 3 + x) * .12
            d.line([Q(u + pas, v, 1.05), Q(u - pas, v * 1.1, 0.0)], fill=self.couleur(robe, .55) + (255,), width=max(2, int(K * .32 * e)))
        # corps : contour irrégulier, plus large aux hanches et aux épaules, creux à la taille
        prof = []
        for k in range(13):                    # ventre rond : sinus aplati, hanches et épaules un peu plus larges
            t = k / 12
            u = -2.0 + 3.9 * t
            w = .9 * math.sin(math.pi * (0.04 + .92 * t)) ** .55 * (1 + .1 * math.cos(t * 4 * math.pi) - .06)
            prof.append((u, w))
        haut = [(u, -w * rr.uniform(.93, 1.05)) for u, w in prof]
        bas = [(u, w * rr.uniform(.93, 1.05)) for u, w in prof]
        corps = haut + bas[::-1]
        d.polygon([Q(u, v, 1.0) for u, v in corps], fill=self.couleur(robe, .62) + (255,))         # flanc dans l'ombre
        d.polygon([Q(u, v * .86, 1.35) for u, v in corps], fill=self.couleur(robe, 1.0) + (255,))   # dos
        d.polygon([Q(u, v * .45 - .2, 1.45) for u, v in corps[1:-1]], fill=self.couleur(robe, 1.14) + (255,))  # échine éclairée
        if vache:
            for _ in range(rr.randint(2, 3)):                                   # taches de pie
                cu, cv, rt = rr.uniform(-1.4, 1.1), rr.uniform(-.5, .5), rr.uniform(.3, .55)
                pts = [Q(cu + math.cos(t) * rt * rr.uniform(.7, 1.2), cv + math.sin(t) * rt * .7 * rr.uniform(.7, 1.2), 1.4)
                       for t in np.linspace(0, 6.28, 9)[:-1]]
                d.polygon(pts, fill=self.couleur(tache, 1.0) + (255,))
        else:
            for _ in range(9):                                                   # boucles de laine
                cu, cv = rr.uniform(-1.6, 1.3), rr.uniform(-.6, .6)
                X, Y = Q(cu, cv, 1.45)
                R = K * .32
                d.ellipse([X - R, Y - R * .8, X + R, Y + R * .8], fill=self.couleur(robe, rr.uniform(.92, 1.12)) + (255,))
        # queue
        d.line([Q(-1.95, 0, 1.3), Q(-2.35, .25, .7)], fill=self.couleur(robe, .6) + (255,), width=max(1, int(K * .2)))
        # tête : museau plus clair, oreilles, cornes en croissant pour la vache
        bt = math.sin(self.temps * .7 + x) * .15
        tete = [(1.7, -.35), (2.4, -.3 + bt), (2.75, -.15 + bt), (2.8, .15 + bt), (2.45, .32 + bt), (1.7, .35)]
        tc = (60, 52, 50) if not vache else self.couleur(robe, .9)
        d.polygon([Q(u, v, 1.3) for u, v in tete], fill=tuple(tc) + (255,))
        X, Y = Q(2.7, bt, 1.28)
        d.ellipse([X - K * .28 * e, Y - K * .22 * e, X + K * .28 * e, Y + K * .22 * e], fill=(196, 160, 150, 255) if vache else (80, 70, 68, 255))
        for s in (-1, 1):
            d.polygon([Q(1.85, s * .3, 1.4), Q(1.75, s * .75, 1.3), Q(2.05, s * .45, 1.35)], fill=tuple(tc) + (255,))
            if vache:
                d.line([Q(2.0, s * .25, 1.5), Q(2.05, s * .55, 1.75), Q(2.25, s * .6, 1.9)], fill=(226, 216, 190, 255), width=max(1, int(K * .16)))

    def contourner(self):
        """Les habitants qui marchent contournent bâtiments, tours, murs, piles et eau : chaque trajet est
        recalculé une fois par scène (plus court chemin sur une grille où les obstacles coûtent très cher),
        puis lissé. Deux marcheurs d'un même chemin sont décalés d'un pas sur le côté pour ne pas se superposer."""
        S = self.S
        if getattr(S, "_contourne", False):
            return
        S._contourne = True
        marcheurs = [o for o in S.objets if o["type"] == "gens" and o.get("trajet")]
        from skimage.graph import MCP_Geometric
        T = S.case.T
        im = Image.new("L", (T * 2, T * 2), 0)
        dd = ImageDraw.Draw(im)
        for o in S.objets:
            t = o["type"]
            if t in ("bat", "pilotis"):
                a = o.get("ang", 0)
                ca, sa = math.cos(a), math.sin(a)
                l, w = o["l"] / 2 + 1.6, o["w"] / 2 + 1.6
                f = [(o["x"] + u * ca - v * sa, o["y"] + u * sa + v * ca) for u, v in ((-l, -w), (l, -w), (l, w), (-l, w))]
                dd.polygon([(px * 2, py * 2) for px, py in f], fill=255)
            elif t in ("tour", "tour_bois", "tour_bois2", "puits_eau", "stock", "rocher"):
                rr = o.get("w", o.get("r", 3) * 2) / 2 + 1.6
                if t == "tour_bois2":
                    rr = 5.5
                dd.ellipse([(o["x"] - rr) * 2, (o["y"] - rr) * 2, (o["x"] + rr) * 2, (o["y"] + rr) * 2], fill=255)
            elif t == "mur" and "p0" in o:
                dd.line([(o["p0"][0] * 2, o["p0"][1] * 2), (o["p1"][0] * 2, o["p1"][1] * 2)], fill=255, width=6)
        obst = np.asarray(im.resize((T, T), Image.NEAREST)) > 0
        # torches et lanternes de chemin tombées sous un bâtiment : on les retire (elles brillaient sur les toits)
        def dessous(x, y):
            xi, yi = int(round(x)), int(round(y))
            return 0 <= xi < T and 0 <= yi < T and obst[yi, xi]
        S.objets = [o for o in S.objets if not (o["type"] == "poteau" and dessous(o["x"], o["y"]))]
        S.lumieres = [l for l in S.lumieres if not (l[3] in ("torche", "lanterne") and l[2] <= 4 and dessous(l[0], l[1]))]
        cout = np.ones((T, T))
        cout[S.case.eau] = 60
        cout[obst] = 400
        def libre_pt(p):
            x, y = int(np.clip(round(p[0]), 0, T - 1)), int(np.clip(round(p[1]), 0, T - 1))
            if cout[y, x] < 50:
                return (y, x)
            ys, xs = np.nonzero(cout < 50)
            if not len(xs):
                return (y, x)
            k = int(np.argmin((xs - x) ** 2 + (ys - y) ** 2))
            return (int(ys[k]), int(xs[k]))
        cache = {}
        for n, o in enumerate(marcheurs):
            pts = o["trajet"]
            cle = (pts[0], pts[-1], len(pts))
            if cle not in cache:
                etapes = [pts[0]] + list(pts[len(pts) // 3: -1: max(1, len(pts) // 3)]) + [pts[-1]]
                chemin = []
                for a, b in zip(etapes[:-1], etapes[1:]):
                    m = MCP_Geometric(cout)
                    pa, pb = libre_pt(a), libre_pt(b)
                    m.find_costs([pa], [pb])
                    seg = m.traceback(pb)
                    chemin += [(float(xx), float(yy)) for yy, xx in seg]
                if len(chemin) > 6:      # lissage léger
                    arr = np.array(chemin)
                    from scipy.ndimage import uniform_filter1d
                    arr = uniform_filter1d(arr, 5, axis=0, mode="nearest")
                    chemin = [tuple(p) for p in arr[::2]]
                cache[cle] = chemin or list(pts)
            ch = cache[cle]
            dec = ((n % 3) - 1) * 1.2           # décalage latéral entre marcheurs d'un même chemin
            if dec and len(ch) > 2:
                out = []
                for i in range(len(ch)):
                    a, b = ch[max(0, i - 1)], ch[min(len(ch) - 1, i + 1)]
                    dx, dy = b[0] - a[0], b[1] - a[1]
                    nn = math.hypot(dx, dy) or 1
                    q = (ch[i][0] - dy / nn * dec, ch[i][1] + dx / nn * dec)
                    yi, xi = int(np.clip(q[1], 0, T - 1)), int(np.clip(q[0], 0, T - 1))
                    out.append(q if cout[yi, xi] < 50 else ch[i])
                ch = out
            o["trajet"] = ch

    def rendre(self):
        self.contourner()
        self.sols()
        objs = []
        for o in self.S.objets:
            if o["type"] == "enceinte":
                objs += self.enceinte(o)
            else:
                objs.append(o)
        objs.sort(key=lambda o: o["y"])
        for o in objs:
            t = o["type"]
            if t == "bat":
                self.batiment(o)
            elif t == "ailes":
                self.ailes(o)
            elif t == "porte":
                self.porte(o)
            elif t == "mur":
                self.mur(o)
            elif t == "tour":
                self.tour(o)
            else:
                self.petit(o)
        base = self.img
        om = self.ombres.filter(ImageFilter.GaussianBlur(K * (0.9 if self.style != "encre" else 0.3)))
        noir = Image.new("RGBA", base.size, (24, 18, 40, 255))
        om_a = Image.fromarray((np.asarray(om).astype(float) * 0.55).astype(np.uint8))
        noir.putalpha(om_a)
        base = Image.alpha_composite(base, noir)
        cal = self.calque
        if self.st["grain"]:
            a = np.asarray(cal).astype(float)
            g = ndimage.gaussian_filter(np.random.RandomState(3).rand(self.W, self.W), K * 0.8)
            g = (g - g.mean()) / (g.std() + 1e-6) * self.st["grain"]
            a[..., :3] *= (1 + g[..., None])
            cal = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
        base = Image.alpha_composite(base, cal)
        base = self.fumees(base)
        if self.f > 0:
            base = self.de_nuit(base)
        else:
            if self.st["sombre"]:
                base = Image.alpha_composite(base, self.emissif.filter(ImageFilter.GaussianBlur(K * 4)))
                base = Image.alpha_composite(base, self.emissif.filter(ImageFilter.GaussianBlur(K * 1.5)))
            base = Image.alpha_composite(base, self.emissif)
        return base.resize((self.T * D, self.T * D), Image.LANCZOS)

    def fumees(self, base):
        lay = Image.new("RGBA", base.size, (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        r = random.Random(5)
        for fu in self.S.fumees:
            x, y, z = fu[:3]
            noire = len(fu) > 3 and fu[3] == "noire"
            fc = (46, 40, 44) if noire else (214, 212, 222)
            if len(fu) > 3 and fu[3] == "verte":
                fc = (120, 200, 120)
            ph = (self.temps * 0.6 + r.random()) % 1
            for k0 in range(8):
                k = k0 + ph
                zz = z + 2 + k * 2.2
                X, Y = self.P(x + k * 1.6 + math.sin(k * 1.3 + r.random()) * .5, y - k * 0.4, zz)
                rr = (1.4 + k * 0.6) * K
                al = int((230 if noire else 150) * max(0, 1 - k / (9 if noire else 7.5)) * min(1, k * 1.5))
                rr *= 1.25 if noire else 1
                dl.ellipse([X - rr, Y - rr, X + rr, Y + rr], fill=fc + (al,))
        lay = lay.filter(ImageFilter.GaussianBlur(K * 0.7))
        return Image.alpha_composite(base, lay)

    def de_nuit(self, base):
        a = np.asarray(base).astype(float)[..., :3] / 255
        jour = a.copy()
        nuit = a * np.array([0.26, 0.30, 0.50]) + np.array([0.012, 0.014, 0.04])
        glow = np.zeros(a.shape[:2])
        col = np.zeros(a.shape)
        R = {"torche": 9, "brasero": 13, "four": 16, "lanterne": 6, "feu": 10, "braise": 8, "sort": 12, "lune": 14}
        yy, xx = np.mgrid[0:self.W, 0:self.W]
        f = self.f
        for i, (x, y, z, s) in enumerate(self.S.lumieres):
            seuil = 0.2 + 0.5 * random.Random(int(x * 31 + y * 17)).random()
            inten = min(1.0, max(0.0, (f - seuil) / 0.12)) * (1 + 0.08 * math.sin(self.temps * 11 + i * 2.3))
            if inten <= 0:
                continue
            X, Y = self.P(x, y, z)
            r = R.get(s, 8) * K
            x0, x1 = int(max(0, X - 3 * r)), int(min(self.W, X + 3 * r))
            y0, y1 = int(max(0, Y - 3 * r)), int(min(self.W, Y + 3 * r))
            if x0 >= x1 or y0 >= y1:
                continue
            d2 = ((xx[y0:y1, x0:x1] - X) ** 2 + (yy[y0:y1, x0:x1] - Y) ** 2) / (r * r)
            gl = (np.exp(-d2 * 2.2) * 0.75 + np.exp(-d2 * 0.9) * 0.35) * inten
            glow[y0:y1, x0:x1] += gl
            c = {"lanterne": np.array((1.0, 0.78, 0.45)), "sort": np.array((0.45, 1.0, 0.5)),
                 "lune": np.array((0.7, 0.8, 1.0))}.get(s, np.array((1.0, 0.62, 0.3)))
            col[y0:y1, x0:x1] += gl[..., None] * c
        g = np.clip(glow, 0, 1.4)[..., None]
        out = nuit + jour * g * 0.85 * np.array([1.0, 0.78, 0.55]) + col * 0.18
        if f < 1:          # crépuscule : passage progressif, d'abord plus chaud
            soir = jour * np.array([1.0, 0.86, 0.74]) * (1 - 0.35 * f)
            k = min(1.0, max(0.0, (f - 0.25) / 0.75))
            out = soir * (1 - k) + out * k
        img = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).convert("RGBA")
        em = self.emissif
        if f < 0.9:
            a = np.asarray(em).copy()
            a[..., 3] = (a[..., 3] * min(1.0, max(0.0, (f - 0.3) / 0.5))).astype(np.uint8)
            em = Image.fromarray(a, "RGBA")
        halo = em.filter(ImageFilter.GaussianBlur(K * 1.2))
        large = em.filter(ImageFilter.GaussianBlur(K * 4))
        img = Image.alpha_composite(img, large)
        img = Image.alpha_composite(img, halo)
        return Image.alpha_composite(img, em)


def _faces_sud(f, x, y):
    out = []
    for i in range(len(f)):
        p0, p1 = f[i], f[(i + 1) % len(f)]
        ex, ey = p1[0] - p0[0], p1[1] - p0[1]
        n = math.hypot(ex, ey) or 1
        nx, ny = ey / n, -ex / n
        mx, my = (p0[0] + p1[0]) / 2 - x, (p0[1] + p1[1]) / 2 - y
        if nx * mx + ny * my < 0:
            nx, ny = -nx, -ny
        if ny > -0.05:
            out.append((ny, p0, p1, nx))
    out.sort()
    return [(p0, p1, nx, ny) for ny, p0, p1, nx in out]


def _normale(q):
    p = [np.array(v, float) for v in q]
    n = np.cross(p[1] - p[0], p[2] - p[0])
    n = n / (np.linalg.norm(n) + 1e-9)
    # repère : y vers le sud, z vers le haut ; ramener la normale vers le haut
    if n[2] < 0:
        n = -n
    return n


def _enveloppe(pts):
    pts = sorted(set((round(x, 3), round(y, 3)) for x, y in pts))
    if len(pts) < 3:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0:
            up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]
