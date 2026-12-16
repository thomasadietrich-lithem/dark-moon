"""Version colorée du style Verre, pour le menu des ressources (pas pour la carte)."""
import os, numpy as np
from PIL import Image
from sdf import render, F
from scenes import SCENES
import shade

def C(*h): return np.array([int(x[i:i+2], 16) / 255 for x in h for i in (1, 3, 5)], F).reshape(-1, 3)

def couleurs(key, R):
    m = R["mat"]; t = R["tint"]; p = R["p"]; n = R["n"]; N = len(m)
    col = np.tile(C("#e8e2d0"), (N, 1))
    if key == "nourriture":
        col[:] = C("#d9b25a"); col[m == 1] = C("#e8c46a"); col[m == 2] = C("#9a6b3a")
    elif key == "elevage":
        col[:] = C("#f1ece2"); col[t < 0.8] = C("#6b4a32"); col[m == 3] = C("#d8cbb0"); col[m == 4] = C("#d99a9a")
        col[(m == 1) & (p[:, 1] < -0.4)] = C("#4a3a30")
    elif key == "peche":
        col[:] = C("#9ab8c8"); col[m == 0] = C("#c9b48a"); col[m == 2] = C("#6f93ad"); col[m == 3] = C("#202020")
    elif key == "bois":
        col[:] = C("#7a5232"); col[np.abs(n[:, 2]) > 0.8] = C("#d8b07a"); col[m == 1] = C("#6b8a3a")
    elif key == "briques":
        col[:] = C("#b8553a")
    elif key == "pierre":
        col[:] = C("#a8a49c")
    elif key == "fer":
        col[:] = C("#7c7f86"); col[m == 0] = C("#8a6a4a"); col[m == 1] = C("#b0643a"); col[m == 3] = C("#5a4636")
    elif key == "population":
        col[:] = C("#3f6aa8"); col[p[:, 0] < -0.18] = C("#a83f3f"); col[p[:, 0] > 0.18] = C("#4f8a45")
        col[p[:, 1] > 0.18] = C("#e8c9a8")  # têtes
    elif key == "or":
        col[:] = C("#e3b341"); col[m == 1] = C("#b8862a")
    return col

def style_couleur(R, col):
    ndl, hemi, spec, fres, back = shade.lighting(R)
    t = R["tint"][:, None]
    lum = np.clip(0.35 * hemi * R["ao"] + 0.75 * ndl, 0, 1)[:, None]
    rgb = col * (0.35 + 0.75 * lum) * (0.85 + 0.15 * t)
    rgb += spec[:, None] * 0.6 + fres[:, None] * shade.MOON * 0.25
    a = np.clip(0.82 + 0.15 * fres + spec, 0, 1)
    img = shade.to_img(R, np.clip(rgb, 0, 1), a)
    return shade.edge_light(img, R, 0.45)

if __name__ == "__main__":
    out = "/mnt/project-files/assets/pictos_couleur_v1"; os.makedirs(out, exist_ok=True)
    for key, label, fn in SCENES:
        R = render(fn(), size=768)
        S = R["size"]; mk = np.zeros(S * S, np.uint8); mk[R["idx"]] = 255
        bbox = Image.fromarray(mk.reshape(S, S)).getbbox()
        img = style_couleur(R, couleurs(key, R))
        for size, halo in ((256, 0.3), (128, 0.4), (64, 0.5)):
            shade.finish(img, size, halo, bbox).save(f"{out}/{key}_{size}.png")
        print(key, flush=True)
