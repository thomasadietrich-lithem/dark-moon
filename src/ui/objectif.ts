/**
 * Objectif en cours, en bas à gauche (Thomas, 2026-12-16 : « décale tous les boutons de ressources vers la droite pour
 * ajouter l'objectif en cours en bas à gauche »). Même charte que les widgets : fond sombre, liseré doré.
 */
import { tr } from "../i18n/i18n";
import { poserTexte } from "./pictostexte";
import { OBJECTIFS, type EtatObjectif, type Objectif } from "../data/objectifs";
import { poserRegistre } from "./registre";
import { sableDessine } from "../core/sablier";
import { pictosMesure } from "../core/guide";
import { picto, quandPicto } from "../render/pictos";
import { FETE } from "../data/recompenses";
import { feter, type GainFete } from "./fete";

/** C152 (Thomas, 2026-12-18) : les pictos de ce qu'il faut faire, dans l'encadré de l'objectif */
export const PICTOS_OBJ: Record<string, string[]> = {
explore2: ["boussole"], explore3: ["boussole"], reg6: ["drapeau"], reg12: ["drapeau"], reg8: ["drapeau"],
    stock30: ["nourriture", "bois"], vivres40: ["nourriture"], depot_vivres: ["nourriture"],
  champs1: ["nourriture"], scierie: ["bois"], maisons1: ["maison"], maisons2: ["maison"],
  // C243 (Thomas, 2026-12-19 13 h 45) : un picto pour chaque objectif, missions 1 et 2
  premier_evenement: ["#losange"], affaire_grain: ["#losange", "nourriture"], nourriture30: ["nourriture"],
  age2: ["t_age2"], hiver_sans_famine: ["#flocon", "nourriture"], briqueterie: ["argile"],
  depot_vivres2: ["nourriture"], reserve2: ["nourriture"], argiliere: ["longuevue", "argile"],
  // mission 3 (s03 rév. 6) : escouade ; bande de squelettes
  escouade: ["milice"], bande1: ["#crane"],
  // C257 (Thomas, 2026-12-19 15 h 12) : poster l'escouade = le symbole d'une case, sans coordonnée ; Palissade
  poste: ["revendiquee"], palissade: ["palissade"], braseros: ["braseros"],
  // s02 rév. 37-38 : stocks avant l'hiver
  grenier50: ["nourriture", "bois"], bois25: ["bois"],
};
/** Pictos dessinés en SVG pour les objectifs sans ressource : losange rouge d'événement (marqueur C), flocon d'hiver. */
const SVG_OBJ: Record<string, string> = {
  "#losange": `<svg viewBox="0 0 20 20"><path d="M10 2 L17 10 L10 18 L3 10 Z" fill="#b3241c" stroke="#ffd678" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 6 V11.5 M10 14 V14.2" stroke="#fff3d6" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  "#flocon": `<svg viewBox="0 0 20 20"><g stroke="#e8f2ff" stroke-width="1.6" stroke-linecap="round"><path d="M10 2 V18 M3.1 6 L16.9 14 M3.1 14 L16.9 6"/><path d="M8 3.6 L10 5.4 L12 3.6 M8 16.4 L10 14.6 L12 16.4" fill="none"/></g></svg>`,
};
SVG_OBJ["#crane"] = `<svg viewBox="0 0 20 20"><path d="M10 2.5 C5.6 2.5 3.4 5.6 3.4 9 C3.4 11.3 4.5 12.6 6 13.4 V16 H14 V13.4 C15.5 12.6 16.6 11.3 16.6 9 C16.6 5.6 14.4 2.5 10 2.5 Z" fill="#e8e2d0" stroke="#14121e" stroke-width="1"/><circle cx="7.3" cy="9.4" r="1.9" fill="#14121e"/><circle cx="12.7" cy="9.4" r="1.9" fill="#14121e"/><path d="M8.4 16 V14 M10 16 V14 M11.6 16 V14" stroke="#14121e" stroke-width=".8"/></svg>`;
SVG_OBJ["#fioles"] = `<svg viewBox="0 0 20 20"><g fill="none" stroke="#e8dcc0" stroke-width="1.2"><rect x="2" y="3" width="4" height="14" rx="2"/><rect x="8" y="3" width="4" height="14" rx="2"/><rect x="14" y="3" width="4" height="14" rx="2"/></g><path d="M4 9 V15 M10 6 V15 M16 11 V15" stroke="#ffd678" stroke-width="2" stroke-linecap="round"/></svg>`;
SVG_OBJ["#lune"] = `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="#c0281c" stroke="#ffd678" stroke-width="1.2"/></svg>`;
const FLECHE = `<svg viewBox="0 0 20 20"><path d="M3 4 L17 10 L3 16 L7 10 Z" fill="#14121e" stroke="#ffd678" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
function icone(p: string, d: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(d * dpr);
  c.style.width = c.style.height = `${d}px`;
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  const trace = (): void => { g.clearRect(0, 0, d, d); picto(g, p, d / 2, d / 2, d * 0.4, 1, "couleur"); };
  trace();
  quandPicto(p, "couleur", trace);
  return c;
}

/** Avancée affichée d'un objectif : « 2 / 5 », ou les jours restants d'un objectif à tenir (D178). */
const compte = (o: Objectif, v: number): string => (o.reste ? tr(o.but - v === 1 ? "{n} jour" : "{n} jours").replace("{n}", String(o.but - v)) : `${v} / ${o.but}`);

export class WidgetObjectif {
  readonly root = document.createElement("div");
  private titre = document.createElement("small");
  private texte = document.createElement("b");
  private barre = document.createElement("div");
  private val = document.createElement("span");
  /** s04 rév. 25 (C350) : les lignes cochées une à une, au-dessus du cadre. */
  private prt = document.createElement("div");
  /** D432 (Thomas, 1/1) : objectif au choix, les deux voies côte à côte avec « ou » entre elles. */
  private vx = document.createElement("div");
  private last = "";

  constructor() {
    poserRegistre();
    const css = document.createElement("style");
    css.textContent = `
      .obj{position:fixed;z-index:9;box-sizing:border-box;height:68px;width:300px;cursor:pointer;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:6px 12px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;font-family:Georgia,serif;color:#f2ecdc;transform-origin:0 100%}
      .obj .prt{position:absolute;left:0;bottom:calc(100% + 4px);width:100%;box-sizing:border-box;display:none;flex-direction:column;gap:2px;padding:5px 10px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.25);border-radius:8px;font:12px Georgia,serif;color:#d8cfb8}
      .obj .prt.on{display:flex}
      .obj .prt span{display:flex;align-items:center;gap:6px}
      .obj .prt i{font-style:normal;display:inline-block;width:13px;height:13px;border:1px solid rgba(255,214,120,.6);border-radius:3px;text-align:center;line-height:12px;font-size:11px;color:#8fd06a}
      .obj .prt .ok{color:#a8d88a}
      .obj .vx{display:none}
      .obj.cx .vx{display:flex;align-items:center;gap:6px;min-width:0}
      .obj.cx>b,.obj.cx .jg,.obj.cx .val{display:none}
      .obj .vx>div{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:5px;padding:2px 8px;border-radius:10px;border:1px solid rgba(255,214,120,.45);background:rgba(255,214,120,.08);font-size:14px;white-space:nowrap}
      .obj .vx>div.ok{border-color:#8fd06a;color:#cfeebb}
      .obj .vx u{text-decoration:none;min-width:0;overflow:hidden;text-overflow:ellipsis}
      .obj .vx canvas{flex:none;margin:-3px 0}
      .obj .vx em{font-style:normal;color:#ffd678;font-size:12px;flex:none}
      .obj .vx>i{font-style:italic;color:#ffe09a;font-size:14px;flex:none}
      .obj.cx:not(.tel) .lg{position:absolute;right:12px;top:8px}
      .obj.tel.cx .vx{flex:1}
      .obj small{font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.75;display:flex;align-items:center;gap:6px}
      .obj small .pi{display:inline-flex;gap:2px;opacity:1}
      .obj small .pi svg,.obj small .pi canvas{width:17px!important;height:17px!important;display:block;margin:-4px 0}
      .obj b{font-weight:normal;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .obj b.defil{text-overflow:clip;-webkit-mask-image:linear-gradient(90deg,transparent,#000 10px,#000 calc(100% - 10px),transparent);mask-image:linear-gradient(90deg,transparent,#000 10px,#000 calc(100% - 10px),transparent)}
      .obj b.defil i{display:inline-block;font-style:normal;animation:objdefil var(--d) ease-in-out infinite alternate}
      @keyframes objdefil{0%,15%{transform:translateX(0)}85%,100%{transform:translateX(var(--dx))}}
      .obj .lg{display:flex;align-items:center;gap:8px}
      .obj .jg{flex:1;height:8px;border-radius:4px;background:rgba(242,236,220,.14);border:1px solid rgba(242,236,220,.28);overflow:hidden}
      .obj .jg{position:relative}
      .obj .jg.tiers::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(33.33% - 1px),rgba(14,12,24,.9) calc(33.33% - 1px),rgba(14,12,24,.9) calc(33.33% + 1px),transparent calc(33.33% + 1px),transparent calc(66.66% - 1px),rgba(14,12,24,.9) calc(66.66% - 1px),rgba(14,12,24,.9) calc(66.66% + 1px),transparent calc(66.66% + 1px))}
      .obj .jg div{height:100%;background:linear-gradient(90deg,#c9983e,#ffe09a);transition:width .9s ease-out}
      .obj span{font-size:12px;opacity:.85;white-space:nowrap}
      .obj.fait{border-color:#8fd06a}
      .obj span.rst{font-size:12px;color:#ffe09a;opacity:1;padding:0 6px;border-radius:8px;background:rgba(255,224,154,.12)}
      .obj span.rst.orange{color:#1a1208;background:#ffa040}
      .obj span.sab{display:inline-flex;align-items:center;position:relative;opacity:1;padding:2px 4px;margin:-6px 0;cursor:pointer;filter:drop-shadow(0 1px 1px #000)}
      .obj span.sab .cr{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 0 1.5px #000) drop-shadow(0 0 1px #000)}
      .obj.impat{box-shadow:0 0 12px rgba(200,40,30,.6)}
      .sabb{position:fixed;z-index:31;max-width:240px;padding:7px 10px;font:13px Georgia,serif;color:#f2ecdc;background:rgba(18,14,30,.92);border:1px solid rgba(255,214,120,.42);border-radius:6px;pointer-events:none}
      .sabb b{color:#ff8a6e;font-weight:bold}
      .obj.tel{height:auto;flex-direction:row;align-items:center;gap:8px;padding:4px 12px;border-radius:14px;background:rgba(14,12,24,.55);border-color:rgba(255,214,120,.22)}
      .obj.tel small{font-size:11px;flex:none}
      .obj.tel b{flex:1;min-width:0;font-size:15px}
      .obj.tel .lg{flex:none}
      .obj.tel .jg{display:none}
      .obj.tel .lg span{font-size:13px;color:#ffd678;opacity:1}
      .obj:hover{background:rgba(40,32,56,.85)}
      body:has(.arb.on) .obj,body:has(.objg.on) .obj,body:has(.evt.on) .obj{visibility:hidden!important}
      .objg{position:fixed;inset:0;z-index:17;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.55)}
      .objg.on{display:flex;animation:objf .25s ease-out}
      @keyframes objf{from{background:rgba(6,5,12,0)}}
      .objg .rou{position:relative;width:min(520px,calc(100vw - 80px));font-family:'IM Fell English',Georgia,serif;color:#2a1f16;animation:objb .3s cubic-bezier(.2,.9,.3,1.1)}
      @keyframes objb{from{transform:translateY(14px) rotate(.4deg);opacity:0}}
      .objg .bar{position:relative;z-index:2;height:26px;margin:0 -24px;border-radius:13px;background:linear-gradient(#7a4e26,#4a2c12 55%,#2c190a);box-shadow:0 4px 10px rgba(0,0,0,.6)}
      .objg .bar::before,.objg .bar::after{content:'';position:absolute;top:-4px;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 38% 35%,#c99d5e,#8a5d2c 60%,#4e3216);box-shadow:0 3px 6px rgba(0,0,0,.55)}
      .objg .bar::before{left:-16px}.objg .bar::after{right:-16px}
      .objg .pap{position:relative;z-index:1;padding:26px 34px 22px}
      .objg .pap::before{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 40% 40%,#f0e5ca,#e6d6b2 60%,#c9a878);box-shadow:0 20px 60px rgba(0,0,0,.75);filter:url(#dmBord)}
      .objg h1{margin:0;text-align:center;font-weight:normal;font-style:italic;font-size:34px;line-height:1.1}
      .objg .sur{text-align:center;font-family:'IM Fell English SC',Georgia,serif;font-size:14px;letter-spacing:.06em;color:#7a5d3c;margin:2px 0 10px}
      .objg .defile{overflow:auto;max-height:calc(100vh - 260px);scrollbar-width:thin;scrollbar-color:#b39468 transparent}
      .objg .it{display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:10px;padding:8px 10px;border-bottom:1px solid rgba(120,90,60,.25);font-size:19px}
      .objg .it .m{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;border:1.5px solid currentColor;font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:15px}
      .objg .it .ok{color:#3f6b2a;font-size:18px}
      .objg .it.fait{color:#5a4530}.objg .it.fait .m{color:#3f6b2a}
      .objg .it.cours{background:rgba(255,248,230,.7);box-shadow:inset 3px 0 0 #9b2a1e;color:#2a1f16;font-size:20px}.objg .it.cours .m{color:#fff;background:#9b2a1e;border-color:#9b2a1e}
      .objg .it.cours em{font-style:normal;font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:19px;white-space:nowrap}
      .objg .it.futur{color:#a48d6c}.objg .it.futur .m{color:#b09a78}
      .objg .fin{margin-top:12px;text-align:center;font-size:19px;font-style:italic;line-height:1.3}
      .objg .fin small{display:block;font-family:'IM Fell English SC',Georgia,serif;font-style:normal;font-size:13px;color:#9b2a1e;letter-spacing:.06em}
      .objg .fin.fait{color:#5a4530}
      @media (max-height:520px),(max-width:700px){
        .objg h1{font-size:24px}
        .objg .sur{font-size:12px;margin-bottom:4px}
        .objg .pap{padding:12px 20px 10px}
        .objg .it{font-size:15px;padding:4px 8px}
        .objg .it.futur,.objg .fin:not(.fait){display:none}
        .objg .it.cours{font-size:16px}
        .objg .it.cours em{font-size:15px}
        .objg .fin{font-size:15px;margin-top:6px}
        .objg .defile{max-height:calc(100vh - 150px)}
        .objg .bar{height:18px}.objg .bar::before,.objg .bar::after{width:24px;height:24px;top:-3px}
      }
      .obj.objan{position:fixed;z-index:40;left:0;top:0;bottom:auto;margin:0;transform-origin:0 0;pointer-events:none}
      body.menuon .obj,body.menuon .objg{visibility:hidden}`;
    document.head.appendChild(css);
    this.root.className = "obj";
    const lg = document.createElement("div");
    lg.className = "lg";
    const jg = document.createElement("div");
    jg.className = "jg";
    jg.appendChild(this.barre);
    this.val.className = "val";
    this.vx.className = "vx";
    lg.append(jg, this.val);
    this.prt.className = "prt";
    this.root.append(this.titre, this.texte, this.vx, lg, this.prt);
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
  /** Titre en tête des ordres : celui de la mission ou de la partie libre tirée (avant : « Les premières terres » partout). */
  titreMission = "Les premières terres";

  /** Une annonce d'objectif est à l'écran (les fenêtres d'explication attendent qu'elle soit posée). */
  get annonceEnCours(): boolean {
    return !!this.enCours;
  }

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
    // « Ordres du duc » en parchemin roulé B (fil événements, validé par Thomas le 2026-12-17) : barres de bois, ordres
    // faits cochés en vert, ordre en cours surligné avec sa progression, suivants pâles, dernier ordre en bas
    const rou = document.createElement("div");
    rou.className = "rou";
    const pap = document.createElement("div");
    pap.className = "pap";
    const h = document.createElement("h1");
    h.textContent = tr(this.titreMission);
    const sur = document.createElement("div");
    sur.className = "sur";
    sur.textContent = tr("Ordres du duc · un à la fois");
    const defile = document.createElement("div");
    defile.className = "defile";
    pap.append(h, sur, defile);
    const barre = () => {
      const d = document.createElement("div");
      d.className = "bar";
      return d;
    };
    // sans barres de bois : même feuille que les événements (Thomas, 2026-12-17 20 h 44 : le rouleau « extrêmement laid »)
    void barre;
    rou.append(pap);
    OBJECTIFS.forEach((o, i) => {
      const tenu = i < cours || cours < 0;
      const v = tenu ? o.but : i === cours ? Math.min(o.but, o.mesure(e)) : 0;
      const etat = tenu ? "fait" : i === cours ? "cours" : "futur";
      // C563 (Thomas, 2026-12-22 10 h 54, demandé 3 fois : « ça spoile ») : rien sur les ordres à venir ni sur le dernier
      if (etat === "futur") return;
      if (i === OBJECTIFS.length - 1) {
        const fin = document.createElement("div");
        fin.className = `fin ${etat}`;
        const sm = document.createElement("small");
        sm.textContent = `${i + 1} · ${tr("Dernier ordre")}`;
        fin.append(sm, tr(o.titre));
        defile.appendChild(fin);
        return;
      }
      const it = document.createElement("div");
      it.className = `it ${etat}`;
      const m = document.createElement("span");
      m.className = "m";
      // étapes numérotées, sans fleuron sur l'étape en cours (Thomas, 2026-12-17 20 h 44)
      m.textContent = String(i + 1);
      const t = document.createElement("span");
      poserTexte(t, tr(o.titre));
      const em = document.createElement("em");
      em.textContent = i === cours && !tenu ? compte(o, v) : tenu ? "✓" : "";
      if (tenu) em.className = "ok";
      it.append(m, t, em);
      defile.appendChild(it);
    });
    this.grand.innerHTML = "";
    this.grand.appendChild(rou);
    this.grand.classList.add("on");
  }

  /** Objectif trop long pour sa cellule : il défile lentement, aller et retour (Thomas, 2026-12-17 20 h 44). */
  private defiler(): void {
    const b = this.texte;
    const fil = b.querySelector(":scope > i.fil");
    if (b.classList.contains("defil") && fil) b.replaceChildren(...Array.from(fil.childNodes));
    b.classList.remove("defil");
    requestAnimationFrame(() => {
      const trop = b.scrollWidth - b.clientWidth;
      if (trop <= 2) return;
      const i = document.createElement("i");
      i.className = "fil";
      i.append(...Array.from(b.childNodes));
      b.appendChild(i);
      b.classList.add("defil");
      b.style.setProperty("--dx", `${-trop - 6}px`);
      b.style.setProperty("--d", `${Math.max(3, trop / 18)}s`);
    });
  }

  private indexAnnonce = -1;

  /** Remet l'annonce à zéro (nouvelle partie). */
  reinitialiser(): void {
    this.indexAnnonce = -1;
    this.last = "";
    // nouvelle partie ou mission suivante : l'annonce en cours de l'ancienne partie s'arrête
    if (this.enCours) {
      this.enCours.anim.cancel();
      this.enCours.el.remove();
      this.enCours = null;
    }
    this.attente = null;
    this.fete?.();
    this.root.style.visibility = "";
  }

  /** Objectif atteint, appelé juste avant de passer au suivant : la fête se joue sur une copie de l'encadré (lot 2, 2026-12-25). */
  private fete: (() => void) | null = null;
  celebrer(gains: GainFete[]): void {
    this.fete?.();
    const a = this.root.cloneNode(true) as HTMLElement;
    const src = this.root.querySelectorAll("canvas"), dst = a.querySelectorAll("canvas");
    src.forEach((c, k) => dst[k]?.getContext("2d")?.drawImage(c, 0, 0));
    this.feteT0 = performance.now();
    this.fete = feter(a, gains, () => { this.fete = null; });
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
  private enCours: { el: HTMLElement; anim: Animation; titre: string; texte: string; voler: (duree: number) => void; ecourtee?: boolean } | null = null;
  private annoncer(titre: string, texte: string): void {
    // l'annonce est le widget lui-même, à l'identique (Thomas, 2026-12-17 : « le pop-up d'objectif doit être le même
    // quand il apparaît en grand et quand il est placé en petit en bas à gauche ») : une copie du widget, agrandie par
    // zoom (net au centre, pas un agrandissement flou), qui vient se poser exactement à sa place
    void titre;
    void texte;
    // une annonce encore en vol est remplacée : on retire sa copie (sinon elle restait à l'écran)
    if (this.enCours) this.enCours.el.remove();
    const a = this.root.cloneNode(true) as HTMLElement;
    a.classList.add("objan");
    // les pictos dessinés (canvas) ne se copient pas avec le clone : on les recopie
    const src = this.root.querySelectorAll("canvas"), dst = a.querySelectorAll("canvas");
    src.forEach((c, k) => dst[k]?.getContext("2d")?.drawImage(c, 0, 0));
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
    const anim = a.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "forwards" });
    let enVol = false;
    const voler = (duree: number): void => {
      if (enVol || this.enCours?.el !== a) return;
      enVol = true;
      anim.onfinish = null;
      a.style.opacity = "1";
      a.animate(
        [
          { transform: centre, opacity: 1, offset: 0, easing: "cubic-bezier(.5,0,.3,1)" },
          { transform: fin, opacity: 1, offset: 0.93 },
          { transform: fin, opacity: 0, offset: 1 },
        ],
        { duration: duree, fill: "forwards" },
      ).onfinish = arrivee;
    };
    this.root.style.visibility = "hidden";
    this.enCours = { el: a, anim, titre, texte, voler };
    anim.onfinish = () => {
      a.style.opacity = "1";
      // lecture : rien ne bouge, la copie reste nette
      setTimeout(() => voler(900), 2000);
    };
    const arrivee = (): void => {
      if (this.enCours?.el !== a) return;
      this.enCours = null;
      a.remove();
      this.root.style.visibility = "";
      this.root.animate([{ boxShadow: "0 0 24px rgba(255,214,120,.8)" }, { boxShadow: "0 0 0 rgba(255,214,120,0)" }], { duration: 700 });
    };
  }

  /**
   * Le joueur touche la carte pendant l'annonce : son toucher compte, et l'annonce file aussitôt à sa place (Thomas,
   * 2026-12-23, lot 1 de l'audit de l'expérience du joueur ; avant : la carte ne réagissait pas, 2026-12-17).
   */
  ecourter(): void {
    if (!this.enCours) return;
    this.enCours.ecourtee = true;
    this.enCours.voler(350);
  }

  /**
   * Interface téléphone (Thomas, 2026-12-17) : l'objectif tient sur une ligne, sans jauge, centré en bas ; seul le
   * compteur reste (0 / 3).
   */
  placeTel(centreX: number, bas: number, largeur: number): void {
    const s = this.root.style;
    const L = Math.round(largeur);
    if (!this.root.classList.contains("tel") || (L !== this.largeur && !this.enCours)) {
      this.root.classList.add("tel");
      this.largeur = L;
      s.width = `${L}px`;
      this.defiler();
    }
    s.left = `${Math.round(centreX - this.largeur / 2)}px`;
    s.bottom = `${bas}px`;
    s.transform = "none";
  }

  /** Place le widget en bas à gauche ; rend la largeur occupée (pixels d'écran). */
  place(rx: number, bas: number, k: number, largeur = 300): number {
    const s = this.root.style;
    if (this.root.classList.contains("tel")) {
      this.root.classList.remove("tel");
      this.largeur = -1;
    }
    const L = Math.max(300, Math.round(largeur));
    if (L !== this.largeur && !this.enCours) {
      this.largeur = L;
      s.width = `${L}px`;
      this.defiler();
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

  /** C152 : l'objectif est posé en bas à gauche (annonce terminée) ; la flèche sur la carte n'apparaît qu'après */
  pose(): boolean {
    return !this.attente && !this.enCours && this.root.style.visibility !== "hidden";
  }
  /** D300 (AUDIT, 30/12) : la fête d'un objectif atteint, ou l'annonce du suivant, est à l'écran ; une fenêtre d'événement attend. */
  enFete(): boolean {
    return !!this.fete || !!this.enCours;
  }
  /** D300 (AUDIT, 30/12) : temps écoulé depuis le début de la fête de l'objectif atteint (ms), null s'il n'y en a pas. */
  feteDepuis(): number | null {
    return this.fete && this.feteT0 !== null ? performance.now() - this.feteT0 : null;
  }
  private feteT0: number | null = null;
  /** Une annonce est à l'écran ou sur le point d'y venir (les astuces attendent). */
  annonce(): boolean {
    return !!this.enCours || (!!this.attente && !this.bloque());
  }

  /**
   * On ne passe à l'objectif suivant qu'après avoir vu la jauge se remplir en bas à gauche, même s'il est déjà tenu
   * à son arrivée (Thomas, 2026-12-17 : le pré déjà possédé faisait sauter l'objectif sans rien montrer).
   */
  peutPasser(): boolean {
    if (this.bloque()) { this.pleinDepuis = null; return false; }
    return this.pleinDepuis !== null && performance.now() / 1000 - this.pleinDepuis > FETE.avant;
  }
  private attente: { titre: string; texte: string; libre: number } | null = null;

  /** C323 (Thomas, 2026-12-19 21 h 18) : jours restants avant l'échéance d'un objectif (orange sous 30 jours) ; null = rien. */
  private rst: HTMLSpanElement | null = null;
  reste(jours: number | null): void {
    if (jours === null) { this.rst?.remove(); this.rst = null; return; }
    if (!this.rst) {
      this.rst = document.createElement("span");
      this.rst.className = "rst";
      this.val.after(this.rst);
    }
    const t = `${Math.max(0, Math.ceil(jours))} ${tr("j")}`;
    if (this.rst.textContent !== t) this.rst.textContent = t;
    this.rst.classList.toggle("orange", jours < 30);
  }

  /**
   * Sablier d'objectif (Thomas, 2026-12-22, planche sablier v2) : à la place des jours restants. état 1 clair, 2 ambre,
   * 3 rouge, 4 écoulé avec le crâne ; delai = jours restants d'un objectif à délai (bulle « N jours »).
   */
  private sab: HTMLSpanElement | null = null;
  private sabCle = "";
  private sabInfo: { etat: number; delai: number | null } = { etat: 1, delai: null };
  sablier(s: { etat: 1 | 2 | 3 | 4; r: number; delai: number | null } | null): void {
    this.root.classList.toggle("impat", !!s && s.etat === 4 && s.delai === null);
    if (!s) { this.sab?.remove(); this.sab = null; this.sabCle = ""; return; }
    this.sabInfo = { etat: s.etat, delai: s.delai };
    if (!this.sab) {
      this.sab = document.createElement("span");
      this.sab.className = "sab";
      this.sab.addEventListener("pointerdown", (ev) => { ev.stopPropagation(); this.bulleSablier(); });
      this.sab.addEventListener("click", (ev) => ev.stopPropagation());
      this.val.after(this.sab);
    }
    const r = sableDessine(s.r);
    const cle = `${s.etat}:${r}`;
    if (cle === this.sabCle) return;
    this.sabCle = cle;
    const c = s.etat === 1 ? "#ffd678" : s.etat === 2 ? "#f3a84a" : "#ff6a4e";
    const svg = (rr: number, sz: number) => {
      const corps = "M4 2.5 H14 C14 6 11 8.2 9.6 10 C11 11.8 14 14 14 17.5 H4 C4 14 7 11.8 8.4 10 C7 8.2 4 6 4 2.5Z";
      const filet = rr > 0.02 && rr < 0.98 ? `<rect x="8.6" y="9.5" width=".8" height="${17.5 - (1 - rr) * 6 - 9.5}" fill="${c}"/>` : "";
      return `<svg viewBox="0 0 18 20" width="${sz}" height="${(sz * 20) / 18}"><defs><clipPath id="sabc"><path d="${corps}"/></clipPath></defs>` +
        `<g clip-path="url(#sabc)"><rect x="3" y="${2.5 + (1 - rr) * 6.5}" width="12" height="${rr * 6.5 + 0.5}" fill="${c}"/><rect x="3" y="${17.5 - (1 - rr) * 6}" width="12" height="${(1 - rr) * 6 + 0.5}" fill="${c}"/>${filet}</g>` +
        `<path d="${corps}" fill="none" stroke="#e8dcc0" stroke-width="1.1"/><path d="M2.5 1.5 H15.5 M2.5 18.5 H15.5" stroke="#c9a85c" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    };
    const crane = `<svg viewBox="0 0 20 20" width="15" height="15"><path d="M10 2.5 C5.6 2.5 3.4 5.6 3.4 9 C3.4 11.3 4.5 12.6 6 13.4 V16 H14 V13.4 C15.5 12.6 16.6 11.3 16.6 9 C16.6 5.6 14.4 2.5 10 2.5 Z" fill="#e8e2d0" stroke="#14121e" stroke-width="1"/><circle cx="7.3" cy="9.4" r="1.9" fill="#c0281c"/><circle cx="12.7" cy="9.4" r="1.9" fill="#c0281c"/><path d="M8.4 16 V14 M10 16 V14 M11.6 16 V14" stroke="#14121e" stroke-width=".8"/></svg>`;
    this.sab.innerHTML = s.etat === 4 && s.delai === null
      ? `<span style="filter:brightness(.45)">${svg(0, 18)}</span><span class="cr">${crane}</span>`
      : svg(r, 16);
  }
  private bulleSablier(): void {
    if (!this.sab) return;
    document.querySelectorAll(".sabb").forEach((e) => e.remove());
    const { etat, delai } = this.sabInfo;
    const d = document.createElement("div");
    d.className = "sabb";
    if (delai !== null) d.textContent = tr(Math.ceil(delai) === 1 ? "{n} jour" : "{n} jours").replace("{n}", String(Math.max(0, Math.ceil(delai))));
    else if (etat === 4) d.innerHTML = `<b>${tr("Le peuple s'impatiente")}</b><br>${tr("Objectif en retard : la Peur monte.")}`;
    else d.textContent = tr(etat === 1 ? "Dans les temps" : etat === 2 ? "Ça traîne" : "Le temps presse");
    document.body.append(d);
    const r = this.sab.getBoundingClientRect();
    const w = d.getBoundingClientRect().width;
    d.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`;
    d.style.top = `${Math.max(6, r.top - d.getBoundingClientRect().height - 8)}px`;
    setTimeout(() => d.remove(), 2600);
  }

  maj(e: EtatObjectif, index: number): void {
    // écourtée par un toucher : elle finit son vol même si ce toucher ouvre la roue, sans se rejouer ensuite
    if (this.enCours && !this.enCours.ecourtee && this.bloque()) {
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
      else if (this.fete) this.attente.libre = t + 0.1; // la fête d'abord, puis l'objectif suivant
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
    // D300 (Thomas, 30/12) : pas de réussite derrière une fenêtre ouverte ; la jauge pleine se revoit à la fermeture
    const visible = !this.attente && !this.enCours && this.root.style.visibility !== "hidden" && !this.bloque();
    if (i >= 0 && v >= o.but && visible) this.pleinDepuis ??= performance.now() / 1000;
    else this.pleinDepuis = null;
    const coches = o.parties ? e.partiesCochees?.(o.id) ?? [] : [];
    const encore = i >= 0 ? o.encore?.(e) ?? null : null;
    const voies = i >= 0 ? o.voies?.map((x) => ({ x, n: Math.min(x.but, x.mesure(e)) })) : undefined;
    const key = `${i}|${v}|${coches.join()}|${encore ?? ""}|${voies?.map((q) => q.n).join() ?? ""}`;
    if (key === this.last) return;
    if (i >= 0 && i !== this.indexAnnonce) {
      this.indexAnnonce = i;
      this.attente = { titre: `${tr("Nouvel objectif")} · ${i + 1} / ${OBJECTIFS.length}`, texte: tr(o.titre), libre: performance.now() / 1000 + 0.7 };
      // le nouvel objectif n'apparaît pas en bas à gauche avant d'être passé au centre (Thomas, 2026-12-17)
      this.root.style.visibility = "hidden";
    }
    this.last = key;
    this.titre.textContent = i < 0 ? tr("Chapitre accompli") : `${tr("Objectif")} ${i + 1} / ${OBJECTIFS.length}`;
    if (i >= 0) {
      const pi = document.createElement("span");
      pi.className = "pi";
      // choisi à la main (PICTOS_OBJ), sinon d'après la mesure de l'objectif : chacun a le sien, la fin comprise
      const deduits = PICTOS_OBJ[o.id] ?? pictosMesure(o.guide);
      for (const k of deduits.length ? deduits : ["#fleche"]) {
        if (k === "#fleche") pi.insertAdjacentHTML("beforeend", FLECHE);
        else if (SVG_OBJ[k]) pi.insertAdjacentHTML("beforeend", SVG_OBJ[k]);
        else pi.appendChild(icone(k, 18));
      }
      if (pi.childNodes.length && !voies) this.titre.appendChild(pi);
    }
    poserTexte(this.texte, tr(encore ?? o.titre));
    this.defiler();
    this.root.classList.toggle("cx", !!voies);
    this.vx.replaceChildren(...(voies ?? []).flatMap(({ x, n }, k) => {
      const c = document.createElement("div"), t = document.createElement("u"), em = document.createElement("em");
      c.classList.toggle("ok", n >= x.but);
      t.textContent = tr(x.titre);
      // un niveau à atteindre n'est pas un compte : « 1 / 2 » ferait croire à une moitié déjà faite
      em.textContent = n >= x.but ? "✓" : x.but > 1 && x.guide?.type !== "batiment" && x.guide?.type !== "recherche" ? `${n} / ${x.but}` : "";
      c.append(...pictosMesure(x.guide).slice(0, 1).map((q) => icone(q, 20)), t, em);
      // D441 : « deux sur trois » se dit devant les voies ; « ou » ne sert qu'au choix d'une seule
      if (o.but > 1) {
        if (k) return [c];
        const q = document.createElement("i");
        q.textContent = `${v} / ${o.but}`;
        return [q, c];
      }
      if (!k) return [c];
      const ou = document.createElement("i");
      ou.textContent = tr("ou");
      return [ou, c];
    }));
    this.prt.innerHTML = "";
    // C354 (Thomas, 2026-12-20 10 h 32) : pas de lignes écrites, la jauge se coupe en autant de parts (une par faction)
    this.prt.classList.remove("on");
    // C358 (Thomas, 2026-12-20 10 h 38) : pas de tronçons, la jauge avance d'un tiers par faction
    if (i >= 0) for (const [k, t] of (o.parties ?? []).entries()) {
      const l = document.createElement("span");
      const c = document.createElement("i");
      c.textContent = coches[k] ? "✓" : "";
      l.append(c, tr(t));
      l.classList.toggle("ok", !!coches[k]);
      this.prt.appendChild(l);
    }
    this.barre.style.width = `${(v / o.but) * 100}%`;
    this.val.textContent = encore ? "" : compte(o, v);
    this.root.classList.toggle("fait", i < 0);
  }
}
