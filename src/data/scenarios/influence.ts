/**
 * Événements d'influence (fil événements, demande de Thomas du 2026-12-16 : plus l'influence d'une faction devient
 * critique, dans un sens ou dans l'autre, plus ses événements sont graves). Généré depuis
 * claude/scenarios/evenements_influence.json ; ne pas modifier à la main.
 *
 * Chaque mois et pour chaque faction : niveau 0 si ≤ 15 %, 1 si ≥ 50 %, 2 si ≥ 70 %, 3 si ≥ 90 % (mêmes paliers que
 * les jauges) ; chance de déclenchement 25 / 15 / 30 / 60 % ; chaque fiche une seule fois par partie.
 */
import type { Evenement } from "./s01";

export interface EvenementInfluence extends Evenement { fac: "a" | "m" | "c"; niv: number; /** C448 : tirée seulement pendant ces saisons (sinon gardée pour plus tard). */ saisons?: string[]; /** Partie libre (fil ÉVÉNEMENTS, rév. 1) : titre, texte ou libellés sans personnage de la campagne. */ libre?: { t?: string; tx?: string; o?: string[] } }

export const CHANCE_NIVEAU = [0.25, 0.15, 0.3, 0.6];

export function niveauInfluence(v: number): number | null {
  if (v >= 90) return 3;
  if (v >= 70) return 2;
  if (v >= 50) return 1;
  if (v <= 15) return 0;
  return null;
}

/**
 * La fiche telle qu'elle s'affiche : en partie libre, le champ « libre » remplace le titre, le texte et les libellés
 * d'options qui nomment un personnage de la campagne (Thomas : personnages génériques en partie libre). Effets inchangés.
 */
export function versionLibre<T extends EvenementInfluence>(e: T): T {
  const l = e.libre;
  if (!l) return e;
  return { ...e, t: l.t ?? e.t, tx: l.tx ?? e.tx, o: l.o ? e.o.map((o, i) => [l.o![i] ?? o[0], ...o.slice(1)] as typeof o) : e.o };
}

