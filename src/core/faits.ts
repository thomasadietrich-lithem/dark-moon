/**
 * Ce qu'une partie retient pour les succès (liste validée par Thomas, 2026-12-25) : relevé au fil des jours, gardé dans la
 * sauvegarde, puis lu une seule fois à la fin de la partie. Règles seules, sans écran ni stockage.
 */
import { BIOME_NOM } from "../data/carte";
import { SEUILS_SUCCES as S, type Compteur } from "../data/succes";
import { JOURS_AN } from "./calendrier";
import type { PartieFinie } from "./succes";

export interface Faits {
  /** Dernier demi-jour relevé. */
  vu: number;
  escouades: number;
  /** Bâtiments montés au niveau III. */
  niveau3: number;
  /** Caisses de ressources trouvées par l'exploration ou la prospection, puis ramassées. */
  trouvees: number;
  /** Or des impôts, taxes d'urgence comprises. */
  impots: number;
  /** Trajets d'escouade finis en barque, et sur la glace. */
  barques: number;
  glace: number;
  /** Le plus de régions tenues en même temps. */
  terresMax: number;
  /** La jauge de nourriture est passée au rouge. */
  faim: boolean;
  /** Le plus de nourriture en réserve un jour de décembre. */
  decembre: number;
  /** Jours (depuis le début) où une région est tombée, et nombre de régions tombées déjà relevées. */
  pertes: number[];
  tombees: number;
}

export const faitsNeufs = (): Faits => ({
  vu: -1, escouades: 0, niveau3: 0, trouvees: 0, impots: 0, barques: 0, glace: 0, terresMax: 0, faim: false, decembre: 0, pertes: [], tombees: 0,
});

/** Réserve en danger : elle s'épuise en moins de deux mois (même règle que la jauge rouge de l'écran). */
export const reserveRouge = (stock: number, production: number, consommation: number): boolean =>
  consommation > production && stock < 2 * (consommation - production);

export interface EtatDuJour { terres: number; tombees: number; nourriture: number; production: number; consommation: number }

/** Relève l'état deux fois par jour de jeu ; `jour` : depuis le début de la partie, `date` : jour du calendrier. */
export function noterFaits(f: Faits, jour: number, date: number, lire: () => EtatDuJour): void {
  if (jour < f.vu + 0.5) return;
  f.vu = jour;
  const e = lire();
  f.terresMax = Math.max(f.terresMax, e.terres);
  if (reserveRouge(e.nourriture, e.production, e.consommation)) f.faim = true;
  if (Math.floor((((date % JOURS_AN) + JOURS_AN) % JOURS_AN) / 30) === 11) f.decembre = Math.max(f.decembre, e.nourriture);
  for (; f.tombees < e.tombees; f.tombees++) f.pertes.push(jour);
  f.tombees = e.tombees;
}

export interface EtatFinal {
  victoire: boolean;
  cause: string | null;
  mode: "campagne" | "libre";
  mission: number;
  faits: Faits;
  debut: number;
  jour: number;
  /** Lunes de sang passées, en jours depuis le début. */
  lunes: number[];
  influence: number[];
  peurMax: number;
  popMax: number;
  nourriture: number;
  morts: number;
  taxes: number;
  combats: number;
  monstres: number;
  explorations: number;
  batiments: number;
  evenements: string[];
  options: Record<string, number>;
  /** Régions de la carte de la partie. */
  regions: { biome: string; exploree: boolean }[];
  /** Étoiles du joueur par chapitre, cette partie comprise ; et ce chapitre était-il déjà gagné ? */
  etoiles: number[];
  dejaGagne: boolean;
  /** Étoiles de cette partie (0 en défaite). */
  etoilesPartie?: number;
  /** D363 : bilan de la jauge « Vos choix » ; null si aucun choix ne compte. */
  morale?: { score: number; justes: number; durs: number } | null;
}

/** Une lune de sang est tenue si aucune région ne tombe cette nuit-là ni les jours d'attaque qui la suivent. */
const lunesTenues = (e: EtatFinal, lunes: number[]) =>
  lunes.filter((l) => !e.faits.pertes.some((p) => p >= l - 1 && p <= l + S.joursApresLune));

