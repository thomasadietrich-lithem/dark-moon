"""Combat v3 : mêlée éclatée (chaque homme va chercher un adversaire), renforts des deux côtés,
chaos croissant avec le nombre d'escouades, pas de bandeau ; l'escouade vaincue meurt."""
import sys, math, random
import numpy as np
sys.path.insert(0, "/mnt/project-files/troupes/src")
from escouades import Escouade, jauge
from PIL import Image, ImageDraw, ImageFont, ImageFilter
EXP = "/home/user/dark-moon/art/export/"
F = "/usr/share/fonts/truetype/dejavu/"
def sans(s): return ImageFont.truetype(F + "DejaVuSans-Bold.ttf", s)
sol = Image.open(EXP + "carte_sol_ete.webp").convert("RGB")
eau = np.kron(np.array(Image.open(EXP + "carte_eau.png").convert("L")) > 100, np.ones((2, 2), bool))
W, H, k = 960, 600, 2.0
cx, cy = 1320, 1030
X0, Y0 = cx - W / k / 2, cy - H / k / 2
fond = sol.crop((int(X0), int(Y0), int(X0 + W / k), int(Y0 + H / k))).resize((W, H), Image.LANCZOS).convert("RGBA")
def sur_eau(x, y, m=8):
    sx, sy = int(X0 + x / k), int(Y0 + y / k); m = int(m / k)
    if not (0 <= sy < eau.shape[0] and 0 <= sx < eau.shape[1]): return False
    return eau[max(0, sy - m):sy + m + 1, max(0, sx - m):sx + m + 1].any()

COUL = {"bronze": (205, 127, 50), "argent": (205, 210, 220), "or": (240, 196, 70)}
def etoile(d, x, y, r, grade):
    c = COUL[grade]
    pts = [(x + math.cos(-math.pi / 2 + i * math.pi / 5) * (r if i % 2 == 0 else r * .45),
            y + math.sin(-math.pi / 2 + i * math.pi / 5) * (r if i % 2 == 0 else r * .45)) for i in range(10)]
    d.polygon([(px + 1.5, py + 2) for px, py in pts], fill=(10, 6, 16, 200))
    d.polygon(pts, fill=c, outline=tuple(max(0, v - 70) for v in c))

U = 22
FPS, DUREE = 15, 15.5
N = int(FPS * DUREE)
import os
SIM = os.environ.get('SIM')
rng = random.Random(int(os.environ.get('GRAINE', '10')))

class Sq:
    def __init__(s, typ, force, camp, chemin, t0, pv_h, dmg, grade=None):
        s.e = Escouade(typ, force, u=U); s.camp, s.chemin, s.t0 = camp, chemin, t0
        s.pv_h, s.dmg, s.grade = pv_h, dmg, grade
        s.PV = s.pv = s.ghost = s.e.n * pv_h
        s.pos = [None] * s.e.n; s.cible = [None] * s.e.n; s.tc = [0] * s.e.n
        s.morts = {}; s.engage = False; s.t_mort = None; s.ban = None; s.xp = .55
    def ancre(s, t):
        u = max(0, min(1, (t - s.t0) / 2.2)) * (len(s.chemin) - 1)
        i = min(int(u), len(s.chemin) - 2); f = u - i; f = f * f * (3 - 2 * f)
        a, b = s.chemin[i], s.chemin[i + 1]
        return (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)
    def vivants(s): return [i for i in range(s.e.n) if i not in s.morts]

ALL = [Sq("soldats", 2, "allie", [(480, 760), (470, 600), (480, 470), (495, 400)], 0.0, 14, 1.4, "bronze"),
       Sq("morts", 4, "ennemi", [(980, 120), (850, 190), (700, 260), (610, 300)], 0.0, 10, .8),
       Sq("milice", 1, "allie", [(980, 760), (820, 600), (680, 470), (600, 410)], 1.8, 10, 1.0, "bronze"),
       Sq("brigands", 2, "ennemi", [(1010, 330), (870, 320), (730, 320), (640, 320)], 2.6, 11, 1.1)]
CONTACT = (540, 330)

cache = {}
def sprite(sq, i, a=0, mort=None):
    key = (id(sq), i, round(a * 3) if mort is None else None, None if mort is None else round(mort * 4))
    if key not in cache:
        px, py = sq.e.membres[i]
        im, anc = sq.e.rendre(vivants=set() if mort is not None else {i}, decal={i: (-px, -py)},
                              morts={i: mort} if mort is not None else None, attaque={i: a}, porteur=False)
        cache[key] = (im, anc)
    return cache[key]

