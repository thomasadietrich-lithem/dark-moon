declare const __PIECE_OR__: string;
import { dessinerEscorte, type EscorteDessinee } from "./escorte";
import { modeTelephone } from "../ui/ecran";
import { calquesFoyer, dessinerFoyer, FONDU_PURIFIE, type FoyerVu } from "./foyer_os";
/**
 * Carte animée (prototype visuel). Calques venant de art/carte_v15.py : sol 2560 × 1440 (un par saison), eau, glace,
 * régions, texture et bruit des nuages. Coordonnées de carte : 1280 × 720.
 * Saisons fondues l'une dans l'autre ; la neige arrive et fond par plaques (masque de bruit), pas d'un bloc.
 * Profondeur : au déplacement, sol, nuages, voiles et oiseaux glissent à des vitesses différentes.
 * Nuit de pleine lune : la carte s'assombrit, lumière d'argent, la lune paraît dans le ciel.
 * Affichage seulement : aucune règle de jeu ici. Le hasard passe par Rng (jamais Math.random).
 */
import { CarteGL } from "./carte_gl";
import { BRASERO_FX, dessinerFeuBrasero, haloFixe, poserFonte, poserHalo, vacille } from "./brasero_fx";
import { TOUR_FX } from "../data/tour_guet";
import { oublierBarques } from "./barques_peche";
import { CANOPEE, EAU, EMPLACEMENTS, FICHES, GLACE, PONTS, REGIONS, ROUTES, ROUTES_GROUPES, ROUTES_PEINTES, SOLS } from "./ile";
declare const __BRASERO__: {
  meta: {
    taille_px: [number, number]; px_par_px_sol_2560: number; ancrage_px: [number, number];
    lumiere: { ancrage_px: [number, number] };
    poste_ancrage_px?: [number, number]; lanterne_poste?: { ancrage_px: [number, number]; rayon_px_sol: number };
    halo_nuit_poste?: { ancrage_px: [number, number]; rayon_px_sol: number; force: number; couleur: [number, number, number] }[];
  };
  saisons: Record<string, string>; poste?: Record<string, string>;
};
const BRASERO = __BRASERO__;
const imgsBrasero = new Map<string, HTMLImageElement>();
function chargeImg(cle: string, src: string): HTMLImageElement {
  let im = imgsBrasero.get(cle);
  if (!im) { im = new Image(); im.src = src; imgsBrasero.set(cle, im); }
  return im;
}
const imgBrasero = (s: string): HTMLImageElement | undefined => BRASERO.saisons[s] ? chargeImg(s, BRASERO.saisons[s]) : undefined;
const imgPoste = (s: string): HTMLImageElement | undefined => BRASERO.poste?.[s] ? chargeImg(`p_${s}`, BRASERO.poste[s]) : undefined;
import { dessinerEscouade } from "./escouades";
import { barque, dessinerColonne, dessinerReleve, typeAllie } from "./troupes";
import { rangRecherche } from "../core/rangs";
import { PATROUILLE } from "../sim/patrouille";
import { cadreRuine, dessinerBatiments, dessinerChantiers, dessinerLumieres, imagePeinte, peintEn, peintureCase, choisirCitadellePeintures } from "./batiments";
import { dessinerFins, type FinChantier } from "./fin_chantier";
import { dessinerLieux, oublierPlaces, dessinerLumieresLieux } from "./lieux";
import type { LieuPose } from "../core/lieux";
import { Rng } from "../core/rng";
import { Fog } from "./brouillard";
import { FogFx } from "./brouillard_fx";
import { EclairciesBrume, VENT, nuagesUnis } from "./eclaircies_brume";
import { Camera, MW, MH } from "../ui/camera";
import { FONDU_FERMEES } from "../data/cartes";
import { BIOME_NOM, RESSOURCE_NOM, type Fiche, type Statut, STATUT_COULEUR } from "../data/carte";
import { tr } from "../i18n/i18n";
import { SAISONS, type Saison } from "../core/calendrier";
import { picto, ALPHA_CHOISI } from "./pictos";
import "./pictos_extra";
import { Meteo } from "./meteo";
import { CENDRES_JOURS as CENDRES_JOURS_RUINE } from "../data/batiments";
import { REGARD } from "../data/regard";
import { relierRive } from "./rive";

/** Ponts des routes (art/export/ponts.json), en coordonnées 1280 × 720. */
/** Routes peintes de la carte (art/batiments/routes_carte.json ÷ 2), en coordonnées 1280 × 720. */
/** Chemins que chaque groupe peint trace jusqu'au réseau (art/batiments/routes_groupes.py), par nom d'image. */
import { activerVariation, routesGroupeVariation, variationActive } from "./variation";
import { ROUTE_TERRE, ROUTE_TRAIT, ROUTE_TRONCON_MIN } from "../data/routes";
import { dessinerRouteRecit, tracerRouteRecit } from "./route_recit";
/** Masque des houppiers (art/carte/canopee.py), opacité = arbre (C188). */
/** Trait des pistes, calé sur les routes peintes de la carte (C194). */
declare const __NUAGES_TEX__: string;
declare const __NUAGES_BRUIT__: string;

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.src = src;
  });
}

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

interface Sparkle { x: number; y: number; phase: number; speed: number; len: number; ice: number }
interface Veil { x: number; y: number; vx: number; sprite: HTMLCanvasElement; shadow: HTMLCanvasElement; alpha: number }
interface Bird { x: number; y: number; vx: number; vy: number; flap: number; size: number }
interface Light { x: number; y: number; vx: number; vy: number; r: number }

export interface Options { numeros: boolean; pictos: boolean; oiseaux: boolean; voiles: boolean; eclaircies: boolean; meteo: boolean; profondeur: boolean; brouillardVivant: boolean; webgl: boolean }

/** D176 : places fixes des tours de guet, par carte peinte (unités de carte 1280×720). */
const TOURS_FIXES: Record<string, Record<number, [number, number]>> = { avalune_5: { 2: [440.5, 584.5] } };

/** D262 : une consommation montrée sur une escouade (ressource, quantité, hors des frontières, âge en s). */
export type Conso = { r: string; n: number; rouge: boolean; age: number };

export class AnimatedMap {
  readonly fiches: Fiche[] = FICHES;
  /** Biomes et ressources de la carte de base, pour revenir en arrière après une variation (fil CARTE). */
  private fichesBase: Fiche[] = FICHES.map((f) => ({ ...f }));
  private solsBase = new Map<Saison, HTMLImageElement>();
  private variationVoulue = "";
  hidden = new Set<number>(this.fiches.filter((f) => f.cachee).map((f) => f.id));
  selected: number | null = null;
  /** Statut des cases découvertes (sans statut = explorée ; cachée = non explorée). */
  statuts = new Map<number, Statut>();
  private statutLayers = new Map<string, { c: HTMLCanvasElement[]; x0: number; y0: number }>();
  private bounds: { x0: number; y0: number; x1: number; y1: number }[] = [];
  /** Case de la citadelle (départ) et cases découvertes au départ (v0.0.10 : 2 ou 3 seulement). */
  citadelle = -1;
  /** Case la plus centrale de la zone de départ dessinée (point de repère pour placer la citadelle). */
  private centreDepart = -1;
  depart: number[] = [];
  /** Picto et niveau du bâtiment de chaque case qui en a un (donnés par le jeu). */
  batiments = new Map<number, { picto: string; niveau: number }>();
  /** Fin de l'animation de découverte de chaque case : le picto apparaît à la fin. */
  private revealAt = new Map<number, number>();
  private territoire = canvas(MW, MH);
  /** Calcul du territoire sur le processeur ; la copie affichée reste sur la carte graphique (sinon envoi à chaque image). */
  private territoireCalc = canvas(MW, MH);
  private selVide = true;
  private territoireCle = "";
  /** Cases en cours d'annexion et leur avancement (0 à 1) : le territoire s'y étend peu à peu. */
  annexion = new Map<number, number>();
  /** Groupes de bâtiments peints à dessiner (noms d'images, posés par le jeu). */
  peintures: string[] = [];
  /** Vrai si la recherche qui exploite cette ressource est acquise (fourni par le jeu). */
  ressourceConnue: (r: string) => boolean = () => true;
  /** Groupes en chantier : nom de l'image visée → avancement (0 à 1). */
  chantiersPeints = new Map<string, number>();
  /** Point de départ imposé par le scénario (coordonnées de carte), avant l'initialisation. */
  departImpose: [number, number] | null = null;
  /** Images des champs de blé : en jachère l'hiver. */
  jachere = new Set<string>();
  /** Prospection en cours : bulles sur les cases qui portent cette ressource, jusqu'à `fin` (secondes). */
  /** Expéditions en cours (une loupe qui flâne) et gains qui montent de la citadelle à leur retour. */
  expeditions: { ressource: string; t0: number; cibles: number[]; /** C326 : la dernière cible est la bonne */ fin?: boolean; prog?: number }[] = [];
  /**
   * Combats en cours (Thomas, 2026-12-17 18 h 45 : sur la bordure, le brouillard proche se disperse le temps du
   * combat) : centres en coordonnées de carte. Les trous s'ouvrent et se referment en douceur.
   */
  combatsVisibles: { cle: number; x: number; y: number }[] = [];
  private trous = new Map<number, { x: number; y: number; a: number }>();
  private calqueTrous: HTMLCanvasElement | null = null;
  private dernierTrou = 0;
  private nuagesVent: HTMLCanvasElement | null = null;
  private eclairciesBrume = new EclairciesBrume();
  gains: { picto: string; quantite: number; t0: number; x?: number; y?: number; /** Écrit après le nombre (« / mois »). */ suffixe?: string; /** Un habitant est mort ici : « −1 » en rouge, plus gros et plus longtemps (D309). */ mort?: boolean }[] = [];
  /** Chantiers qui viennent de finir : poussière et reflet (lot 2 de l'audit de l'expérience du joueur). */
  fins: FinChantier[] = [];
  /** Caisses de prospection à ramasser (C219), en coordonnées de carte. */
  /** D432 : la charrette escortée. */
  escorte: EscorteDessinee | null = null;
  caisses: { stock: string; x: number; y: number; clignote?: boolean }[] = [];
  /** Cases dont le bâtiment est peint sur la carte : leur picto n'est plus dessiné. */
  tuilesPeintes = new Set<number>();
  /** Bandes ennemies et mêlées : dessinées par le jeu (coordonnées de carte), avant les escouades. */
  /** Campagne 2 : le mal des ardents, au sol (taches, plants) puis par-dessus (pastilles). */
  dessinerMaladie: ((g: CanvasRenderingContext2D, px: number, couche: "sol" | "dessus") => void) | null = null;
  /** D334 : la pastille « Infectée » est au même endroit que le nom de la région touchée. */
  sansNom?: (id: number) => boolean;
  /** D423 : la roue est ouverte ; le nom « Citadelle » passerait sous « Stockage ». */
  sousRoue = false;
  dessinerTroupes: ((g: CanvasRenderingContext2D, px: number, t: number, couche: "sol" | "brume") => void) | null = null;
  /** Cases reliées à une case (terre ou pont). */
  private anneaux: number[] = [];
  private anneauxDe = -1;
  /** Nombre de cases à traverser depuis la citadelle (1 = voisine). */
  anneau(id: number): number {
    if (this.anneauxDe !== this.citadelle) {
      this.anneauxDe = this.citadelle;
      this.anneaux = this.fiches.map(() => Infinity);
      if (this.citadelle >= 0) {
        this.anneaux[this.citadelle] = 0;
        const file = [this.citadelle];
        while (file.length) {
          const a = file.shift()!;
          for (const b of this.voisins(a)) if (this.anneaux[b] === Infinity) { this.anneaux[b] = this.anneaux[a] + 1; file.push(b); }
        }
      }
    }
    const n = this.anneaux[id];
    return Number.isFinite(n) ? n : 1;
  }

  /**
   * C471 (Thomas, 2026-12-21 15 h 54, à l'essai, brief troupes §10) : plus de barque. Les cases se touchent par la terre
   * ou un pont ; un lac touche les cases de sa rive (pour la pêche), sans relier les rives entre elles. La recherche
   * « Barques » (âge V) rend l'ancienne règle : fleuves et lacs se traversent en barque (C404).
   */
  barques = false;
  /** Voisins pour le joueur : par la terre, un pont, la rive d'un lac, ou en barque une fois la recherche faite. */
  voisins(id: number): number[] {
    if (this.barques) return [...new Set([...(this.relies[id] ?? []), ...(this.reliesEau[id] ?? [])])];
    const out = new Set(this.relies[id] ?? []);
    const lac = this.caseDEau(id);
    for (const j of this.reliesEau[id] ?? []) if (lac !== this.caseDEau(j)) out.add(j);
    return [...out];
  }
  /**
   * C471 : cases d'où l'on peut atteindre « id » pour l'explorer ou la revendiquer. Sans barque, un lac n'ouvre jamais
   * la rive d'en face : seules les cases de terre comptent (Thomas : « un lac annexé ne sert pas de passage »).
   */
  accesVers(id: number): number[] {
    return this.barques ? this.voisins(id) : this.voisins(id).filter((j) => !this.caseDEau(j));
  }
  /**
   * C471 : voisins à pied pour les escouades et les bandes. L'hiver, un lac gelé se traverse (pas les fleuves) ; sinon la
   * terre et les ponts seulement (plus les barques une fois la recherche faite, pour nous).
   */
  voisinsAPied(id: number, nous = true): number[] {
    if (nous && this.barques) return this.voisins(id);
    // une troupe restée sur un lac au dégel regagne sa rive
    if (!this.gele) return this.caseDEau(id) ? [...(this.reliesEau[id] ?? [])].filter((j) => !this.caseDEau(j)) : this.voisinsTerre(id).filter((j) => !this.caseDEau(j));
    const out = new Set(this.voisinsTerre(id));
    const lac = this.caseDEau(id);
    for (const j of this.reliesEau[id] ?? []) if (lac !== this.caseDEau(j) || lac) out.add(j);
    return [...out];
  }
  /** Voisins par la terre ou un pont seulement (les ennemis n'ont pas de barques). */
  voisinsTerre(id: number): number[] {
    return [...(this.relies[id] ?? [])];
  }
  /** Régions qui se touchent, même séparées par le fleuve. */
  voisinsEau(id: number): number[] {
    return [...(this.reliesEau[id] ?? [])];
  }
  /** Escouades à dessiner (posées par le jeu à chaque image) : pied du porte-étendard, rang, marche en cours. */
  /** D237 : relèves des morts de la Fossoyeuse en cours (âge en secondes). */
  releves: { x: number; y: number; n: number; age: number; graine: number }[] = [];
  troupes: { x: number; y: number; rang: number; /** D27 : morts relevés par la Fossoyeuse */ mort?: boolean; choisie: boolean; pv?: number; /** D138 : hors frontières en hiver */ froid?: boolean; vers?: [number, number]; trace?: [number, number][]; decalage: number; hommes?: number; colonne?: { ch: { pts: [number, number][]; cum: number[] }; L: number; hommes: number }; /** D262 : ce qu'elle consomme en ce moment */ conso?: Conso[]; /** D293 : tissu de l'étendard à gauche de la hampe (porte-étendard tourné) */ etendardGauche?: boolean }[] = [];
  /** D293 : consommation imposée à toutes les escouades (planches et essais seulement). */
  consoEssai: Conso[] | null = null;
  /** D293 : ancienne place (0.0.465), pour les planches avant/après. */
  consoAncien = false;
  /** D262 : armes prises au début d'un combat, à côté de la mêlée. */
  consoCombats: { x: number; y: number; n: number; age: number }[] = [];
  /**
   * D262 (Thomas, 28/12 : pile fixe à côté de l'étendard, choix D ; « dehors » = hors des frontières, chiffre en rouge,
   * sans triangle) : une place par ressource (or, nourriture, bois), le chiffre en négatif, 1,5 s puis il s'efface.
   */
  private dessinerConso(g: CanvasRenderingContext2D, px: number): void {
    const VIE = 1.5;
    const un = (x: number, y: number, r: string, n: number, rouge: boolean, age: number): void => {
      if (age > VIE) return;
      const a = Math.min(1, age * 5, (VIE - age) * 2.5), T = 14 * px, txt = `\u2212${n}`;
      g.save();
      g.font = `bold ${17 * px}px Georgia, serif`;
      const lw = g.measureText(txt).width, x0 = x - 12 * px - T - 5 * px, x1 = x + 3 * px + lw + 6 * px, rr = 11 * px;
      g.globalAlpha = a * 0.82;
      g.beginPath(); g.roundRect(x0, y - rr, x1 - x0, 2 * rr, rr);
      g.fillStyle = "rgba(22,14,26,.78)"; g.fill();
      g.lineWidth = 1.5 * px; g.strokeStyle = rouge ? "rgba(255,110,95,.75)" : "rgba(240,225,200,.45)"; g.stroke();
      g.restore();
      picto(g, r, x - 12 * px, y, T, a, "couleur");
      g.save();
      g.globalAlpha = a;
      g.font = `bold ${17 * px}px Georgia, serif`;
      g.textAlign = "left"; g.textBaseline = "middle";
      g.lineWidth = 3 * px; g.strokeStyle = "rgba(16,10,20,.9)";
      g.fillStyle = rouge ? "#ff5b4d" : "#f4e8dc";
      g.strokeText(txt, x + 3 * px, y); g.fillText(txt, x + 3 * px, y);
      g.restore();
    };
    // D293 (Thomas, 29/12 : « précisément au-dessus ou en dessous en cas d'inversion du drapeau ») : la pile est
    // centrée sur l'axe du tissu de l'étendard et collée à lui, à tous les zooms (repères en unités de carte, tirés de
    // l'escouade dessinée, mesurés à l'écran : axe du tissu à +23,5, haut du tissu à −41, point de l'escouade à 0). Les pictos s'empilent dans l'ordre
    // où ils sont arrivés, le plus ancien contre le tissu. L'écu (main.ts) monte d'autant pour laisser la place.
    // Étendard tourné (tissu à gauche de la hampe) : même centrage, la pile passe sous les pieds.
    for (const e of this.troupes) {
      const l = [...(this.consoEssai ?? e.conso ?? [])].sort((a, b) => b.age - a.age);
      l.forEach((c, i) => {
        if (this.consoAncien) { const rang = c.r === "or" ? 0 : c.r === "bois" ? 2 : 1; un(e.x + 112 * px, e.y + (-112 + rang * 25) * px, c.r, c.n, c.rouge, c.age); return; }
        if (e.etendardGauche) un(e.x - 23.5, e.y + (26 + i * 25) * px, c.r, c.n, c.rouge, c.age);
        else un(e.x + 23.5, e.y - 41 - (15 + i * 25) * px, c.r, c.n, c.rouge, c.age);
      });
    }
    for (const c of this.consoCombats) un(c.x - 150 * px, c.y + 45 * px, "armes2", c.n, false, c.age);
  }
  private now = 0;
  options: Options = { numeros: false, pictos: true, oiseaux: true, voiles: true, eclaircies: true, meteo: true, profondeur: true, brouillardVivant: true, webgl: true };
  /** C464 : calques pleine carte en WebGL (null : pas de WebGL sur cet appareil, dessin 2D). */
  private gl: CarteGL | null | undefined;
  /** C464 : change à chaque nouveau brouillard, pour renvoyer ses calques à la carte graphique. */
  private versionBrume = 0;
  /** C469 : cases reprises à l'ennemi, avec l'instant (secondes réelles) du début de l'animation. */
  private reprisesAnim = new Map<number, number>();
  /** C469 (Thomas, 2026-12-21, §9 du brief troupes) : la case reprise s'anime (cendre qui s'efface, liseré doré). */
  animerReprise(id: number): void { this.reprisesAnim.set(id, performance.now() / 1000); }
  /**
   * D328 : l'ancienne carte rend tout de suite la mémoire de ses calques (sinon elle attend le ramasse-miettes, et un
   * téléphone peut fermer la page avant). Vide les canevas et les images qu'elle garde, à un ou deux niveaux.
   */
  liberer(): void {
    const vus = new Set<object>();
    const vider = (v: unknown, n: number): void => {
      if (v instanceof HTMLCanvasElement) { v.width = 0; v.height = 0; return; }
      if (v instanceof HTMLImageElement) { v.removeAttribute("src"); return; }
      if (typeof ImageBitmap !== "undefined" && v instanceof ImageBitmap) { v.close(); return; }
      if (n <= 0 || !v || typeof v !== "object" || vus.has(v) || v instanceof Node || ArrayBuffer.isView(v)) return;
      vus.add(v);
      if (v instanceof Map) { for (const x of v.values()) vider(x, n - 1); v.clear(); return; }
      if (v instanceof Set) { for (const x of v) vider(x, n - 1); v.clear(); return; }
      if (Array.isArray(v)) { for (const x of v) vider(x, n - 1); return; }
      for (const x of Object.values(v)) vider(x, n - 1); // objets de la carte aussi (brouillard, météo…)
    };
    for (const v of Object.values(this)) vider(v, 4);
    this.ready = false;
  }
  /** D328 : la carte d'une nouvelle île reprend le contexte WebGL de l'ancienne (un navigateur en limite le nombre). */
  reprendreGL(ancienne: AnimatedMap): void {
    if (ancienne.gl === undefined) return;
    this.gl = ancienne.gl;
    ancienne.gl = null;
    this.gl?.oublierTextures();
  }
  /** C464 : WebGL même sans vraie carte graphique (essais, « ?gl=1 »). */
  forcerWebGL = false;
  /** C464 : la carte est-elle dessinée en WebGL à cette image ? (essais, mesure) */
  get enWebGL(): boolean { return !!this.options.webgl && !!this.gl?.actif; }
  /** Poids des saisons et nuit de pleine lune (0 à 1), donnés à chaque image par le calendrier. */
  poids: Record<Saison, number> = { printemps: 0, ete: 1, automne: 0, hiver: 0 };
  /** Lacs gelés en hiver : on les traverse à pied, sans barque ni lenteur (Thomas, 2026-12-17 22 h 16). */
  get gele(): boolean {
    return this.poids.hiver > 0.6;
  }
  /**
   * D218 (Thomas, 2026-12-27 15 h 09) : une marche garde le même état du lac de bout en bout. main.ts le pose le temps
   * d'un calcul de trajet : gelé seulement si le lac l'est au départ ET à l'arrivée ; sinon la troupe qui traversait la
   * glace sautait d'un coup sur la rive au dégel (ou coupait par la glace au gel, en pleine marche).
   */
  geleTrajet: boolean | null = null;
  private get glace(): boolean {
    return this.geleTrajet ?? this.gele;
  }
  nuit = 0;
  /** La pleine lune du moment est une lune de sang. */
  sang = false;
  /** Couleur du ciel au-delà de la carte (lue sur la texture des nuages). */
  ciel = "#8e8aa8";
  private sols = new Map<Saison, HTMLImageElement>();
  /** D328 : les sols de la carte sont là (sinon elle se dessine en noir) ; le voile du passage attend ce moment. */
  get solsCharges(): boolean { return SAISONS.every((k) => this.sols.has(k)); }
  ready = false;
  private neighbors: Set<number>[] = [];
  /**
   * Cases reliées par la terre (Thomas, 2026-12-16 : « On ne doit pas pouvoir explorer / revendiquer un territoire
   * sans connexion physique (pas rivière / lac) ») : une frontière commune qui n'est pas toute en eau, ou un pont.
   */
  private relies: Set<number>[] = [];
  private reliesEau: Set<number>[] = [];
  readonly meteo = new Meteo(new Rng(7));
  private calqueMeteo: HTMLCanvasElement | null = null;
  /** Jeu en pause : la météo se fige. */
  pause = false;
  /** Peinture de la citadelle dont les feux sont éteints (plus de bois une nuit de pleine lune). */
  sansFeu: string | null = null;
  private fog?: Fog;
  private fx?: FogFx;
  private ids = new Uint8Array(MW * MH);
  private rng = new Rng(20261216);
  private sparkles: Sparkle[] = [];
  private veils: Veil[] = [];
  private birds: Bird[] = [];
  private lights: Light[] = [];
  private nextFlock = 2;
  private selLayer = canvas(MW, MH);
  /** s0x regions_fermees (Thomas, 2026-12-19 16 h) : contrées hors de la mission, ni exploration ni revendication. */
  fermees = new Set<number>();
  /** Thomas (2026-12-23) : cases GRISÉES (rayures, cadenas) = limites de carte du chapitre, jamais ouvertes en cours de
   *  partie. Les autres cases fermées (ouvertes plus tard par le scénario) restent seulement dans la brume. */
  grises = new Set<number>();
  /** C457 : cases qu'on ne trouve qu'avec l'éclaireur (eclaireur_seul) : pas de boussole de fouille, pas d'exploration à la main. */
  introuvables = new Set<number>();
  /** Cases qui portent un brasero (s03 rév. 14). */
  braseros: number[] = [];
  /** Braseros sans feu, faute de bois (variateur « Le feu a faim »). */
  braserosEteints: number[] = [];
  /** Sol d'avant la neige, qui reparaît sous la neige fondue des braseros (D29). */
  private solAvantNeige: Saison = "automne";
  /**
   * D78 (Thomas, 2026-12-24 16 h 41 : les braseros « tombent vraiment au milieu des zones de production, donc on a
   * l'impression que ça crame ») : le brasero se pose au bord de sa case, hors du bâtiment peint et du picto du centre,
   * sur la première place qui convient (toujours la même pour une case). Sinon, l'ancien emplacement fixe.
   */
  private placesBraseros = new Map<number, [number, number]>();
  private placesDe: unknown = null;
  private placesTours = new Map<number, [number, number]>();
  private placesVar = "";
  private placeBrasero(id: number): [number, number] {
    if (this.placesDe !== this.fiches || this.placesVar !== variationActive()) { this.placesBraseros.clear(); this.placesTours.clear(); this.placesDe = this.fiches; this.placesVar = variationActive(); } // autre carte
    const deja = this.placesBraseros.get(id);
    if (deja) return deja;
    return this.placer(id, this.placesBraseros);
  }
  /**
   * D170 (Thomas, 2026-12-26 18 h 09 : tour en pierre, variante D) : le brasero n'est plus au pied de la tour ; la tour a
   * sa propre place, au sec et hors des champs (D169), à 26 unités au moins du brasero.
   */
  placeTour(id: number): [number, number] {
    if (this.placesDe !== this.fiches || this.placesVar !== variationActive()) { this.placesBraseros.clear(); this.placesTours.clear(); this.placesDe = this.fiches; this.placesVar = variationActive(); }
    const deja = this.placesTours.get(id);
    if (deja) return deja;
    const br = this.placeBrasero(id);
    if (!this.placesBraseros.has(id)) return [br[0] - 26, br[1] - 8]; // pas encore calculé : on recalculera
    // D176 (fil BÂTIMENTS, 26/12) : places fixes là où la région est trop pleine (fosses de la briqueterie)
    const fixe = TOURS_FIXES[variationActive()]?.[id];
    if (fixe && Math.hypot(fixe[0] - br[0], (fixe[1] - br[1]) / 0.8) >= 26) { this.placesTours.set(id, fixe); return fixe; }
    return this.placer(id, this.placesTours, br, this.placesTroupes?.(id));
  }
  /** D391 : où les escouades se tiennent sur une case (main.ts, placeSur) ; la tour de guet s'en écarte. */
  placesTroupes?: (id: number) => [number, number][];
  private placer(id: number, cache: Map<number, [number, number]>, eviter?: [number, number], troupes?: [number, number][]): [number, number] {
    const e = EMPLACEMENTS[String(id)];
    const f = this.fiches[id], ancien: [number, number] = e ? [e[0] * 0.5, e[1] * 0.5] : [f.x, f.y];
    // D132 (Thomas, 2026-12-26 : « toujours au milieu de la tuile, donc ils tombent dans les champs ») : seul le dessin
    // du niveau 1 était évité, et les champs des niveaux 2 et 3 sont bien plus grands ; on évite les trois niveaux
    // du niveau 1 (son rectangle) était évité, et les champs des niveaux 2 et 3 sont bien plus grands ; on regarde
    // maintenant les pixels peints des trois niveaux autour du feu
    const noms = [1, 2, 3].map((n) => peintureCase(id, n)).filter((n): n is string => !!n);
    // audit D175 (26/12, trous d'argile) : les fosses d'une briqueterie voisine débordent sur la région ; on évite aussi
    // les dessins des régions voisines
    const autres = this.voisinsTerre(id).flatMap((v) => [1, 2, 3].map((n) => peintureCase(v, n))).filter((n): n is string => !!n && !noms.includes(n));
    if (noms.some((n) => peintEn(n, f.x, f.y) === undefined)) return ancien; // dessin pas encore chargé : on recalculera
    if (!this.eau) return ancien; // D169 : masque de l'eau pas encore prêt, on recalculera
    const sol = this.sols.get("ete");
    if (!sol || !sol.complete || !sol.naturalWidth) return ancien; // audit D175 : fosses pas encore lisibles
    const peint = (x: number, y: number) =>
      noms.reduce((n, nom, k) => n + (peintEn(nom, x, y) ? (k === 0 ? 3 : 1) : 0), 0) + autres.reduce((n, nom) => n + (peintEn(nom, x, y) ? 2 : 0), 0);
    const dedans = (x: number, y: number) => this.regionAt(x, y) === id;
    let mieux: [number, number] | null = null, note = -Infinity;
    // D176 (bâtiments +25 %, fil BÂTIMENTS 26/12) : plus de places essayées, plus loin du centre, pour rester hors du peint
    let meilleurSous = Infinity;
    for (const passe of [0, 1]) for (const r of passe ? [12, 22, 30, 40, 50, 60, 70, 80, 92, 104, 118] : [34, 44, 26, 54, 64, 18, 74, 84, 96, 108]) for (let a = 0; a < (passe ? 36 : 24); a++) {
      if (passe && meilleurSous === 0) break; // 2e passe seulement si tout touche encore un bâtiment
      const ang = (a / (passe ? 36 : 24)) * Math.PI * 2 + 0.3, x = f.x + Math.cos(ang) * r, y = f.y + Math.sin(ang) * r * 0.8;
      if (!dedans(x, y)) continue;
      if (eviter && (x - eviter[0]) ** 2 + ((y - eviter[1]) / 0.8) ** 2 < 26 * 26) continue;
      let n = 0;
      for (let q = 0; q < 8; q++) if (dedans(x + Math.cos((q * Math.PI) / 4) * 12, y + Math.sin((q * Math.PI) / 4) * 12)) n++;
      if (n < 8) continue; // trop près du bord : le feu déborderait sur la voisine (audit D175 : jamais moins de 8 sur 8)
      // audit D175 : jamais au centre d'un dessin de bâtiment (trous d'argile, fosses) à la 1re passe
      if (!passe && peint(x, y) > 0) continue;
      // D169 (Thomas, 2026-12-26 18 h 47 : « Braseros au milieu du lac ») : jamais dans l'eau, ni au ras de la rive
      if (this.mouille(x, y)) continue;
      // sous le niveau 1, bien pire que sous les niveaux 2 et 3, qu'on ne bâtit pas toujours ; le feu et son halo
      let sous = 0;
      for (const [dx, dy] of [[0, 0], [7, 0], [-7, 0], [0, 6], [0, -6], [5, 4], [-5, 4], [5, -4], [-5, -4]]) sous += 10 * peint(x + dx, y + dy);
      // D391 (coordinateur, 31/12 : la tour se perdait derrière une escouade) : hors des places des escouades
      // (soldats et étendard : 28 de part et d'autre, 50 au-dessus du pied ; la tour : 12 et 50)
      const gene = troupes ? troupes.reduce((n, [tx, ty]) => n + (Math.abs(x - tx) < 40 && y - ty > -50 && y - ty < 64 ? 1 : 0), 0) : 0;
      const s = -sous - gene * 40 - Math.abs(r - 36) * 0.2 + (y > f.y ? 2 : 0); // plutôt en bas, devant la case
      if (s > note) { note = s; mieux = [x, y]; meilleurSous = sous; }
    }
    // D169 : aucune place sèche près du centre : la terre la plus proche de la case, plus loin s'il le faut
    if (!mieux) for (const r of [74, 86, 100, 116, 134]) for (let a = 0; a < 24 && !mieux; a++) {
      const ang = (a / 24) * Math.PI * 2, x = f.x + Math.cos(ang) * r, y = f.y + Math.sin(ang) * r * 0.8;
      if (dedans(x, y) && !this.mouille(x, y) && (!eviter || (x - eviter[0]) ** 2 + (y - eviter[1]) ** 2 > 400)) mieux = [x, y];
    }
    const p = mieux ?? this.terreProche(ancien[0] - (eviter ? 24 : 0), ancien[1], id);
    cache.set(id, p);
    return p;
  }
  /** Parties libres : lieux de l'intrigue dessinés sur leur case. */
  lieux: LieuPose[] = [];
  /** C421 : cases avec une tour de guet (dessinée à côté du brasero). */
  tours: number[] = [];
  private fermeesLayer = canvas(MW, MH);
  private fermeesVide = true;
  private fermeesRayures: HTMLCanvasElement | null = null;
  /** Cases en cours d'annexion, dont les bords n'ont pas de pointillés du brouillard. */
  private fogConquete = new Set<number>();
  private snowMask = canvas(320, 180);
  private snowTmp = canvas(MW, MH);
  private snowNoise = new Float32Array(320 * 180);
  private tex?: HTMLImageElement;

