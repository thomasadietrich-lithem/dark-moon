/**
 * Paysage obligatoire (Thomas, 2026-12-18, C123) : en portrait, un voile demande de tourner l'appareil et le jeu
 * reste en pause ; au premier toucher, on tente de verrouiller l'écran en paysage (appli installée ou plein écran).
 */
import { tr } from "../i18n/i18n";

export class Paysage {
  private voile = document.createElement("div");
  portrait = false;

  constructor() {
    const st = document.createElement("style");
    st.textContent = `
.pays{position:fixed;inset:0;z-index:100;display:none;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#16141d;color:#efe3c4;font-family:Georgia,serif;text-align:center;padding:24px}
.pays.on{display:flex}
.pays svg{width:84px;height:84px;animation:paysT 2.4s ease-in-out infinite}
.pays p{margin:0;font-size:18px;line-height:1.4;max-width:260px}
@keyframes paysT{0%,25%{transform:rotate(0)}55%,100%{transform:rotate(-90deg)}}`;
    document.head.appendChild(st);
    this.voile.className = "pays";
    this.voile.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="14" y="4" width="20" height="40" rx="4"/><line x1="21" y1="38" x2="27" y2="38"/></svg><p></p>`;
    document.body.appendChild(this.voile);
    const maj = () => this.maj();
    window.addEventListener("resize", maj);
    window.addEventListener("orientationchange", maj);
    // C193 (Thomas, 2026-12-19 : « il devrait simplement s'afficher à l'horizontale, quelle que soit l'orientation ») :
    // le verrouillage en paysage n'est permis qu'en plein écran ; au premier toucher sur téléphone ou tablette, on passe en
    // plein écran puis on verrouille. Là où le système refuse (iPhone dans Safari), le voile reste le dernier recours.
    const verrou = () => {
      if (!matchMedia("(pointer: coarse)").matches) return;
      const o = (screen as unknown as { orientation?: { lock?: (o: string) => Promise<void> } }).orientation;
      const lock = () => o?.lock?.("landscape").then(() => this.maj()).catch(() => undefined);
      const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
      if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: "hide" }).then(lock, lock);
      else lock();
    };
    window.addEventListener("pointerdown", verrou);
    this.voile.addEventListener("pointerdown", verrou);
    this.maj();
  }

  /**
   * Portrait interdit partout (Thomas, 2026-12-18 23 h 27 : « le mode vertical, ça devrait être interdit ») :
   * téléphone ou tablette tenus debout, mais aussi fenêtre de PC ou panneau plus haut que large.
   */
  maj(): void {
    const tactile = matchMedia("(pointer: coarse)").matches;
    this.portrait = window.innerHeight > window.innerWidth;
    this.voile.querySelector("p")!.textContent = tactile
      ? tr("Touchez l'écran pour jouer en paysage.")
      : tr("Élargissez la fenêtre : le jeu se joue en paysage.");
    this.voile.classList.toggle("on", this.portrait);
  }
}
