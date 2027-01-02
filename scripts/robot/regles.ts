/**
 * Le contrôle : des règles vérifiées à chaque image pendant que le robot joue, toutes tirées de défauts signalés par
 * Thomas. Chaque défaut dit quoi, où et quand. Pour en ajouter une : une ligne dans REGLES, une vérification ici.
 */
import type { Bande } from "../../src/core/combat";
import { boutonUtile, caseInutile, elementUtile } from "./anime";
import { ecran } from "./espion";
import { lire } from "./lecture";
import { Rythme } from "./rythme";
import type { Prises } from "./prises";
import { drawFrise } from "../../src/render/frise";
import { compteursDus } from "../../src/core/compteurs";
import { AGE_STOCK, BATIMENT_RESSOURCE } from "../../src/data/batiments";

export const REGLES = {
  fleche_sans_bande: "Une flèche ennemie est dessinée sans sa troupe",
  prise_sans_troupe: "Une case est en train d'être prise sans troupe visible",
  ennemis_invisibles: "La roue dit qu'il y a des ennemis sur la case, mais on n'y voit personne",
  troupe_clignote: "Une troupe n'est pas dessinée là où elle devrait se voir",
  troupe_loin: "Une troupe est dessinée loin de sa case",
  troupe_cachee_vue: "Une troupe se voit alors qu'elle est cachée par la brume",
  troupe_couleur_brume: "Une troupe sous la brume est en couleur au lieu d'une ombre",
  troupe_sur_eau: "Une troupe marche sur l'eau",
  troupes_chevauchees: "Deux troupes ennemies sont dessinées l'une sur l'autre",
  cadenas_fantome: "Un cadenas est affiché sur une case ouverte",
  foyer_chez_vous: "Un foyer ennemi est sur une case du joueur",
  chevron_absent: "L'objectif vise une case précise, mais rien ne la montre",
  chevron_faux: "Le chevron montre une autre case que celle de l'objectif",
  anime_hors_sujet: "Un élément s'anime alors qu'il ne sert pas l'objectif",
  rien_anime: "Il reste un geste à faire, mais rien ne l'indique",
  valide_d_avance: "L'objectif est déjà rempli quand il s'affiche",
  objectif_impossible: "La case de l'objectif ne peut pas être prise",
  regions_manquantes: "Il ne reste pas assez de régions prenables pour l'objectif",
  sans_progres: "L'objectif n'avance pas malgré les essais du robot",
  lecture_refusee: "Le joueur fait ce que dit le texte, et l'objectif ne se valide pas",
  mot_du_jeu: "Le texte de l'objectif ne dit pas l'action avec les mots du jeu",
  geste_sans_effet: "Un bouton actif de la roue ne fait rien",
  contact_tardif: "Les ennemis arrivent trop tard",
  calme_trop_long: "Trop longtemps sans ennemi",
  lune_noire_sans_assaut: "La Lune Noire dure, mais aucune bande n'attaque",
  lune_noire_trop_courte: "La Lune Noire s'arrête trop tôt",
  lune_noire_invisible: "La Lune Noire ne se voit pas sur le calendrier",
  mal_sans_delai: "Le mal tue avant que le joueur ait eu le temps de réagir",
  mal_vital: "Toute la nourriture ou tout le bois du royaume est infecté",
  provocation_sans_combat: "Une bande provoquée ne vient pas combattre",
  compteur_absent: "Compteur d'une ressource absent alors que l'âge permet de l'exploiter",
  ressource_trop_tot: "Ressource possédée ou montrée avant l'âge qui permet de l'exploiter",
  fleches_mensongeres: "Un choix baisse une faction moins que ses flèches ne le promettent",
  objectif_trop_tot: "Objectif qui demande de revendiquer une région pas encore revendicable à son âge",
} as const;
export type Regle = keyof typeof REGLES;

export interface Defaut {
  regle: Regle;
  titre: string;
  detail: string;
  /** Jour de la partie, objectif en cours, case concernée. */
  jour: number;
  objectif: string;
  case: number | null;
  /** Nombre de fois où le même défaut (même règle, même objet) a été vu. */
  fois: number;
  /** Faux : à relire, sans bloquer la mise en ligne. */
  bloque: boolean;
}

/** Dépend aussi de la façon de jouer du robot : à relire par quelqu'un, ne bloque pas la mise en ligne. */
const A_VOIR: ReadonlySet<Regle> = new Set<Regle>(["valide_d_avance", "sans_progres", "contact_tardif", "calme_trop_long"]);

type Mesure = { type?: string; region?: number };
/** Jours laissés au chevron pour paraître, à une prise pour montrer sa troupe, à un objectif pour avancer. */
const DELAI_CHEVRON = 12, DELAI_PRISE = 3, DELAI_PROGRES = 270, DELAI_FONDU = 3, DELAI_FLECHE = 1, DELAI_ANIME = 12;
/** Une troupe à l'arrêt se dessine sur sa case (demi-largeur d'une grande case, arrivée de 140 px comprise), au plus tard après ce délai. */
const LOIN = 200, DELAI_LOIN = 3;
/** D446 : deux bandes peuvent se frôler en marche, jamais rester l'une sur l'autre. */
const DELAI_CHEVAUCHE = 2;

