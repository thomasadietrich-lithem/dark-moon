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
    const css = document.createElement("style");
    // animation (Thomas, 2026-12-16 : « pour qu'on comprenne que ça tourne vite ou pas ») : trois chevrons qui
    // s'allument l'un après l'autre, d'autant plus vite que le temps va vite ; immobiles en pause
    css.textContent = `
      .tps .chev{display:inline-flex;gap:1px;margin-right:3px;vertical-align:middle}
      .tps .chev i{font-style:normal;opacity:.3;animation:chev var(--d,1.2s) linear infinite}
      .tps .chev i:nth-child(2){animation-delay:calc(var(--d,1.2s) / 3)}
      .tps .chev i:nth-child(3){animation-delay:calc(var(--d,1.2s) * 2 / 3)}
      .tps.arret .chev i{animation:none;opacity:.3}
      .tps .pp{display:inline-block}
      .tps.v2{border-color:#f0a050 !important;box-shadow:0 0 12px rgba(240,160,80,.55)}
      .tps.v3{border-color:#ff5a46 !important;box-shadow:0 0 14px rgba(255,90,70,.65)}
      .tps.v2 .vx,.tps.v2 .chev i{color:#f0a050}
      .tps.v3 .vx,.tps.v3 .chev i{color:#ff5a46}
      .tps.arret{animation:pauseBleu 1.2s ease-in-out infinite}
      .tps.arret .pp,.tps.arret .vx{color:#bcd2ff}
      @keyframes pauseBleu{0%,100%{border-color:rgba(150,190,255,.95);box-shadow:0 0 14px rgba(120,170,255,.7);background-color:rgba(40,60,120,.55)}50%{border-color:rgba(150,190,255,.25);box-shadow:0 0 0 rgba(120,170,255,0);background-color:rgba(14,12,24,.74)}}
      @keyframes clig{50%{opacity:.15}}
      .tps .vx{font-weight:bold;letter-spacing:.02em;text-shadow:0 1px 2px #000}
      .tps .chev{font-size:.75em}
      @keyframes chev{0%,100%{opacity:.25}30%{opacity:1}60%{opacity:.25}}
      @keyframes pp{0%,100%{opacity:1}50%{opacity:.55}}
      .tps.tel{flex-direction:row}
      .tps.tel button+button{border-top:0;border-left:1px solid rgba(255,214,120,.25)}
      .tps.tel .chev{display:flex;margin:0 0 1px}
      .tps.tel .fast{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}`;
    document.head.appendChild(css);
    // la pause écrase la vitesse ; au clic suivant, on repart à ×1 (Thomas, 2026-12-16)
    this.play.onclick = () => {
      if (this.horloge.enPause) this.horloge.vitesse = VITESSES[0];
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

  /**
   * tel : interface téléphone (Thomas, 2026-12-17 : « sinon les touches sont trop petites ») : lecture / pause et
   * avance rapide côte à côte, deux boutons carrés de la hauteur du bandeau au lieu de deux demi-boutons empilés.
   */
  update(scale: number, tel = false): void {
    const key = `${scale}|${this.horloge.enPause}|${this.horloge.vitesse}|${tel}`;
    if (key === this.last) return;
    this.last = key;
    this.root.classList.toggle("tel", tel);
    this.fast.classList.toggle("fast", tel);
    // même largeur que les boutons carrés du bandeau (paramètres, arbre, centrage) ; deux carrés sur téléphone
    this.root.style.width = `${Math.round(62 * scale * (tel ? 2 : 1))}px`;
    this.play.style.fontSize = `${Math.round(15 * scale * (tel ? 1.6 : 1))}px`;
    this.fast.style.fontSize = `${Math.round(16 * scale * (tel ? 1.3 : 1))}px`;
    // en pause : le picto pause clignote sur le widget (Thomas, 2026-12-16 : « plutôt qu'un pop-up pause ») ; sinon ▶
    this.play.innerHTML = `<span class="pp">${this.horloge.enPause ? "❚❚" : "▶"}</span>`;
    const k = Math.max(1, VITESSES.indexOf(this.horloge.vitesse) + 1);
    this.root.classList.toggle("arret", this.horloge.enPause);
    // ×1 blanc, ×2 orange, ×3 rouge (Thomas, 2026-12-16)
    this.root.classList.toggle("v2", !this.horloge.enPause && k === 2);
    this.root.classList.toggle("v3", !this.horloge.enPause && k >= 3);
    this.root.style.setProperty("--d", `${(1.2 / k).toFixed(2)}s`);
    this.fast.innerHTML = this.horloge.enPause
      ? `<span class="vx" style="font-size:.78em;letter-spacing:0">${tr("PAUSE")}</span>`
      : `<span class="chev"><i>›</i><i>›</i><i>›</i></span><span class="vx">×${k}</span>`;
  }
}
