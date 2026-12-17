from PIL import Image,ImageFilter
import numpy as np
def encre(src,box,dst,ink=(48,34,22)):
  im=Image.open(src).convert('L').crop(box)
  N=800;im=im.resize((N,N),Image.LANCZOS)
  a=np.asarray(im.filter(ImageFilter.GaussianBlur(1.5))).astype(float)
  gx=np.abs(np.diff(a,axis=1,append=a[:,-1:]));gy=np.abs(np.diff(a,axis=0,append=a[-1:,:]))
  m=gx+gy;e=np.clip((m-np.percentile(m,88))*14,0,255)
  yy,xx=np.mgrid[0:N,0:N]
  p1,p2=np.percentile(a,14),np.percentile(a,5)
  hatch=((a<p1)&((xx+yy)%7<1.5))*200+((a<p2)&((xx-yy)%7<1.5))*200
  r=np.sqrt(((xx-N/2)/(N/2))**2+((yy-N/2)/(N/2))**2);fade=np.clip((1.0-r)/0.3,0,1)
  alpha=(np.clip(e+hatch,0,255)*fade).astype(np.uint8)
  col=Image.new('RGBA',(N,N),ink+(255,));col.putalpha(Image.fromarray(alpha))
  col.resize((420,420),Image.LANCZOS).save(dst)
