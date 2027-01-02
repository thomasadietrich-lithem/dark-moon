/** Campagne 2 : les malades qui dansent sans pouvoir s'arrêter, et la flèche qui montre où ils vont partir. */
import { dessinerPiste } from "./piste";

const HABITS = ["#a08a5a", "#8a3e34", "#4a5a78", "#7a5a3a", "#5d6b4a", "#6a4a6a"];

export function dessinerMarche(g: CanvasRenderingContext2D, x: number, y: number, t: number, zoom: number, texte: string, vers?: [number, number]): void {
  const k = 1.5 + 0.9 * Math.min(2, zoom);
  if (vers) {
    const dx = vers[0] - x, dy = vers[1] - y, L = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), d0 = 16 * k, d1 = Math.max(d0 + 14 * k, L * 0.62);
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.strokeStyle = g.fillStyle = "rgba(255,222,130,.95)";
    g.shadowColor = "rgba(20,12,4,.8)";
    g.shadowBlur = 6;
    g.lineWidth = 2.4 * k;
    g.setLineDash([5 * k, 3 * k]);
    g.lineDashOffset = -t * 9 * k;
    g.beginPath(); g.moveTo(d0, 0); g.lineTo(d1, 0); g.stroke();
    g.beginPath(); g.moveTo(d1 + 9 * k, 0); g.lineTo(d1, -5 * k); g.lineTo(d1, 5 * k); g.closePath(); g.fill();
    g.restore();
  }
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
