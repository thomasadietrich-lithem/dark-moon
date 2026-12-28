/**
 * Jauges circulaires des chantiers (v0.0.10) : un anneau autour du picto du chantier, qui se remplit avec le temps
 * (découvrir une case = 3 mois, construire le niveau 1 = 1 mois, 2 = 2 mois, 3 = 3 mois). Dessinées en pixels
 * d'écran, par-dessus la carte et le brouillard, avec le temps restant dessous.
 */
import type { Chantier } from "../core/jeu";
import { picto } from "./pictos";

export function dessinerJauge(g: CanvasRenderingContext2D, c: Chantier, kind: string, x: number, y: number, p: number, _jour: number, t: number, pause = false, arret?: string): void {
  const r = 20;
  g.save();
  // en pause, la roue clignote doucement (Thomas, 2026-12-16)
  if (pause) g.globalAlpha = 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(t * 3));
  // pastille dans la charte des widgets : fond sombre, fin liseré doré
  g.beginPath();
  g.arc(x, y, r + 6, 0, Math.PI * 2);
  g.fillStyle = "rgba(14,12,24,0.78)";
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = "rgba(255,214,120,0.4)";
  g.stroke();
  // graduations : 12 crans, comme un cadran
  g.strokeStyle = "rgba(242,236,220,0.22)";
  g.lineWidth = 1;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 - Math.PI / 2;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * (r - 3.5), y + Math.sin(a) * (r - 3.5));
    g.lineTo(x + Math.cos(a) * (r + 3.5), y + Math.sin(a) * (r + 3.5));
    g.stroke();
  }
  g.lineWidth = 3;
  g.strokeStyle = "rgba(242,236,220,0.12)";
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  // ennemi (siège, corruption) et feu : la même roue, en rouge ou en orange (Thomas, 2026-12-17 : « utilise le même
  // timer standard plutôt que le petit timer violet ou rouge »)
  const ty = c.type as string;
  const [c1, c2] = ty === "decouverte" ? ["#7d9be0", "#cfe0ff"] : ty === "prise" ? ["#6fbf5a", "#c8f0b0"] : ty === "ennemi" ? ["#9b2a1e", "#ff8a6a"] : ty === "feu" ? ["#c2561a", "#ffb35a"] : ["#c9983e", "#ffe09a"];
  const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * p;
  if (p > 0.002) {
    const gr = g.createConicGradient ? g.createConicGradient(a0, x, y) : null;
    if (gr) {
      gr.addColorStop(0, c1);
      gr.addColorStop(Math.max(0.01, p), c2);
      gr.addColorStop(Math.min(1, p + 0.001), c1);
    }
    g.strokeStyle = gr ?? c2;
    g.lineCap = "round";
    g.shadowColor = c2;
    g.shadowBlur = 6;
    g.beginPath();
    g.arc(x, y, r, a0, a1);
    g.stroke();
    g.shadowBlur = 0;
  }
  // tête lumineuse au bout de l'arc
  const hx = x + Math.cos(a1) * r, hy = y + Math.sin(a1) * r;
  const halo = g.createRadialGradient(hx, hy, 0, hx, hy, 7);
  halo.addColorStop(0, "rgba(255,255,255,0.95)");
  halo.addColorStop(0.35, c2);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = halo;
  g.beginPath();
  g.arc(hx, hy, 7, 0, Math.PI * 2);
  g.fill();
  // C265 (Thomas, 2026-12-19 15 h 43) : chantier de stockage = la pastille du Stockage (entrepôt à poulie), en couleur
  picto(g, kind, x, y, 11, 1, kind === "caisse" ? "couleur" : undefined);
  // jamais de durée sous la jauge (Thomas, 2026-12-16)
  g.restore();
  // D255 (Thomas, 2026-12-28 : « Construction en pause car isolé clignote. Il faudrait un… ») : chantier arrêté pour une
  // raison du jeu (région isolée) : signe de pause fixe sur la jauge et la raison en quelques mots dessous
  if (arret) {
    const bx = x - r * 0.78, by = y - r * 0.78; // en haut à gauche : la croix d'annulation est en haut à droite
    g.save();
    g.beginPath();
    g.arc(bx, by, 9, 0, Math.PI * 2);
    g.fillStyle = "rgba(14,12,24,0.95)";
    g.fill();
    g.lineWidth = 1.2;
    g.strokeStyle = "rgba(255,214,120,0.9)";
    g.stroke();
    g.fillStyle = "#ffd678";
    g.fillRect(bx - 3.6, by - 4, 2.6, 8);
    g.fillRect(bx + 1, by - 4, 2.6, 8);
    g.font = `700 ${11}px Georgia, serif`;
    const w = g.measureText(arret).width + 16, h = 18, ly = y + r + 14;
    g.fillStyle = "rgba(14,12,24,0.9)";
    g.beginPath();
    g.roundRect(x - w / 2, ly - h / 2, w, h, h / 2);
    g.fill();
    g.strokeStyle = "rgba(255,214,120,0.55)";
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = "#f2ecdc";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(arret, x, ly + 0.5);
    g.restore();
  }
  // petite croix d'annulation : exploration, revendication, et aussi construction et escouade (Thomas, 2026-12-17)
  if (c.type === "decouverte" || c.type === "prise" || c.type === "construction" || c.type === "escouade") {
    const [cx, cy] = croixJauge(x, y);
    g.globalAlpha = 1;
    g.beginPath();
    g.arc(cx, cy, 8, 0, Math.PI * 2);
    g.fillStyle = "rgba(14,12,24,0.9)";
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = "rgba(255,214,120,0.55)";
    g.stroke();
    g.lineWidth = 1.6;
    g.strokeStyle = "#f2ecdc";
    g.beginPath();
    g.moveTo(cx - 3, cy - 3); g.lineTo(cx + 3, cy + 3);
    g.moveTo(cx + 3, cy - 3); g.lineTo(cx - 3, cy + 3);
    g.stroke();
  }

}

/** Position (écran) de la croix d'annulation d'une jauge centrée en x, y. */
export function croixJauge(x: number, y: number): [number, number] {
  return [x + 19, y - 19];
}