export class Controle {
  readonly defauts = new Map<string, Defaut>();
  private objectif = -1;
  private progres = { v: -1, jour: 0 };
  /** Jour où le bandeau de l'objectif s'est posé dans son encadré. */
  private pose: number | null = null;
  /** Case montrée par le chevron pendant l'objectif en cours. */
  montree: number | null = null;
  /** Troupes dont l'affichage ne suit pas la règle de la brume, et depuis quand. */
  private ecarts = new Map<number, { regle: Regle; jour: number }>();
  private loin = new Map<number, number>();
  private prises = new Map<number, { jour: number; p: number }>();
  private seules = new Map<number, number>();
  private mouille = new Map<string, number>();
  private places = new Map<string, [number, number]>();
  private avant = 0;
  private releve = -1;
  private hantees = new Map<number, number>();

  readonly rythme: Rythme;

  constructor(private p: Prises) {
    this.rythme = new Rythme(p, (regle, detail) => this.signaler(regle, "", detail));
  }

  signaler(regle: Regle, objet: string | number, detail: string, tuile: number | null = null): void {
    const cle = `${regle}:${objet}`, deja = this.defauts.get(cle);
    if (deja) { deja.fois++; return; }
    const o = this.p.objectifs()[this.p.jeu().objectif];
    this.defauts.set(cle, { regle, titre: REGLES[regle], detail, jour: Math.round(this.jour()), objectif: o ? o.titre : "", case: tuile, fois: 1, bloque: !A_VOIR.has(regle) });
  }

  private jour(): number {
    return this.p.horloge().jour - this.p.jeu().debutPartie;
  }

  /**
   * D314 (Thomas, 30/12 : « On a immédiatement des zones infectées sur la production de nourriture et de bois. Les gens meurent
   * immédiatement ») : le robot gagnait quand même, parce qu'il ne comptait ni le jour du premier mort ni ce qui était malade.
   */
  readonly mal = { malades: 0, morts: 0, premierMort: null as number | null, sansRemede: 0 };
  private malVu = -1;
  private maladie(): void {
    const j = this.p.jeu(), m = j.maladie, jour = this.jour(), map = this.p.map();
    if (!m) return;
    const morts = j.causesMorts?.maladie ?? 0;
    if (morts > this.mal.morts) {
      this.mal.premierMort ??= Math.round(jour);
      this.mal.morts = morts;
      if (jour < 45) this.signaler("mal_sans_delai", "", `Premier mort du mal au jour ${Math.round(jour)} du chapitre.`);
    }
    if (Math.floor(jour) === this.malVu) return;
    this.malVu = Math.floor(jour);
    const nous = [...j.batiments].filter(([id, b]) => b.niveau > 0 && map.statuts.get(id) === "possede");
    const malades = Object.keys(m.infectees).map(Number).filter((id) => map.statuts.get(id) === "possede");
    this.mal.malades = Math.max(this.mal.malades, malades.length);
    if (malades.length && m.remedes < 2) this.mal.sansRemede++;
    for (const r of ["nourriture", "bois"]) {
      const l = nous.filter(([, b]) => b.produit === r);
      // les rechutes du chapitre 3 sont écrites dans l'histoire
      if (l.length && l.every(([id]) => m.infectees[id])) this.signaler("mal_vital", r, `Toutes les régions de ${r} sont infectées (${l.map(([id]) => id).join(", ")}).`, l[0][0]);
    }
  }

  mesure(i: number): Mesure {
    const sc = this.p.sc(), o = this.p.objectifs()[i];
    const m = !o ? {} : o.id === "final" ? (sc as { objectif_final_mesure?: Mesure }).objectif_final_mesure : sc.objectifs.find((x) => x.id === o.id)?.mesure;
    return (m && typeof m === "object" ? m : {}) as Mesure;
  }

  /** Après chaque image du jeu. */
  image(): void {
    this.maladie();
    const jour = this.p.horloge().jour, passe = jour > this.avant;
    this.avant = jour;
    const c = this.p.chevron();
    if (c) this.lireChevron(c);
    this.eauImage();
    this.chevauche(jour);
    if (passe) {
      this.objectifs();
      this.animes();
      this.troupes(jour);
      this.carte();
      this.rythme.jour();
      this.luneNoire(jour);
      this.provocations(jour);
      this.tropTot(jour);
      if (Math.floor(jour) !== this.releve) { this.releve = Math.floor(jour); this.invisibles(jour); }
    }
    ecran.vider();
  }

  private lireChevron([x, y]: [number, number]): void {
    let best = -1, d = Infinity;
    for (const f of this.p.map().fiches) {
      const [a, b] = this.p.centreEcran(f.id), e = Math.hypot(a - x, b - y);
      if (e < d) [best, d] = [f.id, e];
    }
    this.montree = best;
  }

