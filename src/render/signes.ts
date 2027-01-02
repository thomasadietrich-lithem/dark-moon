/**
 * Petits signes écrits par-dessus la carte, en pixels d'écran : la raison d'un refus près du doigt (D460, n° 1) et la
 * bannière « Attaque surprise ! » (C551). Ils ne restent jamais : 2,5 et 4,5 secondes.
 */
import { tr } from "../i18n/i18n";

export const REFUS_S = 2.5;
export const SURPRISE_S = 4.5;
/** Encombrement de la bannière à l'écran : demi-largeur, demi-hauteur, et hauteur au-dessus du centre de sa région. */
export const SURPRISE_BOITE = { l: 78, h: 16, haut: 70 };
interface Cadre { rx: number; ry: number; rw: number; rh: number }

/** Coupe un texte en deux lignes de longueur proche quand il dépasse `max` pixels. */
export function couper(texte: string, max: number, mesure: (t: string) => number): string[] {
  if (mesure(texte) <= max) return [texte];
  const mots = texte.split(" ");
  let mieux = [texte], long = Infinity;
  for (let i = 1; i < mots.length; i++) {
    const l = [mots.slice(0, i).join(" "), mots.slice(i).join(" ")], m = Math.max(...l.map(mesure));
    if (m < long) { long = m; mieux = l; }
  }
  return mieux;
}

/** Dessine la raison d'un refus ; `age` en secondes ; `pris` : un signe du jeu occupe déjà cet endroit. */
export function dessinerRefusDit(g: CanvasRenderingContext2D, texte: string, fx: number, fy: number, age: number, c: Cadre, pris: (x: number, y: number, dl: number, dh: number) => boolean): void {
  g.save();
  g.globalAlpha = Math.max(0, Math.min(1, 0.3 + age / 0.15, (REFUS_S - age) / 0.4));
  g.font = "14px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const lignes = couper(texte, Math.min(360, c.rw - 260), (t) => g.measureText(t).width);
  const l = Math.max(...lignes.map((t) => g.measureText(t).width)) + 42, h = 10 + 18 * lignes.length;
  const x = Math.max(c.rx + l / 2 + 8, Math.min(c.rx + c.rw - l / 2 - 8, fx));
  const haut = fy - 30 - h / 2, bas = fy + 30 + h / 2;
  const y = (haut - h / 2 > c.ry + 60 && !pris(x, haut, l / 2, h / 2)) || bas + h / 2 > c.ry + c.rh - 62 ? haut : bas;
  g.fillStyle = "rgba(14,12,24,.86)";
  g.beginPath();
  g.roundRect(x - l / 2, y - h / 2, l, h, 7);
  g.fill();
  const cx = x - l / 2 + 16;
  g.strokeStyle = "#e8483a";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, y, 6.5, 0, Math.PI * 2);
  g.moveTo(cx - 4.5, y - 4.5);
  g.lineTo(cx + 4.5, y + 4.5);
  g.stroke();
  g.fillStyle = "#f2ecdc";
  lignes.forEach((t, i) => g.fillText(t, x + 11, y + 18 * (i - (lignes.length - 1) / 2)));
  g.restore();
}

/** Bannière « Attaque surprise ! » au-dessus du centre (cx, cy) de la région attaquée. */
export function dessinerSurprise(g: CanvasRenderingContext2D, cx: number, cy: number, age: number): void {
  const k = age / SURPRISE_S;
  const y = cy - SURPRISE_BOITE.haut - (k < 0.08 ? (1 - k / 0.08) * 12 : 0);
  g.save();
  g.globalAlpha = Math.max(0, k < 0.08 ? k / 0.08 : k > 0.8 ? (1 - k) / 0.2 : 1);
  g.font = "bold 17px Georgia, serif";
  // D139 (Thomas, 2026-12-26 : « enlève le x1.5 dans le texte (pas l'effet) »)
  const t = tr("Attaque surprise !"), l = g.measureText(t).width + 20, h = 30;
  g.fillStyle = "rgba(110,16,14,0.92)";
  g.strokeStyle = "rgba(255,190,150,0.9)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(cx - l / 2, y - h / 2, l, h, 6);
  g.fill();
  g.stroke();
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillStyle = "#fff2e6";
  g.fillText(t, cx, y + 1);
  g.restore();
}
