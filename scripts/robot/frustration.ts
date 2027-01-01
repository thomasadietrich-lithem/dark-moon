/**
 * Ce qu'un joueur trouve frustrant (D321, Thomas, 2026-12-30 : « Le robot aurais dû mettre en avant la complexité du
 * gameplay, le non ludique, le frustrant »). Gagner ne suffit pas : on relève les morts que rien n'explique, les pertes
 * sans parade, les nouveautés qui s'empilent, les choix trop longs et l'attente. Rien ici ne change la partie.
 */
import type { Prises } from "./prises";
import type { Choix } from "../../src/ui/radial";
import { ORDRE_C2 } from "../../src/data/campagne2";
import cibles from "./cibles.json";
import { Nouveautes } from "./nouveautes";

/** Seuils, au-delà desquels un point est signalé. Hypothèses à corriger avec les retours de Thomas. */
export const SEUILS_FRUSTRATION = {
  premierMort: 60, infecteesDebut: 1, options: 2, motsDetail: 12, nouveautes: 2, attente: 45, partMalades: 0.34, contagions: 3,
  /** D356 (Thomas, 30/12 : « C'est très long. J'arrive à 170 d'or, 20 potions ») : durée d'un objectif, or et remèdes qui dorment. */
  objectifLong: 150, orDort: 100, remedesDorment: 8,
};

/** D444 : mission de la campagne 2 où chaque chose apparaît ; dans un chapitre plus loin, elle n'est plus nouvelle. */
const PREMIERE_FOIS: Record<string, number> = { "région infectée": 6, "lande à mandragore": 6, "compteur de remèdes": 6, Herboristerie: 6, "remède qui ne dure pas": 8, "malades cachés": 10 };
const dejaVu = (nom: string, mission: number): boolean => ORDRE_C2.includes(mission) && ORDRE_C2.indexOf(mission) > ORDRE_C2.indexOf(PREMIERE_FOIS[nom] ?? mission);

/** Ce qui bloque la mise en ligne (D444) ; le reste de `points` est à relire. */
export interface Grave { regle: string; titre: string; detail: string }
/** Règle 6 (D444, accord de Thomas) : trop de régions malades. Une règle qui « attend » ne bloque pas. La règle 5 se juge entre chapitres, dans durees.mjs. */
export function gravesSeuils(pirePart: number, p: { max: number; attend?: string } = cibles.frustration.part_malades): Grave[] {
  const l: Grave[] = [];
  if (!p.attend && pirePart > p.max) l.push({ regle: "trop_de_malades", titre: "Trop de régions bâties malades en même temps", detail: `${Math.round(pirePart * 100)} % pour ${p.max * 100} % au plus.` });
  return l;
}
export interface Mort { jour: number; cause: string; n: number; dite: boolean; parade: boolean }
export interface Frustration {
  premierMort: number | null; morts: Mort[]; mortsMuettes: number; mortsSansParade: number;
  /** Régions à nous infectées en même temps, relevées tous les 30 jours ; part de nos régions bâties au pire. */
  courbe: number[]; pirePart: number;
  /** Chaque région infectée : jour, jours jusqu'au premier mort et jusqu'au premier soin possible (null = jamais). */
  infections: { region: number; ressource: string | null; jour: number; mort: number | null; soin: number | null; fin: number | null }[];
  /** Choix vus sur une région : nombre d'options et mots du plus long détail. */
  choix: { quoi: string; options: number; mots: number; texte: string }[];
  /** Nouveautés du chapitre, avec le jour ; `dite` : un texte l'avait nommée avant. */
  nouveautes: { nom: string; jour: number; dite: boolean }[];
  /** D356 : objectifs trop longs, et le plus gros stock qui dort pendant chacun. */
  objectifsLongs: { titre: string; jours: number; or: number; remedes: number }[];
  /** Objectifs réussis pendant qu'une fenêtre était ouverte. */
  objectifsCaches: string[];
  /** D342 (Thomas, 30/12) : objectifs déjà remplis, ou presque, au moment où ils s'ouvrent. */
  objectifsRemplis: string[];
  /** Plus longue attente sans geste possible ni fenêtre, et part des jours sans aucun achat possible. */
  attente: { max: number; jour: number };
  fenetres: { jour: number; id: string; mots: number; options: number }[];
  /** Ressources au compteur, ou régions à nous, que l'âge ne permet pas d'exploiter. */
  inutiles: string[];
  points: string[]; graves: Grave[];
  /** Tout ce que la partie a montré, avec son premier jour (nouveautes.ts). */
  vus: Record<string, number>;
}

