/**
 * Règles de la maquette 0.0.10 : réserves, chantiers chronométrés (découverte, prise d'une case, construction),
 * niveaux des bâtiments, influence des trois factions. Logique pure, sans dessin ni hasard.
 * Le temps est celui de l'horloge (jours de jeu) : un chantier se termine quand le jour atteint sa fin.
 */
import type { EtatBrigands } from "./brigands";
import type { EtatEscorte } from "./escorte";
import type { EnvoiEscouade } from "./envoi";
import type { EtatPiste } from "./piste";
import type { EtatFamilles } from "./familles";
import type { EtatNuit } from "./nuit_morts";
import type { EtatPonts } from "./ponts_gardes";
import type { EtatVisions } from "./visions";
import type { EtatMarche } from "./marche";
import type { EtatFeux } from "./feux";
import type { EtatMalade } from "./premier_malade";
import type { EtatRecolte } from "./recolte";
import type { EtatCamp, EtatPartage } from "./seigle";
import type { EtatCloche, EtatDemenagement } from "./village";
import type { EtatFoule, EtatLepreux } from "./lepreux";
import type { EtatRoutes } from "./routes_mal";
import type { EtatRacine } from "./racine";
import { JOURS_RECENTS, type MortDatee } from "./morts";
import type { ChoixMoral } from "./moralite";
import type { SuiviHautes } from "./reserves_hautes";
import type { RegentId } from "../data/regents";
import type { Offres } from "./depart";
import type { SuccesGagne } from "./succes";
import { DUREE_ETOILES_MAX, JOURS_REFERENCE_DEFAUT, MORTS_ETOILE, PAS_ETOILE, PEUR_ETOILES } from "../data/temps";
import { relevesNeufs, type Releves } from "./releves";
import { faitsNeufs, type Faits } from "./faits";
import { etatMeteoNeuf, type EtatMeteo } from "./meteo";
import { moisHiver } from "./calendrier";
import { BOIS_PAR_BRASERO, PORTES_OUVERTES, TERRES_MAX, type IdVariateur } from "../data/variateurs";
import { PALIER_TERRES, PEUR_PALIER_TERRES, PEUR_LUNE_SANG, MULT_LUNE_SANG, PEUR_PLEINE_LUNE, PLEINE_LUNE_DES, INFLUENCE_DECLIN } from "../data/seuils";
import { GATEE_SEUIL, GATEE_PART, GATEE_PLUIE, POURRI_BOIS_PART, POURRI_BOIS_PLUIE } from "../data/nourriture_gatee";
import { Bataille } from "./combat";
import { Rng } from "./rng";
import type { EffetMaladie, EtatMaladie } from "./maladie";
import { produitAbime, type RegionAbimee } from "./production_abimee";
import { ARRIVEES_HIVER_SANS_PLACE, ARRIVEES_SANS_PLACE, MISSIONS_PLAFONNEES, CROISSANCE, CITADELLE_PAR_AGE, BATIMENT_RESSOURCE, ARRIVEES_PAR_MOIS, POPULATION_DEPART, LOGEMENT_BASE, LOGEMENT_PAR_MAISON, DEPART_CAMPAGNE, DEPART_LIBRE, TRIBUT_BATIMENT, TRIBUT_CASE, CAISSES, CASES_DE, IMPOT_EXCEPTIONNEL, IMPOTS, OR_PAR_MAISON, BOIS_CITADELLE, BOIS_PAR_MAISON, CAPACITE_BASE, CAPACITE_PAR_DEPOT, ESCOUADES_PAR_AGE, MARCHE_PAR_JOUR, CAPACITE_PAR_NIVEAU, ENTRETIEN_ESCOUADE, DEHORS_ESCOUADE, MANGE_PAR_HABITANT, RESSOURCES, STOCKS, productionNiveau, type Prix, type Stock } from "../data/batiments";

/** Un mois de comptes pour une ressource : réserve en fin de mois, produit, consommé, et ce qui a manqué. */
export interface Mois { stock: number; prod: number; conso: number; manque: number }
/** Ce qui s'est passé ce mois-ci (pour les animations) : morts de faim, peur gagnée. */
/** C360 : toutes les N cases explorées ou annexées, la Peur recule (réglages dans data/seuils). */
export { PALIER_TERRES, PEUR_PALIER_TERRES };
/** Thomas, 2026-12-20 16 h 07 : chaque brasero allumé fait reculer la Peur, une seule fois par brasero. */
// C478 (Thomas, 2026-12-21 18 h 22 : « passe les braseros en −4 »)
export const PEUR_BRASERO = 4;

export interface Bilan { morts: number; peur: number; /** C1 : nourriture gâtée dans le mois. */ gatee?: number; /** Bois pourri dans le mois. */ pourri?: number; /** C363 : nouveaux venus du mois, et Maisons pleines. */ arrivees?: number; plein?: boolean; /** Morts de froid parmi les sans-logis (C226). */ froid?: number; /** C459 : départs (Terreur). */ departs?: number }

export type Faction = "aristocrates" | "miliciens" | "clerge";
export const FACTIONS: Faction[] = ["aristocrates", "miliciens", "clerge"];

export type TypeChantier = "decouverte" | "prise" | "construction" | "escouade" | "brasero" | "tour" | "etage" | "purification" | "reparation";
/** Une escouade sur la carte : sur sa case, ou en marche de « de » vers « vers » entre deux jours. */
export interface Escouade { /** D454 : escouade offerte par le Capitaine (sans entretien au début). */ offerte?: boolean; /** D442 : partie pour un choix d'événement ; aucun autre ordre avant son retour. */ envoi?: EnvoiEscouade; /** D27 : escouade de morts relevée par la Fossoyeuse (fragile, sans entretien, hors du maximum). */ mort?: boolean; /** Bandes combattues sur la case qu'elle quitte : elle peut se replier devant elles. */ fuit?: number[]; id: number; tuile: number; vers?: number; depart?: number; arrivee?: number; ox?: number; oy?: number; /** Place choisie sur la case st (rive accessible d'une case d'eau). */ sx?: number; sy?: number; st?: number; pv?: number; pvMax?: number; xp?: number; recolte?: number; /** C502 : case d'où vient l'escouade (bouton « Reculer »). */ precedente?: number; /** C590 : croisée par une bande, elle revient sur sa case. */ demiTour?: boolean; /** Marche en cours sur l'eau, comptée à l'arrivée (succès). */ passage?: "barques" | "glace" }
export interface Chantier { /** D454 : geste offert par le régent, rendu si on annule. */ offert?: boolean; tuile: number; type: TypeChantier; debut: number; duree: number; batiment?: string; niveau?: number; /** ce qui a été payé, rendu si on annule */ prix?: Prix; /** événement que la fin du chantier appelle (étage de « La tour de trop ») */ appelle?: string }

/**
 * Étoiles de fin de partie (Thomas, 2026-12-17 : « entre 1 et 5 étoiles, argent à or, en fonction du temps et du niveau
 * de peur »). Chiffres d'exemple : on part de 5, on perd une étoile par palier de Peur (30, 50, 70) et par demi-année
 * passée au-delà de la première année et demie. Jamais moins d'une étoile pour une victoire.
 */
/**
 * D99 (Thomas, 2026-12-25 12 h 38 : « étoiles de réussite impossible à avoir si il y a des morts scénarisés ») :
 * les morts qu'aucun choix n'évite ne coûtent pas d'étoile. Pour un événement, c'est le plus petit nombre de morts
 * parmi ses options (0 dès qu'une option ne tue personne) ; une option marquée « morts_imposes » compte en entier.
 */
export function mortsInevitables(options: readonly (readonly unknown[])[], choisie: number, morts: number): number {
  const suite = options[choisie]?.[3] as { morts_imposes?: boolean } | undefined;
  if (suite?.morts_imposes) return morts;
  let min = Infinity;
  for (const o of options) min = Math.min(min, (o?.[3] as { morts?: number } | undefined)?.morts ?? 0);
  return Math.max(0, Math.min(morts, Number.isFinite(min) ? min : 0));
}

export function etoilesFin(joursJoues: number, peur: number, morts = 0, impatiences = 0, reference = JOURS_REFERENCE_DEFAUT): number {
  let n = 5;
  // D412 (Thomas, 2026-12-31, barème trop dur, mesuré sur 84 parties de robot) : quelques morts ne coûtent plus d'étoile
  if (morts >= MORTS_ETOILE) n -= 1;
  n -= PEUR_ETOILES.filter((seuil) => peur >= seuil).length;
  // le retard compte une seule fois : le pire entre les sabliers écoulés (1 étoile en tout) et la durée (2 au plus).
  // D111 (Thomas, 2026-12-25) : jusqu'à +20 % de la durée de référence sans perte, puis −1 par tranche de 20 %
  const duree = Math.max(0, Math.floor((joursJoues - reference) / (reference * PAS_ETOILE)));
  n -= Math.max(Math.min(1, impatiences), Math.min(DUREE_ETOILES_MAX, duree));
  return Math.max(1, Math.min(5, n));
}

/** D138 : surcoût par mois d'une escouade hors de nos frontières en hiver (base Milice : 4 nourriture). */
export const HIVER_DEHORS = { nourriture: 2, bois: 3 };

