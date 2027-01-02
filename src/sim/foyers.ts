/**
 * C540 (Thomas, 2026-12-21 22 h 44-57 : « tous les squelettes arrivaient au même endroit… un comportement de génération
 * d'ennemis et d'axes d'attaque pour que la défense oblige à un minimum de mobilité » ; « Foyer et front sans leur donner
 * un nom / notification ») — règle du fil TROUPES, brief §14.
 *
 * Foyers : les bandes naissent de cases-foyers (lieu maudit du scénario, case corrompue à 100 %, case perdue, à défaut
 * les landes maudites les plus proches). Force 1 à 3 : +1 tous les 120 jours tant que personne n'y touche.
 * C547 (Thomas, 2026-12-22, remplace « reprendre + brasero ») : une escouade sur le foyer le PURIFIE : autant de bandes
 * gardiennes que sa force surgissent ; une fois toutes tuées, le foyer s'éteint pour de bon.
 * Fronts : chaque bande vise une de nos cases du bord, près de son foyer, de préférence sans escouade et avec un
 * bâtiment, jamais dans le même secteur (autour de la citadelle) que l'attaque précédente.
 * Aucun hasard ici : l'appelant passe son tirage (rng de la bataille, fixé par la graine).
 */

export type Foyer = { tuile: number; force: number; depuis: number; eteint?: boolean; /** C547 : bandes gardiennes d'une purification en cours */ gardiens?: number[]; /** D134 : une de nos escouades s'est battue sur la région du foyer */ bataille?: boolean };

/** Nombre de secteurs autour de la citadelle. */
export const SECTEURS = 4;
/** Jours pour qu'un foyer laissé seul monte d'un cran. */
export const FOYER_MONTEE = 120;
/** Au plus tant de foyers actifs à la fois. */
export const FOYERS_MAX = 4;

export type ContexteFoyers = {
  /** cases-foyers possibles, par ordre de priorité (scénario, perdues, corrompues, landes) */
  sources: number[];
  possede: (id: number) => boolean;
  /** C547 : une bande (par son id) est encore en vie */
  vivante: (id: number) => boolean;
  /** une escouade s'y tient ou s'y bat : le foyer ne monte pas */
  touche: (id: number) => boolean;
};

/** Met à jour la liste des foyers (ajouts, montée en force, extinction). */
export function majFoyers(liste: Foyer[], ctx: ContexteFoyers, jour: number): Foyer[] {
  const res = liste.map((f) => ({ ...f }));
  for (const f of res) {
    if (f.eteint) continue;
    // C547 : purification : tous les gardiens tués, le foyer s'éteint pour de bon
    if (f.gardiens?.length && !f.gardiens.some((g) => ctx.vivante(g))) { f.eteint = true; f.gardiens = undefined; continue; }
    if (ctx.possede(f.tuile) || ctx.touche(f.tuile)) { f.depuis = jour; continue; }
    while (f.force < 3 && jour - f.depuis >= FOYER_MONTEE) { f.force++; f.depuis += FOYER_MONTEE; }
  }
  const actifs = () => res.filter((f) => !f.eteint).length;
  for (const t of ctx.sources) {
    if (actifs() >= FOYERS_MAX) break;
    if (res.some((f) => f.tuile === t)) continue;
    if (ctx.possede(t)) continue;
    res.push({ tuile: t, force: 1, depuis: jour });
  }
  return res;
}

/**
 * D263, D469 (contrôle de nuit du 02/01) : que faire d'une région d'un objectif « purifier » ? À nous, elle compte comme faite
 * (un foyer resté dessous s'éteint). En cours de revendication, elle attend : on posait un foyer dessous, et la région devenait
 * la nôtre avec des squelettes actifs.
 */
export function aInfester(faite: boolean, statut: string | null | undefined, foyer: Foyer | undefined): "faite" | "infester" | "attendre" {
  if (statut === "possede") return !faite || foyer ? "faite" : "attendre";
  return faite || foyer || statut === "conquete" ? "attendre" : "infester";
}

/** Foyers d'où une bande peut sortir maintenant. */
export function foyersActifs(liste: Foyer[], possede: (id: number) => boolean): Foyer[] {
  return liste.filter((f) => !f.eteint && !possede(f.tuile));
}

/** Tirage d'un foyer, pondéré par sa force ; `exclus` = déjà tirés pour la même vague. */
export function tirerFoyer(actifs: Foyer[], alea: number, exclus: number[] = []): Foyer | null {
  const l = actifs.filter((f) => !exclus.includes(f.tuile));
  const tot = l.reduce((s, f) => s + f.force, 0);
  if (!tot) return null;
  let x = alea * tot;
  for (const f of l) {
    x -= f.force;
    if (x < 0) return f;
  }
  return l[l.length - 1];
}

/** Secteur d'un point autour de la citadelle (0 … SECTEURS − 1). */
export function secteur(cx: number, cy: number, x: number, y: number): number {
  const a = Math.atan2(y - cy, x - cx) + Math.PI;
  return Math.floor((a / (Math.PI * 2)) * SECTEURS) % SECTEURS;
}

export type CaseFront = { id: number; secteur: number; pas: number; sansEscouade: boolean; batiment: boolean };

/**
 * Case visée par une bande : nos cases du bord joignables depuis sa sortie (`pas` = cases à traverser), hors des
 * secteurs interdits (les plus récents d'abord : on relâche par la fin de la liste s'il ne reste rien ; le tout dernier
 * n'est relâché qu'en dernier recours). La distance compte peu : le front tourne autour de la citadelle.
 */
export function choisirFront(cases: CaseFront[], interdits: number[], alea: () => number): CaseFront | null {
  const ok = cases.filter((c) => Number.isFinite(c.pas));
  if (!ok.length) return null;
  let l: CaseFront[] = [];
  for (let k = interdits.length; k >= 0 && !l.length; k--) l = ok.filter((c) => !interdits.slice(0, k).includes(c.secteur));
  let meilleur: CaseFront | null = null, note = Infinity;
  for (const c of l) {
    const n = c.pas * 0.5 - (c.sansEscouade ? 1.5 : 0) - (c.batiment ? 1 : 0) + alea() * 1.2;
    if (n < note) { note = n; meilleur = c; }
  }
  return meilleur;
}