const mots = (s: string): number => s.replace(/<[^>]+>/g, " ").split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;
const DIT: Record<string, RegExp> = { maladie: /mal des ardents|maladie|malade/i, faim: /faim|famine|nourriture/i, froid: /froid|bois/i };

export class Mesures {
  private f: Frustration = { premierMort: null, morts: [], mortsMuettes: 0, mortsSansParade: 0, courbe: [], pirePart: 0, infections: [], choix: [], nouveautes: [], objectifsLongs: [], objectifsCaches: [], objectifsRemplis: [], attente: { max: 0, jour: 0 }, fenetres: [], inutiles: [], points: [], graves: [], vus: {} };
  private causes: Record<string, number> = {};
  private objectif: number;
  private ouvertLe = -1e9;
  private dort = { or: 0, remedes: 0 };
  /** Heure de la dernière réussite : sa fête dure environ trois secondes. */
  private reussi = { a: -1e9, titre: "" };
  private feteVue = false;
  private mois = -1;
  private geste = 0;
  private lus = "";
  private vus = new Set<string>();
  private fenetre: string | null = null;
  private recents: { m: Mort; jusqua: number }[] = [];
  private pas = 0;
  private nouveautes: Nouveautes;
  private infecteesDebut: number;

  constructor(private p: Prises) {
    this.objectif = p.jeu().objectif;
    this.nouveautes = new Nouveautes(p);
    this.f.vus = this.nouveautes.vus;
    this.causes = { ...p.jeu().causesMorts };
    this.infecteesDebut = Object.keys(p.jeu().maladie?.infectees ?? {}).map(Number).filter((r) => this.aNous(r)).length;
    const sc = p.sc() as { recit?: string };
    this.lus = sc.recit ?? "";
  }
  private aNous = (r: number): boolean => this.p.map().statuts.get(r) === "possede";
  private jour = (): number => Math.round(this.p.horloge().jour - this.p.jeu().debutPartie);

  agir(): void { this.attendre(); this.geste = this.jour(); }
  private attendre(): void {
    const n = this.jour() - this.geste;
    if (n > this.f.attente.max) this.f.attente = { max: n, jour: this.geste };
  }

  /** Une fenêtre s'ouvre : ce qu'elle dit au joueur, et combien de réponses elle demande. */
  fenetreOuverte(e: { id?: string; t?: string; tx?: string; o?: unknown[][] }): void {
    const cle = `${e.id ?? e.t}`;
    if (this.fenetre === cle) return;
    this.nouveautes.fenetre(e, this.jour());
    this.fenetre = cle;
    if (document.querySelector(".objfete") && performance.now() - this.reussi.a < 3000 && !this.f.objectifsCaches.includes(this.reussi.titre)) this.f.objectifsCaches.push(this.reussi.titre);
    const texte = [e.t, e.tx, ...(e.o ?? []).map((o) => String(o[0]))].join(" ");
    this.lus += " " + texte;
    this.f.fenetres.push({ jour: this.jour(), id: cle, mots: mots(texte), options: e.o?.length ?? 0 });
    this.geste = this.jour();
  }

