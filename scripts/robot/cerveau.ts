/**
 * Le robot d'essai (Thomas, 2026-12-22 : « Ok » pour lui apprendre à mieux jouer avant le banc d'essai). Tout est du
 * code : même mission, même graine, même profil = même partie. Il ne force jamais un objectif et ne fait que ce que
 * l'écran permet au joueur : roue des cases, exploration, éclaireur, caisses, options d'événement, ordres de marche.
 */
import { regionDevant } from "../../src/core/escorte";
import { PROFILS, type Prises, type Profil } from "./prises";
import { Armee } from "./armee";
import { BATIMENT_DE, Domaine, type Envie } from "./domaine";
import { Fenetres, coutDe } from "./fenetres";
import { lire } from "./lecture";
import { Mal } from "./mal";
import { Balance, POIDS, RARES, type Pesee } from "./choix";
import { Chrono, type Durees } from "./chrono";
import { Controle } from "./regles";
import { Mesures, type Frustration } from "./frustration";
import { etoilesFin } from "../../src/core/jeu";
import { joursReference } from "../../src/core/sablier";
import type { Evenement } from "../../src/data/scenarios/s01";
import { prochaineLuneDeSang } from "../../src/core/calendrier";
import { STOCKS, type Prix, type Stock } from "../../src/data/batiments";

type Mesure = { type?: string; id?: string; region?: number; ressource?: string; ressources?: Record<string, number>; but?: number; niveau?: number; attaque?: string; prix?: Prix; regions?: number[]; cotes?: number[]; temoins?: number[]; mefiantes?: number[] };

export interface Bilan {
  /** D99 : étoiles de fin et ce qui en retire (durée, Peur, morts comptés, sabliers). */
  etoiles?: { n: number; jours: number; reference: number; peur: number; morts: number; imposes: number; sabliers: number; causes?: Record<string, number> };
  scenario: string; graine: number; profil: string; issue: "victoire" | "défaite" | "pas fini"; cause: string | null;
  jours: number; objectif: number; objectifs: number; bloque: string | null; peur: number; peurMax: number; population: number; morts: number; mal?: { malades: number; morts: number; premierMort: number | null; sansRemede: number };
  /** Terres tenues à la fin, et règles en plus de la partie libre. */
  terres: number; variateurs: string[];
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
  /** D330 : par objectif, sa durée, le nombre de bandes éveillées venues au contact et la plus longue attente sans elles, en jours. */
  menace: Record<string, { jours: number; bandes: number; calme: number }>;
  /** Minutes réelles estimées pour un joueur (chrono.ts), en tout, par poste et par objectif. */
  minutes: Durees;
  factions: Record<string, number>;
  /** D321 : ce qu'un joueur trouverait frustrant. */
  frustration: Frustration;
}

class Cerveau {
  readonly journal: string[] = [];
  private fen: Fenetres;
  private dom: Domaine;
  private armee: Armee;
  private mal: Mal;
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
  private balance: Balance;
  private chrono: Chrono;
  private mesures: Mesures;
  private moisExplique = -1;
  private escVues = 0;
  private escPerdues = 0;
  private premierContact: number | null = null;
  private dernierContact = 0;
  private calmeMax = 0;
  /** D330 : la menace par objectif. Une bande compte quand elle est éveillée, sur une de nos terres ou juste à côté. */
  private menace: Record<string, { debut: number; jours: number; bandes: Set<number>; calme: number }> = {};
  private derniereMenace = 0;
  private marcheMax = 0;

  constructor(private p: Prises, private profil: Profil, private graine: number) {
    const noter = (s: string): void => this.noter(s);
    this.fen = new Fenetres(p, noter, profil.neutre, (id, d) => this.controle.signaler("fleches_mensongeres", id, d));
    this.dom = new Domaine(p, profil);
    this.mal = new Mal(p, this.dom, () => this.graine % 3 === 2);
    this.balance = new Balance(p, this.dom, profil, graine);
    this.armee = new Armee(p, profil, noter);
    this.controle = new Controle(p);
    this.chrono = new Chrono(p, profil.nom);
    this.mesures = new Mesures(p);
    // le robot lit la fiche au moment où elle s'ouvre
    const f = p.evenement();
    if (f) {
      const ouvrir = f.ouvrir.bind(f);
      f.ouvrir = (e, sur, choisir, refermer) => {
        this.courant = e;
        this.mesures.fenetreOuverte(e as unknown as Parameters<Mesures["fenetreOuverte"]>[0]);
        ouvrir(e, sur, choisir, refermer);
      };
    }
  }

  private noter(s: string): void {
    this.gestes++;
    this.chrono?.geste(s);
    this.mesures?.agir();
    this.journal.push(`j${Math.round(this.p.horloge().jour - this.p.jeu().debutPartie)} ${s}`);
  }

  get fini(): boolean {
    return !!this.p.menu()?.fin || this.p.jeu().victoire;
  }