frames, eau_hits, flottants, etinc = [], 0, [], []
t_chaos = None
prochain = {"allie": 2.6, "ennemi": 2.9}
t_fin = None; t_grade = None
for f in range(N):
    t = f / FPS
    actifs = [q for q in ALL if t >= q.t0 and q.t_mort is None]
    # engagement : une escouade s'engage quand son ancre approche de la mêlée
    for q in actifs:
        if not q.engage and math.dist(q.ancre(t), CONTACT) < 150 and any(o.camp != q.camp and o.engage or o.camp != q.camp and math.dist(o.ancre(t), CONTACT) < 150 for o in actifs):
            q.engage = True
    engages = [q for q in actifs if q.engage]
    camps_ok = {q.camp for q in engages}
    melee = len(camps_ok) == 2 and t_fin is None
    chaos = max(0, len(engages) - 2)           # 0 en duel, +1 par renfort
    if chaos == 2 and t_chaos is None: t_chaos = t
    rayon = 85 + 70 * chaos
    # ---- coups par à-coups (dé caché) ----
    if melee:
        for camp in ("allie", "ennemi"):
            if t < prochain[camp]: continue
            prochain[camp] = t + (.55 + rng.random() * .3) / (1 + .15 * chaos)
            att = [q for q in engages if q.camp == camp]; cib = [q for q in engages if q.camp != camp and q.pv > 0]
            if not cib: continue
            de = rng.randint(1, 6)
            dmg = sum(len(q.vivants()) * q.dmg * (1.1 if q.grade == "argent" else 1.05) for q in att) * de / 3.5 * (1.5 if camp == "allie" else 2.1)
            # les ennemis s'acharnent sur l'escouade la plus faible
            cib.sort(key=lambda q: q.PV if camp == "ennemi" else -q.PV)
            parts = [1 / len(cib)] * len(cib)
            for q, p_ in zip(cib, parts):
                d_ = round(dmg * p_); q.pv = max(0, q.pv - d_)
                c = q.ban or q.ancre(t)
                flottants.append([c[0] + rng.uniform(-30, 30), c[1] + 50, f"-{d_}", (255, 120, 110) if q.camp == "allie" else (255, 236, 200), t, de == 6])
                if q.pv <= 0 and q.t_mort is None: q.t_mort = t
            for _ in range(2 + chaos):
                etinc.append([CONTACT[0] + rng.uniform(-rayon, rayon) * .8, CONTACT[1] + 20 + rng.uniform(-rayon, rayon) * .5, t])
    for q in ALL:
        if t < q.t0: continue
        q.ghost = max(q.pv, q.ghost - 80 / FPS)
        nviv = math.ceil(q.pv / q.pv_h - 1e-6) if q.t_mort is None else 0
        ordre = sorted(range(q.e.n), key=lambda i: (i * 7) % q.e.n)
        for i in ordre[nviv:]: q.morts.setdefault(i, t)
    if t_fin is None and len({q.camp for q in ALL if t >= q.t0 and q.t_mort is None}) == 1 and t > 6.5:
        t_fin = t
        for q in ALL:
            if q.camp == "allie" and q.t_mort is None: t_grade = t + .9
    # ---- déplacements de chaque homme ----
    for q in ALL:
        if t < q.t0: continue
        A = q.ancre(t)
        ennemis = [(o, j) for o in ALL if o.camp != q.camp and t >= o.t0 and o.engage for j in o.vivants() if o.pos[j]]
        for i in q.vivants():
            px, py = q.e.membres[i]
            base = (A[0] + px * U, A[1] + py * U)
            if q.pos[i] is None: q.pos[i] = base
            x, y = q.pos[i]
            if q.engage and melee and ennemis:
                # chaque homme prend une place au hasard dans la zone de mêlée (qui s'élargit avec les renforts)
                if q.cible[i] is None or t > q.tc[i] or q.cible[i][1] in q.cible[i][0].morts:
                    for _ in range(12):
                        an, rr = rng.uniform(0, 2 * math.pi), rayon * math.sqrt(rng.random())
                        spot = (CONTACT[0] + math.cos(an) * rr, CONTACT[1] + math.sin(an) * rr * .6)
                        if not sur_eau(*spot): break
                    q.cible[i] = (*rng.choice(ennemis), spot); q.tc[i] = t + rng.uniform(1.2, 2.6) / (1 + .6 * chaos)
                o, j, spot = q.cible[i]; ox, oy = o.pos[j]
                # se fend vers son adversaire sans quitter sa place
                ddx, ddy = ox - spot[0], oy - spot[1]; dl = math.hypot(ddx, ddy) or 1
                fente = 10 * max(0, math.sin(t * 8 + i * 1.3))
                tx, ty = spot[0] + ddx / dl * fente, spot[1] + ddy / dl * fente
                v = 75
            elif t_fin is not None:      # regroupement autour de l'étendard puis départ
                tx, ty = base; v = 55
            else:
                er = .25
                tx, ty = base[0] + math.sin(t * .9 + i * 2.1) * U * er, base[1] + math.cos(t * 1.1 + i) * U * er * .6
                v = 140
            dx, dy = tx - x, ty - y; L = math.hypot(dx, dy)
            step = min(L, v / FPS)
            if L > .1:
                nx, ny = x + dx / L * step, y + dy / L * step
                hors = not (0 <= nx < W and 0 <= ny < H)
                if hors or not sur_eau(nx, ny): x, y = nx, ny
                else: q.cible[i] = None
            q.pos[i] = (x, y)
            if 0 <= x < W and 0 <= y < H and sur_eau(x, y, 4): eau_hits += 1
        viv = q.vivants()
        if viv:
            mx = sum(q.pos[i][0] for i in viv) / len(viv); my = max(q.pos[i][1] for i in viv)
            recul = -1 if q.camp == "allie" else 1
            cible_ban = (mx + recul * 30, my - 10) if q.engage and melee else (A[0], A[1])
            if t_fin is not None and q.engage: cible_ban = (mx - 6, my - 8)
            if q.ban is None: q.ban = cible_ban
            nb_ = (q.ban[0] + (cible_ban[0] - q.ban[0]) * .12, q.ban[1] + (cible_ban[1] - q.ban[1]) * .12)
            if not (0 <= nb_[0] < W and 0 <= nb_[1] < H) or not sur_eau(*nb_): q.ban = nb_
            if 0 <= q.ban[0] < W and 0 <= q.ban[1] < H and sur_eau(*q.ban, 4): eau_hits += 1
    hommes = [(q, i) for q in ALL if t >= q.t0 for i in q.vivants() if q.pos[i]]
    for a_ in range(len(hommes)):
        qa, ia = hommes[a_]
        for b_ in range(a_ + 1, len(hommes)):
            qb, ib = hommes[b_]
            (xa, ya), (xb, yb) = qa.pos[ia], qb.pos[ib]
            dd = math.hypot(xa - xb, (ya - yb) * 1.4)
            lim = 22 if qa.engage and qb.engage else 0
            if 0 < dd < lim:
                push = (lim - dd) * .25
                ux, uy = (xa - xb) / dd, (ya - yb) / dd
                na, nb = (xa + ux * push, ya + uy * push), (xb - ux * push, yb - uy * push)
                if not sur_eau(*na): qa.pos[ia] = na
                if not sur_eau(*nb): qb.pos[ib] = nb
    # ---- dessin ----
    if SIM: continue
    im = fond.copy()
    items = []
    for q in ALL:
        if t < q.t0: continue
        for i in range(q.e.n):
            if q.pos[i] is None: continue
            if i in q.morts:
                m = min(1, (t - q.morts[i]) / 1.2)
                if m < 1: items.append((q.pos[i][1] - 30, q, i, None, m))
            else:
                a = max(0, math.sin(t * 8 + i * 1.3)) if (q.engage and melee) else 0
                items.append((q.pos[i][1], q, i, a, None))
        if q.ban and (q.t_mort is None or t - q.t_mort < 1.0):
            items.append((q.ban[1] + .5, q, -1, None, None))
    for y, q, i, a, m in sorted(items, key=lambda z: z[0]):
        if i == -1:
            al = 1.0 if q.t_mort is None else max(0.01, 1 - (t - q.t_mort) / 1.0)
            img, (ax, ay) = q.e.rendre(vivants=set(), phase=t * 2.5, porteur_alpha=al)
            im.alpha_composite(img, (int(q.ban[0] - ax), int(q.ban[1] - ay)))
        else:
            img, (ax, ay) = sprite(q, i, a or 0, m)
            im.alpha_composite(img, (int(q.pos[i][0] - ax), int(q.pos[i][1] - ay)))
    d = ImageDraw.Draw(im, "RGBA")
    for e in etinc[:]:
        age = t - e[2]
        if age > .25: etinc.remove(e); continue
        r = 4 + age * 40; a = int(255 * (1 - age / .25))
        d.ellipse([e[0] - r, e[1] - r, e[0] + r, e[1] + r], fill=(255, 240, 200, a // 3))
        for kk in range(4):
            an = kk * math.pi / 2 + e[2] * 7
            d.line([(e[0], e[1]), (e[0] + math.cos(an) * r * 1.4, e[1] + math.sin(an) * r * 1.4)], fill=(255, 230, 150, a), width=2)
    for q in ALL:
        if t < q.t0 or not q.ban: continue
        dead = q.t_mort is not None
        if dead and t - q.t_mort > 1.0: continue
        jx, jy = q.ban[0] + 8, q.ban[1] - q.e.haut() - 28
        jauge(d, jx, jy, 120, q.pv / q.PV, q.ghost / q.PV, q.camp, q.e.n, q.camp == "allie" and q.pv / q.PV < .3)
        if q.grade:
            g = q.grade
            if t_grade and t >= t_grade and not dead: g = "argent"
            etoile(d, jx - 75, jy + 8, 13, g)
            if not dead:
                xp = q.xp if not t_fin else min(1, q.xp + (t - t_fin) / 1.0 * .5)
                d.rounded_rectangle([jx - 60, jy + 20, jx + 60, jy + 25], 2, fill=(16, 12, 22, 200))
                d.rounded_rectangle([jx - 60, jy + 20, jx - 60 + 120 * (xp % 1.0001 if not (t_grade and t >= t_grade) else .1) + 3, jy + 25], 2, fill=(150, 200, 255))
        if dead and t - q.t_mort < 1.2:     # étendard qui s'effondre : poussière ou fumée, floutée
            age = t - q.t_mort
            lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); dl_ = ImageDraw.Draw(lay)
            for kk in range(6):
                a = int(90 * (1 - age / 1.2)); r = 8 + age * 20 + kk * 2
                px = q.ban[0] + math.cos(kk * 2.4) * (12 + age * 35); py = q.ban[1] - 20 + math.sin(kk * 2.4) * (8 + age * 20) - age * 30
                col = (120, 80, 140, a) if q.camp == "ennemi" else (150, 140, 130, a)
                dl_.ellipse([px - r, py - r, px + r, py + r], fill=col)
            im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(7))); d = ImageDraw.Draw(im, "RGBA")
    for fl in flottants[:]:
        age = t - fl[4]
        if age > 1.0: flottants.remove(fl); continue
        a = int(255 * (1 - age)); s_ = 26 if fl[5] else 20
        d.text((fl[0], fl[1] - age * 45), fl[2], font=sans(s_), fill=fl[3] + (a,), stroke_width=2, stroke_fill=(20, 10, 20, a))
    # victoire : rayons d'or autour de l'étendard survivant ; grade : cercles dorés
    if t_fin is not None:
        for q in ALL:
            if q.camp != "allie" or q.t_mort is not None or not q.ban: continue
            age = t - t_fin
            if age < 1.4:
                for kk in range(14):
                    an = kk * 2 * math.pi / 14 + .3; r0, r1 = 30 + age * 110, 40 + age * 160
                    a = int(220 * (1 - age / 1.4)); bx_, by_ = q.ban[0] + 20, q.ban[1] - q.e.haut() * .55
                    d.line([(bx_ + math.cos(an) * r0, by_ + math.sin(an) * r0 * .7), (bx_ + math.cos(an) * r1, by_ + math.sin(an) * r1 * .7)], fill=(255, 214, 110, a), width=3)
            if t_grade and 0 <= t - t_grade < 1.8:
                age = t - t_grade
                for kk in range(3):
                    a2 = age - kk * .25
                    if a2 < 0: continue
                    R = 20 + a2 * 150; a = int(255 * max(0, 1 - a2 / 1.3))
                    gx, gy = q.ban[0] + 10, q.ban[1] + 30
                    d.ellipse([gx - R, gy - R * .55, gx + R, gy + R * .55], outline=(255, 210, 90, a), width=5)
                    d.ellipse([gx - R * .97, gy - R * .53, gx + R * .97, gy + R * .53], outline=(255, 245, 200, a // 2), width=2)
    frames.append(im.convert("RGB"))
out = sys.argv[1]
if SIM: print('graine', os.environ.get('GRAINE'), 'fin', t_fin, [(q.e.typ, q.t_mort) for q in ALL]); sys.exit()
frames[0].save(out + ".webp", save_all=True, append_images=frames[1:], duration=int(1000 / FPS), loop=0, quality=80)
mort_milice = ALL[3].t_mort
cles = [2.0, (t_chaos or 5) + 1.0, (ALL[2].t_mort or 11) + .2, (t_fin or 10) + 1.4]
strip = Image.new("RGB", (W * 2 + 20, H * 2 + 20), (24, 20, 32))
for j, c in enumerate(cles): strip.paste(frames[min(int(c * FPS), N - 1)], ((j % 2) * (W + 20), (j // 2) * (H + 20)))
strip.save(out + "_images.png")
print("ok", N, "fin", t_fin, "morts", [(q.e.typ, q.t_mort) for q in ALL], "sur l'eau", eau_hits)
