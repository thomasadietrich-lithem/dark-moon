"""Carte v8 de Dark Moon, identité crépuscule (retours de Thomas du 2026-12-16 sur la v7).

    python3 art/carte_v8.py [decouverte] [relief] [graine]   → art/carte_v8_<decouverte>_<relief>.png
    et, pour la démo animée : art/export/carte_sol.webp, carte_nuages.webp (avec transparence), carte_eau.png (masque)

- arbres variés : feuillus, conifères, bouleaux, avec des teintes et des tailles différentes (pas d'effet « tampon ») ;
- nuages : cœur dense, bords translucides et effilochés ;
- calques séparés (sol, nuages, eau) pour animer l'eau, les voiles de nuages et les oiseaux dans le jeu.
"""
import heapq
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

IDENT = "crepuscule"
DECOUV = sys.argv[1] if len(sys.argv) > 1 else "brouillard"
RELIEF = sys.argv[2] if len(sys.argv) > 2 else "plateaux"
HORS = "nuages"
SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 3
W, H = 1280, 720
N_REGIONS = 45
rnd = random.Random(SEED)

# ---------------------------------------------------------------- identités (palettes)
def C(*c):
    return np.array(c, dtype=float)

IDENTITIES = {
    # Enluminure : couleurs franches de manuscrit, prés dorés, contours à l'encre, nuages blancs
    "enluminure": dict(
        pre=(C(122, 158, 58), C(176, 178, 76)), bois=(C(34, 78, 40), C(52, 100, 48)), montagne=(C(150, 134, 110), C(178, 164, 140)),
        lac_sol=(C(112, 150, 66), C(150, 168, 80)), landes=(C(108, 66, 90), C(136, 88, 104)), eau=C(54, 124, 150), eau_clair=C(118, 176, 184),
        arbre=((22, 50, 26), (42, 88, 42), (98, 146, 62)), pic=((196, 182, 158), (128, 112, 96), (246, 244, 236)), encre=(36, 28, 22),
        nuage=C(248, 248, 244), nuage_ombre=C(196, 206, 214), frontiere=C(250, 240, 200), lumiere=1.0, teinte=None),
    # Crépuscule : la lumière de la lune noire, verts froids, ombres violettes, brume pâle
    "crepuscule": dict(
        pre=(C(82, 118, 84), C(110, 136, 96)), bois=(C(26, 54, 50), C(38, 70, 60)), montagne=(C(104, 100, 116), C(130, 126, 142)),
        lac_sol=(C(78, 112, 84), C(100, 126, 92)), landes=(C(84, 52, 86), C(108, 70, 104)), eau=C(40, 82, 116), eau_clair=C(92, 140, 170),
        arbre=((16, 34, 36), (30, 62, 56), (70, 112, 92)), pic=((150, 146, 166), (86, 80, 104), (220, 224, 240)), encre=None,
        nuage=C(206, 210, 228), nuage_ombre=C(132, 130, 162), frontiere=C(210, 214, 240), lumiere=0.9, teinte=C(70, 60, 120)),
    # Cendre : un automne sombre, prés ocre, bois roux, montagnes bleu-gris
    "cendre": dict(
        pre=(C(160, 146, 82), C(188, 166, 96)), bois=(C(92, 62, 34), C(120, 80, 40)), montagne=(C(116, 120, 126), C(142, 146, 150)),
        lac_sol=(C(150, 140, 84), C(176, 158, 94)), landes=(C(70, 50, 52), C(94, 66, 64)), eau=C(48, 88, 98), eau_clair=C(104, 140, 140),
        arbre=((60, 34, 20), (130, 70, 30), (196, 128, 56)), pic=((170, 174, 180), (92, 96, 106), (236, 236, 236)), encre=(40, 28, 20),
        nuage=C(226, 220, 208), nuage_ombre=C(170, 160, 148), frontiere=C(250, 232, 190), lumiere=1.0, teinte=None),
}
P = IDENTITIES[IDENT]


def fbm(octaves, base, persistence, off):
    g = np.random.default_rng(SEED * 97 + off)
    out = np.zeros((H, W))
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        n = base * 2 ** o
        gh, gw = max(2, int(n * H / W) + 2), n + 2
        out += amp * ndimage.zoom(g.random((gh, gw)), (H / (gh - 1.5), W / (gw - 1.5)), order=3)[:H, :W]
        tot += amp
        amp *= persistence
    return out / tot