  image(): void {
    const jeu = this.p.jeu(), jour = this.jour(), ouverte = !!this.p.evenement()?.ouvert;
    if (!ouverte) this.fenetre = null;
    if (jeu.objectif !== this.objectif) {
      const o = this.p.objectifs()[this.objectif];
      if (ouverte && o) this.f.objectifsCaches.push(o.titre);
      if (o) this.reussi = { a: performance.now(), titre: o.titre };
      if (o && jour - this.ouvertLe < 3) this.f.objectifsRemplis.push(o.titre);
      if (o) this.longueur(o.titre, jour);
      this.ouvertLe = jour;
      this.objectif = jeu.objectif;
      this.feteVue = false;
    }
    // D300 : une fenêtre d'événement par-dessus la fête de l'objectif (copie .objfete à l'écran) la cache aussi
    if (ouverte && !this.feteVue && document.querySelector(".objfete")) {
      this.feteVue = true;
      const o = this.p.objectifs()[Math.max(0, jeu.objectif - 1)];
      if (o && !this.f.objectifsCaches.includes(o.titre)) this.f.objectifsCaches.push(o.titre);
    }
    for (const [cause, n] of Object.entries(jeu.causesMorts ?? {})) {
      const d = n - (this.causes[cause] ?? 0);
      if (d > 0) this.mourir(cause, d, jour);
      this.causes[cause] = n;
    }
    if (this.recents.length && this.pas % 5 === 0) this.lireEcran(jour);
    if (this.pas++ % 10) return;
    this.dort = { or: Math.max(this.dort.or, Math.floor(jeu.stocks.or)), remedes: Math.max(this.dort.remedes, jeu.maladie?.remedes ?? 0) };
    this.maladie(jour);
    this.ressources(jour);
    this.nouveautes.relever(jour);
  }

  private longueur(titre: string, jour: number): void {
    const S = SEUILS_FRUSTRATION, jours = this.ouvertLe < 0 ? 0 : Math.round(jour - this.ouvertLe), { or, remedes } = this.dort;
    if (jours > S.objectifLong || or > S.orDort || remedes > S.remedesDorment) this.f.objectifsLongs.push({ titre, jours, or, remedes });
    this.dort = { or: 0, remedes: 0 };
  }

  private mourir(cause: string, n: number, jour: number): void {
    const mal = this.p.jeu().maladie;
    // une parade : le joueur a eu, avant la mort, de quoi soigner la région qui tue
    const parade = cause !== "maladie" || !mal ? true : this.f.infections.filter((x) => x.fin === null).some((x) => x.soin !== null) || !!this.p.jeu().routesMal; // D441 : fermer la route est la parade
    const m: Mort = { jour, cause, n, dite: cause.startsWith("evenement") || (this.p.map().gains as { mort?: boolean }[]).some((g) => g.mort), parade };
    this.f.premierMort ??= jour;
    this.f.morts.push(m);
    if (cause === "maladie") for (const x of this.f.infections) if (x.fin === null) x.mort ??= jour - x.jour;
    if (!m.dite) this.recents.push({ m, jusqua: jour + 4 });
  }
  /** La cause est-elle écrite à l'écran dans les jours qui suivent, sans rien ouvrir ? */
  private lireEcran(jour: number): void {
    const t = document.body.innerText;
    for (const r of this.recents) {
      const cause = DIT[r.m.cause];
      if (/\bmorte?s?\b|meur|décès/i.test(t) && (!cause || t.split("\n").some((l) => cause.test(l) && /\bmorte?s?\b|meur/i.test(l)))) r.m.dite = true;
      // la famine et le froid ont leur propre alerte sur la citadelle, sans le mot « mort »
      if (r.m.cause === "faim" || r.m.cause === "froid") r.m.dite ||= (this.p.jeu().mortsAlerte ?? 0) > 0 || this.p.jeu().famine() || DIT[r.m.cause].test(t); // losange à la stèle près de la citadelle
    }
    this.recents = this.recents.filter((r) => !r.m.dite && jour <= r.jusqua);
  }

