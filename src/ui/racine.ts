/**
 * Campagne 2, « La racine » (D441) : le panneau de la récolte de nuit, les routes à fermer sur la carte, et la région que
 * le joueur rend à la lande. Les règles sont dans src/core/recolte.ts et src/core/routes_mal.ts.
 */
import { tr } from "../i18n/i18n";
import { ROUTES_MAL, SACRIFICE } from "../data/racine";
import { arracher, cranesReveilles, finirNuit, nuitDe, nuitTombe, peutArracher, peutArreter, recolteFinie, recolteNeuve } from "../core/recolte";
import { avancerRoutes, basculerRoute, reculer, routesNeuves, routesVues, type ContexteRoutes } from "../core/routes_mal";
import { dessinerRoutesMal } from "../render/routes_mal";
import type { Jeu } from "../core/jeu";
import type { Camera } from "./camera";
import type { Maladie } from "./maladie";
import type { Choix } from "./radial";

export interface MesureRacine { type?: string; but?: number; regions?: number[]; entrees?: number[] }
export interface OutilsRacine {
  jeu: () => Jeu;
  jour: () => number;
  /** Objectif en cours, avec sa mesure. */
  objectif: () => { id: string; mesure?: MesureRacine } | undefined;
  carte: () => { citadelle: number; fiches: { x: number; y: number; biome: string }[]; hidden: Set<number>; fermees: Set<number>; statuts: Map<number, string>; batiments: Map<number, unknown>; voisinsTerre(id: number): number[]; caseDEau(id: number): boolean; setHidden(id: number, v: boolean): void; setStatut(id: number, s: null): void; centreEcran(id: number, cam: Camera): [number, number] };
  cam: () => Camera;
  maladie: Maladie;
  /** Une autre fenêtre est ouverte : la nuit attend. */
  prise: () => boolean;
  bloquer: (oui: boolean) => void;
  /** Des squelettes sortent de cette région ; rend l'identifiant de la bande. */
  sortir: (region: number, cranes: number) => number;
  /** Une bande sort de la lande la plus loin et marche sur cette région. */
  assaillir: (region: number, cranes: number, famille: "morts" | "brigands") => number;
  debout: (bande: number) => boolean;
  ennemi: (region: number) => boolean;
  effrayer: (n: number) => void;
  mourir: () => void;
  notifier: (genre: "alerte" | "info", titre: string, texte: string) => void;
  sonner: (nom: "alarme" | "revendication" | "ui_clic" | "action_impossible") => void;
}

/** Le panneau du bas, partagé avec « La route du seigle ». */
export function poserStylePanneau(): void {
  if (document.getElementById("rec-css")) return;
  const s = document.createElement("style");
  s.id = "rec-css"; s.textContent = CSS;
  document.head.append(s);
}
const CSS = `.rec{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:24;box-sizing:border-box;width:min(620px,calc(100vw - 24px));padding:12px 16px 14px;background:rgba(30,22,14,.95);border:2px solid #c9a24a;border-radius:10px;color:#f3ead2;font-family:Georgia,serif;font-size:17px}
.rec .ti{display:flex;justify-content:space-between;gap:12px;font-size:19px}.rec .no{margin:2px 0 8px;color:#d8cba8;font-size:16px}
.rec .ca{display:grid;grid-template-columns:repeat(5,1fr);border:1px solid #c9a24a}.rec .ca div{padding:6px 2px;text-align:center;border-left:1px solid #c9a24a}.rec .ca div:first-child{border-left:0}
.rec .ca b{display:block;font-size:22px}.rec .ca span{font-size:15px;color:#d8cba8}.rec .ca .cr{color:#ff9c7c}.rec .ca .fa{background:#6b5426}.rec .ca .ici{box-shadow:inset 0 0 0 3px #ffe08a}
.rec .bo{display:flex;gap:12px;margin-top:10px}.rec button{flex:1;min-height:48px;border:2px solid #c9a24a;border-radius:8px;background:#3a2c18;color:#f8f0da;font:inherit;cursor:pointer}.rec button:disabled{opacity:.5;cursor:default}
.sgl .bo{align-items:stretch}.sgl button{padding:8px 10px}.sgl button b{display:block;font-size:18px}.sgl button span{display:block;margin-top:3px;font-size:15px;line-height:1.25;color:#d8cba8}`;

export class Racine {
  private panneau: HTMLDivElement | null = null;
  constructor(private o: OutilsRacine) {}

  private mesure(type: string): { id: string; m: MesureRacine } | undefined {
    const ob = this.o.objectif();
    return ob?.mesure?.type === type ? { id: ob.id, m: ob.mesure } : undefined;
  }
  /** Pendant la récolte, aucune bande ne vient au hasard : seulement celles que le cri réveille. */
  calme(): boolean { return !!this.mesure("recolte"); }
  nuit(): boolean { return !!this.panneau; }

