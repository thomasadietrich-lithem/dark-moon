/**
 * Combat des escouades contre les bandes ennemies (fil troupes, validé par Thomas le 2026-12-16 : « implémente »).
 * Règles : claude/BRIEF_TROUPES.md §4 (chiffres d'exemple).
 * - Chaque camp frappe toutes les 0,6 à 1 jour avec un dé caché (dégâts × dé / 3,5) ; la jauge descend par à-coups.
 * - Le sort du combat (0,75 à 1,25 par camp) n'est jamais affiché.
 * - Renforts des deux camps : toute escouade ou bande qui arrive sur la case rejoint son camp ; les dégâts reçus se
 *   répartissent au prorata des PV.
 * - Un camp à 0 PV a perdu ; une escouade vaincue meurt (son grade avec elle).
 * - Grades : bronze 30 XP, argent 80, or 160 (dégâts +5 / +10 / +15 %, PV +0 / +5 / +10 %).
 * Tout le hasard passe par Rng (graine de partie).
 */
import { Rng } from "./rng";
import { reglageBrigands, RETRANCHEE } from "../data/brigands";
import { decrocher, doitRentrer, type NouvelleBrigands } from "./brigands";
import { CRITIQUES } from "../data/critiques";
import { FORCE_CRANES } from "../data/force_bandes";
/** D417 : dégâts par membre selon les crânes (squelettes de 4 et 5 crânes plus dangereux). */
export function forceCranes(b: { famille: string; cranes: number }): number {
  return FORCE_CRANES.familles.includes(b.famille) ? FORCE_CRANES.degats[Math.max(0, Math.min(5, b.cranes))] ?? 1 : 1;
}

export type Famille = "morts" | "betes" | "brigands" | "engeance";

/** Escouades du joueur par rang (0 Milice, 1 Soldats, 2 Chevaliers). */
export const STATS_RANG = [
  { hommes: 6, pvHomme: 18, degats: 1.6, marche: 4 }, // bat aisément une bande de squelettes (Thomas, 2026-12-17 : « aisément »)
  { hommes: 10, pvHomme: 20, degats: 1.9, marche: 3.5 },
  { hommes: 15, pvHomme: 24, degats: 2.4, marche: 3 },
];
/** Bandes ennemies : membres selon la force (crânes 1 à 5). */
export const MEMBRES_CRANES = [0, 4, 6, 9, 12, 18];
export const STATS_FAMILLE: Record<Famille, { pvMembre: number; degats: number; marche: number; nom: string }> = {
  // marche = jours pour passer d'une case à l'autre (Thomas, 2026-12-16 : certaines allaient « ridiculement » vite)
  // C501 (Thomas, 2026-12-21 19 h 16 : « baisse la puissance des squelettes, ils deviennent impossibles à tuer une fois
  // en grappe ») : dégâts −20 %, PV −15 %
  morts: { pvMembre: 8.5, degats: 0.64, marche: 22, nom: "Morts-vivants" },
  betes: { pvMembre: 9, degats: 1.6, marche: 13, nom: "Bêtes" },
  brigands: { pvMembre: 11, degats: 1.1, marche: 15, nom: "Brigands" },
  engeance: { pvMembre: 20, degats: 2.2, marche: 18, nom: "Engeance de la brume" },
};
/** D441 : la bande se tient sur la région où elle est retranchée. */
export const retranchee = (b: { tuile: number; retranchee?: number }): boolean => b.retranchee !== undefined && b.retranchee === b.tuile;
/** Vie et dégâts d'un membre de cette bande : par famille, et par niveau pour les brigands (D431). */
export function statsBande(b: { famille: Famille; cranes: number }): { pvMembre: number; degats: number } {
  if (b.famille !== "brigands") return STATS_FAMILLE[b.famille];
  const n = reglageBrigands(b.cranes);
  return { pvMembre: n.pv, degats: n.degats };
}
export const GRADES = [
  { xp: 0, degats: 1, pv: 1, nom: "Recrue" },
  { xp: 30, degats: 1.05, pv: 1, nom: "Bronze" },
  { xp: 80, degats: 1.1, pv: 1.05, nom: "Argent" },
  { xp: 160, degats: 1.15, pv: 1.1, nom: "Or" },
];
export function gradeDe(xp: number): number {
  let g = 0;
  for (let i = 0; i < GRADES.length; i++) if (xp >= GRADES[i].xp) g = i;
  return g;
}

export interface Bande {
  id: number;
  famille: Famille;
  cranes: number;
  tuile: number;
  pv: number;
  pvMax: number;
  vers?: number;
  depart?: number;
  arrivee?: number;
  /**
   * But de la bande (Thomas, 2026-12-16 : « certains doivent aller directement à la citadelle, d'autres non ») :
   * citadelle = droit sur elle ; territoire = s'arrête à la première case possédée ; errance = rôde de case en case.
   */
  but?: "citadelle" | "territoire" | "errance" | "cible" | "annexer";
  /** s05 (but « case_ressource ») : la case visée quand but = « cible ». */
  cible?: number;
  /** D432 : elle vise la charrette escortée ; sa cible la suit. */
  suitCharrette?: boolean;
  /** But écrit par le scénario : la bande le suit au lieu d'errer en corrompant (mission 5, 2026-12-19). */
  butFixe?: boolean;
  /** C540 (audit 0.0.345) : bande d'une sortie ordinaire des foyers, comptée dans le plafond des bandes au hasard. */
  hasard?: boolean;
  /** C547 : gardien d'un foyer qu'on purifie (reste sur sa case). */
  gardien?: boolean;
  /** D172 : bande d'assaut de la Lune Noire. Elle passe par les cases que tiennent d'autres bandes : rien ne la coince. */
  assaut?: boolean;
  /** D172 : elle n'a encore attaqué aucune région : annonce et marche plus courtes. */
  presse?: boolean;
  /** D85 : jour où le gardien quitte sa garde et devient une bande ordinaire (qui rôde ou attaque). */
  gardienJusqu?: number;
  /** C549 : jour où la bande a trouvé sa prochaine case occupée par une autre bande. */
  bloqueDepuis?: number;
  /** D145 : jour d'arrivée sur une case du joueur (pour lâcher une annexion qui piétine et chasser l'escouade voisine). */
  surTerreDepuis?: number;
  /** Attaque surprise jusqu'à ce jour : la bande sort d'une case non explorée (Thomas, 2026-12-17). */
  surprise?: number;
  /** Surprise déjà annoncée (et comptée) à l'entrée sur la case. */
  surpriseDite?: boolean;
  /** Jour jusqu'auquel une bande errante reste sur sa case. */
  repos?: number;
  /** Jour d'apparition : la bande arrive de loin dans la brume au lieu de surgir (Thomas, 2026-12-17 20 h 16). */
  ne?: number;
  /** D426 : reculs déjà faits, course en cours, jour du retour, région à reprendre, fuite sans retour. */
  replis?: number;
  course?: boolean;
  retourA?: number;
  retour?: number;
  fuite?: boolean;
  /** D426 : reculs permis avant la fuite (absent = selon son niveau, src/data/brigands.ts). */
  replisMax?: number;
  /** D441 : région où la bande est retranchée (le pont de l'est) : elle y frappe plus fort et souffre moins ; ailleurs, c'est une bande ordinaire. */
  retranchee?: number;
  /** D427 : camp d'où sort ce raid, jour où il a commencé à piller, nourriture volée, chemin du retour. */
  camp?: string;
  pilleDepuis?: number;
  /** Campagne 2 : vient voler la racine sur `cible` (0), ou emporte déjà son sac (1). */
  racine?: 0 | 1;
  butin?: number;
  rentre?: boolean;
  /** D446 : depuis quand elle attend que la région visée se vide. */
  attendDepuis?: number;
  /** Région du camp. */
  origine?: number;
  /** Corruption v3 : la bande corrompt la case où elle se tient (sinon elle rôde puis repart). */
  corrompt?: boolean;
  /** C449 (s05 rév. 32) : la bande porte des torches : la case visée prend feu dès son arrivée. */
  incendie?: boolean;
  /**
   * C504 (Thomas, 2026-12-21 19 h 22 : refonte du déplacement) : ordre reçu pendant une marche (provocation),
   * appliqué à l'arrivée ; la destination d'une marche ne change jamais en route.
   */
  ordre?: number;
  /** C453 (Thomas, 2026-12-21) : endormie = ne bouge pas, n'annexe pas, ne soutient pas, ignore nos escouades voisines. */
  dort?: boolean;
  /** C453 : jour du dernier réveil (anneaux rouges et « ! » une fois). */
  eveilA?: number;
  /** C453 : se rendort sur sa case annexée après ce jour s'il n'y a plus de provocation. */
  eveilJusqu?: number;
  /** C453 : bande d'une lune de sang, toujours active. */
  lune?: boolean;
  /** C453 : case annexée par cette bande, où elle dort. */
  dortSur?: number;
  /** D399 : région vers laquelle la bande a déjà été pressée (une seule fois par marche). */
  hateVers?: number;
  /** D14 : jour de la dernière provocation par le joueur (attente de PROVOCATION_ATTENTE jours). */
  provoqueA?: number;
  /** D285 : attirée par le joueur ; garde son œil rouge jusqu'au combat. */
  attiree?: boolean;
  /** D344 : région du combat voisin qui l'a réveillée ; elle le soutient, puis s'y rend dès qu'il cesse. */
  ecoute?: number;
}

/**
 * Corruption v3 (VALIDÉ par Thomas le 2026-12-17, claude/BRIEF_TROUPES.md §1) : seules les bandes de morts et
 * d'engeance corrompent, une case à la fois. En entrant dans une case, elles tentent de la corrompre (chance) ou
 * rôdent 8 à 17 jours puis repartent. Vitesse par jour ; une case du joueur sans bande redescend de 1 par jour.
 */
/** C329 : rythme d'attaque d'une case du joueur par une bande qui ne corrompt pas d'habitude (bêtes, brigands). */
export const ATTAQUE_TERRES = { chance: 1, parJour: 0.6 };
/** D145 : une bande qui piétine sur vos terres poursuit l'escouade la plus proche après quelques jours. */
export const CHASSE = { jours: 5, portee: 2, tantQueSous: 25 };
export const CORRUPTION: Partial<Record<Famille, { chance: number; parJour: number }>> = {
  morts: { chance: 0.4, parJour: 0.8 },
  engeance: { chance: 0.75, parJour: 1.5 },
};

/** Un coup porté (pour l'affichage : la jauge descend, un chiffre s'envole). */
export interface Coup { tuile: number; camp: "allie" | "ennemi"; degats: number; six: boolean; jour: number; crit?: boolean; rate?: boolean; /** tir de la citadelle sur cette bande (siège) */ bande?: number }
/** Fin d'un combat (pour l'affichage : rayons d'or, étendard du vaincu, cercles dorés de grade). */
export interface FinCombat { tuile: number; vainqueur: "allie" | "ennemi"; jour: number; grade?: number; famille: Famille; rang: number; cranes?: number }

