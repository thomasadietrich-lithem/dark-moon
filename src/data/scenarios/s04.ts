/** Mission 4 « Les trois voix » (fil événements). Généré par scripts/scenarios.py depuis claude/scenarios/s04.json ; ne pas modifier à la main. */
import type { Scenario } from "./s01";

export const S04: Scenario = {
 "id": "s04",
 "revision": 53,
 "campagne": "La Lune Noire",
 "mission": 4,
 "titre": "Les trois voix",
 "recit": "Le duc Enguerrand vous confie la tour de Malbuisson, sans maître depuis que messire Aymeric a disparu. Prenez-la, et surveillez dame Ysolde, le capitaine Gautier et le prêtre Odon : si l'un devient trop puissant, il vous chasse.",
 "fin_texte": "Les trois voix se taisent quand vous passez. Sous le plancher de la tour, vos maçons ont trouvé la dernière page de messire Aymeric : une date, et dessous, une lune noircie à l'encre.",
 "tuile": "Prenez la tour de messire Aymeric, et qu'aucun des trois camps ne devienne trop puissant.",
 "depart": {
  "or": 60,
  "bois": 30,
  "nourriture": 20,
  "argile": 0,
  "note": "Âge II, citadelle II. Prix des âges de Thomas (2026-12-20 10 h 32, démo 0.0.257) : II 15 or + 15 bois ; III 40 or + 10 briques ; IV 70 or + 10 pierre ; V 110 or + 5 fer. Cases par défaut 4/6/8/10. Les briques se produisent (Briqueterie sur l'argilière 0, voisine du départ), la taxe d'urgence apporte l'or.",
  "note_nourriture": "Thomas, 2026-12-20 9 h 26 : « commencer le scénario 4 avec moins de nourriture » (30 → 20).",
  "note_briques": "Thomas, 2026-12-20 9 h 28 : les briques partent de 0 et se produisent, dans tous les scénarios."
 },
 "base_depart": {
  "citadelle": 2,
  "maisons": 2,
  "note": "NOUVEAU champ : niveaux de départ des bâtiments de la citadelle (mission avancée)."
 },
 "influence_depart": {
  "a": 45,
  "m": 40,
  "c": 35,
  "note": "Relevé : les trois rivaux attendent à votre porte (fin de la mission 3). Avec +2 % aux Aristocrates par bâtiment, l'impôt et le conseil (+3 flèches ≈ +10 %), une faction au moins dépasse 40 % au début de l'objectif conseil. Essai forcé 0.0.198 (fil DÉMO) : « sous 50 % » se validait d'emblée (influence ~29 %)."
 },
 "age_depart": 2,
 "duree_visee_min": [
  11
 ],
 "defaites": [
  "faction",
  "citadelle",
  "famine_totale"
 ],
 "saisons": {
  "mode": "normal",
  "debut": "début mars",
  "debut_jour": 64,
  "note": "Comme la mission 3 : début mars, sans pleine lune au départ. Lune de sang vers le jour 337 (décembre), puis l'an 2 n'est plus en paix."
 },
 "themes": [
  "nob",
  "pol"
 ],
 "carte": [
  {
   "el": "base",
   "x": 1335,
   "y": 201,
   "region": 37
  }
 ],
 "lieu_final": null,
 "lieux": [
  {
   "id": "malbuisson",
   "nom": "la tour de Malbuisson",
   "region": 6,
   "picto": "tour",
   "note": "La tour existe déjà sur la carte (démo 0.0.98, région 6)."
  }
 ],
 "regions_visibles": [
  37,
  41,
  3,
  6
 ],
 "regions_fermees": [
  5,
  7,
  8,
  9,
  11,
  13,
  16,
  20,
  25,
  31,
  33,
  38,
  43
 ],
 "objectifs": [
  {
   "id": "tour",
   "texte": "Revendiquer la tour de Malbuisson",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "possede",
    "region": 6,
    "note": "NOUVELLE : la région 6 est à vous."
   },
   "note": "Thomas, 2026-12-19 16 h 00 : mission 4 écrite avec toutes les règles (structure, récit, jeu), départ au nord-est. Thomas, 17 h 53 : « on sait pas où elle est » → flèche + chevron sur la région 6, région 6 visible dès le départ.",
   "action_attendue": "revendication"
  },
  {
   "id": "impot",
   "texte": "Lever une taxe d'urgence",
   "categorie": "eco",
   "difficulte": 1,
   "mesure": {
    "type": "impots_leves",
    "but": 1,
    "note": "NOUVELLE : nombre d'impôts exceptionnels levés dans la mission."
   },
   "note": "Apprend l'impôt : de l'or tout de suite, mais les Aristocrates et la Peur montent.",
   "action_attendue": "impot",
   "attend_evenement": "registre"
  },
  {
   "id": "route",
   "texte": "Rouvrir la route de la tour",
   "categorie": "mil",
   "difficulte": 2,
   "mesure": {
    "type": "aucune_case_isolee",
    "note": "NOUVELLE : validée quand plus aucune case du joueur n'est Isolée ET que la bande coupe_route est détruite."
   },
   "action_attendue": "combat",
   "note": "Thomas, 2026-12-21 18 h 45 : « Prévoit un scénario où le lien avec la citadelle est rompu. La tuile devient Isolée, production s'arrête, frontière clignote, elle est en stase. » Placé en M4 : la tour de Malbuisson (6) n'est reliée à la citadelle (37) que par la 29."
  },
  {
   "id": "age3",
   "texte": "Atteindre l'Âge III",
   "categorie": "eco",
   "difficulte": 2,
   "mesure": {
    "type": "age",
    "but": 3,
    "note": "Âge III = 40 or + 10 briques. Il faut une Briqueterie sur l'argilière 0. cases_age garde 4 (au lieu de 6 par défaut) : chiffres bas exprès en M4."
   },
   "note": "Débloque la pierre.",
   "action_attendue": "construction"
  },
  {
   "id": "garder",
   "texte": "Garder 10 /f ou plus pendant deux mois",
   "categorie": "eco",
   "difficulte": 2,
   "mesure": {
    "type": "garder",
    "ressource": "nourriture",
    "but": 10,
    "jours": 60
   },
   "action_attendue": "construction"
  },
  {
   "id": "carriere",
   "texte": "Ouvrir une Carrière sur la montagne",
   "categorie": "eco",
   "difficulte": 1,
   "mesure": {
    "type": "construit",
    "id": "carriere",
    "but": 1,
    "note": "Nombre de Carrières sur la carte. Thomas, 2026-12-20 10 h 21 : flèche et chevron d'objectif sur la montagne 32 (pierre) pendant cet objectif. L'ancienne note (montagne 23) était fausse : la 23 est une forêt sur Avalune IV."
   },
   "action_attendue": "construction",
   "cible_region": 32
  },
  {
   "id": "garde_carriere",
   "texte": "Chasser la bande qui menace la Carrière",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "attaque_detruite",
    "attaque": "bande_carriere"
   },
   "action_attendue": "combat",
   "note": "Thomas, 2026-12-22 12 h 54, objectif ajouté, carte « Ajouter ces 9 objectifs aux missions 1 à 4 ? » : « Oui, tous ». Durées visées 6 / 9 / 12 / 15 / 18 min (joueur moyen)."
  },
  {
   "id": "conseil",
   "texte": "Ramener les trois factions sous 50 %",
   "categorie": "pol",
   "difficulte": 3,
   "mesure": {
    "type": "factions_sous",
    "seuil": 50,
    "note": "NOUVELLE : validé quand les trois influences sont sous 50 % en même temps.",
    "parties": [
     {
      "faction": "a",
      "seuil": 50,
      "audience": "dot",
      "texte": "Calmer dame Ysolde : Aristocrates sous 50 %",
      "coche_si": "choix d'une option de l'audience qui fait baisser la faction, et faction sous le seuil juste après"
     },
     {
      "faction": "m",
      "seuil": 50,
      "audience": "soldes",
      "texte": "Calmer le capitaine Gautier : Miliciens sous 50 %",
      "coche_si": "choix d'une option de l'audience qui fait baisser la faction, et faction sous le seuil juste après"
     },
     {
      "faction": "c",
      "seuil": 50,
      "audience": "autel",
      "texte": "Calmer le prêtre Odon : Clergé sous 50 %",
      "coche_si": "choix d'une option de l'audience qui fait baisser la faction, et faction sous le seuil juste après"
     }
    ],
    "note_parties": "Thomas, 10 h 13 : « 3 parties, une pour chaque action ». Une ligne se coche quand le joueur règle l'audience de la faction (option qui la fait baisser) ET que la faction est alors sous 50 %. Sinon l'audience revient (repetable, 20 jours). Une audience réglée avant l'ouverture de l'objectif compte. Une ligne cochée le reste. Aucune ligne ne peut se cocher sans choix du joueur (garde-fou)."
   },
   "note": "S'ouvre sur « Le conseil de la tour », où le joueur choisit quelle faction parle (et monte). Trois audiences payantes suivent pour la faire redescendre : le joueur n'attend jamais un tirage. Seuil 50 → 40 et influence de départ relevée. Essai forcé 0.0.198 (fil DÉMO) : « sous 50 % » se validait d'emblée (influence ~29 %).",
   "action_attendue": "choix"
  }
 ],
 "objectif_final": "Rénover la tour de messire Aymeric",
 "objectif_final_mesure": {
  "type": "renover_lieu",
  "lieu": "malbuisson",
  "region": 6,
  "prix": {
   "bois": 10,
   "pierre": 5
  },
  "note": "Thomas, 2026-12-20 10 h 16-10 h 17 : « fouiller les fondations » arrive comme un cheveu sur la soupe ; « peut-être rénover la tour avec de la pierre ou du bois ». Un bouton « Rénover » sur la tour (région 6, déjà possédée) : 10 bois + 5 pierre, payés d'un coup. La pierre vient de la Carrière (objectif carriere). Chiffres bas exprès. Thomas, 2026-12-20 15 h 51 : 10 bois et 5 pierre."
 },
 "evenements_cles": [
  {
   "id": "registre",
   "objectif": "tour",
   "moment": "fin",
   "note": "Thomas, 2026-12-20 9 h 25 : l'événement du registre doit arriver AVANT l'objectif de la taxe d'urgence. Il s'ouvre à la prise de la tour, avant la chambre ; l'objectif impot attend qu'il soit réglé.",
   "priorite": 1
  },
  {
   "id": "chambre",
   "objectif": "impot",
   "moment": "debut",
   "note": "Audit 2026-12-20, feu vert de Thomas 22 h 40. Trop de fenêtres d'affilée à la prise de la tour : la chambre arrive 10 jours après le début de la taxe.",
   "delai_jours": 10
  },
  {
   "id": "conseil",
   "objectif": "conseil",
   "moment": "debut",
   "note": "Thomas, 2026-12-21 10 h 46 : « les événements qui permettent de drastiquement baisser l'influence des factions ne devraient arriver qu'à partir du moment où on a l'objectif » ; cascade d'événements en M4 : 15 jours au moins entre deux fenêtres."
  },
  {
   "id": "dot",
   "objectif": "conseil",
   "moment": "debut",
   "delai_jours": 15,
   "note": "Thomas, 2026-12-21 10 h 46 : « les événements qui permettent de drastiquement baisser l'influence des factions ne devraient arriver qu'à partir du moment où on a l'objectif » ; cascade d'événements en M4 : 15 jours au moins entre deux fenêtres."
  },
  {
   "id": "soldes",
   "objectif": "conseil",
   "moment": "debut",
   "delai_jours": 30,
   "note": "Thomas, 2026-12-21 10 h 46 : « les événements qui permettent de drastiquement baisser l'influence des factions ne devraient arriver qu'à partir du moment où on a l'objectif » ; cascade d'événements en M4 : 15 jours au moins entre deux fenêtres."
  },
  {
   "id": "autel",
   "objectif": "conseil",
   "moment": "debut",
   "delai_jours": 45,
   "note": "Thomas, 2026-12-21 10 h 46 : « les événements qui permettent de drastiquement baisser l'influence des factions ne devraient arriver qu'à partir du moment où on a l'objectif » ; cascade d'événements en M4 : 15 jours au moins entre deux fenêtres."
  }
 ],
 "evenements": [
  {
   "id": "chambre",
   "t": "La chambre de messire Aymeric",
   "th": "nob",
   "ty": "K",
   "an": [
    4,
    4
   ],
   "tx": "La chambre du haut est fermée à clé depuis l'été. Dame Ysolde, le capitaine Gautier et le prêtre Odon en veulent chacun la clé.",
   "o": [
    [
     "Vendre la clé à dame Ysolde",
     {},
     {
      "a": 2
     },
     {
      "gain": {
       "or": 6
      },
      "retour": {
       "jours": [
        10,
        20
       ],
       "texte": "Dame Ysolde a ouvert la chambre de messire Aymeric. Elle en est sortie sans un mot, puis a fait murer la porte."
      }
     }
    ],
    [
     "Confier la tour à la garde du capitaine Gautier",
     {},
     {
      "m": 2,
      "p": -1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les gardes du capitaine Gautier dorment dans la tour. Ils entendent marcher dans la chambre vide."
      }
     }
    ],
    [
     "Garder la clé pour vous",
     {},
     {
      "a": 1,
      "m": 1,
      "c": 1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez gardé la clé de la chambre. Chaque matin, la serrure porte de nouvelles rayures."
      }
     }
    ]
   ]
  },
  {
   "id": "registre",
   "t": "Le registre des tailles",
   "th": "nob",
   "ty": "K",
   "an": [
    4,
    4
   ],
   "tx": "Dans le coffre de la tour, le registre de messire Aymeric : pas un impôt levé depuis deux ans. En marge, les noms de ceux qui en seraient morts.",
   "o": [
    [
     "Faire crier l'impôt sur la place",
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
       "texte": "Vous avez rétabli l'impôt. Pour le payer, trois familles ont vendu leurs lits.",
       "ecran": true
      }
     }
    ],
    [
     "Garder le registre secret",
     {},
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
       "texte": "Vous avez gardé le registre secret. Un clerc l'a recopié, et la liste des morts circule au marché.",
       "effets": {
        "p": 1
       }
      }
     }
    ]
   ],
   "note": "Annonce l'objectif ; l'impôt lui-même se lève depuis la citadelle.",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "conseil",
   "t": "Le conseil de la tour",
   "th": "pol",
   "ty": "K",
   "an": [
    4,
    4
   ],
   "tx": "Les trois se présentent ensemble au conseil, et aucun ne veut parler le premier. Celui à qui vous donnez la parole ne la rendra pas.",
   "o": [
    [
     "Donner la parole à dame Ysolde",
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
       "texte": "Dame Ysolde parle la première au conseil. Elle a fait changer les chaises, et la vôtre est la plus basse."
      }
     }
    ],
    [
     "Donner la parole au capitaine Gautier",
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
       "texte": "Le capitaine Gautier parle le premier au conseil. Deux soldats se tiennent maintenant derrière votre chaise."
      }
     }
    ],
    [
     "Donner la parole au prêtre Odon",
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
       "texte": "Le prêtre Odon parle le premier au conseil. Chaque séance commence par une longue prière, et vous attendez votre tour."
      }
     }
    ]
   ],
   "note": "Toutes gratuites : le joueur choisit quelle faction il devra calmer. +3 → +2 : troisième essai 0.0.201, le Clergé repassait à 49 et l'option bois de l'autel le laissait à 41."
  },
  {
   "id": "dot",
   "t": "La dot de dame Ysolde",
   "th": "nob",
   "ty": "K",
   "an": [
    4,
    4
   ],
   "tx": "Dame Ysolde marie sa nièce et attend un présent de la tour. Les deux autres comptent ce que vous donnerez.",
   "o": [
    [
     "Offrir 10 /g",
     {
      "or": 10
     },
     {
      "a": -6
     }
    ],
    [
     "Offrir 5 /b pour la maison",
     {
      "bri": 5
     },
     {
      "a": -5
     }
    ],
    [
     "Ne rien offrir",
     {},
     {
      "a": 1
     }
    ]
   ],
   "note": " Baisses renforcées (−4/−3 au lieu de −2/−1, ×3,5 ≈ −14/−10 %) : second essai 0.0.200, influence 49/44/39 au début du conseil, les anciennes baisses ne ramenaient pas les Aristocrates sous 40.",
   "repetable": {
    "tant_que_objectif": "conseil",
    "tous_les_jours": 20,
    "tour_de_role": [
     "dot",
     "soldes",
     "autel"
    ],
    "note": "Thomas, 2026-12-19 21 h 45 (carte) : les audiences reviennent tant que l'objectif conseil n'est pas atteint, une tous les 20 jours à tour de rôle, plus de blocage possible.",
    "sauter_si_partie_cochee": true
   }
  },
  {
   "id": "soldes",
   "t": "Les soldes de la garnison",
   "th": "mil",
   "ty": "K",
   "an": [
    4,
    4
   ],
   "tx": "Le capitaine Gautier n'a pas payé ses hommes depuis la lune de sang. Ils jouent aux dés dans la cour au lieu de monter la garde.",
   "o": [
    [
     "Payer les soldes",
     {
      "or": 8
     },
     {
      "m": -6
     }
    ],
    [
     "Nourrir la garnison",
     {
      "nou": 8
     },
     {
      "m": -5
     }
    ],
    [
     "Rappeler le capitaine Gautier à l'ordre",
     {},
     {
      "m": 1,
      "p": 1
     }
    ]
   ],
   "note": " Baisses renforcées (−4/−3 au lieu de −2/−1, ×3,5 ≈ −14/−10 %) : second essai 0.0.200, influence 49/44/39 au début du conseil, les anciennes baisses ne ramenaient pas les Aristocrates sous 40.",
   "repetable": {
    "tant_que_objectif": "conseil",
    "tous_les_jours": 20,
    "tour_de_role": [
     "dot",
     "soldes",
     "autel"
    ],
    "note": "Thomas, 2026-12-19 21 h 45 (carte) : les audiences reviennent tant que l'objectif conseil n'est pas atteint, une tous les 20 jours à tour de rôle, plus de blocage possible.",
    "sauter_si_partie_cochee": true
   }
  },
  {
   "id": "autel",
   "t": "L'autel du temple",
   "th": "cle",
   "ty": "K",
   "an": [
    4,
    4
   ],
   "tx": "Le prêtre Odon demande de la pierre pour refaire l'autel du temple. Il le demande devant tout le monde, à l'office.",
   "o": [
    [
     "Donner 4 /s",
     {
      "pie": 4
     },
     {
      "c": -6
     }
    ],
    [
     "Donner du /w pour l'estrade",
     {
      "bois": 6
     },
     {
      "c": -5
     }
    ],
    [
     "Refuser devant l'office",
     {},
     {
      "c": 1
     }
    ]
   ],
   "note": " Baisses renforcées (−4/−3 au lieu de −2/−1, ×3,5 ≈ −14/−10 %) : second essai 0.0.200, influence 49/44/39 au début du conseil, les anciennes baisses ne ramenaient pas les Aristocrates sous 40.",
   "repetable": {
    "tant_que_objectif": "conseil",
    "tous_les_jours": 20,
    "tour_de_role": [
     "dot",
     "soldes",
     "autel"
    ],
    "note": "Thomas, 2026-12-19 21 h 45 (carte) : les audiences reviennent tant que l'objectif conseil n'est pas atteint, une tous les 20 jours à tour de rôle, plus de blocage possible.",
    "sauter_si_partie_cochee": true
   }
  },
  {
   "id": "banc",
   "t": "Le premier banc",
   "th": "foi",
   "ty": "F",
   "tx": "Dame Ysolde veut le premier banc du temple. Le prêtre Odon le garde pour les veuves des soldats, et tous les deux attendent votre décision.",
   "an": [
    4,
    4
   ],
   "gravure": "cle_temple",
   "o": [
    [
     "Vendre le banc à dame Ysolde",
     {},
     {
      "a": 2,
      "p": 1
     },
     {
      "gain": {
       "or": 10
      },
      "role": "dur",
      "retour": {
       "texte": "Dame Ysolde est assise au premier banc du temple. Les veuves des soldats restent debout pendant tout l'office.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Faire bâtir un second banc",
     {
      "bois": 5
     },
     {
      "a": 1
     },
     {
      "role": "neutre",
      "retour": {
       "texte": "Le second banc du temple est prêt. Dame Ysolde a fait poser un coussin sur le sien.",
       "jours": [
        15,
        30
       ]
      }
     }
    ],
    [
     "Laisser le prêtre Odon décider seul",
     {},
     {
      "c": 3
     },
     {
      "role": "pire",
      "retour": {
       "texte": "Vous avez laissé le prêtre Odon choisir pour le banc. Il choisit maintenant qui a le droit d'entrer au temple.",
       "jours": [
        15,
        30
       ]
      }
     }
    ]
   ],
   "note": "D419 (Thomas, 2026-12-31 17 h 30 : « Ok pour les événement ») : chaque choix fait monter une faction. Remplace « Les corbeaux de la tour »."
  },
  {
   "id": "foire",
   "t": "Le jour de foire",
   "th": "eco",
   "ty": "F",
   "an": [
    4,
    4
   ],
   "tx": "Des marchands veulent tenir foire au pied de la tour. Dans la dernière charrette, on vend des orphelins, par deux.",
   "o": [
    [
     "Ouvrir à toutes les charrettes",
     {},
     {
      "p": 1,
      "a": 1
     },
     {
      "gain": {
       "or": 10
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Une acheteuse a rapporté le sien. Il réclamait l'autre.",
       "ecran": true
      },
      "role": "dur"
     }
    ],
    [
     "Racheter les orphelins",
     {
      "or": 5
     },
     {},
     {
      "gain": {
       "population": 2
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les deux petits dorment dans le même lit. Ils ne disent pas leur nom."
      },
      "role": "neutre"
     }
    ],
    [
     "Chasser toute la foire",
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
       "texte": "La dernière charrette est repassée, vide."
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "ari_tresor",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  },
  {
   "id": "forge_froide",
   "t": "La forge froide",
   "th": "peu",
   "ty": "F",
   "an": [
    4,
    4
   ],
   "tx": "Le forgeron ne forge plus les lames de la garnison : son fils, un soldat déserteur, vient d'être repris. Le capitaine Gautier veut le pendre.",
   "o": [
    [
     "Pendre le fils devant la garnison",
     {},
     {
      "p": 1
     },
     {
      "morts": 1,
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le forgeron a livré les lames à l'heure. Il a gravé le même prénom sur chacune."
      },
      "role": "dur"
     }
    ],
    [
     "Payer un remplaçant à la porte",
     {
      "or": 6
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
       "texte": "Le fils tient le soufflet. Il ne regarde plus vers la porte."
      },
      "role": "neutre"
     }
    ],
    [
     "Le gracier sans condition",
     {},
     {
      "m": 3
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Trois autres ont quitté leur poste. La porte est restée ouverte jusqu'à l'aube.",
       "ecran": true
      },
      "role": "pire"
     }
    ]
   ],
   "gravure": "peu_forgeron",
   "note_ton": "Ton noir validé par Thomas, 2026-12-22 10 h 28 (carte « Oui, tout envoyer »). Rôles : cruelle, sortie neutre, laisser faire."
  }
 ],
 "attaques": [
  {
   "id": "lune_sang_m4",
   "quand": "lune_sang",
   "rang": 1,
   "famille": "morts",
   "cranes": 3,
   "tuile": 19,
   "but": "citadelle",
   "surprise": false,
   "note": "Les landes 19, au sud-ouest de la tour. Même règle qu'en mission 3 : la nuit de la lune de sang, même pendant la paix de l'an 1.",
   "origine_biome": "lande",
   "note_origine": "Thomas, 2026-12-20 10 h 41 : aux lunes de sang, les monstres apparaissent de préférence sur les landes maudites. La lande la plus proche de la citadelle ; s'il n'y en a pas, comportement actuel."
  },
  {
   "id": "coupe_route",
   "quand": "objectif",
   "objectif": "route",
   "delai_jours": 3,
   "famille": "morts",
   "cranes": 2,
   "but": "annexer",
   "cible": "passage",
   "cible_note": "Une case du joueur dont la perte isole au moins une autre case (point de passage) ; de préférence la 29, entre la citadelle 37 et la tour 6. Jamais la citadelle.",
   "apparition": "hors_territoire_voisin",
   "annonce": {
    "titre": "La route est coupée",
    "texte": "Une bande barre la route de la tour : la tour ne produit plus."
   },
   "garantie": {
    "jusqu_a": "case_isolee",
    "note": "Si aucune case n'est isolée (joueur déjà trop étendu), la bande vise la case de passage suivante ; sans point de passage, l'objectif se valide dès que la bande est détruite."
   },
   "note": "Thomas, 2026-12-21 18 h 45 : « Prévoit un scénario où le lien avec la citadelle est rompu. La tuile devient Isolée, production s'arrête, frontière clignote, elle est en stase. » Placé en M4 : la tour de Malbuisson (6) n'est reliée à la citadelle (37) que par la 29."
  },
  {
   "id": "bande_carriere",
   "quand": "objectif",
   "objectif": "garde_carriere",
   "delai_jours": 5,
   "famille": "morts",
   "cranes": 3,
   "tuile": 42,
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
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Les feux ont brûlé toute la nuit au bord de l'étang. Au matin, des traces de pas s'arrêtaient juste avant la lumière."
      }
     }
    ],
    [
     "Payer la milice pour garder la rive",
     {
      "or": 10
     },
     {
      "m": 2,
      "p": -1
     },
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "La milice a gardé l'étang toute la nuit. Un soldat dit avoir reconnu son frère mort parmi les ombres."
      }
     }
    ],
    [
     "Rester derrière les murs",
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
       "texte": "Vous avez gardé les portes fermées. Les ombres de l'étang ont gratté au mur jusqu'à l'aube."
      }
     }
    ]
   ],
   "gravure": "claude/maquettes_menus/parchemins_s01/g_lac.png",
   "usure": 1
  }
 ],
 "lunes_sang_note": "La deuxième lune de sang de la campagne : « Des ombres sur l'étang » (réserve, rang 2). L'étang 43 est à l'ouest de la tour.",
 "widgets": {
  "tour": [
   "direction",
   "c_vois"
  ],
  "impot": [
   "citadelle",
   "roue_prospection",
   "roue_impot",
   "res_or"
  ],
  "age3": [
   "arbre"
  ],
  "carriere": [
   "direction",
   "c_bat",
   "res_pie"
  ],
  "conseil": [
   "influence"
  ],
  "_fin": [
   "direction",
   "c_vois",
   "res_bois",
   "res_pie"
  ],
  "route": [
   "direction",
   "defense"
  ],
  "garde_carriere": [
   "direction",
   "defense"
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
   "depart": "cache",
   "allume": {
    "evenement": "chambre",
    "moment": "regle"
   },
   "cibles": [
    "influence"
   ],
   "astuces": [],
   "fenetre": {
    "modele": "explication_critique",
    "sur": "Nouveau",
    "titre": "Les paliers de l'influence",
    "texte": "À 50 %, une faction réclame ; à 70 %, elle menace ; à 90 %, c'est le chaos et ses affaires tombent sur vous. Au-delà de 100 %, elle prend le pouvoir.",
    "schema": "influence_paliers",
    "schema_note": "Les 3 fioles de la fenêtre de la mission 2, avec trois traits gravés à 50, 70 et 90 % (le 90 en rouge, « Chaos »).",
    "bouton": "Compris",
    "illustration": "g_influence"
   },
   "note": "NOUVEAU élément de dévoilement. S'ouvre après le choix de la chambre, qui vient de faire monter une faction."
  },
  {
   "el": "evenements_influence",
   "depart": "cache",
   "allume": {
    "evenement": "chambre",
    "moment": "regle"
   },
   "note": "Avec les paliers : les affaires d'influence tirées chaque mois (evenements_influence.json)."
  },
  {
   "el": "impot_exceptionnel",
   "depart": "grise",
   "allume": {
    "objectif": "impot",
    "moment": "debut"
   },
   "cibles": [
    "citadelle"
   ],
   "astuces": [
    {
     "titre": "Nouveau : la taxe d'urgence",
     "texte": "Touchez la citadelle, puis la Prospection, pour lever une taxe d'urgence : de l'or tout de suite, une fois par mois au plus. Les nobles et la Peur montent à chaque fois."
    }
   ]
  },
  {
   "el": "pierre",
   "depart": "cache",
   "allume": {
    "objectif": "carriere",
    "moment": "debut"
   },
   "cibles": [
    "res_pie"
   ],
   "astuces": [
    {
     "titre": "Nouveau : la pierre",
     "texte": "Une Carrière sur la montagne donne de la /s, lentement. Il en faut pour l'Âge IV et les enceintes."
    }
   ]
  },
  {
   "el": "fer",
   "depart": "cache",
   "allume": null
  }
 ],
 "recherches_bloquees": {
  "ids": [
   "age4"
  ],
  "note": "Âge IV en mission 5."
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
 "personnages": [
  "Ysolde",
  "Gautier",
  "Odon",
  "Aymeric"
 ],
 "standard": "STANDARD_ECRITURE.md (greffier, 2 phrases, vouvoiement, fil rouge Aymeric, fin en accroche vers « La Lune Noire »).",
 "illustrations_a_faire": [
  "chambre",
  "registre",
  "conseil",
  "dot",
  "soldes",
  "autel",
  "fin_m4"
 ],
 "fin_gravure": "g_fin_m4",
 "etat": "Brouillon rév. 1, analysé (analyse_campagne.md), à faire tester par le jeu.",
 "defaites_note": "« faction_100 » n'était pas reconnu par le jeu (main.ts : DEF.faction = \"faction\") : la défaite par faction ne se déclenchait jamais (essai 0.0.200 : Clergé à 100 au j690 sans fin de partie).",
 "objectif_final_action": "construction",
 "widgets_note_impot": "Thomas, 2026-12-19 19 h 34 : la Prospection et « Lever l'impôt » doivent clignoter. Ordre : citadelle → loupe Prospection de la roue → bouton de l'impôt → réserve d'or.",
 "regions_note": "Visibles et fermées réglées par Thomas dans l'atelier (19 h 39-19 h 40). La 29 n'est plus visible au départ ; Thomas la veut en forêt (fil CARTE). Chemin vers la tour 6 et les fondations 17 (29, 19) ouvert ; pierre 23 et argile 0 ouvertes.",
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
 "cases_age": {
  "3": 4,
  "note": "0.0.231 : 8 cases exigées pour l'Âge III, impossible en M4 (départ avec la seule citadelle, 15 régions fermées). 4 = citadelle 37, la 29, la tour 6 et une case de plus. Chiffre bas exprès (premiers chiffres toujours trop hauts)."
 },
 "recherches_depart": [
  "lumiere1"
 ],
 "evenements_fond": {
  "ids": [
   "banc",
   "foire",
   "forge_froide"
  ],
  "si_aucune_fenetre_depuis_jours": 60,
  "une_fois_chacun": true,
  "pas_pendant": [
   "lune_de_sang"
  ],
  "note": "Thomas, 2026-12-21 18 h 32 : « OUI » aux événements de fond en missions 3 et 4 (même règle qu'en M5 : 3 événements, tirés après 60 jours sans fenêtre)."
 },
 "foyers": [
  19,
  35
 ],
 "foyers_note": "C540 (Thomas, 2026-12-21) : plusieurs points à défendre. Choix d'après l'essai foyers_candidats_0_0_346.txt (fil DÉMO). 19 → 6, 10, 24, 36 ; 35 → 10 et 36. Pas de 3e secteur possible.",
 "plafond_cranes": [
  [
   0,
   2
  ],
  [
   3,
   3
  ]
 ],
 "bandes_max": [
  [
   0,
   2
  ],
  [
   3,
   3
  ]
 ],
 "cadence": {
  "corps_max": 1,
  "influence_des": 2
 },
 "carte_variation": "avalune_4"
} as unknown as Scenario;
