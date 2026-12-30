/** Le domaine : prévoir les réserves, trouver le prochain geste vers une ressource, une case, une recherche. */
import type { Prises, Profil } from "./prises";
import type { Choix } from "../../src/ui/radial";
import { AGE_STOCK, BATIMENT_RESSOURCE, CASES_DE, DEPOTS, EXPEDITION, MAISONS, gainExpedition, prixBatiment, productionNiveau, type Prix, type Stock } from "../../src/data/batiments";
import { LIGNE_BATIMENT, TECHNOS, type Techno } from "../../src/data/technologies";

/** Un geste que le robot voudrait faire. `garder` : s'il manque de quoi payer, on met de côté au lieu de dépenser ailleurs. */
export interface Envie {
  nom: string;
  prix: Prix;
  faire: () => boolean;
  garder?: boolean;
}

export const BATIMENT_DE: Record<string, Stock> = { champs: "nourriture", scierie: "bois", briqueterie: "argile", carriere: "pierre", mine: "fer" };
const HIVER = [11, 0, 1];
/** Ce qu'une case encore inconnue rapporterait par mois. */
const PROD_ESTIMEE: Partial<Record<Stock, number>> = { nourriture: 5, bois: 4, argile: 3, pierre: 2, fer: 1 };

export class Domaine {
  constructor(private p: Prises, private profil: Profil) {}

  possede(id: number): boolean {
    return this.p.map().statuts.get(id) === "possede";
  }

  occupee(id: number): boolean {
    return this.p.jeu().chantiers.some((c) => c.tuile === id);
  }

  /** La mission refuse d'explorer ces cases à la main : il faut l'éclaireur. */
  private refusee(id: number): boolean {
    const es = (this.p.sc() as { eclaireur_seul?: { regions?: number[] } }).eclaireur_seul;
    return this.p.jeu().mode === "campagne" && !!es?.regions?.includes(id);
  }

  /** Les choix de la roue d'une case, quand le jeu laisse l'ouvrir. */
  roue(id: number): Choix[] {
    const jeu = this.p.jeu();
    if (jeu.cendres?.[id] !== undefined || (jeu.isolees ?? []).includes(id)) return [];
    return this.p.choixPour(id).flatMap((c) => (c.sous ? c.sous : [c]));
  }

  private geste(c: Choix | undefined, nom: string, garder = false): Envie | null {
    if (!c || c.bloque || c.verrou || c.age) return null;
    return { nom, prix: c.prix, garder, faire: () => { c.valider(); return true; } };
  }

  /* ---------- prévisions ---------- */

  /** Réserve la plus basse des prochains mois, avec et sans la limite de stockage (chantiers en cours compris). */
  prevoir(k: "nourriture" | "bois", mois = this.profil.prevoyance): { bas: number; sansLimite: number; solde: number } {
    const jeu = this.p.jeu(), m0 = Math.floor(this.p.horloge().jour / 30);
    const ete = jeu.production(false)[k], hiver = jeu.production(!jeu.sansHiver)[k];
    const conso = jeu.consommation()[k];
    let chantier = 0, chantierHiver = 0;
    for (const c of jeu.chantiers) {
      const b = Object.values(BATIMENT_RESSOURCE).find((x) => x.id === c.batiment);
      if (c.type !== "construction" || b?.produit !== k) continue;
      const v = k === "nourriture" ? 6 : 4;
      chantier += v;
      if (jeu.sansHiver || k === "bois" || c.batiment === "elevage") chantierHiver += v;
    }
    const cap = jeu.capacite(k);
    let stock = jeu.stocks[k], libre = stock, bas = stock, basLibre = stock;
    let bouches = 0;
    for (let i = 0; i < mois; i++) {
      const froid = !jeu.sansHiver && HIVER.includes((((m0 + i) % 12) + 12) % 12);
      if (jeu.stocks.population + bouches < jeu.logement()) bouches += froid ? 1 : 2;
      const solde = (froid ? hiver + chantierHiver : ete + (i > 0 ? chantier : 0)) - conso - (k === "nourriture" ? bouches * 0.25 : 0);
      stock = Math.min(cap, stock + solde);
      libre += solde;
      bas = Math.min(bas, stock);
      basLibre = Math.min(basLibre, libre);
    }
    return { bas, sansLimite: basLibre, solde: ete + chantier - conso };
  }

