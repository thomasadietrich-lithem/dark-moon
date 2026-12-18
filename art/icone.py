"""Icône provisoire de l'appli installable Dark Moon : une lune noire cernée d'un fin croissant pâle, sur la nuit.
# REMPLACÉE (2026-12-18) : l'icône d'appli vient de art/icone_E4/ (icône E4 = D1 + filet d'or, validée par Thomas, fil IDENTITÉ DE MARQUE).
Sortie : pwa/icone_192.png, pwa/icone_512.png (et icone_maskable_512.png, marge de sécurité Android).
Lancer depuis la racine du dépôt : python3 art/icone.py"""
from PIL import Image, ImageDraw, ImageFilter

def lune(taille, marge):
    s = taille * 4  # dessin agrandi puis réduit, pour des bords nets
    im = Image.new("RGB", (s, s), (7, 6, 11))
    # halo violet sombre
    halo = Image.new("L", (s, s), 0)
    r = s * (0.5 - marge)
    cx = cy = s / 2
    ImageDraw.Draw(halo).ellipse((cx - r * 1.05, cy - r * 1.05, cx + r * 1.05, cy + r * 1.05), fill=150)
    halo = halo.filter(ImageFilter.GaussianBlur(s * 0.06))
    im.paste(Image.new("RGB", (s, s), (70, 52, 96)), (0, 0), halo)
    d = ImageDraw.Draw(im)
    # croissant pâle : disque clair, puis disque noir décalé par-dessus
    d.ellipse((cx - r * 0.8, cy - r * 0.8, cx + r * 0.8, cy + r * 0.8), fill=(214, 206, 226))
    o = r * 0.11
    d.ellipse((cx - r * 0.8 + o, cy - r * 0.8 - o * 0.6, cx + r * 0.8 + o, cy + r * 0.8 - o * 0.6), fill=(12, 10, 18))
    return im.resize((taille, taille), Image.LANCZOS)

for t in (192, 512):
    lune(t, 0.08).save(f"pwa/icone_{t}.png", optimize=True)
lune(512, 0.18).save("pwa/icone_maskable_512.png", optimize=True)
lune(180, 0.08).save("pwa/icone_apple_180.png", optimize=True)