  /** Appelé après chaque image du jeu. */
  image(): void {
    const jeu = this.p.jeu(), h = this.p.horloge();
    if (!this.fini) this.controle.image();
    if (!this.fini) this.mesures.image();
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
      const attente = oid === "tenir" || oid === "reserve80" || oid === "final";
      const reveillees = (vivantes as unknown as { id: number; tuile: number; dort?: boolean }[]).filter((b) => !b.dort && pres(b.tuile));
      const me = (this.menace[oid ?? "?"] ??= { debut: Math.round(j0), jours: 0, bandes: new Set(), calme: 0 });
      me.jours = Math.round(j0) - me.debut;
      for (const b of reveillees) me.bandes.add(b.id);
      if (reveillees.length) this.derniereMenace = j0;
      else me.calme = Math.max(me.calme, Math.round(j0 - this.derniereMenace));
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
    this.chrono.image(this.armee.alerte());
    if (this.fen.regler(this.courant)) return;
    if (this.p.objectif()?.ouvert) this.p.objectif()?.fermer();
    if (h.enPause) return;
    this.p.vitesse(3);
    if (h.jour - this.dernier < this.profil.attention) return;
    this.dernier = h.jour;
    this.ramasser();
    this.viser();
    if (!this.attendre) this.armee.jouer();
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
    const voies = (s?.mesure as { voies?: { mesure: Mesure }[] } | undefined)?.voies;
    if (voies) { // D432 : une voie par graine ; D441 : la suivante quand elle est remplie et qu'il en faut plusieurs
      const e = this.p.etat(), n = voies.length, k = Array.from({ length: n }, (_, j) => (this.graine + j) % n).find((j) => { const x = o.voies?.[j]; return !x || x.mesure(e) < x.but; });
      return { id: o.id, m: voies[k ?? this.graine % n].mesure };
    }
    return { id: o.id, m: s?.mesure && typeof s.mesure === "object" ? (s.mesure as Mesure) : {} };
  }

  /** D178 : le profil « immobile » ne déplace plus ses troupes. */
  private attendre = false;
  private viser(): void {
    const { id, m } = this.mesure();
    this.armee.chasser = id === "bande1" || ["attaque_detruite", "raids_chasses", "camp_vide", "piege", "garder_landes", "reprendre_racine", "nuit_morts", "visions", "bandes_detruites", "survivre_lune", "aucune_case_isolee", "reprendre", "ennemis_elimines"].includes(m.type ?? "");
    if (m.type === "camp_nuit" && !this.p.jeu().bataille.bandes.some((b) => b.pv > 0 && b.cible !== undefined && b.cible === this.p.jeu().camp?.region)) this.armee.chasser = true;
    this.attendre = !!this.profil.immobile && (id === "tenir" || id === "reserve80" || m.type === "survivre_lune");
    this.armee.casanier = !!this.profil.casanier && (id === "tenir" || id === "reserve80" || m.type === "tenir_lune" || m.type === "bandes_detruites" || m.type === "survivre_lune");
    this.armee.nids = m.type === "purifier" ? m.regions ?? [] : [];
    const esc = this.p.jeu().escorte;
    this.armee.escorter = m.type === "escorte" && esc && !esc.finie && esc.repart === undefined ? regionDevant(esc) : null;
    this.armee.ponts = m.type === "tenir_ponts" ? (this.p.jeu().ponts?.ponts ?? []).filter((x) => !x.passe).map((x) => x.region) : [];
    const J = this.p.jeu(), F = J.feux_corvaux, P = J.premierMalade;
    this.armee.insister = m.type === "partage" || m.type === "cloche" || m.type === "foule";
    this.armee.pousser = m.type === "marche" ? (this.p.animes().etat.pousser ?? []).slice(0, 1) : m.type === "feux" && F && m.cotes ? [m.cotes[F.cote]]
      : m.type === "deplacer" ? [this.p.animes().etat.aGarder].filter((r): r is number => r !== undefined)
      : m.type === "cloche" ? this.p.ecouter()
      : m.type === "lepreux" ? [...(this.p.animes().etat.aAccompagner ?? []), ...(J.lepreux?.groupes ?? []).flatMap((g) => (g.region !== undefined && m.mefiantes?.includes(g.region) ? [g.region] : []))].slice(0, Math.max(1, J.escouades.length))
      : m.type === "foule" ? this.p.animes().etat.aBarrer ?? []
      : m.type === "partage" ? (this.p.animes().etat.hameaux ?? []).slice(0, 1)
      : m.type === "camp_nuit" && J.camp?.region !== undefined && !(J.camp.sorties > 0 && !J.bataille.bandes.some((b) => b.pv > 0 && J.camp!.bandes.includes(b.id) && b.cible === J.camp!.region)) ? [J.camp.region]
      : m.type === "sacrifice" && J.sacrifice?.finie ? [J.sacrifice.region]
      : m.type === "premier_malade" && P && !P.trouve ? (P.entendus.length < 3 ? m.temoins!.filter((_, i) => !P.entendus.includes(i)) : [P.cachette]) : [];
    this.armee.familles = m.type === "familles" ? (this.p.animes().etat.familles ?? []) : [];
    this.armee.piege = m.type === "piege" && (m as { depuis?: number }).depuis !== undefined ? { region: m.region!, depuis: (m as { depuis?: number }).depuis! } : null;
    this.armee.passage = this.dom.passage();
    this.armee.poster = m.type === "escouade_postee";
  }

