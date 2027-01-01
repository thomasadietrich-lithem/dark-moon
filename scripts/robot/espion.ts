/**
 * Ce qui est vraiment dessiné à l'écran, image par image. Le contrôle ne croit pas l'état interne du jeu : il note les
 * bandes, les flèches et les jauges au moment où le jeu les peint (branché par brancher.mjs, jamais dans le jeu publié).
 */
export const ecran = {
  /** Bandes ennemies peintes : numéro, place, transparence, en marche ou non, en ombre grise sous la brume ou en couleur. */
  bandes: new Map<number, { x: number; y: number; a: number; marche: boolean; ombre: boolean; pieds: [number, number][] }>(),
  /** Flèches rouges d'annonce peintes. */
  annonces: [] as { id: number; de: number; vers: number | undefined }[],
  /** Jauges « épées » (case en train d'être prise) : place à l'écran et avancement de 0 à 1. */
  jauges: [] as { x: number; y: number; p: number }[],
  vider(): void {
    this.bandes.clear();
    this.annonces.length = 0;
    this.jauges.length = 0;
  },
};
/** Lu aussi par les essais qui peuplent la carte de bandes (D446). */
(globalThis as unknown as { __ecran: unknown }).__ecran = ecran;
