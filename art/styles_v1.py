"""Planche de styles v1 : la même région dessinée de trois façons, pour choisir le style de Dark Moon.

    python3 art/styles_v1.py   → art/styles_v1.png

A : stylisé (aplats doux)   B : pixel art   C : gravure à l'encre
La région est générée à partir d'une graine (même graine, même carte).
"""
import math
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

SEED = 7
GW, GH = 18, 27          # grille de la région (portrait)
PW, PH = 360, 540        # taille d'un panneau
CELL = PW // GW          # 20 px

rng = random.Random(SEED)


def noise_grid(scale, octave_seed):
    r = random.Random(octave_seed)
    cw, ch = GW // scale + 2, GH // scale + 2
    pts = [[r.random() for _ in range(cw)] for _ in range(ch)]

    def at(x, y):
        fx, fy = x / scale, y / scale
        x0, y0 = int(fx), int(fy)
        tx, ty = fx - x0, fy - y0
        tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
        a = pts[y0][x0] * (1 - tx) + pts[y0][x0 + 1] * tx
        b = pts[y0 + 1][x0] * (1 - tx) + pts[y0 + 1][x0 + 1] * tx
        return a * (1 - ty) + b * ty
    return at


h1, h2, m1 = noise_grid(6, SEED), noise_grid(3, SEED + 1), noise_grid(4, SEED + 2)
height = [[0.0] * GW for _ in range(GH)]
moist = [[0.0] * GW for _ in range(GH)]
for y in range(GH):
    for x in range(GW):
        # montagnes au nord, terres basses au sud
        height[y][x] = 0.4 * h1(x, y) + 0.2 * h2(x, y) + 0.75 * (1 - y / GH) - 0.2
        moist[y][x] = m1(x, y)

# biomes : eau, marais, plaine, forêt, montagne
biome = [[""] * GW for _ in range(GH)]
for y in range(GH):
    for x in range(GW):
        h, m = height[y][x], moist[y][x]
        if h > 0.66:
            b = "montagne"
        elif h < 0.2:
            b = "eau"
        elif h < 0.3 and m > 0.45:
            b = "marais"
        elif m > 0.52:
            b = "foret"
        else:
            b = "plaine"
        biome[y][x] = b

