/**
 * D339 (Thomas, 2026-12-30 18 h 45, carte : « A, un onglet « Vos choix » », sans la phrase qui juge le joueur) : ce que les
 * choix du joueur disent de lui, montré seulement à la fin. Ne change ni les étoiles ni la partie. Code pur.
 */
import type { Evenement } from "../data/scenarios/s01";
import { MORALE } from "../data/moralite";

/** Un choix qui compte ; `texte` = ce qu'il a causé, connu quand la suite est arrivée. */
export interface ChoixMoral { ev: string; o: number; jour: number; v: number; morts?: number; titre: string; option: string; texte?: string }
export interface Moralite { score: number; justes: number; durs: number; impitoyables: number; marquants: ChoixMoral[] }

/** 1 juste, -1 dur, -2 impitoyable (un choix dur qui tue), 0 sans jugement. */
export function valeurMorale(e: Pick<Evenement, "id" | "o">, i: number): number {
  const s = e.o[i]?.[3] as { role?: string; morts?: number } | undefined;
  if (s?.role === "neutre") return 1;
  if (s?.role === "dur" || s?.role === "pire") return s.morts ? -2 : -1;
  return MORALE[e.id]?.[i] ?? 0;
}

/**
 * D456 (Thomas, 2027-01-01 17 h 32 : « avoir la possibilité d'être complètement impitoyable ou complètement juste ») : un
 * choix dur pris quand toutes les sorties moins dures étaient grisées ne dit rien du joueur ; il ne compte pas.
 */
export function choixForce(e: Pick<Evenement, "id" | "o">, i: number, fermees: ReadonlySet<number>): boolean {
  if (valeurMorale(e, i) >= 0) return false;
  const douces = e.o.map((_, k) => k).filter((k) => valeurMorale(e, k) >= 0);
  return douces.length > 0 && douces.every((k) => fermees.has(k));
}

/**
 * Score de 0 (impitoyable) à 100 (juste), 50 au départ ; null si aucun choix ne compte. D456 : dès deux choix, tous du même
 * bord, la jauge va jusqu'au bout ; un seul choix reste prudent.
 */
export function moralite(l: readonly ChoixMoral[] | undefined): Moralite | null {
  if (!l?.length) return null;
  const somme = l.reduce((n, c) => n + c.v, 0), total = l.reduce((n, c) => n + Math.abs(c.v), 0);
  const poids = (c: ChoixMoral): number => Math.abs(c.v) + (c.morts ?? 0) / 2 + (c.texte ? 0.25 : 0);
  const tri = [...l].sort((a, b) => poids(b) - poids(a) || b.jour - a.jour);
  const m = tri.slice(0, 3);
  // les deux côtés se voient : le choix le plus fort de l'autre bord prend la troisième place
  const autre = tri.find((c) => Math.sign(c.v) !== Math.sign(m[0].v));
  if (m.length === 3 && autre && !m.includes(autre) && m.every((c) => Math.sign(c.v) === Math.sign(m[0].v))) m[2] = autre;
  return {
    score: Math.round(50 + (50 * somme) / (total + (l.length > 1 ? 0 : 1))),
    justes: l.filter((c) => c.v > 0).length, durs: l.filter((c) => c.v < 0).length, impitoyables: l.filter((c) => c.v <= -2).length,
    marquants: m.sort((a, b) => a.jour - b.jour),
  };
}
