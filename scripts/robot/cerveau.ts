/**
 * Le robot d'essai (Thomas, 2026-12-22 : « Ok » pour lui apprendre à mieux jouer avant le banc d'essai). Tout est du
 * code : même mission, même graine, même profil = même partie. Il ne force jamais un objectif et ne fait que ce que
 * l'écran permet au joueur : roue des cases, exploration, éclaireur, caisses, options d'événement, ordres de marche.
 */
import { PROFILS, type Prises, type Profil } from "./prises";
import { Armee } from "./armee";
import { BATIMENT_DE, Domaine, type Envie } from "./domaine";
import { Fenetres, coutDe } from "./fenetres";
import { lire } from "./lecture";
import { Controle } from "./regles";
import type { Evenement } from "../../src/data/scenarios/s01";
import { prochaineLuneDeSang } from "../../src/core/calendrier";
import { STOCKS, type Prix, type Stock } from "../../src/data/batiments";

type Mesure = { type?: string; id?: string; region?: number; ressource?: string; ressources?: Record<string, number>; but?: number; niveau?: number; prix?: Prix };

export interface Bilan {
  scenario: string; graine: number; profil: string; issue: "victoire" | "défaite" | "pas fini"; cause: string | null;
  jours: number; objectif: number; objectifs: number; bloque: string | null; peur: number; peurMax: number; population: number; morts: number;
  escouadesPerdues: number; gestes: number; etapes: Record<string, number>; causesPeur: Record<string, number>;
  /** Avant l'objectif 3 (index 3) : bandes ennemies vivantes en même temps (max), crânes max et moyen des bandes vues. */
  avantObj3: { bandesMax: number; cranesMax: number; cranesMoy: number };
  /** Après : mêmes mesures, et Clergé maximal sur la partie. */
  apresObj3: { bandesMax: number; cranesMax: number; cranesMoy: number };
  clergeMax: number;
  /** Campagne, dès la mission 3 : jours entre la fin de la paix et le premier contact, et plus longue période sans contact. */
  premierContact: number | null;
  calmeMax: number;
  /** C564 : jours (depuis le début de la partie) du premier contact, plus long calme hors « tenir »/final, et bandes au
   * plus en marche vers nous en même temps avant l'objectif 3. Contact = bande vivante sur une de nos cases ou voisine. */
  contact: { premier: number | null; calmeMax: number; marcheMaxAvant3: number };
}

class Cerveau {
  readonly journal: string[] = [];
  private fen: Fenetres;
  private dom: Domaine;
  private armee: Armee;
  readonly controle: Controle;
  /** Joueur honnête : la case qu'il essaie d'après le seul texte de l'objectif, et ce qu'il en a appris. */
  private essai: { objectif: number; debut: number; case: number | null; prise: number | null; fini: boolean } | null = null;
  private courant: Evenement | null = null;
  private dernier = -99;
  private acquis = new Set<string>();
  /** Ressources qui bloquent un achat décidé. */
  private manques = new Set<Stock>();
  private gestes = 0;
  private peurMax = 0;
  private clergeMax = 0;
  private stats = [{ bandesMax: 0, cranes: new Map<number, number>() }, { bandesMax: 0, cranes: new Map<number, number>() }];
  private escVues = 0;
  private escPerdues = 0;
  private premierContact: number | null = null;
  private dernierContact = 0;
  private calmeMax = 0;
  private marcheMax = 0;

  constructor(private p: Prises, private profil: Profil, private graine: number) {
    const noter = (s: string): void => this.noter(s);
    this.fen = new Fenetres(p, noter, profil.neutre);
    this.dom = new Domaine(p, profil);
    this.armee = new Armee(p, profil, noter);
    this.controle = new Controle(p);
    // le robot lit la fiche au moment où elle s'ouvre
    const f = p.evenement();
    if (f) {
      const ouvrir = f.ouvrir.bind(f);
      f.ouvrir = (e, sur, choisir, refermer) => {
        this.courant = e;
        ouvrir(e, sur, choisir, refermer);
      };
    }
  }

  private noter(s: string): void {
    this.gestes++;
    this.journal.push(`j${Math.round(this.p.horloge().jour - this.p.jeu().debutPartie)} ${s}`);
  }

