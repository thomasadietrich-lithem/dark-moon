"""Carte v13 de Dark Moon (routes en grands axes, 2026-12-16 ; base v10/v11/v12), identité crépuscule (retours de Thomas du 2026-12-16 sur la v9).

    python3 art/carte_v10.py [decouverte] [relief] [graine] [saison]   → art/carte_v10_<decouverte>_<saison>.png
    calques pour la démo : art/export/carte_sol_<saison>.webp (un par saison), carte_eau.png, carte_glace.png,
    regions.png, regions.json, nuages_texture.webp, nuages_bruit.png

v10 :
- la case sans ressource devient une catégorie à part, la friche (sol pauvre, ronces, souches, pierres) ;
- chaque autre biome a toujours sa ressource ; les landes maudites n'en ont pas pour l'instant ;
- argilière redessinée : carrière à gradins, strates d'argile rouge, flaque au fond, tas de déblais, chemin ;
- fer redessiné : affleurement de roches sombres, sol taché de rouille, coulures rouille sur la falaise ;
- quatre saisons (ete, automne, hiver, printemps), avec le même décor au même endroit : seules les couleurs,
  les feuillages, la neige, la glace et les fleurs changent.

- nuages de brouillard aussi opaques que le hors-carte, en un seul champ (pas de bord entre les deux) ;
- argilière au bord des lacs, filons de fer visibles (veine rouille) sur certains plateaux ;
- ressources par case, environ 40 % de cases vides ; un pré vide est une friche (ronces, pierres, herbe pauvre) ;
- pêche seulement dans les lacs (pas dans les rivières) ;
- lumière : occlusion au pied des bois et des falaises, clair de lune venant du nord-ouest.
"""
import colorsys
import heapq
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage.graph import route_through_array, MCP_Geometric

IDENT = "crepuscule"
DECOUV = sys.argv[1] if len(sys.argv) > 1 else "brouillard"
RELIEF = sys.argv[2] if len(sys.argv) > 2 else "plateaux"
HORS = "nuages"
SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 3
SAISON = sys.argv[4] if len(sys.argv) > 4 else "ete"
assert SAISON in ("ete", "automne", "hiver", "printemps")
rs = random.Random(SEED * 13 + 5)          # hasard réservé aux saisons : ne décale jamais le décor
W, H = 1280, 720
SC = 2          # v11 : le sol est rendu en 2560 × 1440 (net au zoom) ; les calculs restent en 1280 × 720


def U(a):
    """Agrandit un champ calculé en 1280 × 720 à la taille du rendu (2560 × 1440)."""
    a = np.asarray(a, dtype=float)
    if a.ndim == 3:
        return np.stack([ndimage.zoom(a[..., k], SC, order=1) for k in range(a.shape[2])], axis=2)
    return ndimage.zoom(a, SC, order=1)


class ScaledDraw:
    """ImageDraw qui reçoit des coordonnées en 1280 × 720 et dessine sur l'image 2x."""

    def __init__(self, im):
        self.d = ImageDraw.Draw(im, "RGBA")

    @staticmethod
    def _xy(xy):
        if xy and isinstance(xy[0], (tuple, list)):
            return [(a * SC, b * SC) for a, b in xy]
        return [v * SC for v in xy]

    def _kw(self, kw):
        if "width" in kw:
            kw["width"] = max(1, int(round(kw["width"] * SC)))
        return kw

    def ellipse(self, xy, **kw):
        self.d.ellipse(self._xy(xy), **self._kw(kw))

    def line(self, xy, **kw):
        kw.setdefault("width", 1)
        self.d.line(self._xy(xy), **self._kw(kw))

    def polygon(self, xy, **kw):
        self.d.polygon(self._xy(xy), **kw)

    def rectangle(self, xy, **kw):
        self.d.rectangle(self._xy(xy), **self._kw(kw))

    def arc(self, xy, a0, a1, **kw):
        kw.setdefault("width", 1)
        self.d.arc(self._xy(xy), a0, a1, **self._kw(kw))

    def point(self, xy, fill=None):
        x, y = xy
        self.d.rectangle([x * SC, y * SC, x * SC + SC - 1, y * SC + SC - 1], fill=fill)
N_REGIONS = 45
rnd = random.Random(SEED)

# ---------------------------------------------------------------- identités (palettes)
def C(*c):
    return np.array(c, dtype=float)

IDENTITIES = {
    # Enluminure : couleurs franches de manuscrit, prés dorés, contours à l'encre, nuages blancs
    "enluminure": dict(
        pre=(C(122, 158, 58), C(176, 178, 76)), bois=(C(34, 78, 40), C(52, 100, 48)), montagne=(C(150, 134, 110), C(178, 164, 140)),
        lac_sol=(C(112, 150, 66), C(150, 168, 80)), argile=(C(170, 120, 80), C(196, 146, 100)), landes=(C(108, 66, 90), C(136, 88, 104)), eau=C(54, 124, 150), eau_clair=C(118, 176, 184),
        arbre=((22, 50, 26), (42, 88, 42), (98, 146, 62)), pic=((196, 182, 158), (128, 112, 96), (246, 244, 236)), encre=(36, 28, 22),
        nuage=C(248, 248, 244), nuage_ombre=C(196, 206, 214), frontiere=C(250, 240, 200), lumiere=1.0, teinte=None),
    # Crépuscule : la lumière de la lune noire, verts froids, ombres violettes, brume pâle
    "crepuscule": dict(
        pre=(C(82, 118, 84), C(110, 136, 96)), bois=(C(26, 54, 50), C(38, 70, 60)), montagne=(C(104, 100, 116), C(130, 126, 142)),
        lac_sol=(C(78, 112, 84), C(100, 126, 92)), argile=(C(106, 84, 74), C(126, 98, 84)), friche=(C(100, 104, 84), C(122, 118, 94)), landes=(C(84, 52, 86), C(108, 70, 104)), eau=C(40, 82, 116), eau_clair=C(92, 140, 170),
        arbre=((16, 34, 36), (30, 62, 56), (70, 112, 92)), pic=((150, 146, 166), (86, 80, 104), (220, 224, 240)), encre=None,
        nuage=C(206, 210, 228), nuage_ombre=C(132, 130, 162), frontiere=C(210, 214, 240), lumiere=0.9, teinte=C(70, 60, 120)),
    # Cendre : un automne sombre, prés ocre, bois roux, montagnes bleu-gris
    "cendre": dict(
        pre=(C(160, 146, 82), C(188, 166, 96)), bois=(C(92, 62, 34), C(120, 80, 40)), montagne=(C(116, 120, 126), C(142, 146, 150)),
        lac_sol=(C(150, 140, 84), C(176, 158, 94)), argile=(C(150, 96, 60), C(176, 118, 72)), landes=(C(70, 50, 52), C(94, 66, 64)), eau=C(48, 88, 98), eau_clair=C(104, 140, 140),
        arbre=((60, 34, 20), (130, 70, 30), (196, 128, 56)), pic=((170, 174, 180), (92, 96, 106), (236, 236, 236)), encre=(40, 28, 20),
        nuage=C(226, 220, 208), nuage_ombre=C(170, 160, 148), frontiere=C(250, 232, 190), lumiere=1.0, teinte=None),
}
P = IDENTITIES[IDENT]
for _k in ("enluminure", "cendre"):
    IDENTITIES[_k].setdefault("friche", IDENTITIES[_k]["pre"])
P = dict(P)
P["herbe"] = P["pre"][1] * 1.12
# saisons : l'été est la palette de base
P["lumiere"] = {"ete": 1.0, "printemps": 0.97, "automne": 0.86, "hiver": 0.92}[SAISON]
if SAISON == "automne":
    P.update(pre=(C(104, 108, 66), C(132, 124, 72)), friche=(C(112, 96, 70), C(132, 110, 78)), bois=(C(50, 44, 40), C(66, 54, 44)),
             herbe=C(160, 134, 80))
elif SAISON == "printemps":
    P.update(pre=(C(80, 130, 82), C(112, 152, 96)), friche=(C(96, 112, 84), C(120, 128, 94)), bois=(C(28, 62, 52), C(42, 80, 62)),
             arbre=((20, 44, 40), (44, 88, 64), (104, 150, 104)), herbe=C(136, 176, 112))
elif SAISON == "hiver":
    P.update(herbe=C(200, 206, 222), eau=C(34, 64, 92))
AUTOMNE = [(168, 120, 44), (168, 120, 44), (150, 92, 40), (150, 92, 40), (124, 58, 36)]
NEIGE = C(214, 222, 240)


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
BIOMES = ["pre", "bois", "montagne", "lac", "landes", "argile", "friche"]
SHARE = {"pre": 0.21, "bois": 0.19, "montagne": 0.13, "lac": 0.09, "landes": 0.04, "argile": 0.0, "friche": 0.34}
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
# voisinage entre régions
nb = [set() for _ in range(NR)]
for a_, b_ in ((region[:, 1:], region[:, :-1]), (region[1:, :], region[:-1, :])):
    m_ = (a_ != b_) & (a_ >= 0) & (b_ >= 0)
    for i, j in set(zip(a_[m_].tolist(), b_[m_].tolist())):
        nb[i].add(j)
        nb[j].add(i)
# argilières : des prés qui touchent un lac (l'argile est toujours au bord de l'eau), trois au plus
arg = [i for i in range(NR) if rb[i] == "pre" and any(rb[j] == "lac" for j in nb[i])]
random.Random(SEED + 6).shuffle(arg)
for i in arg[:3]:
    rb[i] = "argile"
count = {k: rb.count(k) for k in BIOMES}
# ressources : chaque biome a toujours la sienne ; la friche (case vide, environ 35 %) et les landes maudites n'en ont pas.
# Pas de poisson dans les rivières, seulement dans les lacs. Le fer est rare (âge 4).
rr = random.Random(SEED + 7)
res = [None] * NR
for i in range(NR):
    b = rb[i]
    if b == "montagne":
        res[i] = "fer" if rr.random() < 0.3 else "pierre"
    else:
        res[i] = {"pre": "nourriture", "bois": "bois", "lac": "peche", "argile": "argile"}.get(b)
