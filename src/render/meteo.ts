/**
 * Météo des saisons : feuilles mortes en automne, neige en hiver, pétales au printemps ; teinte de l'écran
 * (plus rouge-orangé en automne, plus froid et gris en hiver, plus vif au printemps). Les quantités suivent
 * les poids des saisons, donc les transitions sont progressives. Le hasard passe par Rng.
 */
import { Rng } from "../core/rng";
import type { Saison } from "../core/calendrier";

const MW = 1280;
const MH = 720;

interface Particle { kind: "feuille" | "neige" | "petale" | "aigrette" | "verte"; x: number; y: number; vx: number; vy: number; rot: number; spin: number; size: number; color: string; phase: number; a: number; /** D408 : 0 sous la brume, 1 sur nos terres, glisse doucement */ v: number }

const FEUILLES = ["#e0602a", "#f09a2a", "#c8302a", "#f2c040", "#b8461c", "#e8782a"];
const PETALES = ["#f0d4e4", "#ffffff", "#f4e2a0", "#e8b8d0"];
/** Été (C195, Thomas, 2026-12-19 : « on n'a pas du tout de météo ») : aigrettes de pissenlit et feuilles vertes au vent. */
const VERTES = ["#7a9a48", "#94ae5a", "#5f8a3e", "#a8b864"];

interface Goutte { x: number; y: number; l: number; v: number; r: number }
interface Nappe { x: number; y: number; rx: number; ry: number; v: number }

/** Intensités cibles des épisodes (0 à 1), posées par la logique ; « forte » = la même pluie, plus dense. */
export interface CiblesMeteo { pluie: number; forte: number; brume: number }

const lisse = (x: number) => x * x * (3 - 2 * x);

export class Meteo {
  private parts: Particle[] = [];
  private acc = 0;
  /**
   * Épisodes (fil MÉTÉO, 2026-12-19) : intensités qui suivent leur cible, 2 jours de jeu pour monter, 3 pour
   * retomber, et jamais moins de 2 secondes réelles à l'écran.
   */
  cibles: CiblesMeteo = { pluie: 0, forte: 0, brume: 0 };
  /** C244 (Thomas, 2026-12-19 13 h 46) : la pluie ne tombe que sur les zones découvertes, pas sur la brume. */
  visible: (x: number, y: number) => boolean = () => true;
  /** D408 : flocons, feuilles et pétales seulement sur nos terres découvertes (ni la brume, ni les nuages hors de l'île). */
  degage: (x: number, y: number) => boolean = () => true;
  /** Jours de jeu écoulés depuis l'image précédente (0 en pause). */
  djour = 0;
  private E: CiblesMeteo = { pluie: 0, forte: 0, brume: 0 };
  private gouttes: Goutte[] = [];
  private nappes: Nappe[] = [];
  private splash: { x: number; y: number; t: number }[] = [];
  private hiver = 0;

  constructor(private rng: Rng) {
    for (let i = 0; i < 900; i++) this.gouttes.push({ x: rng.next() * (MW + 300) - 300, y: rng.next() * MH, l: rng.next(), v: 0.8 + rng.next() * 0.4, r: rng.next() });
    for (let i = 0; i < 18; i++) {
      const rx = 180 + rng.next() * 320;
      this.nappes.push({ x: rng.next() * (MW + 600) - 300, y: rng.next() * MH, rx, ry: rx * (0.35 + rng.next() * 0.25), v: 8 + rng.next() * 14 });
    }
  }

  /** Une averse, de la pluie, de la neige serrée ou du brouillard en cours (pour le son, les textes). */
  get intensites(): CiblesMeteo { return { pluie: lisse(this.E.pluie), forte: lisse(this.E.forte), brume: lisse(this.E.brume) }; }

