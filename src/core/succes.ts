/** Succès décrochés à la fin d'une partie (Thomas, 2026-12-23) : règles seules, sans écran ni stockage. */
import { FAMILLES, MAXIMA, PALIERS, SEUILS_SUCCES, SUCCES, type Compteur, type Famille, type Palier, type Succes } from "../data/succes";

/** Gardé sur l'appareil d'une partie à l'autre. `obtenus` : nombre de couronnes gagnées par succès. */
export interface ProfilSucces { compteurs: Partial<Record<Compteur, number>>; obtenus: Record<string, number>; /** Chapitres gagnés sans un mort. */ sansMort?: number[] }

export interface PartieFinie {
  victoire: boolean;
  /** Mission de la campagne ; 0 en partie libre. */
  mission: number;
  cause: string | null;
  sansMort: boolean;
  /** Succès simples dont la condition est remplie (src/core/faits.ts). */
  faits: string[];
  comptes: Partial<Record<Compteur, number>>;
}

/** Un succès gagné pendant la partie ; pour un succès à seuils, `palier` : le métal de sa couronne, et `fait` : le compte sur toutes les parties. */
export interface SuccesGagne { id: string; palier?: Palier; fait?: number }

/** Un succès tel que le montre le menu : `couronnes` gagnées sur `total` (4 pour un succès à seuils, sinon 1). */
export interface SuccesVu extends SuccesGagne { couronnes: number; total: number }
export interface FamilleVue { id: Famille; nom: string; couronnes: number; total: number; succes: SuccesVu[] }

/** Le menu Succès : chaque catégorie avec ses succès, gagnés ou non. */
export function etatSucces(profil: ProfilSucces, liste = SUCCES): FamilleVue[] {
  return FAMILLES.map((f) => {
    const succes = liste.filter((s) => s.famille === f.id).map((s): SuccesVu => {
      const couronnes = profil.obtenus[s.id] ?? 0;
      return s.compteur
        ? { id: s.id, palier: PALIERS[Math.max(0, couronnes - 1)], fait: Math.floor(profil.compteurs[s.compteur] ?? 0), couronnes, total: PALIERS.length }
        : { id: s.id, couronnes, total: 1 };
    });
    const somme = (cle: "couronnes" | "total") => succes.reduce((n, s) => n + s[cle], 0);
    return { ...f, couronnes: somme("couronnes"), total: somme("total"), succes };
  }).filter((f) => f.succes.length);
}

/** Couronnes méritées par un succès (0 ou 1 pour un succès simple). */
function merite(s: Succes, profil: ProfilSucces, partie: PartieFinie, liste: Succes[]): number {
  if (s.seuils) return s.seuils.filter((n) => (profil.compteurs[s.compteur!] ?? 0) >= n).length;
  const autres = (l: Succes[]) => l.every((x) => x.id === s.id || (profil.obtenus[x.id] ?? 0) > 0);
  const ok = s.mission !== undefined ? partie.victoire && s.mission === partie.mission
    : s.cause !== undefined ? !partie.victoire && (s.cause === partie.cause || (s.cause === "echeance" && partie.cause === "hiver"))
    : s.id === "aucune_tombe" ? (profil.sansMort ?? []).length >= SEUILS_SUCCES.chapitres
    : s.id === "deux_plateaux" ? (profil.compteurs.moral_juste ?? 0) > 0 && (profil.compteurs.moral_dur ?? 0) > 0
    : s.id === "chapitre_complet" ? autres(liste.filter((x) => x.campagne === "lune"))
    : s.id === "toutes_couronnes" ? autres(liste)
    : partie.faits.includes(s.id);
  return ok ? 1 : 0;
}

/** Ajoute la partie au profil (modifié sur place) et rend les succès nouveaux, un seul par succès même si plusieurs seuils passent. */
export function decrocher(profil: ProfilSucces, partie: PartieFinie, liste = SUCCES): SuccesGagne[] {
  const c = profil.compteurs;
  for (const k of Object.keys(partie.comptes) as Compteur[]) {
    const n = Math.max(0, partie.comptes[k] ?? 0);
    c[k] = MAXIMA.includes(k) ? Math.max(c[k] ?? 0, n) : (c[k] ?? 0) + n;
  }
  if (partie.sansMort && partie.mission && !(profil.sansMort ??= []).includes(partie.mission)) profil.sansMort.push(partie.mission);
  const gagnes = new Set<string>();
  // un succès peut en faire gagner un autre (Collection) : on recommence tant qu'il en tombe
  for (let encore = true; encore;) {
    encore = false;
    c.succes = liste.filter((s) => s.compteur !== "succes" && (profil.obtenus[s.id] ?? 0) > 0).length;
    for (const s of liste) {
      const couronnes = merite(s, profil, partie, liste);
      if (couronnes <= (profil.obtenus[s.id] ?? 0)) continue;
      profil.obtenus[s.id] = couronnes;
      gagnes.add(s.id);
      encore = true;
    }
  }
  return liste.filter((s) => gagnes.has(s.id)).map((s) =>
    s.compteur ? { id: s.id, palier: PALIERS[profil.obtenus[s.id] - 1], fait: Math.floor(c[s.compteur] ?? 0) } : { id: s.id });
}
