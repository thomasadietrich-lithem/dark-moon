/** Mission 5 « La Lune Noire » (fil événements). Généré par scripts/scenarios.py depuis claude/scenarios/s05.json ; ne pas modifier à la main. */
import type { Scenario } from "./s01";

export const S05: Scenario = {
 "id": "s05",
 "revision": 89,
 "campagne": "La Lune Noire",
 "mission": 5,
 "titre": "La Lune Noire",
 "recit": "La date de la page de messire Aymeric tombe cette année : la lune cessera de se lever, et le blé ne poussera plus. Le duc vous envoie dans les terres de l'ouest, près de la vieille forge, la seule qui peut encore armer vos hommes.",
 "fin_texte": "Vos terres ont tenu, et la lune se lève enfin, pâle, au-dessus des Champs. Le lendemain, un cavalier vous porte une lettre du duc, scellée de la main de messire Aymeric.",
 "tuile": "La date de messire Aymeric approche : la lune cessera de se lever, et vos terres ne donneront plus rien. Il vous faudra des armes et des réserves.",
 "depart": {
  "or": 60,
  "bois": 25,
  "nourriture": 30,
  "argile": 0,
  "pierre": 0,
  "note": "Âge III, citadelle III (fin de la mission 4). Pierre 0 au départ (Thomas, 9 h 30). Prix des âges de Thomas (2026-12-20 10 h 32, démo 0.0.257) : II 15 or + 15 bois ; III 40 or + 10 briques ; IV 70 or + 10 pierre ; V 110 or + 5 fer. Cases par défaut 4/6/8/10.",
  "note_briques": "ANNULÉ le 2026-12-31 (D415, « Ok » de Thomas à 14 h 37) : 0 brique au départ, le brasero coûte 10 bois et 5 or partout. Révision 84 gardée exprès : la changer change le calendrier des événements. Avant : Thomas, 2026-12-24 16 h 55 (D86) : « Donne de la brique au début du scénario 5. Sinon on peut pas faire le premier objectif depuis le changement de coût. » 20 briques = 5 braseros à 4 briques. Remplace pour ce chapitre la règle du 2026-12-20 9 h 28 (briques à 0) ; pierre et fer partent toujours de 0.",
  "note_depart": "Thomas, 2026-12-20 19 h 57 : base de niveau III plus large (forêt, viande, argilière), moins de ressources au départ, plus de stockage de nourriture, et des gens qui ont peur rejoignent la citadelle pour pousser à loger. Or 80→60, bois 40→25, nourriture 40→30."
 },
 "base_depart": {
  "citadelle": 3,
  "maisons": 2,
  "depot_nourriture": 2,
  "note_stock": "Réserve de nourriture II dès le départ (Thomas, 2026-12-20 19 h 57 : base de niv…)."
 },
 "influence_depart": {
  "a": 25,
  "m": 30,
  "c": 38,
  "note": "Thomas, 2026-12-20 21 h 44 : « dès que l'influence a été débloquée, on peut mettre des niveaux un peu différents d'une campagne à l'autre pour diversifier ». La Lune Noire approche : le Clergé mène les processions et domine. 2026-12-22 10 h 40, demande du fil TROUPES (robot 0.0.362 : 3 victoires sur 6, défaites par la Peur et le Clergé pendant la fin). Thomas : « ça reste la campagne tutoriel ». Clergé 45 → 38."
 },
 "peur_depart": 45,
 "peur_depart_note": "NOUVEAU champ : la rumeur de la page fait peur à toute la côte. L'objectif 1 apprend à faire baisser la Peur.",
 "age_depart": 3,
 "duree_visee_min": [
  18
 ],
 "defaites": [
  "peur",
  "citadelle",
  "faction",
  "famine_totale"
 ],
 "defaites_note": "Partie complète (PRISE_EN_MAIN §4). Défaite nouvelle de la mission : la Peur à 100 (le Chaos), expliquée par la fenêtre « La Peur et le Chaos » au début de l'objectif final. Noms vérifiés dans main.ts (DEF).",
 "saisons": {
  "mode": "normal",
  "debut": "début juin, an 2",
  "debut_jour": 528,
  "note": "An 2 : la paix de l'an 1 est finie (bandes aux pleines lunes, main.ts l. 1496), et l'an 2 a deux lunes de sang (SANG_PAR_AN). La seconde est la Lune Noire, objectif final. À vérifier par l'essai : le jour des deux lunes de sang, et qu'aucune pleine lune ne tombe au départ. Essai 0.0.212 : au jour 510 la partie s'ouvrait pendant une lune de sang (pleine lune au jour 514). Jour 528 = mi-cycle, entre les pleines lunes 514 et 543,5, toujours en juin."
 },
 "themes": [
  "lune",
  "morts",
  "mil"
 ],
 "carte": [
  {
   "el": "base",
   "x": 305,
   "y": 746,
   "region": 12
  }
 ],
 "lieu_final": null,
 "lieux": [
  {
   "id": "mine",
   "nom": "la vieille forge",
   "region": 30,
   "picto": "mine_ruine",
   "note": "À dessiner par le fil BÂTIMENTS : une entrée de galerie étayée, effondrée, sur la montagne 30. Visible dès qu'on la découvre."
  }
 ],
 "regions_visibles": [
  12,
  14,
  44,
  46,
  2
 ],
 "regions_fermees": [],
 "regions_fermees_note": "Toute la moitié est fermée : la mission se joue sur la côte ouest. À vérifier par un parcours : 21, 22, 30 et la source de l'attaque (2) atteignables.",
 "objectifs": [
  {
   "id": "peur30",
   "texte": "Allumer des braseros : la Peur à 30 avant décembre",
   "categorie": "def",
   "difficulte": 1,
   "mesure": {
    "type": "peur_sous",
    "seuil": 30,
    "note": "NOUVELLE : validé quand la Peur passe sous le seuil (comme factions_sous)."
   },
   "note": "Thomas, 2026-12-20 16 h 07 : « faire A et B : explorer ou allumer des braseros pour réduire la peur, en plus des événements ». Leviers : 10 cases explorées ou annexées = Peur -3 (C360, déjà codé) ; chaque brasero allumé = Peur -3 (NOUVEAU) ; choix d'événements (procession, guet).",
   "action_attendue": [
    "exploration",
    "construction",
    "choix"
   ],
   "delai_jours": 162,
   "si_manque": {
    "peur": 5,
    "titre": "La rumeur s'étend",
    "texte": "Le pays tremble toujours : la Peur monte."
   },
   "date_limite": {
    "mois": 12,
    "jour": 1,
    "note": "Thomas, 2026-12-21 18 h 22 : « avant décembre plutôt que date limite ». Départ le 19 juin : 162 jours jusqu'au 1er décembre (mois de 30 jours ; D418 : 165 finissait le 4). La barre affiche les jours restants."
   }
  },
  {
   "id": "pierre30",
   "texte": "Réunir 10 /s pour l'Âge IV",
   "categorie": "eco",
   "difficulte": 1,
   "mesure": {
    "type": "stock",
    "ressources": {
     "pierre": 10
    },
    "note": "Acquis une fois atteint. Il faut une Carrière (montagne 21). 10 = prix de l'Âge IV (0.0.257), tient dans la réserve de base."
   },
   "note": "Aucune notion nouvelle : la pierre est connue depuis la mission 4.",
   "action_attendue": "construction"
  },
  {
   "id": "soldats2",
   "texte": "Former des Soldats : recherche Troupes II",
   "categorie": "mil",
   "difficulte": 2,
   "mesure": {
    "type": "recherche",
    "id": "troupes2"
   },
   "action_attendue": "recherche",
   "note": "Thomas, 2026-12-21 15 h 10 : « rajoute un objectif avant la fin d'augmenter le niveau des soldats, au moins au niveau 2. Plutôt que de repousser la horde, on va favoriser les objectifs où on va éliminer X nombre d'ennemis. »",
   "note_ordre": "Thomas, 2026-12-21 17 h 09 : « le mettre carrément avant qu'il y ait tout qui brûle ». Troupes II avant l'incendie."
  },
  {
   "id": "age4",
   "texte": "Atteindre l'Âge IV",
   "categorie": "sav",
   "difficulte": 2,
   "mesure": {
    "type": "age",
    "but": 4
   },
   "note": "Notion : le fer (allumé à la fin de l'objectif).",
   "action_attendue": "construction"
  },
  {
   "id": "mine_fer",
   "texte": "Trouver le gisement de fer avec l'éclaireur",
   "categorie": "ter",
   "difficulte": 2,
   "mesure": {
    "type": "explore_ressource",
    "ressource": "fer"
   },
   "note": "Seulement par l'éclaireur (champ eclaireur_seul), guidage citadelle → éclaireur → fer → case, comme l'argile en mission 2.",
   "action_attendue": "exploration"
  },
  {
   "id": "mine",
   "texte": "Bâtir une Forge sur le gisement de fer",
   "categorie": "eco",
   "difficulte": 2,
   "mesure": {
    "type": "construit",
    "id": "mine",
    "but": 1
   },
   "note": "Il faut d'abord la recherche Mine (Âge IV) : l'arbre gigote.",
   "action_attendue": "construction"
  },
  {
   "id": "reprendre",
   "texte": "Éliminer les squelettes, puis reprendre la région incendiée",
   "categorie": "mil",
   "difficulte": 3,
   "mesure": {
    "type": "reprendre",
    "note": "NOUVELLE : validé quand une case perdue ou incendiée pendant l'objectif revient au joueur (main.ts l. 1569, « Incendie éteint : la case vous revient »)."
   },
   "note": "Notion : case attaquée, incendie, reprise (jamais apprise avant). L'attaque feu_cote met le feu à une case au début de l'objectif.",
   "action_attendue": "combat",
   "note_ordre": "Thomas, 2026-12-21 17 h 01 : « La case incendiée apparaît avant l'objectif. » L'objectif s'ouvre D'ABORD, puis l'attaque feu_cote démarre (annonce, convergence, feu). Plus de champ attend."
  },
  {
   "id": "tenir",
   "texte": "Armer les Soldats avant la Lune Noire : Armement I, puis Armement II",
   "categorie": "mil",
   "difficulte": 2,
   "mesure": {
    "type": "recherche",
    "id": "armes2"
   },
   "si_manque": {
    "peur": 5,
    "titre": "Des lances émoussées",
    "texte": "La Lune Noire approche et vos escouades n'ont pas d'épées : la Peur monte."
   },
   "action_attendue": "recherche",
   "delai_jours": 120
  },
  {
   "id": "reserve80",
   "texte": "Remplir la réserve avant la Lune Noire : 80 /f",
   "categorie": "eco",
   "difficulte": 2,
   "mesure": {
    "type": "stock",
    "ressources": {
     "nourriture": 80
    }
   },
   "si_manque": {
    "peur": 5,
    "titre": "La réserve n'est pas pleine",
    "texte": "La Lune Noire se lève, et la réserve ne contient pas assez de nourriture : la Peur monte."
   },
   "action_attendue": "construction",
   "delai_lune": 3
  }
 ],
 "objectif_final": "Survivre à la Lune Noire",
 "objectif_final_mesure": {
  "type": "survivre_lune",
  "jours": 90
 },
 "evenements_cles": [
  {
   "id": "veilleurs",
   "objectif": "tenir",
   "moment": "debut",
   "si_choix": {
    "evenement": "page",
    "options": [
     1
    ]
   }
  },
  {
   "id": "exode",
   "objectif": "reprendre",
   "moment": "debut",
   "si_choix": {
    "evenement": "page",
    "options": [
     0
    ]
   }
  }
 ],
 "evenements": [
  {
   "id": "page",
   "t": "La page de messire Aymeric",
   "th": "nob",
   "ty": "K",
   "an": [
    5,
    5
   ],
   "tx": "La page porte une date, et sous la date une lune noircie à l'encre. Depuis que les pêcheurs se la passent, nul ne sort plus à la nuit tombée.",
   "o": [
    [
     "La lire sur la place",
     {},
     {
      "m": 1,
      "p": 1
     }
    ],
    [
     "La confier au prêtre Odon",
     {
      "or": 5
     },
     {
      "c": 1
     }
    ],
    [
     "La garder sous clé",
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
       "texte": "Vous avez caché la page de messire Aymeric. Les pêcheurs ont peint la même lune noire sur leurs portes."
      }
     }
    ]
   ],
   "gravure": "obj_plume",
   "note": "Le choix revient plus tard : 0 → exode (des familles partent), 1 → veilleurs (Odon veille la nuit noire)."
  },
  {
   "id": "procession",
   "t": "La procession des lanternes",
   "th": "foi",
   "ty": "K",
   "an": [
    5,
    5
   ],
   "tx": "Le prêtre Odon veut promener des lanternes de ferme en ferme, une nuit entière, pour montrer que la citadelle veille.",
   "o": [
    [
     "Payer les lanternes",
     {
      "or": 8
     },
     {
      "c": 1,
      "p": -2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Depuis la procession, les familles laissent une lanterne allumée à leur fenêtre toute la nuit."
      }
     }
    ],
    [
     "Fournir le /w des torches",
     {
      "bois": 6
     },
     {
      "p": -1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vos torches ont éclairé la procession jusqu'à la dernière ferme. Tout le monde est rentré."
      }
     }
    ],
    [
     "Interdire la procession",
     {},
     {
      "c": -1,
      "p": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez interdit la procession. Une ferme isolée n'allume plus sa lampe le soir, et personne n'ose aller voir."
      }
     }
    ]
   ],
   "gravure": "cle_procession"
  },
  {
   "id": "guet",
   "t": "Le guet du capitaine Gautier",
   "th": "mil",
   "ty": "K",
   "an": [
    5,
    5
   ],
   "tx": "Le capitaine Gautier veut un feu d'alerte au bout du lac. Celui qui l'allumera n'aura pas le temps de rentrer.",
   "o": [
    [
     "Y envoyer un voleur de poisson",
     {},
     {
      "p": -1,
      "m": 1
     },
     {
      "morts": 1,
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le voleur a allumé le feu d'alerte et n'est pas revenu. Il volait du poisson pour nourrir sa fille.",
       "ecran": true
      },
      "role": "dur"
     }
    ],
    [
     "Payer un passeur et sa barque",
     {
      "or": 8
     },
     {
      "p": -1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le passeur est rentré à la rame. Il a rendu une pièce sur deux."
      },
      "role": "neutre"
     }
    ],
    [
     "Laisser le lac sans feu",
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
       "texte": "La première maison au bord du lac est vide. La soupe est encore sur la table."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "mil_garde",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "greniers",
   "t": "Les greniers de dame Ysolde",
   "th": "nob",
   "ty": "K",
   "an": [
    5,
    5
   ],
   "tx": "Le grain ne durera pas jusqu'à la nuit noire. Dame Ysolde propose de rayer les vieux de la liste, et commence par sa mère.",
   "o": [
    [
     "Rayer les vieux de la liste",
     {},
     {
      "p": 1
     },
     {
      "gain": {
       "nou": 12
      },
      "morts": 3,
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Rayés de la liste, trois vieux sont morts de faim. La mère de dame Ysolde est morte la première.",
       "ecran": true
      },
      "role": "dur"
     }
    ],
    [
     "Acheter la réserve de dame Ysolde",
     {
      "or": 10
     },
     {
      "a": -1
     },
     {
      "gain": {
       "nou": 10
      },
      "role": "neutre",
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez acheté la réserve de dame Ysolde, et les vieux mangent à leur faim. Sa mère vous offre une bague.",
       "gain": {
        "or": 4
       }
      }
     }
    ],
    [
     "Lui laisser la liste",
     {},
     {
      "a": 2,
      "p": 2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "La liste raccourcit chaque matin. Dame Ysolde dit que c'est l'encre."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "ari_tresor",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "forgeron",
   "t": "Le vieux forgeron",
   "th": "com",
   "ty": "K",
   "an": [
    5,
    5
   ],
   "tx": "Un vieux forgeron sait où des armes sont restées, dans les galeries sous la forge. Il refuse d'y redescendre : ses onze camarades y sont encore.",
   "o": [
    [
     "Le descendre de force",
     {},
     {
      "m": 1,
      "p": 1
     },
     {
      "gain": {
       "fer": 2
      },
      "morts": 1,
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le forgeron a montré la galerie. Ils sont douze, maintenant."
      },
      "role": "dur"
     }
    ],
    [
     "Lui payer un plan des galeries",
     {
      "nou": 10
     },
     {},
     {
      "gain": {
       "fer": 2
      },
      "role": "neutre",
      "retour": {
       "jours": [
        10,
        20
       ],
       "texte": "Le plan du vieux forgeron est juste. Il y a marqué l'endroit où ses onze camarades sont morts."
      }
     }
    ],
    [
     "Le renvoyer",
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
       "texte": "Vous avez renvoyé le vieux forgeron. Il est redescendu seul dans les galeries, et n'est pas remonté."
      }
     }
    ]
   ],
   "gravure": "peu_forgeron",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "veilleurs",
   "t": "Les veilleurs du prêtre Odon",
   "th": "foi",
   "ty": "C",
   "an": [
    5,
    5
   ],
   "tx": "Le prêtre Odon a lu la page à ses fidèles. Ils veilleront toute la nuit noire au temple, si vous leur donnez de quoi tenir.",
   "o": [
    [
     "Nourrir les veilleurs",
     {
      "nou": 6
     },
     {
      "c": 1,
      "p": -2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les veilleurs du prêtre Odon ont mangé à leur faim. Ils gardent le feu du temple allumé chaque nuit."
      }
     }
    ],
    [
     "Les renvoyer chez eux",
     {},
     {
      "c": -1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez renvoyé les veilleurs chez eux. Le prêtre Odon veille seul, et n'ouvre plus la porte du temple."
      }
     }
    ]
   ],
   "gravure": "cle_temple",
   "note": "Suite inattendue du choix 1 de la page."
  },
  {
   "id": "exode",
   "t": "Les familles s'en vont",
   "th": "com",
   "ty": "C",
   "an": [
    5,
    5
   ],
   "tx": "Depuis la lecture de la page, des familles chargent leurs charrettes vers l'est. Elles laissent ceux qui ne marchent plus.",
   "o": [
    [
     "Brûler les charrettes",
     {},
     {
      "p": 1,
      "m": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les familles sont restées. Elles dorment tout habillées."
      },
      "role": "dur"
     }
    ],
    [
     "Leur promettre des murs",
     {
      "or": 8
     },
     {
      "p": -1
     },
     {
      "role": "neutre",
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez promis des murs aux familles, et elles sont restées. Chaque matin, elles viennent voir si le chantier avance."
      }
     }
    ],
    [
     "Les laisser partir",
     {},
     {
      "p": 1
     },
     {
      "gain": {
       "population": -3
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Ceux qu'on a laissés ont mis la table pour leur retour."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "peu_sanslogis",
   "note": "Suite inattendue du choix 0 de la page. Trois habitants perdus = une étoile en moins (règle des villageois morts) : à vérifier avec le fil DÉMO si un départ compte comme une mort.",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "refugies_cote",
   "t": "Les barques vides",
   "th": "com",
   "ty": "K",
   "an": [
    5,
    5
   ],
   "tx": "Quatre familles de pêcheurs frappent à la porte ; leurs barques sont rentrées sans personne. Sans Maisons, elles dormiront dehors.",
   "o": [
    [
     "Accueillir les quatre familles",
     {},
     {},
     {
      "gain": {
       "population": 4
      },
      "role": "neutre",
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez accueilli les quatre familles de pêcheurs. Elles vous donnent une part de leur poisson.",
       "gain": {
        "nourriture": 4
       }
      }
     }
    ],
    [
     "N'accueillir que ceux qui travaillent",
     {},
     {
      "p": 1
     },
     {
      "gain": {
       "population": 4,
       "nourriture": 8
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous n'avez accueilli que ceux qui travaillent. Les vieux ont attendu devant la porte ; le troisième matin, ils n'attendaient plus."
      },
      "role": "dur"
     }
    ],
    [
     "Les renvoyer chez elles",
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
       "texte": "On a retrouvé leurs lanternes au bord du lac, alignées, encore allumées."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "peu_sanslogis",
   "note": "Thomas, 2026-12-20 19 h 57 : base de niveau III plus large (forêt, viande, argilière), moins de ressources au départ, plus de stockage de nourriture, et des gens qui ont peur rejoignent la citadelle pour pousser à loger. Sans Maisons, les nouveaux venus sont sans-abri : cela pousse à loger.",
   "note_logement": "Thomas, 2026-12-21 9 h 05 : on ne loge pas des gens chez un PNJ, sinon on ne comprend pas pourquoi bâtir des Maisons.",
   "note_c527": "Thomas, 2026-12-21 22 h 11 : « on est supposé construire des maisons pour les nouveaux voyageurs. Donc le fait de leur bricoler un abri, c'est pas terrible. » Les nouveaux venus sont sans-logis tant qu'il n'y a pas de Maisons : les options ne parlent plus d'abri ni de toit.",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "refugies_lac",
   "t": "Les pêcheurs du lac",
   "th": "com",
   "ty": "K",
   "an": [
    5,
    5
   ],
   "tx": "Les pêcheurs du lac offrent leurs bras pour la carrière, ceux des enfants aussi. Il faudra leur bâtir des Maisons.",
   "o": [
    [
     "Prendre aussi les enfants",
     {},
     {
      "c": 1,
      "p": 1
     },
     {
      "gain": {
       "population": 5,
       "pierre": 3
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "À la carrière, les enfants travaillent dans les passages trop étroits pour les adultes. Hier, l'un d'eux s'est effondré juste derrière eux.",
       "ecran": true
      },
      "role": "dur"
     }
    ],
    [
     "N'employer que les adultes",
     {
      "nou": 4
     },
     {
      "m": 1
     },
     {
      "gain": {
       "population": 5
      },
      "role": "neutre",
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous n'avez employé que les adultes à la carrière. Pour vous remercier, ils ont taillé de la pierre en plus.",
       "gain": {
        "pierre": 2
       }
      }
     }
    ],
    [
     "Fermer les portes",
     {},
     {
      "p": 3
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Au matin, il ne restait que leurs filets devant la porte."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "peu_sanslogis",
   "note": "Thomas, 2026-12-20 19 h 57 : base de niveau III plus large (forêt, viande, argilière), moins de ressources au départ, plus de stockage de nourriture, et des gens qui ont peur rejoignent la citadelle pour pousser à loger.",
   "note_c527": "Thomas, 2026-12-21 22 h 11 : « on est supposé construire des maisons pour les nouveaux voyageurs. Donc le fait de leur bricoler un abri, c'est pas terrible. » Les nouveaux venus sont sans-logis tant qu'il n'y a pas de Maisons : les options ne parlent plus d'abri ni de toit.",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "sel",
   "t": "Le sel manque",
   "th": "eco",
   "ty": "F",
   "an": [
    5,
    5
   ],
   "tx": "Le poisson se gâte : il n'y a plus de sel pour le conserver. Un colporteur en vend, mais sa famille est malade et tousse.",
   "o": [
    [
     "Prendre son sel de force",
     {},
     {
      "p": 1
     },
     {
      "gain": {
       "nourriture": 6
      },
      "morts": 1,
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le sel était bon. La toux est restée."
      },
      "role": "dur"
     }
    ],
    [
     "Acheter du sel plus loin",
     {
      "or": 8
     },
     {},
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
       "texte": "Le sel acheté plus loin a sauvé le poisson. Le colporteur a pu repartir avec sa famille malade."
      }
     }
    ],
    [
     "Laisser le poisson se perdre",
     {},
     {
      "p": 1
     },
     {
      "perte_pct": {
       "nourriture": 25
      },
      "role": "pire",
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez laissé le poisson se perdre. Des familles l'ont mangé quand même, et elles sont malades."
      }
     }
    ]
   ],
   "gravure": "eco_grain",
   "note_perte": "Thomas, 2026-12-21 18 h 37 : « Pour les événements de dégradation de ressources, vaudrait mieux raisonner en % de dégât (50 % du stock). » Ici 25 % : seul le poisson se perd.",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "loyer",
   "t": "Le loyer des veuves",
   "th": "nob",
   "ty": "F",
   "tx": "Trois veuves de soldats ne peuvent plus payer leur loyer. Dame Ysolde, à qui appartiennent leurs maisons, veut les chasser avant la nuit noire.",
   "an": [
    5,
    5
   ],
   "gravure": "ari_blason",
   "o": [
    [
     "Chasser les veuves contre une part du loyer",
     {},
     {
      "a": 2,
      "p": 1
     },
     {
      "gain": {
       "or": 12
      },
      "role": "dur",
      "retour": {
       "texte": "Vos hommes ont chassé les trois veuves. Dame Ysolde a loué leurs maisons à ses cousins.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Payer le loyer des trois veuves",
     {
      "or": 8
     },
     {
      "a": 1
     },
     {
      "role": "neutre",
      "retour": {
       "texte": "Vous avez payé le loyer des trois veuves. Dame Ysolde vous a demandé si vous payiez aussi le mois prochain.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Laisser le capitaine Gautier garder leurs portes",
     {},
     {
      "m": 3
     },
     {
      "role": "pire",
      "retour": {
       "texte": "Les soldats du capitaine Gautier ont gardé la porte des trois veuves. Ils disent maintenant que ces maisons sont à eux.",
       "jours": [
        15,
        30
       ]
      }
     }
    ]
   ],
   "note": "D419 (Thomas, 2026-12-31 17 h 30 : « Ok pour les événement ») : chaque choix fait monter une faction. Remplace « Les chiens hurlent »."
  },
  {
   "id": "dons",
   "t": "Les dons de la peur",
   "th": "foi",
   "ty": "F",
   "tx": "Le prêtre Odon dit que la nuit noire punira ceux qui ne donnent rien au temple. Des paysans lui apportent leur blé d'hiver.",
   "an": [
    5,
    5
   ],
   "gravure": "cle_offrande",
   "o": [
    [
     "Partager le blé avec le temple",
     {},
     {
      "c": 2,
      "p": 1
     },
     {
      "gain": {
       "nourriture": 12
      },
      "role": "dur",
      "retour": {
       "texte": "Vous avez partagé le blé des paysans avec le temple. Ces familles mangent maintenant leurs semences.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Payer le temple pour qu'il rende le blé",
     {
      "or": 8
     },
     {
      "c": 1
     },
     {
      "role": "neutre",
      "retour": {
       "texte": "Le prêtre Odon a rendu le blé aux paysans. Il raconte que l'idée vient de lui.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Laisser le temple garder les dons",
     {},
     {
      "c": 3
     },
     {
      "role": "pire",
      "retour": {
       "texte": "Le temple a gardé le blé des paysans. Les familles qui n'avaient rien à donner n'osent plus sortir de chez elles.",
       "jours": [
        15,
        30
       ]
      }
     }
    ]
   ],
   "note": "D419 (Thomas, 2026-12-31 17 h 30 : « Ok pour les événement ») : chaque choix fait monter une faction. Remplace « Le noyé du lac »."
  },
  {
   "id": "cave",
   "t": "La cave des nobles",
   "th": "nob",
   "ty": "F",
   "tx": "Les nobles ont une cave solide pour s'abriter pendant la nuit noire. Dame Ysolde refuse d'y laisser entrer les familles de paysans.",
   "an": [
    5,
    5
   ],
   "gravure": "ari_conseil",
   "o": [
    [
     "Louer vos soldats pour garder la porte",
     {},
     {
      "a": 2,
      "p": 1
     },
     {
      "gain": {
       "or": 12
      },
      "role": "dur",
      "retour": {
       "texte": "Vos soldats gardent la cave des nobles. Une mère leur a tendu son bébé, et ils ont refusé de le prendre.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Payer l'abri des enfants de paysans",
     {
      "or": 8
     },
     {
      "a": 1
     },
     {
      "role": "neutre",
      "retour": {
       "texte": "Les enfants des paysans dorment au fond de la cave des nobles. Dame Ysolde vous a envoyé la facture des couvertures.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Laisser dame Ysolde choisir qui entre",
     {},
     {
      "a": 3
     },
     {
      "role": "pire",
      "retour": {
       "texte": "Dame Ysolde a choisi qui entrerait dans la cave des nobles. Ses chiens ont eu une place, et sa cuisinière non.",
       "jours": [
        15,
        30
       ]
      }
     }
    ]
   ],
   "note": "D419 (Thomas, 2026-12-31 17 h 30 : « Ok pour les événement ») : chaque choix fait monter une faction. Remplace « La veillée des pêcheurs »."
  },
  {
   "id": "orphelins_temple",
   "t": "Dix orphelins",
   "th": "foi",
   "ty": "F",
   "tx": "Le prêtre Odon veut enfermer dix orphelins au temple. Il dit que leurs prières protégeront la citadelle pendant la nuit noire.",
   "an": [
    5,
    5
   ],
   "gravure": "cle_preche",
   "o": [
    [
     "Lui donner les dix orphelins",
     {},
     {
      "c": 2,
      "p": -1
     },
     {
      "role": "dur",
      "retour": {
       "texte": "Les dix orphelins prient jour et nuit au temple. Les gens dorment mieux, et les enfants ne dorment plus.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Payer des familles pour les accueillir",
     {
      "or": 8
     },
     {
      "c": 1
     },
     {
      "role": "neutre",
      "retour": {
       "texte": "Des familles ont accueilli les dix orphelins. Le prêtre Odon garde dix petits lits vides au temple.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Les placer comme domestiques chez les nobles",
     {},
     {
      "a": 3
     },
     {
      "role": "pire",
      "retour": {
       "texte": "Les dix orphelins servent chez les nobles. Dame Ysolde se plaint qu'ils mangent trop.",
       "jours": [
        15,
        30
       ]
      }
     }
    ]
   ],
   "note": "D419 (Thomas, 2026-12-31 17 h 30 : « Ok pour les événement ») : chaque choix fait monter une faction. Remplace « Le vieux conteur »."
  }
 ],
 "attaques": [
  {
   "id": "feu_cote",
   "quand": "objectif",
   "objectif": "reprendre",
   "delai_jours": 3,
   "famille": "morts",
   "cranes": 2,
   "tuile": 46,
   "but": "incendier",
   "surprise": false,
   "note": "NOUVEAU but : la case de ressource du joueur la plus proche de la source. La bande la prend et y met le feu ; le joueur la voit sortir de la forêt 46, voisine du camp (la 2 est devenue la briqueterie de départ, 0.0.289).",
   "garantie": {
    "jusqu_a": "case_perdue",
    "note": "Audit 21 h 54 : l'objectif reprendre bloquait si aucune case ne brûlait. La bande vise une case de ressource non défendue et revient (nouvelle bande tous les 20 jours) tant qu'aucune case n'est perdue."
   },
   "bandes": 2,
   "cible": "frontiere",
   "mise_en_scene": {
    "cible": "une case du joueur à la frontière, avec un bâtiment, la plus proche de la brume ou d'une lande ; jamais la citadelle",
    "annonce": {
     "titre": "Des feux dans la brume",
     "texte": "Deux bandes à torches marchent sur la même région."
    },
    "camera": "centrer sur la case visée dès l'annonce ; case visée teintée de rouge et flèches rouges des deux bandes vers elle",
    "convergence": "EXCEPTION (Thomas, 2026-12-21 17 h 03) : les 2 bandes apparaissent directement sur la case visée, sans marcher. La case prend feu aussitôt.",
    "feu": "à l'arrivée, la case prend feu tout de suite (animation de flammes et fumée sur la case, picto feu sur la barre d'objectif), même si une escouade la défend : le combat se joue dans le feu",
    "objectif": "l'objectif « reprendre » montre la case en feu (flèche + chevron) ; il se valide quand le joueur chasse les bandes et que l'incendie est éteint"
   },
   "note_mise_en_scene": "Thomas, 2026-12-21 10 h 40 : « il faudrait la mettre en scène : choisir une case à la frontière, faire converger plusieurs ennemis dessus et lui foutre le feu… on ne sait pas quelle case c'est, je pense que l'objectif va bloquer. »",
   "apparition": "sur_cible",
   "feu_limite": {
    "cases": 1,
    "jamais_citadelle": true,
    "note": "Thomas, 17 h 03 : « Le feu s'est étendu à la citadelle ?! » Le feu de cette attaque ne touche QUE la case visée : il ne se propage jamais, et la citadelle ne brûle jamais par cette attaque."
   }
  },
  {
   "id": "lune_sang_1",
   "quand": "lune_sang",
   "rang": 2,
   "famille": "morts",
   "cranes": 3,
   "tuile": 44,
   "but": "citadelle",
   "surprise": false,
   "origine_biome": "lande",
   "note_origine": "Thomas, 2026-12-20 10 h 41 : aux lunes de sang, les monstres apparaissent de préférence sur les landes maudites. La lande la plus proche de la citadelle ; s'il n'y en a pas, comportement actuel."
  },
  {
   "id": "garde_cote",
   "quand": "objectif",
   "objectif": "tenir",
   "delai_jours": 5,
   "famille": "morts",
   "cranes": 2,
   "tuile": 46,
   "but": "case_ressource",
   "surprise": false,
   "garantie": {
    "jusqu_a": "bande_detruite"
   },
   "note": "Thomas, 2026-12-22 10 h 21 : la fin se validait dès l'affichage, avant la Lune Noire. « Ajouter tenir jusqu'à la lune noire et à la lune noire abattre 5 squelettes. Mais il faut baisser la pression… Ça reste la campagne tutoriel. » Une seule bande faible pendant l'attente ; elle revient 20 jours plus tard si elle disparaît sans avoir été battue.",
   "prioritaire": true
  }
 ],
 "lunes_sang": [
  {
   "rang": 1,
   "id": "rouge_cote",
   "t": "La lune rouge sur le lac",
   "th": "morts",
   "ty": "L",
   "tx": "La lune se lève rouge sur le lac. Au matin, des pas nus vont de la rive à la lande, et les barques sont retournées.",
   "o": [
    [
     "Garder les feux allumés toute la nuit",
     {
      "bois": 6
     },
     {
      "p": -2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les feux ont brûlé toute la nuit au bord du lac. Depuis, les traces de pas s'arrêtent au bord de l'eau."
      }
     }
    ],
    [
     "Payer la milice pour garder la rive",
     {
      "or": 6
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
       "texte": "La milice a gardé le bord du lac. En retournant les barques, les hommes en ont trouvé une pleine de terre."
      }
     }
    ],
    [
     "Fermer les portes et prier",
     {},
     {
      "c": 1,
      "p": 2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez fermé les portes pendant la lune rouge. Un pêcheur est resté dehors, et il a frappé jusqu'à minuit."
      }
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_lune_420.png",
   "usure": 1,
   "note": "Audit 2026-12-20, feu vert de Thomas 22 h 40. Fiche de la 1re lune de sang (rang 1), ajoutée parce que la mission a maintenant 3 lunes.",
   "note_effets": "2026-12-22 10 h 40, demande du fil TROUPES (robot 0.0.362 : 3 victoires sur 6, défaites par la Peur et le Clergé pendant la fin). Thomas : « ça reste la campagne tutoriel ». Effets baissés : jamais plus de 3 flèches de Peur, 2 de faction."
  },
  {
   "rang": 2,
   "id": "goule",
   "t": "La goule du cimetière",
   "th": "morts",
   "ty": "L",
   "tx": "Une tombe ouverte, la terre rejetée vers l'extérieur. Le fossoyeur en a compté six autres où l'on gratte.",
   "o": [
    [
     "Clouer les six cercueils",
     {
      "bois": 4
     },
     {
      "c": 1,
      "p": -2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez fait clouer les six cercueils. Dans le sixième, une veuve a reconnu une voix, et vos hommes ont cloué quand même."
      },
      "role": "dur"
     }
    ],
    [
     "Payer des veilleurs de tombes",
     {
      "or": 10
     },
     {
      "m": 1,
      "p": -1
     },
     {
      "role": "neutre",
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vos veilleurs ont gardé les tombes chaque nuit. On ne gratte plus, et le fossoyeur a repris son travail."
      }
     }
    ],
    [
     "Murer le cimetière et son gardien",
     {},
     {
      "p": 2
     },
     {
      "morts": 1,
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le fossoyeur a frappé au mur pendant quatre jours."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_goule.png",
   "usure": 2,
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire.",
   "note_effets": "2026-12-22 10 h 40, demande du fil TROUPES (robot 0.0.362 : 3 victoires sur 6, défaites par la Peur et le Clergé pendant la fin). Thomas : « ça reste la campagne tutoriel ». Effets baissés : jamais plus de 3 flèches de Peur, 2 de faction."
  },
  {
   "rang": 3,
   "id": "nuit",
   "t": "La Lune Noire",
   "th": "lune",
   "ty": "L",
   "tx": "Les cloches sonnent minuit et la lune ne se lève pas. Elle ne reviendra pas avant trois mois, et le blé ne poussera plus d'ici là.",
   "o": [
    [
     "Allumer tous les feux",
     {
      "bois": 25,
      "nou": 20
     },
     {
      "p": -2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez allumé tous les feux sous la Lune Noire. Des voyageurs perdus les ont vus, et ont trouvé vos portes."
      }
     }
    ],
    [
     "Tout donner au temple",
     {
      "or": 30
     },
     {
      "c": 2,
      "p": -2
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez tout donné au temple. Le prêtre Odon y fait dormir les enfants, autour du seul feu qui reste."
      }
     }
    ],
    [
     "Attendre",
     {},
     {
      "p": 2,
      "a": 1,
      "m": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez attendu sans rien faire. Des familles brûlent leurs portes pour garder un peu de lumière."
      }
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_nuit.png",
   "usure": 3,
   "note_effets": "2026-12-22 10 h 40, demande du fil TROUPES (robot 0.0.362 : 3 victoires sur 6, défaites par la Peur et le Clergé pendant la fin). Thomas : « ça reste la campagne tutoriel ». Effets baissés : jamais plus de 3 flèches de Peur, 2 de faction.",
   "note": "Thomas, 2026-12-24 17 h 10 (D92) : « On avait dit qu'on ferait durer la lune noire plusieurs mois. Le temps d'abattre les bandes de squelettes. » puis « On va la faire durer tant que l'objectif n'a pas été réalisé. Production de blé devient impossible. »"
  }
 ],
 "lunes_sang_note": "Deux lunes de sang en an 2 : la goule du cimetière, puis la Lune Noire (événement « La nuit sans aube » renommé).",
 "widgets": {
  "peur30": [
   "jauge_peur",
   "c_bat"
  ],
  "pierre30": [
   "res_pie"
  ],
  "age4": [
   "arbre"
  ],
  "mine_fer": [
   "citadelle",
   "eclaireur",
   "c_fer"
  ],
  "mine": [
   "arbre",
   "c_bat",
   "res_fer"
  ],
  "reprendre": [
   "defense",
   "direction"
  ],
  "_fin": [
   "defense",
   "citadelle"
  ],
  "soldats2": [
   "arbre",
   "arbre_militaire"
  ],
  "tenir": [
   "arbre",
   "arbre_militaire"
  ],
  "reserve80": [
   "res_nou"
  ]
 },
 "eclaireur_seul": {
  "ressource": "fer",
  "regions": [
   30
  ],
  "refus": "Les galeries sont effondrées et noyées dans la brume : envoyez l'éclaireur depuis la citadelle.",
  "note": "Comme l'argile en mission 2."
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
   "el": "escouade",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "attaques",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "lune_sang",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "peur",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "influence",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "paliers_influence",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "evenements_influence",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "impot_exceptionnel",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "pierre",
   "depart": "allume",
   "allume": null
  },
  {
   "el": "calmer_peur",
   "depart": "cache",
   "allume": {
    "objectif": "peur30",
    "moment": "debut"
   },
   "cibles": [
    "peur"
   ],
   "sans_notification": true,
   "note": "Thomas, 2026-12-21 10 h 22 : « On retire la notification Ce qui calme la peur », remplacée par un encadré sur le parchemin d'ouverture (maquette peur_inventaire, en attente)."
  },
  {
   "el": "fer",
   "depart": "cache",
   "allume": {
    "objectif": "age4",
    "moment": "fin"
   },
   "cibles": [
    "res_fer"
   ],
   "astuces": [
    {
     "titre": "Nouveau : les armes",
     "texte": "Une Forge sur un gisement de fer fabrique des /i, très lentement. C'est la dernière ressource, et la plus rare."
    }
   ]
  },
  {
   "el": "incendie",
   "depart": "cache",
   "allume": {
    "objectif": "reprendre",
    "moment": "debut"
   },
   "cibles": [
    "defense"
   ],
   "astuces": [
    {
     "titre": "Nouveau : les régions en feu",
     "texte": "Une bande qui prend une région y met le feu, et la région ne produit plus. Envoyez une escouade la chasser : l'incendie s'éteint et la région vous revient."
    }
   ]
  },
  {
   "el": "lune_noire",
   "depart": "cache",
   "allume": {
    "objectif": "tenir",
    "moment": "debut"
   },
   "cibles": [
    "res_nou"
   ],
   "astuces": [
    {
     "titre": "Nouveau : la Lune Noire",
     "texte": "Quatre mois après la recherche Armement II, la Lune Noire se lèvera pour trois mois. Vos terres ne produiront plus rien et des bandes attaqueront de plusieurs côtés à la fois : remplissez vos réserves avant. Le calendrier la montre en violet."
    }
   ],
   "note": "Thomas, 2026-12-24 17 h 10 (D92) : « On avait dit qu'on ferait durer la lune noire plusieurs mois. Le temps d'abattre les bandes de squelettes. » puis « On va la faire durer tant que l'objectif n'a pas été réalisé. Production de blé devient impossible. »"
  },
  {
   "el": "chaos",
   "depart": "cache",
   "allume": {
    "objectif": "_fin",
    "moment": "debut"
   },
   "cibles": [
    "peur"
   ],
   "astuces": [],
   "fenetre": {
    "modele": "explication_critique",
    "sur": "Nouveau",
    "titre": "La Peur et le Chaos",
    "texte": "Si la Peur atteint 100, c'est le Chaos : la citadelle prend feu et la partie est perdue. Surveillez la jauge du crâne, en haut de l'écran. Pendant la Lune Noire, nourrissez, logez et rassurez vos gens.",
    "schema": "peur",
    "schema_note": "Le widget officiel de la Peur, agrandi, la jauge pleine en rouge et la flamme du Chaos au bout.",
    "bouton": "Compris",
    "illustration": "amb_lunesang",
    "note": "À valider sur image avant de la coder (même modèle que l'influence et la lune de sang)."
   }
  },
  {
   "el": "armes3",
   "depart": "cache",
   "allume": {
    "objectif": "mine",
    "moment": "fin"
   },
   "cibles": [
    "arbre_militaire"
   ],
   "astuces": [
    {
     "titre": "Les armes renforcent vos escouades",
     "texte": "Au début d'un combat, chaque escouade prend une arme dans la réserve et frappe plus fort jusqu'à la fin. Sans /i, elle garde sa force normale. La recherche Armement renforce vos escouades pour toujours."
    }
   ],
   "note": "Audit 2026-12-20, feu vert de Thomas 22 h 40."
  }
 ],
 "recherches_bloquees": [
  "age5"
 ],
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
 "personnages": [
  "Ysolde",
  "Gautier",
  "Odon",
  "Aymeric",
  "le forgeron"
 ],
 "standard": "STANDARD_ECRITURE.md (greffier, 2 phrases, vouvoiement, fil rouge Aymeric, fin en accroche vers le Chapitre II).",
 "illustrations_a_faire": [],
 "fin_gravure": "g_fin_m5",
 "etat": "Brouillon rév. 1, écrit avec la charte (CHARTE_SCENARIOS.md), grille passée, à faire tester par le jeu.",
 "illustrations_note": "fin_m5 livrée le 2026-12-19 (fil ILLUSTRATIONS).",
 "lune_sang_date": [
  {
   "rang": 1,
   "objectif": "peur30",
   "moment": "fin",
   "delai_mois": 1,
   "note": "Thomas, 2026-12-20 21 h 22 : « agrandir légèrement la carte », « il faut quand même qu'il y ait des lunes de sang… année 3, pas d'ennemis ». Première lune de sang tôt : bande par défaut, sortie d'une lande."
  },
  {
   "rang": 2,
   "objectif": "age4",
   "moment": "fin",
   "delai_mois": 1,
   "note": "La goule : épreuve du milieu, une fois l'Âge IV atteint."
  },
  {
   "rang": 3,
   "objectif": "tenir",
   "moment": "fin",
   "delai_mois": 4,
   "note": "Thomas, 2026-12-22 10 h 21 : la fin se validait dès l'affichage, avant la Lune Noire. « Ajouter tenir jusqu'à la lune noire et à la lune noire abattre 5 squelettes. Mais il faut baisser la pression… Ça reste la campagne tutoriel. » Quatre mois après le début de reprendre, pour la frise qui noircit (Thomas, 21/12 : « 4-5 mois »), mais jamais moins d'un mois après l'ouverture de tenir. 2026-12-24 (D92) : deux mois au moins après l'ouverture de tenir, pour laisser le temps de faire des réserves.",
   "noire": true,
   "dure": {
    "jusqu_a": "fin_objectif",
    "objectif": "_fin",
    "sans_production": [
     "tout"
    ],
    "note": "Thomas, 2026-12-24 17 h 10 (D92) : « On avait dit qu'on ferait durer la lune noire plusieurs mois. Le temps d'abattre les bandes de squelettes. » puis « On va la faire durer tant que l'objectif n'a pas été réalisé. Production de blé devient impossible. » De la nuit où elle se lève jusqu'à la victoire : ciel et frise noirs, Champs à 0. L'élevage et la pêche continuent."
   },
   "proche": true
  }
 ],
 "lune_sang_date_note": "Comme en M3 : aucune lune de sang du calendrier dans cette mission ; seules ces deux dates comptent (1re pleine lune après l'objectif + délai). Raison : départ j528, la lune de sang 514 est passée et il n'en reste qu'une en an 2 (j691, 5,4 mois), trop tôt pour 6 objectifs (fil DÉMO, 0.0.213).",
 "objectif_final_action": "combat",
 "impatience": {
  "actif": true,
  "delai_jours": {
   "1": 30,
   "2": 45,
   "3": 60
  },
  "peur": 1,
  "tous_les_jours": 10,
  "apres_double_tous_les_jours": 5,
  "pause_evenement": true,
  "note": "Thomas, 2026-12-19 19 h 47 : « Douce, dès la mission 3 ». Délai selon la difficulté de l'objectif en cours ; ensuite +1 Peur tous les 10 jours, tous les 5 jours après le double du délai. Pas d'impatience sur l'objectif final."
 },
 "technologies_acquises_note": "Brasero acquis dès le départ (déjà cherché en mission 3), demandé au fil DÉMO le 2026-12-20.",
 "cases_depart": [
  {
   "region": 14,
   "ressource": "bois",
   "batiment": "scierie"
  },
  {
   "region": 44,
   "ressource": "elevage",
   "batiment": "elevage"
  },
  {
   "region": 2,
   "ressource": "argile",
   "batiment": "briqueterie",
   "note": "Région 2 à repeindre en argilière dans Avalune V (demandé au fil CARTE)."
  }
 ],
 "cases_depart_note": "Thomas, 2026-12-20 19 h 57 : base de niveau III plus large (forêt, viande, argilière), moins de ressources au départ, plus de stockage de nourriture, et des gens qui ont peur rejoignent la citadelle pour pousser à loger.",
 "recherches_depart": [
  "lumiere1",
  "argiliere1",
  "bucheron1",
  "elevage1"
 ],
 "recherches_depart_note": "Thomas, 2026-12-20 21 h 17 : la briqueterie de départ n'avait pas sa recherche. Toute case de départ a la recherche de sa ligne (scierie=bucheron1, élevage=elevage1, briqueterie=argiliere1).",
 "regions_note_m5": "Thomas, 2026-12-20 21 h 22 : « agrandir légèrement la carte », « il faut quand même qu'il y ait des lunes de sang… année 3, pas d'ennemis ». Ouvertes : 25, 35 (bois), 20, 43 (lac), 19 (lande, d'où sortent les bandes).",
 "note_regions_fermees": "Thomas, 2026-12-21 15 h 01 : « étends d'au moins une bonne case sur toute la frontière, les cases de la partie 5, pour avoir un plus grand playground ». L'anneau voisin de la zone ouverte couvrait toutes les régions restantes : toute l'île est ouverte en M5.",
 "lunes_calendrier": {
  "continuer": true,
  "ecart_min_mois": 2,
  "note": "Thomas, 2026-12-21 15 h 05 : « Année 4, j'ai plus du tout de lune de sang. » Les lunes écrites ici s'AJOUTENT à celles du calendrier : elles ne les remplacent plus. Les lunes du calendrier continuent (SANG_PAR_AN), sauf à moins de 2 mois d'une lune écrite."
 },
 "metteur": {
  "note": "Thomas, 2026-12-21 21 h 25 (carte : « Lancer le moteur, avec un premier essai sur la mission 5 ? » → « Oui, avec les réglages proposés »). Plus de dates ni de délais : le metteur en scène (src/sim/metteur.ts) bâtit le calendrier avec la graine.",
  "evenements": [
   {
    "id": "page",
    "reserve": "ouverture",
    "objectif": "peur30"
   },
   {
    "id": "refugies_cote",
    "reserve": "histoire",
    "objectif": "peur30"
   },
   {
    "id": "procession",
    "reserve": "ouverture",
    "objectif": "pierre30"
   },
   {
    "id": "guet",
    "reserve": "histoire",
    "objectif": "pierre30"
   },
   {
    "id": "greniers",
    "reserve": "ouverture",
    "objectif": "age4"
   },
   {
    "id": "refugies_lac",
    "reserve": "histoire",
    "objectif": "age4"
   },
   {
    "id": "forgeron",
    "reserve": "ouverture",
    "objectif": "mine"
   },
   {
    "id": "cave",
    "reserve": "histoire",
    "objectif": "peur30"
   },
   {
    "id": "orphelins_temple",
    "reserve": "aide",
    "seuil": {
     "peur_au_dessus": 50,
     "mois_min": 3
    }
   },
   {
    "id": "sel",
    "reserve": "fond"
   },
   {
    "id": "loyer",
    "reserve": "fond"
   },
   {
    "id": "dons",
    "reserve": "fond"
   }
  ],
  "note_aide": "« conteur » n'est plus réservé au 1er objectif : il peut venir pendant toute la mission si la Peur dépasse 50. 2026-12-22 10 h 40, demande du fil TROUPES (robot 0.0.362 : 3 victoires sur 6, défaites par la Peur et le Clergé pendant la fin). Thomas : « ça reste la campagne tutoriel ».",
  "reglages": {
   "ecartMin": 35,
   "ecart": [
    50,
    65
   ],
   "fondApres": 120,
   "fondMax": 1,
   "corpsRepos": 120
  },
  "note_reglages": "Thomas, 2026-12-22 10 h 52 : « la cadence d'événements est quand même assez élevée sur le scénario 5 ». Robot, 12 parties : 11 victoires avant et après ; fenêtres des 6 premiers mois de 7,5 à 5. Validé par Thomas à 11 h 13 (carte « Oui, les deux »). Champ à coder par le fil DÉMO."
 },
 "foyers": [
  19,
  42,
  16
 ],
 "foyers_note": "C540 (Thomas, 2026-12-21) : plusieurs points à défendre. Choix d'après l'essai foyers_candidats_0_0_346.txt (fil DÉMO). 16 ouvre une 3e porte (18) à l'ouest, en plus de 25 et 38.",
 "plafond_cranes": [
  [
   0,
   2
  ],
  [
   3,
   3
  ],
  [
   4,
   4
  ]
 ],
 "plafond_cranes_note": "2026-12-22, fil TROUPES : 2 crânes au plus avant l'objectif 3, puis 3. Au plus 1 bande à la fois avant l'objectif 3, 2 ensuite. 2026-12-24 (audit D42, accord de Thomas) : 4 crânes au plus à partir de l'objectif 4 (après l'âge IV et le fer, l'âge des Armes II) ; vagues finales inchangées.",
 "vagues_finales": {
  "butin": {
   "nourriture": 4
  },
  "peur_region_perdue": 2,
  "assauts": [
   {
    "jour": 0,
    "bandes": [
     {
      "cranes": 2
     },
     {
      "cranes": 2
     }
    ]
   },
   {
    "jour": 14,
    "bandes": [
     {
      "cranes": 3
     },
     {
      "cranes": 3
     },
     {
      "cranes": 2
     }
    ]
   },
   {
    "jour": 30,
    "bandes": [
     {
      "cranes": 4
     },
     {
      "cranes": 3
     },
     {
      "cranes": 3
     }
    ]
   },
   {
    "jour": 46,
    "bandes": [
     {
      "famille": "engeance",
      "cranes": 3,
      "but": "citadelle"
     },
     {
      "cranes": 3
     },
     {
      "cranes": 3
     }
    ],
    "alerte": {
     "titre": "Un monstre approche",
     "texte": "Un monstre de la brume marche sur la citadelle. Réunissez vos escouades pour l'arrêter."
    }
   },
   {
    "jour": 62,
    "bandes": [
     {
      "famille": "engeance",
      "cranes": 3,
      "but": "citadelle"
     },
     {
      "cranes": 4
     },
     {
      "cranes": 3
     },
     {
      "cranes": 3
     }
    ],
    "alerte": {
     "titre": "Le dernier assaut",
     "texte": "Un second monstre et des bandes de squelettes attaquent ensemble. Gardez d'abord la citadelle."
    }
   }
  ]
 },
 "cadence": {
  "corps_max": 2,
  "influence_des": 2
 },
 "contact_jours": 60,
 "carte_variation": "avalune_5"
} as unknown as Scenario;
