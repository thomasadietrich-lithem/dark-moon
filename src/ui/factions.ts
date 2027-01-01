/**
 * Widget vertical à droite (v0.0.10) : l'influence des trois factions, en jauges verticales. Une faction qui dépasse
 * 100 % fait perdre la partie (directeur). v0.0.11 : titre « Influence », sans cadre ni pourcentage, panneau « ! » blanc
 * à 60 %, rouge à 85 %, avec un pointillé à chaque seuil. v0.0.14 : paliers 50 / 70 / 90 (Chaos) comme la Peur, panneau
 * blanc, orange puis rouge, et la colonne s'anime selon le palier.
 */
import { enregistrerPanneau, ouvrirSeul } from "./panneaux";
import { SEUILS, PALIERS_INFLUENCE, palier } from "../data/seuils";
import { tr } from "../i18n/i18n";
import type { Faction } from "../core/jeu";

export const EMBLEME: Record<Faction, string> = {
  aristocrates: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><rect x="5" y="19" width="14" height="2" rx="1"/></svg>`,
  miliciens: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/><path d="M12 7v10M8.5 11h7"/></svg>`,
  clerge: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a1.4 1.4 0 0 1 1.4 1.4V5a6 6 0 0 1 4.6 5.8V15l2 3H4l2-3v-4.2A6 6 0 0 1 10.6 5v-.6A1.4 1.4 0 0 1 12 3z"/><circle cx="12" cy="20.3" r="1.7"/></svg>`,
};
function alerte(c: string): string {
  return `<svg viewBox="0 0 24 24"><path d="M12 2.5L22.5 21h-21z" fill="${c}"/><path d="M12 9v6" stroke="#14101e" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="18" r="1.3" fill="#14101e"/></svg>`;
}

const NOM: Record<Faction, string> = { aristocrates: "Aristocrates", miliciens: "Miliciens", clerge: "Clergé" };
export const COUL: Record<Faction, string> = { aristocrates: "#d9b45a", miliciens: "#9fb4c8", clerge: "#c9a0d8" };

/** État d'une faction selon son palier (0 : sous 50, puis 50, 70 et 90). */
const ETAT = ["Calme", "Réclame des faveurs", "Menace de se soulever", "Chaos"];
const COUL_ETAT = ["#a6dc82", "#ffd678", "#ff9a5a", "#ff6a4e"];
/** Descriptions courtes (Thomas, 2026-12-17 : « moins verbeuses »). */
const SOURCES: Record<Faction, string> = {
  aristocrates: "Terminer un bâtiment",
  miliciens: "Revendiquer, lever une escouade",
  clerge: "Faire une offrande",
};

export class WidgetFactions {
  private root = document.createElement("div");
  private barres = new Map<Faction, { fill: HTMLDivElement; al: HTMLDivElement; col: HTMLDivElement }>();
  private last = "";

