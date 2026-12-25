/** Événements communs à toutes les missions (C493). Généré par scripts/scenarios.py depuis claude/scenarios/evenements_generiques.json. */
import type { Evenement } from "./s01";

export const EV_GENERIQUES: (Evenement & { saisons?: string[]; declencheur?: { morts_min?: number; apres_jours?: number; une_fois_par_vague?: boolean } })[] = [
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
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vos morts sont enterrés hors les murs. La fièvre a quitté la rue des Tanneurs."
     }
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
 },
 {
  "id": "corps_vetements",
  "t": "Les habits des morts",
  "th": "com",
  "ty": "F",
  "tx": "Le fossoyeur déshabille les morts et vend leurs habits au marché. Une veuve vient d'y reconnaître le manteau de son mari.",
  "o": [
   [
    "Garder l'argent des ventes",
    {},
    {
     "p": 2,
     "c": 1
    },
    {
     "gain": {
      "or": 8
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez gardé l'argent des habits volés aux morts. Les familles enterrent maintenant leurs morts la nuit, sans le dire."
     },
     "role": "dur"
    }
   ],
   [
    "Rendre les habits aux familles",
    {
     "or": 4
    },
    {
     "p": -1
    },
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez rendu les habits des morts aux familles. La veuve a enterré le manteau avec son mari."
     }
    }
   ],
   [
    "Laisser faire le fossoyeur",
    {},
    {
     "p": 2,
     "c": 2
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé le fossoyeur vendre les habits des morts. La veuve l'a tué devant son étal.",
      "ecran": true
     },
     "morts": 1,
     "role": "pire"
    }
   ]
  ],
  "gravure": "peu_marche",
  "declencheur": {
   "morts_min": 1,
   "apres_jours": 15,
   "une_fois_par_vague": true
  },
  "note": "Thomas, 2026-12-24 16 h 33 (D74) : « Quand j'ai des morts consécutifs, il faut diversifier le type d'événement en lien avec le cimetière, etc. »"
 },
 {
  "id": "corps_orphelins",
  "t": "Les enfants du cimetière",
  "th": "com",
  "ty": "F",
  "tx": "Trois enfants dorment au cimetière, sur la tombe de leur mère. Personne ne veut les nourrir.",
  "o": [
   [
    "Les faire travailler aux champs",
    {},
    {
     "p": 1
    },
    {
     "gain": {
      "nourriture": 6
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez envoyé les trois orphelins aux champs. Le plus jeune est mort de fatigue, et ses frères l'ont enterré près de leur mère."
     },
     "role": "dur"
    }
   ],
   [
    "Payer une famille pour les garder",
    {
     "or": 4
    },
    {
     "p": -1
    },
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez payé une famille pour garder les trois orphelins. Elle ne veut plus de votre argent, et les élève comme les siens.",
      "gain": {
       "or": 2
      }
     }
    }
   ],
   [
    "Les laisser au cimetière",
    {},
    {
     "p": 2,
     "c": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé les trois orphelins au cimetière. Un matin, le fossoyeur a trouvé la tombe de leur mère creusée, et plus personne autour."
     },
     "role": "pire"
    }
   ]
  ],
  "gravure": "lie_cimetiere",
  "declencheur": {
   "morts_min": 1,
   "apres_jours": 15,
   "une_fois_par_vague": true
  },
  "note": "Thomas, 2026-12-24 16 h 33 (D74) : « Quand j'ai des morts consécutifs, il faut diversifier le type d'événement en lien avec le cimetière, etc. »"
 },
 {
  "id": "corps_tombe",
  "t": "La tombe ouverte",
  "th": "lune",
  "ty": "F",
  "tx": "Une tombe s'est ouverte cette nuit, et le corps a disparu. Le fossoyeur dit que le mort a creusé pour sortir.",
  "o": [
   [
    "Couper les jambes des morts",
    {},
    {
     "p": -1,
     "c": 2
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait couper les jambes des morts. Aucune tombe ne s'est rouverte, mais des familles cachent leurs morts chez elles."
     },
     "role": "dur"
    }
   ],
   [
    "Clouer tous les cercueils",
    {
     "bois": 5
    },
    {},
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait clouer tous les cercueils. Depuis, aucune tombe ne s'est rouverte."
     }
    }
   ],
   [
    "Reboucher la tombe en secret",
    {},
    {
     "p": 3
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez caché qu'une tombe s'était ouverte. Le fossoyeur a tout raconté, et plus personne ne sort après le coucher du soleil.",
      "ecran": true
     },
     "role": "pire"
    }
   ]
  ],
  "gravure": "nuit",
  "declencheur": {
   "morts_min": 1,
   "apres_jours": 15,
   "une_fois_par_vague": true
  },
  "note": "Thomas, 2026-12-24 16 h 33 (D74) : « Quand j'ai des morts consécutifs, il faut diversifier le type d'événement en lien avec le cimetière, etc. »"
 },
 {
  "id": "corps_dette",
  "t": "La dette du mort",
  "th": "nob",
  "ty": "F",
  "tx": "Un père est mort en devant de l'or à un marchand. Le marchand réclame son fils de huit ans en paiement.",
  "o": [
   [
    "Donner l'enfant au marchand",
    {},
    {
     "a": -2,
     "p": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez donné l'enfant au marchand pour payer la dette de son père. Il est mort au travail, et le marchand réclame son petit frère."
     },
     "role": "dur"
    }
   ],
   [
    "Payer la dette du père",
    {
     "or": 5
    },
    {
     "p": -1
    },
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez payé la dette du père. Son fils de huit ans vous a apporté les premières pièces qu'il a gagnées.",
      "gain": {
       "or": 2
      }
     }
    }
   ],
   [
    "Refuser de vous en mêler",
    {},
    {
     "a": 2,
     "p": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous n'avez rien décidé pour la dette du mort. Le marchand est venu prendre l'enfant pendant la nuit."
     },
     "role": "pire"
    }
   ]
  ],
  "gravure": "obj_bourse",
  "declencheur": {
   "morts_min": 1,
   "apres_jours": 15,
   "une_fois_par_vague": true
  },
  "note": "Thomas, 2026-12-24 16 h 33 (D74) : « Quand j'ai des morts consécutifs, il faut diversifier le type d'événement en lien avec le cimetière, etc. »"
 },
 {
  "id": "corps_gel",
  "t": "La terre gelée",
  "th": "rel",
  "ty": "F",
  "tx": "La terre est trop gelée pour creuser des tombes. Les corps attendent dans la cour du temple, sous des draps.",
  "o": [
   [
    "Laisser les corps aux loups",
    {},
    {
     "c": 2,
     "p": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé les corps aux loups. Les loups restent maintenant près des Maisons, et attendent les suivants."
     },
     "role": "dur"
    }
   ],
   [
    "Dégeler la terre avec de grands feux",
    {
     "bois": 5
    },
    {
     "c": -1
    },
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vos feux ont dégelé la terre, et chaque mort a sa tombe. Les familles peuvent enfin faire leur deuil."
     }
    }
   ],
   [
    "Attendre le printemps",
    {},
    {
     "p": 2,
     "c": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé les corps dans la cour du temple. Les familles passent chaque jour devant leurs morts pour aller prier."
     },
     "role": "pire"
    }
   ]
  ],
  "gravure": "lie_villageneige",
  "declencheur": {
   "morts_min": 1,
   "apres_jours": 15,
   "une_fois_par_vague": true
  },
  "note": "Thomas, 2026-12-24 16 h 33 (D74) : « Quand j'ai des morts consécutifs, il faut diversifier le type d'événement en lien avec le cimetière, etc. »",
  "saisons": [
   "hiver"
  ]
 }
];
export const REVISION_GENERIQUES = 5;
