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
      .objg .it.futur{opacity:.45}
      .objg .it.fait{border-color:rgba(143,208,106,.6)}
      .objg .it .t{display:flex;justify-content:space-between;gap:10px;font-size:15px}
      .objg .it small{opacity:.7;font-size:12px}
      .objg .jg{height:8px;border-radius:4px;background:rgba(242,236,220,.14);overflow:hidden}
      .objg .jg div{height:100%;background:linear-gradient(90deg,#c9983e,#ffe09a)}
      .objg .it.fait .jg div{background:#8fd06a}
      .objg p{margin:0;font-size:13px;opacity:.75;text-align:center}
      .objan{position:fixed;z-index:40;left:0;top:0;box-sizing:border-box;width:300px;height:68px;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:6px 12px;background:rgba(14,12,24,.9);border:1px solid rgba(255,214,120,.6);border-radius:8px;font-family:Georgia,serif;color:#f2ecdc;transform-origin:0 0;pointer-events:none;box-shadow:0 0 40px rgba(255,214,120,.25)}
      .objan small{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#ffe09a}
      .objan b{font-weight:normal;font-size:15px;line-height:1.15;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}`;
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
    const cours = this.index;
    const box = document.createElement("div");
    box.className = "box";
    const h = document.createElement("h3");
    h.textContent = tr("Les premières terres");
    box.appendChild(h);
    OBJECTIFS.forEach((o, i) => {
      // successifs : ceux d'avant sont tenus, ceux d'après restent cachés derrière un « ? »
      const tenu = i < cours || cours < 0;
      const v = tenu ? o.but : i === cours ? Math.min(o.but, o.mesure(e)) : 0;
      const it = document.createElement("div");
      it.className = "it" + (tenu ? " fait" : i === cours ? " cours" : " futur");
      const t = document.createElement("div");
      t.className = "t";
      const a = document.createElement("span");
      a.textContent = `${i + 1}. ${i > cours && cours >= 0 ? "?" : tr(o.titre)}`;
      const b = document.createElement("span");
      b.textContent = tenu ? tr("Tenu") : i === cours ? `${v} / ${o.but}` : "";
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
    p.textContent = tr("Victoire : remplir le dernier objectif avant la fin de la troisième année.");
    box.appendChild(p);
    this.grand.innerHTML = "";
    this.grand.appendChild(box);
    this.grand.classList.add("on");
  }

  private indexAnnonce = -1;

  /** Remet l'annonce à zéro (nouvelle partie). */
  reinitialiser(): void {
    this.indexAnnonce = -1;
    this.last = "";
  }

  /** Partie rechargée : l'objectif en cours est déjà connu, on ne rejoue pas son annonce (Thomas, 2026-12-17). */
  dejaAnnonce(index: number): void {
    this.indexAnnonce = index;
    this.attente = null;
    this.last = "";
  }

  /** Largeur du widget (pixels non mis à l'échelle) : il s'étire jusqu'aux ressources. */
  private largeur = 300;

  /**
   * Nouvel objectif (Thomas, 2026-12-16) : il apparaît en grand au centre de la carte, puis glisse vers sa place en
   * bas à gauche.
   */
  /** Annonce en train de jouer : si un menu s'ouvre par-dessus, on l'arrête et on la rejoue après. */
  private enCours: { el: HTMLElement; anim: Animation; titre: string; texte: string } | null = null;
  private annoncer(titre: string, texte: string): void {
    const a = document.createElement("div");
    a.className = "objan";
    const s = document.createElement("small");
    s.textContent = titre;
    const b = document.createElement("b");
    b.textContent = texte;
    a.append(s, b);
    const r = this.root.getBoundingClientRect();
    const L = this.largeur;
    const K = Math.min(1.8, (window.innerWidth * 0.8) / L);
    // dessiné directement à la grande taille puis réduit : net au centre (Thomas, 2026-12-16 : « résolution faible »)
    Object.assign(a.style, { width: `${L * K}px`, height: `${68 * K}px`, padding: `${6 * K}px ${12 * K}px`, gap: `${4 * K}px`, borderRadius: `${8 * K}px` });
    s.style.fontSize = `${11 * K}px`;
    b.style.fontSize = `${15 * K}px`;
    document.body.appendChild(a);
    const k0 = 1;
    const x0 = window.innerWidth / 2 - (L / 2) * K;
    const y0 = window.innerHeight * 0.42 - 34 * K;
    const k1 = (r.width / L || 1) / K;
    const centre = `translate(${x0}px,${y0}px) scale(${k0})`;
    const anim = a.animate(
      [
        { transform: `translate(${x0}px,${y0}px) scale(${k0 * 0.6})`, opacity: 0, offset: 0 },
        { transform: centre, opacity: 1, offset: 0.1 },
        { transform: centre, opacity: 1, offset: 0.72, easing: "cubic-bezier(.5,0,.3,1)" },
        { transform: `translate(${r.left}px,${r.top}px) scale(${k1})`, opacity: 1, offset: 0.98 },
        { transform: `translate(${r.left}px,${r.top}px) scale(${k1})`, opacity: 0, offset: 1 },
      ],
      { duration: 3200, fill: "forwards" },
    );
    this.root.style.visibility = "hidden";
    this.enCours = { el: a, anim, titre, texte };
    anim.onfinish = () => {
      this.enCours = null;
      a.remove();
      this.root.style.visibility = "";
      this.root.animate([{ boxShadow: "0 0 24px rgba(255,214,120,.8)" }, { boxShadow: "0 0 0 rgba(255,214,120,0)" }], { duration: 700 });
    };
  }

  /** Place le widget en bas à gauche ; rend la largeur occupée (pixels d'écran). */
  place(rx: number, bas: number, k: number, largeur = 300): number {
    const s = this.root.style;
    const L = Math.max(300, Math.round(largeur));
    if (L !== this.largeur && !this.enCours) {
      this.largeur = L;
      s.width = `${L}px`;
    }
    s.left = `${rx + 10}px`;
    s.bottom = `${bas}px`;
    s.transform = `scale(${k})`;
    return Math.round(this.largeur * k);
  }

  /** Objectif en cours (successifs : il ne revient jamais en arrière) ; -1 quand tout est tenu. */
  private index = 0;
  /**
   * Une fenêtre (mission, événement) est ouverte : l'annonce attend qu'elle se ferme, puis un court délai
   * (Thomas, 2026-12-17 : « sinon, on le rate »).
   */
  bloque: () => boolean = () => false;
  private attente: { titre: string; texte: string; libre: number } | null = null;

  maj(e: EtatObjectif, index: number): void {
    if (this.enCours && this.bloque()) {
      const c = this.enCours;
      this.enCours = null;
      c.anim.onfinish = null;
      c.anim.cancel();
      c.el.remove();
      this.root.style.visibility = "";
      this.attente = { titre: c.titre, texte: c.texte, libre: performance.now() / 1000 + 0.7 };
    }
    if (this.attente) {
      const t = performance.now() / 1000;
      if (this.bloque()) this.attente.libre = t + 0.7;
      else if (t >= this.attente.libre) {
        const a = this.attente;
        this.attente = null;
        this.annoncer(a.titre, a.texte);
      }
    }
    this.etat = e;
    this.index = index;
    const i = index >= OBJECTIFS.length ? -1 : index;
    const o = OBJECTIFS[i < 0 ? OBJECTIFS.length - 1 : i];
    const v = Math.min(o.but, o.mesure(e));
    const key = `${i}|${v}`;
    if (key === this.last) return;
    if (i >= 0 && i !== this.indexAnnonce) {
      this.indexAnnonce = i;
      this.attente = { titre: `${tr("Nouvel objectif")} · ${i + 1} / ${OBJECTIFS.length}`, texte: tr(o.titre), libre: performance.now() / 1000 + 0.7 };
    }
    this.last = key;
    this.titre.textContent = i < 0 ? tr("Mission accomplie") : `${tr("Objectif")} ${i + 1} / ${OBJECTIFS.length}`;
    this.texte.textContent = tr(o.titre);
    this.barre.style.width = `${(v / o.but) * 100}%`;
    this.val.textContent = `${v} / ${o.but}`;
    this.root.classList.toggle("fait", i < 0);
  }
}
