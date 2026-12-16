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
      .tps:not(.arret) .pp{animation:pp 2.4s ease-in-out infinite}
      .tps.vite{border-color:#ffd678 !important;box-shadow:0 0 12px rgba(255,214,120,.55)}
      .tps.vite .chev i{color:#ffd678}
      .tps.arret{border-color:rgba(150,190,255,.8) !important;box-shadow:0 0 12px rgba(150,190,255,.45)}
      .tps.arret .pp{color:#bcd2ff}
      .pause-ecran{position:fixed;z-index:8;pointer-events:none;display:none;align-items:center;justify-content:center;font:20px Georgia,serif;letter-spacing:.3em;color:#e6eeff;text-shadow:0 2px 6px #000;background:rgba(10,14,30,.28);box-shadow:inset 0 0 0 3px rgba(150,190,255,.35)}
      .pause-ecran.on{display:flex}
      .pause-ecran span{padding:6px 18px;border-radius:8px;background:rgba(10,14,30,.6);border:1px solid rgba(150,190,255,.45)}
      @keyframes chev{0%,100%{opacity:.25}30%{opacity:1}60%{opacity:.25}}
      @keyframes pp{0%,100%{opacity:1}50%{opacity:.55}}`;
    document.head.appendChild(css);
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

  /** Voile « PAUSE » sur la carte (Thomas, 2026-12-16 : « il faut vraiment qu'on comprenne si on est en pause »). */
  readonly voile = document.createElement("div");

  /** Place le voile de pause sur le cadre de la carte ; caché quand un panneau (arbre, économie…) met en pause. */
  placeVoile(rx: number, ry: number, rw: number, rh: number, cache: boolean): void {
    const v = this.voile;
    if (!v.parentNode) {
      v.className = "pause-ecran";
      v.innerHTML = `<span>❚❚ ${tr("PAUSE")}</span>`;
      document.body.appendChild(v);
    }
    v.classList.toggle("on", this.horloge.enPause && !cache);
    Object.assign(v.style, { left: `${rx}px`, top: `${ry}px`, width: `${rw}px`, height: `${rh}px` });
  }

  update(scale: number): void {
    const key = `${scale}|${this.horloge.enPause}|${this.horloge.vitesse}`;
    if (key === this.last) return;
    this.last = key;
    // même largeur que les boutons carrés du bandeau (paramètres, arbre, centrage)
    this.root.style.width = `${Math.round(62 * scale)}px`;
    this.play.style.fontSize = `${Math.round(15 * scale)}px`;
    this.fast.style.fontSize = `${Math.round(12 * scale)}px`;
    this.play.innerHTML = `<span class="pp">${this.horloge.enPause ? "▶" : "❚❚"}</span>`;
    const k = Math.max(1, VITESSES.indexOf(this.horloge.vitesse) + 1);
    this.root.classList.toggle("arret", this.horloge.enPause);
    this.root.classList.toggle("vite", !this.horloge.enPause && k > 1);
    this.root.style.setProperty("--d", `${(1.2 / k).toFixed(2)}s`);
    this.fast.innerHTML = `<span class="chev"><i>›</i><i>›</i><i>›</i></span>×${k}`;
  }
}