  get fini(): boolean {
    return !!this.p.menu()?.fin || this.p.jeu().victoire;
  }

  /** Appelé après chaque image du jeu. */
  image(): void {
    const jeu = this.p.jeu(), h = this.p.horloge();
    if (!this.fini) this.controle.image();
    this.peurMax = Math.max(this.peurMax, jeu.peur);
    this.clergeMax = Math.max(this.clergeMax, jeu.influence.clerge);
    {
      const st = this.stats[jeu.objectif < 3 ? 0 : 1], vivantes = jeu.bataille.bandes.filter((b: { pv: number }) => b.pv > 0);
      st.bandesMax = Math.max(st.bandesMax, vivantes.length);
      for (const b of vivantes as { id: number; cranes: number }[]) st.cranes.set(b.id, Math.max(st.cranes.get(b.id) ?? 0, b.cranes));
    }
    {
      const map = this.p.map(), j0 = h.jour - jeu.debutPartie;
      const nous = (id: number) => map.statuts.get(id) === "possede";
      const pres = (id: number) => nous(id) || map.voisinsTerre(id).some(nous);
      const vivantes = (jeu.bataille.bandes as { pv: number; tuile: number; vers?: number; gardien?: boolean }[]).filter((b) => b.pv > 0 && !b.gardien);
      const oid = this.p.objectifs()[jeu.objectif]?.id;
      const attente = oid === "tenir" || oid === "final";
      if (vivantes.some((b) => pres(b.tuile))) {
        this.premierContact ??= Math.round(j0);
        this.dernierContact = j0;
      } else if (!attente && h.jour >= 360) this.calmeMax = Math.max(this.calmeMax, Math.round(j0 - Math.max(this.dernierContact, 360 - jeu.debutPartie)));
      else this.dernierContact = j0;
      if (jeu.objectif < 3) this.marcheMax = Math.max(this.marcheMax, vivantes.filter((b) => b.vers !== undefined && pres(b.vers)).length);
    }
    if (jeu.escouades.length < this.escVues) this.escPerdues += this.escVues - jeu.escouades.length;
    this.escVues = jeu.escouades.length;
    if (this.fini) return;
    if (this.fen.regler(this.courant)) return;
    if (this.p.objectif()?.ouvert) this.p.objectif()?.fermer();
    if (h.enPause) return;
    this.p.vitesse(3);
    if (h.jour - this.dernier < this.profil.attention) return;
    this.dernier = h.jour;
    this.ramasser();
    this.viser();
    this.armee.jouer();
    this.depenser();
  }

  private ramasser(): void {
    const jeu = this.p.jeu();
    for (const c of [...jeu.caisses]) {
      // une caisse qui ne rentrerait pas dans les réserves attend, sauf si c'est justement ce qui manque
      const place = jeu.capacite(c.stock) - jeu.stocks[c.stock];
      if (!Number.isFinite(c.x) || place < (this.manques.has(c.stock) ? 0.5 : c.gain / 2)) continue;
      this.p.toucher(c.x, c.y);
    }
  }

  /** Mesure de l'objectif en cours, ou d'un suivant : la liste des ordres se lit à l'avance. */
  private mesure(i = this.p.jeu().objectif): { id: string; m: Mesure } {
    const sc = this.p.sc(), o = this.p.objectifs()[i];
    if (!o || o.id === "final") return { id: "final", m: ((sc as { objectif_final_mesure?: Mesure }).objectif_final_mesure ?? { type: "tour" }) };
    const s = sc.objectifs.find((x) => x.id === o.id);
    return { id: o.id, m: s?.mesure && typeof s.mesure === "object" ? (s.mesure as Mesure) : {} };
  }

  private viser(): void {
    const { id, m } = this.mesure();
    this.armee.chasser = id === "bande1" || ["attaque_detruite", "bandes_detruites", "aucune_case_isolee", "reprendre", "ennemis_elimines"].includes(m.type ?? "");
    this.armee.passage = this.dom.passage();
    this.armee.poster = m.type === "escouade_postee";
  }

  /** L'objectif en cours est-il déjà rempli (il attend seulement de passer) ? */
  private tenu(i: number): boolean {
    const o = this.p.objectifs()[i];
    return !o || o.mesure(this.p.etat()) >= o.but;
  }