  constructor() {
    enregistrerPanneau("influence", () => this.grand.classList.remove("on"));
    const css = document.createElement("style");
    css.textContent = `
      .fac.audessus{z-index:26;pointer-events:none}
      .fac{position:fixed;z-index:9;display:flex;flex-direction:column;align-items:center;gap:6px;box-sizing:border-box;padding:4px 0;font-family:Georgia,serif;color:#f2ecdc;text-shadow:0 1px 3px rgba(0,0,0,.9)}
      .fac h4{margin:0;font-size:12px;font-weight:normal;letter-spacing:.08em;text-transform:uppercase;opacity:.9}
      .fac .cols{display:flex;gap:10px;flex:1;justify-content:center}
      /* l'alerte se pose sur le haut de la jauge : même écart sous « Influence » que sous « Royaume » (Thomas, 2026-12-17 20 h 06) */
      .fac .al{position:absolute;top:3px;left:50%;transform:translateX(-50%);z-index:2;height:16px;display:flex;align-items:center;justify-content:center}
      .fac .al svg{width:16px;height:16px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.8))}
      .fac .col{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px}
      .fac .bar{position:relative;width:14px;flex:1;border-radius:6px;background:rgba(14,12,24,.55);overflow:hidden;border:1px solid rgba(242,236,220,.3);box-shadow:0 1px 4px rgba(0,0,0,.6)}
      .fac .bar div{position:absolute;left:0;right:0;bottom:0;border-radius:6px;transition:height .4s}
      .fac .bar i{position:absolute;left:0;right:0;border-top:1px dashed rgba(255,255,255,.75)}
      .fac .bar i.r{border-top-color:rgba(255,90,70,.9)}
      .fac .col.p2 .bar{animation:fP 2.4s ease-in-out infinite}
      .fac .col.p3 .bar{animation:fC 1s ease-in-out infinite}
      .fac .col.p3 .al svg{animation:fA .5s ease-in-out infinite alternate}
      .fac .col{transition:opacity .6s}
      .fac .col.gele{filter:grayscale(1) brightness(.85)}
      .fac .col.gele .bar,.fac .col.gele .bar div,.fac .col.gele .al svg{animation:none!important}
      .fac .col.monte{opacity:1!important}
      .fac .col.monte .bar{animation:fMonte .6s ease-in-out 4}
      .fac .col.monte .bar div{animation:fMonteL .6s ease-in-out 4}
      @keyframes fMonte{50%{box-shadow:0 0 14px rgba(255,50,40,.95);border-color:rgba(255,80,60,1)}}
      @keyframes fMonteL{50%{filter:brightness(1.3) saturate(.4) sepia(1) hue-rotate(-50deg) saturate(5)}}
      @keyframes fP{50%{box-shadow:0 0 10px rgba(240,140,60,.75);border-color:rgba(240,150,80,.8)}}
      @keyframes fC{50%{box-shadow:0 0 14px rgba(255,50,40,.95);border-color:rgba(255,80,60,1)}}
      @keyframes fA{to{transform:scale(1.25)}}
      .fac .em svg{width:20px;height:20px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.8))}
      .fac.tel{padding:0;gap:0}
      .fac.tel h4{display:none}
      .fac.tel .cols{gap:var(--eg)}
      .fac.tel .col{width:var(--bw);gap:4px}
      .fac.tel .bar{width:var(--bw);border-radius:3px}
      .fac.tel .bar div{border-radius:2px}
      .fac.tel .al{top:1px}
      .fac.tel .al svg{width:12px;height:12px}
      .fac.tel .em svg{width:13px;height:13px}`;
    document.head.appendChild(css);
    this.root.className = "fac";
    const titre = document.createElement("h4");
    titre.textContent = tr("Influence");
    const cols = document.createElement("div");
    cols.className = "cols";
    this.root.append(titre, cols);
    for (const f of ["aristocrates", "miliciens", "clerge"] as Faction[]) {
      const col = document.createElement("div");
      col.className = "col";
      col.title = tr(NOM[f]);
      const al = document.createElement("div");
      al.className = "al";
      const bar = document.createElement("div");
      bar.className = "bar";
      const fill = document.createElement("div");
      bar.appendChild(fill);
      for (const v of SEUILS) {
        const t = document.createElement("i");
        t.style.top = `${100 - v}%`;
        if (v >= 90) t.className = "r";
        bar.appendChild(t);
      }
      const em = document.createElement("span");
      em.className = "em";
      em.innerHTML = EMBLEME[f];
      em.style.color = COUL[f];
      col.append(al, bar, em);
      cols.appendChild(col);
      this.barres.set(f, { fill, al, col });
    }
    document.body.appendChild(this.root);
    // un toucher ouvre l'influence en grand, avec ce qui la fait monter (Thomas, 2026-12-16)
    this.root.style.cursor = "pointer";
    this.root.onclick = () => this.ouvrir();
    this.grand.className = "facg";
    this.grand.onclick = (e) => {
      if (e.target === this.grand) this.grand.classList.remove("on");
    };
    document.body.appendChild(this.grand);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.grand.classList.remove("on");
    });
    const c2 = document.createElement("style");
    c2.textContent = `
      .facg{position:fixed;inset:0;z-index:18;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.55);font-family:Georgia,serif;color:#f2ecdc}
      .facg.on{display:flex}
      .facg .box{position:relative;box-sizing:border-box;width:min(680px,94vw);height:min(400px,calc(100vh - 16px));background:rgba(8,11,26,.95);border:1px solid rgba(255,214,120,.45);border-radius:10px;padding:10px 16px 12px;display:flex;flex-direction:column;gap:10px;animation:objb .3s cubic-bezier(.2,.9,.3,1.15)}
      .facg h3{margin:0;font-weight:normal;font-size:19px;line-height:36px}
      .facg button.x{position:absolute;right:8px;top:6px;width:44px;height:44px;border-radius:22px;border:1px solid rgba(255,214,120,.45);background:rgba(14,12,24,.74);color:inherit;font:16px Georgia,serif;cursor:pointer}
      .facg .cl{flex:1;min-height:0;display:flex;gap:10px}
      .facg .f{flex:1;min-width:0;display:flex;flex-direction:column;gap:10px;box-sizing:border-box;padding:10px 12px;border-radius:10px;background:rgba(242,236,220,.04);border:1px solid rgba(242,236,220,.16)}
      .facg .f .t{display:flex;align-items:center;gap:8px;font-size:17px}
      .facg .f .t svg{display:block;width:26px;height:26px}
      .facg .f .co{flex:1;min-height:0;display:flex;gap:14px}
      .facg .f .jg{position:relative;flex:none;width:24px;border-radius:5px;background:rgba(0,0,0,.45);border:1px solid rgba(242,236,220,.2);overflow:hidden}
      .facg .f .jg div{position:absolute;left:0;right:0;bottom:0}
      .facg .f .jg i{position:absolute;left:0;right:0;height:1px;background:#fff}
      .facg .f .jg i.r{height:2px;background:#ff6a4e}
      .facg .f .tx{flex:1;min-width:0;overflow:hidden;font-size:14px;line-height:1.3}
      .facg .f .v{font-size:30px;line-height:32px}
      .facg .f small{display:block;font-size:12px;opacity:.65;margin-top:10px}
      .facg .regle{display:flex;flex-wrap:wrap;gap:4px 18px;justify-content:center;font-size:13px}`;
    document.head.appendChild(c2);
  }

  private grand = document.createElement("div");
  private valeurs: Record<Faction, number> = { aristocrates: 0, miliciens: 0, clerge: 0 };

  /** Lien vers le cran d'impôts de la partie. */
  impots?: { cran: () => number; changer: (n: number) => void; or: (n: number) => number };

  /** D466, E (Thomas, 2027-01-01) : trois colonnes, l'état de chaque faction et quoi faire ; tout tient, même au téléphone. */
  private ouvrir(): void {
    const box = document.createElement("div");
    box.className = "box";
    const h = document.createElement("h3");
    h.textContent = tr("Influence des factions");
    const x = document.createElement("button");
    x.className = "x";
    x.textContent = "✕";
    x.title = tr("Fermer");
    x.onclick = () => this.grand.classList.remove("on");
    const cl = document.createElement("div");
    cl.className = "cl";
    for (const f of ["aristocrates", "miliciens", "clerge"] as Faction[]) {
      const v = Math.round(this.valeurs[f]), pa = palier(v), coul = COUL_ETAT[pa];
      const d = document.createElement("div");
      d.className = "f";
      if (pa >= 2) d.style.borderColor = coul;
      const traits = SEUILS.map((s) => `<i class="${s >= 90 ? "r" : ""}" style="bottom:${s}%"></i>`).join("");
      const calmer = pa >= 2 ? `<small>${tr("Pour la calmer")}</small>${tr("Favoriser les deux autres")}` : "";
      d.innerHTML = `<div class="t"><span style="color:${COUL[f]}">${EMBLEME[f]}</span>${tr(NOM[f])}</div>
        <div class="co"><div class="jg"><div style="height:${Math.min(100, v)}%;background:${COUL[f]}"></div>${traits}</div>
        <div class="tx"><div class="v">${v}</div><div style="color:${coul}">${tr(ETAT[pa])}</div><small>${tr("Ce qui la fait monter")}</small>${tr(SOURCES[f])}${calmer}</div></div>`;
      cl.appendChild(d);
    }
    // onglet Impôts retiré du panneau (Thomas, 2026-12-17 18 h 41) : le cran reste celui du départ
    const r = document.createElement("div");
    r.className = "regle";
    r.innerHTML = ([[50, "faveurs", 1], [70, "soulèvement", 2], [90, "Chaos", 3], [100, "partie perdue", 3]] as [number, string, number][])
      .map(([n, t, c]) => `<span><b style="color:${COUL_ETAT[c]}">${n}</b> ${tr(t)}</span>`).join("");
    box.append(h, x, cl, r);
    this.grand.replaceChildren(box);
    ouvrirSeul("influence");
    this.grand.classList.add("on");
  }

  /**
   * Interface téléphone (Thomas, 2026-12-17) : trois jauges fines qui tiennent exactement dans la largeur du bouton
   * de l'arbre, juste dessous, collées au bord droit.
   */
  placeTel(droite: number, top: number, largeur: number, hauteur: number): void {
    const bw = Math.max(5, Math.round(largeur * 0.2));
    const s = this.root.style;
    this.root.classList.add("tel");
    s.setProperty("--bw", `${bw}px`);
    s.setProperty("--eg", `${Math.floor((largeur - 3 * bw) / 2)}px`);
    s.left = `${droite - largeur}px`;
    s.top = `${top}px`;
    s.width = `${largeur}px`;
    s.height = `${Math.max(60, Math.round(hauteur))}px`;
  }

  place(right: number, top: number, fs: number, bas = Infinity): void {
    this.root.classList.remove("tel");
    const s = this.root.style;
    s.left = `${right - Math.round(100 * fs)}px`;
    s.top = `${top}px`;
    s.width = `${Math.round(100 * fs)}px`;
    // C369 (Thomas, 2026-12-20 15 h 34) : les jauges s'arrêtent au-dessus des ressources, sans les chevaucher
    s.height = `${Math.max(80, Math.round(Math.min(290 * fs, bas - top)))}px`;
  }

  private precedent: Partial<Record<Faction, number>> = {};
  private minuteurs: Partial<Record<Faction, number>> = {};
  /** C150 (Thomas, 2026-12-18) : influence pas encore en jeu = jauges grises, immobiles, sans alerte */
  gele = false;
  maj(inf: Record<Faction, number>): void {
    this.valeurs = { ...inf };
    const k = JSON.stringify(inf) + (this.gele ? "g" : "");
    if (k === this.last) return;
    this.last = k;
    for (const [f, b] of this.barres) {
      const v = Math.round(inf[f]);
      b.fill.style.height = `${Math.min(100, v)}%`;
      const pa = palier(v);
      b.fill.style.background = COUL[f]; // la jauge garde la couleur de sa faction (Thomas, 2026-12-16)
      // sous 40 % toute la jauge est presque transparente (tube, liquide et emblème), puis elle s'affirme jusqu'à 60 %
      // (Thomas, 2026-12-17 : « toute la jauge transparente, pas uniquement le liquide »)
      b.fill.style.opacity = "1";
      b.col.style.opacity = `${v < 40 ? 0.3 : 0.3 + 0.7 * Math.min(1, (v - 40) / 20)}`;
      // l'influence qui monte est une mauvaise nouvelle : la jauge clignote en rouge un moment, comme la Peur
      // (Thomas, 2026-12-17 20 h 18)
      b.col.classList.toggle("gele", this.gele);
      const avant = this.precedent[f];
      if (!this.gele && avant !== undefined && inf[f] - avant >= 0.5) {
        b.col.classList.remove("monte");
        void b.col.offsetWidth;
        b.col.classList.add("monte");
        clearTimeout(this.minuteurs[f]);
        this.minuteurs[f] = window.setTimeout(() => b.col.classList.remove("monte"), 2400);
      }
      this.precedent[f] = inf[f];
      // panneau « ! » : blanc à 50 %, orange à 70 %, rouge à 90 % (Thomas, 2026-12-16)
      b.al.innerHTML = pa && !this.gele ? alerte(["#f6f0e2", "#f0a050", "#ff5a46"][pa - 1]) : "";
      for (let i = 1; i <= 3; i++) b.col.classList.toggle(`p${i}`, pa === i);
      b.col.title = pa ? `${tr(NOM[f])} · ${tr(PALIERS_INFLUENCE[pa - 1].nom)} : ${tr(PALIERS_INFLUENCE[pa - 1].texte)}` : tr(NOM[f]);
    }
  }
}

