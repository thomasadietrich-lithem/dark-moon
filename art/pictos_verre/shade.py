"""Trois styles de rendu blanc pour les pictos + planche de comparaison."""
import sys, time
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from sdf import F, length
from scenes import SCENES


def to_img(R, rgb, a):
    S = R["size"]
    img = np.zeros((S * S, 4), F)
    img[R["idx"], :3] = rgb
    img[R["idx"], 3] = a
    return img.reshape(S, S, 4)


def edges(R):
    S = R["size"]
    nimg = np.zeros((S * S, 3), F); nimg[R["idx"]] = R["n"]
    dimg = np.zeros(S * S, F); dimg[R["idx"]] = R["p"] @ R["view"]
    m = np.zeros(S * S, F); m[R["idx"]] = 1
    nimg = nimg.reshape(S, S, 3); dimg = dimg.reshape(S, S); m = m.reshape(S, S)
    e = np.zeros((S, S), F)
    k = max(1, S // 220)
    for dy, dx in ((0, k), (k, 0), (k, k), (k, -k)):
        n2 = np.roll(nimg, (dy, dx), (0, 1)); d2 = np.roll(dimg, (dy, dx), (0, 1)); m2 = np.roll(m, (dy, dx), (0, 1))
        both = m * m2
        en = np.clip((1 - np.sum(nimg * n2, -1) - 0.08) * 3, 0, 1) * both
        ed = np.clip((np.abs(dimg - d2) - 0.03) * 20, 0, 1) * both
        sil = np.abs(m - m2)
        e = np.maximum(e, np.maximum(np.maximum(en, ed), sil))
    return e


def lighting(R):
    n, L, V = R["n"], R["L"], R["view"]
    ndl = np.clip(n @ L, 0, 1) * R["sh"]
    hemi = 0.55 + 0.45 * n[:, 1]
    h = (L + V); h = h / np.linalg.norm(h)
    spec = np.clip(n @ h, 0, 1) ** 60 * R["sh"]
    fres = (1 - np.clip(n @ V, 0, 1)) ** 2.5
    back = np.clip(n @ np.array([0.6, 0.3, -0.7], F), 0, 1)  # contre-jour lunaire
    return ndl, hemi, spec, fres, back


def edge_light(img, R, k):
    """Arêtes soulignées d'un filet clair (sans la silhouette extérieure)."""
    from PIL import Image as _I, ImageFilter as _F
    S = R["size"]
    e = edges(R)
    m = np.zeros(S * S, F); m[R["idx"]] = 1; m = m.reshape(S, S)
    inner = np.asarray(_I.fromarray((m * 255).astype(np.uint8)).filter(_F.MinFilter(5)), F) / 255
    e = np.asarray(_I.fromarray((e * inner * 255).astype(np.uint8)).filter(_F.MaxFilter(3)), F) / 255 * k
    img = img.copy()
    img[..., :3] = img[..., :3] * (1 - e[..., None]) + np.array([1.0, 1.0, 1.0], F) * e[..., None]
    img[..., 3] = np.maximum(img[..., 3], e)
    return img


WHITE = np.array([0.97, 0.96, 0.93], F)
SHADOW = np.array([0.62, 0.66, 0.78], F)   # ombres froides (crépuscule)
MOON = np.array([0.80, 0.86, 1.0], F)


def style_porcelaine(R):
    ndl, hemi, spec, fres, back = lighting(R)
    t = R["tint"][:, None]
    lum = np.clip(0.18 * hemi * R["ao"] + 0.9 * ndl, 0, 1)[:, None] ** 0.8
    rgb = (SHADOW * (1 - lum) + WHITE * lum) * t * (0.55 + 0.45 * R["ao"][:, None])
    rgb += spec[:, None] * 0.35 + back[:, None] * MOON * 0.12
    img = to_img(R, np.clip(rgb, 0, 1), np.ones(len(R["idx"]), F))
    return edge_light(img, R, 0.55), 0.55


def style_verre(R):
    ndl, hemi, spec, fres, back = lighting(R)
    t = R["tint"][:, None]
    lum = np.clip(0.4 * hemi + 0.7 * ndl, 0, 1)[:, None]
    rgb = (MOON * 0.75 * (1 - lum) + WHITE * lum) * t
    rgb += spec[:, None] * 0.8 + fres[:, None] * MOON * 0.4
    a = np.clip(0.38 + 0.25 * ndl + 0.55 * fres + 0.8 * spec - 0.25 * (1 - R["ao"]), 0, 1)
    img = to_img(R, np.clip(rgb, 0, 1), a)
    return edge_light(img, R, 0.8), 0.35


def style_contour(R, thick=1):
    ndl, hemi, spec, fres, back = lighting(R)
    t = R["tint"][:, None]
    rgb = WHITE * (0.85 + 0.15 * ndl[:, None]) * t
    a = np.clip(0.10 + 0.22 * ndl * (R["tint"] > 0.9) + 0.65 * fres + 0.6 * spec, 0, 1)
    img = to_img(R, np.clip(rgb, 0, 1), a)
    e = edges(R)
    if thick > 1:
        from PIL import Image as _I, ImageFilter as _F
        e = np.asarray(_I.fromarray((e * 255).astype(np.uint8)).filter(_F.MaxFilter(thick)), F) / 255
    img[..., :3] = img[..., :3] * (1 - e[..., None]) + WHITE * e[..., None]
    img[..., 3] = np.maximum(img[..., 3], e)
    return img, 0.25


STYLES = [("verre", "A. Verre", style_verre),
          ("porcelaine", "B. Porcelaine", style_porcelaine),
          ("contour", "C. Contour", lambda R: style_contour(R, 3))]


def finish(img, out, halo, bbox=None):
    """Recadre sur l'objet, réduit (anticrénelage) et ajoute un léger halo sombre pour la lisibilité sur la carte."""
    pil = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), "RGBA")
    x0, y0, x1, y1 = bbox or pil.getbbox()
    side = int(max(x1 - x0, y1 - y0) * 1.12)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    sq = Image.new("RGBA", (side, side))
    sq.paste(pil.crop((cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)), (0, 0))
    pil = sq.resize((out, out), Image.LANCZOS)
    a = pil.split()[3]
    sh = a.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(out / 64))
    sh = sh.point(lambda x: int(x * halo))
    base = Image.new("RGBA", pil.size, (12, 14, 24, 0)); base.putalpha(sh)
    return Image.alpha_composite(base, pil)


