/**
 * Commandes du temps, à gauche de la frise : pause / lecture et accélérer (×1, ×10, ×40).
 * Elles font partie du jeu (pas seulement de l'atelier). Boutons HTML posés sur le canevas, recalés à chaque image.
 */
import type { Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";

const VITESSES = [1, 10, 40];

export class CommandesTemps {
  private root = document.createElement("div");
  private play = document.createElement("button");
  private fast = document.createElement("button");

  constructor(private horloge: Horloge) {
    const css = document.createElement("style");
    css.textContent = `
      .tps{position:fixed;z-index:9;display:flex;gap:4px}
      .tps button{font:13px/1 system-ui,sans-serif;color:#f2ecdc;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:7px;min-width:34px;height:30px;padding:0 8px;cursor:pointer}
      .tps button:hover{border-color:#ffd678}`;
    document.head.appendChild(css);
    this.root.className = "tps";
    this.play.onclick = () => {
      this.horloge.enPause = !this.horloge.enPause;
      this.refresh();
    };
    this.fast.onclick = () => {
      const i = VITESSES.indexOf(this.horloge.vitesse);
      this.horloge.vitesse = VITESSES[(i + 1) % VITESSES.length];
      this.horloge.enPause = false;
      this.refresh();
    };
    this.play.title = tr("Pause / lecture");
    this.fast.title = tr("Accélérer");
    this.root.append(this.play, this.fast);
    document.body.appendChild(this.root);
    this.refresh();
  }

  refresh(): void {
    this.play.textContent = this.horloge.enPause ? "▶" : "⏸";
    this.fast.textContent = `▶▶ ×${this.horloge.vitesse}`;
  }

  /** right / top : bord gauche de la frise et son haut, en pixels d'écran (la page = le canevas). */
  place(rightEdge: number, top: number, h: number): void {
    const r = this.root;
    r.style.left = "";
    r.style.right = `${window.innerWidth - rightEdge + 6}px`;
    r.style.top = `${top + (h - 30) / 2}px`;
  }
}
