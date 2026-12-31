/** Ennuis d'une réserve trop haute (D357). Généré par scripts/scenarios.py depuis claude/scenarios/evenements_reserves.json. */
import type { EvReserve } from "../../core/reserves_hautes";

export const EV_RESERVES: EvReserve[] = [
 {
  "id": "haut_coffre",
  "t": "Le garde du coffre",
  "th": "eco",
  "ty": "F",
  "gravure": "obj_coffre",
  "tx": "Un garde a volé de l'or dans votre coffre pour soigner son fils. Toute la citadelle sait maintenant où dort votre or.",
  "source": "or",
  "o": [
   [
    "Pendre le garde devant tous",
    {},
    {
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez pendu le garde qui volait votre or. Personne n'a plus touché au coffre, et son fils mendie à la porte."
     }
    }
   ],
   [
    "Payer d'autres gardes pour surveiller le coffre",
    {},
    {},
    {
     "role": "neutre",
     "perte_pct": {
      "or": 15
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Quatre gardes surveillent maintenant votre coffre. Le premier a gardé sa place, et son fils va mieux."
     }
    }
   ],
   [
    "Fermer les yeux sur le vol",
    {},
    {
     "m": 1
    },
    {
     "role": "pire",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé le garde voler votre or. Les autres gardes l'ont imité, et un quart du coffre a disparu.",
      "perte_pct": {
       "or": 25
      }
     }
    }
   ]
  ]
 },
 {
  "id": "haut_fioles",
  "t": "Les fioles troubles",
  "th": "eco",
  "ty": "F",
  "gravure": "peu_paysanne",
  "tx": "Vos remèdes ont attendu trop longtemps, et certains sont devenus du poison. La guérisseuse ne sait plus lesquels.",
  "source": "remedes",
  "o": [
   [
    "Les faire goûter à un vieux malade",
    {},
    {
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Un vieux malade a goûté toutes vos fioles. Il a trouvé celles qui étaient du poison, et il en est mort."
     }
    }
   ],
   [
    "Jeter les fioles les plus vieilles",
    {},
    {},
    {
     "role": "neutre",
     "perte_pct": {
      "remedes": 25
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait jeter les plus vieilles fioles. Les remèdes qui restent sont bons."
     }
    }
   ],
   [
    "Garder toutes les fioles sans rien dire",
    {},
    {},
    {
     "role": "pire",
     "morts": 2,
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez gardé toutes les fioles sans rien dire. Deux malades ont bu du poison en croyant se soigner.",
      "avec_morts": true,
      "effets": {
       "p": 1
      }
     }
    }
   ]
  ]
 },
 {
  "id": "haut_vendeuse",
  "t": "La vendeuse de fioles",
  "th": "eco",
  "ty": "F",
  "gravure": "peu_marche",
  "tx": "L'aide de la guérisseuse vend vos remèdes aux familles riches. Avec cet or, elle nourrit ses trois enfants.",
  "source": "remedes",
  "o": [
   [
    "La chasser avec ses enfants",
    {},
    {
     "p": 1
    },
    {
     "role": "dur",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez chassé la vendeuse de fioles. On l'a vue sur la route avec deux enfants, et non plus trois."
     }
    }
   ],
   [
    "La payer pour qu'elle arrête",
    {
     "or": 8
    },
    {},
    {
     "role": "neutre",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous payez l'aide de la guérisseuse chaque semaine. Plus aucune fiole n'a disparu."
     }
    }
   ],
   [
    "La laisser vendre vos fioles",
    {},
    {
     "a": 1
    },
    {
     "role": "pire",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé vendre vos remèdes aux familles riches. Un quart des fioles est parti.",
      "perte_pct": {
       "remedes": 25
      }
     }
    }
   ]
  ]
 },
 {
  "id": "haut_briques",
  "t": "La pile de briques",
  "th": "eco",
  "ty": "F",
  "gravure": "briquetier",
  "tx": "Une pile de briques trop haute est tombée sur deux enfants. Les mères demandent que vous vidiez la réserve.",
  "source": "argile",
  "o": [
   [
    "Pendre le maçon qui a empilé les briques",
    {},
    {
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez pendu le maçon qui avait empilé les briques. Il disait que c'était votre ordre."
     }
    }
   ],
   [
    "Donner les briques en trop aux familles",
    {},
    {
     "p": -1
    },
    {
     "role": "neutre",
     "perte_pct": {
      "argile": 25
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez donné les briques en trop aux familles. Elles ont bâti un muret autour des deux tombes."
     }
    }
   ],
   [
    "Laisser la pile comme elle est",
    {},
    {},
    {
     "role": "pire",
     "morts": 1,
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous n'avez pas touché à la pile de briques. Elle est tombée une deuxième fois, sur un ouvrier.",
      "avec_morts": true,
      "effets": {
       "p": 1
      }
     }
    }
   ]
  ]
 },
 {
  "id": "haut_pierres",
  "t": "La pile de pierres",
  "th": "eco",
  "ty": "F",
  "gravure": "bat_carriere",
  "tx": "Une pile de pierres trop haute est tombée sur deux enfants. Les mères demandent que vous vidiez la réserve.",
  "source": "pierre",
  "o": [
   [
    "Pendre le maçon qui a empilé les pierres",
    {},
    {
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez pendu le maçon qui avait empilé les pierres. Il disait que c'était votre ordre."
     }
    }
   ],
   [
    "Donner les pierres en trop aux familles",
    {},
    {
     "p": -1
    },
    {
     "role": "neutre",
     "perte_pct": {
      "pierre": 25
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez donné les pierres en trop aux familles. Elles ont bâti un muret autour des deux tombes."
     }
    }
   ],
   [
    "Laisser la pile comme elle est",
    {},
    {},
    {
     "role": "pire",
     "morts": 1,
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous n'avez pas touché à la pile de pierres. Elle est tombée une deuxième fois, sur un ouvrier.",
      "avec_morts": true,
      "effets": {
       "p": 1
      }
     }
    }
   ]
  ]
 }
];
