/**
 * D426, D427 : recul, fuite, raids et camps des brigands. Rien ici ne dessine ; main.ts lit les nouvelles et les montre.
 * La marche et le combat restent dans combat.ts, qui appelle `decrocher` à chaque pas.
 */
import { BRIGANDS, CAMPS, reglageBrigands, type CampEcrit } from "../data/brigands";
import { arracher } from "./racine";
import { MEMBRES_CRANES, STATS_FAMILLE, type Bande, type Bataille, type UniteAlliee } from "./combat";

export interface CarteBrigands { voisins(id: number): number[]; possede(id: number): boolean; distance(a: number, b: number): number; citadelle: number; eau?: (id: number) => boolean }

/** Ce qui vient d'arriver à une bande de brigands : à lire puis vider par le jeu. */
export interface NouvelleBrigands { quoi: "fuite" | "battue" | "rentree"; bande: number; tuile: number; cranes: number; camp?: string; butin: number; racine?: 0 | 1 }

export interface Camp {
  id: string;
  region: number;
  force: number;
  forceMax: number;
  /** Jours entre deux raids, et jour du prochain. */
  raids: number;
  prochain: number;
  /** D425 : crânes de moins pour une bande de raid. */
  raidMoins?: number;
  /** D432 : un raid chassé fait perdre un crâne au camp, jamais en dessous de cette force. */
  forceMin?: number;
  /** D441 : crânes de la bande qui s'échappe quand le camp tombe. */
  derniere?: number;
  /** D441 : bandes qui sortiront au premier assaut. */
  assaut?: { bandes: number; cranes: number };
  /** Bande qui garde le camp. */
  garde: number;
  etat: "debout" | "detruit" | "rendu";
}
/** État gardé dans la partie (et dans la sauvegarde). */
export interface EtatBrigands {
  camps: Camp[];
  /** Régions perdues prises par des brigands : aucun squelette n'en sort (D427). */
  prises: number[];
  /** D441 : camps du chapitre déjà posés. */
  poses?: string[];
  raidsChasses: number;
  raidsRentres: number;
}
export const etatVide = (): EtatBrigands => ({ camps: [], prises: [], raidsChasses: 0, raidsRentres: 0 });

/** Une bande recule ou fuit-elle ? Jamais les gardes d'un camp, ni les bandes à torches d'un incendie écrit. */
export const recule = (b: Bande): boolean => b.famille === "brigands" && !b.gardien && !b.incendie && b.retranchee === undefined;

/**
 * Sous la moitié de sa vie, une bande rompt le combat : elle court dans une région voisine, se repose, puis revient. Après
 * ses reculs, elle fuit pour de bon et lâche une caisse. Sans région libre autour, elle est encerclée et se bat jusqu'au bout.
 */
export function decrocher(B: Bataille, jour: number, allies: UniteAlliee[], carte: CarteBrigands): void {
  for (const c of B.combats) {
    if (c.tuile === carte.citadelle) continue;
    const E = B.bandes.filter((b) => b.tuile === c.tuile && b.vers === undefined && b.pv > 0);
    if (!E.length || !E.every(recule)) continue;
    for (const b of E) {
      const fuite = (b.replis ?? 0) >= (b.replisMax ?? reglageBrigands(b.cranes).replis);
      if (b.pv > b.pvMax * (fuite ? BRIGANDS.seuilFuite : BRIGANDS.seuil)) continue;
      const ou = carte.voisins(b.tuile)
        .filter((x) => x !== carte.citadelle && !carte.eau?.(x) && !carte.possede(x) && !B.bandes.some((o) => o !== b && o.pv > 0 && (o.vers ?? o.tuile) === x) && !allies.some((e) => (e.pv ?? 1) > 0 && (e.tuile === x || e.vers === x)))
        .sort((u, v) => carte.distance(v, carte.citadelle) - carte.distance(u, carte.citadelle) || u - v)[0];
      if (ou === undefined) continue;
      b.replis = (b.replis ?? 0) + 1;
      if (fuite) {
        b.fuite = true;
        B.nouvelles.push({ quoi: "fuite", bande: b.id, tuile: b.tuile, cranes: b.cranes, camp: b.camp, butin: b.butin ?? 0, racine: b.racine });
      } else {
        b.retour ??= b.tuile; // déjà en retraite ou sur le chemin du camp : son but ne change pas
        b.retourA = jour + STATS_FAMILLE.brigands.marche * BRIGANDS.course + BRIGANDS.repos;
        b.pv = Math.min(b.pvMax, b.pv + b.pvMax * BRIGANDS.soin);
      }
      b.course = true;
      b.corrompt = false;
      b.pilleDepuis = undefined;
      b.ordre = undefined;
      b.vers = ou;
      b.depart = jour;
      b.arrivee = jour + STATS_FAMILLE.brigands.marche * BRIGANDS.course;
    }
  }
}

