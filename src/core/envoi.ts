/**
 * D442 (Thomas, 01/01/2027 : « on dit envoyer les squads dans les décisions et finalement on n'envoie pas les squads ») : un
 * choix d'événement fait vraiment partir une escouade. Elle marche, reste quelques jours, puis rentre ; d'ici là, elle
 * n'obéit à aucun autre ordre et manque à la défense.
 */
export interface EnvoiEcrit { region: number; jours: number }
export interface EnvoiEscouade { region: number; jours: number; /** Région d'où elle part, où elle rentre. */ retour: number; /** Jour où elle a fini sur place. */ fin?: number }
interface Partante { id: number; tuile: number; vers?: number; pv?: number; mort?: boolean; envoi?: EnvoiEscouade }

/** L'escouade qui part : vivante, libre, la plus proche ; celle qui se bat seulement s'il n'y en a pas d'autre. */
export function escouadeEnvoyee<T extends Partante>(l: T[], region: number, distance: (a: number, b: number) => number, combat: (tuile: number) => boolean, joint: (a: number, b: number) => boolean): T | undefined {
  const bat = (e: T): number => (e.vers === undefined && combat(e.tuile) ? 1 : 0);
  return l.filter((e) => !e.mort && !e.envoi && (e.pv ?? 1) > 0 && joint(e.tuile, region))
    .sort((a, b) => bat(a) - bat(b) || distance(a.tuile, region) - distance(b.tuile, region) || a.id - b.id)[0];
}

/** Ce que fait l'escouade envoyée ce jour : rien de neuf, reprendre sa marche, ou rentrer (sa mission est finie). */
export function avancerEnvoi(e: Partante, jour: number): "rien" | "marcher" | "rentrer" {
  const v = e.envoi;
  if (!v || e.vers !== undefined) return "rien";
  if (e.tuile !== v.region && v.fin === undefined) return "marcher";
  v.fin ??= jour + v.jours;
  return jour >= v.fin ? "rentrer" : "rien";
}