yy, xx = np.mgrid[0:H, 0:W]
nx, ny = (xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2)

# ---------------------------------------------------------------- île et régions
shape = fbm(5, 4, 0.55, 1) - 0.5
land = ((np.abs(nx) / 0.93) ** 5 + (np.abs(ny) / 0.86) ** 5 + shape * 1.1) < 1
land = ndimage.binary_opening(land, iterations=3)
lab, n = ndimage.label(land)
land = ndimage.binary_fill_holes(lab == (1 + int(np.argmax(ndimage.sum(land, lab, range(1, n + 1))))))
coast_d = ndimage.distance_transform_edt(land)

pts = np.argwhere(coast_d > 14)
rmin = math.sqrt(land.sum() / N_REGIONS) * 0.82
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
border = np.zeros((H, W), bool)
border[:, 1:] |= region[:, 1:] != region[:, :-1]
border[1:, :] |= region[1:, :] != region[:-1, :]
border &= land

# ---------------------------------------------------------------- biomes : tirage au hasard selon des parts ; voisines identiques permises
BIOMES = ["pre", "bois", "montagne", "lac", "landes"]
SHARE = {"pre": 0.34, "bois": 0.30, "montagne": 0.20, "lac": 0.10, "landes": 0.06}
bag = []
for k in BIOMES:
    bag += [k] * round(SHARE[k] * NR)
while len(bag) < NR:
    bag.append("pre")
rb_rng = random.Random(SEED + 1)
rb_rng.shuffle(bag)
rb = bag[:NR]
# un lac ne touche pas la côte (sinon ce serait une baie)
for i in range(NR):
    if rb[i] == "lac" and coast_d[seeds[i][0], seeds[i][1]] < 90:
        j = next((j for j in range(NR) if rb[j] == "pre" and coast_d[seeds[j][0], seeds[j][1]] >= 90), None)
        if j is not None:
            rb[i], rb[j] = rb[j], rb[i]
count = {k: rb.count(k) for k in BIOMES}

masks = {k: np.isin(region, [i for i in range(NR) if rb[i] == k]) for k in BIOMES}
# un lac a un sol de pré autour de l'eau
ground = {k: masks[k].copy() for k in BIOMES}
ground["pre"] = ground["pre"] | ground["lac"]
del ground["lac"]
GKEYS = ["pre", "bois", "montagne", "landes"]
edge_noise = fbm(4, 30, 0.55, 4) - 0.5
# largeur de la transition propre à chaque sol (les landes « débordent » plus large, comme une souillure)
SPREAD = {"pre": 8, "bois": 6, "montagne": 7, "landes": 14}
wgt = {}
for k in GKEYS:
    m = ndimage.gaussian_filter(ground[k].astype(float), SPREAD[k])
    wgt[k] = np.clip((m - 0.5) * 2.0 + 0.5 + edge_noise * 1.2, 0, 1) + 1e-4
tot = sum(wgt.values())
for k in GKEYS:
    wgt[k] = ndimage.gaussian_filter(wgt[k] / tot, 1.5) * land
# proximité d'un biome (pour les transitions entre paires)
near = {k: ndimage.gaussian_filter(masks[k].astype(float), 16) for k in BIOMES}

tex = fbm(3, 64, 0.6, 5) - 0.5
blot = np.clip(0.5 + (fbm(3, 20, 0.6, 6) - 0.5) * 2.6, 0, 1)[..., None]
img = np.zeros((H, W, 3))
for k in GKEYS:
    a, b = P["lac_sol"] if False else P[k]
    img += wgt[k][..., None] * (a * (1 - blot) + b * blot)

# transitions par paire, sur la couleur du sol
# pré ↔ bois : sous-bois plus sombre sur le pré ; pré ↔ montagne : éboulis gris-brun ; * ↔ landes : herbe flétrie
img = img * (1 - (0.25 * wgt["pre"] * near["bois"])[..., None]) + (0.25 * wgt["pre"] * near["bois"])[..., None] * P["bois"][1]
scree = np.clip(wgt["pre"] * near["montagne"] * 1.6, 0, 0.45) * (fbm(3, 40, 0.5, 11) > 0.5)
img = img * (1 - scree[..., None]) + scree[..., None] * P["montagne"][0]
blight = np.clip(near["landes"] * (1 - wgt["landes"]) * 1.4, 0, 0.5)
img = img * (1 - blight[..., None]) + blight[..., None] * P["landes"][0]

