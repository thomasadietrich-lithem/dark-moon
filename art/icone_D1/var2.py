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
V=[
 ('D1 C2 de départ',dict(ciel='nuit')),
 ('D2 indigo profond',dict(ciel='indigo')),
 ('D3 bleu canard',dict(ciel='canard')),
 ('D4 horizon qui s\'éclaire',dict(ciel='horizon')),
 ('D5 ciel en vignette',dict(ciel='vignette')),
 ('D6 bleu ardoise (charte des menus)',dict(ciel='ardoise')),
 ('D7 lune bleutée',dict(ciel='nuit',lune='lunebl')),
 ('D8 couronne bleu-noir',dict(ciel='nuit',cfill='#0a1022')),
 ('D9 liseré d\'argent',dict(ciel='nuit',stroke='url(#argent)',sw=3)),
 ('D10 liseré d\'or',dict(ciel='nuit',liseré=True)),
 ('D11 rubis',dict(ciel='nuit',rubis=True)),
 ('D12 3 pointes',dict(ciel='nuit',cr='trois')),
 ('D13 étoiles discrètes',dict(ciel='nuit',etoiles=True)),
 ('D14 lune un peu plus petite',dict(ciel='nuit',R=205,cy=262,etoiles=True)),
 ('D15 cratères marqués',dict(ciel='nuit',cratere=1.6)),
 ('D16 indigo + rubis + étoiles',dict(ciel='indigo',rubis=True,etoiles=True)),
]
for i,(n,k) in enumerate(V): open(f'v{i+1}.html','w').write(ic(**k))
json.dump([n for n,_ in V],open('v.json','w'))