  /** Mettre une ressource de côté, sans rien acheter. */
  private epargner(prix: Prix): Envie {
    return { nom: "épargne", prix, garder: true, faire: () => false };
  }

  /** Le prochain geste vers l'objectif en cours, d'après ce que le jeu en dit au joueur. */
  private versObjectif(i = this.p.jeu().objectif): (Envie | null)[] {
    if (this.tenu(i)) return [];
    const jeu = this.p.jeu(), sc = this.p.sc(), d = this.dom;
    const { id, m } = this.mesure(i);
    const t = m.type;
    if (this.profil.honnete && (t === "possede" || t === "lieu") && m.region !== undefined) {
      const e = this.essayerLeTexte(i, m.region, t === "possede");
      if (e) return e;
    }
    if (/^explore\d/.test(id)) return [d.explorerUne(true)];
    if (id === "champs1") return [d.produire("nourriture", true, ["nourriture"])];
    if (id === "scierie" || id === "briqueterie" || (t === "construit" && m.id && m.id in BATIMENT_DE)) {
      const k = BATIMENT_DE[t === "construit" ? m.id! : id];
      return [d.produit(k) || !d.enChantier(k) ? d.produire(k, true) : null];
    }
    if (t === "construit" && m.id === "brasero") return [d.brasero(true) ?? d.annexerUne(true) ?? d.explorerUne(true)];
    if (/^maisons\d/.test(id)) return [d.maisons(true)];
    if (id === "depot_vivres" || t === "batiment") {
      const k = (m.id ?? "depot_nourriture").replace("depot_", "");
      const e = d.reserve(k, true);
      return [e && d.financer(e.prix, true), e];
    }
    if (t === "stock" || id === "stock30") {
      const but = m.ressources ?? (m.ressource ? { [m.ressource]: m.but ?? 1 } : { nourriture: 25, bois: 25 });
      const out: (Envie | null)[] = [];
      for (const [r, v] of Object.entries(but)) {
        const k = r as Stock, cle = `${id}:${r}`;
        if (jeu.stocks[k] >= v) this.acquis.add(cle);
        // le 25 et 25 de la première mission doit être tenu en même temps, les autres stocks restent acquis
        if (this.acquis.has(cle) && id !== "stock30") continue;
        if (k === "nourriture" || k === "bois") {
          if (jeu.capacite(k) < v) out.push(d.reserve(k, true));
          const solde = jeu.production()[k] - jeu.consommation()[k];
          if (jeu.stocks[k] < v && !d.enChantier(k) && (solde <= 0 || (v - jeu.stocks[k]) / solde > 5)) out.push(d.produire(k, true));
        } else out.push(d.reunir(k, v, true));
        out.push(this.epargner({ [k]: v }));
      }
      return out;
    }
    if (t === "lieu" && m.region !== undefined) return [d.versCase(m.region, false, true)];
    if (t === "possede" && m.region !== undefined) return [d.versCase(m.region, true, true)];
    if (t === "tour") {
      const l = (sc as { lieu_final?: { x: number; y: number } }).lieu_final;
      const r = l ? this.p.regionDe(l.x, l.y) : null;
      return [r === null ? d.explorerUne(true) : d.versCase(r, false, true) ?? d.explorerUne(true)];
    }
    if (/^reg\d/.test(id)) return [d.annexerUne(true) ?? d.explorerUne(true)];
    if (/^age\d/.test(id) || t === "age") return [d.recherche(`age${jeu.age + 1}`, true)];
    if (t === "recherche" && m.id) return [d.recherche(m.id, true)];
    if (t === "explore_ressource" && m.ressource) return [d.reperer(m.ressource as Stock, true)];
    if (t === "construit" && (m.id === "pecheurs" || m.id === "elevage")) return [d.produire("nourriture", true, [m.id === "pecheurs" ? "peche" : "elevage"])];
    if (t === "batiment" && m.id === "maisons") return [d.maisons(true)];
    if (id === "escouade") return [d.escouade(true)];
    if (t === "impots_leves") return [d.taxe()];
    if (t === "renover_lieu" && m.region !== undefined) {
      if (!d.possede(m.region)) return [d.versCase(m.region, true, true)];
      const prix = m.prix ?? {};
      const c = d.roue(m.region).find((x) => x.nom === "Rénover");
      return [d.financer(prix, true), c && !c.bloque ? { nom: "rénover la tour", prix, garder: true, faire: () => { c.valider(); return true; } } : null];
    }
    if (t === "peur_sous") return [d.brasero(true), d.explorerUne(true), d.annexerUne(true)];
    if (this.armee.chasser || this.armee.poster) return [jeu.escouades.length ? null : d.escouade(true)];
    return [];
  }