# v14 : une partie des prés sont des cases d'élevage (bétail) plutôt que des champs (Thomas, 2026-12-16)
_pres = [i for i in range(NR) if res[i] == "nourriture"]
rr.shuffle(_pres)
for i in _pres[: max(2, round(len(_pres) * 0.4))]:
    res[i] = "elevage"
# retouches de Thomas, case par case (numéro affiché = id + 1), posées après les tirages pour ne rien changer ailleurs
RETOUCHES = {26: ("pre", "nourriture"),   # 2026-12-17 : « transforme la 27 en champ de blé »
             0: ("argile", "argile"),   # 2026-12-19 (atelier, région 0) : « Transforme la 0 en argilière. »
             7: ("argile", "argile"),   # 2026-12-19 : « et transforme la 7 en argilière aussi. »
             29: ("bois", "bois")}   # 2026-12-27 (atelier, Avalune complète) : région 29 en bois ; les chapitres 1, 2, 3 et 5 la gardent en friche (cartes.json)
# variations d'une même île (fil CARTE, Thomas 2026-12-19) : VARIATION=avalune:1 repeint les régions listées dans
# src/data/cartes.json, garde côtes, fleuves, lacs, régions ET routes (tracé figé de art/export/routes_peintes.json),
# et écrit seulement le sol des saisons et regions.json dans art/export/cartes/avalune_1/.
import os as _os, json as _json
# lacs de la carte de base : les rivières suivent toujours leur tracé, même si une variation assèche un lac
rb_base = list(rb)
for i, (b_, r_) in RETOUCHES.items():
    rb_base[i] = b_
VARIATION = _os.environ.get("VARIATION", "")
if VARIATION:
    _carte, _num = VARIATION.split(":")
    for _k, _v in _json.load(open("src/data/cartes.json"))[_carte]["variations"][_num]["retouches"].items():
        RETOUCHES[int(_k)] = tuple(_v)
    VAR_DIR = f"art/export/cartes/{_carte}_{_num}/"
    _os.makedirs(VAR_DIR, exist_ok=True)
for i, (b_, r_) in RETOUCHES.items():
    rb[i], res[i] = b_, r_
empty_share = sum(1 for r in res if r is None) / NR

masks = {k: np.isin(region, [i for i in range(NR) if rb[i] == k]) for k in BIOMES}
# un lac a un sol de pré autour de l'eau
ground = {k: masks[k].copy() for k in BIOMES}
ground["pre"] = ground["pre"] | ground["lac"]
del ground["lac"]
GKEYS = ["pre", "bois", "montagne", "landes", "argile", "friche"]
edge_noise = fbm(4, 30, 0.55, 4) - 0.5
# largeur de la transition propre à chaque sol (les landes « débordent » plus large, comme une souillure)
SPREAD = {"pre": 8, "bois": 6, "montagne": 7, "landes": 14, "argile": 6, "friche": 8}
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
# v14 (Thomas : « les zones vertes à proximité de l'eau moins franches, plus adoucies ») : le pré autour des lacs
# se fond dans ses voisins (couleur mêlée à celle des alentours, en fondu large) et perd un peu de son vert vif
lacz = np.clip(ndimage.gaussian_filter(masks["lac"].astype(float), 10) * 1.3, 0, 1) * 0.55
alentour = np.stack([ndimage.gaussian_filter(img[..., c], 22) for c in range(3)], -1)
img = img * (1 - lacz[..., None]) + alentour * lacz[..., None]
gris = img.mean(-1, keepdims=True)
img = img * (1 - 0.25 * lacz[..., None]) + gris * 0.25 * lacz[..., None]
# friche : sol pauvre et pelé, plaques de terre nue
friche = masks["friche"]
bare = (fbm(3, 36, 0.55, 12) > 0.58) & friche
bf = ndimage.gaussian_filter(bare.astype(float), 2)[..., None] * 0.45
img = img * (1 - bf) + C(112, 98, 84) * bf
# v11 : une friche est un ancien champ laissé à l'abandon : sillons effacés (un sens par case), envahis d'herbes
fur = np.zeros((H, W))
fa = random.Random(SEED + 80)
for i in range(NR):
    if rb[i] != "friche":
        continue
    a = fa.random() * math.pi
    u = xx * math.cos(a) + yy * math.sin(a)
    m = (region == i)
    fur[m] = (np.sin(u * 0.85)[m] > 0.55) * (fbm(2, 24, 0.5, 85)[m] > 0.42)
fur = ndimage.gaussian_filter(fur, 0.8)[..., None]
img = img * (1 - 0.26 * fur) + C(70, 64, 54) * 0.26 * fur

