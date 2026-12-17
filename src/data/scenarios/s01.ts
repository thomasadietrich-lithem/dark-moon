/**
 * Scénario 1 de la campagne « La Lune Noire » (fil gestionnaire de partie, 2026-12-16 ; Thomas : « implémente le s01 »).
 * Copie de /mnt/project-files/claude/scenarios/s01.json (source : src/data/scenarios/s01.json). Durées non calibrées.
 * Effets : a / m / c = influence des Aristocrates, Miliciens, Clergé ; p = Peur ; une flèche = 3,5 points × l'année.
 * Coûts : or, nou (nourriture), bois. Carte en coordonnées 1600 × 900 (×0,8 pour la carte du jeu).
 */
export type Effets = Partial<Record<"a" | "m" | "c" | "p", number>>;
export type Option = [string, Record<string, number>, Effets, { suite?: [string, number] }?];
export interface Evenement { id: string; t: string; th: string; ty: string; an: number[]; tx: string; o: Option[] }
export interface ElementCarte { el: string; x: number; y: number; l?: string; d?: string }
export interface Scenario {
  id: string; revision?: number; themes?: string[]; campagne: string; mission: number; titre: string; recit: string;
  objectifs: { id: string; texte: string; categorie?: string; difficulte?: number }[]; objectif_final: string;
  /** Widgets animés par objectif (Thomas, 2026-12-17) ; « _fin » = objectif final. */
  widgets?: Record<string, string[]>;
  evenements_cles: { id: string; mois: number }[]; evenements: Evenement[]; carte: ElementCarte[];
  /** Événement obligatoire de chaque lune de sang, dans l'ordre des lunes, de pire en pire (Thomas, 2026-12-17). */
  lunes_sang?: Evenement[];
  /** Lieu de l'objectif final, sans picto sur la carte (Thomas, 2026-12-17). */
  lieu_final?: { nom: string; x: number; y: number; note?: string };
  [cle: string]: unknown;
}

