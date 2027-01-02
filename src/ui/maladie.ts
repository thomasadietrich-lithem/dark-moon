/**
 * Le mal des ardents, côté joueur (campagne 2, D233) : boutons de la roue (région infectée, Herboristerie sur la lande), compteur
 * de remèdes, notifications et dessin sur la carte. Les règles sont dans src/core/maladie.ts.
 */
import { tr } from "../i18n/i18n";
import { BIOME_NOM } from "../data/carte";
import { CUEILLETTE, HERBORISTERIE, MAISON_SOINS, MALADIE } from "../data/maladie";
import type { Prix } from "../data/batiments";
import type { Jeu } from "../core/jeu";
import {
  avancerMaladie, bruler, guerir, infectee, infecter, malades, maladieNeuve, prixSoin, protegee, rechuter, soigner, trouver,
  type ContexteMaladie, type EffetMaladie, type ReglageMaladie,
} from "../core/maladie";
import { RenduMaladie, type CarteMaladie } from "../render/maladie";
import { picto } from "../render/pictos";
import { incendierRegion } from "../render/brulage";
import type { Choix } from "./radial";

export interface Outils {
  jeu: () => Jeu;
  reglage: () => ReglageMaladie | undefined;
  carte: CarteMaladie & { citadelle: number; statuts: Map<number, string>; voisinsTerre(id: number): number[]; explorable(id: number): boolean; toucheTerritoire(id: number): boolean; caseDEau(id: number): boolean; batiments: Map<number, unknown>; setHidden(id: number, v: boolean): void; fiches: { x: number; y: number; biome: string; ressource: string | null }[] };
  jour: () => number;
  ennemi: (id: number) => boolean;
  recherche: (id: string) => boolean;
  /** Une bande est là (un sol souillé ne compte pas : la lande est maudite de toute façon). */
  bande: (id: number) => boolean;
  hiver: () => boolean;
  /** Recherche de l'Herboristerie, sur la roue de la lande comme sur les autres régions (C379). */
  chercher: () => Choix | null;
  /** La carte s'arrête un instant sur cette région (D301). */
  regarder: (id: number) => void;
  notifier: (genre: "alerte" | "info", titre: string, texte: string) => void;
  sonner: (nom: "alarme" | "mort_villageois" | "batiment_termine" | "action_impossible" | "maladie_gagne") => void;
  /** Des squelettes sortent de cette lande. */
  reveiller: (lande: number) => void;
  /** Un village soigné rejoint le joueur, avec ses habitants. */
  rallier: (id: number, habitants: number) => void;
  /** Une production se voit sur la carte : picto qui monte avec « +n » (D346). */
  gagner?: (picto: string, n: number, region: number) => void;
  /** Un habitant meurt du mal (compteurs, fantôme sur la citadelle). */
  mourir: (n: number, region: number) => void;
  /** Ce que l'étiquette d'une région malade dit à la place de « Infectée ». */
  etiquette?: (id: number) => string | undefined;
}

export class Maladie {
  private rendu: RenduMaladie;
  private compteur: HTMLButtonElement | null = null;
  private vu = -1;
  /** La réparation de la maison de soins est en cours. */
  private reparation = false;
  constructor(private o: Outils) {
    this.rendu = new RenduMaladie(() => o.carte);
    this.rendu.precise = (id) => o.etiquette?.(id);
  }
  get etat() { return this.o.jeu().maladie; }
  private aNous = (id: number): boolean => this.o.carte.statuts.get(id) === "possede";
  private nom = (id: number): string => tr(BIOME_NOM[this.o.carte.fiches[id]?.biome] ?? "Région");
  /** Régions à vous qui portent un bâtiment : c'est là que le mal apparaît. */
  private peuplees = (): number[] => [...this.o.jeu().batiments].filter(([id, b]) => id !== this.o.carte.citadelle && b.niveau > 0 && this.aNous(id)).map(([id]) => id);

