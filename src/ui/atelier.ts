/**
 * Ruban d'outils de l'atelier de création (Thomas, 2026-12-16 : « Il ne sera pas dans le jeu final »).
 * Absent de la version publique (__PUBLIC__). Ruban repliable en haut de l'écran.
 */
import { tr } from "../i18n/i18n";
import type { AnimatedMap, Options } from "../render/carte";
import type { Camera } from "./camera";

export type Mode = "selection" | "explorer";

export class Atelier {
  mode: Mode = "selection";
  private root = document.createElement("div");

  constructor(private map: AnimatedMap, private cam: Camera) {
    const css = document.createElement("style");
    css.textContent = `
      .atl{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:10;font:13px/1.2 system-ui,sans-serif;color:#ece8f6}
      .atl .bar{display:flex;flex-wrap:wrap;gap:4px;padding:6px;background:rgba(20,16,32,.88);border:1px solid #5a4e78;border-top:0;border-radius:0 0 8px 8px;max-width:96vw}
      .atl.ferme .bar{display:none}
      .atl button{font:inherit;color:inherit;background:#2c2444;border:1px solid #5a4e78;border-radius:5px;padding:6px 9px;min-height:32px;cursor:pointer}
      .atl button.on{background:#6b5a2a;border-color:#ffd678}
      .atl .tog{display:block;margin:0 auto;border-radius:0 0 8px 8px;border-top:0;padding:3px 14px;min-height:22px}`;
    document.head.appendChild(css);
    this.root.className = "atl ferme";
    const bar = document.createElement("div");
    bar.className = "bar";
    const tog = document.createElement("button");
    tog.className = "tog";
    tog.textContent = tr("Atelier") + " ▾";
    tog.onclick = () => {
      this.root.classList.toggle("ferme");
      tog.textContent = tr("Atelier") + (this.root.classList.contains("ferme") ? " ▾" : " ▴");
    };
    const modes: [Mode, string][] = [["selection", "Sélection"], ["explorer", "Explorer / cacher"]];
    const modeBtns: HTMLButtonElement[] = [];
    for (const [m, label] of modes) {
      const b = this.btn(bar, label, () => {
        this.mode = m;
        modeBtns.forEach((x, i) => x.classList.toggle("on", modes[i][0] === m));
      });
      modeBtns.push(b);
    }
    modeBtns[0].classList.add("on");
    this.btn(bar, "Tout révéler", () => this.map.setAllHidden(false));
    this.btn(bar, "Tout cacher", () => this.map.setAllHidden(true));
    const opts: [keyof Options, string][] = [["pictos", "Pictos"], ["oiseaux", "Oiseaux"], ["voiles", "Voiles"], ["eclaircies", "Éclaircies"]];
    for (const [k, label] of opts) {
      const b = this.btn(bar, label, () => {
        this.map.options[k] = !this.map.options[k];
        b.classList.toggle("on", this.map.options[k]);
      });
      b.classList.toggle("on", this.map.options[k]);
    }
    this.btn(bar, "Zoom avant", () => this.cam.zoomBy(1.4));
    this.btn(bar, "Zoom arrière", () => this.cam.zoomBy(1 / 1.4));
    this.btn(bar, "Vue entière", () => this.cam.reset());
    this.root.append(bar, tog);
    document.body.appendChild(this.root);
  }

  private btn(parent: HTMLElement, label: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement("button");
    b.textContent = tr(label);
    b.onclick = fn;
    parent.appendChild(b);
    return b;
  }

  /** Appui sur la carte, selon le mode de l'atelier. */
  tap(mx: number, my: number): void {
    const id = this.map.regionAt(mx, my);
    if (id === null) return;
    if (this.mode === "explorer") {
      this.map.setHidden(id, !this.map.hidden.has(id));
    } else {
      this.map.select(this.map.hidden.has(id) || this.map.selected === id ? null : id);
    }
  }
}
