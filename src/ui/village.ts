/** Campagne 2 : le village que l'on installe ailleurs, et les familles que Colin cherche avec sa cloche. Règles : src/core/village.ts. */
import { tr } from "../i18n/i18n";
import { CLOCHE, DEPLACER } from "../data/village";
import { avancerCloche, avancerDemenagement, cachees, cachettesPossibles, clocheNeuve, demenagementNeuf, type ContexteCloche } from "../core/village";
import { dessinerPiste, type TraceDessinee } from "../render/piste";
import type { Jeu } from "../core/jeu";
import type { Choix } from "./radial";

export type MesureVillage = { type?: string; villages?: number[]; caches?: number[]; but?: number } | undefined;
export interface OutilsVillage {
  jeu: () => Jeu;
  jour: () => number;
  objectif: () => { id: string; mesure?: MesureVillage } | undefined;
  citadelle: () => number;
  possede: (r: number) => boolean;
  ennemi: (r: number) => boolean;
  infectee: (r: number) => boolean;
  voisins: (r: number) => number[];
  ferme: (r: number) => boolean;
  /** Une escouade qui va de la première région à la seconde passe-t-elle sur un pont ? */
  pont: (de: number, vers: number) => boolean;
  centre: (r: number) => [number, number];
  degager: (regions: number[]) => void;
  sortir: (de: number, cranes: number, famille: "morts" | "brigands", vise: number) => number;
  /** Les barques, que Colin sait où trouver. */
  barques: () => boolean;
  effrayer: (n: number) => void;
  notifier: (genre: "alerte" | "info", titre: string, texte: string) => void;
  sonner: (nom: "alarme" | "revendication") => void;
}
const SONS = { loin: "Loin", pres: "Près", tout_pres: "Tout près" };

export class Village {
  constructor(private o: OutilsVillage) {}
  private loin = new Map<number, Map<number, number>>();
  /** D'où part chaque escouade, pour savoir à l'arrivée si elle a pris un pont. */
  private marches = new Map<number, { de: number; vers: number }>();

  private mesure(type: string): { id: string; m: NonNullable<MesureVillage> } | undefined {
    const ob = this.o.objectif();
    return ob?.mesure?.type === type ? { id: ob.id, m: ob.mesure } : undefined;
  }
  jourJour(): void { this.deplacer(); this.cloche(); }

  // --- le village déplacé -------------------------------------------------------------------------------------------

  private actif() { const x = this.mesure("deplacer"), e = this.o.jeu().demenagement; return x && e?.objectif === x.id && !e.finie ? e : undefined; }
  private refus(id: number): string | undefined {
    if (!this.o.jeu().batiments.get(id)?.niveau) return tr("Le village veut une région déjà bâtie");
    if (this.o.infectee(id)) return tr("Cette région est malade");
    return this.o.ennemi(id) ? tr("Chassez d'abord l'ennemi") : undefined;
  }
  private offre(id: number): boolean { const e = this.actif(); return !!e && e.vers === undefined && id !== e.de && id !== this.o.citadelle() && this.o.possede(id); }
  eligibles(): number[] { return [...this.o.jeu().batiments.keys()].filter((id) => this.offre(id) && !this.refus(id)); }
  /** Région à garder, une fois le village en route. */
  aGarder(): number | undefined { return this.actif()?.vers; }
  choix(id: number): Choix[] {
    if (!this.offre(id)) return [];
    const bloque = this.refus(id);
    return [{
      picto: "maison", nom: tr("Installer le village ici"), detail: tr("La région ne produit plus rien tant que le village s'y installe."), duree: DEPLACER.marche, prix: {}, sansPrix: true, action: tr("Installer le village ici"), bloque, gris: !!bloque,
      valider: () => {
        const e = this.actif();
        if (bloque || !e || !this.offre(id)) return;
        Object.assign(e, { vers: id, depuis: this.o.jour(), garde: 0 });
        this.o.sonner("revendication");
        this.o.notifier("info", tr("Le village part"), tr("Les familles marchent vers leur nouvelle région. Placez-y une escouade."));
      },
    }];
  }
  private deplacer(): void {
    const x = this.mesure("deplacer"), j = this.o.jeu(), jour = this.o.jour();
    if (!x) return;
    if (j.demenagement?.objectif !== x.id) {
      const l = x.m.villages ?? [];
      j.demenagement = demenagementNeuf(x.id, l.find((r) => this.o.possede(r)) ?? l[0], jour);
    }
    const e = j.demenagement, vers = e.vers;
    for (const f of avancerDemenagement(e, jour, { possede: this.o.possede, ennemi: this.o.ennemi })) {
      if (f === "perdu") { this.o.sonner("alarme"); this.o.notifier("alerte", tr("Le village a fui"), tr("Sa région est tombée. Choisissez-lui une autre place.")); }
      if (f === "arrive") {
        const m = j.maladie;
        if (m) { delete m.infectees[e.de]; m.protegees[e.de] = m.protegees[vers!] = jour + DEPLACER.protege; }
        this.o.notifier("info", tr("Le village est installé"), tr("Gardez sa région trente jours sans ennemi."));
      }
      if (f === "attaque") {
        e.bandes = [this.o.sortir(vers!, DEPLACER.cranes, "morts", vers!), this.o.sortir(e.de, DEPLACER.cranesPillards, "brigands", e.de)];
        this.o.sonner("alarme");
        this.o.notifier("alerte", tr("Deux bandes approchent"), tr("L'une vise les maisons neuves, l'autre veut piller l'ancien village."));
      }
    }
  }

