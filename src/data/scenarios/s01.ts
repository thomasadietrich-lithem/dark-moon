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
  evenements_cles: { id: string; mois: number }[]; evenements: Evenement[]; carte: ElementCarte[];
  /** Lieu de l'objectif final, sans picto sur la carte (Thomas, 2026-12-17). */
  lieu_final?: { nom: string; x: number; y: number; note?: string };
  [cle: string]: unknown;
}

export const S01: Scenario = {
 "id": "s01",
 "revision": 3,
 "campagne": "La Lune Noire",
 "mission": 1,
 "titre": "Les premières terres",
 "recit": "Le duc Enguerrand t'a confié une citadelle, vingt bouches à nourrir et une lettre pour ton prédécesseur, messire Aymeric. Aymeric n'est plus là pour la lire.",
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
   "id": "journal",
   "mois": 8
  },
  {
   "id": "premierhiver",
   "mois": 11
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
      "nou": 20
     },
     {
      "a": 1,
      "p": -1
     }
    ],
    [
     "La faire bénir par le père Odon",
     {
      "or": 15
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
      "or": 20,
      "nou": 10
     },
     {
      "m": 1,
      "p": -1
     }
    ],
    [
     "Sonner les cloches jusqu'à l'aube",
     {
      "or": 10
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
     "Le donner au père Odon",
     {
      "or": 10
     },
     {
      "c": 1,
      "p": -1
     }
    ],
    [
     "Le garder sous clé",
     {},
     {
      "a": 1,
      "p": 1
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
   "t": "Le premier hiver",
   "th": "clim",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Il neige à la Toussaint. Gautier jure qu'on a marché sur le chemin de ronde cette nuit ; il était seul de garde.",
   "o": [
    [
     "Rentrer tout le bois",
     {
      "bois": 40
     },
     {
      "p": -1
     }
    ],
    [
     "Abattre le bétail",
     {
      "nou": 20
     },
     {
      "a": 1
     }
    ],
    [
     "Serrer les dents",
     {},
     {
      "p": 2,
      "m": 1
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
      "or": 40,
      "nou": 20
     },
     {
      "m": 2,
      "p": -2
     }
    ],
    [
     "Lui laisser une offrande",
     {
      "or": 20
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
  },
  {
   "el": "obj",
   "x": 640,
   "y": 600,
   "l": "o:explore3"
  },
  {
   "el": "men",
   "x": 300,
   "y": 250,
   "l": "e:disparus",
   "d": "date"
  },
  {
   "el": "caverne",
   "x": 900,
   "y": 740,
   "l": "e:journal",
   "d": "explo"
  },
  {
   "el": "tour",
   "x": 1010,
   "y": 120,
   "l": "e:guetteur",
   "d": "bord"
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
  "note": "Base déplacée par Thomas, 4 éléments gardés"
 }
};
