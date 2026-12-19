/**
 * Alerte de famine au-dessus de la citadelle (Thomas, 2026-12-16) : un point d'exclamation et une bulle qui explique
 * que la Peur va monter et que la population va mourir si l'on ne trouve pas vite de la nourriture. Toucher la bulle la
 * replie sur le seul « ! » ; toucher le « ! » la rouvre.
 */
import { tr } from "../i18n/i18n";

export class AlerteFamine {
  private root = document.createElement("div");
  private ouverte = true;
  /** La bulle se replie seule au bout de 8 s réelles ; le « ! » reste (Thomas, 2026-12-18). */
  private ouverteDepuis = 0;
  private actif = false;

  constructor() {
    const css = document.createElement("style");
    css.textContent = `
      .afam{position:fixed;z-index:8;display:none;flex-direction:column-reverse;align-items:center;gap:6px;text-align:center;transform:translate(-50%,-100%);font-family:Georgia,serif;color:#f2ecdc;cursor:pointer;user-select:none}
      .afam.on{display:flex}
      .afam i{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:bold;font-size:18px;background:#2f6fb0;border:2px solid #cfe3ff;box-shadow:0 0 14px rgba(80,150,255,.8);animation:afp 1.1s ease-in-out infinite}
      @keyframes afp{50%{transform:scale(1.15);box-shadow:0 0 22px rgba(90,160,255,1)}}
      .afam span{max-width:230px;font-size:13px;line-height:1.3;padding:7px 10px;background:rgba(14,12,24,.9);border:1px solid rgba(120,170,255,.6);border-radius:8px}
      .afam span b{display:block;font-weight:normal;color:#9cc4ff;letter-spacing:.06em;text-transform:uppercase;font-size:11px;margin-bottom:2px}
      .afam.ferme span{display:none}`;
    document.head.appendChild(css);
    this.root.className = "afam";
    this.root.onclick = (e) => {
      e.stopPropagation();
      this.ouverte = !this.ouverte;
      this.ouverteDepuis = performance.now();
      this.root.classList.toggle("ferme", !this.ouverte);
    };
    this.root.addEventListener("pointerdown", (e) => e.stopPropagation());
    document.body.appendChild(this.root);
    this.texte();
  }

  private contenu = "";

  /**
   * Deux états (Thomas, 2026-12-18 : « meurent de faim alors qu'il reste 10 de nourriture ») :
   * disette = les vivres ne suffiront pas le mois prochain ; famine = il n'y a plus rien, on meurt de faim.
   */
  private texte(stock = 0, besoin = 0, froid = 0): void {
    const html = froid > 0
      ? `<i>!</i><span><b>${tr("Morts de froid")}</b>${tr("{n} habitants sont morts dehors ce mois-ci : bâtissez des Maisons.").replace("{n}", String(froid))}</span>`
      : stock > 0
      ? `<i>!</i><span><b>${tr("Disette")}</b>${tr("Plus que {s} de nourriture pour {c} mangés par mois : trouvez-en.").replace("{s}", String(Math.floor(stock))).replace("{c}", String(Math.ceil(besoin)))}</span>`
      : `<i>!</i><span><b>${tr("Famine")}</b>${tr("Les habitants meurent de faim, la peur augmente.")}</span>`;
    if (html === this.contenu) return;
    this.contenu = html;
    this.root.innerHTML = html;
  }

  /** Montre ou cache l'alerte, posée au-dessus de la citadelle (coordonnées d'écran). */
  maj(famine: boolean, x: number, y: number, visible: boolean, stock = 0, besoin = 0, froid = 0): void {
    if (famine && !this.actif) {
      this.ouverte = true;
      this.ouverteDepuis = performance.now();
      this.root.classList.remove("ferme");
    }
    if (this.ouverte && famine && performance.now() - this.ouverteDepuis > 8000) {
      this.ouverte = false;
      this.root.classList.add("ferme");
    }
    if (famine) this.texte(stock, besoin, froid);
    this.actif = famine;
    this.root.classList.toggle("on", famine && visible);
    if (famine && visible) {
      this.root.style.left = `${x}px`;
      this.root.style.top = `${y}px`;
    }
  }
}