  private maladie(jour: number): void {
    const m = this.p.jeu().maladie;
    if (!m) return;
    const l = Object.keys(m.infectees).map(Number).filter(this.aNous);
    for (const x of this.f.infections) if (x.fin === null && !l.includes(x.region)) x.fin = jour - x.jour;
    for (const r of l) {
      let x = this.f.infections.find((y) => y.region === r && y.fin === null);
      if (!x) this.f.infections.push(x = { region: r, ressource: this.p.map().fiches[r].ressource ?? null, jour, mort: null, soin: null, fin: null });
      const roue = this.p.choixPour(r).flatMap((c: Choix) => c.sous ?? [c]);
      if (x.soin === null && roue.some((c) => c.nom === "Soigner" && !c.bloque)) x.soin = jour - x.jour;
      this.noterChoix("région infectée", roue);
    }
    const bat = [...this.p.jeu().batiments.keys()].filter((r) => this.aNous(r) && r !== this.p.map().citadelle).length;
    if (bat) this.f.pirePart = Math.max(this.f.pirePart, Math.round(100 * l.length / bat) / 100);
    while (this.f.courbe.length <= jour / 30) this.f.courbe.push(0);
    const k = Math.floor(jour / 30);
    this.f.courbe[k] = Math.max(this.f.courbe[k], l.length);
    if (l.length) this.nouveau("région infectée", /infecté|mal des ardents|malade/i, jour);
    if (Object.keys(m.landes).some((r) => !this.p.map().hidden.has(Number(r)))) this.nouveau("lande à mandragore", /mandragore|racine/i, jour);
    if (m.remedes > 0 || (this.p.jeu().base.herboristerie ?? 0) > 0) this.nouveau("compteur de remèdes", /remède/i, jour);
    if (Object.keys(m.cueillettes).length || this.p.choixPour(this.p.map().citadelle).some((c) => c.picto === "herboristerie")) this.nouveau("Herboristerie", /herboristerie/i, jour);
    if (Object.keys(m.protegees).length && m.dureeRemede) this.nouveau("remède qui ne dure pas", /deux mois|sablier/i, jour);
    if (Object.values(m.infectees).some((x) => x.cachee)) this.nouveau("malades cachés", /volets|cach/i, jour);
  }
  private nouveau(nom: string, re: RegExp, jour: number): void {
    if (this.vus.has(nom)) return;
    this.nouveautes.note(nom, jour);
    this.vus.add(nom);
    const jeu = this.p.jeu();
    if (jeu.mode === "campagne" && dejaVu(nom, jeu.mission ?? 0)) return;
    // le titre des objectifs déjà affichés nomme aussi la chose
    const titres = this.p.objectifs().slice(0, jeu.objectif + 1).map((o) => o.titre).join(" ");
    this.f.nouveautes.push({ nom, jour, dite: re.test(`${this.lus} ${titres}`) });
  }
  private noterChoix(quoi: string, roue: Choix[]): void {
    const l = roue.filter((c) => /région$|cachés$/.test(c.nom));
    if (!l.length || this.f.choix.some((x) => x.quoi === quoi && x.options >= l.length)) return;
    const long = l.map((c) => ({ n: mots(c.detail), t: `${c.nom} : ${c.detail}` })).sort((a, b) => b.n - a.n)[0];
    this.f.choix = [...this.f.choix.filter((x) => x.quoi !== quoi), { quoi, options: l.length, mots: long.n, texte: long.t }];
  }

  /** Une terre à nous dont la ressource demande un âge qu'on n'a pas, un compteur qui ne peut pas monter. */
  private ressources(jour: number): void {
    const map = this.p.map(), jeu = this.p.jeu();
    if (this.mois === Math.floor(jour / 30)) return;
    this.mois = Math.floor(jour / 30);
    for (const f of map.fiches) {
      if (!this.aNous(f.id) || !f.ressource || jeu.batiments.has(f.id)) continue;
      const c = this.p.choixPour(f.id).find((x) => x.age && x.age > jeu.age);
      if (c) this.inutile(`région ${f.id} (${f.ressource}) à nous à l'Âge ${jeu.age}, « ${c.nom} » demande l'Âge ${c.age}`);
    }
    for (const b of Array.from(document.querySelectorAll<HTMLElement>(".res [data-k]"))) {
      const k = b.dataset.k!, age = ({ argile: 2, pierre: 3, fer: 3 } as Record<string, number>)[k];
      if (age && age > jeu.age && b.offsetWidth) this.inutile(`compteur « ${k} » affiché à l'Âge ${jeu.age}`);
    }
  }
  private inutile(s: string): void { if (!this.f.inutiles.includes(s)) this.f.inutiles.push(s); }

