"""Les 7 objets des ressources de Dark Moon, modélisés en formes simples."""
import numpy as np
from sdf import *

rng = np.random.default_rng(7)  # graine fixe : rendus reproductibles


# 1. Nourriture : gerbe de blé liée --------------------------------------------
def ble():
    parts = []
    tie = v(0, -0.05, 0)
    n = 30
    segs, ears = [], []
    for i in range(n):
        a = i * 2.399963  # angle d'or
        rr = np.sqrt((i + 0.5) / n)
        ox, oz = np.cos(a) * rr, np.sin(a) * rr
        bot = v(ox * 0.32, -0.85, oz * 0.32)
        top = v(ox * 0.55, 0.55 + 0.12 * (1 - rr), oz * 0.55)
        mid = tie + v(ox * 0.07, 0, oz * 0.07)
        segs.append((bot, mid, top))
        d = norm(top - mid)
        ears.append((top - d * 0.02, top + d * 0.34))
    segs = segs
    def stalks(p):
        d = None
        for b, m, t in segs:
            x = np.minimum(capsule(p, b, m, 0.022), capsule(p, m, t, 0.018))
            d = x if d is None else np.minimum(d, x)
        return d
    def heads(p):
        d = None
        for a, b in ears:
            x = cone_capsule(p, a, b, 0.06, 0.035) + 0.006 * np.sin(length(p - a) * 55)
            d = x if d is None else np.minimum(d, x)
        return d
    def band(p):
        q = p - tie
        return torus_y(q, 0.105, 0.035)
    def tex(p, n, m):
        t = np.ones(len(p), F)
        # grains : petites rayures sur les épis
        e = m == 1
        t[e] = 0.86 + 0.14 * (0.5 + 0.5 * np.sin(p[e, 1] * 90))
        t[m == 2] = 0.8
        return t
    return Scene([(stalks, 0), (heads, 1), (band, 2)], tex)


# 2. Élevage : vache trapue ----------------------------------------------------
def vache():
    def corps(p):
        return box(xform(p, (-0.1, 0.0, 0)), (0.5, 0.26, 0.27), 0.17)
    def tete(p):
        h = box(xform(p, (0.52, 0.2, 0), rot_z(-0.45)), (0.2, 0.19, 0.17), 0.12)
        museau = box(xform(p, (0.7, 0.04, 0)), (0.12, 0.11, 0.16), 0.09)
        return smin(h, museau, 0.06)
    def nez(p):
        return np.minimum(sphere(xform(p, (0.8, 0.06, 0.07)), 0.03), sphere(xform(p, (0.8, 0.06, -0.07)), 0.03))
    def cornes(p):
        d = None
        for sz in (1, -1):
            c1 = cone_capsule(p, v(0.5, 0.38, 0.12 * sz), v(0.48, 0.48, 0.3 * sz), 0.045, 0.035)
            c2 = cone_capsule(p, v(0.48, 0.48, 0.3 * sz), v(0.5, 0.64, 0.33 * sz), 0.035, 0.015)
            o = ellipsoid(xform(p, (0.48, 0.3, 0.25 * sz)), (0.05, 0.06, 0.12))
            x = np.minimum(np.minimum(c1, c2), o)
            d = x if d is None else np.minimum(d, x)
        return d
    def pattes(p):
        d = None
        for x in (-0.42, 0.24):
            for z in (-0.16, 0.16):
                c = cone_capsule(p, v(x, -0.15, z), v(x, -0.5, z), 0.1, 0.08)
                d = c if d is None else np.minimum(d, c)
        return d
    def queue(p):
        return np.minimum(capsule(p, v(-0.62, 0.15, 0), v(-0.72, -0.22, 0.02), 0.022),
                          sphere(xform(p, (-0.72, -0.26, 0.02)), 0.05))
    def tex(p, n, m):
        t = np.ones(len(p), F)
        c = m == 0
        t[c] = np.where(fbm(p[c] * v(1, 1.4, 1), 2.6, 2) > 0.58, 0.68, 1.0)
        t[m == 3] = 0.82
        t[m == 4] = 0.45
        t[(m == 1) & (p[:, 1] < -0.4)] = 0.7  # sabots
        return t
    return Scene([(corps, 0), (tete, 1), (cornes, 3), (pattes, 1), (queue, 1), (nez, 4)], tex, R=rot_y(-0.45))


