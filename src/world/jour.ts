/**
 * Parties du jour du mode libre : trois places, renouvelées chacune une fois par jour à une heure tirée dans son
 * créneau (src/data/libre.ts). Tout dépend de la date seule : mêmes parties, mêmes heures pour tous les joueurs.
 */
import { Rng } from "../core/rng";
import { CRENEAUX, DECALAGE_H, EMPLACEMENTS, ESSAIS_DEPART, GRAVURES_LIBRE, NIVEAU_PLACE, TOUR_DEPARTS } from "../data/libre";
import { GRAINE_MAX } from "../data/generation";
import { genererPartie, groupeDe, niveauDe, premiere } from "./generation";

const HEURE = 3600_000;
const JOUR = 24 * HEURE;

export interface PartieDuJour {
  place: number;
  graine: number;
  niveau: number;
  /** Début et fin de vie (millisecondes depuis 1970). */
  debut: number;
  fin: number;
  /** Position de la pastille (repère 572 × 330). */
  x: number;
  y: number;
  gravure: string;
}

/** Heure de renouvellement de la place `p` le jour `j` (jours depuis 1970, à l'heure de Paris), en millisecondes. */
function renouvellement(j: number, p: number): number {
  const [a, b] = CRENEAUX[p];
  const r = new Rng(Math.imul(j + 1, 2246822519) ^ Math.imul(p + 1, 3266489917));
  const minutes = r.int(a * 60, b * 60 - 1);
  return j * JOUR + minutes * 60_000 - DECALAGE_H * HEURE;
}

const GRAINES = new Map<string, number>();
/**
 * Graine de la place `p` née le jour `j` : son niveau (1 + graine % 3) est celui de la place, et sa citadelle se pose dans
 * la région dont c'est le tour (D394), pour que ni les trois parties du jour ni celles du lendemain ne commencent au même endroit.
 */
function graineDuJour(j: number, p: number): number {
  const cle = `${j}/${p}`, connue = GRAINES.get(cle);
  if (connue !== undefined) return connue;
  const n = TOUR_DEPARTS.length, rang = (((j * CRENEAUX.length + p) % n) + n) % n;
  const r = new Rng(Math.imul(j + 7, 374761393) ^ Math.imul(p + 3, 668265263));
  // à défaut de la région voulue, la plus éloignée dans le tour : ni sortie ces derniers jours, ni prévue pour les prochains
  let graine = 0, mieux = Infinity;
  for (let k = 0; k < ESSAIS_DEPART && mieux > 0; k++) {
    let g = tirerGraine(r, p);
    // l'intrigue tourne aussi : jamais la même deux jours de suite à la même place
    const m = groupeDe(g).length;
    while (m > 1 && premiere(g, m) !== ((j % m) + m) % m) g = tirerGraine(r, p);
    const q = genererPartie(g), i = TOUR_DEPARTS.findIndex(([ile, d]) => ile === (q.scenario.ile ?? "") && d === q.citadelle);
    const d = i < 0 ? 0 : (i - rang + n) % n, ecart = i < 0 ? n : d && 1 + Math.abs(d - n / 2);
    if (ecart < mieux) { mieux = ecart; graine = g; }
  }
  GRAINES.set(cle, graine);
  return graine;
}
function tirerGraine(r: Rng, p: number): number {
  const g = r.int(1, Math.floor((GRAINE_MAX - 2) / 3)) * 3;
  // g est un multiple de 3 : on ajoute de quoi tomber sur le niveau voulu
  for (let k = 0; k < 3; k++) if (niveauDe(g + k) === NIVEAU_PLACE[p]) return g + k;
  return g;
}

/** Les trois parties visibles à l'instant `maintenant` (millisecondes depuis 1970). */
export function partiesDuJour(maintenant: number): PartieDuJour[] {
  const jParis = Math.floor((maintenant + DECALAGE_H * HEURE) / JOUR);
  return CRENEAUX.map((_, p) => {
    // la partie en vie est la dernière née : aujourd'hui si son heure est passée, sinon hier
    let j = jParis;
    if (renouvellement(j, p) > maintenant) j--;
    const debut = renouvellement(j, p);
    const graine = graineDuJour(j, p);
    const r = new Rng(graine ^ 0x5bd1e995);
    const [x, y] = EMPLACEMENTS[p][r.int(0, EMPLACEMENTS[p].length - 1)];
    const gravure = GRAVURES_LIBRE[r.int(0, GRAVURES_LIBRE.length - 1)];
    // audit 23/12 (constat 7) : la partie disparaît quand sa place se renouvelle le lendemain, à une autre heure du
    // créneau ; « debut + 24 h » se trompait de 79 min en moyenne (234 au pire)
    return { place: p, graine, niveau: niveauDe(graine), debut, fin: renouvellement(j + 1, p), x, y, gravure };
  });
}

/** Temps restant avant la fin d'une partie, en heures et minutes (« 7 h 40 »). */
export function resteTexte(fin: number, maintenant: number): string {
  const m = Math.max(0, Math.floor((fin - maintenant) / 60_000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
}