  /* ---------- chemins sur la carte ---------- */

  private anneau(id: number): number {
    const a = this.p.map().anneau(id);
    return Number.isFinite(a) ? a : 9;
  }

  /** D315 : une région découverte dont la ressource ne s'exploite pas encore à cet âge ne se revendique pas : la route passe ailleurs. */
  private tropTot(id: number): boolean {
    const r = this.p.map().fiches[id]?.ressource as string | undefined, k = r ? BATIMENT_RESSOURCE[r]?.produit : undefined;
    return !!k && ((AGE_STOCK as Record<string, number>)[k] ?? 1) > this.p.jeu().age;
  }

  /** Prochain geste pour voir une case (`prendre` faux) ou pour l'annexer (`prendre` vrai), par le chemin le moins cher. */
  versCase(but: number, prendre: boolean, garder = false): Envie | null {
    const map = this.p.map();
    if (prendre ? this.possede(but) : !map.hidden.has(but)) return null;
    const cout = new Map<number, number>(), avant = new Map<number, number>();
    const file: number[] = [];
    for (const f of map.fiches) if (prendre ? this.possede(f.id) : !map.hidden.has(f.id)) { cout.set(f.id, 0); file.push(f.id); }
    while (file.length) {
      file.sort((a, b) => cout.get(a)! - cout.get(b)!);
      const a = file.shift()!;
      if (a === but) break;
      if (map.caseDEau(a) && !map.barques) continue;
      for (const f of map.fiches) {
        const b = f.id;
        if (map.fermees.has(b) || !map.accesVers(b).includes(a)) continue;
        const cachee = map.hidden.has(b);
        if (cachee && this.refusee(b) && b !== but) continue;
        if (prendre && !cachee && (f.biome === "landes" || this.tropTot(b))) continue;
        const pas = (cachee ? 5 * (1 + 0.3 * this.anneau(b)) : 0) + (prendre ? 10 * (1 + 0.3 * this.anneau(b)) : 0) + (this.p.ennemiSur(b) ? 25 : 0);
        const c = cout.get(a)! + pas;
        if (c < (cout.get(b) ?? Infinity)) {
          cout.set(b, c);
          avant.set(b, a);
          if (!file.includes(b)) file.push(b);
        }
      }
    }
    if (!cout.has(but)) return null;
    const chemin = [but];
    while (avant.has(chemin[0])) chemin.unshift(avant.get(chemin[0])!);
    for (const id of chemin) {
      if (this.possede(id) || this.occupee(id)) continue;
      if (map.hidden.has(id)) { const e = this.explorer(id, garder); if (e) return e; continue; }
      if (prendre && this.p.jeu().terresPleines()) return garder ? this.abandonnerUne(chemin) : null;
      if (prendre) { const e = this.revendiquer(id, garder); if (e) return e; }
    }
    return null;
  }

