"""Veines de pierre de l'habillage C2 des widgets (Thomas, 2026-12-18 ; affinées le 2026-12-19).

Veines fines et lisses, sans grain ni points (Thomas : « des traits où les points forment des frontières »).
Bruit périodique (raccord parfait), déformé, dont on garde le passage à zéro comme veine, à largeur variable.
Graine fixe : relancer redonne la même image. Usage : python3 art/habillage/veines.py
"""
import numpy as np
from PIL import Image
W=512
rng=np.random.default_rng(11)
fx=np.fft.fftfreq(W)[:,None]; fy=np.fft.fftfreq(W)[None,:]; f=np.sqrt(fx**2+fy**2); f[0,0]=1
def bruit(pente, coupe):
    s=np.fft.fft2(rng.normal(size=(W,W)))*(f**-pente)*np.exp(-(f/coupe)**2); s[0,0]=0
    n=np.real(np.fft.ifft2(s)); return (n-n.mean())/n.std()
def echant(a,x,y):  # bilinéaire périodique
    x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); dx=x-x0; dy=y-y0
    g=lambda i,j: a[i%W, j%W]
    return (g(y0,x0)*(1-dx)*(1-dy)+g(y0,x0+1)*dx*(1-dy)+g(y0+1,x0)*(1-dx)*dy+g(y0+1,x0+1)*dx*dy)
yy,xx=np.mgrid[0:W,0:W].astype(float)
base=bruit(1.6,0.06)
wx=bruit(1.8,0.05)*14; wy=bruit(1.8,0.05)*14
n=echant(base,xx+wx,yy+wy)
fin=bruit(1.4,0.12)
n2=echant(fin,xx+wx*.6,yy+wy*.6)
def veine(n,larg):
    gy=(np.roll(n,-1,0)-np.roll(n,1,0))/2; gx=(np.roll(n,-1,1)-np.roll(n,1,1))/2
    d=np.abs(n)/np.maximum(np.hypot(gx,gy),1e-3)   # distance en pixels à la veine
    return np.exp(-(d/larg)**2)
lw=np.clip(0.9+0.6*bruit(2.0,0.04),0.45,1.7)
v=np.maximum(veine(n,lw), 0.2*veine(n2,0.6))
# variation lente de l'intensité pour que les veines s'effacent par endroits
m=np.clip(0.55+0.45*bruit(2.0,0.03),0.15,1)
a=np.clip(v*m,0,1)
out='art/export/habillage/pierre_veines.webp'
rgba=np.zeros((W,W,4),'uint8'); rgba[...,:3]=(214,204,188); rgba[...,3]=(a*0.6*255).astype('uint8')
Image.fromarray(rgba,'RGBA').save(out,quality=90)