/** C460 : soutien d'un combat depuis une case voisine (escouade, bande ou citadelle), pour les liens dessinés. */
export interface Soutien { combat: number; de: number; camp: "allie" | "ennemi"; citadelle?: boolean }
/** C460 (Thomas, 2026-12-21, option 1) : +25 % de dégâts par soutien, 2 au plus par camp. */
export const SOUTIEN = { bonus: 0.25, max: 2 };
/** C501 : le soutien des bandes ennemies est plus faible : +15 %, une seule bande voisine. */
export const SOUTIEN_ENNEMI = { bonus: 0.15, max: 1 };
/** C453 : une bande réveillée se rendort après 10 jours sans provocation. */
export const EVEIL_JOURS = 10;
/** D254 : jours entre deux réveils de bandes endormies contre nos terres (une seule à la fois). */
export const REVEIL_ECART = 6;
/** D14, D84, D214 : réglages de la provocation, dans src/data/provocation.ts. */
import { PROVOCATION_ANNONCE, PROVOCATION_ATTENTE, PROVOCATION_HATE, PROVOCATION_MARCHE } from "../data/provocation";
export { PROVOCATION_ANNONCE, PROVOCATION_ATTENTE, PROVOCATION_MARCHE };

export interface Combat {
  tuile: number;
  debut: number;
  prochainA: number;
  prochainE: number;
  sortA: number;
  sortE: number;
  /** Nombre de groupes arrivés (escouades + bandes) : plus il y en a, plus la mêlée devient chaos. */
  groupes: number;
  /** Attaque surprise : l'ennemi frappe le premier et plus fort jusqu'à ce jour. */
  surprise?: number;
  /** D261 : armes prises dans la réserve au début du combat (0 = force normale). */
  armes?: number;
}

/** Attaque surprise (Thomas, 2026-12-17 : « une attaque qui vient d'une tuile qu'on n'a pas explorée … dispose de l'avantage »). */
/**
 * C414 (Thomas, 2026-12-20 21 h 16, flèche v3 validée, +50 %) : une bande annonce son changement de case pendant
 * quelques jours (flèche rouge à cheval sur la frontière qui se remplit, case visée teintée) avant de se mettre en marche.
 */
export const ANNONCE_DEPART = 4;
/** D172 : premier pas d'une bande d'assaut de la Lune Noire : annonce (jours) et part de la marche ordinaire. */
export const ASSAUT_ANNONCE = 2;
export const ASSAUT_MARCHE = 0.35;

export const SURPRISE = { jours: 3, ennemi: 1.5, allie: 0.7 };
/** Points de corruption retirés par jour par une escouade présente (100 → 0 en 25 jours). */
export const PURIFICATION_JOUR = 4;

export interface UniteAlliee { id: number; tuile: number; pv?: number; pvMax?: number; xp?: number; vers?: number; mort?: boolean }

/** PV maximum d'une escouade selon le rang et le grade. */
export function pvMaxEscouade(rang: number, xp: number): number {
  const s = STATS_RANG[Math.min(2, Math.max(0, rang))];
  return Math.round(s.hommes * s.pvHomme * GRADES[gradeDe(xp)].pv);
}

/** Hommes encore debout. */
export function hommesDebout(pv: number, pvHomme: number): number {
  return pv <= 0 ? 0 : Math.ceil(pv / pvHomme - 1e-6);
}

/** Multiplicateur des ennemis selon l'année (×1 / ×1,3 / ×1,6). */
export function multAnnee(jour: number): number {
  return [1, 1.3, 1.6][Math.max(0, Math.min(2, Math.floor(jour / 360)))];
}

/** Audit D42 (Thomas, 24/12 8 h 51) : recherche Armes I à III, dégâts de toutes nos escouades (niveau 0 à 3). */
export const ARMES_DEGATS = [1, 1.15, 1.3, 1.5];

export class Bataille {
  /** D27 : régent de la partie (réglé par main.ts au départ et au chargement). */
  static regent = "gouverneur";
  /** Multiplicateur des dégâts alliés, posé avant chaque pas selon la recherche Armes (ARMES_DEGATS). */
  armes = 1;
  /** D261 : prend jusqu'à n armes dans la réserve et rend combien ont été prises (posé par le jeu). */
  prendreArmes?: (n: number) => number;
  /** D261 : renfort des escouades armées pour tout un combat. */
  renfortArmes = 1;
  /** D411 : coup critique (dégâts × mult) et échec critique (coup raté), des deux côtés (réglage src/data/critiques.ts). */
  critique = { ...CRITIQUES };
  combats: Combat[] = [];
  bandes: Bande[] = [];
  coups: Coup[] = [];
  fins: FinCombat[] = [];
  /** C302 : nombre de combats ouverts depuis le début de la partie (garde-fou des essais). */
  combatsOuverts = 0;
  rngEtat = 20261216;
  private prochaineBande = 1;
  dernier = -999;
  /** Jours écoulés au dernier pas (pour les soins et les ravages). */
  pasJours = 0;
  /** Niveau de corruption des cases (0 à 100) ; 100 = case corrompue. */
  corruption: Record<number, number> = {};
  /** Bandes détruites depuis le début de la partie (mission 3, objectif « bande1 »). */
  bandesDetruites = 0;
  /** C466 (s05 rév. 37) : bandes entièrement détruites, par famille. */
  detruitesFamille: Partial<Record<Famille, number>> = {};
  monstresTues = 0;
  /** D426 : fuites, raids battus ou rentrés, à lire puis vider par le jeu. */
  nouvelles: NouvelleBrigands[] = [];
  /** C463 (s05 rév. 35) : crânes abattus depuis le début de la partie (« Abattre 5 morts »). */
  cranesTues = 0;
  /** Défense restante des cases colonisées assiégées (absente = pleine). */
  defenses: Record<number, number> = {};
  /** Cases qui viennent d'atteindre 100 (à retirer au joueur). */
  tombees: number[] = [];
  /** Cases où une attaque surprise vient d'éclater (pour le message à l'écran). */
  surprises: number[] = [];
  /** Attaques surprises depuis le début de la partie, et leur maximum (champ de scénario « surprises_max » ; absent = sans limite). */
  surprisesFaites = 0;
  surprisesMax?: number;
  private surprisePossible(): boolean { return this.surprisesMax === undefined || this.surprisesFaites < this.surprisesMax; }
  /** C460 : soutiens de l'image en cours. */
  soutiens: Soutien[] = [];

  private rng(): Rng {
    return Rng.fromState(this.rngEtat);
  }

  /** Fait apparaître une bande sur une case. */
  private compterDetruite(b: Bande): void {
    this.detruitesFamille = this.detruitesFamille ?? {};
    // succès « Chasseur de la nuit » : des monstres, donc pas les brigands
    if (b.famille !== "brigands") this.monstresTues = (this.monstresTues ?? 0) + b.cranes;
    this.detruitesFamille[b.famille] = (this.detruitesFamille[b.famille] ?? 0) + 1;
  }

  ajouterBande(famille: Famille, cranes: number, tuile: number, jour: number): Bande {
    const c = Math.min(5, Math.max(1, cranes));
    const pvMax = Math.round(MEMBRES_CRANES[c] * statsBande({ famille, cranes: c }).pvMembre * multAnnee(jour));
    const h = this.hasard();
    const but = h < 0.35 ? "citadelle" : h < 0.7 ? "territoire" : "errance";
    const b: Bande = { id: this.prochaineBande++, famille, cranes: c, tuile, pv: pvMax, pvMax, but, repos: jour + 2 + this.hasard() * 4, ne: jour };
    this.bandes.push(b);
    if (CORRUPTION[famille]) this.choisir(b, jour, this.rng());
    return b;
  }

  /** D444 : la région qu'une bande retranchée encore en vie tient, même quand elle en est sortie. */
  repaire(id: number): boolean {
    return this.bandes.some((b) => b.pv > 0 && b.retranchee === id);
  }

  /** Audit 0.0.347 : ajoute `cranes` crânes à une bande existante (5 au plus), avec ses points de vie. */
  /** D421 : les vieilles bandes faibles au repos grossissent jusqu'à `niveau` crânes. Rend le nombre de bandes touchées. */
  rajeunir(jour: number, niveau: number, apresJours: number, exclues: Set<number>): number {
    let n = 0;
    for (const b of this.bandes) {
      if (b.pv <= 0 || b.cranes >= Math.min(niveau, this.plafondCranes) || exclues.has(b.id) || b.gardien || b.attiree) continue;
      if (b.vers !== undefined || this.combatSur(b.tuile) || jour - (b.ne ?? jour) < apresJours) continue;
      this.renforcer(b, Math.min(niveau, this.plafondCranes) - b.cranes, jour);
      b.ne = jour;
      n++;
    }
    return n;
  }

  renforcer(b: Bande, cranes: number, jour: number): void {
    const c = Math.min(5, b.cranes + Math.max(0, cranes));
    if (c === b.cranes) return;
    const pvMax = Math.round(MEMBRES_CRANES[c] * statsBande({ famille: b.famille, cranes: c }).pvMembre * multAnnee(jour));
    b.pv += pvMax - b.pvMax;
    b.pvMax = pvMax;
    b.cranes = c;
  }

  /** En entrant dans une case : tenter de la corrompre, ou rôder quelques jours. */
  private choisir(b: Bande, jour: number, rng: Rng): void {
    const cor = CORRUPTION[b.famille];
    if (!cor) return;
    if ((this.corruption[b.tuile] ?? 0) >= 100) {
      b.corrompt = false;
      b.repos = jour + 2;
      return;
    }
    // C445 (Thomas, 2026-12-21 10 h 37 : « soit ils restent sur place et ils annexent, soit ils se promènent sans annexer,
    // soit ils repartent directement ») : une bande à but fixe ne commence jamais d'annexion en chemin (sur une case du
    // joueur, C409 la fait rester jusqu'au bout ; « annexer » se décide dans sa branche)
    b.corrompt = !b.butFixe && rng.next() < cor.chance;
    b.repos = jour + 8 + rng.next() * 9;
    this.rngEtat = rng.getState();
  }

  /** Un tirage (0 à 1) sur la graine de la partie. */
  /** C549 : fusions de bandes bloquées [bande disparue, bande qui reste], à lire puis vider par le jeu. */
  fusions: [number, number][] = [];
  /** C555 : plafond de crânes de la mission (plafond_cranes) ; une fusion ne le dépasse jamais. */
  plafondCranes = 5;

  hasard(): number {
    const r = this.rng();
    const v = r.next();
    this.rngEtat = r.getState();
    return v;
  }

