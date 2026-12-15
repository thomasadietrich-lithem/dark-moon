"""Carte v2 : une région de Dark Moon en PAYSAGE (Thomas, 2026-12-15 : « Passons en mode paysage… Il faut 4/5 biomes »).

    python3 art/carte_v2.py [graine]   → art/carte_v2.png (1280 × 720)

Île entourée de brume, 5 biomes (prairie, forêt, marais, montagne, landes maudites), relief ombré, rivières
qui suivent les vallées, régions découpées, colonie de départ en or, régions dangereuses en rouge.
Tout est généré à partir de la graine : même graine, même carte. Rien n'est repris d'un autre jeu.
"""
import heapq
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 11
W, H = 1280, 720
rs = np.random.default_rng(SEED)
rnd = random.Random(SEED)


def fbm(octaves=6, base=4, persistence=0.5, seed_off=0):
    g = np.random.default_rng(SEED * 97 + seed_off)
    out = np.zeros((H, W))
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        n = base * 2 ** o
        gh, gw = max(2, int(n * H / W) + 2), n + 2
        grid = g.random((gh, gw))
        up = ndimage.zoom(grid, (H / (gh - 1.5), W / (gw - 1.5)), order=3)[:H, :W]
        out += amp * up
        tot += amp
        amp *= persistence
    return out / tot


def norm(a):
    return (a - a.min()) / (a.max() - a.min())


yy, xx = np.mgrid[0:H, 0:W]
nx, ny = (xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2)

# ---- forme de l'île et relief
shape = norm(fbm(5, 3, 0.55, 1))
radial = 1 - np.sqrt((nx * 1.1) ** 2 + (ny * 1.2) ** 2)
land_f = radial * 1.25 + (shape - 0.5) * 0.9
land = land_f > 0.2
land = ndimage.binary_opening(land, iterations=3)
lab, n = ndimage.label(land)
if n > 1:
    sizes = ndimage.sum(land, lab, range(1, n + 1))
    land = lab == (1 + int(np.argmax(sizes)))
coast_d = ndimage.distance_transform_edt(land)

ridge = 1 - np.abs(norm(fbm(5, 3, 0.5, 2)) * 2 - 1)          # crêtes

# ---- régions d'abord (cellules de Voronoï sur la terre) : chaque région porte UN biome
seeds = []
pts_land = np.argwhere(coast_d > 30)
for _ in range(6000):
    y, x = pts_land[rnd.randrange(len(pts_land))]
    if all((y - a) ** 2 + (x - b) ** 2 > 135 ** 2 for a, b in seeds):
        seeds.append((y, x))
seeds = np.array(seeds)
NR = len(seeds)
warp_y = (fbm(3, 6, 0.5, 20) - 0.5) * 90
warp_x = (fbm(3, 6, 0.5, 21) - 0.5) * 90
wy, wx = yy + warp_y, xx + warp_x
dd = (wy[..., None] - seeds[:, 0]) ** 2 + (wx[..., None] - seeds[:, 1]) ** 2
region = np.argmin(dd, axis=2)
region[~land] = -1