  /**
   * D148 (Thomas, 2026-12-26 14 h 48 : « la lune noire ne dure que 2 mois […] il n'y a aucun assaut, aucune attaque ») :
   * tant qu'elle dure, une bande doit toucher nos terres ou leur bord au moins tous les 60 jours ; elle dure 4 mois au moins.
   */
  /** D154 (Thomas, 2026-12-26 : « La provocation semble ne pas marcher dans les parties libres ») : une bande provoquée
   *  doit entrer en combat dans les 20 jours (ou mourir). */
  private provoquees = new Map<number, { jour: number; combat: boolean }>();
  private provocations(jour: number): void {
    const B = this.p.jeu().bataille;
    for (const b of B.bandes as Bande[]) {
      if (b.provoqueA === undefined) continue;
      let s = this.provoquees.get(b.id);
      if (!s || s.jour !== b.provoqueA) this.provoquees.set(b.id, (s = { jour: b.provoqueA, combat: false }));
      if (B.combatSur(b.tuile)) s.combat = true;
      // l'escouade provocatrice a quitté la région où la bande venait : pas de combat, et ce n'est pas un défaut
      const vise = (s as { vise?: number }).vise ??= b.ordre ?? b.vers;
      // D469 : une autre bande est venue se battre contre cette escouade avant elle (D367, une seule à la fois) : pas un défaut
      if (vise !== undefined && B.combatSur(vise)) s.combat = true;
      if (vise !== undefined && !(this.p.jeu().escouades as { tuile: number; vers?: number }[]).some((e) => e.tuile === vise && e.vers === undefined)) s.combat = true;
      // 27/12 : une bande à deux pas de l'escouade (pas annoncé ailleurs) met environ 25 jours (morts-vivants) : 30 jours
      if (!s.combat && b.pv > 0 && jour - s.jour > 30) {
        s.combat = true;
        this.signaler("provocation_sans_combat", String(b.id), `Bande ${b.id} provoquée le jour ${Math.round(s.jour)}, toujours sans combat (case ${b.tuile}).`, b.tuile);
      }
    }
  }
  private noire: { debut: number; assaut: number } | null = null;
  private presses = new Map<number, number>();
  /**
   * D294 (Thomas, 2026-12-29 12 h 50 : « La lune noire n'apparaît pas sur le calendrier ») : dès que sa date est connue, on
   * dessine le calendrier du jeu et on lit ses points : la bande violette de la Lune Noire doit s'y trouver.
   */
  private friseVue = -1;
  private friseNoire(jour: number): void {
    const n = this.p.noire?.();
    if (!n || jour < n.annonce + 1 || n.jour - jour > 300 || jour > n.jour + 60 || Math.floor(jour / 5) === this.friseVue) return;
    const vue = document.querySelector<HTMLCanvasElement>("canvas.frise");
    if (!vue || !vue.width || !vue.offsetParent) return;
    this.friseVue = Math.floor(jour / 5);
    // le robot joue sans dessiner chaque image : on redessine le calendrier avec le code du jeu, sur le même fond sombre
    const c = document.createElement("canvas"), g = c.getContext("2d")!;
    c.width = 600; c.height = 120;
    g.fillStyle = "#2b2a30"; g.fillRect(0, 0, c.width, c.height);
    drawFrise(g, jour, 600, 0, 2);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let violet = 0;
    for (let k = 0; k < px.length; k += 4) if (px[k + 2] > 140 && px[k + 2] - px[k + 1] > 60 && px[k + 2] - px[k] > 30) violet++;
    if (violet < 200) this.signaler("lune_noire_invisible", "", `${violet} points violets sur le calendrier, ${Math.round(n.jour - jour)} jours avant la Lune Noire.`);
  }
  /** D315 (Thomas, 30/12) : aucune région possédée ni aucune case de la barre pour une ressource que l'âge n'exploite pas encore. */
  private sansCompteur = new Map<string, number>();
  private tropTot(jour: number): void {
    const jeu = this.p.jeu(), map = this.p.map(), dus = compteursDus(jeu.age, jeu.stocks, map.fiches.map((f) => f.ressource));
    for (const [id, st] of map.statuts) {
      if (st !== "possede" && st !== "conquete") continue;
      const r = map.fiches[id]?.ressource, k = r ? (BATIMENT_RESSOURCE as Record<string, { produit?: string }>)[r]?.produit : undefined;
      const a = k ? (AGE_STOCK as Record<string, number>)[k] ?? 1 : 1;
      if (a > jeu.age) this.signaler("ressource_trop_tot", String(id), `région ${id} (${r}) tenue à l'âge ${jeu.age}, exploitable à l'âge ${a}`, id);
    }
    document.querySelectorAll<HTMLElement>('.res button[data-k]').forEach((b) => {
      const k = b.dataset.k ?? "", a = (AGE_STOCK as Record<string, number>)[k];
      const n = (jeu.stocks as Record<string, number>)[k] ?? 0;
      if (a && a > jeu.age && n >= 1) this.signaler("ressource_trop_tot", "stock:" + k, `${Math.floor(n)} ${k} possédé à l'âge ${jeu.age}, exploitable à l'âge ${a} (gain trop tôt)`);
      if (a && a > jeu.age && b.style.display !== "none") this.signaler("ressource_trop_tot", "barre:" + k, `${k} montré dans la barre à l'âge ${jeu.age}, exploitable à l'âge ${a}`);
      // D463 (Thomas, 01/01/2027) : l'inverse aussi. Sur ordinateur, la case « non » est pâle ; sur téléphone elle disparaît
      if (dus.has(k as never) && (getComputedStyle(b).display === "none" || b.classList.contains("non"))) { const d = this.sansCompteur.get(k) ?? jour; this.sansCompteur.set(k, d); if (jour - d > 3) this.signaler("compteur_absent", k, `${k} exploitable à l'âge ${jeu.age}, et pas de compteur dans la barre`); } else this.sansCompteur.delete(k);
    });
  }
  private luneNoire(jour: number): void {
    this.friseNoire(jour);
    const jeu = this.p.jeu(), map = this.p.map();
    if (jeu.sansBle) {
      this.noire ??= { debut: jour, assaut: jour };
      // D172 : il faut une vraie attaque (bande arrêtée sur une de nos régions, ou combat), pas une bande qui passe à côté
      const B = jeu.bataille, bandes = B.bandes as Bande[];
      if (B.combats.length || bandes.some((b) => b.pv > 0 && !b.dort && b.vers === undefined && map.statuts.get(b.tuile) === "possede")) this.noire.assaut = jour;
      const attente = this.noire.assaut === this.noire.debut ? 12 : 60;
      // D219 : les trois mois passés, plus aucun assaut ne part, il reste à chasser les bandes
      if (jour - this.noire.debut < 90 && jour - this.noire.assaut > attente) this.signaler("lune_noire_sans_assaut", "", `Aucune région attaquée depuis ${attente} jours de Lune Noire.`);
      // une bande d'assaut qui n'atteint pas nos terres bloque toutes les suivantes
      for (const b of bandes) {
        if (!b.presse || b.pv <= 0) { this.presses.delete(b.id); continue; }
        const d = this.presses.get(b.id) ?? jour;
        this.presses.set(b.id, d);
        if (jour - d > 40) this.signaler("lune_noire_sans_assaut", String(b.id), "Une bande d'assaut n'atteint aucune de nos régions en 40 jours.");
      }
    } else if (this.noire) {
      if (jour - this.noire.debut < 85) this.signaler("lune_noire_trop_courte", "", `Elle a duré ${Math.round(jour - this.noire.debut)} jours.`);
      this.noire = null;
    }
  }