  /** Ce que coûtera un objectif (construction, âge, recherche), recherches et case comprises ; vide si on ne sait pas. */
  prixDe(m: { type?: string; id?: string; but?: number; ressources?: Record<string, number>; prix?: Prix }): Prix {
    const jeu = this.p.jeu(), a = this.p.arbre();
    const total: Prix = {};
    const plus = (x: Prix): void => { for (const [k, v] of Object.entries(x)) total[k as Stock] = (total[k as Stock] ?? 0) + (v ?? 0); };
    const chercher = (id: string | undefined): void => {
      const t = TECHNOS.find((x) => x.id === id);
      if (!t || a?.acquis.has(t.id)) return;
      plus(t.prix);
      for (const r of t.requis) chercher(r);
    };
    if (m.type === "age") for (let n = jeu.age + 1; n <= (m.but ?? jeu.age + 1); n++) plus(TECHNOS.find((x) => x.id === `age${n}`)?.prix ?? {});
    else if (m.type === "recherche") chercher(m.id);
    else if (m.type === "renover_lieu") plus(m.prix ?? {});
    else if (m.type === "stock") plus((m.ressources ?? {}) as Prix);
    else if (m.type === "construit" && m.id && m.id in BATIMENT_DE) {
      const k = BATIMENT_DE[m.id], bat = Object.values(BATIMENT_RESSOURCE).find((b) => b.id === m.id)!;
      if (this.produit(k)) return {};
      plus(prixBatiment(bat, 1));
      chercher(TECHNOS.find((x) => x.ligne === LIGNE_BATIMENT[bat.id] && x.niveau === 1)?.id);
      if (!this.p.map().fiches.some((f) => f.ressource === k && this.possede(f.id))) plus({ or: 16 });
    }
    return total;
  }

  /** Or qu'une case de plus rapporte par mois : le tribut, et un peu plus si on peut y bâtir. */
  gainCase(id: number): number {
    const r = this.p.map().fiches[id]?.ressource as string | null;
    const k = Object.keys(CASES_DE).find((x) => CASES_DE[x].cases.includes(r ?? ""));
    return 1 + (k && CASES_DE[k].age <= this.p.jeu().age ? 0.5 : 0);
  }

  /**
   * Variateur « Dix terres » : l'objectif demande une terre de plus. On lâche la moins utile : sans bâtiment d'abord,
   * jamais une terre visée par un objectif, ni celle dont le départ en isolerait une autre.
   */
  private abandonnerUne(chemin: number[]): Envie | null {
    const map = this.p.map(), jeu = this.p.jeu(), sc = this.p.sc();
    const visees = [...sc.objectifs.map((o) => o.mesure), sc.objectif_final_mesure].map((m) => (m as { region?: number } | undefined)?.region);
    const nous = map.fiches.map((f) => f.id).filter((id) => this.possede(id));
    const reliees = (sans: number): number => {
      const vu = new Set([map.citadelle]), file = [map.citadelle];
      while (file.length) for (const b of map.voisinsTerre(file.shift()!)) if (b !== sans && !vu.has(b) && this.possede(b)) { vu.add(b); file.push(b); }
      return vu.size;
    };
    const tout = reliees(-1);
    const l = nous.filter((id) => id !== map.citadelle && !chemin.includes(id) && !visees.includes(id) && !this.occupee(id) && tout - reliees(id) <= 1)
      .sort((a, b) => (jeu.batiments.get(a)?.niveau ?? 0) - (jeu.batiments.get(b)?.niveau ?? 0) || a - b);
    for (const id of l) { const e = this.geste(this.roue(id).find((c) => c.nom === "Abandonner"), `abandonner ${id}`, true); if (e) return e; }
    return null;
  }

  explorer(id: number, garder = false): Envie | null {
    const map = this.p.map();
    if (!map.explorable(id) || this.occupee(id) || this.refusee(id)) return null;
    // une seule exploration avance à la fois : en payer trois d'avance immobiliserait l'or
    if (this.p.jeu().chantiers.filter((c) => c.type === "decouverte").length >= 2) return null;
    return this.geste(this.p.choixExplorer(id), `explorer ${id}`, garder);
  }

  revendiquer(id: number, garder = false): Envie | null {
    const map = this.p.map();
    if (map.hidden.has(id) || map.statuts.get(id) || map.fiches[id].biome === "landes" || map.fermees.has(id) || this.occupee(id) || !map.toucheTerritoire(id)) return null;
    return this.geste(this.p.choixRevendiquer(id), `revendiquer ${id}`, garder);
  }