# biome de chaque région : montagnes en arc au nord, landes maudites au sud-ouest, marais près des côtes basses,
# forêts et prairies ailleurs ; chaque biome au moins deux fois
BIOMES = ["plain", "forest", "marsh", "mont", "curse"]
fld = norm(fbm(3, 2, 0.5, 22))
sy_, sx_ = seeds[:, 0] / H * 2 - 1, seeds[:, 1] / W * 2 - 1
score = {
    "mont": -np.abs(np.sqrt((sx_ - 0.1) ** 2 + (sy_ + 1.1) ** 2) - 0.85) * 3,
    "curse": -np.sqrt((sx_ + 0.75) ** 2 + (sy_ - 0.75) ** 2) * 2.2,
    "marsh": -np.sqrt((sx_ - 0.8) ** 2 + (sy_ - 0.5) ** 2) * 2.2,
    "forest": fld[seeds[:, 0], seeds[:, 1]] * 1.6 - 1.0,
    "plain": (1 - fld[seeds[:, 0], seeds[:, 1]]) * 1.6 - 1.0,
}
quota = {"mont": max(3, NR // 6), "curse": max(2, NR // 8), "marsh": max(2, NR // 8)}
rb = [None] * NR
for key in ("mont", "curse", "marsh"):
    for i in sorted((i for i in range(NR) if rb[i] is None), key=lambda i: -score[key][i])[:quota[key]]:
        rb[i] = key
rest_i = sorted((i for i in range(NR) if rb[i] is None), key=lambda i: score["forest"][i] - score["plain"][i])
for j, i in enumerate(rest_i):
    rb[i] = "plain" if j < len(rest_i) // 2 else "forest"
for key in ("forest", "plain"):
    if rb.count(key) < 2:
        for i in sorted((i for i in range(NR) if rb[i] in ("forest", "plain")), key=lambda i: -score[key][i])[:2]:
            rb[i] = key
region_biome = rb

# poids des biomes : la carte des régions, adoucie aux frontières (transition naturelle, bord irrégulier)
edge_noise = (fbm(4, 24, 0.55, 23) - 0.5)
weights = {}
for key in BIOMES:
    m = np.isin(region, [i for i in range(NR) if rb[i] == key]).astype(float)
    m = ndimage.gaussian_filter(m, 14)
    m = np.clip((m - 0.5) * 1.6 + 0.5 + edge_noise * 0.9, 0, 1)
    weights[key] = ndimage.gaussian_filter(m, 4) + 1e-4
tot = sum(weights.values())
for key in BIOMES:
    weights[key] /= tot
w_plain, w_forest, w_marsh, w_mont, w_curse = (weights[k] * land for k in BIOMES)

height = norm(fbm(6, 3, 0.5, 3))
height = 0.25 * height + 0.12 * np.clip(coast_d / 120, 0, 1) + w_mont * (0.45 + 0.45 * ridge ** 1.5) - 0.08 * w_marsh
height = norm(height * land)
moist = norm(fbm(5, 3, 0.5, 4))

def s(x, a, w=0.05):
    return 1 / (1 + np.exp(-(x - a) / w))

tex = fbm(3, 64, 0.6, 6) - 0.5        # grain fin
tex2 = fbm(3, 16, 0.6, 7) - 0.5       # taches moyennes

def col(c):
    return np.array(c, dtype=float)

C = {
    "plain": (col((132, 162, 74)), col((176, 184, 96))),
    "forest": (col((52, 92, 50)), col((70, 110, 58))),
    "marsh": (col((88, 104, 66)), col((112, 116, 74))),
    "mont": (col((118, 112, 104)), col((150, 144, 136))),
    "curse": (col((96, 70, 84)), col((122, 92, 96))),
}
img = np.zeros((H, W, 3))
for key, wgt in (("plain", w_plain), ("forest", w_forest), ("marsh", w_marsh), ("mont", w_mont), ("curse", w_curse)):
    a, b = C[key]
    mix = np.clip(0.5 + tex2 * 2.4, 0, 1)[..., None]
    img += wgt[..., None] * (a * (1 - mix) + b * mix)

# neige sur les sommets
snow = s(height, 0.88, 0.02) * s(w_mont, 0.7, 0.05) * land
img = img * (1 - snow[..., None]) + snow[..., None] * col((236, 238, 244))

# flaques du marais
pud = (w_marsh > 0.5) & (fbm(3, 40, 0.5, 8) > 0.6)
img[pud] = img[pud] * 0.3 + col((70, 104, 118)) * 0.7

# relief ombré (lumière du nord-ouest)
hs = ndimage.gaussian_filter(height + ridge * w_mont * 0.25, 1.5)
gy, gx = np.gradient(hs)
shade = np.clip(1 + (-gx - gy) * 90 * (0.35 + 1.4 * w_mont), 0.55, 1.45)
img *= shade[..., None]
img *= (1 + tex * 0.22)[..., None]

# ---- rivières : chemin le moins coûteux (vallées) d'une source en montagne jusqu'à la côte
S = 8
hh, ww = H // S, W // S
hsm = ndimage.zoom(ndimage.gaussian_filter(height, 6), 1 / S, order=1)[:hh, :ww]
landsm = ndimage.zoom(land.astype(float), 1 / S, order=0)[:hh, :ww] > 0.5
wig = ndimage.zoom(rs.random((hh // 4 + 1, ww // 4 + 1)), 4, order=1)[:hh, :ww]


def river_path(src, min_len):
    dist = {src: 0.0}
    prev = {}
    pq = [(0.0, src)]
    while pq:
        d, (y, x) = heapq.heappop(pq)
        if not landsm[y, x] and math.hypot(y - src[0], x - src[1]) >= min_len:
            path = [(y, x)]
            while path[-1] in prev:
                path.append(prev[path[-1]])
            return path[::-1]
        if d > dist.get((y, x), 1e9):
            continue
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            v, u = y + dy, x + dx
            if 0 <= v < hh and 0 <= u < ww and (landsm[y, x] or (y, x) == src):
                climb = max(0.0, hsm[v, u] - hsm[y, x])
                nd = d + math.hypot(dy, dx) * (0.05 + 1.5 * hsm[v, u] + 40 * climb + 0.9 * wig[v, u])
                if nd < dist.get((v, u), 1e9):
                    dist[(v, u)] = nd
                    prev[(v, u)] = (y, x)
                    heapq.heappush(pq, (nd, (v, u)))
    return []


wmsm = ndimage.zoom(w_mont, 1 / S, order=1)[:hh, :ww]
cdsm = ndimage.zoom(coast_d, 1 / S, order=1)[:hh, :ww]
cand = [(y, x) for y in range(hh) for x in range(ww) if landsm[y, x] and 0.25 < wmsm[y, x] < 0.7 and cdsm[y, x] > 70]
rnd.shuffle(cand)
sources = []
for c in cand:
    if all(abs(c[0] - o[0]) + abs(c[1] - o[1]) > 30 for o in sources):
        sources.append(c)
    if len(sources) == 6:
        break
rivers = [river_path(sc, 75 if i == 0 else 35) for i, sc in enumerate(sources[:3])]
rivers = [r for r in rivers if len(r) > 15]


def smooth(pts, it=4):
    for _ in range(it):
        pts = [pts[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(pts, pts[1:], pts[2:])] + [pts[-1]]
    return pts


river_mask = Image.new("L", (W, H), 0)
bank_mask = Image.new("L", (W, H), 0)
rd, bd = ImageDraw.Draw(river_mask), ImageDraw.Draw(bank_mask)
river_lines = []
for p in rivers:
    if len(p) < 5:
        continue
    pts = smooth([(x * S + S / 2, y * S + S / 2) for y, x in p])
    # méandres : on décale le tracé de part et d'autre, plus fort en plaine
    ph = rnd.random() * 6
    mp = []
    for i, (x, y) in enumerate(pts):
        a0, a1 = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        ang = math.atan2(a1[1] - a0[1], a1[0] - a0[0]) + math.pi / 2
        amp = 7 * (1 - w_mont[int(min(y, H - 1)), int(min(x, W - 1))]) * min(1, i / 6, (len(pts) - 1 - i) / 6)
        o = math.sin(i * 0.45 + ph) * amp
        mp.append((x + math.cos(ang) * o, y + math.sin(ang) * o))
    pts = smooth(mp, 2)
    river_lines.append(pts)
    for i in range(len(pts) - 1):
        wdt = 5 + 13 * i / len(pts)
        rd.line([pts[i], pts[i + 1]], fill=255, width=int(wdt))
        bd.line([pts[i], pts[i + 1]], fill=255, width=int(wdt + 6))
        rd.ellipse([pts[i][0] - wdt / 2, pts[i][1] - wdt / 2, pts[i][0] + wdt / 2, pts[i][1] + wdt / 2], fill=255)
rm = np.asarray(river_mask.filter(ImageFilter.GaussianBlur(1))) / 255.0
bm = np.asarray(bank_mask.filter(ImageFilter.GaussianBlur(2))) / 255.0
img = img * (1 - 0.25 * bm[..., None])
water = col((58, 112, 132)) * (1 + tex[..., None] * 0.2)
img = img * (1 - rm[..., None]) + water * rm[..., None]

# ---- côte : un liseré clair, puis l'eau peu profonde
shore = (coast_d > 0) & (coast_d < 4)
img[shore] = img[shore] * 0.6 + col((196, 190, 150)) * 0.4

img = np.clip(img, 0, 255)
base = Image.fromarray(img.astype(np.uint8))

# ---- arbres : petites touffes ombrées, de haut en bas pour qu'elles se recouvrent bien
d = ImageDraw.Draw(base, "RGBA")
trees = []
for _ in range(26000):
    x, y = rnd.randrange(W), rnd.randrange(H)
    if not land[y, x] or rm[y, x] > 0.1:
        continue
    wf = w_forest[y, x] + 0.25 * w_marsh[y, x] + 0.12 * w_curse[y, x]
    if rnd.random() < wf ** 1.5 * 0.9:
        trees.append((y, x))
trees.sort()
# touches de pinceau : herbe, bruyère, roseaux, cailloux
for _ in range(60000):
    x, y = rnd.randrange(W), rnd.randrange(H)
    if not land[y, x] or rm[y, x] > 0.1:
        continue
    k = rnd.random()
    if k < w_plain[y, x]:
        c = (150, 176, 84, 90) if rnd.random() < 0.5 else (104, 136, 60, 90)
        d.line([(x, y), (x + rnd.choice((-1, 1)), y - 3)], fill=c)
    elif k < w_plain[y, x] + w_curse[y, x]:
        c = (150, 90, 130, 140) if rnd.random() < 0.6 else (70, 50, 60, 140)
        d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=c)
    elif k < w_plain[y, x] + w_curse[y, x] + w_marsh[y, x]:
        d.line([(x, y), (x, y - 4)], fill=(150, 150, 90, 150))
    elif k < w_plain[y, x] + w_curse[y, x] + w_marsh[y, x] + w_mont[y, x] * 0.08:
        d.ellipse([x - 2, y - 1, x + 2, y + 1], fill=(80, 74, 76, 120))
# champs cultivés autour de la colonie de départ

for y, x in trees:
    r = rnd.uniform(3.2, 5.5)
    dead = w_curse[y, x] > 0.5
    dark = (40, 34, 40) if dead else (30, 58, 34)
    mid = (84, 66, 76) if dead else (52, 94, 50)
    hi = (120, 96, 104) if dead else (92, 138, 70)
    d.ellipse([x - r + 2, y - r + 3, x + r + 2, y + r + 3], fill=(10, 20, 10, 90))
    d.ellipse([x - r, y - r, x + r, y + r], fill=dark)
    d.ellipse([x - r * 0.8, y - r * 0.9, x + r * 0.6, y + r * 0.5], fill=mid)
    d.ellipse([x - r * 0.55, y - r * 0.75, x - r * 0.05, y - r * 0.25], fill=hi)

edge = np.zeros((H, W), bool)
edge[:, 1:] |= region[:, 1:] != region[:, :-1]
edge[1:, :] |= region[1:, :] != region[:-1, :]
edge &= land

arr = np.asarray(base).astype(float)
e = ndimage.gaussian_filter(edge.astype(float), 0.8)
arr = arr * (1 - 0.35 * e[..., None]) + col((240, 236, 210)) * 0.35 * e[..., None]

# colonie de départ (or) et trois régions dangereuses (rouge)
cnt = np.array([(region == i).sum() for i in range(len(seeds))])
order = sorted(range(len(seeds)), key=lambda i: (seeds[i][1]))
start = next((i for i in order if region_biome[i] == "plain"), order[1])
far = sorted(range(len(seeds)), key=lambda i: -((seeds[i][0] - seeds[start][0]) ** 2 + (seeds[i][1] - seeds[start][1]) ** 2))
danger = [i for i in far if cnt[i] > 4000 and region_biome[i] != "mont"][:3]


def outline(idx, color, glow):
    m = region == idx
    b = m & ~ndimage.binary_erosion(m, iterations=3)
    g = ndimage.gaussian_filter(b.astype(float), 2.5) * glow
    inner = ndimage.binary_erosion(m, iterations=3)
    return b, g, inner


global_arr = arr
b, g, inner = outline(start, None, 1)
global_arr[inner] = global_arr[inner] * 0.82 + col((230, 200, 110)) * 0.18
global_arr = global_arr * (1 - np.clip(g * 2, 0, 1)[..., None]) + col((250, 220, 120)) * np.clip(g * 2, 0, 1)[..., None]
global_arr[b] = col((255, 226, 130))
for i in danger:
    b, g, inner = outline(i, None, 1)
    global_arr[inner] = global_arr[inner] * 0.9 + col((120, 20, 30)) * 0.1
    global_arr = global_arr * (1 - np.clip(g * 1.6, 0, 1)[..., None]) + col((200, 60, 60)) * np.clip(g * 1.6, 0, 1)[..., None]
    global_arr[b] = col((214, 72, 70))

# ---- brume autour de l'île (et un peu sur la côte)
fog_n = fbm(5, 4, 0.55, 10)
dist_out = ndimage.distance_transform_edt(~land)
fog = np.clip((dist_out / 40) + (fog_n - 0.5) * 1.2, 0, 1) * (~land)
fog = np.maximum(fog, np.clip(1 - coast_d / 18, 0, 1) * 0.35 * (fog_n > 0.5))
fog = ndimage.gaussian_filter(fog, 3)
fogc = col((222, 228, 238)) * (0.92 + (fog_n[..., None] - 0.5) * 0.35)
sea = col((60, 82, 104))
global_arr[~land] = sea
global_arr = global_arr * (1 - fog[..., None]) + fogc * fog[..., None]

# léger vignetage sombre (lune noire) aux coins
vig = np.clip(1 - 0.35 * (nx ** 2 + ny ** 2) ** 1.5, 0.6, 1)
global_arr *= vig[..., None]
out = Image.fromarray(np.clip(global_arr, 0, 255).astype(np.uint8))

# ---- repères : village, donjon, ruines, ponts
d = ImageDraw.Draw(out, "RGBA")
sy, sx = seeds[start]
for ox, oy in ((-14, 4), (2, -8), (12, 6), (-2, 12), (16, -6)):
    x, y = sx + ox, sy + oy
    d.rectangle([x - 5, y - 2, x + 5, y + 6], fill=(170, 140, 104), outline=(60, 40, 30))
    d.polygon([(x - 7, y - 2), (x, y - 9), (x + 7, y - 2)], fill=(150, 60, 50), outline=(60, 30, 24))
cy, cx = seeds[order[len(order) // 2]]
d.rectangle([cx - 11, cy - 12, cx + 11, cy + 10], fill=(150, 144, 150), outline=(50, 44, 54))
for i in range(-11, 12, 6):
    d.rectangle([cx + i, cy - 17, cx + i + 3, cy - 12], fill=(150, 144, 150), outline=(50, 44, 54))
d.rectangle([cx - 3, cy + 1, cx + 3, cy + 10], fill=(40, 34, 44))
for i in danger:
    ry, rx = seeds[i]
    for ox, h in ((-8, 12), (-1, 7), (6, 15)):
        d.rectangle([rx + ox, ry + 8 - h, rx + ox + 4, ry + 8], fill=(110, 104, 112), outline=(40, 36, 44))
    d.ellipse([rx - 4, ry - 26, rx + 4, ry - 18], fill=(200, 60, 60, 220))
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


for pts in river_lines:
    last = -99
    for k in range(4, len(pts) - 3):
        x, y = pts[k]
        x2, y2 = pts[k + 1]
        r1 = region[int(y), int(x)]
        r2 = region[int(y2), int(x2)]
        if (r1 != r2 or k - last > 22) and k - last > 16 and land[int(y), int(x)] and coast_d[int(y), int(x)] > 12:
            (x0, y0), (x1, y1) = pts[k - 1], pts[k + 1]
            ang = math.atan2(y1 - y0, x1 - x0) + math.pi / 2
            bridge(x, y, ang, 6 + 6 * k / len(pts) + 4)
            last = k

# lune noire en haut à droite, dans la brume
mx, my, mr = W - 90, 80, 38
d.ellipse([mx - mr - 3, my - mr - 3, mx + mr + 3, my + mr + 3], fill=(236, 232, 246, 200))
d.ellipse([mx - mr, my - mr, mx + mr, my + mr], fill=(26, 22, 38))

out.save("art/carte_v2.png")
print("art/carte_v2.png", out.size, "régions", len(seeds), "rivières", len(river_lines), {k: region_biome.count(k) for k in BIOMES})
