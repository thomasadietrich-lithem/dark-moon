/** Les escouades : défendre les terres, reprendre les cases perdues, aller chercher les bandes d'un objectif, se soigner. */
import type { Prises, Profil } from "./prises";
import type { Escouade } from "../../src/core/jeu";
import { GRADES, statsBande, STATS_RANG, gradeDe, hommesDebout, multAnnee, type Bande } from "../../src/core/combat";

interface Cible { tuile: number; bandes: Bande[]; poids: number; quoi: string }

/** Part de vie qu'il faut à l'escouade pour réveiller les gardiens d'un foyer. */
const VIE_PURIFIER = 0.8;

export class Armee {
  /** Les objectifs du moment qui demandent d'aller au combat, ou de poster une escouade. */
  chasser = false;
  /** Ne sort plus de ses terres (profil casanier, D148). */
  casanier = false;
  poster = false;
  /** Case à nettoyer en priorité : elle coupe la route d'une de nos cases. */
  passage: number | null = null;

  constructor(private p: Prises, private profil: Profil, private noter: (s: string) => void) {}

  private possede(id: number): boolean {
    return this.p.map().statuts.get(id) === "possede";
  }

  /** D263 : régions de l'objectif « purifier », même loin de nos terres. */
  nids: number[] = [];
  /** D441 : bande retranchée à attirer, et région où l'attendre. */
  piege: { region: number; depuis: number } | null = null;
  /** Campagne 2 : familles malades à rattraper. */
  familles: number[] = [];
  /** D432 : région devant la charrette à escorter. */
  escorter: number | null = null;
  /** D441 : ponts où poster une escouade. */
  ponts: number[] = [];
  /** D441 : où se placer pour pousser la marche des malades ; régions à laisser libres. */
  pousser: number[] = [];
  /** D441, le partage du seigle : aller au hameau passe avant les foyers à purifier. */
  insister = false;
  /** Cases qui portent un foyer allumé. */
  private foyers(): number[] {
    return ((this.p.jeu().foyers ?? []) as { tuile: number; eteint?: boolean }[]).filter((f) => !f.eteint).map((f) => f.tuile);
  }

  /** Bandes que le joueur voit : sur une case découverte, ou en route vers une case découverte. */
  visibles(): Bande[] {
    const map = this.p.map();
    return this.p.jeu().bataille.bandes.filter((b) => b.pv > 0 && (!map.hidden.has(b.tuile) || (b.vers !== undefined && !map.hidden.has(b.vers))));
  }

  /** Crânes de la pire troupe vue jusqu'ici. */
  pire = 0;

  /** Crânes des troupes visibles sur nos terres, en route vers elles ou juste à côté. */
  menace(): number {
    const map = this.p.map(), pres = (id: number): boolean => this.possede(id) || map.voisins(id).some((v) => this.possede(v));
    let n = 0;
    for (const b of this.visibles()) {
      this.pire = Math.max(this.pire, b.cranes);
      if (pres(b.vers ?? b.tuile)) n += b.cranes;
    }
    return n;
  }

  /** Un joueur ralentit le jeu : combat en cours, ou troupe en marche vers une de nos cases. */
  alerte(): boolean {
    const B = this.p.jeu().bataille;
    return this.p.jeu().escouades.some((e) => e.vers === undefined && !!B.combatSur(e.tuile)) || this.visibles().some((b) => this.possede(b.vers ?? b.tuile));
  }

  /** Vie qui resterait à l'escouade (0 à 1) contre ces bandes, au dé moyen ; négatif = part de vie qui reste à l'ennemi. */
  pronostic(e: Escouade, bandes: Bande[], tuile: number, soutiens: number): number {
    const jeu = this.p.jeu(), mult = multAnnee(this.p.horloge().jour);
    const s = STATS_RANG[Math.min(2, Math.max(0, jeu.rangMilitaire))];
    const g = GRADES[gradeDe(e.xp ?? 0)].degats;
    let a = e.pv ?? s.hommes * s.pvHomme;
    const max = e.pvMax ?? s.hommes * s.pvHomme;
    const pv = bandes.map((b) => b.pv);
    const total = bandes.reduce((t, b) => t + b.pvMax, 0) || 1;
    const garde = this.possede(tuile) ? 0.8 : 1;
    for (let j = 0; j < 80; j++) {
      const degE = bandes.reduce((t, b, i) => t + hommesDebout(pv[i], statsBande(b).pvMembre * mult) * statsBande(b).degats * mult, 0) * garde;
      let degA = hommesDebout(a, s.pvHomme) * s.degats * g * (1 + 0.25 * Math.min(2, soutiens));
      for (let i = 0; i < pv.length && degA > 0; i++) {
        const pris = Math.min(pv[i], degA);
        pv[i] -= pris;
        degA -= pris;
      }
      if (pv.every((x) => x <= 0)) return Math.max(0, a) / max;
      a -= degE;
      if (a <= 0) return -pv.reduce((t, x) => t + x, 0) / total;
    }
    return 0;
  }

