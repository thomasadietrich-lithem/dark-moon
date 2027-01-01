/**
 * D466, écran C : une ressource en une seule image, sans défiler. À gauche ce qui produit, au centre la réserve, à droite
 * ce qui consomme ; l'épaisseur de chaque ruban suit la quantité du mois.
 */
import { signe } from "../core/apercu";
import { tr } from "../i18n/i18n";

export interface Maillon { picto: HTMLElement; nom: string; /** Petite ligne sous le nom. */ note?: string; /** Quantité du mois, toujours positive. */ v: number }
export interface Chaine {
  entrees: Maillon[];
  sorties: Maillon[];
  /** Phrase courte quand un côté est vide. */
  videEntrees: string;
  videSorties: string;
  centre: { picto: HTMLElement; valeur: string; place?: string; solde: number | null; /** Remplissage, 0 à 1. */ taux?: number; note?: string };
  /** Production perdue ce mois-ci, cause par cause. */
  pertes?: { nom: string; v: number }[];
}

/** Épaisseur des rubans : la plus grosse somme des deux côtés occupe `max` pixels, et un ruban reste toujours visible. */
export function epaisseurs(entrees: number[], sorties: number[], max: number): { e: number[]; s: number[] } {
  const som = (l: number[]) => l.reduce((a, b) => a + b, 0);
  const k = max / Math.max(1, som(entrees), som(sorties));
  const ep = (v: number) => (v > 0 ? Math.max(2, v * k) : 0);
  return { e: entrees.map(ep), s: sorties.map(ep) };
}