export class Jeu {
  /** Bandes ennemies et combats (fil troupes, 2026-12-16). */
  bataille = new Bataille();
  // réserves de départ beaucoup plus faibles (Thomas, 2026-12-16 soir)
  // bois de départ 25 (Thomas, 2026-12-18 10 h 08 : « pas être emmerdé dès le début »), puis 30 bois et 40 or en campagne
  // (fiche rythme) ; en partie libre, tirés au hasard par `commencer` (Thomas, 2026-12-18)
  stocks: Record<Stock, number> = { or: DEPART_CAMPAGNE.or, population: POPULATION_DEPART, nourriture: 20, bois: DEPART_CAMPAGNE.bois, argile: 0, pierre: 0, fer: 0 };
  /** Mode de la partie : campagne (départ fixe) ou partie libre (départ variable). */
  mode: "campagne" | "libre" = "campagne";
  /** D27, D232 : régent choisi au départ (le Gouverneur = règles habituelles). Gardé dans la sauvegarde. */
  regent: RegentId = "gouverneur";
  /** D454 : gestes encore offerts par le régent (gardés dans la sauvegarde). */
  offres?: Offres;
  /** D454 : mois de jeu jusqu'auquel l'escouade du Capitaine ne coûte rien. */
  soldeOfferteJusqua = 0;
  /** Mission de la campagne (1, 2…) ; prise en main validée par Thomas le 2026-12-18. */
  mission = 1;
  /** Éléments de l'écran allumés pendant la mission (dévoilement) : leur astuce « Nouveau : … » est déjà passée. */
  allumes: string[] = [];
  /** Jour où chaque objectif a commencé et fini (« final » pour le dernier) : déclenche événements et dévoilement. */
  objDebut: Record<string, number> = {};
  /** Objectifs ajoutés par un choix (s02 rév. 24) : place dans la liste et niveau de Maisons au moment du choix. */
  objAjoutes: { id: string; place: number; base: number }[] = [];
  objFin: Record<string, number> = {};
  /** C435 : objectifs manqués (délai dépassé), sans défaite. */
  objManques?: string[];
  /** Sablier d'objectif : points de Peur d'impatience déjà comptés, par objectif dont le sable s'est écoulé. */
  impatience?: Record<string, number>;
  /** Peur qui s'emballe : pas déjà comptés (undefined = pas encore commencé). */
  emballement?: number;
  /** D239 : jours où la réserve d'un objectif « garder » a tenu, par objectif. */
  joursGardes?: Record<string, number>;
  /** D263 : régions purifiées, comptées pour de bon même si une bande y revient. */
  purifiees?: number[];
  /** D279 : jours passés par une escouade postée sur chaque terre maudite ; au bout de quelques jours, les morts se relèvent. */
  campe?: Record<string, number>;
  /** D279 : dernier jour compté. */
  campeJour?: number;
  /** D279 : l'astuce des terres maudites a été montrée. */
  campeVu?: boolean;
  /** Jours d'hiver passés depuis le début de la partie (objectif « Passer l'hiver sans famine »). */
  joursHiver = 0;
  /** une famine a eu lieu cet hiver (objectif « Passer l'hiver sans famine » raté jusqu'à l'hiver suivant) */
  hiverRate = false;
  /** D92 (Thomas, 2026-12-24 17 h 10) : pendant la Lune Noire, les champs ne donnent plus de blé. Posé par main.ts. */
  sansBle = false;
  /** D150 (Thomas, 2026-12-26 : « toutes les productions devraient s'arrêter avec des ZZZZ ») : Lune Noire qui dure, posé par main.ts. */
  sansProduction = false;
  /** Météo dynamique (fil MÉTÉO, 2026-12-19) : épisode en cours et tirage, sauvegardés avec la partie. */
  meteo: EtatMeteo = etatMeteoNeuf(20261220);
  /** C234 : derniers morts de froid et jusqu'à quel jour l'alerte bleue les montre sur la citadelle */
  froidMorts = 0;
  froidJusqua = -1;
  /** C249 : morts pas encore « vus » (losange à la stèle sur la citadelle, groupés, un toucher les règle toutes). */
  mortsAlerte = 0;
  /** Villageois morts depuis le début de la mission (C283 : une étoile en moins). */
  mortsMission = 0;
  /** D99 : morts qu'aucun choix n'évitait, retirés du compte des étoiles. */
  mortsImposes = 0;
  /** D229 (Thomas, 2027-01-01, « D'accord ») : morts d'un choix d'événement que le joueur pouvait éviter. Elles ne coûtent pas d'étoile, mais comptent toujours pour les succès. */
  mortsChoisies = 0;
  /** Morts qui comptent pour les étoiles : ni imposées, ni causées par un choix d'événement (D229). */
  get mortsEtoiles(): number {
    return Math.max(0, this.mortsMission - (this.mortsImposes ?? 0) - (this.mortsChoisies ?? 0));
  }
  /** D99 : morts par cause (faim et froid, escouade, région tombée, ravages, événement), pour le robot. */
  causesMorts: Record<string, number> = {};
  /** D373 : habitants partis, datés sur 30 jours, et total de la partie. Un départ n'est pas une mort. */
  departsRecents: MortDatee[] = [];
  departsTotal = 0;
  compterDeparts(cause: string, n: number, jour: number): void {
    if (n <= 0) return;
    this.departsRecents = [...(this.departsRecents ?? []).filter((d) => jour - d.j < JOURS_RECENTS), { j: jour, c: cause, n }];
    this.departsTotal = (this.departsTotal ?? 0) + n;
  }
  /** D402 : les morts des 30 derniers jours, datés, pour l'onglet Population. */
  mortsRecentes: MortDatee[] = [];
  compterMorts(cause: string, n: number, jour = 0): void {
    if (n > 0) this.mortsRecentes = [...(this.mortsRecentes ?? []).filter((m) => jour - m.j < JOURS_RECENTS), { j: jour, c: cause, n }];
    if (n > 0) (this.causesMorts ??= {})[cause] = ((this.causesMorts ??= {})[cause] ?? 0) + n;
  }
  /** C493 : morts déjà « réglés » par l'événement des corps, et jour du premier mort de la vague en cours. */
  corpsBase?: number;
  corpsDepuis?: number;
  /** D74 : événements liés aux morts déjà réglés, dans l'ordre (tour de rôle). */
  corpsVues?: string[];
  /** Morts des ravages, en fractions, jusqu'à faire un habitant entier. */
  mortsFrac = 0;
  /** Option prise à chaque événement réglé (index), pour les gains conditionnels (s01 rév. 44). */
  optionsChoisies: Record<string, number> = {};
  /** Graine de la partie libre tirée par le moteur de génération (src/world/generation.ts) ; absente sinon. */
  graine?: number;
  /** Scénario de la partie libre, gardé avec elle : une nouvelle trame change le tirage des graines, jamais une partie commencée. */
  scenarioLibre?: import("../data/scenarios/s01").Scenario;
  /** Hasard propre à la partie (trouvailles d'exploration, départ variable) : état du générateur à graine, sauvegardé. */
  rngEtat = 20261218;
  /** Entier tiré au hasard entre a et b (compris), avec le Rng de la partie (C368). */
  tirage(a: number, b: number): number {
    const rng = Rng.fromState(this.rngEtat);
    const v = rng.int(a, b);
    this.rngEtat = rng.getState();
    return v;
  }
  /** C432 (audit M7) : réel dans [0, 1[ tiré avec le Rng de la partie (jamais Math.random dans les règles). */
  alea(): number {
    const rng = Rng.fromState(this.rngEtat);
    const v = rng.next();
    this.rngEtat = rng.getState();
    return v;
  }
  /** Cases possédées hors citadelle, et celles qui portent un bâtiment : données par la carte avant chaque `avance`. */
  casesPossedees = 0;
  casesBaties = 0;

  /**
   * Prépare une nouvelle partie : en partie libre, l'or et le bois de départ sont tirés à la graine. `graine` vient de
   * l'heure de lancement ; une partie du jour garde la sienne, pour que tous les joueurs aient la même météo et les mêmes
   * tirages (comparaison entre joueurs, Thomas, 2026-12-23).
   */
  commencer(mode: "campagne" | "libre", graine: number, departMission?: Record<string, number | string>): void {
    this.mode = mode;
    const rng = new Rng(mode === "libre" && this.graine ? this.graine : graine);
    // C432 : la météo et le hasard des règles suivent la graine de la partie
    this.meteo = etatMeteoNeuf(rng.int(1, 2 ** 30));
    this.rngEtat = rng.int(1, 2 ** 30);
    // campagne : chaque mission fixe ses ressources de départ dans son scénario (Thomas, 2026-12-18 12 h 56)
    // partie libre tirée par une graine : départ fixé par le moteur, comme une mission
    if ((mode === "campagne" || this.graine) && departMission) for (const [k, v] of Object.entries(departMission)) if (typeof v === "number") this.stocks[k as Stock] = v;
    if (mode === "libre" && !this.graine) {
      this.stocks.or = rng.int(DEPART_LIBRE.or[0], DEPART_LIBRE.or[1]);
      this.stocks.bois = rng.int(DEPART_LIBRE.bois[0], DEPART_LIBRE.bois[1]);
    }
    this.rngEtat = rng.getState();
  }

