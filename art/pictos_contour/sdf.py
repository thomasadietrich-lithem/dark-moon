"""Petit moteur de rendu 3D (sphere tracing, numpy) pour les pictos de Dark Moon.
Chaque scène = liste de (fonction de distance, id de matière). Rendu orthographique, fond transparent."""
import numpy as np

F = np.float32


def v(*a):
    return np.array(a, dtype=F)


def norm(a):
    return a / np.linalg.norm(a)


def length(p):
    return np.sqrt(np.sum(p * p, axis=-1))


def rot_y(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=F)


def rot_x(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=F)


def rot_z(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], dtype=F)


# --- primitives (p : (N,3)) -------------------------------------------------
def box(p, b, r=0.0):
    q = np.abs(p) - (np.asarray(b, F) - r)
    return length(np.maximum(q, 0)) + np.minimum(np.max(q, axis=-1), 0) - r


def sphere(p, r):
    return length(p) - r


def capsule(p, a, b, r):
    a = np.asarray(a, F); b = np.asarray(b, F)
    pa = p - a; ba = b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return length(pa - h[:, None] * ba) - r


def cone_capsule(p, a, b, ra, rb):
    """Capsule à rayon variable (approximation suffisante pour de petits écarts)."""
    a = np.asarray(a, F); b = np.asarray(b, F)
    pa = p - a; ba = b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return length(pa - h[:, None] * ba) - (ra + (rb - ra) * h)


def cyl_x(p, r, h, round_=0.0):
    """Cylindre d'axe x, rayon r, demi-longueur h."""
    d = np.stack([length(p[:, 1:]) - r + round_, np.abs(p[:, 0]) - h + round_], -1)
    return np.minimum(np.max(d, -1), 0) + length(np.maximum(d, 0)) - round_


def cyl_y(p, r, h, round_=0.0):
    d = np.stack([length(p[:, [0, 2]]) - r + round_, np.abs(p[:, 1]) - h + round_], -1)
    return np.minimum(np.max(d, -1), 0) + length(np.maximum(d, 0)) - round_


def ellipsoid(p, r):
    r = np.asarray(r, F)
    k0 = length(p / r)
    k1 = length(p / (r * r))
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)


def torus_y(p, R, r):
    q = np.stack([length(p[:, [0, 2]]) - R, p[:, 1]], -1)
    return length(q) - r


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def xform(p, center=(0, 0, 0), R=None):
    q = p - np.asarray(center, F)
    if R is not None:
        q = q @ R  # R orthonormale : rotation inverse du point = q @ R
    return q


# --- rendu ------------------------------------------------------------------
class Scene:
    def __init__(self, parts, tex=None, R=None):
        self.parts = parts  # liste de (fn, mat)
        self.tex = tex      # fn(p, n, mat) -> facteur de teinte (N,)
        self.R = R          # rotation globale de l'objet

    def dist(self, p):
        if self.R is not None:
            p = p @ self.R
        d = None
        for fn, _ in self.parts:
            x = fn(p)
            d = x if d is None else np.minimum(d, x)
        return d

    def mat(self, p):
        if self.R is not None:
            p = p @ self.R
        ds = np.stack([fn(p) for fn, _ in self.parts], -1)
        ids = np.argmin(ds, -1)
        mats = np.array([m for _, m in self.parts])
        return mats[ids]


def render(scene, size=512, az=np.radians(35), el=np.radians(28), extent=1.45,
           center=(0, 0, 0)):
    fwd = -norm(v(np.cos(el) * np.sin(az), np.sin(el), np.cos(el) * np.cos(az)))
    right = norm(np.cross(fwd, v(0, 1, 0)))
    up = np.cross(right, fwd)
    xs = (np.arange(size, dtype=F) + 0.5) / size * 2 - 1
    X, Y = np.meshgrid(xs * extent, -xs * extent)
    ro = (X.reshape(-1, 1) * right + Y.reshape(-1, 1) * up - fwd * 4.0 + np.asarray(center, F)).astype(F)
    N = ro.shape[0]
    t = np.zeros(N, F)
    hit = np.zeros(N, bool)
    active = np.arange(N)
    for _ in range(160):
        p = ro[active] + fwd * t[active, None]
        d = scene.dist(p)
        h = d < 0.0008
        hit[active[h]] = True
        t[active] += np.maximum(d, 0.0) * 0.9
        keep = (~h) & (t[active] < 8.0)
        active = active[keep]
        if active.size == 0:
            break
    idx = np.nonzero(hit)[0]
    p = ro[idx] + fwd * t[idx, None]
    e = F(0.0015)
    n = np.stack([
        scene.dist(p + v(e, 0, 0)) - scene.dist(p - v(e, 0, 0)),
        scene.dist(p + v(0, e, 0)) - scene.dist(p - v(0, e, 0)),
        scene.dist(p + v(0, 0, e)) - scene.dist(p - v(0, 0, e)),
    ], -1)
    n = n / np.maximum(length(n)[:, None], 1e-8)
    # occlusion ambiante
    ao = np.ones(len(idx), F)
    occ = np.zeros(len(idx), F)
    for i in range(1, 6):
        hh = 0.02 + 0.06 * i
        occ += (hh - scene.dist(p + n * hh)) * (0.75 ** i)
    ao = np.clip(1 - 2.2 * occ, 0, 1)
    # ombre douce vers la lumière principale
    L = norm(v(-0.55, 0.85, 0.45))
    sh = np.ones(len(idx), F)
    ts = np.full(len(idx), 0.02, F)
    for _ in range(48):
        q = p + n * 0.003 + L * ts[:, None]
        d = scene.dist(q)
        sh = np.minimum(sh, np.clip(10 * d / ts, 0, 1))
        ts += np.clip(d, 0.01, 0.15)
    sh = np.clip(sh, 0, 1)
    mats = scene.mat(p)
    tint = scene.tex(*((p @ scene.R, n @ scene.R) if scene.R is not None else (p, n)), mats) if scene.tex else np.ones(len(idx), F)
    return dict(size=size, idx=idx, p=p, n=n, ao=ao, sh=sh, mat=mats, tint=tint,
                view=-fwd, L=L, right=right, up=up)


def _hash(ix, iy, iz):
    h = (ix * 374761393 + iy * 668265263 + iz * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFF).astype(F) / 65535.0


def noise(p, freq=8.0):
    """Bruit de valeur 3D lissé, dans [0,1]."""
    q = p * freq + 100.0
    i = np.floor(q).astype(np.int64); f = (q - i).astype(F)
    u = f * f * (3 - 2 * f)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (u[:, 0] if dx else 1 - u[:, 0]) * (u[:, 1] if dy else 1 - u[:, 1]) * (u[:, 2] if dz else 1 - u[:, 2])
                out = out + w * _hash(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz)
    return out


def fbm(p, freq=6.0, octaves=3):
    s, a, tot = 0, 1.0, 0
    for k in range(octaves):
        s = s + a * noise(p, freq * 2 ** k); tot += a; a *= 0.5
    return s / tot
