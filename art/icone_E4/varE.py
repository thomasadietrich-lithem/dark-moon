import sys,random,json; sys.path.insert(0,'/tmp/logo')
from gen import page
from varB import EXTRA, CR
EX2='''<defs>
<linearGradient id="ciel_nuit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1430"/><stop offset="1" stop-color="#1e2a4a"/></linearGradient>
<linearGradient id="ciel_noir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050508"/><stop offset="1" stop-color="#15131c"/></linearGradient>
<linearGradient id="ciel_pourpre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1830"/><stop offset="1" stop-color="#3a2a40"/></linearGradient>
<linearGradient id="ciel_braise" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140c18"/><stop offset=".7" stop-color="#4a1a1c"/><stop offset="1" stop-color="#7a2a18"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#fff4d0" stop-opacity=".45"/><stop offset="1" stop-color="#fff4d0" stop-opacity="0"/></radialGradient>
<linearGradient id="brume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc8d8" stop-opacity="0"/><stop offset=".5" stop-color="#cfc8d8" stop-opacity=".35"/><stop offset="1" stop-color="#cfc8d8" stop-opacity="0"/></linearGradient>
<linearGradient id="ciel_indigo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0a26"/><stop offset="1" stop-color="#24205a"/></linearGradient>
<linearGradient id="ciel_canard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06141c"/><stop offset="1" stop-color="#123a48"/></linearGradient>
<linearGradient id="ciel_horizon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070c22"/><stop offset=".6" stop-color="#1e2a4a"/><stop offset="1" stop-color="#4a5a84"/></linearGradient>
<radialGradient id="ciel_vignette" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#2a3a64"/><stop offset=".7" stop-color="#121c3a"/><stop offset="1" stop-color="#050814"/></radialGradient>
<linearGradient id="ciel_ardoise" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2030"/><stop offset="1" stop-color="#3a4258"/></linearGradient>
<linearGradient id="argent" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c8d2e4"/><stop offset="1" stop-color="#6a7894"/></linearGradient>
<radialGradient id="lunebl" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#f6f8ff"/><stop offset=".7" stop-color="#d4dae8"/><stop offset="1" stop-color="#9aa4bc"/></radialGradient>
</defs>'''
def ic(ciel='pourpre',lune='lune',R=230,cy=256,cr='classique',crs=1.0,cry=None,etoiles=False,halo=False,liseré=False,brume=False,gibbeuse=False,rubis=False,collines=False,cratere=1.0,crx=0,clip=True,cfill='#0b0a12',stroke=None,sw=3,lisB=False):
    s=f'<rect width="512" height="512" fill="url(#ciel_{ciel})"/>'
    if etoiles:
        r=random.Random(4)
        for _ in range(40):
            x,y=r.uniform(0,512),r.uniform(0,512)
            if (x-256)**2+(y-cy)**2>(R+14)**2: s+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r.uniform(.8,2.2):.1f}" fill="#fff6dc" opacity="{r.uniform(.4,.9):.2f}"/>'
    s+=f'<g transform="translate(256,{cy})">'
    if halo: s+=f'<circle r="{R*1.35}" fill="url(#glow)"/>'
    s+=f'<g filter="url(#grainl)"><circle r="{R}" fill="url(#{lune})"/></g>'
    if cratere: s+=f'<circle r="{R}" fill="#000" filter="url(#crat)" opacity="{.55*cratere}"/>'
    if gibbeuse: s+=f'<clipPath id="dq2"><circle r="{R}"/></clipPath><circle cx="{-R*1.55}" cy="{-R*0.1}" r="{R*1.05}" fill="#0e0c18" opacity=".8" clip-path="url(#dq2)"/>'
    if brume: s+=f'<rect x="-300" y="{-R*0.15}" width="600" height="{R*0.35}" fill="url(#brume)"/>'
    s+='</g>'
    w=460*crs; h=w*124/200
    y=(cry if cry is not None else cy+R-h*0.93)
    g=''
    if collines: g+=f'<path d="M0,430 Q120,392 256,420 T512,410 L512,512 L0,512 Z" fill="#0b0a12"/>'
    g+=f'<use href="#{CR[cr]}" x="{256-w/2+crx}" y="{y}" width="{w}" height="{h}" fill="{cfill}"'+(f' stroke="{stroke or "url(#or)"}" stroke-width="{sw}"' if (liseré or stroke) else '')+'/>'
    if rubis:
        # rubis au centre du losange de la couronne classique
        cx=256+crx; cyy=y+h*(30/124)
        g+=f'<path d="M{cx},{cyy-14*crs} L{cx+7*crs},{cyy} L{cx},{cyy+14*crs} L{cx-7*crs},{cyy} Z" fill="#c4271e"/>'
    if clip: s+=f'<clipPath id="dqc"><circle cx="256" cy="{cy}" r="{R}"/></clipPath>'
    s+=f'<g filter="url(#grain)"'+(' clip-path="url(#dqc)"' if clip else '')+f'>{g}</g>'
    if cry is not None or collines: pass
    return page(EXTRA+EX2+s,512,512)

def icf(cercle=0,cour=0,gap=0,double=False,**k):
    h=ic(ciel='nuit',**k)
    R=230; cy=256
    add=''
    if cour:
        w=460; hh=w*124/200; y=cy+R-hh*0.93
        add+=f'<clipPath id="dqx"><circle cx="256" cy="{cy}" r="{R}"/></clipPath><g clip-path="url(#dqx)"><use href="#couronne" x="{256-w/2}" y="{y}" width="{w}" height="{hh}" fill="url(#or)" stroke="url(#or)" stroke-width="{cour*2*200/460:.2f}"/><use href="#couronne" x="{256-w/2}" y="{y}" width="{w}" height="{hh}" fill="#0b0a12"/></g>'
    if cercle:
        add+=f'<circle cx="256" cy="{cy}" r="{R+gap+cercle/2}" fill="none" stroke="url(#or)" stroke-width="{cercle}"/>'
        if double: add+=f'<circle cx="256" cy="{cy}" r="{R+gap+cercle/2+7}" fill="none" stroke="url(#or)" stroke-width="{cercle*0.6}"/>'
    return h.replace('</svg></body>',add+'</svg></body>')
V=[
 ('E1 D1 de départ',dict()),
 ('E2 cercle fin seul (3 px)',dict(cercle=3)),
 ('E3 couronne fine seule (3 px)',dict(cour=3)),
 ('E4 cercle + couronne, 3 px',dict(cercle=3,cour=3)),
 ('E5 cercle + couronne, 2 px',dict(cercle=2,cour=2)),
 ('E6 cercle + couronne, 4 px',dict(cercle=4,cour=4)),
 ('E7 double filet + couronne 3 px',dict(cercle=3,cour=3,double=True)),
 ('E8 cercle décollé + couronne 3 px',dict(cercle=3,cour=3,gap=8)),
]
import json
for i,(n,kw) in enumerate(V):
    k={kk:vv for kk,vv in kw.items() if kk in ('cercle','cour','gap','double')}
    if 'gap' in k: pass
    open(f'v{i+1}.html','w').write(icf(**k))
json.dump([n for n,_ in V],open('v.json','w'))
