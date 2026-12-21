/**
 * Formulaire « Signaler un bug » (Thomas, 2026-12-20 19 h 47 : « quelque chose de très très simple »). Une zone
 * d'écriture et « Envoyer » ; la version, la mission, la graine et le jour de la partie partent avec le texte
 * (`Telemetry.message`), puis s'affichent dans l'onglet Bugs du tableau de bord. Ouvert depuis le menu principal
 * et depuis la Pause.
 */
import { tr } from "../i18n/i18n";
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c] ?? c);

export const CSS_BUG = `
.m5 .conf.bugf{border-color:rgba(225,210,175,.45);width:440px;text-align:left}
.m5 .conf.bugf h2{color:#efe3c4;text-align:center}
.m5 .conf.bugf textarea{display:block;box-sizing:border-box;width:100%;height:110px;resize:none;background:rgba(255,250,236,.08);border:1px solid rgba(225,210,175,.35);border-radius:4px;font:inherit;font-size:14px;color:#f2ecdc;padding:8px 10px}
.m5 .conf.bugf textarea:focus{outline:none;border-color:rgba(225,210,175,.8)}
.m5 .conf.bugf .peu{font-size:11px;opacity:.6}
.m5 .conf.bugf .merci{text-align:center;color:#9fd39a;font-size:15px;padding:18px 0}
.m5 .pz .bugp{align-self:center;background:none;border:0;color:#e8dcc4;opacity:.55;font:inherit;font-size:11px;cursor:pointer;display:flex;align-items:center;gap:5px;margin-top:2px}
.m5 .pz .bugp:hover{opacity:.9}
.m5 button.bug{background:none;border:0;font:inherit;font-size:11px;cursor:pointer}`;

/** Petit insecte du lien « Signaler un bug ». */
export const ICONE_BUG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><ellipse cx="12" cy="14" rx="5" ry="6.5"/><circle cx="12" cy="6.2" r="2.6"/><path d="M12 8.6v11.8M7 11.5 3.5 9.5M17 11.5l3.5-2M7 15H3M17 15h4M7.6 18.4 4.5 21M16.4 18.4l3.1 2.6M10.6 4 9 1.8M13.4 4 15 1.8"/></svg>`;

export function bugHtml(envoye: boolean): string {
  const t = (s: string) => esc(tr(s));
  if (envoye)
    return `<div class="conf panel bugf"><h2>${t("Signaler un bug")}</h2><div class="merci">✓ ${t("Merci ! Votre message est envoyé à LTH Studio.")}</div>
<div class="rang"><button class="btn" data-a="retour">${t("Retour")}</button></div></div>`;
  return `<div class="conf panel bugf"><h2>${t("Signaler un bug")}</h2>
<textarea maxlength="1000" data-bugtexte placeholder="${t("Décrivez le problème…")}"></textarea>
<div class="rang"><button class="btn sec" data-a="retour">${t("Retour")}</button><button class="btn" data-bugenvoi disabled>${t("Envoyer")}</button></div></div>`;
}

/** Branche la zone d'écriture : « Envoyer » s'allume dès qu'il y a du texte. */
export function brancherBug(sc: HTMLElement, envoyer: (texte: string) => void): void {
  const zone = sc.querySelector<HTMLTextAreaElement>("[data-bugtexte]");
  const bouton = sc.querySelector<HTMLButtonElement>("[data-bugenvoi]");
  if (!zone || !bouton) return;
  zone.oninput = () => (bouton.disabled = zone.value.trim() === "");
  bouton.onclick = () => {
    const texte = zone.value.trim();
    if (texte) envoyer(texte);
  };
  // C436 (Thomas, 2026-12-21 9 h 09) : le clavier s'ouvre dès qu'on touche la zone. Sur téléphone, le clavier ne s'ouvre
  // que pour un focus donné pendant le toucher : focus tout de suite (toucher « Signaler un bug »), et au toucher de la zone
  // sans laisser les gestes du jeu ou du menu l'avaler.
  const ouvrir = (e: Event) => { e.stopPropagation(); if (document.activeElement !== zone) zone.focus(); };
  zone.addEventListener("pointerdown", ouvrir);
  zone.addEventListener("touchstart", ouvrir, { passive: true });
  zone.addEventListener("click", ouvrir);
  zone.focus();
}
