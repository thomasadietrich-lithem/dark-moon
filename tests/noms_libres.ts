/**
 * D230 (Thomas, 2026-12-27) : noms propres des parties libres. Un personnage nommé dit qui il est à sa première mention
 * dans chaque texte (titre ou métier) ; un nom absent de ces listes fait échouer tests/personnages_libres.test.ts.
 * Ces personnages n'existent qu'en partie libre : jamais un nom de la campagne.
 */
export const TITRES_LIBRES: Record<string, string[]> = {
  Renaude: ["veuve"],
  Colette: ["petite"],
  Josse: ["vieux"],
  Mahieu: ["petit"],
  Bérenger: ["brigand"],
  Tiphaine: ["passeuse"],
  Josselin: ["garde"],
  Perrine: ["vieille"],
  Berthe: ["cuisinière"],
  Anselin: ["fermier"],
  Odile: ["veuve"],
  Garin: ["fermier"],
  Raoul: ["déserteur", "soldat"],
  Ermeline: ["vieille"],
  Anselme: ["portier"],
  Bastien: ["sergent"],
  Perrette: ["cuisinière"],
  Aliette: ["jeune"],
  Aubin: ["petit"],
  Gerbert: ["vieux"],
  Guillemette: ["fermière"],
  Fulbert: ["vieux"],
  Aveline: ["vieille"],
  Colas: ["berger"],
  Aubrée: ["veuve"],
  Aldith: ["capitaine"],
};

/** Noms des campagnes, interdits en partie libre (Hersende et Colin : campagne 2). */
export const NOMS_CAMPAGNE = ["Ysolde", "Gautier", "Odon", "Enguerrand", "Aymeric", "Thibaut", "Mahaut", "Aude", "Malbuisson", "Hersende", "Colin"];

/** Lieux, factions et mots du jeu qui prennent une majuscule. */
export const NOMS_LIEUX_LIBRES: string[] = [
  "Peur", "Hautecombe", "Croisée", "Dernière-Borne", "Clos-Neuf", "Garenne", "Terres-Grasses", "Pré-aux-Bols", "Bois-aux-Fagots",
  "Mare-Gelée", "Aulnes", "Basse-Rive", "Trois-Routes", "Vaudreuil", "Orsange",
];
