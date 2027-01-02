/**
 * D460 F (Thomas, 2027-01-02 : « Oui, ces trois-là ») : dans l'arbre, les recherches qu'on peut lancer tout de suite, et ce
 * que toute une ligne y gagne (D461 : une recherche améliore tous les bâtiments du type).
 */
import { tr } from "../i18n/i18n";
import type { GainLigne } from "../core/apercu";
import { PICTO_STOCK } from "../data/batiments";
import type { Techno } from "../data/technologies";

/** Comment on nomme les bâtiments d'une ligne : un seul, ou plusieurs. */
const LIGNE: Record<string, [string, string]> = {
  champs: ["votre champ", "vos {n} champs"],
  elevage: ["votre élevage", "vos {n} élevages"],
  pecheurs: ["vos pêcheurs", "vos {n} pêcheries"],
  scierie: ["votre scierie", "vos {n} scieries"],
  briqueterie: ["votre briqueterie", "vos {n} briqueteries"],
};
type Icone = (p: string, d: number, style?: string) => HTMLCanvasElement;
export interface Portee { t: Techno; gain: GainLigne | null }

/** Les `n` recherches à montrer : d'abord celles qui rapportent le plus, puis les autres dans l'ordre de l'arbre ; une ligne sans bâtiment ne sert à rien. */
export function lotPortee(l: Techno[], gain: (t: Techno) => GainLigne | null, n: number): Portee[] {
  return l.map((t) => ({ t, gain: gain(t) })).filter((x) => !x.gain || x.gain.nb > 0)
    .sort((a, b) => (b.gain?.gain ?? 0) - (a.gain?.gain ?? 0)).slice(0, Math.max(0, n));
}

export const CSS_PORTEE = `
.arb .nd.por:not(.sel) .rd{border-color:#7ab4ff;box-shadow:0 0 0 1px #7ab4ff,0 0 10px rgba(122,180,255,.55)}
.arb .fi .pt{width:100%;display:flex;flex-direction:column;gap:6px}
.arb .fi .pt .ti{font-size:13px;color:#cfe0ff;text-align:left;line-height:1.1}
.arb .fi .pt .ca{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:0 7px;align-items:center;width:100%;box-sizing:border-box;min-height:52px;padding:4px 7px;text-align:left;border:1px solid #7ab4ff;background:rgba(60,96,170,.28);border-radius:8px}
.arb .fi .pt .ca:hover{background:rgba(60,96,170,.42)}
.arb .fi .pt .ca>canvas{grid-row:1/3}
.arb .fi .pt .no{font-size:14px;line-height:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.arb .fi .pt .so{font-size:12px;line-height:15px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.arb .fi .pt .ga,.arb .fi .lg b{color:#a6dc82;font-weight:normal;display:flex;align-items:center;justify-content:flex-end;gap:2px;font-size:15px;line-height:17px;white-space:nowrap}
.arb .fi .pt .pz{font-size:13px;gap:1px 4px;justify-content:flex-end;font-weight:normal;flex-wrap:nowrap}
.arb .fi .pt .ca.sg .no,.arb .fi .pt .ca.sg .so{grid-column:2/4}
.arb .fi .pt .ca.sg .so{grid-column:2/3}
.arb .fi .lg{display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px}
@media (max-height:380px){.arb .fi .pt{gap:4px}.arb .fi .pt .ca{min-height:42px;padding:2px 7px}.arb .fi .pt .ti{font-size:12px;line-height:1}.arb .fi .pt+.fl .it.vide{min-height:0;height:34px}}`;

function ecrireGain(g: GainLigne, icone: Icone, classe: string, balise: "span" | "b"): HTMLElement {
  const s = document.createElement(balise);
  s.className = classe;
  s.append(`+${g.gain}`, icone(PICTO_STOCK[g.stock], 18, "couleur"));
  s.title = tr("par mois");
  return s;
}
const nomLigne = (g: GainLigne): string => tr(LIGNE[g.bat]?.[g.nb > 1 ? 1 : 0] ?? "").replace("{n}", String(g.nb));

/** Dans la fiche d'une recherche : « vos 3 scieries  +12 bois ». */
export function phraseLigne(g: GainLigne, icone: Icone): HTMLElement {
  const d = document.createElement("div");
  d.className = "lg";
  d.append(nomLigne(g), ecrireGain(g, icone, "", "b"));
  return d;
}

export function cartesPortee(l: Portee[], o: { icone: Icone; nom(t: Techno): string; prix(t: Techno): HTMLElement; choisir(t: Techno): void }): HTMLElement {
  const d = document.createElement("div");
  d.className = "pt";
  const ti = document.createElement("div");
  ti.className = "ti";
  ti.textContent = tr("À votre portée");
  d.appendChild(ti);
  for (const { t, gain } of l) {
    const c = document.createElement("button");
    c.className = gain ? "ca" : "ca sg";
    c.dataset.portee = t.id;
    const no = document.createElement("span"), so = document.createElement("span");
    no.className = "no";
    no.textContent = o.nom(t);
    so.className = "so";
    so.textContent = gain ? nomLigne(gain) : tr(t.desc);
    c.append(o.icone(t.picto, 34, "couleur"), no);
    if (gain) c.append(ecrireGain(gain, o.icone, "ga", "span"));
    c.append(so, o.prix(t));
    c.onclick = () => o.choisir(t);
    d.appendChild(c);
  }
  return d;
}
