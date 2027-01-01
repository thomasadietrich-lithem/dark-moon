/**
 * Dévoilement de la prise en main (claude/PRISE_EN_MAIN.md, validée par Thomas le 2026-12-18) : chaque élément de
 * l'écran est caché (absent), grisé (visible, éteint, cadenas, « Bientôt » au toucher) ou allumé. Une notion s'allume
 * au début ou à la fin d'un objectif, quand un événement est réglé, ou à une saison ; elle gigote alors et son astuce
 * « Nouveau : … » arrive. La partie libre allume tout, sans astuce de notion.
 */
import { COMPTEUR_DEVOILE } from "../core/compteurs";
import type { EtatDevoilement, RegleDevoilement } from "../data/scenarios/s01";

/** Éléments de l'interface par élément de dévoilement. */
const DOM: Record<string, string[]> = {
  calendrier: [".wid.lune", ".wid.frise"],
  influence: [".fac"],
  peur: [".wid.peur"],
  arbre: ["button.ar"],
  briques: ['.res button[data-k="argile"]'],
  pierre: ['.res button[data-k="pierre"]'],
  fer: ['.res button[data-k="fer"]'],
};

export interface ContexteDevoilement {
  /** D463 : ressources dont le compteur est dû (l'âge les ouvre et la carte en porte). */
  compteurs?: ReadonlySet<string>;
  objDebut: Record<string, number>;
  objFin: Record<string, number>;
  evenementsFaits: string[];
  saison: string;
  /** Jours avant la prochaine lune de sang (null s'il n'y en a plus). */
  joursAvantLuneSang?: number | null;
  /** Attaques écrites déjà sorties (s03 rév. 17 : allume.attaque). */
  attaquesApparues?: string[];
}

let css = false;
function style(): void {
  if (css) return;
  css = true;
  const s = document.createElement("style");
  s.textContent = `
    .dv-cache{display:none!important}
    .dv-grise{filter:grayscale(1) brightness(.62);opacity:.6;position:relative;cursor:default!important}
    .dv-grise>.dv-cad{position:absolute;right:-4px;top:-6px;font-size:12px;line-height:1;filter:none;pointer-events:none;z-index:3}`;
  document.head.appendChild(s);
}

export class Devoilement {
  private regles: RegleDevoilement[] = [];
  private libre = true;
  private allumes: string[] = [];
  private tempsDom = 0;

  constructor(private bientot: () => void) {
    style();
    // un élément grisé ne s'ouvre pas : « Bientôt » au toucher
    const garde = (ev: Event) => {
      const t = ev.target as HTMLElement | null;
      if (!t?.closest?.(".dv-grise")) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      if (ev.type === "click") this.bientot();
    };
    for (const type of ["pointerdown", "pointerup", "click"]) document.addEventListener(type, garde, true);
  }

  /** Nouvelle mission ou reprise : règles de la mission, partie libre ou non, éléments déjà allumés (sauvegardés). */
  charger(regles: RegleDevoilement[] | undefined, libre: boolean, allumes: string[]): void {
    this.regles = regles ?? [];
    this.libre = libre;
    this.allumes = allumes;
    this.tempsDom = 0;
  }

  etat(el: string): EtatDevoilement {
    if (this.libre) return "allume";
    const r = this.regles.find((x) => x.el === el);
    if (!r || this.allumes.includes(el)) return "allume";
    return r.depart;
  }

  actif(el: string): boolean {
    return this.etat(el) === "allume";
  }

  /** Règles dont la condition vient d'être remplie : elles s'allument (à faire gigoter et à annoncer). */
  verifier(c: ContexteDevoilement): RegleDevoilement[] {
    if (this.libre) return [];
    const out: RegleDevoilement[] = [];
    for (const r of this.regles) {
      const a = r.allume;
      // D463 : un compteur n'attend jamais un objectif quand l'âge ouvre déjà sa ressource
      const du = COMPTEUR_DEVOILE[r.el];
      if (du && r.depart !== "allume" && !this.allumes.includes(r.el) && c.compteurs?.has(du)) {
        this.allumes.push(r.el);
        out.push(r);
        continue;
      }
      if (!a || this.allumes.includes(r.el)) continue;
      const cle = a.objectif === "_fin" ? "final" : a.objectif;
      const parObjectif = cle !== undefined && (a.moment === "fin" ? c.objFin : c.objDebut)[cle] !== undefined;
      const parEvenement = a.evenement !== undefined && c.evenementsFaits.includes(a.evenement);
      const parSaison = a.ou_saison !== undefined && c.saison === a.ou_saison;
      // s03 rév. 4 : la fiche de la lune de sang arrive au plus tard N jours avant la première lune de sang
      const parLune = a.ou_avant_lune_de_sang_jours !== undefined && c.joursAvantLuneSang != null && c.joursAvantLuneSang <= a.ou_avant_lune_de_sang_jours;
      const parAttaque = a.attaque !== undefined && (c.attaquesApparues ?? []).includes(a.attaque);
      if (!parObjectif && !parEvenement && !parSaison && !parLune && !parAttaque) continue;
      this.allumes.push(r.el);
      out.push(r);
    }
    // { avec: el } : s'allume en même temps qu'une autre notion (la Peur avec la lune de sang), sans astuce de plus
    for (const r of this.regles) {
      const a = r.allume;
      if (!a?.avec || this.allumes.includes(r.el) || !this.allumes.includes(a.avec)) continue;
      this.allumes.push(r.el);
      out.push(r);
    }
    return out;
  }

  /** Pose les états sur l'interface (4 fois par seconde : les écrans peuvent être recréés). */
  appliquer(dt: number): void {
    this.tempsDom -= dt;
    if (this.tempsDom > 0) return;
    this.tempsDom = 0.25;
    for (const [el, qs] of Object.entries(DOM)) {
      const e = this.etat(el);
      for (const q of qs)
        document.querySelectorAll<HTMLElement>(q).forEach((n) => {
          n.classList.toggle("dv-cache", e === "cache");
          n.classList.toggle("dv-grise", e === "grise");
          let cad = n.querySelector<HTMLElement>(":scope>.dv-cad");
          if (e === "grise" && !cad) {
            cad = document.createElement("span");
            cad.className = "dv-cad";
            cad.textContent = "🔒";
            n.appendChild(cad);
          } else if (e !== "grise" && cad) cad.remove();
        });
    }
  }
}
