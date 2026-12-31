/**
 * D385 (Thomas, 2026-12-31) : l'âge est passé, son chiffre part de la citadelle et rejoint la grande lune. Le chiffre de
 * la lune ne change qu'à l'arrivée. L'envol attend que les fenêtres soient fermées ; il ne retient jamais le jeu.
 */
import { dessinerEnvol, ENVOL, peindreSigne } from "../render/age_pret";

const FENETRES = ".arb.on,.evt.on,.objg.on,.grand.on";

export class EnvolAge {
  private attente: { partie: unknown; de: number; chiffre: string } | null = null;
  private debut = -1;
  private el: HTMLCanvasElement | null = null;
  private signe: HTMLCanvasElement | null = null;
  private calme = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** L'âge vient de passer de `de` au suivant, écrit `chiffre`. */
  lancer(partie: unknown, de: number, chiffre: string): void {
    if (this.calme) return;
    this.finir();
    this.attente = { partie, de, chiffre };
  }

  /** Un chiffre est en route : la bulle de l'âge d'après attend son arrivée. */
  get enCours(): boolean {
    return this.attente !== null;
  }

  /** Âge à écrire dans la lune : l'ancien tant que le chiffre n'est pas arrivé. */
  age(partie: unknown, vrai: number): number {
    const a = this.attente;
    return a && a.partie === partie && (this.debut < 0 || performance.now() / 1000 - this.debut < ENVOL.lever + ENVOL.vol) ? a.de : vrai;
  }

  /** À chaque image. `visible` = carte à l'écran, sans menu ; `centreLune` = centre et rayon de la grande lune à l'écran. */
  maj(partie: unknown, visible: boolean, citadelle: [number, number], centreLune: () => [number, number, number]): void {
    if (!this.attente) return;
    if (this.attente.partie !== partie) return this.finir();
    const t = performance.now() / 1000;
    if (this.debut < 0) {
      if (!visible || document.querySelector(FENETRES)) return;
      this.debut = t;
    }
    const e = t - this.debut;
    if (!visible || e > ENVOL.lever + ENVOL.vol + ENVOL.eclat) return this.finir();
    const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (!this.el) {
      this.el = document.createElement("canvas");
      this.el.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:13;pointer-events:none";
      document.body.appendChild(this.el);
      this.signe = peindreSigne(this.attente.chiffre, dpr);
    }
    if (this.el.width !== Math.round(W * dpr) || this.el.height !== Math.round(H * dpr)) {
      this.el.width = Math.round(W * dpr);
      this.el.height = Math.round(H * dpr);
    }
    const g = this.el.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    // citadelle hors de l'écran : le chiffre part du bord le plus proche
    const x = Math.max(50, Math.min(W - 50, citadelle[0])), y = Math.max(110, Math.min(H - 60, citadelle[1]));
    const [lx, ly, r] = centreLune();
    dessinerEnvol(g, this.signe!, x, y, lx, ly, r, e);
  }

  private finir(): void {
    this.attente = null;
    this.debut = -1;
    this.el?.remove();
    this.el = this.signe = null;
  }
}