# plateaux rocheux : sommet plat, falaise visible au sud (lumière du nord-ouest), ombre portée ; deux étages si la case est grande
cliff_all = np.zeros((H, W), bool)
if RELIEF == "plateaux":
    pn1, pn2 = fbm(3, 26, 0.5, 40) - 0.5, fbm(3, 20, 0.5, 41) - 0.5
    stripes = (0.85 + 0.15 * np.sin(xx * 1.3 + (fbm(2, 40, 0.5, 42) - 0.5) * 12))[..., None]
    rock_top = P["montagne"][1] * 0.65 + P["pre"][0] * 0.35
    for i in range(NR):
        if rb[i] != "montagne":
            continue
        dm = ndimage.distance_transform_edt(region == i)
        for tier, (inset, amp) in enumerate(((12, 16), (40, 22))):
            top = (dm + (pn1 if tier == 0 else pn2) * amp) > inset
            top = ndimage.binary_opening(top, iterations=2)
            if top.sum() < 600:
                continue
            drop = 15 if tier == 0 else 11
            low = np.roll(top, drop, axis=0) | np.roll(np.roll(top, drop // 2, axis=0), 3, axis=1)
            cliff = low & ~top
            shadow = np.roll(np.roll(top | cliff, 7, axis=0), 6, axis=1) & ~top & ~cliff
            img[shadow] *= 0.62
            depth = np.clip(ndimage.distance_transform_edt(~top) / drop, 0, 1)[..., None]
            cc = (P["montagne"][0] * (0.8 - 0.4 * depth)) * stripes
            img = np.where(cliff[..., None], cc, img)
            t = (rock_top * (1 - blot) + P["montagne"][1] * blot) * (1.04 + 0.04 * tier)
            img = np.where(top[..., None], t * (1 + tex[..., None] * 0.25), img)
            rim = top & ~ndimage.binary_erosion(top, iterations=2) & ~np.roll(top, -3, axis=0)
            img[rim] = img[rim] * 0.6 + C(236, 226, 200) * 0.4
            cliff_all |= cliff

# ---------------------------------------------------------------- lacs
lake = np.zeros((H, W), bool)
lake_region = np.zeros((H, W), bool)
for i in range(NR):
    if rb[i] != "lac":
        continue
    m = region == i
    lake_region |= m
    dm = ndimage.distance_transform_edt(m)
    blob = dm / dm.max() + (fbm(3, 7, 0.55, 60 + i) - 0.5) * 1.3      # forme au hasard, basse fréquence
    lk = (blob > 0.42) & (dm > 8)
    lb, nb_ = ndimage.label(lk)
    if nb_:
        lk = lb == (1 + int(np.argmax(ndimage.sum(lk, lb, range(1, nb_ + 1)))))
        lk = ndimage.gaussian_filter(lk.astype(float), 7) > 0.5          # rives arrondies
        lake |= lk & (dm > 6)

# ---------------------------------------------------------------- rivières sur les frontières (fleuve est → ouest, affluent nord → sud)
S = 3
bs = ndimage.binary_dilation(border, iterations=1)[::S, ::S]
ls = land[::S, ::S]
lks = lake[::S, ::S]
lrs = lake_region[::S, ::S]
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
            if 0 <= v < hh and 0 <= u < ww and (bs[v, u] or lrs[v, u] or not ls[v, u]):
                nd = d + math.hypot(dy, dx) * ((0.4 if lks[v, u] else 1.6 if lrs[v, u] and not bs[v, u] else 1) + 0.02 * max(0.0, 120 - cds[v, u]) + 0.8 * wig[v, u])
                if nd < dist.get((v, u), 1e18):
                    dist[(v, u)] = nd
                    prev[(v, u)] = (y, x)
                    heapq.heappush(pq, (nd, (v, u)))
    return []


cand = [(y, x) for y in range(2, hh - 2) for x in range(2, ww - 2) if bs[y, x] and cds[y, x] > 110]
east = max(cand, key=lambda p: p[1] - abs(p[0] - hh / 2) * 0.8)
north = min((c for c in cand if abs(c[1] * S - W * 0.45) < 200), key=lambda p: p[0])
paths = [river(east, lambda y, x: x < W * 0.12), river(north, lambda y, x: y > H * 0.85)]


def smooth(pp, it=3):
    for _ in range(it):
        pp = [pp[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(pp, pp[1:], pp[2:])] + [pp[-1]]
    return pp


lines = [smooth([(x * S + 1, y * S + 1) for y, x in p]) for p in paths if len(p) > 20]
channels = []
nl = int(ndimage.label(lake)[1])
lake_touch = ndimage.binary_dilation(lake, iterations=40)
wm = Image.new("L", (W, H), 0)
bm_ = Image.new("L", (W, H), 0)
rd, bd = ImageDraw.Draw(wm), ImageDraw.Draw(bm_)
for pp in lines + channels:
    main = pp in lines
    for i in range(len(pp) - 1):
        w = (6 + 10 * i / len(pp)) if main else 6
        rd.line([pp[i], pp[i + 1]], fill=255, width=int(w))
        rd.ellipse([pp[i][0] - w / 2, pp[i][1] - w / 2, pp[i][0] + w / 2, pp[i][1] + w / 2], fill=255)
        bd.line([pp[i], pp[i + 1]], fill=255, width=int(w + 8))
lake_halo = ndimage.binary_dilation(lake, iterations=2)
riv = (np.asarray(wm) / 255.0) * ~lake_halo
riv = np.maximum(riv, (np.asarray(wm) / 255.0) * (lake_halo & ~lake))   # la rivière rejoint la rive, sans traverser le lac
water = np.maximum(riv, lake.astype(float))
water = ndimage.gaussian_filter(water, 0.9)
bank = np.maximum(ndimage.gaussian_filter(np.asarray(bm_) / 255.0, 2), ndimage.gaussian_filter(ndimage.binary_dilation(lake, iterations=5).astype(float), 2))
img *= (1 - 0.2 * bank)[..., None]
# eau : plus claire près du bord
wd = ndimage.distance_transform_edt(water > 0.5)
shallow = np.clip(1 - wd / 10, 0, 1)[..., None]
wcol = P["eau"] * (1 - shallow) + P["eau_clair"] * shallow
wcol *= (1 + tex[..., None] * 0.2)
img = img * (1 - water[..., None]) + wcol * water[..., None]

# relief léger, le même partout
hs = ndimage.gaussian_filter(fbm(4, 6, 0.5, 8), 2)
gy, gx = np.gradient(hs)
img *= np.clip(1 + (-gx - gy) * 140, 0.85, 1.15)[..., None]
img *= (1 + tex * 0.18)[..., None] * P["lumiere"]
shore = (coast_d > 0) & (coast_d < 4)
img[shore] = img[shore] * 0.6 + C(200, 192, 150) * 0.4
img = np.clip(img, 0, 255)
out = Image.fromarray(img.astype(np.uint8))
d = ImageDraw.Draw(out, "RGBA")

# ---------------------------------------------------------------- décor (un même dessin par biome, et transitions par paire)
def ok(y, x):
    return land[y, x] and water[y, x] < 0.05 and bank[y, x] < 0.5 and not cliff_all[y, x]


mdist = ndimage.distance_transform_edt(masks["montagne"])
items = []
for _ in range(90000):
    x, y = rnd.randrange(W), rnd.randrange(H)
    if not ok(y, x):
        continue
    r = rnd.random()
    pb = wgt["bois"][y, x]
    # bosquets dans les prés ; lisière plus dense près des bois ; arbres au pied des montagnes
    pb += wgt["pre"][y, x] * (0.025 + 0.45 * near["bois"][y, x] ** 1.5)
    pb += wgt["montagne"][y, x] * (0.15 + 0.6 * near["bois"][y, x]) * (0.12 if (RELIEF == "plateaux" and mdist[y, x] > 14) else 0.5)
    pb += wgt["landes"][y, x] * 0.0
    if r < pb * 0.42:
        items.append((y, x, "arbre"))
    elif r < pb * 0.42 + wgt["landes"][y, x] * 0.05:
        items.append((y, x, "mort" if rnd.random() < 0.6 else "pierre"))
    elif r < pb * 0.42 + wgt["landes"][y, x] * 0.05 + wgt["pre"][y, x] * near["montagne"][y, x] ** 1.2 * 0.10:
        for _ in range(rnd.choice((1, 1, 2, 3))):             # rochers, parfois en petits groupes
            items.append((y + rnd.randint(-4, 4), x + rnd.randint(-5, 5), ("rocher", rnd.uniform(2.2, 4.2))))
    elif r < pb * 0.42 + wgt["landes"][y, x] * 0.05 + wgt["pre"][y, x] * near["montagne"][y, x] ** 1.2 * 0.10 + wgt["pre"][y, x] * near["bois"][y, x] * 0.06:
        items.append((y, x, "buisson"))
    elif r < pb * 0.42 + wgt["landes"][y, x] * 0.05 + wgt["pre"][y, x] * near["montagne"][y, x] ** 1.2 * 0.10 + wgt["pre"][y, x] * near["bois"][y, x] * 0.06 + wgt["pre"][y, x] * near["landes"][y, x] * 0.08:
        items.append((y, x, "mort" if rnd.random() < 0.15 else "herbe_seche"))
# éboulis au pied des falaises des plateaux
if RELIEF == "plateaux":
    foot = ndimage.binary_dilation(cliff_all, iterations=6) & ~cliff_all & masks["montagne"]
    fp = np.argwhere(foot)
    for k in rnd.sample(range(len(fp)), min(320, len(fp))):
        y, x = fp[k]
        if ok(y, x):
            items.append((y, x, ("rocher", rnd.uniform(1.6, 3.2))))
# roseaux autour des lacs
ring = ndimage.binary_dilation(lake, iterations=6) & ~ndimage.binary_dilation(lake, iterations=1)
rp = np.argwhere(ring)
for k in rnd.sample(range(len(rp)), min(500, len(rp))):
    y, x = rp[k]
    items.append((y, x, "roseau"))
# montagnes : de grands pics au cœur de la région, plus petits vers les bords (collines)
mdist = ndimage.distance_transform_edt(masks["montagne"])
mp = []
for _ in range(60000 if RELIEF == "montagnes" else 0):
    x, y = rnd.randrange(W), rnd.randrange(H)
    if masks["montagne"][y, x] and water[y, x] < 0.05:
        size = 11 + min(mdist[y, x], 50) * 0.36
        if all((y - a) ** 2 + (x - b) ** 2 > (0.9 * max(size, s2)) ** 2 for a, b, s2 in mp):
            mp.append((y, x, size))
items += [(y, x, ("pic", s)) for y, x, s in mp]
items.sort(key=lambda t: t[0])

ink = P["encre"]
ta, tb, tc = P["arbre"]
pa, pb_, pc = P["pic"]


def jit(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c)


def tree(x, y, r, wild=1.0):
    """Trois essences, chacune avec sa teinte un peu au hasard : feuillu, conifère, bouleau."""
    k = rnd.random()
    f = rnd.uniform(0.86, 1.14)
    hue = rnd.uniform(-10, 10)
    if k < 0.55:                                     # feuillu : touffe ronde, parfois deux lobes
        a, b_, c = jit(ta, f), jit(tb, f), jit((tc[0] + hue, tc[1], tc[2] - hue), f)
        d.ellipse([x - r + 2, y - r + 3, x + r + 2, y + r + 3], fill=(8, 14, 12, 90))
        d.ellipse([x - r, y - r, x + r, y + r], fill=a)
        if rnd.random() < 0.4:
            ox = rnd.choice((-1, 1)) * r * 0.6
            d.ellipse([x + ox - r * 0.7, y - r * 0.9, x + ox + r * 0.7, y + r * 0.4], fill=a)
        d.ellipse([x - r * 0.8, y - r * 0.9, x + r * 0.6, y + r * 0.5], fill=b_)
        d.ellipse([x - r * 0.55, y - r * 0.75, x - r * 0.05, y - r * 0.25], fill=c)
    elif k < 0.88:                                   # conifère : étoile sombre à pointes, vue de dessus
        r *= 0.95
        a, b_ = jit((ta[0] - 4, ta[1] + 2, ta[2] + 6), f * 0.9), jit((tb[0] - 6, tb[1], tb[2] + 8), f * 0.92)
        n = 7
        rot = rnd.random() * 6.28
        pts_o = [(x + 2 + math.cos(rot + i * 6.283 / n) * r * (1.15 if i % 2 == 0 else 0.75), y + 3 + math.sin(rot + i * 6.283 / n) * r * (1.15 if i % 2 == 0 else 0.75)) for i in range(n * 2)]
        d.polygon(pts_o, fill=(8, 14, 12, 90))
        pts = [(x + math.cos(rot + i * 3.1416 / n) * r * (1.15 if i % 2 == 0 else 0.7), y + math.sin(rot + i * 3.1416 / n) * r * (1.15 if i % 2 == 0 else 0.7)) for i in range(n * 2)]
        d.polygon(pts, fill=a)
        pts2 = [(x - r * 0.15 + (px - x) * 0.55, y - r * 0.2 + (py - y) * 0.55) for px, py in pts]
        d.polygon(pts2, fill=b_)
        d.ellipse([x - r * 0.2, y - r * 0.3, x + r * 0.05, y - r * 0.05], fill=jit(tc, f * 0.9))
    else:                                            # bouleau : petit, clair, tronc blanc visible
        r *= 0.75
        d.ellipse([x - r + 1.5, y - r + 2.5, x + r + 1.5, y + r + 2.5], fill=(8, 14, 12, 80))
        light = jit((tc[0] + 30, tc[1] + 30, tc[2] + 10), f)
        d.ellipse([x - r, y - r, x + r, y + r], fill=jit(tb, f * 1.1))
        d.ellipse([x - r * 0.75, y - r * 0.8, x + r * 0.4, y + r * 0.3], fill=light)
        d.line([(x + r * 0.2, y + r * 0.2), (x + r * 0.5, y + r * 1.1)], fill=(220, 220, 226), width=1)


def peak(x, y, s):
    h = s * 1.05
    # ombre portée
    d.polygon([(x - s + 4, y + 4), (x + 5, y - h + 6), (x + s + 6, y + 4)], fill=(20, 16, 20, 70))
    # face éclairée (gauche) et face à l'ombre (droite), arête légèrement décalée
    ax = x + s * 0.08
    d.polygon([(x - s, y), (ax, y - h), (ax + s * 0.12, y)], fill=pa)
    d.polygon([(ax, y - h), (x + s, y), (ax + s * 0.12, y)], fill=pb_)
    # stries
    for t in (0.35, 0.6):
        d.line([(ax - s * t * 0.9, y - h * (1 - t) + 2), (ax - s * t * 0.5, y - h * (1 - t) + h * 0.25)], fill=pb_, width=1)
    if s > 15:
        sh = 0.38 if s > 20 else 0.28
        d.polygon([(ax - s * sh, y - h * (1 - sh)), (ax, y - h), (ax + s * sh * 0.9, y - h * (1 - sh)), (ax + s * 0.05, y - h * (1 - sh) + 3)], fill=pc)
    if ink:
        d.line([(x - s, y), (ax, y - h), (x + s, y)], fill=ink + (170,), width=1)


for y, x, kind in items:
    if kind == "arbre":
        tree(x, y, rnd.uniform(3.0, 5.6))
    elif kind == "mort":
        c = (44, 30, 40)
        d.line([(x, y), (x, y - 8)], fill=c, width=2)
        d.line([(x, y - 5), (x - 3, y - 9)], fill=c)
        d.line([(x, y - 4), (x + 3, y - 8)], fill=c)
    elif kind == "pierre":
        d.polygon([(x - 2, y + 2), (x - 1, y - 7), (x + 2, y - 8), (x + 3, y + 2)], fill=(120, 110, 118), outline=(50, 44, 50))
    elif kind == "buisson":
        r = rnd.uniform(2.0, 2.8)
        d.ellipse([x - r + 1, y - r + 2, x + r + 1, y + r + 2], fill=(10, 16, 10, 80))
        d.ellipse([x - r, y - r, x + r, y + r], fill=tb)
        d.ellipse([x - r * 0.6, y - r * 0.7, x, y - r * 0.1], fill=tc)
    elif kind == "herbe_seche":
        for k in (-2, 0, 2):
            d.line([(x + k, y), (x + k * 1.6, y - 4)], fill=(150, 130, 96, 170))
    elif isinstance(kind, tuple) and kind[0] == "rocher":
        r = kind[1]
        d.ellipse([x - r + 1.5, y - r * 0.6 + 2, x + r + 1.5, y + r * 0.6 + 2], fill=(10, 8, 16, 100))
        d.ellipse([x - r, y - r * 0.75, x + r, y + r * 0.6], fill=tuple(int(v) for v in pb_))
        d.ellipse([x - r * 0.85, y - r * 0.8, x + r * 0.45, y + r * 0.2], fill=tuple(int(v * 0.82) for v in pa))
        d.ellipse([x - r * 0.6, y - r * 0.65, x - r * 0.05, y - r * 0.25], fill=tuple(int(v * 0.95) for v in pa))
    elif kind == "roseau":
        d.line([(x, y), (x + rnd.choice((-1, 0, 1)), y - 5)], fill=(150, 150, 90, 200))
    else:
        peak(x, y, kind[1])

# herbe et bruyère
for _ in range(70000):
    x, y = rnd.randrange(W), rnd.randrange(H)
    if not ok(y, x):
        continue
    if wgt["pre"][y, x] > 0.5:
        if rnd.random() < 0.01:
            d.point((x, y), fill=(240, 224, 130))
        else:
            c = tuple(int(v) for v in P["pre"][1] * 1.12)
            d.line([(x, y), (x + rnd.choice((-1, 1)), y - 3)], fill=c + (90,))
    elif wgt["landes"][y, x] > 0.5:
        d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(160, 96, 140, 130) if rnd.random() < 0.6 else (70, 48, 60, 130))

# l'eau repasse par-dessus le décor : un fleuve n'est jamais recouvert par les arbres ou les falaises
arr0 = np.asarray(out).astype(float)
wa = np.clip(water * 1.15, 0, 1)[..., None]
arr0 = arr0 * (1 - wa) + wcol * wa
# reflet clair au milieu du fleuve
glint = (np.asarray(wm).astype(float) / 255.0) * ~ndimage.binary_dilation(lake, iterations=4)
glint = np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(glint > 0.5, iterations=2).astype(float), 1.0) * 0.35, 0, 0.35)[..., None]
arr0 = arr0 * (1 - glint) + P["eau_clair"] * 1.15 * glint
out = Image.fromarray(np.clip(arr0, 0, 255).astype(np.uint8))
d = ImageDraw.Draw(out, "RGBA")

