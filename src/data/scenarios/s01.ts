import type { FinSelon } from "../../core/fin_selon";
import type { EffetProduction } from "../../core/production_abimee";
import type { EffetMaladie, ReglageMaladie } from "../../core/maladie";
/**
 * Scénario 1 de la campagne « La Lune Noire » (fil gestionnaire de partie, 2026-12-16 ; Thomas : « implémente le s01 »).
 * Copie de /mnt/project-files/claude/scenarios/s01.json (source : src/data/scenarios/s01.json). Durées non calibrées.
 * Effets : a / m / c = influence des Aristocrates, Miliciens, Clergé ; p = Peur ; une flèche = 3,5 points × l'année.
 * Coûts : or, nou (nourriture), bois. Carte en coordonnées 1600 × 900 (×0,8 pour la carte du jeu).
 */
export type Effets = Partial<Record<"a" | "m" | "c" | "p", number>>;
export type Option = [string, Record<string, number>, Effets, { /** D442 : une escouade part vraiment dans cette région, N jours sur place, puis rentre. */ envoi?: import("../../core/envoi").EnvoiEcrit; suite?: [string, number]; gain?: Record<string, number | string>; reaction?: string; objectif_ajoute?: string; /** C485 : perte fixe ou en pourcentage du stock. */ perte?: Record<string, number>; perte_pct?: Record<string, number>; /** C493 : option « ? » : une issue tirée au hasard. */ mystere?: { /** D343 : jours avant l'issue ; sans ce champ ou [0, 0], elle arrive tout de suite. */ jours?: [number, number]; issues: { jours?: [number, number]; effets?: Record<string, number>; gain?: Record<string, number>; perte_pct?: Record<string, number>; texte?: string; morts?: number; /** D425 : force du camp de brigands (+1, −1), ou « rend » : il se vide sans assaut. */ camp?: number | "rend"; maladie?: EffetMaladie }[]; note?: string }; notification?: { titre: string; texte: string }; /** s01 rév. 44 : gain de plus si une option précise a été prise à un autre événement. */ bonus_si_choix?: { evenement: string; option: number; gain: Record<string, number>; note?: string }; /** Choix durs (2026-12-22) : habitants tués, ligne de cloche plus tard, rôle pour les essais. */ morts?: number; retour?: { jours?: [number, number]; texte: string; /** D357 : perte en pourcentage, à l'arrivée de la suite. */ perte_pct?: Record<string, number>; /** D114 : fenêtre « Conséquence », avec ses effets réels. */ ecran?: boolean; /** D343 : les morts annoncées arrivent avec la suite. */ avec_morts?: boolean; effets?: Effets; gain?: Record<string, number>; morts?: number; /** D425 */ camp?: number | "rend"; maladie?: EffetMaladie }; /** Campagne 2 : effet sur le mal des ardents. */ maladie?: EffetMaladie; role?: string; /** D200 : ce que devient la région du bâtiment touché. */ production?: EffetProduction }?];
export interface Evenement { id: string; t: string; th: string; ty: string; an?: number[]; tx: string; o: Option[]; rang?: number; /** Gravure à l'encre (claude/maquettes_menus/parchemins_s01/g_<id>.png, fil événements, révision 9) ; null = à faire. */ gravure?: string | null; /** Usure du parchemin, 0 à 3 (taches, bords brûlés, sang). */ usure?: number; /** Notes libres de l'atelier, ignorées par le jeu. */ [note: `note${string}`]: unknown }
export interface ElementCarte { el: string; x: number; y: number; l?: string; d?: string; region?: number }
export type EtatDevoilement = "cache" | "grise" | "allume";
export interface RegleDevoilement {
  el: string; depart: EtatDevoilement;
  /** Fenêtre d'explication critique à l'allumage (C191). */
  fenetre?: { modele?: string; sur?: string; titre: string; texte: string; schema?: string; bouton?: string; illustration?: string; maquette?: string; note?: string };
  astuces_avant_fenetre?: { titre: string; texte: string }[];
  allume?: { objectif?: string; evenement?: string; moment?: string; ou_saison?: string; ou_avant_lune_de_sang_jours?: number; avec?: string; attaque?: string } | null;
  cibles?: string[]; astuces?: { titre: string; texte: string }[]; note?: string;
  /** Allumée sans rien éclairer ni faire gigoter : seule l'astuce s'affiche (s01 rév. 26). */ sans_allumage?: boolean;
  /** La notion s'allume sans aucun message (s02 rév. 5). */ sans_notification?: boolean;
  /** Notes libres de l'atelier (note, note_notification…), ignorées par le jeu. */ [note: `note${string}`]: unknown;
}
/** s03 rév. 18 / s05 rév. 4 : lune de sang datée par la mission. */
export interface LuneSangDate { rang?: number; objectif: string; moment?: string; delai_mois: number; note?: string }

