#!/usr/bin/env python3
"""Régénère src/data/scenarios/*.ts depuis claude/scenarios/*.json (fil ÉVÉNEMENTS). Usage : python3 scripts/scenarios.py [dossier]"""
import json, sys, os
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/claude/scenarios'
dst = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'scenarios')
def lit(n): return json.load(open(os.path.join(src, n)))
def corps(d): return json.dumps(d, ensure_ascii=False, indent=1)
# s01 : on garde l'en-tête (types) et on remplace l'objet
p = os.path.join(dst, 's01.ts'); s = open(p).read()
k = 'export const S01: Scenario = '
d1 = lit('s01.json')
open(os.path.join(dst, 's01.json'), 'w').write(json.dumps(d1, ensure_ascii=False))
open(p, 'w').write(s[:s.index(k) + len(k)] + corps(d1) + ';\n')
d2 = lit('s02.json')
open(os.path.join(dst, 's02.ts'), 'w').write(
  '/** Mission 2 « Le premier hiver » (fil événements, prise en main validée par Thomas le 2026-12-18). Généré par scripts/scenarios.py depuis claude/scenarios/s02.json ; ne pas modifier à la main. */\n'
  'import type { Scenario } from "./s01";\n\nexport const S02: Scenario = ' + corps(d2) + ';\n')
if os.path.exists(os.path.join(src, 's03.json')):
    d3 = lit('s03.json')
    # s03 décrit la carte en objet {variation, base:{x,y,region}} (x,y en 1280×720) ; le jeu attend la liste d'éléments
    # de l'atelier (x,y ×1,25 de la carte 1280), on la reconstruit sans toucher au JSON du fil ÉVÉNEMENTS
    c = d3.get('carte')
    if isinstance(c, dict):
        b = c.get('base') or {}
        d3['carte_variation'] = c.get('variation')
        d3['carte'] = [{'el': 'base', 'x': round(b['x'] / 0.8), 'y': round(b['y'] / 0.8), 'region': b.get('region')}] if b else []
    open(os.path.join(dst, 's03.ts'), 'w').write(
      '/** Mission 3 « Les os de la lande » (fil événements, audit du 2026-12-19). Généré par scripts/scenarios.py depuis claude/scenarios/s03.json ; ne pas modifier à la main. */\n'
      'import type { Scenario } from "./s01";\n\nexport const S03: Scenario = ' + corps(d3) + ' as unknown as Scenario;\n')
    print('s03', d3.get('revision'))
SANS = {int(x) for x in os.environ.get('SANS', '').split(',') if x}  # missions à ne pas régénérer (révision en attente)
for n, nom in ((4, 'Les trois voix'), (5, 'La Lune Noire')):
    pj = os.path.join(src, f's0{n}.json')
    if not os.path.exists(pj) or n in SANS: continue
    dn = lit(f's0{n}.json')
    c = dn.get('carte')
    if isinstance(c, dict):
        b = c.get('base') or {}
        dn['carte_variation'] = c.get('variation')
        dn['carte'] = [{'el': 'base', 'x': round(b['x'] / 0.8), 'y': round(b['y'] / 0.8), 'region': b.get('region')}] if b else []
    open(os.path.join(dst, f's0{n}.ts'), 'w').write(
      f'/** Mission {n} « {nom} » (fil événements). Généré par scripts/scenarios.py depuis claude/scenarios/s0{n}.json ; ne pas modifier à la main. */\n'
      f'import type {{ Scenario }} from "./s01";\n\nexport const S0{n}: Scenario = ' + corps(dn) + ' as unknown as Scenario;\n')
    print(f's0{n}', dn.get('revision'))
r = lit('reserve_m3_m5.json')
open(os.path.join(dst, 'reserve.ts'), 'w').write(
  '/** Contenu mis de côté pour les missions 3 à 5 (escouade, bande du sud, guetteur, lunes de sang) ; la partie libre s\'en sert. Généré par scripts/scenarios.py depuis claude/scenarios/reserve_m3_m5.json. */\n'
  'import type { Evenement, Scenario } from "./s01";\n\nexport const RESERVE: { objectifs: Scenario["objectifs"]; attaques: NonNullable<Scenario["attaques"]>; evenements: Evenement[]; lunes_sang: Evenement[]; widgets: Record<string, string[]>; [cle: string]: unknown } = ' + corps(r) + ';\n')
# C493 : événements communs à toutes les missions (fil ÉVÉNEMENTS, evenements_generiques.json)
g = lit('evenements_generiques.json')
open(os.path.join(dst, 'generiques.ts'), 'w').write(
  '/** Événements communs à toutes les missions (C493). Généré par scripts/scenarios.py depuis claude/scenarios/evenements_generiques.json. */\n'
  'import type { Evenement } from "./s01";\n\nexport const EV_GENERIQUES: (Evenement & { saisons?: string[]; declencheur?: { morts_min?: number; apres_jours?: number; une_fois_par_vague?: boolean } })[] = ' + corps(g['evenements']) + ';\n'
  'export const REVISION_GENERIQUES = ' + str(g.get('revision', 0)) + ';\n')
# D200 : accidents graves qui abîment la production (evenements_production.json)
pa = lit('evenements_production.json')
open(os.path.join(dst, 'production.ts'), 'w').write(
  '/** Accidents graves sur la production (D200). Généré par scripts/scenarios.py depuis claude/scenarios/evenements_production.json. */\n'
  'import type { EvProduction } from "../../core/production_abimee";\n\nexport const EV_PRODUCTION: EvProduction[] = ' + corps(pa['evenements']) + ';\n')
print('s01', d1.get('revision'), 's02', d2.get('revision'), 'generiques', g.get('revision'))
# D357 : ennuis d'une réserve trop haute (evenements_reserves.json)
re_ = lit('evenements_reserves.json')
open(os.path.join(dst, 'reserves_hautes.ts'), 'w').write(
  '/** Ennuis d\'une réserve trop haute (D357). Généré par scripts/scenarios.py depuis claude/scenarios/evenements_reserves.json. */\n'
  'import type { EvReserve } from "../../core/reserves_hautes";\n\nexport const EV_RESERVES: EvReserve[] = ' + corps(re_['evenements']) + ';\n')
# D201 : terrain où chaque événement essaie de se déclencher (lieux_evenements.json), copié tel quel
pl = os.path.join(src, 'lieux_evenements.json')
if os.path.exists(pl):
    open(os.path.join(dst, '..', 'lieux_evenements.json'), 'w', encoding='utf-8').write(open(pl, encoding='utf-8').read())
# anglais des scénarios (fil ÉVÉNEMENTS, en.json « fr_en ») : il suit toujours le français (Thomas, 2026-12-18 17 h 14)
pe = os.path.join(src, 'en.json')
if os.path.exists(pe):
    fr_en = json.load(open(pe))['fr_en']
    p = os.path.join(os.path.dirname(__file__), '..', 'src', 'i18n', 'en.ts'); s = open(p).read()
    lignes = s.split('\n'); index = {}
    for i, l in enumerate(lignes):
        if l.startswith('  "') and '": ' in l:
            try: index[json.loads(l.strip().rstrip(',').split('": ', 1)[0] + '"')] = i
            except Exception: pass
    neuves = []
    for k, v in fr_en.items():
        ligne = f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},'
        if k in index: lignes[index[k]] = ligne
        else: neuves.append(ligne)
    s = '\n'.join(lignes); i = s.rindex('}'); s = s[:i] + ''.join(n + '\n' for n in neuves) + s[i:]
    open(p, 'w').write(s)
    print('en.json', len(fr_en), 'paires,', len(neuves), 'nouvelles')
