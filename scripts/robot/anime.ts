/**
 * Contrôle des éléments animés (Thomas, 2026-12-23 : « vérifier systématiquement chaque objectif pour les éléments animés
 * […] et inversement surtout »). Partagé par les tests (tests/guide.test.ts) et le robot (regles.ts).
 * On part de ce qui bouge à l'écran, et on demande : est-ce que toucher ça fait avancer l'objectif ? Écrit exprès sans
 * réutiliser les règles de src/core/guide.ts, pour ne pas valider une erreur par elle-même.
 */
import { BATIMENT_RESSOURCE } from "../../src/data/batiments";
import { LIGNE_BATIMENT, TECHNOS } from "../../src/data/technologies";
import type { MesureGuide } from "../../src/core/guide";

export interface Case { id: number; ressource?: string | null; aNous: boolean; cachee: boolean; citadelle: boolean; batie: boolean; brasero: boolean; escouade: boolean; ennemi: boolean; feu: boolean; /** D432 : la charrette y est, ou y va. */ charrette?: boolean; /** Le joueur a déjà une escouade. */ escouadesLevees: boolean }

const COMBAT = ["purifier", "attaque_detruite", "raids_chasses", "camp_vide", "piege", "garder_landes", "reprendre_racine", "tenir_ponts", "visions", "marche", "feux", "premier_malade", "sacrifice", "recolte", "partage", "camp_nuit", "deplacer", "cloche", "lepreux", "foule", "familles", "nuit_morts", "escorte", "bandes_detruites", "ennemis_elimines", "reprendre", "aucune_case_isolee", "tenir_lune", "survivre_lune", "lune"];
/** Objectifs de la campagne 2 : ils passent par l'Herboristerie, les landes et les remèdes. */
const MAL = ["sacrifice", "sains", "remedes", "cueillettes", "soigner_villages", "soigner_rechutes", "sort_village", "nuit_morts"];
const SOURCES: Record<string, string[]> = { nourriture: ["champs", "elevage", "pecheurs"], bois: ["scierie"], argile: ["briqueterie"], pierre: ["carriere"], fer: ["mine"] };

const ressourcesDe = (m: MesureGuide): string[] => Object.keys(m.ressources ?? {}).concat(m.ressource ? [m.ressource] : []);
const batimentsDe = (m: MesureGuide): string[] => (m.type === "construit" && m.id ? [m.id] : m.type === "stock" || m.type === "garder" ? ressourcesDe(m).flatMap((r) => SOURCES[r] ?? []) : []);
const terrain = (b: string): string | undefined => Object.keys(BATIMENT_RESSOURCE).find((k) => BATIMENT_RESSOURCE[k].id === b);

/** Recherches qui servent l'objectif : la sienne, celles qu'elle demande, et les âges jusque-là. */
export function recherchesUtiles(m: MesureGuide): Set<string> {
  const out = new Set<string>(m.voies?.flatMap((v) => [...recherchesUtiles(v.mesure)]));
  const ages = (n: number): void => { for (let a = 2; a <= n; a++) out.add(`age${a}`); };
  const suivre = (id: string): void => {
    const t = TECHNOS.find((x) => x.id === id);
    if (!t || out.has(id)) return;
    out.add(id);
    ages(t.age);
    t.requis.forEach(suivre);
  };
  if (m.type === "age") ages(m.but ?? 1);
  if (m.type === "recherche") suivre(TECHNOS.some((t) => t.id === m.id) ? m.id! : `${m.id}${m.niveau ?? 1}`);
  if (MAL.includes(m.type ?? "")) suivre("herboristerie1");
  if (m.id === "brasero" || m.type === "peur_sous") suivre("lumiere1");
  for (const b of batimentsDe(m)) if (LIGNE_BATIMENT[b]) suivre(`${LIGNE_BATIMENT[b]}1`);
  if (m.type === "batiment" || m.type === "population" || m.type === "sains") ages(5); // les Maisons demandent un âge
  if (COMBAT.includes(m.type ?? "") || m.type === "escouades" || m.type === "escouade_postee" || m.type === "possede" || m.type === "possede_tous") ages(2);
  return out;
}