  /** Trouvaille au retour d'une exploration (fiche rythme) : surtout de l'or, parfois du bois ou des habitants. */
  /** C324 : une caisse d'exploration a déjà été posée dans cette partie. */
  caisseExploVue = false;
  /** C335 : dernier jour vu par avance (pose des caisses). */
  jourCourant = 0;
  /** C335 : ce que la carte sait d'une case (ressource, biome), donné par main. */
  infoCase?: (tuile: number) => { ressource?: string; biome?: string };
  /** C335 : réglage du scénario. false = aucune caisse ; ressources = seules ces ressources (sinon une bourse d'or). */
  reglageCaisses?: boolean | { ressources?: string[] };
  /**
   * C335 (fiche rythme, validée par Thomas le 2026-12-20) : à la fin d'une exploration, 35 % de chances qu'une caisse se pose
   * sur la case découverte (jamais sur un lac ni sur les landes maudites). Elle contient la ressource de la case si l'âge
   * l'a débloquée, sinon (ou une fois sur quatre) une bourse d'or. Remplace les trouvailles instantanées.
   * C324 gardée : la toute première exploration qui le permet pose toujours une caisse (Thomas : « dès le premier scénario »).
   */
  trouvaille(tuile?: number): { stock: Stock; gain: number } {
    const rien = { stock: "or" as Stock, gain: 0 };
    if (tuile === undefined || this.reglageCaisses === false) return rien;
    const info = this.infoCase?.(tuile) ?? {};
    if (info.biome === "lac" || info.biome === "landes") return rien;
    if (this.caisses.filter((c) => c.explo).length >= CAISSES.max) return rien;
    const rng = Rng.fromState(this.rngEtat);
    const pose = !this.caisseExploVue || rng.chance(CAISSES.chance);
    let t: { stock: Stock; gain: number } | null = null;
    if (pose) {
      const autorisees = typeof this.reglageCaisses === "object" ? this.reglageCaisses.ressources : undefined;
      const stock = Object.keys(CASES_DE).find((k) => CASES_DE[k].cases.includes(info.ressource ?? "")) as Stock | undefined;
      const age0 = stock ? CASES_DE[stock].age : 99;
      const bourse = rng.chance(CAISSES.bourse);
      if (stock && !bourse && this.age >= age0 && (!autorisees || autorisees.includes(stock)) && CAISSES.parRessource[stock]) {
        const [lo, hi] = CAISSES.parRessource[stock];
        t = { stock, gain: Math.round(rng.int(lo, hi) * (1 + CAISSES.bonusParAge * (this.age - age0))) };
      } else t = { stock: "or", gain: rng.int(CAISSES.or[0], CAISSES.or[1]) };
    }
    this.rngEtat = rng.getState();
    if (!t) return rien;
    this.caisseExploVue = true;
    this.caisses.push({ stock: t.stock, gain: t.gain, x: NaN, y: NaN, tuile, explo: true, pose: this.jourCourant, clignote: false });
    return rien;
  }
  /** Comptes de chaque mois (graphiques du menu économique), 36 mois au plus. */
  historique: Record<Stock, Mois>[] = [];
  /** Bilans des mois écoulés depuis la dernière lecture (animations). */
  bilans: Bilan[] = [];
  influence: Record<Faction, number> = { aristocrates: 30, miliciens: 22, clerge: 38 };
  /** Relevés pour l'onglet Statistiques de l'écran de fin. */
  releves: Releves = relevesNeufs();
  /** Ce que la partie retient pour les succès. */
  faits: Faits = faitsNeufs();
  /** Peur (0 à 100) : elle dépend des événements (Thomas, 2026-12-16), pas du temps qui passe. */
  peur = 8;
  /** C459 : il y a eu famine le mois dernier (pas d'arrivées ce mois-ci). */
  famineMoisPrec = false;
  /** Murs de la citadelle : à 0, elle tombe et la partie est perdue (Thomas, 2026-12-16). */
  // murs bien plus solides (Thomas, 2026-12-17) : tenir un siège le temps de former au moins une escouade
  citadellePv = 250;
  citadellePvMax(): number {
    return 250 + 30 * ((this.base.citadelle ?? 1) - 1) + 25 * (this.base.maisons ?? 0); // C320 : 5 niveaux, même total qu'avant au dernier
  }
  chantiers: Chantier[] = [];
  /** Bâtiment et niveau de chaque case possédée qui en a un. */
  batiments = new Map<number, { id: string; niveau: number; produit: Stock | null }>();
  /** Niveaux des bâtiments de base de la citadelle (maisons 0 à 5 ; la caserne est retirée). */
  base: Record<string, number> = { maisons: 1, citadelle: 1, depot_nourriture: 0, depot_bois: 0, depot_argile: 0, depot_pierre: 0, depot_fer: 0 };
  /** Mission sans hiver (le dévoilement cache l'hiver, ex. scénario 1) : les champs produisent toute l'année (C143). */
  sansHiver = false;
  /** Mois de jeu en cours de compte (0 = janvier de l'an 1) : les champs de blé ne produisent rien en hiver. */
  moisEnCours = 0;
  /** Âge atteint (I à V) ; fixe le nombre d'escouades. */
  age = 1;
  /** La première bande ennemie est déjà venue. */
  premiereAttaque = false;
  /** C564 : dernier jour où une bande touchait nos terres ou leur bord. */
  dernierContact?: number;
  /** Attaques écrites du scénario (atelier) : id → jour où leur compte à rebours a commencé, −1 une fois lancées. */
  attaquesEcrites: Record<string, number> = {};
  /** s04 rév. 25 (C350) : lignes d'objectif cochées (« conseil:a »…) et jour où chaque événement a été réglé. */
  partiesCochees: string[] = [];
  jourFait: Record<string, number> = {};
  /** D119 : lieux secrets déjà annoncés dans la cloche. */
  secretsAnnonces?: string[];
  /** s04 rév. 26 : lieux rénovés (« malbuisson »). */
  renoves: string[] = [];
  /** D97, « La tour de trop » : étages finis. */
  etages = 0;
  /** D97, « La dette » : sacs déjà rendus. */
  dettePayee = 0;
  /** C360 : cases annexées, paliers de terres déjà comptés, et paliers à annoncer. */
  annexions = 0;
  paliersTerres = 0;
  terresAnnonces: number[] = [];
  /** C378 : la Peur a reculé à cause d'une case (brasero, terres ouvertes) : « crâne −N » qui monte au-dessus. */
  peurRecul: { tuile: number; v: number }[] = [];
  /** C363 : la notification « Maisons pleines » a déjà été donnée. */
  pleinSignale = false;
  /** Audit D42 : factions déjà annoncées à 75 % (l'alerte revient si elle repasse sous 70 puis remonte). */
  factionsAlertees: string[] = [];
  /** Bandes ennemies apparues depuis le début de la partie. */
  attaques = 0;
  /** Rang des escouades, donné par la recherche Militaire (0 = Milice). */
  rangMilitaire = 0;
  /** Niveau du Moulin (arbre technologique) : +N nourriture par mois et par champ. */
  moulin = 0;
  /** Escouades construites (au plus 1, 2 ou 3 selon l'âge). */
  escouades: Escouade[] = [];
  /** s03 rév. 14 (Thomas, 2026-12-19 16 h 10) : cases qui portent un brasero (défense, posé à côté du bâtiment de la case). */
  braseros: number[] = [];
  /** C421 (Thomas, 2026-12-20 21 h 27) : tours de guet, construites sur une case qui a déjà son brasero. */
  tours: number[] = [];
  prochaineEscouade = 1;
  /** -1 : pas encore de mois compté (sinon une partie qui commence au jour 165 encaissait 5 mois d'un coup). */
  private dernierMois = -1;

  /** Variateurs de la partie libre (src/data/variateurs.ts), recopiés de son scénario au lancement et au chargement. */
  variateurs: IdVariateur[] = [];
  regle(id: IdVariateur): boolean {
    return (this.variateurs ?? []).includes(id);
  }
  /** « Dix terres » : plus aucune revendication possible. Celles en cours comptent, et les terres en feu qu'une escouade peut sauver. */
  terresPleines(): boolean {
    return this.regle("dix_terres") && this.casesPossedees + this.chantiers.filter((c) => c.type === "prise").length + Object.keys(this.feux ?? {}).length >= TERRES_MAX;
  }
  /** « Le feu a faim » : braseros éteints faute de bois ; ils ne protègent plus et se rallument dès que le bois suffit. */
  braserosEteints: number[] = [];
  /** Braseros éteints ou rallumés depuis la dernière lecture (affichage). */
  feuxChanges: { eteints: number; rallumes: number } | null = null;
  /** « Les morts se relèvent » : morts de la partie déjà revenus en squelettes. */
  mortsReleves = 0;

  /** Début de mois : le bois disponible nourrit d'abord la citadelle, puis les braseros, les plus anciens d'abord. */
  private nourrirBraseros(prodBois: number): void {
    if (!this.regle("feu_faim")) return;
    const tous = [...this.braseros, ...this.braserosEteints];
    const chauffe = this.consommation().bois - BOIS_PAR_BRASERO * this.braseros.length;
    const n = this.infini ? tous.length : Math.max(0, Math.min(tous.length, Math.floor((this.stocks.bois + prodBois - chauffe) / BOIS_PAR_BRASERO)));
    const avant = this.braseros.length;
    this.braseros = tous.slice(0, n);
    this.braserosEteints = tous.slice(n);
    if (n !== avant) this.feuxChanges = { eteints: Math.max(0, avant - n), rallumes: Math.max(0, n - avant) };
  }

  /** Abandonne une terre (« Dix terres ») : elle n'est plus à vous, ce qui y était bâti est perdu. */
  abandonner(tuile: number): void {
    this.chantiers = this.chantiers.filter((c) => c.tuile !== tuile);
    const b = this.batiments.get(tuile);
    if (b && b.niveau > 0) (this.ruines ??= {})[tuile] = b.niveau;
    this.batiments.delete(tuile);
    this.braseros = this.braseros.filter((x) => x !== tuile);
    this.braserosEteints = this.braserosEteints.filter((x) => x !== tuile);
    this.tours = (this.tours ?? []).filter((x) => x !== tuile);
    delete this.siege[tuile];
    this.casesPossedees = Math.max(0, this.casesPossedees - 1);
  }

  /** Nombre maximum d'escouades à l'âge atteint. */
  maxEscouades(): number {
    const n = Math.max(this.regent === "capitaine" ? 1 : 0, ESCOUADES_PAR_AGE[this.age] ?? 3); // D454 : le Capitaine en a une dès l'âge I
    // D27 : le Vieux Maréchal n'a qu'une escouade
    return this.regle("une_escouade") || this.regent === "marechal" ? Math.min(1, n) : n;
  }

  /** Escouades construites ou en construction. */
  escouadesPrevues(): number {
    // D27 : les morts relevés par la Fossoyeuse sont en plus des escouades permises
    return this.escouades.filter((e) => !e.mort).length + this.chantiers.filter((c) => c.type === "escouade").length;
  }

  /** Envoie une escouade vers une case ; la marche dure selon la distance (unités de carte). */
  envoyer(id: number, vers: number, jour: number, distance: number): boolean {
    const e = this.escouades.find((x) => x.id === id);
    if (!e || e.envoi || (e.vers === undefined && vers === e.tuile)) return false;
    // changement d'avis en marche (Thomas, 2026-12-16) : l'escouade repart tout de suite d'où elle est
    e.vers = vers;
    e.depart = jour;
    e.arrivee = jour + Math.max(2, distance / MARCHE_PAR_JOUR);
    return true;
  }

  /** Atelier : ressources infinies (on peut tout payer, rien n'est retiré). */
  infini = false;

  /** Capacité de stockage d'une ressource (l'or et la population n'ont pas de limite). */
  capacite(k: Stock): number {
    if (!RESSOURCES.includes(k)) return Infinity;
    let n = 0;
    for (const b of this.batiments.values()) if (b.produit === k) n += b.niveau;
    return (CAPACITE_BASE[k] ?? 25) + CAPACITE_PAR_NIVEAU * n + (CAPACITE_PAR_DEPOT[k] ?? 25) * (this.base[`depot_${k}`] ?? 0);
  }

