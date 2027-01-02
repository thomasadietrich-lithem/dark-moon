/**
 * D460, n° 6 (Thomas, 2027-01-02 : « Oui, ces trois-là ») : la page de défaite dit ce qui l'a causée, avec les chiffres de
 * la partie, et donne un seul conseil, sur ce que le joueur pouvait éviter.
 */
export interface Conseil { texte: string; n?: number }
export interface AnalyseDefaite {
  /** Ce qui a fait monter la Peur, du plus lourd au plus léger (trois au plus ; vide si la Peur n'est pas la cause). */
  causes: { cause: string; v: number }[];
  conseil: Conseil;
}

/** Conseil par cause de Peur. Les lunes n'y sont pas : personne ne peut les éviter. */
const PEUR: Record<string, string> = {
  "Manque de nourriture": "La nourriture a manqué. Bâtissez un Champ de plus avant l'hiver.",
  "Manque de bois": "Le bois a manqué. Bâtissez une Scierie de plus avant l'hiver.",
  "Citadelle sans feu": "La citadelle est restée sans feu. Gardez toujours un peu de bois.",
  "Régions perdues": "Des régions sont tombées. Placez une escouade près de celles que l'ennemi menace.",
  "Escouade perdue": "Une escouade est tombée. Faites-la reculer quand sa vie baisse.",
  "Morts-vivants sur vos terres": "Des bandes sont restées sur vos terres. Envoyez tout de suite une escouade les battre.",
  "Bandes apparues": "Des bandes sont restées sur vos terres. Envoyez tout de suite une escouade les battre.",
  "Impôts": "Les impôts ont fait monter la Peur. Baissez-les quand elle devient haute.",
  "Impatience": "Vos objectifs ont pris trop de temps. Surveillez le sablier à côté de l'objectif.",
  "Emballement": "Vos objectifs ont pris trop de temps. Surveillez le sablier à côté de l'objectif.",
  "Objectif manqué": "Un objectif a été manqué. Surveillez le sablier à côté de l'objectif.",
  "Le mal des ardents": "Le mal a gagné vos régions. Soignez la première avant qu'il passe aux voisines.",
  "Événements": "Vos choix ont fait monter la Peur. Avant de choisir, regardez ce que chaque réponse coûte.",
};
const BRASERO = "Bâtir un Brasero fait baisser la Peur. Faites-le avant la prochaine lune de sang.";
const FAIM = "{n} habitants sont morts de faim. Bâtissez un Champ de plus avant l'hiver.";
const FROID = "{n} habitants sont morts de froid. Bâtissez des Maisons avant l'hiver.";
const AUTRES: Record<string, string> = {
  citadelle: "Gardez une escouade près de la citadelle quand l'ennemi approche.",
  faction: "Dès qu'une faction atteint 75 %, favorisez les deux autres pour la calmer.",
  hiver: "Remplissez la réserve de nourriture avant l'hiver : les champs ne donnent rien sous la neige.",
  echeance: "Surveillez le sablier à côté de l'objectif : il dit quand le temps presse.",
  temps: "Surveillez le sablier à côté de l'objectif : il dit quand le temps presse.",
};

/** `causes` : Jeu.causesPeur() ; `morts` : Jeu.causesMorts. */
export function analyserDefaite(cause: string, causes: readonly { cause: string; v: number }[], morts: Record<string, number> = {}): AnalyseDefaite {
  const faim = morts.faim ?? 0, froid = morts.froid ?? 0;
  if (cause === "peur") {
    const l = causes.filter((c) => c.v >= 1).sort((a, b) => b.v - a.v);
    const evitable = l.find((c) => PEUR[c.cause]);
    const conseil = evitable?.cause === "Manque de nourriture" && faim > 1 ? { texte: FAIM, n: faim } : { texte: evitable ? PEUR[evitable.cause] : BRASERO };
    return { causes: l.slice(0, 3).map((c) => ({ cause: c.cause, v: Math.round(c.v) })), conseil };
  }
  if (cause === "population") {
    if (faim > 1 && faim >= froid) return { causes: [], conseil: { texte: FAIM, n: faim } };
    if (froid > 1) return { causes: [], conseil: { texte: FROID, n: froid } };
    return { causes: [], conseil: { texte: "Ne laissez pas vos régions sans défense : chaque région qui tombe coûte un habitant." } };
  }
  return { causes: [], conseil: { texte: AUTRES[cause] ?? AUTRES.echeance } };
}
