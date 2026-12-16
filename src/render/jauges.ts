/**
 * Jauges circulaires des chantiers (v0.0.10) : un anneau autour du picto du chantier, qui se remplit avec le temps
 * (découvrir une case = 3 mois, construire le niveau 1 = 1 mois, 2 = 2 mois, 3 = 3 mois). Dessinées en pixels
 * d'écran, par-dessus la carte et le brouillard, avec le temps restant dessous.
 */
import type { Chantier } from "../core/jeu";
import { picto } from "./pictos";
import { duree } from "../ui/radial";

export function dessinerJauge(g: CanvasRenderingContext2D, c: Chantier, kind: string, x: number, y: number, p: number, jour: number, _t: number): void {
  const r = 21;
  g.save();
  g.beginPath();
  g.arc(x, y, r + 5, 0, Math.PI * 2);
  g.fillStyle = "rgba(14,12,24,0.72)";
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = "rgba(242,236,220,0.18)";
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  const coul = c.type === "decouverte" ? "rgba(170,200,255,0.95)" : c.type === "prise" ? "rgba(150,230,130,0.95)" : "rgba(255,214,120,0.95)";
  g.strokeStyle = coul;
  g.lineCap = "round";
  g.beginPath();
  g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.01, p));
  g.stroke();
  // petite lueur qui court au bout de l'arc
  const a = -Math.PI / 2 + Math.PI * 2 * p;
  g.beginPath();
  g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 3, 0, Math.PI * 2);
  g.fillStyle = coul;
  g.fill();
  picto(g, kind, x, y, 11, 1);
  // exploration : la durée n'est pas affichée (Thomas, 2026-12-16)
  if (c.type === "decouverte") return g.restore();
  const reste = Math.max(0, c.debut + c.duree - jour);
  g.font = "11px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "top";
  g.fillStyle = "rgba(8,6,16,0.8)";
  g.fillText(duree(Math.ceil(reste)), x + 1, y + r + 8);
  g.fillStyle = "#f6eedc";
  g.fillText(duree(Math.ceil(reste)), x, y + r + 7);
  g.restore();
}