  /** La case inconnue la moins chère à explorer. */
  explorerUne(garder = false): Envie | null {
    const map = this.p.map();
    const c = map.fiches.map((f) => f.id).filter((id) => map.explorable(id) && !this.occupee(id) && !this.refusee(id))
      .sort((a, b) => this.anneau(a) - this.anneau(b) || a - b);
    for (const id of c) { const e = this.explorer(id, garder); if (e) return e; }
    return null;
  }

  /** La case connue la plus utile à annexer : une ressource, sinon la moins chère. */
  annexerUne(garder = false): Envie | null {
    const map = this.p.map(), jeu = this.p.jeu();
    const note = (id: number) => {
      const r = map.fiches[id].ressource as string | null;
      const k = Object.keys(CASES_DE).find((x) => CASES_DE[x].cases.includes(r ?? ""));
      return (k && CASES_DE[k].age <= jeu.age ? 6 : 0) - (this.p.choixRevendiquer(id).prix.or ?? 0);
    };
    const c = map.fiches.map((f) => f.id).filter((id) => this.revendiquer(id) && this.reliee(id)).sort((a, b) => note(b) - note(a));
    return c.length ? this.revendiquer(c[0], garder) : null;
  }

  /* ---------- produire ---------- */

  produit(k: Stock): boolean {
    return [...this.p.jeu().batiments.values()].some((b) => b.produit === k && b.niveau > 0);
  }

  enChantier(k: Stock): boolean {
    return this.p.jeu().chantiers.some((c) => Object.values(BATIMENT_RESSOURCE).some((b) => b.id === c.batiment && b.produit === k));
  }

  /** Bâtir ou agrandir sur une case à nous ; s'il manque la recherche, la recherche d'abord. */
  private batirSur(id: number, garder: boolean): Envie | null {
    const bat = BATIMENT_RESSOURCE[this.p.map().fiches[id].ressource as string];
    if (!bat || this.occupee(id)) return null;
    const roue = this.roue(id);
    const c = roue.find((x) => !x.recherche && x.nom.startsWith(bat.nom));
    const e = this.geste(c, `${c?.nom} en ${id}`, garder);
    if (e) return (garder ? this.financer(e.prix, true) : null) ?? e;
    if (c?.gris) {
      const r = roue.find((x) => x.recherche && !x.bloque);
      const t = r && TECHNOS.find((x) => x.nom === r.nom || r.nom === c.nom);
      if (r && t && !this.p.arbre()?.enCours) return this.geste(r, `recherche pour ${c.nom}`, garder);
    }
    return null;
  }

  /** Prix en or d'un achat, toutes ressources comprises : les briques, la pierre et le fer sont longs à produire. */
  valeur(p: Prix): number {
    return (p.or ?? 0) + 0.9 * (p.bois ?? 0) + 2 * (p.argile ?? 0) + 3 * (p.pierre ?? 0) + 5 * (p.fer ?? 0);
  }

  /** Ce que coûtent les recherches qui manquent pour ce bâtiment à ce niveau ; infini si l'âge ou la mission l'interdit. */
  prixRecherche(batiment: string, niveau: number): number {
    const a = this.p.arbre();
    let t = TECHNOS.find((x) => x.ligne === LIGNE_BATIMENT[batiment] && x.niveau === niveau);
    if (!t) return Infinity;
    let total = 0;
    while (t && a && !a.acquis.has(t.id)) {
      if (t.age > this.p.jeu().age || a.bloquee(t)) return Infinity;
      total += this.valeur(t.prix);
      const manque: string | undefined = t.requis.find((r) => !a.acquis.has(r));
      t = manque ? TECHNOS.find((x) => x.id === manque) : undefined;
    }
    return total;
  }

