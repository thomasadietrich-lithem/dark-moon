/**
 * Ce qu'un joueur rencontre pour la première fois (D444, règle 5 : trois nouveautés au plus dans les dix premiers jours d'un
 * chapitre). Ici on note seulement tout ce que la partie montre, avec son jour ; durees.mjs compare les chapitres dans
 * l'ordre et garde ce qu'aucun chapitre plus tôt n'avait montré. Rien ne change la partie.
 */
import type { Prises } from "./prises";

/** Un bâtiment et la ressource ou le système qu'il apporte ne comptent qu'une fois. */
const AVEC: Record<string, string> = { briqueterie: "système briques", carriere: "système pierre", mine: "système fer", herboristerie: "Herboristerie" };
/** Même chose sous deux noms : le jeu l'allume, et le robot la voit sur la carte. */
const PAREIL: Record<string, string> = {
  "ennemi morts": "système attaques", "ennemi foyer": "système purifier", "bâtiment maison_soins": "système maison_soins", "lande à mandragore": "système mandragore",
  "région infectée": "système malades", "remède qui ne dure pas": "système remede_court", "malades cachés": "système malades_caches",
};
/** Regroupements que la campagne 1 a déjà appris un par un : pas des nouveautés ; bâtiment sans nom = chantier ou ruine. */
const IGNORE = new Set(["système carte", "système economie", "bâtiment ", "bâtiment citadelle"]);
type Regle = { el: string; depart?: string; allume?: unknown };

export class Nouveautes {
  readonly vus: Record<string, number> = {};
  constructor(private p: Prises) {}
  note(nom: string, jour: number): void { if (!IGNORE.has(nom)) this.vus[PAREIL[nom] ?? nom] ??= jour; }

  relever(jour: number): void {
    const jeu = this.p.jeu(), map = this.p.map(), visible = (r: number): boolean => !map.hidden.has(r);
    // ce que le jeu dévoile lui-même : allumé dès le départ, ou au moment où sa condition est remplie
    for (const r of ((this.p.sc() as { devoilement?: Regle[] }).devoilement ?? [])) if (jeu.allumes.includes(r.el) || (r.depart === "allume" && !r.allume)) this.note(`système ${r.el}`, jour);
    for (const b of jeu.batiments.values()) this.note(AVEC[b.id] ?? `bâtiment ${b.id}`, jour);
    for (const [k, n] of Object.entries(jeu.base)) if (n > 0 && k !== "citadelle" && k !== "maisons") this.note(AVEC[k] ?? (k.startsWith("depot_") ? "bâtiment réserve" : `bâtiment ${k}`), jour);
    if (jeu.braseros.length) this.note("bâtiment brasero", jour);
    for (const b of jeu.bataille.bandes) if (visible(b.tuile)) this.note(`ennemi ${b.famille}`, jour);
    for (const f of jeu.foyers ?? []) if (!f.eteint && visible(f.tuile)) this.note("ennemi foyer", jour);
    for (const c of jeu.brigands?.camps ?? []) if (c.etat === "debout" && visible(c.region)) this.note("ennemi camp de brigands", jour);
  }

  /** Genre de fenêtre : ce n'est pas l'histoire qui est nouvelle, c'est ce qu'on y fait. */
  fenetre(e: { o?: unknown[][] }, jour: number): void {
    const o = (e.o ?? []).map((x) => x[3] as Record<string, unknown> | undefined);
    if (o.length > 1) this.note("événement à choix", jour);
    if (o.some((x) => x?.mystere)) this.note("événement à issue incertaine", jour);
    if (o.some((x) => x?.envoi)) this.note("événement qui envoie l'escouade", jour);
  }
}