export const S01: Scenario = {
 "id": "s01",
 "revision": 6,
 "campagne": "La Lune Noire",
 "mission": 1,
 "titre": "Les premières terres",
 "recit": "Le duc Enguerrand vous a confié une citadelle, vingt bouches à nourrir et une lettre pour votre prédécesseur, messire Aymeric. Aymeric n'est plus là pour la lire.",
 "themes": [
  "morts",
  "clim"
 ],
 "objectifs": [
  {
   "id": "explore3",
   "texte": "Explorer 3 régions autour de la citadelle",
   "categorie": "ter",
   "difficulte": 1
  },
  {
   "id": "champs1",
   "texte": "Revendiquer un pré et y bâtir des Champs",
   "categorie": "eco",
   "difficulte": 1
  },
  {
   "id": "scierie",
   "texte": "Bâtir une Scierie",
   "categorie": "eco",
   "difficulte": 1
  },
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
   "texte": "Passer la première lune de sang sans perdre de case",
   "categorie": "def",
   "difficulte": 2
  }
 ],
 "objectif_final": "Atteindre la tour de Malbuisson et apprendre ce qu'est devenu Aymeric",
 "evenements_cles": [
  {
   "id": "arrivee",
   "mois": 1
  },
  {
   "id": "disparus",
   "mois": 4
  },
  {
   "id": "premierhiver",
   "mois": 5
  },
  {
   "id": "journal",
   "mois": 8
  }
 ],
 "evenements": [
  {
   "id": "arrivee",
   "t": "Le sceau du seigneur",
   "th": "nob",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "La lettre du duc est adressée à messire Aymeric. Son assiette est encore sur la table, le pain pas entamé.",
   "o": [
    [
     "La lire aux nobles, au banquet",
     {
      "nou": 3
     },
     {
      "a": 1,
      "p": -1
     }
    ],
    [
     "Faire dire une messe pour Aymeric",
     {
      "or": 5
     },
     {
      "c": 1,
      "p": -1
     }
    ],
    [
     "La brûler sans l'ouvrir",
     {},
     {
      "a": 1,
      "c": 1,
      "p": 1
     }
    ]
   ]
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
   "tx": "Trois bergers manquent depuis la Saint-Jean. Leurs bêtes sont rentrées seules, la laine sèche, alors qu'il a plu toute la nuit.",
   "o": [
    [
     "Envoyer Gautier et ses hommes",
     {
      "or": 8,
      "nou": 3
     },
     {
      "m": 1,
      "p": -1
     }
    ],
    [
     "Sonner les cloches jusqu'à l'aube",
     {
      "or": 4
     },
     {
      "c": 1
     }
    ],
    [
     "Défendre d'en parler",
     {},
     {
      "p": 2,
      "a": 1
     },
     {
      "suite": [
       "guetteur",
       5
      ]
     }
    ]
   ]
  },
  {
   "id": "journal",
   "t": "Le journal de l'ancien gouverneur",
   "th": "lune",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Dans la caverne, un carnet de la main d'Aymeric. Les dernières pages ne contiennent que des dates, et un nom : Malbuisson.",
   "o": [
    [
     "Le faire recopier pour le duc",
     {
      "or": 10
     },
     {
      "a": 1,
      "p": -1
     }
    ],
    [
     "Le confier au père Odon, avec un cierge pour Aymeric",
     {
      "or": 2
     },
     {
      "c": 1,
      "p": -1
     }
    ],
    [
     "Le brûler",
     {},
     {
      "p": 2,
      "c": 1
     }
    ]
   ]
  },
  {
   "id": "premierhiver",
   "t": "Avant le premier hiver",
   "th": "clim",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Gel blanc sur les prés à la Saint-Denis. Gautier a compté les sacs du grenier : de quoi tenir jusqu'à Noël, pas au-delà.",
   "o": [
    [
     "Acheter du grain aux nobles",
     {
      "or": 10
     },
     {
      "a": 1,
      "p": -1
     }
    ],
    [
     "Fumer la viande du bétail",
     {
      "bois": 6
     },
     {
      "p": -1
     }
    ],
    [
     "Compter sur la Providence",
     {},
     {
      "p": 2,
      "c": 1
     }
    ]
   ]
  },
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
      "or": 12,
      "nou": 5
     },
     {
      "m": 2,
      "p": -2
     }
    ],
    [
     "Faire exorciser la lisière",
     {
      "or": 8
     },
     {
      "c": 2,
      "p": -1
     }
    ],
    [
     "Abandonner les champs",
     {},
     {
      "p": 2,
      "a": 1
     }
    ]
   ]
  }
 ],
 "carte": [
  {
   "el": "base",
   "x": 451,
   "y": 291
  }
 ],
 "declencheurs": {
  "explo": "Quand on explore la case",
  "rev": "Quand on revendique la case",
  "bord": "Quand notre frontière touche la case",
  "bat": "Quand on construit sur la case",
  "lune": "À la pleine lune si la case est à nous",
  "date": "À date fixe (événement clé)"
 },
 "personnages": {
  "duc": "le duc Enguerrand",
  "ancien_gouverneur": "messire Aymeric",
  "aristocrates": "dame Ysolde",
  "miliciens": "le capitaine Gautier",
  "clerge": "le père Odon"
 },
 "lieux": {
  "tour_du_nord": "la tour de Malbuisson"
 },
 "standard": "claude/STANDARD_ECRITURE.md",
 "cimente": {
  "version": 1,
  "date": "2026-12-17",
  "note": "Thomas : seulement la base sur la carte pour l'instant"
 },
 "lieu_final": {
  "nom": "tour de Malbuisson",
  "x": 1010,
  "y": 120,
  "note": "Lieu de l'objectif final, sans picto sur la carte pour l'instant"
 },
 "widgets": {
  "explore3": [
   "c_inc"
  ],
  "champs1": [
   "c_vois",
   "res_nou"
  ],
  "scierie": [
   "c_bat",
   "res_bois"
  ],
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
  ],
  "_fin": [
   "direction"
  ]
 },
 "standard_note": "Vouvoiement et règles d influence : STANDARD_ECRITURE.md",
 "couts_note": "Coûts de la mission 1 à l échelle du stock de départ (or 30, nourriture 20, bois 10) : Thomas, 2026-12-17"
};
