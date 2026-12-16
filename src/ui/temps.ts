/**
 * Commandes du temps, dans le bandeau du haut, à gauche de la frise et dessinées comme elle (même fond, même bord,
 * même hauteur) : pause / lecture en haut, accélérer (×1, ×2, ×3) en bas.
 */
import { VITESSES, type Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";


export class CommandesTemps {
  readonly root = document.createElement("div");
  private play = document.createElement("button");
  private fast = document.createElement("button");
  private last = "";

  constructor(private horloge: Horloge) {
    this.root.className = "tps wid";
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
  }

  update(scale: number): void {
    const key = `${scale}|${this.horloge.enPause}|${this.horloge.vitesse}`;
    if (key === this.last) return;
    this.last = key;
    // même largeur que les boutons carrés du bandeau (paramètres, arbre, centrage)
    this.root.style.width = `${Math.round(62 * scale)}px`;
    this.play.style.fontSize = `${Math.round(15 * scale)}px`;
    this.fast.style.fontSize = `${Math.round(12 * scale)}px`;
    this.play.textContent = this.horloge.enPause ? "▶" : "❚❚";
    const k = VITESSES.indexOf(this.horloge.vitesse) + 1;
    this.fast.textContent = `▶▶ ×${k > 0 ? k : 1}`;
  }
}
