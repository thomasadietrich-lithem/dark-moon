/**
 * Armes de la réserve prises au combat (D261), moins celles que l'Âge V demande (D465) : en partie libre, la plupart des
 * cartes n'ont pas de gisement de fer. Les escouades vidaient la réserve, et le joueur ne pouvait plus changer d'âge.
 */
import { TECHNOS } from "../data/technologies";

type ObjectifAge = { mesure?: unknown };

/** Armes mises de côté tant qu'un objectif de la partie demande un âge qui en coûte. */
export function armesGardees(objectifs: readonly ObjectifAge[], age: number): number {
  const but = Math.max(0, ...objectifs.map((o) => o.mesure as { type?: string; but?: number } | undefined).filter((m) => m?.type === "age").map((m) => m!.but ?? 0));
  return TECHNOS.filter((x) => x.ligne === "age" && x.niveau > age && x.niveau <= but).reduce((s, x) => s + (x.prix.fer ?? 0), 0);
}
