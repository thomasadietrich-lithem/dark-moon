/** Sablier d'objectif : quels temps s'appliquent, et l'état du sable (fil EQUILIBRAGE, Thomas 2026-12-22). */
import { EMBALLEMENT_COEF, EMBALLEMENT_MISSION_MIN, EMBALLEMENT_PAS, JOURS_REFERENCE_CAMPAGNE, JOURS_REFERENCE_DEFAUT, JOURS_REFERENCE_LIBRE, SABLE_COULEURS, SANS_SABLIER, TEMPS_CAMPAGNE, TEMPS_LIBRE, TRAMES_A_MESURER, type Temps } from "../data/temps";

const PREFIXE_TRAME: Record<string, string> = { rg: "regence", fm: "fer_morts", dm: "deux_moities", tb: "bouches", pp: "pays_perdu", ct: "cordeau", qp: "porte", in: "insomnie", av: "course", pa: "partage", to: "tour", de: "dette", vi: "village", nc: "nouvelle_capitale" };

/** Trame d'une partie libre, lue sur les ids de ses objectifs (« rg_… » = régence). */
export function trameDe(ids: string[]): string | null {
  for (const id of ids) {
    const p = id.split("_")[0];
    if (id.includes("_") && PREFIXE_TRAME[p]) return PREFIXE_TRAME[p];
  }
  return null;
}

/** Durée de référence de la partie pour les étoiles de fin (jours de jeu). */
export function joursReference(mode: string, mission: number, ids: string[]): number {
  if (mode === "libre") return JOURS_REFERENCE_LIBRE[trameDe(ids) ?? ""] ?? JOURS_REFERENCE_DEFAUT;
  return JOURS_REFERENCE_CAMPAGNE[mission] ?? JOURS_REFERENCE_DEFAUT;
}

/** Temps bon / moyen / mauvais de l'objectif, ou null s'il n'a pas de sablier. */
export function tempsObjectif(mode: string, mission: number, id: string, ids: string[]): Temps | null {
  if (mode === "libre") {
    const tr = trameDe(ids);
    if (!tr || TRAMES_A_MESURER.has(tr)) return null;
    return TEMPS_LIBRE[id === "final" ? `${tr}:final` : id] ?? null;
  }
  const k = `m${mission}:${id}`;
  if (SANS_SABLIER.has(k)) return null;
  return TEMPS_CAMPAGNE[k] ?? null;
}

/** D418 : couleur du sable selon la part restante : 1 clair, 2 ambre, 3 rouge. */
export function couleurSable(r: number): 1 | 2 | 3 {
  return r > SABLE_COULEURS.ambre ? 1 : r > SABLE_COULEURS.rouge ? 2 : 3;
}

/** D418 : sable dessiné, par pas de 5 % ; il ne paraît vide (ou plein) que s'il l'est vraiment. */
export function sableDessine(r: number): number {
  return r <= 0 ? 0 : Math.max(0.1, Math.round(r * 20) / 20);
}

/** État du sable : 1 clair, 2 ambre, 3 rouge, 4 écoulé (crâne) ; r = part du sable restant en haut. */
export function etatSable(t: Temps, ecoule: number): { etat: 1 | 2 | 3 | 4; r: number } {
  const r = Math.max(0, Math.min(1, 1 - ecoule / t[2]));
  const etat = ecoule >= t[2] ? 4 : couleurSable(r);
  return { etat, r };
}

/** Jour de partie (depuis le début) où la Peur commence à s'emballer, ou null si la règle ne s'applique pas ici. */
export function seuilEmballement(mode: string, mission: number, ids: string[]): number | null {
  if (mode !== "libre" && mission < EMBALLEMENT_MISSION_MIN) return null;
  return Math.round(joursReference(mode, mission, ids) * EMBALLEMENT_COEF);
}

/** Points de Peur ajoutés par l'emballement après `pas` pas de EMBALLEMENT_PAS jours : 1 par pas le 1er mois, 2 le 2e… */
export function peurEmballement(pas: number): number {
  let t = 0;
  for (let i = 0; i < pas; i++) t += Math.floor((i * EMBALLEMENT_PAS) / 30) + 1;
  return t;
}

/** Nombre de pas d'emballement écoulés au jour de partie `joursJoues`. */
export function pasEmballement(joursJoues: number, seuil: number): number {
  return joursJoues < seuil ? 0 : Math.floor((joursJoues - seuil) / EMBALLEMENT_PAS) + 1;
}
