/** Succès décrochés à la fin d'une partie (Thomas, 2026-12-23) : règles seules, sans écran ni stockage. */
import { FAMILLES, PALIERS, SUCCES, type Compteur, type Famille, type Palier } from "../data/succes";

/** Gardé sur l'appareil d'une partie à l'autre. `obtenus` : nombre de couronnes gagnées par succès. */
export interface ProfilSucces { compteurs: Partial<Record<Compteur, number>>; obtenus: Record<string, number> }

export interface PartieFinie {
  victoire: boolean;
  /** Mission de la campagne ; 0 en partie libre. */
  mission: number;
  cause: string | null;
  comptes: Record<Compteur, number>;
}

/** Un succès gagné pendant la partie ; pour un succès à seuils, `palier` : le métal de sa couronne, et `fait` : le compte sur toutes les parties. */
export interface SuccesGagne { id: string; palier?: Palier; fait?: number }

/** Un succès tel que le montre le menu : `couronnes` gagnées sur `total` (4 pour un succès à seuils, sinon 1). */
export interface SuccesVu extends SuccesGagne { couronnes: number; total: number }
export interface FamilleVue { id: Famille; nom: string; couronnes: number; total: number; succes: SuccesVu[] }

/** Le menu Succès : chaque catégorie avec ses succès, gagnés ou non. */
export function etatSucces(profil: ProfilSucces): FamilleVue[] {
  return FAMILLES.map((f) => {
    const succes = SUCCES.filter((s) => s.famille === f.id).map((s): SuccesVu => {
      const couronnes = profil.obtenus[s.id] ?? 0;
      return s.compteur
        ? { id: s.id, palier: PALIERS[Math.max(0, couronnes - 1)], fait: profil.compteurs[s.compteur] ?? 0, couronnes, total: PALIERS.length }
        : { id: s.id, couronnes, total: 1 };
    });
    const somme = (cle: "couronnes" | "total") => succes.reduce((n, s) => n + s[cle], 0);
    return { ...f, couronnes: somme("couronnes"), total: somme("total"), succes };
  }).filter((f) => f.succes.length);
}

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
    gagnes.push(s.seuils ? { id: s.id, palier: PALIERS[couronnes - 1], fait } : { id: s.id });
  }
  return gagnes;
}
