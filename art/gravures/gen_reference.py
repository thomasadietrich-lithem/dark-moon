import json,random,math,urllib.parse
from encre import encre
B='/mnt/project-files/batiments/'
C=B+'citadelle_peinte_v5.png';P=B+'placement_peinte_v4.png'
CROPS={'cit1':(C,(200,150,600,550)),'cit3':(C,(628,150,1028,550)),'cit5':(C,(1056,150,1456,550)),'cit21':(C,(200,578,600,978)),'cit23':(C,(628,578,1028,978)),'cit35':(C,(1056,1006,1456,1406)),'cit31':(C,(200,1006,600,1406)),
 'bois':(C,(200,380,470,550)),'bois2':(C,(1056,380,1330,550)),'champs1':(P,(240,150,600,510)),'champs2':(P,(628,150,988,510)),'champs3':(P,(1016,150,1376,510)),
 'briq1':(P,(240,538,600,898)),'briq2':(P,(628,538,988,898)),'peche':(P,(260,945,600,1285)),'pecheh':(P,(648,945,988,1285)),'pechen':(P,(1036,945,1376,1285))}
ILL={'arrivee':'cit1','disparus':'champs1','premierhiver':'pecheh','journal':None,'guetteur':'bois2',
 'ecarlate':'cit21','lac':'peche','goule':'champs3','morts':'cit3','siege':'cit35','horde':'briq2','nuit':'pechen',
 'fa50':'cit5','fa70':'cit23','fa90':'cit35','fa15':'champs2','fm50':'cit21','fm70':'cit31','fm90':'cit35','fm15':'cit1','fc50':'cit3','fc70':'cit23','fc90':'cit5','fc15':'briq1'}
d=json.load(open('/mnt/project-files/claude/scenarios/s01.json'));fi=json.load(open('/mnt/project-files/claude/scenarios/evenements_influence.json'))
MOISN=['juin','juillet','août','septembre','octobre','novembre','décembre','janvier','février','mars','avril','mai']
ANS=['premier','deuxième','troisième']
cles={k['id']:k['mois'] for k in d['evenements_cles']}
FAC={'a':'Aristocrates','m':'Miliciens','c':'Clergé'}
costPts=lambda c:sum(c.values())/15
def pain(o):
  s=costPts(o[1])
  for k,v in o[2].items(): s+= 2*v*(1.25 if k=='p' else 1) if v>0 else v*0.8
  return max(0,s)
def crit(e):
  ps=[pain(o) for o in e['o']];mn,mx=min(ps),max(ps)
  return min(10,mn+(1.5 if mx-mn<2.5 else 0)+1+([0,1.5,3,4.5][e['niv']] if e.get('ty')=='F' else 0))
EV=[]
for e in d['evenements']:
  m=cles.get(e['id']);sur=f"Événement · mi-{MOISN[(m-1)%12]}, an {ANS[(m-1)//12]}" if m else "Suite"
  EV.append((e,sur,None))
for e in d['lunes_sang']: EV.append((e,f"Lune de sang · {['première','deuxième','troisième','quatrième','cinquième','sixième','septième'][e['rang']-1]} nuit",e['rang']))
for e in fi['evenements']:
  EV.append((e,f"{FAC[e['fac']]} · "+['abandon, sous 15 %','au-dessus de 50 %','au-dessus de 70 %','Chaos, au-dessus de 90 %'][e['niv']],None))
def niveau(e,rang):
  if rang: return [1,1,2,2,3,3,3][rang-1]
  if e.get('ty')=='F': return e['niv']
  c=crit(e);return 0 if c<3.5 else 1 if c<5.5 else 2 if c<7.5 else 3