export interface Scenario {
  /** C507 : étiquettes du metteur en scène (réserves d'événements, attaques et lunes à jour tiré par la graine). */
  /** D114 (Thomas, 2026-12-25, « Oui, réduire ») : vagues de morts racontées au plus, et premier palier d'influence raconté (1 = 50 %, 2 = 70 %). */
  cadence?: { corps_max?: number; influence_des?: number; note?: string };
  metteur?: import("../../sim/metteur").MetteurScenario;
  id: string; revision?: number; themes?: string[]; campagne: string; mission: number; titre: string; recit: string;
  /** Ressources de départ de la mission, fixes (Thomas, 2026-12-18 : en campagne, « un montant fixe », choisi mission par mission). */
  depart?: Record<string, number | string>;
  /** Cases visibles au départ (ids de art/export/regions.json) ; absent = citadelle et voisines choisies (s01 rév. 28). */
  regions_visibles?: number[];
  regions_fermees?: number[];
  /** Défaites de la mission (prise en main) : [] = aucune ; « famine_totale »… La partie libre les garde toutes. */
  defaites?: string[];
  /** Saisons : « ete_fige » (mission 1 : ni hiver ni pleine lune) ou « normal » ; debut_jour = jour de départ. */
  saisons?: { mode: string; debut_jour?: number; [k: string]: unknown };
  /** Dévoilement (claude/PRISE_EN_MAIN.md) : état de départ de chaque élément et ce qui l'allume. */
  devoilement?: RegleDevoilement[];
  objectifs: { id: string; texte: string; categorie?: string; difficulte?: number; note_niveaux?: string; echoue_si?: string; echec?: string; risque_defaite?: boolean; defaite_si_echec?: boolean; /** C302 : action que le joueur doit faire pendant l objectif (garde-fou). */ action_attendue?: string; /** C263 : à atteindre avant le 1er de ce mois (1 à 12), sinon défaite avec le texte « echec ». */ echeance?: { mois: number; note?: string }; /** C351 : la flèche vise cette région, ou la case de cette ressource. */ cible_region?: number; cible?: { type?: string; ressource?: string; defaut_region?: number; [k: string]: unknown }; /** s03 rév. 6 : { type: "lieu", x, y } = atteindre ce lieu (sa case explorée). */ mesure?: { type: string; /** D432 : « au_choix » : une seule voie suffit. */ attaques?: string[]; /** Campagne 2 : régions qui chassent les lépreux sans escouade. */ mefiantes?: number[]; /** Après cet événement seulement. */ apres?: string; /** Campagne 2 : ne compte que les remèdes faits depuis le début de l'objectif. */ neufs?: boolean; departs?: number[]; sorties?: number[]; ponts?: { region: number; dehors: number }[]; visions?: { region: number; vers: number }[][]; vraies?: number[][]; depart?: number; vers?: number; evite?: number[]; cotes?: number[]; entrees?: number[]; temoins?: number[]; cachettes?: { region: number; indices: string[] }[]; vague?: number; voies?: { texte: string; mesure: { type: string; id?: string; niveau?: number; region?: number; but?: number; ressource?: string } }[]; region?: number; regions?: number[]; attaque?: string; /** D441 */ camp?: string; depuis?: number; /** D239, « garder ». */ jours?: number; x?: number; y?: number; id?: string; niveau?: number; ressource?: string; ressources?: Record<string, number>; but?: number; /** population : habitants accueillis par région revendiquée pendant l objectif. */ par_region?: number; note?: string }; [note: `note${string}`]: unknown }[]; objectif_final: string;
  /** N'est plus lu par le jeu (2026-12-23) : ce qui s'anime se déduit de la mesure (src/core/guide.ts). */
  widgets?: Record<string, string[]>;
  /** Événements clés : au mois N, ou au début / à la fin d'un objectif (« _fin » = objectif final), avec un délai. */
  evenements_cles: { id: string; /** D425 : seulement tant que ce camp de brigands est debout. */ /** Campagne 2 : plus tard si ce village fermé a perdu un malade. */ retard_si_perte?: number; si_camp?: string; mois?: number; objectif?: string; moment?: string; delai_jours?: number; si_explore?: number; sauf_si_explore?: number; priorite?: number; obligatoire_avant?: string; /** s02 rév. 33 : seulement si l'une de ces options a été prise à cet événement. */ si_choix?: { evenement: string; options: number[] };  evenement?: string; note?: string }[]; evenements: Evenement[]; carte: ElementCarte[];
  /** Événement obligatoire de chaque lune de sang, dans l'ordre des lunes, de pire en pire (Thomas, 2026-12-17). */
  lunes_sang?: Evenement[];
  /** s03 rév. 18 : première lune de sang = première pleine lune après la fin d'un objectif + N mois. */
  lune_sang_date?: LuneSangDate | LuneSangDate[];
  /** Lieu de l'objectif final, sans picto sur la carte (Thomas, 2026-12-17). */
  lieu_final?: { nom: string; x: number; y: number; note?: string; region?: number };
  /** Repères posés sur la carte (s03 rév. 6 : le cairn, picto « traces »). */
  lieux?: { id: string; nom?: string; region?: number; x?: number; y?: number; picto?: string }[] | Record<string, unknown>;
  /** Phrase de l'écran de victoire, en accroche vers la mission suivante (fil événements, 2026-12-19). */
  fin_texte?: string;
  fin_gravure?: string;
  /** Alertes retenues jusqu'à un objectif (fil événements, s01 rév. 41) : sans ce champ, comportement habituel. */
  alertes?: Record<string, { des?: { objectif: string; moment: "debut" | "fin" }; titre?: string; texte?: string; note?: string }>;
  /** Attaques écrites dans l'atelier (révision 10) : une bande qui arrive à un moment donné du scénario. */
  /** D108 : lieux secrets de la partie libre (région → lieu), tirés par la graine (src/world/secrets.ts). */
  secrets?: { region: number; id: string }[];
  attaques?: { id: string; quand: string; objectif?: string; evenement?: string; prioritaire?: boolean; delai_jours?: number; famille: string; cranes: number; tuile: number; but?: string; surprise?: boolean; /** Campagne 2 : un crâne de moins par région que les lépreux ont soignée. */ moins_par_soutien?: boolean; /** Campagne 2 : sort de la région rendue à la lande. */ origine?: "sacrifice"; /** D326 : seulement après ce choix. */ si_choix?: { evenement: string; options: number[] }; /** Campagne 2 : seulement si le village a fini ainsi. */ si_sort?: "soignee" | "brulee"; /** Région visée, quand elle n'est pas la plus proche. */ vise?: number; /** Voleur de racine : région par où il quitte la plaine. */ sortie?: number; /** D97 : l'attaque n'a pas lieu si le joueur tient déjà la case (« Avant eux »). */ si_libre?: boolean; note?: string }[];
  /** Réactions (fil événements, 2026-12-18) : courte fiche sans décision, juste après une option ; effets à la fermeture. */
  reactions?: { id: string; t: string; th: string; tx: string; effets?: Effets; bouton: string; usure?: number; gravure?: string }[];
  /** Recherches impossibles dans la mission (s02 rév. 18) : onglets entiers et recherches précises, gardées visibles sous cadenas. */
  /** Mesure de l'objectif final (s02 rév. 20) : un bâtiment à amener à un niveau. */
  /** Campagne 2 (D233) : île peinte de ce chapitre, réglages du mal des ardents, jours de paix au départ. */
  ile?: string;
  /** Campagne 2 : la fin dépend du sort de ce village (src/core/fin_selon.ts). */
  fin_selon?: FinSelon;
  maladie?: ReglageMaladie;
  paix_jours?: number;
  objectif_final_mesure?: { type: string; camp?: string; id?: string; niveau?: number; attaque?: string; region?: number; but?: number; attaques?: string[]; departs?: number[]; poursuivie?: number; regions?: number[] };
  /** Objectifs ajoutés par un choix d'événement (s02 rév. 24, les voyageurs du gué). */
  objectifs_conditionnels?: { id: string; texte: string; categorie?: string; difficulte?: number; ajoute_par?: { evenement: string; option: number }; place?: string; mesure?: string; defaite?: boolean; note?: string }[];
  recherches_bloquees?: { onglets?: string[]; ids?: string[]; note?: string };
  /** État de départ (atelier, 2026-12-20) : cases déjà annexées ; niveau = niveau du bâtiment de la ressource de la case (0 = sans bâtiment). */
  cases_depart?: { region: number; niveau?: number; ressource?: string; batiment?: string; note?: string }[];
  /** État de départ : recherches déjà faites, en plus des acquis de base et des âges (ids de TECHNOS). */
  recherches_depart?: string[];
  /** Règles en plus d'une partie libre (src/data/variateurs.ts), tirées par la graine. */
  variateurs?: import("../variateurs").IdVariateur[];
  [cle: string]: unknown;
}