  /** Cran d'impôts : 0 léger, 1 normal, 2 lourd. */
  impot = 0;
  /** Jour du dernier impôt exceptionnel (levé d'un coup depuis Prospecter). */
  impotExceptionnel = -999;
  /** Nombre d'impôts exceptionnels déjà levés (chacun baisse le revenu d'impôt pour de bon). */
  impotsLeves = 0;
  /** Ce que rapportera la prochaine levée exceptionnelle (1 = plein), de moins en moins à chaque levée. */
  get facteurImpot(): number {
    return 1 - Math.min(IMPOT_EXCEPTIONNEL.baisseMax, IMPOT_EXCEPTIONNEL.baisseRevenu * (this.impotsLeves ?? 0));
  }
  /** Lunes de sang déjà passées (pour choisir l'événement obligatoire suivant). */
  lunesSang = 0;
  /** s05 : cases perdues (siège, corruption) et jours où une case perdue ou en feu est revenue au joueur. */
  perdues: number[] = [];
  reprises: number[] = [];
  /** D427 : camps de brigands, régions qu'ils ont prises, raids chassés ou rentrés. */
  brigands?: EtatBrigands;
  /** D441 : la piste du camp caché. */
  piste?: EtatPiste;
  /** Campagne 2, « Le dernier village » : sort du village qui a fixé la fin, familles enfuies. */
  sortFin?: "soignee" | "brulee";
  familles?: EtatFamilles;
  /** Campagne 2, « Le jour des rechutes » : landes gardées ou volées, sacs repris. */
  racine?: EtatRacine;
  ponts?: EtatPonts;
  visions?: EtatVisions;
  marche?: EtatMarche;
  feux_corvaux?: EtatFeux;
  premierMalade?: EtatMalade;
  /** Campagne 2, « La route du seigle » : sacs donnés aux hameaux, et charrettes rangées pour la nuit. */
  partage?: EtatPartage;
  /** Campagne 2 : village installé ailleurs ; familles que Colin cherche avec sa cloche. */
  demenagement?: EtatDemenagement;
  cloche?: EtatCloche;
  /** Campagne 2, « La maison à l'écart » : groupes de soigneurs, et la foule qui marche sur leur maison. */
  lepreux?: EtatLepreux;
  foule?: EtatFoule;
  camp?: EtatCamp;
  /** Campagne 2, « La racine » : récolte de nuit, routes du mal, région rendue à la lande. */
  recolte?: EtatRecolte;
  routesMal?: EtatRoutes;
  sacrifice?: { region: number; depuis: number; finie?: boolean; /** Jours où la jeune racine a été gardée, et la bande qui la vise. */ vu?: number; gardee?: number; assaut?: number; voleurs?: number };
  /** La nuit des morts, et les squelettes installés sur une Herboristerie. */
  nuitMorts?: EtatNuit;
  herboPrise?: Record<number, number>;
  /** D432 : la charrette escortée, son chemin et ses sacs. */
  escorte?: EtatEscorte;
  /** C540 : foyers d'ennemis (brief troupes §14) et secteur de la dernière attaque. */
  foyers?: { tuile: number; force: number; depuis: number; eteint?: boolean }[];
  dernierSecteur?: number;
  /** C540 : secteurs des dernières attaques, le plus récent d'abord. */
  secteursRecents?: number[];
  /** s03 rév. 21 : bande de chaque attaque écrite (id de l'attaque → id de la bande). */
  bandesEcrites: Record<string, number> = {};
  /** C302 : ordres de marche donnés aux escouades (garde-fou des essais). */
  marches = 0;

  /** Production par mois de chaque ressource. */
  /** Récoltes du mois case par case, pour les montrer sur la carte (Thomas, 2026-12-17). Le jeu les vide. */
  /** Jours passés par une escouade sur une case pas encore à nous : revendiquer y coûte moins cher (Thomas, 2026-12-17). */
  presence: Record<number, number> = {};
  /** D329 : jours passés par une escouade au repos à côté d'une région cachée : l'explorer coûte moins cher. */
  regards: Record<number, number> = {};
  /** D11 : remises d'exploration gagnées par les patrouilles (0 à 3), par case. */
  remises: Record<number, number> = {};
  /** D11 : patrouilles en cours, par escouade. */
  patrouilles: Record<number, { cible: number; jours: number }> = {};
  /**
   * Cases à vous où une bande ennemie se tient (Thomas, 2026-12-17) : production en pause. Mises à jour par la boucle.
   * siege[case] = jours passés sans défense ; à SIEGE_PERTE (+ 10 par niveau de bâtiment), la case est perdue.
   */
  contestees: number[] = [];
  /**
   * C491 (Thomas, 2026-12-21 18 h 45) : cases à vous qui ne sont plus reliées à la citadelle par une chaîne de cases à
   * vous (terre ou pont). Production arrêtée, chantiers en pause ; jamais perdues pour ça. Mises à jour par la boucle.
   */
  isolees: number[] = [];
  siege: Record<number, number> = {};
  /** D200 : régions abîmées ou en ruine après un accident, et celui de la partie (un seul). */
  abimees?: Record<number, RegionAbimee>;
  accident?: { id: string; region: number; jour?: number };
  /** D357 : réserves trop hautes, et l'ennui de la partie (un seul). */
  hautes?: SuiviHautes;
  /** D339 : les choix qui comptent pour l'onglet « Vos choix » de la fin. */
  choixMoraux?: ChoixMoral[];
  /** Campagne 2 : le mal des ardents (src/core/maladie.ts) ; absent ailleurs. */
  maladie?: EtatMaladie;
  /** Bâtiments en feu après la perte d'une case : détruits à la fin, sauvés si une escouade chasse l'ennemi avant. */
  feux: Record<number, { debut: number; duree: number }> = {};
  /** Production arrêtée sur cette case (combat, siège, bâtiment en feu ou case perdue). */
  enPause(tuile: number): boolean {
    return (this.contestees ?? []).includes(tuile) || !!this.feux?.[tuile] || (this.perdues ?? []).includes(tuile) || (this.isolees ?? []).includes(tuile) || !!this.maladie?.infectees[tuile]
      || !!this.routesMal?.fermees.some((f) => f.loin === tuile) || this.sacrifice?.region === tuile || (!!this.demenagement && !this.demenagement.finie && this.demenagement.vers === tuile);
  }
  /** D141 : le bâtiment de cette case ne produit pas en ce moment (hiver pour champs et pêcheurs, Lune Noire, pause). */
  caseArretee(tuile: number): boolean {
    const b = this.batiments.get(tuile);
    if (!b || b.niveau <= 0) return true;
    const hiver = moisHiver(this.moisEnCours) && !this.sansHiver;
    return (hiver && (b.id === "champs" || b.id === "pecheurs")) || (this.sansBle && b.id === "champs") || this.sansProduction || this.enPause(tuile) || this.abimees?.[tuile]?.etat === "ruine";
  }
  recoltesCases: { tuile: number; batiment: string; stock: Stock; n: number; plein?: boolean }[] = [];
  /** C151 : ce que la citadelle a consommé ce mois, pour l'afficher au-dessus d'elle */
  consoCitadelle: { stock: Stock; n: number }[] = [];
  productionParCase(): { tuile: number; batiment: string; stock: Stock; n: number }[] {
    const hiver = moisHiver(this.moisEnCours);
    const out: { tuile: number; batiment: string; stock: Stock; n: number }[] = [];
    for (const [tuile, b] of this.batiments) {
      if (!b.produit || b.niveau <= 0 || (hiver && !this.sansHiver && (b.id === "champs" || b.id === "pecheurs")) || (this.sansBle && b.id === "champs") || this.sansProduction || this.enPause(tuile)) continue;
      let n = Math.round(productionNiveau(b, b.niveau) * ((this.bataille.corruption[tuile] ?? 0) >= 50 ? 0.5 : 1));
      if (b.id === "champs") n += this.moulin;
      n = produitAbime(n, this.abimees?.[tuile], this.moisEnCours);
      if (n > 0) out.push({ tuile, batiment: b.id, stock: b.produit, n });
    }
    return out;
  }

  /**
   * D275 (Thomas, 29/12 : « faire apparaître dans les menus d'économie les malus de production ») : ce que chaque cause
   * retire au mois, par ressource. Même calcul que production(), cause par cause, dans cet ordre.
   */
  malusProduction(): Record<Stock, { poste: string; v: number }[]> {
    const r = Object.fromEntries(STOCKS.map((k) => [k, [] as { poste: string; v: number }[]])) as Record<Stock, { poste: string; v: number }[]>;
    const ajoute = (k: Stock, poste: string, v: number) => {
      if (v <= 0) return;
      const x = r[k].find((y) => y.poste === poste);
      if (x) x.v += v; else r[k].push({ poste, v });
    };
    const hiver = moisHiver(this.moisEnCours);
    for (const [tuile, b] of this.batiments) {
      if (!b.produit || b.niveau <= 0) continue;
      const base = Math.round(productionNiveau(b, b.niveau)) + (b.id === "champs" ? this.moulin : 0);
      if ((hiver && !this.sansHiver && (b.id === "champs" || b.id === "pecheurs")) || (this.sansBle && b.id === "champs") || this.sansProduction) { ajoute(b.produit, "Saison sans récolte", base); continue; }
      if (this.enPause(tuile)) { ajoute(b.produit, "Régions isolées ou attaquées", base); continue; }
      const corr = (this.bataille.corruption[tuile] ?? 0) >= 50;
      const apresCorr = Math.round(productionNiveau(b, b.niveau) * (corr ? 0.5 : 1)) + (b.id === "champs" ? this.moulin : 0);
      ajoute(b.produit, "Régions corrompues", base - apresCorr);
      const ab = this.abimees?.[tuile];
      ajoute(b.produit, ab?.etat === "ruine" ? "Régions en ruine" : "Régions abîmées", apresCorr - produitAbime(apresCorr, ab, this.moisEnCours));
    }
    const p = this.production();
    for (const k of STOCKS) if (k !== "or" && k !== "population") ajoute(k, "Réserve pleine", Math.min(p[k], this.stocks[k] + p[k] - this.capacite(k)));
    return r;
  }

  production(hiverForce?: boolean): Record<Stock, number> {
    const p = Object.fromEntries(STOCKS.map((k) => [k, 0])) as Record<Stock, number>;
    // hiver (décembre à février) : les champs de blé ne produisent rien (Thomas, 2026-12-16) ; C317 : la pêche non plus (lacs gelés), l'élevage continue
    const hiver = hiverForce ?? moisHiver(this.moisEnCours);
    for (const [tuile, b] of this.batiments) {
      if (!b.produit || b.niveau <= 0 || (hiver && !this.sansHiver && (b.id === "champs" || b.id === "pecheurs")) || (this.sansBle && b.id === "champs") || this.sansProduction || this.enPause(tuile)) continue;
      // case corrompue à 50 ou plus : production divisée par deux (note troupes §1)
      p[b.produit] += produitAbime(Math.round(productionNiveau(b, b.niveau) * ((this.bataille.corruption[tuile] ?? 0) >= 50 ? 0.5 : 1)) + (b.id === "champs" ? this.moulin : 0), this.abimees?.[tuile], this.moisEnCours);
    }
    // logement (Thomas, 2026-12-18) : la population ne dépasse pas la place des Maisons ; au-delà, plus de nouveaux venus
    p.population += this.arrivees();
    // C216 (Thomas, 2026-12-19 11 h 07) : seuls les habitants logés paient l'impôt
    p.or += Math.floor((Math.min(this.stocks.population, this.logement()) / 5) * IMPOTS[this.impot].or) + OR_PAR_MAISON * this.base.maisons;
    // tribut des terres (fiche rythme, Thomas 2026-12-18)
    p.or += TRIBUT_CASE * (this.casesPossedees ?? 0) + TRIBUT_BATIMENT * (this.casesBaties ?? 0);
    return p;
  }

