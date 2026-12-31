// D417 (Thomas, 31/12 17 h 22 : « Ok tout », sur « squelettes 15 % plus forts au niveau 4 et 40 % au niveau 5 ») :
// une Milice à peine armée battait trop facilement une bande de squelettes de 5 crânes. Multiplicateur des dégâts
// par membre, selon les crânes (index 0 à 5), pour les familles listées seulement.
export const FORCE_CRANES = {
  familles: ["morts"] as string[],
  degats: [1, 1, 1, 1, 1.15, 1.4],
};
