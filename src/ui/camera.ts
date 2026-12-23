/**
 * Zoom et déplacement sur la carte : molette (autour du pointeur), pincement à deux doigts, glisser pour déplacer.
 * Un appui court sans glisser est un « clic » sur la carte (coordonnées de la carte, 1280 × 720).
 * v0.0.5 : le zoom glisse en douceur vers sa cible (amorti), le déplacement garde un peu d'élan au lâcher,
 * et la caméra mesure sa vitesse (vx, vy) pour l'effet de profondeur des calques.
 */
export const MW = 1280;
export const MH = 720;
/** On peut reculer un peu et aller un peu au-delà du cadre (Thomas : regarder sans être gêné par les futurs widgets). */
const MIN_ZOOM = 0.85;
const MARGE = 0.14;
/**
 * Un doigt posé bouge toujours un peu : on ne compte un glissement qu'au-delà de cette distance depuis le point de
 * départ (audit de l'expérience du joueur, 2026-12-23 ; avant : 6 pixels cumulés, des touchers se perdaient).
 */
const TOLERANCE_DOIGT = 12;
const TOLERANCE_SOURIS = 6;
/** Vitesses du glissement vers un point : normale, et vive quand la roue attend l'arrivée. */
const GLISSE = 6;
export const GLISSE_VIVE = 16;

export class Camera {
  zoom = 1;
  cx = MW / 2;
  cy = MH / 2;
  /** Rectangle de l'écran où la carte est affichée (mis à jour à chaque image). */
  rx = 0;
  ry = 0;
  rw = MW;
  rh = MH;
  /** Vitesse de la caméra lissée, en pixels de carte par seconde. */
  vx = 0;
  vy = 0;
  private tz = 1;
  private anchor: { mx: number; my: number; sx: number; sy: number } | null = null;
  private fling = { x: 0, y: 0 };
  private dragV = { x: 0, y: 0 };
  private lastCx = MW / 2;
  private lastCy = MH / 2;
  private pointers = new Map<number, { x: number; y: number }>();
  /** Plus grande distance atteinte depuis le point de départ du doigt. */
  private moved = 0;
  private depart = { x: 0, y: 0 };
  private glisse = GLISSE;
  private pinch = 0;