  /* ---------- objectifs ---------- */

  private objectifs(): void {
    const jeu = this.p.jeu(), i = jeu.objectif, o = this.p.objectifs()[i], jour = this.jour();
    if (!o || jeu.victoire) return;
    const m = this.mesure(i), v = o.mesure(this.p.etat());
    if (i !== this.objectif) {
      this.objectif = i;
      this.progres = { v, jour };
      this.montree = null;
      this.pose = null;
      if (v >= o.but) this.signaler("valide_d_avance", o.id, `« ${o.titre} » est rempli dès son premier jour.`, m.region ?? null);
      const l = lire(o.titre, m.type ?? "");
      if (l.motManquant) this.signaler("mot_du_jeu", o.id, `« ${o.titre} » : il faut « ${l.motManquant} », le texte ne le dit pas.`, m.region ?? null);
      if (m.type === "possede" && m.region !== undefined) this.faisable(o.titre, o.id, m.region);
      // D315 : la règle reste stricte, c'est l'objectif qui doit viser une région exploitable à l'âge où il tombe
      if (m.type === "possede" && m.region !== undefined) {
        const r = this.p.map().fiches[m.region]?.ressource, k = r ? (BATIMENT_RESSOURCE as Record<string, { produit?: string }>)[r]?.produit : undefined;
        const a = k ? (AGE_STOCK as Record<string, number>)[k] ?? 1 : 1;
        if (a > this.p.jeu().age) this.signaler("objectif_trop_tot", o.id, `« ${o.titre} » vise la région ${m.region} (${r}), exploitable à l'âge ${a}, alors que la partie est à l'âge ${this.p.jeu().age}.`, m.region);
      }
      return;
    }
    if (v > this.progres.v) this.progres = { v, jour };
    // audit 23/12 (M1, graine 62) : « Revendiquer N régions » alors qu'il n'en reste que N − 1 de prenables
    if (m.type === "regions" && v < o.but) {
      const n = this.prenables();
      if (n < o.but) this.signaler("regions_manquantes", o.id, `« ${o.titre} » demande ${o.but} régions, il n'y en a que ${n} de prenables (citadelle comprise).`);
    }
    // le chevron attend que le bandeau de l'objectif soit posé dans son encadré : le délai part de là
    if (this.pose === null && (this.p.objectif()?.pose() ?? true)) this.pose = jour;
    const r = m.region;
    if (r !== undefined && v < o.but && !lire(o.titre, m.type ?? "").general) {
      if (this.montree === null && this.pose !== null && jour - this.pose > DELAI_CHEVRON) this.signaler("chevron_absent", o.id, `« ${o.titre} » vise la case ${r}. Ni chevron ni flèche après ${DELAI_CHEVRON} jours.`, r);
      if (this.montree !== null && this.montree !== r && !this.voisine(this.montree, r)) this.signaler("chevron_faux", o.id, `« ${o.titre} » vise la case ${r}, le chevron montre la case ${this.montree}.`, r);
    }
    if (v < o.but && jour - this.progres.jour > DELAI_PROGRES) this.signaler("sans_progres", o.id, `« ${o.titre} » : rien n'a avancé en ${DELAI_PROGRES} jours${r === undefined ? "" : ` (case ${r} : ${this.pourquoi(r)})`}.`, r ?? null);
  }

  /** Jour où l'objectif s'est montré muet (ni élément, ni case, ni chevron), et depuis quand une case est hors sujet. */
  private muet: number | null = null;
  private horsSujet = new Map<string, number>();

