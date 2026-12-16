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
      .obj{position:fixed;z-index:9;box-sizing:border-box;height:68px;width:300px;cursor:pointer;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:6px 12px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;font-family:Georgia,serif;color:#f2ecdc;transform-origin:0 100%}
      .obj small{font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.75}
      .obj b{font-weight:normal;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .obj .lg{display:flex;align-items:center;gap:8px}
      .obj .jg{flex:1;height:8px;border-radius:4px;background:rgba(242,236,220,.14);border:1px solid rgba(242,236,220,.28);overflow:hidden}
      .obj .jg div{height:100%;background:linear-gradient(90deg,#c9983e,#ffe09a);transition:width .5s}
      .obj span{font-size:12px;opacity:.85;white-space:nowrap}
      .obj.fait{border-color:#8fd06a}
      .obj:hover{background:rgba(40,32,56,.85)}
      .objg{position:fixed;inset:0;z-index:17;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.55);font-family:Georgia,serif;color:#f2ecdc}
      .objg.on{display:flex;animation:objf .25s ease-out}
      @keyframes objf{from{background:rgba(6,5,12,0)}}
      .objg .box{width:min(460px,90vw);background:rgba(14,12,24,.94);border:1px solid rgba(255,214,120,.45);border-radius:12px;padding:16px 20px;display:flex;flex-direction:column;gap:12px;animation:objb .3s cubic-bezier(.2,.9,.3,1.15);transform-origin:0 100%}
      @keyframes objb{from{transform:scale(.3);opacity:.2}}
      .objg h3{margin:0;font-weight:normal;font-size:19px;letter-spacing:.05em;text-align:center}
      .objg .it{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border-radius:8px;background:rgba(242,236,220,.05);border:1px solid rgba(242,236,220,.1)}
      .objg .it.cours{border-color:rgba(255,214,120,.6);background:rgba(255,214,120,.08)}
      .objg .it.fait{border-color:rgba(143,208,106,.6)}
      .objg .it .t{display:flex;justify-content:space-between;gap:10px;font-size:15px}
      .objg .it small{opacity:.7;font-size:12px}
      .objg .jg{height:8px;border-radius:4px;background:rgba(242,236,220,.14);overflow:hidden}
      .objg .jg div{height:100%;background:linear-gradient(90deg,#c9983e,#ffe09a)}
      .objg .it.fait .jg div{background:#8fd06a}
      .objg p{margin:0;font-size:13px;opacity:.75;text-align:center}`;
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
    // cliquable : la liste des trois objectifs en grand (Thomas, 2026-12-16)
    this.grand.className = "objg";
    this.grand.onclick = (e) => {
      if (e.target === this.grand) this.fermer();
    };
    document.body.appendChild(this.grand);
    this.root.onclick = () => this.ouvrir();
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.fermer();
    });
  }

  private grand = document.createElement("div");
  private etat: EtatObjectif | null = null;

  get ouvert(): boolean {
    return this.grand.classList.contains("on");
  }

  fermer(): void {
    this.grand.classList.remove("on");
  }

  private ouvrir(): void {
    if (!this.etat) return;
    const e = this.etat;
    const cours = OBJECTIFS.findIndex((o) => o.mesure(e) < o.but);
    const box = document.createElement("div");
    box.className = "box";
    const h = document.createElement("h3");
    h.textContent = tr("Les trois vœux du royaume");
    box.appendChild(h);
    OBJECTIFS.forEach((o, i) => {
      const v = Math.min(o.but, o.mesure(e));
      const it = document.createElement("div");
      it.className = "it" + (v >= o.but ? " fait" : i === cours ? " cours" : "");
      const t = document.createElement("div");
      t.className = "t";
      const a = document.createElement("span");
      a.textContent = `${i + 1}. ${tr(o.titre)}`;
      const b = document.createElement("span");
      b.textContent = v >= o.but ? tr("Tenu") : `${v} / ${o.but}`;
      t.append(a, b);
      const jg = document.createElement("div");
      jg.className = "jg";
      const f = document.createElement("div");
      f.style.width = `${(v / o.but) * 100}%`;
      jg.appendChild(f);
      it.append(t, jg);
      box.appendChild(it);
    });
    const p = document.createElement("p");
    p.textContent = tr("Victoire : tenir les trois vœux au bout des trois années, sans qu'aucune faction ne dépasse 100 %.");
    box.appendChild(p);
    this.grand.innerHTML = "";
    this.grand.appendChild(box);
    this.grand.classList.add("on");
  }

  /** Place le widget en bas à gauche ; rend la largeur occupée (pixels d'écran). */
  place(rx: number, bas: number, k: number): number {
    const s = this.root.style;
    s.left = `${rx + 10}px`;
    s.bottom = `${bas}px`;
    s.transform = `scale(${k})`;
    return Math.round(300 * k);
  }

  maj(e: EtatObjectif): void {
    this.etat = e;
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