  /**
   * Prochain geste pour produire (plus) d'une ressource : de toutes les façons possibles (bâtir, annexer puis bâtir,
   * agrandir, envoyer l'éclaireur), celle qui coûte le moins pour ce qu'elle rapporte. `types` : seulement ces cases.
   */
  produire(k: Stock, garder = false, types?: string[]): Envie | null {
    if (this.p.jeu().age < CASES_DE[k].age) return null;
    const { options, inconnue } = this.facons(k, types);
    for (const o of options) {
      if (o.note > inconnue && !types) break;
      if (this.occupee(o.id)) return null;
      const e = this.possede(o.id) ? this.batirSur(o.id, garder) : this.versCase(o.id, true, garder);
      if (e) return e;
      // la recherche qu'il faut est en route : on l'attend
      const a = this.p.arbre();
      if (a?.enCours && this.possede(o.id) && TECHNOS.find((t) => t.id === a.enCours!.id)?.onglet === "economie") return null;
    }
    const e = this.reperer(k, garder);
    if (e) return e;
    for (const o of options) { const x = this.possede(o.id) ? this.batirSur(o.id, garder) : this.versCase(o.id, true, garder); if (x) return x; }
    return null;
  }

  /** Les façons connues de produire une ressource (prix pour une unité par mois), et ce que coûterait une case inconnue. */
  private facons(k: Stock, types?: string[]): { options: { id: number; note: number; prix: number }[]; inconnue: number } {
    const map = this.p.map(), jeu = this.p.jeu();
    const cases = types ?? CASES_DE[k].cases;
    const options: { id: number; note: number; prix: number }[] = [];
    for (const f of map.fiches) {
      const r = f.ressource as string;
      if (!cases.includes(r) || map.hidden.has(f.id) || map.fermees.has(f.id) || (jeu.isolees ?? []).includes(f.id) || jeu.cendres?.[f.id] !== undefined) continue;
      const bat = BATIMENT_RESSOURCE[r], nous = this.possede(f.id);
      const niveau = nous ? (jeu.batiments.get(f.id)?.niveau ?? 0) + 1 : 1;
      if (niveau > bat.niveaux || (!nous && !this.reliee(f.id))) continue;
      const rapport = productionNiveau(bat, 1) * (k === "nourriture" && r !== "elevage" && !jeu.sansHiver ? 0.75 : 1);
      const prix = this.prixRecherche(bat.id, niveau) + this.valeur(prixBatiment(bat, niveau)) + (nous ? 0 : 10 * (1 + 0.3 * this.anneau(f.id)) * (map.toucheTerritoire(f.id) ? 1 : 2.5));
      if (Number.isFinite(prix)) options.push({ id: f.id, note: prix / rapport, prix });
    }
    options.sort((a, b) => a.note - b.note);
    // une case inconnue : l'éclaireur, le chemin, l'annexion, la recherche et le bâtiment
    const bats = cases.map((r) => BATIMENT_RESSOURCE[r]);
    const inconnue = (45 + Math.min(...bats.map((x) => this.prixRecherche(x.id, 1) + this.valeur(prixBatiment(x, 1))))) / (PROD_ESTIMEE[k] ?? 5);
    return { options, inconnue };
  }

  /** Envoyer le prospecteur : cher à l'unité, mais tout de suite. */
  prospecter(k: Stock, garder = false): Envie | null {
    return this.geste(this.roue(this.p.map().citadelle).find((c) => c.picto === k && c.prix.or === EXPEDITION[k]?.or && c.duree === EXPEDITION[k]?.jours), `prospecter (${k})`, garder);
  }