  /**
   * Joueur honnête : « un champ » veut dire n'importe quel champ. Il prend le plus proche, comme un joueur, et signale
   * le défaut si l'objectif ne se valide pas. Rend null quand il n'a rien (ou plus rien) à essayer : il suit alors la
   * case de l'objectif ; si l'écran ne la montrait pas, le contrôle l'a déjà signalé.
   */
  private essayerLeTexte(i: number, but: number, prendre: boolean): (Envie | null)[] | null {
    const map = this.p.map(), d = this.dom, jour = this.p.horloge().jour, o = this.p.objectifs()[i];
    if (this.essai?.objectif !== i) this.essai = { objectif: i, debut: jour, case: null, prise: null, fini: false };
    const x = this.essai, l = lire(o.titre, prendre ? "possede" : "lieu");
    if (x.fini || !l.general || i !== this.p.jeu().objectif) return null;
    const faite = (id: number) => (prendre ? d.possede(id) : !map.hidden.has(id));
    if (x.case === null || (x.prise === null && !d.versCase(x.case, prendre, true) && !faite(x.case) && !d.occupee(x.case))) {
      const c = map.fiches.filter((f) => f.id !== but && !faite(f.id) && f.biome !== "lac" && f.biome !== "landes" && !map.hidden.has(f.id)
        && (!l.ressources.length || l.ressources.includes(f.ressource ?? "")) && d.versCase(f.id, prendre)).sort((a, b) => map.anneau(a.id) - map.anneau(b.id) || a.id - b.id);
      x.case = c[0]?.id ?? null;
    }
    // aucune autre case de ce genre en vue, ou trop long à prendre : le texte ne peut pas être mis à l'épreuve ici
    if (x.case === null || (x.prise === null && jour - x.debut > 150)) { x.fini = true; return null; }
    if (!faite(x.case)) return [d.versCase(x.case, prendre, true)];
    x.prise ??= jour;
    if (jour - x.prise < 2) return [];
    x.fini = true;
    this.controle.signaler("lecture_refusee", o.id, `« ${o.titre} » : le robot a ${prendre ? "revendiqué" : "exploré"} la case ${x.case} (${map.fiches[x.case].ressource ?? map.fiches[x.case].biome}), qui correspond au texte. L'objectif attend la case ${but}.`, x.case);
    return null;
  }