  /** Où le mal apparaît : d'abord une région bâtie qui n'est pas vitale, sinon n'importe quelle région à nous. */
  private exposees = (): number[] => {
    const c = this.contexte(), m = this.etat, jour = this.o.jour(), libre = (id: number): boolean => !!m && !m.infectees[id] && !protegee(m, id, jour) && !c.exclue(id) && !this.vitale(id);
    const l = this.peuplees().filter(libre);
    return l.length ? l : [...this.o.carte.statuts.keys()].filter((id) => id !== c.citadelle && this.aNous(id) && !(id in (m?.landes ?? {})) && libre(id));
  };

  /** D444, règle 6 : régions malades à la fois dans une vague, trois au plus et la moitié de vos régions bâties, mais deux au moins (l'objectif en demande deux). */
  limiteMalades(): number {
    const n = [...this.o.jeu().batiments.keys()].filter((r) => this.aNous(r) && r !== this.o.carte.citadelle).length;
    // une région bâtie peut tomber pendant que les autres sont malades : un chapitre tenu à la moitié garde cette marge
    return Math.max(2, Math.min(3, Math.floor((this.o.reglage()?.moitie ? n - 1 : n) / 2)));
  }

  /** D314 : la dernière région saine qui donne de la nourriture (ou du bois) ; le mal l'épargne, le royaume peut toujours réagir. */
  private vitale = (id: number, aussi?: Set<number>): boolean => {
    const j = this.o.jeu(), b = j.batiments.get(id)?.produit;
    if (b !== "nourriture" && b !== "bois") return false;
    return ![...j.batiments].some(([k, x]) => k !== id && x.produit === b && x.niveau > 0 && this.aNous(k) && !this.etat?.infectees[k] && !aussi?.has(k));
  };

  /** Dernière source saine de nourriture ou de bois. */
  derniere(id: number): boolean { return this.vitale(id); }

  /** Début de chapitre. */
  commencer(): void {
    const r = this.o.reglage();
    this.o.jeu().maladie = r ? maladieNeuve(r, this.o.jour()) : undefined;
  }

  private contexte(): ContexteMaladie {
    const j = this.o.jeu(), c = this.o.carte;
    const seuil = this.o.reglage()?.cachettes, refuge = this.maisonActive();
    return {
      accueillie: () => refuge, onSeCache: seuil === undefined ? undefined : j.peur >= seuil,
      gardee: (id) => j.escouades.some((e) => e.tuile === id && e.vers === undefined),
      aNous: this.aNous, voisins: (id) => c.voisinsTerre(id), citadelle: c.citadelle,
      exclue: (id) => c.caseDEau(id) || this.estMaison(id) || c.statuts.get(id) === "corrompu" || c.statuts.get(id) === "corruption" || !!j.feux?.[id] || j.cendres?.[id] !== undefined,
      vitale: (id) => this.vitale(id), occupee: this.o.bande, hiver: this.o.hiver(), rythme: this.o.reglage()?.rythme, plafond: this.o.reglage()?.moitie ? this.limiteMalades() : undefined, alea: () => j.alea(),
      apparitions: this.o.reglage()?.apparitions, candidates: this.exposees,
    };
  }

  // --- maison de soins (chapitres 4 et 5) ---------------------------------------------------------------------------