export const CSS_CHAINE = `
  .chn{position:relative;flex:none}
  .chn svg.fx{position:absolute;inset:0;pointer-events:none}
  .chn .ml{position:absolute;box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:8px;overflow:hidden}
  .chn .ml.e{background:rgba(127,174,92,.13);border:1px solid rgba(127,174,92,.5)}
  .chn .ml.s{background:rgba(200,121,79,.13);border:1px solid rgba(200,121,79,.55)}
  .chn .ml.vide{background:none;border:1px dashed rgba(242,236,220,.28);font-size:13px;color:rgba(242,236,220,.7);justify-content:center;text-align:center}
  .chn .ml div{flex:1;min-width:0;font-size:14px;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .chn .ml.sr{gap:6px;padding:0 8px}
  .chn .ml.sr div{font-size:12px;-webkit-line-clamp:1}
  .chn .ml.sr canvas{width:22px!important;height:22px!important}
  .chn .ml.sr b{font-size:15px}
  .chn .ml small{font-size:12px;opacity:.7}
  .chn .ml canvas,.chn .ml svg{flex:none}
  .chn .ml b{flex:none;font-weight:600;font-size:17px;overflow:visible}
  .chn .e b{color:#a6dc82}.chn .s b{color:#ff9a7c}.chn .ml b.nul{color:#bdb6a8}
  .chn .ct{position:absolute;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,214,120,.7);background:#14121f;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center}
  .chn .ct .nv{position:absolute;left:0;right:0;bottom:0;background:rgba(201,178,122,.3)}
  .chn .ct .nv.bas{background:rgba(226,72,58,.55)}
  .chn .ct .nv.haut{background:rgba(127,174,92,.38)}
  .chn .ct canvas,.chn .ct span{position:relative}
  .chn .ct .qt{font-size:24px;line-height:1.1;white-space:nowrap}
  .chn .ct .qt small{display:inline;font-size:14px;opacity:.7}
  .chn .ct .sd{font-size:13px;color:#e8dcc0;white-space:nowrap}
  .chn .ct .sd.p{color:#a6dc82}.chn .ct .sd.m{color:#ff9a7c}
  .eco .pte{flex:none;font-size:12px;color:#f3a84a;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;

/** Dessine la chaîne dans une boîte de W sur H pixels. */
export function dessinerChaine(c: Chaine, W: number, H: number): HTMLElement {
  const el = document.createElement("div");
  el.className = "chn";
  el.style.height = `${H}px`;
  // beaucoup de lignes sur un petit écran (l'or a cinq sources) : boîtes basses et plus larges, le nom sur une seule ligne
  const serre = H / Math.max(1, c.entrees.length, c.sorties.length) - 5 < 38;
  const lc = 112, lm = Math.min(serre ? 226 : 200, Math.floor((W - lc) * (serre ? 0.41 : 0.33))), xc = Math.round((W - lc) / 2), xd = W - lm;
  const ep = epaisseurs(c.entrees.map((x) => x.v), c.sorties.map((x) => x.v), Math.min(56, H * 0.36));
  let traits = "";
  const cote = (l: Maillon[], e: number[], sens: "e" | "s", vide: string): void => {
    const pas = H / Math.max(1, l.length), h = Math.min(48, pas - 5), x0 = sens === "e" ? 0 : xd;
    if (!l.length) {
      const v = document.createElement("div");
      v.className = "ml vide";
      v.textContent = vide;
      v.style.cssText = `left:${x0}px;top:${H / 2 - 23}px;width:${lm}px;height:46px`;
      el.appendChild(v);
      return;
    }
    let y = H / 2 - e.reduce((a, b) => a + b, 0) / 2;
    l.forEach((m, i) => {
      const ym = pas * (i + 0.5), yc = y + e[i] / 2;
      y += e[i];
      if (e[i]) {
        const [xa, ya, xb, yb] = sens === "e" ? [lm, ym, xc, yc] : [xc + lc, yc, xd, ym];
        const q = (xb - xa) / 2;
        traits += `<path d="M${xa} ${ya} C${xa + q} ${ya} ${xb - q} ${yb} ${xb} ${yb}" stroke="${sens === "e" ? "#7fae5c" : "#c8794f"}" stroke-opacity=".75" stroke-width="${e[i].toFixed(1)}" fill="none"/>`;
      }
      const d = document.createElement("div");
      d.className = `ml ${sens}${serre ? " sr" : ""}`;
      d.style.cssText = `left:${x0}px;top:${ym - h / 2}px;width:${lm}px;height:${h}px`;
      const t = document.createElement("div");
      t.append(m.nom);
      if (m.note && h >= 38) {
        const n = document.createElement("small");
        n.textContent = m.note;
        t.append(n);
      }
      const b = document.createElement("b");
      b.textContent = m.v ? signe(sens === "e" ? m.v : -m.v) : "0";
      if (!m.v) b.className = "nul";
      d.append(m.picto, t, b);
      el.appendChild(d);
    });
  };
  cote(c.entrees, ep.e, "e", c.videEntrees);
  cote(c.sorties, ep.s, "s", c.videSorties);
  el.insertAdjacentHTML("afterbegin", `<svg class="fx" width="${W}" height="${H}">${traits}</svg>`);
  const ct = document.createElement("div");
  ct.className = "ct";
  const hc = Math.min(H, 150);
  ct.style.cssText = `left:${xc}px;top:${(H - hc) / 2}px;width:${lc}px;height:${hc}px`;
  const { centre } = c;
  if (centre.taux !== undefined) {
    const n = document.createElement("i");
    n.className = `nv${centre.solde !== null && centre.solde < 0 ? " bas" : centre.solde ? " haut" : ""}`;
    n.style.height = `${Math.round(100 * Math.max(0, Math.min(1, centre.taux)))}%`;
    ct.appendChild(n);
  }
  const q = document.createElement("span");
  q.className = "qt";
  q.append(centre.valeur);
  if (centre.place) q.insertAdjacentHTML("beforeend", `<small> / ${centre.place}</small>`);
  const s = document.createElement("span");
  s.className = `sd${centre.solde ? (centre.solde > 0 ? " p" : " m") : ""}`;
  s.textContent = centre.note ?? `${signe(centre.solde ?? 0)} / ${tr("mois")}`;
  ct.append(centre.picto, q, s);
  el.appendChild(ct);
  return el;
}

/** La ligne des pertes, sous la chaîne (D275). */
export function lignePertes(pertes: { nom: string; v: number }[]): HTMLElement {
  const p = document.createElement("div");
  p.className = "pte";
  p.textContent = `${tr("Production perdue")} : ${pertes.map((x) => `${x.nom} ${signe(-x.v)}`).join(" · ")}`;
  return p;
}