  /**
   * C580 (Thomas, 22/12 : « les squelettes ne sont pas apparus et je vois qu'ils conquièrent la lande ») : une case n'est
   * montrée « en train d'être prise » que si une bande vivante s'y tient et l'annexe en ce moment. Une annexion
   * interrompue redescend sans rien montrer.
   */
  enAnnexion(id: number): boolean {
    return this.bandes.some((b) => b.pv > 0 && b.tuile === id && b.vers === undefined && b.corrompt);
  }
  combatSur(tuile: number): Combat | undefined {
    return this.combats.find((c) => c.tuile === tuile);
  }

  /**
   * Un pas de temps : déplacements des bandes, ouverture des combats, coups, fins de combat.
   * `allies` = escouades du joueur (modifiées : pv, xp) ; rend les ids des escouades mortes.
   */
  avance(
    jour: number,
    allies: UniteAlliee[],
    rang: number,
    carte: { voisins(id: number): number[]; possede(id: number): boolean; distance(a: number, b: number): number; citadelle: number; remparts?: number; defenseMax?: (id: number) => number; cachee?: (id: number) => boolean; isolee?: (id: number) => boolean; entree?: (de: number, vers: number) => number; eau?: (id: number) => boolean; contact?: (e: UniteAlliee, b: Bande) => number | null },
  ): number[] {
    const rng = this.rng();
    // D367 : bandes déjà arrêtées avant ce pas (le filet de séparation ne fait jamais repartir une bande dont la marche
    // vient d'être arrêtée par une rencontre : ce serait changer de cap en route, C504)
    const arretees = new Set(this.bandes.filter((b) => b.vers === undefined).map((b) => b.id));
    // C543 (Thomas, 2026-12-22 : « des soldats ennemis sont en train de conquérir un lac ») : un lac ne se corrompt, ne
    // s'attaque ni ne s'annexe ; une bande ne fait que le traverser (gelé) et ne le prend jamais pour but
    const eau = carte.eau ?? (() => false);
    this.eau = eau;
    for (const k of Object.keys(this.corruption)) if (eau(Number(k))) delete this.corruption[Number(k)];
    const morts: number[] = [];
    this.pasJours = this.dernier <= -999 ? 0 : Math.max(0, Math.min(5, jour - this.dernier));
    this.dernier = jour;
    // escouades : PV pleins à la construction, soins hors combat (+10 % par jour sur une case à soi, +5 % ailleurs)
    for (const e of allies) {
      // D27 : une escouade de morts relevée par la Fossoyeuse n'a qu'un tiers de la vie (2, 3 ou 5 hommes selon le rang)
      const max = Math.max(1, Math.round(pvMaxEscouade(rang, e.xp ?? 0) / (e.mort ? 3 : 1)));
      if (e.pvMax === undefined || e.pv === undefined) {
        e.pv = e.pvMax = max;
      } else if (max !== e.pvMax) {
        // D77 : une escouade qui gagne en expérience hors de nos frontières ne regagne pas de vie : seule la jauge s'allonge
        e.pv = max > e.pvMax && !carte.possede(e.tuile) ? Math.min(max, e.pv) : Math.round((e.pv / e.pvMax) * max);
        e.pvMax = max;
      }
    }
    // bandes : avancent d'une case voisine vers la case possédée la plus proche, et s'arrêtent sur le territoire
    // C453 : provocation. Une escouade arrivée sur une case ennemie (annexée, tenue par une bande, ou qu'elle reprend)
    // réveille les bandes de cette case et des cases voisines ; si la case n'a pas de bande, la plus proche vient
    // C474 : les bandes à torches d'une même attaque convergent sur leur case visée (exception à la règle d'une par case)
    // D410 (Thomas, 31/12 : « On devrait avoir du soutien, mais pas une superposition des troupes ennemies ») : plus
    // d'exception pour la citadelle ; une seule bande l'attaque, les autres soutiennent depuis les régions voisines
    const occupee = (x: number, sauf: Bande) => !(sauf.incendie && sauf.cible === x) && this.bandes.some((o) => o !== sauf && o.pv > 0 && (!sauf.assaut || o.assaut) && (o.vers ?? o.tuile) === x);
    for (const e of allies) {
      if (e.vers !== undefined || (e.pv ?? 0) <= 0) continue;
      const T = e.tuile;
      const ennemie = (this.corruption[T] ?? 0) > 0 || this.bandes.some((b) => b.tuile === T && b.vers === undefined);
      if (!ennemie) continue;
      const autour = new Set([T, ...carte.voisins(T)]);
      const eveillees: Bande[] = [];
      for (const b of this.bandes) {
        if (!autour.has(b.tuile) || b.pv <= 0) continue;
        // C504 : une bande libre déjà en marche garde sa destination ; l'appel est mis en file pour son arrivée
        if (b.vers !== undefined && b.tuile !== T && !b.butFixe && !b.incendie && b.vers !== T) b.ordre = T;
        if (b.dort) {
          b.dort = false;
          b.eveilA = jour;
          // C483 : réveillée dans la brume, à côté d'un combat : attaque surprise
          if (b.tuile !== T && carte.cachee?.(b.tuile) && !this.surprises.includes(T) && this.surprisePossible()) { this.surprises.push(T); this.surprisesFaites++; }
        }
        b.eveilJusqu = jour + EVEIL_JOURS;
        // règle cimentée (C445) : une bande en train d'annexer ne lâche pas sa case
        // C474 (Thomas, 2026-12-21 17 h 03 : « le feu s'est étendu à la citadelle ?! ») : une bande à but écrit (torches,
        // marche, cible du scénario) garde son but ; la provocation n'attire que les bandes libres
        if (b.vers === undefined && b.tuile !== T && !b.butFixe && !b.incendie && !this.combatSur(b.tuile) && !(b.corrompt && (this.corruption[b.tuile] ?? 0) < 100)) eveillees.push(b);
      }
      if (!this.bandes.some((b) => b.pv > 0 && (b.vers ?? b.tuile) === T) && eveillees.length) {
        const b = eveillees.sort((u, v) => carte.distance(u.tuile, T) - carte.distance(v.tuile, T))[0];
        // C504 : même provoquée, la bande annonce son départ (flèche) et ne fait qu'un pas vers une case voisine
        b.corrompt = false;
        if (!this.lancerPas(b, T, jour, carte)) b.ordre = T;
      }
    }
    // D85 (Thomas, 2026-12-24 16 h 53) : les gardiens libérés par « Purifier » restent sur leur case, puis, passé leur
    // garde et hors combat, deviennent des bandes ordinaires qui rôdent ou attaquent
    for (const b of this.bandes) {
      if (!b.gardien || b.gardienJusqu === undefined || jour < b.gardienJusqu || b.pv <= 0 || this.combatSur(b.tuile)) continue;
      b.gardien = false;
      b.butFixe = false;
      b.but = "errance";
      b.cible = undefined;
      b.gardienJusqu = undefined;
    }
    // C483 (Thomas, 2026-12-21 18 h 32 : « un combat devrait toujours réveiller les tuiles avoisinantes ») : les bandes des
    // cases voisines d'un combat se réveillent et le soutiennent ; si l'une sort de la brume, c'est une attaque surprise
    for (const c of this.combats) {
      const autour = new Set(carte.voisins(c.tuile));
      for (const b of this.bandes) {
        if (!autour.has(b.tuile) || b.pv <= 0 || b.vers !== undefined) continue;
        const dormait = !!b.dort;
        if (dormait) { b.dort = false; b.eveilA = jour; }
        b.eveilJusqu = Math.max(b.eveilJusqu ?? 0, jour + EVEIL_JOURS);
        if (dormait && carte.cachee?.(b.tuile) && !this.surprises.includes(c.tuile) && this.surprisePossible()) { this.surprises.push(c.tuile); this.surprisesFaites++; }
        // D344 (Thomas, 30/12 : « des squelettes qui ont entendu le bruit de la cellule d'à côté. Donc il y a eu l'œil rouge.
        // Ils ont quand même préféré aller conquérir une cellule où mes soldats n'étaient pas présents, plutôt que de
        // rejoindre le combat ») : une bande libre réveillée par le combat d'une de nos escouades le soutient sans partir
        // ailleurs (œil gardé), puis entre dans la région du combat dès qu'il cesse, si nos troupes la tiennent encore
        const libre = !b.butFixe && !b.incendie && !b.gardien && !this.combatSur(b.tuile) && !(b.corrompt && (this.corruption[b.tuile] ?? 0) < 100);
        if (libre && b.ecoute === undefined && allies.some((e) => e.tuile === c.tuile && e.vers === undefined && (e.pv ?? 0) > 0)) { b.ecoute = c.tuile; b.attiree = true; }
      }
    }
    // D254 (Thomas 28/12 13 h 28 : « je suis sur une cellule à côté d'une escouade qui dort et elle ne m'attaque pas ») :
    // une bande endormie voisine de nos terres se réveille et attaque ; une seule tous les REVEIL_ECART jours, pour qu'un long front ne parte pas d'un coup
    if (jour >= this.reveilProchain) {
      for (const b of this.bandes) {
        if (!b.dort || b.pv <= 0 || b.gardien || b.incendie || b.vers !== undefined || this.combatSur(b.tuile)) continue;
        const cible = carte.voisins(b.tuile).find((v) => carte.possede(v) && !this.combatSur(v));
        if (cible === undefined) continue;
        b.dort = false; b.eveilA = jour; b.eveilJusqu = jour + EVEIL_JOURS; b.corrompt = false;
        // annonce complète (flèche rouge) avant de partir, comme toute bande qui se met en marche (C504)
        if (this.lancerPas(b, cible, jour, carte)) { this.reveilProchain = jour + REVEIL_ECART; break; }
      }
    }
    for (const b of this.bandes) {
      if (this.combatSur(b.tuile)) continue;
      if (b.dort) continue;
      if (b.vers !== undefined && b.arrivee !== undefined) {
        // C371 (Thomas, 2026-12-20 15 h 38) : une bande qui marche vers une case du joueur y entre dès qu'elle passe
        // la frontière (mi-chemin) : l'attaque et le combat contre une escouade présente commencent aussitôt
        // C535 (Thomas, 2026-12-21 22 h 24 : « se téléportent immédiatement sur la 1 ») : elle y entre quand son chemin dessiné
        // passe vraiment la frontière, pas à mi-temps (la moitié du temps pouvait la laisser loin du bord)
        // D367 suite (robot, chapitre 4) : la région visée était libre au départ (sa bande la quittait), mais cette bande a
        // été retenue par un combat et y reste. La marche ne finit pas l'une dans l'autre : en annonce, la bande renonce ;
        // en route, elle fait demi-tour sur place (même avancée), si sa région de départ est libre
        // D446 : un raid rentre dans son camp gardé, sauf si l'on s'y bat : il attend alors dehors
        this.attendrePassage(b, jour);
        const tenueParAutre = !b.assaut && !b.course && !(b.rentre && b.vers === b.retour && !this.combatSur(b.vers)) && this.bandes.some((o) => o !== b && o.pv > 0 && o.vers === undefined && o.tuile === b.vers);
        if (tenueParAutre && b.depart !== undefined && jour < b.depart) { b.vers = b.depart = b.arrivee = undefined; continue; }
        if (tenueParAutre && b.depart !== undefined && !this.prise(b.tuile, b, carte.citadelle)) {
          const D = Math.max(0.01, b.arrivee - b.depart), fait = Math.min(D, Math.max(0, jour - b.depart));
          [b.tuile, b.vers] = [b.vers, b.tuile];
          b.depart = jour - (D - fait);
          b.arrivee = b.depart + D;
          continue;
        }
        const passe = b.depart !== undefined && carte.possede(b.vers) && (jour - b.depart) / Math.max(0.01, b.arrivee - b.depart) >= (carte.entree?.(b.tuile, b.vers) ?? 0.5);
        if (jour >= b.arrivee || passe) {
          // sortir de la brume (case non explorée) vers une case vue : attaque surprise
          b.surprise = carte.cachee?.(b.tuile) && !carte.cachee(b.vers) && this.surprisePossible() ? jour + SURPRISE.jours : undefined;
          b.surpriseDite = undefined;
          // C551 (Thomas, 2026-12-22 10 h 08) : sortie de la brume sur une de vos cases, même sans escouade : on le voit
          if (b.surprise !== undefined && carte.possede(b.vers) && !this.surprises.includes(b.vers)) { this.surprises.push(b.vers); this.surprisesFaites++; b.surpriseDite = true; }
          b.tuile = b.vers;
          b.vers = b.depart = b.arrivee = undefined;
          b.course = undefined;
          // D154 : une bande provoquée en chemin va d'abord à l'escouade
          if (b.ordre === undefined) this.choisir(b, jour, rng);
        }
        continue;
      }
      if (b.fuite) continue;
      // D426 : après un recul, les brigands reprennent leur souffle, puis reviennent sur la même région
      if (doitRentrer(b, jour, carte)) { b.rentre = true; b.retour = b.origine; b.retourA = jour; b.corrompt = false; b.pilleDepuis = undefined; }
      if (b.retour !== undefined) {
        if (b.tuile === b.retour) { if (!b.rentre) b.retour = b.retourA = undefined; }
        else {
          if (jour < (b.retourA ?? 0)) continue;
          const pas = this.versCible(b.tuile, carte, (x) => x === b.retour);
          if (pas === null) { if (!b.rentre) b.retour = undefined; }
          else this.lancerPas(b, pas, jour, carte);
        }
        if (b.retour !== undefined) continue;
      }
      // C504 : un ordre reçu en marche (provocation) s'applique à l'arrivée, un pas à la fois, avec son annonce
      if (b.ordre !== undefined) {
        const o = b.ordre;
        if (b.tuile === o || (b.corrompt && (this.corruption[b.tuile] ?? 0) < 100)) b.ordre = undefined;
        else {
          const pas = this.versCible(b.tuile, carte, (x) => x === o);
          if (pas === null || carte.distance(b.tuile, o) > 2) b.ordre = undefined;
          else if (!occupee(pas, b)) {
            b.corrompt = false;
            this.lancerPas(b, pas, jour, carte, b.provoqueA !== undefined && jour - b.provoqueA < 20);
            if (pas === o) b.ordre = undefined;
            continue;
          } else if (pas === o && this.combatSur(o)) {
            // D367 : appelée vers un combat qu'une autre bande mène déjà : elle attend au bord, puis entre quand la place se libère
            b.eveilJusqu = Math.max(b.eveilJusqu ?? 0, jour + 1);
            continue;
          }
        }
      }
      // D344 : réveillée par un combat voisin, elle reste et le soutient tant qu'il dure, puis y entre
      if (b.ecoute !== undefined) {
        const T = b.ecoute;
        if (this.combatSur(T) && carte.voisins(b.tuile).includes(T)) { b.eveilJusqu = Math.max(b.eveilJusqu ?? 0, jour + 1); continue; }
        b.ecoute = undefined;
        const tenue = allies.some((e) => e.tuile === T && e.vers === undefined && (e.pv ?? 0) > 0) || carte.possede(T);
        if (tenue && T !== carte.citadelle && carte.voisins(b.tuile).includes(T) && !occupee(T, b) && !eau(T)) { b.corrompt = false; this.lancerPas(b, T, jour, carte); continue; }
        b.attiree = undefined;
      }
      // C543 : sur un lac, une bande ne s'arrête pas : ni annexion, ni repos, ni sommeil ; elle reprend sa route
      if (eau(b.tuile)) {
        b.corrompt = false;
        b.repos = 0;
        b.dort = false;
        b.dortSur = undefined;
        if (b.but === "annexer" && (b.cible ?? b.tuile) === b.tuile) { b.but = "territoire"; b.cible = undefined; }
        if (b.but === "cible" && b.cible === b.tuile) b.but = "territoire";
      }
      // C329 (Thomas, 2026-12-19 21 h 40) : une bande qui tombe sur une case du joueur s'arrête et l'attaque tout de suite ;
      // elle y reste tant que la case n'est pas perdue (les bandes à but fixe du scénario suivent leur but)
      // C340 (Thomas, 2026-12-20 9 h 48) : aucune bande ne repart avant d'avoir pris la case, même celles du scénario
      // C394 (Thomas, 2026-12-20 18 h 34) : en arrivant sur une case du joueur, la bande décide une fois : l'annexer ou passer.
      // Une bande qui va ailleurs (citadelle, case visée) continue sa route ; une bande sans destination l'attaque ;
      // une bande qui rôde l'attaque 3 fois sur 5. Une fois l'annexion commencée, elle reste jusqu'à prendre la case (C340).
      // C409 (Thomas, 2026-12-20 21 h 11, remplace C394) : une bande attaque la PREMIÈRE case du joueur qu'elle
      // rencontre ; elle ne se promène jamais sur ses terres et ne passe plus son chemin.
      if (!eau(b.tuile) && (carte.possede(b.tuile) || (b.corrompt && !b.butFixe && CORRUPTION[b.famille])) && (this.corruption[b.tuile] ?? 0) < 100) {
        b.corrompt = true;
        b.presse = undefined;
        // D145 (Thomas, 2026-12-26 : « Un ennemi qui reste sur une tuile annexée tente de la soumettre, ou sinon il poursuit
        // les troupes après quelques instants ») : sur une de vos régions, une bande libre qui n'avance pas dans son
        // annexion (défense encore debout, ou prise à peine entamée) part après CHASSE.jours attaquer l'escouade la plus
        // proche, à CHASSE.portee pas au plus ; sans escouade à portée, elle continue de soumettre la région
        if (carte.possede(b.tuile) && !b.butFixe && !b.gardien && !b.dort && !b.incendie && !this.combatSur(b.tuile)) {
          b.surTerreDepuis ??= jour;
          if (jour - b.surTerreDepuis >= CHASSE.jours && (this.corruption[b.tuile] ?? 0) < CHASSE.tantQueSous) {
            const cibles = allies.filter((e) => (e.pv ?? 1) > 0).map((e) => e.vers ?? e.tuile).filter((t) => t !== b.tuile && !eau(t));
            const proche = cibles.sort((u, v) => carte.distance(b.tuile, u) - carte.distance(b.tuile, v))[0];
            if (proche !== undefined && carte.distance(b.tuile, proche) <= CHASSE.portee) {
              const pas = this.versCible(b.tuile, carte, (x) => x === proche);
              if (pas !== null && !occupee(pas, b) && pas !== carte.citadelle) {
                b.corrompt = false;
                b.surTerreDepuis = undefined;
                this.lancerPas(b, pas, jour, carte);
              }
            }
          }
        } else b.surTerreDepuis = undefined;
        continue;
      }
      b.surTerreDepuis = undefined;
      // corruption v3 : la bande reste tant que la case n'est pas prise, puis gagne une case voisine
      const cor = CORRUPTION[b.famille];
      if (cor && !b.butFixe) {
        if (b.corrompt && (this.corruption[b.tuile] ?? 0) < 100) continue;
        // C453 : une bande qui a fini d'annexer sa case s'y endort (sauf lune de sang), ou s'y rendort 10 jours après
        // la dernière provocation
        // (seulement la case qu'elle a annexée elle-même, pas une case déjà prise où elle passe)
        if (!b.lune && (this.corruption[b.tuile] ?? 0) >= 100 && (b.corrompt || b.dortSur === b.tuile)) {
          b.corrompt = false;
          b.dortSur = b.tuile;
          // réveillée : elle reste sur sa case, à l'affût, jusqu'à se rendormir
          if (jour >= (b.eveilJusqu ?? 0)) b.dort = true;
          continue;
        }
        if (!b.corrompt && jour < (b.repos ?? 0)) continue;
        const v = carte.voisins(b.tuile).filter((x) => (this.corruption[x] ?? 0) < 100 && !occupee(x, b) && !eau(x));
        // une fois sur deux vers les terres du joueur, sinon au hasard
        let pas: number | null = null;
        if (v.length) {
          if (rng.next() < 0.5) pas = this.versCible(b.tuile, carte, (a) => carte.possede(a));
          if (pas === null || !v.includes(pas)) pas = v.length ? v[Math.floor(rng.next() * v.length) % v.length] : null;
        }
        b.corrompt = false;
        b.repos = jour + 8 + rng.next() * 9;
        if (pas !== null) this.lancerPas(b, pas, jour, carte);
        continue;
      }
      let pas: number | null = null;
      // D468 : plusieurs assauts à la fois sous la Lune Noire : un chemin qui évite les régions déjà attaquées, choisi de la
      // même façon à chaque pas ; sinon la bande attendait derrière une autre, ou allait et venait entre deux régions
      const pris = (x: number): boolean => occupee(x, b);
      const libreANous = (): number | null => (b.assaut ? this.versCible(b.tuile, carte, (a) => carte.possede(a) && !pris(a), pris) : null);
      if (b.but === "citadelle") {
        if (b.tuile === carte.citadelle) continue;
        if (b.assaut && !pris(carte.citadelle)) pas = this.versCible(b.tuile, carte, (a) => a === carte.citadelle, pris);
        pas ??= libreANous() ?? this.versCible(b.tuile, carte, (a) => a === carte.citadelle);
      } else if (b.but === "annexer") {
        // C395 (s03 rév. 27) : la bande gagne sa case (cible, sinon celle où elle sort) et l'annexe, puis y reste
        const c = b.cible ?? b.tuile;
        if (b.tuile === c) {
          if ((this.corruption[c] ?? 0) < 100) b.corrompt = true;
          continue;
        }
        pas = this.versCible(b.tuile, carte, (x) => x === c);
      } else if (b.but === "cible" && b.cible !== undefined) {
        if (b.tuile === b.cible) continue;
        // C449 : les bandes à torches partent à quelques jours d'écart
        if (b.incendie && jour < (b.repos ?? 0)) continue;
        pas = this.versCible(b.tuile, carte, (a) => a === b.cible);
      } else if (b.but === "errance") {
        // rôde : se pose quelques jours, puis gagne une case voisine hors du territoire (rarement dedans)
        if (jour < (b.repos ?? 0)) continue;
        const v = carte.voisins(b.tuile).filter((x) => (!carte.possede(x) || rng.next() < 0.15) && !occupee(x, b) && !eau(x));
        if (v.length) pas = v[Math.floor(rng.next() * v.length) % v.length];
        b.repos = jour + STATS_FAMILLE[b.famille].marche + 3 + rng.next() * 6;
      } else {
        if (carte.possede(b.tuile) && !eau(b.tuile)) continue;
        pas = libreANous() ?? this.versCible(b.tuile, carte, (a) => carte.possede(a));
      }
      // C460 : une seule bande par case (sauf autour de la citadelle) ; elle attend que la case se libère
      // C549 (fil MODE LIBRE, 2026-12-22) : bloquée 3 jours, elle cherche un détour qui évite les cases tenues ; sans
      // détour, elle rejoint la bande qui bloque (crânes additionnés, 5 au plus ; le but le plus important reste)
      if (pas !== null && occupee(pas, b)) {
        const bloqueur = this.bandes.find((o) => o !== b && o.pv > 0 && (o.vers ?? o.tuile) === pas);
        pas = null;
        b.bloqueDepuis ??= jour;
        if (jour - b.bloqueDepuis >= 3 && !b.gardien && !b.dort) {
          const but = b.but === "citadelle" ? (a: number) => a === carte.citadelle
            : b.but === "annexer" ? (a: number) => a === (b.cible ?? b.tuile)
            : b.but === "cible" && b.cible !== undefined ? (a: number) => a === b.cible
            : (a: number) => carte.possede(a);
          const detour = this.versCible(b.tuile, carte, but, (x) => occupee(x, b));
          if (detour !== null && !occupee(detour, b)) pas = detour;
          else if (bloqueur && b.camp === undefined && bloqueur.camp === undefined && !bloqueur.gardien && !bloqueur.dort && bloqueur.famille === b.famille && bloqueur.cranes + b.cranes <= this.plafondCranes) {
            this.fusionner(b, bloqueur, jour);
            continue;
          }
        }
      }
      if (pas !== null) {
        b.bloqueDepuis = undefined;
        // C445 : une bande qui repart n'annexe plus rien
        b.corrompt = false;
        this.lancerPas(b, pas, jour, carte);
      }
    }
    // corruption : monte sous une bande qui corrompt (hors combat), redescend seule sur une case du joueur
    const dj = this.pasJours;
    const sous = new Set<number>();
    for (const b of this.bandes) {
      // C329 : toute bande attaque une case du joueur où elle se tient, même celles qui ne corrompent pas ailleurs
      const cor = CORRUPTION[b.famille] ?? (carte.possede(b.tuile) ? ATTAQUE_TERRES : undefined);
      if (!cor || !b.corrompt || b.vers !== undefined || this.combatSur(b.tuile) || this.eau(b.tuile)) continue;
      // D137 : chapitres 1 à 3, la corruption ne gagne aucune région libre (la bande y reste, sans la souiller)
      if (this.sansExtension && !carte.possede(b.tuile)) continue;
      sous.add(b.tuile);
      const avant = this.corruption[b.tuile] ?? 0;
      if (avant >= 100) continue;
      // case colonisée : la bande doit d'abord abattre sa défense avant de corrompre
      if (carte.possede(b.tuile) && carte.defenseMax) {
        const d = this.defenses[b.tuile] ?? carte.defenseMax(b.tuile);
        if (d > 0) {
          this.defenses[b.tuile] = Math.max(0, d - statsBande(b).degats * MEMBRES_CRANES[b.cranes] * 0.3 * dj);
          continue;
        }
      }
      const ralenti = carte.possede(b.tuile) ? (carte.remparts ?? 1) : 1;
      const apres = Math.min(100, avant + cor.parJour * dj * ralenti);
      this.corruption[b.tuile] = apres;
      if (apres >= 100) this.tombees.push(b.tuile);
    }
    // défenses des cases : se relèvent doucement quand aucune bande ne les assiège
    for (const k of Object.keys(this.defenses)) {
      const id = Number(k);
      if (sous.has(id) || this.bandes.some((b) => b.tuile === id && b.vers === undefined)) continue;
      const m = carte.defenseMax?.(id) ?? 0;
      const n = this.defenses[id] + 2 * dj;
      if (n >= m || !carte.possede(id)) delete this.defenses[id];
      else this.defenses[id] = n;
    }
    for (const k of Object.keys(this.corruption)) {
      const id = Number(k);
      const v = this.corruption[id];
      if (sous.has(id)) continue;
      // C445 : une annexion interrompue redescend seule sur TOUTES les cases, pas seulement celles du joueur
      // D152 (Thomas, 2026-12-26) : une escouade ne purifie plus par sa seule présence ; une région corrompue se purifie au
      // bouton « Purifier » (main.ts) ; une prise interrompue redescend seule, d'un point par jour
      if (v >= 100) continue;
      const n = v - dj;
      if (n <= 0) delete this.corruption[id];
      else this.corruption[id] = n;
    }
    // C297 (Thomas, 2026-12-19 18 h 12) : deux camps qui se retrouvent sur la même case, ou qui se croisent en chemin,
    // s'arrêtent et se battent tout de suite, même si l'un était en route vers une autre case
    for (const b of this.bandes) {
      if (b.pv <= 0 || b.course) continue;
      for (const e of allies) {
        if ((e.pv ?? 0) <= 0) continue;
        // C532 (Thomas, 2026-12-21 22 h 21, redemandé : « si je déplace des troupes, elles reculent ») : une escouade
        // qui reçoit un ordre de marche quitte le combat de sa case ; elle n'est plus arrêtée par la bande qu'elle fuit
        // audit 0.0.345 : vaut aussi quand la bande repart ailleurs (vers une cible, la citadelle) ; seule une bande qui
        // suit l'escouade vers la même case la rattrape
        // (la bande combattue au départ est notée dans `fuit` : elle seule se laisse quitter)
        const u = e as { fuit?: number[] };
        if (e.vers === undefined) u.fuit = undefined;
        else if (e.vers !== e.tuile && e.tuile === b.tuile && this.combatSur(b.tuile) && !u.fuit?.includes(b.id)) u.fuit = [...(u.fuit ?? []), b.id];
        // Thomas, 2026-12-23 18 h 06 (« 2 équipes qui viennent de se croiser sans s'engager ») : deux troupes qui se
        // touchent en marche se battent toujours, là où se trouve l'escouade : case traversée en route vers plus loin,
        // case qu'elle quitte pendant que la bande y entre, bande à l'arrêt ou en marche. `contact` rend la case du combat.
        // audit D175 (26/12) : une bande en marche qui passe sur une escouade à l'arrêt (revenue chez elle après un face à
        // face) la traversait sans combat jusqu'au centre de la région ; le contact vaut aussi dans ce sens
        const enMarche = e.vers !== undefined || (b.vers !== undefined && b.vers !== b.tuile);
        const T = enMarche && !(u.fuit?.includes(b.id) && b.vers !== e.vers) && !this.combatSur(b.tuile) ? carte.contact?.(e, b) ?? null : null;
        // D367 : la région de la rencontre est déjà tenue par une autre bande (elle s'y bat) : celle-ci n'y entre pas ; elle
        // finit son pas sans changer de cap (C504) et rejoindra le combat quand la place sera libre
        // D446 : ou elle y est encore, en train d'annoncer son départ
        if (T !== null && T !== b.tuile && (this.prise(T, b, carte.citadelle) || this.bandes.some((o) => o !== b && o.pv > 0 && o.tuile === T && o.vers !== undefined && jour < (o.depart ?? 0)))) { if (b.ordre === undefined && b.vers !== T) b.ordre = T; continue; }
        if (T !== null) {
          b.tuile = e.tuile = T;
          b.vers = b.depart = b.arrivee = b.ordre = undefined;
          const m = e as { vers?: number; depart?: number; arrivee?: number; ox?: number; oy?: number; demiTour?: boolean };
          m.vers = m.depart = m.arrivee = m.ox = m.oy = m.demiTour = undefined;
          continue;
        }
        const desengage = e.vers !== undefined && e.vers !== e.tuile && e.tuile === b.tuile && b.vers !== e.vers;
        if (desengage) continue;
        const meme = e.tuile === b.tuile && (e.vers !== undefined || b.vers !== undefined);
        const croise = e.vers !== undefined && b.vers !== undefined && e.vers === b.tuile && b.vers === e.tuile;
        if (!meme && !croise) continue;
        // D446 : une autre bande se bat déjà ici : celle qui partait s'en va, au lieu de s'arrêter et repartir sans cesse ;
        // si elle n'en est qu'à l'annonce, elle est encore sur place et rejoint la mêlée (contrôle 0.0.475, mission 10 :
        // elle restait dessinée par-dessus)
        if (meme && b.vers !== undefined && b.vers !== b.tuile && e.vers === undefined && this.combatSur(b.tuile) && jour >= (b.depart ?? 0)) continue;
        // C590 (Thomas, 2026-12-23 11 h 12 : « s'ils traversent tous les deux la frontière en même temps… le combat
        // démarre soit d'un côté, soit de l'autre ») : règle fixe, sans hasard : le combat a lieu dans la case d'où part
        // notre escouade. Elle fait demi-tour (le jeu la ramène en marchant, demiTour), la bande continue jusqu'à elle ;
        // sur un pont, la mêlée se fait donc sur notre rive. Remplace C504 (combat chez la bande).
        if (croise) { (e as { demiTour?: boolean }).demiTour = true; continue; }
        b.vers = b.depart = b.arrivee = b.ordre = undefined;
        const m = e as { vers?: number; depart?: number; arrivee?: number; ox?: number; oy?: number };
        m.vers = m.depart = m.arrivee = m.ox = m.oy = undefined;
      }
    }
    // ouverture des combats : une escouade (arrivée) et une bande (arrivée) sur la même case
    for (const b of this.bandes) {
      if (b.vers !== undefined) continue;
      const ici = allies.filter((e) => e.tuile === b.tuile && e.vers === undefined);
      if (!ici.length) continue;
      let c = this.combatSur(b.tuile);
      if (!c) {
        c = {
          tuile: b.tuile, debut: jour, prochainA: jour + 0.08, prochainE: jour + 0.2,
          sortA: 0.75 + rng.next() * 0.5, sortE: 0.75 + rng.next() * 0.5, groupes: 0,
        };
        // surprise : la bande frappe la première
        if ((b.surprise ?? -1) > jour && (b.surpriseDite || this.surprisePossible())) {
          // C551 : les 3 jours d'avantage comptent depuis le premier coup, pas depuis l'arrivée
          c.surprise = jour + SURPRISE.jours;
          b.surprise = undefined;
          c.prochainE = jour + 0.05;
          // déjà annoncée à l'entrée sur la case : une seule bannière par surprise
          if (!b.surpriseDite) { this.surprises.push(c.tuile); this.surprisesFaites++; }
        }
        // D285 : l'œil de la bande attirée s'éteint au combat
        for (const o of this.bandes) if (o.tuile === b.tuile && o.vers === undefined) o.attiree = undefined;
        // D261 : chaque escouade engagée prend une arme, s'il y en a
        const prises = this.prendreArmes?.(ici.length) ?? 0;
        if (prises > 0) c.armes = prises;
        this.combats.push(c);
        this.combatsOuverts++;
      }
    }
    // C460 (Thomas, 2026-12-21, option 1, remplace « le bruit du combat attire les bandes voisines ») : une escouade ou
    // une bande au repos sur une case voisine, hors combat, soutient le combat de son camp (+25 %, 2 au plus par camp) ;
    // la citadelle soutient les combats des cases voisines comme une escouade
    this.soutiens = [];
    for (const c of this.combats) {
      const autour = carte.voisins(c.tuile);
      let nA = 0, nE = 0;
      if (autour.includes(carte.citadelle) && c.tuile !== carte.citadelle) { this.soutiens.push({ combat: c.tuile, de: carte.citadelle, camp: "allie", citadelle: true }); nA++; }
      for (const e of allies) {
        if (nA >= SOUTIEN.max) break;
        if (e.vers !== undefined || (e.pv ?? 0) <= 0 || !autour.includes(e.tuile) || this.combatSur(e.tuile)) continue;
        // C553 (Thomas, 2026-12-22 10 h 10) : une escouade à la citadelle soutient en plus de la citadelle elle-même
        if (this.soutiens.some((x) => x.camp === "allie" && x.de === e.tuile && x.combat === c.tuile && !x.citadelle)) continue;
        this.soutiens.push({ combat: c.tuile, de: e.tuile, camp: "allie" }); nA++;
      }
      for (const b of this.bandes) {
        if (nE >= SOUTIEN_ENNEMI.max) break;
        if (b.vers !== undefined || b.dort || b.pv <= 0 || !autour.includes(b.tuile) || this.combatSur(b.tuile)) continue;
        if (this.soutiens.some((x) => x.camp === "ennemi" && x.de === b.tuile && x.combat === c.tuile)) continue;
        this.soutiens.push({ combat: c.tuile, de: b.tuile, camp: "ennemi" }); nE++;
      }
    }
    const bonus = (t: number, camp: "allie" | "ennemi") => 1 + (camp === "allie" ? SOUTIEN.bonus : SOUTIEN_ENNEMI.bonus) * this.soutiens.filter((x) => x.combat === t && x.camp === camp).length;
    for (const c of this.combats) {
      const A = allies.filter((e) => e.tuile === c.tuile && e.vers === undefined && (e.pv ?? 0) > 0);
      const E = this.bandes.filter((b) => b.tuile === c.tuile && b.vers === undefined && b.pv > 0);
      c.groupes = A.length + E.length;
      if (!A.length || !E.length) continue;
      const sR = STATS_RANG[Math.min(2, Math.max(0, rang))];
      const defense = carte.possede(c.tuile) ? 0.8 : 1;
      // le camp allié frappe
      let garde = 0;
      while (jour >= c.prochainA && garde++ < 20) {
        const de = rng.int(1, 6);
        const dpj = A.reduce((s, e) => s + hommesDebout(e.pv!, sR.pvHomme) * sR.degats * GRADES[gradeDe(e.xp ?? 0)].degats, 0) * this.armes * (c.armes ? 1 + (this.renfortArmes - 1) * Math.min(1, c.armes / A.length) : 1);
        const pas = 0.6 + rng.next() * 0.4;
        let deg = dpj * pas * (de / 3.5) * c.sortA * ((c.surprise ?? -1) > jour ? SURPRISE.allie : 1) * bonus(c.tuile, "allie");
        const uA = rng.next(), critA = uA < this.critique.chance, rateA = !critA && uA < this.critique.chance + this.critique.echec;
        if (critA) deg *= this.critique.mult; else if (rateA) deg = 0;
        this.repartir(E, deg);
        this.coups.push({ tuile: c.tuile, camp: "ennemi", degats: Math.round(deg), six: de === 6, jour: c.prochainA, crit: critA, rate: rateA });
        c.prochainA += pas;
      }
      garde = 0;
      while (jour >= c.prochainE && garde++ < 20) {
        const de = rng.int(1, 6);
        const mult = multAnnee(jour);
        const dpj = E.reduce((s, b) => s + hommesDebout(b.pv, statsBande(b).pvMembre * mult) * statsBande(b).degats * forceCranes(b) * (retranchee(b) ? RETRANCHEE.degats : 1) * mult, 0);
        const pas = 0.6 + rng.next() * 0.4;
        let deg = dpj * pas * (de / 3.5) * c.sortE * defense * ((c.surprise ?? -1) > jour ? SURPRISE.ennemi : 1) * bonus(c.tuile, "ennemi");
        const uE = rng.next(), critE = uE < this.critique.chance, rateE = !critE && uE < this.critique.chance + this.critique.echec;
        if (critE) deg *= this.critique.mult; else if (rateE) deg = 0;
        this.repartirA(A, deg);
        this.coups.push({ tuile: c.tuile, camp: "allie", degats: Math.round(deg), six: de === 6, jour: c.prochainE, crit: critE, rate: rateE });
        c.prochainE += pas;
      }
    }
    // D426 : les brigands rompent le combat sous la moitié de leur vie (recul), puis fuient
    decrocher(this, jour, allies, carte);
    // fins de combat
    for (const c of [...this.combats]) {
      const A = allies.filter((e) => e.tuile === c.tuile && e.vers === undefined);
      const E = this.bandes.filter((b) => b.tuile === c.tuile && b.vers === undefined);
      const aVivants = A.filter((e) => (e.pv ?? 0) > 0);
      const eVivants = E.filter((b) => b.pv > 0);
      if (aVivants.length && eVivants.length) continue;
      if (!E.length) {
        this.combats.splice(this.combats.indexOf(c), 1);
        continue;
      }
      const fam = (E[0] ?? this.bandes[0])?.famille ?? "brigands";
      if (!eVivants.length && aVivants.length) {
        // victoire : 10 XP par crâne, partagés ; +50 % si la bande était plus forte
        const cranes = E.reduce((s, b) => s + b.cranes, 0);
        const fort = E.reduce((s, b) => s + b.pvMax, 0) > A.reduce((s, e) => s + (e.pvMax ?? 0), 0);
        const xp = Math.round((10 * cranes * (fort ? 1.5 : 1)) / aVivants.length);
        let monte: number | undefined;
        for (const e of aVivants) {
          const g0 = gradeDe(e.xp ?? 0);
          e.xp = (e.xp ?? 0) + xp * (Bataille.regent === "marechal" ? 3 : 1); // D27 : expérience ×3 avec le Vieux Maréchal
          if (gradeDe(e.xp) > g0) monte = gradeDe(e.xp);
        }
        this.fins.push({ tuile: c.tuile, vainqueur: "allie", jour, grade: monte, famille: fam, rang, cranes });
      } else {
        this.fins.push({ tuile: c.tuile, vainqueur: "ennemi", jour, famille: fam, rang });
      }
      for (const e of A) if ((e.pv ?? 0) <= 0) morts.push(e.id);
      { const n = this.bandes.length;
        for (const b of this.bandes) if (b.tuile === c.tuile && b.pv <= 0) {
          this.cranesTues += b.cranes; this.compterDetruite(b);
          if (b.camp !== undefined) this.nouvelles.push({ quoi: "battue", bande: b.id, tuile: b.tuile, cranes: b.cranes, camp: b.camp, butin: b.butin ?? 0, racine: b.racine });
        }
        this.bandes = this.bandes.filter((b) => !(b.tuile === c.tuile && b.pv <= 0));
        this.bandesDetruites += n - this.bandes.length; }
      this.combats.splice(this.combats.indexOf(c), 1);
    }
    // soins hors combat
    for (const e of allies) {
      if (e.mort || this.combatSur(e.tuile) || e.pv === undefined || e.pvMax === undefined || e.pv <= 0) continue; // D27 : les morts ne se soignent jamais
      // C477 (Thomas, 2026-12-21 18 h 22) : une escouade ne se soigne que dans nos frontières
      if (!carte.possede(e.tuile)) continue;
      // C491 : ni sur une case isolée de la citadelle
      if (carte.isolee?.(e.tuile)) continue;
      e.pv = Math.min(e.pvMax, e.pv + e.pvMax * 0.1 * this.pasJours);
    }
    // D426 : une bande en fuite disparaît au bout de sa course (elle compte comme battue) ; un raid rentré se fond dans son camp
    this.bandes = this.bandes.filter((b) => {
      if (b.vers !== undefined) return true;
      if (b.fuite) { this.compterDetruite(b); this.bandesDetruites++; return false; }
      if (!b.rentre || b.tuile !== b.retour || this.combatSur(b.tuile)) return true;
      this.nouvelles.push({ quoi: "rentree", bande: b.id, tuile: b.tuile, cranes: b.cranes, camp: b.camp, butin: b.butin ?? 0, racine: b.racine });
      return false;
    });
    this.separer(jour, carte, arretees);
    if (this.coups.length > 200) this.coups.splice(0, this.coups.length - 200);
    if (this.fins.length > 20) this.fins.splice(0, this.fins.length - 20);
    this.rngEtat = rng.getState();
    return morts;
  }