  constructor(canvas: HTMLCanvasElement, private onTap: (mx: number, my: number) => void) {
    const tolerance = (e: PointerEvent): number => (e.pointerType === "mouse" ? TOLERANCE_SOURIS : TOLERANCE_DOIGT);
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      this.zoomTo(this.tz * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.moved = 0;
      this.depart = { x: e.clientX, y: e.clientY };
      this.pinch = this.pinchDist();
      this.fling = { x: 0, y: 0 };
      this.dragV = { x: 0, y: 0 };
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.pointers.size === 1) {
        this.moved = Math.max(this.moved, Math.hypot(e.clientX - this.depart.x, e.clientY - this.depart.y));
        if (this.moved > tolerance(e)) {
          this.pan(dx, dy);
          const t = performance.now();
          this.dragV = { x: this.dragV.x * 0.6 + (-dx / this.k) * 0.4 * 60, y: this.dragV.y * 0.6 + (-dy / this.k) * 0.4 * 60 };
          this.lastMove = t;
        }
      } else if (this.pointers.size === 2) {
        this.moved = 99;
        const d = this.pinchDist();
        if (this.pinch > 0 && d > 0) {
          const r = canvas.getBoundingClientRect();
          const pts = [...this.pointers.values()];
          this.zoomAt(d / this.pinch, (pts[0].x + pts[1].x) / 2 - r.left, (pts[0].y + pts[1].y) / 2 - r.top);
          this.tz = this.zoom;
          this.anchor = null;
        }
        this.pinch = d;
      }
    });
    const end = (e: PointerEvent) => {
      if (this.pointers.size === 1 && this.moved <= tolerance(e)) {
        const r = canvas.getBoundingClientRect();
        const [mx, my] = this.toMap(this.depart.x - r.left, this.depart.y - r.top);
        this.onTap(mx, my);
      } else if (this.pointers.size === 1 && performance.now() - this.lastMove < 80) {
        this.fling = { ...this.dragV };                       // élan au lâcher
      }
      this.pointers.delete(e.pointerId);
      this.pinch = this.pinchDist();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", (e) => this.pointers.delete(e.pointerId));
  }

  private lastMove = 0;

  private pinchDist(): number {
    if (this.pointers.size !== 2) return 0;
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /** Échelle écran / carte. */
  get k(): number {
    // « couvrir » : la carte remplit le cadre dans les deux sens (téléphone allongé comme tablette carrée)
    return Math.max(this.rw / MW, this.rh / MH) * this.zoom;
  }

  toMap(sx: number, sy: number): [number, number] {
    return [this.cx + (sx - this.rx - this.rw / 2) / this.k, this.cy + (sy - this.ry - this.rh / 2) / this.k];
  }

  zoomAt(f: number, sx: number, sy: number): void {
    const [mx, my] = this.toMap(sx, sy);
    this.zoom = Math.min(4, Math.max(MIN_ZOOM, this.zoom * f));
    // garder le point sous le pointeur au même endroit
    this.cx = mx - (sx - this.rx - this.rw / 2) / this.k;
    this.cy = my - (sy - this.ry - this.rh / 2) / this.k;
    this.clamp();
  }

  /** Zoom amorti : fixe la cible, l'image y glisse en douceur (le point sous le pointeur reste en place). */
  zoomTo(z: number, sx: number, sy: number): void {
    this.cible = null;
    this.tz = Math.min(4, Math.max(MIN_ZOOM, z));
    const [mx, my] = this.toMap(sx, sy);
    this.anchor = { mx, my, sx, sy };
  }

  zoomBy(f: number): void {
    this.zoomTo(this.tz * f, this.rx + this.rw / 2, this.ry + this.rh / 2);
  }

  private cible: { x: number; y: number } | null = null;

  /** La vue glisse encore vers un point demandé (focus). */
  get enRoute(): boolean {
    return this.cible !== null;
  }

  /** Centre la vue sur un point de la carte, au zoom donné, en glissant (bouton de centrage). */
  focus(x: number, y: number, z: number, glisse = GLISSE): void {
    this.glisse = glisse;
    this.tz = Math.min(4, Math.max(MIN_ZOOM, z));
    this.anchor = null;
    this.cible = { x, y };
    this.fling = { x: 0, y: 0 };
  }

  /** Vue entière : zoom 1, carte recentrée, en glissant. */
  reset(): void {
    this.tz = 1;
    this.anchor = { mx: MW / 2, my: MH / 2, sx: this.rx + this.rw / 2, sy: this.ry + this.rh / 2 };
    this.fling = { x: 0, y: 0 };
  }

  /** À chaque image : zoom vers sa cible, élan, et mesure de la vitesse. */
  update(dt: number): void {
    if (dt <= 0) return;
    if (Math.abs(this.zoom - this.tz) > 0.0005) {
      const a = 1 - Math.exp(-dt * 10);
      this.zoom += (this.tz - this.zoom) * a;
      if (Math.abs(this.zoom - this.tz) < 0.0005) this.zoom = this.tz;
      if (this.anchor) {
        this.cx = this.anchor.mx - (this.anchor.sx - this.rx - this.rw / 2) / this.k;
        this.cy = this.anchor.my - (this.anchor.sy - this.ry - this.rh / 2) / this.k;
      }
      this.clamp();
      if (this.cible) this.clamp();
    } else this.anchor = null;
    if (this.cible) {
      const a = 1 - Math.exp(-dt * this.glisse);
      const ax = this.cx, ay = this.cy;
      this.cx += (this.cible.x - this.cx) * a;
      this.cy += (this.cible.y - this.cy) * a;
      this.clamp();
      // arrivée : assez près (à 3 points quand la roue attend), ou arrêtée par le bord de la carte
      const reste = Math.hypot(this.cible.x - this.cx, this.cible.y - this.cy);
      const arretee = Math.hypot(this.cx - ax, this.cy - ay) < 0.04;
      if ((reste < (this.glisse > GLISSE ? 3 : 0.5) || arretee) && Math.abs(this.zoom - this.tz) < 0.001) this.cible = null;
    }
    if (Math.hypot(this.fling.x, this.fling.y) > 2) {
      this.cx += this.fling.x * dt;
      this.cy += this.fling.y * dt;
      this.clamp();
      const f = Math.exp(-dt * 4);
      this.fling.x *= f;
      this.fling.y *= f;
    }
    const a = 1 - Math.exp(-dt * 8);
    this.vx += ((this.cx - this.lastCx) / dt - this.vx) * a;
    this.vy += ((this.cy - this.lastCy) / dt - this.vy) * a;
    this.lastCx = this.cx;
    this.lastCy = this.cy;
  }

  pan(dx: number, dy: number): void {
    this.cible = null;
    this.cx -= dx / this.k;
    this.cy -= dy / this.k;
    this.clamp();
  }

  private clamp(): void {
    const hw = this.rw / 2 / this.k;
    const hh = this.rh / 2 / this.k;
    const mx = MW * MARGE;
    const my = MH * MARGE;
    this.cx = Math.min(MW + mx - hw, Math.max(hw - mx, this.cx));
    this.cy = Math.min(MH + my - hh, Math.max(hh - my, this.cy));
    if (hw - mx > MW + mx - hw) this.cx = MW / 2;
    if (hh - my > MH + my - hh) this.cy = MH / 2;
  }

  /** Applique la transformation carte → écran au contexte. */
  apply(g: CanvasRenderingContext2D): void {
    g.translate(this.rx + this.rw / 2, this.ry + this.rh / 2);
    g.scale(this.k, this.k);
    g.translate(-this.cx, -this.cy);
  }
}
