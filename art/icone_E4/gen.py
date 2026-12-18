import base64,sys
P='/home/user/dark-moon/art/polices/'
def b64(f): return base64.b64encode(open(P+f,'rb').read()).decode()
fonts=f"""
@font-face{{font-family:FellSC;src:url(data:font/woff2;base64,{b64('fell_sc.woff2')})}}
@font-face{{font-family:Fell;src:url(data:font/woff2;base64,{b64('fell.woff2')})}}
@font-face{{font-family:FellIt;src:url(data:font/woff2;base64,{b64('fell_it.woff2')})}}
@font-face{{font-family:Corm;src:url(data:font/woff2;base64,{b64('cormorant_600.woff2')})}}
"""
DEFS="""
<defs>
 <linearGradient id="or" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#ffd678"/><stop offset=".55" stop-color="#d9a441"/><stop offset="1" stop-color="#8a5a1c"/></linearGradient>
 <radialGradient id="lune" cx=".4" cy=".35" r=".75">
  <stop offset="0" stop-color="#fbf6e8"/><stop offset=".7" stop-color="#e4dcc6"/><stop offset="1" stop-color="#b8ad94"/></radialGradient>
 <radialGradient id="sang" cx=".4" cy=".35" r=".75">
  <stop offset="0" stop-color="#d8473a"/><stop offset=".7" stop-color="#8e1a16"/><stop offset="1" stop-color="#4a0a0a"/></radialGradient>
 <radialGradient id="fond" cx=".5" cy=".45" r=".7">
  <stop offset="0" stop-color="#242238"/><stop offset=".6" stop-color="#14121f"/><stop offset="1" stop-color="#08070d"/></radialGradient>
 <radialGradient id="halo" cx=".5" cy=".5" r=".5">
  <stop offset="0" stop-color="#ffe6a0" stop-opacity=".35"/><stop offset="1" stop-color="#ffe6a0" stop-opacity="0"/></radialGradient>
 <filter id="grain" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="7" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.55 1.12" result="m"/>
  <feComposite in="SourceGraphic" in2="m" operator="in" result="g"/>
  <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".7"/>
 </filter>
 <filter id="grainl" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="3" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.9 1.2" result="m"/>
  <feComposite in="SourceGraphic" in2="m" operator="in"/>
 </filter>
 <mask id="crois"><rect x="-200" y="-200" width="400" height="400" fill="#fff"/><circle cx="0" cy="-34" r="86" fill="#000"/></mask>
 <mask id="croisD"><rect x="-200" y="-200" width="400" height="400" fill="#fff"/><circle cx="34" cy="-8" r="80" fill="#000"/></mask>
 <!-- couronne : boite 0..200 x 0..120, base en bas -->
 <symbol id="couronne" viewBox="0 0 200 124" overflow="visible">
  <path d="M15,100 L8,34 L50,62 L70,18 L100,52 L130,18 L150,62 L192,34 L185,100 Z"/>
  <path d="M100,52 L88,30 L100,4 L112,30 Z"/>
  <rect x="10" y="94" width="180" height="26" rx="4"/>
  <circle cx="8" cy="29" r="8"/><circle cx="70" cy="13" r="8"/><circle cx="130" cy="13" r="8"/><circle cx="192" cy="29" r="8"/>
 </symbol>
 <symbol id="joyaux" viewBox="0 0 200 124" overflow="visible">
  <ellipse cx="100" cy="107" rx="11" ry="8" fill="#7a1612"/><ellipse cx="55" cy="107" rx="7" ry="6" fill="#1d3550"/><ellipse cx="145" cy="107" rx="7" ry="6" fill="#1d3550"/>
  <rect x="10" y="92" width="180" height="3" fill="#000" opacity=".35"/>
 </symbol>
 <clipPath id="disque"><circle r="120"/></clipPath>
</defs>"""
def page(body,w,h,bg=True):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{fonts}html,body{{margin:0;background:#08070d}}svg{{display:block}}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{DEFS}
{'<rect width="100%" height="100%" fill="url(#fond)"/>' if bg else ''}
{body}</svg></body></html>"""
