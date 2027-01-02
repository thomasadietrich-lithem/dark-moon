/** Campagne 2, « La maison à l'écart » (D441) : envoyer les lépreux soigner, puis arrêter la foule. Règles : src/core/lepreux.ts. */
import { tr } from "../i18n/i18n";
import { FOULE, LEPREUX } from "../data/lepreux";
import { avancerFoule, avancerLepreux, envoyerLepreux, fouleNeuve, groupeEn, groupeLibre, lepreuxNeufs, soutiens, suiteFoule, type ContexteFoule, type ContexteLepreux } from "../core/lepreux";
import { dessinerFoule } from "../render/marche";
import type { Jeu } from "../core/jeu";
import type { Choix } from "./radial";

export type MesureLepreux = { type?: string; mefiantes?: number[]; apres?: string; depart?: number; vers?: number; but?: number } | undefined;
export interface OutilsLepreux {
  jeu: () => Jeu;
  jour: () => number;
  objectif: () => { id: string; mesure?: MesureLepreux } | undefined;
  /** Les régions méfiantes du chapitre : elles le restent après l'objectif. */
  mefiantes: () => number[];
  possede: (r: number) => boolean;
  ennemi: (r: number) => boolean;
  infectee: (r: number) => boolean;
  /** Citadelle, lac, région fermée : la foule n'y entre pas. */
  ferme: (r: number) => boolean;
  voisins: (r: number) => number[];
  cachee: (r: number) => boolean;
  centre: (r: number) => [number, number];
  /** Point de la route entre deux régions, à cette part du chemin. */
  route: (de: number, vers: number, part: number) => [number, number];
  zoom: () => number;
  degager: (regions: number[]) => void;
  /** Le mal touche encore une région, si une seule peut l'être ; puis guérison sans remède. */
  infecter: (preferees: number[], jusqua: number) => void;
  guerir: (r: number) => void;
  abimer: () => void;
  effrayer: (n: number) => void;
  mourir: (n: number) => void;
  notifier: (genre: "alerte" | "info", titre: string, texte: string) => void;
  sonner: (nom: "alarme" | "revendication" | "batiment_termine") => void;
}

export class Lepreux {
  constructor(private o: OutilsLepreux) {}

  private mesure(type: string): { id: string; m: NonNullable<MesureLepreux> } | undefined {
    const ob = this.o.objectif();
    return ob?.mesure?.type === type ? { id: ob.id, m: ob.mesure } : undefined;
  }
  private gardee = (r: number): boolean => this.o.jeu().escouades.some((q) => q.tuile === r && q.vers === undefined && (q.pv ?? 1) > 0);
  mefiante = (r: number): boolean => this.o.mefiantes().includes(r);
  private contexte = (): ContexteLepreux => ({ infectee: this.o.infectee, possede: this.o.possede, gardee: this.gardee, mefiante: this.mefiante });
  private contexteFoule = (): ContexteFoule => ({ voisins: this.o.voisins, evitee: (r) => this.o.ferme(r) || this.o.ennemi(r), gardee: this.gardee, infectee: this.o.infectee });
  private foule() { const e = this.o.jeu().foule; return e && !e.finie && this.mesure("foule")?.id === e.objectif ? e : undefined; }
  jourJour(): void { this.soigner(); this.marcher(); }

  // --- les lépreux soigneurs ----------------------------------------------------------------------------------------

  private malades = (): number[] => Object.keys(this.o.jeu().maladie?.infectees ?? {}).map(Number).filter(this.o.possede);
  /** Régions malades où un groupe libre peut partir. */
  aSoigner(): number[] { const e = this.o.jeu().lepreux; return groupeLibre(e) ? this.malades().filter((r) => !groupeEn(e, r) && !this.o.ennemi(r)) : []; }
  /** Région méfiante où un groupe travaille sans escouade. */
  aAccompagner(): number[] { return (this.o.jeu().lepreux?.groupes ?? []).flatMap((g) => (g.region !== undefined && this.mefiante(g.region) && !this.gardee(g.region) ? [g.region] : [])); }
  /** Crânes de la bande finale : un de moins par région qui vous soutient. */
  cranes(n: number): number { return Math.max(LEPREUX.cranesMini, n - soutiens(this.o.jeu().lepreux, this.contexte())); }

