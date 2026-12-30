/**
 * D308 : animation d'une région que le joueur brûle (maladie). On l'allume par incendierRegion(id), depuis n'importe où ;
 * la boucle d'affichage (main.ts) la dessine avec dessinerBrulages, puis l'oublie une fois finie.
 * La région passe en cendres tout de suite dans le jeu : l'animation se joue par-dessus.
 */
import { BRULAGE, BRULAGE_DUREE } from "../data/brulage";
import { dessinerFeu } from "./feu";
import { fumeeCombat } from "./troupes";

type Ctx = CanvasRenderingContext2D;
interface Brulage { id: number; t0: number; foyers: { x: number; y: number; d: number }[] | null }
const actifs: Brulage[] = [];

/** Allume l'animation sur la région `id` (durée BRULAGE_DUREE secondes). */
export function incendierRegion(id: number): void {
  if (actifs.some((b) => b.id === id)) return;
  actifs.push({ id, t0: performance.now() / 1000, foyers: null });
}
/** Durée totale de l'animation, en secondes. */
export const DUREE_BRULAGE = BRULAGE_DUREE;
/** Une région est-elle en train de flamber à l'écran ? */
export function brulageEnCours(id: number): boolean {
  return actifs.some((b) => b.id === id);
}

/**
 * Dessine les régions qui brûlent. `centre` donne le centre d'une région ; `dans` dit si un point est sur sa terre.
 * Les foyers se placent une fois, en spirale autour du centre, sur la terre de la région seulement.
 */
export function dessinerBrulages(g: Ctx, t: number, centre: (id: number) => [number, number], dans: (id: number, x: number, y: number) => boolean, rayon: number): void {
  const now = performance.now() / 1000;
  for (let i = actifs.length - 1; i >= 0; i--) if (now - actifs[i].t0 > BRULAGE_DUREE) actifs.splice(i, 1);
  for (const b of actifs) {
    const [cx, cy] = centre(b.id);
    if (!b.foyers) {
      b.foyers = [{ x: cx, y: cy, d: 0 }];
      for (let k = 1; k < BRULAGE.foyers * 4 && b.foyers.length < BRULAGE.foyers; k++) {
        const a = k * 2.399, r = rayon * 0.62 * Math.sqrt(k / (BRULAGE.foyers * 2));
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8;
        if (dans(b.id, x, y)) b.foyers.push({ x, y, d: Math.min(1, Math.hypot(x - cx, y - cy) / (rayon * 0.62)) });
      }
    }
    const u = now - b.t0, E = BRULAGE.embrasement, F = BRULAGE.flambee;
    // lueur rouge sur toute la région, qui monte puis retombe
    const fort = u < E ? u / E : u < E + F ? 1 : Math.max(0, 1 - (u - E - F) / BRULAGE.extinction);
    const lu = g.createRadialGradient(cx, cy, 0, cx, cy, rayon * 0.9);
    lu.addColorStop(0, `rgba(255,110,30,${(0.30 * fort).toFixed(3)})`);
    lu.addColorStop(0.7, `rgba(200,60,15,${(0.16 * fort).toFixed(3)})`);
    lu.addColorStop(1, "rgba(160,40,10,0)");
    g.fillStyle = lu;
    g.beginPath();
    g.ellipse(cx, cy, rayon * 0.9, rayon * 0.7, 0, 0, Math.PI * 2);
    g.fill();
    // fumée noire qui s'élève dès la flambée et reste un peu après les flammes
    if (u > E * 0.5) fumeeCombat(g, cx, cy - 18, BRULAGE.fumee * (0.6 + 0.4 * Math.min(1, u / (E + F))), t, true, b.id * 13 + 5);
    // foyers : chacun s'allume quand le front du feu l'atteint (du centre vers le bord), puis s'éteint
    for (const [k, f] of b.foyers.entries()) {
      const allume = f.d * E;
      if (u < allume) continue;
      const monte = Math.min(1, (u - allume) / 0.35);
      const force = monte * (u < E + F ? 1 : Math.max(0, 1 - (u - E - F) / (BRULAGE.extinction * (0.7 + 0.3 * ((k * 0.37) % 1)))));
      if (force > 0.02) dessinerFeu(g, f.x, f.y, BRULAGE.taille * (0.7 + 0.3 * monte), t, b.id * 31 + k, force);
    }
  }
}