  estMaison(id: number): boolean { return this.o.reglage()?.maison_soins?.region === id; }
  /** Où en est la maison de soins : à bâtir, en chantier, abîmée ou debout. */
  maison(): "rien" | "chantier" | "abimee" | "batie" {
    const r = this.o.reglage()?.maison_soins?.region, j = this.o.jeu();
    if (r === undefined || !this.etat) return "rien";
    if (j.chantiers.some((c) => c.tuile === r && c.batiment === MAISON_SOINS.id)) return "chantier";
    if (!this.aNous(r) || j.batiments.get(r)?.id !== MAISON_SOINS.id) return "rien";
    return this.etat.maisonAbimee ? "abimee" : "batie";
  }
  private maisonActive(): boolean { return this.maison() === "batie"; }
  /** Chapitre 5 : la maison de soins est là dès le départ. */
  poserMaison(): void {
    const m = this.o.reglage()?.maison_soins;
    if (!m?.batie) return;
    this.o.jeu().batiments.set(m.region, { id: MAISON_SOINS.id, niveau: 1, produit: null });
    this.o.carte.batiments.set(m.region, { picto: "maison_soins", niveau: 1 });
  }
  /** Bouton de sa région : la bâtir, ou la réparer. */
  choixMaison(id: number): Choix[] {
    const e = this.maison(), j = this.o.jeu();
    if (!this.estMaison(id) || e === "chantier" || e === "batie") return [];
    const reparer = e === "abimee", prix: Prix = reparer ? { ...MAISON_SOINS.reparer } : { ...MAISON_SOINS.prix }, duree = reparer ? MAISON_SOINS.dureeReparer : MAISON_SOINS.duree;
    return [{
      picto: "maison_soins", nom: tr(reparer ? "Réparer la maison de soins" : "Maison de soins"), detail: tr("Les régions infectées y envoient leurs malades : plus personne n'y meurt du mal."), duree, prix,
      valider: () => { j.lancer({ tuile: id, type: "construction", debut: this.o.jour(), duree, batiment: MAISON_SOINS.id, niveau: 1 }, prix); },
    }];
  }

  /** À chaque image : la maladie avance, et le joueur l'apprend. */
  maj(): void {
    const m = this.etat, j = this.o.jeu();
    this.majCompteur();
    if (!m) return;
    for (const f of avancerMaladie(m, this.o.jour(), this.contexte())) {
      if (f.type === "mort") {
        // D309 (Thomas, 30/12 : « des gens qui meurent, on ne sait pas pourquoi ») : la cause et la région
        this.o.mourir(1, f.region);
        this.o.notifier("alerte", tr("Un malade est mort"), tr("{case} : le mal des ardents y a tué un habitant. Soignez la région pour arrêter les morts.").replace("{case}", this.nom(f.region)));
      }
      else if (f.type === "infection") this.annoncerInfection(f.region, f.de);
      else if (f.type === "reveil") { this.o.notifier("alerte", tr("Des squelettes se réveillent"), tr("La récolte a réveillé des squelettes dans la lande.")); this.o.reveiller(f.region); }
      else if (f.type === "cachee") this.o.notifier("alerte", tr("Malades cachés"), tr("{case} : la Peur est trop haute, les familles ferment leurs volets.").replace("{case}", this.nom(f.region)));
      else if (f.type === "trouvee") { this.o.notifier("info", tr("Malades trouvés"), tr("{case} : votre escouade a trouvé les malades, vous pouvez les soigner.").replace("{case}", this.nom(f.region))); this.o.sonner("batiment_termine"); }
      else if (f.type === "eteinte") this.o.notifier("info", tr("Le mal s'est éteint"), tr("{case} : plus aucun malade, la région reprend le travail.").replace("{case}", this.nom(f.region)));
      else if (f.type === "recolte") this.o.gagner?.("remede", f.n, f.region);
    }
    // maison de soins finie d'être bâtie ou réparée ; détruite, elle n'est plus abîmée mais à rebâtir
    const soins = this.o.reglage()?.maison_soins?.region;
    if (soins !== undefined) {
      const bat = j.batiments.get(soins), chantier = j.chantiers.some((c) => c.tuile === soins && c.batiment === MAISON_SOINS.id);
      if (!bat) m.maisonAbimee = undefined;
      else if (m.maisonAbimee && this.reparation && !chantier) m.maisonAbimee = undefined;
      this.reparation = !!m.maisonAbimee && chantier;
    }
    // Herboristerie finie d'être bâtie
    for (const l of Object.keys(m.landes).map(Number)) if (j.batiments.get(l)?.id === HERBORISTERIE.id) { j.batiments.delete(l); m.cueillettes[l] = { prochaine: this.o.jour() + CUEILLETTE.jours }; }
  }
  /** Une famille malade est restée trop longtemps dans cette région. */
  infecterRegion(id: number): void {
    const m = this.etat;
    if (m && infecter(m, id, this.o.jour(), this.contexte())) this.annoncerInfection(id);
  }
  /** Les lépreux vont soigner : il faut tant de régions malades, celles-ci d'abord, sans jamais dépasser la moitié de vos régions bâties. */
  completer(preferees: number[], jusqua: number): void {
    const l = [...preferees.filter(this.aNous), ...this.exposees()], max = Math.min(jusqua, this.limiteMalades());
    for (const id of l) if (Object.keys(this.etat?.infectees ?? {}).filter((r) => this.aNous(Number(r))).length < max && !this.derniere(id)) this.infecterRegion(id);
  }
  /** Guérie sans remède, comme par un soin ordinaire. */
  guerirRegion(id: number): void {
    if (!this.etat) return;
    guerir(this.etat, id, this.o.jour());
    this.o.jeu().effrayer(-MALADIE.peurSoin, "Le mal des ardents");
  }
  private annoncerInfection(id: number, de?: number): void {
    const j = this.o.jeu();
    j.effrayer(MALADIE.peurInfection, "Le mal des ardents");
    // D309 : le délai avant le premier mort est dit tout de suite
    const mort = this.o.reglage()?.rythme?.mort ?? MALADIE.mortTousLes;
    this.o.notifier("alerte", tr("Région infectée"), (de === undefined
      ? tr("Le mal des ardents est apparu : {case}.").replace("{case}", this.nom(id))
      : tr("Le mal a gagné une région voisine : {case}.").replace("{case}", this.nom(id))) + (mort > 0 ? ` ${tr("Soignez-la avant {n} jours pour éviter des morts.").replace("{n}", String(mort))}` : ""));
    this.o.sonner("maladie_gagne"); // D355 : une toux au loin, une fois par région gagnée
  }

