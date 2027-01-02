/**
 * Le mal des ardents (campagne 2, D233) : logique pure. Une région infectée ne produit plus, perd des habitants et
 * peut gagner une voisine. On la soigne (remèdes), on la brûle, ou on attend que le mal s'éteigne. Les remèdes
 * viennent des Herboristeries bâties sur les landes à mandragore. Le hasard est celui de la partie (alea), jamais Math.random.
 */
import { CUEILLETTE, MALADIE } from "../data/maladie";

export interface Infection {
  depuis: number; morts: number;
  /** Habitants du joueur morts ici, écrits sur la région (D309). */
  tues?: number;
  /** Voisines déjà touchées par cette région. */
  contagions: number;
  /** Chapitre 5 : la Peur est haute, les familles cachent leurs malades ; on ne soigne pas ce qu'on ne trouve pas. */
  cachee?: boolean;
  /** Malades trouvés (escouade, enquête, plaie connue de tous) : la région ne se cache plus. */
  trouvee?: boolean;
}
export interface Cueillette { prochaine: number; lente?: boolean }
export interface EtatMaladie {
  infectees: Record<number, Infection>;
  /** Région soignée → jour où le remède ne protège plus (JAMAIS = tout le chapitre). */
  protegees: Record<number, number>;
  remedes: number;
  /** Remèdes préparés depuis le début du chapitre. */
  produits: number;
  /** Ceux d'avant l'objectif en cours. */
  produitsAvant?: number;
  /** Régions soignées, avec le jour du dernier soin. */
  soignees: Record<number, number>;
  /** Fruits qui restent sur chaque lande à mandragore. */
  landes: Record<number, number>;
  cueillettes: Record<number, Cueillette>;
  /** Villages : remèdes demandés pour soigner la région. */
  villages: Record<number, number>;
  /** Landes qui attendent (choix d'événement) : jour où l'on peut y bâtir et y récolter. */
  attentes?: Record<number, number>;
  /** Sort choisi pour une région : le chapitre 1 lit celui de Corvaux. */
  sorts: Record<number, "soignee" | "brulee">;
  /** Durée du remède en jours ; 0 = tout le chapitre (chapitres 1 et 2). */
  dureeRemede: number;
  /** Habitants d'un village fermé morts avant son ouverture (squelettes passés par la barrière). */
  pertes?: Record<number, number>;
  /** Jours entre deux morts dans une région rechutée, si le chapitre le fixe. */
  mortRechute?: number;
  /** Jour des rechutes. */
  jourRechute?: number;
  /** Combien de fois les rechutes sont venues (chapitre 3 : deux vagues). */
  vagues?: number;
  /** Régions du jour des rechutes (chapitre 3). */
  rechutees: number[];
  /** Villages à barrière qui ont déjà rejoint le royaume : perdus ensuite, ils se reprennent comme une autre région. */
  ouverts?: number[];
  /** Prochaine apparition spontanée du mal. */
  prochaine?: number;
  /** Région rendue à la lande : part déjà prise par la corruption (0 à 1). */
  rendues?: Record<number, number>;
  /** Maison de soins brûlée à moitié (chapitre 5) : elle ne sert plus avant sa réparation. */
  maisonAbimee?: boolean;
}
export const JAMAIS = 1e9;

/** Champ « maladie » d'un scénario de la campagne 2. */
export interface ReglageMaladie {
  infectees?: { region: number; age?: number }[];
  landes: number[];
  /** `barriere` : le village n'ouvre à personne avant l'événement qui le fait rejoindre le royaume. Villages : remèdes demandés, habitants qui vous rejoignent une fois soignés. `brulable` : non, l'histoire en a besoin. */
  villages?: { region: number; remedes: number; habitants?: number; brulable?: boolean; barriere?: boolean }[];
  remedes?: number;
  /** Le mal apparaît de lui-même dans une de vos régions, entre a et b jours après la fois d'avant. */
  apparitions?: { premier: number; tousLes: [number, number]; max: number };
  /** Progression du mal dans ce chapitre (D306 : crescendo au fil de la campagne) : jours entre deux morts, entre deux contagions ; 0 = jamais. `max` : régions du joueur malades en même temps, au-delà le mal n'en gagne plus. */
  rythme?: { mort: number; contagion: number; max?: number };
  /** Le mal ne dépasse jamais la moitié de vos régions bâties (D444, règle 6). */
  moitie?: boolean;
  /** Landes où une Herboristerie travaille déjà au départ. */
  cueillettes?: number[];
  /** Durée du remède dès le début du chapitre (après le jour des rechutes) ; absente : tout le chapitre. */
  duree_remede?: number;
  /** Région où se bâtit la maison de soins (chapitres 4 et 5) ; `batie` : elle est là dès le départ. */
  maison_soins?: { region: number; batie?: boolean };
  /** Peur à partir de laquelle les familles cachent leurs malades (chapitre 5). */
  cachettes?: number;
}