  // --- la cloche de Colin -------------------------------------------------------------------------------------------

  /** Régions d'écart, eau comprise : un son traverse la rivière. */
  private distance = (a: number, b: number): number => {
    let d = this.loin.get(a);
    if (!d) {
      d = new Map([[a, 0]]);
      for (const r of d.keys()) for (const v of this.o.voisins(r)) if (!d.has(v)) d.set(v, d.get(r)! + 1);
      this.loin.set(a, d);
    }
    return d.get(b) ?? 99;
  };
  private contexte(): ContexteCloche {
    const j = this.o.jeu();
    for (const q of j.escouades) if (q.vers !== undefined && q.vers !== q.tuile && this.marches.get(q.id)?.vers !== q.vers) this.marches.set(q.id, { de: q.tuile, vers: q.vers });
    return {
      distance: this.distance, alea: () => j.alea(), libre: (r) => !this.o.possede(r) && !this.o.ennemi(r) && !this.o.ferme(r) && !j.escouades.some((q) => q.tuile === r || q.vers === r),
      postees: j.escouades.filter((q) => q.vers === undefined && (q.pv ?? 1) > 0 && !this.o.ennemi(q.tuile)).map((q) => { const m = this.marches.get(q.id); return { region: q.tuile, pont: m?.vers === q.tuile && this.o.pont(m.de, m.vers) }; }),
    };
  }
  private cloche(): void {
    const x = this.mesure("cloche"), j = this.o.jeu(), jour = this.o.jour(), l = x?.m.caches;
    if (!x || !l) return;
    const c = this.contexte();
    if (j.cloche?.objectif !== x.id) {
      this.loin.clear();
      j.cloche = clocheNeuve(x.id, l, x.m.but ?? 3, jour, c);
      this.o.degager(l);
      const neuves = this.o.barques();
      this.o.notifier("info", tr("Colin monte avec vous"), neuves ? tr("Il sait où les pêcheurs cachent leurs barques : vos escouades peuvent traverser l'eau.") : tr("Dans chaque région, sa cloche dit si une famille est loin ou près."));
    }
    const e = j.cloche;
    if (!cachees(e).length) return;
    for (const f of avancerCloche(e, jour, l, c)) {
      if (f.type === "trouvee") { j.stocks.population += f.malades; this.o.sonner("revendication"); this.o.notifier("info", tr("Famille trouvée"), tr("Elle a répondu à la cloche. {n} malades rejoignent la maison de soins.").replace("{n}", String(f.malades))); }
      if (f.type === "fuite") { this.o.sonner("alarme"); this.o.notifier("alerte", tr("La famille s'est enfuie"), tr("Elle vous a vus passer le pont et a changé de cachette. Arrivez en barque, ou par la même rive.")); }
      if (f.type === "mort") { this.o.effrayer(CLOCHE.peur); this.o.notifier("alerte", tr("Une famille a perdu un malade"), tr("Le temps passe, et personne ne les soigne.")); }
    }
  }
  /** Pour le guide : au début, puis si l'on ne trouve rien depuis longtemps, une région où la cloche sera utile. */
  aEcouter(toujours = false): number[] {
    const x = this.mesure("cloche"), e = this.o.jeu().cloche;
    if (!x?.m.caches || !e || e.objectif !== x.id) return [];
    return toujours || !Object.keys(e.sons).length || this.o.jour() - e.dernier >= CLOCHE.aide ? cachettesPossibles(e, x.m.caches, { distance: this.distance }).slice(0, 1) : [];
  }

  dessiner(g: CanvasRenderingContext2D): void {
    const d = this.actif(), e = this.mesure("cloche") && this.o.jeu().cloche, l: TraceDessinee[] = [];
    const mot = (r: number, texte: string, fraiche: boolean): void => { const [x, y] = this.o.centre(r); l.push({ x, y, texte, fraiche }); };
    if (d?.vers === undefined) { if (d) mot(d.de, tr("Village à déplacer"), true); }
    else {
      mot(d.de, tr("Ancien village"), false);
      if (d.arrive) mot(d.vers, tr("Village : encore {n} j").replace("{n}", String(Math.max(0, Math.ceil(DEPLACER.garde - d.garde)))), true);
      else {
        // l'étiquette fait la route avec les familles
        const [a, b] = this.o.centre(d.de), [x, y] = this.o.centre(d.vers), k = Math.min(1, Math.max(0, (this.o.jour() - d.depuis!) / DEPLACER.marche));
        l.push({ x: a + (x - a) * k, y: b + (y - b) * k, texte: tr("Le village arrive"), fraiche: true });
      }
    }
    if (e) for (const [k, s] of Object.entries(e.sons)) mot(Number(k), tr(SONS[s]), s !== "loin");
    if (l.length) dessinerPiste(g, l);
  }
}
