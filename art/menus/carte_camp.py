import numpy as np
from PIL import Image, ImageFilter
S=2; W,H=570*S,330*S
rng=np.random.default_rng(7)
nodes=[(112,215),(208,160),(300,112),(392,158),(462,222)]
import sys
K=int(sys.argv[1])
etat=['fait' if i<K else 'cours' if i==K else 'ferme' for i in range(5)]
yy,xx=np.mgrid[0:H,0:W]/S
# bruit lisse
def bruit(sc,amp):
    g=rng.standard_normal((H//sc+2,W//sc+2))
    im=Image.fromarray(((g-g.min())/(g.max()-g.min())*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)
    return (np.asarray(im)/255-.5)*2*amp
n1=bruit(50,12)+bruit(10,2.5); n2=bruit(50,12)+bruit(10,2.5)
X=xx+n1; Y=yy+n2
d=np.stack([np.hypot(X-x,Y-y) for x,y in nodes])
lab=d.argmin(0)
dmin=np.sort(d,0)
# masque global : union de disques autour des noeuds (côte organique)
cote=bruit(30,14)+bruit(8,4)
masque=(d.min(0)+cote<92)
# frontière : écart entre 1er et 2e plus proche faible
front=(dmin[1]-dmin[0])<1.3
bord=masque & ~np.pad(masque,1)[ :-2,1:-1] | masque & ~np.pad(masque,1)[2:,1:-1] | masque & ~np.pad(masque,1)[1:-1,:-2] | masque & ~np.pad(masque,1)[1:-1,2:]
col={'fait':(126,116,96),'cours':(104,100,112),'ferme':(70,67,80)}
img=np.zeros((H,W,4),np.float32)
for i,e in enumerate(etat):
    m=(lab==i)&masque
    img[m,:3]=col[e]; img[m,3]=235
# grain
g=bruit(3,10)
img[...,:3]+=g[...,None]
# hachures sur les régions fermées
hach=((xx+yy)%7<1.1)
for i,e in enumerate(etat):
    if e=='ferme':
        m=(lab==i)&masque&hach
        img[m,:3]-=12
# frontières
fm=front&masque
img[fm,:3]=(200,188,160); img[fm,3]=200
# côte
img[bord,:3]=(215,200,165); img[bord,3]=230
out=Image.fromarray(np.clip(img,0,255).astype(np.uint8),'RGBA')
# ombre portée
sh=Image.fromarray((masque*150).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))
base=Image.new('RGBA',(W,H),(0,0,0,0)); base.putalpha(sh)
base=Image.alpha_composite(Image.new('RGBA',(W,H),(0,0,0,0)),base.transform((W,H),Image.AFFINE,(1,0,-6,0,1,-8)))
# halo doré autour de la région en cours
cur=((lab==K)&masque)
edge=Image.fromarray((cur*255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(5))
gold=np.zeros((H,W,4),np.uint8); e=np.asarray(edge)>0
gold[e]=(255,214,120,230)
res=Image.alpha_composite(Image.alpha_composite(base,out),Image.fromarray(gold,'RGBA'))
res.save(f'camp_{K}.webp',quality=86,method=6)