  jourJour(): void {
    this.recolte();
    this.routes();
    this.sacrifice();
  }

  // --- la récolte de nuit -------------------------------------------------------------------------------------------

  private recolte(): void {
    const x = this.mesure("recolte"), j = this.o.jeu(), jour = this.o.jour();
    if (!x) { if (this.panneau) this.fermer(); return; }
    const but = x.m.but ?? 9;
    if (j.recolte?.objectif !== x.id) j.recolte = recolteNeuve(x.id, jour, () => j.alea());
    const e = j.recolte;
    if (!e.ouverte && nuitTombe(e, jour, but, this.o.debout) && !this.o.prise()) e.ouverte = true;
    if (e.ouverte && !this.panneau && !this.o.prise()) this.ouvrir();
  }
  private ouvrir(): void {
    poserStylePanneau();
    this.panneau = document.createElement("div");
    this.panneau.className = "rec";
    document.body.append(this.panneau);
    this.o.bloquer(true);
    const l = this.mesure("recolte")?.m.regions?.[0], f = l === undefined ? undefined : this.o.carte().fiches[l], cam = this.o.cam();
    if (f) cam.focus(f.x, f.y, cam.zoom);
    this.peindre();
  }
  private fermer(): void { this.panneau?.remove(); this.panneau = null; this.o.bloquer(false); }
  private peindre(): void {
    const x = this.mesure("recolte"), e = this.o.jeu().recolte;
    if (!x || !e || !this.panneau) return;
    const but = x.m.but ?? 9, n = nuitDe(e), el = (tag: string, texte: string, classe = ""): HTMLElement => { const d = document.createElement(tag); d.textContent = texte; d.className = classe; return d; };
    const titre = el("div", "", "ti");
    titre.append(el("span", tr("Racines arrachées cette nuit")), el("span", `${tr("Nuit")} ${e.nuit + 1} / ${e.ordre.length} · ${e.racines} / ${but}`));
    const cases = el("div", "", "ca");
    n.cranes.forEach((c, i) => {
      const d = el("div", "", "");
      d.classList.toggle("fa", i < e.cetteNuit);
      d.classList.toggle("ici", i + 1 === e.cetteNuit);
      d.append(el("b", String(i + 1)), el("span", c ? `${c} ${tr(c > 1 ? "crânes" : "crâne")}` : tr("rien"), c ? "cr" : ""));
      cases.append(d);
    });
    const boutons = el("div", "", "bo"), encore = el("button", tr("Arracher encore une racine")) as HTMLButtonElement, stop = el("button", "") as HTMLButtonElement;
    encore.disabled = !peutArracher(e, but);
    stop.disabled = !peutArreter(e, but);
    stop.textContent = stop.disabled && e.cetteNuit ? tr("Pas encore assez pour finir à temps") : tr("Arrêter pour cette nuit");
    encore.onclick = () => this.encore(but);
    stop.onclick = () => this.arreter();
    boutons.append(encore, stop);
    this.panneau.replaceChildren(titre, el("div", `${tr(n.texte)} ${tr("Les crânes sont ceux qui se réveillent si vous arrêtez là.")}`, "no"), cases, boutons);
  }
  private encore(but: number): void {
    const j = this.o.jeu(), e = j.recolte;
    if (!e) return;
    if (arracher(e, but) && j.maladie) j.maladie.remedes++;
    this.o.sonner(cranesReveilles(e) ? "alarme" : "revendication");
    if (e.racines >= but) this.arreter(); else this.peindre();
  }
  private arreter(): void {
    const e = this.o.jeu().recolte, l = this.mesure("recolte")?.m.regions ?? [];
    if (!e) return;
    const bandes = finirNuit(e, this.o.jour());
    // chaque bande sort d'une autre lande : deux troupes ne se posent jamais l'une sur l'autre
    e.bandes = bandes.map((c, i) => this.o.sortir(l[i % l.length], c));
    this.fermer();
    if (bandes.length) { this.o.sonner("alarme"); this.o.notifier("alerte", tr("Le cri les a réveillés"), tr("Des squelettes sortent de la lande. Défendez vos terres.")); }
    else this.o.notifier("info", tr("Nuit tranquille"), tr("Aucun squelette n'a entendu la racine crier."));
  }

  // --- les routes à fermer ------------------------------------------------------------------------------------------