  /** Habitants en bonne santé. */
  sains(): number { return Math.max(0, Math.floor(this.o.jeu().stocks.population) - malades(this.etat, this.aNous)); }
  malades(): number { return malades(this.etat, this.aNous); }

  // --- roue ---------------------------------------------------------------------------------------------------------

  /** Boutons d'une région infectée ; vide si le mal n'y est pas. */
  choixRegion(id: number): Choix[] {
    const m = this.etat, j = this.o.jeu();
    if (!m) return [];
    const inf = m.infectees[id];
    if (!inf) return [];
    if (inf.cachee) return [{
      picto: "volets", nom: tr("Malades cachés"), detail: tr("Faites baisser la Peur, ou envoyez une escouade ici pour trouver les malades."), duree: 0, sansDuree: true, prix: {}, bloque: tr("Volets fermés"), gris: true, valider: () => undefined,
    }];
    // D335 (Thomas, 30/12) : les deux gestes se montrent dès le début, grisés avec la raison tant que le village est fermé
    const n = prixSoin(m, id), manque = m.remedes < n, attente = this.ferme(id) ? tr("Le village n'ouvre pas encore") : !this.aPortee(id) ? tr("Revendiquez une région voisine") : undefined;
    const l: Choix[] = [{
      picto: "remede", nom: tr("Soigner"), detail: tr(m.dureeRemede > 0 ? "Protégée deux mois." : "Guérie pour de bon."),
      duree: 0, sansDuree: true, prix: {}, action: tr("Soigner"), remedes: { n, a: m.remedes },
      bloque: attente ?? (manque ? tr("Pas assez de remèdes") : undefined), gris: manque || !!attente,
      valider: () => {
        if (this.ferme(id) || !this.aPortee(id) || !soigner(m, id, this.o.jour())) return;
        if (!this.aNous(id)) {
          delete j.bataille.corruption[id];
          this.o.rallier(id, this.village(id)?.habitants ?? 0);
        }
        j.effrayer(-MALADIE.peurSoin, "Le mal des ardents");
        this.o.sonner("batiment_termine");
        this.o.notifier("info", tr("Région soignée"), tr("{case} est guérie.").replace("{case}", this.nom(id)));
      },
    }];
    if (this.village(id)?.brulable === false) return l;
    l.push({
      picto: "incendie", nom: tr("Brûler"), detail: tr("Tout y est détruit. La Peur monte fortement."),
      duree: 0, sansDuree: true, prix: {}, sansPrix: true, action: tr("Brûler"), bloque: attente, gris: !!attente,
      valider: () => {
        if (this.ferme(id) || !this.aPortee(id) || !bruler(m, id)) return;
        const b = j.batiments.get(id);
        if (b && b.niveau > 0) (j.ruines ??= {})[id] = b.niveau;
        j.batiments.delete(id);
        this.o.carte.batiments.delete(id);
        j.chantiers = j.chantiers.filter((c) => c.tuile !== id);
        (j.cendres ??= {})[id] = this.o.jour();
        j.effrayer(MALADIE.peurBruler, "Le mal des ardents");
        this.o.sonner("alarme");
        incendierRegion(id); // D308
      },
    });
    return l;
  }