# ponts
def bridge(x, y, ang, half):
    """Pont de pierre : tablier pavé, parapets, culées évasées sur les rives, ombre sur l'eau."""
    ca, sa = math.cos(ang), math.sin(ang)
    px, py = -sa, ca
    def pt(u, v):
        return (x + ca * u + px * v, y + sa * u + py * v)
    stone, dark, light = (150, 144, 156), (84, 78, 96), (196, 190, 204)
    # ombre portée sur l'eau
    d.polygon([pt(-half + 2, -2), pt(half + 2, -2), pt(half + 3, 9), pt(-half + 3, 9)], fill=(8, 10, 24, 110))
    # culées (élargies aux deux bouts)
    for sgn in (-1, 1):
        e0 = sgn * half
        d.polygon([pt(e0, -6), pt(e0 + sgn * 4, -8), pt(e0 + sgn * 4, 8), pt(e0, 6)], fill=dark)
    # tablier
    d.polygon([pt(-half, -5), pt(half, -5), pt(half, 5), pt(-half, 5)], fill=stone)
    for k in range(-int(half) + 2, int(half), 3):
        d.line([pt(k, -4), pt(k, 4)], fill=(132, 126, 140))
    # parapets avec leurs bornes
    for v in (-5, 5):
        d.line([pt(-half - 2, v), pt(half + 2, v)], fill=dark, width=3)
        d.line([pt(-half - 2, v - (1 if v < 0 else 0)), pt(half + 2, v - (1 if v < 0 else 0))], fill=light, width=1)
        for u in (-half - 2, 0, half + 2):
            q = pt(u, v)
            d.rectangle([q[0] - 1.5, q[1] - 1.5, q[0] + 1.5, q[1] + 1.5], fill=light, outline=dark)
    # arche : liseré sombre du côté aval
    d.line([pt(-half * 0.7, 6.5), pt(0, 8), pt(half * 0.7, 6.5)], fill=(40, 36, 52, 160), width=1)


