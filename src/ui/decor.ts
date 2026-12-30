/**
 * Décor des menus (D24/D31/D33, Thomas, 2026-12-23 20 h 57, « OK pour le menu ») : six plans de collines boisées,
 * clairs au loin et sombres devant, entièrement dessinés en code (aucune image), et des vols d'oiseaux au hasard.
 * Maquette du fil UI : /mnt/project-files/menus/boutique_v3/decor.js (même dessin, mêmes graines).
 */

const N = 6;

/** Teinte des collines : la nuit bleue partout, le vert maladif pour la Campagne 2 (D327, Thomas, 30/12 12 h 17). */
export type Teinte = "nuit" | "vert";
const TEINTES: Record<Teinte, { loin: number[]; pres: number[]; brume: string }> = {
  nuit: { loin: [36, 48, 84], pres: [4, 6, 14], brume: "150,170,215" },
  vert: { loin: [68, 80, 42], pres: [10, 13, 5], brume: "205,215,130" },
};

/** Dessine les plans dont l'alpha est > 0 (dec = glissement latéral, 0 au repos). */
function dessiner(cv: HTMLCanvasElement, alpha: number[], teinte: Teinte, dec = 0, brume = 1, graine = 7): void {
  const g = cv.getContext("2d")!;
  const W = cv.width, H = cv.height, { loin, pres, brume: voile } = TEINTES[teinte];
  g.clearRect(0, 0, W, H);
  let s = graine;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const mix = (c1: number[], c2: number[], t: number) => `rgb(${[0, 1, 2].map((i) => Math.round(lerp(c1[i], c2[i], t))).join(",")})`;
  const bosse = (u: number, c: number, l: number) => Math.exp(-(((u - c) / l) ** 2));
  for (let k = 0; k < N; k++) {
    const al = alpha[k];
    if (al <= 0) continue; // comme la maquette : un plan caché ne tire aucun hasard
    const ph = [R() * 6, R() * 6, R() * 6];
    g.globalAlpha = al;
    const t = k / (N - 1), base = H * (k === 0 ? 0.625 : 0.6 + 0.055 * k + 0.004 * k * k), amp = H * (k === 0 ? 0.03 : 0.055 - 0.004 * k), // D44 : colline du fond basse et douce
      px = dec * (0.15 + t * 0.85) * W * 0.35;
    const FORME = [
      (u: number) => 0.55 * Math.sin(u * 2.4 + ph[0]) + 0.3 * Math.sin(u * 5.3 + ph[1]),
      (u: number) => 0.7 * Math.sin(u * 2.1 + ph[0]) + 0.25 * Math.sin(u * 7.3 + ph[1]) - 0.9 * bosse(u, 0.62, 0.1),
      (u: number) => 1.1 * bosse(u, 0.18, 0.16) + 0.5 * bosse(u, 0.78, 0.22) + 0.15 * Math.sin(u * 9 + ph[2]) - 0.4,
      (u: number) => 0.6 * Math.sin(u * 3.4 + ph[1]) - 0.8 * bosse(u, 0.4, 0.12) + 0.6 * (u - 0.5),
      (u: number) => 0.5 * Math.sin(u * 1.6 + ph[2]) + 0.35 * Math.sin(u * 5.1 + ph[0]) - 0.6 * bosse(u, 0.85, 0.08),
      (u: number) => 0.7 * bosse(u, 0.05, 0.25) + 0.9 * bosse(u, 0.98, 0.2) + 0.2 * Math.sin(u * 6 + ph[1]) - 0.3,
    ];
    const Y = (x: number) => base - amp * 1.4 * FORME[k]((x + px) / W);
    const col = mix(loin, pres, Math.pow(t, 0.7));
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, Y(x));
    g.lineTo(W, H);
    g.fill();
    {
      const taille = H * (0.016 + 0.11 * t * t * t), pas = taille * (0.55 + R() * 0.2);
      const s0 = s;
      s = 1000 + k * 97; // arbres stables quand le décor glisse
      for (let x0 = -pas * 2 - (((px % pas) + pas) % pas); x0 < W + pas * 2; x0 += pas * (0.28 + R() * 0.32)) {
        const y = Y(x0) + taille * (0.3 + R() * 0.25), h = taille * (0.7 + R() * 0.6);
        if (R() < (k >= 4 ? 0.85 : 0.65)) {
          // conifère en étages
          g.beginPath();
          const w = h * 0.36;
          g.moveTo(x0, y - h);
          for (let e = 1; e <= 4; e++) { const yy = y - h + (h * e) / 4, ww = (w * e) / 4; g.lineTo(x0 + ww, yy); g.lineTo(x0 + ww * 0.45, yy - h * 0.03); }
          for (let e = 4; e >= 1; e--) { const yy = y - h + (h * e) / 4, ww = (w * e) / 4; g.lineTo(x0 - ww * 0.45, yy - h * 0.03); g.lineTo(x0 - ww, yy); }
          g.closePath();
          g.fill();
        } else {
          // feuillu : grappe de ronds
          const r = h * 0.26;
          for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x0 + (R() - 0.5) * r * 1.4, y - h * 0.3 - R() * r * 0.9, r * (0.6 + R() * 0.4), 0, 7); g.fill(); }
        }
      }
      s = s0;
    }
    if (brume && k < N - 1) {
      const gy = g.createLinearGradient(0, base - amp * 0.2, 0, base + H * 0.1);
      gy.addColorStop(0, `rgba(${voile},0)`);
      gy.addColorStop(1, `rgba(${voile},${0.14 * (1 - t) * brume})`);
      g.fillStyle = gy;
      g.fillRect(0, base - amp, W, H * 0.25);
    }
  }
  g.globalAlpha = 1;
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * t));

