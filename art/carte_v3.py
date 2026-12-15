"""Carte v3 de Dark Moon, en paysage (retours de Thomas du 2026-12-15 sur la v2).

    python3 art/carte_v3.py [graine]   → art/carte_v3.png (1280 × 720)

- île presque rectangulaire qui occupe la surface, brume sur les bords ;
- environ 45 régions ; chaque région a UN biome, et deux régions voisines évitent d'avoir le même ;
- chaque biome a le même rendu partout (montagnes basses, toutes du même dessin) ;
- les rivières suivent les frontières entre régions, avec des ponts ;
- pas de bâtiments, pas de lune pour l'instant.
"""
import heapq
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 3
W, H = 1280, 720
N_REGIONS = 45
rnd = random.Random(SEED)


def fbm(octaves, base, persistence, off):
    g = np.random.default_rng(SEED * 97 + off)
    out = np.zeros((H, W))
    amp = tot = 0.0
    amp = 1.0
    for o in range(octaves):
        n = base * 2 ** o
        gh, gw = max(2, int(n * H / W) + 2), n + 2
        up = ndimage.zoom(g.random((gh, gw)), (H / (gh - 1.5), W / (gw - 1.5)), order=3)[:H, :W]
        out += amp * up
        tot += amp
        amp *= persistence
    return out / tot


yy, xx = np.mgrid[0:H, 0:W]
nx, ny = (xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2)

# ---- île presque rectangulaire (super-ellipse) aux côtes irrégulières
shape = fbm(5, 4, 0.55, 1) - 0.5
sq = (np.abs(nx) / 0.93) ** 5 + (np.abs(ny) / 0.86) ** 5
land = (sq + shape * 1.1) < 1
land = ndimage.binary_opening(land, iterations=3)
lab, n = ndimage.label(land)
land = lab == (1 + int(np.argmax(ndimage.sum(land, lab, range(1, n + 1)))))
land = ndimage.binary_fill_holes(land)
coast_d = ndimage.distance_transform_edt(land)

# ---- régions : graines bien réparties (tirage avec distance minimale), frontières un peu ondulées
pts = np.argwhere(coast_d > 14)
area = len(np.argwhere(land))
rmin = math.sqrt(area / N_REGIONS) * 0.82
seeds = []
for _ in range(40000):
    y, x = pts[rnd.randrange(len(pts))]
    if all((y - a) ** 2 + (x - b) ** 2 > rmin ** 2 for a, b in seeds):
        seeds.append((y, x))
seeds = np.array(seeds)
NR = len(seeds)
wy = yy + (fbm(3, 8, 0.5, 2) - 0.5) * 70
wx = xx + (fbm(3, 8, 0.5, 3) - 0.5) * 70
region = np.argmin((wy[..., None] - seeds[:, 0]) ** 2 + (wx[..., None] - seeds[:, 1]) ** 2, axis=2)
region[~land] = -1

# voisinage entre régions
nb = [set() for _ in range(NR)]
for a, b in ((region[:, 1:], region[:, :-1]), (region[1:, :], region[:-1, :])):
    m = (a != b) & (a >= 0) & (b >= 0)
    for i, j in set(zip(a[m].tolist(), b[m].tolist())):
        nb[i].add(j)
        nb[j].add(i)

# ---- biomes : proportions visées, deux voisines jamais pareilles si possible, sinon le moins de doublons
BIOMES = ["pre", "bois", "montagne", "marais", "landes"]
SHARE = {"pre": 0.26, "bois": 0.26, "montagne": 0.16, "marais": 0.16, "landes": 0.16}
target = {k: SHARE[k] * NR for k in BIOMES}
rb = [None] * NR
order = list(range(NR))
rnd.shuffle(order)
order.sort(key=lambda i: -len(nb[i]))
count = {k: 0 for k in BIOMES}
for i in order:
    def cost(k):
        same = sum(1 for j in nb[i] if rb[j] == k)
        return same * 100 + (count[k] - target[k]) * 3 + rnd.random()
    k = min(BIOMES, key=cost)
    rb[i] = k
    count[k] += 1
same_pairs = sum(1 for i in range(NR) for j in nb[i] if j > i and rb[i] == rb[j])

