/**
 * D230 (Thomas, 2026-12-27) : noms propres des parties libres. Un personnage nommé dit qui il est à sa première mention
 * dans chaque texte (titre ou métier) ; un nom absent de ces listes fait échouer tests/personnages_libres.test.ts.
 * Ces personnages n'existent qu'en partie libre : jamais un nom de la campagne.
 */
export const TITRES_LIBRES: Record<string, string[]> = {
  Renaude: ["veuve"],
  Lucie: ["petite"],
  Josse: ["vieux"],
  Félix: ["petit"],
  Bérenger: ["brigand"],
  Judith: ["passeuse"],
  Landry: ["garde"],
  Perrine: ["vieille"],
  Berthe: ["cuisinière"],
  Baudouin: ["fermier"],
  Flore: ["veuve"],
  Garin: ["fermier"],
  Raoul: ["déserteur", "soldat"],
  Clémence: ["vieille"],
  Anselme: ["portier"],
  Bastien: ["sergent"],
  Denise: ["cuisinière"],
  Aliette: ["jeune"],
  Aubin: ["petit"],
  Gerbert: ["vieux"],
  Guillemette: ["fermière"],
  Léonard: ["vieux"],
  Aveline: ["vieille"],
  Quentin: ["berger"],
  Blanche: ["veuve"],
  Rosemonde: ["capitaine"],
};

/** Noms des campagnes, interdits en partie libre (Hersende et Colin : campagne 2). */
export const NOMS_CAMPAGNE = ["Ysolde", "Gautier", "Odon", "Enguerrand", "Aymeric", "Thibaut", "Mahaut", "Malbuisson", "Hersende", "Colin"];

/** Prénoms retirés (D230, D235) : ils ne doivent plus apparaître nulle part dans les parties libres, notes comprises. */
export const NOMS_RETIRES = ["Isaut", "Ysault", "Colette", "Josselin", "Anselin", "Odile", "Ermeline", "Perrette", "Colas", "Aubrée", "Aldith", "Fulbert", "Mahieu", "Tiphaine"];

/** D252 (Thomas, 28/12 : « les événements avec des bornes, c'est pas très clair ») : mot remplacé par pierre ou poteau, expliqués. */
export const MOTS_RETIRES = ["borne", "bornes", "Borne"];

/** Pas des prénoms, donc pas comparés : un nom de famille (Malbuisson). */
export const NOMS_DE_FAMILLE = ["Malbuisson"];

/**
 * Le nom tel qu'on l'entend, à peu près : « Ysolde » donne « izold », « Isaut » donne « izo ». Assez pour comparer deux prénoms.
 * O, A, I = sons « on », « an », « in » ; U = « ou » ; S = « ch ».
 */
export function sonorite(nom: string): string {
  const s = nom.toLowerCase().replace(/ph/g, "f").replace(/ch/g, "S").replace(/h/g, "").replace(/(?<=[aeiouyé])s(?=[aeiouyé])/g, "z")
    .replace(/qu/g, "k").replace(/gu(?=[eiyé])/g, "g*").replace(/g(?=[eiyé])/g, "j").replace(/g\*/g, "g")
    .replace(/ç|c(?=[eiyé])/g, "s").replace(/c/g, "k").replace(/y/g, "i").replace(/eau|au/g, "o").replace(/ou/g, "U")
    .replace(/(ain|ein|in)(?![aeiouéèn])/g, "I").replace(/(an|am|en|em)(?![aeiouéèmn])/g, "A").replace(/(on|om)(?![aeiouéèmn])/g, "O")
    .replace(/[èêë]|ai|ei/g, "é").replace(/(.)\1/g, "$1");
  return /es?$/.test(s) ? s.replace(/es?$/, "") : s.replace(/[dtsx]$/, "");
}
function ecart(a: string, b: string): number {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++) q.push(Math.min(p[j]! + 1, q[j - 1]! + 1, p[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
    p = q;
  }
  return p[b.length]!;
}
/** D235 (Thomas, 2026-12-27) : pourquoi deux prénoms se confondent, ou rien s'ils sont assez différents. */
export function tropProches(a: string, b: string): string | undefined {
  const x = sonorite(a), y = sonorite(b), court = Math.min(x.length, y.length);
  if (x.slice(0, 2) === y.slice(0, 2) || a.slice(0, 3).toLowerCase() === b.slice(0, 3).toLowerCase()) return "même début";
  if (court >= 3 && x.slice(-3) === y.slice(-3)) return "même fin";
  if (ecart(x, y) <= Math.max(1, Math.floor(court / 3))) return "presque le même son";
  if (ecart(a.toLowerCase(), b.toLowerCase()) <= 2) return "presque la même écriture";
  return undefined;
}

/** Lieux, factions et mots du jeu qui prennent une majuscule. */
export const NOMS_LIEUX_LIBRES: string[] = [
  "Peur", "Hautecombe", "Croisée", "Pierre-Levée", "Clos-Neuf", "Garenne", "Terres-Grasses", "Pré-aux-Bols", "Bois-aux-Fagots",
  "Mare-Gelée", "Aulnes", "Basse-Rive", "Trois-Routes", "Vaudreuil", "Orsange",
  // mots du jeu écrits avec une majuscule (bâtiment, recherche)
  "Maisons", "Forge", "Armes", "Armement", "Chevaliers", "Âge",
];