/** Traduit la partie finie en comptes et en succès simples remplis. */
export function bilanDesFaits(e: EtatFinal): PartieFinie {
  const f = e.faits, chapitre = e.mode === "campagne" ? e.mission : 0, libre = e.mode === "libre";
  const explorees = e.regions.filter((r) => r.exploree);
  const vus = new Set(explorees.map((r) => r.biome));
  const anTrois = e.lunes.filter((l) => Math.floor((l + e.debut) / JOURS_AN) === 2 && (e.victoire || e.jour >= l + S.joursApresLune));
  const m = e.morale, assez = !!m && m.justes + m.durs >= S.morale.choix;
  const gagne = (n: number) => e.victoire && chapitre === n;
  const remplis: Record<string, boolean> = {
    pain: gagne(1) && !f.faim,
    greniers: gagne(2) && f.decembre >= S.greniers,
    garde_nuit: gagne(3) && e.lunes.length > 0 && lunesTenues(e, e.lunes).length === e.lunes.length,
    juste_milieu: gagne(4) && e.influence.every((v) => v >= S.milieu[0] && v <= S.milieu[1]),
    nuit_sans_lune: gagne(5) && e.peurMax < S.peur,
    main_legere: e.victoire && libre && e.taxes === 0,
    sur_glace: f.glace > 0,
    gueule_pierre: vus.has("montagne"),
    terres_maudites: vus.has("landes"),
    tous_biomes: Object.keys(BIOME_NOM).every((b) => vus.has(b)),
    carte_entiere: libre && e.regions.length > 0 && explorees.length === e.regions.length,
    couronne_lune: e.etoiles.filter((n) => n >= 5).length >= S.chapitres,
    pas_un_pas: lunesTenues(e, anTrois).length >= S.lunesAnTrois,
    nom_dalle: e.options.journal === 0,
    choix_passeur: e.options.passeur === 0,
    pain_partage: !!m && m.justes >= S.morale.choix && m.durs === 0,
    ce_qu_il_fallait: !!m && m.durs >= S.morale.choix && m.justes === 0,
    aucun_sang: e.victoire && !!chapitre && (e.etoilesPartie ?? 0) >= 5 && e.morts === 0 && !!m && m.justes >= S.morale.choix && m.durs === 0,
  };
  const comptes: Partial<Record<Compteur, number>> = {
    combats: e.combats, regions: e.explorations, batiments: e.batiments,
    // une lune de sang encore levée à la défaite est déjà ôtée de `lunes`
    lunes: e.lunes.length,
    etoiles: e.etoiles.reduce((a, b) => a + b, 0),
    rejoues: e.victoire && chapitre && e.dejaGagne ? 1 : 0,
    libres: e.victoire && libre ? 1 : 0,
    annees: libre ? Math.max(0, e.jour) / JOURS_AN : 0,
    ysolde: e.victoire && e.influence[0] > S.faction ? 1 : 0,
    gautier: e.victoire && e.influence[1] > S.faction ? 1 : 0,
    odon: e.victoire && e.influence[2] > S.faction ? 1 : 0,
    explorees_max: e.explorations,
    trouvees: f.trouvees, traversees: f.barques,
    lieux: e.evenements.filter((id) => id.startsWith("sec_")).length,
    monstres: e.monstres, escouades: f.escouades,
    terres_max: f.terresMax, nourriture: e.nourriture, impots: f.impots, habitants_max: e.popMax, niveau3: f.niveau3,
    defaites: e.victoire ? 0 : 1,
    justes: m?.justes ?? 0, durs: m?.durs ?? 0,
    moral_juste: assez && m!.score >= S.morale.haut ? 1 : 0, moral_dur: assez && m!.score <= S.morale.bas ? 1 : 0,
  };
  return { victoire: e.victoire, mission: chapitre, cause: e.cause, sansMort: e.victoire && e.morts <= 0, faits: Object.keys(remplis).filter((id) => remplis[id]), comptes };
}