/** Champ « maladie » d'une option d'événement, d'une issue « ? » ou d'un retour. */
export interface EffetMaladie {
  remedes?: number;
  /** Régions infectées de plus, prises au hasard parmi les vôtres ; ou celles nommées. */
  infecter?: number;
  regions?: number[];
  /** Régions guéries sans remède, les plus anciennes d'abord. */
  guerir?: number;
  /** D350 (Thomas, 30/12) : un choix ne ferme jamais une lande pour de bon, il la fait attendre ce nombre de jours. */
  lande_attente?: { region: number; jours: number };
  /** Herboristerie offerte sur cette lande. */
  cueillette?: number;
  /** Des squelettes sortent de cette lande. */
  reveil?: number;
  /** Jour des rechutes : le remède ne tient plus que N jours et N régions retombent malades. */
  rechute?: { duree: number; regions: number; mort?: number };
  /** Régions cachées que l'enquête trouve, les plus anciennes d'abord. */
  trouver?: number;
  /** La maison de soins est abîmée. */
  maison_abimee?: boolean;
  /** D301 : cette région sort de la brume et la carte s'y arrête, pour qu'on voie le mal dont l'événement parle. */
  montrer?: number;
  /** Ce village, encore malade, rejoint le royaume avec ses habitants. */
  rejoindre?: number;
}

export function maladieNeuve(r: ReglageMaladie, jour: number): EtatMaladie {
  return {
    infectees: Object.fromEntries((r.infectees ?? []).map((x) => [x.region, { depuis: jour - (x.age ?? 0), morts: 0, contagions: 0 }])),
    protegees: {}, remedes: r.remedes ?? 0, produits: 0, soignees: {},
    landes: Object.fromEntries(r.landes.map((l) => [l, 1])),
    cueillettes: Object.fromEntries((r.cueillettes ?? []).map((l) => [l, { prochaine: jour + CUEILLETTE.jours }])),
    villages: Object.fromEntries((r.villages ?? []).map((v) => [v.region, v.remedes])),
    sorts: {}, dureeRemede: r.duree_remede ?? 0, rechutees: [], prochaine: r.apparitions ? jour + r.apparitions.premier : undefined,
  };
}

export interface ContexteMaladie {
  /** Régions du joueur, citadelle comprise. */
  aNous: (id: number) => boolean;
  voisins: (id: number) => number[];
  citadelle: number;
  /** Région qui ne peut pas tomber malade (corrompue, en feu, en cendres : un seul statut à la fois). */
  exclue: (id: number) => boolean;
  /** D314 : seule source de nourriture ou de bois du joueur ; le mal ne la touche pas. */
  vitale?: (id: number) => boolean;
  /** Ennemis sur la lande : la cueillette s'arrête. */
  occupee: (id: number) => boolean;
  hiver?: boolean;
  rythme?: ReglageMaladie["rythme"];
  alea: () => number;
  apparitions?: ReglageMaladie["apparitions"];
  /** Régions du joueur malades en même temps, au plus, si le chapitre le limite à la moitié de ses régions bâties. */
  plafond?: number;
  /** Régions où le mal peut apparaître de lui-même. */
  candidates: () => number[];
  /** La maison de soins, debout, touche cette région : ses malades y sont soignés, plus personne n'y meurt. */
  accueillie?: (id: number) => boolean;
  /** Chapitre 5 : la Peur est assez haute pour que les familles se cachent ; absent : personne ne se cache. */
  onSeCache?: boolean;
  /** Une escouade est dans la région. */
  gardee?: (id: number) => boolean;
}
export type FaitMaladie =
  | { type: "mort" | "reveil" | "cachee" | "trouvee" | "eteinte"; region: number }
  | { type: "infection"; region: number; de?: number }
  | { type: "recolte"; region: number; n: number };