  private village(id: number) { return this.o.reglage()?.villages?.find((v) => v.region === id); }
  /** Pourquoi une Herboristerie ne prépare rien en ce moment. */
  arret(id: number): string | undefined {
    return this.o.bande(id) ? tr("Arrêtée : ennemis") : this.o.hiver() ? tr("Arrêtée : hiver") : (this.etat?.remedes ?? 0) >= CUEILLETTE.reserve ? tr("Réserve pleine") : undefined;
  }
  /** Village dont la barrière est encore fermée : ni soigné, ni brûlé, ni revendiqué. */
  ferme(id: number): boolean { return !!this.village(id)?.barriere && !this.aNous(id) && !this.etat?.ouverts?.includes(id); }
  infectee(id: number): boolean { return infectee(this.etat, id); }
  /** Une région malade se soigne si elle est à vous, ou si elle touche vos terres. */
  aPortee(id: number): boolean { return this.aNous(id) || this.o.carte.toucheTerritoire(id); }

  /** Ce que mesurent les objectifs de la campagne 2 (src/data/objectifs.ts). */
  mesures() {
    const m = this.etat;
    return {
      vagues: m?.vagues ?? 0,
      maison: this.maison() === "batie" || this.maison() === "abimee", sains: this.sains(), produits: m?.produits ?? 0, neufs: (m?.produits ?? 0) - (m?.produitsAvant ?? 0), cueillettes: Object.keys(m?.landes ?? {}).map(Number).filter((l) => m!.cueillettes[l] || m!.landes[l] <= 0).length,
      soignee: (r: number): boolean => !!m && r in m.soignees, sort: (r: number): string | undefined => m?.sorts[r],
      rechutes: m?.rechutees.length ?? 0, rechutesSoignees: (m?.rechutees ?? []).filter((r) => r in m!.soignees || !m!.infectees[r]).length,
    };
  }
  /** Ce que le guide de l'objectif a besoin de savoir (src/core/guide.ts). */
  pourGuide() {
    const m = this.etat!, j = this.o.jeu(), c = this.o.carte;
    return {
      infectees: Object.keys(m.infectees).map(Number).filter((id) => !m.infectees[id].cachee), maison: this.maison(), aPortee: (id: number): boolean => !c.explorable(id) && this.aPortee(id),
      assez: (id: number): boolean => m.remedes >= prixSoin(m, id), rechutees: m.rechutees, soignee: (r: number): boolean => r in m.soignees,
      // landes qui ont encore des fruits
      landes: Object.keys(m.landes).map(Number).filter((l) => m.landes[l] > 0).map((id) => ({
        id, cueillette: !!m.cueillettes[id] || j.chantiers.some((x) => x.tuile === id), prete: this.atteinte(id) && !this.o.ennemi(id),
      })),
    };
  }

