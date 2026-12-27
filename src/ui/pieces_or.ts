/**
 * D211 (Thomas, 2026-12-27 14 h 50 : « Parfait les pièces ») : pièces d'or qui volent en tournant sur elles-mêmes
 * (sprite de 16 images d'un tour complet, fil PICTOS : assets/src/piece_or/vol.js). Chaque pièce tourne à sa vitesse,
 * bascule, ondule autour d'une courbe en cloche et rebondit un peu à l'arrivée ; le hasard est fixé par l'indice.
 * D211 bis (Thomas, 15 h 03 : « Pour la réalisation des objectifs, utilise les nouvelles pièces qui sautent vers le
 * haut avant d'arriver dans le widget ») : option « saut ».
 */
declare const __PIECE_OR__: string;

export interface OptionsPieces {
  /** Durée d'une pièce (s). */
  duree?: number;
  /** Écart entre deux départs (s). */
  decalage?: number;
  /** Taille à l'écran (px). */
  taille?: number;
  /** Attente avant la première pièce (s). */
  delai?: number;
  /** Les pièces sautent d'abord vers le haut, puis retombent vers leur but (objectifs). */
  saut?: boolean;
  /** Appelé quand la dernière pièce arrive. */
  fin?: () => void;
}

const h = (i: number, k: number): number => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

export function volerPieces(x0: number, y0: number, x1: number, y1: number, n: number, opt: OptionsPieces = {}): void {
  if (n <= 0) { opt.fin?.(); return; }
  const T = opt.duree ?? (opt.saut ? 1.35 : 1.15), PAS = opt.decalage ?? 0.07, TAILLE = opt.taille ?? 22;
  interface Piece { e: HTMLDivElement; sx: number; sy: number; haut: number; cote: number; tours: number; sens: number;
    bascule: number; fb: number; ph: number; bond: number; bx: number; t0: number }
  const ps: Piece[] = [];
  for (let i = 0; i < n; i++) {
    const e = document.createElement("div");
    e.style.cssText = `position:fixed;left:0;top:0;width:${TAILLE}px;height:${TAILLE}px;margin:${-TAILLE / 2}px 0 0 ${-TAILLE / 2}px;pointer-events:none;z-index:60;background:url(${__PIECE_OR__}) 0 0/${TAILLE * 16}px ${TAILLE}px;filter:drop-shadow(0 0 4px rgba(255,210,110,.85)) drop-shadow(0 2px 2px rgba(0,0,0,.5));opacity:0;will-change:transform`;
    document.body.appendChild(e);
    ps.push({
      e, sx: x0 + (h(i, 1) - 0.5) * 46, sy: y0 + (h(i, 2) - 0.5) * 20, haut: 55 + h(i, 3) * 55, cote: (h(i, 4) - 0.5) * 90,
      tours: 1.6 + h(i, 5) * 1.8, sens: h(i, 6) > 0.5 ? 1 : -1, bascule: 18 + h(i, 7) * 22, fb: 5 + h(i, 8) * 5, ph: h(i, 9) * 6.28,
      bond: 60 + h(i, 10) * 40, bx: (h(i, 11) - 0.5) * 50, t0: i * PAS,
    });
  }
  let finie = false;
  const pose = (t: number): boolean => {
    let vivant = false;
    for (const p of ps) {
      const u = (t - p.t0) / T;
      if (u < 0) { vivant = true; continue; }
      if (u > 1.12) { p.e.style.opacity = "0"; continue; }
      vivant = true;
      let x: number, y: number, e: number;
      if (opt.saut) {
        // saut vers le haut (premier quart), puis retombée en cloche vers le but
        const s = Math.min(1, u / 0.28), mont = Math.sin((s * Math.PI) / 2);
        const v = Math.max(0, Math.min(1, (u - 0.22) / 0.78));
        e = v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
        const hx = p.sx + p.bx * mont, hy = p.sy - p.bond * mont;
        x = hx + (x1 - hx) * e + Math.sin(Math.PI * e) * p.cote * 0.3 + Math.sin(u * 9 + p.ph) * 3 * (1 - e);
        y = hy + (y1 - hy) * e - Math.sin(Math.PI * e) * p.haut * 0.35 + Math.cos(u * 11 + p.ph) * 3 * (1 - e);
      } else {
        const v = Math.min(1, u);
        e = v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
        // saut de départ, courbe en cloche, petit écart de côté qui ondule
        const saut = Math.min(1, u / 0.18), sautY = -18 * Math.sin((saut * Math.PI) / 2) * (1 - e);
        x = p.sx + (x1 - p.sx) * e + Math.sin(Math.PI * e) * p.cote * 0.5 + Math.sin(u * 9 + p.ph) * 4 * (1 - e);
        y = p.sy + (y1 - p.sy) * e - Math.sin(Math.PI * e) * p.haut + sautY + Math.cos(u * 11 + p.ph) * 3 * (1 - e);
      }
      const img = Math.floor((((u * p.tours * 16 * p.sens) % 16) + 16) % 16);
      const rot = Math.sin(u * p.fb + p.ph) * p.bascule * (1 - 0.7 * e);
      const arr = u > 1 ? 1 + 0.25 * Math.sin(((u - 1) / 0.12) * Math.PI) : 1;
      const sc = (0.75 + 0.35 * Math.sin((Math.min(1, u * 3) * Math.PI) / 2)) * (1 - 0.25 * e) * arr;
      p.e.style.backgroundPositionX = String(-img * TAILLE) + "px";
      p.e.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${sc})`;
      p.e.style.opacity = u < 0.06 ? String(u / 0.06) : u > 1 ? String(1 - (u - 1) / 0.12) : "1";
    }
    const derniere = ps[ps.length - 1];
    if (!finie && (t - derniere.t0) / T >= 1) { finie = true; opt.fin?.(); }
    return vivant;
  };
  const lancer = (): void => {
    const debut = performance.now();
    const boucle = (): void => {
      if (pose((performance.now() - debut) / 1000)) requestAnimationFrame(boucle);
      else { ps.forEach((p) => p.e.remove()); if (!finie) { finie = true; opt.fin?.(); } }
    };
    requestAnimationFrame(boucle);
  };
  if (opt.delai && opt.delai > 0) setTimeout(lancer, opt.delai * 1000);
  else lancer();
}