export const EV_INFLUENCE: EvenementInfluence[] = [
 {
  "id": "fa50",
  "t": "Les doléances de dame Ysolde",
  "th": "nob",
  "ty": "F",
  "fac": "a",
  "niv": 1,
  "an": [
   1,
   3
  ],
  "tx": "Dame Ysolde dépose ses doléances. Elle a pris soin de les faire recopier en trois exemplaires.",
  "o": [
   [
    "Accorder une exemption d'impôt",
    {
     "or": 15
    },
    {
     "a": -1
    }
   ],
   [
    "Lui céder une partie des réserves de bois",
    {
     "bois": 8
    },
    {
     "a": -1
    }
   ],
   [
    "Promettre d'y réfléchir",
    {},
    {
     "a": 2
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fa50.png",
  "usure": 1,
  "libre": {
   "t": "Les doléances de la dame du manoir",
   "tx": "La dame du manoir dépose ses doléances. Elle a pris soin de les faire recopier en trois exemplaires."
  }
 },
 {
  "id": "fa70",
  "t": "Le conseil fermé",
  "th": "nob",
  "ty": "F",
  "fac": "a",
  "niv": 2,
  "an": [
   1,
   3
  ],
  "tx": "Les nobles tiennent conseil sans vous. La porte est gardée par vos propres hommes.",
  "o": [
   [
    "Acheter les gardes",
    {
     "or": 35
    },
    {
     "a": -2,
     "m": 1
    }
   ],
   [
    "Exiger d'être reçu",
    {
     "or": 15
    },
    {
     "a": -1,
     "p": 1
    }
   ],
   [
    "Attendre dehors",
    {},
    {
     "a": 3
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fa70.png",
  "usure": 2
 },
 {
  "id": "fa90",
  "t": "La couronne de paille",
  "th": "nob",
  "ty": "F",
  "fac": "a",
  "niv": 3,
  "an": [
   1,
   3
  ],
  "tx": "Dans la cour, on a couronné un épouvantail à votre effigie. Dame Ysolde a applaudi la première.",
  "o": [
   [
    "Faire arrêter dame Ysolde",
    {
     "or": 40
    },
    {
     "a": -3,
     "m": 2,
     "p": 1
    }
   ],
   [
    "Céder la moitié du trésor",
    {
     "or": 55
    },
    {
     "a": -2
    }
   ],
   [
    "Rire avec eux",
    {},
    {
     "a": 4
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fa90.png",
  "usure": 3,
  "libre": {
   "tx": "Dans la cour, on a couronné un épouvantail à votre effigie. La dame du manoir a applaudi la première.",
   "o": [
    "Faire arrêter la dame du manoir",
    "Céder la moitié du trésor",
    "Rire avec eux"
   ]
  }
 },
 {
  "id": "fa15",
  "t": "Les blasons décrochés",
  "th": "nob",
  "ty": "F",
  "fac": "a",
  "niv": 0,
  "an": [
   1,
   3
  ],
  "tx": "Trois familles nobles ont quitté la citadelle à l'aube. Elles ont emporté les chevaux.",
  "o": [
   [
    "Leur promettre une rente pour les faire revenir",
    {
     "or": 10
    },
    {
     "a": 1
    }
   ],
   [
    "Envoyer Gautier les ramener",
    {
     "or": 10,
     "nou": 4
    },
    {
     "a": 1,
     "m": 1
    }
   ],
   [
    "Les laisser partir, bon débarras",
    {},
    {
     "p": 2,
     "c": 1
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fa15.png",
  "usure": 0,
  "libre": {
   "o": [
    "Leur promettre une rente pour les faire revenir",
    "Envoyer le capitaine les ramener",
    "Les laisser partir, bon débarras"
   ]
  }
 },
 {
  "id": "fm50",
  "t": "La question de Gautier",
  "th": "mil",
  "ty": "F",
  "fac": "m",
  "niv": 1,
  "an": [
   1,
   3
  ],
  "tx": "Gautier pose une question simple : qui paie la garde quand il neige ? Il attend la réponse avant la relève.",
  "o": [
   [
    "Doubler la solde d'hiver",
    {
     "or": 15
    },
    {
     "m": -1
    }
   ],
   [
    "Prendre sur la table des nobles",
    {
     "nou": 8
    },
    {
     "m": -1,
     "a": 1
    }
   ],
   [
    "Ne pas répondre",
    {},
    {
     "m": 2
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fm50.png",
  "usure": 1,
  "saisons": [
   "hiver"
  ],
  "note_saison": "Thomas, 2026-12-21 10 h 39 : « L'événement La question de Gautier ne doit arriver qu'en hiver. » Hors de l'hiver, la fiche n'est pas tirée (elle reste disponible pour l'hiver suivant).",
  "libre": {
   "t": "La question du capitaine",
   "tx": "Le capitaine de la garde pose une question simple : qui paie la garde quand il neige ? Il attend la réponse avant la relève."
  }
 },
 {
  "id": "fm70",
  "t": "Le couvre-feu",
  "th": "mil",
  "ty": "F",
  "fac": "m",
  "niv": 2,
  "an": [
   1,
   3
  ],
  "tx": "Gautier a décrété le couvre-feu sans vous consulter. Les patrouilles fouillent les maisons, la vôtre comprise.",
  "o": [
   [
    "Nommer un second capitaine",
    {
     "or": 35
    },
    {
     "m": -2,
     "a": 1
    }
   ],
   [
    "Annuler le couvre-feu devant tous",
    {
     "or": 10
    },
    {
     "m": -1,
     "p": 1
    }
   ],
   [
    "Laisser faire",
    {},
    {
     "m": 3,
     "p": 1
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fm70.png",
  "usure": 2,
  "libre": {
   "tx": "Le capitaine a décrété le couvre-feu sans vous consulter. Les patrouilles fouillent les maisons, la vôtre comprise."
  }
 },
 {
  "id": "fm90",
  "t": "Les clés de la ville",
  "th": "mil",
  "ty": "F",
  "fac": "m",
  "niv": 3,
  "an": [
   1,
   3
  ],
  "tx": "Gautier se présente avec les clés de la ville. Il ne vient pas vous les rendre.",
  "o": [
   [
    "Payer la troupe un an d'avance",
    {
     "or": 45
    },
    {
     "m": -3
    }
   ],
   [
    "Appeler les hommes du duc",
    {
     "or": 40,
     "nou": 8
    },
    {
     "m": -2,
     "a": 2
    }
   ],
   [
    "Lui donner aussi le sceau",
    {},
    {
     "m": 4,
     "p": 1
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fm90.png",
  "usure": 3,
  "libre": {
   "tx": "Le capitaine se présente avec les clés de la ville. Il ne vient pas vous les rendre."
  }
 },
 {
  "id": "fm15",
  "t": "Les remparts vides",
  "th": "mil",
  "ty": "F",
  "fac": "m",
  "niv": 0,
  "an": [
   1,
   3
  ],
  "tx": "Personne n'a pris la garde de nuit. Les hallebardes sont rangées contre le mur, bien alignées.",
  "o": [
   [
    "Recruter au marché",
    {
     "or": 10
    },
    {
     "m": 1
    }
   ],
   [
    "Enrôler les fils de paysans",
    {
     "nou": 6
    },
    {
     "m": 1,
     "a": 1
    }
   ],
   [
    "Garder soi-même la porte",
    {},
    {
     "p": 2,
     "a": 1
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fm15.png",
  "usure": 0
 },
 {
  "id": "fc50",
  "t": "Le sermon de la nouvelle lune",
  "th": "foi",
  "ty": "F",
  "fac": "c",
  "niv": 1,
  "an": [
   1,
   3
  ],
  "tx": "Le prêtre Odon prêche contre l'impôt. Il cite votre nom deux fois, celui du duc une seule.",
  "o": [
   [
    "Payer la nouvelle cloche",
    {
     "or": 20
    },
    {
     "c": -1
    }
   ],
   [
    "Inviter Odon à votre table",
    {
     "nou": 6
    },
    {
     "c": -1,
     "a": 1
    }
   ],
   [
    "Le laisser prêcher",
    {},
    {
     "c": 2
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fc50.png",
  "usure": 1,
  "libre": {
   "tx": "Le prêtre prêche contre l'impôt. Il cite votre nom deux fois, celui du duc une seule.",
   "o": [
    "Payer la nouvelle cloche",
    "Inviter le prêtre à votre table",
    "Le laisser prêcher"
   ]
  }
 },
 {
  "id": "fc70",
  "t": "La procession de minuit",
  "th": "foi",
  "ty": "F",
  "fac": "c",
  "niv": 2,
  "an": [
   1,
   3
  ],
  "tx": "Odon promène les ossements sacrés autour des remparts, de nuit, sans votre accord. La foule le suit jusqu'à votre porte.",
  "o": [
   [
    "Fermer le temple pour travaux",
    {
     "or": 35
    },
    {
     "c": -2,
     "p": 1
    }
   ],
   [
    "Interdire les processions",
    {
     "or": 10
    },
    {
     "c": -1,
     "m": 1
    }
   ],
   [
    "Rejoindre la procession",
    {},
    {
     "c": 3
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fc70.png",
  "usure": 2,
  "libre": {
   "tx": "Le prêtre promène les ossements sacrés autour des remparts, de nuit, sans votre accord. La foule le suit jusqu'à votre porte."
  }
 },
 {
  "id": "fc90",
  "t": "Le tribunal du temple",
  "th": "foi",
  "ty": "F",
  "fac": "c",
  "niv": 3,
  "an": [
   1,
   3
  ],
  "tx": "Odon a convoqué un tribunal du temple. La plaque du banc des accusés est déjà gravée à votre nom.",
  "o": [
   [
    "Payer le grand prêtre pour le rappeler",
    {
     "or": 55
    },
    {
     "c": -3
    }
   ],
   [
    "Faire enfermer Odon",
    {
     "or": 35
    },
    {
     "c": -2,
     "m": 2,
     "p": 2
    }
   ],
   [
    "Se présenter au tribunal",
    {},
    {
     "c": 4,
     "p": 2
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fc90.png",
  "usure": 3,
  "libre": {
   "tx": "Le prêtre a convoqué un tribunal du temple. La plaque du banc des accusés est déjà gravée à votre nom.",
   "o": [
    "Payer le grand prêtre pour le rappeler",
    "Faire enfermer le prêtre",
    "Se présenter au tribunal"
   ]
  }
 },
 {
  "id": "fc15",
  "t": "Le temple vide",
  "th": "foi",
  "ty": "F",
  "fac": "c",
  "niv": 0,
  "an": [
   1,
   3
  ],
  "tx": "Plus personne au temple depuis la fête des moissons. Odon prêche pour les bancs ; il trouve qu'ils écoutent mieux.",
  "o": [
   [
    "Faire repeindre le temple",
    {
     "or": 15
    },
    {
     "c": 1
    }
   ],
   [
    "Rendre les offices obligatoires",
    {
     "or": 10
    },
    {
     "c": 1,
     "m": 1
    }
   ],
   [
    "Laisser le temple fermer",
    {},
    {
     "p": 2,
     "a": 1
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fc15.png",
  "usure": 0,
  "libre": {
   "tx": "Plus personne au temple depuis la fête des moissons. Le prêtre prêche pour les bancs ; il trouve qu'ils écoutent mieux."
  }
 }
];
