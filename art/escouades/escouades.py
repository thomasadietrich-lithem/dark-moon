"""Dark Moon — escouades sur la carte (rang 1 à 3 = recherche Militaire I à III), images du jeu.

Dessin repris du fil troupes (troupes/src/escouade_v2.py, validé par Thomas le 2026-12-16 : « OK. Implémente »).
Exporte art/export/escouades/rang<r>_<k>.webp (6 images : la bannière ondule) et escouades.json (ancre = pied
du porte-étendard, en pixels de l'image). Échelle : u = 32 px par pas de soldat ; le jeu dessine u = 8 unités de carte.

    python3 art/escouades/escouades.py
"""
import json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = "art/export/escouades/"
BLEU, OR, OMBRE = (34, 46, 92), (226, 186, 90), (20, 16, 30)
ACIER, FER = (172, 176, 188), (112, 116, 128)
RANGS = {
    1: dict(nom="Milice", n=[3, 3], tunique=[(126, 96, 66), (110, 86, 62), (138, 108, 76), (98, 90, 70)], tete="capuche", bouclier=None, arme="fourche"),
    2: dict(nom="Soldats", n=[3, 4, 3], tunique=[(52, 66, 112), (46, 60, 104), (58, 72, 118)], tete="chapel", bouclier="rond", arme="lance"),
    3: dict(nom="Chevaliers", n=[4, 5, 6], tunique=[(40, 52, 100), (36, 48, 94)], tete="heaume", bouclier="ecu", arme="pique"),
}

def mix(a, b, t): return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))
def clair(c, t=.35): return mix(c, (255, 244, 225), t)
def fonce(c, t=.35): return mix(c, (14, 10, 24), t)

