from PIL import Image, ImageDraw, ImageFont
from scenes import SCENES
from shade import STYLES
FT = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
f1 = ImageFont.truetype(FT, 26); f2 = ImageFont.truetype(FT, 20); f3 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
cell, lab, small = 200, 200, 150
W = lab + cell * 3 + small + 30; H = 110 + cell * len(SCENES) + 20
bg = Image.open("/mnt/project-files/captures/carte_v14_tout_ete.png").convert("RGBA")
sc = max(W / bg.width, H / bg.height); bg = bg.resize((int(bg.width * sc) + 1, int(bg.height * sc) + 1)).crop((0, 0, W, H))
dark = Image.new("RGBA", (W, H), (10, 12, 22, 120)); bg.alpha_composite(dark)
d = ImageDraw.Draw(bg)
d.text((20, 18), "Dark Moon · pictos de ressources 3D, blancs · planche v1", font=f1, fill=(240, 236, 225))
for c, (_, sl, _) in enumerate(STYLES):
    d.text((lab + c * cell + cell // 2, 80), sl, font=f2, fill=(240, 236, 225), anchor="mm")
d.text((lab + 3 * cell + small // 2, 80), "taille jeu", font=f2, fill=(240, 236, 225), anchor="mm")
for r, (key, label, _) in enumerate(SCENES):
    y = 110 + r * cell
    d.text((20, y + cell // 2), label, font=f2, fill=(240, 236, 225), anchor="lm")
    for c, (sk, _, _) in enumerate(STYLES):
        im = Image.open(f"out/{key}_{sk}.png").resize((cell - 10, cell - 10), Image.LANCZOS)
        bg.alpha_composite(im, (lab + c * cell + 5, y + 5))
        sm = Image.open(f"out/{key}_{sk}.png").resize((44, 44), Image.LANCZOS)
        bg.alpha_composite(sm, (lab + 3 * cell + 5 + c * 48, y + cell // 2 - 22))
bg.convert("RGB").save("/mnt/project-files/captures/pictos_3d_v1.png", optimize=True)
print(bg.size)
