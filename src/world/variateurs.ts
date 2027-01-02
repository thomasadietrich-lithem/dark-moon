/**
 * Tirage des variateurs d'une partie libre (réglages : src/data/variateurs.ts). Une règle n'est tirée que si elle change
 * vraiment cette partie et la laisse faisable : pas de « taxe fermée » quand un objectif demande de la lever, pas
 * d'« hiver long » dans une partie finie avant l'hiver, etc. Hasard à part (src/core/rng.ts) : le reste du tirage de la
 * graine ne bouge pas.
 */
import { FIN_HIVER, JOURS_AN, lunesEnPlus } from "../core/calendrier";
import { Rng } from "../core/rng";
import { POPULATION_DEPART } from "../data/batiments";
import type { Terrain } from "../data/generation";
import type { Scenario } from "../data/scenarios/s01";
import { BRASEROS_MIN } from "../data/rythme_trames";
import { JOURS_REFERENCE_DEFAUT, JOURS_REFERENCE_LIBRE } from "../data/temps";
import {
  DEPART_HIVER, EXODE_PART, SANS_HIVER, TERRES_MAX, VARIATEURS, VARIATEURS_ENNEMIS, VARIATEURS_PAR_NIVEAU, type IdVariateur,
} from "../data/variateurs";

type Mesure = { type?: string; ressource?: string; region?: number; id?: string; but?: number };
const mesures = (sc: Scenario): Mesure[] => [...sc.objectifs.map((o) => o.mesure), sc.objectif_final_mesure].filter(Boolean) as Mesure[];

/**
 * Terres qu'il faut tenir en même temps au pire : celles du départ, celles des objectifs, et le chemin le plus court de
 * chacune à la citadelle. Majorant : le joueur peut abandonner ce qui ne sert plus.
 */
export function terresNecessaires(t: Terrain, citadelle: number, sc: Scenario): number {
  const fermees = new Set(((sc as { regions_fermees?: number[] }).regions_fermees ?? []));
  const prec = new Map<number, number>([[citadelle, -1]]);
  const file = [citadelle];
  while (file.length) {
    const a = file.shift()!;
    if (t.cases[a].b === "lac") continue;
    for (const b of t.voisins[a] ?? []) if (!prec.has(b) && !fermees.has(b) && t.cases[b].b !== "landes") { prec.set(b, a); file.push(b); }
  }
  const cases = ((sc.cases_depart ?? []) as { region: number }[]).map((c) => c.region);
  const visees = mesures(sc).filter((m) => m.type === "possede" && typeof m.region === "number").map((m) => m.region!)
    .concat(mesures(sc).flatMap((m) => (m.type === "possede_tous" ? (m as { regions?: number[] }).regions ?? [] : [])));
  const tenues = new Set<number>();
  for (const v of [...cases, ...visees]) for (let i: number | undefined = v; i !== undefined && i !== -1 && i !== citadelle; i = prec.get(i)) tenues.add(i);
  return tenues.size;
}

