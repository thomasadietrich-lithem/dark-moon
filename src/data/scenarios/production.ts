/** Accidents graves sur la production (D200). Généré par scripts/scenarios.py depuis claude/scenarios/evenements_production.json. */
import type { EvProduction } from "../../core/production_abimee";

export const EV_PRODUCTION: EvProduction[] = [
 {
  "id": "prod_sauterelles",
  "t": "Les sauterelles",
  "th": "eco",
  "ty": "F",
  "tx": "Un nuage de sauterelles s'est posé sur les Champs. Les paysans disent que seuls des enfants peuvent courir entre les épis sans tout écraser.",
  "source": "champs",
  "o": [
   [
    "Y envoyer les enfants jour et nuit",
    {},
    {
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les enfants ont chassé les sauterelles et sauvé le blé. Une fillette est morte d'épuisement au bord du champ."
     }
    }
   ],
   [
    "Brûler la partie envahie",
    {
     "bois": 5
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez brûlé la partie du champ envahie par les sauterelles. Le reste du blé est sauvé."
     }
    }
   ],
   [
    "Attendre qu'elles repartent",
    {},
    {
     "p": 1
    },
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez attendu le départ des sauterelles. Elles ont mangé jusqu'aux racines, et le champ est nu."
     }
    }
   ]
  ],
  "saisons": [
   "ete"
  ]
 },
 {
  "id": "prod_sel",
  "t": "Le sel dans les sillons",
  "th": "eco",
  "ty": "F",
  "tx": "Un paysan chassé de sa ferme a salé vos Champs pendant la nuit. Là où il y a du sel, plus rien ne pousse.",
  "source": "champs",
  "o": [
   [
    "Lui faire creuser toute la terre salée",
    {},
    {
     "m": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "abimee",
      "mois": 2
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le paysan a creusé la terre salée pendant vingt jours, sans repos. Il est mort dans le dernier sillon."
     }
    }
   ],
   [
    "Payer des charrettes de terre neuve",
    {
     "or": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait étaler de la terre neuve sur les sillons salés. Les premières pousses sont sorties."
     }
    }
   ],
   [
    "Abandonner les sillons salés",
    {},
    {
     "p": 1
    },
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez abandonné les Champs salés. Les familles qui y travaillaient mendient à la porte de la citadelle."
     }
    }
   ]
  ],
  "saisons": [
   "printemps",
   "ete",
   "automne"
  ]
 },
 {
  "id": "prod_grele",
  "t": "La grêle",
  "th": "eco",
  "ty": "F",
  "tx": "La grêle a couché tout le blé en une heure. Il ne reste aucune semence, sauf celle que les familles cachent pour elles.",
  "source": "champs",
  "o": [
   [
    "Saisir la semence des familles",
    {},
    {
     "p": 2,
     "m": 1
    },
    {
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vos hommes ont pris la semence cachée par les familles. Le champ est semé, et ces familles n'ont plus rien à manger."
     }
    }
   ],
   [
    "Acheter de la semence au marché",
    {
     "or": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "La semence achetée au marché a été semée après la grêle. Le blé repousse, en retard."
     }
    }
   ],
   [
    "Laisser le champ couché",
    {},
    {
     "p": 1
    },
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous n'avez rien semé après la grêle. Le blé couché a pourri, et les ronces ont pris le champ."
     }
    }
   ]
  ],
  "saisons": [
   "ete"
  ]
 },
 {
  "id": "prod_loups",
  "t": "Les loups dans l'enclos",
  "th": "betes",
  "ty": "F",
  "tx": "Les loups ont égorgé la moitié du troupeau, et ils reviendront cette nuit. Le berger de garde s'était endormi ; il a douze ans.",
  "source": "elevage",
  "o": [
   [
    "L'attacher dans l'enclos comme appât",
    {},
    {
     "p": 1,
     "m": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vos chasseurs ont tué les loups autour du petit berger. L'enfant est mort avant l'aube."
     }
    }
   ],
   [
    "Acheter des chiens et des bêtes",
    {
     "or": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les chiens que vous avez achetés ont fait fuir les loups. Le troupeau grandit de nouveau."
     }
    }
   ],
   [
    "Fermer l'enclos et attendre",
    {},
    {
     "p": 1
    },
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les loups sont revenus dans l'enclos fermé. Il ne reste plus une bête à l'Élevage."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_abreuvoir",
  "t": "L'eau du tanneur",
  "th": "betes",
  "ty": "F",
  "tx": "Un tanneur vide ses cuves dans l'abreuvoir de l'Élevage. Vingt bêtes sont mortes, et il dit qu'il n'a pas d'autre endroit.",
  "source": "elevage",
  "o": [
   [
    "Lui faire boire l'eau de ses cuves",
    {},
    {
     "m": 1,
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "abimee",
      "mois": 1
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le tanneur est mort d'avoir bu l'eau de ses cuves. Personne ne salit plus l'abreuvoir."
     }
    }
   ],
   [
    "Bâtir un autre abreuvoir",
    {
     "bois": 6
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les bêtes boivent au nouvel abreuvoir. Le tanneur garde l'ancien pour ses cuves."
     }
    }
   ],
   [
    "Laisser le tanneur travailler",
    {},
    {
     "a": 1
    },
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez laissé le tanneur vider ses cuves dans l'abreuvoir. Les dernières bêtes sont mortes."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_lac",
  "t": "Le lac vidé",
  "th": "eco",
  "ty": "F",
  "tx": "Les filets remontent presque vides. Les Pêcheurs ont pris jusqu'aux plus petits poissons pour nourrir leurs familles.",
  "source": "pecheurs",
  "o": [
   [
    "Pêcher jusqu'au dernier poisson",
    {},
    {
     "p": 1
    },
    {
     "gain": {
      "nourriture": 15
     },
     "role": "dur",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait pêcher tous les poissons du lac. L'eau est vide, et les familles de Pêcheurs partent sur les routes."
     }
    }
   ],
   [
    "Nourrir les familles et réduire la pêche",
    {
     "nourriture": 10
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez nourri les familles pendant que le lac se repeuplait. Les filets sont de nouveau lourds."
     }
    }
   ],
   [
    "Ne rien changer",
    {},
    {},
    {
     "role": "pire",
     "production": {
      "etat": "abimee"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les Pêcheurs ont continué à prendre les petits poissons. Le lac ne se repeuple pas."
     }
    }
   ]
  ],
  "saisons": [
   "printemps",
   "ete",
   "automne"
  ]
 },
 {
  "id": "prod_tempete",
  "t": "La forêt couchée",
  "th": "eco",
  "ty": "F",
  "tx": "La tempête a couché la forêt sur deux bûcherons. Ils appellent sous les troncs, et les dégager gâcherait des jours de travail.",
  "source": "scierie",
  "o": [
   [
    "Débiter les troncs sans les dégager",
    {},
    {
     "p": 1
    },
    {
     "morts": 2,
     "gain": {
      "bois": 10
     },
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vos hommes ont scié les troncs sans dégager les deux bûcherons. On ne les entend plus depuis le troisième jour."
     }
    }
   ],
   [
    "Dégager les bûcherons d'abord",
    {
     "nourriture": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les deux bûcherons ont été sortis vivants de sous les troncs. Ils replantent la forêt avec les autres."
     }
    }
   ],
   [
    "Fermer la forêt",
    {},
    {
     "p": 1
    },
    {
     "morts": 2,
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fermé la forêt couchée par la tempête. Les deux bûcherons y sont morts, et le bois pourrit au sol."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_vers",
  "t": "Les vers du bois",
  "th": "eco",
  "ty": "F",
  "tx": "Des vers rongent les arbres, et ils ont gagné la moitié de la forêt. Pour les arrêter, il faut raser la lisière, où vivent six familles.",
  "source": "scierie",
  "o": [
   [
    "Raser la lisière et ses cabanes",
    {},
    {
     "p": 2
    },
    {
     "gain": {
      "population": -3
     },
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait raser la lisière avec ses cabanes. Les vers sont morts, et les six familles sont parties avec leurs enfants."
     }
    }
   ],
   [
    "Brûler les arbres atteints un par un",
    {
     "or": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les arbres atteints par les vers ont été brûlés un par un. Les cabanes de la lisière sont toujours debout."
     }
    }
   ],
   [
    "Attendre le gel",
    {},
    {
     "p": 1
    },
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez attendu que le gel tue les vers. Toute la forêt est morte avant eux."
     }
    }
   ]
  ],
  "saisons": [
   "printemps",
   "ete",
   "automne"
  ]
 },
 {
  "id": "prod_lame",
  "t": "La lame brisée",
  "th": "eco",
  "ty": "F",
  "tx": "La grande lame de la Scierie s'est brisée et a tué un apprenti. Le maître savait qu'elle était fendue.",
  "source": "scierie",
  "o": [
   [
    "Remonter la lame fendue",
    {},
    {
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le maître a remonté la lame fendue sur votre ordre. Elle a tué un deuxième apprenti."
     }
    }
   ],
   [
    "Payer une lame neuve",
    {
     "or": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 2
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "La Scierie tourne avec la lame neuve que vous avez payée. Les apprentis ont repris le travail."
     }
    }
   ],
   [
    "Fermer la Scierie",
    {},
    {},
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "La Scierie est fermée depuis la mort de l'apprenti. Le maître a vendu les outils et il est parti."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_fosse",
  "t": "La fosse effondrée",
  "th": "eco",
  "ty": "F",
  "tx": "La fosse d'argile s'est effondrée sur trois ouvriers. On les entend encore cogner sous la terre.",
  "source": "briqueterie",
  "o": [
   [
    "Creuser plus loin sans les sortir",
    {},
    {
     "p": 2
    },
    {
     "morts": 3,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait creuser une autre fosse à côté des trois ouvriers ensevelis. Ils ont cogné pendant deux jours, puis ils sont morts."
     }
    }
   ],
   [
    "Étayer la fosse et les sortir",
    {
     "bois": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les trois ouvriers ont été sortis vivants de la fosse. Ils y descendent de nouveau, entre des poutres neuves."
     }
    }
   ],
   [
    "Fermer la fosse",
    {},
    {
     "p": 1
    },
    {
     "morts": 3,
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fermé la fosse avec les trois ouvriers dessous. Plus personne ne veut creuser l'argile ici."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_noyee",
  "t": "La fosse noyée",
  "th": "eco",
  "ty": "F",
  "tx": "La pluie a rempli la fosse d'argile, et l'eau est glacée. Il faut la vider au seau, jour et nuit, avant que les murs cèdent.",
  "source": "briqueterie",
  "o": [
   [
    "Y mettre les prisonniers",
    {},
    {
     "m": 1,
     "p": 1
    },
    {
     "morts": 2,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les prisonniers ont vidé la fosse en neuf jours. Deux d'entre eux sont morts de froid dans l'eau."
     }
    }
   ],
   [
    "Creuser un canal pour vider la fosse",
    {
     "bois": 6
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "L'eau de la fosse s'écoule par le canal que vous avez fait creuser. Les murs ont tenu."
     }
    }
   ],
   [
    "Attendre le beau temps",
    {},
    {},
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez attendu le beau temps pour vider la fosse. Les murs sont tombés, et l'argile est sous la boue."
     }
    }
   ]
  ],
  "saisons": [
   "automne",
   "printemps"
  ]
 },
 {
  "id": "prod_four",
  "t": "Le four éclaté",
  "th": "eco",
  "ty": "F",
  "tx": "Le four de la Briqueterie a éclaté pendant la cuisson. Le maître avait enfermé ses ouvriers à clé pour finir à temps, et un homme est mort.",
  "source": "briqueterie",
  "o": [
   [
    "Laisser le maître les enfermer encore",
    {},
    {
     "a": 1,
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "abimee",
      "mois": 1
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le maître a enfermé ses ouvriers pour rebâtir le four plus vite. Le four est prêt, et un deuxième homme est mort."
     }
    }
   ],
   [
    "Payer un four plus solide",
    {
     "or": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le nouveau four de la Briqueterie est fini. Vous avez fait retirer la serrure de la porte."
     }
    }
   ],
   [
    "Laisser le four en morceaux",
    {},
    {},
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le four de la Briqueterie est resté en morceaux. Les ouvriers sont partis chercher du travail ailleurs."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_falaise",
  "t": "La falaise tombée",
  "th": "eco",
  "ty": "F",
  "tx": "La falaise est tombée sur le chemin de la Carrière. Un gros bloc menace encore, et il faut un homme dessous pour le faire tomber.",
  "source": "carriere",
  "o": [
   [
    "Tirer un carrier au sort",
    {},
    {
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le carrier tiré au sort a fait tomber le bloc, qui l'a écrasé. Le chemin de la Carrière est ouvert."
     }
    }
   ],
   [
    "Bâtir un échafaudage",
    {
     "bois": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les carriers ont cassé le bloc depuis l'échafaudage, morceau par morceau. Personne n'a été blessé."
     }
    }
   ],
   [
    "Interdire la Carrière",
    {},
    {},
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "La Carrière est interdite depuis la chute de la falaise. Le bloc est tombé seul, et il bouche le chemin."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_veine",
  "t": "La pierre sous les tombes",
  "th": "eco",
  "ty": "F",
  "tx": "La bonne pierre est épuisée. Il en reste sous l'ancien cimetière, où les familles viennent encore parler à leurs morts.",
  "source": "carriere",
  "o": [
   [
    "Creuser sous les tombes",
    {},
    {
     "c": 2,
     "p": 1
    },
    {
     "gain": {
      "pierre": 3
     },
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vos carriers ont creusé sous l'ancien cimetière. Les cercueils tombent dans la Carrière, et les familles les ramassent."
     }
    }
   ],
   [
    "Ouvrir la roche plus haut",
    {
     "bois": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les carriers ont trouvé de la bonne pierre plus haut. L'ancien cimetière n'a pas été touché."
     }
    }
   ],
   [
    "Se contenter des restes",
    {},
    {},
    {
     "role": "pire",
     "production": {
      "etat": "abimee"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "La Carrière ne donne plus que des restes de pierre. La moitié des carriers n'a plus de travail."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_carriers",
  "t": "Les outils posés",
  "th": "eco",
  "ty": "F",
  "tx": "Trois carriers sont morts en un mois. Les autres ont posé leurs outils tant que les trois veuves ne sont pas payées.",
  "source": "carriere",
  "o": [
   [
    "Pendre celui qui parle pour eux",
    {},
    {
     "m": 1,
     "p": 2
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez pendu le carrier qui parlait pour les autres. Le travail a repris, et il y a une quatrième veuve."
     }
    }
   ],
   [
    "Payer les trois veuves",
    {
     "or": 10
    },
    {
     "p": -1
    },
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 1
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les trois veuves ont été payées, et les carriers ont repris leurs outils."
     }
    }
   ],
   [
    "Attendre qu'ils aient faim",
    {},
    {
     "p": 1
    },
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez attendu que les carriers aient faim. Ils ont cassé leurs outils et quitté la Carrière."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_feu_mine",
  "t": "Le feu dans la galerie",
  "th": "eco",
  "ty": "F",
  "tx": "Le feu a pris sous la Forge, et quatre mineurs sont encore au fond de la galerie. Si on mure l'entrée, le feu s'éteindra faute d'air.",
  "source": "mine",
  "o": [
   [
    "Murer l'entrée tout de suite",
    {},
    {
     "p": 2
    },
    {
     "morts": 4,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fait murer la galerie de la Forge avec quatre mineurs dedans. Le feu est éteint, et la galerie est rouverte."
     }
    }
   ],
   [
    "Remonter les mineurs d'abord",
    {
     "bois": 8
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 4
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les quatre mineurs ont été remontés avant que l'entrée soit murée. Le feu a abîmé la galerie, et ils la réparent."
     }
    }
   ],
   [
    "Laisser le feu s'éteindre seul",
    {},
    {
     "p": 1
    },
    {
     "morts": 4,
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Le feu a brûlé sous la Forge pendant douze jours. Les quatre mineurs sont morts, et la galerie s'est effondrée."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_eau_mine",
  "t": "L'eau sous la Forge",
  "th": "eco",
  "ty": "F",
  "tx": "L'eau monte sous la Forge d'heure en heure. Le conduit qui vide la galerie est bouché, et seul un enfant peut y passer.",
  "source": "mine",
  "o": [
   [
    "Y faire descendre un enfant",
    {},
    {
     "p": 1
    },
    {
     "morts": 1,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Un orphelin de neuf ans a débouché le conduit de la galerie. L'eau l'a emporté."
     }
    }
   ],
   [
    "Percer un autre conduit",
    {
     "pierre": 4
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "L'eau de la galerie s'écoule par le nouveau conduit. Les mineurs sont redescendus."
     }
    }
   ],
   [
    "Abandonner le fond",
    {},
    {},
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez abandonné le fond de la galerie. L'eau a tout rempli jusqu'à l'entrée."
     }
    }
   ]
  ]
 },
 {
  "id": "prod_tombe_mine",
  "t": "La tombe percée",
  "th": "eco",
  "ty": "F",
  "tx": "Sous la Forge, les mineurs ont percé le mur d'une tombe ancienne. Des squelettes en sortent la nuit, et il faut boucher le trou.",
  "source": "mine",
  "o": [
   [
    "Y envoyer les condamnés",
    {},
    {
     "m": 1,
     "p": 1
    },
    {
     "morts": 2,
     "role": "dur",
     "production": {
      "etat": "intacte"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Les condamnés ont bouché la tombe sous la Forge. Deux d'entre eux sont restés du mauvais côté du mur."
     }
    }
   ],
   [
    "Murer toute la galerie",
    {
     "pierre": 4
    },
    {},
    {
     "role": "neutre",
     "production": {
      "etat": "abimee",
      "mois": 3
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "La galerie de la tombe est murée. Les mineurs en creusent une autre, plus loin."
     }
    }
   ],
   [
    "Fermer la Forge",
    {},
    {
     "p": 1
    },
    {
     "role": "pire",
     "production": {
      "etat": "ruine"
     },
     "retour": {
      "jours": [
       30,
       45
      ],
      "texte": "Vous avez fermé la Forge à cause des squelettes. Personne n'ose plus s'en approcher."
     }
    }
   ]
  ]
 }
];