/** Toile du décor, posée dans .m5 .fond : plans peints une fois, puis posés avec alpha et glissement. */
export class DecorMenu {
  readonly cv = document.createElement("canvas");
  private ois = document.createElement("canvas");
  private calques: Partial<Record<Teinte, HTMLCanvasElement[]>> = {};
  private teinte: Teinte = "nuit";
  private avant: Teinte = "nuit";
  /** Passage d'une teinte à l'autre, de 0 (l'ancienne) à 1 (la nouvelle). */
  private fondu = 1;
  private taille = "";
  private alpha = [1, 1, 1, 1, 1, 1];
  private dec = 0;
  private anim = 0;
  private actif = false;
  private vols: { t0: number; y: number; v: number; n: number; sz: number }[] = [];
  private prochainVol = 0;

  constructor(fond: HTMLElement) {
    for (const c of [this.cv, this.ois]) {
      c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      fond.appendChild(c);
    }
    this.cv.className = "decor";
    this.ois.className = "ois";
    window.addEventListener("resize", () => { if (this.actif) this.poser(); });
  }

  /** Recalcule les plans si la taille a changé (un téléphone qui tourne, une fenêtre redimensionnée). */
  private preparer(): void {
    const r = this.cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
    const cle = `${W}x${H}`;
    if (cle !== this.taille) {
      this.taille = cle;
      for (const c of [this.cv, this.ois]) { c.width = W; c.height = H; }
      this.calques = {};
    }
    this.peindre(this.teinte, W, H);
    if (this.fondu < 1) this.peindre(this.avant, W, H);
  }

  /** Peint une fois les six plans d'une teinte, puis les garde. */
  private peindre(teinte: Teinte, W: number, H: number): void {
    if (this.calques[teinte]) return;
    const plans: HTMLCanvasElement[] = [];
    for (let k = 0; k < N; k++) {
      const c = document.createElement("canvas");
      c.width = Math.ceil(W * 1.25);
      c.height = H;
      const a = [0, 0, 0, 0, 0, 0];
      a[k] = 1;
      dessiner(c, a, teinte);
      plans.push(c);
    }
    this.calques[teinte] = plans;
  }

  private poser(): void {
    this.preparer();
    const g = this.cv.getContext("2d")!;
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    const poserPlans = (teinte: Teinte, force: number) => this.calques[teinte]!.forEach((c, k) => {
      const a = this.alpha[k] * force;
      if (a <= 0) return;
      g.globalAlpha = a;
      g.drawImage(c, -this.dec * (0.15 + 0.85 * (k / 5)) * this.cv.width * 0.2, 0);
    });
    if (this.fondu < 1) poserPlans(this.avant, 1);
    poserPlans(this.teinte, this.fondu);
    g.globalAlpha = 1;
  }

  /** Choisit la teinte des collines ; le prochain glissement passe de l'une à l'autre. */
  teindre(teinte: Teinte): void {
    if (teinte === this.teinte) return;
    this.avant = this.teinte;
    this.teinte = teinte;
    this.fondu = this.actif ? 0 : 1;
  }

