/** Campagne 2, « La racine » : où est le mal, la route qu'il va prendre, et les routes que le joueur a fermées. */
import { dessinerPiste, type TraceDessinee } from "./piste";

export interface RouteDessinee { /** De la région malade vers la suivante, en points d'écran. */ de: [number, number]; vers: [number, number]; etat: "ouverte" | "annoncee" | "fermee" }

const MAL = "#cbd83a", OR = "#ffe08a", NUIT = "rgba(14,12,24,.85)";

function croix(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  for (const [c, l] of [[NUIT, 9], [OR, 5]] as const) {
    g.strokeStyle = c; g.lineWidth = l;
    g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke();
  }
}
function fleche(g: CanvasRenderingContext2D, a: [number, number], b: [number, number], t: number): void {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  const p = (k: number): [number, number] => [a[0] + u[0] * d * k, a[1] + u[1] * d * k], de = p(0.28), vers = p(0.76);
  for (const [c, l] of [[NUIT, 9], [MAL, 5]] as const) {
    g.strokeStyle = c; g.lineWidth = l;
    g.setLineDash([12, 8]); g.lineDashOffset = -t * 24;
    g.beginPath(); g.moveTo(...de); g.lineTo(...vers); g.stroke();
  }
  g.setLineDash([]);
  g.fillStyle = MAL; g.strokeStyle = NUIT; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(vers[0] + u[0] * 16, vers[1] + u[1] * 16);
  g.lineTo(vers[0] - u[1] * 11, vers[1] + u[0] * 11);
  g.lineTo(vers[0] + u[1] * 11, vers[1] - u[0] * 11);
  g.closePath(); g.fill(); g.stroke();
}

export function dessinerRoutesMal(g: CanvasRenderingContext2D, routes: RouteDessinee[], malades: [number, number][], textes: TraceDessinee[], t: number): void {
  g.save();
  g.lineCap = "round";
  for (const [x, y] of malades) {
    g.fillStyle = "rgba(180,196,40,.22)"; g.strokeStyle = MAL; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, 26 + Math.sin(t * 3) * 2, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  for (const r of routes) {
    const x = (r.de[0] + r.vers[0]) / 2, y = (r.de[1] + r.vers[1]) / 2;
    if (r.etat === "annoncee") fleche(g, r.de, r.vers, t);
    if (r.etat === "fermee") { croix(g, x, y, 11); continue; }
    // route ouverte : une pastille à toucher pour la fermer
    g.fillStyle = NUIT; g.strokeStyle = r.etat === "annoncee" ? OR : "rgba(255,224,138,.6)"; g.lineWidth = r.etat === "annoncee" ? 3 : 2;
    g.beginPath(); g.arc(x, y, r.etat === "annoncee" ? 13 + Math.sin(t * 5) * 1.5 : 9, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  g.restore();
  dessinerPiste(g, textes);
}
