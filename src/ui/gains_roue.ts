/** D466, écran B : « fer 0 puis +1 / mois » dans le ruban de la roue, avec les chiffres que le jeu va vraiment appliquer. */
import { signe, type Gain } from "../core/apercu";
import { NOM_STOCK, PICTO_STOCK } from "../data/batiments";
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";

function icone(nom: string, d: number): HTMLCanvasElement {
  const c = document.createElement("canvas"), dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(d * dpr);
  c.style.width = c.style.height = `${d}px`;
  const g = c.getContext("2d")!;
  const trace = (): void => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, d, d);
    picto(g, nom, d / 2, d / 2, d * 0.4, 1, "couleur");
  };
  trace();
  quandPicto(nom, "couleur", trace);
  return c;
}

export function ecrireGains(gains: Gain[]): HTMLElement {
  const el = document.createElement("span");
  el.className = "gns";
  gains.forEach((g) => {
    const s = document.createElement("span"), a = document.createElement("i"), b = document.createElement("b");
    const mois = g.genre === "mois", txt = (v: number) => (mois ? signe(v) : String(v));
    a.textContent = txt(g.avant);
    b.textContent = txt(g.apres);
    const u = document.createElement("span");
    u.className = "u";
    // le signe dit déjà « par mois » quand plusieurs chiffres se suivent : le ruban reste court
    u.textContent = mois ? (gains.length > 1 ? "" : ` / ${tr("mois")}`) : tr("places");
    b.style.color = g.apres > g.avant ? "#a6dc82" : g.apres < g.avant ? "#ff9a7c" : "#bdb6a8";
    s.title = tr(NOM_STOCK[g.stock]);
    s.append(icone(PICTO_STOCK[g.stock], 20), a);
    s.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 12 10"><path d="M1 5h8M6 1.5L10 5 6 8.5" stroke="#d8cfbd" stroke-width="1.6" fill="none"/></svg>');
    s.append(b);
    if (u.textContent) s.append(u);
    if (g.horsHiver) s.append(tr("hors hiver"));
    el.append(s);
  });
  return el;
}
