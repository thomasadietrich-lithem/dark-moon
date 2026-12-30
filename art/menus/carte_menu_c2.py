"""D297 v4 : carte du menu de la Campagne 2. Même présentation que la campagne 1 (carte_camp2.py) :
tons neutres et filigrane fin, aucune région peinte par biome (Thomas, 2026-12-30).
Dessin indépendant des cartes de jeu. Sorties : camp2.webp (1152x672) et camp2_zones.json (repère 576x336)."""
import numpy as np, json, sys, os
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from skimage import measure
S=2; w,h=576,336; W,H=w*S,h*S; D=sys.argv[1]
rng=np.random.default_rng(8)
def bruit(sc,amp):
    g=rng.standard_normal((H//sc+3,W//sc+3)); im=Image.fromarray(((g-g.min())/(g.max()-g.min())*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)
    return (np.asarray(im)/255-.5)*2*amp
yy,xx=np.mgrid[0:H,0:W]/S
X=xx+bruit(90,20)+bruit(30,7)+bruit(9,2); Y=yy+bruit(90,20)+bruit(30,7)+bruit(9,2)
# la rivière d'ouest en est, et son bras qui descend au sud
rx=[0,70,140,215,300,365,430,500,576]; ry=[186,196,178,180,214,196,160,146,108]
R=PchipInterpolator(rx,ry)(xx[0])+5*np.sin(xx[0]/19)
BR=PchipInterpolator([205,235,275,336],[262,250,232,246])(np.clip(yy[:,0],205,336))+4*np.sin(yy[:,0]/13)
nord=yy<R[None,:]; ouest=xx<BR[:,None]
# (x, y, poids, terrain) : 0-9 chapitres, puis décor
Z=[(62,128,8,'village','N'),(150,72,0,'landes','N'),(130,248,14,'ble','O'),(222,134,2,'pature','N'),(312,150,4,'bourg','N'),
   (330,262,4,'marais','E'),(392,82,10,'foret','N'),(424,252,6,'jumeaux','E'),(486,82,-2,'collines','N'),(516,196,12,'greniers','E'),
   (78,52,0,'foret','N'),(255,40,6,'collines','N'),(322,60,-6,'landes','N'),(548,60,-4,'landes','N'),
   (40,250,-4,'foret','O'),(205,310,-2,'landes','O'),(372,322,4,'lac','E'),(470,318,0,'collines','E'),(556,270,-8,'ble','E')]
# ordre des chapitres (D326) : tronc 1 à 7, puis 8 au sud et 9 au nord, puis 10
Z=[Z[i] for i in (0,1,2,3,5,4,6,7,8,9)]+Z[10:]
d=np.stack([np.hypot(X-x,Y-y)-p for x,y,p,_,_ in Z])
cote={'N':nord,'O':~nord&ouest,'E':~nord&~ouest}
for k,z in enumerate(Z): d[k][~cote[z[4]]]=1e4
lab=d.argmin(0)
# silhouette qui remplit la place (pas une « patate ») : bords suivis, caps et baies irréguliers
r0,rng=rng,np.random.default_rng(3); cote_=np.abs(bruit(46,13)+bruit(17,4)); rng=r0
cap=bruit(150,30)+bruit(62,24)+bruit(24,7)+bruit(9,2); bord=np.minimum(np.minimum(xx-3,w-3-xx),np.minimum(yy-3,h-3-yy))
coin=np.hypot(np.maximum(0,np.abs(xx-288)-228),np.maximum(0,np.abs(yy-168)-108)); e=1-(np.minimum(bord,60-coin)-4-np.maximum(cote_,np.clip(cap+9,0,40)*.95))/20
ile=nd.binary_opening(e<1,iterations=4); l,n=nd.label(ile); ile=nd.binary_fill_holes(l==(np.bincount(l.ravel())[1:].argmax()+1))
# éviter les miettes de région
for k in range(len(Z)):
    l,n=nd.label((lab==k)&ile)
    if n>1:
        t=np.bincount(l.ravel()); 
        for j in range(1,n+1):
            if j!=t[1:].argmax()+1: 
                m=l==j; dd=d[:,m].copy(); dd[k]=1e5; lab[m]=dd.argmin(0)
dr=np.minimum(np.abs(yy-R[None,:])/np.sqrt(1+np.gradient(R,xx[0])**2)[None,:], np.where(yy>R[None,:],np.abs(xx-BR[:,None]),99))
eau=(dr<3.8)
# un lac est toujours une région entière, jamais un trou dans une région (Thomas, 2026-12-30)
LAC=[k for k,z in enumerate(Z) if z[3]=='lac']
eau&=ile
img=np.zeros((H,W,4)); force=np.where(lab<10,.9,.45)
for k in range(len(Z)):
    m=(lab==k)&ile; img[m,:3]=(100,95,100) if k<10 else (58,56,66); img[m,3]=240
img[...,:3]+=bruit(3,7)[...,None]
clair=np.array((236,224,196))
def peindre(m,al):
    a_=((m&ile)*al*force)[...,None]; img[...,:3]=img[...,:3]*(1-a_)+clair*a_
def contour(m): return m&~nd.binary_erosion(m)
# filigrane, comme en campagne 1 : bois en hachures obliques et cernés d'un trait, eau froide à double trait, le tout sans suivre les régions
def taches(sc,seuil,am=6): return nd.binary_opening(nd.gaussian_filter(bruit(sc,1),am)>seuil,iterations=5)
bois=taches(56,.24)&(dr>8); peindre(bois&((xx+yy*1.6)%4.2<.9),.22); peindre(contour(bois),.35)
rel=taches(60,.3)&(dr>10)&~bois
for q in range(4): 
    n_=nd.binary_erosion(rel,iterations=1+q*9); peindre(contour(n_),.24)
a_=(eau*.30)[...,None]; img[...,:3]=img[...,:3]*(1-a_)+np.array((150,170,190))*a_
peindre(contour(eau),.75); peindre(contour(nd.binary_erosion(eau,iterations=4)),.22)
g=np.zeros((H,W),bool); g[:-1]|=lab[:-1]!=lab[1:]; g[:,:-1]|=lab[:,:-1]!=lab[:,1:]; g&=ile&(dr>4.6)&~eau
g=nd.binary_dilation(g)&ile; img[g,:3]=(196,182,152); img[g,3]=225
c=ile&~nd.binary_erosion(ile,iterations=2); img[c,:3]=(222,208,172); img[c,3]=235
omb=Image.fromarray((ile*170).astype(np.uint8)).filter(ImageFilter.GaussianBlur(12)); o=Image.new('RGBA',(W,H)); o.putalpha(omb); o=o.transform((W,H),Image.AFFINE,(1,0,-5,0,1,-8))
Image.alpha_composite(o,Image.fromarray(np.clip(img,0,255).astype(np.uint8),'RGBA')).save(f'{D}/camp2.webp',quality=86)
z=[]
for i in range(10):
    m=(lab==i)&ile&(dr>3.6); l,n=nd.label(m); m=nd.binary_fill_holes(l==(np.bincount(l.ravel())[1:].argmax()+1))
    c=max(measure.find_contours(np.pad(m.astype(float),1),.5),key=len)[::3]; z.append('M'+' L'.join(f'{(x-1)/S:.1f} {(y-1)/S:.1f}' for y,x in c)+' Z'); cy,cx=nd.center_of_mass(m); print(i+1,m.sum()//4,round(cx),round(cy))
json.dump(z,open(f'{D}/camp2_zones.json','w')); print(os.path.getsize(f'{D}/camp2.webp'))