if __name__ == "__main__":
    which = sys.argv[1:] or [s[0] for s in SCENES]
    for key, label, fn in SCENES:
        if key not in which:
            continue
        t0 = time.time()
        R = __import__("sdf").render(fn(), size=640)
        np.savez_compressed(f"cache_{key}.npz", **{k: R[k] for k in ("idx", "p", "n", "ao", "sh", "mat", "tint", "view", "L")}, size=R["size"])
        S = R["size"]; m = np.zeros(S * S, np.uint8); m[R["idx"]] = 255
        bbox = Image.fromarray(m.reshape(S, S)).getbbox()
        for sk, sl, sf in STYLES:
            img, halo = sf(R)
            finish(img, 256, halo, bbox).save(f"out/{key}_{sk}.png")
        print(key, f"{time.time()-t0:.1f}s", flush=True)


def export_contour(keys=None):
    """Jeu final du style Contour : 256, 128 et 64 px, traits épaissis pour les petites tailles."""
    import os
    from sdf import render
    from scenes import SCENES
    os.makedirs("final", exist_ok=True)
    for key, label, fn in SCENES:
        if keys and key not in keys:
            continue
        R = render(fn(), size=768)
        S = R["size"]; m = np.zeros(S * S, np.uint8); m[R["idx"]] = 255
        bbox = Image.fromarray(m.reshape(S, S)).getbbox()
        for out, th, halo in ((256, 3, 0.45), (128, 5, 0.55), (64, 9, 0.65)):
            img, _ = style_contour(R, th)
            finish(img, out, halo, bbox).save(f"final/{key}_{out}.png")
        print(key, flush=True)
