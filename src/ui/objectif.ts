/**
 * Objectif en cours, en bas à gauche (Thomas, 2026-12-16 : « décale tous les boutons de ressources vers la droite pour
 * ajouter l'objectif en cours en bas à gauche »). Même charte que les widgets : fond sombre, liseré doré.
 */
import { tr } from "../i18n/i18n";
import { OBJECTIFS, type EtatObjectif } from "../data/objectifs";

export class WidgetObjectif {
  readonly root = document.createElement("div");
  private titre = document.createElement("small");
  private texte = document.createElement("b");
  private barre = document.createElement("div");
  private val = document.createElement("span");
  private last = "";

  constructor() {
    const css = document.createElement("style");
    css.textContent = `
      .obj{position:fixed;z-index:9;box-sizing:border-box;height:68px;width:240px;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:6px 12px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;font-family:Georgia,serif;color:#f2ecdc;transform-origin:0 100%}
      .obj small{font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.75}
      .obj b{font-weight:normal;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .obj .lg{display:flex;align-items:center;gap:8px}
      .obj .jg{flex:1;height:8px;border-radius:4px;background:rgba(242,236,220,.14);border:1px solid rgba(242,236,220,.28);overflow:hidden}
      .obj .jg div{height:100%;background:linear-gradient(90deg,#c9983e,#ffe09a);transition:width .5s}
      .obj span{font-size:12px;opacity:.85;white-space:nowrap}
      .obj.fait{border-color:#8fd06a}`;
    document.head.appendChild(css);
    this.root.className = "obj";
    const lg = document.createElement("div");
    lg.className = "lg";
    const jg = document.createElement("div");
    jg.className = "jg";
    jg.appendChild(this.barre);
    lg.append(jg, this.val);
    this.root.append(this.titre, this.texte, lg);
    document.body.appendChild(this.root);
  }

  /** Place le widget en bas à gauche ; rend la largeur occupée (pixels d'écran). */
  place(rx: number, bas: number, k: number): number {
    const s = this.root.style;
    s.left = `${rx + 10}px`;
    s.bottom = `${bas}px`;
    s.transform = `scale(${k})`;
    return Math.round(240 * k);
  }

  maj(e: EtatObjectif): void {
    const i = OBJECTIFS.findIndex((o) => o.mesure(e) < o.but);
    const o = OBJECTIFS[i < 0 ? OBJECTIFS.length - 1 : i];
    const v = Math.min(o.but, o.mesure(e));
    const key = `${i}|${v}`;
    if (key === this.last) return;
    this.last = key;
    this.titre.textContent = i < 0 ? tr("Vœux tenus") : `${tr("Objectif")} ${i + 1} / ${OBJECTIFS.length}`;
    this.texte.textContent = tr(o.titre);
    this.barre.style.width = `${(v / o.but) * 100}%`;
    this.val.textContent = `${v} / ${o.but}`;
    this.root.classList.toggle("fait", i < 0);
  }
}
