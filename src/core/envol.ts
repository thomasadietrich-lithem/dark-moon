/**
 * D449 (Thomas, 2027-01-01, « bloqué sur 3 ») : ce que fait le chiffre de l'âge qui rejoint la lune (D385).
 * Deux limites, à l'horloge : une attente trop longue saute l'animation, un envol commencé finit toujours.
 */
export const ATTENTE_ENVOL_MAX = 12;

/** `demande` = l'âge vient de passer, `debut` = l'envol a commencé (-1 : pas encore), `t` = maintenant, en secondes. */
export function etapeEnvol(demande: number, debut: number, t: number, duree: number, visible: boolean, fenetre: boolean): "attend" | "vole" | "fini" {
  if (debut >= 0) return !visible || t - debut > duree ? "fini" : "vole";
  if (t - demande > ATTENTE_ENVOL_MAX) return "fini";
  return !visible || fenetre ? "attend" : "vole";
}

/** La lune garde l'ancien âge tant que le chiffre n'est pas arrivé, jamais plus longtemps que ces limites. */
export function ancienAge(demande: number, debut: number, t: number, arrivee: number): boolean {
  return debut >= 0 ? t - debut < arrivee : t - demande <= ATTENTE_ENVOL_MAX;
}