  /** C591 : production du mois par type de bâtiment (même calcul que production()), avec leur nombre. */
  productionParBatiment(): Record<Stock, { id: string; n: number; v: number }[]> {
    const r = Object.fromEntries(STOCKS.map((k) => [k, [] as { id: string; n: number; v: number }[]])) as Record<Stock, { id: string; n: number; v: number }[]>;
    const hiver = moisHiver(this.moisEnCours);
    for (const [tuile, b] of this.batiments) {
      if (!b.produit || b.niveau <= 0) continue;
      let x = r[b.produit].find((y) => y.id === b.id);
      if (!x) r[b.produit].push((x = { id: b.id, n: 0, v: 0 }));
      x.n++;
      if ((hiver && !this.sansHiver && (b.id === "champs" || b.id === "pecheurs")) || (this.sansBle && b.id === "champs") || this.sansProduction || this.enPause(tuile)) continue;
      x.v += produitAbime(Math.round(productionNiveau(b, b.niveau) * ((this.bataille.corruption[tuile] ?? 0) >= 50 ? 0.5 : 1)) + (b.id === "champs" ? this.moulin : 0), this.abimees?.[tuile], this.moisEnCours);
    }
    return r;
  }

  /** C218 (Thomas, 2026-12-19 11 h 20) : d'où viennent l'or et les habitants chaque mois, poste par poste. */
  sources(): { or: { poste: string; v: number }[]; population: { poste: string; v: number }[] } {
    const loges = Math.min(this.stocks.population, this.logement());
    const or = [
      { poste: "Impôt des habitants logés", v: Math.floor((loges / 5) * IMPOTS[this.impot].or) },
      { poste: "Loyers des Maisons", v: OR_PAR_MAISON * this.base.maisons },
      { poste: "Tribut des terres", v: TRIBUT_CASE * (this.casesPossedees ?? 0) },
      { poste: "Tribut des bâtiments", v: TRIBUT_BATIMENT * (this.casesBaties ?? 0) },
    ];
    // bâtiments qui rapportent de l'or ou des habitants (même calcul que production())
    const hiver = moisHiver(this.moisEnCours);
    const parBat = new Map<string, { k: "or" | "population"; v: number }>();
    for (const [tuile, bt] of this.batiments) {
      if ((bt.produit !== "or" && bt.produit !== "population") || bt.niveau <= 0 || (hiver && !this.sansHiver && (bt.id === "champs" || bt.id === "pecheurs")) || this.sansProduction || this.enPause(tuile)) continue;
      const v = Math.round(productionNiveau(bt, bt.niveau) * ((this.bataille.corruption[tuile] ?? 0) >= 50 ? 0.5 : 1));
      const x = parBat.get(bt.id) ?? { k: bt.produit, v: 0 };
      x.v += v;
      parBat.set(bt.id, x);
    }
    const nomBat = (id: string) => id === "citadelle" ? "Revenus de la citadelle" : Object.values(BATIMENT_RESSOURCE).find((b) => b.id === id)?.nom ?? id;
    for (const [id, x] of parBat) if (x.k === "or") or.push({ poste: nomBat(id), v: x.v });
    const arrivees = this.arrivees();
    const population = [{ poste: "Nouveaux venus", v: arrivees }];
    for (const [id, x] of parBat) if (x.k === "population") population.push({ poste: nomBat(id), v: x.v });
    const dep = this.departs();
    return { or: or.filter((x) => x.v > 0), population: [...population.filter((x) => x.v > 0), ...(dep > 0 ? [{ poste: "Départs (Terreur)", v: -dep }] : [])] };
  }

  /**
   * C357 (Thomas, 2026-12-20 10 h 37, carte 10 h 52) : de septembre à février, la nourriture ou le bois ne tiendra pas jusqu'à
   * la fin de l'hiver au rythme actuel (production d'hiver sans champs ni pêche) : un flocon clignote sur la ressource.
   */
  manqueHiver(): Set<Stock> {
    const r = new Set<Stock>();
    if (this.sansHiver) return r;
    const m = ((this.moisEnCours % 12) + 12) % 12;
    const suite = [8, 9, 10, 11, 0, 1, ...(moisHiver(2) ? [2] : [])];
    const reste = suite.indexOf(m);
    if (reste < 0) return r;
    const pE = this.production(false), pH = this.production(true), c = this.consommation();
    for (const k of ["nourriture", "bois"] as Stock[]) {
      let v = this.stocks[k];
      for (const mm of suite.slice(reste)) v += (moisHiver(mm) ? pH[k] : pE[k]) - c[k];
      if (v < 0) r.add(k);
    }
    return r;
  }

  /** C363 (Thomas, 2026-12-20 10 h 45) : nouveaux venus du mois ; en hiver, les gens emménagent mal (un seul par mois). */
  arrivees(): number {
    const hiver = !this.sansHiver && moisHiver(this.moisEnCours);
    // variateur « Les portes ouvertes » (D392) : 2 puis 1 habitant un mois sur deux, et il en vient même en hiver
    if (this.regle("portes_ouvertes")) return hiver ? PORTES_OUVERTES.hiver : this.moisEnCours % 2 === 0 ? PORTES_OUVERTES.pair : PORTES_OUVERTES.impair;
    // D41 (Thomas, 2026-12-23 21 h 36) : hors mission 1, 1 habitant par mois, place ou pas, personne en hiver ;
    // ni bonus des greniers (« pas lisible »), ni coupure après une famine ou en Terreur (« Non »)
    if (this.mode === "libre" || !MISSIONS_PLAFONNEES.includes(this.mission)) return hiver ? ARRIVEES_HIVER_SANS_PLACE : ARRIVEES_SANS_PLACE;
    // mission 1 : règle d'avant (C459), seulement s'il reste de la place
    if (this.famineMoisPrec || this.peur >= CROISSANCE.terreur) return 0;
    const plein = this.stocks.nourriture >= CROISSANCE.greniersPleins * this.capacite("nourriture") ? CROISSANCE.arriveeGreniers : 0;
    return Math.max(0, Math.min((hiver ? 1 : ARRIVEES_PAR_MOIS) + plein, this.logement() - this.stocks.population));
  }
  /** C459 : habitants qui partiront ce mois-ci (Terreur), jamais sous 1 habitant. */
  departs(): number {
    return this.peur >= CROISSANCE.terreur ? Math.max(0, Math.min(CROISSANCE.departsTerreur, Math.floor(this.stocks.population) - 1)) : 0;
  }

  /** Habitants que la citadelle peut loger : 20 au départ, plus 30 par niveau de Maisons. */
  /** Niveau de la recherche Urbanisme (D75) : +3 places par niveau de Maisons et par niveau d'Urbanisme. */
  urbanisme = 0;

  logement(): number {
    return LOGEMENT_BASE + (LOGEMENT_PAR_MAISON + 3 * this.urbanisme) * (this.base.maisons ?? 0);
  }

  /** Consommation demandée par mois de chaque ressource. */
  consommation(): Record<Stock, number> {
    const c = Object.fromEntries(STOCKS.map((k) => [k, 0])) as Record<Stock, number>;
    c.nourriture = Math.ceil(this.stocks.population * MANGE_PAR_HABITANT);
    c.bois = BOIS_CITADELLE + BOIS_PAR_MAISON * Math.max(0, this.base.maisons - 1); // le camp (Maisons I) ne se chauffe pas à part
    if (this.regle("feu_faim")) c.bois += BOIS_PAR_BRASERO * this.braseros.length;
    const ent = this.entretien();
    c.or += ent.or ?? 0;
    c.nourriture += ent.nourriture ?? 0;
    c.bois += ent.bois ?? 0;
    return c;
  }

  /** D454 : l'escouade du Capitaine ne coûte rien avant l'âge II, ni pendant les premiers mois. */
  sansSolde(e: Escouade): boolean {
    return !!e.offerte && (this.age < 2 || this.moisEnCours < this.soldeOfferteJusqua);
  }

  /** D454 : reste-t-il un geste offert de cette sorte ? */
  offert(sorte: keyof Offres): boolean {
    return (this.offres?.[sorte] ?? 0) > 0;
  }

  /** Entretien mensuel de toutes les escouades (solde et vivres), selon leur rang. */
  entretien(): Prix {
    const u = ENTRETIEN_ESCOUADE[Math.min(2, Math.max(0, this.rangMilitaire))];
    const n = this.escouades.filter((e) => !e.mort && !this.sansSolde(e)).length, d = this.escouadesDehorsHiver(); // D27 : les morts relevés sont sans entretien
    const p: Prix = { or: (u.or ?? 0) * n, nourriture: (u.nourriture ?? 0) * n + HIVER_DEHORS.nourriture * d + DEHORS_ESCOUADE.nourriture * this.escouadesDehors() };
    if (d) p.bois = HIVER_DEHORS.bois * d;
    return p;
  }
  /**
   * D138 (Thomas, 2026-12-26 : « les soldats hors frontières en hiver consomment plus de bois et de nourriture, avec
   * picto ») : escouades hors de nos régions pendant un mois d'hiver. Jeu.horsFrontieres est posé par main.ts.
   */
  escouadesDehorsHiver(): number {
    if (this.sansHiver || !moisHiver(this.moisEnCours) || !Jeu.horsFrontieres) return 0;
    return this.escouades.filter((e) => !e.mort && Jeu.horsFrontieres!(e.vers ?? e.tuile)).length;
  }
  /** D262 : escouades hors de nos régions, en toute saison. */
  escouadesDehors(): number {
    if (!Jeu.horsFrontieres) return 0;
    return this.escouades.filter((e) => !e.mort && Jeu.horsFrontieres!(e.vers ?? e.tuile)).length;
  }
  static horsFrontieres: ((tuile: number) => boolean) | null = null;

