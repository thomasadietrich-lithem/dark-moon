/**
 * Format de l'écran : mode téléphone et zones sûres (encoche, caméra, barre d'accueil) que le téléphone signale.
 * Fil INTERFACE TÉLÉPHONE ADAPTATIVE, 2026-12-17.
 */
import { TELEPHONE } from "../data/interface";

export interface Zones { l: number; r: number; t: number; b: number }

let sonde: HTMLDivElement | null = null;
let cache: Zones | null = null;
const oublier = (): void => {
  cache = null;
};
window.addEventListener("resize", oublier);
window.addEventListener("orientationchange", oublier);

/** Marges imposées par l'encoche, la caméra ou la barre d'accueil (0 sur PC). */
export function zonesSures(): Zones {
  if (cache) return cache;
  if (!sonde) {
    sonde = document.createElement("div");
    sonde.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
    document.body.appendChild(sonde);
  }
  const c = getComputedStyle(sonde);
  cache = { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 };
  return cache;
}

/** Petit écran (téléphone) : interface compacte, ressources en colonne à gauche, influence fine à droite. */
export function modeTelephone(): boolean {
  return Math.min(window.innerWidth, window.innerHeight) < TELEPHONE.petitCote;
}