  /** Dégâts répartis entre les bandes au prorata de leurs PV. */
  private repartir(E: Bande[], deg: number): void {
    const tot = E.reduce((s, b) => s + b.pv, 0);
    if (tot <= 0) return;
    for (const b of E) b.pv = Math.max(0, b.pv - ((deg * b.pv) / tot) * (retranchee(b) ? RETRANCHEE.subis : 1));
  }

  private repartirA(A: UniteAlliee[], deg: number): void {
    const tot = A.reduce((s, e) => s + (e.pv ?? 0), 0);
    if (tot <= 0) return;
    for (const e of A) e.pv = Math.max(0, (e.pv ?? 0) - (deg * (e.pv ?? 0)) / tot);
  }

  /** Prochaine case vers le territoire (parcours en largeur sur les cases reliées). */
  /**
   * C504 : seul point d'entrée d'une marche de bande : une case VOISINE, après une annonce (flèche) de ANNONCE_DEPART
   * jours. Refuse (false) toute destination non voisine : jamais de saut.
   */
  /** D427 : un raid sort de son camp : premier pas vers sa cible. Rend false si le passage est pris. */
  partirVers(b: Bande, cible: number, jour: number, carte: { voisins(id: number): number[]; citadelle?: number }): boolean {
    b.origine = b.tuile;
    const pas = this.versCible(b.tuile, carte, (x) => x === cible, (x) => this.prise(x, b, carte.citadelle));
    return pas !== null && this.lancerPas(b, pas, jour, carte);
  }
  private lancerPas(b: Bande, pas: number, jour: number, carte: { voisins(id: number): number[]; citadelle?: number }, provoquee = false): boolean {
    if (b.vers !== undefined || pas === b.tuile || !carte.voisins(b.tuile).includes(pas)) return false;
    // D367 (Thomas, 31/12 : « des collisions entre des escouades d'ennemis […] tombées sur la même tuile ») : comme dans
    // la marche ordinaire (C549), aucune bande n'entre dans une région qu'une autre tient ou vise, quel que soit le motif
    // du départ (réveil, provocation, revendication voisine, combat entendu) ; elle attend, puis fusionne si elle reste bloquée
    // D427 : un raid rentre dans son camp, gardé ; D446 : sauf si l'on s'y bat, ou si la garde sort au même moment
    if (this.prise(pas, b, carte.citadelle) && !(b.rentre && pas === b.retour && !this.combatSur(pas))) return false;
    b.vers = pas;
    b.attendDepuis = undefined;
    // D84 : une bande provoquée part vite (1 j d'annonce) et marche plus vite : avant, elle mettait près d'un mois
    // D172 (Thomas, 2026-12-26 : « Les 5 bandes n'attaquent pas ») : 15 jours s'écoulaient avant la première attaque
    b.depart = jour + (provoquee ? PROVOCATION_ANNONCE : b.presse ? ASSAUT_ANNONCE : ANNONCE_DEPART);
    b.arrivee = b.depart + STATS_FAMILLE[b.famille].marche * (provoquee ? PROVOCATION_MARCHE : b.presse ? ASSAUT_MARCHE : 1);
    return true;
  }
  /**
   * D14 : pourquoi la bande ne peut pas être provoquée vers la case voisine `vers` (texte en français), ou null.
   * Une bande à but écrit (torches, marche, gardien) ne se laisse pas attirer, comme pour la provocation par contact.
   */
  refusProvocation(b: Bande, vers: number, jour: number, carte: { voisins(id: number): number[] }): string | null {
    if (b.pv <= 0) return "Bande vaincue";
    // D399 : une bande qui vient déjà vers l'escouade se presse une fois, sans attendre la fin de l'attente de D14
    if (b.vers !== undefined && b.vers === vers) return b.hateVers === vers ? "Cette bande accourt déjà" : null;
    if (b.provoqueA !== undefined && jour < b.provoqueA + PROVOCATION_ATTENTE) return "Provocation possible dans {n} j";
    // D154 (Thomas, 2026-12-26 : « La provocation semble ne pas marcher dans les parties libres ») : les bandes des
    // parties libres marchent presque toujours vers un but ; une bande en marche se laisse aussi attirer
    if (this.combatSur(b.tuile)) return "Bande déjà au combat";
    if (b.vers !== undefined && carte.voisins(b.vers).concat(b.vers).every((x) => x !== vers) && !carte.voisins(b.tuile).includes(vers)) return "Pas de passage jusqu'à votre escouade";
    // D84 (Thomas, 2026-12-24 16 h 51 : « La provocation marche pas systématiquement ») : une bande qui suit un but du
    // scénario se laisse attirer aussi ; après le combat elle reprend son but. Seuls gardiens et torches refusent.
    if (b.incendie || b.gardien) return "Cette bande ne se laisse pas attirer";
    if (b.vers === undefined && !carte.voisins(b.tuile).includes(vers)) return "Pas de passage jusqu'à votre escouade";
    // D285 (Thomas, 29/12 : « On devrait pouvoir attirer une autre bande, même si on en a déjà une en route ») : plus de
    // refus « Une autre bande vient déjà »
    return null;
  }
  /** D367 : une autre bande vivante tient ou vise cette région (D410 : citadelle comprise ; une bande
   *  d'assaut de la Lune Noire ne se laisse arrêter que par une autre bande d'assaut, D172 ; D410 : la citadelle aussi). */
  private prise(x: number, b: Bande, citadelle?: number): boolean {
    void citadelle; // D410 : la citadelle ne fait plus exception
    return !(b.incendie && b.cible === x) && this.bandes.some((o) => o !== b && o.pv > 0 && (!b.assaut || o.assaut) && ((o.vers ?? o.tuile) === x || (o.tuile === x && o.vers === b.tuile)));
  }
  /**
   * D446 (Thomas, 1/1/2027 : « J'ai encore des collisions de troupes ennemies ») : une région est libre dès que sa bande
   * part, mais celle-ci s'y voit encore pendant l'annonce et la première moitié de sa marche. La suivante attend donc pour
   * partir : elle passe la frontière quand l'autre est sortie. 12 jours d'attente au plus, pour ne jamais se bloquer.
   */
  private attendrePassage(b: Bande, jour: number): void {
    if (b.vers === undefined || b.depart === undefined || b.arrivee === undefined || jour >= b.depart) return;
    b.attendDepuis ??= jour;
    if (jour - b.attendDepuis > 12 + ANNONCE_DEPART) return;
    for (const o of this.bandes) {
      if (o === b || o.pv <= 0 || o.tuile !== b.vers || o.vers === undefined || o.depart === undefined || o.arrivee === undefined) continue;
      const tot = o.depart + 0.65 * (o.arrivee - o.depart) - 0.5 * (b.arrivee - b.depart), retard = tot - b.depart;
      if (retard > 0) { b.depart += retard; b.arrivee += retard; }
    }
  }
  /** D254 : jour à partir duquel une autre bande endormie contre nos terres peut se réveiller (sauvegardé avec la bataille). */
  reveilProchain = 0;
  private reveillable(b: Bande, tuile: number, carte: { voisins(id: number): number[] }): boolean {
    return b.pv > 0 && !b.gardien && !b.incendie && b.vers === undefined && !this.combatSur(b.tuile) && carte.voisins(tuile).includes(b.tuile);
  }
  /** D254 : revendiquer cette région réveillerait-il une bande voisine ? (signe sur le bouton « Revendiquer »). */
  reveilleraPourPrise(tuile: number, carte: { voisins(id: number): number[] }): boolean {
    return this.bandes.some((b) => this.reveillable(b, tuile, carte));
  }
  /** D254 (Thomas, 2026-12-28 13 h 25 : « ça devrait provoquer une attaque immédiate. Les réveiller le cas échéant ») :
   * revendiquer à côté d'une bande, endormie ou non, la réveille et elle attaque la région revendiquée. */
  reveillerPourPrise(tuile: number, jour: number, carte: { voisins(id: number): number[] }): number {
    let n = 0;
    for (const b of this.bandes) {
      if (!this.reveillable(b, tuile, carte)) continue;
      if (b.dort) b.eveilA = jour;
      b.dort = false; b.eveilJusqu = jour + EVEIL_JOURS; b.corrompt = false;
      if (this.lancerPas(b, tuile, jour, carte, true)) n++;
    }
    return n;
  }
  /** D14 : la bande s'éveille, annonce son départ (flèche rouge) et vient combattre sur la case `vers`. */
  provoquer(b: Bande, vers: number, jour: number, carte: { voisins(id: number): number[]; possede?: (id: number) => boolean }, allies: UniteAlliee[] = []): boolean {
    if (this.refusProvocation(b, vers, jour, carte)) return false;
    // D399 : elle venait déjà : elle part sur-le-champ et finit sa marche deux fois plus vite
    if (b.vers === vers && b.depart !== undefined && b.arrivee !== undefined) {
      const reste = b.arrivee - Math.max(jour, b.depart);
      const fait = Math.max(0, jour - b.depart), total = Math.max(0.01, b.arrivee - b.depart);
      const neuf = Math.max(0.2, reste * PROVOCATION_HATE);
      // même avancée sur le chemin (pas de saut à l'écran) : on recale le départ
      const p = Math.min(1, fait / total), duree = neuf / Math.max(0.01, 1 - p);
      b.depart = jour - p * duree;
      b.arrivee = jour + neuf;
      b.hateVers = vers;
      b.provoqueA = jour;
      b.attiree = true;
      b.eveilJusqu = jour + EVEIL_JOURS;
      return true;
    }
    if (b.dort) b.eveilA = jour;
    b.dort = false;
    b.eveilJusqu = jour + EVEIL_JOURS;
    b.corrompt = false;
    b.provoqueA = jour;
    b.attiree = true;
    // D285 (Thomas, 29/12 : « on ne devrait pas avoir à attendre qu'elle ait fini le chemin au centre de la tuile […] dès
    // qu'elle est au premier tiers de son chemin, on devrait pouvoir la tirer immédiatement pour la réorienter ») : en
    // marche, à tout moment, elle tourne aussitôt vers l'escouade, depuis la plus proche des deux régions de son pas
    // (départ avant la mi-chemin, arrivée après) ; si l'escouade n'est voisine que de l'autre, depuis celle-là (jamais à
    // travers l'eau : seules les régions voisines par la terre ou un pont comptent) ; elle part sans annonce
    // D367 : une autre bande tient déjà la région de l'escouade : celle-ci est attirée (œil rouge) mais finit son pas et
    // attend au bord ; elle entre quand la place se libère
    if (this.prise(vers, b, (carte as { citadelle?: number }).citadelle)) { b.ordre = vers; return true; }
    if (b.vers !== undefined && b.depart !== undefined && b.arrivee !== undefined && jour >= b.depart) {
      const p = (jour - b.depart) / Math.max(0.01, b.arrivee - b.depart);
      // fil DÉMO, contrôle de la 0.0.466 (« traverse une case tenue », 1 sur 428) : repartir de la région d'arrivée sautait
      // l'arrivée normale ; si c'est une de nos régions, ou si une escouade y est, y va ou en vient, la rencontre prévue là
      // n'avait jamais lieu. On ne repart donc de l'arrivée que si elle est libre ; sinon du départ, sinon elle finit son pas.
      const pas = b.vers;
      const arriveeLibre = !carte.possede?.(pas) && !allies.some((e) => !e.mort && (e.pv ?? 1) > 0 && (e.tuile === pas || e.vers === pas));
      const ordre = (p < 0.5 ? [b.tuile, pas] : [pas, b.tuile]).filter((x) => x !== pas || arriveeLibre);
      const de = ordre.find((x) => x !== vers && carte.voisins(x).includes(vers));
      if (de !== undefined) {
        b.tuile = de;
        b.vers = vers;
        b.depart = jour;
        b.arrivee = jour + STATS_FAMILLE[b.famille].marche * PROVOCATION_MARCHE;
        b.ordre = undefined;
        return true;
      }
    }
    if (b.vers !== undefined) {
      // D154 : pas encore partie (annonce), elle change de route tout de suite ; déjà en chemin, elle finit son pas
      // puis vient (ordre appliqué à l'arrivée, sans repasser par son but)
      // grand contrôle du 27/12 (3 parties sur 102) : une bande qui n'était pas encore partie vers une case voisine de
      // l'escouade, mais pas voisine elle-même, perdait son pas et restait sur place, marquée provoquée : elle garde
      // alors son pas, part tout de suite et vient à l'escouade à l'arrivée
      if ((b.depart === undefined || jour < b.depart) && !carte.voisins(b.tuile).includes(vers) && b.vers !== undefined) {
        b.depart = jour + PROVOCATION_ANNONCE;
        b.arrivee = b.depart + STATS_FAMILLE[b.famille].marche * PROVOCATION_MARCHE;
        b.ordre = vers;
        return true;
      }
      if (b.depart === undefined || jour < b.depart) b.vers = b.depart = b.arrivee = undefined;
      else {
        // en chemin vers une case d'où l'escouade n'est pas à un pas : elle fait demi-tour sur place (même avancée)
        if (b.vers !== vers && !carte.voisins(b.vers).includes(vers) && carte.voisins(b.tuile).includes(vers) && b.arrivee !== undefined && !this.prise(b.tuile, b, (carte as { citadelle?: number }).citadelle)) {
          const D = Math.max(0.01, b.arrivee - b.depart), fait = Math.min(D, Math.max(0, jour - b.depart));
          [b.tuile, b.vers] = [b.vers, b.tuile];
          b.depart = jour - (D - fait);
          b.arrivee = b.depart + D;
        }
        b.ordre = vers;
        return true;
      }
    }
    return this.lancerPas(b, vers, jour, carte, true);
  }
  /** C543 : cases d'eau (lacs), posées à chaque avance ; jamais un but de marche. */
  private eau: (id: number) => boolean = () => false;
  /**
   * D137 (Thomas, 2026-12-26 : « Chapitre 1,2,3 on devrait pas voir la corruption s'étendre ») : aucune région libre ne
   * se corrompt ; les régions corrompues du départ le restent, et une bande peut toujours prendre une de nos régions.
   */
  sansExtension = false;
  /** C549 : la bande bloquée `b` rejoint `o` ; `o` garde le but le plus important (citadelle, puis but écrit). */
  /**
   * D367 (Thomas, 31/12 : « des collisions entre des escouades d'ennemis […] elles ont pu tomber sur la même tuile ») :
   * filet de sécurité après chaque pas : deux bandes arrêtées sur une même région (hors citadelle), venues là par un
   * chemin que les règles de marche ne couvrent pas (naissance, pas annulé par une rencontre), ne restent pas l'une dans
   * l'autre. Même famille et sous le plafond de crânes : elles fusionnent (règle C549). Sinon, la dernière venue repart
   * vers une région voisine libre, après l'annonce habituelle (C504). Celle qui se bat ou garde reste.
   */
  private separer(jour: number, carte: { voisins(id: number): number[]; possede(id: number): boolean; citadelle: number; eau?: (id: number) => boolean }, arretees: Set<number>): void {
    const ici = new Map<number, Bande[]>();
    for (const b of this.bandes) if (b.pv > 0 && b.vers === undefined && !b.assaut && !(b.rentre && b.tuile === b.retour)) (ici.get(b.tuile) ?? ici.set(b.tuile, []).get(b.tuile)!).push(b);
    const poids = (x: Bande) => (this.combatSur(x.tuile) ? 4 : 0) + (x.gardien ? 2 : 0) + (x.butFixe ? 1 : 0);
    for (const [t, L] of ici) {
      // D446 : elles se battent côte à côte, dans la même mêlée ; en faire repartir une la montrait par-dessus les autres
      if (L.length < 2 || this.combatSur(t)) continue;
      L.sort((u, v) => poids(v) - poids(u) || u.id - v.id);
      const reste = L[0];
      for (const b of L.slice(1)) {
        if (!reste.gardien && !b.gardien && b.famille === reste.famille && reste.cranes + b.cranes <= this.plafondCranes) { this.fusionner(b, reste, jour); continue; }
        const libre = carte.voisins(t).find((x) => x !== carte.citadelle && !carte.possede(x) && !carte.eau?.(x) && !this.prise(x, b, carte.citadelle))
          ?? carte.voisins(t).find((x) => x !== carte.citadelle && !carte.eau?.(x) && !this.prise(x, b, carte.citadelle));
        if (libre !== undefined && arretees.has(b.id)) {
          b.corrompt = false;
          // contrôle 0.0.476 (chapitre 5) : deux bandes renvoyées le même jour prenaient le même passage, l'une sur l'autre :
          // la suivante part quand la précédente est à mi-chemin
          if (this.lancerPas(b, libre, jour, carte)) for (const o of this.bandes) {
            if (o === b || o.pv <= 0 || o.tuile !== t || o.vers === undefined || o.depart === undefined || o.arrivee === undefined) continue;
            const retard = o.depart + 0.5 * (o.arrivee - o.depart) - b.depart!;
            if (retard > 0) { b.depart! += retard; b.arrivee! += retard; }
          }
        }
      }
    }
  }
  private fusionner(b: Bande, o: Bande, jour: number): void {
    const pv = o.pv + Math.max(0, b.pv);
    this.renforcer(o, b.cranes, jour);
    o.pv = Math.min(o.pvMax, pv);
    const rang = (x: Bande) => (x.but === "citadelle" ? 3 : x.butFixe ? 2 : 1);
    if (rang(b) > rang(o)) {
      o.but = b.but;
      o.cible = b.cible;
      o.butFixe = b.butFixe;
      o.corrompt = false;
    }
    o.lune ||= b.lune;
    o.bloqueDepuis = undefined;
    this.bandes = this.bandes.filter((x) => x !== b);
    this.fusions.push([b.id, o.id]);
  }
  private versCible(depart: number, carte: { voisins(id: number): number[] }, cibleBrute: (id: number) => boolean, evite?: (id: number) => boolean): number | null {
    const cible = (id: number) => cibleBrute(id) && !this.eau(id);
    const prec = new Map<number, number>([[depart, -1]]);
    const file = [depart];
    while (file.length) {
      const a = file.shift()!;
      if (cible(a) && a !== depart) {
        let x = a;
        while (prec.get(x) !== depart) x = prec.get(x)!;
        return x;
      }
      for (const v of carte.voisins(a)) {
        if (prec.has(v) || (evite && evite(v) && !cible(v))) continue;
        prec.set(v, a);
        file.push(v);
      }
    }
    return null;
  }