export const prixSoin = (m: EtatMaladie, id: number): number => m.villages[id] ?? MALADIE.soin;
export const infectee = (m: EtatMaladie | undefined, id: number): boolean => !!m?.infectees[id];
export const protegee = (m: EtatMaladie, id: number, jour: number): boolean => (m.protegees[id] ?? -1) > jour;

function peutTomber(m: EtatMaladie, id: number, jour: number, c: ContexteMaladie): boolean {
  return id !== c.citadelle && !m.infectees[id] && !protegee(m, id, jour) && !c.exclue(id) && !c.vitale?.(id);
}

/** Infecte une région, si elle peut l'être. */
export function infecter(m: EtatMaladie, id: number, jour: number, c: ContexteMaladie): boolean {
  if (!peutTomber(m, id, jour, c)) return false;
  m.infectees[id] = { depuis: jour, morts: 0, contagions: 0 };
  delete m.protegees[id];
  return true;
}

/** Avance la maladie jusqu'au jour donné ; renvoie ce qui s'est passé, dans l'ordre. */
export function avancerMaladie(m: EtatMaladie, jour: number, c: ContexteMaladie): FaitMaladie[] {
  const faits: FaitMaladie[] = [], { mort, contagion } = c.rythme ?? { mort: MALADIE.mortTousLes, contagion: MALADIE.contagion };
  for (const [k, inf] of Object.entries(m.infectees)) {
    const id = Number(k);
    // une seule plaie à la fois : une région tombée aux morts ou en feu n'est plus infectée (un village du chapitre le reste)
    if (c.exclue(id) && !(id in m.villages)) { delete m.infectees[id]; continue; }
    if (c.onSeCache !== undefined) {
      if (!inf.trouvee && c.gardee?.(id)) { inf.trouvee = true; if (inf.cachee) faits.push({ type: "trouvee", region: id }); }
      const cachee = c.onSeCache && !inf.trouvee && c.aNous(id);
      if (cachee && !inf.cachee) faits.push({ type: "cachee", region: id });
      inf.cachee = cachee || undefined;
    }
    const age = jour - inf.depuis;
    if (!(id in m.villages) && !m.rechutees.includes(id) && age >= MALADIE.finSeule) { delete m.infectees[id]; faits.push({ type: "eteinte", region: id }); continue; }
    // les morts d'un village qui n'est pas à vous ne se comptent pas parmi vos habitants
    const rythme = (m.rechutees.includes(id) && m.mortRechute) || mort;
    while (rythme > 0 && age >= rythme * (inf.morts + 1)) {
      inf.morts++;
      if (c.aNous(id) && !c.accueillie?.(id)) { inf.tues = (inf.tues ?? 0) + 1; faits.push({ type: "mort", region: id }); }
    }
    while (contagion > 0 && age >= contagion * (inf.contagions + 1)) {
      inf.contagions++;
      if (nosMalades(m, c.aNous) >= Math.min(c.rythme?.max ?? Infinity, c.plafond ?? Infinity)) continue;
      const saines = c.voisins(id).filter((v) => c.aNous(v) && peutTomber(m, v, jour, c));
      if (!saines.length) continue;
      const v = saines[Math.floor(c.alea() * saines.length)];
      if (infecter(m, v, jour, c)) faits.push({ type: "infection", region: v, de: id });
    }
  }
  // le remède ne protège plus : la région peut retomber malade, mais ne retombe pas d'elle-même (D321, Thomas, 30/12 : « frustrant » ;
  // redonner un remède à chaque région tous les deux mois était une corvée)
  for (const [k, fin] of Object.entries(m.protegees)) if (fin <= jour) delete m.protegees[Number(k)];
  const ap = c.apparitions;
  if (ap && m.prochaine !== undefined && jour >= m.prochaine) {
    m.prochaine = jour + ap.tousLes[0] + Math.floor(c.alea() * (ap.tousLes[1] - ap.tousLes[0] + 1));
    if (nbInfectees(m) < ap.max && nosMalades(m, c.aNous) < (c.plafond ?? Infinity)) {
      const l = c.candidates().filter((id) => peutTomber(m, id, jour, c));
      const id = l[Math.floor(c.alea() * l.length)];
      if (id !== undefined && infecter(m, id, jour, c)) faits.push({ type: "infection", region: id });
      // personne à toucher aujourd'hui : on réessaie bientôt, sinon le mal disparaît du chapitre (AUDIT, D321)
      else m.prochaine = jour + MALADIE.reessai;
    }
  }
  for (const [k, q] of Object.entries(m.cueillettes)) {
    const id = Number(k);
    // l'hiver, la mandragore ne pousse pas ; des ennemis ou une réserve pleine arrêtent aussi la récolte
    if (c.occupee(id) || c.hiver || m.remedes >= CUEILLETTE.reserve) { q.prochaine = Math.max(q.prochaine, jour + 1); continue; }
    if (jour < q.prochaine) continue;
    q.prochaine = jour + CUEILLETTE.jours;
    m.remedes++;
    m.produits++;
    faits.push({ type: "recolte", region: id, n: 1 });
    if (c.alea() < CUEILLETTE.reveil) faits.push({ type: "reveil", region: id });
  }
  return faits;
}