  /** Réunir une quantité d'une ressource : attendre si elle vient assez vite, sinon prospecter ou se mettre à en produire. */
  reunir(k: Stock, but: number, garder = false): Envie | null {
    const jeu = this.p.jeu();
    const enRoute = jeu.expeditions.filter((x) => x.stock === k).length * gainExpedition(k, jeu.age) * 0.75 + jeu.caisses.filter((c) => c.stock === k).reduce((t, c) => t + c.gain, 0);
    const manque = but - jeu.stocks[k] - enRoute;
    if (manque <= 0 || jeu.age < CASES_DE[k].age) return null;
    if (but > jeu.capacite(k)) { const e = this.reserve(k, garder); if (e) return e; }
    const sorties = Math.ceil(manque / (gainExpedition(k, jeu.age) * 0.75)) * EXPEDITION[k].or;
    const solde = jeu.production()[k] - jeu.consommation()[k];
    if (this.produit(k) || this.enChantier(k)) {
      // rare et long : au-delà de deux mois d'attente, le prospecteur complète
      if (!["argile", "pierre", "fer"].includes(k)) return solde > 0 || this.enChantier(k) ? null : this.produire(k, garder);
      return solde > 0 && manque / solde <= 2 ? null : this.prospecter(k, garder);
    }
    const { options, inconnue } = this.facons(k);
    const batir = Math.min(...options.map((o) => o.prix), inconnue * (PROD_ESTIMEE[k] ?? 5));
    return (sorties <= batir * 1.2 ? this.prospecter(k, garder) : null) ?? this.produire(k, garder);
  }

  /** Annexée, cette case serait-elle reliée à la citadelle par la terre ? Sinon elle ne produirait rien. */
  private reliee(id: number): boolean {
    const map = this.p.map(), coupees = this.p.jeu().isolees ?? [];
    const ok = (v: number) => this.possede(v) && !coupees.includes(v) && !(map.caseDEau(v) && v !== map.citadelle);
    if (map.caseDEau(id)) return map.voisins(id).some(ok);
    // assez de passages connus vers nos terres : une case voisine à nous, ou une case qui la touche et qu'on peut annexer
    return map.voisinsTerre(id).some((v) => ok(v) || (!map.caseDEau(v) && map.voisinsTerre(v).some(ok)));
  }

  /** Une case coupée de la citadelle est en stase : la case qui manque sur le chemin, à annexer ou à purifier. */
  passage(): number | null {
    const map = this.p.map(), coupees = this.p.jeu().isolees ?? [];
    if (!coupees.length) return null;
    const avant = new Map<number, number>([[map.citadelle, -1]]);
    const file = [map.citadelle];
    // nos cases d'abord : le chemin qui demande le moins de cases nouvelles
    while (file.length) {
      const a = file.shift()!;
      if (coupees.includes(a)) {
        let x = a, manque: number | null = null;
        while (x !== -1) {
          if (!this.possede(x)) manque = x;
          x = avant.get(x)!;
        }
        return manque;
      }
      for (const v of map.voisinsTerre(a)) {
        if (avant.has(v) || map.caseDEau(v) || map.fermees.has(v) || map.fiches[v].biome === "landes" || (!this.possede(v) && !map.hidden.has(v) && this.tropTot(v))) continue;
        avant.set(v, a);
        if (this.possede(v)) file.unshift(v);
        else file.push(v);
      }
    }
    return null;
  }

  /** L'éclaireur montre la case la plus proche ; s'il n'a rien à montrer, on explore. */
  reperer(k: Stock, garder = false): Envie | null {
    const map = this.p.map(), jeu = this.p.jeu();
    if (map.fouilles().length) return null;
    const c = map.fiches.map((f) => f.id).filter((id) => CASES_DE[k].cases.includes(map.fiches[id].ressource as string) && !jeu.batiments.has(id) && !map.fermees.has(id));
    // le jeu répond « déjà connue » sans faire payer si la plus proche est visible : le robot regarde donc avant d'envoyer
    const cit = map.fiches[map.citadelle];
    const d = (id: number) => Math.hypot(map.fiches[id].x - cit.x, map.fiches[id].y - cit.y);
    const proche = c.sort((a, b) => d(a) - d(b))[0];
    if (proche !== undefined && map.hidden.has(proche) && !this.occupee(proche)) return { nom: `éclaireur (${k})`, prix: { or: 3 }, garder, faire: () => { this.p.envoyerEclaireur(k); return true; } };
    return this.explorerUne(garder);
  }