  /** Dégâts que la bande fait chaque jour sur une case possédée, sans escouade pour la chasser. */
  /**
   * Siège (Thomas, 2026-12-16 : « la citadelle doit pouvoir être assiégée ») : les bandes arrivées sur la case de la
   * citadelle sans escouade pour les combattre l'entourent ; la garnison tire des flèches (dé caché) sur l'une
   * d'elles toutes les 0,5 jour. `degatsJour` grandit avec les Maisons. Rend les bandes tuées.
   */
  private tirCitadelle = 0;
  private siegeEnCours = false;
  siege(jour: number, citadelle: number, degatsJour: number): Bande[] {
    const A = this.bandes.filter((b) => b.tuile === citadelle && b.vers === undefined);
    if (!A.length || this.combatSur(citadelle)) {
      this.tirCitadelle = 0;
      this.siegeEnCours = false;
      return [];
    }
    // C302 : un siège de la citadelle compte comme un combat pour le garde-fou des essais (fil ÉVÉNEMENTS, 18 h 32)
    if (!this.siegeEnCours) { this.siegeEnCours = true; this.combatsOuverts++; }
    this.tirCitadelle += this.pasJours;
    while (this.tirCitadelle >= 0.5) {
      this.tirCitadelle -= 0.5;
      const b = A[Math.floor(this.hasard() * A.length) % A.length];
      const de = 1 + Math.floor(this.hasard() * 6);
      const d = Math.max(1, Math.round(degatsJour * 0.5 * (de / 3.5)));
      b.pv -= d;
      this.coups.push({ tuile: citadelle, camp: "ennemi", degats: d, six: de === 6, jour, bande: b.id });
    }
    const morts = this.bandes.filter((b) => b.pv <= 0);
    this.combatsOuverts += morts.length; // C302 : une bande tuée par la garnison compte aussi
    { const n = this.bandes.length;
      for (const b of this.bandes) if (b.pv <= 0) { this.cranesTues += b.cranes; this.compterDetruite(b); }
      this.bandes = this.bandes.filter((b) => b.pv > 0);
      this.bandesDetruites += n - this.bandes.length; }
    return morts;
  }

