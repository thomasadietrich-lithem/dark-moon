/**
 * Le robot face au mal des ardents (campagne 2, D233) : Herboristeries, soins. Il n'use que des boutons de la
 * roue, comme un joueur : il soigne dès qu'il peut payer.
 */
import type { Prises } from "./prises";
import type { Domaine, Envie } from "./domaine";
import type { Choix } from "../../src/ui/radial";

type Mesure = { type?: string; id?: string; region?: number; regions?: number[]; but?: number };

export class Mal {
  /** `brule` : une partie sur trois brûle le village au lieu de le soigner, pour jouer aussi cette suite (D441). */
  constructor(private p: Prises, private d: Domaine, private brule: () => boolean) {}

  private bouton(id: number, nom: string): Choix | undefined {
    return this.p.choixPour(id).flatMap((c) => c.sous ?? [c]).find((c) => c.nom === nom && !c.bloque && !c.verrou);
  }
  private geste(c: Choix | undefined, nom: string): Envie | null {
    return c ? { nom, prix: c.prix, garder: true, faire: () => { c.valider(); return true; } } : null;
  }

  /** Recherche, puis Herboristeries ; `n` = combien il en veut. */
  cueillir(n: number): (Envie | null)[] {
    const m = this.p.jeu().maladie, map = this.p.map();
    if (!m) return [];
    if (!this.p.arbre()!.acquis.has("herboristerie1")) return [this.d.recherche("herboristerie1")];
    const landes = Object.keys(m.landes).map(Number);
    if (landes.filter((l) => m.cueillettes[l] || this.d.occupee(l)).length >= n) return [];
    const out: (Envie | null)[] = [];
    for (const l of landes.filter((x) => !m.cueillettes[x] && m.landes[x] > 0 && !this.d.occupee(x))) {
      const pose = this.geste(this.bouton(l, "Herboristerie"), "bâtir une Herboristerie");
      if (pose) return [pose];
      out.push(this.d.versCase(l, false, true));
      // la région voisine la plus proche à revendiquer
      const v = map.voisinsTerre(l).filter((x) => !map.fermees.has(x) && !map.caseDEau(x) && !m.infectees[x] && !(x in m.landes));
      out.push(...v.map((x) => this.d.versCase(x, true, true)).filter((e) => e !== null).slice(0, 1));
    }
    return out;
  }

  /** Soigner une région précise (village, rechute), en s'en approchant s'il le faut. */
  soigner(id: number): (Envie | null)[] {
    const m = this.p.jeu().maladie, map = this.p.map();
    if (!m || !m.infectees[id]) return [];
    const c = this.geste(this.bouton(id, "Soigner"), `soigner ${id}`);
    if (c) return [c];
    const pres = this.d.possede(id) || map.voisinsTerre(id).some((v) => this.d.possede(v));
    const v = pres ? null : map.voisinsTerre(id).filter((x) => !(x in m.landes) && !m.infectees[x]).map((x) => this.d.versCase(x, true, true)).find((e) => e !== null) ?? null;
    return [map.hidden.has(id) ? this.d.versCase(id, false, true) : null, v, ...this.cueillir(2)];
  }

  /** Bâtir la maison de soins (ou la réparer), en revendiquant d'abord sa région. */
  maison(): (Envie | null)[] {
    const r = this.p.map().fiches.findIndex((f) => this.p.choixPour(f.id).some((c) => c.nom === "Maison de soins" || c.nom === "Réparer la maison de soins"));
    return r < 0 ? [] : [this.geste(this.bouton(r, "Maison de soins") ?? this.bouton(r, "Réparer la maison de soins"), "bâtir la maison de soins")];
  }

  versObjectif(m: Mesure): (Envie | null)[] | null {
    const e = this.p.jeu().maladie;
    if (!e) return null;
    if (m.type === "cueillettes") return this.cueillir(m.but ?? 1);
    if (m.type === "remedes") return this.cueillir(2);
    if (m.type === "sains") return [this.d.maisons(true), this.d.annexerUne(true) ?? this.d.explorerUne(true), ...this.cueillir(2)];
    if (m.type === "soigner_villages") return (m.regions ?? []).flatMap((r) => this.soigner(r));
    if (m.type === "soigner_rechutes" || m.type === "nuit_morts") return e.rechutees.flatMap((r) => this.soigner(r));
    if (m.type === "maison_soins") return [this.d.possede(m.region!) ? this.maison()[0] ?? null : this.d.versCase(m.region!, true, true)];
    if (m.type === "sort_village") return this.aBruler(m.region!) ? [this.geste(this.bouton(m.region!, "Brûler"), `brûler ${m.region}`)] : this.soigner(m.region!);
    return null;
  }

  private aBruler = (id: number): boolean => this.brule() && (this.p.sc() as { fin_selon?: { region: number } }).fin_selon?.region === id;

  /** Les soins du jour, hors objectif : les plus anciennes infections d'abord. */
  soins(): (Envie | null)[] {
    const e = this.p.jeu().maladie;
    if (!e) return [];
    const l = Object.entries(e.infectees).map(([k, i]) => ({ id: Number(k), i })).filter((x) => this.d.possede(x.id) && !this.aBruler(x.id)).sort((a, b) => a.i.depuis - b.i.depuis);
    // un remède qui s'achève se renouvelle avant la rechute
    // la fin du chapitre demande des soins précis : les remèdes y passent d'abord
    const vise = l.filter(({ id }) => e.rechutees.includes(id));
    return (vise.length ? vise : l).map(({ id }) => this.geste(this.bouton(id, "Soigner"), `soigner ${id}`));
  }
}