# ---- poids des biomes : chaque région pleine, transition naturelle sur une bande étroite
edge_noise = fbm(4, 30, 0.55, 4) - 0.5
weights = {}
for k in BIOMES:
    m = np.isin(region, [i for i in range(NR) if rb[i] == k]).astype(float)
    m = ndimage.gaussian_filter(m, 7)
    weights[k] = np.clip((m - 0.5) * 2.2 + 0.5 + edge_noise * 1.2, 0, 1) + 1e-4
tot = sum(weights.values())
for k in BIOMES:
    weights[k] = ndimage.gaussian_filter(weights[k] / tot, 1.5) * land

def col(c):
    return np.array(c, dtype=float)

PAL = {
    "pre": (col((118, 150, 66)), col((150, 168, 84))),
    "bois": (col((44, 82, 44)), col((60, 100, 54))),
    "montagne": (col((122, 114, 100)), col((146, 138, 124))),
    "marais": (col((86, 100, 64)), col((108, 112, 72))),
    "landes": (col((104, 72, 92)), col((130, 94, 104))),
}
tex = fbm(3, 64, 0.6, 5) - 0.5
blot = np.clip(0.5 + (fbm(3, 20, 0.6, 6) - 0.5) * 2.6, 0, 1)[..., None]
img = np.zeros((H, W, 3))
for k in BIOMES:
    a, b = PAL[k]
    img += weights[k][..., None] * (a * (1 - blot) + b * blot)

# flaques du marais
pud = (weights["marais"] > 0.6) & (fbm(3, 48, 0.5, 7) > 0.58)
img[pud] = img[pud] * 0.25 + col((66, 100, 112)) * 0.75
# relief très léger, le même partout
hs = ndimage.gaussian_filter(fbm(4, 6, 0.5, 8), 2)
gy, gx = np.gradient(hs)
img *= np.clip(1 + (-gx - gy) * 140, 0.85, 1.15)[..., None]
img *= (1 + tex * 0.2)[..., None]

# ---- rivières le long des frontières : chemin sur les seules cases de frontière, de l'intérieur vers la côte
S = 3
border = np.zeros((H, W), bool)
border[:, 1:] |= region[:, 1:] != region[:, :-1]
border[1:, :] |= region[1:, :] != region[:-1, :]
border &= land
bs = ndimage.binary_dilation(border, iterations=1)[::S, ::S]
ls = land[::S, ::S]
hh, ww = bs.shape
cds = coast_d[::S, ::S]
wig = np.random.default_rng(SEED).random((hh, ww))


def river(src, ok_end):
    dist, prev, pq = {src: 0.0}, {}, [(0.0, src)]
    while pq:
        d, (y, x) = heapq.heappop(pq)
        if d > dist[(y, x)]:
            continue
        if not ls[y, x]:
            if ok_end(y * S, x * S):
                path = [(y, x)]
                while path[-1] in prev:
                    path.append(prev[path[-1]])
                return path[::-1]
            continue
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            v, u = y + dy, x + dx
            if 0 <= v < hh and 0 <= u < ww and (bs[v, u] or not ls[v, u]):
                nd = d + math.hypot(dy, dx) * (1 + 0.02 * max(0.0, 120 - cds[v, u]) + 0.8 * wig[v, u])
                if nd < dist.get((v, u), 1e18):
                    dist[(v, u)] = nd
                    prev[(v, u)] = (y, x)
                    heapq.heappush(pq, (nd, (v, u)))
    return []


# sources : coins de régions (là où 3 régions se touchent) loin de la côte
cand = []
for y in range(2, hh - 2):
    for x in range(2, ww - 2):
        if bs[y, x] and cds[y, x] > 110:
            ids = set(region[y * S - 3:y * S + 4, x * S - 3:x * S + 4].ravel().tolist()) - {-1}
            if len(ids) >= 3:
                cand.append((y, x))
rnd.shuffle(cand)
east = max(cand, key=lambda p: p[1] - abs(p[0] - hh / 2) * 0.8)
north = min((c for c in cand if abs(c[1] * S - W * 0.45) < 200), key=lambda p: p[0])
paths = [river(east, lambda y, x: x < W * 0.12), river(north, lambda y, x: y > H * 0.85)]
paths = [p for p in paths if len(p) > 20]

