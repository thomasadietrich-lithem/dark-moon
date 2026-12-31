/**
 * D382 : petits feux sur les toits de la citadelle quand la Peur est très haute (réglages src/data/feux_peur.ts).
 * Rien n'est gardé en mémoire : chaque foyer suit un cycle fixe (feu, fumée, repos) et change de toit à chaque cycle.
 */
import { FEUX_PEUR } from "../data/feux_peur";
import { dessinerFeu } from "./feu";
import { fumeeCombat } from "./troupes";

type Ctx = CanvasRenderingContext2D;
const hache = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Nombre de feux possibles à la fois pour cette Peur (0 sous le seuil). */
export function nombreFeuxPeur(peur: number): number {
  if (peur < FEUX_PEUR.seuil) return 0;
  return Math.min(FEUX_PEUR.max, 1 + Math.floor((peur - FEUX_PEUR.seuil) / FEUX_PEUR.pas));
}

/**
 * `toit(x, y)` dit si un point est sur un bâtiment peint de la citadelle ; on tire les points dans `cadre`, le cadre du dessin.
 */
export function dessinerFeuxPeur(g: Ctx, t: number, peur: number, cadre: { x: number; y: number; w: number; h: number }, toit: (x: number, y: number) => boolean | undefined): void {
  const n = nombreFeuxPeur(peur);
  if (!n) return;
  const F = FEUX_PEUR, cycle = F.duree + F.fumee + F.repos;
  for (let k = 0; k < n; k++) {
    // chaque foyer a son propre rythme (cycle 70 à 130 %) : jamais deux feux qui prennent ensemble
    const c = cycle * (0.7 + 0.6 * hache(k, 3)), u0 = t + hache(k, 7) * c;
    const tour = Math.floor(u0 / c), u0c = u0 - tour * c;
    const u = u0c * (cycle / c); // les phases (prendre, flamber, s'éteindre, fumer) gardent leur durée
    if (u0c > c) continue;
    if (u > F.duree + F.fumee) continue; // repos
    // un toit de la citadelle, tiré au sort pour ce cycle (quelques essais)
    let x = NaN, y = NaN;
    for (let e = 0; e < 24; e++) {
      const px = cadre.x + cadre.w * (0.08 + 0.84 * hache(k * 31.7 + tour * 1.37, e * 2.11 + 0.5));
      const py = cadre.y + cadre.h * (0.12 + 0.8 * hache(e * 3.07 + 0.3, k * 17.3 + tour * 0.71));
      if (toit(px, py)) { x = px; y = py; break; }
    }
    if (Number.isNaN(x)) continue;
    const force = u < F.monte ? u / F.monte : u < F.duree - F.tombe ? 1 : Math.max(0, (F.duree - u) / F.tombe);
    if (u > F.duree * 0.4) fumeeCombat(g, x, y - 5, 6 * (u < F.duree ? 0.6 + 0.4 * force : Math.max(0, 1 - (u - F.duree) / F.fumee)), t, true, k * 101 + tour);
    if (force > 0.02) dessinerFeu(g, x, y, F.taille * (0.6 + 0.4 * force), t, k * 53 + tour, force);
  }
}
