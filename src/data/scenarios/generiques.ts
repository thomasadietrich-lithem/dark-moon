/** Événements communs à toutes les missions (C493). Généré par scripts/scenarios.py depuis claude/scenarios/evenements_generiques.json. */
import type { Evenement } from "./s01";

export const EV_GENERIQUES: (Evenement & { declencheur?: { morts_min?: number; apres_jours?: number; une_fois_par_vague?: boolean } })[] = [
 {
  "id": "corps",
  "t": "Les morts de la citadelle",
  "th": "rel",
  "ty": "F",
  "tx": "Les corps attendent depuis quinze jours sous des draps. L'odeur gagne les ruelles, et les familles demandent ce que vous comptez faire.",
  "o": [
   [
    "Les brûler sur un bûcher",
    {
     "bois": 6
    },
    {
     "c": -1,
     "p": -1
    }
   ],
   [
    "Les enterrer hors les murs",
    {
     "or": 3
    },
    {
     "c": 1
    }
   ],
   [
    "Ne rien faire",
    {},
    {
     "p": 2,
     "c": -1
    }
   ]
  ],
  "gravure": "peu_sanslogis",
  "declencheur": {
   "morts_min": 1,
   "apres_jours": 15,
   "une_fois_par_vague": true
  },
  "note": "Thomas, 2026-12-21 18 h 45 : « Quand il y a des corps : événement > 15 jours. Brûler (coût en bois) ou enterrer, ou ne rien faire, avec impact influence et peur associé. » Toutes missions où la mort existe (M2+), sauf M1. Une vague = des morts survenus depuis la dernière fois que l'événement a été réglé."
 }
];
export const REVISION_GENERIQUES = 1;
