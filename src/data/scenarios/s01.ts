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
  id: string; campagne: string; mission: number; titre: string; recit: string;
  objectifs: { id: string; texte: string; categorie?: string; difficulte?: number }[]; objectif_final: string;
  evenements_cles: { id: string; mois: number }[]; evenements: Evenement[]; carte: ElementCarte[];
}

export const S01: Scenario = {
 "id": "s01",
 "campagne": "La Lune Noire",
 "mission": 1,
 "titre": "Les premières terres",
 "recit": "Un seigneur que tu n'as jamais vu t'envoie gouverner une citadelle au bord du monde connu. Ton prédécesseur a disparu sans laisser un mot. Les vingt survivants qui t'attendent ne parlent pas de ce qui rôde dans la brume : ils ferment leurs volets avant la nuit.",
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
   "id": "lune1",
   "texte": "Passer la première lune de sang sans perdre de case",
   "categorie": "def",
   "difficulte": 2
  },
  {
   "id": "reg8",
   "texte": "Reprendre 8 régions",
   "categorie": "ter",
   "difficulte": 1
  }
 ],
 "objectif_final": "Atteindre la tour du nord et apprendre ce qu'il est advenu de l'ancien gouverneur",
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
   "tx": "Tu arrives avec la lettre scellée de ton seigneur. Dans la grande salle, la chaise du gouverneur est renversée, son repas encore sur la table. Les survivants attendent de savoir à qui obéir.",
   "o": [
    [
     "Lire la lettre lors d'un banquet",
     {
      "nou": 20
     },
     {
      "a": 1,
      "p": -1
     }
    ],
    [
     "Verser une offrande pour que le prêtre la bénisse",
     {
      "or": 15
     },
     {
      "c": 1,
      "p": -1
     }
    ],
    [
     "Brûler la lettre",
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
   "tx": "Trois bergers ne sont pas rentrés. On a retrouvé leurs moutons, intacts, rangés en cercle au bord de la brume. Aucune trace ne mène plus loin.",
   "o": [
    [
     "Envoyer la milice fouiller",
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
     "Faire sonner les cloches toute la nuit",
     {
      "or": 10
     },
     {
      "c": 1
     }
    ],
    [
     "Interdire de parler des bergers",
     {},
     {
      "p": 2,
      "a": 1
     },
     {
      "suite": [
       "loupblanc",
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
   "tx": "Au fond d'une caverne, un carnet trempé. Les dernières pages comptent les nuits jusqu'à la lune rouge, puis s'arrêtent sur un mot : « nord ».",
   "o": [
    [
     "Le confier au Clergé avec une dot",
     {
      "or": 10
     },
     {
      "c": 1,
      "p": -1
     }
    ],
    [
     "Le garder pour toi",
     {},
     {
      "a": 1,
      "p": 1
     }
    ],
    [
     "Le jeter au feu",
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
   "tx": "La neige tombe trop tôt. La nuit, on entend marcher sur les remparts, alors qu'aucune sentinelle n'y est postée.",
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
   "id": "loupblanc",
   "t": "Le loup blanc",
   "th": "betes",
   "ty": "C",
   "an": [
    1,
    3
   ],
   "tx": "Il est revenu, plus grand que dans les récits, et il ne chasse pas : il observe la citadelle depuis la lisière. Les chiens ne dorment plus.",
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
   "x": 766,
   "y": 640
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
   "l": "e:loupblanc",
   "d": "bord"
  }
 ]
};
