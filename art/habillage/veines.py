"""Veines claires de la pierre pour l'habillage C2 des widgets (Thomas, 2026-12-18).

Lit art/habillage/pierre.png (pierre grise chaude, 512 px, bruit périodique) et écrit
art/export/habillage/pierre_veines.webp : seules les veines claires restent, en beige, sur fond transparent.
"""
import numpy as np
from PIL import Image

im = np.asarray(Image.open("art/habillage/pierre.png").convert("RGB")).astype(float)
lum = im.mean(axis=2)
m = np.median(lum)
d = np.clip((lum - m) / (np.percentile(lum, 99.5) - m), 0, 1) ** 1.3
rgb = np.zeros_like(im)
rgb[:] = (210, 200, 185)
Image.fromarray(np.dstack([rgb, d * 0.75 * 255]).astype("uint8"), "RGBA").save(
    "art/export/habillage/pierre_veines.webp", quality=90
)