/** Un raid pille quelques jours la première de nos régions qu'il atteint, puis rentre à son camp avec le butin. */
export function doitRentrer(b: Bande, jour: number, carte: CarteBrigands): boolean {
  if (b.camp === undefined || b.rentre || b.gardien) return false;
  if (b.racine !== undefined) return b.tuile === b.cible && arracher(b, jour);
  if (carte.possede(b.tuile)) {
    b.pilleDepuis ??= jour;
    return jour - b.pilleDepuis >= CAMPS.pillage;
  }
  // sa cible n'est plus à nous : rien à voler, il rentre
  return b.but === "cible" && b.tuile === b.cible;
}

/** Règle la force d'une bande (à la hausse ou à la baisse), en gardant sa part de vie. */
function reglerForce(b: Bande, force: number, annee: number): void {
  const part = b.pv / Math.max(1, b.pvMax);
  b.cranes = force;
  b.pvMax = Math.round(MEMBRES_CRANES[force] * reglageBrigands(force).pv * annee);
  b.pv = Math.max(1, Math.round(b.pvMax * part));
}

const garder = (b: Bande, region: number): void => {
  Object.assign(b, { gardien: true, butFixe: true, but: "cible", cible: region, corrompt: false, dort: false, hasard: false, retour: undefined, retourA: undefined, rentre: undefined, camp: undefined });
};

/** Pose un camp sur une région, gardé par `bande` ou par une bande neuve. */
export function poserCamp(etat: EtatBrigands, B: Bataille, jour: number, c: CampEcrit, bande?: Bande): Camp {
  const g = bande ?? B.ajouterBande("brigands", c.force, c.region, jour);
  garder(g, c.region);
  etat.camps = etat.camps.filter((x) => x.id !== c.id && (x.region !== c.region || x.etat === "debout")); // l'ancien camp de cette région est oublié
  const camp: Camp = { id: c.id, region: c.region, force: g.cranes, forceMax: Math.max(g.cranes, c.force_max ?? CAMPS.forceMax), raids: c.raids_jours ?? CAMPS.raids, prochain: jour + (c.premier_raid ?? c.raids_jours ?? CAMPS.raids), garde: g.id, ...(c.force_min !== undefined ? { forceMin: c.force_min } : {}), ...(c.raid_moins ? { raidMoins: c.raid_moins } : {}), ...(c.assaut ? { assaut: c.assaut } : {}), ...(c.derniere ? { derniere: c.derniere } : {}), etat: "debout" };
  etat.camps.push(camp);
  return camp;
}
export const campSur = (etat: EtatBrigands | undefined, region: number): Camp | undefined => etat?.camps.find((c) => c.region === region && c.etat === "debout");

/** Change la force d'un camp (choix d'un événement, raid rentré) : jamais sous 1, ni au-dessus de son plafond. */
export function changerCamp(etat: EtatBrigands, B: Bataille, id: string, delta: number, annee = 1): void {
  const c = etat.camps.find((x) => x.id === id && x.etat === "debout");
  if (!c) return;
  c.force = Math.max(1, Math.min(c.forceMax, c.force + delta));
  const g = B.bandes.find((b) => b.id === c.garde);
  // D432 : la garde d'un tel camp ne durcit pas avec les années : un joueur lent doit toujours pouvoir le prendre
  if (g && g.cranes !== c.force) reglerForce(g, c.force, c.forceMin === undefined ? annee : 1);
}

/** Fait sortir une bande du camp vers `cible` ; null si le chemin est pris (le camp réessaie le lendemain). */
function sortir(B: Bataille, c: Camp, force: number, jour: number, cible: number, replis: number | undefined, carte: CarteBrigands): Bande | null {
  const b = B.ajouterBande("brigands", force, c.region, jour);
  Object.assign(b, { butFixe: true, but: "cible", cible, corrompt: false, camp: c.id, replisMax: replis });
  if (B.partirVers(b, cible, jour, carte)) return b;
  B.bandes = B.bandes.filter((x) => x !== b);
  return null;
}

/** Le camp se rend : sa garde s'en va sans combat, sauf une dernière bande, qui part piller et qu'il faut chasser. */
export function rendreCamp(etat: EtatBrigands, B: Bataille, id: string, jour: number, cible: number | null, replis: number | undefined, carte: CarteBrigands): void {
  const c = etat.camps.find((x) => x.id === id && x.etat === "debout");
  if (!c) return;
  c.etat = "rendu";
  B.bandes = B.bandes.filter((b) => b.id !== c.garde);
  if (cible !== null && !B.bandes.some((b) => b.camp === id && b.pv > 0)) sortir(B, c, Math.min(CAMPS.derniere, c.force), jour, cible, replis, carte);
}

