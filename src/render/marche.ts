/** Campagne 2 : les malades qui dansent sans pouvoir s'arrêter, et la flèche qui montre où ils vont partir. */
import { dessinerPiste } from "./piste";

const HABITS = ["#a08a5a", "#8a3e34", "#4a5a78", "#7a5a3a", "#5d6b4a", "#6a4a6a"];

function fleche(g: CanvasRenderingContext2D, x: number, y: number, t: number, k: number, vers: [number, number], couleur = "rgba(255,222,130,.95)"): void {
  const dx = vers[0] - x, dy = vers[1] - y, L = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), d0 = 16 * k, d1 = Math.max(d0 + 14 * k, L * 0.62);
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.strokeStyle = g.fillStyle = couleur;
  g.shadowColor = "rgba(20,12,4,.8)";
  g.shadowBlur = 6;
  g.lineWidth = 2.4 * k;
  g.setLineDash([5 * k, 3 * k]);
  g.lineDashOffset = -t * 9 * k;
  g.beginPath(); g.moveTo(d0, 0); g.lineTo(d1, 0); g.stroke();
  g.beginPath(); g.moveTo(d1 + 9 * k, 0); g.lineTo(d1, -5 * k); g.lineTo(d1, 5 * k); g.closePath(); g.fill();
  g.restore();
}

export function dessinerMarche(g: CanvasRenderingContext2D, x: number, y: number, t: number, zoom: number, texte: string, vers?: [number, number]): void {
  const k = 1.5 + 0.9 * Math.min(2, zoom);
  if (vers) fleche(g, x, y, t, k, vers);
  for (let i = 0; i < 9; i++) {
    // une ronde : chacun tourne, saute et lève les bras à son rythme
    const a = (i / 9) * Math.PI * 2 + t * 0.7, r = (i % 2 ? 9.5 : 12) * k, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.55;
    const saut = Math.abs(Math.sin(t * 5 + i * 1.7)) * 1.6 * k, bras = Math.sin(t * 6 + i * 2.3) * 0.8 * k;
    g.fillStyle = "rgba(10,8,6,.4)";
    g.beginPath(); g.ellipse(px, py, 1.9 * k, 0.8 * k, 0, 0, Math.PI * 2); g.fill();
    const h = py - saut;
    g.strokeStyle = "#e6c7a0";
    g.lineWidth = 0.6 * k;
    g.beginPath();
    g.moveTo(px - 0.9 * k, h - 3.2 * k); g.lineTo(px - 2.3 * k, h - 5 * k + bras);
    g.moveTo(px + 0.9 * k, h - 3.2 * k); g.lineTo(px + 2.3 * k, h - 5 * k - bras);
    g.stroke();
    g.fillStyle = HABITS[i % HABITS.length];
    g.beginPath(); g.ellipse(px, h - 2.1 * k, 1.35 * k, 2 * k, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e6c7a0";
    g.beginPath(); g.arc(px, h - 4.9 * k, 0.95 * k, 0, Math.PI * 2); g.fill();
  }
  dessinerPiste(g, [{ x, y: y + 15 * k, texte, fraiche: true }]);
}

/** Campagne 2, « La maison à l'écart » : la foule en colère, une torche pour trois, tournée vers où elle va. Autant de personnes que d'habitants encore là. */
export function dessinerFoule(g: CanvasRenderingContext2D, x: number, y: number, t: number, zoom: number, n: number, texte: string, vers?: [number, number], marche = false): void {
  const k = 1.5 + 0.9 * Math.min(2, zoom);
  if (vers) fleche(g, x, y, t, k, vers, "rgba(255,140,90,.95)");
  for (let i = 0; i < n; i++) {
    const rang = Math.floor(i / 6), px = x + ((i % 6) - 2.5) * 4.6 * k + (rang % 2) * 2.2 * k, py = y + (rang - 1) * 5 * k + 11 * k;
    const h = py - Math.abs(Math.sin(t * (marche ? 7 : 2.4) + i * 1.3)) * (marche ? 1 : 0.5) * k, poing = Math.sin(t * 4 + i * 2.1) * 0.9 * k;
    g.fillStyle = "rgba(10,8,6,.4)";
    g.beginPath(); g.ellipse(px, py, 1.9 * k, 0.8 * k, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#e6c7a0";
    g.lineWidth = 0.6 * k;
    g.beginPath(); g.moveTo(px + 0.9 * k, h - 3.2 * k); g.lineTo(px + 2 * k, h - 5.6 * k - poing); g.stroke();
    if (i % 3 === 0) {
      g.strokeStyle = "#6b4a2c";
      g.beginPath(); g.moveTo(px + 2 * k, h - 5 * k - poing); g.lineTo(px + 2 * k, h - 8 * k - poing); g.stroke();
      const f = 1 + 0.25 * Math.sin(t * 11 + i);
      g.fillStyle = "#ff9a3c";
      g.beginPath(); g.ellipse(px + 2 * k, h - 9 * k - poing, 1 * k, 1.6 * k * f, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffe08a";
      g.beginPath(); g.ellipse(px + 2 * k, h - 8.7 * k - poing, 0.5 * k, 0.9 * k * f, 0, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = HABITS[i % HABITS.length];
    g.beginPath(); g.ellipse(px, h - 2.1 * k, 1.35 * k, 2 * k, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e6c7a0";
    g.beginPath(); g.arc(px, h - 4.9 * k, 0.95 * k, 0, Math.PI * 2); g.fill();
  }
  dessinerPiste(g, [{ x, y: y + 27 * k, texte, fraiche: true }]);
}
