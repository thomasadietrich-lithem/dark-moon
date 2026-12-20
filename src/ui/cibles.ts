/**
 * Widgets animés par l'objectif (Thomas, 2026-12-17 : « si on me demande d'augmenter le niveau de la citadelle, il faut
 * que le widget arbre technologique gigote un peu » ; validé « OK » le 2026-12-17). Note : claude/BRIEF_EVENEMENTS.md.
 * Les cibles de l'objectif en cours gigotent (±6°, liseré doré, toutes les 2,4 s), s'arrêtent dès que le joueur les
 * touche, reprennent après 30 s sans progrès ; jamais pendant une fenêtre d'événement ; rien si l'appareil demande moins
 * de mouvement. Les cases de la carte ont un halo pulsé ; « direction » est une flèche au bord de l'écran.
 */
export const PERIODE = 2.4;
// C261 (Thomas, 2026-12-19 15 h 15) : une cible touchée se calme 10 s seulement (30 s avant), puis regigote tant que l objectif n avance pas
const REPRISE = 10;

/** Éléments de l'interface par nom de cible. */
const SELECTEURS: Record<string, string> = {
  lune: ".wid.lune",
  temps: ".tps.wid",
  arbre: "button.ar",
  peur: ".wid.peur",
  jauge_peur: ".wid.peur",
  factions: ".fac",
  res_or: '.res button[data-k="or"]',
  res_pop: '.res button[data-k="population"]',
  res_nou: '.res button[data-k="nourriture"]',
  res_bois: '.res button[data-k="bois"]',
  res_bri: '.res button[data-k="argile"]',
  res_pie: '.res button[data-k="pierre"]',
  res_fer: '.res button[data-k="fer"]',
};
/**
 * Dans un panneau ouvert, ce qui gigote encore (Thomas, 2026-12-17 : passage à l'âge II, l'onglet Société puis
 * le bouton Âge II). Animés même quand le panneau bloque les autres cibles ; l'onglet s'arrête une fois choisi.
 */
const SOUS_CIBLES: Record<string, string[]> = {
  arbre: ['.arb button[data-ong="societe"]:not(.on)', '.arb button.nd[data-id^="age"]:not(.acq)'],
  // former une escouade : le bouton Escouade brille dans la roue de la citadelle (Thomas, 2026-12-17)
  defense: ['.rad .it[data-picto="epees"]'],
  // s02 rév. 21 (Thomas, 2026-12-19 10 h 47) : bâtir une réserve, la citadelle puis Stockage puis la Réserve de nourriture
  // C407 (Thomas, 2026-12-20 19 h 54) : la réserve et la ressource de l'éclaireur suivent l'objectif ({res})
  stockage: ['.rad .it[data-picto="caisse"]', '.rad .it[data-picto="{res}"]'],
  // s02 rév. 47 (Thomas, 2026-12-19 16 h 17) : trouver l'argile, la citadelle puis Éclaireur puis Argile
  eclaireur: ['.rad .it[data-picto="longuevue"]', '.rad .it[data-picto="{res}"]'],
  // s03 rév. 19 (Thomas, 2026-12-19 17 h 50) : braseros, l'arbre puis l'onglet Militaire puis le nœud Défenses
  // s04 rév. 12 (Thomas, 2026-12-19 19 h 34) : l'impôt, la citadelle puis la loupe Prospection puis la ligne de l'impôt
  roue_prospection: ['.rad .it[data-picto="loupe"]'],
  roue_impot: ['.rad .it.sous[data-picto="or"]'],
  arbre_militaire: ['.arb button[data-ong="militaire"]:not(.on)', '.arb button.nd[data-id="lumiere"]'],
};
/** Cibles dessinées sur la carte (cases, citadelle, flèche). */
export const CIBLES_CARTE = ["c_inc", "c_vois", "c_bat", "c_argile", "defense", "stockage", "citadelle", "eclaireur", "direction"];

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

const RES_CIBLE: Record<string, string> = { res_nou: "nourriture", res_bois: "bois", res_bri: "argile", c_argile: "argile", res_pie: "pierre", c_pierre: "pierre", res_fer: "fer", c_fer: "fer" };

export class Cibles {
  private ressource(objectif: string): string | undefined {
    return (this.widgets[objectif] ?? []).map((n) => RES_CIBLE[n]).find(Boolean);
  }
  /** Objectif où l'éclaireur sert à explorer en général (Peur), pas à trouver une ressource. */
  private sansRessource(objectif: string): boolean {
    return (this.widgets[objectif] ?? []).some((n) => n === "jauge_peur" || n === "peur");
  }

  private objectif = "";
  private touchees = new Set<string>();
  private dernierProgres = 0;
  private dernierEtat = "";
  private animees = new Set<HTMLElement>();
  private ecoutes = new WeakSet<HTMLElement>();
  readonly calme = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Cibles poussées par une notion qui s'allume ou une astuce touchée : elles gigotent jusqu'à l'heure dite. */
  private poussees = new Map<string, number>();

  constructor(public widgets: Record<string, string[]>) {
    style();
  }

  /** Fait gigoter ces cibles pendant s secondes (dévoilement : la notion qui s'allume). */
  pousser(noms: string[], s = 8): void {
    const fin = performance.now() / 1000 + s;
    for (const n of noms) {
      this.poussees.set(n, fin);
      this.touchees.delete(n);
    }
  }

  /** Le joueur a touché une cible : elle se calme jusqu'à 30 s sans progrès. */
  touche(nom: string): void {
    this.touchees.add(nom);
    this.dernierProgres = performance.now() / 1000;
  }

  /**
   * À chaque image : objectif en cours, état mesuré (pour voir s'il progresse), et si une fenêtre bloque.
   * Rend les cibles de carte à dessiner.
   */
  maj(objectif: string, etat: string, bloque: boolean): string[] {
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
    const noms = this.calme || bloque ? [] : [...new Set([...(this.widgets[objectif] ?? []), ...this.poussees.keys()])].filter((n) => !this.touchees.has(n));
    const voulues = new Set<HTMLElement>();
    for (const n of noms) {
      const q = SELECTEURS[n];
      const el = q ? document.querySelector<HTMLElement>(q) : null;
      if (!el) continue;
      voulues.add(el);
      if (!this.ecoutes.has(el)) {
        this.ecoutes.add(el);
        el.addEventListener("pointerdown", () => this.touche(n));
      }
    }
    if (!this.calme)
      for (const n of this.widgets[objectif] ?? [])
        // l'arbre militaire remplace le chemin par défaut de l'arbre (onglet Société, Âge II)
        for (const q0 of n === "arbre" && (this.widgets[objectif] ?? []).includes("arbre_militaire") ? [] : SOUS_CIBLES[n] ?? []) {
          // ressource de l'objectif (res_pie, c_fer…) ; sans elle, réserve de nourriture et argile (missions 2)
          const res = this.ressource(objectif) ?? (n === "stockage" ? "nourriture" : n === "eclaireur" && !this.sansRessource(objectif) ? "argile" : "");
          if (q0.includes("{res}") && !res) continue;
          const q = q0.replace("{res}", res);
          const el = document.querySelector<HTMLElement>(q);
          if (el) voulues.add(el);
        }
    for (const el of this.animees) if (!voulues.has(el)) el.classList.remove("gigote");
    for (const el of voulues) el.classList.add("gigote");
    this.animees = voulues;
    return noms.filter((n) => CIBLES_CARTE.includes(n));
  }
}