  estLande(id: number): boolean { return !!this.etat && id in this.etat.landes; }
  /** L'Herboristerie doit toucher une de vos régions, ou une autre Herboristerie. */
  atteinte(id: number): boolean { return this.o.carte.voisinsTerre(id).some((v) => this.aNous(v) || !!this.etat?.cueillettes[v]); }
  choixLande(id: number): Choix[] {
    const m = this.etat, j = this.o.jeu();
    if (!m || !(id in m.landes)) return [];
    const q = m.cueillettes[id];
    if (q) return [];
    if (m.landes[id] <= 0 || j.chantiers.some((c) => c.tuile === id)) return [];
    const attente = Math.ceil((m.attentes?.[id] ?? 0) - this.o.jour());
    const bloque = attente > 0 ? tr("La famille accepte dans {n} jours").replace("{n}", String(attente)) : !this.o.recherche(HERBORISTERIE.recherche) ? tr("Recherchez d'abord l'Herboristerie") : !this.atteinte(id) ? tr("Revendiquez une région voisine") : this.o.ennemi(id) ? tr("Ennemis sur la région") : undefined;
    const prix: Prix = { ...HERBORISTERIE.prix };
    const r = this.o.recherche(HERBORISTERIE.recherche) ? null : this.o.chercher();
    return [...(r ? [r] : []), {
      picto: "herboristerie", nom: tr("Herboristerie"), detail: tr("Prépare un remède tous les 20 jours, sauf en hiver."), duree: HERBORISTERIE.duree, prix, bloque, gris: !!bloque,
      valider: () => { if (!bloque) j.lancer({ tuile: id, type: "construction", debut: this.o.jour(), duree: HERBORISTERIE.duree, batiment: HERBORISTERIE.id, niveau: 1 }, prix); },
    }];
  }

  // --- événements ---------------------------------------------------------------------------------------------------

  /** Applique l'effet d'un choix ; renvoie ce qu'il faut dire (gains et pertes). */
  appliquer(e: EffetMaladie): string[] {
    const m = this.etat, j = this.o.jeu(), jour = this.o.jour(), dit: string[] = [];
    if (!m) return dit;
    if (e.remedes) {
      const avant = m.remedes;
      m.remedes = Math.max(0, avant + e.remedes);
      if (m.remedes !== avant) dit.push(`${m.remedes > avant ? "+" : "−"}${Math.abs(m.remedes - avant)} ${tr("remèdes")}`);
    }
    if (e.guerir) for (const id of Object.entries(m.infectees).sort((a, b) => a[1].depuis - b[1].depuis).slice(0, e.guerir).map(([k]) => Number(k))) { guerir(m, id, jour); dit.push(tr("une région guérie")); }
    for (const id of e.regions ?? []) if (infecter(m, id, jour, this.contexte())) { this.annoncerInfection(id); dit.push(tr("une région infectée")); }
    for (let k = 0; k < (e.infecter ?? 0); k++) {
      const c = this.contexte(), l = this.peuplees().filter((id) => !m.infectees[id] && !protegee(m, id, jour) && !c.exclue(id) && !this.vitale(id));
      const id = l[Math.floor(j.alea() * l.length)];
      if (id !== undefined && infecter(m, id, jour, c)) { this.annoncerInfection(id); dit.push(tr("une région infectée")); }
    }
    if (e.lande_attente && e.lande_attente.region in m.landes) {
      const { region, jours } = e.lande_attente, q = m.cueillettes[region];
      (m.attentes ??= {})[region] = jour + jours;
      if (q) q.prochaine = Math.max(q.prochaine, jour + jours);
    }
    if (e.cueillette !== undefined && e.cueillette in m.landes) { this.o.carte.setHidden(e.cueillette, false); m.cueillettes[e.cueillette] ??= { prochaine: jour + CUEILLETTE.jours }; }
    if (e.montrer !== undefined) { this.o.carte.setHidden(e.montrer, false); this.o.regarder(e.montrer); }
    if (e.rejoindre !== undefined && !this.aNous(e.rejoindre)) {
      this.o.carte.setHidden(e.rejoindre, false);
      (m.ouverts ??= []).push(e.rejoindre);
      delete j.bataille.corruption[e.rejoindre];
      this.o.rallier(e.rejoindre, Math.max(0, (this.village(e.rejoindre)?.habitants ?? 0) - (m.pertes?.[e.rejoindre] ?? 0)));
      this.o.regarder(e.rejoindre);
    }
    if (e.trouver) for (const id of trouver(m, e.trouver)) dit.push(tr("{case} : malades trouvés").replace("{case}", this.nom(id)));
    if (e.maison_abimee && this.maison() === "batie") { m.maisonAbimee = true; dit.push(tr("la maison de soins est abîmée")); }
    if (e.reveil !== undefined) this.o.reveiller(e.reveil);
    if (e.rechute) {
      // D441 : celles qui sont encore malades comptent dans la vague, pour n'en avoir jamais plus que prévu à la fois
      const encore = Object.keys(m.infectees).map(Number).filter((id) => this.aNous(id));
      // les régions soignées d'abord (elles étaient à la même table), puis des régions bâties
      const soignees = Object.keys(m.soignees).map(Number).filter((id) => this.aNous(id));
      // D441 : puis vos autres régions, même sans bâtiment : il y a plus de malades que de remèdes
      const autres = [...this.o.carte.statuts.keys()].filter((id) => id !== this.contexte().citadelle && this.aNous(id) && !(id in m.landes));
      const tri = [...new Set([...soignees, ...this.peuplees(), ...autres])].filter((id) => !m.infectees[id] && !this.contexte().exclue(id));
      // D314 : la dernière région de nourriture ou de bois ne retombe que s'il n'y en a pas d'autre
      const choisies = new Set<number>(encore), max = Math.min(e.rechute.regions, this.limiteMalades());
      for (const id of tri) if (choisies.size < max && !this.vitale(id, choisies)) choisies.add(id);
      // deux au moins, même vitales : c'est ce que demande l'objectif
      for (const id of tri) if (choisies.size < Math.min(2, max)) choisies.add(id);
      const l = [...choisies];
      m.mortRechute = e.rechute.mort;
      rechuter(m, l, jour, e.rechute.duree);
      this.o.sonner("alarme");
    }
    return dit;
  }

