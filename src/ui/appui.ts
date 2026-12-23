/**
 * Réponse au doigt (Thomas, 2026-12-23, lot 1 de l'audit de l'expérience du joueur) : un bouton s'enfonce dès qu'on le
 * touche et remonte quand on le lâche, et le téléphone vibre très légèrement quand le toucher compte (Android ; Safari
 * ne sait pas vibrer).
 */
const TOUCHABLES = "button, .obj, .bdo .peur, .bdo canvas.fr, .evt .bil";
const VIBRATION_MS = 10;

let active = true;

export function peutVibrer(): boolean {
  return typeof navigator.vibrate === "function" && window.matchMedia("(pointer: coarse)").matches;
}

export function reglerVibration(oui: boolean): void {
  active = oui;
}

export function vibrer(): void {
  if (active && peutVibrer()) navigator.vibrate(VIBRATION_MS);
}

/** Suit tous les boutons du jeu, y compris ceux créés plus tard. */
export function suivreAppuis(): void {
  const cible = (e: Event): HTMLElement | null => {
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>(TOUCHABLES) : null;
    return el && !(el as HTMLButtonElement).disabled ? el : null;
  };
  let enfonce: { el: HTMLElement; anim: Animation } | null = null;
  // « add » : l'enfoncement s'ajoute au placement du bouton (la roue place les siens par transform)
  const lacher = (): void => {
    if (!enfonce) return;
    const { el, anim } = enfonce;
    enfonce = null;
    el.animate([{ transform: "scale(.93)" }, { transform: "scale(1)" }], { duration: 160, easing: "ease-out", composite: "add" });
    anim.cancel();
  };
  document.addEventListener("pointerdown", (e) => {
    lacher();
    const el = cible(e);
    if (!el) return;
    enfonce = { el, anim: el.animate([{ transform: "scale(1)" }, { transform: "scale(.93)" }], { duration: 60, fill: "forwards", composite: "add" }) };
  }, true);
  for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, lacher, true);
  document.addEventListener("click", (e) => { if (cible(e)) vibrer(); }, true);
}