rmask = Image.new("L", (W, H), 0)
bmask = Image.new("L", (W, H), 0)
rd, bd = ImageDraw.Draw(rmask), ImageDraw.Draw(bmask)
lines = []
for p in paths:
    pp = [(x * S + 1, y * S + 1) for y, x in p]
    for _ in range(3):
        pp = [pp[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(pp, pp[1:], pp[2:])] + [pp[-1]]
    lines.append(pp)
    for i in range(len(pp) - 1):
        w = 5 + 9 * i / len(pp)
        rd.line([pp[i], pp[i + 1]], fill=255, width=int(w))
        rd.ellipse([pp[i][0] - w / 2, pp[i][1] - w / 2, pp[i][0] + w / 2, pp[i][1] + w / 2], fill=255)
        bd.line([pp[i], pp[i + 1]], fill=255, width=int(w + 6))
rm = ndimage.gaussian_filter(np.asarray(rmask) / 255.0, 0.8)
bm = ndimage.gaussian_filter(np.asarray(bmask) / 255.0, 1.5)
img *= (1 - 0.22 * bm)[..., None]
img = img * (1 - rm[..., None]) + (col((60, 112, 130)) * (1 + tex[..., None] * 0.25)) * rm[..., None]

shore = (coast_d > 0) & (coast_d < 4)
img[shore] = img[shore] * 0.6 + col((196, 190, 150)) * 0.4
img = np.clip(img, 0, 255)
out = Image.fromarray(img.astype(np.uint8))
d = ImageDraw.Draw(out, "RGBA")

# ---- décor, toujours le même dessin pour un même biome
def sample(n, key, thr):
    got = []
    for _ in range(n):
        x, y = rnd.randrange(W), rnd.randrange(H)
        if land[y, x] and rm[y, x] < 0.05 and weights[key][y, x] > thr and rnd.random() < weights[key][y, x]:
            got.append((y, x))
    return got


items = []
for y, x in sample(40000, "bois", 0.35):
    items.append((y, x, "arbre"))
for y, x in sample(5000, "marais", 0.5):
    items.append((y, x, "arbre_marais"))
for y, x in sample(3200, "landes", 0.5):
    items.append((y, x, "mort" if rnd.random() < 0.5 else "pierre"))
mont = []
for y, x in sample(30000, "montagne", 0.6):
    if all((y - a) ** 2 + (x - b) ** 2 > 15 ** 2 for a, b in mont):
        mont.append((y, x))
items += [(y, x, "pic") for y, x in mont]
items.sort()


def tree(x, y, r, dark, mid, hi):
    d.ellipse([x - r + 2, y - r + 3, x + r + 2, y + r + 3], fill=(10, 20, 10, 90))
    d.ellipse([x - r, y - r, x + r, y + r], fill=dark)
    d.ellipse([x - r * 0.8, y - r * 0.9, x + r * 0.6, y + r * 0.5], fill=mid)
    d.ellipse([x - r * 0.55, y - r * 0.75, x - r * 0.05, y - r * 0.25], fill=hi)


for y, x, kind in items:
    if kind == "arbre":
        tree(x, y, rnd.uniform(3.4, 5.0), (28, 56, 32), (50, 92, 48), (88, 134, 68))
    elif kind == "arbre_marais":
        tree(x, y, rnd.uniform(2.6, 3.6), (44, 60, 36), (72, 92, 52), (110, 126, 72))
    elif kind == "mort":
        d.line([(x, y), (x, y - 7)], fill=(50, 36, 44), width=2)
        d.line([(x, y - 5), (x - 3, y - 8)], fill=(50, 36, 44))
        d.line([(x, y - 4), (x + 3, y - 7)], fill=(50, 36, 44))
    elif kind == "pierre":
        d.ellipse([x - 3, y - 2, x + 3, y + 2], fill=(118, 108, 116), outline=(60, 52, 60))
    elif kind == "pic":
        s = rnd.uniform(8, 11)
        d.polygon([(x - s + 2, y + 3), (x + 3, y - s * 0.95 + 3), (x + s + 2, y + 3)], fill=(30, 26, 24, 80))
        d.polygon([(x - s, y), (x, y - s * 0.95), (x + s, y)], fill=(150, 142, 130))
        d.polygon([(x, y - s * 0.95), (x + s, y), (x + 1, y)], fill=(100, 92, 84))
        d.polygon([(x - s * 0.32, y - s * 0.64), (x, y - s * 0.95), (x + s * 0.32, y - s * 0.64)], fill=(236, 236, 242))

# touches de pinceau
for _ in range(70000):
    x, y = rnd.randrange(W), rnd.randrange(H)
    if not land[y, x] or rm[y, x] > 0.05:
        continue
    if weights["pre"][y, x] > 0.5:
        if rnd.random() < 0.012:
            d.point((x, y), fill=(236, 220, 120))
        else:
            d.line([(x, y), (x + rnd.choice((-1, 1)), y - 3)], fill=(150, 180, 84, 90) if rnd.random() < 0.5 else (100, 134, 58, 90))
    elif weights["landes"][y, x] > 0.5:
        d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(156, 92, 136, 130) if rnd.random() < 0.6 else (72, 50, 62, 130))
    elif weights["marais"][y, x] > 0.5:
        d.line([(x, y), (x, y - 4)], fill=(150, 150, 90, 150))
    elif weights["montagne"][y, x] > 0.5 and rnd.random() < 0.2:
        d.ellipse([x - 2, y - 1, x + 2, y + 1], fill=(90, 84, 78, 110))