  choix(id: number): Choix[] { return [...this.choixSoin(id), ...this.choixCharge(id)]; }
  private choixSoin(id: number): Choix[] {
    const e = this.o.jeu().lepreux;
    if (!e || !this.o.infectee(id) || !this.o.possede(id) || groupeEn(e, id)) return [];
    const bloque = this.o.ennemi(id) ? tr("Chassez d'abord l'ennemi") : groupeLibre(e) ? undefined : tr("Les trois groupes sont partis");
    return [{
      picto: "maison_soins", nom: tr("Envoyer des lépreux"), detail: tr(this.mefiante(id) ? "Région méfiante : gardez-y une escouade, sinon ils sont chassés." : "Ils soignent la région sans dépenser de remède."),
      duree: LEPREUX.soin, prix: {}, sansPrix: true, action: tr("Envoyer des lépreux"), bloque, gris: !!bloque,
      valider: () => { if (!bloque && envoyerLepreux(e, id, this.o.jour())) this.o.sonner("revendication"); },
    }];
  }
  private soigner(): void {
    const x = this.mesure("lepreux"), j = this.o.jeu(), jour = this.o.jour();
    if (x && j.lepreux?.objectif !== x.id) {
      if (x.m.apres && !j.evenementsFaits.includes(x.m.apres) && jour < (j.objDebut[x.id] ?? jour) + LEPREUX.arrivee) return;
      j.lepreux = lepreuxNeufs(x.id);
      this.o.infecter(x.m.mefiantes ?? [], x.m.but ?? 3);
      this.o.notifier("info", tr("Les lépreux proposent leur aide"), tr("Touchez une région malade pour y envoyer un groupe. Les régions méfiantes les chassent si aucune escouade ne les accompagne."));
    }
    const e = j.lepreux;
    if (!e) return;
    for (const f of avancerLepreux(e, jour, this.contexte())) {
      if (f.type === "soignee") {
        this.o.guerir(f.region!);
        this.o.sonner("batiment_termine");
        this.o.notifier("info", tr("Région soignée par les lépreux"), tr("Ses habitants prennent maintenant leur défense."));
      }
      if (f.type === "chassee") { this.o.sonner("alarme"); this.o.notifier("alerte", tr("Les lépreux sont chassés"), tr("On leur a jeté des pierres. Ce groupe pourra repartir dans {n} jours.").replace("{n}", String(LEPREUX.retard))); }
    }
    // assez de régions malades pour finir : le mal revient un peu plus tôt, jamais plus fort
    const m = j.maladie, but = x?.m.but ?? 3;
    if (x && m && e.soignees.length + this.malades().length < but && (m.prochaine === undefined || m.prochaine > jour + LEPREUX.prochaine)) m.prochaine = jour + LEPREUX.prochaine;
  }

  // --- la foule -----------------------------------------------------------------------------------------------------