  /* ---------- citadelle et recherches ---------- */

  reserve(k: string, garder = false): Envie | null {
    const map = this.p.map();
    return this.geste(this.roue(map.citadelle).find((c) => c.nom.startsWith(DEPOTS[k].nom)), DEPOTS[k].nom, garder);
  }

  maisons(garder = false): Envie | null {
    return this.geste(this.roue(this.p.map().citadelle).find((c) => c.nom.startsWith(MAISONS.nom)), "Maisons", garder);
  }

  escouade(garder = false): Envie | null {
    const jeu = this.p.jeu();
    if (jeu.escouadesPrevues() >= jeu.maxEscouades()) return null;
    return this.geste(this.roue(this.p.map().citadelle).find((c) => c.picto === "epees" && (c.prix.population ?? 0) > 0), "lever une escouade", garder);
  }

  taxe(): Envie | null {
    return this.geste(this.roue(this.p.map().citadelle).find((c) => c.nom === "Taxe d'urgence"), "taxe d'urgence");
  }

  /** D200 : réparer une région abîmée ou en ruine, comme le propose sa roue. */
  reparer(): Envie | null {
    for (const id of Object.keys(this.p.jeu().abimees ?? {}).map(Number)) {
      if (this.occupee(id) || this.p.ennemiSur(id)) continue;
      const e = this.geste(this.roue(id).find((x) => x.picto === "reparer"), `réparer ${id}`, true);
      if (e) return e;
    }
    return null;
  }

  brasero(garder = false): Envie | null {
    const map = this.p.map();
    let recherche: Envie | null = null;
    for (const [id, st] of [...map.statuts].sort((a, b) => this.anneau(b[0]) - this.anneau(a[0]))) {
      if (st !== "possede" || id === map.citadelle || this.occupee(id) || this.p.ennemiSur(id)) continue;
      const c = this.roue(id).find((x) => x.picto === "braseros" && !x.recherche);
      const e = this.geste(c, `brasero en ${id}`, garder);
      if (e) return e;
      if (c?.gris) recherche ??= this.recherche("lumiere1", garder);
    }
    return recherche;
  }

  /** Une recherche, ou la première qui manque avant elle. */
  recherche(id: string, garder = false): Envie | null {
    const a = this.p.arbre();
    if (!a || a.acquis.has(id) || a.enCours || a.file.length || !this.p.dev().actif("arbre")) return null;
    let t: Techno | undefined = TECHNOS.find((x) => x.id === id);
    for (let i = 0; t && i < 6; i++) {
      const manque: string | undefined = t.requis.find((r) => !a.acquis.has(r));
      if (!manque) break;
      t = TECHNOS.find((x) => x.id === manque);
    }
    if (!t || a.bloquee(t)) return null;
    const te = t;
    // l'âge attend parfois des cases en plus
    if (!a.disponible(te)) return te.ligne === "age" && this.p.jeu().casesPossedees < a.casesPour(te.age) ? this.annexerUne(garder) ?? this.explorerUne(garder) : null;
    return this.financer(te.prix, garder) ?? { nom: `recherche ${te.id}`, prix: te.prix, garder, faire: () => a.lancer(te) };
  }

  /** Ce qu'il faut faire avant de pouvoir mettre ce prix de côté : de la place, ou un bâtiment qui produit la ressource. */
  financer(prix: Prix, garder = false): Envie | null {
    for (const k of ["bois", "argile", "pierre", "fer"] as Stock[]) {
      const e = (prix[k] ?? 0) > this.p.jeu().stocks[k] ? this.reunir(k, prix[k]!, garder) : null;
      if (e) return e;
    }
    return null;
  }
}
