/**
 * Objectifs de la mission : successifs, un seul actif à la fois ; le dernier fait gagner. Les textes viennent du
 * scénario de la mission (src/data/scenarios/s0N.ts).
 */
import { DEPLACER } from "./village";
import type { EtatPonts } from "../core/ponts_gardes";
import { feuxFinis } from "../core/feux";
import { PONTS_GARDES } from "./maladie";
import { landesReglees, type EtatRacine } from "../core/racine";
import type { Scenario } from "./scenarios/s01";
import { mesureDe, type MesureGuide } from "../core/guide";

export interface EtatObjectif {
  /** Campagne 2 (D233) : le mal des ardents (src/ui/maladie.ts, mesures). */
  mal?: { sains: number; produits: number; neufs?: number; cueillettes: number; maison: boolean; soignee(region: number): boolean; sort(region: number): string | undefined; rechutes: number; rechutesSoignees: number; vagues?: number };
  /** Objectif déjà tenu une fois, même s'il attend encore un événement. */
  tenu?: (id: string) => boolean;
  /** C463 : crânes abattus depuis le début de l'objectif en cours. */
  cranesTuesObjectif?: number;
  /** s05 rév. 54 : bandes détruites depuis l'ouverture de l'objectif en cours (toutes, puis par famille). */
  detruitesObjectif?: number;
  detruitesFamilleObjectif?: Partial<Record<string, number>>;
  /** s05 rév. 54 : la lune de sang écrite de ce rang est levée (son jour est atteint). */
  luneEcriteLevee?: (rang: number) => boolean;
  /** D178 : jours passés sous la Lune Noire (0 avant son lever). */
  joursNoire?: number;
  /** D239 : jours où la réserve demandée a tenu, par objectif « garder » (jamais remis à zéro). */
  joursGardes?: Record<string, number>;
  /** D263 : région purifiée, une fois pour toutes. */
  purifiee?: (r: number) => boolean;
  /** D178 : des bandes occupent encore des régions du joueur (ou qu'il vient de perdre). */
  terresOccupees?: boolean;
  /** s04 rév. 25 : lignes cochées de l'objectif (parties). */
  partiesCochees?: (id: string) => boolean[];
  /** s04 rév. 26 : lieu rénové (bouton « Rénover »). */
  renove?: (lieu: string) => boolean;
  /** D97 : étages finis (« La tour de trop »), sacs rendus (« La dette »). */
  etages?: number;
  dettePayee?: number;
  /** C263 : stock actuel d'une ressource (mesure { type: "stock", ressource, but }). */
  stock?: (r: string) => number;
  /** s03 rév. 14 / s04 : nombre de bâtiments de ce type sur la carte (« brasero » = braseros des cases). */
  construit?: (id: string) => number;
  /** s04 : la région est-elle à vous ? */
  possede?: (region: number) => boolean;
  /** s05 : Peur actuelle (0-100). */
  peur?: number;
  /** s05 : cases perdues ou en feu revenues au joueur depuis le début de l'objectif en cours. */
  reprisesObjectif?: number;
  /** s05 : lunes de sang terminées depuis le début de la mission. */
  lunesSangPassees?: number;
  /** s03 rév. 21 : attaques écrites dont la bande est détruite. */
  attaquesDetruites?: string[];
  /** D425 : bandes de pillards chassées depuis le début (un camp vidé avant vaut la mesure : plus aucun pillard n'en sortira), et camp de brigands vide (détruit ou rendu, plus aucune de ses bandes). */
  raidsChasses?: number;
  /** D432 : un raid rentre vers son camp avec du grain volé. */
  butinEnRoute?: boolean;
  /** D441 : camps du chapitre vidés (détruits ou rendus), camp caché découvert, dernière trace lue. */
  campsVides?: string[];
  campDecouvert?: (id: string) => boolean;
  piste?: "fraiche" | "ancienne" | "aucune";
  /** Campagne 2 : familles enfuies déjà rattrapées ; landes et sacs de racine, et un voleur en route. */
  famillesPrises?: number;
  /** La nuit des morts : venue, et toutes ses bandes battues. */
  nuitMorts?: { venue: boolean; tenue: boolean };
  racine?: EtatRacine;
  /** Campagne 2 : vraies bandes battues parmi les visions ; la marche des malades. */
  visionsBattues?: number;
  marche?: { finie?: boolean };
  /** Campagne 2 : nuits où les squelettes ont été arrêtés ; le premier malade. */
  feux?: { arretees: number; passees: number };
  /** Campagne 2, « La racine ». */
  racine4?: { racines: number; joursRoutes: number; rendue?: number; enCours: boolean; plantee: boolean; resteGarde?: number };
  malade?: { entendus: number[]; indices: string[]; trouve?: boolean };
  /** Campagne 2, « La route du seigle » : hameaux qui ont eu leur réponse ; la nuit des charrettes. */
  hameauxVus?: number;
  village?: { vers?: number; arrive?: boolean; garde: number; finie?: boolean };
  famillesTrouvees?: number;
  /** Campagne 2, « La maison à l'écart » : régions soignées par les lépreux, régions encore à envoyer soigner ; la foule. */
  lepreux?: { soignees: number; aEnvoyer: boolean; menaces: boolean };
  foule?: { finie?: string; venues: number };
  nuitCharrettes?: { finie: boolean; venue: boolean; perdu: boolean; pille: boolean };
  /** Campagne 2 : les deux ponts à tenir. */
  ponts?: EtatPonts;
  voleurs?: number;
  /** D432 : régions parcourues par la charrette escortée, et ce qui l'arrête. */
  escorte?: { rang: number; arret?: string; perdue?: boolean };
  /** s04 : impôts exceptionnels levés dans la mission. */
  impotsLeves?: number;
  /** D243 : taxes levées depuis l'ouverture de l'objectif en cours. */
  impotsObjectif?: number;
  /** C494 : la route est rouverte (plus aucune case isolée et la bande qui la coupait est détruite). */
  routeRouverte?: boolean;
  /** D131 : cette région est à vous, libre d'ennemis et reliée à la citadelle. */
  reliee?: (region: number) => boolean;
  /** s04 : influence la plus haute des trois factions (%). */
  influenceMax?: number;
  /** s02 rév. 33 : une case de cette ressource est-elle explorée ? */
  ressourceVue?: (r: string) => boolean;
  /** s03 rév. 10 : escouades à l'arrêt sur une case revendiquée qui a une ressource. */
  escouadesPostees?: number;
  /** Niveau atteint d'une ligne de recherche (remparts → 1 pour la Palissade). */
  niveauRecherche?: (ligne: string) => number;
  /** s03 rév. 6 : la case de ce point (coordonnées de l'atelier) est-elle explorée ? */
  lieuVu?: (x: number, y: number, region?: number) => boolean;
  /** Niveaux des bâtiments de la citadelle et des réserves (jeu.base), une fois finis. */
  base?: Record<string, number>;
  /** Explorations terminées depuis le début de la partie. */
  explorations: number;
  possedees: number;
  champs: number;
  scieries: number;
  escouades: number;
  age: number;
  /** 1 quand la première lune de sang est passée sans perdre de case. */
  luneSang: number;
  /** Bandes de morts détruites (mission 3). */
  bandesDetruites?: number;
  /** C466 : bandes détruites par famille depuis le début de la mission. */
  detruitesFamille?: Partial<Record<string, number>>;
  /** 1 quand notre frontière touche la tour du nord. */
  tour: number;
  population: number;
  /** Niveau des Maisons de la citadelle. */
  maisons: number;
  /** Affaires (événements) réglées. */
  affaires: number;
  /** Événements déjà réglés (ids). */
  faits: string[];
  /** Niveau de la Réserve de vivres. */
  depotVivres: number;
  vivres: number;
  bois: number;
  /** Jours d'hiver passés depuis le début de la mission (90 = un hiver). */
  joursHiver: number;
  /** Recherches lancées ou achevées depuis le début de la partie. */
  recherches: number;
  briqueteries: number;
  briques: number;
}