  private contexteRoutes(): ContexteRoutes {
    const c = this.o.carte();
    return { citadelle: c.citadelle, voisins: (r) => c.voisinsTerre(r).filter((v) => !c.caseDEau(v) && !c.fermees.has(v)) };
  }
  private actives() { const x = this.mesure("routes_mal"), e = this.o.jeu().routesMal; return x && e && e.objectif === x.id && !e.finie ? e : undefined; }
  private routes(): void {
    const x = this.mesure("routes_mal"), j = this.o.jeu(), jour = this.o.jour(), c = this.o.carte();
    if (!x?.m.entrees) { if (j.routesMal?.fermees.length) j.routesMal.fermees = []; return; }
    const arrive = (r: number): void => {
      if (!c.fermees.has(r)) c.setHidden(r, false);
      const malades = Object.keys(j.maladie?.infectees ?? {}).filter((k) => c.statuts.get(Number(k)) === "possede").length;
      if (c.statuts.get(r) === "possede" && malades < 2) this.o.maladie.infecterRegion(r);
    };
    if (j.routesMal?.objectif !== x.id) { j.routesMal = routesNeuves(x.id, x.m.entrees, jour); j.routesMal.tetes.forEach((t) => arrive(t.region)); }
    const e = j.routesMal;
    for (const t of e.tetes) if ((j.maladie?.soignees[t.region] ?? -1) > t.depuis) { reculer(e, t.region, jour); this.o.notifier("info", tr("Le mal recule"), tr("La région est guérie : il repart d'une région plus loin.")); }
    for (const f of avancerRoutes(e, jour, x.m.but ?? 40, this.contexteRoutes())) {
      if (f.type === "region") { arrive(f.region); continue; }
      if (f.type === "nouvelle") { arrive(f.region); this.o.sonner("alarme"); this.o.notifier("alerte", tr("Un autre malade"), tr("Le mal part aussi d'une autre région. Regardez la carte.")); continue; }
      this.o.mourir();
      this.o.effrayer(ROUTES_MAL.peur);
      this.o.sonner("alarme");
      this.o.notifier("alerte", tr("Le mal est entré dans la citadelle"), tr("Un habitant est mort, et vous perdez dix jours."));
    }
  }
  /** Un toucher sur une route montrée la ferme ou la rouvre ; rend vrai si une route était sous le doigt. */
  toucher(mx: number, my: number, rayon: number): boolean {
    const e = this.actives(), c = this.o.carte(), jour = this.o.jour();
    if (!e) return false;
    const milieu = (r: { a: number; b: number }): number => Math.hypot(mx - (c.fiches[r.a].x + c.fiches[r.b].x) / 2, my - (c.fiches[r.a].y + c.fiches[r.b].y) / 2);
    const r = routesVues(e, this.contexteRoutes()).sort((a, b) => milieu(a) - milieu(b))[0];
    if (!r || milieu(r) > rayon) return false;
    const loin = (id: number): number => Math.hypot(c.fiches[id].x - c.fiches[c.citadelle].x, c.fiches[id].y - c.fiches[c.citadelle].y);
    const fait = basculerRoute(e, r.a, r.b, jour, loin(r.a) > loin(r.b) ? r.a : r.b);
    this.o.sonner(fait === "fermee" ? "revendication" : fait === "ouverte" ? "ui_clic" : "action_impossible");
    if (fait === "trop") this.o.notifier("info", tr("Trois routes fermées"), tr("Rouvrez une route pour en fermer une autre."));
    if (fait === "tenue") this.o.notifier("info", tr("Route gardée"), tr("Elle rouvrira au plus tôt dans {n} jours.").replace("{n}", String(Math.ceil((r.fermee?.jour ?? jour) + ROUTES_MAL.tenue - jour))));
    return true;
  }
  dessiner(g: CanvasRenderingContext2D, t: number): void {
    const e = this.actives(), c = this.o.carte(), cam = this.o.cam(), jour = this.o.jour();
    if (!e) return;
    const p = (r: number): [number, number] => c.centreEcran(r, cam);
    const sens = (r: { a: number; b: number; annoncee?: { region: number } }): [number, number][] => (r.annoncee?.region === r.b ? [p(r.b), p(r.a)] : [p(r.a), p(r.b)]);
    dessinerRoutesMal(g,
      routesVues(e, this.contexteRoutes()).map((r) => { const [de, vers] = sens(r); return { de, vers, etat: r.fermee ? "fermee" : r.annoncee ? "annoncee" : "ouverte" }; }),
      e.tetes.map((x) => p(x.region)),
      e.tetes.map((x) => { const [X, Y] = p(x.region); return { x: X, y: Y + 40, fraiche: x.vers !== undefined, texte: x.vers === undefined ? tr("Le mal est bloqué") : tr("Le mal part dans {n} j").replace("{n}", String(Math.max(0, Math.ceil(x.arrive - jour)))) }; }), t);
  }

  // --- la région rendue à la lande ----------------------------------------------------------------------------------