# plateaux rocheux : sommet plat, falaise visible au sud (lumière du nord-ouest), ombre portée ; deux étages si la case est grande
cliff_all = np.zeros((H, W), bool)
ramp_all = np.zeros((H, W), bool)
fer_tops = []
plateau_tops = []
if RELIEF == "plateaux":
    pn1, pn2 = fbm(3, 26, 0.5, 40) - 0.5, fbm(3, 20, 0.5, 41) - 0.5
    stripes = (0.85 + 0.15 * np.sin(xx * 1.3 + (fbm(2, 40, 0.5, 42) - 0.5) * 12))[..., None]
    # v11 : la roche garde sa couleur à chaque saison (lisible en automne), falaises plus hautes, et un plateau
    # dans le plateau quand la case est grande (sommet compact, jamais en ruban)
    rock_top = IDENTITIES[IDENT]["montagne"][1] * 0.9 + C(20, 18, 24) * 0.1
    rock_dark = IDENTITIES[IDENT]["montagne"][0]
    for i in range(NR):
        if rb[i] != "montagne":
            continue
        reg = region == i
        dm = ndimage.distance_transform_edt(reg)
        tiers = []
        D0, D1 = 24, 16
        top0 = ((dm + pn1 * 16) > 10) & np.roll(ndimage.binary_erosion(reg, iterations=4), -D0, axis=0)
        top0 = ndimage.binary_opening(top0, iterations=3)
        if top0.sum() >= 700:
            tiers.append((top0, D0))
            d0 = ndimage.distance_transform_edt(top0)
            top1 = ((d0 + pn2 * 8) > 20) & np.roll(ndimage.binary_erosion(top0, iterations=6), -D1, axis=0)
            top1 = ndimage.binary_opening(top1, iterations=6)
            lb1, n1 = ndimage.label(top1)
            if n1:
                top1 = lb1 == (1 + int(np.argmax(ndimage.sum(top1, lb1, range(1, n1 + 1)))))
                if top1.sum() >= 1400:
                    tiers.append((top1, D1))
        for tier, (top, drop) in enumerate(tiers):
            low = np.roll(top, drop, axis=0) | np.roll(np.roll(top, drop // 2, axis=0), 3, axis=1)
            cliff = low & ~top
            # rampes : la falaise s'ouvre à un ou deux endroits, avec une pente et un sentier (pas d'effet mur)
            ramp = np.zeros((H, W), bool)
            ramp_paths = []
            edge_c = np.argwhere(cliff & np.roll(top, 1, axis=0) & (np.abs(xx - seeds[i][1]) < 60))
            nr_ = (2 if top.sum() > 3000 else 1) if tier == 0 else 1
            chosen = []
            for _ in range(200):
                if len(chosen) >= nr_ or not len(edge_c):
                    break
                y0, x0 = edge_c[rnd.randrange(len(edge_c))]
                if all(abs(x0 - c[1]) > 40 for c in chosen):
                    chosen.append((y0, x0))
            for y0, x0 in chosen:
                rm = (yy >= y0 - 1) & (yy <= y0 + drop + 3) & (np.abs(xx - x0) <= 9 + (yy - y0) * 0.45)
                ramp |= rm & (cliff | (low & ~top))
                ramp_paths.append((y0, x0))
            cliff &= ~ramp
            ramp_all |= ramp
            shadow = np.roll(np.roll(top | cliff, 7, axis=0), 6, axis=1) & ~top & ~cliff & ~ramp
            img[shadow] *= 0.55
            depth = np.clip(ndimage.distance_transform_edt(~top) / drop, 0, 1)[..., None]
            # falaise : haut éclairé, pied sombre, colonnes verticales, liseré sombre au pied
            cc = (rock_dark * (0.95 - 0.55 * depth)) * stripes
            img = np.where(cliff[..., None], cc, img)
            foot_ = cliff & ~np.roll(cliff, -2, axis=0)
            img[foot_] *= 0.6
            t = rock_top * (1.0 + 0.07 * tier) * (1 + (blot - 0.5) * 0.12)
            img = np.where(top[..., None], t * (1 + tex[..., None] * 0.22), img)
            rim = top & ~ndimage.binary_erosion(top, iterations=2) & ~np.roll(top, -3, axis=0)
            img[rim] = img[rim] * 0.5 + C(236, 230, 214) * 0.5
            if ramp.any():
                fall = np.clip((yy - 0) * 0 + 0, 0, 1)
                slope_c = rock_top * 0.82
                img[ramp] = slope_c * (1 + tex[ramp][..., None] * 0.25)
                ed = ramp & ~ndimage.binary_erosion(ramp, iterations=1)
                img[ed] *= 0.8
                for y0, x0 in ramp_paths:                 # sentier qui descend en lacet
                    for yq in range(y0 - 14, y0 + drop + 16):
                        xq = int(x0 + math.sin((yq - y0) * 0.35) * 2.5)
                        if 0 <= yq < H - 1 and 1 <= xq < W - 1:
                            img[yq, xq - 1:xq + 2] = img[yq, xq - 1:xq + 2] * 0.3 + C(184, 160, 128) * 0.7
            cliff_all |= cliff
            plateau_tops.append(top)
            if tier == 0 and res[i] == "fer":
                # affleurement de fer : sol taché de rouille autour d'un centre, coulures sur la falaise en dessous
                dt_ = ndimage.distance_transform_edt(top)
                cy0, cx0 = np.unravel_index(int(np.argmax(dt_)), dt_.shape)
                rr_ = np.hypot(yy - cy0, xx - cx0) + (fbm(3, 30, 0.5, 90 + i) - 0.5) * 22
                stain = np.clip((40 - rr_) / 16, 0, 1) * (top | cliff)
                img = img * (1 - 0.55 * stain[..., None]) + C(118, 58, 44) * 0.55 * stain[..., None]
                streak = cliff & (np.abs(xx - cx0) < 34) & (np.sin(xx * 1.9 + yy * 0.15) > 0.2)
                img[streak] = img[streak] * 0.45 + C(160, 74, 40) * 0.55
                fer_tops.append((cy0, cx0, top))

# ---------------------------------------------------------------- argilières (état sauvage)
# Thomas, 2026-12-16 : « elle a juste les trous de flotte avant aménagement ». Quelques trous d'eau boueuse aux berges
# d'argile rouge, des flaques et des traces de pas. (Une fois la carrière construite : gradins, strates, déblais.)
pit_mask = np.zeros((H, W), bool)
heaps = []
pr = random.Random(SEED + 50)
for i in range(NR):
    if rb[i] != "argile":
        continue
    dm = ndimage.distance_transform_edt(region == i)
    cand_p = np.argwhere(dm > 16)
    holes = []
    for _ in range(300):
        if len(holes) >= 5 or not len(cand_p):
            break
        y, x = cand_p[pr.randrange(len(cand_p))]
        rad = pr.uniform(6, 13) if holes else pr.uniform(12, 17)
        if all((y - a) ** 2 + (x - b) ** 2 > (rad + rb_ + 8) ** 2 for a, b, rb_ in holes) and dm[y, x] > rad + 6:
            holes.append((y, x, rad))
    for k, (py, px, rad) in enumerate(holes):
        rq = np.hypot((yy - py) / 0.8, xx - px) + (fbm(3, 10, 0.5, 120 + i * 7 + k) - 0.5) * rad * 1.1
        pm = (rq < rad) & (region == i)
        if pm.sum() < 30:
            continue
        pit_mask |= pm
        bank_ = ndimage.binary_dilation(pm, iterations=4) & ~pm
        img[bank_] = img[bank_] * 0.35 + C(150, 86, 62) * 0.65 * (1 + tex[bank_][..., None] * 0.3)
        din = ndimage.distance_transform_edt(pm)
        deep = np.clip(din / 6, 0, 1)[..., None]
        mud = C(110, 92, 70) * (1 - deep) + (P["eau"] * 0.6 + C(90, 84, 60) * 0.4) * deep
        img[pm] = mud[pm]
        sh = pm & np.roll(np.roll(~pm, 3, axis=0), 2, axis=1)
        img[sh] *= 0.7
        for _ in range(2):
            a1 = pr.random() * 6.28
            heaps.append((py + math.sin(a1) * (rad + 6), px + math.cos(a1) * (rad + 7), pr.uniform(1.5, 2.5)))

# ---------------------------------------------------------------- hiver : neige au sol (moins sur les falaises)
if SAISON == "hiver":
    snow = np.clip(0.78 + (fbm(4, 18, 0.55, 140) - 0.5) * 0.7, 0.35, 0.95) * land
    snow = np.where(cliff_all, snow * 0.35, snow)
    snow = np.where(pit_mask, snow * 0.5, snow)
    sc = NEIGE * (1 + tex[..., None] * 0.08)
    img = img * (1 - snow[..., None]) + sc * snow[..., None]

# ---------------------------------------------------------------- lacs
def lacs(rbx):
    lake = np.zeros((H, W), bool)
    lake_region = np.zeros((H, W), bool)
    for i in range(NR):
        if rbx[i] != "lac":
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
    return lake, lake_region


lake, lake_region = lacs(rb)
# tracé des rivières : toujours d'après les lacs de base (une variation qui assèche un lac garde la rivière qui le traversait)
lake_r, lake_region_r = lacs(rb_base) if rb_base != rb else (lake, lake_region)

# ---------------------------------------------------------------- rivières sur les frontières (fleuve est → ouest, affluent nord → sud)
S = 3
bs = ndimage.binary_dilation(border, iterations=1)[::S, ::S]
ls = land[::S, ::S]
lks = lake_r[::S, ::S]
lrs = lake_region_r[::S, ::S]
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
# une variation peut assécher l'amont d'une rivière, de sa source au premier lac (Thomas, 2026-12-21 22 h 07 :
# « retire la douve autour de la montagne » de la carrière, mission 4) : "sans_amont": ["est"] dans src/data/cartes.json
SANS_AMONT = _json.load(open("src/data/cartes.json"))[_carte]["variations"][_num].get("sans_amont", []) if VARIATION else []
for _k, _nom in enumerate(("est", "nord")):
    if _nom in SANS_AMONT and paths[_k]:
        _i0 = next((i for i, (y, x) in enumerate(paths[_k]) if lks[y, x]), 0)
        paths[_k] = paths[_k][_i0:]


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
        # rivières nettement élargies (Thomas, 2026-12-16 : la frontière du territoire doit se lire par-dessus)
        w = (14 + 14 * i / len(pp)) if main else 11
        rd.line([pp[i], pp[i + 1]], fill=255, width=int(w))
        rd.ellipse([pp[i][0] - w / 2, pp[i][1] - w / 2, pp[i][0] + w / 2, pp[i][1] + w / 2], fill=255)
        bd.line([pp[i], pp[i + 1]], fill=255, width=int(w + 12))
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
# hiver : lacs gelés, sauf une bande d'eau libre le long des rives
ice = np.zeros((H, W))
if SAISON == "hiver":
    lin = ndimage.distance_transform_edt(lake)
    ice = ndimage.gaussian_filter(((lin + (fbm(3, 40, 0.5, 150) - 0.5) * 6) > 7).astype(float), 1.2)
    hr = random.Random(SEED + 155)
    inner = np.argwhere(lin > 16)
    for _ in range(max(2, len(inner) // 900)):
        if not len(inner):
            break
        y, x = inner[hr.randrange(len(inner))]
        hole = np.hypot(yy - y, xx - x) < hr.uniform(3.5, 6)
        ice = np.where(hole, 0, ice)
    ice = ndimage.gaussian_filter(ice, 0.8)
    icecol = C(168, 184, 208) * (1 + (fbm(3, 50, 0.5, 151)[..., None] - 0.5) * 0.25)
    wcol = wcol * (1 - ice[..., None]) + icecol * ice[..., None]
img = img * (1 - water[..., None]) + wcol * water[..., None]

# ---------------------------------------------------------------- routes (Thomas, 2026-12-16 : « Ajoute des routes »)
# Chemins de terre qui relient le cœur des cases (sauf lacs et landes maudites), par l'arbre le plus court, plus
# quelques boucles. Ils contournent les lacs, montent sur les plateaux par les rampes, évitent les bois quand ils le
# peuvent, et passent les rivières là où il le faut : chaque passage devient un pont.
RS = 2
rim_all = np.zeros((H, W), bool)
for top_ in plateau_tops:
    rim_all |= top_ & ~ndimage.binary_erosion(top_, iterations=2)
barrier = (cliff_all | rim_all) & ~ndimage.binary_dilation(ramp_all, iterations=4)
cost = np.ones((H, W))
cost += 0.8 * fbm(3, 20, 0.5, 95)                     # un peu de bruit : des chemins qui serpentent doucement
cost += 2.6 * fbm(2, 70, 0.5, 96)                     # v14 : grandes ondulations (« des routes plus sinueuses »)
cost += 2.5 * (wgt["bois"] > 0.5)
cost += 1.2 * (wgt["montagne"] > 0.5)
cost += 6.0 * (wgt["landes"] > 0.5)
cost += 18.0 * (riv > 0.4)  # rivieres deux fois plus larges : meme cout de traversee
cost[lake | ~land | barrier | ndimage.binary_dilation(pit_mask, iterations=3)] = 1e6
# ponts au milieu des frontières (Thomas, 2026-12-21 : « récentre les ponts au milieu ») : chaque route ne franchit une
# rivière qu'à l'un de ces passages, au point milieu de la frontière entre les deux cases
PASSAGES = [(38, 7), (18, 27), (10, 20), (1, 25)]
MILIEUX = {}
_gue = np.zeros((H, W), bool)
for pa, pb in PASSAGES:
    bord_ = ndimage.binary_dilation(region == pa, iterations=3) & ndimage.binary_dilation(region == pb, iterations=3) & land
    fr = bord_ & (riv > 0.3)
    if not fr.any():
        continue
    pts_ = np.argwhere(bord_).astype(float)          # le milieu de toute la frontière, pas seulement de sa partie en eau
    c0 = pts_.mean(0)
    axe_ = np.linalg.svd(pts_ - c0, full_matrices=False)[2][0]
    proj = (pts_ - c0) @ axe_
    m0 = pts_[int(np.argsort(proj)[len(proj) // 2])]
    pr_ = np.argwhere(fr).astype(float)
    milieu = pr_[int(np.argmin(np.hypot(pr_[:, 0] - m0[0], pr_[:, 1] - m0[1])))]
    MILIEUX[(pa, pb)] = (int(milieu[0]), int(milieu[1]))
    _gue |= np.hypot(yy - milieu[0], xx - milieu[1]) < 10
cost[(riv > 0.3) & ~_gue] = 1e6
# pont sur le chenal entre les lacs 43 et 8, de la case 11 à la case 36 (Thomas, 2026-12-22 : « un mur d'eau sur la partie
# supérieure sans pouvoir passer à travers ; rajouter un pont pour explorer de l'autre côté ») : là où le chenal est le
# plus étroit ; la route le franchit, le jeu relie les deux rives (src/render/carte.ts, ponts sur un lac)
PONTS_CHENAL = []
_c11, _c36 = ndimage.center_of_mass(region == 11), ndimage.center_of_mass(region == 36)
_eau = lake | (riv > 0.3)
_best = None
for _y in range(int(min(_c11[0], _c36[0])) - 60, int(max(_c11[0], _c36[0])) + 60):
    _xs = np.flatnonzero(_eau[_y, int(_c11[1]):int(_c36[1])]) + int(_c11[1])
    if not len(_xs):
        continue
    for _r in np.split(_xs, np.flatnonzero(np.diff(_xs) > 1) + 1):
        _g, _d = _r[0] - 1, _r[-1] + 1
        if region[_y, _g - 4] == 11 and region[_y, _d + 4] == 36 and (_best is None or len(_r) < _best[2] - _best[1]):
            _best = (_y, int(_r[0]), int(_r[-1]))
if _best:
    _y, _xa, _xb = _best
    PONTS_CHENAL.append(((_xa + _xb) / 2, _y, 0.0, (_xb - _xa) / 2 + 9))
    cost[_y - 3:_y + 4, _xa - 6:_xb + 7] = 1.0
    MILIEUX[(11, 36)] = (_y, int((_xa + _xb) / 2))
print("pont du chenal", PONTS_CHENAL)
cs = cost[::RS, ::RS].copy()
# les sorties de carte sont au bord de l'île : la côte elle-même doit rester franchissable
cs[(coast_d[::RS, ::RS] > 0) & (coast_d[::RS, ::RS] < 6) & (cs >= 1e5) & ~lake[::RS, ::RS] & (riv[::RS, ::RS] < 0.3)] = 3
# v13 (Thomas : « davantage de logique dans le tracé, voire en faire moins ; ils doivent quitter la carte à plusieurs
# endroits ») : deux grands axes qui traversent l'île d'un bord à l'autre et s'en vont sous les nuages, puis quelques
# embranchements courts vers les ressources (plateaux, argilières, prés), rattachés au point de route le plus proche.
def coast_point(ty, tx):
    cp = np.argwhere((coast_d > 1) & (coast_d < 4) & ~lake & (riv < 0.2))
    k = int(np.argmin((cp[:, 0] - ty) ** 2 + (cp[:, 1] - tx) ** 2))
    return int(cp[k, 0]) // RS, int(cp[k, 1]) // RS
exits = [coast_point(H * 0.42, 0), coast_point(H * 0.58, W), coast_point(0, W * 0.38), coast_point(H, W * 0.62)]
road_lines = []
exit_px = []
def meandre(pts, amp=4.5, lam=48.0):
    """Ondule le tracé de part et d'autre (amplitude nulle aux deux bouts), en restant sur terre ferme."""
    out = []
    s_ = 0.0
    ph = random.Random(len(pts)).uniform(0, 6.28)
    for k in range(len(pts)):
        a, b = pts[max(0, k - 3)], pts[min(len(pts) - 1, k + 3)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        n_ = math.hypot(dx, dy) or 1
        if k:
            s_ += math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])
        taper = min(1.0, k / 25, (len(pts) - 1 - k) / 25)
        off = amp * taper * (math.sin(s_ / lam * 6.283 + ph) + 0.4 * math.sin(s_ / (lam * 0.43) * 6.283 + ph * 2))
        x_, y_ = pts[k][0] - dy / n_ * off, pts[k][1] + dx / n_ * off
        yi, xi = min(H - 1, max(0, int(y_))), min(W - 1, max(0, int(x_)))
        out.append((x_, y_) if cost[yi, xi] < 1e5 and riv[yi, xi] < 0.3 else pts[k])
    return smooth(out, 4)
def add_path(path):
    pts = meandre(smooth([(x * RS + 0.5, y * RS + 0.5) for y, x in path], 12))
    road_lines.append(pts)
    for y, x in path:
        cs[y, x] = min(cs[y, x], 0.3)
for a_, b_ in ((exits[0], exits[1]), (exits[2], exits[3])):
    path, c_ = route_through_array(cs, a_, b_, fully_connected=True, geometric=True)
    if c_ < 1e5:
        add_path(path)
for e_ in exits:
    exit_px.append((e_[1] * RS, e_[0] * RS))
# embranchements : vers le cœur des cases à ressource « lourde », s'ils ne sont pas déjà près d'une route
targets = [i for i in range(NR) if rb[i] in ("montagne", "argile")] + [i for i in range(NR) if rb[i] == "pre"][::2]
for i in targets:
    dmi = ndimage.distance_transform_edt(region == i)
    cy_, cx_ = np.unravel_index(int(np.argmax(dmi)), dmi.shape)
    c0 = (cy_ // RS, cx_ // RS)
    on_road = np.argwhere(cs <= 0.3)
    if not len(on_road) or np.min((on_road[:, 0] - c0[0]) ** 2 + (on_road[:, 1] - c0[1]) ** 2) < (30 / RS) ** 2:
        continue
    m = MCP_Geometric(cs, fully_connected=True)
    costs, _ = m.find_costs([c0])
    k = int(np.argmin(costs[on_road[:, 0], on_road[:, 1]]))
    if costs[on_road[k, 0], on_road[k, 1]] > 400:
        continue
    add_path(m.traceback(tuple(on_road[k])))
# ponts ajoutés (Thomas, 2026-12-21 : plus de barques en 0.0.318 ; le fil TROUPES a choisi les deux passages qui
# raccourcissent le plus les trajets) : une route franchit la rivière entre ces cases, au milieu de leur frontière,
# jamais au coin de trois cases ni au débouché d'un lac, là où la brume d'une case voisine cacherait le pont
PONTS_AJOUTES = PASSAGES + [(11, 36)]   # chaque passage relie les routes des deux rives
for pa, pb in PONTS_AJOUTES:
    if (pa, pb) not in MILIEUX:
        continue
    by, bx = MILIEUX[(pa, pb)]
    cs2 = cs.copy()
    riv_s = riv[::RS, ::RS] > 0.3
    pres = np.hypot(np.arange(cs2.shape[0])[:, None] - by / RS, np.arange(cs2.shape[1])[None, :] - bx / RS) < 16 / RS
    cs2[riv_s & ~pres] = 1e6
    cs2[pres & riv_s] = 2
    m = MCP_Geometric(cs2, fully_connected=True)
    costs_, _ = m.find_costs([(int(by) // RS, int(bx) // RS)])
    moities = []
    for s_ in (pa, pb):   # de chaque rive, jusqu'à la route la plus proche dans la case (ou son cœur s'il n'y en a pas)
        cibles = [(int(y) // RS, int(x) // RS) for ln in road_lines for x, y in ln[::2] if region[min(H - 1, int(y)), min(W - 1, int(x))] == s_]
        if not cibles:
            dmi = ndimage.distance_transform_edt(region == s_)
            cy_, cx_ = np.unravel_index(int(np.argmax(dmi)), dmi.shape)
            cibles = [(cy_ // RS, cx_ // RS)]
        moities.append(m.traceback(min(cibles, key=lambda c: costs_[c])))
    add_path(moities[0][::-1] + moities[1][1:])
if VARIATION:
    # même tracé que la carte de base : les pistes des bâtiments, les ponts et les routes du jeu restent valables
    _rp = _json.load(open("art/export/routes_peintes.json"))
    road_lines = [[tuple(p) for p in l] for l in _rp["routes"]]
    exit_px = [tuple(p) for p in _rp["sorties"]]
    # un lac asséché (Thomas, 2026-12-19 18 h 03 : « la tuile 4 en friche, avec juste le ruisseau qui passe avec un pont ») :
    # un chemin court traverse la rivière au plus près du cœur de la case ; le pont se pose de lui-même plus bas
    for i in range(NR):
        if rb_base[i] != "lac" or rb[i] == "lac":
            continue
        m = region == i
        dm = ndimage.distance_transform_edt(m)
        cy0, cx0 = np.unravel_index(int(np.argmax(dm)), dm.shape)
        best = None
        for ln in lines:
            for k in range(1, len(ln) - 1):
                x, y = ln[k]
                if not m[min(H - 1, int(y)), min(W - 1, int(x))]:
                    continue
                dd = math.hypot(x - cx0, y - cy0)
                if best is None or dd < best[0]:
                    best = (dd, x, y, ln[k + 1][0] - ln[k - 1][0], ln[k + 1][1] - ln[k - 1][1])
        if best:
            _, x, y, tx, ty = best
            nn = math.hypot(tx, ty) or 1
            ux, uy = -ty / nn, tx / nn
            road_lines.append([(x + ux * t, y + uy * t) for t in range(-40, 41, 4)])
elif DECOUV == "brouillard" and SAISON == "ete":
    _json.dump({"routes": [[[round(x, 2), round(y, 2)] for x, y in l] for l in road_lines], "sorties": [[float(x), float(y)] for x, y in exit_px]},
               open("art/export/routes_peintes.json", "w"))
rm_ = Image.new("L", (W, H), 0)
rdw = ImageDraw.Draw(rm_)
for pts in road_lines:
    # une seule largeur de route partout, la même que les chemins des bâtiments (Thomas, 2026-12-17 : « uniformiser »)
    rdw.line(pts, fill=255, width=3, joint="curve")
# chaque sortie se prolonge vers le large, sous les nuages (la route quitte la carte)
for ex_, ey_ in exit_px:
    d0 = np.array([ex_ - W / 2, ey_ - H / 2])
    d0 = d0 / np.linalg.norm(d0)
    rdw.line([(ex_, ey_), (ex_ + d0[0] * 60, ey_ + d0[1] * 60)], fill=255, width=3)
road = ndimage.gaussian_filter(np.asarray(rm_) / 255.0, 0.7) * (riv < 0.3) * ~lake
road_zone = ndimage.binary_dilation(np.asarray(rm_) > 0, iterations=2)
# terre battue plus brune, bord plus sombre : une route ne se confond jamais avec une frontière (Thomas, 2026-12-17)
rc_ = {"ete": C(150, 118, 82), "automne": C(140, 108, 74), "hiver": C(132, 116, 108), "printemps": C(146, 118, 84)}[SAISON]
edge_r = np.clip(ndimage.gaussian_filter(road, 1.2) - road, 0, 1)[..., None]
img = img * (1 - 0.6 * edge_r)
img = img * (1 - 0.8 * road[..., None]) + rc_ * (1 + tex[..., None] * 0.3) * 0.8 * road[..., None]
# ponts : là où une route croise une rivière
road_bridges = []
for pts in road_lines:
    inside = False
    run = []
    for k, (x, y) in enumerate(pts):
        w_ = riv[min(H - 1, int(y)), min(W - 1, int(x))] > 0.3
        if w_:
            run.append(k)
        elif run:
            k0, k1 = run[0], run[-1]
            (xa, ya), (xb, yb) = pts[max(0, k0 - 2)], pts[min(len(pts) - 1, k1 + 2)]
            xm, ym = pts[(k0 + k1) // 2]
            if all(math.hypot(xm - u, ym - v) > 14 for u, v, _, _ in road_bridges):
                road_bridges.append((xm, ym, math.atan2(yb - ya, xb - xa), math.hypot(xb - xa, yb - ya) / 2 + 2))
            run = []
road_bridges = [b_ for b_ in road_bridges if all(math.hypot(b_[0] - u, b_[1] - v) > 20 for u, v, _, _ in PONTS_CHENAL)] + PONTS_CHENAL

# relief léger, le même partout
hs = ndimage.gaussian_filter(fbm(4, 6, 0.5, 8), 2)
gy, gx = np.gradient(hs)
img *= np.clip(1 + (-gx - gy) * 140, 0.85, 1.15)[..., None]
img *= (1 + tex * 0.18)[..., None] * P["lumiere"]
shore = (coast_d > 0) & (coast_d < 4)
img[shore] = img[shore] * 0.6 + C(200, 192, 150) * 0.4
img = np.clip(img, 0, 255)
out = Image.fromarray(img.astype(np.uint8)).resize((W * SC, H * SC), Image.BICUBIC)
d = ScaledDraw(out)

# ---------------------------------------------------------------- décor (un même dessin par biome, et transitions par paire)
def ok(y, x):
    return land[y, x] and water[y, x] < 0.05 and bank[y, x] < 0.5 and not cliff_all[y, x] and not pit_zone[y, x] and not road_zone[y, x]


pit_zone = ndimage.binary_dilation(pit_mask, iterations=5)
clearing = np.zeros((H, W), bool)
cr_ = random.Random(SEED + 70)
for i in range(NR):
    if rb[i] != "bois":
        continue
    dm = ndimage.distance_transform_edt(region == i)
    cc_ = np.argwhere(dm > 22)
    for _ in range(cr_.choice((1, 1, 2))):
        if not len(cc_):
            break
        y, x = cc_[cr_.randrange(len(cc_))]
        rq = np.hypot(yy - y, xx - x) + (fbm(2, 16, 0.5, 170 + i) - 0.5) * 14
        clearing |= (rq < cr_.uniform(9, 15)) & (region == i)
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
    pb += wgt["friche"][y, x] * 0.012
    if clearing[y, x]:
        pb *= 0.04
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
# friches : ronces, pierres plates, souches, touffes d'herbe sèche
fp_ = np.argwhere(friche & land)
for k in rnd.sample(range(len(fp_)), min(1300, len(fp_))):
    y, x = fp_[k]
    if ok(y, x):
        q = rnd.random()
        items.append((y, x, "touffe" if q < 0.62 else ("caillou", rnd.uniform(1.0, 2.0)) if q < 0.78 else "ronce" if q < 0.9 else "souche"))
# argilières : tas de déblais autour des carrières
pits = heaps
for y, x, r in heaps:                                       # mottes d'argile au bord des trous
    if 0 <= int(y) < H and 0 <= int(x) < W and land[int(y), int(x)] and not pit_mask[int(y), int(x)]:
        items.append((int(y), int(x), ("deblais", r)))
# fer : roches sombres de minerai au centre de la tache de rouille
for cy0, cx0, top in fer_tops:
    for _ in range(16):
        y, x = cy0 + rnd.randint(-16, 16), cx0 + rnd.randint(-22, 22)
        if top[y, x]:
            items.append((y, x, ("minerai", rnd.uniform(3.0, 5.5))))
# roseaux autour des lacs
ring = ndimage.binary_dilation(lake, iterations=6) & ~ndimage.binary_dilation(lake, iterations=1)
rp = np.argwhere(ring)
for k in rnd.sample(range(len(rp)), min(500, len(rp))):
    y, x = rp[k]
    items.append((y, x, "roseau"))
# élevage : un enclos de piquets (décalé du picto) et quelques vaches qui paissent, dedans et autour.
# RETIRÉ du décor peint (Thomas, 2026-12-16 soir : « on ne devrait pas avoir d'enclos sur les layouts ») :
# l'enclos et le bétail viennent seulement du bâtiment Élevage construit. Remettre True pour les revoir.
ENCLOS_PEINTS = False
cow_rnd = random.Random(SEED + 90)
for i in range(NR):
    if not ENCLOS_PEINTS or res[i] != "elevage":
        continue
    dm = ndimage.distance_transform_edt((region == i) & ~road_zone & (water < 0.05))
    py0, px0 = np.unravel_index(int(np.argmax(dm)), dm.shape)
    rad = float(min(24, dm[py0, px0] * 0.55))
    cand = np.argwhere(dm > rad + 4)
    far = [tuple(c) for c in cand if (c[0] - py0) ** 2 + (c[1] - px0) ** 2 > 18 ** 2]
    cy0, cx0 = far[cow_rnd.randrange(len(far))] if far else (py0, px0)
    n = 11
    ang0 = cow_rnd.uniform(0, 6.28)
    pts = []
    for k in range(n):
        a = ang0 + k * 6.283 / n
        rk = rad * cow_rnd.uniform(0.85, 1.1)
        pts.append((cx0 + math.cos(a) * rk * 1.25, cy0 + math.sin(a) * rk * 0.85))
    gate = cow_rnd.randrange(n)
    for k in range(n):
        if k == gate:
            continue
        a, b = pts[k], pts[(k + 1) % n]
        items.append((int(max(a[1], b[1])), int(a[0]), ("cloture", a, b)))
    for _ in range(cow_rnd.randint(6, 9)):
        for _t in range(30):
            a = cow_rnd.uniform(0, 6.28)
            rk = rad * cow_rnd.uniform(0.0, 0.75) if cow_rnd.random() < 0.75 else rad * cow_rnd.uniform(1.3, 1.9)
            x, y = int(cx0 + math.cos(a) * rk * 1.2), int(cy0 + math.sin(a) * rk * 0.8)
            if 0 <= x < W and 0 <= y < H and region[y, x] == i and ok(y, x):
                items.append((y, x, ("vache", cow_rnd.random() < 0.6, cow_rnd.choice((-1, 1)))))
                break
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


def bare(x, y, r, col):
    """Arbre nu (hiver) vu de dessus : branches en étoile, fines, avec un peu de neige."""
    n = 5 + rs.randint(0, 2)
    a0 = rs.random() * 6.28
    d.ellipse([x - r * 0.5 + 2, y - r * 0.5 + 3, x + r * 0.5 + 2, y + r * 0.5 + 3], fill=(40, 44, 70, 60))
    for j in range(n):
        a = a0 + j * 6.283 / n + rs.uniform(-0.3, 0.3)
        ex, ey = x + math.cos(a) * r * 1.05, y + math.sin(a) * r * 1.05
        d.line([(x, y), (ex, ey)], fill=col, width=1)
        d.line([((x + ex) / 2, (y + ey) / 2), ((x + ex) / 2 + math.cos(a + 0.8) * r * 0.4, (y + ey) / 2 + math.sin(a + 0.8) * r * 0.4)], fill=col, width=1)
    d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=col)


ZONE_SAPIN = fbm(3, 5, 0.5, 300)


def sapin(x, y, r, f):
    """Sapin vu de trois quarts : trois étages de triangles, côté gauche éclairé (lune au nord-ouest), ombre floue,
    neige sur les étages en hiver."""
    h, w = r * 2.9, r * 1.15
    d.ellipse([x - w * 0.6 + 2, y - r * 0.3 + 1, x + w * 1.4 + 3, y + r * 0.6 + 2], fill=(8, 14, 20, 80))
    clair = jit((ta[0] + 34, ta[1] + 58, ta[2] + 44), f)
    sombre = jit((ta[0] - 4, ta[1] + 2, ta[2] + 6), f * 0.8)
    d.line([(x, y + 1), (x, y - h * 0.15)], fill=(46, 34, 30), width=1)
    for t in range(3):
        yb = y - t * h * 0.26
        top = yb - h * 0.46
        hw = w * (1 - t * 0.24)
        d.polygon([(x - hw, yb), (x, top), (x, yb)], fill=clair)
        d.polygon([(x, top), (x + hw, yb), (x, yb)], fill=sombre)
        if SAISON == "hiver":
            d.polygon([(x - hw * 0.55, yb - h * 0.2), (x, top), (x - hw * 0.1, yb - h * 0.12)], fill=(226, 232, 246))


def tree(x, y, r, wild=1.0):
    """Trois essences, chacune avec sa teinte un peu au hasard : feuillu, conifère, bouleau. Selon la saison :
    automne = feuillus roux, dorés ou rouges ; hiver = feuillus et bouleaux nus, conifères poudrés de neige ;
    printemps = feuillages tendres et quelques arbres en fleurs. Les tirages de rnd sont les mêmes à chaque saison."""
    k = rnd.random()
    f = rnd.uniform(0.86, 1.14)
    hue = rnd.uniform(-10, 10)
    # sapins (Thomas, 2026-12-21 : ceux de la carte du jour, « partout ») : un bruit à grande échelle décide, par zone,
    # si le bois est surtout en sapins, en feuillus ou mélangé
    z = ZONE_SAPIN[min(H - 1, max(0, int(y))), min(W - 1, max(0, int(x)))]
    pc = 0.85 if z > 0.56 else 0.08 if z < 0.44 else 0.4
    if k < pc:
        sapin(x, y, r, f)
        return
    k = 0.55 * (k - pc) / (1 - pc) if (k - pc) / (1 - pc) < 0.85 else 0.9
    if k < 0.55:                                     # feuillu : touffe ronde, parfois deux lobes
        lobe = rnd.random() < 0.4
        ox = rnd.choice((-1, 1)) * r * 0.6 if lobe else 0
        if SAISON == "hiver":
            if rs.random() < 0.55:
                bare(x, y, r, (70, 60, 70))
                if rs.random() < 0.5:                    # un peu de neige accrochée aux branches
                    for _ in range(4):
                        a_ = rs.random() * 6.28
                        d.ellipse([x + math.cos(a_) * r * 0.5 - 1, y + math.sin(a_) * r * 0.5 - 1.6, x + math.cos(a_) * r * 0.5 + 1, y + math.sin(a_) * r * 0.5 + 0.2], fill=(226, 232, 244))
                return
            # v15 (Thomas : « applique de la neige sur le dessus de certains arbres ») : houppier sombre, coiffé de neige
            a, b_ = jit((58, 58, 64), f), jit((74, 72, 78), f)
            d.ellipse([x - r + 2, y - r + 3, x + r + 2, y + r + 3], fill=(30, 34, 60, 90))
            d.ellipse([x - r, y - r, x + r, y + r], fill=a)
            d.ellipse([x - r * 0.8, y - r * 0.9, x + r * 0.6, y + r * 0.5], fill=b_)
            # C239 (Thomas, 2026-12-19 : les « demi-cercles à plat » ne sont pas élégants) : la neige se pose en
            # paquets arrondis sur le haut du houppier, côté éclairé, sans bord droit
            for _ in range(3 + rs.randint(0, 2)):
                a_ = math.pi * rs.uniform(1.05, 1.75)
                rr = r * rs.uniform(0.28, 0.42)
                px_, py_ = x + math.cos(a_) * r * 0.5, y + math.sin(a_) * r * 0.5
                d.ellipse([px_ - rr, py_ - rr * 0.8, px_ + rr, py_ + rr * 0.8], fill=(220, 226, 240))
            d.ellipse([x - r * 0.48, y - r * 0.78, x - r * 0.02, y - r * 0.44], fill=(244, 248, 255))
            return
        if SAISON == "automne":
            base = AUTOMNE[rs.randrange(len(AUTOMNE))] if rs.random() < 0.8 else (96, 104, 60)
            a, b_, c = jit(base, f * 0.6), jit(base, f * 0.72), jit(base, f * 0.84)
        elif SAISON == "printemps" and rs.random() < 0.08:
            fl = rs.choice(((206, 160, 186), (224, 222, 234), (232, 196, 210)))
            a, b_, c = jit(fl, f * 0.6), jit(fl, f * 0.82), jit(fl, f * 1.0)
        else:
            a, b_, c = jit(ta, f), jit(tb, f), jit((tc[0] + hue, tc[1], tc[2] - hue), f)
        d.ellipse([x - r + 2, y - r + 3, x + r + 2, y + r + 3], fill=(8, 14, 12, 90))
        d.ellipse([x - r, y - r, x + r, y + r], fill=a)
        if lobe:
            d.ellipse([x + ox - r * 0.7, y - r * 0.9, x + ox + r * 0.7, y + r * 0.4], fill=a)
        d.ellipse([x - r * 0.8, y - r * 0.9, x + r * 0.6, y + r * 0.5], fill=b_)
        d.ellipse([x - r * 0.55, y - r * 0.75, x - r * 0.05, y - r * 0.25], fill=c)
    elif k < 0.88:                                   # conifère : étoile sombre à pointes, vue de dessus
        r *= 0.95
        rot = rnd.random() * 6.28
        a, b_ = jit((ta[0] - 4, ta[1] + 2, ta[2] + 6), f * 0.9), jit((tb[0] - 6, tb[1], tb[2] + 8), f * 0.92)
        n = 7
        pts_o = [(x + 2 + math.cos(rot + i * 6.283 / n) * r * (1.15 if i % 2 == 0 else 0.75), y + 3 + math.sin(rot + i * 6.283 / n) * r * (1.15 if i % 2 == 0 else 0.75)) for i in range(n * 2)]
        d.polygon(pts_o, fill=(8, 14, 12, 90))
        pts = [(x + math.cos(rot + i * 3.1416 / n) * r * (1.15 if i % 2 == 0 else 0.7), y + math.sin(rot + i * 3.1416 / n) * r * (1.15 if i % 2 == 0 else 0.7)) for i in range(n * 2)]
        d.polygon(pts, fill=a)
        pts2 = [(x - r * 0.15 + (px - x) * 0.55, y - r * 0.2 + (py - y) * 0.55) for px, py in pts]
        d.polygon(pts2, fill=b_)
        if SAISON == "hiver":                       # neige sur le dessus, côté éclairé
            pts3 = [(x - r * 0.3 + (px - x) * 0.55, y - r * 0.45 + (py - y) * 0.5) for px, py in pts]
            d.polygon(pts3, fill=(214, 222, 240))
            d.ellipse([x - r * 0.45, y - r * 0.75, x + r * 0.05, y - r * 0.35], fill=(242, 246, 255))
        else:
            d.ellipse([x - r * 0.2, y - r * 0.3, x + r * 0.05, y - r * 0.05], fill=jit(tc, f * 0.9))
    else:                                            # bouleau : petit, clair, tronc blanc visible
        r *= 0.75
        if SAISON == "hiver":
            bare(x, y, r * 1.1, (150, 146, 160))
            return
        light = jit((tc[0] + 16, tc[1] + 18, tc[2] + 4), f)
        main_ = jit(tb, f * 1.1)
        if SAISON == "automne":
            main_, light = jit((176, 140, 50), f * 0.8), jit((214, 178, 70), f)
        d.ellipse([x - r + 1.5, y - r + 2.5, x + r + 1.5, y + r + 2.5], fill=(8, 14, 12, 80))
        d.ellipse([x - r, y - r, x + r, y + r], fill=main_)
        d.ellipse([x - r * 0.75, y - r * 0.8, x + r * 0.4, y + r * 0.3], fill=light)
        d.line([(x + r * 0.25, y + r * 0.45), (x + r * 0.45, y + r * 1.0)], fill=(176, 172, 168), width=1)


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
    if isinstance(kind, tuple) and kind[0] == "cloture":
        (ax_, ay_), (bx_, by_) = kind[1], kind[2]
        wood = (112, 84, 58) if SAISON != "hiver" else (96, 76, 62)
        d.line([(ax_ + 0.6, ay_ + 0.8), (bx_ + 0.6, by_ + 0.8)], fill=(20, 16, 10, 90), width=1)
        d.line([(ax_, ay_ - 1.6), (bx_, by_ - 1.6)], fill=wood, width=1)
        d.line([(ax_, ay_ - 0.6), (bx_, by_ - 0.6)], fill=wood, width=1)
        steps = max(1, int(math.hypot(bx_ - ax_, by_ - ay_) / 3.5))
        for t in range(steps + 1):
            px_, py_ = ax_ + (bx_ - ax_) * t / steps, ay_ + (by_ - ay_) * t / steps
            d.line([(px_, py_ + 0.4), (px_, py_ - 2.6)], fill=(86, 62, 42), width=1)
        continue
    if isinstance(kind, tuple) and kind[0] == "vache":
        pie, sens = kind[1], kind[2]
        body = (236, 230, 218) if pie else (128, 82, 52)
        dark = (40, 34, 34) if pie else (88, 54, 34)
        d.ellipse([x - 3.2, y + 0.6, x + 3.6, y + 2.6], fill=(14, 18, 10, 90))       # ombre
        for lx in (-2.0, -0.8, 1.2, 2.2):                                         # pattes
            d.line([(x + lx, y), (x + lx, y + 1.8)], fill=dark, width=1)
        d.ellipse([x - 3.0, y - 2.4, x + 3.0, y + 0.8], fill=body)                 # corps
        if pie:
            d.ellipse([x - 1.6, y - 2.0, x + 0.4, y - 0.4], fill=dark)
            d.ellipse([x + 1.0, y - 1.4, x + 2.2, y - 0.2], fill=dark)
        hx = x + sens * 3.4
        d.ellipse([hx - 1.4, y - 2.0, hx + 1.4, y + 0.2], fill=body if not pie else (226, 220, 208))
        d.point((hx + sens * 0.9, y - 0.8), fill=(60, 40, 40))
        d.line([(hx - 0.8, y - 2.0), (hx - 1.2, y - 2.8)], fill=(220, 210, 190), width=1)
        d.line([(hx + 0.8, y - 2.0), (hx + 1.2, y - 2.8)], fill=(220, 210, 190), width=1)
        continue
    if kind == "arbre":
        tree(x, y, rnd.uniform(3.0, 5.6))
    elif kind == "mort":
        c = (44, 30, 40)
        d.line([(x, y), (x, y - 8)], fill=c, width=2)
        d.line([(x, y - 5), (x - 3, y - 9)], fill=c)
        d.line([(x, y - 4), (x + 3, y - 8)], fill=c)
    elif kind == "pierre":
        d.polygon([(x - 2, y + 2), (x - 1, y - 7), (x + 2, y - 8), (x + 3, y + 2)], fill=(120, 110, 118), outline=(50, 44, 50))
    elif kind == "ronce":
        rc = (46, 50, 40) if SAISON != "automne" else (74, 46, 34)
        for _ in range(3):
            a0 = rnd.random() * 6.28
            ex, ey = x + math.cos(a0) * 2.2, y + math.sin(a0) * 1.6
            if SAISON != "hiver":
                d.ellipse([ex - 1.6, ey - 1.2, ex + 1.6, ey + 1.2], fill=rc + (210,))
            else:
                d.line([(x, y), (ex, ey)], fill=(70, 60, 66, 200))
    elif isinstance(kind, tuple) and kind[0] == "caillou":
        r = kind[1]
        d.ellipse([x - r + 1, y - r * 0.6 + 1.5, x + r + 1, y + r * 0.6 + 1.5], fill=(10, 8, 16, 80))
        d.ellipse([x - r, y - r * 0.65, x + r, y + r * 0.55], fill=(108, 104, 104) if SAISON != "hiver" else (190, 198, 216))
    elif kind == "touffe":                       # touffe d'herbe sèche, en éventail
        tcol = {"ete": (170, 156, 104), "automne": (176, 130, 74), "hiver": (184, 176, 160), "printemps": (150, 160, 100)}[SAISON]
        sh_ = rnd.uniform(2.5, 4.2)
        for a in (-0.6, -0.25, 0.1, 0.45):
            d.line([(x, y), (x + math.sin(a) * sh_, y - math.cos(a) * sh_)], fill=tcol + (220,), width=0.5)
        d.line([(x - 1.5, y + 0.5), (x + 1.5, y + 0.5)], fill=(40, 34, 30, 120), width=0.5)
    elif kind == "souche":
        d.ellipse([x - 2.5 + 1, y - 2 + 1.5, x + 2.5 + 1, y + 2 + 1.5], fill=(10, 8, 16, 90))
        d.ellipse([x - 2.5, y - 2, x + 2.5, y + 2], fill=(92, 74, 62))
        d.ellipse([x - 1.5, y - 1.2, x + 1.5, y + 1.2], fill=(150, 126, 96))
    elif isinstance(kind, tuple) and kind[0] == "deblais":
        r = kind[1]
        d.ellipse([x - r + 2, y - r * 0.6 + 2.5, x + r + 2, y + r * 0.6 + 2.5], fill=(10, 8, 16, 100))
        d.ellipse([x - r, y - r * 0.65, x + r, y + r * 0.6], fill=(108, 70, 56))
        d.ellipse([x - r * 0.75, y - r * 0.6, x + r * 0.35, y + r * 0.15], fill=(136, 90, 68))
        if SAISON == "hiver":
            d.ellipse([x - r * 0.6, y - r * 0.6, x + r * 0.2, y], fill=(206, 214, 234))
    elif isinstance(kind, tuple) and kind[0] == "minerai":
        r = kind[1]
        n_ = 5
        a0 = rnd.random() * 6.28
        pts = [(x + math.cos(a0 + j * 6.283 / n_) * r * (0.75 + 0.35 * ((j * 7) % 3) / 2), y + math.sin(a0 + j * 6.283 / n_) * r * 0.8) for j in range(n_)]
        d.polygon([(px + 1.5, py + 2) for px, py in pts], fill=(10, 6, 10, 120))
        d.polygon(pts, fill=(58, 40, 46))
        d.polygon([pts[0], pts[1], (x, y)], fill=(150, 70, 48))
        d.polygon([pts[2], pts[3], (x, y)], fill=(40, 28, 34))
        d.point((x - 1, y - 1), fill=(255, 170, 110))
    elif isinstance(kind, tuple) and kind[0] == "fosse":
        r = kind[1]
        ag = P["argile"]
        rim_c = tuple(int(v * 0.6) for v in ag[0])
        floor = tuple(int(v * 0.85) for v in ag[1])
        d.ellipse([x - r - 1, y - r * 0.7 - 1, x + r + 1, y + r * 0.7 + 1], fill=rim_c)
        d.ellipse([x - r + 1, y - r * 0.7 + 2, x + r - 1, y + r * 0.7], fill=floor)
        for k2 in range(2):                                       # paliers taillés
            yy2 = y - r * 0.35 + k2 * r * 0.3
            d.line([(x - r * 0.7, yy2), (x + r * 0.6, yy2)], fill=rim_c, width=1)
        d.ellipse([x - r * 0.35, y + r * 0.1, x + r * 0.3, y + r * 0.45], fill=tuple(int(v) for v in P["eau_clair"]))
    elif kind == "buisson":
        r = rnd.uniform(2.0, 2.8)
        b1, b2 = tb, tc
        if SAISON == "automne":
            b1, b2 = (110, 62, 34), (160, 96, 44)
        elif SAISON == "hiver":
            b1, b2 = (70, 62, 70), (200, 206, 226)
        d.ellipse([x - r + 1, y - r + 2, x + r + 1, y + r + 2], fill=(10, 16, 10, 80))
        d.ellipse([x - r, y - r, x + r, y + r], fill=b1)
        d.ellipse([x - r * 0.6, y - r * 0.7, x, y - r * 0.1], fill=b2)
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
        d.line([(x, y), (x + rnd.choice((-1, 0, 1)), y - 5)], fill=(150, 150, 90, 200) if SAISON in ("ete", "printemps") else (168, 150, 110, 200))
    else:
        peak(x, y, kind[1])

# herbe et bruyère
for _ in range(70000):
    x, y = rnd.randrange(W), rnd.randrange(H)
    if not ok(y, x):
        continue
    if wgt["pre"][y, x] > 0.5 or wgt["friche"][y, x] > 0.5:
        fr_ = wgt["friche"][y, x] > 0.5
        if rnd.random() < 0.01:
            if SAISON != "hiver" and not fr_:
                d.point((x, y), fill=(240, 224, 130))
        else:
            c = tuple(int(v) for v in (P["herbe"] if not fr_ else P["friche"][1] * 1.15))
            sx_ = rnd.choice((-1, 1))
            if SAISON != "hiver" and (not fr_ or rs.random() < 0.35):
                d.line([(x, y), (x + sx_, y - 3)], fill=c + (90,))
            if SAISON == "printemps" and not fr_ and rs.random() < 0.09:     # fleurs des prés
                fc = rs.choice(((236, 226, 150), (240, 240, 246), (214, 150, 196), (160, 140, 220), (240, 180, 120)))
                d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=fc)
    elif wgt["landes"][y, x] > 0.5:
        d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(160, 96, 140, 130) if rnd.random() < 0.6 else (70, 48, 60, 130))

# l'eau repasse par-dessus le décor : un fleuve n'est jamais recouvert par les arbres ou les falaises
arr0 = np.asarray(out).astype(float)
wa = np.clip(U(water) * 1.15, 0, 1)[..., None]
wcol2 = U(wcol)
arr0 = arr0 * (1 - wa) + wcol2 * wa
# reflet clair au milieu du fleuve
glint = (np.asarray(wm).astype(float) / 255.0) * ~ndimage.binary_dilation(lake, iterations=4)
glint = U(np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(glint > 0.5, iterations=2).astype(float), 1.0) * 0.35, 0, 0.35))[..., None]
arr0 = arr0 * (1 - glint) + P["eau_clair"] * 1.15 * glint
out = Image.fromarray(np.clip(arr0, 0, 255).astype(np.uint8))
d = ScaledDraw(out)

# ponts
def bridge(x, y, ang, half):
    """Pont de bois : tablier de planches, garde-corps sur poteaux, piles dans l'eau, ombre sur l'eau."""
    ca, sa = math.cos(ang), math.sin(ang)
    px, py = -sa, ca
    def pt(u, v):
        return (x + ca * u + px * v, y + sa * u + py * v)
    wood, dark, light = (112, 82, 58), (58, 40, 32), (150, 116, 82)
    if SAISON == "hiver":
        light = (206, 214, 234)
    d.polygon([pt(-half + 2, -2), pt(half + 2, -2), pt(half + 3, 8), pt(-half + 3, 8)], fill=(8, 10, 24, 110))
    for u in (-half * 0.45, half * 0.45):                        # piles
        q = pt(u, 0)
        d.ellipse([q[0] - 2, q[1] - 2, q[0] + 2, q[1] + 2], fill=dark)
    d.polygon([pt(-half - 1, -4.5), pt(half + 1, -4.5), pt(half + 1, 4.5), pt(-half - 1, 4.5)], fill=wood)
    k = -half
    while k < half:                                              # planches
        d.line([pt(k, -4.2), pt(k, 4.2)], fill=dark, width=0.5)
        k += 2.2
    d.line([pt(-half - 1, -1.2), pt(half + 1, -1.2)], fill=light + (90,), width=0.5)
    for v in (-5, 5):                                            # garde-corps et poteaux
        d.line([pt(-half - 1, v), pt(half + 1, v)], fill=dark, width=1.5)
        for u in (-half - 1, -half / 3, half / 3, half + 1):
            q = pt(u, v)
            d.ellipse([q[0] - 1.1, q[1] - 1.1, q[0] + 1.1, q[1] + 1.1], fill=light)


for x, y, ang, half in road_bridges:
    bridge(x, y, ang, max(6, half))

# hiver : fissures dans la glace des lacs
if SAISON == "hiver":
    ip = np.argwhere(ice > 0.9)
    cr = random.Random(SEED + 160)
    for _ in range(min(60, len(ip) // 200)):
        y, x = ip[cr.randrange(len(ip))]
        a = cr.random() * 6.28
        pts = [(x, y)]
        for _ in range(cr.randint(3, 8)):
            a += cr.uniform(-0.7, 0.7)
            nx2, ny2 = pts[-1][0] + math.cos(a) * 4, pts[-1][1] + math.sin(a) * 4
            if not (0 <= int(ny2) < H and 0 <= int(nx2) < W) or ice[int(ny2), int(nx2)] < 0.9:
                break
            pts.append((nx2, ny2))
        if len(pts) > 1:
            d.line(pts, fill=(236, 242, 252, 150), width=1)

# lumière : occlusion au pied des bois et des falaises, clair de lune venant du nord-ouest
arr = np.asarray(out).astype(float)
tall = (wgt["bois"] > 0.5) | cliff_all
occl = np.clip(ndimage.gaussian_filter(tall.astype(float), 5) - tall, 0, 1)
arr *= U(1 - 0.22 * occl * land)[..., None]
moon = 1.07 - 0.14 * (nx + ny + 2) / 4
arr *= U(moon)[..., None]
out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))

# frontières
arr = np.asarray(out).astype(float)
e = ndimage.gaussian_filter(border.astype(float), 0.7) * (1 - water)
e = U(e)
arr = arr * (1 - 0.38 * e[..., None]) + P["frontiere"] * 0.38 * e[..., None]
# le sol 2x pour la démo ; l'aperçu (avec nuages) continue en 1280 × 720
sol_2x = arr.copy()
sol_2x[U(~land) > 0.5] = P["nuage_ombre"] * 0.85
arr = np.asarray(Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)).astype(float)

# ---------------------------------------------------------------- nuages : hors carte et sur les cases pas encore découvertes
outside = ~land
dist_out = ndimage.distance_transform_edt(outside)
# champ de nuages réaliste : bruit fractal déformé, bords effilochés
g1, g2 = fbm(3, 4, 0.5, 81) - 0.5, fbm(3, 4, 0.5, 82) - 0.5
cy_, cx_ = np.clip(yy + g1 * 120, 0, H - 1).astype(int), np.clip(xx + g2 * 120, 0, W - 1).astype(int)
cn = fbm(6, 4, 0.58, 83)[cy_, cx_]
detail = fbm(3, 48, 0.5, 84) - 0.5
# cases non découvertes : à l'est, loin du point de départ (ouest)
hidden = np.zeros((H, W), bool)
if DECOUV == "brouillard":
    for i in range(NR):
        if seeds[i][1] > W * 0.58:
            hidden |= region == i
# un seul champ de nuages pour le hors-carte et les cases cachées : pas de bord entre les deux
cov_mask = outside | hidden
cover = ndimage.gaussian_filter(cov_mask.astype(float), 9)
core = ndimage.gaussian_filter(cov_mask.astype(float), 16) > 0.97
cover_in = hidden.astype(float)
dens = np.clip(cover * 1.5 - 0.35 + (cn - 0.5) * 0.9 + detail * 0.25, 0, 1)
dens = ndimage.gaussian_filter(dens, 1.2)
sol_brut = arr.copy()
sol_brut[outside] = P["nuage_ombre"] * 0.85
# ombre des nuages sur le sol (décalée vers le sud-est)
shadow_c = np.roll(np.roll(dens, 14, axis=0), 12, axis=1)
arr *= (1 - 0.35 * shadow_c * land)[..., None]
arr[outside] = P["nuage_ombre"] * (0.85 + (cn[outside] - 0.5) * 0.3)[..., None]
# éclairage du nuage : plus clair au nord-ouest de chaque masse
gy_, gx_ = np.gradient(ndimage.gaussian_filter(dens, 6))
lit = np.clip(0.55 + (gy_ + gx_) * -40 + dens * 0.35, 0, 1)[..., None]
ccol = P["nuage_ombre"] * (1 - lit) + P["nuage"] * lit
# opacité : cœur presque opaque, bords translucides, légers trous dans les nuages intérieurs
alpha = np.clip((dens - 0.08) * 1.7, 0, 1)
alpha = np.maximum(alpha, core.astype(float))           # aussi opaque sur les cases cachées que hors carte
alpha = ndimage.gaussian_filter(alpha, 1.0)[..., None]
sol = arr.copy()
arr = arr * (1 - alpha) + ccol * alpha
def finish(a):
    if P["teinte"] is not None:
        a = a * 0.86 + P["teinte"] * 0.14
    vig = np.clip(1 - 0.25 * (nx ** 2 + ny ** 2) ** 1.5, 0.7, 1)
    return np.clip(a * vig[..., None], 0, 255)


arr = finish(arr)
if VARIATION:
    vig2 = U(np.clip(1 - 0.25 * (nx ** 2 + ny ** 2) ** 1.5, 0.7, 1))
    s2 = sol_2x * 0.86 + P["teinte"] * 0.14 if P["teinte"] is not None else sol_2x
    Image.fromarray(np.clip(s2 * vig2[..., None], 0, 255).astype(np.uint8)).save(f"{VAR_DIR}carte_sol_{SAISON}.webp", quality=80, method=6)
    if SAISON == "ete":
        _base = {f["id"]: f for f in _json.load(open("art/export/regions.json"))}
        _json.dump([{**_base[i], "biome": rb[i], "ressource": res[i]} for i in range(NR)], open(f"{VAR_DIR}regions.json", "w"), ensure_ascii=False, indent=0)
        if SANS_AMONT or (rb_base != rb and any(rb_base[i] == "lac" or rb[i] == "lac" for i in range(NR) if rb_base[i] != rb[i])):
            # l'eau change (lac asséché ou creusé) : masque de l'eau et ponts propres à la variation
            Image.fromarray((np.clip(water, 0, 1) * 255).astype(np.uint8), "L").save(f"{VAR_DIR}carte_eau.png", optimize=True)
            _json.dump([[round(x, 1), round(y, 1)] for x, y, _, _ in road_bridges], open(f"{VAR_DIR}ponts.json", "w"))
    if SAISON == "hiver" and (SANS_AMONT or rb_base != rb) and (SANS_AMONT or any(rb_base[i] == "lac" or rb[i] == "lac" for i in range(NR) if rb_base[i] != rb[i])):
        Image.fromarray((np.clip(ice, 0, 1) * 255).astype(np.uint8), "L").save(f"{VAR_DIR}carte_glace.png", optimize=True)
    print("variation", VARIATION, SAISON, {k: rb.count(k) for k in BIOMES})
    sys.exit(0)
Image.fromarray(arr.astype(np.uint8)).save(f"art/carte_v15_{DECOUV}_{SAISON}.png")
if DECOUV == "brouillard":
    import os
    os.makedirs("art/export", exist_ok=True)
    vig2 = U(np.clip(1 - 0.25 * (nx ** 2 + ny ** 2) ** 1.5, 0.7, 1))
    s2 = sol_2x * 0.86 + P["teinte"] * 0.14 if P["teinte"] is not None else sol_2x
    Image.fromarray(np.clip(s2 * vig2[..., None], 0, 255).astype(np.uint8)).save(f"art/export/carte_sol_{SAISON}.webp", quality=80, method=6)
    if SAISON == "hiver":
        Image.fromarray((np.clip(ice, 0, 1) * 255).astype(np.uint8), "L").save("art/export/carte_glace.png", optimize=True)
if DECOUV == "brouillard" and SAISON == "ete":
    import os
    os.makedirs("art/export", exist_ok=True)
    # calques pour le brouillard calculé en direct dans la démo (explorer / cacher une case) :
    # sol sans ombre de nuage, texture des nuages (couleur seule), bruit des nuages, masque de l'eau
    gy2, gx2 = np.gradient(ndimage.gaussian_filter(fbm(6, 4, 0.58, 83)[cy_, cx_], 6))
    lit2 = np.clip(0.62 + (gy2 + gx2) * -25 + (cn - 0.5) * 1.1 + detail * 0.3, 0, 1)[..., None]
    tex_c = P["nuage_ombre"] * (1 - lit2) + P["nuage"] * lit2
    Image.fromarray(finish(tex_c).astype(np.uint8)).save("art/export/nuages_texture.webp", quality=85)
    bruit = np.clip(0.5 + (cn - 0.5) * 0.9 + detail * 0.25, 0, 1)
    Image.fromarray((bruit * 255).astype(np.uint8), "L").save("art/export/nuages_bruit.png", optimize=True)
    Image.fromarray((np.clip(water, 0, 1) * 255).astype(np.uint8), "L").save("art/export/carte_eau.png", optimize=True)
    for old in ("carte_nuages.webp", "carte_sol.webp"):
        if os.path.exists("art/export/" + old):
            os.remove("art/export/" + old)
    # régions pour la démo : identifiant + 1 dans chaque pixel (0 hors de l'île), et une fiche par région
    import json
    Image.fromarray((region + 1).astype(np.uint8), "L").save("art/export/regions.png", optimize=True)
    fiches = []
    for i in range(NR):
        dm = ndimage.distance_transform_edt(region == i)
        py_, px_ = np.unravel_index(int(np.argmax(dm)), dm.shape)
        fiches.append({"id": i, "biome": rb[i], "ressource": res[i], "x": int(px_), "y": int(py_), "cachee": bool(hidden[py_, px_])})
    json.dump(fiches, open("art/export/regions.json", "w"), ensure_ascii=False, indent=0)
    # ponts des routes (v0.0.12) : ils relient deux cases séparées par une rivière
    json.dump([[round(x, 1), round(y, 1)] for x, y, _, _ in road_bridges], open("art/export/ponts.json", "w"))
reliés = sum(1 for j in range(1, nl + 1) if any(ndimage.binary_dilation(ndimage.label(lake)[0] == j, iterations=12)[int(y), int(x)] for ln in lines for x, y in ln[::3]))
print("v15", DECOUV, SAISON, "routes", len(road_lines), "ponts", len(road_bridges), "vides %.0f%%" % (empty_share * 100), "fer", len(fer_tops), "fosses", len(pits), "régions", NR, count, "lacs", nl, "traversés par une rivière", reliés)