placed = []
for pp in lines:
    for k in range(27, len(pp) - 8, 55):
        x, y = pp[k]
        if coast_d[int(y), int(x)] < 20 or lake_touch[int(y), int(x)] or any(math.hypot(x - a, y - b) < 60 for a, b in placed):
            continue
        placed.append((x, y))
        (x0, y0), (x1, y1) = pp[k - 2], pp[k + 2]
        bridge(x, y, math.atan2(y1 - y0, x1 - x0) + math.pi / 2, 5 + (6 + 10 * k / len(pp)) / 2 + 3)

# frontières
arr = np.asarray(out).astype(float)
e = ndimage.gaussian_filter(border.astype(float), 0.7) * (1 - water)
arr = arr * (1 - 0.38 * e[..., None]) + P["frontiere"] * 0.38 * e[..., None]

# ---------------------------------------------------------------- nuages : hors carte et sur les cases pas encore découvertes
outside = ~land
dist_out = ndimage.distance_transform_edt(outside)
# champ de nuages réaliste : bruit fractal déformé, bords effilochés
g1, g2 = fbm(3, 4, 0.5, 81) - 0.5, fbm(3, 4, 0.5, 82) - 0.5
cy_, cx_ = np.clip(yy + g1 * 120, 0, H - 1).astype(int), np.clip(xx + g2 * 120, 0, W - 1).astype(int)
cn = fbm(6, 4, 0.58, 83)[cy_, cx_]
detail = fbm(3, 48, 0.5, 84) - 0.5
# hors carte : couvert presque partout, s'éclaircit près de la côte
cover_out = np.clip(0.35 + dist_out / 30, 0, 1) * outside
# cases non découvertes : à l'est, loin du point de départ (ouest)
hidden = np.zeros((H, W), bool)
if DECOUV == "brouillard":
    for i in range(NR):
        if seeds[i][1] > W * 0.58:
            hidden |= region == i
