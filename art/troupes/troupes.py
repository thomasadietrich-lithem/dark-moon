"""Dark Moon — escouades (joueur et ennemies), jauges de vie. Style « Maquette peinte ».
Une escouade = un porteur (étendard, totem…) + des membres en formation. Coordonnées en unités U (taille d'un homme)."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 3                                   # sur-échantillonnage
BLEU, OR, OMBRE = (34, 46, 92), (226, 186, 90), (20, 16, 30)
ACIER, FER = (172, 176, 188), (112, 116, 128)
OS = (222, 214, 192)

def mix(a, b, t): return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))
def clair(c, t=.35): return mix(c, (255, 244, 225), t)
def fonce(c, t=.35): return mix(c, (14, 10, 24), t)

# ---------------- types d'escouade ----------------
TYPES = {
    "milice":   dict(camp="allie", rangs=[3, 3]),
    "soldats":  dict(camp="allie", rangs=[3, 4, 3]),
    "chevaliers": dict(camp="allie", rangs=[4, 5, 6]),
    "morts":    dict(camp="ennemi", rangs=None),
    "betes":    dict(camp="ennemi", rangs=None),
    "brigands": dict(camp="ennemi", rangs=None),
    "engeance": dict(camp="ennemi", rangs=None),
}
EFFECTIF = {1: [2, 2], 2: [3, 3], 3: [3, 3, 3], 4: [4, 4, 4], 5: [4, 5, 5, 4]}   # force en crânes -> rangs
NB_ENNEMI = {k: sum(v) for k, v in EFFECTIF.items()}


def formation(rangs, ecart=1.6, prof=1.45):
    pos = []
    for k, n in enumerate(rangs):
        for j in range(n):
            pos.append(((j - (n - 1) / 2) * ecart + (k % 2) * .4 + .3, 1.7 + k * prof))
    return pos


class Escouade:
    def __init__(self, typ, force=3, u=15):
        self.typ, self.u = typ, u
        T = TYPES[typ]
        self.camp = T["camp"]
        r = T["rangs"] or EFFECTIF[force]
        ec = 1.9 if typ == "betes" else 1.6
        self.membres = formation(r, ec, 1.6 if typ == "betes" else 1.45)
        if self.camp == "ennemi":     # bande moins alignée qu'une troupe
            jit = [(.25, -.2), (-.3, .15), (.1, .3), (-.2, -.25), (.35, .1), (-.1, .2), (.2, -.3), (-.35, -.05), (0, .25)]
            self.membres = [(x + jit[k % 9][0] * (1.1 if typ == "betes" else 1), y + jit[k % 9][1]) for k, (x, y) in enumerate(self.membres)]
        self.n = len(self.membres)

    # ------------------------------------------------------------
    def rendre(self, vivants=None, decal=None, morts=None, phase=0.0, porteur_alpha=1.0, attaque=None, porteur=True):
        """vivants : ensemble d'indices ; decal : {i: (dx, dy) en U} ; morts : {i: t 0..1 depuis la mort}.
        Renvoie (image RGBA, ancre = pied du porteur)."""
        U = self.u * S
        vivants = set(range(self.n)) if vivants is None else vivants
        decal, morts, attaque = decal or {}, morts or {}, attaque or {}
        Wd, Hd = int(U * 16), int(U * 17)
        im = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0)); sh = Image.new("L", (Wd, Hd), 0)
        self.g, self.gs, self.U = ImageDraw.Draw(im, "RGBA"), ImageDraw.Draw(sh), U
        ax, ay = U * 7.5, U * 8.4
        items = []
        for i, (px, py) in enumerate(self.membres):
            dx, dy = decal.get(i, (0, 0))
            x, y = ax + (px + dx) * U, ay + (py + dy) * U
            if i in vivants: items.append((y, "vivant", x, i))
            elif i in morts and morts[i] < 1: items.append((y - 999, "mort", x, i))
        for y, kind, x, i in sorted(items):
            if kind == "mort": self.cadavre(x, y + 999, i, morts[i])
            else: self.membre(x, y, i, attaque.get(i, 0))
        if porteur and porteur_alpha > 0:
            self.porteur(ax, ay, phase)
        shadow = Image.new("RGBA", (Wd, Hd), OMBRE + (0,))
        shadow.putalpha(sh.filter(ImageFilter.GaussianBlur(U * .22)).point(lambda v: int(v * .55)))
        out = Image.alpha_composite(shadow, im).resize((Wd // S, Hd // S), Image.BOX)
        a = np.array(out)
        a[..., 3] = np.where(a[..., 3] < 10, 0, a[..., 3])
        if porteur_alpha < 1: a[..., 3] = (a[..., 3] * porteur_alpha).astype(np.uint8)
        return Image.fromarray(a, "RGBA"), (ax / S, ay / S)

    def haut(self):
        """Hauteur du sommet de l'étendard au-dessus de l'ancre, en px finaux."""
        return self.u * 8.3

    # ---------------- outils ----------------
    def ell(self, c, x0, y0, x1, y1): self.g.ellipse([x0, y0, x1, y1], fill=c)
    def ombre(self, x, y, rx=.65, ry=.4):
        U = self.U; self.gs.ellipse([x - rx * U + U * .4, y - ry * U + U * .55, x + rx * U + U * .4, y + ry * U + U * .55], fill=170)

    def corps(self, x, y, tun, porteur=False):
        U = self.U
        self.ell(fonce(tun, .45), x - U * .62, y - U * .45, x + U * .66, y + U * .62)
        self.ell(tun, x - U * .64, y - U * .55, x + U * .58, y + U * .48)
        self.ell(clair(tun, .22), x - U * .52, y - U * .52, x + U * .18, y + U * .05)
        if porteur: self.g.arc([x - U * .64, y - U * .55, x + U * .58, y + U * .48], 20, 200, fill=OR, width=int(U * .1))

    def lance(self, x, y, L=2.5, a=0.0, bois=(96, 70, 48), fer=(226, 230, 238), lame=False):
        U = self.U
        bx, by = x + U * .5, y + U * .4
        tx, ty = x + U * (.7 + a * .9), y - U * (L - a * 1.4)
        self.g.line([(bx, by), (tx, ty)], fill=bois, width=int(U * .13))
        ang = math.atan2(ty - by, tx - bx); c, s = math.cos(ang), math.sin(ang)
        if lame:
            self.g.polygon([(tx + c * U * .6, ty + s * U * .6), (tx - s * U * .12, ty + c * U * .12), (tx + s * U * .12, ty - c * U * .12)], fill=fer)
        else:
            self.g.polygon([(tx + c * U * .45, ty + s * U * .45), (tx - s * U * .11, ty + c * U * .11), (tx + s * U * .11, ty - c * U * .11)], fill=fer)
        self.gs.line([(x + U * .9, y + U * .7), (x + U * 2.6, y - U * .2)], fill=95, width=int(U * .13))

    # ---------------- membres ----------------
    def membre(self, x, y, i, a):
        U, t = self.U, self.typ
        if t == "betes": return self.loup(x, y, i, a)
        self.ombre(x, y)
        if t in ("milice", "soldats", "chevaliers"): return self.soldat(x, y, i, a)
        if t == "morts": return self.squelette(x, y, i, a)
        if t == "brigands": return self.brigand(x, y, i, a)
        if t == "engeance": return self.ombre_brume(x, y, i, a)

    def soldat(self, x, y, i, a, porteur=False):
        U, t = self.U, self.typ
        tun = BLEU if porteur else {"milice": [(126, 96, 66), (110, 86, 62), (138, 108, 76), (98, 90, 70)],
                                    "soldats": [(52, 66, 112), (46, 60, 104), (58, 72, 118)],
                                    "chevaliers": [(40, 52, 100), (36, 48, 94)]}[t][i % (4 if t == "milice" else 3 if t == "soldats" else 2)]
        if not porteur:
            if t == "milice":
                self.lance(x, y, 2.0, a, (110, 82, 56), (150, 150, 150))
            else:
                self.lance(x, y, 2.5 if t == "soldats" else 3.1, a)
        self.corps(x, y, tun, porteur)
        if t != "milice" or porteur:
            for sx in (-1, 1):
                self.ell(ACIER if t == "chevaliers" else FER, x + sx * U * .42 - U * .22, y - U * .42, x + sx * U * .42 + U * .22, y - U * .08)
        hx, hy = x, y - U * .62
        if t == "milice" and not porteur:
            self.ell(fonce(tun, .2), hx - U * .38, hy - U * .36, hx + U * .38, hy + U * .36)
            self.ell(clair(tun, .15), hx - U * .32, hy - U * .34, hx + U * .1, hy + U * .02)
            self.ell((206, 168, 132), hx - U * .14, hy + U * .02, hx + U * .14, hy + U * .3)
        elif t == "soldats" and not porteur:
            self.ell(fonce(FER, .2), hx - U * .5, hy - U * .32, hx + U * .5, hy + U * .36)
            self.ell(ACIER, hx - U * .3, hy - U * .34, hx + U * .3, hy + U * .2)
            self.ell(clair(ACIER, .5), hx - U * .22, hy - U * .3, hx + U * .02, hy - U * .06)
        else:
            self.ell(fonce(ACIER, .2), hx - U * .36, hy - U * .38, hx + U * .36, hy + U * .36)
            self.ell(ACIER, hx - U * .34, hy - U * .4, hx + U * .3, hy + U * .26)
            self.ell(clair(ACIER, .55), hx - U * .25, hy - U * .34, hx - U * .02, hy - U * .1)
            self.g.line([(hx - U * .22, hy + U * .08), (hx + U * .22, hy + U * .08)], fill=(30, 26, 36), width=int(U * .07))
            if t == "chevaliers" and not porteur:
                self.g.polygon([(hx - U * .05, hy - U * .38), (hx + U * .3, hy - U * .9), (hx + U * .5, hy - U * .75), (hx + U * .12, hy - U * .3)], fill=(190, 40, 50))
        if porteur: return
        if t == "soldats":
            cx, cy, r = x - U * .62, y + U * .1, U * .42
            self.ell(fonce((156, 44, 48), .3), cx - r, cy - r + U * .05, cx + r, cy + r + U * .05)
            self.ell((160, 46, 50), cx - r, cy - r, cx + r, cy + r)
            self.ell(clair((160, 46, 50), .3), cx - r * .8, cy - r * .85, cx + r * .1, cy)
            self.ell(OR, cx - r * .25, cy - r * .25, cx + r * .25, cy + r * .25)
        elif t == "chevaliers":
            cx, cy = x - U * .62, y + U * .05
            pts = [(cx - U * .38, cy - U * .45), (cx + U * .38, cy - U * .45), (cx + U * .34, cy + U * .1), (cx, cy + U * .62), (cx - U * .34, cy + U * .1)]
            self.g.polygon([(p[0], p[1] + U * .06) for p in pts], fill=fonce(BLEU, .4))
            self.g.polygon(pts, fill=BLEU, outline=OR, width=int(U * .07))
            r = U * .2; mx, my = cx, cy - U * .05
            self.ell(OR, mx - r, my - r, mx + r, my + r); self.ell(BLEU, mx - r * .45, my - r * 1.05, mx + r * 1.3, my + r * .7)

    def squelette(self, x, y, i, a):
        U, g = self.U, self.g
        # épée rouillée
        self.lance(x, y, 1.7, a, (90, 70, 60), (150, 110, 80), lame=True)
        haillon = [(52, 40, 58), (60, 46, 54), (44, 38, 52)][i % 3]
        g.polygon([(x - U * .55, y - U * .4), (x + U * .5, y - U * .4), (x + U * .62, y + U * .55), (x + U * .2, y + U * .35), (x - U * .1, y + U * .6), (x - U * .62, y + U * .45)], fill=haillon)
        # côtes
        for k in range(3):
            yy = y - U * .25 + k * U * .2
            g.line([(x - U * .3, yy), (x + U * .28, yy)], fill=OS, width=int(U * .09))
        g.line([(x, y - U * .4), (x, y + U * .3)], fill=OS, width=int(U * .1))
        for sx in (-1, 1): self.ell(OS, x + sx * U * .42 - U * .14, y - U * .45, x + sx * U * .42 + U * .14, y - U * .2)
        # crâne
        hx, hy = x, y - U * .66
        self.ell(fonce(OS, .25), hx - U * .34, hy - U * .32, hx + U * .34, hy + U * .38)
        self.ell(OS, hx - U * .34, hy - U * .38, hx + U * .32, hy + U * .28)
        self.ell(clair(OS, .5), hx - U * .24, hy - U * .32, hx - U * .02, hy - U * .1)
        for sx in (-.14, .14): self.ell((24, 14, 30), hx + sx * U - U * .09, hy - U * .02, hx + sx * U + U * .09, hy + U * .16)
        for sx in (-.14, .14): self.ell((150, 210, 150, 160), hx + sx * U - U * .04, hy + U * .03, hx + sx * U + U * .04, hy + U * .11)
        # bouclier fendu
        if i % 2 == 0:
            cx, cy, r = x - U * .6, y + U * .12, U * .36
            self.ell((84, 70, 56), cx - r, cy - r, cx + r, cy + r)
            g.line([(cx - r * .3, cy - r * .8), (cx + r * .1, cy + r * .7)], fill=(40, 30, 30), width=int(U * .06))

    def rell(self, cx, cy, rx, ry, ang, col, shadow=False):
        pts = []
        for t in np.linspace(0, 2 * math.pi, 28):
            px, py = math.cos(t) * rx, math.sin(t) * ry
            pts.append((cx + px * math.cos(ang) - py * math.sin(ang), cy + px * math.sin(ang) + py * math.cos(ang)))
        if shadow: self.gs.polygon([(x + self.U * .45, y + self.U * .55) for x, y in pts], fill=170)
        else: self.g.polygon(pts, fill=col)

    def loup(self, x, y, i, a):
        """Loup vu de dessus, tourné vers le haut-droite (vers l'ennemi)."""
        U, g = self.U, self.g
        pel = [(138, 128, 118), (118, 110, 104), (156, 146, 132), (104, 98, 96)][i % 4]
        ang = -0.8 + [0.0, -0.55, 0.45, -0.25, 0.7, -0.8, 0.25, 0.55, -0.4][i % 9]   # orientations variées
        c, s_ = math.cos(ang), math.sin(ang)
        def P(f, l=0): return (x + c * f * U - s_ * l * U, y + s_ * f * U + c * l * U)
        self.rell(x, y, U * 1.0, U * .42, ang, None, shadow=True)
        # queue touffue
        tx, ty = P(-1.2, .12)
        self.rell(tx, ty, U * .5, U * .17, ang - .25, fonce(pel, .15))
        tx2, ty2 = P(-1.5, .2)
        self.ell(clair(pel, .3), tx2 - U * .1, ty2 - U * .1, tx2 + U * .1, ty2 + U * .1)
        # pattes, bien visibles hors du corps
        pas = math.sin(i * 1.7 + a * 6) * .12
        for f, l in ((.55 + pas, .5), (.55 - pas, -.5), (-.5 - pas, .45), (-.5 + pas, -.45)):
            p0, p1 = P(f * .8, l * .5), P(f, l)
            g.line([p0, p1], fill=fonce(pel, .35), width=int(U * .16))
            self.ell(fonce(pel, .45), p1[0] - U * .09, p1[1] - U * .09, p1[0] + U * .09, p1[1] + U * .09)
        # corps : dos sombre, flancs, lumière NO
        cx, cy = P(a * .2)
        self.rell(cx + U * .04, cy + U * .06, U * .95, U * .42, ang, fonce(pel, .35))
        self.rell(cx, cy, U * .92, U * .4, ang, pel)
        self.rell(cx - U * .03, cy - U * .03, U * .75, U * .15, ang, fonce(pel, .22))     # échine
        self.rell(cx - U * .12, cy - U * .14, U * .4, U * .1, ang, clair(pel, .25))
        # cou + tête
        f0 = 1.0 + a * .35
        nx, ny = P(f0 - .3)
        self.ell(pel, nx - U * .28, ny - U * .28, nx + U * .28, ny + U * .28)
        hx, hy = P(f0)
        # oreilles (grandes, en arrière)
        for l in (.22, -.22):
            g.polygon([P(f0 - .05, l * .6), P(f0 - .45, l * 1.9), P(f0 + .12, l * 1.5)], fill=fonce(pel, .3))
            g.polygon([P(f0 - .05, l * .7), P(f0 - .32, l * 1.6), P(f0 + .05, l * 1.35)], fill=(190, 150, 140))
        self.ell(fonce(pel, .2), hx - U * .36, hy - U * .32, hx + U * .38, hy + U * .38)
        self.ell(pel, hx - U * .36, hy - U * .38, hx + U * .34, hy + U * .32)
        # museau long
        g.polygon([P(f0 + .15, .22), P(f0 + .78, .1), P(f0 + .82, 0), P(f0 + .78, -.1), P(f0 + .15, -.22)], fill=clair(pel, .12))
        g.polygon([P(f0 + .15, .1), P(f0 + .7, .03), P(f0 + .15, -.05)], fill=clair(pel, .35))
        mx, my = P(f0 + .82)
        self.ell((30, 24, 28), mx - U * .08, my - U * .08, mx + U * .08, my + U * .08)
        for l in (.17, -.17):
            ex, ey = P(f0 + .1, l)
            self.ell((250, 200, 90), ex - U * .06, ey - U * .06, ex + U * .06, ey + U * .06)
        if a > .3:
            g.polygon([P(f0 + .7, .1), P(f0 + .95, .05), P(f0 + .7, 0)], fill=(240, 236, 226))

    def brigand(self, x, y, i, a):
        U, g = self.U, self.g
        cape = [(64, 70, 50), (78, 62, 46), (56, 58, 48), (90, 74, 52)][i % 4]
        if i % 2 == 0: self.lance(x, y, 1.9, a, (100, 76, 52), (190, 190, 196))   # vouge
        else:   # hache
            bx, by = x + U * .45, y + U * .2; tx, ty = x + U * (.9 + a * .6), y - U * (1.2 - a)
            g.line([(bx, by), (tx, ty)], fill=(100, 76, 52), width=int(U * .13))
            g.polygon([(tx, ty), (tx + U * .35, ty - U * .1), (tx + U * .3, ty + U * .3)], fill=(190, 190, 196))
        self.corps(x, y, cape)
        hx, hy = x, y - U * .6
        self.ell(fonce(cape, .25), hx - U * .4, hy - U * .38, hx + U * .4, hy + U * .38)
        self.ell(clair(cape, .15), hx - U * .34, hy - U * .36, hx + U * .08, hy)
        self.ell((40, 30, 30), hx - U * .16, hy + U * .02, hx + U * .16, hy + U * .3)   # visage dans l'ombre
        self.g.rectangle([hx - U * .16, hy + U * .14, hx + U * .16, hy + U * .22], fill=(150, 40, 40))       # foulard

    def ombre_brume(self, x, y, i, a):
        U, g = self.U, self.g
        col = [(70, 36, 92), (58, 30, 80), (84, 44, 104)][i % 3]
        # volutes
        for k in range(5):
            ang = k * 1.3 + i
            r = U * (.55 + .12 * math.sin(k + i))
            cx, cy = x + math.cos(ang) * U * .35, y + math.sin(ang) * U * .3 + U * .2
            self.ell(col + (150,), cx - r, cy - r * .7, cx + r, cy + r * .7)
        self.ell(fonce(col, .3), x - U * .5, y - U * .9, x + U * .5, y + U * .4)
        self.ell(col, x - U * .46, y - U * 1.0, x + U * .4, y + U * .2)
        self.ell(clair(col, .2), x - U * .36, y - U * .95, x, y - U * .5)
        # griffes tendues
        if a > 0:
            g.line([(x + U * .3, y - U * .2), (x + U * (.6 + a * .8), y - U * (.6 + a * .6))], fill=fonce(col, .5), width=int(U * .14))
        for sx in (-.15, .15):
            self.ell((255, 120, 200), x + sx * U - U * .08, y - U * .62, x + sx * U + U * .08, y - U * .48)

    def cadavre(self, x, y, i, t):
        """Membre tombé : il s'affaisse puis s'efface."""
        U, g = self.U, self.g
        al = int(255 * (1 - t))
        if self.typ == "morts":
            for k in range(4):
                ox, oy = math.cos(k * 1.7 + i) * U * .35, math.sin(k * 1.7 + i) * U * .2
                g.line([(x + ox - U * .2, y + oy), (x + ox + U * .2, y + oy + U * .06)], fill=OS + (al,), width=int(U * .1))
            self.ell(OS + (al,), x - U * .2, y - U * .1, x + U * .14, y + U * .18)
        elif self.typ == "engeance":
            r = U * (.5 + t * .8)
            self.ell((120, 60, 150, int(al * .6)), x - r, y - r * .6, x + r, y + r * .6)
        else:
            c = {"betes": (80, 76, 82), "brigands": (64, 62, 48)}.get(self.typ, (60, 70, 104))
            g.ellipse([x - U * .7, y - U * .1, x + U * .5, y + U * .4], fill=c + (al,))
            g.ellipse([x + U * .3, y - U * .05, x + U * .7, y + U * .3], fill=(150, 150, 160, al))

    # ---------------- porteurs ----------------
    def porteur(self, ax, ay, phase):
        t = self.typ
        if self.camp == "allie":
            self.ombre(ax, ay); self.soldat(ax, ay, 0, 0, True); return self.gonfanon(ax, ay, phase)
        if t == "morts": return self.etendard_mort(ax, ay, phase)
        if t == "betes": return self.garou(ax, ay, phase)
        if t == "brigands": return self.chiffon(ax, ay, phase)
        if t == "engeance": return self.oeil(ax, ay, phase)

    def mat(self, x0, base_y, top_y, bois=(80, 58, 40), courbe=0.0):
        U, g = self.U, self.g
        pts = [(x0 + math.sin(v * 3) * courbe * U, base_y + (top_y - base_y) * v) for v in np.linspace(0, 1, 10)]
        pass  # ombre du mât retirée (Thomas, 2026-12-18, C121) : self.gs.line([(x0 + U * .4, base_y + U * .3), (x0 + U * 4.8, base_y + U * 3.0)], fill=120, width=int(U * .2))
        g.line(pts, fill=bois, width=int(U * .24), joint="curve")
        return pts[-1]

    def tissu(self, tx0, ty, bw, bh, phase, coul, bas="pointes", trous=False):
        U, g = self.U, self.g
        def wave(t, v): return math.sin(t * 3.0 + phase + v * 1.4) * U * .14 * (0.4 + v)
        gauche = [(tx0 + wave(0, v), ty + bh * v) for v in np.linspace(0, 1, 12)]
        droite = [(tx0 + bw + wave(1, v), ty + bh * v) for v in np.linspace(1, 0, 12)]
        lb = []
        rng = np.random.default_rng(3)
        for t in np.linspace(1, 0, 25):
            if bas == "pointes":
                k = (t * 3) % 1; dy = U * .55 * (1 - abs(k - .5) * 2)
            else:
                dy = U * (.15 + .7 * rng.random())       # bord déchiré
            lb.append((tx0 + bw * t + wave(t, 1), ty + bh + dy))
        flag = [(tx0 + wave(0, 0), ty), (tx0 + bw + wave(1, 0), ty)] + droite[1:] + lb + gauche[::-1][:-1]
        pass  # ombre rectangulaire du drapeau retirée (C121) : self.gs.polygon([(x + U * 2.4, y + U * 3.4) for x, y in flag], fill=85)
        g.polygon(flag, fill=coul)
        for k in range(6):
            t0, t1 = k / 6, (k + 1) / 6
            c = (255, 240, 220, 22) if k % 2 == 0 else (0, 0, 20, 34)
            g.polygon([(tx0 + bw * t0 + wave(t0, 0), ty + U * .05), (tx0 + bw * t1 + wave(t1, 0), ty + U * .05),
                       (tx0 + bw * t1 + wave(t1, 1), ty + bh - U * .05), (tx0 + bw * t0 + wave(t0, 1), ty + bh - U * .05)], fill=c)
        if trous:
            for k in range(3):
                hx, hy = tx0 + bw * (.2 + .3 * k) + wave(.5, .5), ty + bh * (.3 + .25 * (k % 2))
                self.ell((0, 0, 0, 0), hx - U * .1, hy - U * .1, hx + U * .1, hy + U * .1)
        return gauche, droite, lb, wave

    def gonfanon(self, ax, ay, phase):
        U, g = self.U, self.g
        mx0 = ax + U * .3; top = ay - U * 7.2
        bw, bh = U * 2.9, U * 3.3; tx0 = mx0 - U * .25; ty = top + U * .35
        gauche, droite, lb, wave = self.tissu(tx0, ty, bw, bh, phase, BLEU)
        for line in (gauche[::-1], droite, lb): g.line(line, fill=OR, width=int(U * .12))
        cx, cy = tx0 + bw * .5 + wave(.5, .4), ty + bh * .38; r = U * .72
        self.ell(OR, cx - r, cy - r, cx + r, cy + r); self.ell(BLEU, cx - r * .45, cy - r * 1.08, cx + r * 1.3, cy + r * .72)
        rang = {"milice": 1, "soldats": 2, "chevaliers": 3}[self.typ]
        for k in range(rang):
            yy = ty + bh * .7 + k * U * .36; xx = tx0 + bw * .5 + wave(.5, .75)
            g.line([(xx - U * .6, yy - U * .16), (xx, yy + U * .2), (xx + U * .6, yy - U * .16)], fill=OR, width=int(U * .15), joint="curve")
        g.line([(tx0 - U * .15, ty), (tx0 + bw + U * .15, ty)], fill=(70, 50, 36), width=int(U * .18))
        self.mat(mx0, ay + U * .1, top - U * .1)
        g.polygon([(mx0, top - U * .95), (mx0 - U * .2, top - U * .25), (mx0 + U * .2, top - U * .25)], fill=OR)
        self.ell(OR, mx0 - U * .2, top - U * .3, mx0 + U * .2, top + U * .1)

    def etendard_mort(self, ax, ay, phase):
        """Porte-étendard squelette : bannière noire-violette en lambeaux, crâne pâle, cornes."""
        U, g = self.U, self.g
        self.ombre(ax, ay); self.squelette(ax, ay, 1, 0)
        mx0 = ax + U * .3; top = ay - U * 7.2
        bw, bh = U * 2.8, U * 3.4; tx0 = mx0 - U * .25; ty = top + U * .35
        gauche, droite, lb, wave = self.tissu(tx0, ty, bw, bh, phase * .7, (36, 22, 44), bas="dechire")
        for line in (gauche[::-1], droite): g.line(line, fill=(110, 40, 70), width=int(U * .1))
        cx, cy = tx0 + bw * .5 + wave(.5, .4), ty + bh * .4
        self.ell(OS, cx - U * .6, cy - U * .55, cx + U * .6, cy + U * .45)
        g.rectangle([cx - U * .32, cy + U * .3, cx + U * .32, cy + U * .7], fill=OS)
        for sx in (-.25, .25): self.ell((150, 40, 70), cx + sx * U - U * .16, cy - U * .12, cx + sx * U + U * .16, cy + U * .18)
        g.line([(tx0 - U * .15, ty), (tx0 + bw + U * .15, ty)], fill=(50, 40, 40), width=int(U * .16))
        self.mat(mx0, ay + U * .1, top - U * .1, (70, 60, 56))
        for s in (-1, 1):   # cornes au sommet
            g.line([(mx0, top - U * .2), (mx0 + s * U * .45, top - U * .6), (mx0 + s * U * .55, top - U * 1.1)], fill=OS, width=int(U * .14), joint="curve")

    def chouette(self, x, y, phase, sens):
        """Chouette vue de dessus, ailes battantes ; sens = -1 (gauche) ou 1 (droite)."""
        U, g = self.U, self.g
        plume, ventre = (150, 118, 84), (214, 196, 162)
        bat = math.sin(phase * 2.2)                  # battement
        env = U * (1.15 + .35 * bat)
        self.gs.ellipse([x - env + U * 1.8, y - U * .3 + U * 3.2, x + env + U * 1.8, y + U * .5 + U * 3.2], fill=110)
        for s_ in (-1, 1):                           # ailes
            tip = (x + s_ * env, y - U * (.1 + .35 * bat))
            g.polygon([(x + s_ * U * .25, y - U * .35), tip, (x + s_ * env * .8, y + U * .35), (x + s_ * U * .3, y + U * .35)], fill=fonce(plume, .1))
            g.polygon([(x + s_ * U * .25, y - U * .3), (tip[0] - s_ * U * .15, tip[1] + U * .05), (x + s_ * env * .55, y + U * .05)], fill=clair(plume, .12))
            for k in range(3):                       # rémiges
                fx = x + s_ * env * (.55 + k * .14)
                g.line([(fx, y), (fx + s_ * U * .1, y + U * .35)], fill=fonce(plume, .3), width=int(U * .06))
        self.ell(fonce(plume, .25), x - U * .38, y - U * .5, x + U * .38, y + U * .55)
        self.ell(plume, x - U * .36, y - U * .55, x + U * .34, y + U * .45)
        self.ell(ventre, x - U * .22, y - U * .1, x + U * .2, y + U * .4)
        hx, hy = x, y - U * .55                      # tête ronde, aigrettes, gros yeux
        self.ell(plume, hx - U * .34, hy - U * .32, hx + U * .34, hy + U * .3)
        for s_ in (-1, 1):
            g.polygon([(hx + s_ * U * .18, hy - U * .25), (hx + s_ * U * .34, hy - U * .55), (hx + s_ * U * .3, hy - U * .15)], fill=fonce(plume, .2))
            self.ell(ventre, hx + s_ * U * .15 - U * .14, hy - U * .14, hx + s_ * U * .15 + U * .14, hy + U * .14)
            self.ell((250, 190, 60), hx + s_ * U * .15 - U * .08, hy - U * .08, hx + s_ * U * .15 + U * .08, hy + U * .08)
            self.ell((20, 14, 20), hx + s_ * U * .15 - U * .04, hy - U * .04, hx + s_ * U * .15 + U * .04, hy + U * .04)
        g.polygon([(hx - U * .05, hy + U * .05), (hx + U * .05, hy + U * .05), (hx, hy + U * .2)], fill=(90, 70, 40))

    def garou(self, ax, ay, phase):
        """Meute : l'étendard flotte dans les airs, tenu par deux chouettes (pas de porteur au sol)."""
        U, g = self.U, self.g
        flot = math.sin(phase * 1.3) * U * .3        # léger flottement vertical
        bw, bh = U * 2.6, U * 2.9
        cx = ax + U * .4
        ty = ay - U * 5.2 + flot
        tx0 = cx - bw / 2
        # ombre portée au sol (petite, car il est en l'air)
        self.gs.ellipse([cx - U * 1.6 + U * 1.5, ay - U * .3, cx + U * 1.6 + U * 1.5, ay + U * .5], fill=70)
        # liens entre les chouettes et la traverse
        ox = bw / 2 + U * 1.0
        oy = ty - U * 1.1 + math.sin(phase * 2.2) * U * .12
        pts_ch = [(cx - ox, oy), (cx + ox, oy + U * .1)]
        for (px, py), ex in zip(pts_ch, (tx0 - U * .1, tx0 + bw + U * .1)):
            g.line([(px, py + U * .3), (ex, ty)], fill=(70, 54, 40), width=int(U * .08))
        # tissu : peau tannée, bord déchiré, griffes peintes
        gauche, droite, lb, wave = self.tissu(tx0, ty, bw, bh, phase * 1.1, (120, 86, 58), bas="dechire")
        mx, my = tx0 + bw * .5 + wave(.5, .4), ty + bh * .42
        for k in (-1, 0, 1):
            g.line([(mx + k * U * .45 - U * .25, my - U * .75), (mx + k * U * .45 + U * .2, my + U * .75)], fill=(160, 36, 40), width=int(U * .2))
        self.ell(OS, mx - U * .3, my - U * 1.25, mx + U * .3, my - U * .85)
        g.line([(tx0 - U * .25, ty), (tx0 + bw + U * .25, ty)], fill=OS, width=int(U * .16))   # traverse en os
        for ex in (tx0 - U * .25, tx0 + bw + U * .25):
            self.ell(OS, ex - U * .14, ty - U * .14, ex + U * .14, ty + U * .14)
        for (px, py), sens in zip(pts_ch, (-1, 1)):
            self.chouette(px, py, phase + (0 if sens < 0 else .9), sens)

    def haut(self):
        return self.u * (7.6 if self.typ == "betes" else 8.3)

    def chiffon(self, ax, ay, phase):
        """Brigands : chiffon rouge cloué sur un bâton tordu, dagues croisées."""
        U, g = self.U, self.g
        self.ombre(ax, ay); self.brigand(ax, ay, 0, 0)
        mx0 = ax + U * .3; top = ay - U * 6.6
        bw, bh = U * 2.6, U * 2.6; tx0 = mx0; ty = top + U * .4
        gauche, droite, lb, wave = self.tissu(tx0, ty, bw, bh, phase * 1.3, (150, 36, 34), bas="dechire")
        cx, cy = tx0 + bw * .5 + wave(.5, .4), ty + bh * .45
        for s in (-1, 1):
            g.line([(cx - s * U * .7, cy + U * .7), (cx + s * U * .7, cy - U * .7)], fill=(230, 220, 200), width=int(U * .16))
            g.line([(cx - s * U * .45 - U * .2, cy + U * .45 - s * U * .2 * 0 - U * .05), (cx - s * U * .45 + U * .2, cy + U * .45 + U * .05)], fill=(230, 220, 200), width=int(U * .14))
        self.mat(mx0, ay + U * .1, top, (96, 74, 50), courbe=.25)
        g.line([(mx0, ty), (mx0 + U * .6, top - U * .3)], fill=(96, 74, 50), width=int(U * .16))

    def oeil(self, ax, ay, phase):
        """Engeance : un bâton noueux portant un œil flottant entouré de volutes."""
        U, g = self.U, self.g
        self.ombre(ax, ay); self.ombre_brume(ax, ay, 0, 0)
        mx0 = ax + U * .3; top = ay - U * 6.0
        self.mat(mx0, ay + U * .1, top, (40, 30, 48), courbe=.3)
        for s in (-1, 1):
            g.line([(mx0, top + U * .3), (mx0 + s * U * .9, top - U * .6), (mx0 + s * U * .5, top - U * 1.4)], fill=(40, 30, 48), width=int(U * .16), joint="curve")
        cy = top - U * 1.6 + math.sin(phase) * U * .2
        for k in range(8):
            a = k * .8 + phase * .5; r = U * (1.3 + .3 * math.sin(k))
            self.ell((150, 60, 190, 60), mx0 + math.cos(a) * r - U * .5, cy + math.sin(a) * r * .6 - U * .4, mx0 + math.cos(a) * r + U * .5, cy + math.sin(a) * r * .6 + U * .4)
        self.ell((255, 110, 200, 90), mx0 - U * 1.3, cy - U * 1.0, mx0 + U * 1.3, cy + U * 1.0)
        g.polygon([(mx0 - U * 1.1, cy)] + [(mx0 + U * 1.1 * math.cos(a), cy - U * .65 * math.sin(a)) for a in np.linspace(math.pi, 0, 16)]
                  + [(mx0 + U * 1.1 * math.cos(a), cy + U * .65 * math.sin(a)) for a in np.linspace(0, math.pi, 16)], fill=(236, 220, 230))
        self.ell((170, 30, 80), mx0 - U * .48, cy - U * .48, mx0 + U * .48, cy + U * .48)
        self.ell((20, 8, 20), mx0 - U * .14, cy - U * .38, mx0 + U * .14, cy + U * .38)
        self.ell((255, 255, 255), mx0 - U * .3, cy - U * .32, mx0 - U * .14, cy - U * .16)


# ---------------- jauge de vie ----------------
def jauge(d, x, y, w, pv, fantome, camp, n_seg=0, clignote=False):
    """x, y = centre haut. pv et fantome entre 0 et 1 (fantôme = dégâts récents, blanc, qui rattrape)."""
    h = max(7, int(w * .13))
    col = (120, 222, 120) if camp == "allie" else (232, 72, 66)
    if camp == "allie" and pv < .3: col = (240, 190, 70)
    x0, x1 = x - w / 2, x + w / 2
    d.rounded_rectangle([x0 - 3, y - 3, x1 + 3, y + h + 3], (h + 6) // 2, fill=(16, 12, 22, 225),
                        outline=(255, 90, 80) if clignote else ((222, 184, 92) if camp == "allie" else (120, 40, 60)), width=2)
    if fantome > pv:
        d.rounded_rectangle([x0, y, x0 + w * fantome, y + h], h // 2, fill=(255, 236, 200))
    if pv > 0:
        d.rounded_rectangle([x0, y, x0 + max(h, w * pv), y + h], h // 2, fill=col)
        d.rounded_rectangle([x0 + 2, y + 1, x0 + max(h, w * pv) - 2, y + h * .42], h // 4, fill=tuple(min(255, c + 60) for c in col))
    for k in range(1, n_seg):
        xx = x0 + w * k / n_seg
        d.line([(xx, y), (xx, y + h)], fill=(16, 12, 22, 160), width=1)