def escouade(rang, u=20, phase=0.0):
    """Image RGBA de l'escouade (sur-échantillonnée ×4 puis réduite) ; ancre = pied du porte-étendard."""
    S = 4; U = u * S
    Wd, Hd = int(U * 15), int(U * 16)
    im = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0))
    sh = Image.new("L", (Wd, Hd), 0)
    g = ImageDraw.Draw(im, "RGBA"); gs = ImageDraw.Draw(sh)
    ax, ay = U * 7.0, U * 8.0
    R = RANGS[rang]
    def ell(c, x0, y0, x1, y1): g.ellipse([x0, y0, x1, y1], fill=c)

    def arme(x, y, i):
        if R["arme"] == "fourche":
            top = (x + U * .75, y - U * 2.0)
            g.line([(x + U * .45, y + U * .35), top], fill=(110, 82, 56), width=int(U * .13))
            for dx in (-.14, 0, .14):
                g.line([(top[0] + dx * U, top[1] + U * .1), (top[0] + dx * U + U * .04, top[1] - U * .35)], fill=(150, 150, 150), width=int(U * .07))
        else:
            L = 2.5 if R["arme"] == "lance" else 3.1
            top = (x + U * .7, y - U * L)
            g.line([(x + U * .5, y + U * .4), top], fill=(96, 70, 48), width=int(U * .13))
            g.polygon([(top[0], top[1] - U * .45), (top[0] - U * .11, top[1] + U * .05), (top[0] + U * .11, top[1] + U * .05)], fill=(226, 230, 238))
            if R["arme"] == "pique":
                g.rectangle([top[0] - U * .1, top[1] + U * .3, top[0] + U * .1, top[1] + U * .42], fill=(190, 40, 50))
        gs.line([(x + U * .9, y + U * .7), (x + U * 2.6, y - U * .2)], fill=95, width=int(U * .13))

    def soldat(x, y, i, porteur=False):
        tun = R["tunique"][i % len(R["tunique"])] if not porteur else BLEU
        gs.ellipse([x - U * .55 + U * .4, y - U * .2 + U * .4, x + U * .75 + U * .4, y + U * .6 + U * .4], fill=170)
        if not porteur: arme(x, y, i)
        # cape / corps : bas plus large, ombré au sud-est, éclairé au nord-ouest
        ell(fonce(tun, .45), x - U * .62, y - U * .45, x + U * .66, y + U * .62)
        ell(tun, x - U * .64, y - U * .55, x + U * .58, y + U * .48)
        ell(clair(tun, .22), x - U * .52, y - U * .52, x + U * .18, y + U * .05)
        if porteur:   # liseré d'or de la cape
            g.arc([x - U * .64, y - U * .55, x + U * .58, y + U * .48], 20, 200, fill=OR, width=int(U * .1))
        # épaulières
        if R["tete"] != "capuche":
            for sx in (-1, 1):
                ell(ACIER if R["tete"] == "heaume" else FER, x + sx * U * .42 - U * .22, y - U * .42, x + sx * U * .42 + U * .22, y - U * .08)
        # tête
        hx, hy = x, y - U * .62
        if R["tete"] == "capuche" and not porteur:
            ell(fonce(tun, .2), hx - U * .38, hy - U * .36, hx + U * .38, hy + U * .36)
            ell(clair(tun, .15), hx - U * .32, hy - U * .34, hx + U * .1, hy + U * .02)
            ell((206, 168, 132), hx - U * .14, hy + U * .02, hx + U * .14, hy + U * .3)
        elif R["tete"] == "chapel" and not porteur:
            ell(fonce(FER, .2), hx - U * .5, hy - U * .32, hx + U * .5, hy + U * .36)   # bord du chapel
            ell(ACIER, hx - U * .3, hy - U * .34, hx + U * .3, hy + U * .2)
            ell(clair(ACIER, .5), hx - U * .22, hy - U * .3, hx + U * .02, hy - U * .06)
        else:
            ell(fonce(ACIER, .2), hx - U * .36, hy - U * .38, hx + U * .36, hy + U * .36)
            ell(ACIER, hx - U * .34, hy - U * .4, hx + U * .3, hy + U * .26)
            ell(clair(ACIER, .55), hx - U * .25, hy - U * .34, hx - U * .02, hy - U * .1)
            g.line([(hx - U * .22, hy + U * .08), (hx + U * .22, hy + U * .08)], fill=(30, 26, 36), width=int(U * .07))
            if R["tete"] == "heaume" and not porteur:
                g.polygon([(hx - U * .05, hy - U * .38), (hx + U * .3, hy - U * .9), (hx + U * .5, hy - U * .75), (hx + U * .12, hy - U * .3)], fill=(190, 40, 50))
        # bouclier (côté gauche, tenu devant)
        b = R["bouclier"]
        if b and not porteur:
            if b == "rond":
                cx, cy, r = x - U * .62, y + U * .1, U * .42
                ell(fonce((156, 44, 48), .3), cx - r, cy - r + U * .05, cx + r, cy + r + U * .05)
                ell((160, 46, 50), cx - r, cy - r, cx + r, cy + r)
                ell(clair((160, 46, 50), .3), cx - r * .8, cy - r * .85, cx + r * .1, cy)
                ell(OR, cx - r * .25, cy - r * .25, cx + r * .25, cy + r * .25)
            else:
                cx, cy = x - U * .62, y + U * .05
                pts = [(cx - U * .38, cy - U * .45), (cx + U * .38, cy - U * .45), (cx + U * .34, cy + U * .1), (cx, cy + U * .62), (cx - U * .34, cy + U * .1)]
                g.polygon([(p[0], p[1] + U * .06) for p in pts], fill=fonce(BLEU, .4))
                g.polygon(pts, fill=BLEU, outline=OR, width=int(U * .07))
                r = U * .2; mx, my = cx, cy - U * .05
                ell(OR, mx - r, my - r, mx + r, my + r); ell(BLEU, mx - r * .45, my - r * 1.05, mx + r * 1.3, my + r * .7)

    # formation : rangs serrés derrière le porte-étendard
    figs = []
    for k, n in enumerate(R["n"]):
        for j in range(n):
            px = (j - (n - 1) / 2) * 1.6 + (k % 2) * .4
            py = 1.7 + k * 1.45
            figs.append((ax + px * U + U * .3, ay + py * U, len(figs)))
    for x, y, i in sorted(figs, key=lambda f: f[1]):
        soldat(x, y, i)
    soldat(ax, ay, 0, True)

    # étendard : mât, traverse, gonfanon qui pend et ondule
    mx0 = ax + U * .3
    top = (mx0, ay - U * 7.2)
    bw, bh = U * 2.9, U * 3.3
    tx0 = mx0 - U * .25
    def wave(t, v): return math.sin(t * 3.0 + phase + v * 1.4) * U * .14 * (0.4 + v)
    cols = 16
    gauche = [(tx0 + wave(0, v), top[1] + U * .35 + bh * v) for v in np.linspace(0, 1, 12)]
    droite = [(tx0 + bw + wave(1, v), top[1] + U * .35 + bh * v) for v in np.linspace(1, 0, 12)]
    # bas à trois pointes
    bas = []
    for t in np.linspace(1, 0, 25):
        k = (t * 3) % 1
        dy = U * .55 * (1 - abs(k - .5) * 2)
        bas.append((tx0 + bw * t + wave(t, 1), top[1] + U * .35 + bh + dy))
    flag = gauche + bas[::-1][1:-1][::-1] if False else gauche + [p for p in reversed(bas)]
    flag = gauche + list(reversed(bas))[::-1] if False else None
    flag = [(tx0 + wave(0, 0), top[1] + U * .35)] + [(tx0 + bw + wave(1, 0), top[1] + U * .35)] + droite[1:] + bas + gauche[::-1][:-1]
    # ombre du gonfanon : une tache douce et fixe (Thomas, 2026-12-17 : l'ombre rectangulaire est maladroite et
    # clignote au sol quand la bannière ondule) ; elle ne dépend plus de l'ondulation
    ocx, ocy = tx0 + bw * .5 + U * 2.4, top[1] + U * .35 + bh * .5 + U * 3.4
    gs.ellipse([ocx - bw * .42, ocy - bh * .2, ocx + bw * .42, ocy + bh * .2], fill=60)
    g.polygon(flag, fill=BLEU)
    # plis : bandes claires / sombres verticales
    for k in range(6):
        t0, t1 = k / 6, (k + 1) / 6
        c = (255, 240, 220, 26) if k % 2 == 0 else (0, 0, 20, 34)
        poly = [(tx0 + bw * t0 + wave(t0, 0) + U * .05, top[1] + U * .4), (tx0 + bw * t1 + wave(t1, 0) - U * .05, top[1] + U * .4),
                (tx0 + bw * t1 + wave(t1, 1) - U * .05, top[1] + U * .3 + bh), (tx0 + bw * t0 + wave(t0, 1) + U * .05, top[1] + U * .3 + bh)]
        g.polygon(poly, fill=c)
    # bordure d'or
    g.line(gauche[::-1] + [], fill=OR, width=int(U * .12))
    g.line(droite, fill=OR, width=int(U * .12))
    g.line(bas, fill=OR, width=int(U * .12))
    # croissant
    cx, cy = tx0 + bw * .5 + wave(.5, .4), top[1] + U * .35 + bh * .38
    r = U * .72
    ell(OR, cx - r, cy - r, cx + r, cy + r)
    ell(BLEU, cx - r * .45, cy - r * 1.08, cx + r * 1.3, cy + r * .72)
    ell(clair(OR, .4), cx - r * .9, cy - r * .5, cx - r * .55, cy + r * .1)
    # chevrons de rang
    for k in range(rang):
        yy = top[1] + U * .35 + bh * .7 + k * U * .36
        xx = tx0 + bw * .5 + wave(.5, .75)
        g.line([(xx - U * .6, yy - U * .16), (xx, yy + U * .2), (xx + U * .6, yy - U * .16)], fill=OR, width=int(U * .15), joint="curve")
    # traverse, mât, pommeau
    g.line([(tx0 - U * .15, top[1] + U * .35), (tx0 + bw + U * .15, top[1] + U * .35)], fill=(70, 50, 36), width=int(U * .18))
    for ex in (tx0 - U * .15, tx0 + bw + U * .15):
        ell(OR, ex - U * .12, top[1] + U * .23, ex + U * .12, top[1] + U * .47)
    gs.line([(mx0 + U * .4, ay + U * .3), (mx0 + U * 4.8, ay + U * 3.0)], fill=120, width=int(U * .2))
    g.line([(mx0, ay + U * .1), (mx0, top[1] - U * .1)], fill=(80, 58, 40), width=int(U * .24))
    g.line([(mx0 - U * .06, ay), (mx0 - U * .06, top[1])], fill=(120, 92, 64), width=int(U * .07))
    g.polygon([(mx0, top[1] - U * .95), (mx0 - U * .2, top[1] - U * .25), (mx0 + U * .2, top[1] - U * .25)], fill=OR)
    ell(OR, mx0 - U * .2, top[1] - U * .3, mx0 + U * .2, top[1] + U * .1)

    shadow = Image.new("RGBA", (Wd, Hd), OMBRE + (0,)); shadow.putalpha(sh.filter(ImageFilter.GaussianBlur(U * .22)).point(lambda v: int(v * .55)))
    out = Image.alpha_composite(shadow, im)
    out = out.resize((Wd // S, Hd // S), Image.BOX)
    a = np.array(out); a[..., 3] = np.where(a[..., 3] < 10, 0, a[..., 3]); out = Image.fromarray(a, "RGBA")
    return out, (ax / S, ay / S)


U_PX = 32
PHASES = 6
meta = {"u": U_PX, "phases": PHASES, "rangs": {}}
for rang in (1, 2, 3):
    for k in range(PHASES):
        im, (ax, ay) = escouade(rang, U_PX, k * 2 * math.pi / PHASES)
        x0, y0, x1, y1 = im.getbbox()
        im.crop((x0, y0, x1, y1)).save(OUT + f"rang{rang}_{k}.webp", quality=88, method=6)
        if k == 0:
            meta["rangs"][rang] = {"w": x1 - x0, "h": y1 - y0, "ax": round(ax - x0, 1), "ay": round(ay - y0, 1), "hommes": sum(RANGS[rang]["n"])}
json.dump(meta, open(OUT + "escouades.json", "w"), indent=1)
print(meta)
