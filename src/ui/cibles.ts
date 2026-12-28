/**
 * Widgets animés par l'objectif (Thomas, 2026-12-17 : « si on me demande d'augmenter le niveau de la citadelle, il faut
 * que le widget arbre technologique gigote un peu » ; validé « OK » le 2026-12-17). Quoi animer : src/core/guide.ts, déduit
 * de l'objectif et de la partie (2026-12-23).
 * Les cibles de l'objectif en cours gigotent (±6°, liseré doré, toutes les 2,4 s), s'arrêtent dès que le joueur les
 * touche, reprennent après 30 s sans progrès ; jamais pendant une fenêtre d'événement ; rien si l'appareil demande moins
 * de mouvement. Les cases de la carte ont un halo pulsé ; « direction » est une flèche au bord de l'écran.
 */
import type { Guide } from "../core/guide";

export const PERIODE = 2.4;
// C261 (Thomas, 2026-12-19 15 h 15) : une cible touchée se calme 10 s seulement (30 s avant), puis regigote tant que l objectif n avance pas
const REPRISE = 10;

/** Éléments de l'interface par nom de cible (guide de l'objectif, et notions qui s'allument). */
export const SELECTEURS: Record<string, string> = {
  lune: ".wid.lune",
  frise: ".wid.frise",
  temps: ".tps.wid",
  arbre: "button.ar",
  arbre_militaire: "button.ar",
  peur: ".wid.peur",
  jauge_peur: ".wid.peur",
  factions: ".fac",
  influence: ".fac",
  res_or: '.res button[data-k="or"]',
  res_population: '.res button[data-k="population"]',
  res_pop: '.res button[data-k="population"]',
  res_nourriture: '.res button[data-k="nourriture"]',
  res_nou: '.res button[data-k="nourriture"]',
  res_bois: '.res button[data-k="bois"]',
  res_argile: '.res button[data-k="argile"]',
  res_bri: '.res button[data-k="argile"]',
  res_pierre: '.res button[data-k="pierre"]',
  res_pie: '.res button[data-k="pierre"]',
  res_remede: '.res button[data-k="remede"]',
  res_fer: '.res button[data-k="fer"]',
};

let css = false;
function style(): void {
  if (css) return;
  css = true;
  const s = document.createElement("style");
  s.textContent = `
    .rad .it.gigote{animation:gigoteRond ${PERIODE}s ease-in-out infinite}
    .rad .it.gigote canvas{border-color:#ffd678;box-shadow:0 0 0 2px rgba(255,214,120,.9),0 0 18px 6px rgba(255,200,90,.75)}
    @keyframes gigoteRond{0%,72%,100%{rotate:0deg}76%{rotate:6deg}82%{rotate:-6deg}88%{rotate:4deg}94%{rotate:-2deg}}
    .gigote{animation:gigote ${PERIODE}s ease-in-out infinite}
    @keyframes gigote{
      0%,72%,100%{rotate:0deg;box-shadow:none}
      76%{rotate:6deg;box-shadow:0 0 0 2px rgba(255,214,120,.9),0 0 14px rgba(255,214,120,.5)}
      82%{rotate:-6deg;box-shadow:0 0 0 2px rgba(255,214,120,.9),0 0 14px rgba(255,214,120,.5)}
      88%{rotate:4deg;box-shadow:0 0 0 2px rgba(255,214,120,.7)}
      94%{rotate:-2deg;box-shadow:0 0 0 1px rgba(255,214,120,.4)}
    }
    /* C231 (Thomas, 2026-12-19) : le bloc des factions ne tourne plus avec un grand cadre ; ses trois fioles
       prennent un liseré or fin et sautillent l'une après l'autre */
    .fac.gigote{animation:none;box-shadow:none}
    /* bloc grisé (mission 2) : le gris reste, un halo or posé APRÈS le gris (drop-shadow) dessine les fioles */
    .fac.dv-grise.gigote{filter:grayscale(1) brightness(.8) drop-shadow(0 0 2px rgba(255,214,120,.95)) drop-shadow(0 0 5px rgba(255,214,120,.5))!important;opacity:.95!important}
    .fac.gigote .col,.fac.gigote .col.gele{animation:sautFiole ${PERIODE}s ease-in-out infinite!important;opacity:1!important;filter:none!important}
    .fac.gigote .col:nth-child(2){animation-delay:.12s}
    .fac.gigote .col:nth-child(3){animation-delay:.24s}
    .fac.gigote .col .bar{border-color:rgba(255,214,120,.95)!important;box-shadow:0 0 6px 1px rgba(255,214,120,.55),0 1px 4px rgba(0,0,0,.6)}
    @keyframes sautFiole{0%,72%,100%{translate:0 0}77%{translate:0 -5px}82%{translate:0 0}86%{translate:0 -2px}90%{translate:0 0}}
    /* C300 (Thomas, 2026-12-19 18 h 16) : la Peur et la lune ne se secouent pas, elles pulsent */
    .wid.peur.gigote,.wid.lune.gigote{animation:pulseWid ${PERIODE}s ease-in-out infinite}
    @keyframes pulseWid{
      0%,60%,100%{scale:1;box-shadow:none}
      75%{scale:1.06;box-shadow:0 0 0 2px rgba(255,214,120,.9),0 0 16px rgba(255,214,120,.55)}
      90%{scale:1;box-shadow:0 0 0 1px rgba(255,214,120,.4)}
    }
    @media (prefers-reduced-motion: reduce){.gigote,.fac.gigote .col{animation:none}}`;
  document.head.appendChild(s);
}

