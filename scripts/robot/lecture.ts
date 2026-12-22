/** Lire le texte d'un objectif comme un joueur : quelle action, sur quelle case ? Des mots et des règles, rien d'autre. */

/** Mots du jeu attendus selon ce que l'objectif mesure (Thomas, 2026-12-22 : « Utilise les termes du jeu. Explorer ou revendiquer. »). */
const TERMES: Record<string, { mots: RegExp; dire: string }> = {
  possede: { mots: /revendiqu|annex|purifi/i, dire: "revendiquer" },
  lieu: { mots: /explor/i, dire: "explorer" },
};

/** Ce qu'un nom désigne sur la carte : la ressource qu'un joueur irait chercher. */
const NATURES: [RegExp, string[]][] = [
  [/champ|\bblé|nourri|cultiv|pré\b|pâturage/i, ["nourriture", "elevage"]],
  [/forêt|\bbois\b|bosquet/i, ["bois"]],
  [/argil/i, ["argile"]],
  [/pierre|carrière/i, ["pierre"]],
  [/\bfer\b|filon/i, ["fer"]],
];

export interface Lecture {
  /** Le mot du jeu qui manque au texte, s'il en manque un. */
  motManquant: string | null;
  /** Vrai : le texte parle d'une case quelconque (« un champ ») ; faux : d'un lieu précis (« la ferme »). */
  general: boolean;
  /** Ressources qui conviennent pour un texte général ; vide = n'importe quelle terre. */
  ressources: string[];
}

export function lire(texte: string, mesure: string): Lecture {
  const t = TERMES[mesure];
  // la première case nommée : « une terre qui nourrit », « un bois », « la terre de mi-chemin », « la ferme »
  const m = /\b(une?|des|deux|trois|la|le|les|l['’]|votre|vos|sa|son)\s*(?:propre\s+|nouvelle\s+|autre\s+)?(terre|case|champ|forêt|bois|bosquet|pré|carrière|argilière|filon|colline)/i.exec(texte);
  const general = !!m && /^(une?|des|deux|trois)$/i.test(m[1]);
  return {
    motManquant: t && !t.mots.test(texte) ? t.dire : null,
    general,
    ressources: general ? NATURES.find(([r]) => r.test(texte))?.[1] ?? [] : [],
  };
}