  constructor() {
    for (let i = 0; i < 5; i++) this.veils.push(this.makeVeil(this.rng.next() * MW * 1.4 - MW * 0.2));
    for (let i = 0; i < 3; i++) {
      this.lights.push({ x: this.rng.next() * MW, y: this.rng.next() * MH, vx: 4 + this.rng.next() * 6, vy: (this.rng.next() - 0.5) * 4, r: 180 + this.rng.next() * 140 });
    }
    void this.init();
  }

  private async init(): Promise<void> {
    // fil AUDIT DE PERFORMANCE (2026-12-23) : les sols des saisons (4 × 270-440 Ko) ne partent plus au lancement ; ceux
    // de la carte de la mission se chargent quand elle est choisie (la carte de base n'est plus téléchargée pour rien)
    const [eau, regions, tex, bruit, glace] = await Promise.all([load(EAU), load(REGIONS), load(__NUAGES_TEX__), load(__NUAGES_BRUIT__), load(GLACE)]);
    const c = canvas(MW, MH);
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(regions, 0, 0);
    const rd = g.getImageData(0, 0, MW, MH).data;
    for (let i = 0; i < MW * MH; i++) this.ids[i] = rd[i * 4];
    this.bounds = this.fiches.map(() => ({ x0: MW, y0: MH, x1: 0, y1: 0 }));
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        const v = this.ids[y * MW + x];
        if (!v) continue;
        const b = this.bounds[v - 1];
        if (x < b.x0) b.x0 = x;
        if (x > b.x1) b.x1 = x;
        if (y < b.y0) b.y0 = y;
        if (y > b.y1) b.y1 = y;
      }
    }
    // la citadelle : la case découverte la plus centrale de la zone de départ dessinée sur la carte
    const vis = this.fiches.filter((f) => !f.cachee && f.biome !== "lac" && f.biome !== "landes");
    if (vis.length) {
      const mx = vis.reduce((a, f) => a + f.x, 0) / vis.length;
      const my = vis.reduce((a, f) => a + f.y, 0) / vis.length;
      this.citadelle = vis.reduce((a, f) => (Math.hypot(f.x - mx, f.y - my) < Math.hypot(a.x - mx, a.y - my) ? f : a)).id;
      this.centreDepart = this.citadelle;
    }
    // voisinage des régions (pour n'explorer que les cases qui touchent une case découverte)
    this.neighbors = this.fiches.map(() => new Set<number>());
    for (let y = 0; y < MH - 1; y++) {
      for (let x = 0; x < MW - 1; x++) {
        const a = this.ids[y * MW + x];
        for (const b of [this.ids[y * MW + x + 1], this.ids[(y + 1) * MW + x]]) {
          if (a && b && a !== b) {
            this.neighbors[a - 1].add(b - 1);
            this.neighbors[b - 1].add(a - 1);
          }
        }
      }
    }
    this.eauBase = eau;
    this.glaceBase = glace;
    this.appliquerEau(eau, glace, PONTS);
    if (this.variationVoulue) await this.chargerEau(this.variationVoulue);
    g.clearRect(0, 0, MW, MH);
    g.drawImage(bruit, 0, 0, 320, 180);
    const nd = g.getImageData(0, 0, 320, 180).data;
    for (let i = 0; i < 320 * 180; i++) this.snowNoise[i] = nd[i * 4] / 255;
    g.drawImage(tex, 0, 0);
    const sky = g.getImageData(4, 4, 1, 1).data;
    this.ciel = `rgb(${sky[0]},${sky[1]},${sky[2]})`;
    this.tex = tex;
    // départ (Thomas, 2026-12-16 : « commencer la partie sur la cellule vierge au-dessus, afin d'avoir les briques,
    // la forêt et le champ à côté ») : la citadelle sur la friche proche du centre de départ qui touche une argilière,
    // un bois et un pré ; on voit la citadelle et ces trois voisines.
    this.placerCitadelle(this.departImpose);
    this.fog = new Fog(regions, bruit, tex);
    // C244 : pluie et ronds au sol seulement sur les zones découvertes (la mer et les bords restent mouillés)
    this.meteo.visible = (x, y) => {
      if (x < 0 || y < 0 || x >= MW || y >= MH) return false;
      const r = this.regionAt(x, y);
      return r === null || !this.hidden.has(r);
    };
    this.meteo.degage = (x, y) => {
      if (x < 0 || y < 0 || x >= MW || y >= MH) return false;
      const r = this.regionAt(x, y);
      return r !== null && !this.hidden.has(r);
    };
    this.fx = new FogFx(this.fog.ids, this.fog.noise);
    this.reinitialiser();
    this.ready = true;
  }

  /**
   * Eau, glace et ponts (fil CARTE, Thomas 2026-12-19 : le lac 4 d'Avalune III devient une friche traversée par le
   * ruisseau, avec un pont) : masque de l'eau, liaisons par la terre, reflets. Recalculés quand la variation change.
   */
  private eauBase?: HTMLImageElement;
  private glaceBase?: HTMLImageElement;
  private ponts: [number, number][] = PONTS;
  /** D366 : un point est-il sous un pont (barques) ? */
  sousPont(x: number, y: number): boolean { return this.ponts.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < 15 * 15); }
  private appliquerEau(eau: HTMLImageElement, glace: HTMLImageElement, ponts: [number, number][]): void {
    this.ponts = ponts;
    const c = canvas(MW, MH);
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(glace, 0, 0);
    const gd = g.getImageData(0, 0, MW, MH).data;
    g.clearRect(0, 0, MW, MH);
    g.drawImage(eau, 0, 0);
    const wd = g.getImageData(0, 0, MW, MH).data;
    this.eau = new Uint8Array(MW * MH);
    oublierPlaces();
    oublierBarques();
    for (let i = 0; i < MW * MH; i++) this.eau[i] = wd[i * 4] >= 76 ? 1 : 0;
    // liaisons par la terre : on compte les points de frontière hors de l'eau, puis on ajoute les ponts
    const terre = new Map<number, number>(), bord = new Map<number, number>();
    for (let y = 0; y < MH - 1; y++) {
      for (let x = 0; x < MW - 1; x++) {
        const i = y * MW + x;
        const a = this.ids[i];
        for (const j of [i + 1, i + MW]) {
          const b = this.ids[j];
          if (a && b && a !== b) {
            const k = Math.min(a, b) * 256 + Math.max(a, b);
            bord.set(k, (bord.get(k) ?? 0) + 1);
            if (wd[i * 4] < 76 && wd[j * 4] < 76) terre.set(k, (terre.get(k) ?? 0) + 1);
          }
        }
      }
    }
    this.relies = this.fiches.map(() => new Set<number>());
    const relier = (a: number, b: number) => {
      this.relies[a].add(b);
      this.relies[b].add(a);
    };
    // au moins une vraie frontière (plus qu'un coin) hors de l'eau
    for (const [k, n] of terre) if (n >= 14) relier(Math.floor(k / 256) - 1, (k % 256) - 1);
    // C404 (Thomas, 2026-12-20 19 h 12) : un fleuve se traverse comme un lac (pas pour les ennemis)
    this.reliesEau = this.fiches.map(() => new Set<number>());
    for (const [k, n] of bord) if (n >= 14) {
      const x = Math.floor(k / 256) - 1, y = (k % 256) - 1;
      this.reliesEau[x].add(y);
      this.reliesEau[y].add(x);
    }
    for (const [px, py] of ponts) {
      const ids = new Set<number>();
      for (let dy = -14; dy <= 14; dy++) {
        for (let dx = -14; dx <= 14; dx++) {
          const x = Math.round(px + dx), y = Math.round(py + dy);
          if (x >= 0 && y >= 0 && x < MW && y < MH && this.ids[y * MW + x]) ids.add(this.ids[y * MW + x] - 1);
        }
      }
      // un pont sur un chenal (Thomas, 2026-12-22 : « un mur d'eau sur la partie supérieure ») relie aussi deux cases de
      // terre qui ne se touchent pas, chacune sur sa rive
      const terres = [...ids].filter((a) => this.fiches[a]?.biome !== "lac");
      for (const a of ids) for (const b of ids) if (a < b && (this.neighbors[a].has(b) || (terres.length === 2 && terres.includes(a) && terres.includes(b)))) relier(a, b);
    }
    this.sparkles = [];
    for (let tries = 0; tries < 60000 && this.sparkles.length < 600; tries++) {
      const x = this.rng.int(0, MW - 1);
      const y = this.rng.int(0, MH - 1);
      // C536 (Thomas, 2026-12-21 22 h 24 : « des vagues sur les ponts ») : pas de reflet sur le tablier d'un pont
      if (wd[(y * MW + x) * 4] > 200 && !ponts.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < 26 * 26)) {
        this.sparkles.push({ x, y, phase: this.rng.next() * 6.28, speed: 0.8 + this.rng.next() * 1.6, len: 2 + this.rng.int(0, 4), ice: gd[(y * MW + x) * 4] / 255 });
      }
    }
    this.grille = null;
    this.partEau = null;
    this.routesGrille = null;
    // C531 : les trajets gardés en mémoire suivaient l'ancienne eau (ponts, lac drainé) : on les oublie
    this.oublierTrajets();
  }
  /**
   * Trajets gardés en mémoire : leur clé ne compte que le NOMBRE de régions cachées, qui ne fait que baisser pendant une
   * partie. Dès que la brume est reposée (autre partie sans recharger la page, D328), on les oublie : sinon l'escouade suivait
   * un trajet de la partie d'avant, à travers une région encore cachée (contrôle du 31/12, partie libre 4 après la 3).
   */
  private oublierTrajets(): void {
    this.chemins.clear();
    this.cheminsCases.clear();
    this.derniersChemins.clear();
  }
  private async chargerEau(cle: string): Promise<void> {
    if (!this.eauBase || !this.glaceBase) return;
    const v = cle ? activerVariation(cle) : null;
    if (!v?.eau) { if (this.ponts !== PONTS) this.appliquerEau(this.eauBase, this.glaceBase, PONTS); return; }
    const [eau, glace] = await Promise.all([load(v.eau), load(v.glace ?? GLACE)]);
    if (this.variationVoulue !== cle) return;
    this.appliquerEau(eau, glace, v.ponts ?? PONTS);
  }

  /** Région sous un point de la carte (null hors de l'île). */
  /** Masque de l'eau (rivières, lacs) : les troupes n'y marchent jamais. */
  private eau?: Uint8Array;
  /**
   * C574 (Thomas, 2026-12-22 19 h 13 : « ils ont toujours une barque pour traverser là où il y a clairement un pont ») :
   * la barque ne se dessine que sur l'eau libre, jamais sur le tablier d'un pont (l'eau passe dessous) ni sans la
   * recherche « Barques ». Sans elle, une escouade sur un pixel d'eau (berge, pont) marche.
   */
  enBarque(mx: number, my: number): boolean {
    if (this.gele || !this.barques || !this.surEau(mx, my)) return false;
    return !this.ponts.some(([px, py]) => (px - mx) ** 2 + (py - my) ** 2 < 60 * 60);
  }
  /** D176 : contrôle des essais, peinture des bâtiments (niveaux 1 à 3) sous un point et autour de lui. */
  peintSous(id: number, x: number, y: number): number[] {
    return [1, 2, 3].map((n) => {
      const nom = peintureCase(id, n);
      if (!nom) return 0;
      let k = 0;
      for (const [dx, dy] of [[0, 0], [7, 0], [-7, 0], [0, 6], [0, -6], [5, 4], [-5, 4], [5, -4], [-5, -4]]) if (peintEn(nom, x + dx, y + dy)) k++;
      return k;
    });
  }
  /** D169 : de l'eau sous le point ou à moins de 10 unités (le feu et sa vasque débordent un peu). */
  mouille(x: number, y: number): boolean {
    if (this.surEau(x, y) || this.fosseEn(x, y)) return true;
    for (let q = 0; q < 8; q++) {
      const px = x + Math.cos((q * Math.PI) / 4) * 10, py = y + Math.sin((q * Math.PI) / 4) * 8;
      if (this.surEau(px, py) || this.fosseEn(px, py)) return true;
      // les fosses ont un bord d'argile rouge : on reste un peu plus loin de leur eau
      if (this.fosseEn(x + Math.cos((q * Math.PI) / 4) * 17, y + Math.sin((q * Math.PI) / 4) * 13)) return true;
    }
    return false;
  }
  /**
   * Audit D175 (26/12, trous d'argile) : les fosses pleines d'eau des terres d'argile sont peintes dans le sol, pas dans
   * le masque de l'eau. On les reconnaît à leur fond sombre gris-bleu (bleu au-dessus du rouge et du vert).
   */
  private fosses: Uint8Array | null = null;
  private fossesDe: HTMLImageElement | null = null;
  private fosseEn(mx: number, my: number): boolean {
    const sol = this.sols.get("ete");
    if (!sol || !sol.complete || !sol.naturalWidth) return false;
    if (this.fossesDe !== sol) {
      const c = canvas(MW, MH), g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(sol, 0, 0, MW, MH);
      const d = g.getImageData(0, 0, MW, MH).data, f = new Uint8Array(MW * MH);
      for (let i = 0; i < MW * MH; i++) {
        const r = d[i * 4], v = d[i * 4 + 1], b = d[i * 4 + 2];
        if (r < 62 && v < 72 && b >= v && b - r >= 8 && this.eau?.[i] !== 1 && this.fiches[this.ids[i] - 1]?.biome === "argile") f[i] = 1;
      }
      this.fosses = f;
      this.fossesDe = sol;
    }
    const x = Math.round(mx), y = Math.round(my);
    return x >= 0 && y >= 0 && x < MW && y < MH && this.fosses![y * MW + x] === 1;
  }
  /** Ce trajet passe-t-il sur le tablier d'un pont ? */
  passePont(pts: [number, number][]): boolean {
    return pts.slice(1).some(([x, y], i) => {
      const [a, b] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / 6));
      for (let k = 0; k <= n; k++) { const X = a + ((x - a) * k) / n, Y = b + ((y - b) * k) / n; if (this.sousPont(X, Y)) return true; }
      return false;
    });
  }
  surEau(mx: number, my: number): boolean {
    const x = Math.round(mx), y = Math.round(my);
    if (!this.eau || x < 0 || y < 0 || x >= MW || y >= MH) return false;
    return this.eau[y * MW + x] === 1;
  }

  private chemins = new Map<string, { pts: [number, number][]; cum: number[] }>();
  /**
   * Trajet à pied entre deux points de deux cases voisines (Thomas, 2026-12-16 : « les troupes doivent passer
   * sur les ponts et ne peuvent pas traverser les rivières », trajets moins droits). Recherche sur une grille de
   * 4 unités : l'eau est interdite sauf près d'un pont ; un bruit doux sur le coût fait serpenter le chemin.
   */
  /** Recherches de chemin permises pour cette image (audit perf 2026-12-17 : pas de rafale au lancement d'une attaque). */
  budgetChemin = 1;
  private cheminsCases = new Map<string, { pts: [number, number][]; cum: number[] }>();
  /** Audit D175 : dernier trajet rendu pour les mêmes extrémités, servi quand le budget de recherche est épuisé. */
  private derniersChemins = new Map<string, { pts: [number, number][]; cum: number[] }>();
  /** Cellules (grille de 4) que traverse une route peinte : les pistes les suivent (C175). */
  private routesGrille: Uint8Array | null = null;
  private routesCle = "";
  private grilleRoutes(): Uint8Array {
    // routes de la carte + chemins des groupes peints (C180 : la piste suit le chemin déjà peint par le bâtiment)
    const groupes = this.peintures.filter((n) => routesGroupeVariation(n, ROUTES_GROUPES)?.length);
    const terres = [...this.statuts].filter(([, st]) => st === "possede").map(([i]) => i).sort((a, b) => a - b).join(",");
    const cle = variationActive() + "|" + groupes.join(",") + "|" + terres;
    if (this.routesGrille && cle === this.routesCle) return this.routesGrille;
    this.routesCle = cle;
    // C496 (Thomas, 2026-12-21 19 h 13 : « les routes se doublent parfois, puis apparaissent et disparaissent ») : les
    // anciennes pistes restent affichées jusqu'à ce que la nouvelle soit calculée (une par image), au lieu de toutes
    // disparaître d'un coup
    // D303 (Thomas, 2026-12-30 : « On revoit les layouts de route au moment où je crée ») : une nouvelle case ne retrace
    // plus toutes les pistes ; celles déjà tracées gardent leur chemin, et seules celles qui sortent de nos terres
    // (case perdue) sont refaites
    const S = 4, GW = Math.ceil(MW / S), GH = Math.ceil(MH / S);
    const R = new Uint8Array(GW * GH);
    for (const r of [...ROUTES, ...groupes.flatMap((n) => routesGroupeVariation(n, ROUTES_GROUPES) ?? [])]) {
      for (let i = 1; i < r.length; i++) {
        const [ax, ay] = r[i - 1], [bx, by] = r[i];
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
        for (let k = 0; k <= n; k++) {
          const gx = Math.round((ax + ((bx - ax) * k) / n) / S), gy = Math.round((ay + ((by - ay) * k) / n) / S);
          // marge de 2 cellules : le tracé json et la peinture ne tombent pas au pixel près
          for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) {
            const x = gx + ox, y = gy + oy;
            // C496 : marge un peu plus large, pour que la piste se colle à la route peinte au lieu de la longer à côté
            if (x >= 0 && y >= 0 && x < GW && y < GH && ox * ox + oy * oy <= 8) R[y * GW + x] = 1;
          }
        }
      }
    }
    // les pistes gardées comptent comme des routes : les suivantes les rejoignent (D216)
    const M = new Uint8Array(GW * GH);
    this.marquesPistes = M;
    for (const [k, brut] of this.pistesBrutes) {
      if (!this.pisteSurNosTerres(brut)) { this.pistes.delete(k); this.pistesBrutes.delete(k); continue; }
      for (const q of brut) {
        const gx = Math.round(q[0] / S), gy = Math.round(q[1] / S);
        for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
          const x = gx + ox, y = gy + oy;
          if (x >= 0 && y >= 0 && x < GW && y < GH && ox * ox + oy * oy <= 5) R[y * GW + x] = M[y * GW + x] = 1;
        }
      }
    }
    this.routesGrille = R;
    return R;
  }
  /**
   * Pistes (C175, Thomas, 2026-12-18 22 h 28) : chaque case bâtie rejoint la citadelle. Le trajet suit les routes
   * peintes quand il y en a ; seuls les bouts hors route sont dessinés, en terre battue, sous les bâtiments.
   */
  pistesDe = new Set<number>();
  private pistes = new Map<string, [number, number][][]>();
  private pistesAnciennes = new Map<string, [number, number][][]>();
  /** Chemin complet de chaque piste (D303), gardé quand une nouvelle case change la grille des routes. */
  private pistesBrutes = new Map<string, [number, number][]>();
  /** Cellules des pistes déjà tracées (D318) : sur une carte sans routes peintes, c'est là qu'une piste rejoint les autres. */
  private marquesPistes: Uint8Array | null = null;
  /** D317 : une piste reste sur nos terres (ou sur un pont). */
  private pisteSurNosTerres(pts: [number, number][]): boolean {
    return pts.every((q) => { const r = this.regionAt(q[0], q[1]); return r === null || this.statuts.get(r) === "possede"; });
  }
  private dessinerPistes(g: CanvasRenderingContext2D): void {
    if (this.citadelle < 0) return;
    this.grilleRoutes();
    const c = this.fiches[this.citadelle];
    const S = 4, GW = Math.ceil(MW / S);
    const traits: [number, number][][] = [];
    // D216 (Thomas, 2026-12-27 : « Route double ») : deux cases dans la même direction traçaient chacune sa piste, côte
    // à côte. Les cases proches de la citadelle d'abord ; chaque piste tracée devient une route pour les suivantes,
    // qui la rejoignent au lieu de la longer (et ne redessinent pas le tronçon commun)
    for (const k of [...this.pistes.keys()]) if (!this.pistesDe.has(Number(k.split(">")[0]))) { this.pistes.delete(k); this.pistesBrutes.delete(k); }
    const ordre = [...this.pistesDe].sort((a, b) => Math.hypot(this.fiches[a].x - c.x, this.fiches[a].y - c.y) - Math.hypot(this.fiches[b].x - c.x, this.fiches[b].y - c.y));
    for (const id of ordre) {
      if (id === this.citadelle) continue;
      const k = `${id}>${this.citadelle}`;
      let p = this.pistes.get(k);
      if (!p) {
        if (this.budgetChemin <= 0) {
          const vieille = this.pistesAnciennes.get(k);
          if (vieille) traits.push(...vieille);
          continue;
        }
        this.budgetChemin--;
        // C484 (Thomas, 2026-12-21 18 h 32 : route d'une pêcherie à travers l'eau) : la piste part de la rive
        const [fx, fy] = this.terreProche(this.fiches[id].x, this.fiches[id].y, id);
        const pts = this.cheminBrut(fx, fy, c.x, c.y, id, this.citadelle, true, false, true, true, true).pts;
        // pas de chemin à pied (case non reliée) : pas de piste, jamais une ligne droite à travers l'eau
        if (pts.length <= 2) { this.pistes.set(k, []); continue; }
        const R = this.grilleRoutes();
        const marquer = () => {
          for (const q of pts) {
            const gx = Math.round(q[0] / S), gy = Math.round(q[1] / S);
            for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
              const x = gx + ox, y = gy + oy;
              if (x >= 0 && y >= 0 && x < GW && y * GW + x < R.length && ox * ox + oy * oy <= 5) { R[y * GW + x] = 1; if (this.marquesPistes) this.marquesPistes[y * GW + x] = 1; }
            }
          }
        };
        p = [];
        let cur: [number, number][] = [];
        // D318 : sur une carte sans routes peintes, la piste est la route ; elle ne s'arrête qu'en rejoignant une piste
        // déjà tracée, et finit alors SUR elle (point le plus proche), sans laisser de trou
        const Mq = this.marquesPistes;
        const surPiste = (q: [number, number]) => {
          let best: [number, number] = q, d = Infinity;
          for (const b of this.pistesBrutes.values()) for (const r of b) { const e = (r[0] - q[0]) ** 2 + (r[1] - q[1]) ** 2; if (e < d) { d = e; best = r; } }
          return best;
        };
        pts.forEach((q, i) => {
          const m = Math.round(q[1] / S) * GW + Math.round(q[0] / S);
          if (ROUTES_PEINTES ? R[m] : Mq?.[m]) {
            if (cur.length) { cur.push(q); if (!ROUTES_PEINTES) cur.push(surPiste(q)); p!.push(cur); cur = []; }
          } else {
            if (!cur.length && i > 0) cur.push(pts[i - 1]);
            cur.push(q);
          }
        });
        if (cur.length > 1) p.push(cur);
        // pas de miettes ; tracé adouci (Chaikin) pour un chemin de terre, pas une ligne de grille
        const lg = (t: [number, number][]) => t.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - t[i - 1][0], q[1] - t[i - 1][1]) : 0), 0);
        const doux = (t: [number, number][]) => {
          for (let r = 0; r < 2; r++) {
            const o: [number, number][] = [t[0]];
            for (let i = 0; i < t.length - 1; i++) {
              const [ax, ay] = t[i], [bx, by] = t[i + 1];
              o.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
            }
            o.push(t[t.length - 1]);
            t = o;
          }
          return t;
        };
        // D303 (Thomas, 2026-12-30 : « On revoit les layouts de route au moment où je crée ») : une piste qui longe une
        // route peinte en sort et y rentre par à-coups ; chaque petit bout hors de la route se dessinait seul, en tirets
        // qui ne mènent nulle part à côté de la route. Seul le bout qui part du bâtiment peut être court ; ailleurs, un
        // tronçon de moins de 40 unités est la route elle-même (le tracé json et la peinture ne tombent pas au pixel près)
        p = p.filter((t, i) => t.length > 1 && lg(t) > (i === 0 && t[0] === pts[0] ? 8 : ROUTE_TRONCON_MIN)).map(doux);
        marquer();
        this.pistesBrutes.set(k, pts);
        this.pistes.set(k, p);
        this.pistesAnciennes.delete(k);
      }
      traits.push(...p);
    }
    // D318 : les chemins des groupes peints (routes_groupes) repris du même trait, pour qu'il n'y ait qu'une couleur
    for (const n of this.peintures) for (const r of routesGroupeVariation(n, ROUTES_GROUPES) ?? []) if (r.length > 1) traits.push(r);
    if (!traits.length) return;
    // C188 (Thomas, 2026-12-18 : « les routes passent au-dessus des arbres ») : les pistes sont peintes à part, puis
    // effacées sous les houppiers (masque tiré du sol peint) ; de loin en loin, une trouée où la piste réapparaît.
    // D318 : un seul trait, couleur de la saison mêlée comme le sol (arrondie, pour ne pas refaire le calque à chaque image)
    const P = this.poids, rgb = [0, 1, 2].map((i) => Math.round((Object.keys(ROUTE_TERRE) as (keyof typeof ROUTE_TERRE)[]).reduce((a, k) => a + ROUTE_TERRE[k][i] * (P[k] ?? 0), 0) / 4) * 4);
    const TRAIT = [[ROUTE_TRAIT.bord, ROUTE_TRAIT.bordCouleur], [ROUTE_TRAIT.terre, `rgba(${rgb.map((v) => Math.round(v * ROUTE_TRAIT.teinte)).join(",")},${ROUTE_TRAIT.opacite})`]] as const;
    const cle = rgb.join(",") + (this.canopeeA ? "c" : "-") + traits.map((t) => `${t.length}:${t[0][0] | 0},${t[0][1] | 0}`).join("|");
    if (cle !== this.pistesCle || !this.pistesCalque) {
      this.pistesCle = cle;
      const K = 2;
      const cv = this.pistesCalque ?? document.createElement("canvas");
      cv.width = MW * K;
      cv.height = MH * K;
      this.pistesCalque = cv;
      const h = cv.getContext("2d")!;
      h.setTransform(K, 0, 0, K, 0, 0);
      h.lineCap = "round";
      h.lineJoin = "round";
      const trace = () => {
        h.beginPath();
        for (const t of traits) {
          h.moveTo(t[0][0], t[0][1]);
          for (let i = 1; i < t.length; i++) h.lineTo(t[i][0], t[i][1]);
        }
      };
      // pistes, puis effacées sous les houppiers
      // C194 (Thomas, 2026-12-19) : même largeur et même terre battue que les routes peintes (carte_v15.py : 3 unités,
      // rgb(150,118,82) à 80 %, bord sombre)
      h.filter = `blur(${ROUTE_TRAIT.flou * K}px)`; // bord doux, comme la route peinte (flou gaussien du générateur)
      for (const [w, col] of TRAIT) {
        h.lineWidth = w;
        h.strokeStyle = col;
        trace();
        h.stroke();
      }
      h.filter = "none";
      h.globalCompositeOperation = "destination-out";
      h.drawImage(this.canopee, 0, 0, MW, MH);
      h.globalCompositeOperation = "source-over";
      // quelques arbres abattus : tous les 30 unités environ sous les arbres, une courte trouée de terre où la piste réapparaît
      const sous = (x: number, y: number) => this.canopeeA ? this.canopeeA[(Math.round(y) * MW + Math.round(x)) * 4 + 3] > 120 : false;
      for (const t of traits) {
        let acc = 0;
        for (let i = 2; i < t.length - 2; i++) {
          acc += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]);
          if (acc < 30 || !sous(t[i][0], t[i][1])) continue;
          acc = 0;
          for (const [w, col] of TRAIT) {
            h.lineWidth = w;
            h.strokeStyle = col;
            h.beginPath();
            h.moveTo(t[i - 2][0], t[i - 2][1]);
            for (let q = i - 1; q <= i + 2; q++) h.lineTo(t[q][0], t[q][1]);
            h.stroke();
          }
        }
      }
    }
    g.drawImage(this.pistesCalque, 0, 0, MW, MH);
  }
  /** D447 : routes dont parle l'histoire (pavés gris), abîmées puis entières ; posées par main.ts à chaque image. */
  routeRecit: { regions: number[]; entiere: boolean; passages?: [number, number][] }[] = [];
  private routeRecitPts = new Map<string, [number, number][]>();
  private routeRecitCalque: HTMLCanvasElement | null = null;
  private routeRecitCle = "";
  private dessinerRouteRecit(g: CanvasRenderingContext2D): void {
    const rs = this.routeRecit.filter((r) => r.regions.length >= 2);
    if (!rs.length) return;
    const cles = rs.map((r) => r.regions.join(",") + "|" + this.ponts.length);
    rs.forEach((r, i) => {
      if (this.routeRecitPts.has(cles[i])) return;
      const centre = (id: number): [number, number] => { const f = this.fiches[id]; return this.terreProche(f.x, f.y + 6, id) as [number, number]; };
      this.routeRecitPts.set(cles[i], tracerRouteRecit(r.regions, this.ids, this.eau, this.ponts, MW, MH, centre, r.passages));
    });
    const K = 2;
    const cle = rs.map((r, i) => cles[i] + (r.entiere ? "E" : "A")).join(";") + (this.canopeeA ? "c" : "-");
    if (cle !== this.routeRecitCle || !this.routeRecitCalque) {
      this.routeRecitCle = cle;
      const cv = this.routeRecitCalque ?? document.createElement("canvas");
      cv.width = MW * K;
      cv.height = MH * K;
      this.routeRecitCalque = cv;
      // chaque route sur son calque (la trouée de l'une ne doit pas effacer l'autre sous les arbres), puis réunies
      const un = rs.length > 1 ? document.createElement("canvas") : cv;
      un.width = cv.width; un.height = cv.height;
      const gc = cv.getContext("2d")!;
      rs.forEach((r, i) => {
        dessinerRouteRecit(un, this.routeRecitPts.get(cles[i])!, r.entiere, this.canopeeA ? this.canopee : null, this.ponts, MW, MH, K);
        if (un !== cv) { if (i === 0) gc.clearRect(0, 0, cv.width, cv.height); gc.drawImage(un, 0, 0); }
      });
    }
    g.drawImage(this.routeRecitCalque, 0, 0, MW, MH);
  }
  private pistesCle = "";
  pistesCalque: HTMLCanvasElement | null = null;
  /** Masque des houppiers (C188), et ses pixels pour savoir si un point est sous un arbre. */
  private canopee = (() => { const im = new Image(); im.src = CANOPEE; return im; })();
  /**
   * Variation de la carte pour la mission (fil CARTE, Thomas 2026-12-19) : mêmes régions, routes, fleuves et lacs ;
   * biomes, ressources, sol des saisons, houppiers et bâtiments des cases repeintes changent. Clé inconnue = carte de base.
   */
  choisirVariation(cle: string): void {
    if (cle === this.variationVoulue && (cle === variationActive() || !cle) && this.sols.size) return;
    const v = activerVariation(cle);
    this.variationVoulue = v ? cle : "";
    (v?.fiches ?? this.fichesBase).forEach((f, i) => { this.fiches[i].biome = f.biome; this.fiches[i].ressource = f.ressource; });
    const im = new Image();
    im.src = v?.canopee ?? CANOPEE;
    this.canopee = im;
    this.canopeeLu = null;
    this.routesGrille = null;
    void this.chargerSols(this.variationVoulue);
    void this.chargerEau(this.variationVoulue);
  }
  /** Sols en cours de chargement (clé de la carte), pour ne pas lancer deux fois le même. */
  private solsEnCours: string | null = null;
  private async chargerSols(cle: string): Promise<void> {
    const v = cle ? activerVariation(cle) : null;
    if (this.solsEnCours === cle) return;
    this.solsEnCours = cle;
    try {
      if (!v) {
        // carte de base : téléchargée au premier besoin, puis gardée
        if (!this.solsBase.size) {
          const ims = await Promise.all(SAISONS.map((k) => load(SOLS[k])));
          SAISONS.forEach((k, i) => this.solsBase.set(k, ims[i]));
        }
        if (this.variationVoulue !== cle) return;
        for (const [k, im] of this.solsBase) this.sols.set(k, im);
        return;
      }
      const ims = await Promise.all(SAISONS.map((k) => load(v.sols[k])));
      if (this.variationVoulue !== cle) return;
      SAISONS.forEach((k, i) => this.sols.set(k, ims[i]));
    } finally {
      if (this.solsEnCours === cle) this.solsEnCours = null;
    }
  }
  /** Vrai quand les quatre saisons du sol sont là ; sinon lance leur chargement (atelier, partie reprise…). */
  private solsPrets(): boolean {
    if (SAISONS.every((k) => this.sols.has(k))) return true;
    void this.chargerSols(this.variationVoulue);
    return false;
  }
  private canopeeLu: Uint8ClampedArray | null = null;
  private get canopeeA(): Uint8ClampedArray | null {
    if (this.canopeeLu || !this.canopee.complete || !this.canopee.naturalWidth) return this.canopeeLu;
    const c = document.createElement("canvas");
    c.width = MW;
    c.height = MH;
    const x = c.getContext("2d")!;
    x.drawImage(this.canopee, 0, 0, MW, MH);
    return (this.canopeeLu = x.getImageData(0, 0, MW, MH).data);
  }
  /** Grille de base, calculée une fois : case de chaque cellule, et cellule praticable (terre, ou eau près d'un pont). */
  private grille: { rid: Int32Array; sec: Uint8Array; pont: Uint8Array } | null = null;
  /** C576 : axe de chaque pont, rive A → milieu du tablier → rive B (calculé avec la grille). */
  private axesPonts: [[number, number], [number, number], [number, number]][] = [];
  /** Axes des ponts (rive, milieu, rive), la grille des chemins calculée au besoin. */
  axesDesPonts(): [[number, number], [number, number], [number, number]][] {
    this.grilleBase();
    return this.axesPonts;
  }
  /**
   * C576 (Thomas, 22/12 : soldats sur l'eau à côté du pont) : un trajet qui passe un pont suit son axe, d'une rive à
   * l'autre par le milieu du tablier, au lieu de longer son bord.
   */
  private parAxeDesPonts(pts: [number, number][], interdit: (x: number, y: number) => boolean): [number, number][] {
    if (pts.length < 2) return pts;
    for (const [A, C, B] of this.axesPonts) {
      const R = Math.max(18, Math.hypot(A[0] - C[0], A[1] - C[1]), Math.hypot(B[0] - C[0], B[1] - C[1])) + 4;
      // le trajet passe-t-il près du milieu du pont ?
      let best = Infinity, k = -1;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
        const u = Math.max(0, Math.min(1, ((C[0] - ax) * vx + (C[1] - ay) * vy) / l2));
        const d = Math.hypot(ax + u * vx - C[0], ay + u * vy - C[1]);
        if (d < best) { best = d; k = i; }
      }
      if (best > 22) continue;
      // points près du pont autour du segment k : remplacés par rive, milieu, rive
      let i = k, j = k + 1;
      while (i > 0 && Math.hypot(pts[i][0] - C[0], pts[i][1] - C[1]) < R) i--;
      while (j < pts.length - 1 && Math.hypot(pts[j][0] - C[0], pts[j][1] - C[1]) < R) j++;
      const avant = pts[i];
      // seulement un trajet qui traverse vraiment : ses deux bouts de part et d'autre du pont
      const versA = (q: [number, number]) => Math.hypot(q[0] - A[0], q[1] - A[1]) < Math.hypot(q[0] - B[0], q[1] - B[1]);
      if (versA(pts[i]) === versA(pts[j])) continue;
      const [E, S2] = Math.hypot(avant[0] - A[0], avant[1] - A[1]) <= Math.hypot(avant[0] - B[0], avant[1] - B[1]) ? [A, B] : [B, A];
      const libreSur = (q: [number, number][]): boolean => {
        for (let h = 1; h < q.length; h++) {
          const [ax, ay] = q[h - 1], [bx, by] = q[h], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3));
          for (let z = 1; z <= n; z++) if (interdit(ax + ((bx - ax) * z) / n, ay + ((by - ay) * z) / n)) return false;
        }
        return true;
      };
      // rive, milieu, rive ; sinon (une rive touche une case interdite) le milieu seul ; sinon le trajet tel quel
      // bout du tablier de chaque côté : dernier point sur l'eau en allant du milieu vers la rive
      const bout = (P: [number, number]): [number, number] => {
        let q: [number, number] = [C[0], C[1]];
        const n = Math.max(1, Math.ceil(Math.hypot(P[0] - C[0], P[1] - C[1])));
        for (let z = 1; z <= n; z++) { const x = C[0] + ((P[0] - C[0]) * z) / n, y = C[1] + ((P[1] - C[1]) * z) / n; if (!this.surEau(x, y)) break; q = [x, y]; }
        return q;
      };
      for (const mil of [[[E[0], E[1]], [C[0], C[1]], [S2[0], S2[1]]], [bout(E), [C[0], C[1]], bout(S2)]] as [number, number][][]) {
        const q: [number, number][] = [pts[i], ...mil, pts[j]];
        if (libreSur(q)) { pts = [...pts.slice(0, i + 1), ...mil, ...pts.slice(j)]; break; }
      }
    }
    return pts;
  }
  /**
   * Règle de l'eau (Thomas, 2026-12-17 20 h 49, cimentée dans GENERATION_CARTE.md) : une case dont l'eau couvre au moins
   * 60 % de la surface est une « case d'eau » : nos escouades la traversent en barque, tout droit et plus lentement, les
   * ennemis jamais. En dessous, c'est une case de terre avec un étang : on en fait le tour à pied par la rive.
   */
  private partEau: Float32Array | null = null;
  caseDEau(id: number): boolean {
    if (!this.partEau) {
      const G = this.grilleBase();
      const n = new Float32Array(this.fiches.length), e = new Float32Array(this.fiches.length);
      for (let m = 0; m < G.rid.length; m++) {
        const r = G.rid[m] - 1;
        if (r < 0) continue;
        n[r]++;
        if (!G.sec[m] && !G.pont[m]) e[r]++;
      }
      this.partEau = n.map((v, i) => (v ? e[i] / v : 0));
    }
    return (this.partEau[id] ?? 0) >= 0.6;
  }

  private grilleBase(): { rid: Int32Array; sec: Uint8Array; pont: Uint8Array } {
    if (this.grille) return this.grille;
    const S = 4, GW = Math.ceil(MW / S), GH = Math.ceil(MH / S);
    const rid = new Int32Array(GW * GH), sec = new Uint8Array(GW * GH), pt = new Uint8Array(GW * GH);
    const pont = (x: number, y: number) => this.ponts.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < 15 * 15);
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const x = Math.min(MW - 1, gx * S + 2), y = Math.min(MH - 1, gy * S + 2);
        const m = gy * GW + gx;
        rid[m] = this.ids[y * MW + x];
        // marge d'une case autour de l'eau, pour que le lissage ne coupe pas les berges
        const mouille = this.surEau(x, y) || this.surEau(x + 5, y) || this.surEau(x - 5, y) || this.surEau(x, y + 5) || this.surEau(x, y - 5);
        pt[m] = pont(x, y) ? 1 : 0;
        sec[m] = !mouille || pt[m] ? 1 : 0;
      }
    }
    const axes: [[number, number], [number, number], [number, number]][] = [];
    // C531 (Thomas, 2026-12-21 22 h 19 : « ne se déplacent même pas sur les ponts ») : le disque de 15 px autour d'un
    // pont ne touchait pas toujours les deux rives (marge d'eau) ; on trace le tablier de rive à rive, de la terre
    // sèche la plus proche d'un côté à celle de l'autre côté, en passant par le pont
    for (const [px, py] of this.ponts) {
      const cx = px / S, cy = py / S, R = 14;
      let A: [number, number, number] | null = null;
      const seches: [number, number, number, number][] = [];
      for (let gy = Math.floor(cy - R); gy <= Math.ceil(cy + R); gy++) {
        for (let gx = Math.floor(cx - R); gx <= Math.ceil(cx + R); gx++) {
          if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) continue;
          const m = gy * GW + gx;
          if (!sec[m] || pt[m] || !rid[m]) continue;
          const d = Math.hypot(gx - cx, gy - cy);
          if (d <= R) seches.push([gx, gy, rid[m], d]);
        }
      }
      seches.sort((u, v) => u[3] - v[3]);
      if (seches.length) A = [seches[0][0], seches[0][1], seches[0][2]];
      if (!A) continue;
      const B = seches.find(([gx, gy, r]) => r !== A![2] && (gx - cx) * (A![0] - cx) + (gy - cy) * (A![1] - cy) < 0);
      if (!B) continue;
      const tracer = (x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const gx = Math.round(x) + dx, gy = Math.round(y) + dy;
            if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) continue;
            const m = gy * GW + gx;
            if (!rid[m]) continue;
            pt[m] = 1;
            sec[m] = 1;
          }
        }
      };
      tracer(A[0], A[1], cx, cy);
      tracer(cx, cy, B[0], B[1]);
      axes.push([[A[0] * S + 2, A[1] * S + 2], [px, py], [B[0] * S + 2, B[1] * S + 2]]);
    }
    this.axesPonts = axes;
    this.grille = { rid, sec, pont: pt };
    return this.grille;
  }

  /**
   * Trajet entre deux points de deux cases : le chemin de fond se calcule une fois par paire de cases (et par état de
   * la brume), puis on le raccorde aux vrais points de départ et d'arrivée. Au plus une nouvelle recherche par image :
   * au-delà, ligne droite le temps d'une image (audit perf du 2026-12-17).
   */
  chemin(x0: number, y0: number, x1: number, y1: number, a: number, b: number, bateau = false): { pts: [number, number][]; cum: number[] } {
    const key = `${Math.round(x0)},${Math.round(y0)},${Math.round(x1)},${Math.round(y1)},${a},${b},${this.hidden.size}${bateau ? ",B" : ""}${this.barques ? "+" : ""}${this.glace ? ",G" : ""}`;
    // C471 : « bateau » = trajet d'une de nos escouades (à travers plusieurs cases) ; la barque elle-même attend la recherche
    const barque = bateau && this.barques;
    // audit D175 (26/12) : quand une région se découvre, la clé change ; tant que le budget de l'image est épuisé, on garde
    // l'ancien trajet au lieu de ramener la troupe à son point de départ une ou deux images
    // D218 (contrôle du 29/12, chapitre 5, graine 21) : la glace et la barque manquaient dans la clé : un trajet de l'hiver, sur le lac
    // gelé, revenait en été quand le budget de l'image était épuisé, et l'escouade traversait le lac à pied
    const cleDernier = `${Math.round(x0)},${Math.round(y0)},${Math.round(x1)},${Math.round(y1)},${a},${b}${bateau ? ",B" : ""}${barque ? "+" : ""}${this.glace ? ",G" : ""}`;
    const deja = this.chemins.get(key);
    if (deja) { this.derniersChemins.set(cleDernier, deja); return deja; }
    // case d'eau (lac) au départ ou à l'arrivée : le chemin de fond part ou arrive au vrai point, sur la bonne rive
    const lacA = this.fiches[a].biome === "lac", lacB = this.fiches[b].biome === "lac";
    const kc = `${a},${b},${this.hidden.size}${bateau ? `,B${Math.round(x0 / 6)},${Math.round(y0 / 6)},${Math.round(x1 / 6)},${Math.round(y1 / 6)}` : ""}${barque ? "+" : ""}${this.glace ? ",G" : ""}${lacA ? `,${Math.round(x0 / 8)},${Math.round(y0 / 8)}` : ""}${lacB ? `,${Math.round(x1 / 8)},${Math.round(y1 / 8)}` : ""}`;
    let fond = this.cheminsCases.get(kc);
    if (!fond) {
      // C557 (Thomas, 2026-12-22 10 h 18 : « des troupes ennemies qui traversent l'océan ») : jamais de ligne droite de
      // secours (elle passait sur l'eau) : la troupe attend l'image suivante sur place
      if (this.budgetChemin <= 0) return this.derniersChemins.get(cleDernier) ?? { pts: [[x0, y0], [x0, y0]], cum: [0, 0] };
      this.budgetChemin--;
      const fa = this.fiches[a], fb = this.fiches[b];
      // C497 (Thomas, 2026-12-21 19 h 13 : « ils rebondissent encore par le centre de la case », « ont fait le tour sans
      // raison ») : nos escouades cherchent leur trajet depuis l'endroit où elles sont jusqu'au point touché, sans passer
      // par le centre des cases ; les bandes gardent le trajet de case à case (mis en cache, moins coûteux)
      const [ax, ay] = bateau || lacA ? [x0, y0] : this.terreProche(fa.x, fa.y + 6, a), [bx, by] = bateau || lacB ? [x1, y1] : this.terreProche(fb.x, fb.y + 6, b);
      // escouades : toutes les cases déjà découvertes, jamais à travers les nuages (Thomas, 2026-12-17 20 h 49)
      // C557 : la brume n'arrête que nos escouades ; les bandes la traversent (jamais l'eau hors pont)
      fond = this.cheminSansImpasse(ax, ay, bx, by, a, b, bateau, barque);
      this.cheminsCases.set(kc, fond);
    }
    // raccord : on remplace les bouts du chemin de fond par les vrais points (en sautant les points trop proches)
    const f = fond.pts;
    const loin = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 14;
    const milieu = f.slice(1, -1).filter((p) => loin(p, [x0, y0]) && loin(p, [x1, y1]));
    let pts: [number, number][] = [[x0, y0], ...milieu, [x1, y1]];
    // le raccord en ligne droite ne doit jamais passer sur l'eau (Thomas, 2026-12-17 20 h 18 : « des troupes qui se
    // promènent dans l'eau ») : une rivière peut couper une case ; sinon on refait tout le trajet depuis les vrais points
    const eauEntre = (p: [number, number], q: [number, number]): boolean => {
      const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3);
      for (let i = 1; i < n; i++) {
        const x = p[0] + ((q[0] - p[0]) * i) / n, y = p[1] + ((q[1] - p[1]) * i) / n;
        if (this.surEau(x, y)) return true;
        // C531 : ni à travers une case encore sous la brume (nos escouades seulement, C557)
        const r = bateau ? this.regionAt(x, y) : null;
        if (r !== null && r !== a && r !== b && this.hidden.has(r)) return true;
      }
      return false;
    };
    if (!barque && (eauEntre(pts[0], pts[1]) || eauEntre(pts[pts.length - 2], pts[pts.length - 1]))) {
      if (this.budgetChemin <= 0) return this.derniersChemins.get(cleDernier) ?? { pts: [[x0, y0], [x0, y0]], cum: [0, 0] };
      this.budgetChemin--;
      pts = this.cheminSansImpasse(x0, y0, x1, y1, a, b, bateau, barque).pts;
      if (pts.length < 2) pts = [[x0, y0], [x1, y1]];
    }
    // en barque, l'eau compte 2,5 fois : la troupe y avance plus lentement (Thomas, 2026-12-17 20 h 23)
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const eau = barque && this.surEau((pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2);
      cum.push(cum[i - 1] + l * (eau && !this.glace ? 2.5 : 1));
    }
    const res = { pts, cum };
    if (this.chemins.size > 400) this.chemins.clear();
    this.chemins.set(key, res);
    if (this.derniersChemins.size > 400) this.derniersChemins.clear();
    this.derniersChemins.set(cleDernier, res);
    return res;
  }

  /**
   * D218 (Thomas, 2026-12-27 15 h 09) : nos escouades évitent les régions encore dans la brume ; quand le seul passage
   * en traverse une, la recherche ne trouvait rien et l'escouade restait plantée à son point de départ toute la marche,
   * puis sautait d'un coup à l'arrivée (parfois par-dessus un lac). On cherche alors le passage à travers la brume.
   */
  private cheminSansImpasse(x0: number, y0: number, x1: number, y1: number, a: number, b: number, bateau: boolean, barque: boolean): { pts: [number, number][]; cum: number[] } {
    const r = this.cheminBrut(x0, y0, x1, y1, a, b, bateau, barque, false, bateau);
    const fin = r.pts[r.pts.length - 1];
    if (!bateau || !fin || Math.hypot(fin[0] - x1, fin[1] - y1) < 20 || Math.hypot(x1 - x0, y1 - y0) < 20) return r;
    return this.cheminBrut(x0, y0, x1, y1, a, b, bateau, barque, false, false);
  }

  private cheminBrut(x0: number, y0: number, x1: number, y1: number, a: number, b: number, libre = false, bateau = false, piste = false, brume = true, nosTerres = false): { pts: [number, number][]; cum: number[] } {
    const cache = (r: number) => brume && this.hidden.has(r);
    const S = 4, GW = Math.ceil(MW / S), GH = Math.ceil(MH / S);
    const G = this.grilleBase();
    const R = piste ? this.grilleRoutes() : null;
    const ok = new Uint8Array(GW * GH);
    // jamais à travers une case non explorée (Thomas, 2026-12-17)
    for (let m = 0; m < ok.length; m++) {
      const r = G.rid[m];
      // C471 : la barque n'existe qu'avec la recherche ; l'hiver, un lac gelé se traverse à pied (pas un fleuve)
      // C484 : jamais de piste peinte sur un lac gelé (elle resterait en été)
      const lac = (bateau || (this.glace && !piste)) && r > 0 && this.caseDEau(r - 1);
      // barques : nos escouades traversent les lacs explorés, plus lentement ; jamais les rivières
      // C404 : en barque, nos escouades passent aussi un fleuve (plus lentement), là où il n'y a pas de pont
      // C574 (Thomas, 2026-12-22 19 h 13 : « une barque là où il y a clairement un pont ») : le tablier d'un pont
      // appartient souvent à la case du fleuve, jamais explorée ; la brume de cette case ne ferme pas le pont
      // D317 : la piste d'une nouvelle case rejoint nos routes par nos terres, jamais par la brume ni chez les autres
      // D317 : un pont ne fait pas exception : posé dans une région qui n'est pas à nous, il ne sert pas de passage aux pistes
      if (nosTerres && r && this.statuts.get(r - 1) !== "possede" && r !== a + 1 && r !== b + 1) { ok[m] = 0; continue; }
      ok[m] = r && (!cache(r - 1) || G.pont[m]) && (libre || r === a + 1 || r === b + 1 || G.pont[m] || lac) && (G.sec[m] || lac || bateau) ? (G.sec[m] ? 1 : lac ? 3 : 4) : 0;
    }
    const h = (gx: number, gy: number) => {
      const v = Math.sin(gx * 0.16 + a * 1.7) * Math.cos(gy * 0.19 + b * 2.3) + 0.6 * Math.sin((gx - gy) * 0.11 + a + b) + 0.4 * Math.cos(gx * 0.31 - gy * 0.07 + b);
      return 1 + 2.6 * Math.max(0, (v + 2) / 4);
    };
    // C531 : une cellule de marge le long des cases sous la brume (un trajet en diagonale y mordait)
    if (this.hidden.size && brume) {
      const bord: number[] = [];
      for (let m = 0; m < ok.length; m++) {
        const r = G.rid[m];
        if (!r || !this.hidden.has(r - 1) || r === a + 1 || r === b + 1) continue;
        const mx = m % GW;
        for (const d of [-1, 1, -GW, GW, -GW - 1, -GW + 1, GW - 1, GW + 1]) {
          const k = m + d;
          if (k < 0 || k >= ok.length || Math.abs((k % GW) - mx) > 1) continue;
          if (ok[k] && !G.pont[k]) bord.push(k);
        }
      }
      for (const k of bord) ok[k] = 0;
    }
    const start = Math.round(y0 / S) * GW + Math.round(x0 / S), goal = Math.round(y1 / S) * GW + Math.round(x1 / S);
    for (const m of [start, goal]) relierRive(ok, GW, m);
    const dist = new Float32Array(GW * GH).fill(Infinity), prev = new Int32Array(GW * GH).fill(-1);
    // tas binaire minimal
    const heap: number[] = [], hk: number[] = [];
    const push = (n: number, k: number) => {
      heap.push(n); hk.push(k);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (hk[p] <= hk[i]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]]; [hk[p], hk[i]] = [hk[i], hk[p]];
        i = p;
      }
    };
    const pop = (): number => {
      const top = heap[0];
      const ln = heap.pop()!, lk = hk.pop()!;
      if (heap.length) {
        heap[0] = ln; hk[0] = lk;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < heap.length && hk[l] < hk[m]) m = l;
          if (r < heap.length && hk[r] < hk[m]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; [hk[m], hk[i]] = [hk[i], hk[m]];
          i = m;
        }
      }
      return top;
    };
    const gx1 = goal % GW, gy1 = Math.floor(goal / GW);
    dist[start] = 0;
    push(start, 0);
    // pistes : une route coûte 0,3 ; l'estimation doit rester en dessous, sinon le tas grossit sans fin (C188)
    const hw = R ? 0.3 : 1;
    const ferme = new Uint8Array(GW * GH);
    while (heap.length) {
      const n = pop();
      if (n === goal) break;
      if (ferme[n]) continue;
      ferme[n] = 1;
      const nx = n % GW, ny = Math.floor(n / GW);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const mx = nx + dx, my = ny + dy;
          if (mx < 0 || my < 0 || mx >= GW || my >= GH) continue;
          const m = my * GW + mx;
          if (!ok[m]) continue;
          // sur une case de lac, la barque va droit (le temps compte l'eau ×2,5 ailleurs) : pas de détour par la rive
          // C454 (Thomas, 2026-12-21 15 h 03 : « elles prennent le bateau plutôt que de passer sur le pont ») : l'eau d'un fleuve
          // coûte cher (×12) : dès qu'un pont existe, le trajet passe par lui ; la barque ne sert que sans pont. Sur un lac, l'eau
          // compte comme son temps de traversée (×2,5)
          const d = dist[n] + (dx && dy ? 1.414 : 1) * (ok[m] === 4 ? 12 : ok[m] === 3 ? 2.5 : R && R[m] ? 0.3 : h(mx, my));
          if (d < dist[m]) {
            dist[m] = d;
            prev[m] = n;
            push(m, d + hw * Math.hypot(mx - gx1, my - gy1));
          }
        }
      }
    }
    let pts: [number, number][] = [];
    if (prev[goal] >= 0) {
      for (let n = goal; n >= 0; n = prev[n]) pts.push([(n % GW) * S + 2, Math.floor(n / GW) * S + 2]);
      pts.reverse();
      // un point sur trois, puis lissage (Chaikin, trois passes) : plus de lignes droites en escalier
      const brut = pts.slice();
      pts = pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1);
      pts[0] = [x0, y0];
      pts[pts.length - 1] = [x1, y1];
      for (let k = 0; k < 3; k++) {
        const q: [number, number][] = [pts[0]];
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
          q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
        }
        q.push(pts[pts.length - 1]);
        pts = q;
      }
      // C531 (Thomas : « des soldats qui passent sur des tuiles en brume ») : le lissage coupe les virages ; s'il fait
      // passer le trajet sur une case sous la brume ou sur l'eau hors d'un pont, on garde le trajet case par case
      const S2 = 4, interdit = (x: number, y: number): boolean => {
        const m = Math.round(y / S2 - 0.5) * GW + Math.round(x / S2 - 0.5);
        const r = this.regionAt(x, y);
        if (r !== null && r !== a && r !== b && cache(r)) return true;
        // D317 : le lissage ne doit pas non plus mordre sur une région qui n'est pas à nous
        if (nosTerres && r !== null && r !== a && r !== b && this.statuts.get(r) !== "possede") return true;
        return !bateau && !this.glace && this.surEau(x, y) && !G.pont[m] && !G.pont[m + 1] && !G.pont[m + GW];
      };
      let mauvais = false;
      for (let i = 1; i < pts.length && !mauvais; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3));
        for (let j = 1; j <= n && !mauvais; j++) mauvais = interdit(ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n);
      }
      if (mauvais) {
        pts = brut;
        pts[0] = [x0, y0];
        pts[pts.length - 1] = [x1, y1];
      }
    } else if (!libre) {
      // pas de passage entre les deux cases seules : on autorise la terre des cases autour
      return this.cheminBrut(x0, y0, x1, y1, a, b, true, bateau, piste, brume);
    } else {
      // C557 : aucun passage du tout : on reste sur place, jamais de ligne droite sur l'eau
      pts = [[x0, y0], [x0, y0]];
    }
    {
      const G2 = this.grilleBase(), W2 = Math.ceil(MW / 4);
      pts = this.parAxeDesPonts(pts, (x, y) => {
        const r = this.regionAt(x, y);
        if (r !== null && r !== a && r !== b && cache(r) && !this.caseDEau(r)) return true;
        const m = Math.round(y / 4 - 0.5) * W2 + Math.round(x / 4 - 0.5);
        return !bateau && !this.glace && this.surEau(x, y) && !G2.pont[m] && !G2.pont[m + 1] && !G2.pont[m + W2];
      });
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum };
  }

  /** Point de terre le plus proche dans la même case (les cases de lac : on se tient sur la rive). */
  /**
   * Terre ferme de la case la plus proche d'un point d'où l'on vient (Thomas, 2026-12-17 : sur une case pleine d'eau,
   * les troupes restent sur la rive du côté accessible au lieu de traverser) : un peu en retrait du bord de l'eau.
   */
  terreVers(tuile: number, ox: number, oy: number): [number, number] {
    const S = 4, GW = Math.ceil(MW / S), GH = Math.ceil(MH / S);
    const G = this.grilleBase();
    const sec = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < GW && gy < GH && G.sec[gy * GW + gx] === 1;
    let best: [number, number] | null = null, bd = Infinity, best2: [number, number] | null = null, bd2 = Infinity;
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const m = gy * GW + gx;
        if (G.rid[m] !== tuile + 1 || !G.sec[m]) continue;
        const x = gx * S, y = gy * S, d = (x - ox) ** 2 + (y - oy) ** 2;
        if (d < bd2) { bd2 = d; best2 = [x, y]; }
        // en retrait : 3 cases de terre tout autour
        if (d < bd && sec(gx - 3, gy) && sec(gx + 3, gy) && sec(gx, gy - 3) && sec(gx, gy + 3)) { bd = d; best = [x, y]; }
      }
    }
    return best ?? best2 ?? this.terreProche(this.fiches[tuile].x, this.fiches[tuile].y, tuile);
  }

  terreProche(x: number, y: number, tuile: number): [number, number] {
    if (!this.surEau(x, y)) return [x, y];
    for (let r = 4; r < 90; r += 3) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.8;
        if (!this.surEau(px, py) && this.regionAt(px, py) === tuile) return [px, py];
      }
    }
    return [x, y];
  }

  /** Point d'un trajet à la fraction q (0 à 1) de sa longueur. */
  /** Point du chemin `recul` unités derrière la distance L parcourue, et direction locale (dx, dy). */
  pointRecul(c: { pts: [number, number][]; cum: number[] }, L: number, recul: number): [number, number, number, number] {
    const D = Math.max(0, L - recul);
    let i = 1;
    while (i < c.cum.length - 1 && c.cum[i] < D) i++;
    const s = c.cum[i] - c.cum[i - 1] || 1, f = Math.min(1, (D - c.cum[i - 1]) / s);
    const [ax, ay] = c.pts[i - 1] ?? c.pts[0], [bx, by] = c.pts[i] ?? c.pts[0];
    return [ax + (bx - ax) * f, ay + (by - ay) * f, bx - ax, by - ay];
  }

  pointSur(c: { pts: [number, number][]; cum: number[] }, q: number): [number, number] {
    const L = c.cum[c.cum.length - 1] * Math.min(1, Math.max(0, q));
    let i = 1;
    while (i < c.cum.length - 1 && c.cum[i] < L) i++;
    const s = c.cum[i] - c.cum[i - 1] || 1, f = (L - c.cum[i - 1]) / s;
    const [ax, ay] = c.pts[i - 1], [bx, by] = c.pts[i];
    return [ax + (bx - ax) * f, ay + (by - ay) * f];
  }

  regionAt(mx: number, my: number): number | null {
    if (mx < 0 || my < 0 || mx >= MW || my >= MH) return null;
    const v = this.ids[Math.floor(my) * MW + Math.floor(mx)];
    return v ? v - 1 : null;
  }

  setHidden(id: number, hide: boolean): void {
    const before = this.fog ? this.fog.layer : null;
    let prev: HTMLCanvasElement | null = null;
    if (!hide && before && this.hidden.has(id)) {
      prev = canvas(MW, MH);
      prev.getContext("2d")!.drawImage(before, 0, 0);
    }
    if (hide) { this.hidden.add(id); this.oublierTrajets(); }
    else this.hidden.delete(id);
    if (hide && this.selected === id) this.select(null);
    this.refreshFog();
    if (prev && this.fx) {
      // le brouillard recule depuis les terres découvertes vers l'inconnu (Thomas, 2026-12-16), pas depuis le centre
      const f = this.fiches[id];
      const vus = this.voisins(id).filter((j) => !this.hidden.has(j)).map((j) => this.fiches[j]);
      let ox = f.x, oy = f.y;
      if (vus.length) {
        const nx = vus.reduce((a, v) => a + v.x, 0) / vus.length, ny = vus.reduce((a, v) => a + v.y, 0) / vus.length;
        ox = f.x + (nx - f.x) * 0.55;
        oy = f.y + (ny - f.y) * 0.55;
      }
      this.fx.reveal(prev, ox, oy, 75 + Math.hypot(f.x - ox, f.y - oy));
      this.revealAt.set(id, this.now + 1.6);
    }
  }

  /** Longue-vue de l'éclaireur (Thomas, 2026-12-18 22 h 12-22 h 13) : un cercle de vue fouille la brume. */
  private longuesVues: { arrets: number[]; t0: number; fin?: () => void }[] = [];
  /** Cases que la longue-vue est en train de chercher. */
  fouilles(): number[] {
    return this.longuesVues.filter((L) => L.fin).map((L) => L.arrets[L.arrets.length - 1]);
  }
  /** C572 : une longue-vue est en train de fouiller (ou de s'effacer). */
  longueVueActive(): boolean {
    return this.longuesVues.length > 0;
  }
  lancerLongueVue(cible: number, fin?: () => void): void {
    const cit = this.fiches[this.citadelle];
    const cachees = this.fiches.filter((f) => this.hidden.has(f.id) && f.id !== cible && f.biome !== "lac")
      .sort((a, b) => Math.hypot(a.x - cit.x, a.y - cit.y) - Math.hypot(b.x - cit.x, b.y - cit.y)).slice(0, 10);
    const leurres: number[] = [];
    while (leurres.length < 3 && cachees.length) leurres.push(cachees.splice(Math.floor(Math.random() * cachees.length), 1)[0].id);
    this.longuesVues.push({ arrets: [...leurres, cible], t0: this.now, fin });
  }
  private dessinerLonguesVues(g: CanvasRenderingContext2D, t: number, px: number): void {
    const TR = 0.5, ARRET = 1, FIN = 1.6, FONDU = 0.6;
    const doux = (x: number) => x * x * (3 - 2 * x);
    this.longuesVues = this.longuesVues.filter((L) => t - L.t0 < L.arrets.length * TR + (L.arrets.length - 1) * ARRET + FIN + FONDU);
    const sol = this.sols.get("ete");
    const cit = this.fiches[this.citadelle];
    for (const L of this.longuesVues) {
      let e = t - L.t0, x = cit.x, y = cit.y, net = 0, al = 1, tremble = 0;
      let prev = { x: cit.x, y: cit.y };
      for (let i = 0; i < L.arrets.length; i++) {
        const f = this.fiches[L.arrets[i]];
        const der = i === L.arrets.length - 1;
        // C572 : au départ, la lentille sort de la citadelle en fondu (elle ne s'y affiche plus d'un coup)
        if (e < TR) { const k = doux(Math.max(0, e) / TR); x = prev.x + (f.x - prev.x) * k; y = prev.y + (f.y - prev.y) * k; net = 0; if (i === 0) al = k; break; }
        e -= TR;
        x = f.x; y = f.y;
        if (!der) {
          if (e < ARRET) { net = 0.7; tremble = 1; break; }
          e -= ARRET;
          prev = { x: f.x, y: f.y };
        } else {
          net = 0.8;
          // C215 : la case se découvre quand la longue-vue s'arrête dessus
          if (L.fin) { const f2 = L.fin; L.fin = undefined; f2(); }
          al = e < FIN ? 1 : Math.max(0, 1 - (e - FIN) / FONDU);
        }
      }
      if (tremble) { x += Math.sin(t * 23) * 1.2 * px; y += Math.cos(t * 19) * 1.2 * px; }
      const r = this.largeurCase() * 0.2;
      g.save();
      g.globalAlpha = al;
      // le terrain caché se devine (70 % et un peu flou sur les fausses pistes (C215), 80 % et net sur la bonne case)
      if (sol && net) {
        g.save();
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.clip();
        g.globalAlpha = al * net;
        if (net < 0.8) g.filter = "blur(0.8px)";
        g.drawImage(sol, 0, 0, MW, MH);
        g.filter = "none";
        g.restore();
      }
      this.lentille(g, x, y, r, px, net >= 0.8);
      // D89 (Thomas, 2026-12-24 17 h 03 : « une impression de la longue vue sur la citadelle ») : plus de petite longue-vue
      // posée sur la citadelle ; seule la lentille qui fouille la brume se voit
      g.restore();
    }
  }

  /**
   * La lentille de la longue-vue des éclaireurs : verre vide, vignette sombre au bord, cerclage sombre et filet d'or.
   * D329 : la même sert, en plus petit, à l'escouade qui regarde une région cachée.
   */
  private lentille(g: CanvasRenderingContext2D, x: number, y: number, r: number, px: number, halo = false): void {
    const v = g.createRadialGradient(x, y, r * 0.6, x, y, r);
    v.addColorStop(0, "rgba(10,8,16,0)");
    v.addColorStop(1, "rgba(10,8,16,.5)");
    g.fillStyle = v;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    if (halo) {
      g.strokeStyle = "rgba(255,214,120,.35)";
      g.lineWidth = 9 * px;
      g.stroke();
    }
    g.strokeStyle = "rgba(16,12,24,.85)";
    g.lineWidth = 4 * px;
    g.stroke();
    g.strokeStyle = "#ffd678";
    g.lineWidth = 1.3 * px;
    g.stroke();
  }

  private lc = 0;
  /** Largeur moyenne d'une case (distance moyenne au centre voisin le plus proche), en px de carte. */
  largeurCase(): number {
    if (this.lc) return this.lc;
    let tot = 0, n = 0;
    for (const f of this.fiches) {
      let m = Infinity;
      for (const o of this.fiches) if (o !== f) m = Math.min(m, Math.hypot(o.x - f.x, o.y - f.y));
      if (m < Infinity) { tot += m; n++; }
    }
    return (this.lc = n ? tot / n : 120);
  }

  /**
   * Place la citadelle de la partie : la base du scénario en cours (mission 2 : région 27), sinon la friche de départ.
   * Recalcule les cases de départ. Appelé au chargement de la carte, puis à chaque mission (nouvelle partie, reprise).
   */
  placerCitadelle(base: [number, number] | null): void {
    this.departImpose = base;
    if (!this.fiches?.length || !this.relies) return;
    if (this.centreDepart >= 0) {
      this.citadelle = this.centreDepart;
      const c0 = this.fiches[this.centreDepart];
      const veut = ["argile", "bois", "nourriture"];
      const ok = (f: Fiche) => f.biome === "friche" && veut.every((r) => [...this.relies[f.id]].some((j) => this.fiches[j].ressource === r));
      // la friche voisine au-dessus de la case centrale, sinon la plus proche qui convient
      const dessus = [...this.neighbors[c0.id]].map((j) => this.fiches[j]).filter((f) => ok(f) && f.y < c0.y);
      const cand = dessus.length ? dessus : this.fiches.filter(ok);
      if (cand.length) this.citadelle = cand.reduce((a, f) => (Math.hypot(f.x - c0.x, f.y - c0.y) < Math.hypot(a.x - c0.x, a.y - c0.y) ? f : a)).id;
      // base posée à la main dans le scénario (Thomas l'a déplacée dans l'atelier, 2026-12-17) : elle prime
      const imposee = base ? this.regionAt(base[0], base[1]) : null;
      if (imposee !== null) this.citadelle = imposee;
      const c = this.fiches[this.citadelle];
      const pres = (j: number) => Math.hypot(this.fiches[j].x - c.x, this.fiches[j].y - c.y);
      const nb = [...this.relies[this.citadelle]].sort((a, b) => pres(a) - pres(b));
      this.depart = [this.citadelle, ...veut.map((r) => nb.find((j) => this.fiches[j].ressource === r)).filter((j): j is number => j !== undefined)];
    }
    choisirCitadellePeintures(this.citadelle);
  }

  /** Nouvelle partie : seules la citadelle (possédée) et ses deux voisines sont découvertes. */
  reinitialiser(visibles?: number[]): void {
    // mission de campagne : la liste du scénario (regions_visibles, s01 rév. 28) ; sinon citadelle + voisines choisies
    // la case de la citadelle reste toujours visible, quelle que soit la liste (ÉVÉNEMENTS, 2026-12-18)
    const vus = [...(visibles?.length ? visibles : this.depart), this.citadelle];
    this.hidden = new Set(this.fiches.map((f) => f.id).filter((id) => !vus.includes(id)));
    this.oublierTrajets();
    this.statuts.clear();
    this.batiments.clear();
    if (this.citadelle >= 0) {
      this.statuts.set(this.citadelle, "possede");
      this.batiments.set(this.citadelle, { picto: "citadelle", niveau: 1 });
    }
    this.select(null);
    this.refreshFog();
  }

  /** Reprise d'une partie sauvegardée : cases découvertes, statuts et bâtiments, sans animation. */
  restaurer(cachees: Set<number>, statuts: Map<number, Statut>, batiments: Map<number, { picto: string; niveau: number }>): void {
    this.hidden = new Set(cachees);
    this.oublierTrajets();
    this.statuts = new Map(statuts);
    this.batiments = new Map(batiments);
    this.select(null);
    this.refreshFog();
  }

  /** Rectangle (coordonnées carte) des cases possédées : le centrage y revient. */
  zonePossedee(): { x0: number; y0: number; x1: number; y1: number } | null {
    let z: { x0: number; y0: number; x1: number; y1: number } | null = null;
    for (const [id, st] of this.statuts) {
      if (st !== "possede" || !this.bounds[id]) continue;
      const b = this.bounds[id];
      z = z ? { x0: Math.min(z.x0, b.x0), y0: Math.min(z.y0, b.y0), x1: Math.max(z.x1, b.x1), y1: Math.max(z.y1, b.y1) } : { ...b };
    }
    return z;
  }

  /** La case touche-t-elle une case possédée ? */
  /** Case qui touche notre territoire seulement de l'autre côté de l'eau (fleuve, chenal) : annexion refusée. */
  toucheParEau(id: number): boolean {
    return [...(this.reliesEau[id] ?? [])].some((j) => this.statuts.get(j) === "possede" && !this.caseDEau(j));
  }
  toucheTerritoire(id: number): boolean {
    // un lac possédé se traverse en barque : on s'étend sur l'autre rive (Thomas, 2026-12-17 20 h 23, remplace le mur d'eau)
    return this.accesVers(id).some((j) => this.statuts.get(j) === "possede");
  }

  /** Point d'écran du centre d'une case. */
  centreEcran(id: number, cam: Camera): [number, number] {
    const f = this.fiches[id];
    return [cam.rx + cam.rw / 2 + (f.x - cam.cx) * cam.k, cam.ry + cam.rh / 2 + (f.y - cam.cy) * cam.k];
  }

  /**
   * Territoire possédé (v0.0.10, Thomas : « plus smooth, plus épaisse, on évite les angles trop abrupts ») : l'union
   * des cases possédées, adoucie par un flou, puis une bordure épaisse au niveau 0,5 et une lueur intérieure.
   */
  /**
   * Frontière lisse d'un ensemble de cases (même dessin que le territoire du joueur : contour flouté puis bord net),
   * pour les zones ennemies et les cases attaquées (Thomas, 2026-12-17 : « les mêmes courbes »).
   */
  private calqueUni(ids: number[], couleur: [number, number, number], out: HTMLCanvasElement): void {
    const aff = out.getContext("2d")!;
    aff.clearRect(0, 0, MW, MH);
    if (!ids.length) return;
    const g = this.territoireCalc.getContext("2d", { willReadFrequently: true })!;
    g.clearRect(0, 0, MW, MH);
    const m = canvas(MW, MH);
    const mg = m.getContext("2d")!;
    const img = mg.createImageData(MW, MH);
    const set = new Set(ids.map((i) => i + 1));
    for (let i = 0; i < MW * MH; i++) if (set.has(this.ids[i])) img.data[i * 4 + 3] = 255;
    mg.putImageData(img, 0, 0);
    g.filter = "blur(6px)";
    g.drawImage(m, 0, 0);
    g.filter = "none";
    const d = g.getImageData(0, 0, MW, MH);
    const [r, gg, b] = couleur;
    for (let i = 0; i < MW * MH; i++) {
      const v = d.data[i * 4 + 3] / 255;
      const bord = Math.max(0, 1 - Math.abs(v - 0.5) / 0.27);
      const dedans = v > 0.5 ? Math.max(0, 0.35 - (v - 0.5) * 0.7) : 0;
      const a = Math.min(1, bord * 0.95 + dedans);
      d.data[i * 4] = r; d.data[i * 4 + 1] = gg; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = Math.round(a * 255);
    }
    g.putImageData(d, 0, 0);
    aff.drawImage(this.territoireCalc, 0, 0);
  }
  private ennemi = canvas(MW, MH);
  private ennemiCle = "";
  private attaque = canvas(MW, MH);
  private attaqueCle = "";
  /**
   * Cases dont le prix de revendication vient de baisser (Thomas, 2026-12-17 20 h 19 : « il faut que visuellement on
   * s'en rende compte ») : id → [instant, baisse en or]. Frontière dorée qui pulse trois fois et « −1 » qui monte.
   */
  /** Baisse du prix d'une région : [instant, or perdu, nouveau prix] (D215). */
  baisses = new Map<number, [number, number, number]>();
  /** D215 : prix et secondes avant la prochaine baisse, par région (rempli à chaque image par main.ts). */
  prixAnnonce = new Map<number, { or: number; dans: number }>();
  /** D329 : régions cachées regardées par une escouade au repos (région regardée → région de l'escouade). */
  regardes = new Map<number, number>();
  /** D333 : escouade touchée (au repos) : son milieu dessiné et sa région, pour le lien vers sa lentille. */
  lienRegard: { tuile: number; x: number; y: number } | null = null;
  private pieceOr = (() => { const i = new Image(); i.src = __PIECE_OR__; return i; })();
  /** D11 : patrouilles (2 soldats sous la loupe dans la case voisine) et leur étiquette « Explorer ». */
  patrouilles: { id: number; cible: number; x: number; y: number; lx: number; ly: number; rang: number; n: number; avant: number; prix: number }[] = [];
  /** D11 : instant (s) de la dernière remise gagnée sur une case : clignotement, pièce qui vole, prix qui rebondit. */
  remisesFx = new Map<number, number>();
  /** C338 : escouades qui récoltent leur case (halo au sol et « + » colorés sur la case). */
  boosts: { tuile: number; x: number; y: number; ressource: string }[] = [];
  /** C398 : escouades blessées qui se soignent (petits « + » verts autour des soldats). */
  soins: { id: number; x: number; y: number }[] = [];
  private pointsBoost = new Map<number, [number, number][]>();
  /** Cases à vous attaquées (une bande s'y tient) : leur frontière clignote en rouge. */
  contestees: number[] = [];
  /** D255 : régions isolées qui ont un chantier (sa jauge dit déjà la pause). */
  isoleesEnChantier = new Set<number>();
  /** C491 : cases isolées de la citadelle (frontière gris-bleu qui clignote, chaîne brisée, « Isolée »). */
  isolees: number[] = [];
  /** Bâtiments en feu : case → avancement de la destruction (0 à 1). */
  feux = new Map<number, number>();
  /** C571 : cases dont la ruine est dessinée, avec ses foyers de fumée. */
  ruines = new Map<number, [number, number][]>();
  /** D58 : cases foyers découvertes (force, purifié), posées par le jeu à chaque image. */
  foyersOs = new Map<number, FoyerVu>();
  private calquesFoyers = new Map<number, ReturnType<typeof calquesFoyer>>();
  /** D58 : instant où un foyer vu actif a été purifié (fondu de 2 s). */
  private purifieA = new Map<number, number>();
  private foyersActifsVus = new Set<number>();

  /** D58 : vrilles, mur magique et tas d'os des cases foyers (sous la brume, sous les troupes). */
  /** D345 : autour d'une Herboristerie bâtie, les racines maudites reculent (centre et demi-axes, unités de carte). */
  clairieres = new Map<number, { x: number; y: number; rx: number; ry: number }>();
  private dessinerFoyersOs(g: CanvasRenderingContext2D): void {
    const now = performance.now(), t = now / 1000;
    for (const [id, f] of this.foyersOs) {
      if (this.hidden.has(id)) continue;
      const cl = this.clairieres.get(id), b0 = this.bounds[id];
      if (cl && b0) {
        g.save();
        g.beginPath();
        g.rect(b0.x0 - 40, b0.y0 - 40, b0.x1 - b0.x0 + 80, b0.y1 - b0.y0 + 80);
        g.ellipse(cl.x, cl.y, cl.rx, cl.ry, 0, 0, Math.PI * 2);
        g.clip("evenodd");
      }
      let C = this.calquesFoyers.get(id);
      if (C === undefined) {
        const b = this.bounds[id], fi = this.fiches[id];
        C = b && fi ? calquesFoyer(id, b.x0, b.y0, b.x1, b.y1, fi.x, fi.y, (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && this.ids[y * MW + x] === id + 1) : null;
        this.calquesFoyers.set(id, C);
      }
      if (!C) { if (cl && b0) g.restore(); continue; }
      let k = 1;
      if (!f.eteint) this.foyersActifsVus.add(id);
      else if (this.foyersActifsVus.has(id)) {
        if (!this.purifieA.has(id)) this.purifieA.set(id, now);
        k = Math.max(0, 1 - (now - this.purifieA.get(id)!) / FONDU_PURIFIE);
      } else k = 0;
      dessinerFoyer(g, C, k, t, f.force);
      if (cl && b0) g.restore();
    }
  }

  /** D58 : une case foyer active cache son picto (le tas d'os le remplace). */
  foyerActif(id: number): boolean {
    const f = this.foyersOs.get(id);
    return !!f && !f.eteint;
  }

  /** C475 : cases en cendres : repousse (0 à 1) et jours restants, posées par le jeu à chaque image. */
  cendres = new Map<number, { k: number; jours: number }>();
  private masquesCendre = new Map<number, { x: number; y: number; gris: HTMLCanvasElement; fonce: HTMLCanvasElement; clair: HTMLCanvasElement; souches: [number, number][]; pousses: [number, number][] }>();

  /**
   * C475 : masque d'une case en cendres, élargi d'environ 12 px et adouci, pour couvrir aussi les arbres et les
   * bâtiments qui débordent de la frontière ; trois calques pour le filtre (désaturer, assombrir, éclaircir un peu).
   */
  private masqueCendre(id: number) {
    const deja = this.masquesCendre.get(id);
    if (deja) return deja;
    const b = this.bounds[id];
    if (!b) return null;
    const M = 18, x0 = Math.max(0, Math.floor(b.x0) - M), y0 = Math.max(0, Math.floor(b.y0) - M);
    const x1 = Math.min(MW, Math.ceil(b.x1) + M), y1 = Math.min(MH, Math.ceil(b.y1) + M), w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return null;
    const brut = canvas(w, h), bg = brut.getContext("2d")!, im = bg.createImageData(w, h);
    const souches: [number, number][] = [], pousses: [number, number][] = [];
    let n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (this.ids[(y + y0) * MW + x + x0] !== id + 1) continue;
      const o = (y * w + x) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = 255;
      n++;
      if (!this.surEau(x + x0, y + y0)) {
        const hsh = Math.sin((x + x0) * 12.9898 + (y + y0) * 78.233) * 43758.5453 % 1;
        if (Math.abs(hsh) < 0.0016) souches.push([x + x0, y + y0]);
        else if (Math.abs(hsh) > 0.9972) pousses.push([x + x0, y + y0]);
      }
    }
    if (!n) return null;
    bg.putImageData(im, 0, 0);
    // élargi d'environ 12 px (copies décalées en cercle), puis adouci
    const large = canvas(w, h), lg = large.getContext("2d")!;
    for (let r = 4; r <= 12; r += 4) for (let a = 0; a < 16; a++) lg.drawImage(brut, Math.cos((a / 16) * Math.PI * 2) * r, Math.sin((a / 16) * Math.PI * 2) * r);
    lg.drawImage(brut, 0, 0);
    const mou = canvas(w, h), mg = mou.getContext("2d")!;
    mg.filter = "blur(3px)";
    mg.drawImage(large, 0, 0);
    mg.filter = "none";
    const teinte = (c: string) => { const t = canvas(w, h), tg = t.getContext("2d")!; tg.drawImage(mou, 0, 0); tg.globalCompositeOperation = "source-in"; tg.fillStyle = c; tg.fillRect(0, 0, w, h); return t; };
    // gris froid assombri (maquette : gris × 0,42 + 30)
    const m = { x: x0, y: y0, gris: teinte("rgb(128,128,128)"), fonce: teinte("rgb(107,105,112)"), clair: teinte("rgb(30,28,34)"), souches: souches.slice(0, 70), pousses: pousses.slice(0, 120) };
    this.masquesCendre.set(id, m);
    return m;
  }

  /** C475 : filtre de cendre (désaturé, sombre, froid) qui s'efface, souches noires, pousses vertes, picto « en cendres ». */
  /**
   * D215 (Thomas, 2026-12-27 14 h 58 et 15 h 00) : le prix d'une région n'est pas affiché hors baisse. Une seconde
   * avant chaque baisse, l'étiquette (pièce + nombre) apparaît en fondu (0,4 s) ; à la baisse, une pièce par or perdu
   * saute de l'étiquette vers le haut, tourne, retombe un peu et s'efface seule (0,9 s) ; le prix perd 1 avec une
   * légère pulsation, puis l'étiquette s'efface 0,8 s après. Remplace la frontière dorée et le « −1 or » qui montait.
   */
  /** D329 : chemin de la lentille dans une région regardée (points sûrs dans la région, gardés par région). */
  private cheminsLentille = new Map<number, [number, number][]>();
  private cheminLentille(id: number): [number, number][] {
    const deja = this.cheminsLentille.get(id);
    if (deja) return deja;
    const f = this.fiches[id], R = Math.min(this.largeurCase() * 0.55, 56), pts: [number, number][] = [];
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      // une boucle en huit, plus large que haute, qui garde le centre libre pour le prix
      let r = R;
      let x = f.x + Math.sin(a) * r, y = f.y + Math.sin(2 * a) * r * 0.42 + 6;
      while (r > 6 && this.regionAt(x, y) !== id) { r *= 0.85; x = f.x + Math.sin(a) * r; y = f.y + Math.sin(2 * a) * r * 0.42 + 6; }
      pts.push([x, y]);
    }
    this.cheminsLentille.set(id, pts);
    return pts;
  }
  /**
   * D329 : lentille de longue-vue qui se promène lentement sur la région regardée, par-dessus la brume : un verre teinté
   * avec un reflet, cerclé de laiton. Elle ne dévoile rien (la brume reste), elle dit seulement « on regarde là ».
   */
  private dessinerLongueVue(g: CanvasRenderingContext2D, px: number, t: number): void {
    for (const [id, de] of this.regardes) {
      if (!this.hidden.has(id) || !this.fiches[id]) continue;
      const pts = this.cheminLentille(id), n = pts.length;
      const u = (((t + id * 1.7) / REGARD.tour) % 1) * n, i = Math.floor(u), q = u - i;
      const [ax, ay] = pts[i % n], [bx, by] = pts[(i + 1) % n];
      const x = ax + (bx - ax) * q, y = ay + (by - ay) * q;
      // Thomas (30/12 16 h 04 : « Fait passer la lentille en transparence à travers les nuages, et vérifie que c'est la
      // même lentille en plus petite ») : la lentille des éclaireurs, plus petite, à demi fondue dans la brume
      const r = this.largeurCase() * 0.2 * REGARD.taille;
      // Thomas (30/12 17 h 29 : « faut juste qu'on puisse voir à travers les nuages ») : dans le verre, la brume s'efface
      // et le terrain de la région se voit, comme sous la lentille de l'Éclaireur ; seulement dans cette région (jamais
      // une voisine grisée ou fermée), seulement le sol peint (ni troupes, ni lieux) ; rien ne reste après son passage
      const sais = (Object.entries(this.poids) as [Saison, number][]).sort((a, b) => b[1] - a[1])[0][0];
      const sol = this.sols.get(sais) ?? this.sols.get("ete"), bord = this.contourCase(id);
      if (sol && bord.length > 3) {
        g.save();
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
        g.beginPath(); bord.forEach(([bx2, by2], k) => (k ? g.lineTo(bx2, by2) : g.moveTo(bx2, by2))); g.closePath(); g.clip();
        g.globalAlpha = REGARD.net;
        g.drawImage(sol, 0, 0, MW, MH);
        g.restore();
      }
      // D333 (Thomas, 30/12 : « Ne l'afficher qu'au clic […] une forme arrondie qui fasse des vagues », « en doré »,
      // « Tu peux faire onduler ? », force 2 choisie le 31/12) : seulement pour l'escouade touchée
      if (this.lienRegard && this.lienRegard.tuile === de) this.dessinerLienRegard(g, px, t, this.lienRegard.x, this.lienRegard.y - 6, x, y, r);
      g.save();
      g.globalAlpha = REGARD.opacite;
      this.lentille(g, x, y, r, px);
      g.restore();
    }
  }

  /** D333 : fil de petits points d'or pâle, en grande courbe souple, parcouru par une vague, de l'escouade au bord du verre. */
  private dessinerLienRegard(g: CanvasRenderingContext2D, px: number, t: number, sx: number, sy: number, x: number, y: number, r: number): void {
    const d = Math.hypot(x - sx, y - sy);
    if (d <= r + 8) return;
    const Lp = REGARD.lien, ux = (x - sx) / d, uy = (y - sy) / d, nx = -uy, ny = ux, L = d - r - 4, N = 48;
    g.save();
    g.beginPath();
    for (let k = 0; k <= N; k++) {
      const q = k / N, env = Math.sin(Math.PI * q);
      const off = env * Lp.courbe * L * (1 + Lp.respire * Math.sin(t * 0.5)) + env * Lp.vague * Math.sin(2 * Math.PI * (q * Lp.vagues - t * Lp.vitesse));
      const X = sx + ux * (6 + L * q) + nx * off, Y = sy + uy * (6 + L * q) + ny * off;
      if (k) g.lineTo(X, Y); else g.moveTo(X, Y);
    }
    g.lineCap = "round"; g.lineJoin = "round";
    g.setLineDash([0.1, Lp.ecart * px]); g.lineDashOffset = -t * 6 * px;
    g.globalAlpha = 0.55; g.strokeStyle = "rgba(40,28,12,1)"; g.lineWidth = Lp.bord * px; g.stroke();
    g.globalAlpha = 0.95; g.strokeStyle = "rgba(255,226,150,1)"; g.lineWidth = Lp.epaisseur * px; g.stroke();
    g.restore();
  }

  private dessinerBaissesPrix(g: CanvasRenderingContext2D, px: number, dessusBrume = false): void {
    const t = performance.now() / 1000; // même horloge que main.ts quand il note une baisse
    for (const [id, [t0]] of this.baisses) if (t - t0 > 2.2 || t < t0) this.baisses.delete(id);
    const ids = new Set<number>([...this.prixAnnonce.keys(), ...this.baisses.keys()]);
    const img = this.pieceOr, ok = img.complete && img.naturalWidth > 0, fw = ok ? img.naturalWidth / 16 : 0;
    for (const id of ids) {
      // D329 : le prix d'une région cachée regardée se dessine par-dessus la brume, à la même place que pour revendiquer
      if (this.hidden.has(id) !== dessusBrume || (dessusBrume && !this.regardes.has(id))) continue;
      const f = this.fiches[id];
      if (!f) continue;
      const an = this.prixAnnonce.get(id), b = this.baisses.get(id);
      const aAvant = an && an.dans <= 1 ? Math.min(1, (1 - an.dans) / 0.4) : 0;
      const depuis = b ? t - b[0] : Infinity;
      const aApres = depuis < 0.8 ? 1 : depuis < 1.2 ? 1 - (depuis - 0.8) / 0.4 : 0;
      const a = Math.max(aAvant, aApres);
      const prix = b && depuis < 1.2 ? b[2] : an?.or;
      const lx = f.x, ly = f.y - 30 * px;
      if (a > 0.01 && prix !== undefined) {
        const pulse = depuis < 0.35 ? 1 + 0.18 * Math.sin((depuis / 0.35) * Math.PI) : 1;
        g.save();
        g.globalAlpha = a;
        g.translate(lx, ly);
        g.scale(pulse, pulse);
        const r = 9 * px;
        if (ok) g.drawImage(img, 0, 0, fw, img.naturalHeight, -r * 2.2 - r, -r, r * 2, r * 2);
        g.font = `bold ${Math.round(17 * px)}px Georgia, serif`;
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.lineWidth = 3 * px;
        g.strokeStyle = "rgba(14,12,24,.85)";
        g.fillStyle = "#ffd678";
        g.strokeText(String(prix), -r * 0.9, 0);
        g.fillText(String(prix), -r * 0.9, 0);
        g.restore();
      }
      // pièces qui sautent, une par or perdu
      if (b && ok && depuis < 0.9) {
        const n = b[1];
        for (let k = 0; k < n; k++) {
          const hk = (q: number): number => { const s2 = Math.sin((id * 7 + k) * 12.9898 + q * 78.233) * 43758.5453; return s2 - Math.floor(s2); };
          const ang = ((70 + hk(1) * 40) * Math.PI) / 180, v = (150 + hk(2) * 50) * px, u = depuis;
          const x = lx - 20 * px + Math.cos(ang) * v * u;
          const y = ly - Math.sin(ang) * v * u + 0.5 * 420 * px * u * u;
          const fr = Math.floor((u * (2.2 + hk(3)) * 16) % 16);
          const al = u < 0.5 ? 1 : 1 - (u - 0.5) / 0.4;
          const r = 9 * px;
          g.save();
          g.globalAlpha = Math.max(0, al);
          g.translate(x, y);
          g.rotate(Math.sin(u * 9 + k) * 0.35);
          g.drawImage(img, fr * fw, 0, fw, img.naturalHeight, -r, -r, r * 2, r * 2);
          g.restore();
        }
      }
    }
  }

  private dessinerCendres(g: CanvasRenderingContext2D, px: number, picto = false): void {
    for (const [id, { k, jours }] of this.cendres) {
      const m = this.masqueCendre(id);
      if (!m) continue;
      const w = Math.pow(1 - k, 1.2);
      if (picto) { this.pictoCendres(g, px, id, k, jours); continue; }
      g.save();
      g.globalAlpha = w;
      g.globalCompositeOperation = "saturation";
      g.drawImage(m.gris, m.x, m.y);
      g.globalCompositeOperation = "multiply";
      g.drawImage(m.fonce, m.x, m.y);
      g.globalCompositeOperation = "screen";
      g.drawImage(m.clair, m.x, m.y);
      g.restore();
      // C571 : fumée légère sur les foyers de la ruine les premiers jours (10 jours, qui s'éteint peu à peu)
      const fum = this.ruines.get(id), age = CENDRES_JOURS_RUINE - jours;
      if (fum?.length && age < 10) {
        const t = performance.now() / 1000, a0 = 0.32 * (1 - age / 10);
        const c0 = [200 + (110 - 200) * this.nuit, 196 + (108 - 196) * this.nuit, 190 + (120 - 190) * this.nuit].map(Math.round).join(",");
        fum.forEach(([fx, fy], j) => {
          for (let i = 0; i < 8; i++) {
            const f = ((t * 0.18 + i / 8 + j * 0.31 + id * 0.137) % 1 + 1) % 1;
            g.fillStyle = `rgba(${c0},${(a0 * (1 - f)).toFixed(3)})`;
            g.beginPath(); g.arc(fx + Math.sin(f * 4 + i + j) * 2.5 * f, fy - 2 - f * 26, 1.5 + f * 5, 0, Math.PI * 2); g.fill();
          }
        });
      }
      g.save();
      // souches noires qui disparaissent peu à peu
      g.strokeStyle = "rgba(16,12,12,0.95)";
      g.lineWidth = 1.6;
      g.lineCap = "round";
      const ns = Math.round(m.souches.length * w);
      g.beginPath();
      for (let i = 0; i < ns; i++) { const [x, y] = m.souches[i]; g.moveTo(x, y); g.lineTo(x + 0.5, y - 4); }
      g.stroke();
      // pousses vertes qui apparaissent
      if (k > 0) {
        g.fillStyle = `rgba(120,190,80,${(0.8 * Math.min(1, k * 2)).toFixed(3)})`;
        const np = Math.round(m.pousses.length * Math.min(1, k * 1.2));
        for (let i = 0; i < np; i++) { const [x, y] = m.pousses[i]; g.beginPath(); g.arc(x, y, 1.2, 0, Math.PI * 2); g.fill(); }
      }
      g.restore();
    }
  }

  /** C475 : picto « en cendres » (souche calcinée, braise, pousse) avec l'anneau vert de repousse et les jours restants. */
  private pictoCendres(g: CanvasRenderingContext2D, px: number, id: number, k: number, jours: number): void {
    {
      g.save();
      const f = this.fiches[id];
      // C571 : remonté de 5 unités au-dessus d'une ruine, pour ne pas mordre son haut (fil BÂTIMENTS)
      const x = f.x, y = f.y - 52 * px - (this.ruines.has(id) ? 5 : 0), R = 24 * px, u = R / 24;
      g.fillStyle = "rgba(28,24,30,0.92)";
      g.strokeStyle = "rgb(90,86,84)";
      g.lineWidth = 2 * u;
      g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = "rgb(120,190,90)";
      g.lineWidth = 3 * u;
      g.beginPath(); g.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.stroke();
      g.fillStyle = "rgb(58,48,44)";
      g.beginPath();
      g.moveTo(x - 8 * u, y + 9 * u); g.lineTo(x - 6 * u, y - 2 * u); g.lineTo(x - 3 * u, y - 5 * u); g.lineTo(x + 2 * u, y - 3 * u); g.lineTo(x + 6 * u, y - 6 * u); g.lineTo(x + 8 * u, y + 9 * u);
      g.closePath(); g.fill();
      g.strokeStyle = "rgb(24,20,20)"; g.lineWidth = 2 * u;
      g.beginPath(); g.moveTo(x - 6 * u, y - 2 * u); g.lineTo(x + 6 * u, y - 6 * u); g.stroke();
      g.fillStyle = "rgba(230,110,50,0.9)";
      g.beginPath(); g.arc(x - 2 * u, y + 2 * u, 1.3 * u, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgb(130,200,90)"; g.lineWidth = 2 * u;
      g.beginPath(); g.moveTo(x + 1 * u, y - 4 * u); g.lineTo(x + 2 * u, y - 12 * u); g.stroke();
      g.fillStyle = "rgb(130,200,90)";
      g.beginPath(); g.ellipse(x + 5 * u, y - 12.5 * u, 3 * u, 2.5 * u, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgb(110,180,80)";
      g.beginPath(); g.ellipse(x - 2 * u, y - 11 * u, 3 * u, 2 * u, 0, 0, Math.PI * 2); g.fill();
      // C477 (Thomas, 18 h 22) : plus de jours affichés, l'anneau vert suffit
      void jours;
      g.restore();
    }
  }

  /**
   * D443 (Thomas, 2027-01-01 : « quand la frontière est dessus c'est peu lisible ») : la frontière de vos terres se pose
   * sur la rive, pas au milieu du fleuve. Un pixel de fleuve d'une de vos cases sort du tracé quand la rive d'en face,
   * à quelques pixels, n'est pas à vous ; un fleuve entre deux de vos cases reste plein. Les lacs ne sont pas touchés.
   */
  private frontiereSurLaRive(a: Uint8ClampedArray): void {
    const eau = this.eau;
    if (!eau) return;
    const R = 10, dirs = [[R, 0], [-R, 0], [0, R], [0, -R], [7, 7], [-7, 7], [7, -7], [-7, -7]];
    const pris = new Uint8Array(MW * MH);
    for (let i = 0; i < MW * MH; i++) if (a[i * 4 + 3]) pris[i] = 1;
    const lac = new Map<number, boolean>();
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        const i = y * MW + x;
        if (!pris[i] || !eau[i]) continue;
        const id = this.ids[i] - 1;
        let l = lac.get(id);
        if (l === undefined) { l = this.caseDEau(id); lac.set(id, l); }
        if (l) continue;
        for (const [dx, dy] of dirs) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue;
          const j = yy * MW + xx;
          if (!eau[j] && !pris[j] && this.ids[j] > 0) { a[i * 4 + 3] = 0; break; }
        }
      }
    }
  }

  private refaireTerritoire(): void {
    // C523 : une case isolée sort du trait plein de vos terres ; elle n'a que ses pointillés verts tout autour
    const iso = new Set(this.isolees);
    const ids = [...this.statuts].filter(([id, s]) => s === "possede" && !iso.has(id)).map(([id]) => id).sort((a, b) => a - b);
    const ann = [...this.annexion].map(([id, p]) => [id, Math.round(p * 20) / 20] as const).filter(([, p]) => p > 0);
    const cle = ids.join(",") + "|" + ann.map(([id, p]) => `${id}:${p}`).join(",");
    if (cle === this.territoireCle) return;
    this.territoireCle = cle;
    const g = this.territoireCalc.getContext("2d", { willReadFrequently: true })!;
    const aff = this.territoire.getContext("2d")!;
    g.clearRect(0, 0, MW, MH);
    aff.clearRect(0, 0, MW, MH);
    if (!ids.length && !ann.length) return;
    const m = canvas(MW, MH);
    const mg = m.getContext("2d")!;
    const img = mg.createImageData(MW, MH);
    const set = new Set(ids.map((i) => i + 1));
    for (let i = 0; i < MW * MH; i++) if (set.has(this.ids[i])) img.data[i * 4 + 3] = 255;
    // annexion progressive (Thomas, 2026-12-16) : la frontière s'avance dans la case depuis le territoire, comme une
    // tache qui grandit, puis se raccorde à la nouvelle frontière
    for (const [id, p] of ann) {
      const f = this.fiches[id];
      const own = [...this.neighbors[id]].filter((j) => set.has(j + 1)).map((j) => this.fiches[j]);
      let ox = f.x, oy = f.y;
      if (own.length) {
        ox = f.x + (own.reduce((a, v) => a + v.x, 0) / own.length - f.x) * 0.6;
        oy = f.y + (own.reduce((a, v) => a + v.y, 0) / own.length - f.y) * 0.6;
      }
      const R = p * (150 + Math.hypot(f.x - ox, f.y - oy));
      const x0 = Math.max(0, Math.floor(ox - R)), x1 = Math.min(MW - 1, Math.ceil(ox + R));
      const y0 = Math.max(0, Math.floor(oy - R)), y1 = Math.min(MH - 1, Math.ceil(oy + R));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const i = y * MW + x;
          if (this.ids[i] === id + 1 && (x - ox) ** 2 + (y - oy) ** 2 < R * R) img.data[i * 4 + 3] = 255;
        }
      }
    }
    this.frontiereSurLaRive(img.data);
    mg.putImageData(img, 0, 0);
    g.filter = "blur(6px)";
    g.drawImage(m, 0, 0);
    g.filter = "none";
    const d = g.getImageData(0, 0, MW, MH);
    const [r, gg, b] = STATUT_COULEUR.possede;
    for (let i = 0; i < MW * MH; i++) {
      const v = d.data[i * 4 + 3] / 255;
      const bord = Math.max(0, 1 - Math.abs(v - 0.5) / 0.27);
      const dedans = v > 0.5 ? Math.max(0, 0.35 - (v - 0.5) * 0.7) : 0;
      const a = Math.min(1, bord * 0.95 + dedans);
      d.data[i * 4] = r; d.data[i * 4 + 1] = gg; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = Math.round(a * 255);
    }
    g.putImageData(d, 0, 0);
    aff.drawImage(this.territoireCalc, 0, 0);
  }

  setAllHidden(hide: boolean): void {
    this.hidden = new Set(hide ? this.fiches.map((f) => f.id) : []);
    this.oublierTrajets();
    if (hide) this.select(null);
    this.refreshFog();
  }

  /**
   * Une case cachée qu'on peut explorer : elle touche une case découverte. Si tout est caché, n'importe quelle case
   * peut être ouverte seule (Thomas, 2026-12-16).
   */
  explorable(id: number): boolean {
    if (!this.hidden.has(id) || this.fermees.has(id) || this.introuvables.has(id)) return false;
    if (this.hidden.size === this.fiches.length) return true;
    // frontière terrestre commune (ou un pont) avec une case déjà explorée, possédée ou non (Thomas, 2026-12-17)
    // un lac exploré se traverse en barque (Thomas, 2026-12-17 20 h 23) : on explore aussi l'autre rive
    // D189 (Thomas, 2026-12-26 21 h 06 : « Quand je suis la découverte à l'autre bout de la carte pour un objectif de quête,
    // je ne devrais pas pouvoir explorer ce qu'il y a autour ») : seule la zone découverte reliée à la citadelle ouvre
    // l'exploration ; une région dévoilée au loin reste visible, mais n'ouvre pas ses voisines.
    const zone = this.zoneCitadelle();
    return this.accesVers(id).some((j) => !this.hidden.has(j) && (!zone || zone.has(j)));
  }

  private zoneCache: { cle: string; ens: Set<number>; hidden: Set<number> } | null = null;
  /** Régions découvertes reliées à la citadelle (par terre, pont ou barque) ; null sans citadelle. */
  zoneCitadelle(): Set<number> | null {
    if (this.citadelle < 0 || this.hidden.has(this.citadelle)) return null;
    const cle = `${this.hidden.size}:${this.citadelle}`;
    if (this.zoneCache && this.zoneCache.cle === cle && this.zoneCache.hidden === this.hidden) return this.zoneCache.ens;
    const ens = new Set<number>([this.citadelle]), file = [this.citadelle];
    while (file.length) {
      const i = file.pop()!;
      for (const j of this.accesVers(i)) if (!this.hidden.has(j) && !ens.has(j)) { ens.add(j); file.push(j); }
    }
    this.zoneCache = { cle, ens, hidden: this.hidden };
    return ens;
  }

  /** Ouvre une contrée fermée que le scénario dévoile (la tour de la mission 1, un gain « explore »). */
  ouvrirFermee(id: number): void {
    if (this.grises.has(id)) return;
    if (this.fermees.delete(id)) this.setFermees([...this.fermees], [...this.grises]);
  }

  /** Pose les contrées fermées : voile sombre hachuré aux bords adoucis, dessiné par-dessus le brouillard. */
  setFermees(ids: number[] | undefined, grises: number[] | undefined = ids): void {
    this.fermees = new Set(ids ?? []);
    this.grises = new Set((grises ?? []).filter((i) => this.fermees.has(i)));
    const aff = this.fermeesLayer.getContext("2d")!;
    aff.clearRect(0, 0, MW, MH);
    this.fermeesVide = !this.grises.size;
    // C528 bis (Thomas, 2026-12-22 10 h 14) : sans case fermée, plus aucun cadenas (ceux de la mission d'avant restaient)
    if (this.fermeesVide) { this.cadenas = []; return; }
    const m = canvas(MW, MH);
    const mg = m.getContext("2d")!;
    const img = mg.createImageData(MW, MH);
    const set = new Set([...this.grises].map((i) => i + 1));
    for (let i = 0; i < MW * MH; i++) if (set.has(this.ids[i])) img.data[i * 4 + 3] = 255;
    mg.putImageData(img, 0, 0);
    const h = canvas(MW, MH);
    const hg = h.getContext("2d")!;
    hg.fillStyle = "rgba(8,10,24,0.5)";
    hg.fillRect(0, 0, MW, MH);
    hg.strokeStyle = "rgba(225,210,175,0.16)";
    hg.lineWidth = 1.2;
    hg.beginPath();
    for (let k = -MH; k < MW; k += 9) { hg.moveTo(k, 0); hg.lineTo(k + MH, MH); }
    hg.stroke();
    hg.globalCompositeOperation = "destination-in";
    hg.filter = "blur(5px)";
    hg.drawImage(m, 0, 0);
    hg.filter = "none";
    this.fermeesRayures = h;
    this.dessinerFermees();
  }

  /** Rayures + cadenas des contrées fermées. Un cadenas ne paraît que sur une contrée fermée voisine d'une case découverte
   *  ou explorable (Thomas, 2026-12-19 16 h 24 : pas de cadenas au deuxième rang, on ne devine pas la profondeur). */
  private dessinerFermees(): void {
    if (this.fermeesVide || !this.fermeesRayures) return;
    const aff = this.fermeesLayer.getContext("2d")!;
    aff.clearRect(0, 0, MW, MH);
    // fondu (Thomas, 2026-12-19 17 h 16) : rayures denses du côté de nos terres découvertes, puis elles se fondent
    // dans le brouillard en s'éloignant ; on ne devine ni la forme des contrées fermées ni la profondeur
    // « connu » = nos cases découvertes et celles qu'on peut explorer tout de suite
    const connu = (j: number) => !this.fermees.has(j) && (!this.hidden.has(j) || this.explorable(j));
    const o = canvas(MW, MH);
    const og = o.getContext("2d")!;
    const oi = og.createImageData(MW, MH);
    for (let i = 0; i < MW * MH; i++) { const v = this.ids[i]; if (v && connu(v - 1)) oi.data[i * 4 + 3] = 255; }
    og.putImageData(oi, 0, 0);
    const fd = canvas(MW, MH);
    const fg = fd.getContext("2d")!;
    fg.drawImage(this.fermeesRayures, 0, 0);
    fg.globalCompositeOperation = "destination-in";
    const pr = canvas(MW, MH);
    const pg = pr.getContext("2d")!;
    pg.filter = `blur(${FONDU_FERMEES}px)`;
    for (let k = 0; k < 4; k++) pg.drawImage(o, 0, 0);
    fg.drawImage(pr, 0, 0);
    aff.drawImage(fd, 0, 0);
    // C321 (Thomas, 2026-12-19 21 h 14) : les cadenas se dessinent à chaque image, nets à tous les zooms (dessinerCadenas)
    this.cadenas = [...this.grises].filter((id) => this.fiches[id] && this.voisins(id).some((j) => connu(j)));
  }

  /** Cases fermées qui portent un cadenas. */
  cadenas: number[] = [];
  /** Rectangles des widgets, en pixels du canevas : un cadenas dessous s'efface presque (C321). */
  zonesUI: { x0: number; y0: number; x1: number; y1: number }[] = [];

  private contours = new Map<number, [number, number][]>();
  /** C329 : contour d'une case (bord suivi pixel à pixel, adouci), en unités de carte, mis en cache. */
  /** C338 : couleur des « + » selon la production (Thomas : blé jaune, poisson bleu, bois marron, brique orange-rose, pierre grise, fer orange). */
  private COULEUR_BOOST: Record<string, string> = {
    nourriture: "255,214,90", elevage: "255,214,90", peche: "120,190,255", bois: "176,120,70",
    argile: "240,140,120", pierre: "190,190,195", fer: "245,140,50",
  };
  private dessinerBoosts(g: CanvasRenderingContext2D, t: number, px: number): void {
    for (const B of this.boosts) {
      if (this.hidden.has(B.tuile)) continue;
      const col = this.COULEUR_BOOST[B.ressource] ?? "255,214,120";
      // halo brillant au sol sous les soldats
      const R = this.largeurCase() * 0.2;
      const a = 0.35 + 0.15 * Math.sin(t * 2.4);
      g.save();
      g.translate(B.x, B.y + R * 0.15);
      g.scale(1, 0.38);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R);
      gr.addColorStop(0, `rgba(255,230,160,${a})`);
      gr.addColorStop(1, "rgba(255,230,160,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, R, 0, Math.PI * 2);
      g.fill();
      g.restore();
      // « + » qui montent un peu partout sur la case
      let pts = this.pointsBoost.get(B.tuile);
      if (!pts) {
        pts = [];
        const c = this.contourCase(B.tuile);
        if (c.length) {
          const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
          const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
          for (let k = 0; k < 200 && pts.length < 9; k++) {
            const x = x0 + Math.random() * (x1 - x0), y = y0 + Math.random() * (y1 - y0);
            if (this.regionAt(x, y) === B.tuile && !this.surEau(x, y)) pts.push([x, y]);
          }
        }
        this.pointsBoost.set(B.tuile, pts);
      }
      g.save();
      g.lineCap = "round";
      pts.forEach(([x, y], i) => {
        const u = ((t / 2.6) + i / pts!.length) % 1;
        const al = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8;
        const yy = y - u * 26 * px, s = (5.5 + 2 * (1 - u)) * px;
        g.strokeStyle = `rgba(20,14,10,${(0.45 * al).toFixed(3)})`;
        g.lineWidth = 5 * px;
        g.beginPath(); g.moveTo(x - s, yy); g.lineTo(x + s, yy); g.moveTo(x, yy - s); g.lineTo(x, yy + s); g.stroke();
        g.strokeStyle = `rgba(${col},${(0.95 * al).toFixed(3)})`;
        g.lineWidth = 2.8 * px;
        g.stroke();
      });
      g.restore();
    }
  }

  /** C398 (Thomas, 2026-12-20 18 h 53) : soin d'une escouade blessée, ciblé sur les soldats : lueur verte et « + » verts. */
  private dessinerSoins(g: CanvasRenderingContext2D, t: number, px: number): void {
    const R = this.largeurCase() * 0.2;
    for (const S of this.soins) {
      const a = 0.4 + 0.15 * Math.sin(t * 2.2 + S.id);
      g.save();
      g.translate(S.x, S.y + R * 0.1);
      g.scale(1, 0.4);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R);
      gr.addColorStop(0, `rgba(120,230,140,${a.toFixed(3)})`);
      gr.addColorStop(1, "rgba(120,230,140,0)");
      g.fillStyle = gr;
      g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
      g.restore();
      g.save();
      g.lineCap = "round";
      const n = 7;
      for (let i = 0; i < n; i++) {
        const u = ((t / 1.9) + i / n + S.id * 0.13) % 1;
        const al = u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.75;
        const ang = (i / n) * Math.PI * 2 + S.id;
        const x = S.x + Math.cos(ang) * R * 0.8, y = S.y - 10 * px + Math.sin(ang) * R * 0.35 - u * 30 * px;
        const s = (6 + 2 * (1 - u)) * px;
        g.strokeStyle = `rgba(10,30,14,${(0.45 * al).toFixed(3)})`;
        g.lineWidth = 5.5 * px;
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke();
        g.strokeStyle = `rgba(120,235,130,${(0.95 * al).toFixed(3)})`;
        g.lineWidth = 3 * px;
        g.stroke();
      }
      g.restore();
    }
  }

  /** C491 : pastille gris-bleu avec une chaîne brisée et le mot « Isolée ». */
  /**
   * D11 (Thomas, 2026-12-24 11 h 43, patrouille_v5) : la vraie loupe des éclaireurs, verre vide, entoure les deux
   * soldats ; le verre montre le terrain caché, et seulement lui ; la brume reste complète autour. Étiquette
   * « Explorer » sur la case ; à chaque remise : pointillés jaunes une fois, pièce de la loupe à l'étiquette, prix barré,
   * nouveau prix qui rebondit, pastille « −20 % » et 3 crans.
   */
  private dessinerPatrouilles(g: CanvasRenderingContext2D, px: number): void {
    if (!this.patrouilles.length) return;
    const now = performance.now() / 1000;
    const sais = (Object.entries(this.poids) as [Saison, number][]).sort((a, b) => b[1] - a[1])[0][0];
    const sol = this.sols.get(sais) ?? this.sols.get("ete");
    for (const P of this.patrouilles) {
      const t0 = this.remisesFx.get(P.cible);
      const dt = t0 === undefined ? 99 : now - t0;
      // pointillés de la case voisine : un clignotement jaune
      if (dt < 0.9) {
        const pts = this.contourCase(P.cible);
        if (pts.length > 3) {
          g.save();
          g.globalAlpha = Math.sin(Math.PI * Math.min(1, dt / 0.9));
          g.setLineDash([7 * px, 6 * px]);
          g.lineWidth = 2.6 * px;
          g.strokeStyle = "#f2c94c";
          g.beginPath();
          pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.closePath();
          g.stroke();
          g.restore();
        }
      }
      // loupe : verre centré sur les deux soldats
      const vr = 18 * Math.max(1, px * 0.9);
      const D = vr / 0.246;
      const vx = P.x, vy = P.y - 4;
      const lx = vx - (0.367 - 0.5) * D, ly = vy - (0.359 - 0.5) * D;
      g.save();
      g.beginPath();
      g.arc(vx, vy, vr, 0, Math.PI * 2);
      g.clip();
      if (sol) g.drawImage(sol, 0, 0, MW, MH);
      dessinerColonne(g, typeAllie(rangRecherche(P.rang)), PATROUILLE.soldats, (r) => [vx + 6 - r * 0.9, vy + 6, -1, 0], performance.now() / 1000, P.id, () => true, false);
      g.restore();
      picto(g, "loupe", lx, ly, D / 2.7, 1, "couleur");
      // pièce qui vole de la loupe à l'étiquette
      if (dt > 0.2 && dt < 1.1) {
        const u = (dt - 0.2) / 0.9, e = u * u * (3 - 2 * u);
        const ex = vx - vr - 30 * px, ey = vy - 12 * px;
        const cx = vx + (ex - vx) * e, cy = vy + (ey - vy) * e - Math.sin(Math.PI * u) * 22 * px;
        picto(g, "or", cx, cy, 7 * px, 1, "couleur");
      }
      this.etiquetteExplorer(g, P, vx - vr - 6 * px, vy, dt, px);
    }
  }

  private etiquetteExplorer(g: CanvasRenderingContext2D, P: { n: number; avant: number; prix: number }, droite: number, y: number, dt: number, px: number): void {
    // tant que la pièce vole, l'ancien prix reste affiché
    const n = dt < 1.1 ? Math.max(0, P.n - 1) : P.n;
    const prix = dt < 1.1 ? Math.round(P.avant * (1 - 0.2 * n)) : P.prix;
    const k = dt >= 1.1 && dt < 1.7 ? 1 + 0.35 * Math.sin(Math.PI * (dt - 1.1) / 0.6) : 1;
    const titre = tr("Explorer"), val = `${prix} ${tr("or")}`, barre = n > 0 ? String(P.avant) : "";
    g.save();
    g.textBaseline = "middle";
    g.font = `600 ${9 * px}px Georgia, serif`;
    const w1 = g.measureText(titre).width;
    g.font = `700 ${13 * px * k}px Georgia, serif`;
    const w2 = g.measureText(val).width;
    g.font = `600 ${9 * px}px Georgia, serif`;
    const w3 = barre ? g.measureText(barre).width + 5 * px : 0;
    const w = Math.max(w1, w2 + w3) + 18 * px, h = 32 * px;
    const x = droite - w / 2;
    g.fillStyle = "rgba(20,16,26,0.9)";
    g.strokeStyle = n > 0 ? "rgba(242,201,76,0.95)" : "rgba(214,190,140,0.75)";
    g.lineWidth = (n > 0 ? 1.6 : 1) * px;
    g.beginPath();
    g.roundRect(x - w / 2, y - h / 2, w, h, 5 * px);
    g.fill();
    g.stroke();
    g.textAlign = "center";
    g.fillStyle = "rgba(236,226,206,0.95)";
    g.fillText(titre, x, y - 8 * px);
    const x0 = x - (w2 + w3) / 2;
    g.textAlign = "left";
    if (barre) {
      g.fillStyle = "rgba(220,110,90,0.95)";
      g.fillText(barre, x0, y + 6 * px);
      g.strokeStyle = "rgba(220,110,90,0.95)";
      g.lineWidth = 1.2 * px;
      g.beginPath();
      g.moveTo(x0 - px, y + 6 * px);
      g.lineTo(x0 + w3 - 4 * px, y + 6 * px);
      g.stroke();
    }
    g.font = `700 ${13 * px * k}px Georgia, serif`;
    g.fillStyle = n > 0 ? "#f2c94c" : "rgba(246,238,220,0.98)";
    g.fillText(val, x0 + w3, y + 6 * px);
    // crans : un rempli par remise
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(x + (i - 1) * 7 * px, y + h / 2 + 6 * px, 2.4 * px, 0, Math.PI * 2);
      g.fillStyle = i < n ? "#f2c94c" : "rgba(40,34,44,0.9)";
      g.fill();
      g.lineWidth = 0.8 * px;
      g.strokeStyle = "rgba(214,190,140,0.8)";
      g.stroke();
    }
    // pastille « −20 % » pendant 3 s après la remise
    if (dt >= 1.1 && dt < 4.1) {
      g.globalAlpha = Math.min(1, (4.1 - dt) / 0.5, (dt - 1.1) / 0.2);
      g.font = `700 ${8.5 * px}px Georgia, serif`;
      const pt = "−20 %", pw = g.measureText(pt).width + 8 * px, ph = 13 * px;
      const px0 = x + w / 2 - pw / 2, py0 = y - h / 2 - 5 * px;
      g.fillStyle = "#3f9a4a";
      g.beginPath();
      g.roundRect(px0 - pw / 2, py0 - ph / 2, pw, ph, 4 * px);
      g.fill();
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.fillText(pt, px0, py0 + 0.5 * px);
    }
    g.restore();
  }

  private etiquetteIsolee(g: CanvasRenderingContext2D, x: number, y: number, px: number): void {
    // D129 (Thomas, 2026-12-25 20 h 03 : « C. ») : pastille nuit et or, icône « lien rompu » (assets/isolee_C.png)
    const txt = tr("Isolée");
    g.font = `700 ${15 * px}px Georgia, serif`;
    const w = g.measureText(txt).width + 50 * px, h = 26 * px, x0 = x - w / 2;
    g.save();
    g.shadowColor = "rgba(0,0,0,0.45)";
    g.shadowBlur = 6 * px;
    g.shadowOffsetY = 2 * px;
    g.fillStyle = "rgba(24,30,44,0.92)";
    g.beginPath();
    g.roundRect(x0, y - h / 2, w, h, h / 2);
    g.fill();
    g.restore();
    g.strokeStyle = "#f0c450";
    g.lineWidth = 2 * px;
    g.stroke();
    // lien rompu : deux maillons en diagonale, coupés au centre, et deux éclats de part et d'autre de la cassure
    const cx = x0 + 19 * px, cy = y;
    g.save();
    g.beginPath();
    g.rect(x0, y - h / 2, cx - 2.2 * px - x0, h);
    g.rect(cx + 2.2 * px, y - h / 2, 30 * px, h);
    g.clip();
    g.translate(cx, cy);
    g.rotate((40 * Math.PI) / 180);
    g.lineWidth = 2.1 * px;
    for (const dx of [-1, 1]) {
      g.beginPath();
      g.roundRect(dx * 4.6 * px - 5.2 * px, -2.8 * px, 10.4 * px, 5.6 * px, 2.8 * px);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = "#f0c450";
    g.lineWidth = 1.7 * px;
    g.lineCap = "round";
    for (const [a1, a2, b1, b2] of [[-3.2, -6.5, -1.6, -4.0], [3.2, 6.5, 1.6, 4.0]]) {
      g.beginPath();
      g.moveTo(cx + a1 * px, cy + a2 * px);
      g.lineTo(cx + b1 * px, cy + b2 * px);
      g.stroke();
    }
    g.lineCap = "butt";
    g.fillStyle = "#faf4e6";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(txt, cx + 14 * px, y + 0.5 * px);
  }

  contourCase(id: number): [number, number][] {
    const c = this.contours.get(id);
    if (c) return c;
    const v = id + 1, bb = this.bounds[id];
    const dedans = (x: number, y: number) => x >= 0 && y >= 0 && x < MW && y < MH && this.ids[y * MW + x] === v;
    let sx = -1, sy = -1;
    for (let y = bb.y0; y <= bb.y1 && sx < 0; y++) for (let x = bb.x0; x <= bb.x1; x++) if (dedans(x, y)) { sx = x; sy = y; break; }
    const pts: [number, number][] = [];
    if (sx >= 0) {
      // suivi du bord (voisinage de Moore)
      const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
      let x = sx, y = sy, dir = 7, n = 0;
      do {
        pts.push([x + 0.5, y + 0.5]);
        let k = 0;
        for (; k < 8; k++) { const d = (dir + 6 + k) % 8; if (dedans(x + D[d][0], y + D[d][1])) { x += D[d][0]; y += D[d][1]; dir = d; break; } }
        if (k === 8) break;
      } while ((x !== sx || y !== sy) && ++n < 20000);
    }
    // un point sur trois, puis moyenne glissante
    const r = pts.filter((_, i) => i % 3 === 0);
    const L = r.length, out: [number, number][] = [];
    for (let i = 0; i < L; i++) {
      let ax = 0, ay = 0;
      for (let k = -3; k <= 3; k++) { const q = r[(i + k + L) % L]; ax += q[0]; ay += q[1]; }
      out.push([ax / 7, ay / 7]);
    }
    this.contours.set(id, out);
    return out;
  }

  /** C328 : cases à nous où se tiennent des monstres. */
  invasions: number[] = [];

  /** Audit 23/12, constat 6 : ordre refusé = signe bref sur la case (liseré rouge qui bat deux fois, cercle barré), 1,4 s. */
  private refusAnim = new Map<number, number>();
  signalerRefus(id: number): void {
    if (id < 0 || id >= this.fiches.length) return;
    // une case cachée qu'on ne peut pas explorer ne montre jamais sa forme (Thomas, 23/12)
    if (this.hidden.has(id) && !this.explorable(id)) return;
    this.refusAnim.set(id, performance.now() / 1000);
  }
  private dessinerRefus(g: CanvasRenderingContext2D, px: number): void {
    if (!this.refusAnim.size) return;
    const now = performance.now() / 1000, D = 1.4;
    for (const [id, t0] of this.refusAnim) {
      const s = now - t0;
      if (s > D || s < 0) { this.refusAnim.delete(id); continue; }
      const a = Math.min(1, (D - s) / 0.35) * (0.55 + 0.45 * Math.abs(Math.cos(s * Math.PI * 2.2)));
      const pts = this.contourCase(id);
      g.save();
      if (pts.length >= 4) {
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.closePath();
        g.fillStyle = `rgba(200,40,30,${0.16 * a})`; g.fill();
        g.strokeStyle = `rgba(235,70,55,${0.95 * a})`; g.lineWidth = 2.6 * px; g.lineJoin = "round"; g.stroke();
      }
      const f = this.fiches[id];
      const sh = s < 0.35 ? Math.sin(s * 60) * 2.2 * (1 - s / 0.35) : 0;
      const r = 10 * Math.min(1, 0.6 + s * 3);
      g.translate(f.x + sh, f.y);
      g.globalAlpha = Math.min(1, (D - s) / 0.35);
      g.fillStyle = "rgba(20,14,22,0.82)"; g.beginPath(); g.arc(0, 0, r + 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#e8483a"; g.lineWidth = 2.4; g.lineCap = "round";
      g.beginPath(); g.arc(0, 0, r - 1.5, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(-(r - 3) * 0.7, -(r - 3) * 0.7); g.lineTo((r - 3) * 0.7, (r - 3) * 0.7); g.stroke();
      g.restore();
    }
  }

  private dessinerCadenas(g: CanvasRenderingContext2D): void {
    if (!this.cadenas.length) return;
    const m = g.getTransform();
    for (const id of this.cadenas) {
      const f = this.fiches[id];
      const q = m.transformPoint(new DOMPoint(f.x, f.y));
      const r = 9 * m.a;
      const sous = this.zonesUI.some((z) => q.x + r > z.x0 && q.x - r < z.x1 && q.y + r > z.y0 && q.y - r < z.y1);
      g.save();
      g.globalAlpha = sous ? 0.12 : 1;
      g.translate(f.x, f.y);
      g.fillStyle = "rgba(16,24,54,0.85)";
      g.strokeStyle = "rgba(225,210,175,0.7)";
      g.lineWidth = 1;
      g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = "rgba(242,236,220,0.9)";
      g.lineWidth = 1.3;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(-2.6, -1.2); g.lineTo(-2.6, -2.2); g.arc(0, -2.2, 2.6, Math.PI, 0); g.lineTo(2.6, -1.2); g.stroke();
      g.fillStyle = "rgba(242,236,220,0.9)";
      g.beginPath(); g.roundRect(-3.8, -1.2, 7.6, 5.6, 1); g.fill();
      g.fillStyle = "rgba(16,24,54,0.9)";
      g.beginPath(); g.arc(0, 1.2, 0.85, 0, Math.PI * 2); g.fill();
      g.fillRect(-0.35, 1.4, 0.7, 1.6);
      g.restore();
    }
  }

  /** C469 : 2,6 s : la teinte de cendre s'efface, des cendres s'envolent, un liseré doré fait le tour (0,5 s) puis se calme. */
  private dessinerReprises(g: CanvasRenderingContext2D, px: number): void {
    const now = performance.now() / 1000;
    for (const [id, t0] of this.reprisesAnim) {
      const s = now - t0;
      if (s > 2.6 || s < 0) { this.reprisesAnim.delete(id); continue; }
      const pts = this.contourCase(id);
      if (pts.length < 4) continue;
      const f = this.fiches[id];
      g.save();
      const trace = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); };
      // cendre rouge qui s'efface
      trace();
      g.fillStyle = `rgba(150,40,32,${(0.45 * Math.max(0, 1 - s / 1.4)).toFixed(3)})`;
      g.fill();
      // cendres qui s'envolent
      g.fillStyle = "rgba(255,150,70,0.9)";
      for (let i = 0; i < 18; i++) {
        const h = Math.sin(id * 97 + i * 13.1) * 0.5 + 0.5, h2 = Math.sin(id * 31 + i * 7.7) * 0.5 + 0.5;
        const q = (s * 0.7 + h) % 1;
        g.globalAlpha = Math.max(0, 1 - s / 2.2) * Math.sin(q * Math.PI);
        g.fillRect(f.x - 50 + h2 * 100 + Math.sin(q * 6 + i) * 6, f.y + 20 - q * 70 - h * 20, 2.2 * px, 2.2 * px);
      }
      g.globalAlpha = 1;
      // liseré doré qui fait le tour en 0,5 s, puis se calme
      let L = 0;
      for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const k = Math.min(1, s / 0.5);
      g.setLineDash([L * k, L]);
      g.lineWidth = (3.2 - 1.4 * Math.min(1, Math.max(0, s - 0.5) / 1.2)) * px;
      g.strokeStyle = `rgba(255,214,120,${(0.95 * (s < 1.6 ? 1 : Math.max(0, 1 - (s - 1.6)))).toFixed(3)})`;
      trace();
      g.stroke();
      g.setLineDash([]);
      // deux cercles dorés au sol, au pied de l'escouade
      for (let i = 0; i < 2; i++) {
        const q = Math.min(1, Math.max(0, (s - 0.3 - i * 0.25) / 1.3));
        if (q <= 0 || q >= 1) continue;
        g.strokeStyle = `rgba(255,214,120,${(0.9 * (1 - q)).toFixed(3)})`;
        g.lineWidth = 2 * px;
        g.beginPath();
        g.ellipse(f.x, f.y + 12, 16 + 30 * q, (16 + 30 * q) * 0.42, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }
  }

  private refreshFog(): void {
    if (!this.fog || !this.fx) return;
    this.fog.rebuild(this.hidden);
    this.versionBrume++;
    const front = this.hidden.size === this.fiches.length ? new Set<number>() : new Set(this.fiches.filter((f) => this.explorable(f.id)).map((f) => f.id + 1));
    const enCours = new Set([...this.statuts].filter(([, st]) => st === "conquete").map(([id]) => id + 1));
    this.fx.refresh(front, this.ids, enCours);
    this.dessinerFermees();
  }

  /** Distance au bord, à l'intérieur de la case (en pixels, jusqu'à R), sur le rectangle qui l'entoure. */
  private edgeDist(id: number, R: number): { x0: number; y0: number; w: number; h: number; dist: Float32Array } {
    const v = id + 1;
    const bb = this.bounds[id];
    const x0 = bb.x0, y0 = bb.y0;
    const w = bb.x1 - x0 + 1;
    const h = bb.y1 - y0 + 1;
    const dist = new Float32Array(w * h).fill(R + 1);
    const q: number[] = [];
    for (let y = y0; y <= bb.y1; y++) {
      for (let x = x0; x <= bb.x1; x++) {
        const i = y * MW + x;
        if (this.ids[i] !== v) continue;
        if (x === 0 || y === 0 || x === MW - 1 || y === MH - 1 || this.ids[i - 1] !== v || this.ids[i + 1] !== v || this.ids[i - MW] !== v || this.ids[i + MW] !== v) {
          dist[(y - y0) * w + (x - x0)] = 0;
          q.push((y - y0) * w + (x - x0));
        }
      }
    }
    for (let k = 0; k < q.length; k++) {
      const p = q[k];
      const d = dist[p];
      if (d >= R) continue;
      const px = p % w;
      const py = (p - px) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (dist[n] > d + 1 && this.ids[(ny + y0) * MW + nx + x0] === v) {
          dist[n] = d + 1;
          q.push(n);
        }
      }
    }
    return { x0, y0, w, h, dist };
  }

  /** Sélection : frontière épaisse et lumineuse, lueur dorée douce vers l'intérieur, pas de cercle (v0.0.9). */
  select(id: number | null): void {
    this.selected = id;
    const g = this.selLayer.getContext("2d")!;
    g.clearRect(0, 0, MW, MH);
    this.selVide = id === null || !this.bounds.length;
    if (id === null || this.selVide) return;
    const R = 14;
    const { x0, y0, w, h, dist } = this.edgeDist(id, R);
    const img = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const d = dist[i];
      if (d > R) continue;
      const a = d <= 3.2 ? 1 : Math.pow(1 - (d - 3.2) / (R - 3.2), 2.2) * 0.45;
      img.data[i * 4] = 255;
      img.data[i * 4 + 1] = d <= 3.2 ? 230 : 214;
      img.data[i * 4 + 2] = d <= 3.2 ? 160 : 120;
      img.data[i * 4 + 3] = Math.round(a * 255);
    }
    g.putImageData(img, x0, y0);
  }

  /** Change le statut d'une case découverte (null = simplement explorée). */
  setStatut(id: number, st: Statut | null): void {
    const avant = this.statuts.get(id) === "possede";
    if (st) this.statuts.set(id, st);
    else this.statuts.delete(id);
    // la zone explorable suit le territoire possédé
    // et les pointillés du brouillard s'effacent le long d'une case en cours d'annexion
    if (avant !== (st === "possede") || st === "conquete" || this.fogConquete.has(id)) this.refreshFog();
    if (st === "conquete") this.fogConquete.add(id);
    else this.fogConquete.delete(id);
  }

  /** Calque d'un statut : bord coloré et lueur intérieure ; pour les statuts « en cours », 4 temps de pointillés qui tournent. */
  private statutLayer(id: number, st: Statut | "isolee"): { c: HTMLCanvasElement[]; x0: number; y0: number } {
    const key = `${id}|${st}`;
    const got = this.statutLayers.get(key);
    if (got) return got;
    const R = 12;
    const { x0, y0, w, h, dist } = this.edgeDist(id, R);
    // C523 : une case isolée a les pointillés qui tournent d'une revendication, mais dans le vert de vos terres
    const [r, gg, b] = STATUT_COULEUR[st === "isolee" ? "possede" : st];
    const enCours = st === "conquete" || st === "corruption" || st === "isolee";
    const f = this.fiches[id];
    const cs: HTMLCanvasElement[] = [];
    for (let ph = 0; ph < (enCours ? 4 : 1); ph++) {
      const c = canvas(w, h);
      const g = c.getContext("2d")!;
      const img = g.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        const d = dist[i];
        if (d > R) {
          // voile rouge seulement dans la case (pas dans tout le rectangle autour)
          if (st === "corrompu" && this.ids[(Math.floor(i / w) + y0) * MW + (i % w) + x0] === id + 1) {
            img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 26;
          }
          continue;
        }
        let a = d <= 2.8 ? 0.95 : Math.pow(1 - d / R, 2) * 0.5;
        if (st === "corrompu") a = Math.max(a, 0.1);
        if (enCours && d <= 3.8) {
          const px = (i % w) + x0, py = Math.floor(i / w) + y0;
          const ang = Math.atan2(py - f.y, px - f.x);
          a *= 0.5 + 0.5 * Math.sin(ang * 18 - (ph * Math.PI) / 2) > 0.45 ? 1 : 0.15;
        }
        img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b;
        img.data[i * 4 + 3] = Math.round(a * 255);
      }
      g.putImageData(img, 0, 0);
      cs.push(c);
    }
    const out = { c: cs, x0, y0 };
    this.statutLayers.set(key, out);
    return out;
  }

  /** Rectangle (en coordonnées carte) des cases découvertes, pour le bouton de centrage. */
  zoneDecouverte(): { x0: number; y0: number; x1: number; y1: number } | null {
    let z: { x0: number; y0: number; x1: number; y1: number } | null = null;
    for (const f of this.fiches) {
      if (this.hidden.has(f.id) || !this.bounds[f.id]) continue;
      const b = this.bounds[f.id];
      z = z ? { x0: Math.min(z.x0, b.x0), y0: Math.min(z.y0, b.y0), x1: Math.max(z.x1, b.x1), y1: Math.max(z.y1, b.y1) } : { ...b };
    }
    return z;
  }

  private makeVeil(x: number): Veil {
    const w = 260 + this.rng.int(0, 220);
    const h = 90 + this.rng.int(0, 80);
    const c = canvas(w, h);
    const g = c.getContext("2d")!;
    for (let i = 0; i < 26; i++) {
      const bx = w * (0.15 + 0.7 * this.rng.next());
      const by = h * (0.3 + 0.4 * this.rng.next());
      // la tache tient toujours dans le dessin : pas de bord carré (Thomas : « les nuages qui défilent sont carrés »)
      const r = Math.min(20 + this.rng.next() * 45, bx - 1, w - bx - 1, by - 1, h - by - 1);
      if (r < 6) continue;
      const grad = g.createRadialGradient(bx, by, 0, bx, by, r);
      grad.addColorStop(0, "rgba(236,236,250,0.2)");
      grad.addColorStop(1, "rgba(236,236,250,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(bx, by, r, 0, Math.PI * 2);
      g.fill();
    }
    const s = canvas(w, h);
    const sg = s.getContext("2d")!;
    sg.filter = "brightness(0)";
    sg.drawImage(c, 0, 0);
    sg.filter = "none";
    return { x, y: this.rng.next() * (MH - h), vx: 6 + this.rng.next() * 6, sprite: c, shadow: s, alpha: 0.5 + this.rng.next() * 0.35 };
  }

  private spawnFlock(): void {
    const n = this.rng.chance(0.35) ? 1 : this.rng.int(3, 7);
    const fromLeft = this.rng.chance(0.5);
    const y0 = 80 + this.rng.next() * (MH - 160);
    const vx = (fromLeft ? 1 : -1) * (38 + this.rng.next() * 20);
    const vy = (this.rng.next() - 0.5) * 14;
    for (let i = 0; i < n; i++) {
      const back = Math.ceil(i / 2) * 14;
      const side = (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 10;
      this.birds.push({ x: (fromLeft ? -30 : MW + 30) - Math.sign(vx) * back, y: y0 + side, vx, vy, flap: this.rng.next() * 6.28, size: 3.2 + this.rng.next() * 1.2 });
    }
  }

  private update(dt: number): void {
    for (const v of this.veils) {
      v.x += v.vx * dt;
      if (v.x > MW + 40) Object.assign(v, this.makeVeil(-v.sprite.width - 40));
    }
    for (const l of this.lights) {
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      if (l.x - l.r > MW) l.x = -l.r;
      if (l.y < -l.r || l.y > MH + l.r) l.vy = -l.vy;
    }
    this.nextFlock -= dt;
    if (this.nextFlock <= 0) {
      this.spawnFlock();
      this.nextFlock = 5 + this.rng.next() * 7;
    }
    for (const b of this.birds) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.flap += dt * 9;
    }
    this.birds = this.birds.filter((b) => b.x > -60 && b.x < MW + 60);
  }

  private drawBird(g: CanvasRenderingContext2D, x: number, y: number, s: number, flap: number): void {
    const wing = Math.sin(flap) * s * 0.7;
    g.moveTo(x - s * 1.6, y - wing);
    g.quadraticCurveTo(x - s * 0.6, y - s * 0.6 - wing * 0.3, x, y);
    g.quadraticCurveTo(x + s * 0.6, y - s * 0.6 - wing * 0.3, x + s * 1.6, y - wing);
  }

  /** Sol : saisons sans neige fondues entre elles, puis l'hiver posé par plaques (la neige arrive et fond peu à peu). */
  private drawGround(g: CanvasRenderingContext2D): void {
    const p = this.poids;
    const others = SAISONS.filter((k) => k !== "hiver" && p[k] > 0.001).sort((a, b) => p[b] - p[a]);
    if (p.hiver < 0.999) {
      g.drawImage(this.sols.get(others[0] ?? "ete")!, 0, 0, MW, MH);
      if (others[1]) {
        g.globalAlpha = p[others[1]] / (p[others[0]] + p[others[1]]);
        g.drawImage(this.sols.get(others[1])!, 0, 0, MW, MH);
        g.globalAlpha = 1;
      }
    }
    if (p.hiver >= 0.999) {
      g.drawImage(this.sols.get("hiver")!, 0, 0, MW, MH);
    } else if (p.hiver > 0.001) {
      // masque de neige : les creux du bruit se couvrent d'abord, les plaques s'étendent, puis tout est blanc
      const mg = this.snowMask.getContext("2d")!;
      const img = mg.createImageData(320, 180);
      const th = p.hiver * 1.5 - 0.25;
      for (let i = 0; i < 320 * 180; i++) {
        const a = Math.min(1, Math.max(0, (th - this.snowNoise[i]) * 5));
        img.data[i * 4 + 3] = Math.round(a * 255);
      }
      mg.putImageData(img, 0, 0);
      const sg = this.snowTmp.getContext("2d")!;
      sg.globalCompositeOperation = "source-over";
      sg.clearRect(0, 0, MW, MH);
      sg.drawImage(this.sols.get("hiver")!, 0, 0, MW, MH);
      sg.globalCompositeOperation = "destination-in";
      sg.drawImage(this.snowMask, 0, 0, MW, MH);
      sg.globalCompositeOperation = "source-over";
      g.drawImage(this.snowTmp, 0, 0);
    }
  }

  /**
   * D391 (Thomas, 2026-12-31 : « Tour de guet, il y a de la collision avec les troupes, elles devraient être derrière. Et un
   * peu plus grande. ») : le corps de pierre de la tour se dessine avant les troupes, qui passent donc devant elle ;
   * ses lumières de nuit (ouvertures, halo, lanterne, faisceau) restent dessinées plus haut.
   */
  private dessinerCorpsTours(g: CanvasRenderingContext2D): void {
    if (!this.tours.length || !BRASERO.meta.poste_ancrage_px) return;
    const sais = (Object.entries(this.poids) as [Saison, number][]).sort((a, b) => b[1] - a[1])[0][0];
    const ip = imgPoste(sais), ifen = imgPoste("fenetres");
    if (!ip?.complete) return;
    const kt = (0.5 / BRASERO.meta.px_par_px_sol_2560) * 0.5 * TOUR_FX.taille;
    const [px0, py0] = BRASERO.meta.poste_ancrage_px;
    for (const id of this.tours) {
      if (this.hidden.has(id)) continue;
      const [x, y] = this.placeTour(id);
      const w = ip.naturalWidth * kt, h = ip.naturalHeight * kt;
      g.drawImage(ip, x - px0 * kt, y - py0 * kt, w, h);
      // ses ouvertures allumées la nuit restent sur la tour, donc derrière les troupes elles aussi
      if (this.nuit > 0.02 && ifen?.complete) {
        g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = this.nuit * TOUR_FX.fenetres;
        g.drawImage(ifen, x - px0 * kt, y - py0 * kt, w, h); g.restore();
      }
    }
  }
  draw(g: CanvasRenderingContext2D, cam: Camera, t: number, dt: number): void {
    this.budgetChemin = 1;
    this.now = t;
    dt = Math.min(dt, 0.1);
    this.update(dt);
    const p = this.poids;
    const n = this.nuit;
    // en pause, flocons, feuilles et pétales restent suspendus là où ils sont (Thomas, 2026-12-17)
    if (this.options.meteo && !this.pause) this.meteo.update(dt, p, cam.vx, cam.vy);
    g.save();
    g.beginPath();
    g.rect(cam.rx, cam.ry, cam.rw, cam.rh);
    g.clip();
    cam.apply(g);
    g.imageSmoothingEnabled = true;
    if (!this.ready || !this.fog || !this.fx || !this.tex) {
      g.fillStyle = this.ciel;
      g.fillRect(-MW, -MH, MW * 3, MH * 3);
      g.restore();
      return;
    }
    const px = 1 / cam.k;
    const [vx0, vy0] = cam.toMap(cam.rx, cam.ry);
    const [vx1, vy1] = cam.toMap(cam.rx + cam.rw, cam.ry + cam.rh);
    // profondeur : décalage de chaque calque selon la vitesse de la caméra ; tout revient en place à l'arrêt
    const depth = this.options.profondeur ? 1 : 0;
    const lag = (f: number, lim: number): [number, number] => [
      Math.max(-lim, Math.min(lim, -cam.vx * f * depth)),
      Math.max(-lim, Math.min(lim, -cam.vy * f * depth)),
    ];
    const [gx, gy] = lag(-0.01, 6);
    const [fx, fy] = lag(0.03, 14);
    const [vx2, vy2] = lag(0.05, 22);
    const [bx2, by2] = lag(0.07, 28);
    const veilBoost = 1 + 0.9 * p.hiver + 0.3 * p.automne; // plus de nuages en hiver

    // C464 : sol, éclaircies et ombre du brouillard en une passe WebGL, s'il est là
    if (this.options.webgl && this.gl === undefined) this.gl = CarteGL.creer(this.forcerWebGL);
    const gl = this.options.webgl && this.gl?.actif ? this.gl : null;
    const sol = this.solsPrets(); // sol pas encore arrivé : on attend, sans dessin (le brouillard couvre presque tout)
    // D28 : seuls les braseros visibles à l'écran sont dessinés (marge : halo et flammes)
    const feux = this.braseros.filter((id) => !this.hidden.has(id)).map((id) => { const [x, y] = this.placeBrasero(id); return { id, x, y }; })
      .filter((f) => f.x > vx0 - 90 && f.x < vx1 + 90 && f.y > vy0 - 60 && f.y < vy1 + 90);
    if (gl && sol) {
      gl.dessinerFond(g, t, {
        sols: { printemps: this.sols.get("printemps")!, ete: this.sols.get("ete")!, automne: this.sols.get("automne")!, hiver: this.sols.get("hiver")! },
        poids: p, neige: this.snowNoise, ombre: this.fog.shadow, versionBrume: this.versionBrume,
        dSol: [gx, gy], dOmbre: [12 + fx, 14 + fy], aOmbre: 0.3 * (1 - 0.6 * n),
        lumieres: this.lights, li: this.options.eclaircies && n < 0.95 ? 0.55 * (1 - 0.7 * p.hiver) * (1 - n) : 0,
      });
    }

    g.save();
    g.translate(gx, gy);
    if (!gl && sol) this.drawGround(g);
    // D29 : neige fondue au pied des braseros, sous les bâtiments et les troupes
    if (p.printemps + p.ete + p.automne > 0.001) this.solAvantNeige = SAISONS.filter((k) => k !== "hiver").sort((a, b) => p[b] - p[a])[0];
    if (sol && p.hiver > 0.001) for (const f of feux) poserFonte(g, this.sols.get(this.solAvantNeige)!, MW, f.x, f.y, p.hiver);
    this.dessinerPistes(g);
    this.dessinerRouteRecit(g);
    dessinerLieux(g, this.lieux, this, this.poids.hiver);
    dessinerBatiments(g, this.peintures.filter((n) => !n.endsWith("_ruine")), this.jachere, this.poids.hiver);
    dessinerChantiers(g, this.chantiersPeints);
    // C475 : cendres sous la brume (le filtre ne déborde pas sur les cases cachées)
    this.dessinerCendres(g, px);
    this.dessinerMaladie?.(g, px, "sol");
    // D58 : cases foyers (vrilles, mur magique, tas d'os), sous la brume et sous les troupes
    this.dessinerFoyersOs(g);
    // C571 : la ruine par-dessus le filtre de cendre, pour rester lisible (le picto et les jours restent au-dessus) :
    // une tache de cendre claire et floue dessous (gris pâle, sans rectangle), murs un peu plus lumineux (fil BÂTIMENTS)
    {
      const ruines = this.peintures.filter((n) => n.endsWith("_ruine"));
      for (const nom of ruines) {
        const c = cadreRuine(nom);
        if (!c) continue;
        const rx = Math.max(18, c.w * 1.3) / 2, ry = Math.max(18, c.h * 1.3) / 2, bord = Math.min(0.95, 6 / Math.max(1, Math.min(rx, ry)));
        g.save();
        g.translate(c.x + c.w / 2, c.y + c.h / 2);
        g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, "rgba(150,142,132,0.45)");
        gr.addColorStop(1 - bord, "rgba(150,142,132,0.45)");
        gr.addColorStop(1, "rgba(150,142,132,0)");
        g.fillStyle = gr;
        g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      if (ruines.length) {
        g.save();
        g.filter = "brightness(1.15)";
        dessinerBatiments(g, ruines);
        g.restore();
      }
    }

    // eau : reflets qui scintillent (presque pas sur la glace) ; argentés la nuit de pleine lune
    g.fillStyle = n > 0.3 ? "rgb(226,232,255)" : "rgb(200,220,255)";
    const sh = Math.max(0.5, 1.1 / cam.k);       // reflets fins même de près
    for (const s of this.sparkles) {
      const a = Math.pow(Math.max(0, Math.sin(t * s.speed + s.phase)), 6) * (1 - p.hiver * s.ice * 0.9) * (0.75 + 0.25 * n);
      if (a < 0.03) continue;
      g.globalAlpha = a;
      g.fillRect(s.x + Math.sin(t * 0.6 + s.phase) * 1.5 * (1 - p.hiver * s.ice), s.y, s.len * Math.min(1, sh * 1.5), sh);
    }
    g.globalAlpha = 1;

    // éclaircies : des taches de lumière qui glissent lentement (moins en hiver, pas la nuit)
    if (!gl && this.options.eclaircies && n < 0.95) {
      g.globalCompositeOperation = "soft-light";
      const li = 0.55 * (1 - 0.7 * p.hiver) * (1 - n);
      for (const l of this.lights) {
        const grad = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
        grad.addColorStop(0, `rgba(255,240,210,${li.toFixed(3)})`);
        grad.addColorStop(1, "rgba(255,240,210,0)");
        g.fillStyle = grad;
        g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      }
      g.globalCompositeOperation = "source-over";
    }
    g.restore();

    // ombres (précalculées) : brouillard, voiles, oiseaux
    g.globalAlpha = 0.3 * (1 - 0.6 * n);
    if (!gl) {
      g.save();
      g.beginPath();
      g.rect(0, 0, MW, MH);
      g.clip();
      g.drawImage(this.fog.shadow, 12 + fx, 14 + fy);
      g.restore();
    }
    if (this.options.voiles) for (const v of this.veils) g.drawImage(v.shadow, v.x + 40 + vx2, v.y + 50 + vy2);
    g.globalAlpha = 1;
    const birds = this.options.oiseaux && p.hiver < 0.7 && n < 0.5;
    if (birds) {
      g.lineWidth = 1.4;
      g.strokeStyle = "rgba(10,10,20,0.25)";
      g.beginPath();
      for (const b of this.birds) this.drawBird(g, b.x + 18 + bx2 * 0.5, b.y + 26 + by2 * 0.5, b.size, b.flap);
      g.stroke();
    }

    // voiles et oiseaux, SOUS le brouillard
    if (this.options.voiles) {
      for (const v of this.veils) {
        g.globalAlpha = Math.min(1, v.alpha * veilBoost);
        g.drawImage(v.sprite, v.x + vx2, v.y + vy2);
      }
      g.globalAlpha = 1;
    }
    if (birds) {
      g.strokeStyle = "rgba(24,20,34,0.9)";
      g.beginPath();
      for (const b of this.birds) this.drawBird(g, b.x + bx2, b.y + by2, b.size, b.flap);
      g.stroke();
    }

    // troupes SOUS le brouillard (Thomas, 2026-12-16 : « les troupes sont visibles au-dessus des nuages »)
    this.dessinerCorpsTours(g);
    this.dessinerTroupes?.(g, px, t, "sol");
    // escouades : le chemin de la marche en pointillés, un halo sous l'escouade choisie, puis les soldats (du nord au sud)
    for (const r of this.releves) dessinerReleve(g, r.x, r.y, r.n, r.age, r.graine);
    for (const e of this.troupes) {
      if (!e.vers) continue;
      g.setLineDash([6 * px, 6 * px]);
      g.lineDashOffset = -t * 18 * px;
      g.lineWidth = 2.2 * px;
      g.strokeStyle = "rgba(246,238,220,0.8)";
      g.beginPath();
      g.moveTo(e.x, e.y);
      for (const [x, y] of e.trace ?? []) g.lineTo(x, y);
      g.lineTo(e.vers[0], e.vers[1]);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(e.vers[0], e.vers[1], 4 * px, 0, Math.PI * 2);
      g.fillStyle = "rgba(246,238,220,0.9)";
      g.fill();
    }
    for (const e of [...this.troupes].sort((a, b) => a.y - b.y)) {
      if (e.choisie) {
        const r = 0.55 + 0.45 * Math.sin(t * 3);
        // sélection carrée, pas ronde (Thomas, 2026-12-17)
        g.beginPath();
        g.roundRect(e.x + 4 - 30, e.y - 16, 60, 40, 4);
        g.fillStyle = `rgba(226,186,90,${(0.22 + 0.18 * r).toFixed(3)})`;
        g.fill();
        g.lineWidth = 2 * px;
        g.strokeStyle = "rgba(240,210,130,0.95)";
        g.stroke();
      }
      if (e.colonne) {
        const c = e.colonne;
        // sur un lac : toute l'escouade dans UNE grande barque, l'étendard à la poupe ; la file à pied reprend sur la
        // rive (Thomas, 2026-12-17 22 h 16 : « le bateau s'est doublé ») ; l'hiver, le lac gelé se traverse à pied
        const pos = (r: number) => this.pointRecul(c.ch, c.L, r);
        const [bx, by, bdx, bdy] = pos(14);
        const enBarque = this.enBarque(bx, by);
        if (enBarque) barque(g, bx, by, bdx, bdy, t, e.decalage * 10, Math.min(8, Math.max(4, c.hommes)));
        const aPied = (x: number, y: number) => !this.enBarque(x, y);
        // l'étendard monte dans la barque : plus de porteur (ni d'ombre) sur l'eau ou juste devant
        const porteurAPied = !enBarque && aPied(...(pos(0).slice(0, 2) as [number, number]));
        // C576 : sur un pont, file serrée dans l'axe (un homme poussé de côté sur l'eau reprend sa place)
        dessinerColonne(g, e.mort ? "fideles" : typeAllie(rangRecherche(e.rang)), c.hommes, pos, t, Math.round(e.decalage * 10), (x, y) => !this.surEau(x, y) || this.gele, porteurAPied, aPied);
      } else if (this.enBarque(e.x, e.y)) barque(g, e.x, e.y, -1, 0.15, t, e.decalage * 10, Math.min(8, Math.max(4, e.hommes ?? 6)));
      else dessinerEscouade(g, e.rang, e.x, e.y, t, e.decalage, e.mort);
      // C374 (Thomas, 2026-12-20 15 h 50) : une escouade blessée garde sa barre de vie entre deux combats,
      // jusqu'à ce qu'elle soit soignée
      if (e.pv !== undefined && e.pv < 0.995) {
        const w = 44 * px, h = 5 * px, x0 = e.x + 4 - w / 2, y0 = e.y - 62 * px;
        g.fillStyle = "rgba(14,12,24,.8)";
        g.beginPath();
        g.roundRect(x0 - px, y0 - px, w + 2 * px, h + 2 * px, 3 * px);
        g.fill();
        g.fillStyle = e.pv > 0.5 ? "#8fd06a" : e.pv > 0.25 ? "#ffb347" : "#ff5a46";
        g.beginPath();
        g.roundRect(x0, y0, Math.max(1, w * e.pv), h, 2 * px);
        g.fill();
      }
    }
    // brouillard (vivant sur les cases voisines, recul à la découverte), puis les frontières des voisines
    for (const c of this.combatsVisibles) {
      const h = this.trous.get(c.cle);
      if (h) { h.x = c.x; h.y = c.y; } else this.trous.set(c.cle, { x: c.x, y: c.y, a: 0 });
    }
    // horloge propre : le dt de la carte vaut 0 en pause, le brouillard doit quand même s'ouvrir
    const maintenant = performance.now() / 1000;
    const dtt = Math.min(0.1, Math.max(0, maintenant - (this.dernierTrou || maintenant)));
    this.dernierTrou = maintenant;
    for (const [k, h] of this.trous) {
      const vif = this.combatsVisibles.some((c) => c.cle === k);
      h.a = Math.max(0, Math.min(1, h.a + (vif ? dtt / 1.2 : -dtt / 2)));
      if (!vif && h.a <= 0) this.trous.delete(k);
    }
    if (gl) {
      // C464 : brouillard vivant, copies, trous des combats, pointillés et nuages du bord en une passe WebGL
      const trous = [...this.trous.values()].slice(0, 4).map((h) => ({ x: h.x, y: h.y, r: 110 + 8 * Math.sin(t * 0.9 + h.x), a: h.a * h.a * (3 - 2 * h.a) }));
      // le vent et les éclaircies s'arrêtent avec le brouillard vivant (qualité « Économique »)
      const vivant = this.options.brouillardVivant;
      const cachees = this.fiches.filter((f) => this.hidden.has(f.id) && !this.fermees.has(f.id));
      gl.dessinerBrume(g, t, {
        // les nuages se répètent toutes les 10 cartes : au-delà, on repart de zéro pour garder la précision
        vent: vivant ? [((t * VENT.x) / MW) % 10, ((t * VENT.y) / MH) % 10] : [0, 0],
        eclaircies: vivant ? this.eclairciesBrume.maj(t, cachees, { x0: vx0, y0: vy0, x1: vx1, y1: vy1, zoom: cam.zoom }) : [],
        brume: this.fog.layer, bruit: this.fx.noise, front: this.fx.front, lignes: this.fx.lines, nuages: (this.nuagesVent ??= nuagesUnis(this.tex)), version: this.versionBrume,
        dBrume: [fx, fy], vivant, trous,
      });
      this.fx.dessinerReculs(g, dt, fx, fy);
    } else {
      const troue = this.trous.size > 0;
      let gb: CanvasRenderingContext2D = g, bx = fx, by = fy;
      if (troue) {
        if (!this.calqueTrous) {
          this.calqueTrous = document.createElement("canvas");
          this.calqueTrous.width = MW;
          this.calqueTrous.height = MH;
        }
        gb = this.calqueTrous.getContext("2d")!;
        gb.clearRect(0, 0, MW, MH);
        bx = by = 0;
      }
      this.fx.draw(gb, this.fog.layer, t, dt, bx, by, this.options.brouillardVivant);
      // mouvement très doux à l'intérieur du brouillard (Thomas, 2026-12-17) : deux copies qui dérivent lentement
      if (this.options.brouillardVivant) {
        gb.globalAlpha = 0.2;
        gb.drawImage(this.fog.layer, bx + 6 * Math.sin(t * 0.11), by + 4 * Math.cos(t * 0.083));
        gb.globalAlpha = 0.16;
        gb.drawImage(this.fog.layer, bx - 5 * Math.sin(t * 0.071 + 1.3), by + 5 * Math.sin(t * 0.097 + 0.4));
        gb.globalAlpha = 1;
      }
      if (troue && this.calqueTrous) {
        gb.globalCompositeOperation = "destination-out";
        for (const h of this.trous.values()) {
          const e = h.a * h.a * (3 - 2 * h.a);
          const R = 110 + 8 * Math.sin(t * 0.9 + h.x);
          const gr = gb.createRadialGradient(h.x, h.y, R * 0.25, h.x, h.y, R);
          gr.addColorStop(0, `rgba(0,0,0,${0.85 * e})`);
          gr.addColorStop(1, "rgba(0,0,0,0)");
          gb.fillStyle = gr;
          gb.fillRect(h.x - R, h.y - R, 2 * R, 2 * R);
        }
        gb.globalCompositeOperation = "source-over";
        g.drawImage(this.calqueTrous, fx, fy);
      }
      g.drawImage(this.fx.lines, fx, fy);
      // au-delà de la carte : la texture des nuages en miroir, calée comme le brouillard, par-dessus tout ce qui dépasse
      // (plus de bord rectangulaire visible, même quand les calques glissent ou qu'on regarde hors du cadre)
      for (const i of [-1, 0, 1]) {
        for (const j of [-1, 0, 1]) {
          if (i === 0 && j === 0) continue;
          const tx0 = i * MW + fx;
          const ty0 = j * MH + fy;
          if (tx0 + MW <= vx0 || tx0 >= vx1 || ty0 + MH <= vy0 || ty0 >= vy1) continue;
          g.save();
          g.translate(fx + (i > 0 ? 2 * MW : 0), fy + (j > 0 ? 2 * MH : 0));
          g.scale(i === 0 ? 1 : -1, j === 0 ? 1 : -1);
          g.drawImage(this.tex, 0, 0, MW, MH);
          g.restore();
        }
      }
    }

    // teinte de la saison, nuit de pleine lune, météo
    this.meteo.teinte(g, p);
    if (n > 0.01) {
      this.drawNight(g, n, this.sang);
      g.save();
      g.translate(gx, gy);
      dessinerLumieres(g, this.sansFeu ? this.peintures.filter((p) => p !== this.sansFeu) : this.peintures, n, t);
      dessinerLumieresLieux(g, this.lieux, this, n);
      g.restore();
    }
    if (this.options.meteo) {
      // C387 (Thomas, 2026-12-20 18 h 19) : la brume météo reste SOUS le brouillard de guerre : on la peint à part,
      // puis on en retire tout ce que couvre le brouillard (mêmes coordonnées que lui)
      const I = this.meteo.intensites;
      if (I.brume > 0.002 || I.pluie > 0.002 || I.forte > 0.002) {
        if (!this.calqueMeteo) {
          this.calqueMeteo = document.createElement("canvas");
          this.calqueMeteo.width = MW;
          this.calqueMeteo.height = MH;
        }
        const cm = this.calqueMeteo.getContext("2d")!;
        cm.setTransform(1, 0, 0, 1, 0, 0);
        cm.clearRect(0, 0, MW, MH);
        this.meteo.drawEpisodes(cm);
        cm.globalCompositeOperation = "destination-out";
        cm.drawImage(this.fog.layer, fx, fy);
        cm.globalCompositeOperation = "source-over";
        g.drawImage(this.calqueMeteo, 0, 0);
        this.meteo.particules(g);
      } else this.meteo.draw(g);
    }

    // sélection et pictos (taille constante à l'écran), calés sur le sol
    g.translate(gx, gy);
    this.refaireTerritoire();
    g.globalAlpha = 0.7 + 0.3 * Math.sin(t * 1.8);
    g.drawImage(this.territoire, 0, 0);
    // zones ennemies (cases corrompues) : la même frontière lisse que la vôtre, en rouge qui pulse
    const corr = [...this.statuts].filter(([id, s]) => s === "corrompu" && !this.hidden.has(id)).map(([id]) => id).sort((a, b) => a - b);
    const ce = corr.join(",");
    if (ce !== this.ennemiCle) {
      this.ennemiCle = ce;
      this.calqueUni(corr, STATUT_COULEUR.corrompu, this.ennemi);
    }
    if (corr.length) {
      g.globalAlpha = 0.7 + 0.3 * Math.sin(t * 2.6);
      g.drawImage(this.ennemi, 0, 0);
    }
    this.dessinerBaissesPrix(g, px);
    // cases à vous attaquées : frontière rouge qui clignote franchement
    const att = [...this.contestees].sort((a, b) => a - b);
    const ca = att.join(",");
    if (ca !== this.attaqueCle) {
      this.attaqueCle = ca;
      this.calqueUni(att, [255, 60, 40], this.attaque);
    }
    this.dessinerCendres(g, px, true);
    this.dessinerReprises(g, px);
    this.dessinerBoosts(g, t, px);
    this.dessinerSoins(g, t, px);
    // C329 (Thomas, 2026-12-19 21 h 40) : territoire contesté = frontière en tirets rouge orangé qui défilent, et qui
    // recule par moments vers l'intérieur de la case (plus de clignotement)
    const contestes = new Set([...att, ...this.invasions]);
    for (const id of contestes) {
      if (this.hidden.has(id)) continue;
      const pts = this.contourCase(id);
      if (pts.length < 4) continue;
      const f = this.fiches[id];
      const cyc = (t % 4) / 4;
      const recul = cyc > 0.7 ? Math.sin(((cyc - 0.7) / 0.3) * Math.PI) * 0.06 : 0;
      g.save();
      g.translate(f.x, f.y);
      g.scale(1 - recul, 1 - recul);
      g.translate(-f.x, -f.y);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const [x, y] of pts) g.lineTo(x, y);
      g.closePath();
      g.lineJoin = "round";
      // C341 (Thomas, 2026-12-20 9 h 50 : « le rouge surcharge l'écran ») : tirets plus fins et plus doux, sans sous-couche sombre
      g.setLineDash([7 * px, 7 * px]);
      g.lineDashOffset = -t * 10 * px;
      g.strokeStyle = "rgba(240,110,60,0.6)";
      g.lineWidth = 1.6 * px;
      g.stroke();
      g.setLineDash([]);
      g.restore();
    }
    // C491 / C523 : case isolée = pointillés verts qui tournent et clignotent, chaîne brisée et étiquette « Isolée »
    for (const id of this.isolees) {
      if (this.hidden.has(id)) continue;
      const pts = this.contourCase(id);
      if (pts.length < 4) continue;
      const f = this.fiches[id];
      // C523 (Thomas, 2026-12-21 22 h 01) : même vert que vos terres, qui clignote comme une revendication, en
      // pointillés verts tout autour de la case, y compris sur la frontière qui la sépare du reste de vos terres
      const L = this.statutLayer(id, "isolee");
      const ph = (t * 2.4) % 4, k = Math.floor(ph);
      // D255 (essai sur image) : contour fixe quand window.essaiIsoleeFixe est vrai
      const cl = (window as unknown as { essaiIsoleeFixe?: boolean }).essaiIsoleeFixe ? 1 : 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3));
      g.globalAlpha = cl * (1 - (ph - k));
      g.drawImage(L.c[k], L.x0, L.y0);
      g.globalAlpha = cl * (ph - k);
      g.drawImage(L.c[(k + 1) % 4], L.x0, L.y0);
      g.globalAlpha = 1;
      // D255 : un chantier sur la région porte déjà « En pause : région isolée » : pas de seconde étiquette dessous
      if (!this.isoleesEnChantier.has(id)) {
        g.save();
        this.etiquetteIsolee(g, f.x, f.y + 26 * px, px);
        g.restore();
      }
    }
    g.save();
    this.dessinerMaladie?.(g, px, "dessus");
    g.restore();
    g.globalAlpha = 1;
    for (const [id, st] of this.statuts) {
      if (this.hidden.has(id) || st === "possede" || st === "corrompu") continue;
      const L = this.statutLayer(id, st);
      const a = 1;
      if (L.c.length > 1) {
        // pointillés qui tournent : fondu entre deux temps voisins
        const ph = (t * (st === "corruption" ? 1.6 : 2.4)) % 4;
        const k = Math.floor(ph);
        g.globalAlpha = a * (1 - (ph - k));
        g.drawImage(L.c[k], L.x0, L.y0);
        g.globalAlpha = a * (ph - k);
        g.drawImage(L.c[(k + 1) % 4], L.x0, L.y0);
      } else {
        g.globalAlpha = a;
        g.drawImage(L.c[0], L.x0, L.y0);
      }
    }
    g.globalAlpha = 1;
    if (!this.fermeesVide) g.drawImage(this.fermeesLayer, 0, 0);
    if (!this.selVide) g.drawImage(this.selLayer, 0, 0);
    // pictos plus petits en vue d'ensemble, à leur taille pleine une fois zoomé
    const tz = Math.min(1, Math.max(0, (cam.zoom - 1) / 1.2));
    const sp = 8 + 6 * tz;
    // braseros des cases (s03 rév. 14) : dessin Brasero I du fil BÂTIMENTS, à son emplacement fixe (px sol 2560 → ×0,5),
    // la saison la plus forte ; feu et halo : brasero_fx.ts (D28, Thomas, 2026-12-23 : « Foyer »)
    const froids = this.braserosEteints.filter((id) => !this.hidden.has(id));
    // D170 : la tour de guet en pierre a sa propre place ; le brasero garde la sienne
    const toursSeules = this.tours.filter((id) => !this.hidden.has(id))
      .map((id) => { const [x, y] = this.placeTour(id); return { id, x, y }; });
    if (feux.length || froids.length || toursSeules.length) {
      const sais = (Object.entries(this.poids) as [Saison, number][]).sort((a, b) => b[1] - a[1])[0][0];
      const im = imgBrasero(sais === "hiver" ? "automne" : sais), ip = imgPoste(sais); // D29 : pas de neige au pied du feu
      // D78 (Thomas, 2026-12-24 16 h 41 : « en diviser la taille par 2 ») : vasque, tour et feu à moitié taille
      const k = (0.5 / BRASERO.meta.px_par_px_sol_2560) * 0.5; // px d'image → unités de carte
      const [ax, ay] = BRASERO.meta.ancrage_px, [lx, ly] = BRASERO.meta.lumiere.ancrage_px;
      const halo = gl ? gl.dessinerHalo(t) : haloFixe();
      for (const { id, x, y } of feux) poserHalo(g, halo, x, y, BRASERO_FX.halo, this.nuit, vacille(t, id));
      // sans bois : la même vasque, sans feu ni halo
      for (const id of froids) {
        const [x, y] = this.placeBrasero(id);
        if (im?.complete) g.drawImage(im, x - ax * k, y - ay * k, BRASERO.meta.taille_px[0] * k, BRASERO.meta.taille_px[1] * k);
      }
      for (const { id, x, y } of feux) {
        const gx = x + (lx - ax) * k, gy = y + (ly - ay) * k;
        const w = BRASERO.meta.taille_px[0] * k, h = BRASERO.meta.taille_px[1] * k;
        if (im?.complete) g.drawImage(im, x - ax * k, y - ay * k, w, h);
        else picto(g, "braseros", x, y, sp * 0.8 * px, 1, "couleur");
        dessinerFeuBrasero(g, gx, gy + 1, t, id, this.nuit);
      }
      // D170 : tours de guet en pierre (pignon d'ardoise), ouvertures et halos jaune-blanc allumés la nuit, lanterne et faisceau
      // D217 (Thomas, 2026-12-27 : « trop petite, et trop brillante la nuit, et le faisceau est trop court »)
      const kt = k * TOUR_FX.taille;
      for (const { id, x, y } of toursSeules) {
        if (!ip?.complete || !BRASERO.meta.poste_ancrage_px) continue;
        const [px0, py0] = BRASERO.meta.poste_ancrage_px;
        // D391 : le corps de la tour est déjà dessiné sous les troupes (dessinerCorpsTours) ; ici, ses lumières.
        // La nuit, le voile l'éteignait : on la redessine en partie par-dessus, comme avant D391
        if (this.nuit > 0.02) {
          g.globalAlpha = Math.min(1, this.nuit) * 0.7;
          g.drawImage(ip, x - px0 * kt, y - py0 * kt, ip.naturalWidth * kt, ip.naturalHeight * kt);
          g.globalAlpha = 1;
        }
        if (this.nuit > 0.02) {
          g.save();
          g.globalCompositeOperation = "lighter";
          for (const hn of BRASERO.meta.halo_nuit_poste ?? []) {
            const hx = x + (hn.ancrage_px[0] - px0) * kt, hy = y + (hn.ancrage_px[1] - py0) * kt, r = hn.rayon_px_sol * 0.5 * TOUR_FX.taille;
            const [cr, cg, cb] = hn.couleur, a = hn.force * this.nuit * TOUR_FX.halo;
            const hg = g.createRadialGradient(hx, hy, 0, hx, hy, r);
            hg.addColorStop(0, `rgba(${cr},${cg},${cb},${a.toFixed(3)})`);
            hg.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
            g.fillStyle = hg;
            g.beginPath(); g.arc(hx, hy, r, 0, Math.PI * 2); g.fill();
          }
          g.restore();
        }
        const tour = true;
        if (tour && BRASERO.meta.lanterne_poste) {
          // lanterne du poste, et la nuit un faisceau pâle qui tourne lentement (un tour en 20 s)
          const [px0, py0] = BRASERO.meta.poste_ancrage_px!, la = BRASERO.meta.lanterne_poste;
          const lxp = x + (la.ancrage_px[0] - px0) * kt, lyp = y + (la.ancrage_px[1] - py0) * kt;
          const rl = la.rayon_px_sol * 0.5 * (1.4 + this.nuit);
          const lg = g.createRadialGradient(lxp, lyp, 0, lxp, lyp, rl);
          lg.addColorStop(0, `rgba(255,220,150,${(0.55 + 0.35 * this.nuit) * TOUR_FX.lanterne})`);
          lg.addColorStop(1, "rgba(255,220,150,0)");
          g.fillStyle = lg;
          g.beginPath(); g.arc(lxp, lyp, rl, 0, Math.PI * 2); g.fill();
          if (this.nuit > 0.05) {
            const ang = (t / 20) * Math.PI * 2 + id, L = TOUR_FX.faisceau, da = (9 * Math.PI) / 180;
            const fg = g.createRadialGradient(lxp, lyp, 0, lxp, lyp, L);
            fg.addColorStop(0, `rgba(255,235,190,${TOUR_FX.faisceau_force * this.nuit})`);
            fg.addColorStop(0.55, `rgba(255,235,190,${0.6 * TOUR_FX.faisceau_force * this.nuit})`);
            fg.addColorStop(1, "rgba(255,235,190,0)");
            g.fillStyle = fg;
            g.beginPath(); g.moveTo(lxp, lyp); g.arc(lxp, lyp, L, ang - da, ang + da); g.closePath(); g.fill();
          }
        }
      }
    }
    if (this.options.pictos) {
      for (const f of this.fiches) {
        if (f.id === this.selected) continue;
        if (this.hidden.has(f.id)) {
          // boussole sur les cases cachées qu'on peut explorer
          if (this.explorable(f.id) && this.hidden.size < this.fiches.length) picto(g, "boussole", f.x, f.y, (sp - 1) * px);
          continue;
        }
        // à la découverte, le picto n'apparaît qu'à la fin du recul du brouillard
        const fin = this.revealAt.get(f.id);
        const ap = fin === undefined ? 1 : Math.min(1, Math.max(0, (t - fin) / 0.6));
        const bat = this.batiments.get(f.id);
        // pas de picto par-dessus un bâtiment peint (Thomas, 2026-12-16)
        if (this.tuilesPeintes.has(f.id)) continue;
        // D58 : le tas d'os remplace le picto d'une case foyer active
        if (this.foyerActif(f.id)) continue;
        // case vide : caisse à croix peinte (Thomas, 2026-12-17, option 3c) ; une ressource qu'on ne sait pas encore
        // exploiter montre son picto avec un « ! » (Thomas, 2026-12-17, remplace « picto caché »)
        // D28 : le picto s'écarte du brasero au lieu de cacher son foyer
        let qx = f.x;
        const qy = f.y;
        if (this.braseros.includes(f.id)) {
          const [x, y] = this.placeBrasero(f.id);
          if (Math.hypot(x - qx, y - qy) < 26) qx = x + (qx >= x ? 26 : -26);
        }
        const k = bat?.picto ?? (f.ressource ?? (f.biome === "landes" ? "crane" : "friche"));
        if (k && ap > 0) {
          picto(g, k, qx, qy, sp * px * (bat?.picto === "citadelle" ? 1.4 : 1) * (0.6 + 0.4 * ap), 0.62 * ap);
          if (!bat && f.ressource && !this.ressourceConnue(f.ressource)) {
            const bx = qx + sp * px * 0.85, by = qy - sp * px * 0.85, rr = 5.5 * px;
            g.save();
            g.globalAlpha = ap;
            g.beginPath();
            g.arc(bx, by, rr, 0, Math.PI * 2);
            g.fillStyle = "#f6f1e6"; // en blanc (Thomas, 2026-12-17 16 h 57)
            g.fill();
            g.lineWidth = 1.2 * px;
            g.strokeStyle = "rgba(14,12,24,0.9)";
            g.stroke();
            g.fillStyle = "#1a1424";
            g.font = `bold ${Math.round(8.5 * px * 10) / 10}px Georgia, serif`;
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText("!", bx, by + 0.4 * px);
            g.restore();
          }
          if (bat && bat.niveau > 0 && bat.picto !== "citadelle") this.points(g, qx, qy + sp * px * 1.3, bat.niveau, px);
        }
      }
    }
    // expéditions (Thomas, 2026-12-16 : prospecter envoie des gens chercher une ressource, sans montrer où elle est) :
    // une loupe flâne de case en case autour du territoire tant que l'expédition dure, puis le gain monte de la citadelle
    for (const P of this.expeditions) {
      if (!P.cibles.length) continue;
      // la loupe apparaît sur une case qui porte la ressource cherchée, s'y attarde, s'efface, puis réapparaît sur la
      // suivante (Thomas, 2026-12-17 18 h 43 : « fait apparaître et disparaître la loupe en privilégiant les régions
      // en lien avec la ressource », la ressource au centre du verre, pas au manche)
      const HOP = 2.4;
      // C326 : avec une bonne case, la loupe visite les leurres (sauts plus rapides) jusqu'aux trois quarts du trajet,
      // puis se pose sur la bonne case et y reste
      const pose = !!P.fin && ((P.prog ?? 0) >= 0.75 || P.cibles.length === 1);
      const tour = P.fin ? P.cibles.slice(0, -1) : P.cibles;
      const L = Math.max(1, tour.length);
      const H = P.fin ? 1.3 : HOP;
      // modulo toujours positif : t0 vient du jour de jeu, il peut dépasser l'horloge d'écran (plantage du 2026-12-17)
      const u = pose ? 0 : ((((t - P.t0) / H) % L) + L) % L;
      const k = Math.floor(u);
      const f0 = this.fiches[pose ? P.cibles[P.cibles.length - 1] : tour[k]];
      if (!f0 || this.hidden.has(f0.id)) continue;
      const e = u - k;
      const al = pose ? 1 : Math.min(1, e / 0.18, (1 - e) / 0.18);
      // loupe O7 (Thomas, 2026-12-18 22 h 12) : environ 15 % de la largeur d'une case, la carte grossie ×1,7 sous le
      // verre, la ressource au centre du verre. Verre : centre (0,367 ; 0,359) de l'image, rayon 0,246.
      // C209 (Thomas, 2026-12-19 10 h 54) : taille doublée ; C545 (fil MENUS, 2026-12-22) : ×1,5 sur téléphone
      const D = this.largeurCase() * 0.3 * (modeTelephone() ? 1.5 : 1);
      const lx = f0.x + Math.sin(t * 1.3 + k) * 6 * px;
      const ly = f0.y - 10 * px + Math.cos(t * 1.1 + k) * 4 * px;
      const vx = lx + (0.367 - 0.5) * D, vy = ly + (0.359 - 0.5) * D, vr = 0.246 * D;
      g.save();
      g.globalAlpha = al;
      const m = g.getTransform();
      const c0 = m.transformPoint(new DOMPoint(vx, vy));
      const rD = vr * m.a;
      if (rD > 3) {
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.beginPath();
        g.arc(c0.x, c0.y, rD, 0, Math.PI * 2);
        g.clip();
        const z = rD / 1.7;
        g.drawImage(g.canvas, c0.x - z, c0.y - z, 2 * z, 2 * z, c0.x - rD, c0.y - rD, 2 * rD, 2 * rD);
        g.restore();
      }
      picto(g, "loupe", lx, ly, D / 2.7, 1, "couleur");
      picto(g, P.ressource, vx, vy, vr * 0.55, 1, "couleur");
      g.restore();
    }
    this.dessinerCadenas(g);
    this.dessinerRefus(g, px);
    this.dessinerLonguesVues(g, t, px);
    this.dessinerPatrouilles(g, px);
    // numéros des cases (atelier ; Thomas, 2026-12-17 : « intègre les numéros dans l'atelier ») : les mêmes que sur
    // captures/carte_numerotee.png, id + 1
    if (this.options.numeros) {
      g.save();
      g.font = `bold ${Math.round(12 * px)}px sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const f of this.fiches) {
        const txt = String(f.id + 1);
        const w = g.measureText(txt).width + 10 * px, h = 18 * px;
        g.beginPath();
        g.roundRect(f.x - w / 2, f.y - h / 2, w, h, 8 * px);
        g.fillStyle = this.hidden.has(f.id) ? "rgba(200,200,210,.92)" : "rgba(255,250,235,.95)";
        g.fill();
        g.lineWidth = 1.6 * px;
        g.strokeStyle = "#111";
        g.stroke();
        g.fillStyle = "#111";
        g.fillText(txt, f.x, f.y + 0.5 * px);
      }
      g.restore();
    }
    if (this.escorte) dessinerEscorte(g, this.escorte, t, px);
    // C219 : caisses de prospection ; K4 (Thomas, 2026-12-19 12 h 01, fil PICTOS) : pile de 3 caisses, flaque de lumière
    // dorée au sol et liseré clair autour de la silhouette, pour bien les voir sur la carte
    for (const C of this.caisses) {
      if (!Number.isFinite(C.x)) continue;
      // C335 : une caisse clignote pendant son dernier mois avant de disparaître
      const cl = C.clignote ? 0.35 + 0.65 * Math.abs(Math.sin(t * 4)) : 1;
      g.save();
      g.globalAlpha *= cl;
      const W = Math.max(30 * px, this.largeurCase() * 0.29);
      const T = W / 2.7;
      const b = Math.sin(t * 3 + C.x) * 1.5 * px;
      const sol = C.y + W * 0.36;
      g.save();
      g.translate(C.x, sol);
      g.scale(1, 22 / 68);
      const R = W * 0.77 + 7 * px;
      const fl = g.createRadialGradient(0, 0, 0, 0, 0, R);
      const a = 0.8 * (0.85 + 0.15 * Math.sin(t * 3.2));
      fl.addColorStop(0, `rgba(255,214,120,${a})`);
      fl.addColorStop(0.6, `rgba(255,214,120,${a * 0.55})`);
      fl.addColorStop(1, "rgba(255,214,120,0)");
      g.fillStyle = fl;
      g.beginPath();
      g.arc(0, 0, R, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.save();
      g.filter = `drop-shadow(0 0 ${1.2 * px}px rgba(255,236,190,.95)) drop-shadow(0 0 ${0.8 * px}px rgba(255,236,190,.9))`;
      picto(g, "caisses3", C.x, C.y + b, T, 1, "couleur");
      g.restore();
      picto(g, C.stock, C.x + W * 0.42, C.y + b - W * 0.4, T * 0.42, 1, "couleur");
      g.restore();
    }
    if (this.fins.length) this.fins = dessinerFins(g, this.fins, t, imagePeinte);
    this.gains = this.gains.filter((G) => t - G.t0 < (G.mort ? 5 : 2.6));
    // D262 : la pile de consommation (dessinerConso) remplace la pastille d'hiver de D138, même information en chiffres
    for (const G of this.gains) {
      const f = G.x !== undefined && G.y !== undefined ? { x: G.x, y: G.y + 28 * px } : this.fiches[this.citadelle];
      const age = t - G.t0;
      if (age < 0) continue; // gain qui attend la fin du reflet
      const a = Math.min(1, age * 4, ((G.mort ? 5 : 2.6) - age) * 2);
      const y = f.y - 40 * px - age * (G.mort ? 10 : 22) * px;
      const gros = G.mort ? 1.8 : G.quantite < 0 ? 1.35 : 1;
      picto(g, G.picto, f.x - 12 * px * gros, y, 13 * px * gros, a, "couleur");
      g.save();
      g.globalAlpha = a;
      g.font = `bold ${16 * px * gros}px Georgia, serif`;
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.lineWidth = 3 * px;
      g.strokeStyle = "rgba(16,10,20,.9)";
      // C378 : un recul (Peur qui baisse) s'écrit « −N » en vert
      const txt = G.quantite < 0 ? `\u2212${-G.quantite}` : `+${G.quantite}${G.suffixe ?? ""}`;
      g.fillStyle = G.mort ? "#ff6a4e" : G.quantite < 0 ? "#9fe39a" : G.picto === "crane" ? "#ff8a7a" : "#ffe6a0"; // D87 : Peur qui monte en rouge
      g.strokeText(txt, f.x + 4 * px * gros, y);
      g.fillText(txt, f.x + 4 * px * gros, y);
      g.restore();
    }
    // dans la brume, seulement des ombres d'ennemis qui rôdent (dessinées par-dessus le brouillard)
    this.dessinerTroupes?.(g, px, t, "brume");
    this.dessinerLongueVue(g, px, t);
    this.dessinerBaissesPrix(g, px, true);
    this.dessinerConso(g, px);
    if (this.selected !== null) {
      const f = this.fiches[this.selected];
      const r = 22 * px;
      // sans cercle : le picto agrandi, en blanc plein ; une case sans ressource montre un sac barré
      const bat = this.batiments.get(f.id);
      const res = f.ressource ?? null;
      picto(g, this.hidden.has(f.id) ? "boussole" : (bat?.picto ?? res ?? (f.ressource ? "aucune" : "friche")), f.x, f.y, r * 0.8, ALPHA_CHOISI);
      // D466 : sous la roue ouverte, le nom s'écrit au centre de la roue, pas à côté
      const label = this.hidden.has(f.id) || this.sansNom?.(f.id) || (this.sousRoue && this.statuts.get(f.id) === "possede") ? "" : bat?.picto === "citadelle" ? (this.sousRoue ? "" : tr("Citadelle")) : res ? `${tr(BIOME_NOM[f.biome])} · ${tr(RESSOURCE_NOM[res])}` : tr(BIOME_NOM[f.biome]);
      g.font = `${13 * px}px Georgia, serif`;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      if (!label) return g.restore();
      const w = g.measureText(label).width + 16 * px;
      g.fillStyle = "rgba(20,16,32,0.72)";
      g.beginPath();
      g.roundRect(f.x - w / 2, f.y + r + 6 * px, w, 20 * px, 6 * px);
      g.fill();
      g.fillStyle = "rgba(246,238,220,1)";
      g.fillText(label, f.x, f.y + r + 20 * px);
    }
    g.restore();
  }

  /** Niveau d'un bâtiment : de petits points sous le picto. */
  private points(g: CanvasRenderingContext2D, x: number, y: number, n: number, px: number): void {
    for (let i = 0; i < n; i++) {
      g.beginPath();
      g.arc(x + (i - (n - 1) / 2) * 5 * px, y, 1.8 * px, 0, Math.PI * 2);
      g.fillStyle = "rgba(255,226,150,0.95)";
      g.fill();
    }
  }

  /**
   * Nuit de pleine lune : la carte passe au bleu nuit (rouge sombre pour la lune de sang), avec une lumière d'argent
   * venue du haut à gauche, où se tient la grande lune. La lueur rougeoyante et les feux follets sont dans nuit.ts.
   */
  private drawNight(g: CanvasRenderingContext2D, n: number, sang: boolean): void {
    g.fillStyle = sang ? `rgba(30,4,10,${(0.58 * n).toFixed(3)})` : `rgba(8,10,34,${(0.55 * n).toFixed(3)})`;
    g.fillRect(-MW, -MH, MW * 3, MH * 3);
    g.globalCompositeOperation = "soft-light";
    const lg = g.createRadialGradient(0, 0, 0, 0, 0, 1000);
    lg.addColorStop(0, sang ? `rgba(255,120,100,${(0.6 * n).toFixed(3)})` : `rgba(210,220,255,${(0.7 * n).toFixed(3)})`);
    lg.addColorStop(1, "rgba(210,220,255,0)");
    g.fillStyle = lg;
    g.fillRect(-MW, -MH, MW * 3, MH * 3);
    g.globalCompositeOperation = "source-over";
  }
}
