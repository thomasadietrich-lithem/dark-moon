/**
 * Scénario 1 de la campagne « La Lune Noire » (fil gestionnaire de partie, 2026-12-16 ; Thomas : « implémente le s01 »).
 * Copie de /mnt/project-files/claude/scenarios/s01.json (source : src/data/scenarios/s01.json). Durées non calibrées.
 * Effets : a / m / c = influence des Aristocrates, Miliciens, Clergé ; p = Peur ; une flèche = 3,5 points × l'année.
 * Coûts : or, nou (nourriture), bois. Carte en coordonnées 1600 × 900 (×0,8 pour la carte du jeu).
 */
export type Effets = Partial<Record<"a" | "m" | "c" | "p", number>>;
export type Option = [string, Record<string, number>, Effets, { suite?: [string, number] }?];
export interface Evenement { id: string; t: string; th: string; ty: string; an?: number[]; tx: string; o: Option[]; rang?: number; /** Gravure à l'encre (claude/maquettes_menus/parchemins_s01/g_<id>.png, fil événements, révision 9). */ gravure?: string; /** Usure du parchemin, 0 à 3 (taches, bords brûlés, sang). */ usure?: number }
export interface ElementCarte { el: string; x: number; y: number; l?: string; d?: string }
export interface Scenario {
  id: string; revision?: number; themes?: string[]; campagne: string; mission: number; titre: string; recit: string;
  /** Ressources de départ de la mission, fixes (Thomas, 2026-12-18 : en campagne, « un montant fixe », choisi mission par mission). */
  depart?: Record<string, number>;
  objectifs: { id: string; texte: string; categorie?: string; difficulte?: number }[]; objectif_final: string;
  /** Widgets animés par objectif (Thomas, 2026-12-17) ; « _fin » = objectif final. */
  widgets?: Record<string, string[]>;
  evenements_cles: { id: string; mois: number }[]; evenements: Evenement[]; carte: ElementCarte[];
  /** Événement obligatoire de chaque lune de sang, dans l'ordre des lunes, de pire en pire (Thomas, 2026-12-17). */
  lunes_sang?: Evenement[];
  /** Lieu de l'objectif final, sans picto sur la carte (Thomas, 2026-12-17). */
  lieu_final?: { nom: string; x: number; y: number; note?: string };
  /** Attaques écrites dans l'atelier (révision 10) : une bande qui arrive à un moment donné du scénario. */
  attaques?: { id: string; quand: string; objectif?: string; delai_jours?: number; famille: string; cranes: number; tuile: number; but?: string; surprise?: boolean; note?: string }[];
  [cle: string]: unknown;
}

export const S01: Scenario = {
 "id": "s01",
 "revision": 15,
 "campagne": "La Lune Noire",
 "mission": 1,
 "depart": {
  "or": 40,
  "bois": 30
 },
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
   "tx": "La lettre du duc est adressée à messire Aymeric. Son assiette est encore sur la table, le pain n'est pas entamé.",
   "o": [
    [
     "La lire aux nobles, au banquet",
     {
      "nou": 2
     },
     {
      "a": 1,
      "p": -1
     }
    ],
    [
     "Faire veiller Aymeric au temple",
     {
      "or": 2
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
      "p": 1
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_arrivee.png",
   "usure": 0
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
     "Envoyer Gautier et ses hommes",
     {
      "or": 3
     },
     {
      "m": 1,
      "p": -1
     }
    ],
    [
     "Sonner les cloches jusqu'à l'aube",
     {
      "or": 2
     },
     {
      "c": 1,
      "p": -1
     }
    ],
    [
     "Défendre d'en parler",
     {},
     {
      "p": 1
     },
     {
      "suite": [
       "guetteur",
       5
      ]
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_disparus.png",
   "usure": 0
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
     "Le confier au prêtre Odon, avec une lampe pour Aymeric",
     {
      "or": 5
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
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_journal.png",
   "usure": 0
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
   "tx": "Gel blanc sur les prés dès la mi-octobre. Gautier a compté les sacs du grenier : de quoi tenir jusqu'au solstice d'hiver, pas au-delà.",
   "o": [
    [
     "Acheter du grain aux nobles",
     {
      "or": 5
     },
     {
      "a": 1,
      "p": -1
     }
    ],
    [
     "Fumer la viande du bétail",
     {
      "bois": 3
     },
     {
      "p": -1
     }
    ],
    [
     "Compter sur les dieux",
     {},
     {
      "p": 1,
      "c": 1
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_premierhiver.png",
   "usure": 0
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
  "clerge": "le prêtre Odon"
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
 "couts_note": "Coûts recalés le 2026-12-17 sur une partie simulée (démo 0.0.68) : an 1 environ 12 or-équivalent par option, lunes de sang 12 → 70 selon le rang, événements d'influence 15 / 20 / 35 / 55 selon le palier. Ni pierre ni fer dans le scénario 1 (on n'y atteint pas l'Âge III), briques seulement aux deux dernières lunes. Vivres et bois plafonnés à 5 (an 1), 8 puis 12. Les 3 premières fiches (sceau, bergers, premier hiver) servent d'apprentissage : coûts de 2 à 5 et un seul petit effet par option (Thomas, 2026-12-17).",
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
     "Consacrer chaque tombe",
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
     "Brûler les ponts",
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
 ]
};