  /** C1 : la nourriture se gâte-t-elle dans cette partie (mission 3 et plus, partie libre) ? Réglé au chargement. */
  gateeActive = false;
  /** C1 : au moins un jour de forte pluie ce mois-ci (la météo le note jour par jour). */
  pluieForteMois = false;
  /** C1 : nourriture gâtée le mois dernier (l'événement « Le grain des réserves » le lit). */
  gateeMois = 0;
  /** C1 : nourriture gâtée depuis le début de la partie. */
  gateeTotal = 0;

  /** C1 : nourriture qui se gâte ce mois-ci, selon le remplissage de la réserve et la pluie. */
  nourritureGatee(): number {
    return this.perteReserve("nourriture", GATEE_PART, GATEE_PLUIE);
  }

  /** Bois qui pourrit ce mois-ci : même règle que la nourriture, plus lente (Thomas, 2026-12-20). */
  boisPourri(): number {
    return this.perteReserve("bois", POURRI_BOIS_PART, POURRI_BOIS_PLUIE);
  }

  /** Perte d'une réserve trop pleine (part de ce qui dépasse le seuil) ou mouillée par une forte pluie (part du tout). */
  private perteReserve(k: Stock, part: number, pluie: number): number {
    if (!this.gateeActive) return 0;
    const n = this.stocks[k];
    const seuil = GATEE_SEUIL * this.capacite(k);
    let g = n > seuil ? Math.ceil(part * (n - seuil)) : 0;
    if (this.pluieForteMois && n > 0) g += Math.ceil(pluie * n);
    return Math.min(n, g);
  }

  /** Famine : le mois prochain, la nourriture ne suffira pas (stock + production < consommation). */
  famine(): boolean {
    return this.stocks.nourriture + this.production().nourriture < this.consommation().nourriture;
  }

  /** Un mois passe : production, consommation, manques (la faim tue et fait peur), stocks plafonnés. */
  private unMois(): void {
    const prod = this.production();
    const impot = Math.floor((Math.min(this.stocks.population, this.logement()) / 5) * IMPOTS[this.impot].or);
    this.nourrirBraseros(prod.bois);
    const conso = this.consommation();
    const mois = {} as Record<Stock, Mois>;
    const bilan: Bilan = { morts: 0, peur: 0, arrivees: prod.population, plein: this.stocks.population >= this.logement() };
    for (const k of STOCKS) {
      const dispo = this.stocks[k] + prod[k];
      const manque = Math.max(0, conso[k] - dispo);
      // D71 (Thomas, 2026-12-24 16 h 33) : une réserve remplie au-delà de sa place par un gain (quête, événement, caisse)
      // le garde ; la production, elle, s'arrête tant qu'on est au-dessus : seul le mois consommé fait redescendre
      const cap = this.capacite(k), avantMois = this.stocks[k];
      const plafonne = Math.min(cap, dispo - conso[k] + manque);
      this.stocks[k] = avantMois > cap ? Math.max(plafonne, avantMois - conso[k]) : plafonne;
      mois[k] = { stock: this.stocks[k], prod: prod[k], conso: conso[k], manque };
    }
    // C1 (fil santé, Thomas 2026-12-20) : une réserve trop pleine, ou une forte pluie, gâte une part de la nourriture
    const gatee = this.nourritureGatee();
    if (gatee > 0) {
      this.stocks.nourriture -= gatee;
      mois.nourriture.stock = this.stocks.nourriture;
      bilan.gatee = gatee;
      this.noter("Nourriture gâtée", { nourriture: gatee });
    }
    const pourri = this.boisPourri();
    if (pourri > 0) {
      this.stocks.bois -= pourri;
      mois.bois.stock = this.stocks.bois;
      bilan.pourri = pourri;
      this.noter("Bois pourri", { bois: pourri });
    }
    this.gateeMois = gatee;
    this.gateeTotal += gatee;
    this.pluieForteMois = false;
    // C147 (Thomas, 2026-12-18) : ce qui est mangé, brûlé ou payé chaque mois est une dépense (animation douce), pas une perte
    Jeu.quandDepense?.(Object.fromEntries(STOCKS.filter((k) => k !== "population").map((k) => [k, Math.max(0, conso[k] - mois[k].manque)])) as Prix);
    for (const k of STOCKS) {
      const n = Math.round(Math.max(0, conso[k] - mois[k].manque));
      if (k !== "population" && n > 0) this.consoCitadelle.push({ stock: k, n });
    }
    // consommation du mois, par poste
    const ent = this.entretien();
    if (conso.nourriture) this.noter("Repas des habitants", { nourriture: Math.max(0, conso.nourriture - (ent.nourriture ?? 0) - mois.nourriture.manque) });
    if (ent.or || ent.nourriture) this.noter("Entretien des escouades", { or: Math.max(0, (ent.or ?? 0) - mois.or.manque), nourriture: ent.nourriture ?? 0, ...(ent.bois ? { bois: ent.bois } : {}) });
    // solde impayée : la milice gronde
    if (mois.or.manque > 0 && ent.or) this.influence.miliciens = Math.min(100, this.influence.miliciens + 3);
    const chauffe = conso.bois - (ent.bois ?? 0) - mois.bois.manque;
    if (chauffe > 0) {
      const cit = Math.min(chauffe, BOIS_CITADELLE);
      this.noter("Feux de la citadelle", { bois: cit });
      if (chauffe - cit > 0) this.noter("Feux des maisons", { bois: chauffe - cit });
    }
    this.depensesHist.push(this.depenses);
    if (this.depensesHist.length > 12) this.depensesHist.shift();
    this.depenses = {};
    // la faim : un habitant meurt pour 2 rations manquantes ; le froid et la faim font peur
    if (mois.nourriture.manque > 0) {
      bilan.morts = Math.min(this.stocks.population, Math.ceil(mois.nourriture.manque / 2));
      this.stocks.population -= bilan.morts;
      mois.population.stock = this.stocks.population;
      bilan.peur += Math.min(12, 2 + bilan.morts);
      this.effrayer(Math.min(12, 2 + bilan.morts), "Manque de nourriture");
    }
    if (mois.bois.manque > 0) {
      bilan.peur += 2;
      this.effrayer(2, "Manque de bois");
    }
    // C214 (2026-12-19) remplacé par D41 (Thomas, 2026-12-23 21 h 36 : « Juste impot ») : les sans-logis ne paient pas l'impôt, sans Peur
    const sansLogis = Math.max(0, this.stocks.population - this.logement());
    // C226 (Thomas, 2026-12-19 11 h 31) : en hiver, dormir dehors tue (un sur trois chaque mois, au moins un)
    const hiverIci = !this.sansHiver && moisHiver(this.moisEnCours);
    if (sansLogis > 0 && hiverIci) {
      const froid = Math.min(sansLogis, Math.max(1, Math.ceil(sansLogis / 3)));
      // D41 : Thomas garde la mort par le froid (2026-12-23 21 h 36 : « on garde la mécanique des morts »)
      this.stocks.population -= froid;
      bilan.morts += froid;
      bilan.froid = froid;
    }
    // C459 : en Terreur, des familles fuient la citadelle (jamais sous 1 habitant) ; la famine coupe les arrivées du mois suivant
    const dep = this.departs();
    if (dep > 0) {
      this.stocks.population -= dep;
      mois.population.stock = this.stocks.population;
      bilan.departs = dep;
    }
    this.famineMoisPrec = mois.nourriture.manque > 0;
    // C234 (Thomas, 2026-12-19 10 h 53) : la mort des villageois (faim ou froid) fait monter le Clergé, +1 par mort
    if (bilan.morts > 0) this.influence.clerge = Math.min(100, this.influence.clerge + bilan.morts);
    // impôts : l'Aristocratie et la Peur montent avec le cran
    this.faits.impots += impot;
    const im = IMPOTS[this.impot];
    this.influence.aristocrates = Math.min(100, this.influence.aristocrates + im.aristocrates);
    // audit D42 (2026-12-24) : au-dessus de 50, chaque faction se calme de 1 par mois
    for (const f of ["aristocrates", "miliciens", "clerge"] as const) {
      const v = this.influence[f];
      if (v > INFLUENCE_DECLIN.seuil) this.influence[f] = Math.max(INFLUENCE_DECLIN.seuil, v - INFLUENCE_DECLIN.parMois);
    }
    bilan.peur += im.peur;
    this.effrayer(im.peur, "Impôts");
    this.peurHist.push(this.peurPostes);
    if (this.peurHist.length > 12) this.peurHist.shift();
    this.peurPostes = {};
    this.historique.push(mois);
    for (const k of STOCKS) this.releves.produit[k] = (this.releves.produit[k] ?? 0) + (mois[k]?.prod ?? 0);
    if (this.historique.length > 36) this.historique.shift();
    this.bilans.push(bilan);
  }

  /**
   * La nuit d'une lune (année 0 = 1re année) fait monter la peur : lune de sang de plus en plus forte avec les années,
   * pleine lune ordinaire d'un cran à partir de la 2e année (réglages dans data/seuils).
   */
  subir(evt: "luneDeSang" | "pleineLune", annee = 0): void {
    if (evt === "luneDeSang") {
      const m = MULT_LUNE_SANG[Math.min(annee, MULT_LUNE_SANG.length - 1)];
      this.effrayer(Math.round(PEUR_LUNE_SANG * m), "Lunes de sang");
    } else if (annee >= PLEINE_LUNE_DES) this.effrayer(PEUR_PLEINE_LUNE, "Pleine lune");
  }

  /**
   * Ce qui fait bouger la Peur, par cause (Thomas, 2026-12-17 : « quand j'ouvre l'encart de peur, je dois voir ce qui
   * affecte négativement, par exemple le manque de bois ou de nourriture »). Mois en cours + 12 derniers mois.
   */
  peurPostes: Record<string, number> = {};
  peurHist: Record<string, number>[] = [];
  effrayer(v: number, cause: string): void {
    if (!v) return;
    this.peur = Math.max(0, Math.min(100, this.peur + v));
    this.peurPostes[cause] = (this.peurPostes[cause] ?? 0) + v;
  }
  /** Total par cause sur les 12 derniers mois et le mois en cours, du plus lourd au plus léger. */
  causesPeur(): { cause: string; v: number }[] {
    const t: Record<string, number> = {};
    for (const m of [...this.peurHist, this.peurPostes]) for (const [c, v] of Object.entries(m)) t[c] = (t[c] ?? 0) + v;
    return Object.entries(t)
      .map(([cause, v]) => ({ cause, v }))
      .filter((x) => Math.abs(x.v) >= 0.5)
      .sort((a, b) => b.v - a.v);
  }

