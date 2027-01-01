/** Familles malades enfuies : leur charrette et un nom dessous ; sous la brume, seules leurs traces se voient. */
declare const __CHARRETTE__: string;
import { dessinerPiste } from "./piste";

export interface FamilleDessinee { x: number; y: number; texte: string; cachee: boolean; gauche: boolean; marche: boolean }
let im: HTMLImageElement | null = null;

export function dessinerFamilles(g: CanvasRenderingContext2D, l: FamilleDessinee[], t: number, zoom: number): void {
  if (!im) { im = new Image(); im.src = __CHARRETTE__; }
  const W = 30 + 8 * Math.min(2, zoom), H = im.naturalWidth ? (W * im.naturalHeight) / im.naturalWidth : 0;
  for (const f of l) if (!f.cachee && H) {
    g.save();
    g.fillStyle = "rgba(0,0,0,.4)";
    g.beginPath();
    g.ellipse(f.x, f.y - 2, W * 0.42, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.translate(f.x, f.y - (f.marche ? Math.abs(Math.sin(t * 6)) * 1.5 : 0));
    if (f.gauche) g.scale(-1, 1);
    g.drawImage(im, -W / 2, -H, W, H);
    g.restore();
  }
  dessinerPiste(g, l.map((f) => ({ x: f.x, y: f.y + (f.cachee ? 0 : 17), texte: f.texte, fraiche: true })));
}