# 3. Pêche : poisson posé sur un filet ------------------------------------------
def poisson():
    # comme l'ancien picto : gros poisson à rayures, queue en V, au-dessus d'un grand filet
    def filet(p):
        y0 = -0.5 + 0.04 * np.sin(p[:, 0] * 2.5 + 0.5) * np.cos(p[:, 2] * 2.0)
        sx = 0.2
        qx = p[:, 0] - sx * np.round(p[:, 0] / sx)
        qz = p[:, 2] - sx * np.round(p[:, 2] / sx)
        dy = p[:, 1] - y0
        lx = np.sqrt(qx * qx + dy * dy) - 0.016
        lz = np.sqrt(qz * qz + dy * dy) - 0.016
        d = np.minimum(lx, lz) * 0.8
        bound = box(xform(p, (0, -0.5, 0)), (0.72, 0.2, 0.72))
        return np.maximum(d, bound)
    C = (0.0, -0.05, 0.05)
    R = rot_y(0.55)
    def local(p):
        return xform(p, C, R)
    def corps(p):
        q = local(p)
        x = q[:, 0]
        # goutte : épais à l'avant, fin vers la queue
        k = np.clip((x + 0.55) / 1.1, 0, 1)
        sy = 0.13 + 0.17 * np.sqrt(np.clip(np.sin(k * np.pi * 0.92), 0, 1))
        r = np.stack([np.full_like(x, 0.56), sy, sy * 0.5], -1)
        d = ellipsoid(q, r)
        # rayures en creux (pour que le contour les dessine)
        for xb in (-0.05, 0.12):
            d = d + 0.014 * np.exp(-((x - xb) / 0.018) ** 2)
        d = d + 0.012 * np.exp(-((x - 0.3) / 0.015) ** 2) * (np.abs(q[:, 1]) < 0.2)  # ouïe
        return d
    def nageoires(p):
        q = local(p)
        def fin(q, x0, x1, h0, h1):
            x = q[:, 0]; y = np.abs(q[:, 1])
            k = np.clip((x - x0) / (x1 - x0), 0, 1)
            hh = h0 + (h1 - h0) * k
            d2 = np.maximum(np.maximum(x0 - x, x - x1), y - hh)
            return np.maximum(d2 * 0.7, np.abs(q[:, 2]) - 0.02) - 0.012
        # queue en éventail, échancrée en V au bout
        x = q[:, 0]; y = np.abs(q[:, 1])
        k = np.clip((-0.48 - x) / 0.4, 0, 1)
        hh = 0.06 + 0.28 * k
        xend = -0.9 + 0.2 * np.clip(1 - y / 0.3, 0, 1)
        d2 = np.maximum(np.maximum(x + 0.46, xend - x), y - hh)
        tail = np.maximum(d2 * 0.7, np.abs(q[:, 2]) - 0.022 - 0.02 * (1 - k)) - 0.01
        dq = q - v(-0.02, 0.2, 0)
        dors = np.maximum(fin(dq[:, [1, 0, 2]], -0.04, 0.16, 0.22, 0.05), -dq[:, 1])
        return np.minimum(tail, dors)
    def oeil(p):
        q = local(p)
        return np.minimum(sphere(q - v(0.38, 0.06, 0.11), 0.045), sphere(q - v(0.38, 0.06, -0.11), 0.045))
    def tex(p, n, m):
        t = np.ones(len(p), F)
        t[m == 3] = 0.25
        t[m == 0] = 0.82
        return t
    return Scene([(filet, 0), (corps, 1), (nageoires, 2), (oeil, 3)], tex)