/** Le camp est vide : détruit ou rendu, et plus aucune de ses bandes en vie. */
export function campVide(etat: EtatBrigands | undefined, B: Bataille, id: string): boolean {
  const c = etat?.camps.find((x) => x.id === id);
  return !!c && c.etat !== "debout" && !B.bandes.some((b) => b.pv > 0 && (b.id === c.garde || b.camp === id));
}

/**
 * D441 : l'assaut du camp commence : ses bandes contournent le combat et vont piller. Elles sortent des régions voisines du
 * camp, libres et pas à nous ; rend les bandes parties (vide si le camp n'en a pas, ou plus).
 */
export function sortiesAssaut(etat: EtatBrigands, B: Bataille, jour: number, cibleDe: (region: number) => number | null, libre: (region: number) => boolean, carte: CarteBrigands): Bande[] {
  const out: Bande[] = [];
  for (const c of etat.camps) {
    if (c.etat !== "debout" || !c.assaut || !B.combatSur(c.region)) continue;
    const { bandes, cranes } = c.assaut;
    c.assaut = undefined;
    const places = carte.voisins(c.region).filter((r) => libre(r) && !carte.possede(r) && !B.bandes.some((b) => b.pv > 0 && (b.vers ?? b.tuile) === r))
      .sort((p, q) => carte.distance(p, carte.citadelle) - carte.distance(q, carte.citadelle) || p - q).slice(0, bandes);
    for (const r of places) {
      const cible = cibleDe(r);
      if (cible === null) continue;
      const b = B.ajouterBande("brigands", cranes, r, jour);
      Object.assign(b, { butFixe: true, but: "cible", cible, corrompt: false, camp: c.id, origine: c.region });
      out.push(b);
    }
  }
  return out;
}

/** D441 : le camp vient de tomber : son chef s'échappe vers nos champs, par la région voisine libre la plus proche de la citadelle. */
export function evasion(B: Bataille, c: Camp, jour: number, cibleDe: (region: number) => number | null, libre: (region: number) => boolean, carte: CarteBrigands): Bande | null {
  if (!c.derniere) return null;
  const cranes = c.derniere;
  c.derniere = undefined;
  const r = carte.voisins(c.region).filter((x) => libre(x) && !carte.possede(x) && !B.bandes.some((b) => b.pv > 0 && (b.vers ?? b.tuile) === x))
    .sort((p, q) => carte.distance(p, carte.citadelle) - carte.distance(q, carte.citadelle) || p - q)[0], cible = r === undefined ? null : cibleDe(r);
  if (cible === null) return null;
  const b = B.ajouterBande("brigands", cranes, r, jour);
  return Object.assign(b, { butFixe: true, but: "cible" as const, cible, corrompt: false, camp: c.id, origine: c.region });
}

/** Chaque jour : camps battus, raids chassés ou rentrés, nouveaux raids. Rend les camps détruits et les raids partis. */
export function jourDesCamps(etat: EtatBrigands, B: Bataille, jour: number, nouvelles: NouvelleBrigands[], cibleDe: (region: number) => number | null, replis: number | undefined, annee: number, carte: CarteBrigands, sansRaid = false): { detruits: Camp[]; partis: Camp[]; rentres: Camp[] } {
  const r = { detruits: [] as Camp[], partis: [] as Camp[], rentres: [] as Camp[] };
  for (const n of nouvelles) {
    if (n.camp === undefined) continue;
    if (n.quoi !== "rentree") {
      etat.raidsChasses++;
      const p = etat.camps.find((x) => x.id === n.camp && x.etat === "debout");
      if (p?.forceMin !== undefined && p.force > p.forceMin) changerCamp(etat, B, p.id, -1, annee);
      continue;
    }
    etat.raidsRentres++;
    const c = etat.camps.find((x) => x.id === n.camp && x.etat === "debout");
    // un raid revenu les mains vides ne fait pas grossir le camp
    if (c && n.butin > 0) { changerCamp(etat, B, c.id, 1, annee); r.rentres.push(c); }
  }
  for (const c of etat.camps) {
    if (c.etat !== "debout") continue;
    if (!B.bandes.some((b) => b.id === c.garde && b.pv > 0)) { c.etat = "detruit"; r.detruits.push(c); continue; }
    const g = B.bandes.find((b) => b.id === c.garde)!;
    if (!B.combatSur(c.region)) g.pv = Math.min(g.pvMax, g.pv + g.pvMax * CAMPS.soinGarde);
    if (sansRaid || jour < c.prochain || B.combatSur(c.region) || B.bandes.some((b) => b.camp === c.id && b.pv > 0)) continue;
    const cible = cibleDe(c.region);
    if (cible === null || !sortir(B, c, Math.max(1, c.force - (c.raidMoins ?? 0)), jour, cible, replis, carte)) { c.prochain = jour + 1; continue; }
    c.prochain = jour + c.raids;
    r.partis.push(c);
  }
  return r;
}
