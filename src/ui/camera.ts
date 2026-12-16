/**
 * Zoom et déplacement sur la carte : molette (autour du pointeur), pincement à deux doigts, glisser pour déplacer.
 * Un appui court sans glisser est un « clic » sur la carte (coordonnées de la carte, 1280 × 720).
 */
export const MW = 1280;
export const MH = 720;

export class Camera {
  zoom = 1;
  cx = MW / 2;
  cy = MH / 2;
  /** Rectangle de l'écran où la carte est affichée (mis à jour à chaque image). */
  rx = 0;
  ry = 0;
  rw = MW;
  rh = MH;
  private pointers = new Map<number, { x: number; y: number }>();
  private moved = 0;
  private pinch = 0;

  constructor(canvas: HTMLCanvasElement, private onTap: (mx: number, my: number) => void) {
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      this.zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.moved = 0;
      this.pinch = this.pinchDist();
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.pointers.size === 1) {
        this.moved += Math.abs(dx) + Math.abs(dy);
        if (this.moved > 6) this.pan(dx, dy);
      } else if (this.pointers.size === 2) {
        this.moved = 99;
        const d = this.pinchDist();
        if (this.pinch > 0 && d > 0) {
          const r = canvas.getBoundingClientRect();
          const pts = [...this.pointers.values()];
          this.zoomAt(d / this.pinch, (pts[0].x + pts[1].x) / 2 - r.left, (pts[0].y + pts[1].y) / 2 - r.top);
        }
        this.pinch = d;
      }
    });
    const end = (e: PointerEvent) => {
      if (this.pointers.size === 1 && this.moved <= 6) {
        const r = canvas.getBoundingClientRect();
        const [mx, my] = this.toMap(e.clientX - r.left, e.clientY - r.top);
        if (mx >= 0 && my >= 0 && mx < MW && my < MH) this.onTap(mx, my);
      }
      this.pointers.delete(e.pointerId);
      this.pinch = this.pinchDist();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", (e) => this.pointers.delete(e.pointerId));
  }

  private pinchDist(): number {
    if (this.pointers.size !== 2) return 0;
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /** Échelle écran / carte. */
  get k(): number {
    return (this.rw / MW) * this.zoom;
  }

  toMap(sx: number, sy: number): [number, number] {
    return [this.cx + (sx - this.rx - this.rw / 2) / this.k, this.cy + (sy - this.ry - this.rh / 2) / this.k];
  }

  zoomAt(f: number, sx: number, sy: number): void {
    const [mx, my] = this.toMap(sx, sy);
    this.zoom = Math.min(4, Math.max(1, this.zoom * f));
    // garder le point sous le pointeur au même endroit
    this.cx = mx - (sx - this.rx - this.rw / 2) / this.k;
    this.cy = my - (sy - this.ry - this.rh / 2) / this.k;
    this.clamp();
  }

  zoomBy(f: number): void {
    this.zoomAt(f, this.rx + this.rw / 2, this.ry + this.rh / 2);
  }

  reset(): void {
    this.zoom = 1;
    this.cx = MW / 2;
    this.cy = MH / 2;
  }

  pan(dx: number, dy: number): void {
    this.cx -= dx / this.k;
    this.cy -= dy / this.k;
    this.clamp();
  }

  private clamp(): void {
    const hw = MW / 2 / this.zoom;
    const hh = MH / 2 / this.zoom;
    this.cx = Math.min(MW - hw, Math.max(hw, this.cx));
    this.cy = Math.min(MH - hh, Math.max(hh, this.cy));
  }

  /** Applique la transformation carte → écran au contexte. */
  apply(g: CanvasRenderingContext2D): void {
    g.translate(this.rx + this.rw / 2, this.ry + this.rh / 2);
    g.scale(this.k, this.k);
    g.translate(-this.cx, -this.cy);
  }
}