  /** Dans les deux sens : tout ce qui bouge sert l'objectif, et l'objectif fait bouger quelque chose tant qu'il attend un geste. */
  private animes(): void {
    const jeu = this.p.jeu(), o = this.p.objectifs()[jeu.objectif], jour = this.jour();
    const a = this.p.animes(), m = a.mesure;
    if (!o || jeu.victoire || o.mesure(this.p.etat()) >= o.but || !(this.p.objectif()?.pose() ?? true)) { this.muet = null; return; }
    if (!m?.type) { this.signaler("rien_anime", o.id, `« ${o.titre} » n'a pas de mesure : rien ne peut s'animer.`); return; }
    const vus = new Set<string>();
    const tort = (cle: string, detail: string, tuile: number | null = null): void => {
      const k = `${o.id}:${cle}`, depuis = this.horsSujet.get(k) ?? jour;
      vus.add(k);
      this.horsSujet.set(k, depuis);
      // un instant de retard sur la partie est permis (le guide se refait cinq fois par seconde)
      if (jour - depuis > 2) this.signaler("anime_hors_sujet", k, `« ${o.titre} » : ${detail}`, tuile);
    };
    const map = this.p.map(), e = a.etat;
    for (const id of a.cases) {
      const non = caseInutile({ id, ressource: map.fiches[id].ressource, aNous: map.statuts.get(id) === "possede", cachee: map.hidden.has(id), citadelle: id === map.citadelle, batie: jeu.batiments.has(id), brasero: jeu.braseros.includes(id), escouade: jeu.escouades.some((x) => x.tuile === id), ennemi: jeu.bataille.bandes.some((b) => b.pv > 0 && b.tuile === id), feu: !!jeu.feux?.[id] || (jeu.perdues ?? []).includes(id), escouadesLevees: jeu.escouades.length > 0 }, m, !e.assezDeCases(jeu.age + 1));
      if (non) tort(`case${id}`, `la case ${id} s'éclaire, mais ${non}.`, id);
    }
    for (const { el, noms } of a.boutons) {
      // une notion « Nouveau : … » vient de s'allumer : son élément gigote dix secondes, à part de l'objectif
      if (noms.some((n) => a.notions.includes(n))) continue;
      if (noms.length) { if (!noms.some((n) => elementUtile(n, m))) tort(noms[0], `« ${noms[0]} » gigote sans rapport.`); continue; }
      const d = (el as HTMLElement).dataset;
      if (!boutonUtile({ onglet: d.ong, recherche: d.id, picto: d.picto, de: d.de, roueRecherche: el.classList.contains("rch") }, m)) tort(`bouton ${d.ong ?? d.id ?? d.picto}`, `le bouton « ${d.ong ?? d.id ?? d.picto} » gigote sans rapport.`);
    }
    for (const k of [...this.horsSujet.keys()]) if (!vus.has(k)) this.horsSujet.delete(k);
    // rien ne bouge : normal quand le geste est fait (recherche, chantier, escouade en route ou déjà au combat, ennemi pas encore là)
    // les deux ponts gardés : les jours se comptent, même si une bande attaque ailleurs
    const attente = (m.type === "tenir_ponts" && !e.pontsVides?.length) || (m.type === "lepreux" && (!jeu.lepreux || jeu.lepreux.groupes.some((g) => g.region !== undefined))) || !!this.p.arbre()?.enCours || jeu.chantiers.length > 0 || jeu.escouades.some((x) => x.vers !== undefined) || e.eclaireurEnRoute || !e.taxePrete || (jeu.escouades.length > 0 && !e.bandes.length) || jeu.escouades.some((x) => e.bandes.includes(x.tuile)) || a.bloque;
    // la bande que vise l'objectif n'est pas encore arrivée : d'autres bandes rôdent, mais il n'y a qu'à l'attendre
    const aVenir = m.type === "attaque_detruite" && !!m.attaque && e.bande(m.attaque) === undefined;
    if (aVenir || attente || a.cases.length || a.boutons.length || this.montree !== null) { this.muet = null; return; }
    this.muet ??= jour;
    if (jour - this.muet > DELAI_ANIME) this.signaler("rien_anime", o.id, `« ${o.titre} » : rien ne s'anime depuis ${DELAI_ANIME} jours, et rien n'est en cours.`);
  }

  /** Régions que le joueur peut avoir : les siennes, et à pied depuis elles, hors cases fermées et landes (citadelle comprise). */
  private prenables(): number {
    const map = this.p.map();
    const nous = [map.citadelle, ...[...map.statuts].filter(([, v]) => v === "possede").map(([k]) => k)];
    const vu = new Set(nous), file = [...vu];
    while (file.length) {
      const a = file.shift()!;
      for (const b of map.voisinsAPied(a, false)) if (!vu.has(b) && !map.fermees.has(b)) { vu.add(b); file.push(b); }
    }
    return [...vu].filter((r) => map.statuts.get(r) === "possede" || (map.fiches[r]?.biome !== "landes" && !map.caseDEau(r))).length;
  }

  private voisine(a: number, b: number): boolean {
    return this.p.map().voisins(a).includes(b);
  }

  private faisable(titre: string, id: string, r: number): void {
    const map = this.p.map(), f = map.fiches[r];
    const non = !f ? "elle n'existe pas" : f.biome === "landes" ? "c'est une lande, et une lande ne se revendique pas" : null;
    if (non) this.signaler("objectif_impossible", id, `« ${titre} » vise la case ${r} : ${non}.`, r);
  }

  /** Ce qui empêche de prendre une case, dit comme le jeu le dit. */
  private pourquoi(r: number): string {
    const map = this.p.map();
    if (map.statuts.get(r) === "possede") return "déjà à vous";
    if (map.fermees.has(r)) return "case fermée";
    if (map.hidden.has(r)) return "encore sous la brume";
    if (map.fiches[r]?.biome === "landes") return "lande";
    if (!map.toucheTerritoire(r)) return "ne touche pas vos terres";
    return this.p.choixRevendiquer(r).bloque ?? "libre";
  }

  /* ---------- troupes ---------- */

