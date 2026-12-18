import sys; sys.path.insert(0,'/tmp/logo')
from gen import page
EXTRA='''<defs>
<radialGradient id="ambre" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffe2a0"/><stop offset=".7" stop-color="#e59a3a"/><stop offset="1" stop-color="#8a4a14"/></radialGradient>
<radialGradient id="bleue" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#e8f0ff"/><stop offset=".7" stop-color="#9fb2d8"/><stop offset="1" stop-color="#4a5a84"/></radialGradient>
<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1830"/><stop offset="1" stop-color="#3a2a40"/></linearGradient>
<filter id="crat"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 .35  0 0 0 0 .32  0 0 0 0 .3  0 0 0 -2.2 1.25"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<symbol id="c_trois" viewBox="0 0 200 124" overflow="visible"><path d="M14,94 L10,26 L58,62 L100,6 L142,62 L190,26 L186,94 Z"/><rect x="10" y="94" width="180" height="26" rx="4"/><circle cx="10" cy="21" r="9"/><circle cx="100" cy="2" r="10"/><circle cx="190" cy="21" r="9"/></symbol>
<symbol id="c_tours" viewBox="0 0 200 124" overflow="visible"><path d="M10,120 L10,40 L0,40 L0,22 L14,22 L14,30 L24,30 L24,22 L38,22 L38,40 L30,40 L30,70 L62,70 L62,30 L54,30 L54,12 L68,12 L68,20 L78,20 L78,12 L92,12 L92,20 L108,20 L108,12 L122,12 L122,20 L132,20 L132,12 L146,12 L146,30 L138,30 L138,70 L170,70 L170,40 L162,40 L162,22 L176,22 L176,30 L186,30 L186,22 L200,22 L200,40 L190,40 L190,120 Z"/><path d="M92,120 L92,60 Q100,46 108,60 L108,120 Z" fill="#000" opacity=".0"/></symbol>
<symbol id="c_pointes" viewBox="0 0 200 124" overflow="visible"><path d="M10,120 L10,88 L18,30 L32,84 L50,8 L66,80 L84,22 L100,-14 L116,22 L134,80 L150,8 L168,84 L182,30 L190,88 L190,120 Z"/></symbol>
</defs>'''
CR={'classique':'couronne','trois':'c_trois','tours':'c_tours','pointes':'c_pointes'}
def ic(lune='lune',cr='classique',cadre=True,liseré=False,cratere=False,plein=False,croissant=False,crs=1.0,paysage=False,orc=False):
    R=230 if plein else 190
    s=f'<g transform="translate(256,{256 if not plein else 256})">'
    if plein: s='<rect width="512" height="512" fill="url(#ciel)"/>'+s
    s+='<circle r="260" fill="url(#halo)"/>' if not plein else ''
    s+=f'<clipPath id="dq"><circle r="{R}"/></clipPath>'
    s+=f'<g filter="url(#grainl)"><circle r="{R}" fill="url(#{lune})"/></g>'
    if cratere: s+=f'<circle r="{R}" fill="#000" filter="url(#crat)" opacity=".55"/>'
    if croissant: s+=f'<circle cx="{R*0.55}" cy="{-R*0.25}" r="{R*0.95}" fill="#0e0c18" opacity=".82" clip-path="url(#dq)"/>'
    w=R*1.75*crs; h=w*124/200
    y=R-h*0.93
    fill='url(#or)' if orc else '#0b0a12'
    g=f'<use href="#{CR[cr]}" x="{-w/2}" y="{y}" width="{w}" height="{h}" fill="{fill}"'+(f' stroke="url(#or)" stroke-width="5"' if liseré else '')+'/>'
    if paysage:
        g=f'<path d="M{-R},{R*0.78} Q{-R*0.5},{R*0.62} 0,{R*0.74} T{R},{R*0.7} L{R},{R} L{-R},{R} Z" fill="#0b0a12"/>'+g
    s+=f'<g clip-path="url(#dq)" filter="url(#grain)">{g}</g>'
    if cadre: s+=f'<circle r="{R}" fill="none" stroke="url(#or)" stroke-width="7"/>'
    s+='</g>'
    return page(EXTRA+s,512,512)
V=[
 ('B1 base pâle',dict()),
 ('B2 lune de sang',dict(lune='sang')),
 ('B3 lune ambre',dict(lune='ambre')),
 ('B4 lune froide',dict(lune='bleue')),
 ('B5 cratères gravés',dict(cratere=True)),
 ('B6 cratères + sang',dict(lune='sang',cratere=True)),
 ('B7 couronne à 3 pointes (3 factions)',dict(cr='trois',cratere=True)),
 ('B8 couronne-citadelle',dict(cr='tours',cratere=True)),
 ('B9 couronne à pointes, menaçante',dict(cr='pointes',lune='sang',cratere=True)),
 ('B10 liseré d\'or',dict(liseré=True,cratere=True)),
 ('B11 lune entamée (croissant)',dict(croissant=True,cratere=True,liseré=True)),
 ('B12 plein cadre, sans anneau',dict(plein=True,cadre=False,cratere=True)),
 ('B13 plein cadre, sang',dict(plein=True,cadre=False,lune='sang',cratere=True,cr='trois')),
 ('B14 couronne plus petite + colline',dict(crs=.7,paysage=True,cratere=True)),
 ('B15 couronne d\'or sur lune de sang',dict(orc=True,lune='sang',cratere=True,cr='trois')),
 ('B16 couronne d\'or, lune pâle',dict(orc=True,cratere=True,cadre=False,plein=True)),
]
import json
for i,(n,k) in enumerate(V): open(f'v{i+1}.html','w').write(ic(**k))
json.dump([n for n,_ in V],open('v.json','w'))