/** Cet élément de l'écran (nom de SELECTEURS) sert-il l'objectif ? */
export function elementUtile(n: string, m: MesureGuide): boolean {
  if (m.voies) return m.voies.some((v) => elementUtile(n, v.mesure));
  if (n === "arbre") return recherchesUtiles(m).size > 0;
  if (n === "lune") return ["tenir_lune", "survivre_lune", "lune", "attaque_detruite"].includes(m.type ?? "");
  if (n === "peur") return m.type === "peur_sous";
  if (n === "factions") return m.type === "factions_sous";
  if (n === "res_population") return m.type === "population" || m.type === "sains";
  if (n === "res_remede") return MAL.includes(m.type ?? "") && m.type !== "cueillettes";
  if (n === "res_or") return m.type === "impots_leves" || m.type === "dette" || (m.type === "garder" && m.ressource === "or");
  if (n.startsWith("res_")) return ressourcesDe(m).includes(n.slice(4)) && (m.type === "stock" || m.type === "garder") || batimentsDe(m).some((b) => BATIMENT_RESSOURCE[terrain(b) ?? ""]?.produit === n.slice(4));
  return false;
}

/** Ce bouton d'une fenêtre ouverte (arbre ou roue) sert-il l'objectif ? */
export function boutonUtile(b: { onglet?: string; recherche?: string; picto?: string; de?: string; roueRecherche?: boolean }, m: MesureGuide): boolean {
  if (m.voies) return m.voies.some((v) => boutonUtile(b, v.mesure));
  const utiles = [...recherchesUtiles(m)].map((id) => TECHNOS.find((t) => t.id === id)!);
  if (b.onglet) return utiles.some((t) => t.onglet === b.onglet);
  if (b.recherche) return utiles.some((t) => t.id === b.recherche);
  if (b.roueRecherche || b.picto?.startsWith("t_age")) return utiles.some((t) => t.picto === b.picto);
  if (b.picto === "caisse" || b.de === "caisse") return m.type === "batiment" && !!m.id?.startsWith("depot_") && (!b.de || b.picto === m.id.slice(6));
  if (b.picto === "longuevue" || b.de === "longuevue") return m.type === "explore_ressource" && (!b.de || b.picto === m.ressource);
  if (b.picto === "loupe" || b.de === "loupe") return m.type === "impots_leves" && (!b.de || b.picto === "or");
  if (b.picto === "epees") return COMBAT.includes(m.type ?? "") || ["escouades", "escouade_postee", "possede", "possede_tous", ...MAL].includes(m.type ?? "");
  if (b.picto === "maison") return m.type === "batiment" && m.id === "maisons" || m.type === "population" || m.type === "sains";
  if (b.picto === "purifier") return m.type === "purifier";
  if (b.picto === "maison_soins") return m.type === "maison_soins" || m.type === "lepreux";
  if (b.picto === "herboristerie") return MAL.includes(m.type ?? "");
  if (b.picto === "mandragore" || b.picto === "remede") return MAL.includes(m.type ?? "");
  if (b.picto === "fermer" || b.picto === "incendie") return m.type === "sort_village";
  if (b.picto === "braseros") return m.id === "brasero" || m.type === "peur_sous";
  if (b.picto === "tour") return m.type === "renover_lieu" || m.type === "etages";
  return batimentsDe(m).some((x) => BATIMENT_RESSOURCE[terrain(x) ?? ""]?.picto === b.picto);
}