  private troupes(jour: number): void {
    const jeu = this.p.jeu(), map = this.p.map(), B = jeu.bataille;
    const enCombat = (id: number) => !!B.combatSur(id);
    // aucune flèche sans sa troupe
    for (const a of ecran.annonces) {
      const b = ecran.bandes.get(a.id);
      if (b && b.a >= 0.05) { this.seules.delete(a.id); continue; }
      // une troupe qui sort de la brume apparaît en fondu : on laisse passer ce court instant
      const depuis = this.seules.get(a.id) ?? jour;
      this.seules.set(a.id, depuis);
      if (jour - depuis >= DELAI_FLECHE) this.signaler("fleche_sans_bande", "", `Flèche de la case ${a.de} vers la case ${a.vers}, aucune troupe dessinée au départ.`, a.vers ?? a.de);
    }
    // aucune case en train d'être prise sans une troupe qu'on voit
    const enPrise = new Set<number>();
    for (const j of ecran.jauges) {
      const f = map.fiches.find((x) => { const [a, b] = this.p.centreEcran(x.id); return Math.hypot(a - j.x, b - j.y) < 1; });
      if (!f) continue;
      enPrise.add(f.id);
      const la = B.bandes.some((b) => b.pv > 0 && b.tuile === f.id && ecran.bandes.has(b.id)) || enCombat(f.id);
      const x = this.prises.get(f.id);
      // C580 : une annexion interrompue redescend sans jauge ; toute jauge sans sa troupe est un défaut
      if (la || !x) this.prises.set(f.id, { jour, p: j.p });
      else if (jour - x.jour > DELAI_PRISE) this.signaler("prise_sans_troupe", f.id, `Case ${f.id} prise à ${Math.round(j.p * 100)} %, aucune troupe dessinée dessus depuis ${DELAI_PRISE} jours.`, f.id);
    }
    // C580 : le liseré violet « en train d'être prise » sur une case découverte, toujours avec la troupe qui annexe
    for (const [id, st] of map.statuts) {
      if (st !== "corruption" || map.hidden.has(id)) continue;
      enPrise.add(id);
      const la = B.bandes.some((b) => b.pv > 0 && b.tuile === id && ecran.bandes.has(b.id)) || enCombat(id);
      const x = this.prises.get(id);
      if (la || !x) this.prises.set(id, { jour, p: 0 });
      else if (jour - x.jour > DELAI_PRISE) this.signaler("prise_sans_troupe", id, `Case ${id} montrée en train d'être prise (liseré violet), aucune troupe dessinée dessus depuis ${DELAI_PRISE} jours.`, id);
    }
    for (const id of [...this.prises.keys()]) if (!enPrise.has(id)) this.prises.delete(id);
    // règle de la brume (C562, Thomas, 2026-12-22 10 h 50) : une troupe se voit quand elle le doit, et seulement là
    for (const b of B.bandes) {
      if (b.pv <= 0 || (enCombat(b.tuile) && b.vers === undefined) || b.tuile === map.citadelle) { this.ecarts.delete(b.id); continue; }
      const e = ecran.bandes.get(b.id), peinte = !!e && e.a >= 0.05, doit = this.doitSeVoir(b, jour);
      const r = e ? map.regionAt(e.x, e.y) : null;
      const ecart = peinte !== doit ? (doit ? "troupe_clignote" : "troupe_cachee_vue") : peinte && !e.ombre && r !== null && map.hidden.has(r) ? "troupe_couleur_brume" : null;
      const avant = this.ecarts.get(b.id);
      if (ecart === null) { this.ecarts.delete(b.id); continue; }
      if (avant?.regle !== ecart) { this.ecarts.set(b.id, { regle: ecart, jour }); continue; }
      // le fondu d'apparition ou de disparition prend un court instant
      if (jour - avant.jour >= DELAI_FONDU) this.signaler(ecart, "", `Troupe ${b.id}, case ${b.tuile}${b.vers === undefined ? " à l'arrêt" : ` vers ${b.vers}`} : ${DELAI_FONDU} jours de suite.`, b.tuile);
    }
    // Thomas, 2026-12-22 et 23 (« les squelettes n'apparaissent pas ») : la troupe était bien peinte, mais hors de la carte
    for (const b of B.bandes) {
      const e = ecran.bandes.get(b.id), f = map.fiches[b.tuile];
      if (!e || !f || b.pv <= 0 || b.vers !== undefined || Math.hypot(e.x - f.x, e.y - f.y) <= LOIN) { this.loin.delete(b.id); continue; }
      const depuis = this.loin.get(b.id) ?? jour;
      this.loin.set(b.id, depuis);
      if (jour - depuis >= DELAI_LOIN) this.signaler("troupe_loin", "", `Troupe ${b.id} à l'arrêt sur la case ${b.tuile}, dessinée à ${Math.round(Math.hypot(e.x - f.x, e.y - f.y))} px de là.`, b.tuile);
    }
    for (const id of [...this.ecarts.keys()]) if (!B.bandes.some((b) => b.id === id)) this.ecarts.delete(id);
  }