export interface Objectif {
  id: string;
  titre: string;
  /** s04 rév. 25 (C350) : lignes cochées une à une sous l'objectif (une par audience de faction). */
  parties?: string[];
  but: number;
  mesure: (e: EtatObjectif) => number;
  /** D178 : l'avancée compte des jours ; l'interface montre ceux qui restent. */
  reste?: boolean;
  /** D178 : les jours sont passés mais il reste une chose à faire : ce texte remplace le titre et le compteur. */
  encore?: (e: EtatObjectif) => string | null;
  /** D432 : objectif au choix, les voies possibles ; une seule suffit, sauf si `but` en demande plus (D441). */
  voies?: Objectif[];
  /** Mesure écrite, pour les éléments animés et les pictos (src/core/guide.ts). */
  guide?: MesureGuide;
}

export const MESURES: Record<string, { but: number; mesure: (e: EtatObjectif) => number }> = {
  explore3: { but: 3, mesure: (e) => e.explorations },
  explore2: { but: 2, mesure: (e) => e.explorations },
  champs1: { but: 1, mesure: (e) => e.champs },
  scierie: { but: 1, mesure: (e) => e.scieries },
  escouade: { but: 1, mesure: (e) => e.escouades },
  age2: { but: 2, mesure: (e) => e.age },
  lune1: { but: 1, mesure: (e) => e.luneSang },
  // mission 3 (s03 rév. 4) : chasser la bande de la lande
  bande1: { but: 1, mesure: (e) => e.bandesDetruites ?? 0 },
  reg8: { but: 8, mesure: (e) => e.possedees },
  // missions 1 et 2 de la prise en main (fil événements, 2026-12-18)
  maisons1: { but: 1, mesure: (e) => e.maisons },
  maisons2: { but: 2, mesure: (e) => e.maisons },
  premier_evenement: { but: 1, mesure: (e) => e.affaires },
  // mission 2 (s02 rév. 9) : validé quand l'événement « premierhiver » est réglé
  affaire_grain: { but: 1, mesure: (e) => (e.faits.includes("premierhiver") ? 1 : 0) },
  reg6: { but: 6, mesure: (e) => e.possedees },
  depot_vivres: { but: 1, mesure: (e) => e.depotVivres },
  vivres40: { but: 40, mesure: (e) => e.vivres },
  // mission 2, s02 rév. 13 (C190) : 30 de nourriture avant l'hiver
  nourriture30: { but: 30, mesure: (e) => e.vivres },
  // s01 rév. 44 (Thomas, 2026-12-19 14 h 46) : 25 nourriture et 25 bois ; rév. 65 (accord de Thomas dans l'atelier, 2026-12-23) : 20 et 20
  stock30: { but: 40, mesure: (e) => Math.min(20, e.vivres) + Math.min(20, e.bois) },
  hiver_sans_famine: { but: 90, mesure: (e) => e.joursHiver },
  recherche1: { but: 1, mesure: (e) => e.recherches },
  briqueterie: { but: 1, mesure: (e) => e.briqueteries },
};
/** Objectif final par mission : la tour de Malbuisson par défaut ; sinon le champ objectif_final_mesure du scénario. */
export const FINAL: Record<string, { but: number; mesure: (e: EtatObjectif) => number }> = {
};