  /** Montre ou cache le décor (caché par-dessus une partie : pause, fin). */
  montrer(on: boolean): void {
    this.cv.style.display = this.ois.style.display = on ? "" : "none";
    const etait = this.actif;
    this.actif = on;
    if (on && !etait) { this.poser(); this.boucle(); }
  }

  /**
   * Arrivée du décor : le premier plan d'abord, puis vers le fond, 1,1 s par plan, décalés de 0,45 s
   * (Thomas : « ralentis la vitesse d'apparition des montagnes », le menu garde sa vitesse).
   */
  arrivee(): void {
    this.alpha = [0, 0, 0, 0, 0, 0];
    this.fondu = 1;
    this.dec = 0;
    const t0 = performance.now();
    this.anim = t0;
    const pas = () => {
      if (this.anim !== t0) return;
      const T = (performance.now() - t0) / 1000;
      this.alpha = this.alpha.map((_, k) => ease((T - (5 - k) * 0.45) / 1.1));
      this.poser();
      if (T < 3.4) requestAnimationFrame(pas);
    };
    pas();
  }

  /** Changement d'écran : le décor glisse de 8 % en 0,9 s (aller vers la droite, retour au menu vers la gauche). */
  glisser(vers: number): void {
    const de = this.dec, t0 = performance.now();
    this.anim = t0;
    this.alpha = this.alpha.map(() => 1);
    const fondu = this.fondu;
    const pas = () => {
      if (this.anim !== t0) return;
      const u = Math.min(1, (performance.now() - t0) / 900);
      this.dec = de + (vers - de) * ease(u);
      this.fondu = fondu + (1 - fondu) * ease(u);
      this.poser();
      if (u < 1) requestAnimationFrame(pas);
    };
    pas();
  }

  /** Vols d'oiseaux en V, 3 à 5 silhouettes, toutes les 6 à 20 s, au-dessus de la lune (hasard visuel, pas celui de la partie). */
  private boucle(): void {
    const t0 = performance.now();
    this.prochainVol = 1.5 + Math.random() * 3;
    this.vols = [];
    const pas = () => {
      if (!this.actif) return;
      const t = (performance.now() - t0) / 1000;
      if (t > this.prochainVol) {
        const n = Math.random() < 0.3 ? 2 : 1; // un vol, parfois deux ; jamais plus de deux à la fois
        for (let i = 0; i < n && this.vols.length < 2; i++) {
          this.vols.push({ t0: t + i * (1 + Math.random() * 2), y: 0.05 + Math.random() * 0.12, v: (Math.random() < 0.5 ? 1 : -1) * (0.05 + Math.random() * 0.03), n: 3 + Math.floor(Math.random() * 3), sz: 0.7 + Math.random() * 0.4 });
        }
        this.prochainVol = t + 6 + Math.random() * 14;
      }
      this.oiseaux(t);
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }

  private oiseaux(t: number): void {
    const g = this.ois.getContext("2d")!, W = this.ois.width, H = this.ois.height;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "rgba(10,12,24,.85)";
    g.lineCap = "round";
    this.vols = this.vols.filter((v) => {
      const u = t - v.t0;
      if (u < 0) return true;
      const x0 = v.v > 0 ? -0.05 + u * v.v : 1.05 + u * v.v;
      if (x0 < -0.25 || x0 > 1.25) return false;
      for (let k = 0; k < v.n; k++) {
        const cote = k % 2 ? 1 : -1, rang = Math.ceil(k / 2), arriere = v.v > 0 ? -1 : 1;
        const dx = cote * rang * 0.018 * arriere + arriere * rang * 0.012, dy = rang * 0.02 * (k % 2 ? 1 : 0.6);
        const x = (x0 + dx) * W, y = (v.y + dy + 0.006 * Math.sin(u * 1.3 + k)) * H, a = (Math.sin(u * 9 + k * 1.7) + 1) / 2, L = H * 0.016 * v.sz;
        g.lineWidth = Math.max(1.2, H * 0.0035 * v.sz);
        g.beginPath();
        g.moveTo(x - L, y - L * (0.15 + 0.55 * a));
        g.quadraticCurveTo(x - L * 0.4, y - L * 0.15, x, y);
        g.quadraticCurveTo(x + L * 0.4, y - L * 0.15, x + L, y - L * (0.15 + 0.55 * a));
        g.stroke();
      }
      return true;
    });
  }
}
