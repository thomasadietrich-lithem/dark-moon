"""
Carte de la région de l'écran « Terres sauvages » (parties du jour du mode libre), maquette v8 validée par Thomas
le 2026-12-21 : terre qui s'efface dans la nuit, relief ombré, bois de sapins, feuillus, roux et bouleaux, fleuve avec
pont, parcelles, chemins et hameaux. Lancer : python3 art/menus/libre_region.py  ->  art/menus/libre_region.webp
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S=2; W,H=1180*S,700*S
def bruit(sc,seed):
    sc=int(sc*S); r=np.random.default_rng(seed);g=(r.random((H//sc+3,W//sc+3))*255).astype(np.uint8)
    return np.asarray(Image.fromarray(g).resize((W+3*sc,H+3*sc),Image.BICUBIC))[:H,:W].astype(np.float32)/255
def fbm(sc,seed,oct=5):
    v=np.zeros((H,W),np.float32);a=1;t=0
    for k in range(oct):
        v+=a*bruit(max(sc/2**k,3),seed+k);t+=a;a*=.5
    return v/t
y,x=np.mgrid[0:H,0:W].astype(np.float32)
X=x/S;Y=y/S
dx=(X-590*0.97)/(590);dy=(Y-364)/(350)
r=np.sqrt(dx*dx+dy*dy)+(bruit(160,3)-.5)*0.22
alpha=np.clip((1.0-r)/0.45,0,1)**1.4
# --- sol : prés, champs, friches, en tons de nuit
n1=fbm(140,21,4);n2=fbm(60,31,3)
pre=np.array([70,90,92]);champ=np.array([98,92,90]);friche=np.array([84,80,98])
m1=np.clip((n1-.47)*6,0,1)[...,None];m2=np.clip((n2-.52)*6,0,1)[...,None]
sol=pre*(1-m1)+champ*m1; sol=sol*(1-m2*.6)+friche*(m2*.6)
grain=fbm(6,77,2)[...,None]
sol=sol*(0.9+0.2*grain)
# --- relief : massifs ombrés
def blob(cx,cy,rx,ry,seed):
    d=np.sqrt(((X-cx)/rx)**2+((Y-cy)/ry)**2)+(fbm(40,seed,3)-.5)*.7
    return np.clip(1-d,0,1)
mont=np.zeros((H,W),np.float32)
for cx,cy,rx,ry,s in ((160,300,120,85,101),(1010,480,130,85,111),(560,615,95,45,121),(1060,210,80,60,131)):
    mont=np.maximum(mont,blob(cx,cy,rx,ry,s))
rid=1-np.abs(fbm(26,500,4)*2-1)          # crêtes
h=mont**1.2*(0.35+0.9*rid**2)*60*S
gy,gx=np.gradient(h)
L=np.array([-0.6,-0.7,0.5]);L/=np.linalg.norm(L)
nz=np.ones_like(h);nn=np.sqrt(gx*gx+gy*gy+1)
sh=np.clip((-gx*L[0]-gy*L[1]+L[2])/nn,0,1)
roc=np.array([128,124,144])
mc=roc*(0.3+1.1*sh[...,None]**1.3)
neige=np.clip((h/(60*S)-0.55)*5,0,1)[...,None]*np.clip(sh*1.6-.3,0,1)[...,None]
mc=mc*(1-neige*.8)+np.array([214,218,232])*neige*.8
mm=np.clip(mont*3,0,1)[...,None]
# ombre portée douce au pied des massifs
ombre=np.asarray(Image.fromarray((np.clip(mont*3,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10*S)),np.float32)/255
ombre=np.roll(np.roll(ombre,8*S,0),6*S,1)
sol=sol*(1-0.35*ombre[...,None]*(1-mm))
img=sol*(1-mm)+mc*mm
im=Image.fromarray(img.clip(0,255).astype(np.uint8)).convert('RGBA')
d=ImageDraw.Draw(im)
# --- lacs et fleuve
lac=np.zeros((H,W),np.float32)
for cx,cy,rx,ry,sd in ((300,250,52,26,61),(800,440,64,30,71)):
    dd=np.sqrt(((X-cx)/rx)**2+((Y-cy)/ry)**2)+(fbm(18,sd,3)-.5)*.6
    lac=np.maximum(lac,np.clip((1-dd)*8,0,1))
rive=np.asarray(Image.fromarray((lac*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2*S)),np.float32)/255
A=np.asarray(im,np.float32)
eau=np.array([40,58,100,255],np.float32)*(0.9+0.25*fbm(30,81,2))[...,None]
A=A*(1-rive[...,None]*.5)+np.array([96,110,122,255])*rive[...,None]*.5
A=A*(1-lac[...,None])+eau*lac[...,None]
im=Image.fromarray(A.clip(0,255).astype(np.uint8),'RGBA');d=ImageDraw.Draw(im)
rng=np.random.default_rng(5)
pins=[(382,278),(722,423),(918,175)]
def libre_pin(px_,py_,mx=90,my=60):
    return all((px_-px)**2/mx**2+(py_-py-30)**2/my**2>1 for px,py in pins)
# --- fleuve plus large, largeur variable
P=np.array([(560,60),(575,170),(565,260),(600,340),(650,410),(720,470),(790,520),(830,640)],float)
t=np.linspace(0,len(P)-1,500);i=np.minimum(t.astype(int),len(P)-2);f=t-i
p0=P[np.maximum(i-1,0)];p1=P[i];p2=P[i+1];p3=P[np.minimum(i+2,len(P)-1)]
C=0.5*((2*p1)+(-p0+p2)*f[:,None]+(2*p0-5*p1+4*p2-p3)*(f**2)[:,None]+(-p0+3*p1-3*p2+p3)*(f**3)[:,None])
larg=(6+5*t/(len(P)-1)+1.5*np.sin(t*2.3))  # s'élargit vers l'aval
mk=Image.new('L',(W,H),0);dm=ImageDraw.Draw(mk)
for (a,b),w in zip(C,larg):
    rr=w*S/2;dm.ellipse([a*S-rr,b*S-rr,a*S+rr,b*S+rr],fill=255)
riv=np.asarray(mk,np.float32)/255
rivb=np.asarray(mk.filter(ImageFilter.MaxFilter(2*S*3+1)).filter(ImageFilter.GaussianBlur(1.5*S)),np.float32)/255
A=np.asarray(im,np.float32)
A=A*(1-rivb[...,None]*.55)+np.array([92,104,112,255])*rivb[...,None]*.55
eauR=np.array([34,50,88,255],np.float32)*(0.92+0.2*fbm(12,83,2))[...,None]
A=A*(1-riv[...,None])+eauR*riv[...,None]
# reflets
hl=np.asarray(mk.filter(ImageFilter.MinFilter(2*S+1)),np.float32)/255*(fbm(8,85,2)>.6)
A=A*(1-hl[...,None]*.35)+np.array([66,86,126,255])*hl[...,None]*.35
im=Image.fromarray(A.clip(0,255).astype(np.uint8),'RGBA');d=ImageDraw.Draw(im)
interdit=(np.asarray(mk.filter(ImageFilter.MaxFilter(6*S+1)),np.float32)>0)|(rive>0.02)|(lac>0.01)
# --- forêts
fz=fbm(70,900,4)
lieu=(fz>0.605)&(mont<0.05)&(~interdit)&(alpha>0.25)
for px,py in pins: lieu&=((X-px)**2/90**2+(Y-py-30)**2/60**2)>1
zt=fbm(90,950,3)   # type de bois
# --- détails des espaces ouverts (avant les arbres)
ouvert=(~lieu)&(mont<0.02)&(~interdit)&(alpha>0.45)
def ok(xx,yy,m=1.0):
    xi,yi=int(xx*S),int(yy*S)
    return 0<=xi<W and 0<=yi<H and ouvert[yi,xi] and libre_pin(xx,yy,90*m,60*m)
# parcelles labourées
pc=Image.new('RGBA',(W,H),(0,0,0,0));dpc=ImageDraw.Draw(pc)
for _ in range(400):
    cx,cy=rng.uniform(80,1100),rng.uniform(80,640)
    if not ok(cx,cy) or not ok(cx+22,cy+16) or not ok(cx-22,cy-16): continue
    if rng.random()<0.45: continue
    w,h_=rng.uniform(16,30),rng.uniform(10,18);ang=rng.uniform(-0.5,0.5)
    c,s_=np.cos(ang),np.sin(ang)
    def R(u,v): return ((cx+u*c-v*s_)*S,(cy+u*s_+v*c)*S)
    col=[(96,90,80),(84,94,78),(100,96,76),(80,84,88)][rng.integers(4)]
    dpc.polygon([R(-w,-h_),R(w,-h_),R(w,h_),R(-w,h_)],fill=col+(105,))
    for k in np.linspace(-h_+3,h_-3,int(h_/2.5)):
        dpc.line([R(-w+2,k),R(w-2,k)],fill=tuple(int(q*.72) for q in col)+(115,),width=S)
    ouvert[int((cy-h_)*S):int((cy+h_)*S),int((cx-w)*S):int((cx+w)*S)]=False
im=Image.alpha_composite(im,pc.filter(ImageFilter.GaussianBlur(0.8*S)));d=ImageDraw.Draw(im)
# chemins de terre
for chem in (((120,420),(260,380),(382,330),(520,360),(640,450),(722,470)),((722,470),(820,380),(918,225),(1010,160)),((382,330),(330,470),(300,600))):
    Q=np.array(chem,float);tt=np.linspace(0,len(Q)-1,200);ii=np.minimum(tt.astype(int),len(Q)-2);ff=tt-ii
    q0=Q[np.maximum(ii-1,0)];q1=Q[ii];q2=Q[ii+1];q3=Q[np.minimum(ii+2,len(Q)-1)]
    CC=0.5*((2*q1)+(-q0+q2)*ff[:,None]+(2*q0-5*q1+4*q2-q3)*(ff**2)[:,None]+(-q0+3*q1-3*q2+q3)*(ff**3)[:,None])
    seg=[(a*S,b*S) for a,b in CC]
    d.line(seg,fill=(118,106,90,110),width=int(1.8*S),joint='curve')
    lieu&=~(np.asarray(Image.new('L',(W,H),0),bool))
    for a,b in seg[::3]:
        if riv[int(min(b,H-1)),int(min(a,W-1))]>0.5:
            d.rectangle([a-4*S,b-2*S,a+4*S,b+2*S],fill=(120,100,80,255));d.line([(a-4*S,b-2*S),(a+4*S,b-2*S)],fill=(150,130,104,255),width=S)
    cm=Image.new('L',(W,H),0);ImageDraw.Draw(cm).line(seg,fill=255,width=7*S);lieu&=~(np.asarray(cm)>0)
# hameaux
def maison(x0,y0,sz,col):
    x0*=S;y0*=S;s=sz*S
    d.polygon([(x0-s,y0),(x0+s,y0),(x0+s,y0+s*1.1),(x0-s,y0+s*1.1)],fill=(150,140,124,255))
    d.polygon([(x0-s*1.2,y0+s*.1),(x0,y0-s*.9),(x0+s*1.2,y0+s*.1)],fill=col)
    d.polygon([(x0,y0-s*.9),(x0+s*1.2,y0+s*.1),(x0,y0+s*.1)],fill=tuple(int(q*.7) for q in col[:3])+(255,))
    d.rectangle([x0-s*.25,y0+s*.45,x0+s*.15,y0+s*.85],fill=(255,206,120,255))
for hx,hy in ((262,384),(520,356),(1010,165),(300,590),(860,560),(150,180)):
    if not libre_pin(hx,hy,70,45): continue
    for k in range(rng.integers(3,6)):
        maison(hx+rng.normal(0,11),hy+rng.normal(0,6),rng.uniform(3.8,5),[(126,70,58,255),(104,84,74,255),(118,104,90,255)][rng.integers(3)])
# rochers et buissons
for _ in range(350):
    xx,yy=rng.uniform(40,1140),rng.uniform(40,660)
    xi,yi=int(xx*S),int(yy*S)
    if not ouvert[yi,xi] or not libre_pin(xx,yy,70,45): continue
    if mont[yi,xi]>0 or rng.random()<0.5: 
        pass
    r_=rng.uniform(1.2,2.4)*S;x_,y_=xx*S,yy*S
    if rng.random()<0.35:
        d.ellipse([x_-r_,y_-r_*.7,x_+r_,y_+r_*.7],fill=(128,126,138,255));d.ellipse([x_-r_*.6,y_-r_*.6,x_+r_*.2,y_],fill=(160,158,170,255))
    else:
        d.ellipse([x_-r_,y_-r_,x_+r_,y_+r_],fill=(38,62,52,255));d.ellipse([x_-r_*.6,y_-r_*.7,x_+r_*.1,y_],fill=(60,88,70,255))
# rochers au pied des montagnes
pied=(mont>0.0)&(mont<0.12)
pp=np.argwhere(pied[::7,::7])*7
for yi,xi in pp[rng.random(len(pp))<0.1]:
    r_=rng.uniform(1.5,3)*S
    d.ellipse([xi-r_,yi-r_*.7,xi+r_,yi+r_*.7],fill=(110,108,124,255));d.ellipse([xi-r_*.6,yi-r_*.6,xi+r_*.2,yi],fill=(150,148,164,255))
# --- arbres de plusieurs sortes
arbres=[]
cand=np.argwhere(lieu[::5,::5])*5
for yy,xx in cand:
    if rng.random()<0.62:
        z=zt[yy,xx]
        typ='sapin' if z>0.56 else ('mixte' if z>0.47 else 'feuillu')
        if typ=='mixte': typ='sapin' if rng.random()<.45 else ('roux' if rng.random()<.15 else 'feuillu')
        elif typ=='feuillu' and rng.random()<.06: typ='roux'
        arbres.append((xx+rng.normal(0,2.5*S),yy+rng.normal(0,2.5*S),rng.uniform(3.4,5.6)*S,typ))
for _ in range(160):
    xx,yy=rng.uniform(0,W),rng.uniform(0,H)
    if ouvert[int(yy),int(xx)] and libre_pin(xx/S,yy/S,80,55):
        arbres.append((xx,yy,rng.uniform(3.2,5)*S,['feuillu','sapin','roux','bouleau'][rng.integers(4)]))
arbres.sort(key=lambda a:a[1])
ov=Image.new('RGBA',(W,H),(0,0,0,0));do=ImageDraw.Draw(ov)
for xx,yy,rr,ty in arbres:
    do.ellipse([xx-rr+rr*.5,yy-rr*.3+rr*.7,xx+rr+rr*.5,yy+rr*.9+rr*.7],fill=(10,14,28,110))
ov=ov.filter(ImageFilter.GaussianBlur(1.5*S));im=Image.alpha_composite(im,ov);d=ImageDraw.Draw(im)
def T(c,v): return tuple(int(q*v) for q in c)+(255,)
for xx,yy,rr,ty in arbres:
    v=rng.uniform(.85,1.15)
    if ty=='sapin':
        h_=rr*2.2;w_=rr*.95
        for k,(sc_,dy_) in enumerate(((1,0),(.75,-h_*.3),(.5,-h_*.55))):
            top=yy-h_*.6+dy_; bas=yy+rr*.5+dy_*.6
            d.polygon([(xx-w_*sc_,bas),(xx,top),(xx+w_*sc_,bas)],fill=T((18,40,40),v))
            d.polygon([(xx-w_*sc_,bas),(xx,top),(xx-w_*sc_*.1,bas)],fill=T((34,66,58),v))
    else:
        if ty=='feuillu': c1,c2,c3=(20,44,48),(32,64,62),(62,98,86)
        elif ty=='roux': c1,c2,c3=(46,46,40),(70,66,48),(100,92,64)
        else: c1,c2,c3=(48,62,58),(80,100,84),(124,140,118)
        d.ellipse([xx-rr,yy-rr,xx+rr,yy+rr],fill=T(c1,v))
        d.ellipse([xx-rr*.85,yy-rr*.9,xx+rr*.45,yy+rr*.35],fill=T(c2,v))
        d.ellipse([xx-rr*.55,yy-rr*.65,xx-rr*.05,yy-rr*.2],fill=T(c3,v))
a=np.asarray(im,np.float32)[...,:3]
nuit=np.array([0.86,0.9,1.08]);a=a*nuit
a=a*(0.8+0.2*alpha[...,None])
out=Image.fromarray(a.clip(0,255).astype(np.uint8)).convert('RGBA')
out.putalpha(Image.fromarray((alpha*240).astype(np.uint8)))
out=out.resize((1180,700),Image.LANCZOS)
import os
out.save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'libre_region.webp'),quality=86,method=6)
