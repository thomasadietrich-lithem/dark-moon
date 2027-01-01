/** Mission 3 « Les os de la lande » (fil événements, audit du 2026-12-19). Généré par scripts/scenarios.py depuis claude/scenarios/s03.json ; ne pas modifier à la main. */
import type { Scenario } from "./s01";

export const S03: Scenario = {
 "id": "s03",
 "revision": 60,
 "campagne": "La Lune Noire",
 "mission": 3,
 "titre": "Les os de la lande",
 "recit": "Les traces de pas menaient à la lande, où le duc vous envoie tenir une troisième vallée. Les bergers disent que les morts y marchent la nuit, et le capitaine Gautier réclame des hommes en armes.",
 "fin_texte": "La lune de sang s'est couchée sans vous prendre une région. Au matin, dame Ysolde, le capitaine Gautier et le prêtre Odon attendent tous trois à votre porte, et chacun réclame le mérite de la nuit.",
 "tuile": "Des squelettes sortent de la lande. Il vous faut des hommes en armes.",
 "depart": {
  "or": 45,
  "bois": 25,
  "nourriture": 30,
  "argile": 0,
  "note": "Proposé (audit du 2026-12-19) : un peu plus que la mission 2, puisque le joueur connaît l'économie ; 5 briques en souvenir de la mission 2. Une escouade coûte 4 habitants et 15 nourriture.",
  "note_briques": "Thomas, 2026-12-20 9 h 28 : les briques partent de 0 et se produisent, dans tous les scénarios."
 },
 "duree_visee_min": [
  8
 ],
 "defaites": [
  "citadelle",
  "famine_totale"
 ],
 "saisons": {
  "mode": "normal",
  "debut": "début juin",
  "debut_jour": 150,
  "note": "Début juin (jour 150), à 10 jours de la pleine lune : moins d'attente avant la lune de sang de début décembre. Thomas, 2026-12-19 14 h 46 : « OK implémente » (analyse des missions 1 à 3).",
  "note_debut": "Jour 64 (6 mars) plutôt que 60 : le 2 mars tombait une nuit de pleine lune (essai 0.0.168)."
 },
 "themes": [
  "morts",
  "lune"
 ],
 "objectifs": [
  {
   "id": "escouade",
   "texte": "Former une escouade",
   "categorie": "def",
   "difficulte": 1,
   "action_attendue": "construction"
  },
  {
   "id": "traces",
   "texte": "Explorer la friche au-delà de la lande",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "lieu",
    "region": 10,
    "note": "Validé quand la région 10 (friche, juste après la lande 42 en partant de la citadelle) est explorée. Repère = flèche d'objectif + chevron seulement, aucun marqueur de traces."
   },
   "note": "Thomas, 2026-12-19 14 h 05 : l'objectif 2 est de suivre les traces de pas jusqu'à une position indiquée (suite de la fin de la mission 2). Thomas, 14 h 14 : on retire les traces de pas sur la carte, flèche et chevron d'objectif seuls, cible éloignée d'une case (42 → 10). Audit 2026-12-19 21 h 54 : les traces ne sont plus dessinées (Thomas, 14 h 14), donc le texte ne les cite plus.",
   "action_attendue": "exploration"
  },
  {
   "id": "bande1",
   "texte": "Chasser les squelettes de la friche du cairn",
   "categorie": "def",
   "difficulte": 2,
   "mesure": "NOUVELLE : nombre de bandes détruites ≥ 1",
   "attend_evenement": "cairn",
   "note": "NOUVEAU champ attend_evenement : l'objectif ne s'ouvre qu'une fois l'événement du cairn réglé. Thomas, 2026-12-19 16 h 06.",
   "action_attendue": "combat"
  },
  {
   "id": "bois_noir",
   "texte": "Explorer le bois sur les traces des morts",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "lieu",
    "region": 35
   },
   "action_attendue": "exploration",
   "note": "Thomas, 2026-12-22 12 h 54, objectif ajouté, carte « Ajouter ces 9 objectifs aux missions 1 à 4 ? » : « Oui, tous ». Durées visées 6 / 9 / 12 / 15 / 18 min (joueur moyen).",
   "cible_region": 35
  },
  {
   "id": "retour",
   "texte": "Chasser les squelettes qui sortent du bois",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "attaque_detruite",
    "attaque": "retour_lande"
   },
   "action_attendue": "combat",
   "note": "Thomas, 2026-12-22 12 h 54, objectif ajouté, carte « Ajouter ces 9 objectifs aux missions 1 à 4 ? » : « Oui, tous ». Durées visées 6 / 9 / 12 / 15 / 18 min (joueur moyen)."
  },
  {
   "id": "purifier",
   "texte": "Purifier les trois régions infestées",
   "categorie": "ter",
   "difficulte": 2,
   "mesure": {
    "type": "purifier",
    "regions": [
     42,
     24,
     7
    ]
   },
   "action_attendue": "combat"
  },
  {
   "id": "braseros",
   "texte": "Allumer deux braseros pour réduire la Peur",
   "categorie": "mil",
   "difficulte": 2,
   "mesure": {
    "type": "construit",
    "id": "brasero",
    "but": 2,
    "note": "Braseros posés sur des cases possédées (défense des cases ; dessin Brasero I du fil BÂTIMENTS)."
   },
   "note": "Thomas, 2026-12-19 16 h 10 : la palissade et le mur de pierre sont mis de côté ; on installe des braseros. Contrôle §10 : défense, même famille que la mission 3.",
   "action_attendue": "construction"
  }
 ],
 "objectif_final": "Repousser la horde de la lune de sang",
 "objectif_final_mesure": {
  "type": "attaque_detruite",
  "attaque": "lune_sang_1",
  "note": "Thomas, 2026-12-19 18 h 21 : la fin ne se gagne qu'une fois la bande de la lune de sang détruite, quel que soit le temps. Remplace « Passer la première lune de sang sans perdre de case » (se validait sans combat)."
 },
 "evenements_cles": [
  {
   "id": "cairn",
   "objectif": "traces",
   "moment": "fin",
   "note": "S'ouvre en arrivant au cairn."
  },
  {
   "id": "guetteur",
   "objectif": "traces",
   "moment": "debut",
   "note": "Annonce le danger avant le départ (évite 4 interruptions d'affilée à la fin des traces). Thomas, 2026-12-19 14 h 46 : « OK implémente » (analyse des missions 1 à 3)."
  },
  {
   "id": "bergers",
   "objectif": "bande1",
   "moment": "debut",
   "delai_jours": 10,
   "note": "Audit 2026-12-20, feu vert de Thomas 22 h 40."
  },
  {
   "id": "fil_aymeric",
   "objectif": "braseros",
   "moment": "debut",
   "delai_jours": 15,
   "note": "Audit 2026-12-20, feu vert de Thomas 22 h 40."
  }
 ],
 "evenements": [
  {
   "id": "cairn",
   "t": "Le cairn de la lande",
   "th": "morts",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Les traces s'arrêtent à un cairn, à la sortie de la lande. Entre deux pierres, la dague de messire Aymeric, plantée jusqu'à la garde, et sans une tache de rouille.",
   "o": [
    [
     "Ouvrir le cairn",
     {
      "bois": 3
     },
     {
      "c": 1
     },
     {
      "retour": {
       "jours": [
        0,
        0
       ],
       "texte": "Vous ouvrez le cairn. Il est vide, et l'intérieur des pierres est noir de suie.",
       "ecran": true
      }
     }
    ],
    [
     "Rapporter la dague au temple",
     {
      "or": 3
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
       "texte": "Le prêtre Odon garde la dague de messire Aymeric au temple. Il dit qu'elle reste froide, même près du feu."
      }
     }
    ],
    [
     "Laisser le cairn tel quel",
     {},
     {
      "m": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez laissé la dague de messire Aymeric dans le cairn. Une patrouille est repassée : la dague n'y est plus."
      }
     }
    ]
   ],
   "note": "Fil rouge (STANDARD_ECRITURE « fin en accroche ») : reprend la fin de la mission 2 (les traces vers la lande). Ouvrir le cairn = on brave l'interdit d'Odon ; le rapporter au temple = on lui confie ; ne rien faire = Gautier y voit de la faiblesse. Aucun effet de Peur (pas encore visible).",
   "gravure": null,
   "note_audit": "Audit 2026-12-20, feu vert de Thomas 22 h 40. Le manteau est déjà au clou en mission 1 : la dague le remplace."
  },
  {
   "id": "guetteur",
   "t": "Le guetteur de la lisière",
   "th": "morts",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Un squelette se tient à la lisière depuis trois soirs. Une veuve a reconnu le manteau de son mari.",
   "o": [
    [
     "Organiser une battue",
     {
      "or": 5,
      "nou": 3
     },
     {
      "m": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vos hommes ont abattu le squelette de la lisière. La veuve a pu enterrer le manteau de son mari.",
       "ecran": true,
       "effets": {
        "p": -1
       }
      }
     }
    ],
    [
     "Faire purifier la lisière",
     {
      "or": 5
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
       "texte": "Le prêtre Odon a purifié la lisière, et le squelette n'est pas revenu. La veuve l'attend encore chaque soir."
      }
     }
    ],
    [
     "Laisser la veuve lui parler",
     {},
     {
      "m": 1,
      "c": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "La veuve est allée parler au squelette et n'est pas rentrée. Ce soir, deux squelettes se tiennent à la lisière.",
       "ecran": true
      },
      "role": "pire"
     }
    ]
   ],
   "note": "Repris de reserve_m3_m5.json, adapté : effets de Peur retirés (Peur pas encore visible), effets ramenés à 1 flèche. Il annonce la bande de l'objectif 2.",
   "gravure": "claude/maquettes_menus/parchemins_s01/g_guetteur.png",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "bergers",
   "t": "Les bergers de la lande",
   "th": "com",
   "ty": "K",
   "an": [
    3,
    3
   ],
   "tx": "Trois bergers redescendent de la lande, mordus aux bras. Le capitaine Gautier jure qu'ils se relèveront avec les autres à la lune rouge.",
   "o": [
    [
     "Les livrer au bourreau",
     {},
     {
      "p": -2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez livré les trois bergers au bourreau, pour rien. Leurs morsures venaient d'un chien du chenil, qui a aussi mordu un valet.",
       "ecran": true
      },
      "role": "dur"
     }
    ],
    [
     "Les soigner à l'écart, sous garde",
     {
      "nou": 5
     },
     {
      "m": 1
     },
     {
      "gain": {
       "population": 3
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les trois bergers n'avaient que la fièvre. Ils sont guéris et travaillent de nouveau pour vous."
      },
      "role": "neutre"
     }
    ],
    [
     "Les laisser dehors",
     {},
     {
      "p": 2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les bergers laissés dehors ont frappé à la porte pendant deux nuits. La troisième nuit, la garde n'a plus rien entendu."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "peu_berger",
   "note": "Audit 2026-12-20, feu vert de Thomas 22 h 40.",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "fil_aymeric",
   "t": "Ce que savait messire Aymeric",
   "th": "foi",
   "ty": "K",
   "an": [
    3,
    3
   ],
   "tx": "Le prêtre Odon a trouvé dans le registre du temple une note de messire Aymeric : « Ils reviennent à chaque lune rouge. Le feu les arrête, pas les murs. »",
   "o": [
    [
     "Faire lire la note à la garnison",
     {},
     {
      "m": 1,
      "p": -2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "La garnison a lu la note de messire Aymeric. Les soldats gardent maintenant un feu allumé à chaque porte."
      }
     }
    ],
    [
     "La garder pour vous",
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
       "texte": "Vous avez caché la note de messire Aymeric. Les soldats l'ont appris, et ils se demandent ce que vous cachez d'autre.",
       "ecran": true,
       "effets": {
        "m": 1
       }
      }
     }
    ],
    [
     "Payer le prêtre Odon pour fouiller tout le registre",
     {
      "or": 5
     },
     {
      "c": -1
     },
     {
      "gain": {
       "bois": 5
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le prêtre Odon a lu tout le registre. Messire Aymeric y a noté chaque lune rouge, avec le nombre de morts."
      }
     }
    ]
   ],
   "gravure": "registre",
   "note": "Audit 2026-12-20, feu vert de Thomas 22 h 40. Rappelle le fil d'Aymeric pendant l'attente, et que les braseros protègent."
  },
  {
   "id": "brebis",
   "t": "Les brebis égarées",
   "th": "peu",
   "ty": "F",
   "an": [
    3,
    3
   ],
   "tx": "Un berger veut chercher ses bêtes dans la lande avant la nuit. Il ne lui reste qu'un fils pour l'accompagner.",
   "o": [
    [
     "Envoyer le fils avec lui",
     {},
     {},
     {
      "gain": {
       "nourriture": 8
      },
      "morts": 1,
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le berger est revenu de la lande avec toutes ses bêtes, mais sans son fils."
      },
      "role": "dur"
     }
    ],
    [
     "Envoyer l'escouade avec lui",
     {
      "nou": 4
     },
     {
      "m": 1
     },
     {
      "gain": {
       "nourriture": 6
      },
      "role": "neutre",
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "L'escouade a ramené le berger, son fils et toutes leurs bêtes. Le berger vous a apporté du fromage.",
       "ecran": true,
       "gain": {
        "nourriture": 3
       }
      },
      "envoi": {
       "region": 42,
       "jours": 3
      }
     }
    ],
    [
     "Laisser les bêtes à la lande",
     {},
     {
      "p": 1
     },
     {
      "role": "pire",
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez abandonné les bêtes du berger dans la lande. Elles sont revenues une nuit, et refusent de manger."
      }
     }
    ]
   ],
   "gravure": "peu_berger",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "pierre_levee",
   "t": "La pierre levée",
   "th": "rel",
   "ty": "F",
   "an": [
    3,
    3
   ],
   "tx": "Des enfants ont gravé leurs noms sur une pierre levée. Ce matin, le premier nom est barré, et son lit est vide.",
   "o": [
    [
     "Graver le nom d'un vieillard",
     {},
     {
      "p": -2
     },
     {
      "morts": 1,
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez gravé le nom d'un vieillard sur la pierre levée. L'enfant est revenu au matin, et le vieillard n'a plus ouvert ses volets.",
       "ecran": true
      },
      "role": "dur"
     }
    ],
    [
     "Fouiller la lande toute la nuit",
     {
      "bois": 4
     },
     {
      "m": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vos hommes ont retrouvé l'enfant, endormi contre la pierre levée. Il ne sait pas qui a barré son nom."
      },
      "role": "neutre"
     }
    ],
    [
     "Faire taire les parents",
     {},
     {
      "p": 2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Ce matin, un deuxième nom est barré sur la pierre levée. Un deuxième enfant a disparu."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "rel_moine",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "puits",
   "t": "Le puits trouble",
   "th": "eco",
   "ty": "F",
   "an": [
    3,
    3
   ],
   "tx": "L'eau du puits a un goût acide depuis trois jours. Ce matin, le seau a remonté une chaussure.",
   "o": [
    [
     "Y descendre le mendiant",
     {
      "nou": 2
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
       "texte": "Le mendiant a tout nettoyé. Personne n'a remonté la corde."
      },
      "role": "dur"
     }
    ],
    [
     "Faire curer le puits",
     {
      "bois": 4,
      "or": 3
     },
     {},
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "La chaussure a trouvé sa paire au fond."
      },
      "role": "neutre"
     }
    ],
    [
     "Servir l'eau et se taire",
     {},
     {},
     {
      "mystere": {
       "issues": [
        {
         "effets": {},
         "texte": "L'eau s'est éclaircie toute seule. Personne n'a cherché à qui était la chaussure."
        },
        {
         "effets": {
          "p": 1
         },
         "perte_pct": {
          "nourriture": 10
         },
         "texte": "L'eau a rendu des familles malades. Il a fallu jeter le pain pétri avec elle."
        }
       ],
       "note": "Thomas, 2026-12-21 18 h 45 : « on avait prévu de mettre quelques ? en impact ». Option à effet caché : la fenêtre montre « ? » à la place des effets ; au choix, le jeu tire l'une des issues (chance égale), puis une notification dit ce qui s'est passé.",
       "jours": [
        4,
        8
       ]
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "eco_grain",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  }
 ],
 "attaques": [
  {
   "id": "lande_obj2",
   "quand": "apres_evenement",
   "delai_jours": 0,
   "famille": "morts",
   "cranes": 1,
   "tuile": 10,
   "but": "annexer",
   "surprise": false,
   "note": "La bande sort sur la région 10 que le joueur vient de fouiller (le cairn), donc sous ses yeux. Thomas, 2026-12-19 16 h 06.",
   "evenement": "cairn",
   "note_but": "Thomas, 2026-12-20 18 h 35 (C395) : la bande ne court plus vers la citadelle, elle annexe la lande du cairn (région 10) ; les soldats doivent aller la chercher là-bas.",
   "note_cranes": "2 → 1 le 2026-12-22 (fil TROUPES : campagne tutoriel, ennemis moins forts ; suit plafond_cranes)."
  },
  {
   "id": "lune_sang_1",
   "quand": "lune_sang",
   "rang": 1,
   "famille": "morts",
   "cranes": 2,
   "tuile": 35,
   "but": "citadelle",
   "surprise": false,
   "note": "NOUVEAU déclencheur : la nuit de la lune de sang n° 1, même pendant la paix de l'an 1. Rend l'objectif final réel. Thomas, 2026-12-19 14 h 46 : « OK implémente » (analyse des missions 1 à 3).",
   "origine_biome": "lande",
   "note_origine": "Thomas, 2026-12-20 10 h 41 : aux lunes de sang, les monstres apparaissent de préférence sur les landes maudites. La lande la plus proche de la citadelle ; s'il n'y en a pas, comportement actuel.",
   "note_cranes": "3 → 2 le 2026-12-22 (fil TROUPES : campagne tutoriel, ennemis moins forts ; suit plafond_cranes)."
  },
  {
   "id": "retour_lande",
   "quand": "objectif",
   "objectif": "retour",
   "delai_jours": 5,
   "famille": "morts",
   "cranes": 2,
   "tuile": 35,
   "but": "case_ressource",
   "surprise": false,
   "garantie": {
    "jusqu_a": "bande_detruite"
   },
   "note": "Thomas, 2026-12-22 12 h 54, objectif ajouté, carte « Ajouter ces 9 objectifs aux missions 1 à 4 ? » : « Oui, tous ». Durées visées 6 / 9 / 12 / 15 / 18 min (joueur moyen)."
  }
 ],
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
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "La veillée au temple a duré jusqu'à l'aube. Ceux qui étaient restés chez eux ont trouvé leur porte griffée."
      }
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
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le couvre-feu a tenu toute la nuit. Au matin, vos soldats ont compté trois marques sur chaque porte."
      }
     }
    ],
    [
     "Attendre l'aube",
     {},
     {
      "p": 2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez attendu l'aube sans rien faire. Un homme a ouvert sa porte cette nuit-là, et personne ne l'a revu."
      }
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_ecarlate.png",
   "usure": 1
  }
 ],
 "lunes_sang_note": "Une seule lune de sang dans la mission : « La lune écarlate » (obligatoire, la nuit venue). Effets de Peur gardés : la Peur est visible à ce moment-là.",
 "carte": [
  {
   "el": "base",
   "x": 1302,
   "y": 671,
   "region": 5
  }
 ],
 "regions_visibles": [
  5,
  33,
  40,
  45
 ],
 "regions_visibles_note": "Thomas, atelier 2026-12-19 10 h 02.",
 "widgets": {
  "escouade": [
   "defense"
  ],
  "bande1": [
   "c_inc",
   "defense"
  ],
  "reg6": [
   "c_vois"
  ],
  "_fin": [
   "lune",
   "peur"
  ],
  "traces": [
   "direction",
   "c_inc"
  ],
  "braseros": [
   "arbre",
   "arbre_militaire",
   "c_bat"
  ],
  "retour": [
   "direction",
   "defense"
  ],
  "bois_noir": [
   "direction",
   "c_inc"
  ]
 },
 "devoilement": [
  {
   "el": "carte",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "economie",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "calendrier",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "saisons",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "hiver",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "pleine_lune",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "arbre",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "briques",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "influence",
   "depart": "allume",
   "allume": null,
   "note": "Allumée, mais toujours sans paliers ni événements d'influence (mission 4)."
  },
  {
   "el": "escouade",
   "depart": "cache",
   "allume": {
    "objectif": "escouade",
    "moment": "debut"
   },
   "cibles": [
    "defense"
   ],
   "astuces": [
    {
     "titre": "Nouveau : les escouades",
     "texte": "Touchez la citadelle pour former une escouade : 4 /p et 15 /f, puis un entretien chaque mois. Elle marche où vous la posez et se bat seule."
    }
   ]
  },
  {
   "el": "attaques",
   "depart": "cache",
   "allume": {
    "attaque": "lande_obj2",
    "moment": "apparition"
   },
   "cibles": [
    "c_inc"
   ],
   "astuces": [
    {
     "titre": "Nouveau : les bandes",
     "texte": "Une bande de squelettes s'empare de la friche du cairn. Envoyez votre escouade la chasser avant qu'elle ne la tienne."
    }
   ],
   "ouvrir": true,
   "note": " L'astuce s'allume quand la bande sort de la région 10 (et non plus au début de bande1), et s'ouvre d'elle-même. Thomas, 2026-12-19 17 h 48 : « au moment de l'objectif 4, j'aurais dû avoir une notification qui saute toute seule à propos des squelettes qui marchent vers la citadelle »."
  },
  {
   "el": "purifier",
   "depart": "cache",
   "allume": {
    "objectif": "purifier",
    "moment": "debut"
   },
   "cibles": [],
   "astuces": [
    {
     "titre": "Nouveau : purifier une région",
     "texte": "Postez une escouade sur un tas d'os, puis touchez « Purifier ». Des squelettes se relèvent : battez-les, et plus aucun mort ne sortira de cette région."
    }
   ]
  },
  {
   "el": "lune_sang",
   "depart": "cache",
   "allume": {
    "objectif": "_fin",
    "moment": "debut",
    "ou_avant_lune_de_sang_jours": 20
   },
   "cibles": [
    "frise"
   ],
   "astuces": [],
   "note": "Pas de lune de sang avant la fin de la mission 3 (PRISE_EN_MAIN §10). La fiche s'ouvre au début de l'objectif final, ou 20 jours avant la première lune de sang si le joueur est en retard : il ne doit jamais la subir sans explication.",
   "fenetre": {
    "modele": "explication_critique",
    "sur": "Nouveau",
    "titre": "La lune de sang",
    "texte": "Une lune de sang approche : elle est marquée en rouge sur le calendrier. Cette nuit-là, les morts attaquent la citadelle et la Peur monte. Préparez vos défenses avant.",
    "schema": "calendrier",
    "schema_note": "Le widget officiel du calendrier (canvas.frise), recopié tel quel et agrandi, avec ses pleines lunes et la lune de sang en rouge ; sous la lune rouge, en rouge italique : « lune de sang ↑ ».",
    "bouton": "Compris",
    "illustration": "g_lune",
    "maquette": "claude/maquettes_menus/lune_sang_m3/cal_v3.png",
    "note": "Validée par Thomas le 2026-12-19 à 10 h 45 (variante C, puis « utilise plutôt le widget officiel de calendrier pour que le joueur soit pas dépaysé », gravure de la lune rouge). Même modèle que la fenêtre de l'influence (mission 2). Jeu en pause. Texte corrigé : plusieurs lunes de sang par an (1, puis 2, puis 4 : SANG_PAR_AN). Thomas, 2026-12-19 16 h 11."
   }
  },
  {
   "el": "peur",
   "depart": "grise",
   "allume": {
    "objectif": "braseros",
    "moment": "debut"
   },
   "cibles": [
    "peur"
   ],
   "astuces": [],
   "note": "La Peur s'allume avec la fiche « La lune de sang », qui l'explique (« cette nuit-là, la Peur monte ») : une seule fenêtre pour les deux notions liées, pas d'astuce de plus. Aucun effet de Peur avant ce moment (événements adaptés).",
   "fenetre": {
    "modele": "explication_critique",
    "sur": "Nouveau",
    "titre": "La Peur",
    "texte": "La jauge du crâne, en haut de l'écran, mesure la Peur de vos gens. À 100, c'est le Chaos et la partie est perdue.",
    "schema": "peur_explication",
    "bouton": "Compris",
    "schema_contenu": {
     "baisser_titre": "La font baisser",
     "baisser": [
      [
       "brasero",
       "Allumer des braseros"
      ],
      [
       "loupe+revendiquee",
       "Explorer et revendiquer"
      ],
      [
       "coche",
       "Certains choix d'événements"
      ]
     ],
     "monter_titre": "La font monter",
     "monter": [
      [
       "nourriture",
       "La faim et le froid"
      ],
      [
       "tombe",
       "Les morts et les régions perdues"
      ],
      [
       "lune",
       "Une nuit de lune de sang"
      ]
     ]
    },
    "maquette": "claude/maquettes_menus/peur_inventaire/explication_peur_v4.png",
    "note": "Validée par Thomas le 2026-12-21 à 10 h 35 (« Ok, c'est bon »). Fiche d'explication générique, comme celle des factions : à gauche titre, jauge officielle du crâne (widget réel, en petit), texte ; à droite deux listes avec pictos du jeu (technos/braseros, outils/loupe + outils/revendiquee_couleur, pictos/nourriture, outils/tombe_couleur, croissant), SANS aucun chiffre ni nombre de cases (Thomas : « ne communique pas sur les chiffres »). Une seule fois dans la campagne, quand la Peur s'allume (mission 3, après la fiche lune de sang)."
   }
  }
 ],
 "recherches_bloquees": {
  "onglets": [],
  "ids": [
   "age3"
  ],
  "note": "Proposé : Âge III et pierre en mission 4 (PRISE_EN_MAIN). L'onglet militaire est ouvert : c'est la mission des armes."
 },
 "alertes": {
  "sans_logis": {
   "titre": "Sans-abri",
   "texte": "Des habitants dorment dehors, sans abri contre le froid et la pluie. Sans toit, ils ne paient pas l'impôt : bâtissez des Maisons."
  },
  "escouade_perdue": {
   "titre": "Escouade tombée",
   "texte": "Votre escouade est tombée. Formez-en une nouvelle à la citadelle.",
   "quand": "plus_aucune_escouade_et_objectif_militaire",
   "note": "Thomas, 2026-12-19 14 h 46 : « OK implémente » (analyse des missions 1 à 3)."
  }
 },
 "personnages": {
  "duc": "le duc Enguerrand",
  "ancien_gouverneur": "messire Aymeric",
  "aristocrates": "dame Ysolde",
  "miliciens": "le capitaine Gautier",
  "clerge": "le prêtre Odon"
 },
 "standard": "claude/STANDARD_ECRITURE.md",
 "illustrations_a_faire": [
  {
   "id": "cairn",
   "sujet": "Un cairn de pierres sur une lande nue, un manteau plié posé dessus, ciel bas."
  },
  "fin_m3"
 ],
 "etat": "ÉCRIT et AUDITÉ le 2026-12-19 (demande de Thomas, 13 h 45 : « audit du scénario 3… fais-le tourner une fois et publie-le »). Rapport : claude/scenarios/audit_s03.md.",
 "age_depart": 2,
 "note_age": "Les escouades arrivent à l'Âge II (règle de Thomas, 2026-12-19 14 h 11) : la mission 3 commence à l'Âge II.",
 "fin_gravure": "g_fin_m3",
 "fin_gravure_note": "Gravure affichée avec le texte de fin (Ysolde, Gautier et Odon à la porte, au matin). À faire. Thomas, 2026-12-19 14 h 54 (« M3 OK »).",
 "regions_fermees": [
  1,
  2,
  3,
  6,
  11,
  17,
  19,
  27,
  29,
  36,
  37,
  38,
  39,
  41,
  43,
  46
 ],
 "regions_fermees_note": "Verrouillage des tuiles revu par Thomas, atelier, Actualiser du 2026-12-19 16 h 28.",
 "lieux": [
  {
   "id": "cairn",
   "nom": "le cairn de la lande",
   "region": 10,
   "picto": "cairn",
   "note": "Le cairn dessiné sur la carte (dessin demandé au fil BÂTIMENTS & HABITANTS SUR LA CARTE). Pas de traces de pas : flèche et chevron seulement pour l'objectif. Thomas, 2026-12-19 16 h 06."
  }
 ],
 "lune_sang_date": {
  "objectif": "braseros",
  "moment": "fin",
  "delai_mois": 0.34,
  "note": "NOUVEAU : la première lune de sang de la mission tombe à la première pleine lune qui suit la fin de l'objectif poste + 3 mois, et non plus à la date du calendrier (vers le jour 335). Elle laisse le temps de construire les deux braseros. Thomas, 2026-12-19 17 h 49 : « il faut qu'elle apparaisse à la réalisation de l'objectif 4 plus 3 mois ». Audit 2026-12-20 (feu vert de Thomas) : délai ramené à 2 mois."
 },
 "widgets_note_braseros": "Thomas, 2026-12-19 17 h 50 : faire gigoter l'arbre, puis l'onglet Militaire de l'arbre (SOUS_CIBLES de arbre : '.arb button[data-ong=\"militaire\"]:not(.on)', puis le nœud Brasero), puis les cases où poser un brasero.",
 "objectif_final_action": "combat",
 "impatience": {
  "actif": false,
  "delai_jours": {
   "1": 30,
   "2": 45,
   "3": 60
  },
  "peur": 1,
  "tous_les_jours": 10,
  "apres_double_tous_les_jours": 5,
  "pause_evenement": true,
  "note": "Thomas, 2026-12-19 19 h 47 : « Douce, dès la mission 3 ». Délai selon la difficulté de l'objectif en cours ; ensuite +1 Peur tous les 10 jours, tous les 5 jours après le double du délai. Pas d'impatience sur l'objectif final.",
  "note_audit": "Audit 2026-12-20, feu vert de Thomas 22 h 40. Désactivée et astuce retirée tant que le jeu ne l'a pas codée."
 },
 "note_regions_atelier": "Atelier, bouton Actualiser de Thomas, 2026-12-20 9 h 43.",
 "influence_depart": {
  "a": 20,
  "m": 35,
  "c": 30,
  "note": "Thomas, 2026-12-20 21 h 44 : « dès que l'influence a été débloquée, on peut mettre des niveaux un peu différents d'une campagne à l'autre pour diversifier ». La lande fait peur : la garnison et le prêtre montent, les nobles se taisent."
 },
 "evenements_fond": {
  "ids": [
   "brebis",
   "pierre_levee",
   "puits"
  ],
  "si_aucune_fenetre_depuis_jours": 60,
  "une_fois_chacun": true,
  "pas_pendant": [
   "lune_de_sang"
  ],
  "note": "Thomas, 2026-12-21 18 h 32 : « OUI » aux événements de fond en missions 3 et 4 (même règle qu'en M5 : 3 événements, tirés après 60 jours sans fenêtre)."
 },
 "fermees_jusqu_a": [
  {
   "regions": [
    42,
    10
   ],
   "objectif": "traces",
   "note": "Thomas, 2026-12-21 21 h 53 : « S3 lande inaccessible avant l'objectif ». La lande 42 et la friche 10 (cairn) s'ouvrent au début de « Fouiller la friche au-delà de la lande »."
  }
 ],
 "foyers": [
  7,
  24
 ],
 "foyers_note": "C540 (Thomas, 2026-12-21) : plusieurs points à défendre. Choix d'après l'essai foyers_candidats_0_0_346.txt (fil DÉMO). 7 → bords 20 et 25, 24 → bord 0 : 3 secteurs.",
 "plafond_cranes": [
  [
   0,
   1
  ],
  [
   3,
   2
  ]
 ],
 "surprises_max": 1,
 "surprises_max_note": "Thomas, 2026-12-23 18 h 07 (« des attaques surprises récurrentes ») : une seule attaque surprise dans tout le chapitre.",
 "bandes_max": [
  [
   0,
   2
  ]
 ],
 "carte_variation": "avalune_3"
} as unknown as Scenario;