  /** La région où se placer pour l'arrêter. */
  aBarrer(): number[] { const e = this.foule(), v = e && (e.vers ?? suiteFoule(e, this.contexteFoule())); return v === undefined || v === e!.but ? [] : [v]; }
  private choixCharge(id: number): Choix[] {
    const e = this.foule();
    if (!e || id !== e.region) return [];
    const bloque = this.gardee(id) || this.o.voisins(id).some(this.gardee) ? undefined : tr("Approchez une escouade");
    return [{
      picto: "epees", nom: tr("Charger la foule"), detail: tr("Elle fuit aussitôt. {n} habitants meurent et la Peur monte fortement.").replace("{n}", String(FOULE.morts)), duree: 0, sansDuree: true, prix: {}, sansPrix: true,
      action: tr("Charger la foule"), bloque, gris: !!bloque,
      valider: () => {
        if (bloque || this.foule() !== e) return;
        e.finie = "chargee";
        this.o.mourir(FOULE.morts);
        this.o.effrayer(FOULE.peur);
        this.o.sonner("alarme");
        this.o.notifier("alerte", tr("La foule s'est enfuie"), tr("Vos soldats ont chargé des habitants. Le bourg enterre ses morts."));
      },
    }];
  }
  private marcher(): void {
    const x = this.mesure("foule"), j = this.o.jeu(), jour = this.o.jour();
    if (!x || x.m.depart === undefined || x.m.vers === undefined) return;
    if (j.foule?.objectif !== x.id) {
      j.foule = fouleNeuve(x.id, x.m.depart, x.m.vers, jour);
      this.o.degager([x.m.depart]);
      this.o.sonner("alarme");
      this.o.notifier("alerte", tr("Une foule marche sur la maison de soins"), tr("Placez une escouade dans la région où va sa flèche. À chaque arrêt, {n} habitants rentrent chez eux.").replace("{n}", String(FOULE.rentrent)));
    }
    const e = j.foule;
    for (const f of avancerFoule(e, jour, this.contexteFoule())) {
      if (f === "arretee") { this.o.sonner("revendication"); this.o.notifier("info", tr("La foule s'arrête"), tr("{n} habitants rentrent chez eux. Les autres cherchent un autre chemin.").replace("{n}", String(FOULE.rentrent))); }
      if (f === "grossit") this.o.notifier("alerte", tr("La foule grossit"), tr("Des familles d'une région malade l'ont rejointe."));
      if (f === "rentree") { this.o.sonner("revendication"); this.o.notifier("info", tr("La foule est rentrée"), tr("Les derniers habitants sont repartis sans se battre.")); }
      if (f === "maison") {
        this.o.abimer();
        this.o.effrayer(FOULE.peurMaison);
        this.o.sonner("alarme");
        this.o.notifier("alerte", tr("La maison de soins est saccagée"), tr(e.finie ? "La foule est rentrée chez elle. Réparez la maison de soins." : "Réparez-la. Une autre foule se rassemble déjà."));
      }
    }
    if (e.vers !== undefined && this.o.cachee(e.vers)) this.o.degager([e.vers]);
  }

  /** Étiquette d'une région malade : qui la soigne, ou pourquoi elle est dangereuse. */
  etiquette(r: number): string | undefined {
    const L = this.o.jeu().lepreux, q = groupeEn(L, r), jour = this.o.jour();
    if (!L || !this.o.possede(r)) return undefined;
    if (!q) return this.mefiante(r) ? tr("Région méfiante") : undefined;
    return this.mefiante(r) && !this.gardee(r) ? tr("Lépreux menacés") : tr("Lépreux : encore {n} j").replace("{n}", String(Math.max(0, Math.ceil(LEPREUX.soin - (jour - q.depuis!)))));
  }
  dessiner(g: CanvasRenderingContext2D, t: number): void {
    const jour = this.o.jour();
    const e = this.foule();
    if (!e) return;
    const texte = tr("Foule : {n} habitants").replace("{n}", String(e.gens));
    if (e.vers !== undefined) {
      const [x, y] = this.o.route(e.region, e.vers, Math.min(1, Math.max(0, (jour - e.partie!) / (e.arrivee! - e.partie!))));
      dessinerFoule(g, x, y, t, this.o.zoom(), e.gens, texte, this.o.centre(e.vers), true);
      return;
    }
    const [x, y] = this.o.centre(e.region), v = suiteFoule(e, this.contexteFoule());
    dessinerFoule(g, x, y, t, this.o.zoom(), e.gens, texte, v === undefined ? undefined : this.o.centre(v));
  }
}