# 4. Bois : pile de rondins ------------------------------------------------------
def bois():
    # rondins couchés le long de z : leurs bouts sciés font face au joueur
    logs = [(-0.26, -0.36, 0.0), (0.26, -0.36, -0.05), (0.0, 0.08, 0.04)]
    def rondins(p):
        d = None
        for x, y, off in logs:
            q = xform(p, (x, y, off))
            ang = np.arctan2(q[:, 1], q[:, 0])
            bark = 0.012 * (noise(np.stack([ang * 2.5, q[:, 2] * 1.2, q[:, 0] * 0], -1), 3.0) - 0.5)
            c = cyl_y(q[:, [0, 2, 1]], 0.25 + bark, 0.6, 0.035)
            d = c if d is None else np.minimum(d, c)
        return d
    def branches(p):
        # petite branche fourchue sur le flanc de la bûche du haut, deux petites feuilles
        b1 = cone_capsule(p, v(-0.14, 0.26, 0.2), v(-0.3, 0.38, 0.28), 0.05, 0.032)
        b2 = cone_capsule(p, v(-0.3, 0.38, 0.28), v(-0.33, 0.5, 0.3), 0.032, 0.016)
        b3 = cone_capsule(p, v(-0.3, 0.38, 0.28), v(-0.45, 0.42, 0.3), 0.03, 0.014)
        f1 = ellipsoid(xform(p, (-0.34, 0.55, 0.3), rot_z(0.3)), (0.035, 0.065, 0.018))
        f2 = ellipsoid(xform(p, (-0.5, 0.44, 0.3), rot_z(1.2)), (0.035, 0.065, 0.018))
        b4 = cone_capsule(p, v(0.42, -0.25, -0.1), v(0.6, -0.1, -0.14), 0.05, 0.028)
        d = smin(smin(b1, b2, 0.02), b3, 0.02)
        return np.minimum(np.minimum(d, b4), np.minimum(f1, f2))
    def tex(p, n, m):
        cap = np.abs(n[:, 2]) > 0.8
        best = None
        for x, y, off in logs:
            r = np.sqrt((p[:, 0] - x) ** 2 + (p[:, 1] - y) ** 2)
            best = r if best is None else np.minimum(best, r)
        wob = 0.015 * noise(p, 6.0)
        rings = 0.5 + 0.5 * np.cos((best + wob) * 80)
        bark = 0.72 + 0.2 * fbm(p * v(1, 1, 0.2), 9.0, 3)
        t = np.where(cap, 0.9 + 0.1 * rings, bark)
        t = np.where(cap & (best > 0.215), 0.7, t)
        t = np.where(m == 1, 0.8, t)
        return t.astype(F)
    return Scene([(rondins, 0), (branches, 1)], tex)


# 5. Briques : petit appareil en quinconce ----------------------------------------
def briques():
    # angle de mur en appareil croisé, sommet en escalier (mur en construction)
    L, W, H, g = 0.2, 0.1, 0.075, 0.022
    X0 = Z0 = 0.45
    counts = [(2, 2), (2, 1), (1, 1)]
    RETIREES = {(1, "x", 1), (2, "z", 0), (0, "z", 1)}  # retirées à la demande de Thomas
    bricks = []  # (centre, demi-tailles)
    for k, (nx, nz) in enumerate(counts):
        y = -0.55 + H + k * (2 * H + g)
        if k % 2 == 0:  # le bras x couvre l'angle
            xs = [X0 - L - i * (2 * L + g) for i in range(nx)]
            zs = [Z0 - 2 * W - g - L - i * (2 * L + g) for i in range(nz)]
        else:           # le bras z couvre l'angle
            xs = [X0 - 2 * W - g - L - i * (2 * L + g) for i in range(nx)]
            zs = [Z0 - L - i * (2 * L + g) for i in range(nz)]
        for i, x in enumerate(xs):
            if (k, "x", i) not in RETIREES:
                bricks.append(((x, y, Z0 - W), (L, H, W)))
        for i, z in enumerate(zs):
            if (k, "z", i) not in RETIREES:
                bricks.append(((X0 - W, y, z), (W, H, L)))
    def brick(p):
        d = None
        for c, h in bricks:
            b = box(xform(p, c), h, 0.022)
            d = b if d is None else np.minimum(d, b)
        return d
    def tex(p, n, m):
        return (0.86 + 0.14 * fbm(p, 9.0, 3)).astype(F)
    return Scene([(brick, 0)], tex, R=rot_y(0.12))