  /** Les envies du jour, de la plus pressée à la moins pressée. */
  private envies(): (Envie | null)[] {
    const jeu = this.p.jeu(), dev = this.p.dev(), d = this.dom;
    const out: (Envie | null)[] = [];
    const peur = dev.actif("peur") ? jeu.peur : 0;
    // 1. l'affaire du losange : garder de quoi payer la bonne réponse
    const ev = this.fen.enAttente();
    if (ev) {
      const i = this.fen.meilleure(ev, false), o = ev.o[i];
      if (this.fen.payable(o)) out.push({ nom: "ouvrir l'affaire", prix: coutDe(o) as Prix, faire: () => { this.p.ouvrirAlerte(); return true; } });
      else out.push(this.epargner(coutDe(o) as Prix));
    }
    // une lune de sang est annoncée sur la frise : on n'y répond bien qu'en payant
    const lune = dev.actif("peur") ? prochaineLuneDeSang(this.p.horloge().jour) : null;
    if (lune !== null && lune - this.p.horloge().jour < 25) out.push(this.epargner({ bois: 8, or: 6 }));
    // 2. ne pas mourir de faim ni de froid : ce qui manquera bientôt passe avant tout, le reste après l'objectif
    const vivres = d.prevoir("nourriture"), bois = d.prevoir("bois");
    const manque = (k: "nourriture" | "bois", mois?: number): (Envie | null)[] => {
      const x = d.prevoir(k, mois);
      return x.bas >= 3 ? [] : [x.sansLimite >= 3 ? d.reserve(k, true) : null, d.enChantier(k) ? null : d.produire(k, true)];
    };
    out.push(...manque("nourriture", this.profil.urgence), ...manque("bois", this.profil.urgence));
    // 3. la Peur
    if (peur >= 60) out.push(d.brasero(true));
    // 4. une bande arrive et personne ne défend
    if (dev.actif("escouade") && !jeu.escouadesPrevues() && this.armee.visibles().length) out.push(d.escouade(true));
    // 5. loger tout le monde
    if (jeu.stocks.population > jeu.logement()) out.push(d.maisons(true));
    // des Maisons presque pleines freinent tout : habitants, impôt et loyers. C'est le meilleur placement du jeu
    if (jeu.stocks.population >= jeu.logement() - 3 && vivres.bas >= 3) out.push(d.maisons(true));
    // le bois sert à tout (feux, braseros, bâtiments) : il en faut un peu plus que les feux n'en brûlent
    if (bois.solde < 3 && !d.enChantier("bois") && !jeu.sansHiver) out.push(d.produire("bois", true));
    // des Soldats valent deux fois et demie des Miliciens : dès l'âge III, avant que les bandes ne grossissent
    if (jeu.age >= 3 && jeu.rangMilitaire < 1 && jeu.escouades.length) out.push(d.recherche("troupes2", true));
    // 6. rouvrir la route d'une case coupée, puis l'objectif
    if (this.armee.passage !== null) out.push(d.versCase(this.armee.passage, true, true));
    // rien à faire pour celui-ci (il attend une récolte, un combat) : prendre de l'avance sur les deux suivants
    for (let i = jeu.objectif, n = 0; n <= this.profil.avance && i < this.p.objectifs().length; i++, n++) {
      const e = this.versObjectif(i).filter((x) => x !== null);
      out.push(...e);
      if (e.some((x) => x.garder && x.nom !== "épargne")) break;
    }
    out.push(...manque("nourriture"), ...manque("bois"));
    // le reste se paie sans toucher au fonds de roulement : deux mois de feux et de repas
    const conso = jeu.consommation();
    out.push(this.epargner({ bois: 2 * conso.bois, nourriture: conso.nourriture }));
    // 7. le confort : Peur, logement, escouades, terres
    if (peur >= 30) out.push(d.brasero());
    if (dev.actif("escouade") && dev.actif("attaques") && jeu.escouadesPrevues() < jeu.maxEscouades() && vivres.bas >= 10 && jeu.stocks.population > 10) out.push(d.escouade());
    if (jeu.stocks.or >= 25) out.push(d.explorerUne());
    if (jeu.stocks.or >= 30) {
      if (vivres.solde < 5) out.push(d.produire("nourriture"));
      if (bois.solde < 3) out.push(d.produire("bois"));
      out.push(d.annexerUne());
    }
    return out;
  }

  private depenser(): void {
    const jeu = this.p.jeu();
    for (let g = 0; g < this.profil.gestes; g++) {
      const dispo = { ...jeu.stocks };
      let fait = false;
      this.manques.clear();
      for (const e of this.envies()) {
        if (!e) continue;
        const payable = STOCKS.every((k) => (e.prix[k] ?? 0) <= 0 || (e.prix[k] ?? 0) <= dispo[k]);
        if (payable && e.nom !== "épargne" && e.faire()) {
          this.noter(e.nom);
          const vise = /^(?:explorer|revendiquer) (\d+)$/.exec(e.nom);
          if (vise && !this.dom.occupee(Number(vise[1]))) this.controle.signaler("geste_sans_effet", e.nom, `Le bouton « ${e.nom.split(" ")[0]} » de la case ${vise[1]} est actif, mais rien ne commence.`, Number(vise[1]));
          fait = true;
          break;
        }
        if (e.garder) for (const k of STOCKS) {
          dispo[k] -= e.prix[k] ?? 0;
          if (dispo[k] < 0) this.manques.add(k);
        }
      }
      if (!fait || this.p.evenement()?.ouvert) return;
    }
  }

