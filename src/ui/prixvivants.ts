/**
 * Prix vivants (Thomas, 2026-12-17 : « l'ensemble des boutons doivent être dynamiques ») : un prix ou un bouton
 * marqué ici se regrise ou se réactive tout seul quand les réserves changent, sans rouvrir le menu.
 */
import { STOCKS, type Prix, type Stock } from "../data/batiments";

/** Une ressource d'un prix : grise (classe « non ») tant qu'elle manque. */
export function marquerPrix(el: HTMLElement, k: Stock, v: number): void {
  el.dataset.pk = k;
  el.dataset.pv = String(v);
}

/** Un bouton qui se paie : actif seulement quand tout le prix est en réserve (et s'il n'est pas bloqué). */
export function marquerBouton(b: HTMLButtonElement, prix: Prix, bloque = false, voile = false): void {
  b.dataset.prix = JSON.stringify(prix);
  if (bloque) b.dataset.bloque = "1";
  if (voile) b.dataset.voile = "1";
}

export function assez(prix: Prix, st: Record<Stock, number>): boolean {
  return STOCKS.every((k) => (prix[k] ?? 0) <= st[k]);
}

/** À appeler souvent (quelques fois par seconde) : remet chaque prix et chaque bouton à jour. */
export function rafraichirPrix(st: Record<Stock, number>): void {
  document.querySelectorAll<HTMLElement>("[data-pk]").forEach((el) => {
    el.classList.toggle("non", st[el.dataset.pk as Stock] < Number(el.dataset.pv));
  });
  document.querySelectorAll<HTMLButtonElement>("button[data-prix]").forEach((b) => {
    const ok = !b.dataset.bloque && assez(JSON.parse(b.dataset.prix!) as Prix, st);
    if (b.disabled === !ok) return;
    b.disabled = !ok;
    if (b.dataset.voile) b.style.opacity = ok ? "" : "0.45";
  });
}