  /** Bandes en train d'assiéger la citadelle. */
  assiegeants(citadelle: number): Bande[] {
    return this.combatSur(citadelle) ? [] : this.bandes.filter((b) => b.tuile === citadelle && b.vers === undefined);
  }

  ravages(jour: number, possede: (id: number) => boolean, citadelle = -1): { nourriture: number; population: number; peur: number } {
    // plus de vol d'or (Thomas, 2026-12-16 : « on ne doit pas perdre de l'or quand on est assiégé ») : les brigands
    // pillent les vivres ; sur la case de la citadelle, le siège frappe les murs (voir siege), pas les stocks
    const r = { nourriture: 0, population: 0, peur: 0 };
    for (const b of this.bandes) {
      if (b.vers !== undefined || !possede(b.tuile) || this.combatSur(b.tuile) || b.tuile === citadelle) continue;
      if (b.famille === "brigands") {
        const vol = reglageBrigands(b.cranes).vol * b.cranes;
        r.nourriture += vol;
        if (b.camp !== undefined) b.butin = (b.butin ?? 0) + vol * this.pasJours;
      }
      if (b.famille === "betes") r.population += 0.15 * b.cranes;
      if (b.famille === "morts") r.peur += 0.08 * b.cranes;
      if (b.famille === "engeance") r.peur += 0.15 * b.cranes;
    }
    void jour;
    return r;
  }
}
