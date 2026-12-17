/**
 * Objectif en cours, en bas à gauche (Thomas, 2026-12-16 : « décale tous les boutons de ressources vers la droite pour
 * ajouter l'objectif en cours en bas à gauche »). Même charte que les widgets : fond sombre, liseré doré.
 */
import { tr } from "../i18n/i18n";
import { OBJECTIFS, type EtatObjectif } from "../data/objectifs";
import { feuille, romain, sceau } from "./registre";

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
      .obj .jg div{height:100%;background:linear-gradient(90deg,#c9983e,#ffe09a);transition:width .9s ease-out}
      .obj span{font-size:12px;opacity:.85;white-space:nowrap}
      .obj.fait{border-color:#8fd06a}
      .obj:hover{background:rgba(40,32,56,.85)}
      .objg{position:fixed;inset:0;z-index:17;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.55)}
      .objg.on{display:flex;animation:objf .25s ease-out}
      @keyframes objf{from{background:rgba(6,5,12,0)}}
      .objg .reg{width:min(640px,calc(100vw - 24px));max-height:calc(100vh - 34px);overflow:visible;animation:objb .3s cubic-bezier(.2,.9,.3,1.1)}
      @keyframes objb{from{transform:translateY(14px) rotate(.4deg);opacity:0}}
      .objg .defile{overflow:auto;max-height:calc(100vh - 140px);margin:0 -12px 0 -82px;padding:0 12px 0 82px;scrollbar-width:thin;scrollbar-color:#b39468 transparent}
      .objg h1{font-size:36px}
      .objg .it{position:relative;padding:8px 0;border-bottom:1px solid rgba(120,90,60,.3);font-size:19px;display:flex;justify-content:space-between;gap:12px}
      .objg .it.fait .t{text-decoration:line-through;text-decoration-color:#5a3d22;text-decoration-thickness:2px;color:#6b5136}
      .objg .it.fait em{color:#3f6b2a;font-style:italic;font-size:16px}
      .objg .it.cours{font-size:21px}
      .objg .it.cours::before{content:'';position:absolute;left:-78px;top:4px;width:26px;height:34px;background:#8e2219;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,22% 50%)}
      .objg .it.cours em{font-style:normal;font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:19px;white-space:nowrap}
      .objg .it.futur{color:#9a8466}
      .objg .fin{margin-top:14px;font-size:20px;font-style:italic;padding:10px 70px 0 0;border-top:3px double rgba(120,90,60,.6)}
      .objg .fin.fait{text-decoration:line-through;text-decoration-color:#5a3d22}
      .objg .fin.cours{color:#2a1f16}
      .objg .fin small{display:block;font-family:'IM Fell English SC',Georgia,serif;font-style:normal;font-size:13px;color:#6b5136;letter-spacing:.06em;text-decoration:none}
      @media (max-height:520px),(max-width:700px){
        .objg h1{font-size:24px}
        .objg .it{font-size:15px;padding:5px 0}
        .objg .it.cours{font-size:16px}
        .objg .it.cours::before{left:-53px;width:16px;height:22px}
        .objg .it.cours em{font-size:15px}
        .objg .fin{font-size:15px;margin-top:8px}
        .objg .defile{max-height:calc(100vh - 90px);margin-left:-56px;padding-left:56px}
      }
      .obj.objan{position:fixed;z-index:40;left:0;top:0;bottom:auto;margin:0;transform-origin:0 0;pointer-events:none}`;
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
    // « Ordres du duc Enguerrand » (mise en page A choisie par Thomas, 2026-12-17) : les ordres faits sont barrés à
    // l'encre, l'ordre en cours porte un signet rouge et sa progression, les suivants sont pâles ; l'ordre final est
    // sous un double filet, avec le sceau
    const box = feuille("");
    const hd = document.createElement("div");
    hd.className = "hd";
    hd.textContent = tr("Ordres du duc Enguerrand");
    const h = document.createElement("h1");
    h.textContent = tr("Les premières terres");
    const defile = document.createElement("div");
    defile.className = "defile";
    box.append(hd, h, defile);
    OBJECTIFS.forEach((o, i) => {
      const tenu = i < cours || cours < 0;
      const v = tenu ? o.but : i === cours ? Math.min(o.but, o.mesure(e)) : 0;
      const etat = tenu ? "fait" : i === cours ? "cours" : "futur";
      if (i === OBJECTIFS.length - 1) {
        const fin = document.createElement("div");
        fin.className = `fin ${etat}`;
        const sm = document.createElement("small");
        sm.textContent = tr("Dernier ordre · la partie est gagnée");
        fin.append(sm, tr(o.titre));
        defile.appendChild(fin);
        return;
      }
      const it = document.createElement("div");
      it.className = `it ${etat}`;
      const n = document.createElement("span");
      n.className = "n";
      n.textContent = `${romain(i + 1)}.`;
      const t = document.createElement("span");
      t.className = "t";
      t.textContent = tr(o.titre);
      const em = document.createElement("em");
      em.textContent = tenu ? tr("fait") : i === cours ? `${v} / ${o.but}` : "";
      it.append(n, t, em);
      defile.appendChild(it);
    });
    box.appendChild(sceau("D"));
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
    this.root.style.visibility = "";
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
    // l'annonce est le widget lui-même, à l'identique (Thomas, 2026-12-17 : « le pop-up d'objectif doit être le même
    // quand il apparaît en grand et quand il est placé en petit en bas à gauche ») : une copie du widget, agrandie par
    // zoom (net au centre, pas un agrandissement flou), qui vient se poser exactement à sa place
    void titre;
    void texte;
    const a = this.root.cloneNode(true) as HTMLElement;
    a.classList.add("objan");
    a.removeAttribute("style");
    const r = this.root.getBoundingClientRect();
    const L = this.largeur;
    const K = Math.min(1.8, (window.innerWidth * 0.8) / L);
    Object.assign(a.style, { width: `${L}px`, zoom: String(K), visibility: "visible" });
    document.body.appendChild(a);
    // sous zoom, les déplacements sont aussi multipliés par K : on les divise
    const x0 = (window.innerWidth / 2 - (L / 2) * K) / K;
    const y0 = (window.innerHeight * 0.42 - 34 * K) / K;
    const k1 = (r.width / L || 1) / K;
    const xr = r.left / K, yr = r.top / K;
    // net au centre (Thomas, 2026-12-17 : « elle doit être mieux résolue ») : une animation de transform en cours fait
    // dessiner la copie en image étirée (floue). Donc : apparition en fondu seul, pose fixe sans aucune animation
    // pendant la lecture, puis seulement le vol vers le bas à gauche.
    const centre = `translate(${Math.round(x0 * K) / K}px,${Math.round(y0 * K) / K}px)`;
    a.style.transform = centre;
    a.style.opacity = "0";
    const fin = `translate(${xr}px,${yr}px) scale(${k1})`;
    const etapes: Array<() => Animation | null> = [
      () => a.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "forwards" }),
      () => {
        a.style.opacity = "1";
        return null;
      },
      () =>
        a.animate(
          [
            { transform: centre, opacity: 1, offset: 0, easing: "cubic-bezier(.5,0,.3,1)" },
            { transform: fin, opacity: 1, offset: 0.93 },
            { transform: fin, opacity: 0, offset: 1 },
          ],
          { duration: 900, fill: "forwards" },
        ),
    ];
    const anim = etapes[0]()!;
    this.root.style.visibility = "hidden";
    this.enCours = { el: a, anim, titre, texte };
    anim.onfinish = () => {
      etapes[1]();
      // lecture : rien ne bouge, la copie reste nette
      setTimeout(() => {
        if (this.enCours?.el !== a) return;
        const vol = etapes[2]()!;
        vol.onfinish = arrivee;
      }, 2000);
    };
    const arrivee = (): void => {
      if (this.enCours?.el !== a) return;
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
  /** Depuis quand la jauge de l'objectif en cours s'affiche pleine, en bas à gauche (secondes). */
  private pleinDepuis: number | null = null;

  /** Annonce d'objectif à l'écran : la carte ne réagit pas aux touchers (Thomas, 2026-12-17). */
  annonce(): boolean {
    return !!this.enCours || (!!this.attente && !this.bloque());
  }

  /**
   * On ne passe à l'objectif suivant qu'après avoir vu la jauge se remplir en bas à gauche, même s'il est déjà tenu
   * à son arrivée (Thomas, 2026-12-17 : le pré déjà possédé faisait sauter l'objectif sans rien montrer).
   */
  peutPasser(): boolean {
    return this.pleinDepuis !== null && performance.now() / 1000 - this.pleinDepuis > 1.6;
  }
  private attente: { titre: string; texte: string; libre: number } | null = null;

  maj(e: EtatObjectif, index: number): void {
    if (this.enCours && this.bloque()) {
      const c = this.enCours;
      this.enCours = null;
      c.anim.onfinish = null;
      c.anim.cancel();
      c.el.remove();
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
    const visible = !this.attente && !this.enCours && this.root.style.visibility !== "hidden";
    if (i >= 0 && v >= o.but && visible) this.pleinDepuis ??= performance.now() / 1000;
    else this.pleinDepuis = null;
    const key = `${i}|${v}`;
    if (key === this.last) return;
    if (i >= 0 && i !== this.indexAnnonce) {
      this.indexAnnonce = i;
      this.attente = { titre: `${tr("Nouvel objectif")} · ${i + 1} / ${OBJECTIFS.length}`, texte: tr(o.titre), libre: performance.now() / 1000 + 0.7 };
      // le nouvel objectif n'apparaît pas en bas à gauche avant d'être passé au centre (Thomas, 2026-12-17)
      this.root.style.visibility = "hidden";
    }
    this.last = key;
    this.titre.textContent = i < 0 ? tr("Mission accomplie") : `${tr("Objectif")} ${i + 1} / ${OBJECTIFS.length}`;
    this.texte.textContent = tr(o.titre);
    this.barre.style.width = `${(v / o.but) * 100}%`;
    this.val.textContent = `${v} / ${o.but}`;
    this.root.classList.toggle("fait", i < 0);
  }
}