  /** Régions bâties que l'on peut rendre à la lande. */
  private refus(id: number): string | undefined {
    const j = this.o.jeu(), b = j.batiments.get(id);
    if (!b || b.niveau <= 0) return tr("La racine veut une région déjà bâtie");
    if (this.o.maladie.derniere(id)) return tr("C'est votre dernière source de nourriture ou de bois");
    return this.o.ennemi(id) ? tr("Chassez d'abord l'ennemi") : undefined;
  }
  private offre(id: number): boolean {
    const c = this.o.carte();
    return !!this.mesure("sacrifice") && !this.o.jeu().sacrifice && id !== c.citadelle && c.statuts.get(id) === "possede" && !this.o.maladie.infectee(id);
  }
  eligibles(): number[] { return [...this.o.carte().statuts.keys()].filter((id) => this.offre(id) && !this.refus(id)); }
  choix(id: number): Choix[] {
    if (!this.offre(id)) return [];
    const bloque = this.refus(id);
    return [{
      picto: "mandragore", nom: tr("Rendre à la lande"), detail: tr("La région est perdue pour toujours, et des squelettes en sortiront."), duree: SACRIFICE.jours, prix: {}, sansPrix: true, action: tr("Rendre à la lande"), bloque, gris: !!bloque,
      valider: () => {
        if (bloque || !this.offre(id)) return;
        const j = this.o.jeu();
        j.chantiers = j.chantiers.filter((c) => c.tuile !== id);
        j.sacrifice = { region: id, depuis: this.o.jour() };
        this.o.sonner("alarme");
      },
    }];
  }
  private sacrifice(): void {
    const j = this.o.jeu(), s = j.sacrifice, m = j.maladie, c = this.o.carte();
    if (!s || !m) return;
    const u = Math.min(1, (this.o.jour() - s.depuis) / SACRIFICE.jours);
    (m.rendues ??= {})[s.region] = u;
    if (s.finie) return this.garder(s, this.o.jour());
    if (u < 1) return;
    s.finie = true;
    j.abandonner(s.region);
    c.batiments.delete(s.region);
    c.setStatut(s.region, null);
    delete m.infectees[s.region];
    m.landes[s.region] = 1;
    this.o.sortir(s.region, SACRIFICE.cranes);
    this.o.sonner("alarme");
    this.o.notifier("alerte", tr("La lande a pris la région"), tr("Des squelettes en sortent. Battez-les, puis bâtissez-y une Herboristerie."));
  }
  /** La jeune racine : des jours sans ennemi sur sa région, des squelettes, puis des voleurs. */
  private garder(s: NonNullable<Jeu["sacrifice"]>, jour: number): void {
    const dj = Math.max(0, jour - (s.vu ?? jour)), plantee = !!this.o.jeu().maladie?.cueillettes[s.region];
    s.vu = jour;
    if (!this.mesure("sacrifice") || !plantee) return;
    if (!this.o.ennemi(s.region)) s.gardee = (s.gardee ?? 0) + dj;
    // les hommes payés, qui vidaient déjà les landes il y a deux ans
    if (s.voleurs === undefined && (s.gardee ?? 0) >= SACRIFICE.voleurs && !this.o.debout(s.assaut ?? -1)) {
      s.voleurs = this.o.assaillir(s.region, SACRIFICE.cranesVoleurs, "brigands");
      this.o.sonner("alarme");
      this.o.notifier("alerte", tr("Les hommes payés reviennent"), tr("Ils veulent voler la jeune racine. Gardez la région."));
    }
    if (s.assaut !== undefined || (s.gardee ?? 0) < SACRIFICE.assaut) return;
    s.assaut = this.o.assaillir(s.region, SACRIFICE.cranes, "morts");
    this.o.sonner("alarme");
    this.o.notifier("alerte", tr("Ils viennent arracher la racine"), tr("Une bande marche sur la région perdue. Postez-y une escouade."));
  }
  /** Où en est la partie, pour les objectifs et le guide. */
  etat() {
    const j = this.o.jeu(), s = j.sacrifice;
    return {
      racines: j.recolte?.racines ?? 0, recolteFinie: !!j.recolte && recolteFinie(j.recolte, this.mesure("recolte")?.m.but ?? 9),
      joursRoutes: j.routesMal?.finie ? 1e6 : Math.floor(j.routesMal?.jours ?? 0),
      rendue: s?.finie ? s.region : undefined, enCours: !!s && !s.finie, plantee: !!s?.finie && !!j.maladie?.cueillettes[s.region] && (s.gardee ?? 0) >= SACRIFICE.garde, resteGarde: s?.finie && j.maladie?.cueillettes[s.region] ? Math.ceil(SACRIFICE.garde - (s.gardee ?? 0)) : undefined, eligibles: this.eligibles(),
    };
  }
}
