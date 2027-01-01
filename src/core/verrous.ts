/** Régents verrouillés (D455) : lesquels restent à gagner, et où en est le joueur. */
import { REGENTS, VERROUS, VERROUS_ACTIFS, type Regent, type RegentId, type Verrou } from "../data/regents";
import type { ProfilSucces } from "./succes";

export interface VerrouVu extends Verrou { fait: number }

/** Le verrou d'un régent, ou null s'il est ouvert. Avec les verrous inactifs, tous les régents sont ouverts. */
export function verrouDe(id: RegentId, profil: ProfilSucces, actifs = VERROUS_ACTIFS): VerrouVu | null {
  const v = actifs ? VERROUS[id] : undefined;
  if (!v) return null;
  const fait = Math.floor(profil.compteurs[v.compteur] ?? 0);
  return fait >= v.seuil ? null : { ...v, fait };
}

/** Le régent que fait gagner un succès, pour le montrer sur la fiche de ce succès. */
export function regentDuSucces(succes: string, actifs = VERROUS_ACTIFS): { regent: Regent; verrou: Verrou } | null {
  if (!actifs) return null;
  const regent = REGENTS.find((r) => VERROUS[r.id]?.succes === succes);
  return regent ? { regent, verrou: VERROUS[regent.id]! } : null;
}