  private soutiens(tuile: number, sauf: Escouade): number {
    const map = this.p.map(), v = map.voisinsAPied(tuile, false);
    let n = tuile !== map.citadelle && v.includes(map.citadelle) ? 1 : 0;
    for (const e of this.p.jeu().escouades) if (e !== sauf && e.vers === undefined && v.includes(e.tuile) && !this.p.jeu().bataille.combatSur(e.tuile)) n++;
    return Math.min(2, n);
  }

  private cibles(): Cible[] {
    const map = this.p.map(), jeu = this.p.jeu();
    const parCase = new Map<number, Bande[]>();
    for (const b of this.visibles()) {
      const t = b.vers !== undefined && !map.hidden.has(b.vers) ? b.vers : b.tuile;
      parCase.set(t, [...(parCase.get(t) ?? []), b]);
    }
    const out: Cible[] = [];
    for (const [tuile, bandes] of parCase) {
      if (map.hidden.has(tuile) || map.fermees.has(tuile)) continue;
      if (tuile === this.piege?.region) { out.push({ tuile: this.piege.depuis, bandes: [], poids: 6, quoi: "attendre la bande du pont" }); continue; }
      const pres = map.voisins(tuile).some((v) => this.possede(v));
      const poids = tuile === map.citadelle ? 10 : this.possede(tuile) ? 8 : this.casanier ? 0 : bandes.some((b) => b.butFixe) ? 6 : this.chasser ? 5 : pres ? 3 : 0;
      if (poids) out.push({ tuile, bandes, poids, quoi: tuile === map.citadelle ? "défendre la citadelle" : this.possede(tuile) ? "défendre" : "chasser" });
    }
    for (const id of [...Object.keys(jeu.feux ?? {}).map(Number), ...(jeu.perdues ?? [])]) {
      if (out.some((c) => c.tuile === id) || map.hidden.has(id)) continue;
      // le pont pris par la bande qu'il faut attirer : l'attendre en face, pas l'attaquer (graine 82, 523 jours)
      if (id === this.piege?.region) { if (!out.some((c) => c.tuile === this.piege!.depuis)) out.push({ tuile: this.piege.depuis, bandes: [], poids: 6, quoi: "attendre la bande du pont" }); continue; }
      out.push({ tuile: id, bandes: [], poids: jeu.feux?.[id] ? 9 : 7, quoi: "reprendre" });
    }
    // une escouade à l'arrêt purifie (bouton) une case corrompue ; on ne s'en occupe que si elle touche nos terres
    for (const k of Object.keys(jeu.bataille.corruption)) {
      const id = Number(k);
      // D152 : seule une région corrompue en entier se purifie (au bouton) ; un sol souillé se revendique directement
      if (map.hidden.has(id) || map.fermees.has(id) || out.some((c) => c.tuile === id) || (jeu.bataille.corruption[id] ?? 0) < 100) continue;
      if (this.possede(id) || id === this.passage || map.voisinsTerre(id).some((v) => this.possede(v))) out.push({ tuile: id, bandes: [], poids: id === this.passage ? 7 : 2, quoi: "purifier" });
    }
    // un foyer s'éteint avec une escouade dessus : la roue propose alors « Purifier », et ses gardiens sortent
    for (const id of this.foyers()) {
      if (map.hidden.has(id) || map.fermees.has(id) || out.some((c) => c.tuile === id)) continue;
      const vise = this.nids.includes(id);
      if (vise || this.possede(id) || map.voisinsTerre(id).some((v) => this.possede(v))) out.push({ tuile: id, bandes: [], poids: vise || id === this.passage ? 7 : 4, quoi: "éteindre le foyer" });
    }
    // D432 : avec la charrette, une région devant ; une bande sur nos terres passe avant, et la charrette attend
    if (this.escorter !== null && !out.some((c) => c.tuile === this.escorter)) out.push({ tuile: this.escorter, bandes: [], poids: 7.5, quoi: "escorter" });
    for (const id of this.pousser) if (!out.some((c) => c.tuile === id)) out.push({ tuile: id, bandes: [], poids: this.insister ? 14 : 7.4, quoi: "pousser la marche" });
    for (const id of this.ponts) if (!out.some((c) => c.tuile === id)) out.push({ tuile: id, bandes: [], poids: 7.6, quoi: "tenir le pont" });
    for (const id of this.familles) if (!map.hidden.has(id) && !out.some((c) => c.tuile === id)) out.push({ tuile: id, bandes: [], poids: 6.5, quoi: "rattraper une famille" });
    // campagne 2, chapitre 5 : une escouade trouve les malades cachés de la région où elle va
    for (const [k, inf] of Object.entries(jeu.maladie?.infectees ?? {})) {
      const id = Number(k);
      if (inf.cachee && !out.some((c) => c.tuile === id)) out.push({ tuile: id, bandes: [], poids: 4, quoi: "chercher les malades" });
    }
    // D178 : le casanier ne quitte jamais ses terres, même pour purifier ou éteindre un foyer (avant : mêmes parties que « honnete »)
    const chezLui = out.filter((c) => !this.casanier || this.possede(c.tuile) || c.quoi === "reprendre");
    return chezLui.sort((a, b) => b.poids - a.poids);
  }