/** Cette règle change-t-elle vraiment la partie, en la laissant faisable ? */
export function convient(id: IdVariateur, sc: Scenario, t: Terrain, citadelle: number): boolean {
  const age = (sc as { age_depart?: number }).age_depart ?? 1;
  const debut = sc.saisons?.debut_jour ?? 165;
  const trame = (sc as { trame?: string }).trame;
  // une partie rapide dure un peu moins que sa référence
  const fin = debut + 0.8 * ((trame && JOURS_REFERENCE_LIBRE[trame]) || JOURS_REFERENCE_DEFAUT);
  const ms = mesures(sc);
  // D465 : passer à l'Âge V demande dix régions, beaucoup d'or et une longue partie
  const capitale = ms.some((m) => m.type === "age" && (m.but ?? 1) >= 5);
  // D379 : sur la plaine, le bois est souvent plus loin et les ponts sont rares ; un hiver de plus y fait perdre 6 parties
  // sur 16 au robot débutant, contre 2 sur 24 avec les autres règles
  if ((id === "hiver_long" || id === "partir_hiver") && SANS_HIVER.includes((sc as { ile?: string }).ile ?? "")) return false;
  switch (id) {
    // sans escouade possible (âge I), les squelettes ne se chassent pas
    case "morts_relevent": return age >= 2;
    // un objectif d'habitants, ou une longue route à relier, demande de s'étendre ; comme un nombre de régions à tenir (D97)
    case "dix_terres": return !capitale && !ms.some((m) => m.type === "population" || m.type === "aucune_case_isolee" || m.type === "regions") && terresNecessaires(t, citadelle, sc) <= TERRES_MAX;
    // tous les braseros d'un grand projet (D68) brûleraient trop de bois : robot, partie bloquée 300 jours
    // ni sur une longue route à relier (D131, audit : braseros le long de la route, Peur à 100)
    case "feu_faim": return age >= 2 && !ms.some((m) => m.type === "aucune_case_isolee" || (m.type === "construit" && m.id === "brasero" && (m.but ?? 1) >= BRASEROS_MIN));
    // le mois ajouté (mars) doit tomber pendant la partie, sur au moins 15 jours
    // ni quand il faut garder son or : pas de champs payés à temps, tout le monde mourait de faim (31/12, robot, 3 parties sur 8)
    case "hiver_long": return !ms.some((m) => m.type === "garder" && m.ressource === "or") && [0, 1].some((a) => Math.min(fin, a * JOURS_AN + FIN_HIVER + 30) - Math.max(debut, a * JOURS_AN + FIN_HIVER) >= 15);
    // il faut le temps qu'une saison de pluie passe
    case "pluies": return fin - debut >= 180;
    // la lune ajoutée doit tomber pendant la partie, pas trop tôt ; les lunes écrites par une intrigue la chasseraient
    // ni sur une longue route à relier : une seule escouade ne tient pas la route contre quatre bandes de plus (D131, robot)
    case "lunes_rapprochees": return !capitale && !ms.some((m) => m.type === "aucune_case_isolee") && !(sc as { metteur?: { lunes?: unknown[] } }).metteur?.lunes?.length && lunesEnPlus().some((d) => d >= debut + 45 && d <= fin);
    // D330 : une longue route à relier sans rien récolter avant mars : tout le monde mourait de faim dès le jour 45 (robot, 3 parties sur 8)
    // D465 : ni à l'Âge IV, où 25 habitants finissent leurs réserves avant mars (robot, défaite au jour 75)
    case "partir_hiver": return age < 4 && !ms.some((m) => m.type === "aucune_case_isolee");
    case "pas_impot": return !ms.some((m) => m.type === "impots_leves");
    // ni sur une longue route à relier : l'escouade prend quatre des sept habitants, les autres meurent en un mois (31/12, robot)
    case "exode": return !ms.some((m) => m.type === "population" || m.type === "aucune_case_isolee");
    // la deuxième escouade s'ouvre à l'âge IV : la règle ne se sent que dans une partie déjà avancée
    // ni quand l'histoire demande de meilleures troupes (D241, « Le fer des morts »)
    case "une_escouade": return age >= 3 && !ms.some((m) => m.type === "escouades" || m.type === "recherche" && !!m.id?.startsWith("troupes"));
    default: return true;
  }
}

/** Tire les variateurs de la partie et les pose sur son scénario (départ en hiver, réserves, habitants). */
export function poserVariateurs(sc: Scenario, graine: number, niveau: number, t: Terrain, citadelle: number): IdVariateur[] {
  const rng = new Rng((Math.imul(graine, 0x9e3779b1) ^ 0x51ab7) >>> 0);
  const pris: IdVariateur[] = [];
  for (let k = 0; k < (VARIATEURS_PAR_NIVEAU[niveau] ?? 1); k++) {
    const l = VARIATEURS.filter((v) => !pris.includes(v.id) && convient(v.id, sc, t, citadelle)
      && !VARIATEURS_ENNEMIS.some(([a, b]) => (a === v.id && pris.includes(b)) || (b === v.id && pris.includes(a))));
    if (!l.length) break;
    let x = rng.next() * l.reduce((s, v) => s + v.poids, 0);
    let v = l[l.length - 1];
    for (const c of l) { x -= c.poids; if (x < 0) { v = c; break; } }
    pris.push(v.id);
    appliquerAuDepart(sc, v.id);
  }
  // toujours dans l'ordre de la liste, sur la fiche comme au lancement
  sc.variateurs = VARIATEURS.map((v) => v.id).filter((id) => pris.includes(id));
  return sc.variateurs;
}

/** Ce qu'une règle change dans l'état de départ (le reste agit pendant la partie). */
export function appliquerAuDepart(sc: Scenario, id: IdVariateur): void {
  if (id === "partir_hiver") {
    // la nourriture reste entière : rien ne pousse avant mars, et le robot mourait de faim au jour 75 en partie rude
    sc.saisons = { ...(sc.saisons ?? { mode: "normal" }), debut_jour: DEPART_HIVER.jour };
    sc.depart = Object.fromEntries(Object.entries(sc.depart ?? {}).map(([k, v]) => [k, typeof v === "number" && k !== "nourriture" ? Math.round(v * DEPART_HIVER.stocks) : v])) as Scenario["depart"];
  }
  if (id === "exode") sc.depart = { ...(sc.depart ?? {}), population: Math.round((((sc.depart as Record<string, number> | undefined)?.population) ?? POPULATION_DEPART) * EXODE_PART) } as Scenario["depart"];
}