PIC={'nou':'nourriture','or':'or','bois':'bois','pie':'pierre','fer':'fer','bri':'briques'}
EMB={'a':('<svg viewBox="0 0 24 24" fill="C"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><rect x="5" y="19" width="14" height="2" rx="1"/></svg>','#8f6a18'),
 'm':('<svg viewBox="0 0 24 24" fill="none" stroke="C" stroke-width="2" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/><path d="M12 7v10M8.5 11h7"/></svg>','#3f5c78'),
 'c':('<svg viewBox="0 0 24 24" fill="C"><path d="M12 3a1.4 1.4 0 0 1 1.4 1.4V5a6 6 0 0 1 4.6 5.8V15l2 3H4l2-3v-4.2A6 6 0 0 1 10.6 5v-.6A1.4 1.4 0 0 1 12 3z"/><circle cx="12" cy="20.3" r="1.7"/></svg>','#74468a'),
 'p':('<svg viewBox="0 0 24 24" fill="none" stroke="C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.2c-3.4 0-5.2 2.6-5.2 6.2 0 3.1.9 5.3 1.7 7.4.8 2.2 1.8 4.2 3.5 4.2s2.7-2 3.5-4.2c.8-2.1 1.7-4.3 1.7-7.4 0-3.6-1.8-6.2-5.2-6.2z"/><ellipse cx="9.8" cy="8.6" rx="1.1" ry="1.6" fill="C"/><ellipse cx="14.2" cy="8.6" rx="1.1" ry="1.6" fill="C"/><ellipse cx="12" cy="14.6" rx="1.3" ry="2.3" fill="C"/><path d="M6.8 10.5c-1.6.6-2.6 2.4-2.4 5.2.1 1.6.5 3.3.9 5.6M17.2 10.5c1.6.6 2.6 2.4 2.4 5.2-.1 1.6-.5 3.3-.9 5.6"/></svg>','#4a3a2c')}
def ic(k):
  s,c=EMB[k];s=s.replace('"C"','"'+c+'"').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
  return "<img class=ic src='data:image/svg+xml;utf8,"+urllib.parse.quote(s)+"'>"
def slot(k,v):
  if not v: return "<span class='fx vide'>·</span>"
  up=v>0;good=(not up) if k=='p' else up
  ar=('↗' if up else '↘')*(2 if abs(v)>=3 else 1)
  return f"<span class=fx>{ic(k)}<b class={'ok' if good else 'ko'}>{ar}</b></span>"
def cost(c):
  if not c: return "<span class=fr>gratuit</span>"
  return ' '.join(f"<span class=cc><img class=pic src={PIC[k]}_64.png>{v}</span>" for k,v in c.items())
def blood(rng,n,cx,cy,R,col='#6e0d0a'):
  s=f"<circle cx='{cx}' cy='{cy}' r='{R}' fill='{col}' opacity='.85'/>"
  for i in range(n):
    a=rng.uniform(0,6.28);dd=R*rng.uniform(1.1,3.2);r=R*rng.uniform(.05,.28)
    s+=f"<circle cx='{cx+math.cos(a)*dd:.1f}' cy='{cy+math.sin(a)*dd:.1f}' r='{r:.1f}' fill='{col}' opacity='{rng.uniform(.6,.9):.2f}'/>"
    if rng.random()<.35: s+=f"<line x1='{cx+math.cos(a)*R*.8:.1f}' y1='{cy+math.sin(a)*R*.8:.1f}' x2='{cx+math.cos(a)*dd:.1f}' y2='{cy+math.sin(a)*dd:.1f}' stroke='{col}' stroke-width='{r*.7:.1f}' stroke-linecap='round' opacity='.7'/>"
  return s