  update(dt: number, p: Record<Saison, number>, vx: number, vy: number): void {
    // intensités des épisodes : jamais plus vite que 0,5 par seconde réelle (2 s mini à l'écran)
    for (const k of ["pluie", "forte", "brume"] as const) {
      const c = this.cibles[k], x = this.E[k];
      const vit = Math.min(0.5 * dt, this.djour / (c > x ? 2 : 3));
      this.E[k] = x + Math.max(-vit, Math.min(vit, c - x));
    }
    this.hiver = p.hiver;
    const pl = lisse(this.E.pluie), fo = lisse(this.E.forte), br = lisse(this.E.brume);
    const eau = Math.max(pl, fo);
    const neigeBoost = eau * p.hiver;               // en hiver, l'épisode tombe en neige plus serrée
    const calme = 1 - 0.65 * eau;                    // moins de feuilles et de pétales sous la pluie
    const rN = p.hiver * 90 * (1 + 2.2 * neigeBoost) * (1 - 0.2 * br), rA = p.automne * 20 * calme, rP = p.printemps * 10 * calme, rE = p.ete * 6 * calme;
    const rate = rN + rA + rP + rE;                  // particules par seconde
    this.acc += rate * dt;
    while (this.acc >= 1 && this.parts.length < 420) {
      this.acc -= 1;
      const r = this.rng.next() * rate;
      const a = rN, b = a + rA, c = b + rP;
      const kind = r < a ? "neige" : r < b ? "feuille" : r < c ? "petale" : "verte"; // aigrettes retirées (C198 : on les prenait pour des flocons)
      this.parts.push(this.spawn(kind));
    }
    if (this.acc > 1) this.acc = 0;
    for (const q of this.parts) {
      q.phase += dt;
      const sway = Math.sin(q.phase * (q.kind === "neige" ? 1.3 : 2.1)) * (q.kind === "neige" ? 8 : 22);
      const lourd = q.kind === "neige" ? 1 : 1 + 1.2 * eau;            // feuilles mouillées : elles tombent plus vite
      // les flocons et les feuilles sont « plus près » que le sol : ils glissent un peu à l'opposé de la caméra
      q.x += (q.vx + sway) * dt - vx * dt * 0.25;
      q.y += q.vy * lourd * dt - vy * dt * 0.25;
      q.rot += q.spin * dt;
      // D408 (Thomas, 31/12, déjà demandé le 19/12, C244) : pas de flocon ni de feuille par-dessus la brume. Ils s'effacent
      // en 0,4 s en y entrant et reviennent en sortant, sans surgir d'un coup (D212)
      const cible = this.degage(q.x, q.y) ? 1 : 0;
      q.v += Math.max(-dt * 2.5, Math.min(dt * 2.5, cible - q.v));
    }
    // une particule d'une saison finie s'efface peu à peu (pas de neige qui traîne en été)
    const w = (q: Particle) => (q.kind === "neige" ? p.hiver : q.kind === "feuille" ? p.automne : q.kind === "petale" ? p.printemps : p.ete);
    // D212 (Thomas, 2026-12-27 13 h 56 : « Les flocons […] semblent apparaître et disparaître brutalement ») : une particule
    // d'une saison finie ne disparaît plus d'un coup ; elle pâlit en un peu plus d'une seconde
    for (const q of this.parts) if (w(q) <= 0.02) q.a -= dt * 0.8;
    this.parts = this.parts.filter((q) => q.y < MH + 20 && q.x > -40 && q.x < MW + 40 && q.a > 0);
    // pluie : une seule couche (la forte pluie = plus dense, plus longue, plus penchée)
    const chaud = 1 - p.hiver;
    const pluie = (0.27 * pl + 0.73 * fo) * chaud;
    if (pluie > 0.002) {
      const ang = 0.18 + 0.08 * fo, vit = 650 + 350 * fo;
      for (const d of this.gouttes) {
        d.y += vit * d.v * dt;
        d.x += vit * d.v * dt * ang;
        if (d.y > MH) { d.y -= MH + 40; d.x = this.rng.next() * (MW + 300) - 300; }
      }
      const nsp = 12 * pluie;
      for (let i = 0; i < nsp; i++) if (this.rng.next() < 0.8) {
        const x = this.rng.next() * MW, y = this.rng.next() * MH;
        if (this.visible(x, y)) this.splash.push({ x, y, t: 0 });
      }
    }
    for (const e of this.splash) e.t += dt;
    this.splash = this.splash.filter((e) => e.t <= 0.35);
    if (br > 0.002) for (const n of this.nappes) { n.x += n.v * dt; if (n.x - n.rx > MW) n.x = -n.rx; }
  }