/** Mesures de la campagne 2, pour les objectifs et la fin. */
function mesureMal(m: { type?: string; neufs?: boolean; vague?: number; but?: number; region?: number; regions?: number[] } | undefined): { but: number; mesure: (e: EtatObjectif) => number } | undefined {
  const but = m?.but ?? 1, l = m?.regions ?? [], jusqu = (n: number, f: (e: NonNullable<EtatObjectif["mal"]>) => number) => ({ but: n, mesure: (e: EtatObjectif) => (e.mal ? Math.min(n, f(e.mal)) : 0) });
  switch (m?.type) {
    case "sains": return jusqu(but, (x) => x.sains);
    case "remedes": return jusqu(but, (x) => (m.neufs ? x.neufs ?? 0 : x.produits));
    case "cueillettes": return jusqu(but, (x) => x.cueillettes);
    case "soigner_villages": return jusqu(l.length, (x) => l.filter((r) => x.soignee(r)).length);
    // une région rechutée que le joueur a brûlée ne compte plus parmi les malades
    // D441 : `vague` 2 = la seconde vague ; avant elle, rien ne compte
    case "soigner_rechutes": return jusqu(but, (x) => (x.rechutes && (x.vagues ?? 1) >= (m.vague ?? 1) ? x.rechutesSoignees + Math.max(0, but - x.rechutes) : 0));
    case "maison_soins": return jusqu(1, (x) => (x.maison ? 1 : 0));
    case "sort_village": return jusqu(1, (x) => (x.sort(m.region ?? -1) ? 1 : 0));
    default: return undefined;
  }
}

