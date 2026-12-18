/**
 * Scénario 1 de la campagne « La Lune Noire » (fil gestionnaire de partie, 2026-12-16 ; Thomas : « implémente le s01 »).
 * Copie de /mnt/project-files/claude/scenarios/s01.json (source : src/data/scenarios/s01.json). Durées non calibrées.
 * Effets : a / m / c = influence des Aristocrates, Miliciens, Clergé ; p = Peur ; une flèche = 3,5 points × l'année.
 * Coûts : or, nou (nourriture), bois. Carte en coordonnées 1600 × 900 (×0,8 pour la carte du jeu).
 */
export type Effets = Partial<Record<"a" | "m" | "c" | "p", number>>;
export type Option = [string, Record<string, number>, Effets, { suite?: [string, number] }?];
export interface Evenement { id: string; t: string; th: string; ty: string; an?: number[]; tx: string; o: Option[]; rang?: number; /** Gravure à l'encre (claude/maquettes_menus/parchemins_s01/g_<id>.png, fil événements, révision 9). */ gravure?: string; /** Usure du parchemin, 0 à 3 (taches, bords brûlés, sang). */ usure?: number }
export interface ElementCarte { el: string; x: number; y: number; l?: string; d?: string }
export type EtatDevoilement = "cache" | "grise" | "allume";
export interface RegleDevoilement {
  el: string; depart: EtatDevoilement;
  allume?: { objectif?: string; evenement?: string; moment?: string; ou_saison?: string } | null;
  cibles?: string[]; astuces?: { titre: string; texte: string }[]; note?: string;
}
export interface Scenario {
  id: string; revision?: number; themes?: string[]; campagne: string; mission: number; titre: string; recit: string;
  /** Ressources de départ de la mission, fixes (Thomas, 2026-12-18 : en campagne, « un montant fixe », choisi mission par mission). */
  depart?: Record<string, number | string>;
  /** Défaites de la mission (prise en main) : [] = aucune ; « famine_totale »… La partie libre les garde toutes. */
  defaites?: string[];
  /** Saisons : « ete_fige » (mission 1 : ni hiver ni pleine lune) ou « normal » ; debut_jour = jour de départ. */
  saisons?: { mode: string; debut_jour?: number; [k: string]: unknown };
  /** Dévoilement (claude/PRISE_EN_MAIN.md) : état de départ de chaque élément et ce qui l'allume. */
  devoilement?: RegleDevoilement[];
  objectifs: { id: string; texte: string; categorie?: string; difficulte?: number }[]; objectif_final: string;
  /** Widgets animés par objectif (Thomas, 2026-12-17) ; « _fin » = objectif final. */
  widgets?: Record<string, string[]>;
  /** Événements clés : au mois N, ou au début / à la fin d'un objectif (« _fin » = objectif final), avec un délai. */
  evenements_cles: { id: string; mois?: number; objectif?: string; moment?: string; delai_jours?: number }[]; evenements: Evenement[]; carte: ElementCarte[];
  /** Événement obligatoire de chaque lune de sang, dans l'ordre des lunes, de pire en pire (Thomas, 2026-12-17). */
  lunes_sang?: Evenement[];
  /** Lieu de l'objectif final, sans picto sur la carte (Thomas, 2026-12-17). */
  lieu_final?: { nom: string; x: number; y: number; note?: string };
  /** Attaques écrites dans l'atelier (révision 10) : une bande qui arrive à un moment donné du scénario. */
  attaques?: { id: string; quand: string; objectif?: string; delai_jours?: number; famille: string; cranes: number; tuile: number; but?: string; surprise?: boolean; note?: string }[];
  [cle: string]: unknown;
}

