/**
 * Ambiance des nuits de pleine lune (proposition, 2026-12-16) : en bas de l'écran, une lueur rougeoyante qui
 * respire, et des feux follets (petites flammes d'esprits) qui montent lentement en vacillant, puis s'éteignent.
 * Lune de sang : lueur plus rouge et plus haute, deux fois plus de feux follets.
 * Dessiné en pixels d'écran, dans le cadre de la carte. Le hasard passe par Rng.
 */
import { Rng } from "../core/rng";

interface Wisp { x: number; y: number; vy: number; phase: number; life: number; max: number; size: number }

export class Ambiance {
  private wisps: Wisp[] = [];
  private acc = 0;
  private rng = new Rng(1313);

  /** D149 : confettis noirs de la Lune Noire, qui tombent en tournoyant. */
  private confettis: { x: number; y: number; vy: number; vx: number; a: number; va: number; w: number; h: number; life: number }[] = [];
  private accN = 0;

  draw(g: CanvasRenderingContext2D, rx: number, ry: number, rw: number, rh: number, n: number, sang: boolean, t: number, dt: number, pause = false, noir = false): void {
    // en pause, les feux follets se figent sur place et la lueur ne fait que respirer doucement (Thomas, 2026-12-17)
    if (pause) dt = 0;
    if (noir || this.confettis.length) this.noir(g, rx, ry, rw, rh, t, dt, noir, pause);
    if (noir) return;
    if (n < 0.01 && !this.wisps.length) return;
    g.save();
    g.beginPath();
    g.rect(rx, ry, rw, rh);
    g.clip();
    // lueur rougeoyante du bas
    const breath = pause ? 0.88 + 0.12 * Math.sin(t * 1.6) : 0.85 + 0.15 * Math.sin(t * 0.9);
    // v0.0.9 : les pleines lunes blanches ont aussi leur lueur et leurs feux follets, en pâle et froid
    const hh = rh * (sang ? 0.55 : 0.5);
    const grad = g.createLinearGradient(0, ry + rh, 0, ry + rh - hh);
    grad.addColorStop(0, sang ? `rgba(200,30,20,${(0.5 * n * breath).toFixed(3)})` : `rgba(120,140,210,${(0.42 * n * breath).toFixed(3)})`);
    grad.addColorStop(1, sang ? "rgba(120,20,10,0)" : "rgba(60,70,140,0)");
    g.globalCompositeOperation = "screen";
    g.fillStyle = grad;
    g.fillRect(rx, ry + rh - hh, rw, hh);
    // feux follets
    const k = rw / 1280;
    this.acc += n * (sang ? 7 : 6) * dt;
    while (this.acc >= 1 && this.wisps.length < 60) {
      this.acc -= 1;
      const max = 4 + this.rng.next() * 4;
      this.wisps.push({ x: rx + this.rng.next() * rw, y: ry + rh - this.rng.next() * rh * 0.12, vy: -(10 + this.rng.next() * 14) * k, phase: this.rng.next() * 6.28, life: 0, max, size: (2 + this.rng.next() * 2.5) * k });
    }
    if (this.acc > 1) this.acc = 0;
    for (const w of this.wisps) {
      w.life += dt;
      w.phase += dt;
      w.y += w.vy * dt;
      w.x += Math.sin(w.phase * 1.7) * 12 * k * dt;
      const fade = Math.min(1, w.life / 0.8) * Math.min(1, (w.max - w.life) / 1.5);
      const flick = 0.7 + 0.3 * Math.sin(w.phase * 11) * Math.sin(w.phase * 7.3);
      const a = Math.max(0, fade * flick * Math.max(n, 0.3));
      const r = w.size * 4;
      const wg = g.createRadialGradient(w.x, w.y, 0, w.x, w.y, r);
      wg.addColorStop(0, sang ? `rgba(255,150,120,${a.toFixed(3)})` : `rgba(235,244,255,${a.toFixed(3)})`);
      wg.addColorStop(0.25, sang ? `rgba(230,50,30,${(a * 0.7).toFixed(3)})` : `rgba(140,170,255,${(a * 0.65).toFixed(3)})`);
      wg.addColorStop(1, sang ? "rgba(120,20,10,0)" : "rgba(60,80,180,0)");
      g.fillStyle = wg;
      g.beginPath();
      g.arc(w.x, w.y, r, 0, Math.PI * 2);
      g.fill();
    }
    this.wisps = this.wisps.filter((w) => w.life < w.max);
    g.restore();
  }

  /**
   * D149 (Thomas, 2026-12-26 : « animation de pleine lune mais confettis noirs ») : la Lune Noire reprend la lueur du
   * bas en violet très sombre, et des confettis noirs bordés de violet tombent lentement en tournoyant.
   */
  private noir(g: CanvasRenderingContext2D, rx: number, ry: number, rw: number, rh: number, t: number, dt: number, actif: boolean, pause: boolean): void {
    const k = rw / 1280;
    g.save();
    g.beginPath();
    g.rect(rx, ry, rw, rh);
    g.clip();
    if (actif) {
      const breath = pause ? 0.88 + 0.12 * Math.sin(t * 1.6) : 0.85 + 0.15 * Math.sin(t * 0.9);
      const hh = rh * 0.55;
      const grad = g.createLinearGradient(0, ry + rh, 0, ry + rh - hh);
      grad.addColorStop(0, `rgba(36,10,58,${(0.55 * breath).toFixed(3)})`);
      grad.addColorStop(1, "rgba(20,6,34,0)");
      g.fillStyle = grad;
      g.fillRect(rx, ry + rh - hh, rw, hh);
      this.accN += 9 * dt;
      while (this.accN >= 1 && this.confettis.length < 70) {
        this.accN -= 1;
        this.confettis.push({ x: rx + this.rng.next() * rw, y: ry - 10, vy: (22 + this.rng.next() * 26) * k, vx: (this.rng.next() - 0.5) * 14 * k, a: this.rng.next() * 6.28, va: (this.rng.next() - 0.5) * 5, w: (8 + this.rng.next() * 7) * k, h: (4 + this.rng.next() * 3) * k, life: 0 });
      }
      if (this.accN > 1) this.accN = 0;
    }
    for (const c of this.confettis) {
      c.life += dt;
      c.y += c.vy * dt;
      c.x += (c.vx + Math.sin(c.life * 1.3 + c.a) * 10 * k) * dt;
      c.a += c.va * dt;
      const vis = Math.min(1, c.life / 0.6) * (actif ? 1 : Math.max(0, 1 - c.life / 8));
      g.save();
      g.translate(c.x, c.y);
      g.rotate(c.a);
      g.scale(1, Math.abs(Math.cos(c.a * 1.7)) * 0.8 + 0.2);
      g.globalAlpha = 0.92 * vis;
      g.fillStyle = "#0b0712";
      g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      g.globalAlpha = 0.6 * vis;
      g.strokeStyle = "#8a5cd6";
      g.lineWidth = 0.8 * k + 0.4;
      g.strokeRect(-c.w / 2, -c.h / 2, c.w, c.h);
      g.restore();
    }
    this.confettis = this.confettis.filter((c) => c.y < ry + rh + 20 && (actif || c.life < 8));
    g.restore();
  }
}