# rivière : de la montagne la plus haute, on descend vers le plus bas voisin
# la source est dans les montagnes du nord, loin des bords ; la rivière descend vers le sud en serpentant
src = [(x, y) for y in range(GH) for x in range(3, GW - 3) if biome[y][x] == "montagne"]
x, y = max(src, key=lambda p: height[p[1]][p[0]]) if src else (GW // 2, 1)
river = []
rr = random.Random(SEED + 5)
while y < GH and len(river) < 120:
    river.append((x, y))
    if biome[y][x] == "eau" and len(river) > 6:
        break
    if rr.random() < 0.45 and 2 <= x + (d := rr.choice((-1, 1))) <= GW - 3 and (x + d, y) not in river:
        x += d
    else:
        y += 1
river = [p for p in river if p[1] < GH]
plains = [(x, y) for y in range(GH) for x in range(1, GW - 1) if biome[y][x] == "plaine" and all((x + a, y + b) not in river for a in (-1, 0, 1) for b in (-1, 0, 1))]
rng.shuffle(plains)
village = next(p for p in plains if any(abs(p[0] - a) + abs(p[1] - b) == 2 for a, b in river))
ruins = next(p for p in plains if p != village and abs(p[0] - village[0]) + abs(p[1] - village[1]) > 9)
keep = next(p for p in plains if p not in (village, ruins) and abs(p[0] - ruins[0]) + abs(p[1] - ruins[1]) > 5 and abs(p[0] - village[0]) + abs(p[1] - village[1]) > 6 and p != ruins)


def center(x, y):
    return x * CELL + CELL // 2, y * CELL + CELL // 2


def river_line(k=CELL, off=0.5):
    """La rivière lissée (moyenne glissante), en pixels."""
    pts = [((x + off) * k, (y + off) * k) for x, y in river]
    for _ in range(3):
        pts = [pts[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(pts, pts[1:], pts[2:])] + [pts[-1]]
    return pts

# ---------------------------------------------------------------- A : stylisé
def style_a():
    pal = {"eau": (46, 64, 102), "marais": (70, 84, 72), "plaine": (108, 112, 92), "foret": (50, 74, 62), "montagne": (96, 92, 108)}
    im = Image.new("RGB", (PW, PH), (20, 18, 30))
    d = ImageDraw.Draw(im)
    for y in range(GH):
        for x in range(GW):
            c = pal[biome[y][x]]
            v = int((height[y][x] - 0.5) * 30)
            d.rectangle([x * CELL, y * CELL, x * CELL + CELL, y * CELL + CELL], fill=tuple(max(0, min(255, k + v)) for k in c))
    im = im.filter(ImageFilter.GaussianBlur(5))
    d = ImageDraw.Draw(im)
    d.line(river_line(), fill=(70, 96, 140), width=6, joint="curve")
    r = random.Random(1)
    for y in range(GH):
        for x in range(GW):
            cx, cy = center(x, y)
            if biome[y][x] == "foret":
                for _ in range(2):
                    ox, oy = cx + r.randint(-6, 6), cy + r.randint(-6, 6)
                    d.ellipse([ox - 6, oy - 7, ox + 6, oy + 5], fill=(34, 56, 48))
                    d.ellipse([ox - 4, oy - 6, ox + 2, oy - 1], fill=(62, 92, 74))
            elif biome[y][x] == "montagne" and (x + y) % 2 == 0:
                d.polygon([(cx - 13, cy + 9), (cx, cy - 13), (cx + 13, cy + 9)], fill=(120, 116, 134))
                d.polygon([(cx, cy - 13), (cx + 13, cy + 9), (cx + 2, cy + 9)], fill=(82, 78, 98))
                d.polygon([(cx - 4, cy - 6), (cx, cy - 13), (cx + 4, cy - 6)], fill=(214, 214, 226))
            elif biome[y][x] == "marais" and r.random() < 0.6:
                for k in range(3):
                    d.line([cx - 5 + k * 5, cy + 4, cx - 6 + k * 5, cy - 4], fill=(120, 134, 96), width=1)
    vx, vy = center(*village)
    for ox, oy in ((-10, 2), (6, -6), (8, 8), (-2, -10)):
        d.rectangle([vx + ox - 5, vy + oy - 2, vx + ox + 5, vy + oy + 6], fill=(150, 120, 90))
        d.polygon([(vx + ox - 7, vy + oy - 2), (vx + ox, vy + oy - 9), (vx + ox + 7, vy + oy - 2)], fill=(120, 54, 48))
        d.rectangle([vx + ox - 1, vy + oy + 1, vx + ox + 1, vy + oy + 3], fill=(250, 200, 110))
    kx, ky = center(*keep)
    d.rectangle([kx - 10, ky - 12, kx + 10, ky + 10], fill=(132, 126, 140))
    for i in range(-10, 11, 6):
        d.rectangle([kx + i, ky - 16, kx + i + 3, ky - 12], fill=(132, 126, 140))
    d.rectangle([kx - 3, ky + 2, kx + 3, ky + 10], fill=(40, 34, 44))
    rx, ry = center(*ruins)
    for ox, h in ((-8, 12), (-1, 7), (6, 14)):
        d.rectangle([rx + ox, ry + 8 - h, rx + ox + 4, ry + 8], fill=(104, 100, 112))
    # voile de nuit et lune noire
    over = Image.new("RGBA", (PW, PH), (0, 0, 0, 0))
    od = ImageDraw.Draw(over)
    for i in range(140):
        od.rectangle([0, i, PW, i + 1], fill=(14, 10, 30, int(170 * (1 - i / 140))))
    im = Image.alpha_composite(im.convert("RGBA"), over)
    d = ImageDraw.Draw(im)
    d.ellipse([PW - 92, 22, PW - 32, 82], fill=(210, 204, 230))
    d.ellipse([PW - 89, 25, PW - 35, 79], fill=(24, 20, 40))
    return im.convert("RGB")

# ---------------------------------------------------------------- B : pixel art
def style_b():
    S = 4                       # 1 pixel d'art = 4 px à l'écran
    W, H = PW // S, PH // S     # 90 × 135
    pal = {"eau": [(28, 40, 74), (36, 52, 92)], "marais": [(52, 62, 50), (66, 78, 58)], "plaine": [(84, 88, 64), (98, 100, 72)],
           "foret": [(30, 52, 42), (40, 66, 50)], "montagne": [(78, 74, 92), (96, 92, 110)]}
    im = Image.new("RGB", (W, H))
    px = im.load()
    for y in range(H):
        for x in range(W):
            gx, gy = min(GW - 1, x * GW // W), min(GH - 1, y * GH // H)
            c = pal[biome[gy][gx]]
            px[x, y] = c[(x + y) % 2 if (x * 7 + y * 3) % 5 == 0 else 0]
    d = ImageDraw.Draw(im)
    k = W / GW
    d.line(river_line(k), fill=(58, 84, 130), width=2)
    r = random.Random(2)
    for y in range(GH):
        for x in range(GW):
            cx, cy = int((x + .5) * k), int((y + .5) * k)
            if biome[y][x] == "foret":
                ox, oy = cx + r.randint(-1, 1), cy
                d.polygon([(ox - 2, oy + 1), (ox, oy - 3), (ox + 2, oy + 1)], fill=(22, 40, 34))
                px[ox, oy - 2] = (70, 104, 76)
                px[ox, oy + 2] = (60, 40, 30)
            elif biome[y][x] == "montagne" and (x + y) % 2 == 0:
                d.polygon([(cx - 4, cy + 2), (cx, cy - 3), (cx + 4, cy + 2)], fill=(110, 106, 124))
                px[cx, cy - 3] = (220, 220, 232)
                d.line([(cx, cy - 2), (cx + 3, cy + 2)], fill=(64, 60, 80))
            elif biome[y][x] == "marais" and (x * y) % 3 == 0:
                px[cx, cy] = (110, 126, 84)
                px[cx + 1, cy - 1] = (110, 126, 84)
    vx, vy = int((village[0] + .5) * k), int((village[1] + .5) * k)
    for ox, oy in ((-3, 0), (2, -2), (2, 2)):
        d.rectangle([vx + ox - 1, vy + oy, vx + ox + 1, vy + oy + 1], fill=(140, 112, 84))
        d.line([(vx + ox - 2, vy + oy - 1), (vx + ox + 2, vy + oy - 1)], fill=(124, 50, 44))
        px[vx + ox, vy + oy + 1] = (250, 200, 100)
    kx, ky = int((keep[0] + .5) * k), int((keep[1] + .5) * k)
    d.rectangle([kx - 3, ky - 3, kx + 3, ky + 3], fill=(122, 118, 132))
    for i in (-3, -1, 1, 3):
        px[kx + i, ky - 4] = (122, 118, 132)
    px[kx, ky + 2] = (30, 26, 36)
    rx, ry = int((ruins[0] + .5) * k), int((ruins[1] + .5) * k)
    for ox, h in ((-2, 3), (0, 1), (2, 4)):
        d.line([(rx + ox, ry + 2 - h), (rx + ox, ry + 2)], fill=(100, 96, 108))
    for y in range(30):
        for x in range(W):
            if (x + y) % 2 == 0 and y < 30 - (x * 13 % 7) - 10:
                r0, g0, b0 = px[x, y]
                px[x, y] = (r0 // 2 + 6, g0 // 2 + 4, b0 // 2 + 16)
    d.ellipse([W - 22, 6, W - 8, 20], fill=(206, 200, 228))
    d.ellipse([W - 21, 7, W - 9, 19], fill=(22, 18, 36))
    return im.resize((PW, PH), Image.NEAREST)

# ---------------------------------------------------------------- C : gravure
def style_c():
    paper, ink, red = (226, 214, 186), (40, 30, 26), (140, 36, 30)
    im = Image.new("RGB", (PW, PH), paper)
    d = ImageDraw.Draw(im)
    r = random.Random(3)
    for _ in range(2500):
        x, y = r.randrange(PW), r.randrange(PH)
        d.point((x, y), fill=(210, 196, 166))
    for y in range(GH):
        for x in range(GW):
            b = biome[y][x]
            x0, y0 = x * CELL, y * CELL
            cx, cy = center(x, y)
            if b == "eau":
                for k in range(3, CELL, 5):
                    d.line([(x0, y0 + k), (x0 + CELL, y0 + k)], fill=(120, 106, 90), width=1)
            elif b == "marais":
                for _ in range(5):
                    px_, py_ = x0 + r.randrange(CELL), y0 + r.randrange(CELL)
                    d.line([(px_, py_), (px_, py_ - 3)], fill=ink)
            elif b == "foret":
                for _ in range(2):
                    ox, oy = cx + r.randint(-5, 5), cy + r.randint(-5, 5)
                    d.arc([ox - 5, oy - 8, ox + 5, oy + 2], 180, 360, fill=ink)
                    d.arc([ox - 5, oy - 4, ox + 5, oy + 4], 0, 180, fill=ink)
                    d.line([(ox, oy + 4), (ox, oy + 7)], fill=ink)
            elif b == "montagne" and (x + y) % 2 == 0:
                d.line([(cx - 13, cy + 9), (cx, cy - 13), (cx + 13, cy + 9)], fill=ink, width=2)
                for k in range(0, 12, 3):
                    d.line([(cx + k // 2 + 1, cy - 11 + k * 1.6), (cx + k // 2 + 1 + 5, cy - 11 + k * 1.6 + 4)], fill=ink)
            elif b == "plaine" and r.random() < 0.15:
                d.point((cx, cy), fill=ink)
    pts = river_line()
    d.line(pts, fill=ink, width=3)
    d.line(pts, fill=paper, width=1)
    vx, vy = center(*village)
    for ox, oy in ((-9, 2), (6, -5), (7, 8)):
        d.rectangle([vx + ox - 4, vy + oy - 1, vx + ox + 4, vy + oy + 5], outline=ink)
        d.line([(vx + ox - 6, vy + oy - 1), (vx + ox, vy + oy - 7), (vx + ox + 6, vy + oy - 1)], fill=ink)
    kx, ky = center(*keep)
    d.rectangle([kx - 9, ky - 10, kx + 9, ky + 10], outline=ink, width=2)
    for i in range(-9, 10, 6):
        d.rectangle([kx + i, ky - 14, kx + i + 3, ky - 10], outline=ink)
    d.line([(kx, ky - 14), (kx, ky - 24)], fill=ink)
    d.polygon([(kx, ky - 24), (kx + 8, ky - 21), (kx, ky - 18)], fill=red)
    rx, ry = center(*ruins)
    for ox, h in ((-8, 12), (-1, 7), (6, 14)):
        d.rectangle([rx + ox, ry + 8 - h, rx + ox + 4, ry + 8], outline=ink)
    d.line([(rx - 12, ry + 9), (rx + 14, ry + 9)], fill=ink)
    # cadre et lune
    d.rectangle([6, 6, PW - 7, PH - 7], outline=ink, width=2)
    d.rectangle([11, 11, PW - 12, PH - 12], outline=ink, width=1)
    d.ellipse([PW - 86, 24, PW - 36, 74], fill=ink)
    d.arc([PW - 90, 20, PW - 32, 78], 0, 360, fill=red, width=2)
    return im

# ---------------------------------------------------------------- planche
def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


panels = [("A — stylisé", style_a()), ("B — pixel art", style_b()), ("C — gravure à l'encre", style_c())]
M, TOP = 24, 64
sheet = Image.new("RGB", (M + len(panels) * (PW + M), TOP + PH + 70), (14, 12, 18))
sd = ImageDraw.Draw(sheet)
sd.text((M, 20), "Dark Moon — styles v1 : la même région, trois façons de la dessiner", font=font(20), fill=(230, 226, 240))
for i, (label, p) in enumerate(panels):
    x = M + i * (PW + M)
    sheet.paste(p, (x, TOP))
    sd.text((x, TOP + PH + 16), label, font=font(22), fill=(230, 226, 240))
sd.text((M, TOP + PH + 48), "Repères : village (toits rouges), donjon, ruines, rivière, forêts, marais, montagnes au nord, lune noire.",
        font=font(13), fill=(150, 144, 166))
sheet.save("art/styles_v1.png")
print("art/styles_v1.png", sheet.size, "village", village, "donjon", keep, "ruines", ruins)