export const S01: Scenario = {
 "id": "s01",
 "revision": 69,
 "campagne": "La Lune Noire",
 "mission": 1,
 "depart": {
  "or": 40,
  "bois": 30
 },
 "titre": "Les premières terres",
 "recit": "Le duc Enguerrand vous a confié une citadelle, dix familles à nourrir et une lettre pour votre prédécesseur, messire Aymeric. Messire Aymeric est introuvable.",
 "duree_visee_min": [
  5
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
   "id": "explore2",
   "texte": "Explorer 2 régions autour de la citadelle",
   "categorie": "ter",
   "difficulte": 1,
   "action_attendue": "exploration"
  },
  {
   "id": "champs1",
   "texte": "Revendiquer un pré et y cultiver des Champs",
   "categorie": "eco",
   "difficulte": 1,
   "action_attendue": "construction"
  },
  {
   "id": "scierie",
   "texte": "Bâtir une Scierie",
   "categorie": "eco",
   "difficulte": 1,
   "action_attendue": "construction"
  },
  {
   "id": "stock30",
   "texte": "Remplir vos réserves avec 20 /f et 20 /w",
   "categorie": "eco",
   "difficulte": 1,
   "note": "Thomas, 2026-12-19 14 h 46 : « OK implémente » (analyse des missions 1 à 3). 25/25 au lieu de 30/30 (= plafond du stockage).",
   "action_attendue": "construction"
  },
  {
   "id": "maisons2",
   "texte": "Construire de nouvelles habitations : Maisons I",
   "categorie": "eco",
   "difficulte": 1,
   "note_niveaux": "Niveaux de Maisons affichés à partir de 0 : la partie commence à Maisons 0, la première construction est Maisons I (Thomas, 2026-12-18 22 h 25). L'id interne maisons2 reste inchangé.",
   "action_attendue": "construction"
  },
  {
   "id": "relais",
   "texte": "Explorer le relais de chasse de messire Aymeric",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "lieu",
    "region": 27,
    "note": "Explorer la région 27 (friche à deux pas de la citadelle), où se trouve le relais d'Aymeric."
   },
   "action_attendue": "exploration",
   "note": "Audit du 2026-12-20, feu vert de Thomas (22 h 40) : pas d'événement comme objectif. Remplace « Régler votre première affaire à la citadelle ». L'événement arrivee s'ouvre toujours au début de cet objectif."
  },
  {
   "id": "camp",
   "texte": "Explorer le campement abandonné sur la route de la tour",
   "categorie": "ter",
   "difficulte": 1,
   "mesure": {
    "type": "lieu",
    "region": 36
   },
   "action_attendue": "exploration",
   "note": "Thomas, 2026-12-23 11 h 11, carte « Ajouter 7 objectifs et 4 scènes aux missions 1 à 3, liste corrigée ? » : « Oui, tout ajouter ».",
   "cible_region": 36
  }
 ],
 "objectif_final": "Découvrir la tour de Malbuisson et apprendre ce qu'est devenu messire Aymeric",
 "evenements_cles": [
  {
   "id": "arrivee",
   "objectif": "relais",
   "moment": "debut"
  },
  {
   "id": "journal",
   "objectif": "camp",
   "moment": "debut",
   "obligatoire_avant": "_fin",
   "note": "Thomas, 2026-12-19 10 h 19 : le journal doit OBLIGATOIREMENT arriver avant l'objectif final (Malbuisson), sinon ce n'est pas logique. Il s'ouvre au début de reg6, sans délai ; et même si reg6 est rempli, l'objectif final ne commence qu'une fois le journal réglé."
  },
  {
   "id": "passeur",
   "objectif": "_fin",
   "moment": "pendant",
   "si_explore": 43,
   "sauf_si_explore": 17,
   "note": "Thomas, 2026-12-18 23 h 21 : le passeur n'arrive que si l'objectif final est en cours ET que le joueur vient d'explorer la région 43 (le fleuve, voisine de la 17). Si la 43 est déjà explorée quand l'objectif final commence, il arrive à ce moment-là. Si la 17 est déjà explorée, il n'arrive jamais (incohérent)."
  },
  {
   "id": "chien_rive",
   "objectif": "camp",
   "moment": "debut",
   "delai_jours": 15
  },
  {
   "id": "cendres_camp",
   "objectif": "_fin",
   "moment": "debut"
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
   "tx": "La lettre du duc est adressée à messire Aymeric. Son assiette est encore sur la table, le pain n'est pas entamé. La chaise est renversée.",
   "o": [
    [
     "Lire publiquement la lettre aux nobles, au banquet",
     {
      "nou": 2
     },
     {},
     {
      "gain": {
       "or": 6
      },
      "reaction": "lettre_illisible"
     }
    ],
    [
     "Conserver la lettre et en prendre connaissance plus tard",
     {},
     {},
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez gardé la lettre du duc. Une nuit, quelqu'un a ouvert votre armoire, l'a lue, puis l'a remise à sa place."
      }
     }
    ],
    [
     "La brûler sans l'ouvrir. C'est vous l'autorité dans la région désormais.",
     {},
     {},
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez brûlé la lettre du duc. Un garde a raconté la scène, et plus personne ne discute vos ordres."
      }
     }
    ]
   ],
   "usure": 0,
   "gravure": "claude/maquettes_menus/parchemins_s01/g_arrivee.png",
   "note_audit": "« La brûler » : +1 Aristocrates retiré, l'influence est figée en mission 1 (audit 2026-12-20)."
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
   "tx": "Dans le coffre de messire Aymeric, un carnet de sa main. Les dernières pages ne contiennent que des dates, et un nom : Malbuisson.",
   "o": [
    [
     "Fouiller la cave aux dates notées",
     {
      "bois": 3
     },
     {},
     {
      "gain": {
       "or": 8,
       "nou": 4
      },
      "bonus_si_choix": {
       "evenement": "arrivee",
       "option": 1,
       "gain": {
        "or": 3
       },
       "note": "Si le joueur a conservé la lettre (option 2 de « Le sceau du seigneur »), la cave rapporte 3 or de plus. Thomas, 2026-12-19 14 h 46 : « OK implémente » (analyse des missions 1 à 3)."
      }
     }
    ],
    [
     "Le ranger avec ses affaires",
     {},
     {},
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez rangé le carnet de messire Aymeric. Cette nuit, quelqu'un en a arraché la dernière page."
      }
     }
    ]
   ],
   "usure": 0,
   "gravure": "claude/maquettes_menus/parchemins_s01/g_journal.png",
   "note_cave": "Thomas, 2026-12-19 10 h 19 : fouiller la cave doit faire trouver des choses, de l'or par exemple."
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
   "tx": "Le passeur Thibaut aurait mené messire Aymeric sur l'autre rive, de nuit, sans lanterne. Son cheval attend toujours à l'écurie du gué.",
   "o": [
    [
     "Payer Thibaut pour vous faire passer le gué",
     {
      "or": 4
     },
     {},
     {
      "gain": {
       "explore": 17
      },
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Le passeur Thibaut a bu tout votre or à la taverne. Il répète que messire Aymeric pleurait pendant la traversée."
      }
     }
    ],
    [
     "Chercher un autre passage",
     {},
     {},
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous n'avez pas payé le passeur Thibaut. Il est parti de nuit avec le cheval de messire Aymeric."
      }
     }
    ]
   ],
   "usure": 0,
   "note_gue": "Thibaut vous fait traverser : la case 17, sur l'autre rive, s'éclaire, mais pas la tour (Thomas, 2026-12-18 22 h 54 : sinon la partie se termine). Si la case 17 est déjà explorée, éclairer la case voisine de la tour encore cachée, jamais la tour.",
   "note_exploration_en_cours": "Si la case éclairée par le gain était en cours d'exploration, l'exploration est annulée et son coût remboursé (Thomas, 2026-12-19 9 h 59). Règle générale pour tout gain.explore.",
   "note_option2": "Thomas, 2026-12-19 13 h 42 : plutôt que dépenser du bois pour un pont, « chercher un autre passage » (gratuit, rien ne s'éclaire) : le joueur n'attend pas quelque chose sur la carte."
  },
  {
   "id": "chien_rive",
   "t": "Le chien de la rive",
   "th": "lune",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Un chien attend sur la rive depuis des semaines. Son collier porte le sceau de messire Aymeric.",
   "o": [
    [
     "Le ramener à la citadelle",
     {
      "nou": 2
     },
     {},
     {
      "gain": {
       "or": 6
      },
      "notification": {
       "titre": "Sous le collier",
       "texte": "Une bourse était cousue dans le cuir du collier. Messire Aymeric l'y avait cachée."
      }
     }
    ],
    [
     "Le laisser attendre",
     {},
     {},
     {
      "retour": {
       "jours": [
        30,
        45
       ],
       "texte": "Vous avez laissé le chien de messire Aymeric sur la rive. Il est mort là, face à l'eau."
      }
     }
    ]
   ],
   "usure": 0,
   "note": "Thomas, 2026-12-23 11 h 11, carte « Ajouter 7 objectifs et 4 scènes aux missions 1 à 3, liste corrigée ? » : « Oui, tout ajouter »."
  },
  {
   "id": "cendres_camp",
   "t": "Les cendres du camp",
   "th": "lune",
   "ty": "K",
   "an": [
    1,
    1
   ],
   "tx": "Trois couchages, une marmite pleine, aucune trace de départ. Les compagnons de messire Aymeric ont tout laissé.",
   "o": [
    [
     "Récupérer ce qui peut servir",
     {},
     {},
     {
      "gain": {
       "bois": 5,
       "nou": 3
      },
      "retour": {
       "jours": [
        0,
        0
       ],
       "texte": "Dans une botte du camp, vos hommes ont trouvé un billet. Il dit : « Ne dormez pas ici. »",
       "ecran": true
      }
     }
    ],
    [
     "Enterrer leurs affaires sur place",
     {
      "bois": 2
     },
     {},
     {
      "gain": {
       "or": 6
      },
      "notification": {
       "titre": "Sous la cendre",
       "texte": "En creusant, vos hommes ont trouvé un anneau d'or. Personne n'a voulu le porter."
      }
     }
    ]
   ],
   "usure": 0,
   "note": "Thomas, 2026-12-23 11 h 11, carte « Ajouter 7 objectifs et 4 scènes aux missions 1 à 3, liste corrigée ? » : « Oui, tout ajouter »."
  }
 ],
 "devoilement": [
  {
   "el": "explorer",
   "depart": "allume",
   "allume": {
    "objectif": "explore2",
    "moment": "debut"
   },
   "cibles": [
    "c_inc"
   ],
   "astuces": [
    {
     "titre": "Nouveau : explorer",
     "texte": "Touchez une région voisine de la citadelle : vos éclaireurs l'explorent en quelques jours."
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
     "texte": "Une région explorée qui touche vos terres se revendique contre de l'or."
    }
   ]
  },
  {
   "el": "nourriture_bois",
   "depart": "allume",
   "allume": {
    "objectif": "scierie",
    "moment": "debut"
   },
   "sans_allumage": true,
   "cibles": [],
   "astuces": [
    {
     "titre": "Nouveau : nourriture et bois",
     "texte": "Vos gens vivent de /f et de /w : chaque foyer en consomme un peu chaque mois."
    }
   ],
   "note": "Fusion des notifications « bois » et « réserves » (Thomas, 2026-12-18 21 h 59). Nourriture et bois sont visibles dès le départ et ne s'allument pas : seule l'astuce s'affiche, sans éclairage ni gigotement."
  },
  {
   "el": "or_habitants",
   "depart": "allume",
   "allume": {
    "objectif": "maisons2",
    "moment": "debut"
   },
   "cibles": [
    "citadelle",
    "res_or"
   ],
   "note": "Astuce retirée par Thomas (2026-12-18 22 h 00) : l'or et la citadelle s'allument et gigotent, sans message."
  },
  {
   "el": "calendrier",
   "depart": "grise",
   "allume": null,
   "cibles": [],
   "note": "Grisé toute la mission 1 (ni saisons ni lune) ; il s'allume en mission 2. Thomas, 2026-12-19 14 h 46 : « OK implémente » (analyse des missions 1 à 3)."
  },
  {
   "el": "affaires",
   "depart": "allume",
   "allume": {
    "objectif": "relais",
    "moment": "debut"
   },
   "cibles": [
    "citadelle"
   ],
   "note": "Astuce retirée par Thomas dans l'atelier (2026-12-18 22 h 25) : rien ne s'affiche, la fenêtre de l'affaire suffit."
  },
  {
   "el": "influence",
   "depart": "grise",
   "allume": null,
   "note": "Grisée et immobile toute la mission ; l'influence s'apprend en mission 2 (Thomas, 2026-12-18 17 h 06)."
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
   "depart": "grise",
   "allume": null
  }
 ],
 "devoilement_regle": "Prise en main (claude/PRISE_EN_MAIN.md, validée par Thomas le 2026-12-18) : cache = absent ; grise = visible, éteint, cadenas, « Bientôt » au toucher ; allume = s'éclaire, gigote, astuces {titre « Nouveau : … », texte de deux phrases au plus} à fermer à la main, l'une après l'autre. allume null = jamais dans cette mission. moment : debut / fin d'objectif, regle = quand l'événement est réglé. Partie libre : tout allumé, sans astuce de notion.",
 "widgets": {
  "explore2": [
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
  "stock30": [
   "res_nou",
   "res_bois"
  ],
  "maisons2": [
   "citadelle",
   "res_or"
  ],
  "_fin": [
   "direction"
  ],
  "relais": [
   "direction"
  ],
  "camp": [
   "direction"
  ]
 },
 "carte": [
  {
   "el": "base",
   "x": 451,
   "y": 291
  },
  {
   "el": "tour",
   "x": 939,
   "y": 136,
   "l": "o:_fin"
  }
 ],
 "declencheurs": {
  "explo": "Quand on explore la région",
  "rev": "Quand on revendique la région",
  "bord": "Quand notre frontière touche la région",
  "bat": "Quand on construit sur la région",
  "lune": "À la pleine lune si la région est à nous",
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
  "x": 939,
  "y": 136,
  "note": "Position = élément « tour » posé par Thomas dans l'atelier (db scenarios/m1, version 12, 2026-12-18 22 h 26), région 19 (landes). Coordonnées atelier 1600×900.",
  "region": 19
 },
 "standard_note": "Vouvoiement et règles d influence : STANDARD_ECRITURE.md",
 "couts_note": "Mission 1 = apprentissage : coûts de 2 à 4, un gain visible pour l'option payante, rien pour la gratuite. Ni influence ni Peur (Thomas, 2026-12-18).",
 "intrigue": "Fil de la mission 1 : la lettre pour messire Aymeric, qui n'est plus là (objectif 6) ; son carnet, qui donne le nom de Malbuisson (objectif 7) ; le passeur qui l'a mené vers le nord (début de l'objectif final) ; la tour de Malbuisson (fin).",
 "illustrations_a_faire": [],
 "option_regle_m1": "Mission 1 : deux options par affaire. L'option payante coûte peu et rapporte (« gain » : ressources, ou explore = case explorée tout de suite). L'option gratuite ne coûte rien et ne rapporte rien. Aucun effet sur les factions ni la Peur (grisées).",
 "reactions": [
  {
   "id": "lettre_illisible",
   "t": "Ce que disait la lettre",
   "th": "lune",
   "tx": "Dame Ysolde a lu la lettre à voix haute : l'encre avait coulé en barreaux serrés, illisibles. Elle s'est tue au milieu d'un mot, et le vin a tourné.",
   "effets": {
    "p": 1
   },
   "bouton": "Faire desservir la table",
   "usure": 1
  }
 ],
 "reactions_regle": "Nouveau chaînage « réaction » (Thomas, 2026-12-18) : une option peut porter {reaction: id}. Juste après le choix, une courte fiche s'ouvre, sans décision : un texte, un seul bouton, des effets appliqués à la fermeture. Pas de coût, pas d'option gratuite.",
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
 "regions_visibles": [
  11,
  18,
  28
 ],
 "regions_visibles_note": "Thomas, 2026-12-18 23 h 17 : régions 11, 18 (citadelle) et 28.",
 "note_fin": "VALIDÉ par Thomas le 2026-12-19 à 12 h 22 (règle « fin de mission en accroche », STANDARD_ECRITURE.md).",
 "fin_texte": "Dans la tour, le lit de messire Aymeric est fait et son manteau pend au clou. Sur la table, une liste de villages du sud, tous barrés sauf un.",
 "alertes": {
  "sans_logis": {
   "des": {
    "objectif": "maisons2",
    "moment": "debut"
   },
   "note": "Thomas, 2026-12-19 13 h 40 : en mission 1, l'alerte « Sans-abri » (bâtissez des Maisons) ne paraît qu'au début de l'objectif 5 « Construire de nouvelles habitations : Maisons I », jamais avant. Contrôle §10 : une seule notion à cet objectif (les maisons), cohérent."
  }
 },
 "regions_fermees": [
  1,
  2,
  6,
  7,
  10,
  12,
  14,
  20,
  21,
  24,
  25,
  29,
  30,
  35,
  39,
  44,
  46
 ],
 "regions_fermees_note": "Verrouillage des tuiles revu par Thomas, atelier, Actualiser du 2026-12-19 16 h 28.",
 "objectif_final_action": "exploration",
 "note_regions_atelier": "Atelier, Thomas, 2026-12-20 19 h 11 : région 32 cachée au départ (visibles : 11, 18, 28).",
 "lieux_m1_relais": {
  "id": "relais",
  "nom": "le relais de chasse de messire Aymeric",
  "region": 27,
  "picto": "ruine",
  "dessin": "loge",
  "etats": {
   "explore": "trouve",
   "possede": "repris"
  }
 },
 "fermees_jusqu_a": [
  {
   "regions": [
    27
   ],
   "objectif": "relais",
   "note": "Thomas, 2026-12-21 21 h 53 : « le relais devrait être inaccessible avant l'objectif 6 »."
  },
  {
   "regions": [
    36
   ],
   "objectif": "camp",
   "note": "Fermée jusqu'à cet objectif, comme le relais (Thomas, 2026-12-21 21 h 53), pour qu'il ne soit pas rempli d'avance."
  }
 ]
};
