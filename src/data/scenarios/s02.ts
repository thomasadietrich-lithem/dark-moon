/** Mission 2 « Le premier hiver » (fil événements, prise en main validée par Thomas le 2026-12-18). Généré par scripts/scenarios.py depuis claude/scenarios/s02.json ; ne pas modifier à la main. */
import type { Scenario } from "./s01";

export const S02: Scenario = {
 "id": "s02",
 "revision": 85,
 "campagne": "La Lune Noire",
 "mission": 2,
 "depart": {
  "or": 40,
  "bois": 25,
  "nourriture": 25,
  "note": "Bois 25 (Thomas, 2026-12-19 13 h 51 : « un peu plus de bois », après 20). Nourriture 25, or 40. Plafond de départ du bois : 30."
 },
 "titre": "Le premier hiver",
 "recit": "Le duc vous confie une vallée du sud, le seul lieu que messire Aymeric n'avait pas rayé de sa liste. L'hiver approche, le grenier sera bientôt vide, et le capitaine Gautier a déjà fait creuser trois tombes, par précaution.",
 "duree_visee_min": [
  7
 ],
 "defaites": [
  "famine_totale"
 ],
 "saisons": {
  "mode": "normal",
  "debut": "début avril",
  "debut_jour": 90,
  "note": "Début avril (Thomas, 2026-12-19 21 h 18, carte : « Garder 40 et 15, départ en avril », pour avoir plus de récoltes avant l'hiver ; avant : juin). Mois 1 = avril ; octobre = mois 7, décembre = mois 9. Jour 90 : pas de pleine lune (phase 0,64).",
  "note_debut": "Thomas, 2026-12-19 11 h 38 : commencer 2 mois plus tard, début juin (jour 150). Le solstice d'hiver (décembre) passe au mois 7."
 },
 "themes": [
  "clim",
  "eco"
 ],
 "objectifs": [
  {
   "id": "depot_vivres",
   "texte": "Bâtir une Réserve de nourriture",
   "categorie": "eco",
   "difficulte": 1,
   "action_attendue": "construction"
  },
  {
   "id": "grenier50",
   "texte": "Préparer l'hiver avant décembre : 40 /f et 15 /w",
   "categorie": "eco",
   "difficulte": 2,
   "mesure": {
    "type": "stock",
    "ressources": {
     "nourriture": 40,
     "bois": 15
    },
    "note": "Chaque ressource est acquise dès qu'elle atteint son but, une fois ; l'objectif est validé quand les deux le sont."
   },
   "note": "Validé dès que 50 de nourriture sont atteints, une fois ; jamais revérifié. Pas d'échéance, pas de défaite. Thomas, 2026-12-19 15 h 43 : « Rentrer de la nourriture, point, et Inch'Allah pour l'hiver » : plus de défaite liée à une date ou à un seuil de nourriture. Thomas, 15 h 55 : 50 trop excessif → 35 (l'id reste grenier50). Thomas, 15 h 56 : finalement 40 (« la quête permet quand même de ramasser 10 »). Fusionné avec bois25. Thomas, 2026-12-19 15 h 57 : « Fusionne l'étape 2 et 3 en une seule étape ». Bois 25 → 20 (Thomas, 2026-12-19 16 h 13 : « trop stretch sinon »). Bois 20 → 15 (Thomas, 2026-12-19 16 h 33 : « vraiment difficile »). Thomas, 2026-12-19 21 h 18 : « on commence en avril et on fait échouer si la personne n'y arrive pas ». Échéance claire : décembre écrit dans le texte, jours restants sur la barre d'objectif.",
   "action_attendue": "construction",
   "echoue_si": "hiver",
   "defaite_si_echec": true
  },
  {
   "id": "age2",
   "texte": "Atteindre l'Âge II",
   "categorie": "sav",
   "difficulte": 1,
   "action_attendue": "construction"
  },
  {
   "id": "village",
   "texte": "Explorer le village abandonné au bout de la vallée",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "lieu",
    "region": 20
   },
   "action_attendue": "exploration",
   "note": "Thomas, 2026-12-23 11 h 11, carte « Ajouter 7 objectifs et 4 scènes aux missions 1 à 3, liste corrigée ? » : « Oui, tout ajouter ».",
   "cible_region": 20
  },
  {
   "id": "argiliere",
   "texte": "Trouver une argilière avec l'éclaireur",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "explore_ressource",
    "ressource": "argile",
    "note": "NOUVELLE : au moins une case d'argile explorée (argilières 0 et 25 sur Avalune II après les retouches de Thomas du 2026-12-19 : 7 et 15 en friche, 38 en pré)."
   },
   "note": "Thomas, 2026-12-19 14 h 54 : « M2 1 OK, 2 OK, 3 OK » (analyse, pour hisser la mission 2 vers 5).",
   "action_attendue": "exploration"
  },
  {
   "id": "briqueterie",
   "texte": "Bâtir une Briqueterie",
   "categorie": "eco",
   "difficulte": 1,
   "action_attendue": "construction",
   "cible": {
    "type": "ressource",
    "ressource": "argile",
    "choix": "argilière explorée la plus proche de la citadelle",
    "defaut_region": 25,
    "note": "Thomas, 2026-12-20 10 h 25 : flèche d'objectif sur l'argile pendant la Briqueterie."
   }
  }
 ],
 "objectif_final": "Agrandir la Réserve de nourriture au niveau II",
 "evenements_cles": [
  {
   "id": "voyageurs",
   "objectif": "grenier50",
   "moment": "debut",
   "delai_jours": 15
  },
  {
   "id": "premierhiver",
   "mois": 7,
   "note": "Mois 7 = octobre (départ en avril), « Premier gel blanc »."
  },
  {
   "id": "solstice",
   "mois": 9
  },
  {
   "id": "briquetier",
   "objectif": "briqueterie",
   "moment": "debut"
  },
  {
   "id": "rats",
   "objectif": "grenier50",
   "moment": "debut",
   "delai_jours": 45,
   "note": "Les rats menacent le stock avant l'hiver."
  },
  {
   "id": "four",
   "objectif": "_fin",
   "moment": "debut",
   "si_choix": {
    "evenement": "briquetier",
    "options": [
     0,
     1
    ]
   },
   "note": "Seulement si le joueur a aidé le briquetier (terrain ou logement)."
  },
  {
   "id": "briques_ysolde",
   "objectif": "_fin",
   "moment": "debut",
   "si_choix": {
    "evenement": "briquetier",
    "options": [
     2
    ]
   },
   "note": "Seulement s'il l'a laissé traiter avec les nobles."
  },
  {
   "id": "part_meunier",
   "objectif": "age2",
   "moment": "debut",
   "delai_jours": 10
  }
 ],
 "evenements": [
  {
   "id": "voyageurs",
   "t": "Les voyageurs du gué",
   "th": "com",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Quatre familles attendent au gué ; elles étaient cinq au départ. Sans Maisons avant l'hiver, le froid en prendra d'autres.",
   "o": [
    [
     "Les accueillir dans la citadelle",
     {},
     {
      "c": -1
     },
     {
      "gain": {
       "pop": 4
      },
      "notification": {
       "titre": "Nouveau : les sans-abri",
       "texte": "Les voyageurs dorment sous les charrettes : sans Maison, pas d'impôt."
      }
     }
    ],
    [
     "Les renvoyer de l'autre côté du gué",
     {},
     {
      "c": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez renvoyé les quatre familles du gué. Au matin, vos gardes ont trouvé un berceau vide sur la rive.",
       "ecran": true
      }
     }
    ]
   ],
   "usure": 0,
   "gravure": null,
   "note": "Thomas, 2026-12-19 10 h 56, 10 h 58 et 11 h 07 : 2 options seulement ; pas d'objectif en plus, c'est une occasion d'apprendre les sans-abri ; l'événement arrive pendant qu'on fait des stocks ; seuls les habitants logés paient l'impôt (notification). 4 familles au lieu de 6 : « ça stretch un peu trop fort ».",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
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
   "tx": "Premier gel blanc sur les prés. Le capitaine Gautier a compté les sacs, puis les familles à nourrir.",
   "o": [
    [
     "Payer le grain de dame Ysolde",
     {
      "or": 5
     },
     {
      "a": -1
     },
     {
      "gain": {
       "nou": 10
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Dame Ysolde vous a livré son grain. Les sacs portent la marque de votre propre grenier."
      }
     }
    ],
    [
     "Donner la viande fumée à la garnison",
     {
      "nou": 5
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
       "texte": "Vous avez donné la viande fumée à la garnison. Les soldats en ont porté la moitié aux familles les plus pauvres."
      }
     }
    ],
    [
     "Compter sur les dieux",
     {},
     {},
     {
      "mystere": {
       "issues": [
        {
         "effets": {
          "c": 1
         },
         "gain": {
          "nou": 8
         },
         "texte": "Derrière l'autel, le prêtre Odon a retrouvé des sacs de grain oubliés. Il dit que les dieux ont répondu."
        },
        {
         "effets": {
          "c": 1
         },
         "texte": "Les dieux n'ont pas répondu et vos réserves n'ont pas bougé. Les habitants sont plus nombreux à venir prier au temple."
        }
       ],
       "note": "Thomas, 2026-12-21 18 h 45 : « on avait prévu de mettre quelques ? en impact ». Option à effet caché : la fenêtre montre « ? » à la place des effets ; au choix, le jeu tire l'une des issues (chance égale), puis une notification dit ce qui s'est passé.",
       "jours": [
        5,
        10
       ]
      }
     }
    ]
   ],
   "usure": 0,
   "gravure": "claude/maquettes_menus/parchemins_s01/g_premierhiver.png",
   "note_options": "Thomas, 2026-12-19 10 h 52 : acheter le grain rapporte de la nourriture (+10) ; donner la viande coûte de la nourriture (5, au lieu de 3 bois).",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "solstice",
   "t": "La nuit la plus longue",
   "th": "clim",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Le vieux sonneur est mort de froid dans son lit. Le prêtre Odon veut un grand feu au temple ; les nobles gardent leurs bûches.",
   "o": [
    [
     "Payer le /w des nobles",
     {
      "or": 6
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
       "texte": "Le bois acheté aux nobles a brûlé toute la nuit au temple. Personne d'autre n'est mort de froid."
      }
     }
    ],
    [
     "Porter vos bûches au temple",
     {
      "bois": 4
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
       "texte": "Vous avez porté vos bûches au temple, et les familles y ont dormi ensemble. Une petite fille y est née.",
       "ecran": true,
       "gain": {
        "population": 1
       }
      }
     }
    ],
    [
     "Laisser chacun se chauffer chez soi",
     {},
     {
      "a": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez laissé chacun se chauffer chez soi. Les plus pauvres ont brûlé leurs meubles, puis leur porte."
      }
     }
    ]
   ],
   "usure": 0,
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "briquetier",
   "t": "Le maître briquetier",
   "th": "eco",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Un briquetier de la vallée demande un four et une place au marché. Il dit que messire Aymeric lui avait promis les deux.",
   "o": [
    [
     "Acheter un terrain à dame Ysolde",
     {
      "or": 8
     },
     {
      "a": -1
     }
    ],
    [
     "Lui céder le terrain derrière le temple",
     {
      "nou": 4
     },
     {
      "c": -1
     }
    ],
    [
     "Le laisser traiter avec les nobles",
     {},
     {
      "a": 1
     }
    ]
   ],
   "usure": 0,
   "note_logement": "Thomas, 2026-12-21 9 h 05 : on ne loge pas des gens chez un PNJ, sinon on ne comprend pas pourquoi bâtir des Maisons."
  },
  {
   "id": "rats",
   "t": "Les rats du grenier",
   "th": "eco",
   "ty": "C",
   "an": [
    2,
    2
   ],
   "tx": "Le capitaine Gautier a trouvé des crottes fraîches sur les sacs. Les rats ont déjà percé deux sacs de grain.",
   "o": [
    [
     "Poser des pièges dans le grenier",
     {
      "bois": 4
     },
     {},
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vos pièges ont pris trente rats dans le grenier. Le capitaine Gautier ne compte plus les sacs la nuit."
      }
     }
    ],
    [
     "Demander les chats du prêtre Odon",
     {},
     {
      "c": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les chats du prêtre Odon ont tué tous les rats du grenier. Ils refusent maintenant de rentrer au temple."
      }
     }
    ],
    [
     "Laisser faire",
     {},
     {},
     {
      "perte_pct": {
       "nourriture": 50
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez laissé les rats dans le grenier. Ils sont entrés dans les Maisons, et mordent les enfants la nuit.",
       "ecran": true
      }
     }
    ]
   ],
   "note": "Casse l'attente de l'hiver. Laisser faire = perdre 8 de nourriture. Thomas, 2026-12-19 14 h 54 : « M2 1 OK, 2 OK, 3 OK » (analyse, pour hisser la mission 2 vers 5).",
   "note_perte": "Thomas, 2026-12-21 18 h 37 : « Pour les événements de dégradation de ressources, vaudrait mieux raisonner en % de dégât (50 % du stock). »"
  },
  {
   "id": "four",
   "t": "Le four du briquetier",
   "th": "eco",
   "ty": "K",
   "an": [
    2,
    2
   ],
   "tx": "Le briquetier est revenu avec sa charrette pleine. Il dit que votre accueil valait bien la première fournée.",
   "o": [
    [
     "Accepter les /b",
     {},
     {},
     {
      "gain": {
       "bri": 3
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les briques du briquetier sont solides. Il en a gravé une à votre nom."
      }
     }
    ],
    [
     "Le laisser les vendre au marché",
     {},
     {},
     {
      "gain": {
       "or": 4
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le briquetier a tout vendu au marché. Il a embauché deux apprentis avec l'argent."
      }
     }
    ]
   ],
   "note": "Thomas, 2026-12-19 14 h 54 : « M2 1 OK, 2 OK, 3 OK » (analyse, pour hisser la mission 2 vers 5)."
  },
  {
   "id": "briques_ysolde",
   "t": "Les briques de dame Ysolde",
   "th": "com",
   "ty": "K",
   "an": [
    2,
    2
   ],
   "tx": "Dame Ysolde a fait bâtir le four du briquetier sur ses terres. Ses briques sont à vendre, au prix qu'elle fixe.",
   "o": [
    [
     "Acheter 3 /b à dame Ysolde",
     {
      "or": 8
     },
     {
      "a": -1
     },
     {
      "gain": {
       "bri": 3
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez acheté les briques de dame Ysolde. Le lendemain, elle a doublé ses prix."
      }
     }
    ],
    [
     "Attendre les /b de votre four",
     {},
     {
      "a": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous n'avez pas acheté les briques de dame Ysolde. Elle en a bâti un mur autour de ses terres."
      }
     }
    ]
   ],
   "note": "Thomas, 2026-12-19 14 h 54 : « M2 1 OK, 2 OK, 3 OK » (analyse, pour hisser la mission 2 vers 5)."
  },
  {
   "id": "village_barre",
   "t": "Le village barré",
   "th": "lune",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Messire Aymeric a fait clouer les portes de l'extérieur, avec les habitants dedans. Le seul survivant dit que les morts du village marchaient la nuit.",
   "o": [
    [
     "Le ramener à la citadelle",
     {
      "nou": 3
     },
     {},
     {
      "gain": {
       "or": 8
      },
      "notification": {
       "titre": "Le survivant du village",
       "texte": "Le survivant vous a montré l'or du village. Il ne veut rien garder, et demande seulement à dormir loin d'un cimetière."
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le survivant du village a enfin tout raconté. Une nuit, les morts sont sortis de leurs tombes et sont partis vers la lande.",
       "ecran": true
      }
     }
    ],
    [
     "Lui faire dire où est l'or, puis refermer",
     {},
     {},
     {
      "gain": {
       "or": 14
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le survivant vous a dit où était l'or, et vous avez refermé la porte sur lui. On ne l'entend plus depuis trois nuits.",
       "ecran": true
      }
     }
    ],
    [
     "Refermer la porte sur lui",
     {},
     {
      "c": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez refermé la porte sur le survivant du village. Vos hommes sont repassés : la porte est cassée de l'intérieur, et la maison est vide.",
       "ecran": true
      }
     }
    ]
   ],
   "usure": 0,
   "note": "Thomas, 2026-12-23 11 h 11, carte « Ajouter 7 objectifs et 4 scènes aux missions 1 à 3, liste corrigée ? » : « Oui, tout ajouter ». Réécrit le 2026-12-24 (D73, Thomas 16 h 33 : « ça n'apporte rien, l'objectif. Pas d'éléments nouveaux scénaristiques ») : relie la liste des villages barrés (fin du chapitre 1) aux traces vers la lande (fin du chapitre 2)."
  },
  {
   "id": "part_meunier",
   "t": "La part du meunier",
   "th": "nob",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Le meunier de dame Ysolde veut garder un sac de grain sur dix. Les paysans disent que c'est déjà trop.",
   "o": [
    [
     "Accorder ce qu'il demande",
     {
      "nou": 5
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
       "texte": "Le meunier garde un sac de grain sur dix, comme vous l'avez permis. Il a déjà agrandi son moulin."
      }
     }
    ],
    [
     "Couper la part en deux",
     {
      "nou": 2
     },
     {},
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez coupé en deux la part du meunier. Les paysans, soulagés, vous ont apporté du grain.",
       "ecran": true,
       "gain": {
        "nourriture": 3
       }
      }
     }
    ],
    [
     "Le faire moudre sans salaire",
     {},
     {
      "a": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez fait travailler le meunier sans salaire. Il a mis du sable dans la farine, et il faut en jeter.",
       "ecran": true,
       "gain": {
        "nourriture": -3
       }
      }
     }
    ]
   ],
   "usure": 0,
   "note": "Thomas, 2026-12-23 11 h 11, carte « Ajouter 7 objectifs et 4 scènes aux missions 1 à 3, liste corrigée ? » : « Oui, tout ajouter »."
  }
 ],
 "carte": [
  {
   "el": "base",
   "x": 489,
   "y": 520,
   "region": 27
  },
  {
   "el": "village",
   "x": 909,
   "y": 575,
   "region": 20,
   "l": "e:village_barre",
   "d": "explo"
  }
 ],
 "widgets": {
  "depot_vivres": [
   "citadelle",
   "stockage"
  ],
  "age2": [
   "arbre"
  ],
  "briqueterie": [
   "direction",
   "c_bat",
   "res_bri"
  ],
  "_fin": [
   "res_bri"
  ],
  "grenier50": [
   "res_nou",
   "res_bois"
  ],
  "argiliere": [
   "citadelle",
   "eclaireur",
   "c_argile"
  ],
  "village": [
   "direction"
  ]
 },
 "devoilement": [
  {
   "el": "carte",
   "depart": "allume",
   "allume": null,
   "note": "appris en mission 1"
  },
  {
   "el": "economie",
   "depart": "allume",
   "allume": null,
   "note": "appris en mission 1"
  },
  {
   "el": "calendrier",
   "depart": "allume",
   "allume": null,
   "note": "appris en mission 1"
  },
  {
   "el": "influence",
   "depart": "grise",
   "allume": {
    "evenement": "voyageurs",
    "moment": "regle"
   },
   "note": "Grisée et immobile jusqu'à la première affaire réglée ; ni paliers ni événements d'influence avant la mission 4. Thomas, 2026-12-19 14 h 46 : « OK implémente » (analyse des missions 1 à 3). L'influence (et sa fenêtre) s'allume au choix des voyageurs, première affaire avec une faction.",
   "cibles": [
    "factions"
   ],
   "astuces_avant_fenetre": [
    {
     "titre": "Nouveau : l'influence",
     "texte": "Trois voix pèsent sur la citadelle : une jauge qui monte est une mauvaise nouvelle."
    },
    {
     "titre": "Les Aristocrates",
     "texte": "Dame Ysolde tient le grain et les terres. Payez-les, ils se calment ; cédez-leur, ils réclament."
    },
    {
     "titre": "Les Miliciens",
     "texte": "Le capitaine Gautier tient les armes. Une solde les apaise, un ordre ignoré leur reste en travers."
    },
    {
     "titre": "Le Clergé",
     "texte": "Le prêtre Odon tient le temple. Une offrande le calme ; chaque mort de la citadelle le rend plus fort."
    }
   ],
   "astuces": [],
   "fenetre": {
    "modele": "explication_critique",
    "sur": "Nouveau",
    "titre": "Les trois voix de la citadelle",
    "texte": "Chaque faction a sa jauge d'influence. Si l'une atteint le maximum, elle prend le pouvoir et la partie est perdue.",
    "schema": "jauges_influence",
    "bouton": "Compris",
    "illustration": "g_influence",
    "maquette": "claude/maquettes_menus/influence_m2/inf_v5.png",
    "note": "Validée par Thomas le 2026-12-18 à 23 h 45. Elle remplace les 4 astuces de l'influence. Parchemin des événements, gravure en haut à gauche, titre et texte au centre ; à droite le mot « Influence » au-dessus des 3 fioles (couleurs du jeu, paliers 50/70/90 en pointillés, picto de la faction centré dans le liquide, nom dessous) ; un seul bouton. Jeu en pause."
   }
  },
  {
   "el": "saisons",
   "depart": "grise",
   "allume": {
    "objectif": "depot_vivres",
    "moment": "debut"
   },
   "cibles": [
    "lune"
   ],
   "astuces": [
    {
     "titre": "Nouveau : les saisons",
     "texte": "L'automne est court : en hiver, les champs ne donnent plus rien."
    }
   ]
  },
  {
   "el": "hiver",
   "depart": "grise",
   "allume": {
    "objectif": "grenier50",
    "moment": "debut",
    "ou_saison": "hiver"
   },
   "cibles": [
    "res_nou",
    "res_bois"
   ],
   "astuces": [
    {
     "titre": "Nouveau : l'hiver",
     "texte": "Le froid brûle plus de /w et les champs dorment. Sans /f, la famine guette la citadelle."
    }
   ]
  },
  {
   "el": "pleine_lune",
   "depart": "cache",
   "allume": {
    "objectif": "grenier50",
    "moment": "fin"
   },
   "cibles": [],
   "astuces": [],
   "sans_notification": true,
   "note_notification": "Notification supprimée par Thomas dans l'atelier (2026-12-18) : la notion s'allume sans message.",
   "sans_allumage": true,
   "note_sans_allumage": "Thomas, 2026-12-19 10 h 23 : la pleine lune ne doit pas gigoter à l'objectif 4."
  },
  {
   "el": "arbre",
   "depart": "grise",
   "allume": {
    "objectif": "age2",
    "moment": "debut"
   },
   "cibles": [
    "arbre"
   ],
   "astuces": [],
   "sans_notification": true,
   "note_notification": "Notification supprimée par Thomas dans l'atelier (2026-12-18) : la notion s'allume sans message.",
   "note_allume": "Thomas, 2026-12-19 10 h 26 : l'objectif 5 est de passer l'âge, pas de lancer une recherche ; l'arbre s'allume au début de age2."
  },
  {
   "el": "ages",
   "depart": "grise",
   "allume": {
    "objectif": "age2",
    "moment": "debut"
   },
   "cibles": [
    "arbre"
   ],
   "astuces": [
    {
     "titre": "Nouveau : les âges",
     "texte": "Passer à l'Âge II débloque de nouveaux bâtiments et une nouvelle ressource : les /b."
    }
   ]
  },
  {
   "el": "briques",
   "depart": "cache",
   "allume": {
    "objectif": "argiliere",
    "moment": "debut"
   },
   "cibles": [
    "res_bri",
    "c_bat"
   ],
   "astuces": [],
   "sans_notification": true,
   "note_notification": "Notification supprimée par Thomas dans l'atelier (2026-12-18) : la notion s'allume sans message.",
   "note": "Allumé dès la recherche de l'argilière. Thomas, 2026-12-19 14 h 54 : « M2 1 OK, 2 OK, 3 OK » (analyse, pour hisser la mission 2 vers 5)."
  },
  {
   "el": "peur",
   "depart": "grise",
   "allume": null
  },
  {
   "el": "lune_sang",
   "depart": "cache",
   "allume": null
  },
  {
   "el": "escouade",
   "depart": "cache",
   "allume": null
  },
  {
   "el": "attaques",
   "depart": "cache",
   "allume": null
  },
  {
   "el": "pierre",
   "depart": "cache",
   "allume": null
  },
  {
   "el": "fer",
   "depart": "cache",
   "allume": null
  },
  {
   "el": "evenements_influence",
   "depart": "cache",
   "allume": null
  },
  {
   "el": "impot_exceptionnel",
   "depart": "grise",
   "allume": null
  }
 ],
 "devoilement_regle": "Prise en main (claude/PRISE_EN_MAIN.md, validée par Thomas le 2026-12-18) : cache = absent ; grise = visible, éteint, cadenas, « Bientôt » au toucher ; allume = s'éclaire, gigote, astuces {titre « Nouveau : … », texte de deux phrases au plus} à fermer à la main, l'une après l'autre. allume null = jamais dans cette mission. moment : debut / fin d'objectif, regle = quand l'événement est réglé. Partie libre : tout allumé, sans astuce de notion.",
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
 "couts_note": "Mission 2 : coûts de 3 à 8, un seul effet par option, aucune Peur (grisée). Option payante = la faction payée baisse ; option gratuite = une faction monte. Ni pierre ni fer.",
 "illustrations_a_faire": [
  {
   "id": "voyageurs",
   "sujet": "Des familles avec charrettes et une vache maigre, arrêtées au bord d'un gué, la citadelle au loin."
  },
  "rats",
  "four",
  "briques_ysolde",
  "fin_m2"
 ],
 "regions_visibles": [
  14,
  27,
  38,
  39,
  46
 ],
 "regions_visibles_note": "Thomas, 2026-12-19 16 h 00 : la 38 (devenue pré) est visible au départ ; la 2 reste cachée. Argilière déplacée en 25 (la 7 devient friche) pour que l'éclaireur voyage.",
 "pictos_texte": {
  "regle": "Dans un texte de jeu, un code /lettre devient le picto couleur de la ressource (Thomas, 2026-12-18). Pictos : assets/pictos_couleur_v1.",
  "codes": {
   "/f": "nourriture",
   "/w": "bois",
   "/g": "or",
   "/s": "pierre",
   "/b": "briques",
   "/i": "fer",
   "/p": "population"
  }
 },
 "carte_note": "Base posée par Thomas dans l'atelier (scénario m2 cimenté, 2026-12-18) : la citadelle de la mission 2 est sur la région 27, plus au sud que celle de la mission 1 (18). Coordonnées atelier 1600×900 (×0,8 pour la carte 1280).",
 "note_objectifs": "Objectif « Lancer une première recherche » retiré (Thomas, 2026-12-19 10 h 26) : l'objectif 5 est « Atteindre l'Âge II ».",
 "recherches_bloquees": {
  "onglets": [
   "militaire"
  ],
  "ids": [
   "age3"
  ],
  "note": "Thomas, 2026-12-19 10 h 29 : « bloque les recherches militaires et l'Âge III dans le scénario 2 ». Onglet militaire = troupes, armes, lumiere, remparts. Les cases restent visibles mais fermées (cadenas), on ne peut pas les lancer."
 },
 "note_objectif_final": "Thomas, 2026-12-19 10 h 34 : la mission se termine en construisant la Réserve de nourriture II, qui coûte 5 briques (coût réglé par le fil DÉMO). Remplace « Réunir 5 briques ».",
 "objectif_final_mesure": {
  "type": "batiment",
  "id": "depot_nourriture",
  "niveau": 2
 },
 "note_widgets": "Thomas, 2026-12-19 10 h 47 : à l'objectif 1, le Stockage doit clignoter. Cible « stockage » = la citadelle, puis le bouton Stockage (caisse) de la roue, puis la Réserve de nourriture dans le 2e cercle.",
 "alertes": {
  "sans_logis": {
   "titre": "Sans-abri",
   "texte": "Des habitants dorment dehors, sans abri contre le froid et la pluie. Sans toit, ils ne paient pas l'impôt : bâtissez des Maisons.",
   "note": "Thomas, 2026-12-19 11 h 24 : texte de l'alerte bleue des gens dehors en mission 2 (pas de Peur visible)."
  },
  "rappel_hiver": {
   "titre": "L'hiver approche",
   "texte": "Des habitants dorment encore dehors. Agrandissez les Maisons avant décembre, ou le froid en tuera."
  }
 },
 "note_ordre": "Thomas, 15 h 43 : nourriture30 retiré (doublon), grenier50 sans date ni défaite, puis bois25. Thomas, 2026-12-19 15 h 43 : « Rentrer de la nourriture, point, et Inch'Allah pour l'hiver » : plus de défaite liée à une date ou à un seuil de nourriture.",
 "note_fin": "VALIDÉ par Thomas le 2026-12-19 à 12 h 22 (règle « fin de mission en accroche », STANDARD_ECRITURE.md).",
 "fin_texte": "Sous le grenier rebâti, les maçons ont levé une dalle marquée du sceau de messire Aymeric. Dessous, il y avait des os, et des traces de pas qui se dirigent vers la lande.",
 "fin_gravure": "g_fin_m2",
 "fin_gravure_note": "Gravure affichée avec le texte de fin (la dalle au sceau d'Aymeric, les os). À faire. Thomas, 2026-12-19 14 h 54 : « M2 1 OK, 2 OK, 3 OK » (analyse, pour hisser la mission 2 vers 5).",
 "regions_fermees": [
  4,
  9,
  10,
  16,
  17,
  28,
  31,
  33,
  35,
  36,
  43
 ],
 "regions_fermees_note": "Verrouillage des tuiles revu par Thomas, atelier, Actualiser du 2026-12-19 16 h 28.",
 "tuile": "Une seconde vallée, plus au sud, et un hiver pour la tenir. Il va falloir garder un œil sur les stocks de nourriture et de bois.",
 "widgets_note_argiliere": "Guidage en trois temps, comme d'habitude : 1) la citadelle s'allume ; 2) dans sa roue, le bouton Éclaireur (picto longuevue), puis le choix Argile ; 3) une fois l'argilière montrée par l'éclaireur, sa case s'allume (chevron) jusqu'à la fin de l'objectif. Thomas, 2026-12-19 16 h 17.",
 "eclaireur_seul": {
  "ressource": "argile",
  "regions": [
   0,
   25
  ],
  "refus": "Le terrain est trop vaste pour vos hommes : envoyez l'éclaireur depuis la citadelle.",
  "note": "Les argilières ne se découvrent qu'avec l'éclaireur : explorer ces cases à la main est refusé avec ce message. L'éclaireur envoyé pour l'argile les révèle (la plus proche, 25). Thomas, 2026-12-19 16 h 17."
 },
 "objectif_final_action": "construction",
 "note_regions_atelier": "Atelier, bouton Actualiser de Thomas, 2026-12-20 9 h 43.",
 "influence_depart": {
  "a": 30,
  "m": 15,
  "c": 25,
  "note": "Thomas, 2026-12-20 21 h 44 : « dès que l'influence a été débloquée, on peut mettre des niveaux un peu différents d'une campagne à l'autre pour diversifier ». Dame Ysolde tient le grain : les nobles mènent, la garnison compte peu."
 },
 "fermees_jusqu_a": [
  {
   "regions": [
    20
   ],
   "objectif": "village",
   "note": "Fermée jusqu'à cet objectif, comme le relais (Thomas, 2026-12-21 21 h 53), pour qu'il ne soit pas rempli d'avance."
  }
 ],
 "lieux_m2_village": {
  "id": "village",
  "nom": "le village abandonné",
  "region": 20,
  "picto": "ruine",
  "dessin": "village_puits",
  "etats": {
   "explore": "souille",
   "possede": "repris"
  }
 }
};
