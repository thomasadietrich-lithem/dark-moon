/**
 * Météo des saisons : feuilles mortes en automne, neige en hiver, pétales au printemps ; teinte de l'écran
 * (plus rouge-orangé en automne, plus froid et gris en hiver, plus vif au printemps). Les quantités suivent
 * les poids des saisons, donc les transitions sont progressives. Le hasard passe par Rng.
 */
import { Rng } from "../core/rng";
import type { Saison } from "../core/calendrier";

const MW = 1280;
const MH = 720;

interface Particle { kind: "feuille" | "neige" | "petale"; x: number; y: number; vx: number; vy: number; rot: number; spin: number; size: number; color: string; phase: number }

const FEUILLES = ["#a8501e", "#c27a2a", "#8c3422", "#d0a040", "#7a5428"];
const PETALES = ["#f0d4e4", "#ffffff", "#f4e2a0", "#e8b8d0"];

export class Meteo {
  private parts: Particle[] = [];
  private acc = 0;

  constructor(private rng: Rng) {}

  update(dt: number, p: Record<Saison, number>, vx: number, vy: number): void {
    const rate = p.hiver * 90 + p.automne * 9 + p.printemps * 6;      // particules par seconde
    this.acc += rate * dt;
    while (this.acc >= 1 && this.parts.length < 420) {
      this.acc -= 1;
      const r = this.rng.next() * (p.hiver * 90 + p.automne * 9 + p.printemps * 6);
      const kind = r < p.hiver * 90 ? "neige" : r < p.hiver * 90 + p.automne * 9 ? "feuille" : "petale";
      this.parts.push(this.spawn(kind));
    }
    if (this.acc > 1) this.acc = 0;
    for (const q of this.parts) {
      q.phase += dt;
      const sway = Math.sin(q.phase * (q.kind === "neige" ? 1.3 : 2.1)) * (q.kind === "neige" ? 8 : 22);
      // les flocons et les feuilles sont « plus près » que le sol : ils glissent un peu à l'opposé de la caméra
      q.x += (q.vx + sway) * dt - vx * dt * 0.25;
      q.y += q.vy * dt - vy * dt * 0.25;
      q.rot += q.spin * dt;
    }
    // une particule d'une saison finie s'efface peu à peu (pas de neige qui traîne en été)
    const w = (q: Particle) => (q.kind === "neige" ? p.hiver : q.kind === "feuille" ? p.automne : p.printemps);
    this.parts = this.parts.filter((q) => q.y < MH + 20 && q.x > -40 && q.x < MW + 40 && (w(q) > 0.02 || this.rng.next() > dt * 2.5));
  }

  private spawn(kind: Particle["kind"]): Particle {
    const g = this.rng;
    const neige = kind === "neige";
    return {
      kind,
      x: g.next() * (MW + 200) - 100,
      y: -10 - g.next() * 40,
      vx: neige ? 6 + g.next() * 10 : 18 + g.next() * 22,
      vy: neige ? 24 + g.next() * 26 : 26 + g.next() * 20,
      rot: g.next() * 6.28,
      spin: (g.next() - 0.5) * 5,
      size: neige ? 0.8 + g.next() * 1.4 : 2 + g.next() * 1.6,
      color: kind === "feuille" ? FEUILLES[g.int(0, FEUILLES.length - 1)] : kind === "petale" ? PETALES[g.int(0, PETALES.length - 1)] : "#ffffff",
      phase: g.next() * 6,
    };
  }

  /** Teinte de l'écran selon la saison (au-dessus de la carte et des nuages). */
  teinte(g: CanvasRenderingContext2D, p: Record<Saison, number>): void {
    if (p.automne > 0.01) {
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = `rgba(255,110,30,${(0.34 * p.automne).toFixed(3)})`;
      g.fillRect(0, 0, MW, MH);
    }
    if (p.hiver > 0.01) {
      g.globalCompositeOperation = "saturation";
      g.fillStyle = `rgba(128,128,128,${(0.45 * p.hiver).toFixed(3)})`;
      g.fillRect(0, 0, MW, MH);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = `rgba(150,166,200,${(0.16 * p.hiver).toFixed(3)})`;
      g.fillRect(0, 0, MW, MH);
    }
    if (p.printemps > 0.01) {
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = `rgba(255,236,190,${(0.3 * p.printemps).toFixed(3)})`;
      g.fillRect(0, 0, MW, MH);
    }
    g.globalCompositeOperation = "source-over";
  }

  draw(g: CanvasRenderingContext2D): void {
    for (const q of this.parts) {
      if (q.kind === "neige") {
        g.fillStyle = "rgba(255,255,255,0.85)";
        g.beginPath();
        g.arc(q.x, q.y, q.size, 0, Math.PI * 2);
        g.fill();
        continue;
      }
      g.save();
      g.translate(q.x, q.y);
      g.rotate(q.rot);
      g.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(q.phase * 3)));   // la feuille tourne sur elle-même
      g.fillStyle = q.color;
      g.beginPath();
      g.ellipse(0, 0, q.size, q.size * 0.55, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
}