export const S01: Scenario = {
 "id": "s01",
 "revision": 18,
 "campagne": "La Lune Noire",
 "mission": 1,
 "depart": {
  "or": 40,
  "bois": 30
 },
 "titre": "Les premières terres",
 "recit": "Le duc Enguerrand vous a confié une citadelle, vingt bouches à nourrir et une lettre pour votre prédécesseur, messire Aymeric. Aymeric n'est plus là pour la lire.",
 "duree_visee_min": [
  8,
  10
 ],
 "defaites": [],
 "saisons": {
  "mode": "ete_fige",
  "note": "Pas d'hiver ni de pleine lune en mission 1 (prise en main)."
 },
 "themes": [
  "nob",
  "lune"
 ],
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
   "id": "maisons1",
   "texte": "Bâtir les Maisons dans la citadelle",
   "categorie": "eco",
   "difficulte": 1
  },
  {
   "id": "premier_evenement",
   "texte": "Régler votre première affaire à la citadelle",
   "categorie": "pol",
   "difficulte": 1
  },
  {
   "id": "reg6",
   "texte": "Reprendre 6 régions",
   "categorie": "ter",
   "difficulte": 1
  }
 ],
 "objectif_final": "Découvrir la tour de Malbuisson et apprendre ce qu'est devenu Aymeric",
 "evenements_cles": [
  {
   "id": "arrivee",
   "objectif": "premier_evenement",
   "moment": "debut"
  },
  {
   "id": "journal",
   "objectif": "reg6",
   "moment": "debut",
   "delai_jours": 15
  },
  {
   "id": "passeur",
   "objectif": "_fin",
   "moment": "debut",
   "delai_jours": 5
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
   "tx": "La lettre du duc est adressée à messire Aymeric. Son assiette est encore sur la table, le pain n'est pas entamé.",
   "o": [
    [
     "La lire aux nobles, au banquet",
     {
      "nou": 2
     },
     {
      "a": -1
     }
    ],
    [
     "Faire veiller Aymeric au temple",
     {
      "or": 2
     },
     {
      "c": -1
     }
    ],
    [
     "La brûler sans l'ouvrir",
     {},
     {
      "a": 1
     }
    ]
   ],
   "usure": 0,
   "gravure": "claude/maquettes_menus/parchemins_s01/g_arrivee.png"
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
   "tx": "Dans le coffre d'Aymeric, un carnet de sa main. Les dernières pages ne contiennent que des dates, et un nom : Malbuisson.",
   "o": [
    [
     "Le faire recopier pour le duc",
     {
      "or": 4
     },
     {
      "a": -1
     }
    ],
    [
     "Payer une lampe au temple pour Aymeric",
     {
      "or": 3
     },
     {
      "c": -1
     }
    ],
    [
     "Le brûler",
     {},
     {
      "c": 1
     }
    ]
   ],
   "usure": 0,
   "gravure": "claude/maquettes_menus/parchemins_s01/g_journal.png"
  },
  {
   "id": "passeur",
   "t": "Le passeur du gué",
   "th": "lune",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Le passeur Thibaut a mené Aymeric sur l'autre rive, de nuit, sans lanterne. Le cheval d'Aymeric attend toujours à l'écurie du gué.",
   "o": [
    [
     "Faire escorter Thibaut par Gautier",
     {
      "or": 4
     },
     {
      "m": -1
     }
    ],
    [
     "Payer une offrande avant le passage",
     {
      "or": 3
     },
     {
      "c": -1
     }
    ],
    [
     "Faire enfermer Thibaut",
     {},
     {
      "m": 1
     }
    ]
   ],
   "usure": 0
  }
 ],
 "devoilement": [
  {
   "el": "explorer",
   "depart": "allume",
   "allume": {
    "objectif": "explore3",
    "moment": "debut"
   },
   "cibles": [
    "c_inc"
   ],
   "astuces": [
    {
     "titre": "Nouveau : explorer",
     "texte": "Touchez une case voisine de la citadelle : vos éclaireurs l'explorent en quelques jours."
    }
   ]
  },
  {
   "el": "revendiquer",
   "depart": "allume",
   "allume": {
    "objectif": "champs1",
    "moment": "debut"
   },
   "cibles": [
    "c_vois"
   ],
   "astuces": [
    {
     "titre": "Nouveau : revendiquer",
     "texte": "Une case explorée qui touche vos terres se prend contre de l'or. Vous y bâtissez ensuite le bâtiment de sa ressource."
    }
   ]
  },
  {
   "el": "reserves",
   "depart": "allume",
   "allume": {
    "objectif": "scierie",
    "moment": "debut"
   },
   "cibles": [
    "res_nou",
    "res_bois"
   ],
   "astuces": [
    {
     "titre": "Nouveau : réserves et consommation",
     "texte": "Chaque mois, vos gens mangent et le bois brûle. Une réserve pleine ne garde rien de plus."
    }
   ]
  },
  {
   "el": "or_habitants",
   "depart": "allume",
   "allume": {
    "objectif": "maisons1",
    "moment": "debut"
   },
   "cibles": [
    "citadelle",
    "res_or"
   ],
   "astuces": [
    {
     "titre": "Nouveau : l'or vient des habitants",
     "texte": "Les Maisons logent vos gens, et chaque foyer paie son impôt. Plus tard, chaque niveau de Maisons en loge davantage."
    }
   ]
  },
  {
   "el": "calendrier",
   "depart": "grise",
   "allume": {
    "objectif": "maisons1",
    "moment": "fin"
   },
   "cibles": [
    "lune"
   ],
   "astuces": [
    {
     "titre": "Nouveau : le calendrier",
     "texte": "Les mois défilent en haut de l'écran. Certains jours, une affaire vous attend à la citadelle."
    }
   ]
  },
  {
   "el": "influence",
   "depart": "grise",
   "allume": {
    "evenement": "arrivee",
    "moment": "regle"
   },
   "cibles": [
    "factions"
   ],
   "astuces": [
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
     "texte": "Le prêtre Odon tient le temple. Une offrande le calme ; une charge confiée le rend plus fort."
    }
   ]
  },
  {
   "el": "peur",
   "depart": "grise",
   "allume": null
  },
  {
   "el": "arbre",
   "depart": "grise",
   "allume": null
  },
  {
   "el": "saisons",
   "depart": "cache",
   "allume": null,
   "note": "été figé"
  },
  {
   "el": "hiver",
   "depart": "cache",
   "allume": null
  },
  {
   "el": "pleine_lune",
   "depart": "cache",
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
   "el": "briques",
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
   "depart": "cache",
   "allume": null
  }
 ],
 "devoilement_regle": "Prise en main (claude/PRISE_EN_MAIN.md, validée par Thomas le 2026-12-18) : cache = absent ; grise = visible, éteint, cadenas, « Bientôt » au toucher ; allume = s'éclaire, gigote, astuces {titre « Nouveau : … », texte de deux phrases au plus} à fermer à la main, l'une après l'autre. allume null = jamais dans cette mission. moment : debut / fin d'objectif, regle = quand l'événement est réglé. Partie libre : tout allumé, sans astuce de notion.",
 "widgets": {
  "explore3": [
   "c_inc"
  ],
  "champs1": [
   "c_vois",
   "res_nou"
  ],
  "scierie": [
   "c_bat",
   "res_bois"
  ],
  "maisons1": [
   "citadelle",
   "res_or"
  ],
  "premier_evenement": [
   "citadelle"
  ],
  "reg6": [
   "c_vois"
  ],
  "_fin": [
   "direction"
  ]
 },
 "carte": [
  {
   "el": "base",
   "x": 451,
   "y": 291
  }
 ],
 "declencheurs": {
  "explo": "Quand on explore la case",
  "rev": "Quand on revendique la case",
  "bord": "Quand notre frontière touche la case",
  "bat": "Quand on construit sur la case",
  "lune": "À la pleine lune si la case est à nous",
  "date": "À date fixe (événement clé)"
 },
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
 "cimente": {
  "version": 2,
  "date": "2026-12-18",
  "note": "Recentrée sur la carte et l'économie (prise en main validée par Thomas le 2026-12-18). Escouade, Âge II, bande du sud, guetteur et lunes de sang : claude/scenarios/reserve_m3_m5.json."
 },
 "lieu_final": {
  "nom": "tour de Malbuisson",
  "x": 1010,
  "y": 120,
  "note": "Lieu de l'objectif final, sans picto sur la carte pour l'instant"
 },
 "standard_note": "Vouvoiement et règles d influence : STANDARD_ECRITURE.md",
 "couts_note": "Mission 1 = apprentissage (Thomas, 2026-12-17 et 2026-12-18) : coûts de 2 à 4, un seul petit effet par option, aucune Peur (grisée). Option payante = la faction payée baisse ; option gratuite = une faction monte.",
 "intrigue": "Fil de la mission 1 (Thomas, 2026-12-18 : cohérence narrative) : la lettre pour Aymeric, qui n'est plus là (objectif 5) ; son carnet, qui donne le nom de Malbuisson (objectif 6) ; le passeur qui l'a mené vers le nord (début de l'objectif final) ; la tour de Malbuisson (fin).",
 "illustrations_a_faire": [
  "passeur"
 ]
};