export const nbInfectees = (m: EtatMaladie): number => Object.keys(m.infectees).length;
const nosMalades = (m: EtatMaladie, aNous: (id: number) => boolean): number => Object.keys(m.infectees).filter((k) => aNous(Number(k))).length;
/** Habitants malades : deux par région à vous infectée. */
export function malades(m: EtatMaladie | undefined, aNous: (id: number) => boolean): number {
  return m ? nosMalades(m, aNous) * MALADIE.maladesParRegion : 0;
}

/** Soigne une région infectée. */
export function soigner(m: EtatMaladie, id: number, jour: number): boolean {
  const n = prixSoin(m, id);
  if (m.remedes < n || !m.infectees[id] || m.infectees[id].cachee) return false;
  m.remedes -= n;
  guerir(m, id, jour);
  return true;
}
/** Région guérie sans payer (choix d'événement). */
export function guerir(m: EtatMaladie, id: number, jour: number): void {
  delete m.infectees[id];
  m.protegees[id] = m.dureeRemede > 0 ? jour + m.dureeRemede : JAMAIS;
  m.soignees[id] = jour;
  m.sorts[id] = "soignee";
}
/** La région brûle : plus de malades ; les cendres sont celles du jeu (jeu.cendres). */
export function bruler(m: EtatMaladie, id: number): boolean {
  if (!m.infectees[id] || m.infectees[id].cachee) return false;
  delete m.infectees[id];
  delete m.protegees[id];
  m.sorts[id] = "brulee";
  return true;
}
/** Trouve n régions cachées, les plus anciennes d'abord ; renvoie leurs numéros. */
export function trouver(m: EtatMaladie, n: number): number[] {
  const l = Object.entries(m.infectees).filter(([, i]) => i.cachee).sort((a, b) => a[1].depuis - b[1].depuis).slice(0, n);
  for (const [, i] of l) { i.trouvee = true; i.cachee = undefined; }
  return l.map(([k]) => Number(k));
}
/** Le jour des rechutes : à partir de là un remède ne protège que « duree » jours, et ces régions retombent malades. */
export function rechuter(m: EtatMaladie, regions: number[], jour: number, duree: number): void {
  m.dureeRemede = duree;
  // les rechutes remplacent les apparitions spontanées
  m.prochaine = undefined;
  for (const [k, fin] of Object.entries(m.protegees)) if (fin >= JAMAIS) m.protegees[Number(k)] = jour + duree;
  for (const id of regions) {
    delete m.protegees[id];
    // une région encore malade le reste, depuis le même jour
    m.infectees[id] = { ...(m.infectees[id] ?? { depuis: jour, morts: 0, contagions: 0 }), trouvee: true };
    delete m.soignees[id];
    delete m.sorts[id];
  }
  m.rechutees = [...regions];
  m.jourRechute = jour;
  m.vagues = (m.vagues ?? 0) + 1;
}
