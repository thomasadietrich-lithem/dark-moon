/**
 * Commandes du temps, collées à gauche de la frise et dessinées comme elle (même fond, même bord, même hauteur) :
 * pause / lecture en haut, accélérer (×1, ×2, ×3) en bas. Elles font partie du jeu, pas seulement de l'atelier.
 * Boutons HTML posés sur le canevas, recalés à chaque image.
 */
import type { Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";

/** ×1 = 0,5 jour par seconde, ×2 = 1, ×3 = 1,5. */
const VITESSES = [0.5, 1, 1.5];

export class CommandesTemps {
  private root = document.createElement("div");
  private play = document.createElement("button");
  private fast = document.createElement("button");
  private last = "";

  constructor(private horloge: Horloge) {
    const css = document.createElement("style");
    css.textContent = `
      .tps{position:fixed;z-index:9;display:flex;flex-direction:column;box-sizing:border-box;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);overflow:hidden}
      .tps button{flex:1;font-family:Georgia,serif;color:#f2ecdc;background:none;border:0;cursor:pointer;padding:0}
      .tps button+button{border-top:1px solid rgba(255,214,120,.25)}
      .tps button:hover{background:rgba(255,214,120,.14)}`;
    document.head.appendChild(css);
    this.root.className = "tps";
    this.play.onclick = () => {
      this.horloge.enPause = !this.horloge.enPause;
    };
    this.fast.onclick = () => {
      const i = VITESSES.indexOf(this.horloge.vitesse);
      this.horloge.vitesse = VITESSES[(i + 1) % VITESSES.length];
      this.horloge.enPause = false;
    };
    this.play.title = tr("Pause / lecture");
    this.fast.title = tr("Accélérer");
    this.root.append(this.play, this.fast);
    document.body.appendChild(this.root);
  }

  /** Colle le bloc à gauche de la frise : rightEdge = bord gauche de la frise, top et h = sa hauteur (pixels d'écran). */
  place(rightEdge: number, top: number, h: number, scale: number): void {
    const w = Math.round(52 * scale);
    const key = `${rightEdge}|${top}|${h}|${this.horloge.enPause}|${this.horloge.vitesse}`;
    if (key === this.last) return;
    this.last = key;
    const s = this.root.style;
    s.left = `${rightEdge - w - 6 * scale}px`;
    s.top = `${top}px`;
    s.width = `${w}px`;
    s.height = `${h}px`;
    s.borderRadius = `${8 * scale}px`;
    this.play.style.fontSize = `${Math.round(15 * scale)}px`;
    this.fast.style.fontSize = `${Math.round(12 * scale)}px`;
    this.play.textContent = this.horloge.enPause ? "▶" : "❚❚";
    const k = VITESSES.indexOf(this.horloge.vitesse) + 1;
    this.fast.textContent = `▶▶ ×${k > 0 ? k : 1}`;
  }
}