# 6. Pierre : bloc taillé ---------------------------------------------------------
def pierre():
    def bloc(p):
        q = xform(p, (0, -0.12, 0), rot_y(0.12))
        b = box(q, (0.45, 0.42, 0.45), 0.012)
        # éclats sur deux arêtes
        cut1 = (q @ norm(v(1, 1, 1))) - 0.55
        cut2 = (q @ norm(v(-1, 1, -0.4))) - 0.52
        cut3 = (q @ norm(v(1, -0.3, -1))) - 0.55
        cut4 = (q @ norm(v(0.2, 1, 1.2))) - 0.6
        return np.maximum(np.maximum(b, np.maximum(cut1, cut2)), np.maximum(cut3, cut4))
    def caillou(p):
        q = xform(p, (0.62, -0.46, 0.45), rot_y(0.7))
        return np.maximum(box(q, (0.13, 0.08, 0.1), 0.03), (q @ norm(v(1, 1, 0))) - 0.1)
    def tex(p, n, m):
        return (0.88 + 0.12 * fbm(p, 5.0, 4)).astype(F)
    return Scene([(bloc, 0)], tex, R=rot_y(-0.1))


# 7. Fer : wagonnet de mine plein de minerai ----------------------------------------
def wagonnet():
    def benne(p):
        q = xform(p, (0, -0.05, 0))
        # benne évasée : on rétrécit x et z vers le bas
        s = 1.0 + 0.22 * np.clip(-q[:, 1] / 0.3, -1, 1)
        q2 = q.copy(); q2[:, 0] *= s; q2[:, 2] *= s
        outer = box(q2, (0.6, 0.27, 0.38), 0.05) / 1.25
        inner = box(q2 - v(0, 0.12, 0), (0.53, 0.3, 0.31), 0.03) / 1.25
        rim = box(q - v(0, 0.27, 0), (0.62, 0.035, 0.4), 0.02)
        return np.minimum(np.maximum(outer, -inner), np.maximum(rim, -inner))
    chunks = [(rng.uniform(-0.42, 0.42), rng.uniform(0.25, 0.42) - 0.6 * abs(_x) if False else rng.uniform(0.32, 0.5), rng.uniform(-0.22, 0.22),
               rng.uniform(0.1, 0.15), rng.uniform(0, 3)) for _ in range(14)]
    def minerai(p):
        d = None
        for x, y, z, r, a in chunks:
            q = xform(p, (x, y, z), rot_y(a) @ rot_x(a * 0.7))
            oct_ = (np.abs(q).sum(-1) - r * 1.3) * 0.577
            c = np.maximum(box(q, (r, r * 0.8, r), 0.02), oct_)
            d = c if d is None else np.minimum(d, c)
        return d
    def roues(p):
        d = None
        for x in (-0.36, 0.36):
            for z in (-0.4, 0.4):
                q = xform(p, (x, -0.42, z))
                w = cyl_y(q[:, [1, 2, 0]] * v(1, 1, 1), 0.14, 0.035, 0.012)
                d = w if d is None else np.minimum(d, w)
        ax = np.minimum(capsule(p, v(-0.36, -0.42, -0.4), v(-0.36, -0.42, 0.4), 0.025),
                        capsule(p, v(0.36, -0.42, -0.4), v(0.36, -0.42, 0.4), 0.025))
        return np.minimum(d, ax)
    def rails(p):
        r1 = box(xform(p, (0, -0.57, -0.4)), (0.95, 0.018, 0.03), 0.006)
        r2 = box(xform(p, (0, -0.57, 0.4)), (0.95, 0.018, 0.03), 0.006)
        d = np.minimum(r1, r2)
        for x in (-0.75, -0.25, 0.25, 0.75):
            d = np.minimum(d, box(xform(p, (x, -0.61, 0)), (0.06, 0.022, 0.55), 0.01))
        return d
    def tex(p, n, m):
        t = np.ones(len(p), F)
        t[m == 1] = 0.45 + 0.2 * (np.abs(n[m == 1, 1]))  # minerai plus sombre
        t[m == 2] = 0.8
        t[m == 3] = 0.75
        # rivets / planches de la benne
        b = m == 0
        t[b] = np.where(np.abs(np.sin(p[b, 1] * 26)) < 0.12, 0.82, 1.0)
        return t
    return Scene([(benne, 0), (minerai, 1), (roues, 2), (rails, 3)], tex)


