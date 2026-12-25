/**
 * Fin d'un chantier sur la carte (audit de l'expérience du joueur, lot 2, Thomas, 2026-12-25) : un peu de poussière au
 * pied des murs, puis un reflet chaud qui monte sur le bâtiment neuf. Une seconde et demie, sans rien bloquer.
 */
import { FIN_CHANTIER } from "../data/recompenses";

type Ctx = CanvasRenderingContext2D;
/** Bâtiment fini : `nom` = son image peinte (null : rien de peint, on reste autour de x, y, l). */
export interface FinChantier { nom: string | null; x: number; y: number; l: number; t0: number }
export interface ImagePeinte { im: HTMLImageElement; x: number; y: number; w: number; h: number; /** Ce qui est vraiment peint, sans le vide autour. */ murs: { x: number; y: number; w: number; h: number } }

let bouffee: HTMLCanvasElement | null = null;
function poussiere(): HTMLCanvasElement {
  if (bouffee) return bouffee;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, "rgba(226,206,170,.85)");
  d.addColorStop(0.45, "rgba(205,182,144,.45)");
  d.addColorStop(1, "rgba(190,165,130,0)");
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  return (bouffee = c);
}

/** Le bâtiment repeint en lumière, à travers une bande claire qui monte (p de 0 à 1). */
let tampon: HTMLCanvasElement | null = null;
function reflet(g: Ctx, m: ImagePeinte, p: number, force: number): void {
  const L = Math.min(256, m.im.naturalWidth), H = Math.max(1, Math.round((L * m.im.naturalHeight) / m.im.naturalWidth));
  tampon ??= document.createElement("canvas");
  if (tampon.width !== L || tampon.height !== H) { tampon.width = L; tampon.height = H; }
  const x = tampon.getContext("2d")!;
  x.globalCompositeOperation = "source-over";
  x.clearRect(0, 0, L, H);
  x.drawImage(m.im, 0, 0, L, H);
  x.globalCompositeOperation = "source-in";
  const f = H / m.h, a = (m.murs.y - m.y) * f, b = m.murs.h * f;
  const c = a + b * (1.5 - 2 * p), e = b * 0.6;
  const d = x.createLinearGradient(0, c + e, L * 0.25, c - e);
  d.addColorStop(0, "rgba(255,186,90,.08)");
  d.addColorStop(0.5, "rgba(255,220,150,.8)");
  d.addColorStop(1, "rgba(255,196,96,0)");
  x.fillStyle = d;
  x.fillRect(0, 0, L, H);
  g.save();
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = force;
  g.drawImage(tampon, m.x, m.y, m.w, m.h);
  g.restore();
}

/** Dessine les fins de chantier en cours et rend celles qui continuent. */
export function dessinerFins(g: Ctx, fins: FinChantier[], t: number, image: (nom: string) => ImagePeinte | null): FinChantier[] {
  const reste = fins.filter((f) => t - f.t0 < FIN_CHANTIER && t >= f.t0 - 1);
  for (const f of reste) {
    const a = Math.max(0, t - f.t0);
    const m = f.nom ? image(f.nom) : null;
    const u = m?.murs;
    const cx = u ? u.x + u.w / 2 : f.x, bas = u ? u.y + u.h * 0.88 : f.y + f.l * 0.3, R = Math.max(20, Math.min(44, (u ? u.w * 1.6 : f.l) * 0.5));
    // lueur au sol, sous la poussière
    const lu = Math.sin(Math.min(1, a / FIN_CHANTIER) * Math.PI);
    g.save();
    g.translate(cx, bas);
    g.scale(1, 0.42);
    const h = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.5);
    h.addColorStop(0, `rgba(255,214,120,${0.4 * lu})`);
    h.addColorStop(1, "rgba(255,190,90,0)");
    g.globalCompositeOperation = "lighter";
    g.fillStyle = h;
    g.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3);
    g.restore();
    if (m && a > 0.25) { const p = Math.min(1, (a - 0.25) / 1.05); reflet(g, m, p, Math.min(1, (1 - p) * 4)); }
    // poussière : quatorze bouffées qui s'écartent du pied et retombent
    const q = Math.min(1, a / 1.1);
    if (q < 1) {
      g.save();
      const s = poussiere();
      for (let i = 0; i < 14; i++) {
        const an = (i / 14) * Math.PI * 2 + (i % 2) * 0.3, d = R * (0.5 + 0.75 * (1 - (1 - q) ** 3) * (0.8 + ((i * 7) % 5) * 0.08));
        const r = R * (0.2 + 0.26 * q) * (0.8 + ((i * 11) % 4) * 0.15);
        g.globalAlpha = 0.9 * (1 - q) ** 1.3;
        g.drawImage(s, cx + Math.cos(an) * d - r, bas + Math.sin(an) * d * 0.4 - r - R * 0.22 * q, r * 2, r * 2);
      }
      g.restore();
    }
  }
  return reste;
}