  bilan(): Bilan {
    const jeu = this.p.jeu(), n = this.p.objectifs().length, fin = this.p.menu()?.fin as { victoire?: boolean; cause?: string } | undefined;
    const etapes = Object.fromEntries(Object.entries(jeu.objFin).map(([k, v]) => [k, Math.round(v - jeu.debutPartie)]));
    return {
      scenario: this.p.sc().id, graine: this.graine, profil: this.profil.nom,
      issue: jeu.victoire ? "victoire" : fin ? "défaite" : "pas fini", cause: jeu.victoire ? null : fin?.cause ?? null,
      jours: Math.round(this.p.horloge().jour - jeu.debutPartie), objectif: Math.min(n, jeu.objectif), objectifs: n,
      bloque: jeu.victoire ? null : this.p.objectifs()[jeu.objectif]?.id ?? null,
      peur: Math.round(jeu.peur), peurMax: Math.round(this.peurMax), population: Math.floor(jeu.stocks.population), morts: jeu.mortsMission,
      escouadesPerdues: this.escPerdues, gestes: this.gestes, etapes,
      causesPeur: Object.fromEntries(jeu.causesPeur().map((x) => [x.cause, Math.round(x.v)])),
      avantObj3: this.resume(0), apresObj3: this.resume(1), clergeMax: Math.round(this.clergeMax), contact: { premier: this.premierContact, calmeMax: this.calmeMax, marcheMaxAvant3: this.marcheMax },
      premierContact: this.controle.rythme.premier, calmeMax: this.controle.rythme.calmeMax,
    };
  }

  private resume(i: number): { bandesMax: number; cranesMax: number; cranesMoy: number } {
    const c = [...this.stats[i].cranes.values()];
    return { bandesMax: this.stats[i].bandesMax, cranesMax: c.length ? Math.max(...c) : 0, cranesMoy: c.length ? Math.round((c.reduce((a, b) => a + b, 0) / c.length) * 10) / 10 : 0 };
  }

  etat(): string {
    const j = this.p.jeu(), s = j.stocks, i = j.influence;
    return `or ${Math.round(s.or)} pop ${Math.round(s.population)}/${j.logement()} nour ${Math.round(s.nourriture)} bois ${Math.round(s.bois)} bri ${s.argile} pie ${s.pierre} fer ${s.fer} | Peur ${Math.round(j.peur)} factions ${Math.round(i.aristocrates)}/${Math.round(i.miliciens)}/${Math.round(i.clerge)} | cases ${j.casesPossedees} esc ${j.escouades.length} bandes ${j.bataille.bandes.length} | ${this.p.objectifs()[j.objectif]?.id}`;
  }
}

export function installerRobot(p: Prises): void {
  let c: Cerveau | null = null;
  (window as unknown as { robot: object }).robot = {
    preparer: (profil: string, graine: number) => { c = new Cerveau(p, PROFILS[profil] ?? PROFILS.habile, graine); },
    image: () => c?.image(),
    fini: () => !!c?.fini,
    jour: () => p.horloge().jour - p.jeu().debutPartie,
    bilan: () => c?.bilan(),
    etat: () => c?.etat(),
    journal: () => c?.journal ?? [],
    defauts: () => [...(c?.controle.defauts.values() ?? [])],
    trameDe: (g: number) => p.trameDe(g),
    /** `n` graines de chaque intrigue libre, à partir de `debut` : une intrigue ajoutée au jeu est contrôlée d'office. */
    intrigues: (debut: number, n: number) => {
      const par = new Map<string, number[]>();
      for (let g = debut; g < debut + 400; g++) {
        const t = p.trameDe(g), l = par.get(t) ?? [];
        if (l.length < n) par.set(t, [...l, g]);
      }
      return [...par.values()].flat();
    },
    /** Peint l'écran, la case en cause au milieu. */
    montrer: (id: number | null) => {
      const h = (window as unknown as { horlogeRobot: { peindre(o: boolean): void; avancer(ms: number): void } }).horlogeRobot;
      const f = id === null ? undefined : p.map().fiches[id];
      h.peindre(true);
      if (f) p.cadrer(f.x, f.y);
      h.avancer(1);
    },
    prises: p,
  };
}