  /** Fait marcher une escouade, en touchant l'escouade puis la case, comme le joueur. */
  marcher(e: Escouade, vers: number, pourquoi: string): boolean {
    const map = this.p.map();
    if ((e.vers ?? e.tuile) === vers || map.hidden.has(vers) || map.fermees.has(vers)) return false;
    if (vers !== map.citadelle && this.p.jeu().escouades.some((x) => x !== e && (x.vers ?? x.tuile) === vers)) return false;
    if (!this.p.atteignable(e.tuile, vers)) return false;
    const f = map.fiches[vers];
    // plusieurs points de la case : le premier peut tomber sur une caisse ou sur une autre escouade
    for (const [dx, dy] of [[0, 6], [18, 0], [-18, 0], [0, -18], [0, 24]]) {
      const [x, y] = map.terreProche(f.x + dx, f.y + dy, vers);
      if (map.regionAt(x, y) !== vers) continue;
      this.p.prendreEscouade(e.id);
      this.p.toucher(x, y);
      if (e.vers === vers) {
        this.noter(`escouade ${e.id} vers ${vers} : ${pourquoi}`);
        return true;
      }
    }
    return false;
  }

  /** Case à nous où une escouade se soigne et récolte, le plus près possible de la menace. */
  private repos(e: Escouade): number | null {
    const map = this.p.map(), jeu = this.p.jeu();
    const danger = new Set(this.visibles().flatMap((b) => [b.tuile, b.vers ?? b.tuile]));
    const prises = new Set(jeu.escouades.filter((x) => x !== e).map((x) => x.vers ?? x.tuile));
    let best: number | null = null, n = -Infinity;
    for (const [id, st] of map.statuts) {
      if (st !== "possede" || id === map.citadelle || danger.has(id) || prises.has(id) || !this.p.atteignable(e.tuile, id)) continue;
      const f = map.fiches[id];
      const bat = jeu.batiments.get(id)?.niveau ?? 0;
      const note = (f.ressource && (f.ressource as string) !== "friche" ? 3 : 0) + (bat > 0 ? 3 : 0) - map.anneau(id) + (id === (e.vers ?? e.tuile) ? 2 : 0);
      if (note > n) [best, n] = [id, note];
    }
    return best;
  }

