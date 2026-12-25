/**
 * D119 (Thomas, 2026-12-25 18 h 00 : « une pastille ? Similaire au '!' des événements, une fois la tuile explorée », puis
 * « Violet ok ») : losange violet et « ? » crème posé sur la région d'un lieu secret découvert, tant que son choix n'est
 * pas fait. Rien ne presse : pas de compte à rebours, et la fenêtre ne s'ouvre que si le joueur touche la pastille.
 */
const R = 26;
/** Rayon du toucher, en px d'écran : le même que celui du losange rouge. */
export const TOUCHER_SECRET = 30;

/** La pastille est posée un peu au-dessus du centre : le reste de la région se touche comme avant. */
export function posSecret([x, y]: [number, number], zoom: number): [number, number] {
  return [x, y - 30 * Math.min(1.6, Math.max(0.8, zoom))];
}

export function dessinerSecret(g: CanvasRenderingContext2D, [x, y0]: [number, number], t: number): void {
  const losange = (r: number) => { g.beginPath(); g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); };
  const peindre = (r: number, fond: string, bord: string) => { losange(r); g.fillStyle = fond; g.fill(); g.shadowBlur = 0; g.lineWidth = 2; g.strokeStyle = bord; g.stroke(); };
  g.save();
  g.translate(x, y0 + 3 * Math.sin(t * 1.7 + x * 0.01));
  g.rotate(((4 * Math.PI) / 180) * Math.sin(t * 2.4 + x * 0.01));
  g.shadowColor = "rgba(0,0,0,.55)";
  g.shadowBlur = 8;
  peindre(R, "#9B74D6", "#16141E");
  peindre(R - 6, "#4A2A78", "#2A1648");
  g.fillStyle = "#F4ECD6";
  g.font = "bold 22px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("?", 0, 1);
  g.restore();
}