def degats(lv,seed,W=1060,H=420):
  rng=random.Random(seed);bk='';fr=''
  for k in range(2+lv*2):
    x,y=rng.uniform(0,W),rng.uniform(0,H);r=rng.uniform(25,70)
    bk+=f"<circle cx='{x:.0f}' cy='{y:.0f}' r='{r:.0f}' fill='none' stroke='#7a4a1e' stroke-width='{rng.uniform(2,5):.1f}' opacity='{.12+.06*lv:.2f}' filter='url(#irr)'/><circle cx='{x:.0f}' cy='{y:.0f}' r='{r*.9:.0f}' fill='#8a5a2a' opacity='{.04+.03*lv:.2f}' filter='url(#irr)'/>"
  if lv>=2:
    bk+=f"<rect x='0' y='0' width='{W}' height='{H}' fill='url(#brule)' opacity='{.4*(lv-1):.2f}'/>"
  if lv>=3:
    y=rng.uniform(H*.88,H*.97);x=rng.uniform(W*.3,W*.5)
    bk+=f"<path d='M{x:.0f},{y:.0f} q80,-10 200,4 t180,-6' stroke='#5c0b08' stroke-width='18' stroke-linecap='round' fill='none' opacity='.45' filter='url(#flou)'/>"
  nb={1:0,2:2,3:4}[lv] if lv else 0
  spots=[(rng.uniform(W*.4,W*.98),rng.uniform(H*.01,H*.07)),(rng.uniform(W*.96,W*.99),rng.uniform(H*.2,H*.5)),(rng.uniform(W*.02,W*.25),rng.uniform(H*.02,H*.08)),(rng.uniform(W*.05,W*.28),rng.uniform(H*.85,H*.97))]
  for (x,y) in spots[:nb]: fr+=blood(rng,rng.randint(8,18),x,y,rng.uniform(6,12) if lv<3 else rng.uniform(9,16))
  defs=f"<defs><filter id=irr><feTurbulence baseFrequency='.04' numOctaves='3' seed='{seed}' result='t'/><feDisplacementMap in='SourceGraphic' in2='t' scale='18'/></filter><filter id=flou><feGaussianBlur stdDeviation='2'/><feTurbulence baseFrequency='.05' result='t'/><feDisplacementMap in='SourceGraphic' in2='t' scale='14'/></filter><radialGradient id=brule cx='50%' cy='50%' r='75%'><stop offset='.7' stop-color='#5a3412' stop-opacity='0'/><stop offset='1' stop-color='#3a1e08' stop-opacity='.9'/></radialGradient></defs>"
  sv=lambda c,body:f"<svg class='{c}' viewBox='0 0 {W} {H}' preserveAspectRatio='none'>{defs}{body}</svg>"
  return sv('dgb',bk),sv('dgf',fr)
CLIP=["none","none","polygon(0 0,100% 0,100% 100%,7% 100%,0 88%)","polygon(0 0,93% 0,100% 9%,100% 100%,4% 100%,0 93%)"]
CSS=open('style.css').read()
pages=[]
for i,(e,sur,rang) in enumerate(EV):
  lv=niveau(e,rang);ink=(96,18,14) if rang else (48,34,22)
  if ILL[e['id']]:
    src,box=CROPS[ILL[e['id']]];encre(src,box,f"g_{e['id']}.png",ink)
  rows=''
  for o in e['o']:
    l,c,ef=o[0],o[1],o[2]
    rows+=f"<div class='bil grd{' free' if not c else ''}'><span>{l}</span><span class=sep></span><span class=c>{cost(c)}</span><span class=sep></span>{''.join(slot(k,ef.get(k,0)) for k in 'amc')}<span class=sep></span>{slot('p',ef.get('p',0))}</div>"
  DB,DF=degats(lv,i) if lv else ('','')
  edge=['#d3bb90','#c9a878','#b8925e','#9c7444'][lv]
  html=f"""<html><head><meta charset=utf-8><link rel=stylesheet href=common.css><style>{CSS}.let::before{{background:radial-gradient(ellipse at 40% 40%,#f0e5ca,#e6d6b2 60%,{edge});clip-path:{CLIP[lv]}}}</style></head><body><svg width=0 height=0 style=position:absolute><filter id=edge2><feTurbulence baseFrequency='.08' numOctaves='2' seed='{7+i}' result='t'/><feDisplacementMap in='SourceGraphic' in2='t' scale='{5+lv*3}'/></filter></svg>
<div class=wrap><div class='let lv{lv}'><div class=grain></div>{DB}<div class=side><img class=enc src=g_{e['id']}.png></div><div class=main><div class=sur>{sur}</div><h1>{e['t']}</h1><p>{e['tx']}</p><div class='leg grd'><span></span><span></span><span class=k>Coût</span><span></span><span class=f>Factions</span><span></span><span class=p>Peur</span></div><div>{rows}</div></div>{DF}</div></div></body></html>"""
  open(f"p_{i:02d}_{e['id']}.html",'w').write(html);pages.append((f"p_{i:02d}_{e['id']}",e['t'],lv))
json.dump(pages,open('pages.json','w'),ensure_ascii=False)
print(len(pages),[p[2] for p in pages])
