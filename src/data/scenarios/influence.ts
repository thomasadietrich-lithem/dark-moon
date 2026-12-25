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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Dame Ysolde ne paie plus d'impôt. Deux autres familles nobles demandent la même faveur."
     }
    }
   ],
   [
    "Lui céder une partie des réserves de /w",
    {
     "bois": 8
    },
    {
     "a": -1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez donné du bois à dame Ysolde. Elle l'a revendu au marché, deux fois plus cher."
     }
    }
   ],
   [
    "Promettre d'y réfléchir",
    {},
    {
     "a": 2
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous aviez promis de réfléchir aux doléances de dame Ysolde. Elle répète votre promesse à chaque dîner, et les nobles en rient."
     }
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
    },
    {
     "retour": {
      "jours": [
       10,
       20
      ],
      "texte": "Les gardes que vous avez payés vous ont ouvert la porte du conseil. Les nobles y parlaient déjà de votre remplaçant."
     }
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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les nobles vous ont laissé une place à leur conseil. Depuis, ils se réunissent ailleurs, sans vous dire où."
     }
    }
   ],
   [
    "Attendre dehors",
    {},
    {
     "a": 3
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez attendu devant la porte du conseil. Les nobles ont voté sans vous, et ont baissé leur propre impôt.",
      "gain": {
       "or": -4
      }
     }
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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait arrêter dame Ysolde, puis vous avez dû la libérer. Les nobles baissent les yeux quand vous passez."
     }
    }
   ],
   [
    "Céder la moitié du trésor",
    {
     "or": 55
    },
    {
     "a": -2
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez donné la moitié du trésor aux nobles. Ils ont brûlé l'épouvantail, mais ils ont gardé la couronne."
     }
    }
   ],
   [
    "Rire avec eux",
    {},
    {
     "a": 4
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez ri de l'épouvantail avec les nobles. Le lendemain, il portait une corde autour du cou.",
      "ecran": true
     }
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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez promis une rente aux trois familles nobles. Elles sont revenues, avec la moitié des chevaux."
     }
    }
   ],
   [
    "Envoyer le capitaine Gautier les ramener",
    {
     "or": 10,
     "nou": 4
    },
    {
     "a": 1,
     "m": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le capitaine Gautier a ramené les trois familles nobles. Elles sont rentrées à pied, derrière leurs chevaux."
     }
    }
   ],
   [
    "Les laisser partir, bon débarras",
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
      "texte": "Vous avez laissé partir trois familles nobles. Des sans-abri dorment maintenant dans leurs salles vides."
     }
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
  "t": "La question du capitaine Gautier",
  "th": "mil",
  "ty": "F",
  "fac": "m",
  "niv": 1,
  "an": [
   1,
   3
  ],
  "tx": "Le capitaine Gautier pose une question simple : qui paie la garde quand il neige ? Il attend la réponse avant la relève.",
  "o": [
   [
    "Doubler la solde d'hiver",
    {
     "or": 15
    },
    {
     "m": -1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez doublé la solde de la garde. Aucun soldat ne manque plus à la relève."
     }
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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "La garde a mangé la part des nobles. Dame Ysolde a fait compter les couverts d'argent, et il en manque six."
     }
    }
   ],
   [
    "Ne pas répondre",
    {},
    {
     "m": 2
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous n'avez pas répondu au capitaine Gautier. Deux gardes ont quitté leur poste, et on a volé dans le trésor.",
      "gain": {
       "or": -4
      }
     }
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
  "tx": "Le capitaine Gautier a décrété le couvre-feu sans vous consulter. Cette nuit, une patrouille a battu un boulanger qui allait au four.",
  "o": [
   [
    "Faire pendre la patrouille",
    {},
    {
     "m": -2,
     "p": 2
    },
    {
     "morts": 2,
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Depuis la pendaison, les autres patrouilles refusent de sortir la nuit. Plus personne ne surveille les rues.",
      "ecran": true
     },
     "role": "dur"
    }
   ],
   [
    "Nommer un second capitaine",
    {
     "or": 25
    },
    {
     "m": -1
    },
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le second capitaine a levé le couvre-feu. Le boulanger a rouvert son four la nuit même."
     }
    }
   ],
   [
    "Laisser faire",
    {},
    {
     "m": 3,
     "p": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le boulanger a été remplacé. Le pain est moins bon."
     },
     "role": "pire"
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fm70.png",
  "usure": 2,
  "libre": {
   "tx": "Le capitaine a décrété le couvre-feu sans vous consulter. Cette nuit, une patrouille a battu un boulanger qui allait au four."
  },
  "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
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
  "tx": "Le capitaine Gautier se présente avec les clés de la ville. Il ne vient pas vous les rendre.",
  "o": [
   [
    "Payer la troupe un an d'avance",
    {
     "or": 45
    },
    {
     "m": -3
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez payé la troupe un an d'avance. Le capitaine Gautier vous a rendu les clés de la ville, sauf une."
     }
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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les hommes du duc gardent la ville avec les vôtres. Ils posent beaucoup de questions sur messire Aymeric."
     }
    }
   ],
   [
    "Lui donner aussi le sceau",
    {},
    {
     "m": 4,
     "p": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez donné votre sceau au capitaine Gautier. Il a signé en votre nom la condamnation de deux hommes.",
      "ecran": true
     }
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
  "tx": "Personne n'a pris la garde de nuit. Il reste les fils de paysans ; le plus jeune pose sa hallebarde pour se moucher.",
  "o": [
   [
    "Enrôler les garçons dès douze ans",
    {},
    {
     "m": 2,
     "p": 1
    },
    {
     "morts": 1,
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Un garçon manque à l'appel. On a rangé sa hallebarde, la plus courte."
     },
     "role": "dur"
    }
   ],
   [
    "Recruter au marché",
    {
     "or": 10
    },
    {
     "m": 1
    },
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les soldats recrutés au marché gardent les remparts. Les fils des paysans sont rentrés chez eux."
     }
    }
   ],
   [
    "Garder soi-même la porte",
    {},
    {
     "p": 2,
     "a": 1
    },
    {
     "role": "pire",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez gardé la porte sans aide. Des voleurs sont passés par le mur que personne ne surveillait.",
      "gain": {
       "nourriture": -4
      }
     }
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fm15.png",
  "usure": 0,
  "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez payé la nouvelle cloche du temple. Le prêtre Odon ne cite plus votre nom dans ses sermons."
     }
    }
   ],
   [
    "Inviter le prêtre Odon à votre table",
    {
     "nou": 6
    },
    {
     "c": -1,
     "a": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le prêtre Odon a mangé à votre table. Son sermon suivant parlait du pain, et plus de l'impôt."
     }
    }
   ],
   [
    "Le laisser prêcher",
    {},
    {
     "c": 2
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé le prêtre Odon prêcher contre l'impôt. Des familles cachent maintenant leur or au collecteur.",
      "gain": {
       "or": -3
      }
     }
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
  "tx": "Le prêtre Odon promène les ossements sacrés autour des remparts, de nuit, sans votre accord. La foule le suit jusqu'à votre porte.",
  "o": [
   [
    "Fermer le temple pour travaux",
    {
     "or": 35
    },
    {
     "c": -2,
     "p": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fermé le temple pour travaux. Les fidèles prient dans la rue, devant la porte clouée."
     }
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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez interdit les processions. Le prêtre Odon garde les ossements sacrés chez lui, et ses fidèles viennent en secret."
     }
    }
   ],
   [
    "Rejoindre la procession",
    {},
    {
     "c": 3
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez suivi la procession du prêtre Odon. Les fidèles racontent que vous lui obéissez."
     }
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
  "tx": "Le prêtre Odon a convoqué un tribunal du temple. La plaque du banc des accusés est déjà gravée à votre nom.",
  "o": [
   [
    "Brûler le temple, portes fermées",
    {
     "bois": 6
    },
    {
     "c": -3,
     "p": 3
    },
    {
     "morts": 3,
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "On n'a pas retrouvé la plaque à votre nom. On a retrouvé les gonds, tordus."
     },
     "role": "dur"
    }
   ],
   [
    "Le faire rappeler contre de l'or",
    {
     "or": 35
    },
    {
     "c": -2
    },
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le juge du temple est parti avec votre or. Le prêtre Odon a gardé la plaque à votre nom."
     }
    }
   ],
   [
    "Se présenter au tribunal",
    {},
    {
     "c": 4,
     "p": 2
    },
    {
     "role": "pire",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le tribunal du temple vous a jugé responsable de tous les malheurs du pays. Personne ne vous salue plus dans la rue.",
      "ecran": true
     }
    }
   ]
  ],
  "gravure": "claude/maquettes_menus/parchemins_s01/g_fc90.png",
  "usure": 3,
  "libre": {
   "tx": "Le prêtre a convoqué un tribunal du temple. La plaque du banc des accusés est déjà gravée à votre nom."
  },
  "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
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
  "tx": "Plus personne au temple depuis la fête des moissons. Le prêtre Odon prêche pour les bancs ; il trouve qu'ils écoutent mieux.",
  "o": [
   [
    "Faire repeindre le temple",
    {
     "or": 15
    },
    {
     "c": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait repeindre le temple. Quelques familles sont revenues écouter le prêtre Odon."
     }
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
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez rendu les offices obligatoires. Le temple est plein, et personne n'écoute le prêtre Odon."
     }
    }
   ],
   [
    "Laisser le temple fermer",
    {},
    {
     "p": 2,
     "a": 1
    },
    {
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé le temple fermer. Le prêtre Odon prêche maintenant sur la place, sous la pluie."
     }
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