  /**
   * D218 (Thomas, 2026-12-27 15 h 09 : « J'ai encore des troupes qui sont passées à travers l'eau ») : la règle ne
   * regardait qu'une fois par jour, et seulement les troupes en marche : une marche rapide (assaut de la Lune Noire,
   * bande provoquée) ou un saut d'une image à l'autre passait entre deux relevés. Elle regarde maintenant chaque image,
   * les troupes arrêtées comme en marche, et le trait entre deux places successives d'une même troupe.
   */
  private eauImage(): void {
    const map = this.p.map();
    if (map.gele) { this.places.clear(); return; }
    const vues = new Map<string, [number, number]>();
    for (const [id, e] of ecran.bandes) if (id < 1e6 /* D441 : une vision traverse le fleuve, c'est son seul indice */ && !e.ombre && e.a >= 0.05) vues.set(`bande ${id}`, [e.x, e.y]);
    if (!map.barques) for (const [id, e] of this.p.escouades()) vues.set(`escouade ${id}`, [e.x, e.y]);
    for (const [qui, [x, y]] of vues) {
      this.eau(qui, x, y);
      const p = this.places.get(qui);
      if (p) {
        const d = Math.hypot(x - p[0], y - p[1]), n = Math.ceil(d / 3);
        let mouille = 0;
        for (let i = 1; i < n; i++) if (this.mouillePoint(p[0] + ((x - p[0]) * i) / n, p[1] + ((y - p[1]) * i) / n)) mouille++;
        // un saut au-dessus de l'eau : plus de 12 px d'eau entre deux images
        if (mouille * 3 > 12) {
          const [genre, id] = qui.split(" ");
          const e = genre === "escouade" ? (this.p.jeu().escouades as { id: number; tuile: number; vers?: number; depart?: number; arrivee?: number }[]).find((k) => String(k.id) === id) : undefined;
          const etat = e ? ` [escouade ${e.id} tuile ${e.tuile} vers ${e.vers ?? "-"} depart ${Math.round((e.depart ?? -1) * 10) / 10} arrivee ${Math.round((e.arrivee ?? -1) * 10) / 10} jour ${Math.round(this.p.horloge().jour * 10) / 10} de ${Math.round(p[0])},${Math.round(p[1])} a ${Math.round(x)},${Math.round(y)}]` : ` [de ${Math.round(p[0])},${Math.round(p[1])} a ${Math.round(x)},${Math.round(y)}]`;
          this.signaler("troupe_sur_eau", genre, `Une ${genre} saute au-dessus de l'eau d'une image à l'autre (${Math.round(d)} px) près de la case ${map.regionAt(x, y)}.${etat}`, map.regionAt(x, y));
        }
      }
      this.places.set(qui, [x, y]);
    }
    for (const k of [...this.places.keys()]) if (!vues.has(k)) this.places.delete(k);
  }

  /**
   * D446 (Thomas, 1/1/2027 : « J'ai encore des collisions de troupes ennemies ») : D367 et D410 comptaient les bandes par
   * région dans l'état du jeu ; aucune règle ne regardait l'écran. Ici, les hommes de deux bandes (ou d'une bande et d'une
   * mêlée) dessinés les uns sur les autres plus de DELAI_CHEVAUCHE jours de suite. Un croisement bref en marche passe.
   */
  private chevauches = new Map<string, { jour: number; vu: number }>();
  private chevauche(jour: number): void {
    const B = this.p.jeu().bataille, map = this.p.map();
    const groupes: { id: string; tuile: number; pieds: [number, number][] }[] = [];
    for (const [id, e] of ecran.bandes) {
      const b = B.bandes.find((x) => x.id === id);
      if (b && e.a >= 0.3) groupes.push({ id: `${b.famille} ${id} (${b.cranes} crânes, case ${b.tuile}${b.vers === undefined ? "" : ` vers ${b.vers}`})`, tuile: b.tuile, pieds: e.pieds });
    }
    for (const c of B.combats) {
      if (map.hidden.has(c.tuile)) continue;
      const f = map.fiches[c.tuile], R = 10 + 6 * Math.max(2, c.groupes), pieds: [number, number][] = [[f.x, f.y + 6]];
      for (let k = 0; k < 8; k++) pieds.push([f.x + Math.cos((k * Math.PI) / 4) * R * 0.8, f.y + 6 + Math.sin((k * Math.PI) / 4) * R * 0.5]);
      groupes.push({ id: `mêlée de la case ${c.tuile}`, tuile: c.tuile, pieds });
    }
    for (let i = 0; i < groupes.length; i++) for (let j = i + 1; j < groupes.length; j++) {
      const A = groupes[i], C = groupes[j];
      if (A.pieds.filter(([x, y]) => C.pieds.some(([u, v]) => Math.hypot(x - u, (y - v) * 1.3) < 7)).length < 3) continue;
      const cle = `${A.id.split(" (")[0]}/${C.id.split(" (")[0]}`, x = this.chevauches.get(cle);
      if (!x) { this.chevauches.set(cle, { jour, vu: jour }); continue; }
      x.vu = jour;
      if (jour - x.jour >= DELAI_CHEVAUCHE) this.signaler("troupes_chevauchees", "", `${A.id} et ${C.id}, l'une sur l'autre depuis ${DELAI_CHEVAUCHE} jours.`, A.tuile);
    }
    // une courte éclipse (fondu, pas de côté) ne remet pas le compte à zéro
    for (const [k, x] of this.chevauches) if (jour - x.vu > 0.5) this.chevauches.delete(k);
  }

  private mouillePoint(x: number, y: number): boolean {
    const map = this.p.map(), ponts = (map as unknown as { ponts: [number, number][] }).ponts;
    return map.surEau(x, y) && !ponts.some(([a, b]) => Math.hypot(a - x, b - y) < 34);
  }

  /** Une fois par jour : une case refusée « Ennemis sur la case » doit montrer ses ennemis (là, ou en route vers elle). */
  private invisibles(jour: number): void {
    const map = this.p.map(), B = this.p.jeu().bataille;
    for (const f of map.fiches) {
      const id = f.id;
      const refusee = !map.hidden.has(id) && !map.statuts.get(id) && f.biome !== "landes" && map.toucheTerritoire(id) || map.statuts.get(id) === "corrompu" || map.statuts.get(id) === "corruption";
      const raison = refusee ? this.p.raison(id) : undefined;
      const vus = !raison || !/ennemi/i.test(raison) || !!B.combatSur(id) || B.bandes.some((b) => (b.tuile === id || b.vers === id) && ecran.bandes.has(b.id));
      if (vus || map.hidden.has(id)) { this.hantees.delete(id); continue; }
      const depuis = this.hantees.get(id) ?? jour;
      this.hantees.set(id, depuis);
      if (jour - depuis >= DELAI_PRISE) this.signaler("ennemis_invisibles", id, `Case ${id} : refusée pour « ${raison} » depuis ${DELAI_PRISE} jours, aucune troupe dessinée (occupation ${Math.round(B.corruption[id] ?? 0)} %).`, id);
    }
  }