const ENCORE_PISTE = { fraiche: "Traces fraîches : explorer les régions voisines", ancienne: "Vieilles traces : chercher le camp plus loin", aucune: "Aucune trace ici : chercher le camp ailleurs" };
/** D425 : mesures du camp de brigands. */
function mesureCamp(m?: { type?: string; but?: number; camp?: string; attaque?: string; attaques?: string[] }): Pick<Objectif, "but" | "mesure" | "encore" | "reste"> | undefined {
  const vide = (e: EtatObjectif): boolean => (m?.camp ? (e.campsVides ?? []).includes(m.camp) : !!e.campsVides?.length);
  // D441 : { type: "piege", attaque, depuis } = attirer la bande retranchée, puis la battre ; { type: "piste", camp, regions } = trouver le camp
  if (m?.type === "piege") return { but: 1, mesure: (e) => ((e.attaquesDetruites ?? []).includes(m.attaque ?? "") ? 1 : 0) };
  if (m?.type === "piste") return { but: 1, mesure: (e) => (e.campDecouvert?.(m.camp ?? "") ? 1 : 0), encore: (e) => (e.piste ? ENCORE_PISTE[e.piste] : null) };
  // campagne 2 : { type: "familles", departs, but }, { type: "garder_landes", attaques }, { type: "reprendre_racine", departs, sorties, but }
  if (m?.type === "familles") { const but = m.but ?? 3; return { but, mesure: (e) => Math.min(but, e.famillesPrises ?? 0) }; }
  if (m?.type === "nuit_morts") return { but: 1, mesure: (e) => (e.nuitMorts?.tenue ? 1 : 0), encore: (e) => (e.nuitMorts?.venue ? null : "La nuit des morts approche : soigner encore, ou placer les escouades") };
  if (m?.type === "tenir_ponts") return { but: PONTS_GARDES.jours, reste: true, mesure: (e) => Math.floor(Math.min(PONTS_GARDES.jours, e.ponts?.jours ?? 0)), encore: (e) => (e.ponts?.reprend !== undefined ? "Les deux ponts sont passés : d'autres malades arrivent" : null) };
  if (m?.type === "visions") { const but = m.but ?? 2; return { but, mesure: (e) => Math.min(but, e.visionsBattues ?? 0) }; }
  if (m?.type === "marche") return { but: 1, mesure: (e) => (e.marche?.finie ? 1 : 0) };
  if (m?.type === "feux") { const but = m.but ?? 2; return { but, mesure: (e) => (e.feux && feuxFinis(e.feux, but) ? but : e.feux?.arretees ?? 0) }; }
  if (m?.type === "premier_malade") return { but: 1, mesure: (e) => (e.malade?.trouve ? 1 : 0), encore: (e) => (!e.malade || e.malade.trouve ? null : e.malade.entendus.length ? "Chercher la région qui convient aux indices" : "Envoyer l'escouade chez un témoin") };
  if (m?.type === "partage") { const but = (m as { hameaux?: unknown[] }).hameaux?.length ?? 3; return { but, mesure: (e) => Math.min(but, e.hameauxVus ?? 0), encore: () => "Envoyer l'escouade dans chaque hameau pour y donner des sacs" }; }
  if (m?.type === "deplacer") return { but: DEPLACER.garde, reste: true, mesure: (e) => (e.village?.finie ? DEPLACER.garde : Math.min(DEPLACER.garde - 1, Math.floor(e.village?.garde ?? 0))), encore: (e) => (e.village?.vers === undefined ? "Choisir la région où installer le village" : e.village.arrive ? null : "Le village est en route") };
  if (m?.type === "cloche") { const but = m.but ?? 3; return { but, mesure: (e) => Math.min(but, e.famillesTrouvees ?? 0) }; }
  if (m?.type === "lepreux") { const but = m.but ?? 3; return { but, mesure: (e) => Math.min(but, e.lepreux?.soignees ?? 0), encore: (e) => (!e.lepreux ? "Les lépreux arrivent" : e.lepreux.menaces ? "Placer une escouade dans la région méfiante" : e.lepreux.aEnvoyer ? "Toucher une région malade pour y envoyer un groupe" : "Les lépreux sont au travail") }; }
  if (m?.type === "foule") return { but: 1, mesure: (e) => (e.foule?.finie ? 1 : 0), encore: () => "Placer une escouade dans la région où va la foule" };
  if (m?.type === "camp_nuit") return { but: 1, mesure: (e) => (e.nuitCharrettes?.finie ? 1 : 0), encore: (e) => (e.nuitCharrettes?.perdu ? "D'autres charrettes arrivent du grenier" : e.nuitCharrettes?.pille ? "Chasser la bande qui pille les charrettes" : e.nuitCharrettes?.venue ? null : "Placer l'escouade avec les charrettes avant la lune rouge") };
  if (m?.type === "recolte") { const but = m.but ?? 9; return { but, mesure: (e) => Math.min(but, e.racine4?.racines ?? 0), encore: () => "Attendre la prochaine nuit, et battre les squelettes réveillés" }; }
  if (m?.type === "routes_mal") { const but = m.but ?? 40; return { but, reste: true, mesure: (e) => Math.min(but, e.racine4?.joursRoutes ?? 0) }; }
  if (m?.type === "sacrifice") return { but: 1, mesure: (e) => (e.racine4?.plantee ? 1 : 0), encore: (e) => (e.racine4?.enCours ? "La corruption gagne la région" : e.racine4?.resteGarde !== undefined ? "Garder la jeune racine sans ennemi sur sa région" : e.racine4?.rendue !== undefined ? "Bâtir une Herboristerie sur la région perdue" : "Choisir la région à perdre") };
  if (m?.type === "garder_landes") { const l = m.attaques ?? []; return { but: l.length, mesure: (e) => landesReglees(e.racine, l) }; }
  if (m?.type === "reprendre_racine") { const but = m.but ?? 1; return { but, mesure: (e) => Math.min(but, e.racine?.reprisDebut === undefined ? 0 : e.racine.repris - e.racine.reprisDebut), encore: (e) => (e.voleurs ? null : "Attendre le retour des voleurs près des landes") }; }
  if (m?.type === "raids_chasses") { const but = m.but ?? 1; return { but, mesure: (e: EtatObjectif) => (vide(e) ? but : Math.min(but, e.raidsChasses ?? 0)), encore: (e: EtatObjectif) => (e.butinEnRoute ? "Rattraper les voleurs avant qu'ils rentrent au camp" : null) }; }
  return m?.type === "camp_vide" ? { but: 1, mesure: (e) => (vide(e) ? 1 : 0) } : undefined;
}

