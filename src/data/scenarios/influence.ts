/**
 * Événements d'influence (fil événements, demande de Thomas du 2026-12-16 : plus l'influence d'une faction devient
 * critique, dans un sens ou dans l'autre, plus ses événements sont graves). Généré depuis
 * claude/scenarios/evenements_influence.json ; ne pas modifier à la main.
 *
 * Chaque mois et pour chaque faction : niveau 0 si ≤ 15 %, 1 si ≥ 50 %, 2 si ≥ 70 %, 3 si ≥ 90 % (mêmes paliers que
 * les jauges) ; chance de déclenchement 25 / 15 / 30 / 60 % ; chaque fiche une seule fois par partie.
 */
import type { Evenement } from "./s01";

export interface EvenementInfluence extends Evenement { fac: "a" | "m" | "c"; niv: number }

export const CHANCE_NIVEAU = [0.25, 0.15, 0.3, 0.6];

export function niveauInfluence(v: number): number | null {
  if (v >= 90) return 3;
  if (v >= 70) return 2;
  if (v >= 50) return 1;
  if (v <= 15) return 0;
  return null;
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
          "or": 40
        },
        {
          "a": -1
        }
      ],
      [
        "Lui céder le bois du Gué",
        {
          "bois": 30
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
    "usure": 1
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
          "or": 50
        },
        {
          "a": -2,
          "m": 1
        }
      ],
      [
        "Exiger d'être reçu",
        {
          "or": 20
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
          "or": 40,
          "fer": 10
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
          "or": 100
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
    "usure": 3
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
        "Leur promettre une rente",
        {
          "or": 20
        },
        {
          "a": 1
        }
      ],
      [
        "Envoyer Gautier les ramener",
        {
          "or": 20,
          "nou": 10
        },
        {
          "a": 1,
          "m": 1
        }
      ],
      [
        "Les laisser partir",
        {},
        {
          "p": 2,
          "c": 1
        }
      ]
    ],
    "gravure": "claude/maquettes_menus/parchemins_s01/g_fa15.png",
    "usure": 0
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
          "or": 40
        },
        {
          "m": -1
        }
      ],
      [
        "Prendre sur la table des nobles",
        {
          "nou": 30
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
    "usure": 1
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
          "or": 50,
          "fer": 10
        },
        {
          "m": -2,
          "a": 1
        }
      ],
      [
        "Le lever en public",
        {
          "or": 20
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
    "usure": 2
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
          "or": 120
        },
        {
          "m": -3
        }
      ],
      [
        "Appeler les hommes du duc",
        {
          "or": 60,
          "nou": 40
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
    "usure": 3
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
          "or": 30
        },
        {
          "m": 1
        }
      ],
      [
        "Enrôler les fils de paysans",
        {
          "nou": 20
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
          "or": 40
        },
        {
          "c": -1
        }
      ],
      [
        "Inviter Odon à votre table",
        {
          "nou": 20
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
    "usure": 1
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
          "or": 30,
          "pie": 20
        },
        {
          "c": -2,
          "p": 1
        }
      ],
      [
        "Interdire les processions",
        {
          "or": 20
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
    "usure": 2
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
          "or": 100
        },
        {
          "c": -3
        }
      ],
      [
        "Faire enfermer Odon",
        {
          "or": 30,
          "fer": 10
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
    "usure": 3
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
          "or": 30
        },
        {
          "c": 1
        }
      ],
      [
        "Rendre les offices obligatoires",
        {
          "or": 15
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
    "usure": 0
  }
];
