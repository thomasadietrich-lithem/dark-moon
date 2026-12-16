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
    def filet(p):
        y0 = -0.5 + 0.05 * np.sin(p[:, 0] * 3.0) * np.cos(p[:, 2] * 2.5)
        s = 0.2
        qx = p[:, 0] - s * np.round(p[:, 0] / s)
        qz = p[:, 2] - s * np.round(p[:, 2] / s)
        dy = p[:, 1] - y0
        lx = np.sqrt(qx * qx + dy * dy) - 0.014
        lz = np.sqrt(qz * qz + dy * dy) - 0.014
        d = np.minimum(lx, lz) * 0.8
        bound = box(xform(p, (0, -0.5, 0), rot_y(0.0)), (0.72, 0.2, 0.62))
        return np.maximum(d, bound)
    R = rot_y(0.5)
    def corps(p):
        q = xform(p, (0.05, -0.22, 0), R)
        b = ellipsoid(q, (0.62, 0.27, 0.14))
        return b
    def queue(p):
        q = xform(p, (0.05, -0.22, 0), R)
        def fin(q, x0, x1, h0, h1, notch=0.0):
            # nageoire plate dans le plan x-y, largeur h0 en x0 -> h1 en x1
            x = q[:, 0]; y = np.abs(q[:, 1])
            k = np.clip((x - x0) / (x1 - x0), 0, 1)
            hh = h0 + (h1 - h0) * k
            d2 = np.maximum(np.maximum(x0 - x, x - x1 - notch * (y / max(h1, 1e-3))), y - hh)
            return np.maximum(d2 * 0.7, np.abs(q[:, 2]) - 0.018) - 0.01
        tail = fin(q, -0.78, -0.5, 0.2, 0.04)
        tail = np.maximum(tail, -(sphere(q - v(-0.86, 0, 0), 0.12)))  # queue fourchue
        dq = q - v(-0.05, 0.2, 0)
        dors = np.maximum(fin(dq[:, [1, 0, 2]] * v(1, 1, 1), -0.02, 0.14, 0.22, 0.06), -dq[:, 1])
        return np.minimum(tail, dors)
    def oeil(p):
        q = xform(p, (0.05, -0.22, 0), R)
        return np.minimum(sphere(q - v(0.36, 0.05, 0.1), 0.04), sphere(q - v(0.36, 0.05, -0.1), 0.04))
    def tex(p, n, m):
        t = np.ones(len(p), F)
        c = m == 1
        q = xform(p[c], (0.05, -0.22, 0), R)
        # écailles + ouïe
        sc = 0.5 + 0.5 * np.sin(q[:, 0] * 40 + np.abs(q[:, 1]) * 30) * np.sin(q[:, 1] * 40)
        t[c] = 0.9 + 0.1 * sc
        t[c] = np.where(np.abs(q[:, 0] - 0.22) < 0.012, 0.65, t[c])
        t[m == 3] = 0.25
        t[m == 0] = 0.82
        return t
    return Scene([(filet, 0), (corps, 1), (queue, 2), (oeil, 3)], tex)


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
        return t.astype(F)
    return Scene([(rondins, 0)], tex)


# 5. Briques : petit appareil en quinconce ----------------------------------------
def briques():
    bl, bh, bw = 0.28, 0.12, 0.17
    pos = []
    for layer, n in enumerate((3, 2, 1)):
        y = -0.5 + bh + layer * (2 * bh + 0.02)
        for i in range(n):
            pos.append(((i - (n - 1) / 2) * (2 * bl + 0.03), y, 0.0))
    def brick(p):
        d = None
        for x, y, z in pos:
            b = box(xform(p, (x, y, z)), (bl, bh, bw), 0.03)
            d = b if d is None else np.minimum(d, b)
        return d
    def tex(p, n, m):
        return (0.86 + 0.14 * fbm(p, 9.0, 3)).astype(F)
    return Scene([(brick, 0)], tex, R=rot_y(-0.15))


# 6. Pierre : bloc taillé ---------------------------------------------------------
def pierre():
    def bloc(p):
        q = xform(p, (0, -0.12, 0), rot_y(0.12))
        b = box(q, (0.45, 0.42, 0.45), 0.05)
        # éclats sur deux arêtes
        cut1 = (q @ norm(v(1, 1, 1))) - 0.55
        cut2 = (q @ norm(v(-1, 1, -0.4))) - 0.52
        return np.maximum(b, np.maximum(cut1, cut2))
    def caillou(p):
        q = xform(p, (0.62, -0.46, 0.45), rot_y(0.7))
        return np.maximum(box(q, (0.13, 0.08, 0.1), 0.03), (q @ norm(v(1, 1, 0))) - 0.1)
    def tex(p, n, m):
        return (0.84 + 0.16 * fbm(p, 5.0, 4)).astype(F)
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


SCENES = [
    ("nourriture", "Nourriture (champs)", ble),
    ("elevage", "Élevage", vache),
    ("peche", "Pêche", poisson),
    ("bois", "Bois", bois),
    ("briques", "Briques", briques),
    ("pierre", "Pierre", pierre),
    ("fer", "Fer", wagonnet),
]