/** D432 : { type: "escorte", regions } = la charrette va de la première région à la dernière, l'escouade à côté d'elle. */
function mesureEscorte(m?: { type?: string; regions?: number[] }): Pick<Objectif, "but" | "mesure" | "encore"> | undefined {
  if (m?.type !== "escorte") return undefined;
  const but = Math.max(1, (m.regions?.length ?? 2) - 1);
  return { but, mesure: (e) => Math.min(but, e.escorte?.rang ?? 0), encore: (e) => {
    if (e.escorte?.perdue) return "Une nouvelle charrette se prépare au grenier";
    if (e.escorte?.arret === "pillage") return "Chasser la bande qui pille la charrette";
    return e.escorte?.arret === "attente" ? "Ramener l'escouade près de la charrette" : null;
  } };
}

/** Objectifs de la mission en cours ; le tableau est rempli par chargerObjectifs (même objet, pour les écrans). */
export const OBJECTIFS: Objectif[] = [];

export function chargerObjectifs(sc: Scenario): void {
  OBJECTIFS.length = 0;
  const construire = (o: Scenario["objectifs"][number]): Objectif => {
    // D432 : { type: "au_choix", voies: [{ texte, mesure }] } = une seule voie remplie suffit
    const voies = (o.mesure as { voies?: { texte: string; mesure: unknown }[] } | undefined)?.voies?.map((v, k) => construire({ id: `${o.id}_${k}`, texte: v.texte, mesure: v.mesure } as Scenario["objectifs"][number]));
    if (voies) {
      const but = (o.mesure as { but?: number }).but ?? 1;
      return { id: o.id, titre: o.texte, guide: mesureDe(o), voies, but, mesure: (e) => Math.min(but, voies.filter((v) => v.mesure(e) >= v.but).length) };
    }
    const m = o.mesure;
    const lieu = m?.type === "lieu" && (m.region !== undefined || (m.x !== undefined && m.y !== undefined)) ? { but: 1, mesure: (e: EtatObjectif) => (e.lieuVu?.(m.x ?? 0, m.y ?? 0, m.region) ? 1 : 0) } : undefined;
    const mo = m as { type?: string; id?: string; niveau?: number } | undefined;
    const resV = mo?.type === "explore_ressource" ? { but: 1, mesure: (e: EtatObjectif) => (e.ressourceVue?.((m as { ressource?: string }).ressource ?? "") ? 1 : 0) } : undefined;
    const poste = mo?.type === "escouade_postee" ? { but: 1, mesure: (e: EtatObjectif) => Math.min(1, e.escouadesPostees ?? 0) } : undefined;
    // C463 (s05 rév. 35) : « troupes2 » = la ligne « troupes » au niveau 2 (sans champ niveau)
    const rN = mo?.type === "recherche" && mo.id && mo.niveau === undefined ? /^([a-z_]+?)(\d+)$/.exec(mo.id) : null;
    const rech = mo?.type === "recherche" && mo.id ? { but: mo.niveau ?? (rN ? Number(rN[2]) : 1), mesure: (e: EtatObjectif) => e.niveauRecherche?.(rN ? rN[1] : mo.id!) ?? 0 } : undefined;
    // s02 rév. 39 (Thomas, 2026-12-19 15 h 43) : un stock atteint une fois reste acquis, jamais revérifié
    let atteint = false;
    const butS = (m as { but?: number } | undefined)?.but ?? 1;
    // s02 rév. 42 (Thomas, 2026-12-19 15 h 57) : { type: "stock", ressources: { nourriture: 40, bois: 25 } } ;
    // chaque ressource est acquise une fois atteinte, l'objectif est validé quand toutes le sont
    const rs = (m as { ressources?: Record<string, number> } | undefined)?.ressources;
    const acquis: Record<string, boolean> = {};
    const stkN = mo?.type === "stock" && rs ? { but: Object.values(rs).reduce((a, b) => a + b, 0), mesure: (e: EtatObjectif) => {
      let tot = 0;
      for (const [r, b] of Object.entries(rs)) {
        const v = Math.floor(e.stock?.(r) ?? 0);
        if (v >= b) acquis[r] = true;
        tot += acquis[r] ? b : Math.min(b, v);
      }
      return tot;
    } } : undefined;
    const stk = stkN ?? (mo?.type === "stock" && (m as { ressource?: string }).ressource ? { but: butS, mesure: (e: EtatObjectif) => {
      const v = Math.floor(e.stock?.((m as { ressource?: string }).ressource!) ?? 0);
      if (v >= butS) atteint = true;
      return atteint ? butS : v;
    } } : undefined);
    // D239 (Thomas, 2026-12-28 : « Maintenir un certain stock aussi ») : { type: "garder", ressource, but, jours } = le compte
    // avance tant que la réserve tient, s'arrête en dessous et reprend sans repartir de zéro (compté dans main.ts, sauvegardé)
    const gm = m as { ressource?: string; but?: number; jours?: number } | undefined;
    const gar = mo?.type === "garder" ? { but: gm!.jours ?? 60, reste: true, mesure: (e: EtatObjectif) => Math.floor(e.joursGardes?.[o.id] ?? 0),
      encore: (e: EtatObjectif) => ((e.joursGardes?.[o.id] ?? 0) > 0 && (e.stock?.(gm!.ressource!) ?? 0) < gm!.but! ? "Réserve sous le seuil : le compte à rebours s'arrête" : null) } : undefined;
    const mx = m as { region?: number; seuil?: number } | undefined;
    const pos = mo?.type === "possede" && mx?.region !== undefined ? { but: 1, mesure: (e: EtatObjectif) => (e.possede?.(mx.region!) ? 1 : 0) } : undefined;
    // D241 : { type: "possede_tous", regions, gain } = tous ces lieux à vous, dans l'ordre du joueur ; chacun rapporte `gain`
    const lieux = mo?.type === "possede_tous" ? (m as { regions?: number[] }).regions ?? [] : undefined;
    const tous = lieux ? { but: lieux.length, mesure: (e: EtatObjectif) => lieux.filter((r) => e.possede?.(r)).length } : undefined;
    // D263 (Thomas, 2026-12-28 : « Éliminer tous les enemies et ou infestation peut être un objectif ») : { type: "purifier",
    // regions } = ces régions, infestées à l'ouverture (main.ts, infesterObjectif) ; les bandes d'après ne comptent pas
    const nids = mo?.type === "purifier" ? (m as { regions?: number[] }).regions ?? [] : undefined;
    const pur = nids ? { but: nids.length, mesure: (e: EtatObjectif) => nids.filter((r) => e.purifiee?.(r)).length } : undefined;
    const imp = mo?.type === "impots_leves" ? { but: butS, mesure: (e: EtatObjectif) => Math.min(butS, ((m as { depuis?: string }).depuis === "debut_objectif" ? e.impotsObjectif : e.impotsLeves) ?? 0) } : undefined;
    // C494 (s04 rév. 37) : aucune_case_isolee = plus aucune case isolée et la bande coupe_route détruite
    // D131 : avec « relier », c'est la région nommée qui compte ; le chemin est libre, la bande peut rester ailleurs
    const relier = (m as { relier?: number } | undefined)?.relier;
    const iso = mo?.type === "aucune_case_isolee" ? { but: 1, mesure: (e: EtatObjectif) => ((relier === undefined ? e.routeRouverte : e.reliee?.(relier)) ? 1 : 0) } : undefined;
    const ag = mo?.type === "age" ? { but: butS, mesure: (e: EtatObjectif) => Math.min(butS, e.age) } : undefined;
    // factions_sous : validé quand les trois sont sous le seuil en même temps ; la jauge montre l'écart de la plus haute
    // s04 rév. 25 (C350) : avec parties, chaque ligne se coche à l'audience de sa faction ; validé quand toutes le sont
    const pts = (m as { parties?: { texte: string }[] } | undefined)?.parties;
    const fsp = mo?.type === "factions_sous" && pts?.length ? { but: pts.length, parties: pts.map((x) => x.texte), mesure: (e: EtatObjectif) => (e.partiesCochees?.(o.id) ?? []).filter(Boolean).length } : undefined;
    const fs = mo?.type === "factions_sous" ? { but: 1, mesure: (e: EtatObjectif) => ((e.influenceMax ?? 100) < (mx?.seuil ?? 50) ? 1 : 0) } : undefined;
    // s05 rév. 1 : Peur sous un seuil ; reprendre une case perdue ou incendiée pendant l'objectif
    // « 30 ou moins » (fil ÉVÉNEMENTS, 2026-12-21) : la jauge qui affiche le seuil compte comme réussie
    // s01 rév. 59 (Thomas, 2026-12-23 11 h 11) : { type: "regions", but } = nombre de régions possédées
    const regs = mo?.type === "regions" ? { but: butS, mesure: (e: EtatObjectif) => Math.min(butS, e.possedees) } : undefined;
    // D68 (Thomas, 2026-12-24) : { type: "population", but, par_region } = nombre d'habitants ; chaque région revendiquée en amène
    const pop = mo?.type === "population" ? { but: butS, mesure: (e: EtatObjectif) => Math.min(butS, e.population) } : undefined;
    // D465 : { type: "escouades", but } = escouades levées (la troisième s'ouvre à l'Âge V)
    const esc = mo?.type === "escouades" ? { but: butS, mesure: (e: EtatObjectif) => Math.min(butS, e.escouades) } : undefined;
    // D97 : { type: "etages", region, but, prix, appelle } et { type: "dette", but }
    const eta = mo?.type === "etages" ? { but: butS, mesure: (e: EtatObjectif) => Math.min(butS, e.etages ?? 0) } : undefined;
    const det = mo?.type === "dette" ? { but: butS, mesure: (e: EtatObjectif) => Math.min(butS, e.dettePayee ?? 0) } : undefined;
    const ps = mo?.type === "peur_sous" ? { but: 1, mesure: (e: EtatObjectif) => (Math.round(e.peur ?? 100) <= (mx?.seuil ?? 30) ? 1 : 0) } : undefined;
    const rep = mo?.type === "reprendre" ? { but: 1, mesure: (e: EtatObjectif) => Math.min(1, e.reprisesObjectif ?? 0) } : undefined;
    const cons = mo?.type === "construit" && mo.id ? { but: butS, mesure: (e: EtatObjectif) => e.construit?.(mo.id!) ?? 0 } : undefined;
    // parties libres (2026-12-22) : la bande d'une attaque écrite est détruite, comme pour la fin
    const batO = mo?.type === "batiment" && mo.id ? { but: mo.niveau ?? 1, mesure: (e: EtatObjectif) => e.base?.[mo.id!] ?? 0 } : undefined;
    const att = mo?.type === "attaque_detruite" ? { but: 1, mesure: (e: EtatObjectif) => ((e.attaquesDetruites ?? []).includes((m as { attaque?: string }).attaque ?? "") ? 1 : 0) } : undefined;
    // D425 : { type: "raids_chasses", but } = pillards chassés pendant l'objectif
    const camp = mesureCamp(mo);
    // s05 rév. 54 (Thomas, 2026-12-22 10 h 21) : { type: "tenir_lune", rang, bandes } = la lune écrite de ce rang est
    // levée ET au moins `bandes` bandes détruites depuis l'ouverture de l'objectif ; jamais par le temps seul
    const tl = mo?.type === "tenir_lune" ? (() => { const t = m as { rang?: number; bandes?: number }; const nb = t.bandes ?? 1;
      return { but: nb + 1, mesure: (e: EtatObjectif) => Math.min(nb, e.detruitesObjectif ?? 0) + (e.luneEcriteLevee?.(t.rang ?? 1) && (e.detruitesObjectif ?? 0) >= nb ? 1 : 0) }; })() : undefined;
    const x: Objectif = { id: o.id, titre: o.texte, guide: mesureDe(o), ...(MESURES[o.id] ?? lieu ?? resV ?? poste ?? rech ?? gar ?? stk ?? cons ?? pos ?? tous ?? pur ?? imp ?? iso ?? ag ?? fsp ?? fs ?? eta ?? det ?? pop ?? mesureMal(m as never) ?? ps ?? regs ?? esc ?? rep ?? att ?? camp ?? mesureEscorte(mo as never) ?? batO ?? tl ?? { but: 1, mesure: () => 0 }) };
    // un objectif tenu qui attend un événement reste acquis : l'événement fait souvent retomber la Peur ou les habitants en bonne santé
    if (mo?.type === "sains" || mo?.type === "peur_sous") { const lire = x.mesure; x.mesure = (e) => (e.tenu?.(o.id) ? x.but : lire(e)); }
    return x;
  };
  for (const o of sc.objectifs) OBJECTIFS.push(construire(o));
  // s02 rév. 20 (Thomas, 2026-12-19 10 h 34) : { type: "batiment", id, niveau } = atteindre ce niveau (construction finie)
  const fm = sc.objectif_final_mesure;
  // s03 rév. 4 : { type: "objectif", id } = la mesure d'un objectif connu (lune1 : première lune de sang sans perdre de case)
  const parScenario = fm?.type === "batiment" && fm.id ? { but: fm.niveau ?? 1, mesure: (e: EtatObjectif) => e.base?.[fm.id!] ?? 0 }
    : fm?.type === "objectif" && fm.id && MESURES[fm.id] ? MESURES[fm.id]
    // s05 rév. 1 : { type: "lune", rang } = tenir jusqu'au matin de la lune de sang n° rang, citadelle debout
    // s03 rév. 21 (Thomas, 2026-12-19 18 h 21) : { type: "attaque_detruite", attaque } = la bande de cette attaque écrite est détruite
    // s04 rév. 7 : { type: "possede", region } = la région est à vous
    : fm?.type === "possede" && (fm as { region?: number }).region !== undefined ? { but: 1, mesure: (e: EtatObjectif) => (e.possede?.((fm as unknown as { region: number }).region) ? 1 : 0) }
    : fm?.type === "attaque_detruite" && (fm as { attaques?: string[] }).attaques ? (() => { const l = (fm as { attaques: string[] }).attaques; return { but: l.length, mesure: (e: EtatObjectif) => l.filter((x) => (e.attaquesDetruites ?? []).includes(x)).length }; })()
    : fm?.type === "attaque_detruite" ? { but: 1, mesure: (e: EtatObjectif) => ((e.attaquesDetruites ?? []).includes((fm as { attaque?: string }).attaque ?? "") ? 1 : 0) }
    // s04 rév. 26 (C350) : { type: "renover_lieu", lieu } = le bouton « Rénover » du lieu a été payé
    : fm?.type === "renover_lieu" ? { but: 1, mesure: (e: EtatObjectif) => (e.renove?.((fm as { lieu?: string }).lieu ?? "") ? 1 : 0) }
    // C463 (s05 rév. 35) : { type: "ennemis_elimines", but, depuis: "debut_objectif" } = crânes abattus depuis l'ouverture de la fin
    : fm?.type === "ennemis_elimines" ? { but: (fm as { but?: number }).but ?? 5, mesure: (e: EtatObjectif) => Math.min((fm as { but?: number }).but ?? 5, e.cranesTuesObjectif ?? 0) }
    // C466 (s05 rév. 37, Thomas 2026-12-21 15 h 20) : { type: "bandes_detruites", but, famille? } = bandes détruites depuis le début de la mission
    // s05 rév. 54 : avec depuis "debut_objectif", le compteur part de 0 à l'ouverture de la fin
    : fm?.type === "bandes_detruites" ? (() => { const f = fm as { but?: number; famille?: string; depuis?: string }; const but = f.but ?? 5;
        const obj = f.depuis === "debut_objectif";
        return { but, mesure: (e: EtatObjectif) => Math.min(but, obj
          ? (f.famille ? (e.detruitesFamilleObjectif?.[f.famille] ?? 0) : (e.detruitesObjectif ?? 0))
          : (f.famille ? (e.detruitesFamille?.[f.famille] ?? 0) : (e.bandesDetruites ?? 0))) }; })()
    // D178 (Thomas, 2026-12-26 : « fixer l'objectif tenir le temps de la lune noir ») : { type: "survivre_lune", jours } =
    // `jours` de Lune Noire passés ET plus aucune bande sur les terres du joueur : attendre sans se battre ne suffit pas
    : fm?.type === "survivre_lune" ? (() => { const but = (fm as { jours?: number }).jours ?? 120; return { but, reste: true, encore: (e: EtatObjectif) => (e.terresOccupees && (e.joursNoire ?? 0) >= but ? "Chassez les dernières bandes de vos terres" : null), mesure: (e: EtatObjectif) => Math.min(but - (e.terresOccupees ? 1 : 0), Math.floor(e.joursNoire ?? 0)) }; })()
    : mesureCamp(fm) ? mesureCamp(fm)!
    : mesureMal(fm as never) ? mesureMal(fm as never)
    : fm?.type === "lune" ? { but: 1, mesure: (e: EtatObjectif) => ((e.lunesSangPassees ?? 0) >= ((fm as { rang?: number }).rang ?? 1) ? 1 : 0) }
    : undefined;
  OBJECTIFS.push({ id: "final", titre: sc.objectif_final, guide: fm?.type === "objectif" ? mesureDe({ id: fm.id ?? "" }) : (fm as MesureGuide | undefined), ...(parScenario ?? FINAL[sc.id] ?? { but: 1, mesure: (e: EtatObjectif) => e.tour }) });
}
