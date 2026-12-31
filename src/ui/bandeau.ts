/**
 * Bandeau du haut (v0.0.9) : une seule rangée de widgets, tous de la même hauteur et sur la même ligne.
 * À gauche : la lune (phase, prochaine pleine lune, date), le centrage sur les terres découvertes, l'arbre
 * technologique. À droite : pause / accélérer, la frise des mois, la roue crantée des paramètres.
 */
import { ESCOUADES_PAR_AGE, RANGS } from "../data/batiments";
import { SEUILS, PALIERS_PEUR, palier } from "../data/seuils";
import type { Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";
import { drawFrise, drawGrandeLune, placeGrandeLune } from "../render/frise";
import { CommandesTemps } from "./temps";

export const SVG = {
  centrer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/></svg>`,
  arbre: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="4.5" r="2.4"/><circle cx="5" cy="19.5" r="2.4"/><circle cx="12" cy="19.5" r="2.4"/><circle cx="19" cy="19.5" r="2.4"/><path d="M12 7v10M12 11.5H5.8a.8.8 0 0 0-.8.8V17M12 11.5h6.2a.8.8 0 0 1 .8.8V17"/></svg>`,
  roue: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M18.74,9.46 L21.41,10.09 L21.41,13.91 L18.74,14.54 L18.56,14.97 L20.00,17.30 L17.30,20.00 L14.97,18.56 L14.54,18.74 L13.91,21.41 L10.09,21.41 L9.46,18.74 L9.03,18.56 L6.70,20.00 L4.00,17.30 L5.44,14.97 L5.26,14.54 L2.59,13.91 L2.59,10.09 L5.26,9.46 L5.44,9.03 L4.00,6.70 L6.70,4.00 L9.03,5.44 L9.46,5.26 L10.09,2.59 L13.91,2.59 L14.54,5.26 L14.97,5.44 L17.30,4.00 L20.00,6.70 L18.56,9.03Z"/><circle cx="12" cy="12" r="3.2"/></svg>`,
  bouclier: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.8l7.5 3v5.6c0 5.2-3.4 8.6-7.5 10.4-4.1-1.8-7.5-5.2-7.5-10.4V5.8z"/><path d="M12 6.5v12M7.6 10.5h8.8"/></svg>`,
  // visage inspiré du Cri : crâne allongé, yeux creux, bouche en O, mains sur les joues
  // picto de la Peur : le crâne plein S1 (Thomas, 2026-12-17 : « implémente juste le crâne plein, mais fais attention
  // aux pixels sur la partie haute ») ; le haut du crâne est un arc d'ellipse continu, sans marche
  cri: `<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M4 10.1A8 7.6 0 0 1 20 10.1C20 12.7 18.8 14.5 17.2 15.6V19C17.2 19.9 16.5 20.6 15.6 20.6H8.4C7.5 20.6 6.8 19.9 6.8 19V15.6C5.2 14.5 4 12.7 4 10.1ZM8.7 8.6c-1.4 0-2.3 1-2.3 2.3 0 1.3 1 2.2 2.3 2.2s2.4-.9 2.4-2.1c0-1.4-1-2.4-2.4-2.4zM15.3 8.6c1.4 0 2.3 1 2.3 2.3 0 1.3-1 2.2-2.3 2.2s-2.4-.9-2.4-2.1c0-1.4 1-2.4 2.4-2.4zM12 13.6l-1.2 2.4h2.4zM9.9 17.6h.7v3h-.7zM11.65 17.6h.7v3h-.7zM13.4 17.6h.7v3h-.7z"/></svg>`,
};

export interface ActionsBandeau { centrer(): void; arbre(): void; parametres(): void; defense(): void }

/** Traits pointillés des paliers 50 / 70 / 90 sur une jauge horizontale. */
function seuilsTraits(): HTMLElement[] {
  return SEUILS.map((v) => {
    const i = document.createElement("i");
    i.style.left = `${v}%`;
    if (v >= 90) i.className = "c";
    return i;
  });
}

export class Bandeau {
  private root = document.createElement("div");
  private lune = document.createElement("canvas");
  private frise = document.createElement("canvas");
  readonly temps: CommandesTemps;
  private last = "";
  private fs = 1;
  /** Interface téléphone : textes de la lune et du calendrier un peu plus grands. */
  private kt = 1;
  private peur = document.createElement("div");
  private peurFill = document.createElement("div");
  private peurPart: HTMLElement | null = null;
  private peurVal = -1;
  private peurAnim = 0;
  private grand = document.createElement("div");
  private grandFrise: HTMLCanvasElement | null = null;
  private pips: HTMLElement[] = [];
  private cote = document.createElement("div");
  private svgPeur = SVG.cri;
  private boutonArbre: HTMLElement | null = null;
  private rechercheVal = -2;
  /** Recherche en cours : un anneau bleu se remplit autour du bouton de l'arbre. */
  majRecherche(p: number | null): void {
    const v = p === null ? -1 : Math.round(p * 100);
    if (v === this.rechercheVal || !this.boutonArbre) return;
    this.rechercheVal = v;
    this.boutonArbre.style.boxShadow = "";
    this.boutonArbre.classList.toggle("rch", v >= 0);
    this.boutonArbre.style.setProperty("--rch", `${Math.max(0, v)}%`);
  }
  /** Ce qui fait monter la Peur : menaces en ce moment et causes des 12 derniers mois (fourni par le jeu). */
  causesPeur?: () => { menaces: string[]; causes: { cause: string; v: number }[] };

  constructor(horloge: Horloge, actions: ActionsBandeau) {
    const css = document.createElement("style");
    css.textContent = `
      .bdo{position:fixed;z-index:9;display:flex;align-items:stretch;pointer-events:none}
      .bdo .grp{display:flex;align-items:stretch}
      .bdo .wid{pointer-events:auto;box-sizing:border-box;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;overflow:hidden}
      .bdo canvas.wid{display:block}
      .bdo button.wid.ic{color:#f2ecdc;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
      @media (hover:hover){.bdo button.wid.ic:hover,.tps button:hover{background:rgba(255,214,120,.14)}}
      .bdo button.wid.ic:active{background:rgba(255,214,120,.22)}
      .bdo button.wid.ic svg{width:56%;height:56%}
      .bdo .sp{flex:1;display:flex;justify-content:center;align-items:stretch}
      .bdo .peur{flex:1;display:flex;align-items:center;gap:10px;padding:0 14px;color:#f2ecdc;cursor:pointer}
      .bdo{gap:var(--gap,6px)}
      .bdc{position:fixed;z-index:9;display:flex;flex-direction:column;align-items:center;gap:6px;font-family:Georgia,serif;color:#f2ecdc;text-shadow:0 1px 3px rgba(0,0,0,.9)}
      .bdc h4{margin:0;font-size:12px;font-weight:normal;letter-spacing:.08em;text-transform:uppercase;opacity:.9}
      .bdc .rg{display:flex;justify-content:center;gap:12px}
      .bdc button{position:relative;box-sizing:border-box;background:transparent;border:1px solid rgba(255,214,120,.5);border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.45),inset 0 0 6px rgba(0,0,0,.25);padding:0;cursor:pointer;color:#f2ecdc;display:flex;align-items:center;justify-content:center}
      .bdc button svg{width:68%;height:68%;flex:none;filter:drop-shadow(0 1px 3px rgba(0,0,0,.95))}
      @media (hover:hover){.bdc button:hover svg{color:#ffd678}}
      .bdc .ar{position:relative}
      .bdc .ar.rch::after{content:'';position:absolute;inset:-4px;border-radius:inherit;padding:3px;background:conic-gradient(#8fd0ff var(--rch),rgba(143,208,255,.15) 0);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
      .bdc .bq .pips{position:absolute;left:0;right:0;bottom:-8px;display:flex;justify-content:center;gap:3px}
      .bdc .bq .pips i{width:5px;height:5px;border-radius:50%;background:rgba(242,236,220,.35);box-shadow:0 1px 2px #000}
      .bdc .bq .pips i.on{background:#ffd678}
      .bdo canvas.wid.fr{cursor:pointer}
      .grand{position:fixed;inset:0;z-index:16;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.55);font-family:Georgia,serif;color:#f2ecdc}
      .grand.on{display:flex;animation:fondu .25s ease-out}
      .grand.on .box{animation:grandir .32s cubic-bezier(.2,.9,.3,1.15)}
      @keyframes fondu{from{background:rgba(6,5,12,0)}}
      @keyframes grandir{from{transform:translate(var(--dx,0),var(--dy,0)) scale(.18);opacity:.2}}
      .grand .box{background:rgba(14,12,24,.94);border:1px solid rgba(255,214,120,.45);border-radius:12px;padding:18px 22px;display:flex;flex-direction:column;align-items:center;gap:12px;max-width:92vw}
      .grand h3{margin:0;font-weight:normal;font-size:20px;letter-spacing:.06em}
      .grand .gp{display:flex;align-items:center;gap:18px;width:min(640px,80vw)}
      .grand .gp svg{width:84px;height:84px;color:#e9dcc0;flex:none}
      .grand .gp .pb{flex:1;height:22px;border-radius:11px;background:rgba(242,236,220,.12);border:1px solid rgba(242,236,220,.3);overflow:hidden;position:relative}
      .grand .gp .pb div{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#7a6a9a,#c0504a)}
      .grand p{margin:0;font-size:14px;opacity:.8;max-width:560px;text-align:center}
      .grand .un{display:flex;gap:16px}
      .grand .un div{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:14px}
      .grand .un div.non{opacity:.35}
      .grand .un svg{width:54px;height:54px}
      .bdo .peur svg{height:64%;flex:none;color:#e9dcc0}
      .bdo .peur .pb i,.grand .gp .pb i{position:absolute;top:0;bottom:0;border-left:1px dashed rgba(255,255,255,.55)}
      .bdo .peur .pb i.c,.grand .gp .pb i.c{border-left-color:rgba(255,90,70,.95)}
      .bdo.p1 .wid.peur{box-shadow:0 0 10px rgba(240,170,80,.45)}
      /* D257: palier 70 and 90 pulse a few times when reached, then a steady glow (no endless blinking) */
      .bdo.p2 .wid{animation:pulseP 2.4s ease-in-out 3;box-shadow:0 0 8px rgba(230,110,60,.45);border-color:rgba(230,120,70,.6)}
      .bdo.p2 .wid.peur svg{color:#f0a070}
      .bdo.p3 .wid{animation:pulseC 1.1s ease-in-out 4;box-shadow:0 0 12px rgba(255,50,40,.6);border-color:rgba(255,70,50,.8)}
      .bdo.p3 .wid.peur svg{color:#ff6a50;animation:trem .35s linear 12}
      @keyframes pulseP{50%{box-shadow:0 0 12px rgba(230,110,60,.6);border-color:rgba(230,120,70,.7)}}
      @keyframes pulseC{50%{box-shadow:0 0 18px rgba(255,50,40,.85);border-color:rgba(255,70,50,.95)}}
      @keyframes trem{25%{transform:translate(1px,-1px)}75%{transform:translate(-1px,1px)}}
      .wid.fin{animation:pulseC .5s ease-in-out infinite,trem .12s linear infinite}
      @keyframes finPeur{from{filter:brightness(1)}to{filter:brightness(1.6) saturate(1.4)}}
      .grand .pca{width:min(640px,80vw);display:flex;flex-direction:column;gap:6px}
      .grand .pca h4{margin:6px 0 0;font:600 12px Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#d8b36a}
      .grand .pca ul{margin:0;padding-left:18px;font-size:14px;color:#f0b49a}
      .grand .pca .ok{color:#a8c890;list-style:none;margin-left:-18px}
      .grand .pcl div{display:grid;grid-template-columns:minmax(140px,1fr) 2fr 48px;gap:10px;align-items:center;font-size:14px}
      .grand .pcl em{height:8px;background:rgba(255,255,255,.06);border-radius:4px;overflow:hidden}
      .grand .pcl i{display:block;height:100%;background:#c8503a;border-radius:4px}
      .grand .pcl i.bas{background:#6fa86a}
      .grand .pcl b{text-align:right;color:#f0b49a}
      .grand .pcl div.bas b{color:#a8c890}
      .grand .pal{display:flex;flex-direction:column;gap:6px;width:min(640px,80vw)}
      .grand .pal div{display:flex;gap:10px;align-items:baseline;font-size:14px;opacity:.55}
      .grand .pal div.on{opacity:1}
      .grand .pal b{min-width:92px;font-weight:normal;color:#ffd678}
      .grand .pal div.c b{color:#ff6a50}
      .bdo .peur .pb{position:relative;flex:1;height:10px;border-radius:5px;background:rgba(242,236,220,.12);border:1px solid rgba(242,236,220,.22);overflow:hidden}
      .bdo .peur .pb div{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:linear-gradient(90deg,#7a6a9a,#c0504a);transition:width 1.6s cubic-bezier(.3,.8,.3,1)}
      .bdo .wid.peur{position:relative}
      /* D376: the share gained or lost lights up inside the bar, no figures */
      .bdo .wid.peur.monte svg{color:#ff9a78;animation:cri .5s ease-in-out}
      .bdo .wid.peur.baisse svg{color:#b5e8c4;animation:cri .5s ease-in-out}
      @keyframes cri{50%{transform:scale(1.22)}}
      .bdo .peur.monte .pb,.bdo .peur.baisse .pb{overflow:visible}
      .bdo .peur.monte .pb .plein{transition:width 1.1s ease-in-out .9s}
      .bdo .peur.baisse .pb .plein{transition:none}
      .bdo .peur .pb .part{background:rgba(255,196,120,.95);border-radius:2px;box-shadow:0 0 12px rgba(255,110,60,.95);transition:none;animation:part 2.8s ease-in-out forwards}
      .bdo .peur.baisse .pb .part{background:rgba(190,240,205,.92);box-shadow:0 0 9px rgba(120,220,160,.9);transform-origin:0 50%;animation:partBas 2.4s ease-in-out forwards}
      @keyframes part{0%{opacity:0}8%,70%{opacity:1}100%{opacity:0}}
      @keyframes partBas{0%,20%{opacity:1;transform:none}80%{opacity:.8;transform:scaleX(0)}100%{opacity:0;transform:scaleX(0)}}
      .tps{display:flex;flex-direction:column}
      .tps button{flex:1;font-family:Georgia,serif;color:#f2ecdc;background:none;border:0;cursor:pointer;padding:0}
      .tps button+button{border-top:1px solid rgba(255,214,120,.25)}
      .bdo.tel .peur{gap:8px;padding:0 10px}
      .bdo.tel .peur .pb{height:8px}
      .bdc.tel h4{display:none}
      .bdc.tel button{background:rgba(14,12,24,.6)}`;
    document.head.appendChild(css);
    this.root.className = "bdo";
    this.lune.className = "wid lune";
    this.frise.className = "wid frise";
    this.temps = new CommandesTemps(horloge);
    const bouton = (svg: string, titre: string, f: () => void) => {
      const b = document.createElement("button");
      b.className = "wid ic";
      b.innerHTML = svg;
      b.title = tr(titre);
      // un seul toucher : le bouton ne reste pas allumé après coup (Thomas, 2026-12-17)
      b.onclick = () => {
        f();
        b.blur();
      };
      return b;
    };
    const gauche = document.createElement("div");
    gauche.className = "grp";
    const bq = bouton(SVG.bouclier, "Défense", actions.defense);
    bq.classList.add("bq");
    const pips = document.createElement("span");
    pips.className = "pips";
    for (let i = 0; i < 3; i++) {
      const d = document.createElement("i");
      pips.appendChild(d);
      this.pips.push(d);
    }
    bq.appendChild(pips);
    gauche.append(this.lune, bouton(SVG.centrer, "Centrer sur mes terres", actions.centrer));
    // Recherche et Défense : à droite, au-dessus de l'influence, sans cadre (Thomas, 2026-12-16)
    this.cote.className = "bdc";
    const ar = bouton(SVG.arbre, "Recherche", actions.arbre);
    ar.className = bq.className = "";
    ar.classList.add("ar");
    this.boutonArbre = ar;
    bq.classList.add("bq");
    // titre au-dessus, comme « Influence », et boutons plus grands (Thomas, 2026-12-16)
    const tc = document.createElement("h4");
    // Thomas, 2026-12-20 16 h 49 : « Domaine » devient « Recherche », plus clair
    tc.textContent = tr("Recherche");
    const rg = document.createElement("div");
    rg.className = "rg";
    // le bouton Défense est retiré (Thomas, 2026-12-16) : les troupes se construisent à la citadelle
    rg.append(ar);
    this.cote.append(tc, rg);
    document.body.appendChild(this.cote);
    const droite = document.createElement("div");
    droite.className = "grp";
    droite.append(this.temps.root, this.frise, bouton(SVG.roue, "Paramètres", actions.parametres));
    const sp = document.createElement("div");
    sp.className = "sp";
    this.peur.className = "wid peur";
    this.peur.title = tr("Peur");
    const pb = document.createElement("div");
    pb.className = "pb";
    this.peurFill.className = "plein";
    pb.appendChild(this.peurFill);
    this.peur.innerHTML = SVG.cri;
    pb.append(...seuilsTraits());
    this.peur.appendChild(pb);
    sp.appendChild(this.peur);
    // la frise et la jauge de Peur s'ouvrent en grand (utile sur téléphone)
    this.frise.classList.add("fr");
    this.frise.onclick = () => this.ouvrirFrise();
    this.peur.onclick = () => this.ouvrirPeur();
    this.grand.className = "grand";
    this.grand.onclick = () => this.fermerGrand();
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.fermerGrand();
    });
    document.body.appendChild(this.grand);
    this.root.append(gauche, sp, droite);
    document.body.appendChild(this.root);
  }

  /** Place le bandeau en haut du cadre de la carte (pixels d'écran). */
  place(rx: number, ry: number, rw: number, fs: number, kt = 1): void {
    this.fs = fs;
    this.kt = kt;
    this.temps.update(fs, kt !== 1);
    const key = `${rx}|${ry}|${rw}|${fs}|${kt}`;
    if (key === this.last) return;
    this.last = key;
    // interface téléphone (proposition C, Thomas 2026-12-17) : la lune s'élargit pour garder une date lisible
    this.root.classList.toggle("tel", kt !== 1);
    const h = Math.round(62 * fs);
    const gap = Math.round(6 * fs);
    const s = this.root.style;
    s.left = `${rx + 10}px`;
    s.top = `${ry + 10}px`;
    s.width = `${rw - 20}px`;
    s.height = `${h}px`;
    this.root.querySelectorAll<HTMLElement>(".grp").forEach((g) => (g.style.gap = `${gap}px`));
    // même marge entre tous les widgets : entre les groupes aussi
    s.setProperty("--gap", `${gap}px`);
    this.root.querySelectorAll<HTMLElement>(".ic").forEach((b) => {
      b.style.width = `${h}px`;
    });
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const [c, w] of [[this.lune, 140 * kt * (kt !== 1 ? 1.12 : 1)], [this.frise, 300]] as const) {
      c.style.width = `${Math.round(w * fs)}px`;
      c.style.height = `${h}px`;
      c.width = Math.round(w * fs * dpr);
      c.height = Math.round(h * dpr);
    }
  }

  /** Place Recherche et Défense (colonne de droite, au-dessus de l'influence) ; rend la hauteur occupée. */
  placeCote(centreX: number, top: number, fs: number): number {
    const d = Math.round(58 * fs); // plus grand (Thomas, 2026-12-16)
    this.cote.classList.remove("tel");
    const s = this.cote.style;
    s.left = `${centreX - 60}px`;
    s.width = "120px";
    s.top = `${top}px`;
    this.cote.querySelectorAll<HTMLElement>("button").forEach((b) => {
      b.style.width = b.style.height = `${d}px`;
    });
    return d + 34;
  }

  /**
   * Interface téléphone : le bouton de l'arbre seul, sans titre, collé au bord droit (droite = son bord droit) et
   * séparé de la ligne du haut par un espace (Thomas, 2026-12-17). Rend sa taille.
   */
  placeCoteTel(droite: number, top: number, d: number): number {
    this.cote.classList.add("tel");
    const s = this.cote.style;
    s.left = `${droite - d}px`;
    s.width = `${d}px`;
    s.top = `${top}px`;
    this.cote.querySelectorAll<HTMLElement>("button").forEach((b) => {
      b.style.width = b.style.height = `${d}px`;
    });
    return d;
  }

  get grandOuvert(): boolean {
    return this.grand.classList.contains("on");
  }

  private fermerGrand(): void {
    this.grand.classList.remove("on");
    this.grand.innerHTML = "";
    this.grandFrise = null;
  }

  /** Le panneau s'ouvre en grandissant depuis le widget touché (Thomas, 2026-12-16). */
  private boite(titre: string, depuis?: HTMLElement): HTMLDivElement {
    this.grand.innerHTML = "";
    const b = document.createElement("div");
    b.className = "box";
    const h = document.createElement("h3");
    h.textContent = tr(titre);
    b.appendChild(h);
    this.grand.appendChild(b);
    if (depuis) {
      const r = depuis.getBoundingClientRect();
      this.grand.style.setProperty("--dx", `${r.left + r.width / 2 - window.innerWidth / 2}px`);
      this.grand.style.setProperty("--dy", `${r.top + r.height / 2 - window.innerHeight / 2}px`);
    }
    this.grand.classList.add("on");
    return b;
  }

  private ouvrirFrise(): void {
    const b = this.boite("Calendrier", this.frise);
    const c = document.createElement("canvas");
    const k = Math.min(3, (window.innerWidth * 0.88) / 300);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.style.width = `${Math.round(300 * k)}px`;
    c.style.height = `${Math.round(62 * k)}px`;
    c.width = Math.round(300 * k * dpr);
    c.height = Math.round(62 * k * dpr);
    c.dataset.k = String(k);
    b.appendChild(c);
    this.grandFrise = c;
  }

  private ouvrirPeur(): void {
    const b = this.boite("Peur", this.peur);
    const gp = document.createElement("div");
    gp.className = "gp";
    gp.innerHTML = this.svgPeur;
    const pb = document.createElement("div");
    pb.className = "pb";
    const f = document.createElement("div");
    f.style.width = `${Math.min(100, Math.max(0, this.peurVal))}%`;
    pb.append(f, ...seuilsTraits());
    gp.appendChild(pb);
    const p = document.createElement("p");
    p.textContent = tr("La peur monte avec les événements : lunes de sang, attaques, famines. Pleine, elle fait sombrer le royaume.");
    const pal = document.createElement("div");
    pal.className = "pal";
    for (const n of PALIERS_PEUR) {
      const d = document.createElement("div");
      d.className = (this.peurVal >= n.seuil ? "on" : "") + (n.seuil >= 90 ? " c" : "");
      const t = document.createElement("b");
      t.textContent = `${n.seuil} % · ${tr(n.nom)}`;
      const x = document.createElement("span");
      x.textContent = tr(n.texte);
      d.append(t, x);
      pal.appendChild(d);
    }
    // ce qui pèse sur la Peur (Thomas, 2026-12-17) : les menaces du moment, puis le détail des 12 derniers mois
    const c = this.causesPeur?.();
    const det = document.createElement("div");
    det.className = "pca";
    if (c) {
      const t1 = document.createElement("h4");
      t1.textContent = tr("En ce moment");
      det.appendChild(t1);
      const ul = document.createElement("ul");
      for (const m of c.menaces.length ? c.menaces : [tr("Rien ne menace pour l'instant.")]) {
        const li = document.createElement("li");
        li.textContent = m;
        if (!c.menaces.length) li.className = "ok";
        ul.appendChild(li);
      }
      det.appendChild(ul);
      const t2 = document.createElement("h4");
      t2.textContent = tr("Ce qui a fait monter la Peur (12 derniers mois)");
      det.appendChild(t2);
      const tab = document.createElement("div");
      tab.className = "pcl";
      const max = Math.max(1, ...c.causes.map((x) => Math.abs(x.v)));
      if (!c.causes.length) {
        const s = document.createElement("span");
        s.className = "ok";
        s.textContent = tr("Rien pour l'instant.");
        tab.appendChild(s);
      }
      for (const x of c.causes) {
        const l = document.createElement("div");
        const n = document.createElement("span");
        n.textContent = tr(x.cause);
        const barre = document.createElement("i");
        barre.style.width = `${Math.round((80 * Math.abs(x.v)) / max)}%`;
        if (x.v < 0) barre.className = l.className = "bas";
        const v = document.createElement("b");
        v.textContent = `${x.v > 0 ? "+" : "−"}${Math.round(Math.abs(x.v))}`;
        const bw = document.createElement("em");
        bw.appendChild(barre);
        l.append(n, bw, v);
        tab.appendChild(l);
      }
      det.appendChild(tab);
    }
    b.append(gp, det, pal, p);
  }

  /** Panneau de défense : les escouades (1 à l'âge I, 2 à l'âge II, 3 à l'âge III), rang donné par la recherche. */
  ouvrirDefense(age: number, rang: number, construites = 0): void {
    const b = this.boite("Défense", this.cote.querySelector<HTMLElement>(".bq") ?? undefined);
    const un = document.createElement("div");
    un.className = "un";
    const dispo = ESCOUADES_PAR_AGE[age] ?? 3;
    for (let i = 0; i < 3; i++) {
      const d = document.createElement("div");
      d.className = i < construites ? "" : "non";
      d.innerHTML = SVG.bouclier;
      const n = document.createElement("span");
      n.textContent = i < construites ? `${tr("Escouade")} ${i + 1} · ${tr(RANGS[Math.min(2, rang)])}` : i < dispo ? tr("À construire à la citadelle") : `${tr("Âge")} ${["I", "II", "III"][i]}`;
      d.appendChild(n);
      un.appendChild(d);
    }
    const p = document.createElement("p");
    p.textContent = tr("Une escouade de plus à chaque âge (jusqu'à trois), à construire à la citadelle. La recherche Militaire les améliore toutes. Touchez une escouade, puis une région : elle y marche.");
    b.append(un, p);
  }

  /** Nombre d'escouades disponibles (0 à 3), en points sous le bouclier. */
  majDefense(n: number): void {
    this.pips.forEach((p, i) => p.classList.toggle("on", i < n));
  }

  /** Change le picto de la Peur (essais de l'atelier). */
  choisirPeur(svg: string): void {
    this.svgPeur = svg;
    this.peur.querySelector("svg")?.remove();
    this.peur.insertAdjacentHTML("afterbegin", svg);
  }

  /** Jauge de Peur (0 à 100). */
  private peurBrut = -1;
  majPeur(v: number): void {
    const r = Math.round(v);
    // C495 (Thomas, 2026-12-21 19 h 13 : « la peur vibre non stop ») : une Peur qui glisse peu à peu (bandes sur vos
    // terres) franchissait sans cesse un entier et relançait la secousse ; seul un saut d'un coup (décision, perte,
    // victoire) l'anime désormais
    const saut = this.peurBrut >= 0 && Math.abs(v - this.peurBrut) >= 0.9;
    this.peurBrut = v;
    if (r === this.peurVal) return;
    // décision qui change la Peur (Thomas, 2026-12-16 soir) ; D376 (2026-12-31, « le 1 mais sans les chiffres ») : la part
    // gagnée s'allume puis la jauge la rejoint ; la part perdue pâlit et se retire
    if (this.peurVal >= 0 && saut) {
      const monte = r > this.peurVal, bas = Math.max(0, Math.min(r, this.peurVal)), haut = Math.min(100, Math.max(r, this.peurVal));
      this.peur.classList.remove("monte", "baisse");
      this.peurPart?.remove();
      void this.peur.offsetWidth;
      this.peur.classList.add(monte ? "monte" : "baisse");
      const d = (this.peurPart = document.createElement("div"));
      d.className = "part";
      d.style.left = `${bas}%`;
      d.style.width = `${Math.max(0.6, haut - bas)}%`;
      this.peurFill.after(d);
      clearTimeout(this.peurAnim);
      this.peurAnim = window.setTimeout(() => {
        this.peur.classList.remove("monte", "baisse");
        d.remove();
      }, 2900);
    }
    this.peurVal = r;
    // Peur pleine : la jauge finit de se remplir lentement sous les yeux du joueur, avant la défaite (Thomas, 2026-12-17)
    if (r >= 100 && !this.peur.classList.contains("fin")) {
      this.peurFill.style.transition = "width 2.6s cubic-bezier(.35,0,.2,1)";
      this.peurFill.style.animation = "finPeur .4s ease-in-out infinite alternate";
      this.peur.classList.add("fin");
    }
    this.peurFill.style.width = `${Math.min(100, Math.max(0, r))}%`;
    // le ruban s'anime selon le palier : 50 % lueur, 70 % pulsation, 90 % chaos
    const pa = palier(r);
    for (let i = 1; i <= 3; i++) this.root.classList.toggle(`p${i}`, pa === i);
    this.peur.title = pa ? `${tr("Peur")} · ${tr(PALIERS_PEUR[pa - 1].nom)}` : tr("Peur");
  }

  /** Centre et rayon de la grande lune à l'écran (D385). */
  centreLune(): [number, number, number] {
    const b = this.lune.getBoundingClientRect(), [x, y, r] = placeGrandeLune(0, 0, this.fs, this.kt);
    return [b.left + x, b.top + y, r];
  }

  /** Redessine la lune et la frise (à chaque image). */
  draw(jour: number, nuit: number, age = 0): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const [c, f] of [
      [this.lune, (g: CanvasRenderingContext2D) => drawGrandeLune(g, jour, nuit, 0, 0, this.fs, this.kt, age)],
      [this.frise, (g: CanvasRenderingContext2D) => drawFrise(g, jour, 300 * this.fs, 0, this.fs, this.kt)],
    ] as const) {
      const g = c.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      f(g);
    }
    if (this.grandFrise) {
      const c = this.grandFrise;
      const k = Number(c.dataset.k);
      const g = c.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      drawFrise(g, jour, 300 * k, 0, k);
    }
  }
}
