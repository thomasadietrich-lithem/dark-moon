/**
 * Alerte de famine au-dessus de la citadelle (Thomas, 2026-12-16) : un point d'exclamation et une bulle qui explique
 * que la Peur va monter et que la population va mourir si l'on ne trouve pas vite de la nourriture. Toucher la bulle la
 * replie sur le seul « ! » ; toucher le « ! » la rouvre.
 */
import { tr } from "../i18n/i18n";

export class AlerteFamine {
  private root = document.createElement("div");
  private ouverte = true;
  private actif = false;

  constructor() {
    const css = document.createElement("style");
    css.textContent = `
      .afam{position:fixed;z-index:8;display:none;flex-direction:column-reverse;align-items:center;gap:6px;text-align:center;transform:translate(-50%,-100%);font-family:Georgia,serif;color:#f2ecdc;cursor:pointer;user-select:none}
      .afam.on{display:flex}
      .afam i{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:bold;font-size:18px;background:#c0302a;border:2px solid #ffd2c0;box-shadow:0 0 14px rgba(255,80,60,.8);animation:afp 1.1s ease-in-out infinite}
      @keyframes afp{50%{transform:scale(1.15);box-shadow:0 0 22px rgba(255,80,60,1)}}
      .afam span{max-width:230px;font-size:13px;line-height:1.3;padding:7px 10px;background:rgba(14,12,24,.9);border:1px solid rgba(255,120,100,.6);border-radius:8px}
      .afam span b{display:block;font-weight:normal;color:#ff9a86;letter-spacing:.06em;text-transform:uppercase;font-size:11px;margin-bottom:2px}
      .afam.ferme span{display:none}`;
    document.head.appendChild(css);
    this.root.className = "afam";
    this.root.onclick = (e) => {
      e.stopPropagation();
      this.ouverte = !this.ouverte;
      this.root.classList.toggle("ferme", !this.ouverte);
    };
    this.root.addEventListener("pointerdown", (e) => e.stopPropagation());
    document.body.appendChild(this.root);
    this.texte();
  }

  private texte(): void {
    this.root.innerHTML = `<i>!</i><span><b>${tr("Famine")}</b>${tr("Les habitants meurent de faim. La Peur va monter et la population mourra si l'on ne trouve pas vite de la nourriture.")}</span>`;
  }

  /** Montre ou cache l'alerte, posée au-dessus de la citadelle (coordonnées d'écran). */
  maj(famine: boolean, x: number, y: number, visible: boolean): void {
    if (famine && !this.actif) {
      this.ouverte = true;
      this.texte();
      this.root.classList.remove("ferme");
    }
    this.actif = famine;
    this.root.classList.toggle("on", famine && visible);
    if (famine && visible) {
      this.root.style.left = `${x}px`;
      this.root.style.top = `${y}px`;
    }
  }
}