def population():
    figs = [(0.0, 0.0, 0.16, 1.0), (-0.28, -0.06, -0.16, 0.82), (0.28, -0.04, -0.2, 0.86)]
    def gens(p):
        d = None
        for x, y, z, s_ in figs:
            q = (p - v(x, y, z)) / s_
            robe = cone_capsule(q, v(0, -0.5, 0), v(0, 0.08, 0), 0.27, 0.14)
            robe = np.maximum(robe, -(q[:, 1] + 0.55))
            tete = sphere(q - v(0, 0.33, 0), 0.15)
            f = smin(robe, tete, 0.05) * s_
            d = f if d is None else np.minimum(d, f)
        return d
    def tex(p, n, m):
        return (0.9 + 0.1 * fbm(p, 7.0, 2)).astype(F)
    return Scene([(gens, 0)], tex)


def piece(q, r=0.26, h=0.035):
    # pièce simple : tranche lisse, bord arrondi (plus de rainures qui brouillaient la lecture)
    return cyl_y(q, r, h, 0.02)


def couronne(q):
    """Couronne fine, à peine en relief, sur la face +y d'une pièce ; le haut est vers -z local."""
    sc = 1.2
    q = q / sc
    u = q[:, 0]; w = -q[:, 2]
    p2 = np.stack([u, np.zeros_like(u), w], -1)
    d = box(p2 - v(0, 0, -0.07), (0.11, 0.05, 0.018), 0.006)
    for uc, ut in ((-0.1, -0.12), (0.0, 0.0), (0.1, 0.12)):
        d = np.minimum(d, cone_capsule(p2, v(uc, 0, -0.06), v(ut, 0, 0.05), 0.022, 0.01))
        d = np.minimum(d, sphere(p2 - v(ut, 0, 0.065), 0.018))
    return (np.maximum(d + 0.004, np.abs(q[:, 1]) - 0.006) - 0.004) * sc


def croissant(q, r):
    """Croissant de lune en relief sur la face d'une pièce (q local, face +y)."""
    a = np.maximum(length(q[:, [0, 2]]) - r, -(length(q[:, [0, 2]] - v(0.06, 0.03)) - r * 0.85))
    return np.maximum(a, np.abs(q[:, 1]) - 0.012)


def or_():
    stacks = [((-0.12, -0.08), 6), ((0.3, 0.2), 3)]
    def pieces(p):
        d = None
        for (x, z), n in stacks:
            for i in range(n):
                q = xform(p, (x + 0.015 * np.sin(i * 2.1), -0.5 + 0.035 + i * 0.072, z + 0.015 * np.cos(i * 1.7)))
                c = piece(q)
                d = c if d is None else np.minimum(d, c)
        # pièce debout, face vers le joueur, avec un croissant de lune
        R = rot_y(-0.6) @ rot_x(np.pi / 2 - 0.15)
        # debout à gauche, appuyée contre la colonne centrale
        R = rot_z(-0.12) @ rot_y(0.05) @ rot_x(np.pi / 2 - 0.05)
        q = xform(p, (-0.36, -0.25, 0.4), R)
        return np.minimum(d, piece(q, 0.27, 0.04))
    RC = rot_z(-0.12) @ rot_y(0.05) @ rot_x(np.pi / 2 - 0.05)
    def deco(p):
        q = xform(p, (-0.36, -0.25, 0.4), RC)
        return couronne(q - v(0, 0.038, 0))
    def tex(p, n, m):
        t = (0.92 + 0.08 * fbm(p, 6.0, 2)).astype(F)
        return np.where(m == 1, 0.6, t).astype(F)
    return Scene([(pieces, 0), (deco, 1)], tex)


SCENES = [
    ("nourriture", "Nourriture (champs)", ble),
    ("elevage", "Élevage", vache),
    ("peche", "Pêche", poisson),
    ("bois", "Bois", bois),
    ("briques", "Briques", briques),
    ("pierre", "Pierre", pierre),
    ("fer", "Fer", wagonnet),
    ("population", "Population", population),
    ("or", "Or", or_),
]