  peutPayer(p: Prix): boolean {
    if (this.infini) return true;
    return STOCKS.every((k) => (p[k] ?? 0) <= this.stocks[k]);
  }

  /** Prévient l'interface d'une dépense voulue (construction, recherche…), pour l'animer autrement qu'une perte. */
  static quandDepense: ((p: Prix) => void) | null = null;

  payer(p: Prix, poste = "Autres dépenses"): boolean {
    if (!this.peutPayer(p)) return false;
    if (this.infini) return true;
    for (const k of STOCKS) this.stocks[k] -= p[k] ?? 0;
    this.noter(poste, p);
    Jeu.quandDepense?.(p);
    return true;
  }

  /**
   * Foyers de dépenses (Thomas, 2026-12-17 : « comprendre ce qui consomme ») : ce qui sort de chaque ressource, par
   * poste, mois par mois (12 mois gardés).
   */
  depenses: Record<string, Prix> = {};
  depensesHist: Record<string, Prix>[] = [];
  noter(poste: string, p: Prix): void {
    const d = (this.depenses[poste] ??= {});
    for (const k of STOCKS) if (p[k]) d[k] = (d[k] ?? 0) + p[k]!;
  }
  /** Dépenses des 12 derniers mois (mois en cours compris), par ressource puis par poste, du plus gros au plus petit. */
  depensesAn(): Record<Stock, { poste: string; v: number }[]> {
    const out = Object.fromEntries(STOCKS.map((k) => [k, [] as { poste: string; v: number }[]])) as Record<Stock, { poste: string; v: number }[]>;
    for (const m of [...this.depensesHist.slice(-11), this.depenses]) {
      for (const [poste, p] of Object.entries(m)) {
        for (const k of STOCKS) {
          if (!p[k]) continue;
          const e = out[k].find((x) => x.poste === poste);
          if (e) e.v += p[k]!;
          else out[k].push({ poste, v: p[k]! });
        }
      }
    }
    for (const k of STOCKS) out[k] = out[k].filter((x) => x.v > 0.5).sort((a, b) => b.v - a.v);
    return out;
  }

  chantierSur(tuile: number): Chantier | undefined {
    return this.chantiers.find((c) => c.tuile === tuile);
  }

  /** Case de la citadelle et nombre d'artisans (Deuxième artisan à l'âge III) : donnés par la carte et l'arbre. */
  tuileCitadelle = -1;
  artisans = 1;
  /** Pisteurs (âge III) : explorations menées en même temps. Recalculé depuis l'arbre, donc absent des sauvegardes = 1. */
  pisteurs = 1;

  /**
   * Chantiers qu'une case peut encore accueillir : un par case, sauf la citadelle qui en mène un par artisan
   * (Thomas, 2026-12-19 16 h 35 : « un artisan supplémentaire pour avoir 2 chantiers en même temps »).
   */
  placesLibres(tuile: number): number {
    const max = tuile === this.tuileCitadelle ? Math.max(1, this.artisans) : 1;
    // audit D42 : la levée d'une escouade n'occupe pas la place d'un chantier
    return max - this.chantiers.filter((c) => c.tuile === tuile && c.type !== "escouade").length;
  }

  /** Une seule exploration à la fois (Thomas, 2026-12-16). */
  explorationEnCours(type: TypeChantier = "decouverte"): boolean {
    return this.chantiers.some((c) => c.type === type);
  }

  /** Jour où la dernière exploration achetée se termine (file d'attente des explorations). */
  finExplorations(jour: number, type: TypeChantier = "decouverte"): number {
    return this.chantiers.filter((c) => c.type === type).reduce((m, c) => Math.max(m, c.debut + c.duree), jour);
  }

  /** Pisteurs : avec n explorations en parallèle, la suivante part quand une des n places se libère (file dans l'ordre). */
  debutParallele(jour: number, type: TypeChantier, n: number): number {
    const fins = this.chantiers.filter((c) => c.type === type).map((c) => c.debut + c.duree).sort((a, b) => b - a);
    return fins.length >= n ? Math.max(jour, fins[n - 1]) : jour;
  }

  /** Une exploration achetée qui attend son tour. */
  enAttente(c: Chantier, jour: number): boolean {
    return (c.type === "decouverte" || c.type === "prise") && c.debut > jour;
  }

  lancer(c: Chantier, prix: Prix): boolean {
    const POSTE: Record<string, string> = { decouverte: "Explorations", prise: "Revendications", construction: "Constructions", escouade: "Escouades" };
    if ((c.type !== "escouade" && this.placesLibres(c.tuile) <= 0) || !this.payer(prix, POSTE[c.type] ?? "Constructions")) return false;
    // file d'attente (Thomas, 2026-12-16) : une exploration achetée pendant une autre démarre quand la précédente finit
    // pareil pour les revendications (Thomas, 2026-12-16 soir) : une seule à la fois, les autres attendent
    if (c.type === "decouverte" && this.pisteurs > 1) c.debut = this.debutParallele(c.debut, c.type, this.pisteurs);
    else if (c.type === "decouverte" || c.type === "prise") c.debut = this.finExplorations(c.debut, c.type);
    c.prix = { ...prix };
    if ((c.type === "prise" || c.type === "tour" || c.type === "brasero") && this.offert(c.type)) { c.offert = true; this.offres![c.type]!--; }
    this.chantiers.push(c);
    return true;
  }

  /**
   * Annule une exploration ou une revendication (petite croix, Thomas 2026-12-16) : l'or est rendu et la file
   * d'attente avance d'autant.
   */
  annuler(c: Chantier, jour: number, prixDefaut: Prix = {}): void {
    const i = this.chantiers.indexOf(c);
    if (i < 0) return;
    this.chantiers.splice(i, 1);
    if (c.offert && this.offres && (c.type === "prise" || c.type === "tour" || c.type === "brasero")) this.offres[c.type] = (this.offres[c.type] ?? 0) + 1;
    // tout chantier s'annule désormais, constructions et escouades comprises (Thomas, 2026-12-17 20 h 09)
    const prix = c.prix ?? prixDefaut;
    const POSTE: Record<string, string> = { decouverte: "Explorations", prise: "Revendications", construction: "Constructions", escouade: "Escouades" };
    for (const k of STOCKS) if (prix[k]) this.stocks[k] += prix[k]!;
    this.noter(POSTE[c.type] ?? "Constructions", Object.fromEntries(STOCKS.filter((k) => prix[k]).map((k) => [k, -prix[k]!])));
    const places = c.type === "decouverte" ? Math.max(1, this.pisteurs) : 1;
    const fins: number[] = [];
    for (const x of this.chantiers.filter((y) => y.type === c.type).sort((a, b) => a.debut - b.debut)) {
      if (x.debut > jour) {
        fins.sort((a, b) => b - a);
        x.debut = fins.length >= places ? Math.max(jour, fins[places - 1]) : jour;
      }
      fins.push(x.debut + x.duree);
    }
  }

  /** Avancement d'un chantier (0 à 1) au jour donné. */
  progres(c: Chantier, jour: number): number {
    return Math.min(1, Math.max(0, (jour - c.debut) / c.duree));
  }

  /** Scénario (s01) : événements déjà joués, suites programmées, objectif en cours, compteurs. */
  evenementsFaits: string[] = [];
  /** Événement critique en attente au-dessus de la citadelle (losange rouge, choix C de Thomas, 2026-12-17). */
  alerteEvt: { id: string; sur: string; debut: number; duree: number; /** D201 : région où il est posé ; absente = la citadelle. */ region?: number } | null = null;
  /** D201 : dernière région qui a porté un événement, pour en changer. */
  derniereRegionEvt?: number;
  /** Audit 23/12 : événement obligatoire ouvert, pas encore choisi (rouvert au chargement). */
  evtEnCours?: { id: string; sur: string };
  suites: { id: string; jour: number }[] = [];
  objectif = 0;
  explorations = 0;
  /** Bâtiments et tours construits (les améliorations ne comptent pas). */
  construits = 0;
  /** Succès gagnés, posés à la fin de la partie. */
  succesGagnes?: SuccesGagne[];
  /** Score caché de la partie finie, et ce à quoi il se compare. */
  note?: { cle: string; score: number };
  debutPartie = 165;
  luneSang = 0;
  victoire = false;

