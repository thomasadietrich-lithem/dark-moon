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
r = lit('reserve_m3_m5.json')
open(os.path.join(dst, 'reserve.ts'), 'w').write(
  '/** Contenu mis de côté pour les missions 3 à 5 (escouade, bande du sud, guetteur, lunes de sang) ; la partie libre s\'en sert. Généré par scripts/scenarios.py depuis claude/scenarios/reserve_m3_m5.json. */\n'
  'import type { Evenement, Scenario } from "./s01";\n\nexport const RESERVE: { objectifs: Scenario["objectifs"]; attaques: NonNullable<Scenario["attaques"]>; evenements: Evenement[]; lunes_sang: Evenement[]; widgets: Record<string, string[]>; [cle: string]: unknown } = ' + corps(r) + ';\n')
print('s01', d1.get('revision'), 's02', d2.get('revision'))
