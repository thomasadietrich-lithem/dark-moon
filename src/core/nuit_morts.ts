/**
 * Campagne 2, « Le jour des rechutes » : la nuit des morts. Les morts du mal que le prêtre refuse d'enterrer se relèvent :
 * une bande sort de chaque région encore malade, d'autres viennent des landes. Soigner une région, c'est une bande de moins.
 * Rien ici ne dessine ; le combat reste dans combat.ts.
 */
import { NUIT_MORTS } from "../data/maladie";

export interface EtatNuit {
  /** Jour où les morts se relèvent. */
  jour: number;
  /** Bandes sorties cette nuit-là ; absent tant qu'elle n'est pas venue. */
  bandes?: number[];
}
/** Quelque temps après les rechutes, mais jamais sans laisser le temps de placer ses escouades. */
export const nuitNeuve = (jour: number, rechute = jour): EtatNuit => ({ jour: Math.max(rechute + NUIT_MORTS.delai, jour + NUIT_MORTS.mini) });

/** D'où sortent les bandes : les régions malades les plus proches de la citadelle, moins une si les corps ont été brûlés ou enterrés, puis les landes. */
export function sortiesNuit(malades: number[], corpsRegles: boolean, distance: (r: number) => number, landes: number[]): { region: number; cranes: number }[] {
  const l = [...malades].sort((a, b) => distance(a) - distance(b) || a - b);
  return [...l.slice(0, Math.max(0, Math.min(NUIT_MORTS.bandes, l.length - (corpsRegles ? 1 : 0)))).map((region) => ({ region, cranes: NUIT_MORTS.cranes })), ...landes.map((region, i) => ({ region, cranes: NUIT_MORTS.landes[i] ?? 2 }))];
}
/** La nuit est tenue quand elle est venue et que toutes ses bandes sont battues. */
export const nuitTenue = (e: EtatNuit | undefined, vivante: (id: number) => boolean): boolean => !!e?.bandes && !e.bandes.some(vivante);
