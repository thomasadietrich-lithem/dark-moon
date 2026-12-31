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
if (typeof window !== "undefined") { // les essais lisent ce fichier sans écran
  window.addEventListener("resize", oublier);
  window.addEventListener("orientationchange", oublier);
}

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

/**
 * Petit écran (téléphone) : interface compacte, ressources en colonne à gauche, influence fine à droite.
 *
 * On juge l'appareil et non la fenêtre (Thomas, 2026-12-19 : zoomer sur PC faisait basculer en version téléphone) :
 * il faut un écran tactile comme pointeur principal ET un écran physique dont le petit côté fait moins de
 * `petitCote` pixels CSS. Le zoom du navigateur ou une fenêtre réduite sur PC ne changent donc plus d'interface.
 */
export function modeTelephone(): boolean {
  if (!window.matchMedia("(pointer: coarse)").matches) return false;
  return Math.min(window.screen.width, window.screen.height) < TELEPHONE.petitCote;
}
