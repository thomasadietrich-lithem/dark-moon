/**
 * Widget vertical à droite (v0.0.10) : l'influence des trois factions, en jauges verticales. Une faction qui dépasse
 * 100 % fait perdre la partie (directeur). v0.0.11 : titre « Influence », sans cadre ni pourcentage, panneau « ! » blanc
 * à 60 %, rouge à 85 %, avec un pointillé à chaque seuil.
 */
import { tr } from "../i18n/i18n";
import type { Faction } from "../core/jeu";

const EMBLEME: Record<Faction, string> = {
  aristocrates: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><rect x="5" y="19" width="14" height="2" rx="1"/></svg>`,
  miliciens: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/><path d="M12 7v10M8.5 11h7"/></svg>`,
  clerge: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a1.4 1.4 0 0 1 1.4 1.4V5a6 6 0 0 1 4.6 5.8V15l2 3H4l2-3v-4.2A6 6 0 0 1 10.6 5v-.6A1.4 1.4 0 0 1 12 3z"/><circle cx="12" cy="20.3" r="1.7"/></svg>`,
};
function alerte(c: string): string {
  return `<svg viewBox="0 0 24 24"><path d="M12 2.5L22.5 21h-21z" fill="${c}"/><path d="M12 9v6" stroke="#14101e" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="18" r="1.3" fill="#14101e"/></svg>`;
}

const NOM: Record<Faction, string> = { aristocrates: "Aristocrates", miliciens: "Miliciens", clerge: "Clergé" };
const COUL: Record<Faction, string> = { aristocrates: "#d9b45a", miliciens: "#9fb4c8", clerge: "#c9a0d8" };

export class WidgetFactions {
  private root = document.createElement("div");
  private barres = new Map<Faction, { fill: HTMLDivElement; al: HTMLDivElement }>();
  private last = "";

  constructor() {
    const css = document.createElement("style");
    css.textContent = `
      .fac{position:fixed;z-index:9;display:flex;flex-direction:column;align-items:center;gap:6px;box-sizing:border-box;padding:4px 0;font-family:Georgia,serif;color:#f2ecdc;text-shadow:0 1px 3px rgba(0,0,0,.9)}
      .fac h4{margin:0;font-size:12px;font-weight:normal;letter-spacing:.08em;text-transform:uppercase;opacity:.9}
      .fac .cols{display:flex;gap:10px;flex:1;justify-content:center}
      .fac .al{height:16px;display:flex;align-items:center;justify-content:center}
      .fac .al svg{width:16px;height:16px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.8))}
      .fac .col{display:flex;flex-direction:column;align-items:center;gap:5px}
      .fac .bar{position:relative;width:14px;flex:1;border-radius:6px;background:rgba(14,12,24,.55);overflow:hidden;border:1px solid rgba(242,236,220,.3);box-shadow:0 1px 4px rgba(0,0,0,.6)}
      .fac .bar div{position:absolute;left:0;right:0;bottom:0;border-radius:6px;transition:height .4s}
      .fac .bar i{position:absolute;left:0;right:0;border-top:1px dashed rgba(255,255,255,.75)}
      .fac .bar i.r{border-top-color:rgba(255,90,70,.9)}
      .fac .em svg{width:20px;height:20px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.8))}`;
    document.head.appendChild(css);
    this.root.className = "fac";
    const titre = document.createElement("h4");
    titre.textContent = tr("Influence");
    const cols = document.createElement("div");
    cols.className = "cols";
    this.root.append(titre, cols);
    for (const f of ["aristocrates", "miliciens", "clerge"] as Faction[]) {
      const col = document.createElement("div");
      col.className = "col";
      col.title = tr(NOM[f]);
      const al = document.createElement("div");
      al.className = "al";
      const bar = document.createElement("div");
      bar.className = "bar";
      const fill = document.createElement("div");
      const i60 = document.createElement("i");
      i60.style.top = "40%";
      const i85 = document.createElement("i");
      i85.className = "r";
      i85.style.top = "15%";
      bar.append(fill, i60, i85);
      const em = document.createElement("span");
      em.className = "em";
      em.innerHTML = EMBLEME[f];
      em.style.color = COUL[f];
      col.append(al, bar, em);
      cols.appendChild(col);
      this.barres.set(f, { fill, al });
    }
    document.body.appendChild(this.root);
  }

  place(right: number, top: number, fs: number): void {
    const s = this.root.style;
    s.left = `${right - Math.round(100 * fs)}px`;
    s.top = `${top}px`;
    s.width = `${Math.round(100 * fs)}px`;
    s.height = `${Math.round(290 * fs)}px`;
  }

  maj(inf: Record<Faction, number>): void {
    const k = JSON.stringify(inf);
    if (k === this.last) return;
    this.last = k;
    for (const [f, b] of this.barres) {
      const v = Math.round(inf[f]);
      b.fill.style.height = `${Math.min(100, v)}%`;
      b.fill.style.background = v >= 85 ? "#e2483a" : COUL[f];
      // panneau « ! » : blanc à partir de 60 %, rouge à partir de 85 % (Thomas, 2026-12-16)
      b.al.innerHTML = v >= 60 ? alerte(v >= 85 ? "#ff5a46" : "#f6f0e2") : "";
    }
  }
}
