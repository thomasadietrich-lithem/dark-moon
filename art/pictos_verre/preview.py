import sys, glob
from PIL import Image
keys = sys.argv[1:]
styles = ["verre", "porcelaine", "contour"]
bg = Image.open("/mnt/project-files/captures/carte_v14_tout_ete.png").convert("RGBA")
W = 256*3; H = 256*len(keys)
bg = bg.resize((max(W, int(bg.width*H/bg.height)), H)).crop((0,0,W,H))
for r,k in enumerate(keys):
    for c,s in enumerate(styles):
        im = Image.open(f"out/{k}_{s}.png")
        bg.alpha_composite(im, (c*256, r*256))
bg.save("prev.png")