/** Cette case éclairée sert-elle l'objectif ? Rend la raison du refus, sinon rien. */
export function caseInutile(c: Case, m: MesureGuide, ageManquant = false): string | null {
  if (m.voies) { const l = m.voies.map((v) => caseInutile(c, v.mesure, ageManquant)); return l.includes(null) ? null : l[0]; }
  const t = m.type ?? "";
  // le bâtiment ou la taxe se choisit à la citadelle, qu'une escouade s'y trouve ou non
  if (c.citadelle && ["batiment", "population", "impots_leves", "explore_ressource", "escouades", ...MAL].includes(t)) return null;
  if (c.citadelle && !c.escouade && m.relier === undefined) {
    if (!["escouade_postee", "possede", "possede_tous", ...COMBAT].includes(t)) return "la citadelle ne sert pas cet objectif";
    return c.escouadesLevees ? "la citadelle sert à recruter, et l'escouade existe déjà" : null;
  }
  // cases à prendre pour passer un âge que l'objectif demande
  if (ageManquant && !c.aNous && recherchesUtiles(m).size) return null;
  if (t === "explorations" || t === "lieu" || t === "piste") return c.cachee ? null : "case déjà explorée";
  if (t === "regions" || t === "population") return c.aNous ? "case déjà à vous" : null;
  // une fois toutes ses cases éclairées, en revendiquer une autre donne la place d'un brasero de plus (D97)
  if (t === "peur_sous" || m.id === "brasero") return c.cachee || !c.aNous || !c.brasero ? null : "ni case à explorer, ni case sans brasero";
  if (t === "explore_ressource") return c.ressource === m.ressource ? null : `case sans ${m.ressource}`;
  if (batimentsDe(m).length) {
    if (!c.aNous) return null; // le chemin vers la bonne case : vérifié par « chemin » dans les tests
    if (c.batie) return "case déjà bâtie";
    return batimentsDe(m).some((b) => terrain(b) === c.ressource) ? null : `case « ${c.ressource} », l'objectif demande ${batimentsDe(m).join(" ou ")}`;
  }
  if (t === "escouade_postee") return c.escouade || (c.aNous && !!c.ressource && c.ressource !== "friche") ? null : "ni escouade, ni case à ressource";
  if (m.relier !== undefined) return c.id === m.relier ? null : "le chemin est au choix du joueur";
  if (t === "purifier") return c.escouade || m.regions?.includes(c.id) ? null : "ni région infestée, ni escouade";
  if (t === "escorte" && (c.charrette || m.regions?.includes(c.id))) return null;
  if (t === "piege" && c.id === m.depuis) return null;
  if (t === "tenir_ponts" && m.ponts?.some((p) => p.region === c.id)) return null;
  if (t === "visions" || t === "marche" || t === "feux" || t === "premier_malade" || t === "sacrifice" || t === "recolte" || t === "routes_mal" || t === "deplacer" || t === "cloche" || t === "lepreux" || t === "foule" || t === "partage" || t === "camp_nuit") return null; // quatre bandes sans dire lesquelles ; où poster les soldats : tests/visions_marche.test.ts
  if (t === "familles" || t === "nuit_morts") return null; // la famille ou ses traces, les régions encore malades : vérifié dans tests/missions8_10.test.ts
  if (COMBAT.includes(t)) return c.escouade || c.ennemi || c.feu || (t === "aucune_case_isolee" && !c.aNous) ? null : "ni escouade, ni ennemi, ni feu";
  if (t === "possede_tous") return c.escouade || (m.regions?.includes(c.id) && !c.aNous) ? null : "ni lieu à revendiquer, ni escouade";
  if (t === "possede") return !c.aNous || c.escouade ? null : "case déjà à vous";
  if (MAL.includes(t)) return null; // régions malades, landes et chemin vers elles : vérifiés dans tests/maladie.test.ts
  if (t === "renover_lieu" || t === "etages") return null;
  if (t === "maison_soins") return c.batie ? "maison de soins déjà bâtie" : null;
  return "aucune case ne sert cet objectif";
}