  // --- affichage ----------------------------------------------------------------------------------------------------

  dessiner(g: CanvasRenderingContext2D, px: number, couche: "sol" | "dessus"): void {
    const m = this.etat;
    if (!m) return;
    if (couche === "sol") this.rendu.sol(g, m, this.o.jour());
    else this.rendu.dessus(g, px, m, this.o.jour(), new Set(this.o.jeu().chantiers.map((c) => c.tuile)), this.maison() === "abimee" ? this.o.reglage()?.maison_soins?.region : undefined, (id) => this.arret(id));
  }

  /** Compteur de remèdes, juste avant la nourriture (D313) ; il paraît avec la recherche de l'Herboristerie. */
  private majCompteur(): void {
    const m = this.etat, barre = document.querySelector<HTMLElement>(".res");
    const montre = !!m && (this.o.recherche(HERBORISTERIE.recherche) || m.remedes > 0);
    if (!montre || !barre) { this.compteur?.remove(); this.compteur = null; this.vu = -1; return; }
    if (!this.compteur || this.compteur.parentElement !== barre) {
      this.compteur?.remove();
      const b = document.createElement("button");
      b.dataset.k = "remede";
      b.title = tr("Remèdes");
      const c = document.createElement("canvas");
      c.width = c.height = 80; c.style.cssText = "width:40px;height:40px";
      const g = c.getContext("2d")!;
      g.scale(2, 2);
      picto(g, "remede", 20, 20, 17, 1, "couleur");
      const nb = document.createElement("span");
      nb.className = "nb"; nb.style.cssText = "font-size:17px;line-height:20px";
      b.append(c, nb);
      barre.insertBefore(b, barre.querySelector('[data-k="nourriture"]'));
      this.compteur = b; this.vu = -1;
    }
    if (m!.remedes !== this.vu) {
      if (this.vu >= 0 && m!.remedes > this.vu) { this.compteur.classList.remove("gagne"); void this.compteur.offsetWidth; this.compteur.classList.add("gagne"); }
      this.vu = m!.remedes;
      this.compteur.querySelector(".nb")!.textContent = String(m!.remedes);
    }
  }
}
export { infectee };
