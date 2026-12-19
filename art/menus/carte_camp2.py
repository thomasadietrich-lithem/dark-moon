import numpy as np
from PIL import Image, ImageFilter, ImageOps
S=2; W,H=560*S,322*S
rng=np.random.default_rng(11)
miss=[(120,232),(250,238),(205,128),(335,102),(420,190)]
neutres=[(70,140),(150,60),(470,70),(500,270),(330,285),(40,280),(300,190)]
seeds=miss+neutres
yy,xx=np.mgrid[0:H,0:W]/S
def bruit(sc,amp,seed=None):
    r=np.random.default_rng(seed) if seed is not None else rng
    g=r.standard_normal((H//sc+2,W//sc+2))
    im=Image.fromarray(((g-g.min())/(g.max()-g.min())*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)
    return (np.asarray(im)/255-.5)*2*amp
X=xx+bruit(45,11)+bruit(9,2.5); Y=yy+bruit(45,11)+bruit(9,2.5)
d=np.stack([np.hypot(X-x,Y-y) for x,y in seeds]); lab=d.argmin(0); ds=np.sort(d,0)
# île : ellipse bruitée
cx,cy,rx,ry=275,165,262,150
e=np.hypot((xx-cx)/rx,(yy-cy)/ry)+ (bruit(40,.07)+bruit(10,.02))
ile=e<1
front=((ds[1]-ds[0])<1.2)&ile
k=np.ones((3,3))
pad=np.pad(ile,1)
cote=ile&~(pad[:-2,1:-1]&pad[2:,1:-1]&pad[1:-1,:-2]&pad[1:-1,2:])
# éléments de la vraie carte du jeu (eau, forêts), redessinés en filigrane fin
src=Image.open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','carte_v15_tout_ete.png')).convert('RGB').crop((60,60,1220,690)).resize((W,H),Image.LANCZOS)
A=np.asarray(src).astype(int); R,G,B=A[...,0],A[...,1],A[...,2]
def lisse(m,r=3,t=.5):
    return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)))/255>t
eau=lisse((B>R+25)&(B>G+8),3,.5)
foret=lisse((R+G+B<150)&(G>=R),5,.45)&~eau
def contour(m,w=1):
    p=np.pad(m,1); c=m&~(p[:-2,1:-1]&p[2:,1:-1]&p[1:-1,:-2]&p[1:-1,2:])
    return np.asarray(Image.fromarray((c*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(w)))>0 if w>1 else c
import os
DOSSIER=os.path.dirname(os.path.abspath(__file__))
for K in range(6):
    etat=['fait' if j<K else ('cours' if j==K else 'ferme') for j in range(5)]
    img=np.zeros((H,W,4),float)
    col={'fait':(128,118,98),'cours':(106,102,114),'ferme':(86,83,96),'neutre':(58,56,66)}
    force=np.zeros((H,W))
    for i in range(len(seeds)):
        e_=etat[i] if i<5 else 'neutre'
        m=(lab==i)&ile; img[m,:3]=col[e_]; img[m,3]=238
        force[m]={'fait':1,'cours':.9,'ferme':.6,'neutre':.35}[e_]
    img[...,:3]+=bruit(3,7)[...,None]
    clair=np.array([236,224,196])
    def peindre(m,alpha):
        a_=(m*alpha*force)[...,None]; img[...,:3]=img[...,:3]*(1-a_)+clair*a_
    # forêts : petites hachures obliques serrées + contour
    hach=((xx*1.0+yy*1.6)%4.2<0.9)
    peindre(foret&hach&ile,.22); peindre(contour(foret)&ile,.35)
    # eau : teinte froide légère, contour double (berge + ligne d'eau)
    a_=(eau&ile)[...,None]*.18*force[...,None]; img[...,:3]=img[...,:3]*(1-a_)+np.array([150,170,190])*a_
    peindre(contour(eau)&ile,.55)
    ret=lisse(eau,1.2,.5); ret=np.asarray(Image.fromarray((eau*255).astype(np.uint8)).filter(ImageFilter.MinFilter(7)))>0
    peindre(contour(ret)&ile,.25)
    for i in range(len(seeds)):
        if i>=2 and i<5:
            m=(lab==i)&ile&((xx+yy)%7<1.0); img[m,:3]-=10
    img[front,:3]=(205,192,162); img[front,3]=210
    img[cote,:3]=(222,208,172); img[cote,3]=235
    out=Image.fromarray(np.clip(img,0,255).astype(np.uint8),'RGBA')
    sh=Image.fromarray((ile*160).astype(np.uint8)).filter(ImageFilter.GaussianBlur(12))
    ombre=Image.new('RGBA',(W,H),(0,0,0,0)); ombre.putalpha(sh)
    ombre=ombre.transform((W,H),Image.AFFINE,(1,0,-5,0,1,-8))
    cur=((lab==min(K,4))&ile)
    edge=np.asarray(Image.fromarray((cur*255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(5)))>0
    gold=np.zeros((H,W,4),np.uint8); gold[edge]=(255,214,120,235)
    res=Image.alpha_composite(ombre,out)
    # fil CARTE (2026-12-19) : le liseré doré n'est plus peint dans l'image ; le menu le dessine autour de la mission
    # choisie (zones exportées dans camp_zones.json), pour qu'il suive la sélection.
    res.resize((W//S*2,H//S*2)).save(f'{DOSSIER}/camp_{K}.webp',quality=86)
    print("camp",K)

# contours des cinq régions de mission, en coordonnées 560 × 322 (repère de l'image dans le menu)
from skimage import measure
import json
zones=[]
for i in range(5):
    m=np.pad(((lab==i)&ile).astype(float),1)
    c=max(measure.find_contours(m,.5),key=len)[::3]
    zones.append('M'+' L'.join(f'{(x-1)/S:.1f} {(y-1)/S:.1f}' for y,x in c)+' Z')
json.dump(zones,open(f'{DOSSIER}/camp_zones.json','w'))
print("zones",[len(z) for z in zones])