  /** Voile, brouillard, pluie (au-dessus de la carte, sous l'interface). */
  private episodes(g: CanvasRenderingContext2D, avant: boolean): void {
    const pl = lisse(this.E.pluie), fo = lisse(this.E.forte), br = lisse(this.E.brume);
    const eau = Math.max(pl, fo), chaud = 1 - this.hiver;
    if (avant) {
      // voile de l'épisode : on garde le plus fort, sans l'additionner à la teinte de saison
      const va = Math.max(0.12 * pl * chaud, 0.3 * fo * chaud, 0.1 * br);
      if (va > 0.002) {
        const col = br > eau ? "215,220,226" : `${(70 - 30 * fo) | 0},${(90 - 38 * fo) | 0},${(120 - 45 * fo) | 0}`;
        g.fillStyle = `rgba(${col},${va.toFixed(3)})`;
        g.fillRect(-MW, -MH, MW * 3, MH * 3);
      }
      // brouillard : nappes lentes et transparentes, plus légères sur la neige
      const bra = 0.3 * br * (1 - 0.15 * this.hiver);
      if (bra > 0.002) for (const n of this.nappes) {
        g.save();
        g.translate(n.x, n.y);
        g.scale(1, n.ry / n.rx);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, n.rx);
        gr.addColorStop(0, `rgba(230,234,240,${bra.toFixed(3)})`);
        gr.addColorStop(1, "rgba(230,234,240,0)");
        g.fillStyle = gr;
        g.beginPath();
        g.arc(0, 0, n.rx, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      return;
    }
    const pluie = (0.27 * pl + 0.73 * fo) * chaud;
    if (pluie <= 0.002) return;
    const ang = 0.18 + 0.08 * fo, lg = 10 + 12 * fo;
    g.lineCap = "round";
    g.strokeStyle = "rgba(215,228,245,0.55)";
    g.lineWidth = 0.7; // C244 : traits plus fins
    g.beginPath();
    for (const d of this.gouttes) {
      if (d.r >= pluie) continue;
      const l = lg * (0.7 + 0.6 * d.l);
      if (!this.visible(d.x + l * ang, d.y + l) || !this.visible(d.x, d.y)) continue;
      g.moveTo(d.x, d.y);
      g.lineTo(d.x + l * ang, d.y + l);
    }
    g.stroke();
    g.lineWidth = 0.5;
    for (const e of this.splash) {
      const r = 0.5 + e.t * 5; // C244 : ronds au sol bien plus petits
      g.strokeStyle = `rgba(225,235,250,${(0.5 * (1 - e.t / 0.35)).toFixed(3)})`;
      g.beginPath();
      g.ellipse(e.x, e.y, r * 1.6, r * 0.7, 0, 0, Math.PI * 2);
      g.stroke();
    }
    if (fo * chaud > 0.01) {
      const v = g.createRadialGradient(MW / 2, MH / 2, MH * 0.35, MW / 2, MH / 2, MH * 0.95);
      v.addColorStop(0, "rgba(20,25,40,0)");
      v.addColorStop(1, `rgba(20,25,40,${(0.35 * fo * chaud).toFixed(3)})`);
      g.fillStyle = v;
      // C308 : au-delà de la carte aussi, sinon le bord de la carte se voit pendant l'orage (cadre rectangulaire)
      g.fillRect(-MW, -MH, MW * 3, MH * 3);
    }
  }

  private spawn(kind: Particle["kind"]): Particle {
    const g = this.rng;
    const neige = kind === "neige";
    return {
      kind,
      x: g.next() * (MW + 200) - 100,
      y: -10 - g.next() * 40,
      vx: neige ? 6 + g.next() * 10 : kind === "aigrette" ? 14 + g.next() * 12 : 18 + g.next() * 22,
      vy: neige ? 24 + g.next() * 26 : kind === "aigrette" ? 7 + g.next() * 8 : 26 + g.next() * 20,
      rot: g.next() * 6.28,
      spin: (g.next() - 0.5) * 5,
      size: neige ? 0.8 + g.next() * 1.4 : kind === "aigrette" ? 1.3 + g.next() * 0.9 : 2 + g.next() * 1.6,
      color: kind === "feuille" ? FEUILLES[g.int(0, FEUILLES.length - 1)] : kind === "verte" ? VERTES[g.int(0, VERTES.length - 1)] : kind === "petale" ? PETALES[g.int(0, PETALES.length - 1)] : "#ffffff",
      phase: g.next() * 6,
      a: 1,
      v: 1,
    };
  }

  /** Teinte de l'écran selon la saison (au-dessus de la carte et des nuages). */
  /**
   * Teinte de l'écran selon la saison, en deux aplats seulement (perf) : une lumière douce (été lumineux et chaud,
   * automne rouge-orangé, printemps clair) puis un voile froid et gris en hiver.
   */
  teinte(g: CanvasRenderingContext2D, p: Record<Saison, number>): void {
    const parts: [number, number, number, number, number][] = [
      [p.ete, 255, 238, 200, 0.34],
      [p.automne, 255, 110, 30, 0.32],
      [p.printemps, 255, 236, 190, 0.3],
    ];
    let w = 0;
    let r = 0;
    let gg = 0;
    let b = 0;
    let a = 0;
    for (const [k, cr, cg, cb, ca] of parts) {
      w += k;
      r += k * cr;
      gg += k * cg;
      b += k * cb;
      a += k * ca;
    }
    if (w > 0.01) {
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = `rgba(${Math.round(r / w)},${Math.round(gg / w)},${Math.round(b / w)},${a.toFixed(3)})`;
      g.fillRect(-MW, -MH, MW * 3, MH * 3);
      g.globalCompositeOperation = "source-over";
    }
    if (p.hiver > 0.01) {
      g.fillStyle = `rgba(150,160,186,${(0.24 * p.hiver).toFixed(3)})`;
      g.fillRect(-MW, -MH, MW * 3, MH * 3);
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    this.episodes(g, true);
    this.particules(g);
    this.episodes(g, false);
  }

  /** Voile, brouillard et pluie seuls (calque masqué par le brouillard de guerre). */
  drawEpisodes(g: CanvasRenderingContext2D): void {
    this.episodes(g, true);
    this.episodes(g, false);
  }

  /**
   * D212 : flocons, feuilles et pétales, toujours dessinés de la même façon. Ils passaient sur le calque masqué par le
   * brouillard de guerre seulement pendant une averse : au début et à la fin de chaque épisode, tous ceux qui volaient
   * au-dessus de la brume disparaissaient ou surgissaient d'un coup.
   */
  particules(g: CanvasRenderingContext2D): void {
    for (const q of this.parts) {
      g.globalAlpha = Math.max(0, Math.min(1, q.a)) * q.v;
      if (g.globalAlpha <= 0.01) continue;
      if (q.kind === "aigrette") {
        // aigrette de pissenlit : un point clair et ses fines soies
        g.strokeStyle = "rgba(255,252,236,0.55)";
        g.lineWidth = 0.25;
        g.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = q.rot + (k * Math.PI) / 3;
          g.moveTo(q.x, q.y);
          g.lineTo(q.x + Math.cos(a) * q.size * 2.2, q.y + Math.sin(a) * q.size * 2.2);
        }
        g.stroke();
        g.fillStyle = "rgba(255,250,230,0.9)";
        g.beginPath();
        g.arc(q.x, q.y, q.size * 0.6, 0, Math.PI * 2);
        g.fill();
        continue;
      }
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
      const s = q.size;
      if (q.kind === "feuille" || q.kind === "verte") {
        // feuille pointue aux deux bouts, avec sa nervure et sa queue (pas une bille)
        g.moveTo(-s * 1.2, 0);
        g.quadraticCurveTo(0, -s * 0.9, s * 1.2, 0);
        g.quadraticCurveTo(0, s * 0.9, -s * 1.2, 0);
        g.fill();
        g.strokeStyle = "rgba(60,30,10,0.6)";
        g.lineWidth = 0.4;
        g.beginPath();
        g.moveTo(-s * 1.6, 0);
        g.lineTo(s * 1.0, 0);
        g.stroke();
      } else {
        // pétale : goutte arrondie
        g.moveTo(-s * 0.8, 0);
        g.quadraticCurveTo(0, -s * 0.8, s * 0.8, 0);
        g.quadraticCurveTo(0, s * 0.5, -s * 0.8, 0);
        g.fill();
      }
      g.restore();
    }
    g.globalAlpha = 1;
  }
}