  bilan(): Frustration {
    this.attendre();
    const f = this.f, S = SEUILS_FRUSTRATION, somme = (l: Mort[]): number => l.reduce((a, m) => a + m.n, 0);
    f.mortsMuettes = somme(f.morts.filter((m) => !m.dite));
    f.mortsSansParade = somme(f.morts.filter((m) => !m.parade));
    const P: string[] = [], total = somme(f.morts);
    if (f.premierMort !== null && f.premierMort < S.premierMort) P.push(`premier mort au jour ${f.premierMort} (${f.morts[0].cause})`);
    if (f.mortsMuettes) P.push(`${f.mortsMuettes} morts sur ${total} sans cause écrite à l'écran`);
    if (f.mortsSansParade) P.push(`${f.mortsSansParade} morts sur ${total} avant que le joueur ait pu soigner`);
    if (this.infecteesDebut > S.infecteesDebut) P.push(`${this.infecteesDebut} régions déjà infectées au départ`);
    const pire = Math.max(0, ...f.courbe), k = f.courbe.indexOf(pire);
    if (pire > S.contagions) P.push(`jusqu'à ${pire} régions infectées en même temps, au mois ${k + 1} sur ${f.courbe.length}`);
    if (f.pirePart > S.partMalades) P.push(`${Math.round(f.pirePart * 100)} % des régions bâties infectées au pire moment`);
    if (pire && f.courbe.length >= 4 && k < f.courbe.length / 2) P.push("le mal est au plus fort dans la première moitié : pas de montée");
    for (const c of f.choix) if (c.options > S.options || c.mots > S.motsDetail) P.push(`${c.quoi} : ${c.options} choix, jusqu'à ${c.mots} mots (« ${c.texte} »)`);
    const debut = f.nouveautes.filter((n) => n.jour <= 10);
    if (debut.length > S.nouveautes) P.push(`${debut.length} nouveautés dans les 10 premiers jours : ${debut.map((n) => n.nom).join(", ")}`);
    const muettes = f.nouveautes.filter((n) => !n.dite);
    if (muettes.length) P.push(`jamais expliqué avant d'apparaître : ${muettes.map((n) => n.nom).join(", ")}`);
    for (const o of f.objectifsLongs) P.push(`objectif « ${o.titre} » : ${o.jours} jours, jusqu'à ${o.or} or et ${o.remedes} remèdes qui dorment`);
    for (const o of f.objectifsRemplis) P.push(`objectif « ${o} » déjà rempli en s'ouvrant`);
    for (const o of f.objectifsCaches) P.push(`objectif « ${o} » réussi derrière une fenêtre`);
    if (f.attente.max > S.attente) P.push(`${f.attente.max} jours sans rien à faire à partir du jour ${f.attente.jour}`);
    P.push(...f.inutiles);
    f.points = P;
    const grave = (regle: string, titre: string, detail: string): void => { f.graves.push({ regle, titre, detail }); };
    if (f.mortsMuettes) grave("mort_muette", "Des habitants meurent sans que l'écran dise pourquoi", `${f.mortsMuettes} sur ${total}, le premier au jour ${f.morts.find((m) => !m.dite)!.jour} (${f.morts.find((m) => !m.dite)!.cause}).`);
    if (f.mortsSansParade) grave("mort_sans_parade", "Le mal tue avant qu'on puisse soigner", `${f.mortsSansParade} morts sur ${total}.`);
    for (const o of f.objectifsRemplis) grave("rempli_en_s_ouvrant", "Un objectif est réussi dès qu'il s'affiche", `« ${o} ».`);
    for (const o of f.objectifsCaches) grave("reussi_cache", "Un objectif est réussi derrière une fenêtre", `« ${o} ».`);
    f.graves.push(...gravesSeuils(f.pirePart));
    // l'attente reste à relire : elle compte les jours sans geste du robot, qui peut économiser exprès
    return f;
  }
}
