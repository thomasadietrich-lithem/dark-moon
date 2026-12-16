/**
 * Ruban d'outils de l'atelier de création (Thomas, 2026-12-16 : « Il ne sera pas dans le jeu final »).
 * Absent de la version publique (__PUBLIC__). Ruban repliable en haut de l'écran, rangé en quatre groupes :
 * Carte, Temps, Affichage, Vue.
 */
import { tr } from "../i18n/i18n";
import type { AnimatedMap, Options } from "../render/carte";
import type { Camera } from "./camera";
import { SAISONS, SAISON_NOM, type Horloge } from "../core/calendrier";

export type Mode = "selection" | "explorer";

export class Atelier {
  mode: Mode = "selection";
  private root = document.createElement("div");

  constructor(private map: AnimatedMap, private cam: Camera, private horloge: Horloge) {
    const css = document.createElement("style");
    css.textContent = `
      .atl{position:fixed;top:0;left:8px;z-index:10;font:12px/1.2 system-ui,sans-serif;color:#ece8f6}
      .atl .bar{display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:rgba(20,16,32,.9);border:1px solid #5a4e78;border-top:0;border-radius:0 0 8px 8px;max-width:calc(100vw - 390px);min-width:280px}
      .atl.ferme .bar{display:none}
      .atl .grp{display:flex;flex-direction:column;gap:3px;padding:4px 6px;border:1px solid #3c3256;border-radius:6px}
      .atl .grp b{font-weight:600;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#bfb2dc}
      .atl .row{display:flex;flex-wrap:wrap;gap:3px}
      .atl button{font:inherit;color:inherit;background:#2c2444;border:1px solid #5a4e78;border-radius:5px;padding:5px 8px;min-height:30px;cursor:pointer}
      .atl button.on{background:#6b5a2a;border-color:#ffd678}
      .atl .tog{display:block;margin:0;border-radius:0 0 8px 8px;border-top:0;padding:3px 14px;min-height:22px}`;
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

    // Carte : sélection ou exploration (seulement les cases voisines d'une case découverte), tout révéler / cacher
    const carte = this.group(bar, "Carte");
    const modes: [Mode, string][] = [["selection", "Sélection"], ["explorer", "Explorer / cacher"]];
    const modeBtns: HTMLButtonElement[] = [];
    for (const [m, label] of modes) {
      const b = this.btn(carte, label, () => {
        this.mode = m;
        modeBtns.forEach((x, i) => x.classList.toggle("on", modes[i][0] === m));
      });
      modeBtns.push(b);
    }
    modeBtns[0].classList.add("on");
    this.btn(carte, "Tout révéler", () => this.map.setAllHidden(false));
    this.btn(carte, "Tout cacher", () => this.map.setAllHidden(true));

    // Temps : pause, vitesse, saison visée (avance rapide, donc avec les transitions)
    const temps = this.group(bar, "Temps");
    const pause = this.btn(temps, "Pause", () => {
      this.horloge.enPause = !this.horloge.enPause;
      pause.classList.toggle("on", this.horloge.enPause);
    });
    const speeds: [number, string][] = [[1, "1 jour/s"], [10, "10 jours/s"], [40, "40 jours/s"]];
    const sb: HTMLButtonElement[] = [];
    for (const [v, label] of speeds) {
      const b = this.btn(temps, label, () => {
        this.horloge.vitesse = v;
        sb.forEach((x, i) => x.classList.toggle("on", speeds[i][0] === v));
      });
      b.classList.toggle("on", this.horloge.vitesse === v);
      sb.push(b);
    }
    const saisons = this.group(bar, "Saison");
    for (const s of SAISONS) this.btn(saisons, SAISON_NOM[s], () => this.horloge.allerA(s));

    // Affichage
    const aff = this.group(bar, "Affichage");
    const opts: [keyof Options, string][] = [["pictos", "Pictos"], ["oiseaux", "Oiseaux"], ["voiles", "Voiles"], ["eclaircies", "Éclaircies"], ["meteo", "Météo"], ["profondeur", "Profondeur"]];
    for (const [k, label] of opts) {
      const b = this.btn(aff, label, () => {
        this.map.options[k] = !this.map.options[k];
        b.classList.toggle("on", this.map.options[k]);
      });
      b.classList.toggle("on", this.map.options[k]);
    }

    // Vue
    const vue = this.group(bar, "Vue");
    this.btn(vue, "−", () => this.cam.zoomBy(1 / 1.5));
    this.btn(vue, "+", () => this.cam.zoomBy(1.5));
    this.btn(vue, "Vue entière", () => this.cam.reset());

    this.root.append(bar, tog);
    document.body.appendChild(this.root);
  }

  private group(parent: HTMLElement, title: string): HTMLElement {
    const g = document.createElement("div");
    g.className = "grp";
    const b = document.createElement("b");
    b.textContent = tr(title);
    const row = document.createElement("div");
    row.className = "row";
    g.append(b, row);
    parent.appendChild(g);
    return row;
  }

  private btn(parent: HTMLElement, label: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement("button");
    b.textContent = tr(label);
    b.onclick = fn;
    parent.appendChild(b);
    return b;
  }

  /** Appui sur la carte, selon le mode de l'atelier. On n'explore qu'une case voisine d'une case découverte. */
  tap(mx: number, my: number): void {
    const id = this.map.regionAt(mx, my);
    if (id === null) return;
    if (this.mode === "explorer") {
      if (!this.map.hidden.has(id)) this.map.setHidden(id, true);
      else if (this.map.explorable(id)) this.map.setHidden(id, false);
    } else {
      this.map.select(this.map.hidden.has(id) || this.map.selected === id ? null : id);
    }
  }
}
