/**
 * D468 (Thomas, 2027-01-01 18 h 41 : « On s'attend vraiment au chaos en fin de partie et c'est assez calme » ; carte :
 * « Oui, les cinq assauts ») : sous la Lune Noire, des assauts à dates fixes, de plus en plus forts, chacun de plusieurs
 * côtés à la fois. Le calendrier est écrit dans le scénario (`vagues_finales.assauts`). Rien ici ne dessine ni ne tire au sort.
 */
export interface BandeAssaut { famille?: string; cranes: number; but?: "citadelle" | "territoire" }
export interface Assaut { /** Jours après le lever de la Lune Noire. */ jour: number; bandes: BandeAssaut[]; alerte?: { titre: string; texte: string } }

/**
 * Assaut à lancer maintenant, ou -1. `faits` = nombre d'assauts déjà partis ou passés. Une partie commencée avant cette
 * règle, au milieu de la nuit, ne reçoit que le dernier assaut dû, jamais tous les précédents d'un coup.
 */
export function assautDu(plan: readonly Assaut[], faits: number, jourLune: number): number {
  let du = -1;
  for (let i = faits; i < plan.length; i++) if (jourLune >= plan[i].jour) du = i;
  return du;
}

/** Bandes d'assaut vivantes en même temps, au plus : un joueur débordé n'est pas écrasé par les assauts suivants. */
export const ASSAUT_MAX = 5;
/** Bandes de cet assaut : une de moins (la dernière) avec une seule escouade, et jamais plus d'ASSAUT_MAX en vie (une au moins sort). */
export function bandesDe(a: Assaut, escouades: number, vivantes = 0): BandeAssaut[] {
  const n = escouades < 2 && a.bandes.length > 1 ? a.bandes.length - 1 : a.bandes.length;
  return a.bandes.slice(0, Math.max(1, Math.min(n, ASSAUT_MAX - vivantes)));
}

/** Région d'où sort la bande : loin des autres bandes du même assaut, loin des escouades, et pas celle des dernières sorties. */
export function sortieAssaut(cands: readonly number[], faites: readonly number[], recentes: readonly number[], dist: (a: number, b: number) => number, gardes: (t: number) => number): number | undefined {
  const score = (t: number): number => (faites.length ? Math.min(...faites.map((u) => dist(t, u))) : 0) - 200 * gardes(t) - (recentes.includes(t) ? 150 : 0);
  return [...cands].sort((p, q) => score(q) - score(p) || p - q)[0];
}
