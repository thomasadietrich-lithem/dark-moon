"""C188 (Thomas, 2026-12-18) : masque des houppiers (arbres et forêts) tiré du sol d'été peint, pour faire passer
les pistes SOUS les arbres. Sortie : art/export/canopee.png (1280 × 720, noir, opacité = houppier).
Variation de carte (fil CARTE) : python3 art/carte/canopee.py art/export/cartes/avalune_1/ → canopee.png dans ce dossier."""
import sys
from PIL import Image, ImageFilter
import numpy as np

DOSSIER = sys.argv[1] if len(sys.argv) > 1 else "art/export/"

s = np.asarray(Image.open(DOSSIER + "carte_sol_ete.webp").convert("RGB")).astype(float)
r, g, b = s[..., 0], s[..., 1], s[..., 2]
lum = 0.3 * r + 0.59 * g + 0.11 * b
m = Image.fromarray(((lum < 62) & (g >= r - 2) & (b >= r - 6)).astype(np.uint8) * 255)
# boucher les reflets des houppiers, puis un bord doux
m = m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MinFilter(3))
m = m.resize((1280, 720), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
out = Image.new("LA", (1280, 720), 0)
out.putalpha(m)
out.save(DOSSIER + "canopee.png", optimize=True)
print("canopée", round(np.asarray(m).mean() / 255, 3))
