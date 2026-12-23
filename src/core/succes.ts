/** Succès décrochés à la fin d'une partie (Thomas, 2026-12-23) : règles seules, sans écran ni stockage. */
import { PALIERS, SUCCES, type Compteur, type Palier } from "../data/succes";

/** Gardé sur l'appareil d'une partie à l'autre. `obtenus` : nombre de couronnes gagnées par succès. */
export interface ProfilSucces { compteurs: Partial<Record<Compteur, number>>; obtenus: Record<string, number> }

export interface PartieFinie {
  victoire: boolean;
  /** Mission de la campagne ; 0 en partie libre. */
  mission: number;
  cause: string | null;
  comptes: Record<Compteur, number>;
}

/** Un succès gagné pendant la partie ; `fait` : le compte sur toutes les parties, pour un succès à seuils. */
export interface SuccesGagne { id: string; palier: Palier; fait?: number }

/** Ajoute la partie au profil (modifié sur place) et rend les succès nouveaux, un seul par succès même si plusieurs seuils passent. */
export function decrocher(profil: ProfilSucces, partie: PartieFinie): SuccesGagne[] {
  for (const k of Object.keys(partie.comptes) as Compteur[]) profil.compteurs[k] = (profil.compteurs[k] ?? 0) + Math.max(0, partie.comptes[k]);
  const gagnes: SuccesGagne[] = [];
  for (const s of SUCCES) {
    const avant = profil.obtenus[s.id] ?? 0;
    const fait = s.compteur ? profil.compteurs[s.compteur] ?? 0 : undefined;
    const couronnes = s.seuils ? s.seuils.filter((n) => fait! >= n).length
      : (partie.victoire ? s.mission !== undefined && s.mission === partie.mission : s.cause !== undefined && s.cause === partie.cause) ? 1 : 0;
    if (couronnes <= avant) continue;
    profil.obtenus[s.id] = couronnes;
    gagnes.push(s.seuils ? { id: s.id, palier: PALIERS[couronnes - 1], fait } : { id: s.id, palier: s.palier! });
  }
  return gagnes;
}
