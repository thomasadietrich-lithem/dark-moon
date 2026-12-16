/**
 * Objectifs de partie (maquette 0.0.14) : « Les trois vœux du royaume » (brief événements, proposé). Exemples à
 * remplacer par le tirage de la partie ; l'objectif en cours est le premier qui n'est pas tenu.
 */
export interface EtatObjectif {
  explorees: number;
  possedees: number;
  population: number;
  bois: number;
}

export interface Objectif {
  titre: string;
  but: number;
  mesure: (e: EtatObjectif) => number;
}

export const OBJECTIFS: Objectif[] = [
  { titre: "Explorer 6 terres", but: 6, mesure: (e) => e.explorees },
  { titre: "Atteindre 40 habitants", but: 40, mesure: (e) => e.population },
  { titre: "Posséder 5 terres", but: 5, mesure: (e) => e.possedees },
];
