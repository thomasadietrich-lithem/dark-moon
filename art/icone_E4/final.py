import sys; sys.path.insert(0,'/tmp/logo')
src=open('varE.py').read().split('def icf')[0]
exec(src)
E=460/134  # 1 px CSS du menu (lune affichée à 134 px) ramené à l'icône 512
def icg(R=230,crs=1.0,fond=True,ep=E):
    h=ic(ciel='nuit',R=R,crs=crs)
    if not fond: h=h.replace('<rect width="512" height="512" fill="url(#ciel_nuit)"/>','',1).replace('background:#08070d','background:transparent')
    cy=256; w=460*crs; hh=w*124/200; y=cy+R-hh*0.93
    sw=ep*R/230
    add=f'<clipPath id="dqx"><circle cx="256" cy="{cy}" r="{R}"/></clipPath><g clip-path="url(#dqx)"><use href="#couronne" x="{256-w/2}" y="{y}" width="{w}" height="{hh}" fill="url(#or)" stroke="url(#or)" stroke-width="{sw*2*200/w:.3f}"/><use href="#couronne" x="{256-w/2}" y="{y}" width="{w}" height="{hh}" fill="#0b0a12"/></g>'
    add+=f'<circle cx="256" cy="{cy}" r="{R+sw/2}" fill="none" stroke="url(#or)" stroke-width="{sw:.3f}"/>'
    return h.replace('</svg></body>',add+'</svg></body>')
open('g_full.html','w').write(icg())
open('g_mask.html','w').write(icg(R=172,crs=0.75))
# disque pour le menu : lune seule sur fond transparent, cadrée au plus juste
open('g_disque.html','w').write(icg(R=250,crs=250/230,fond=False,ep=500/134))