  /** D441 : ferme la route annoncée quand elle touche la citadelle, en rouvrant au besoin la plus ancienne loin du mal. */
  private fermerRoutes(): void {
    const e = this.p.jeu().routesMal, map = this.p.map(), jour = this.p.horloge().jour;
    if (!e || e.finie) return;
    const toucher = (a: number, b: number): void => this.p.toucher((map.fiches[a].x + map.fiches[b].x) / 2, (map.fiches[a].y + map.fiches[b].y) / 2);
    for (const t of e.tetes) {
      if (t.vers !== map.citadelle || t.arrive - jour > 5) continue;
      if (e.fermees.length >= 3) {
        const mures = e.fermees.filter((f) => jour >= f.jour + 6), f = mures.find((x) => !e.tetes.some((y) => y.region === x.a || y.region === x.b)) ?? mures[0];
        if (!f) return;
        toucher(f.a, f.b);
      }
      toucher(t.region, t.vers);
      return;
    }
  }
  /** D465 : où installer le village : la région la plus proche de la citadelle, pour la garder. */
  private installer(): (Envie | null)[] {
    const map = this.p.map(), loin = (r: number): number => Math.hypot(map.fiches[r].x - map.fiches[map.citadelle].x, map.fiches[r].y - map.fiches[map.citadelle].y);
    return (this.p.animes().etat.places ?? []).sort((a, b) => loin(a) - loin(b)).slice(0, 1).map((id) => {
      const c = this.p.choixPour(id).find((x) => x.nom === "Installer le village ici" && !x.bloque);
      return c ? { nom: `${c.nom} ${id}`, prix: c.prix, garder: true, faire: () => { c.valider(); return true; } } : null;
    });
  }
  /** D441 : un groupe de lépreux par région malade ; les méfiantes une à la fois, pour pouvoir les garder. */
  private envoyerLepreux(): (Envie | null)[] {
    const mefiantes = this.mesure().m.mefiantes ?? [], j = this.p.jeu(), prises = (j.lepreux?.groupes ?? []).filter((g) => g.region !== undefined && mefiantes.includes(g.region)).length;
    return (this.p.animes().etat.aSoigner ?? []).filter((r) => !mefiantes.includes(r) || prises < Math.max(1, j.escouades.length)).slice(0, 1).map((id) => {
      const c = this.p.choixPour(id).find((x) => x.nom === "Envoyer des lépreux" && !x.bloque);
      return c ? { nom: `${c.nom} ${id}`, prix: c.prix, garder: true, faire: () => { c.valider(); return true; } } : null;
    });
  }
  /** D441 : la région à rendre à la lande : plutôt celle dont il se passe le mieux ; puis l'Herboristerie. */
  private sacrifier(): (Envie | null)[] {
    const s = this.p.jeu().sacrifice, e = this.p.animes().etat, map = this.p.map();
    const bouton = (id: number, picto: string): Envie | null => {
      const c = this.p.choixPour(id).find((x) => x.picto === picto && !x.bloque);
      return c ? { nom: `${c.nom} ${id}`, prix: c.prix, garder: true, faire: () => { c.valider(); return true; } } : null;
    };
    if (s) return [s.finie ? bouton(s.region, "herboristerie") : null];
    const note = (id: number): number => ["bois", "pre"].includes(map.fiches[id].biome) ? 1 : 0;
    return (e.aRendre ?? []).sort((a, b) => note(a) - note(b) || a - b).slice(0, 1).map((id) => bouton(id, "mandragore"));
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

  /** « Purifiez d'abord » : il faut une escouade, et l'âge qui permet d'en lever une. */
  private pouvoirPurifier(r: number): Envie | null {
    const jeu = this.p.jeu(), map = this.p.map();
    if (map.hidden.has(r) || !this.p.choixRevendiquer(r).bloque || jeu.escouadesPrevues()) return null;
    return jeu.maxEscouades() ? this.dom.escouade(true) : this.dom.recherche(`age${jeu.age + 1}`, true);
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
    const mal = this.mal.versObjectif(m);
    if (mal) return mal;
    if (/^explore\d/.test(id)) return [d.explorerUne(true)];
    if (id === "champs1") return [d.produire("nourriture", true, ["nourriture"])];
    if (id === "scierie" || id === "briqueterie" || (t === "construit" && m.id && m.id in BATIMENT_DE)) {
      const k = BATIMENT_DE[t === "construit" ? m.id! : id];
      return [d.produit(k) || !d.enChantier(k) ? d.produire(k, true) : null];
    }
    if (t === "construit" && m.id === "brasero") return [d.brasero(true) ?? d.annexerUne(true) ?? d.explorerUne(true)];
    if (/^maisons\d/.test(id)) return [d.maisons(true)];
    if (id === "depot_vivres" || (t === "batiment" && m.id !== "maisons")) {
      const k = (m.id ?? "depot_nourriture").replace("depot_", "");
      const e = d.reserve(k, true);
      return [e && d.financer(e.prix, true), e];
    }
    if (t === "stock" || t === "garder" || id === "stock30") {
      const but = m.ressources ?? (m.ressource ? { [m.ressource]: m.but ?? 1 } : { nourriture: 25, bois: 25 });
      const out: (Envie | null)[] = [];
      for (const [r, v] of Object.entries(but)) {
        const k = r as Stock, cle = `${id}:${r}`;
        if (jeu.stocks[k] >= v) this.acquis.add(cle);
        // le 25 et 25 de la première mission doit être tenu en même temps, les autres stocks restent acquis
        if (this.acquis.has(cle) && id !== "stock30" && t !== "garder") continue;
        if (k === "nourriture" || k === "bois") {
          if (jeu.capacite(k) < v) out.push(d.reserve(k, true));
          const solde = jeu.production()[k] - jeu.consommation()[k];
          if (jeu.stocks[k] < v && !d.enChantier(k) && (solde <= 0 || (v - jeu.stocks[k]) / solde > (this.profil.calcul ? 2 : 5))) out.push(d.produire(k, true));
        } else if (r !== "or") out.push(d.reunir(k, v, true)); // l'or ne se bâtit pas : il s'épargne
        // D295 : une échéance courte (remplir la réserve avant la Lune Noire) : on prospecte, comme le ferait un joueur
        if (id === "reserve80" && jeu.stocks[k] < v) out.push(d.prospecter(k, true), d.produire(k, true));
        out.push(this.epargner({ [k]: v }));
      }
      return out;
    }
    if (t === "familles") {
      const map = this.p.map(), l = this.p.animes().etat.familles ?? [];
      return [jeu.escouades.length ? null : d.escouade(true), ...l.filter((r) => map.hidden.has(r)).map((r) => d.versCase(r, false, true))];
    }
    if (t === "visions" || t === "marche" || t === "feux" || t === "premier_malade") return [jeu.escouades.length ? null : d.escouade(true)];
    if (t === "foule") return [jeu.escouades.length ? null : d.escouade(true)];
    if (t === "lepreux") return [jeu.escouades.length ? null : d.escouade(true), ...this.envoyerLepreux()];
    if (t === "recolte") return [jeu.escouades.length ? null : d.escouade(true)];
    if (t === "routes_mal") { this.fermerRoutes(); return []; }
    if (t === "sacrifice") return this.sacrifier();
    if (t === "deplacer" && jeu.demenagement?.vers === undefined) return this.installer();
    if (t === "tenir_ponts") return [jeu.escouades.length < 2 ? d.escouade(true) : null];
    if (t === "piste") {
      // D441 : vers une région voisine d'une trace fraîche d'abord, comme le dit l'étiquette
      const map = this.p.map(), pas = jeu.piste?.pas ?? {}, note = (r: number): number => Object.entries(pas).filter(([a]) => map.voisinsTerre(Number(a)).includes(r)).reduce((s, [, n]) => s + (n <= 1 ? -2 : 1), 0);
      return (m.regions ?? []).filter((r) => map.hidden.has(r)).sort((a, b) => note(a) - note(b) || a - b).map((r) => d.versCase(r, false, true));
    }
    if (t === "lieu" && m.region !== undefined) return [d.versCase(m.region, false, true)];
    if (t === "possede" && m.region !== undefined) return [this.pouvoirPurifier(m.region), d.versCase(m.region, true, true)];
    if (t === "possede_tous") {
      const map = this.p.map(), l = (m.regions ?? []).filter((r) => !d.possede(r)).sort((a, b) => map.anneau(a) - map.anneau(b));
      return l.map((r) => d.versCase(r, true, true));
    }
    if (t === "tour") {
      const l = (sc as { lieu_final?: { x: number; y: number } }).lieu_final;
      const r = l ? this.p.regionDe(l.x, l.y) : null;
      return [r === null ? d.explorerUne(true) : d.versCase(r, false, true) ?? d.explorerUne(true)];
    }
    if (/^reg\d/.test(id)) return [d.annexerUne(true) ?? d.explorerUne(true)];
    if (t === "population") {
      const pleines = jeu.stocks.population >= jeu.logement() - 2;
      return [pleines ? d.maisons(true) : null, d.annexerUne(true) ?? d.explorerUne(true)];
    }
    if (/^age\d/.test(id) || t === "age") return [d.recherche(`age${jeu.age + 1}`, true)];
    if (t === "recherche" && m.id) return [d.recherche(m.id, true)];
    if (t === "explore_ressource" && m.ressource) return [d.reperer(m.ressource as Stock, true)];
    if (t === "construit" && (m.id === "pecheurs" || m.id === "elevage")) return [d.produire("nourriture", true, [m.id === "pecheurs" ? "peche" : "elevage"])];
    if (t === "batiment" && m.id === "maisons") return [d.maisons(true)];
    if (id === "escouade" || t === "escouades") return [d.escouade(true)];
    if (t === "impots_leves") return [d.taxe()];
    if (t === "etages" && m.region !== undefined) {
      if (!d.possede(m.region)) return [d.versCase(m.region, true, true)];
      const c = d.roue(m.region).find((x) => x.nom === "Élever un étage");
      return c && !c.bloque ? [d.financer(c.prix, true), { nom: "élever un étage", prix: c.prix, garder: true, faire: () => { c.valider(); return true; } }] : [];
    }
    if (t === "dette") return [d.annexerUne(false), this.epargner({ or: 14 })];
    if (t === "renover_lieu" && m.region !== undefined) {
      if (!d.possede(m.region)) return [d.versCase(m.region, true, true)];
      const prix = m.prix ?? {};
      const c = d.roue(m.region).find((x) => x.nom === "Rénover");
      return [d.financer(prix, true), c && !c.bloque ? { nom: "rénover la tour", prix, garder: true, faire: () => { c.valider(); return true; } } : null];
    }
    if (t === "peur_sous") return [d.brasero(true), d.explorerUne(true), d.annexerUne(true)];
    // une région coupée : le chevron montre au joueur la prochaine région à prendre sur la route, le robot la vise aussi
    if (t === "aucune_case_isolee") {
      const maillon = this.p.animes().etat.maillon;
      return [jeu.escouades.length ? null : d.escouade(true), maillon === undefined ? null : d.versCase(maillon, true, true)];
    }
    // la bande tient un lieu nommé encore dans la brume : l'explorer d'abord, comme le montre le chevron
    const repaire = t === "attaque_detruite" && m.attaque ? this.p.animes().etat.lieuAttaque?.(m.attaque) : undefined;
    if (repaire !== undefined && this.p.map().hidden.has(repaire)) return [jeu.escouades.length ? null : d.escouade(true), d.versCase(repaire, false, true)];
    if (this.armee.chasser || this.armee.poster || t === "escorte") return [jeu.escouades.length ? null : d.escouade(true)];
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

  /** Prix de l'objectif en cours et des `n` suivants. */
  private prixAVenir(n: number): Prix[] {
    const i = this.p.jeu().objectif, out: Prix[] = [];
    for (let k = i; k <= i + n && k < this.p.objectifs().length; k++) if (!this.tenu(k)) out.push(this.dom.prixDe(this.mesure(k).m as Parameters<Domaine["prixDe"]>[0]));
    return out;
  }

  /** Les envies du jour, pesées (choix.ts), de la plus lourde à la plus légère. */
  private envies(): Pesee[] {
    const jeu = this.p.jeu(), dev = this.p.dev(), d = this.dom, jour = this.p.horloge().jour;
    const out: (Pesee | null)[] = [];
    const mettre = (poids: number, ...l: (Envie | null)[]): void => { l.forEach((e, i) => { if (e) out.push({ ...e, poids: poids - i * 0.01 }); }); };
    // tout ce qui reste à payer dans la partie, et ce qu'il faut préparer tout de suite
    const plan = this.balance.plan(this.prixAVenir(99)), proche = this.balance.plan(this.prixAVenir(this.profil.avance));
    const peur = dev.actif("peur") ? jeu.peur : 0;
    // l'affaire du losange : garder de quoi payer la bonne réponse
    const ev = this.fen.enAttente();
    if (ev) {
      const o = ev.o[this.fen.meilleure(ev, false)];
      mettre(POIDS.affaire, this.fen.payable(o) ? { nom: "ouvrir l'affaire", prix: coutDe(o) as Prix, faire: () => { this.p.ouvrirAlerte(); return true; } } : this.epargner(coutDe(o) as Prix));
    }
    // D119 : la pastille violette d'un lieu secret, dès que la bonne réponse est payable
    for (const x of this.p.secrets()) {
      const e = this.p.evenements().find((y) => y.id === x.id), o = e?.o[this.fen.meilleure(e, false)];
      if (o && this.fen.payable(o)) mettre(POIDS.affaire, { nom: "ouvrir un lieu secret", prix: coutDe(o) as Prix, faire: () => { this.p.ouvrirSecret(x.id); return true; } });
    }
    // une lune de sang est annoncée sur la frise : on n'y répond bien qu'en payant
    const lune = dev.actif("peur") ? prochaineLuneDeSang(jour) : null;
    if (lune !== null && lune - jour < 25) mettre(POIDS.lune, this.epargner({ bois: 8, or: 6 }));
    // la faim et le froid : plus le manque est proche, plus il pèse
    const vivres = d.prevoir("nourriture"), bois = d.prevoir("bois");
    for (const k of ["nourriture", "bois"] as const) {
      let mois = 1;
      while (mois <= this.profil.prevoyance && d.prevoir(k, mois).bas >= 3) mois++;
      if (mois > this.profil.prevoyance) continue;
      const x = d.prevoir(k), poids = mois <= this.profil.urgence ? POIDS.survie - 2 * mois : POIDS.suivant - 2 * (mois - this.profil.urgence);
      mettre(poids, x.sansLimite >= 3 ? d.reserve(k, true) : null, d.enChantier(k) ? null : d.produire(k, true));
    }
    // le bois sert à tout : il en faut un peu plus que les feux n'en brûlent
    if (bois.solde < 3 && !d.enChantier("bois") && !jeu.sansHiver) {
      // plus de forêt à portée (derrière une carrière qu'on ne prend pas encore) : on achète du bois au lieu d'attendre des mois
      const e = d.produire("bois", true);
      mettre(POIDS.objectif + (e ? -1 : 1), e ?? (jeu.stocks.bois < 10 ? d.prospecter("bois") : null));
    }
    // la Peur
    if (peur >= 20) mettre(this.balance.peur(peur), d.brasero(peur >= 45));
    // campagne 2 : une région infectée se soigne avant tout le reste
    mettre(POIDS.survie, ...(this.mesure().m.type === "lepreux" ? [] : this.mal.soins()));
    if (jeu.maladie?.maisonAbimee) mettre(POIDS.objectif, ...this.mal.maison());
    if (Object.keys(jeu.maladie?.infectees ?? {}).some((k) => d.possede(Number(k)))) mettre(POIDS.survie - 3, ...this.mal.cueillir(1));
    // une région en ruine se répare vite, une région abîmée quand on en a les moyens
    const ruine = Object.values(jeu.abimees ?? {}).some((x) => x.etat === "ruine");
    if (jeu.abimees) {
      // une réparation que l'on peut payer passe devant l'objectif ; sinon on n'arrête pas tout pendant des mois pour l'économiser
      const r = d.reparer(), payable = !!r && STOCKS.every((k) => jeu.stocks[k] >= (r.prix[k] ?? 0));
      mettre(ruine ? (payable ? POIDS.objectif + 2 : POIDS.suivant) : POIDS.fonds + 1, r);
    }
    // la défense : les troupes qui approchent, contre celles qu'on a
    const menace = this.armee.menace();
    if (dev.actif("escouade") && jeu.escouadesPrevues() < jeu.maxEscouades()) {
      const seul = !jeu.escouadesPrevues();
      if (menace > 0 && seul) mettre(POIDS.defense, d.escouade(true));
      else if (dev.actif("attaques") && vivres.bas >= 6 && jeu.stocks.population > 9) mettre(POIDS.fonds + 1 + 4 * Math.min(4, menace), d.escouade());
    }
    // des Soldats valent deux fois et demie des Miliciens : ils pèsent autant que les troupes d'en face
    if (jeu.age >= 3 && jeu.rangMilitaire < 1 && jeu.escouades.length) mettre(POIDS.preparer - 8 + 4 * Math.min(4, this.armee.pire), d.recherche("troupes2", true));
    if (jeu.stocks.population > jeu.logement()) mettre(POIDS.defense, d.maisons(true));
    // des Maisons presque pleines freinent tout : habitants, impôt et loyers
    const pleines = jeu.stocks.population >= jeu.logement() - 3 && vivres.bas >= 3 ? d.maisons(true) : null;
    if (pleines) {
      out.push(this.balance.placement(pleines, 4.5, plan));
      const rare = d.financer(Object.fromEntries(RARES.map((k) => [k, pleines.prix[k] ?? 0])) as Prix);
      if (rare) out.push(this.balance.placement({ ...rare, prix: { or: d.valeur(pleines.prix) } }, 4.5, plan) && { ...rare, garder: true, poids: POIDS.preparer });
    }
    // D415 : à l'âge IV, des Maisons pleines font chercher Urbanisme II (en briques) ; pas plus tôt, l'or manquerait au chapitre 3
    if (pleines && jeu.age >= 4) mettre(POIDS.fonds + 2, d.recherche("urbanisme2"));
    // D461 / D467 : briques pleines = améliorer toute une ligne de production (une recherche pour tous ses bâtiments)
    // … mais jamais quand l'objectif en cours attend une recherche ou un âge : une seule recherche à la fois (libre 28, contrôle D466)
    const objR = this.mesure();
    if (jeu.age >= 3 && objR.m.type !== "age" && objR.m.type !== "recherche" && !/^age\d/.test(objR.id) && jeu.stocks.argile >= jeu.capacite("argile") - 1)
      for (const id of ["champs2", "bucheron2", "elevage2", "argiliere2", "peche2", "champs3", "bucheron3", "elevage3", "argiliere3", "peche3"]) mettre(POIDS.fonds + 2, d.recherche(id));
    // rouvrir la route d'une case coupée, puis l'objectif ; s'il attend, prendre de l'avance sur les suivants
    if (this.armee.passage !== null) mettre(POIDS.passage, this.pouvoirPurifier(this.armee.passage), d.versCase(this.armee.passage, true, true));
    for (let i = jeu.objectif, n = 0; n <= this.profil.avance && i < this.p.objectifs().length; i++, n++) {
      const e = this.versObjectif(i).filter((x) => x !== null);
      mettre(n === 0 ? POIDS.objectif : POIDS.suivant - 3 * n, ...e);
    }
    // préparer les matières rares du plan pendant qu'on fait le reste
    if (this.profil.calcul) for (const k of RARES) {
      const v = Math.min(proche.prix[k] ?? 0, jeu.capacite(k));
      if (v > jeu.stocks[k]) mettre(POIDS.preparer, d.reunir(k, v, true));
    }
    // le fonds de roulement : deux mois de feux et de repas ne se dépensent pas en confort
    const conso = jeu.consommation();
    mettre(POIDS.fonds, this.epargner({ bois: 2 * conso.bois, nourriture: conso.nourriture }));
    // les terres : elles rapportent tous les mois
    const terre = d.annexerUne();
    const vise = /^revendiquer (\d+)$/.exec(terre?.nom ?? "");
    // chaque terre prise renforce les Miliciens : près de la limite, on s'arrête
    const miliciens = dev.actif("influence") && !this.profil.imprudent ? jeu.influence.miliciens : 0;
    if (terre && vise && miliciens < 78) out.push(this.balance.placement(terre, d.gainCase(Number(vise[1])) * (miliciens > 60 ? 0.5 : 1), plan));
    if (jeu.stocks.or >= 25 || !terre) mettre(POIDS.confort + 4, d.explorerUne());
    if (jeu.stocks.or >= 30) {
      if (vivres.solde < 5) mettre(POIDS.confort + 3, d.produire("nourriture"));
      if (bois.solde < 3) mettre(POIDS.confort + 3, d.produire("bois"));
    }
    return this.balance.ranger(out);
  }

  private depenser(): void {
    const jeu = this.p.jeu();
    for (let g = 0; g < this.profil.gestes; g++) {
      const dispo = { ...jeu.stocks };
      let fait = false;
      this.manques.clear();
      const liste = this.envies();
      this.expliquer(liste);
      for (const e of liste) {
        const payable = STOCKS.every((k) => (e.prix[k] ?? 0) <= 0 || (e.prix[k] ?? 0) <= dispo[k]);
        if (payable && e.nom !== "épargne" && e.faire()) {
          this.noter(e.nom);
          const vise = /^(?:explorer|revendiquer) (\d+)$/.exec(e.nom);
          if (vise && !this.dom.occupee(Number(vise[1]))) this.controle.signaler("geste_sans_effet", e.nom, `Le bouton « ${e.nom.split(" ")[0]} » de la case ${vise[1]} est actif, mais rien ne commence.`, Number(vise[1]));
          fait = true;
          break;
        }
        if (!e.garder) continue;
        // il manque des briques, de la pierre ou du fer : l'or ne dort pas en attendant, seule la matière est gardée
        const rare = this.profil.calcul && RARES.some((k) => (e.prix[k] ?? 0) > jeu.stocks[k]);
        for (const k of STOCKS) {
          if (rare && !RARES.includes(k)) continue;
          dispo[k] -= e.prix[k] ?? 0;
          if (dispo[k] < 0) this.manques.add(k);
        }
      }
      if (!fait || this.p.evenement()?.ouvert) return;
    }
  }

  /** Dans le journal, une fois par mois : ses trois envies les plus lourdes. */
  private expliquer(l: Pesee[]): void {
    const m = Math.floor(this.p.horloge().jour / 30);
    if (m === this.moisExplique) return;
    this.moisExplique = m;
    this.journal.push(`j${Math.round(this.p.horloge().jour - this.p.jeu().debutPartie)}    pèse : ${l.slice(0, 5).map((e) => `${e.nom} ${Math.round(e.poids)} (${Object.entries(e.prix).map(([k, v]) => `${v} ${k}`).join(", ")})`).join(" ; ")}`);
  }

  bilan(): Bilan {
    const jeu = this.p.jeu(), n = this.p.objectifs().length, fin = this.p.menu()?.fin as { victoire?: boolean; cause?: string } | undefined;
    const etapes = Object.fromEntries(Object.entries(jeu.objFin).map(([k, v]) => [k, Math.round(v - jeu.debutPartie)]));
    return {
      scenario: this.p.sc().id, graine: this.graine, profil: this.profil.nom,
      issue: jeu.victoire ? "victoire" : fin ? "défaite" : "pas fini", cause: jeu.victoire ? null : fin?.cause ?? null,
      jours: Math.round(this.p.horloge().jour - jeu.debutPartie), objectif: Math.min(n, jeu.objectif), objectifs: n,
      bloque: jeu.victoire ? null : this.p.objectifs()[jeu.objectif]?.id ?? null,
      peur: Math.round(jeu.peur), peurMax: Math.round(this.peurMax), population: Math.floor(jeu.stocks.population), morts: jeu.mortsMission, mal: jeu.maladie ? { ...this.controle.mal } : undefined,
      terres: jeu.casesPossedees, variateurs: jeu.variateurs, escouadesPerdues: this.escPerdues, gestes: this.gestes, etapes,
      causesPeur: Object.fromEntries(jeu.causesPeur().map((x) => [x.cause, Math.round(x.v)])),
      avantObj3: this.resume(0), apresObj3: this.resume(1), clergeMax: Math.round(this.clergeMax), contact: { premier: this.premierContact, calmeMax: this.calmeMax, marcheMaxAvant3: this.marcheMax },
      menace: Object.fromEntries(Object.entries(this.menace).map(([k, v]) => [k, { jours: v.jours, bandes: v.bandes.size, calme: v.calme }])),
      premierContact: this.controle.rythme.premier, calmeMax: this.controle.rythme.calmeMax,
      etoiles: this.etoiles(),
      frustration: this.mesures.bilan(), minutes: this.chrono.bilan(), factions: Object.fromEntries(Object.entries(jeu.influence).map(([k, v]) => [k, Math.round(v)])),
    };
  }

  private etoiles(): NonNullable<Bilan["etoiles"]> {
    const jeu = this.p.jeu();
    const jours = this.p.horloge().jour - jeu.debutPartie;
    const reference = joursReference(jeu.mode ?? "campagne", jeu.mission ?? 1, this.p.objectifs().map((o) => o.id));
    const imposes = jeu.mortsImposes ?? 0, morts = jeu.mortsEtoiles;
    const sabliers = Object.keys(jeu.impatience ?? {}).length;
    return { n: etoilesFin(jours, jeu.peur, morts, sabliers, reference), jours: Math.round(jours), reference: Math.round(reference), peur: Math.round(jeu.peur), morts, imposes, sabliers, causes: { ...(jeu.causesMorts ?? {}) } };
  }

  private resume(i: number): { bandesMax: number; cranesMax: number; cranesMoy: number } {
    const c = [...this.stats[i].cranes.values()];
    return { bandesMax: this.stats[i].bandesMax, cranesMax: c.length ? Math.max(...c) : 0, cranesMoy: c.length ? Math.round((c.reduce((a, b) => a + b, 0) / c.length) * 10) / 10 : 0 };
  }

  etat(): string {
    const j = this.p.jeu(), s = j.stocks, i = j.influence;
    const m = j.maladie, mal = m ? ` | remèdes ${m.remedes} (${m.produits} faits) malades ${Object.keys(m.infectees).join(",") || "0"} landes ${Object.entries(m.landes).map(([l, n]) => `${l}:${n}${m.cueillettes[Number(l)] ? "H" : ""}${this.p.ennemiSur(Number(l)) ? "!" : ""}`).join(" ")}` : "";
    return `or ${Math.round(s.or)} pop ${Math.round(s.population)}/${j.logement()} nour ${Math.round(s.nourriture)} bois ${Math.round(s.bois)} bri ${s.argile} pie ${s.pierre} fer ${s.fer} | Peur ${Math.round(j.peur)} factions ${Math.round(i.aristocrates)}/${Math.round(i.miliciens)}/${Math.round(i.clerge)} | cases ${j.casesPossedees} esc ${j.escouades.length} bandes ${j.bataille.bandes.length} | ${this.p.objectifs()[j.objectif]?.id}${mal}`;
  }
}

export function installerRobot(p: Prises): void {
  let c: Cerveau | null = null;
  (window as unknown as { robot: object }).robot = {
    /** D420 : `bruit` ajoute de petites hésitations au même joueur, pour rejouer une partie perdue sans la répéter à l'identique. */
    preparer: (profil: string, graine: number, bruit = 0) => {
      const pr = PROFILS[profil] ?? PROFILS.habile;
      c = new Cerveau(p, { ...pr, bruit: Math.max(pr.bruit ?? 0, bruit) }, graine);
    },
    image: () => c?.image(),
    fini: () => !!c?.fini,
    jour: () => p.horloge().jour - p.jeu().debutPartie,
    bilan: () => c?.bilan(),
    etat: () => c?.etat(),
    journal: () => c?.journal ?? [],
    defauts: () => [...(c?.controle.defauts.values() ?? [])],
    trameDe: (g: number) => p.trameDe(g),
    ileDe: (g: number) => p.ileDe(g),
    /** `n` graines de chaque intrigue libre, à partir de `debut` : une intrigue ajoutée au jeu est contrôlée d'office. */
    intrigues: (debut: number, n: number) => {
      const par = new Map<string, number[]>();
      for (let g = debut; g < debut + 400; g++) {
        const t = p.trameDe(g), l = par.get(t) ?? [];
        if (l.length < n) par.set(t, [...l, g]);
      }
      return [...par.values()].flat();
    },
    /** Entoure la case en cause sur la photo ; rien ne bouge dans le jeu, pour que la partie reste la même. */
    entourer: (id: number | null) => {
      document.getElementById("rond-robot")?.remove();
      if (id === null || !p.map().fiches[id]) return;
      const [x, y] = p.centreEcran(id), r = document.createElement("div");
      r.id = "rond-robot";
      r.style.cssText = `position:fixed;left:${x - 34}px;top:${y - 34}px;width:68px;height:68px;border:3px solid #ff3b30;border-radius:50%;z-index:99999;pointer-events:none;box-sizing:border-box`;
      document.body.appendChild(r);
    },
    prises: p,
  };
}