/**
 * Schéma des fenêtres d'explication (C191, Thomas, 2026-12-18 23 h 45) : le mot « Influence » au-dessus de trois fioles,
 * chacune à la couleur de sa faction et à son niveau actuel, paliers 50 / 70 / 90 en pointillés, emblème au fond du liquide.
 */
export function fiolesInfluence(niveaux: Record<Faction, number>, nommes = false): string {
  const fiole = (f: Faction) => {
    const h = Math.max(0, Math.min(100, niveaux[f] ?? 0));
    const paliers = [50, 70, 90].map((v) => `<span class="pal${nommes && v === 90 ? " chaos" : ""}" style="bottom:${v}%"></span>`).join("");
    return `<div class="fio"><div class="tube"><i style="height:${h}%;background:${COUL[f]}"></i>${paliers}<span class="emb">${EMBLEME[f]}</span></div><span class="nom">${tr(NOM[f])}</span></div>`;
  };
  // s04 rév. 1 (schéma influence_paliers) : les mêmes fioles, avec les paliers 50, 70 et 90 % écrits à gauche, 90 en rouge
  const ech = nommes ? `<div class="ech">${[50, 70, 90].map((v) => `<span class="${v === 90 ? "chaos" : ""}" style="bottom:${v}%">${v === 90 ? `${tr("Chaos")} ` : ""}${v} %</span>`).join("")}</div>` : "";
  return `<div class="schema"><div class="tit">${tr("Influence")}</div><div class="fios">${ech}${(["aristocrates", "miliciens", "clerge"] as Faction[]).map(fiole).join("")}</div></div>`;
}