# ponts : au milieu des rivières, régulièrement espacés
def bridge(x, y, ang, half):
    ca, sa = math.cos(ang), math.sin(ang)
    px, py = -sa, ca
    def pt(u, v):
        return (x + ca * u + px * v, y + sa * u + py * v)
    d.polygon([pt(-half, -5), pt(half, -5), pt(half, 5), pt(-half, 5)], fill=(40, 30, 24, 110))
    d.polygon([pt(-half, -4), pt(half, -4), pt(half, 4), pt(-half, 4)], fill=(150, 112, 74), outline=(70, 48, 32))
    for k in range(-int(half) + 3, int(half), 4):
        d.line([pt(k, -4), pt(k, 4)], fill=(110, 80, 52))
    d.line([pt(-half, -4), pt(half, -4)], fill=(196, 170, 130), width=2)
    d.line([pt(-half, 4), pt(half, 4)], fill=(196, 170, 130), width=2)


n_bridges = 0
for pp in lines:
    step = 55
    for k in range(step // 2, len(pp) - 8, step):
        x, y = pp[k]
        if coast_d[int(y), int(x)] < 20:
            continue
        (x0, y0), (x1, y1) = pp[k - 2], pp[k + 2]
        bridge(x, y, math.atan2(y1 - y0, x1 - x0) + math.pi / 2, 9 + 6 * k / len(pp))
        n_bridges += 1

# ---- frontières des régions : trait clair et fin (sauf sous les rivières)
arr = np.asarray(out).astype(float)
e = ndimage.gaussian_filter(border.astype(float), 0.7) * (1 - rm)
arr = arr * (1 - 0.4 * e[..., None]) + col((242, 238, 214)) * 0.4 * e[..., None]

# ---- brume sur les bords
fog_n = fbm(5, 5, 0.55, 9)
dist_out = ndimage.distance_transform_edt(~land)
fog = np.clip(dist_out / 30 + (fog_n - 0.5) * 1.3, 0, 1) * (~land)
fog = np.maximum(fog, np.clip(1 - coast_d / 16, 0, 1) * 0.35 * (fog_n > 0.5))
fog = ndimage.gaussian_filter(fog, 3)
arr[~land] = col((60, 82, 104))
fogc = col((224, 230, 238)) * (0.93 + (fog_n[..., None] - 0.5) * 0.3)
arr = arr * (1 - fog[..., None]) + fogc * fog[..., None]
Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save("art/carte_v3.png")
print("art/carte_v3.png régions", NR, "rivières", len(lines), "ponts", n_bridges, "voisines identiques", same_pairs, dict(count))
