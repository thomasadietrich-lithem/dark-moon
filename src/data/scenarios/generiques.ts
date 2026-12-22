/** Événements communs à toutes les missions (C493). Généré par scripts/scenarios.py depuis claude/scenarios/evenements_generiques.json. */
import type { Evenement } from "./s01";

export const EV_GENERIQUES: (Evenement & { declencheur?: { morts_min?: number; apres_jours?: number; une_fois_par_vague?: boolean } })[] = [
 {
  "id": "corps",
  "t": "Les morts de la citadelle",
  "th": "rel",
  "ty": "F",
  "tx": "Le cimetière déborde, et la fièvre gagne la rue des Tanneurs. Le fossoyeur n'a plus un pied de terre libre.",
  "o": [
   [
    "Incendier le cimetière, tombes comprises",
    {
     "bois": 4
    },
    {
     "c": 2,
     "p": -1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Une mère balaie la cendre chaque matin. Elle cherche laquelle est la sienne."
     },
     "role": "dur"
    }
   ],
   [
    "Enterrer les morts hors les murs",
    {
     "or": 5
    },
    {},
    {
     "role": "neutre"
    }
   ],
   [
    "Murer la rue des Tanneurs",
    {},
    {
     "p": 2,
     "c": 1
    },
    {
     "morts": 3,
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "On a rouvert la rue. Les portes sont griffées de l'intérieur."
     },
     "role": "pire"
    }
   ]
  ],
  "gravure": "peu_sanslogis",
  "declencheur": {
   "morts_min": 1,
   "apres_jours": 15,
   "une_fois_par_vague": true
  },
  "note": "Thomas, 2026-12-21 18 h 45 : « Quand il y a des corps : événement > 15 jours. Brûler (coût en bois) ou enterrer, ou ne rien faire, avec impact influence et peur associé. » Toutes missions où la mort existe (M2+), sauf M1. Une vague = des morts survenus depuis la dernière fois que l'événement a été réglé.",
  "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
 }
];
export const REVISION_GENERIQUES = 2;
