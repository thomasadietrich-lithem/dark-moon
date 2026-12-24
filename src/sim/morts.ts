/**
 * D74 (Thomas, 2026-12-24 16 h 33 : « quand j'ai des morts consécutifs, il faut diversifier le type d'événement ») : quel
 * événement commun suit une vague de morts. Chacun passe une fois avant qu'un même revienne, et deux vagues de suite n'ont
 * jamais le même. En campagne, chaque chapitre commence par une fiche différente ; en partie libre, la graine décide.
 */
export interface FicheMorts { id: string; saisons?: string[] }

export function ficheDesMorts<T extends FicheMorts>(fiches: T[], vues: string[], depart: number, saison: string): T | undefined {
  const n = fiches.length;
  if (!n) return undefined;
  const ordre = fiches.map((_, i) => fiches[(((depart + i) % n) + n) % n]).filter((f) => !f.saisons || f.saisons.includes(saison));
  const fois = (id: string): number => vues.filter((x) => x === id).length;
  const derniere = vues[vues.length - 1];
  const choix = ordre.filter((f) => f.id !== derniere);
  const liste = choix.length ? choix : ordre;
  const min = Math.min(...liste.map((f) => fois(f.id)));
  return liste.find((f) => fois(f.id) === min);
}