cover_in = ndimage.gaussian_filter(hidden.astype(float), 10)
cover = np.maximum(cover_out, cover_in)
dens = np.clip((cover * 1.25 - 0.35) + (cn - 0.5) * 1.6 + detail * 0.35, 0, 1)
dens = ndimage.gaussian_filter(dens, 1.2)
# ombre des nuages sur le sol (décalée vers le sud-est)
shadow_c = np.roll(np.roll(dens, 14, axis=0), 12, axis=1)
arr *= (1 - 0.35 * shadow_c * land)[..., None]
arr[outside] = P["nuage_ombre"] * (0.85 + (cn[outside] - 0.5) * 0.3)[..., None]
# éclairage du nuage : plus clair au nord-ouest de chaque masse
gy_, gx_ = np.gradient(ndimage.gaussian_filter(dens, 6))
lit = np.clip(0.55 + (gy_ + gx_) * -40 + dens * 0.35, 0, 1)[..., None]
ccol = P["nuage_ombre"] * (1 - lit) + P["nuage"] * lit
# opacité : cœur presque opaque, bords translucides, légers trous dans les nuages intérieurs
holes = np.clip((fbm(4, 16, 0.55, 85) - 0.62) * 3.5, 0, 1) * cover_in
alpha = np.clip(dens ** 1.5 * 0.96 - holes * 0.35, 0, 1)[..., None]
sol = arr.copy()
arr = arr * (1 - alpha) + ccol * alpha
def finish(a):
    if P["teinte"] is not None:
        a = a * 0.86 + P["teinte"] * 0.14
    vig = np.clip(1 - 0.25 * (nx ** 2 + ny ** 2) ** 1.5, 0.7, 1)
    return np.clip(a * vig[..., None], 0, 255)


arr = finish(arr)
Image.fromarray(arr.astype(np.uint8)).save(f"art/carte_v8_{DECOUV}_{RELIEF}.png")
if DECOUV == "brouillard":
    import os
    os.makedirs("art/export", exist_ok=True)
    Image.fromarray(finish(sol).astype(np.uint8)).save("art/export/carte_sol.webp", quality=88)
    cl = np.dstack([finish(ccol), alpha[..., 0] * 255]).astype(np.uint8)
    Image.fromarray(cl, "RGBA").save("art/export/carte_nuages.webp", quality=85)
    Image.fromarray((np.clip(water * (1 - alpha[..., 0]), 0, 1) * 255).astype(np.uint8), "L").save("art/export/carte_eau.png", optimize=True)
reliés = sum(1 for j in range(1, nl + 1) if any(ndimage.binary_dilation(ndimage.label(lake)[0] == j, iterations=12)[int(y), int(x)] for ln in lines for x, y in ln[::3]))
print("v8", DECOUV, RELIEF, "régions", NR, count, "lacs", nl, "traversés par une rivière", reliés)