  jouer(): void {
    const jeu = this.p.jeu(), map = this.p.map(), B = jeu.bataille;
    const cibles = this.cibles();
    const prises = new Set<number>();
    for (const e of jeu.escouades.filter((x) => !x.envoi).sort((a, b) => (b.pv ?? 999) - (a.pv ?? 999))) {
      const vie = (e.pv ?? 1) / (e.pvMax ?? 1);
      const ici = B.bandes.filter((b) => b.tuile === e.tuile && b.vers === undefined && b.pv > 0);
      if (e.vers === undefined && B.combatSur(e.tuile) && ici.length) {
        // un combat perdu d'avance se quitte tant qu'il reste des hommes : une escouade morte coûte 4 habitants et 5 de Peur
        if (e.tuile !== map.citadelle && this.pronostic(e, ici, e.tuile, this.soutiens(e.tuile, e)) < 0 && vie < 0.75) {
          const abri = this.repos(e) ?? map.citadelle;
          if (!this.marcher(e, abri, "se replier")) this.marcher(e, map.citadelle, "se replier");
        } else prises.add(e.tuile);
        continue;
      }
      if (e.vers !== undefined) {
        const c = cibles.find((x) => x.tuile === e.vers);
        // en route : on ne change d'avis que si le combat est devenu perdu
        if (!c?.bandes.length || this.pronostic(e, c.bandes, c.tuile, this.soutiens(c.tuile, e)) >= 0) {
          prises.add(e.vers);
          continue;
        }
      }
      // contrôle du 28/12 (libre:5266) : une escouade qui a provoqué une bande l'attend sur place ; avant, le robot
      // l'envoyait ailleurs pendant que la bande arrivait, et le combat n'avait jamais lieu
      if (e.vers === undefined && B.bandes.some((b) => b.pv > 0 && b.provoqueA !== undefined && this.p.horloge().jour - b.provoqueA < 20 && (b.vers === e.tuile || b.ordre === e.tuile))) {
        prises.add(e.tuile);
        continue;
      }
      const foyer = e.vers === undefined && !ici.length ? this.p.purifier(e.tuile) : null;
      if (foyer && !foyer.bloque && vie >= VIE_PURIFIER) {
        this.noter(`purifier le foyer de ${e.tuile}`);
        foyer.valider();
        prises.add(e.tuile);
        continue;
      }
      // D154 : une escouade en forme, au repos sur nos terres, provoque une bande voisine qu'elle bat
      if (!this.casanier && this.escorter === null && e.vers === undefined && !ici.length && vie >= 0.8 && (this.possede(e.tuile) || e.tuile === this.piege?.depuis)) {
        const pres = new Set(this.p.map().voisinsTerre(e.tuile));
        const cible = this.visibles().find((b) => pres.has(b.tuile) && !prises.has(b.tuile)
          && this.pronostic(e, [b], e.tuile, this.soutiens(e.tuile, e)) >= this.profil.prudence);
        const prov = cible ? this.p.provoquer(cible.tuile) : null;
        if (cible && prov && !prov.bloque) {
          this.noter(`provoquer la bande de ${cible.tuile}`);
          prov.valider();
          prises.add(cible.tuile);
          prises.add(e.tuile);
          continue;
        }
      }
      let ordre: Cible | undefined;
      for (const c of cibles) {
        // les gardiens d'un foyer se réveillent avec une escouade en forme, sinon elle va d'abord se soigner
        // (D263 : pareil pour un sol corrompu, sinon une escouade blessée y restait des mois sans se soigner)
        if (vie < VIE_PURIFIER && !c.bandes.length && (c.quoi === "purifier" || this.foyers().includes(c.tuile))) continue;
        if (prises.has(c.tuile) || (c.tuile !== e.tuile && !this.p.atteignable(e.tuile, c.tuile))) continue;
        const reste = c.bandes.length ? this.pronostic(e, c.bandes, c.tuile, this.soutiens(c.tuile, e)) : c.quoi === "escorter" || c.quoi === "tenir le pont" || c.quoi === "pousser la marche" || c.quoi === "rattraper une famille" ? 1 : vie; // la route est à nous : elle s'y soigne aussi
        if (reste >= this.profil.prudence * (c.poids >= 9 ? 0.5 : c.poids <= 3 ? 1.6 : 1)) { ordre = c; break; }
      }
      if (ordre) {
        prises.add(ordre.tuile);
        this.marcher(e, ordre.tuile, ordre.quoi);
        continue;
      }
      // rien à faire : se soigner et récolter sur une case à nous
      const abri = this.repos(e);
      if (abri !== null && (this.poster || vie < 1 || !this.possede(e.tuile) || e.tuile === map.citadelle)) this.marcher(e, abri, vie < 1 ? "se soigner" : "monter la garde");
    }
  }
}
