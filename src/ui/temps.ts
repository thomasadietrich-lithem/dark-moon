/**
 * Commandes du temps, dans le bandeau du haut, à gauche de la frise et dessinées comme elle (même fond, même bord,
 * même hauteur) : pause / lecture en haut, accélérer (×1, ×2, ×3) en bas.
 */
import { VITESSES, type Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";

const PAUSE = '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>';
const LECTURE = '<svg viewBox="0 0 24 24"><path d="M6 3.5v17l14-8.5z"/></svg>';

export class CommandesTemps {
  readonly root = document.createElement("div");
  private play = document.createElement("button");
  private fast = document.createElement("button");
  private last = "";

  constructor(private horloge: Horloge) {
    this.root.className = "tps wid";
    const css = document.createElement("style");
    // animation (Thomas, 2026-12-16 : « pour qu'on comprenne que ça tourne vite ou pas ») : trois chevrons qui
    // s'allument l'un après l'autre, d'autant plus vite que le temps va vite ; immobiles en pause. D458 (Thomas, 2027-01-01) :
    // un, deux ou trois triangles allumés disent la vitesse, et le bouton du haut montre ce qu'il va faire (❚❚ ou ▶)
    css.textContent = `
      .tps button svg{display:block;fill:currentColor}
      .tps .pl svg{width:1.4em;height:1.4em;margin:auto}
      .tps .vt{display:flex;align-items:center;justify-content:center;gap:.2em;line-height:1}
      .tps .tri{display:flex;gap:.12em}
      .tps .tri svg{width:.58em;height:.64em;opacity:.22}
      .tps .tri svg.on{opacity:1;animation:tri var(--d,1.2s) linear infinite}
      .tps .tri svg:nth-child(2){animation-delay:calc(var(--d,1.2s) / 3)}
      .tps .tri svg:nth-child(3){animation-delay:calc(var(--d,1.2s) * 2 / 3)}
      .tps.arret .tri svg{animation:none}
      .tps.arret .pl{background:rgba(110,160,255,.42);color:#fff}
      .tps.arret .vt{opacity:.75}
      .tps.v2{border-color:#f0a050 !important;box-shadow:0 0 12px rgba(240,160,80,.55)}
      .tps.v3{border-color:#ff5a46 !important;box-shadow:0 0 14px rgba(255,90,70,.65)}
      .tps.v2 .vt{color:#f0a050}
      .tps.v3 .vt{color:#ff5a46}
      .tps.arret{animation:pauseBleu 1.2s ease-in-out infinite}
      @keyframes pauseBleu{0%,100%{border-color:rgba(150,190,255,.95);box-shadow:0 0 14px rgba(120,170,255,.7);background-color:rgba(40,60,120,.55)}50%{border-color:rgba(150,190,255,.25);box-shadow:0 0 0 rgba(120,170,255,0);background-color:rgba(14,12,24,.74)}}
      @keyframes clig{50%{opacity:.15}}
      .tps .vx{font-weight:bold;letter-spacing:.02em;text-shadow:0 1px 2px #000}
      @keyframes tri{0%,60%,100%{opacity:.6}30%{opacity:1}}
      .tps.tel{flex-direction:row}
      .tps.tel button+button{border-top:0;border-left:1px solid rgba(255,214,120,.25)}
      .tps.tel .vt{flex-direction:column}`;
    document.head.appendChild(css);
    // la pause écrase la vitesse : on repart à ×1 (Thomas, 2026-12-16), sauf si une autre est choisie pendant la pause (D458)
    this.play.onclick = () => {
      this.horloge.enPause = !this.horloge.enPause;
      if (this.horloge.enPause) this.horloge.vitesse = VITESSES[0];
    };
    this.fast.onclick = () => {
      const i = VITESSES.indexOf(this.horloge.vitesse);
      this.horloge.vitesse = VITESSES[(i + 1) % VITESSES.length];
    };
    this.play.className = "pl";
    this.fast.className = "vt";
    this.play.title = tr("Pause / lecture");
    this.fast.title = tr("Accélérer");
    this.root.append(this.play, this.fast);
  }

  /**
   * tel : interface téléphone (Thomas, 2026-12-17 : « sinon les touches sont trop petites ») : lecture / pause et
   * avance rapide côte à côte, deux boutons carrés de la hauteur du bandeau au lieu de deux demi-boutons empilés.
   */
  update(scale: number, tel = false): void {
    const key = `${scale}|${this.horloge.enPause}|${this.horloge.vitesse}|${tel}`;
    if (key === this.last) return;
    this.last = key;
    this.root.classList.toggle("tel", tel);
    // même largeur que les boutons carrés du bandeau (paramètres, arbre, centrage) ; deux carrés sur téléphone
    this.root.style.width = `${Math.round(62 * scale * (tel ? 2 : 1))}px`;
    this.play.style.fontSize = `${Math.round(15 * scale * (tel ? 1.6 : 1))}px`;
    this.fast.style.fontSize = `${Math.round(16 * scale * (tel ? 1.3 : 1))}px`;
    this.play.innerHTML = this.horloge.enPause ? LECTURE : PAUSE;
    const k = Math.max(1, VITESSES.indexOf(this.horloge.vitesse) + 1);
    this.root.classList.toggle("arret", this.horloge.enPause);
    // ×1 blanc, ×2 orange, ×3 rouge (Thomas, 2026-12-16)
    this.root.classList.toggle("v2", !this.horloge.enPause && k === 2);
    this.root.classList.toggle("v3", !this.horloge.enPause && k >= 3);
    this.root.style.setProperty("--d", `${(1.2 / k).toFixed(2)}s`);
    this.fast.innerHTML = `<span class="tri">${VITESSES.map((_, i) => `<svg viewBox="0 0 9 10"${i < k ? ' class="on"' : ""}><path d="M0 0l9 5-9 5z"/></svg>`).join("")}</span><span class="vx">×${k}</span>`;
  }
}