export class Cibles {
  private objectif = "";
  private touchees = new Set<string>();
  private dernierProgres = 0;
  private dernierEtat = "";
  private animees = new Set<HTMLElement>();
  private ecoutes = new WeakSet<HTMLElement>();
  private cases = new Set<number>();
  readonly calme = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Éléments poussés par une notion qui s'allume ou une astuce touchée : ils gigotent jusqu'à l'heure dite. */
  private poussees = new Map<string, number>();

  constructor() {
    style();
  }

  /** Fait gigoter ces éléments de l'écran pendant s secondes ; jamais une case de la carte, réservée à l'objectif. */
  pousser(noms: string[], s = 8): void {
    const fin = performance.now() / 1000 + s;
    for (const n of noms) {
      if (!SELECTEURS[n]) continue;
      this.poussees.set(n, fin);
      this.touchees.delete(n);
    }
  }
  /** Éléments poussés en ce moment (contrôle du robot). */
  pousseesEnCours(): string[] {
    return [...this.poussees.keys()];
  }

  /** Le joueur a touché une cible : elle se calme jusqu'à quelques secondes sans progrès. */
  private touche(nom: string): void {
    this.touchees.add(nom);
    this.dernierProgres = performance.now() / 1000;
  }
  /** Une case de la carte touchée calme les cases, si elle en faisait partie. */
  toucheCase(id: number): void {
    if (this.cases.has(id)) this.touche("cases");
  }

  /**
   * À chaque image : objectif en cours, état mesuré (pour voir s'il progresse), si une fenêtre bloque, et le guide.
   * Rend les cases de la carte à éclairer.
   */
  maj(objectif: string, etat: string, bloque: boolean, guide: Guide): number[] {
    const now = performance.now() / 1000;
    if (objectif !== this.objectif) {
      this.objectif = objectif;
      this.touchees.clear();
      this.dernierProgres = now;
    }
    if (etat !== this.dernierEtat) {
      this.dernierEtat = etat;
      this.dernierProgres = now;
    }
    if (this.touchees.size && now - this.dernierProgres > REPRISE) this.touchees.clear();
    for (const [n, fin] of this.poussees) if (fin < now) this.poussees.delete(n);
    const voulues = new Set<HTMLElement>();
    if (!this.calme && !bloque)
      for (const n of new Set([...guide.ui, ...this.poussees.keys()])) {
        if (this.touchees.has(n)) continue;
        const el = document.querySelector<HTMLElement>(SELECTEURS[n]);
        if (!el) continue;
        voulues.add(el);
        if (!this.ecoutes.has(el)) {
          this.ecoutes.add(el);
          el.addEventListener("pointerdown", () => { for (const [k, q] of Object.entries(SELECTEURS)) if (el.matches(q)) this.touche(k); });
        }
      }
    // dans un panneau ouvert, le chemin gigote même quand le reste se tait (Thomas, 2026-12-17)
    if (!this.calme)
      for (const q of guide.chemin) {
        const el = document.querySelector<HTMLElement>(q);
        if (el) voulues.add(el);
      }
    for (const el of this.animees) if (!voulues.has(el)) el.classList.remove("gigote");
    for (const el of voulues) el.classList.add("gigote");
    this.animees = voulues;
    // nouvelles cases = nouveau geste : elles s'allument même si les précédentes venaient d'être touchées
    if (guide.cases.length !== this.cases.size || guide.cases.some((id) => !this.cases.has(id))) this.touchees.delete("cases");
    this.cases = new Set(guide.cases);
    return this.calme || bloque || this.touchees.has("cases") ? [] : guide.cases;
  }
}