  /** Expéditions de prospection en cours : la ressource rapportée à leur retour. */
  /** s04 rév. 19 : audiences répétables (jour de la dernière, rang dans le tour de rôle). */
  repetJour?: number;
  repetIndex = 0;
  /** s05 rév. 9 : attaques garanties (jour de la dernière bande, cases perdues + reprises au départ). */
  garanties?: Record<string, { jour: number; perdues: number }>;
  /** C449 : la case visée par l'incendie mis en scène (mission 5), que l'objectif « reprendre » montre. */
  incendieVise?: number;
  /** s05 rév. 40 feu_limite : seule cette case peut prendre feu pendant l'attaque à torches. */
  feuLimite?: number;
  /** C475 : cases en cendres, avec le jour où le feu a tout détruit. */
  cendres?: Record<number, number>;
  /** C571 : niveau du bâtiment détruit par le feu, pour dessiner sa ruine jusqu'au début de la reconstruction. */
  ruines?: Record<number, number>;
  /** Cases d'eau sous un pont découvertes seulement à l'affichage (rives découvertes), jamais comptées comme explorées. */
  chenaux?: number[];
  /** C452 : jour de la dernière fenêtre d'événement ouverte (hors lunes de sang). */
  derniereFenetre?: number;
  /** C507 : graine du metteur en scène (graine de la partie libre, ou du scénario de campagne et de sa révision). */
  graineMetteur?: number;
  /** C507 : calendrier bâti au lancement par le metteur en scène (scénario avec champ « metteur »). */
  calendrier?: import("../sim/metteur").Calendrier;
  /** C507 : réserve de la dernière fenêtre ouverte par le metteur, et aides reçues dans la partie. */
  metteurReserve?: string;
  aidesRecues?: string[];
  /** C507 : difficulté (déplace seulement les seuils d'aide) et partie classée (aide coupée). */
  difficulte?: "douce" | "normale" | "rude";
  classee?: boolean;
  /** C463 : crânes abattus au début de l'objectif en cours (mesure « ennemis_elimines »). */
  cranesAuDebut?: number;
  /** Choix durs (2026-12-22) : lignes de la cloche à venir, jour tiré à la graine ; gardées dans la sauvegarde. */
  echos?: { jour: number; titre: string; texte: string; /** D114 : événement et option d'origine, pour la fenêtre « Conséquence ». */ ev?: string; o?: number; ecran?: boolean; /** D343 : issue d'un choix « ? », à montrer dans tous les modes. */ tiree?: boolean; proche?: boolean; perte_pct?: Record<string, number>; effets?: { a?: number; m?: number; c?: number; p?: number }; gain?: Record<string, number>; morts?: number; /** D425 : force du camp de brigands (+1, −1), ou « rend » : il se vide sans assaut. */ camp?: number | "rend"; maladie?: EffetMaladie }[];
  /** s05 rév. 54 : bandes détruites (toutes, par famille) à l'ouverture de l'objectif en cours. */
  /** D243 : taxes déjà levées quand l'objectif en cours s'est ouvert. */
  impotsAuDebut?: number;
  detruitesAuDebut?: { total: number; fam: Partial<Record<string, number>> };
  /** s05 rév. 54 : vagues finales (une bande à la fois) : bande en vie, jour de la mort de la précédente, cases de sortie. */
  vagueFin?: { /** D468 : assauts déjà partis, bandes vivantes des assauts, alerte du grain déjà dite. */ assauts?: number; bandes?: number[]; grain?: boolean; bande?: number; mort?: number; sortie?: number; sorties: number[]; /** D172 : jour du prochain réveil d'une bande endormie. */ reveil?: number; /** D178 : l'alerte « chassez les dernières bandes » est passée. */ dite?: boolean };
  /** C467 : liste des objectifs de la mission au début de la partie ; si le scénario l'a changée, la sauvegarde repart de zéro. */
  idsObjectifs?: string;
  /** D87 : plus grand numéro de bande déjà compté (chaque nouvelle bande ennemie fait monter la Peur de 1). */
  derniereBande?: number;
  /** D135 : bande à abattre de l'objectif en cours, restée cachée et immobile : [id, région, depuis le jour]. */
  hordeCachee?: [number, number, number];
  /** C462 : lunes de sang écrites par le scénario déjà passées (quand le calendrier continue à côté). */
  lunesEcrites?: number;
  /** D219 : jour où la Lune Noire s'est levée ; il ne bouge plus ensuite. */
  noireLevee?: number;
  expeditions: { stock: Stock; gain: number; debut: number; fin: number; /** C326 : case où la caisse sera trouvée, choisie au départ. */ tuile?: number; leurres?: number[] }[] = [];
  /** C219 (Thomas, 2026-12-19 11 h 20) : caisses rapportées par la prospection, posées sur la carte, à ramasser. */
  caisses: { stock: Stock; gain: number; x: number; y: number; /** C312 : posée sur cette case (trouvaille d'exploration). */ tuile?: number; explo?: boolean; /** C539 : butin d'une bande vaincue */ butin?: boolean; /** C335 : jour de pose */ pose?: number; clignote?: boolean }[] = [];
  /** Retours d'expédition depuis la dernière lecture (pour l'affichage). */
  retours: { stock: Stock; gain: number }[] = [];

  /** Ramasse une caisse : ce qu'elle contient entre au stock (dans la limite de la place). */
  ramasser(i: number): { stock: Stock; gain: number } | null {
    const c = this.caisses[i];
    if (!c) return null;
    this.caisses.splice(i, 1);
    const avant = this.stocks[c.stock];
    // D71 : un gain trouvé peut dépasser la place de la réserve
    this.stocks[c.stock] = avant + c.gain;
    if (!c.butin) this.faits.trouvees++;
    return { stock: c.stock, gain: Math.round(this.stocks[c.stock] - avant) };
  }

  /** Fait avancer la partie au jour donné ; rend les chantiers terminés. Chaque mois : production et impôt. */
  avance(jour: number): Chantier[] {
    this.jourCourant = jour;
    // C335 : une caisse d'exploration reste 3 mois, clignote le dernier, puis disparaît
    this.caisses = this.caisses.filter((c) => !c.explo || c.pose === undefined || jour < c.pose + CAISSES.dureeJours);
    for (const c of this.caisses) if (c.explo && c.pose !== undefined) c.clignote = jour >= c.pose + CAISSES.dureeJours - CAISSES.clignoteJours;
    // la prospection ne remplit plus le stock d'elle-même : elle laisse une caisse sur la carte (C219)
    for (const x of this.expeditions.filter((x) => jour >= x.fin)) this.caisses.push({ stock: x.stock, gain: x.gain, x: NaN, y: NaN, tuile: x.tuile });
    this.expeditions = this.expeditions.filter((x) => jour < x.fin);
    // enceintes offertes avec l'âge (Thomas, 2026-12-19 16 h 43) ; jamais de recul (missions qui partent plus haut)
    this.base.citadelle = Math.max(this.base.citadelle ?? 1, CITADELLE_PAR_AGE[Math.min(5, this.age)]);
    const finis = this.chantiers.filter((c) => jour >= c.debut + c.duree);
    this.chantiers = this.chantiers.filter((c) => jour < c.debut + c.duree);
    for (const c of finis) {
      if (c.type === "tour" || (c.type === "construction" && (c.niveau ?? 1) === 1)) this.construits++;
      if (c.type === "construction" && c.niveau === 3) this.faits.niveau3++;
      if (c.type === "construction" && c.batiment && c.batiment in this.base) {
        this.base[c.batiment] = c.niveau ?? 1;
        this.influence.aristocrates = Math.min(100, this.influence.aristocrates + 2);
      } else if (c.type === "construction" && c.batiment) {
        const prod = this.batiments.get(c.tuile)?.produit ?? null;
        this.batiments.set(c.tuile, { id: c.batiment, niveau: c.niveau ?? 1, produit: prod });
        this.influence.aristocrates = Math.min(100, this.influence.aristocrates + 2);
      }
      if (c.type === "reparation") delete this.abimees?.[c.tuile];
      if (c.type === "tour" && !(this.tours ??= []).includes(c.tuile)) {
        this.tours.push(c.tuile);
        this.influence.miliciens = Math.min(100, this.influence.miliciens + 1);
      }
      if (c.type === "etage") {
        this.etages = (this.etages ?? 0) + 1;
        if (c.appelle) this.suites.push({ id: c.appelle, jour });
      }
      if (c.type === "brasero" && !this.braseros.includes(c.tuile)) {
        this.braseros.push(c.tuile);
        this.influence.miliciens = Math.min(100, this.influence.miliciens + 1);
        this.effrayer(-PEUR_BRASERO, "Braseros");
        (this.peurRecul ??= []).push({ tuile: c.tuile, v: PEUR_BRASERO });
      }
      if (c.type === "escouade") {
        this.faits.escouades++;
        this.escouades.push({ id: this.prochaineEscouade++, tuile: c.tuile });
        this.influence.miliciens = Math.min(100, this.influence.miliciens + 2);
      }
      if (c.type === "decouverte") {
        this.explorations++;
        const t = this.trouvaille(c.tuile);
        if (t.gain > 0) this.retours.push(t);
      }
      if (c.type === "prise") { this.influence.miliciens = Math.min(100, this.influence.miliciens + 3); this.annexions++; }
      // C360 (Thomas, 2026-12-20 10 h 40) : toutes les N cases explorées ou annexées, les terres s'ouvrent et la Peur recule
      if (c.type === "decouverte" || c.type === "prise") {
        const palier = Math.floor((this.explorations + this.annexions) / PALIER_TERRES);
        if (palier > this.paliersTerres) {
          this.paliersTerres = palier;
          this.effrayer(-PEUR_PALIER_TERRES, "Terres ouvertes");
          this.terresAnnonces.push(this.explorations + this.annexions);
          (this.peurRecul ??= []).push({ tuile: c.tuile, v: PEUR_PALIER_TERRES });
        }
      }
    }
    for (const e of this.escouades) {
      if (e.vers !== undefined && e.arrivee !== undefined && jour >= e.arrivee) {
        e.tuile = e.vers;
        if (e.passage) this.faits[e.passage]++;
        e.passage = undefined;
        e.vers = e.depart = e.arrivee = e.ox = e.oy = undefined;
      }
    }
    const mois = Math.floor(jour / 30);
    // « Partir en hiver » : la partie commence avant le jour 0, le mois −1 est alors un vrai mois
    if (this.dernierMois < 0 && !(this.debutPartie < 0 && mois <= 0)) this.dernierMois = mois;
    if (mois > this.dernierMois) {
      for (let m = this.dernierMois; m < mois; m++) {
        this.moisEnCours = m;
        // D288 : la citadelle montre tout l'or du mois (impôt, maisons, tribut compris), calculé comme unMois()
        const orMois = Math.round(this.production().or);
        // D292 (Thomas, 29/12 : « +1 de fer alors que mon stock était plein ») : réserve déjà pleine = production bloquée
        this.recoltesCases.push(...this.productionParCase().map((r) => r.batiment === "citadelle" && r.stock === "or" ? { ...r, n: Math.max(r.n, orMois) } :
          r.stock !== "or" && r.stock !== "population" && this.stocks[r.stock] >= this.capacite(r.stock) ? { ...r, plein: true } : r));
        this.unMois();
      }
      this.moisEnCours = mois;
      this.dernierMois = mois;
    } else if (mois < this.dernierMois) this.dernierMois = mois;
    // C260 (Thomas, 2026-12-19 15 h 14) : le mois en cours suit toujours la date, même avant le premier changement de mois
    // (sinon il restait à 0 = janvier, et les champs « dormaient » en été au début de la mission 2)
    this.moisEnCours = mois;
    return finis;
  }

  /**
   * D461 / D467 : une recherche de niveau améliore d'un coup tous les bâtiments d'un type (id du bâtiment → niveau
   * acquis). Ne baisse jamais un niveau ; un bâtiment en ruine ou en chantier suit dès qu'il est debout. Rend les régions changées.
   */
  monterLignes(niveaux: Record<string, number>): number[] {
    const changees: number[] = [];
    for (const [tuile, b] of this.batiments) {
      const n = niveaux[b.id] ?? 0;
      if (b.niveau <= 0 || b.niveau >= n) continue;
      if (n >= 3) this.faits.niveau3++;
      b.niveau = n;
      changees.push(tuile);
    }
    return changees;
  }

  /** Fixe le produit d'un bâtiment au moment de lancer sa construction (pour la production une fois fini). */
  prevoir(tuile: number, produit: Stock | null): void {
    const b = this.batiments.get(tuile);
    this.batiments.set(tuile, { id: b?.id ?? "", niveau: b?.niveau ?? 0, produit });
  }
}
