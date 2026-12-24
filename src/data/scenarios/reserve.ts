/** Contenu mis de côté pour les missions 3 à 5 (escouade, bande du sud, guetteur, lunes de sang) ; la partie libre s'en sert. Généré par scripts/scenarios.py depuis claude/scenarios/reserve_m3_m5.json. */
import type { Evenement, Scenario } from "./s01";

export const RESERVE: { objectifs: Scenario["objectifs"]; attaques: NonNullable<Scenario["attaques"]>; evenements: Evenement[]; lunes_sang: Evenement[]; widgets: Record<string, string[]>; [cle: string]: unknown } = {
 "note": "Contenu retiré de la mission 1 par la prise en main (PRISE_EN_MAIN.md, validée par Thomas le 2026-12-18). À reprendre en mission 3 (escouade, bande du sud, guetteur, première lune de sang) et suivantes. « Les bergers disparus » retiré de la mission 1 le 2026-12-18 (Thomas : appuyer l'intrigue).",
 "objectifs": [
  {
   "id": "escouade",
   "texte": "Former une escouade",
   "categorie": "def",
   "difficulte": 1
  },
  {
   "id": "age2",
   "texte": "Atteindre l'Âge II",
   "categorie": "sav",
   "difficulte": 1
  },
  {
   "id": "reg8",
   "texte": "Reprendre 8 régions",
   "categorie": "ter",
   "difficulte": 1
  },
  {
   "id": "lune1",
   "texte": "Passer la première lune de sang sans perdre de région",
   "categorie": "def",
   "difficulte": 2
  }
 ],
 "attaques": [
  {
   "id": "sud_obj6",
   "quand": "objectif",
   "objectif": "reg8",
   "delai_jours": 10,
   "famille": "morts",
   "cranes": 2,
   "tuile": 1,
   "but": "citadelle",
   "surprise": true,
   "note": "Une bande de squelettes sort de la forêt du sud (case 1) 10 jours après l'ouverture de l'objectif 6 « Reprendre 8 régions », et marche droit sur la citadelle (Thomas, 2026-12-17)."
  }
 ],
 "evenements": [
  {
   "id": "guetteur",
   "t": "Le guetteur de la lisière",
   "th": "morts",
   "ty": "C",
   "an": [
    1,
    3
   ],
   "tx": "Un squelette se tient debout à la lisière depuis trois soirs, la mâchoire tournée vers la citadelle. Les chiens ne quittent plus le chenil.",
   "o": [
    [
     "Organiser une battue",
     {
      "or": 5,
      "nou": 3
     },
     {
      "m": 2,
      "p": -2
     }
    ],
    [
     "Faire purifier la lisière",
     {
      "or": 5
     },
     {
      "c": 2,
      "p": -1
     }
    ],
    [
     "Rentrer avant la nuit tombée",
     {},
     {
      "p": 2
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_guetteur.png",
   "usure": 1
  },
  {
   "id": "disparus",
   "t": "Les bergers disparus",
   "th": "betes",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Trois bergers manquent depuis la nuit du solstice. Leurs bêtes sont rentrées seules, la laine sèche, alors qu'il a plu toute la nuit.",
   "o": [
    [
     "Envoyer le capitaine et ses hommes",
     {
      "or": 3
     },
     {
      "m": -1
     }
    ],
    [
     "Sonner les cloches jusqu'à l'aube",
     {
      "or": 2
     },
     {
      "c": -1
     }
    ],
    [
     "Défendre d'en parler",
     {},
     {
      "m": 1
     }
    ]
   ],
   "usure": 0,
   "gravure": "claude/maquettes_menus/parchemins_s01/g_disparus.png"
  }
 ],
 "lunes_sang": [
  {
   "rang": 1,
   "id": "ecarlate",
   "t": "La lune écarlate",
   "th": "lune",
   "ty": "L",
   "tx": "La lune rougit les toits. Toute la nuit, on frappe trois coups à chaque porte, et personne n'est dehors.",
   "o": [
    [
     "Veillée au temple",
     {
      "or": 5
     },
     {
      "c": 1,
      "p": -1
     }
    ],
    [
     "Couvre-feu armé",
     {
      "or": 5,
      "nou": 3
     },
     {
      "m": 1,
      "p": -1
     }
    ],
    [
     "Attendre l'aube",
     {},
     {
      "p": 2
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_ecarlate.png",
   "usure": 1
  },
  {
   "rang": 2,
   "id": "lac",
   "t": "Des ombres sur l'étang",
   "th": "morts",
   "ty": "L",
   "tx": "Des gens marchent sur l'étang, vers la rive. L'eau ne bouge pas sous eux.",
   "o": [
    [
     "Allumer des feux sur la rive",
     {
      "bois": 8,
      "or": 5
     },
     {
      "p": -1
     }
    ],
    [
     "Envoyer la milice",
     {
      "or": 10
     },
     {
      "m": 2,
      "p": -1
     }
    ],
    [
     "Rester derrière les murs",
     {},
     {
      "p": 2,
      "a": 1
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_lac.png",
   "usure": 1
  },
  {
   "rang": 3,
   "id": "goule",
   "t": "La goule du cimetière",
   "th": "morts",
   "ty": "L",
   "tx": "Une tombe ouverte, la terre rejetée vers l'extérieur. Le fossoyeur veut être payé double, ou pas du tout.",
   "o": [
    [
     "Brûler le cimetière",
     {
      "bois": 8
     },
     {
      "c": 2,
      "p": -1
     }
    ],
    [
     "Chasseurs de nuit",
     {
      "or": 15,
      "nou": 6
     },
     {
      "m": 2,
      "p": -2
     }
    ],
    [
     "Murer le cimetière",
     {},
     {
      "p": 3,
      "c": 1
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_goule.png",
   "usure": 2
  },
  {
   "rang": 4,
   "id": "morts",
   "t": "Les morts ne dorment plus",
   "th": "morts",
   "ty": "L",
   "tx": "Les morts rentrent chez eux. Ils frappent avant d'entrer.",
   "o": [
    [
     "Bénir chaque tombe",
     {
      "or": 25
     },
     {
      "c": 3,
      "p": -2
     }
    ],
    [
     "Lever les chevaliers",
     {
      "or": 35
     },
     {
      "m": 3,
      "p": -2
     }
    ],
    [
     "Barricader les portes jusqu'à l'aube",
     {},
     {
      "p": 3,
      "a": 1
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_morts.png",
   "usure": 2
  },
  {
   "rang": 5,
   "id": "puits",
   "t": "Le puits rouge",
   "th": "morts",
   "ty": "L",
   "tx": "Au matin, l'eau du grand puits est rouge. Ceux qui en ont bu dorment encore, les yeux ouverts.",
   "o": [
    [
     "Creuser un autre puits",
     {
      "bois": 12,
      "or": 20
     },
     {
      "m": 1,
      "p": -2
     }
    ],
    [
     "Confier les dormeurs au temple",
     {
      "or": 15,
      "nou": 7
     },
     {
      "c": 2,
      "p": -1
     }
    ],
    [
     "Continuer à boire",
     {},
     {
      "p": 4,
      "a": 1
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_puits.png",
   "usure": 3
  },
  {
   "rang": 6,
   "id": "horde",
   "t": "La horde des cendres",
   "th": "morts",
   "ty": "L",
   "tx": "Elle vient des landes, couverte de cendre. Derrière elle, l'herbe ne repousse pas.",
   "o": [
    [
     "Barrer la route de pieux",
     {
      "bois": 12,
      "or": 30
     },
     {
      "m": 1,
      "p": -1
     }
    ],
    [
     "Sortie des chevaliers",
     {
      "or": 45
     },
     {
      "m": 3,
      "p": -3
     }
    ],
    [
     "Prier toute la nuit",
     {},
     {
      "c": 3,
      "p": 4
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_horde.png",
   "usure": 3
  },
  {
   "rang": 7,
   "id": "nuit",
   "t": "La nuit sans aube",
   "th": "lune",
   "ty": "L",
   "tx": "Les cloches sonnent l'aube et il fait nuit. À midi, il fera encore nuit.",
   "o": [
    [
     "Allumer tous les feux",
     {
      "bois": 12,
      "nou": 10,
      "or": 25
     },
     {
      "p": -2
     }
    ],
    [
     "Tout donner au temple",
     {
      "or": 30
     },
     {
      "c": 4,
      "p": -2
     }
    ],
    [
     "Attendre",
     {},
     {
      "p": 5,
      "a": 2,
      "m": 2
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_nuit.png",
   "usure": 3
  }
 ],
 "lunes_sang_regle": "Événement OBLIGATOIRE à chaque lune de sang (Thomas, 2026-12-17) : la nuit tombe, puis l'événement suivant de la liste s'ouvre, jeu en pause. Chaque lune est pire que la précédente. Ordre = ordre des lunes de la partie (1 en an 1, 2 en an 2, 4 en an 3).",
 "widgets": {
  "escouade": [
   "defense"
  ],
  "age2": [
   "arbre"
  ],
  "reg8": [
   "c_vois"
  ],
  "lune1": [
   "lune",
   "peur"
  ]
 },
 "revision": 4
};
