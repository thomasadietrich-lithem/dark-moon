/** Campagne 2 : les feux du garde de Corvaux, et de quel côté chaque nombre prévient. */
import { dessinerPiste } from "./piste";

function flamme(g: CanvasRenderingContext2D, x: number, y: number, h: number, t: number, i: number): void {
  const s = 1 + Math.sin(t * 7 + i * 2.1) * 0.08, b = Math.sin(t * 4 + i * 1.3) * h * 0.06;
  const goutte = (k: number, c: string): void => {
    const H = h * k * s, W = h * 0.3 * k;
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x + b, y - H);
    g.bezierCurveTo(x + W * 1.1, y - H * 0.5, x + W, y, x, y);
    g.bezierCurveTo(x - W, y, x - W * 1.1, y - H * 0.5, x + b, y - H);
    g.fill();
  };
  const halo = g.createRadialGradient(x, y - h * 0.4, 0, x, y - h * 0.4, h);
  halo.addColorStop(0, "rgba(255,170,60,.5)");
  halo.addColorStop(1, "rgba(255,170,60,0)");
  g.fillStyle = halo;
  g.beginPath(); g.arc(x, y - h * 0.4, h, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#3a2416";
  g.fillRect(x - h * 0.3, y - 2, h * 0.6, 4);
  goutte(1, "#f08a24");
  goutte(0.55, "#ffe08a");
}

export function dessinerFeux(g: CanvasRenderingContext2D, x: number, y: number, n: number, t: number, texte: string, cotes: { x: number; y: number; texte: string }[]): void {
  g.save();
  const e = 24;
  for (let i = 0; i < n; i++) flamme(g, x + (i - (n - 1) / 2) * e, y, 30, t, i);
  g.restore();
  dessinerPiste(g, [...cotes.map((c) => ({ ...c, fraiche: false })), { x, y: y + 20, texte, fraiche: true }]);
}