  /**
   * À l'arrêt : case découverte, ou cachée qui touche le territoire. En annonce : pareil, ou arrivée découverte. En
   * marche : départ ou arrivée découverts. Sinon, rien.
   */
  private doitSeVoir(b: Bande, jour: number): boolean {
    const map = this.p.map(), vu = (id: number): boolean => !map.hidden.has(id), nous = (id: number): boolean => map.statuts.get(id) === "possede";
    if (b.vers !== undefined && b.depart !== undefined && jour >= b.depart) return vu(b.tuile) || vu(b.vers);
    return vu(b.tuile) || nous(b.tuile) || map.voisins(b.tuile).some(nous) || (b.vers !== undefined && vu(b.vers));
  }

  private eau(qui: string, x: number, y: number): void {
    const map = this.p.map();
    if (!this.mouillePoint(x, y)) { this.mouille.delete(qui); return; }
    const n = (this.mouille.get(qui) ?? 0) + 1;
    this.mouille.set(qui, n);
    // une image seule peut frôler la rive ; trois images de suite, c'est un trajet
    if (n >= 3) {
      // état de la troupe pour trouver la cause (D218)
      const [genre, id] = qui.split(" ");
      const b = genre === "bande" ? (this.p.jeu().bataille.bandes as Bande[]).find((k) => String(k.id) === id) : undefined;
      const es = genre === "escouade" ? (this.p.jeu().escouades as { id: number; tuile: number; vers?: number; depart?: number; arrivee?: number; mort?: boolean }[]).find((k) => String(k.id) === id) : undefined;
      const etatE = es ? ` [escouade ${es.id} tuile ${es.tuile} vers ${es.vers ?? "-"} depart ${Math.round((es.depart ?? -1) * 10) / 10} arrivee ${Math.round((es.arrivee ?? -1) * 10) / 10} mort ${es.mort ? 1 : 0} point ${Math.round(x)},${Math.round(y)} o ${JSON.stringify([(es as { ox?: number }).ox, (es as { oy?: number }).oy, (es as { st?: number }).st, (es as { sx?: number }).sx, (es as { sy?: number }).sy].map((v) => v === undefined ? null : Math.round(v)))} jour ${Math.round(this.p.horloge().jour * 10) / 10} glace ${(map as unknown as { glace?: boolean }).glace ? 1 : 0} chemin ${(() => { const P = ((window as unknown as { darkmoon: { positionsEscouades(): [number, { ch?: { pts: [number, number][] } }][] } }).darkmoon.positionsEscouades().find((z) => z[0] === es.id) ?? [])[1]; const pts = P?.ch?.pts ?? []; const w = pts.filter(([a, c]) => this.mouillePoint(a, c)); return `${pts.length} pts, ${w.length} mouillés ${JSON.stringify(w.slice(0, 4).map(([a, c]) => [Math.round(a), Math.round(c)]))} debut ${JSON.stringify(pts[0]?.map(Math.round))} fin ${JSON.stringify(pts[pts.length - 1]?.map(Math.round))}`; })()} cachees ${[...map.hidden].length} autres ${(this.p.jeu().escouades as { id: number; tuile: number; vers?: number }[]).filter((k) => k.id !== es.id).map((k) => `${k.id}:${k.tuile}>${k.vers ?? "-"}`).join(",")}]` : "";
      const etat = b ? ` [bande ${b.id} tuile ${b.tuile} vers ${b.vers ?? "-"} ordre ${(b as { ordre?: number }).ordre ?? "-"} depart ${Math.round((b.depart ?? -1) * 10) / 10} arrivee ${Math.round((b.arrivee ?? -1) * 10) / 10} jour ${Math.round(this.p.horloge().jour * 10) / 10} xy ${Math.round(x)},${Math.round(y)} ${b.assaut ? "assaut" : ""} ${b.provoqueA !== undefined ? "provoquee" : ""} trace ${JSON.stringify((window as unknown as { darkmoon: { traceBande(i: number): unknown } }).darkmoon.traceBande(b.id))}]` : "";
      this.signaler("troupe_sur_eau", genre, `Une ${genre} marche sur l'eau près de la case ${map.regionAt(x, y)}.${etat}${etatE}`, map.regionAt(x, y));
    }
  }

  /* ---------- carte ---------- */

  private carte(): void {
    const map = this.p.map(), jeu = this.p.jeu();
    for (const id of map.cadenas) if (!map.fermees.has(id)) this.signaler("cadenas_fantome", "", `Cadenas sur la case ${id}, qui n'est pas fermée.`, id);
    for (const f of (jeu.foyers ?? []) as { tuile: number; eteint?: boolean }[]) {
      const st = map.statuts.get(f.tuile);
      if (!f.eteint && (st === "possede" || st === "conquete")) this.signaler("foyer_chez_vous", f.tuile, `Foyer actif sur la case ${f.tuile}, qui est à vous.`, f.tuile);
    }
  }
}
