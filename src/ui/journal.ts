/**
 * Fil d'actualité (Thomas, 2026-12-18) : un bouton en bas à gauche ouvre la liste des notifications de la partie,
 * pour en reprendre connaissance : alertes, nouveaux objectifs, astuces et messages. La plus récente en haut.
 * D460, n° 5 (Thomas, 2027-01-02) : la pastille rouge ne compte que les dangers du moment (src/core/dangers.ts), en tête de
 * leur colonne avec un bouton « Voir » ; les alertes passées tiennent en une ligne dessous.
 * Lot 2 de l'audit joueur (Thomas, 2026-12-25) : le danger dans sa colonne, le reste regroupé par mois ; la pastille
 * rouge ne compte que les dangers, un point doré signale les autres nouvelles.
 */
import type { Faction } from "../core/jeu";
import { COUL, EMBLEME } from "./factions";
import { tr } from "../i18n/i18n";
import { htmlPictos, hydrater, imagePicto } from "./pictostexte";
import { enregistrerPanneau, ouvrirSeul } from "./panneaux";

export type Genre = "alerte" | "objectif" | "astuce" | "info" | "hiver" | "evenement";

interface Entree { genre: Genre; titre: string; texte: string; jour: number; /** Combien de fois. */ fois: number; /** Image à la place du signe du genre (D373). */ picto?: string }
export const estDanger = (g: Genre): boolean => g === "alerte" || g === "hiver";

/** Un danger du moment, prêt à lire ; `voir` y mène. */
export interface DangerVu { cle: string; titre: string; texte: string; picto: string; voir?: () => void }

const MAX = 60;
const PICTO: Record<Genre, string> = { alerte: "!", objectif: "⚑", astuce: "?", info: "•", hiver: "❄", evenement: "◆" };
/** Croix dessinée (centrée au pixel, contrairement au caractère ×). */
const CROIX = `<svg viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 2l8 8M10 2l-8 8"/></svg>`;
const COULEUR: Record<Genre, string> = { alerte: "#e07a6e", objectif: "#ffd678", astuce: "#9fc4e0", info: "#d8cfbd", hiver: "#9fd4ff", evenement: "#e0483a" };

export class Journal {
  private bouton = document.createElement("button");
  private panneau = document.createElement("div");
  private liste: Entree[] = [];
  private presents: DangerVu[] = [];
  private sigPresents = "";
  private autres = 0;
  ouvert = false;
  /** Le joueur a déjà ouvert le fil (l'astuce de la cloche ne revient plus). */
  /** Déjà ouvert une fois, toutes parties confondues : l'astuce de la cloche ne revient pas (C186). */
  dejaOuvert = (() => { try { return localStorage.getItem("dm_journal_vu") === "1"; } catch { return false; } })();

  constructor(private jour: () => number, private date: (j: number) => string, private mois: (j: number) => string) {
    const st = document.createElement("style");
    st.textContent = `
.jnb{position:fixed;z-index:12;left:10px;bottom:30px;width:56px;height:68px;border-radius:8px;border:1px solid rgba(255,214,120,.35);background:rgba(14,12,24,.74);color:#f2ecdc;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.jnb svg{width:26px;height:26px}
.jnb b{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#b3372b;color:#fff;font:bold 11px/18px system-ui,sans-serif;text-align:center;padding:0 4px;box-sizing:border-box;display:none}
.jnb.neuf b{display:block}
.jnb.neuf{border-color:rgba(224,90,70,.9);color:#ffd9d0}
.jnb.neuf svg{animation:jnbson 1s ease-in-out 2}
@keyframes jnbson{0%,100%{transform:none}20%,60%{transform:rotate(11deg)}40%,80%{transform:rotate(-11deg)}}
.jnb.nouv::after{content:"";position:absolute;top:5px;right:5px;width:8px;height:8px;border-radius:50%;background:#ffd678;box-shadow:0 0 6px rgba(255,214,120,.8)}
.jnb.neuf::after{display:none}
.jnp{position:fixed;z-index:31;left:10px;bottom:82px;width:min(620px,calc(100vw - 150px));max-height:min(420px,calc(100vh - 110px));display:none;flex-direction:column;border-radius:12px;border:1px solid rgba(225,210,175,.35);background:linear-gradient(180deg,#54515e,#3e3b48);color:#f2ecdc;font-family:Georgia,serif;box-shadow:0 8px 24px rgba(0,0,0,.5)}
.jnp.on{display:flex}
.jnp h3{margin:0;padding:0 44px 0 16px;height:38px;line-height:38px;font-weight:normal;font-size:12px;letter-spacing:.16em;text-transform:uppercase;opacity:.8;border-bottom:1px solid rgba(225,210,175,.18)}
.jnp .x{position:absolute;top:5px;right:8px;width:28px;height:28px;border-radius:50%;border:1px solid rgba(225,210,175,.4);background:transparent;color:#f2ecdc;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}
.jnp .x svg,.jnp li .ef svg{width:12px;height:12px;display:block}
.jnp .cols{display:grid;grid-template-columns:5fr 6fr;min-height:0;flex:1}
.jnp .cols>section{min-height:0;display:flex;flex-direction:column}
.jnp .dg{background:linear-gradient(180deg,rgba(120,32,24,.42),rgba(80,22,20,.24));border-right:1px solid rgba(224,100,80,.35);border-radius:0 0 0 12px}
.jnp h4{margin:0;padding:7px 14px 3px;font-weight:normal;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#ffb3a3}
.jnp .rs h4{color:#ffd678}
.jnp li.ms{padding:6px 6px 0;font-size:11px;letter-spacing:.06em;color:#ffd678;opacity:.85;border:0}
.jnp li.vif{background:rgba(224,90,70,.24);border:1px solid rgba(255,140,115,.65);margin:0 0 6px;align-items:center}
.jnp li.vif .vo{flex:none;font:14px Georgia,serif;color:#ffe9aa;background:rgba(20,14,26,.75);border:1px solid rgba(255,214,120,.6);border-radius:8px;min-height:40px;padding:0 12px;cursor:pointer}
.jnp li.vif i.dfac{border:0;width:24px;height:24px}.jnp li.vif i.dfac svg{width:24px;height:24px}
.jnp li.tp{border:0;padding:5px 6px 1px;color:#e8c9bd;font-size:12px;letter-spacing:.08em;text-transform:uppercase}
.jnp li.pa{border:0;padding:4px 8px;flex-wrap:wrap;gap:0 8px;justify-content:space-between;font-size:13px;line-height:19px;color:#e8d8cc;opacity:.85;cursor:pointer}
.jnp li.pa span:last-of-type{opacity:.8}
.jnp li.pa p{display:none;flex:1 0 100%;margin:0 0 3px;font-size:12.5px;line-height:1.3}
.jnp li.pa.ou p{display:block}
.jnp li em{font-style:normal;color:#ffd678;margin-left:6px}
.jnp ul{flex:1;min-height:0;list-style:none;margin:0;padding:2px 8px 10px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(255,214,120,.45) transparent}
.jnp ul::-webkit-scrollbar{width:6px}
.jnp ul::-webkit-scrollbar-track{background:transparent;margin:6px 0}
.jnp ul::-webkit-scrollbar-thumb{background:rgba(255,214,120,.4);border-radius:3px}
.jnp li{display:flex;gap:10px;padding:8px;border-radius:8px}
.jnp li+li{border-top:1px solid rgba(225,210,175,.08)}
.jnp li i{flex:none;width:24px;height:24px;border-radius:50%;border:1px solid currentColor;display:flex;align-items:center;justify-content:center;font:bold 13px Georgia,serif;font-style:normal}
.jnp li i[data-pi]:not([data-pi=""]){border:0;width:26px;height:26px;margin-left:-1px}
.jnp li div{flex:1;font-size:13px;line-height:1.35}
.jnp li b{display:block;font-weight:normal;font-size:14px}
.jnp li small{display:block;font-size:11px;opacity:.55;margin-top:2px}
.jnp li .ef{flex:none;align-self:flex-start;width:24px;height:24px;border-radius:50%;border:1px solid rgba(225,210,175,.3);background:transparent;color:#f2ecdc;opacity:.6;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}
.jnp li .ef:hover{opacity:1}
.jnp .vide{padding:18px;text-align:center;opacity:.6;font-size:13px}`;
    document.head.appendChild(st);
    this.bouton.className = "jnb";
    this.bouton.setAttribute("aria-label", tr("Notifications"));
    this.bouton.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" fill="currentColor" fill-opacity=".2"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg><b></b>`;
    this.bouton.onclick = (e) => {
      e.stopPropagation();
      if (this.ouvert) this.fermer();
      else this.ouvrir();
    };
    this.panneau.className = "jnp";
    for (const el of [this.bouton, this.panneau]) {
      el.addEventListener("pointerdown", (e) => e.stopPropagation());
      el.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });
      document.body.appendChild(el);
    }
    enregistrerPanneau("journal", () => this.fermer());
  }

  /** Ajoute une notification. Deux fois la même à la suite : on ne la note qu'une fois. */
  /** Appelé à chaque entrée ajoutée (son de notification, SONS 2026-12-18). */
  quandAjoute: ((genre: Genre) => void) | null = null;
  ajouter(genre: Genre, titre: string, texte = "", picto?: string): void {
    this.quandAjoute?.(genre);
    const jour = this.jour();
    const d = this.liste[0];
    if (d && d.titre === titre && d.texte === texte && jour - d.jour < 1) return;
    // le même message : une seule ligne, remontée en tête, avec son nombre (dangers toujours, nouvelles du même mois)
    const i = this.liste.findIndex((e) => e.genre === genre && e.titre === titre && e.texte === texte && (estDanger(genre) || this.mois(e.jour) === this.mois(jour)));
    const fois = i < 0 ? 1 : this.liste.splice(i, 1)[0].fois + 1;
    this.liste.unshift({ genre, titre, texte, jour, fois, picto });
    if (this.liste.length > MAX) this.liste.length = MAX;
    if (this.ouvert) this.dessiner();
    else {
      this.autres++;
      this.majPastille();
    }
  }

  /** Retire une entrée (bulle supprimée à l'écran, C168). */
  retirer(titre: string, texte: string): void {
    const i = this.liste.findIndex((e) => e.titre === titre && e.texte === texte);
    if (i < 0) return;
    this.liste.splice(i, 1);
    this.autres = Math.max(0, this.autres - 1);
    this.majPastille();
    if (this.ouvert) this.dessiner();
  }

  vider(): void {
    this.liste = [];
    this.autres = 0;
    this.presents = [];
    this.sigPresents = "";
    this.majPastille();
    if (this.ouvert) this.dessiner();
  }

  /** Les dangers du moment, redonnés régulièrement par le jeu ; rien ne se redessine s'ils n'ont pas changé. */
  enCours(l: DangerVu[]): void {
    const sig = l.map((d) => `${d.cle}|${d.titre}|${d.texte}`).join("\n");
    const neuf = l.some((d) => !this.presents.some((p) => p.cle === d.cle));
    this.presents = l; // « Voir » mène toujours à la position la plus récente
    if (sig === this.sigPresents) return;
    this.sigPresents = sig;
    this.majPastille(neuf);
    if (this.ouvert) this.dessiner();
  }

  /** Visible seulement sur la carte (caché sous les menus et pendant le logo). */
  /** Place la cloche (et le panneau au-dessus) : à gauche de l'objectif, à sa hauteur (C104). */
  place(gauche: number, bas: number, largeur: number, hauteur = largeur): void {
    // même cadre que l'objectif et les ressources (Thomas, 2026-12-18, C128)
    const s = this.bouton.style;
    s.left = `${Math.round(gauche)}px`; s.bottom = `${Math.round(bas)}px`;
    s.width = `${Math.round(largeur)}px`; s.height = `${Math.round(hauteur)}px`;
    const p = this.panneau.style;
    p.left = `${Math.round(gauche)}px`; p.bottom = `${Math.round(bas + hauteur + 8)}px`;
  }

  visible(oui: boolean): void {
    this.bouton.style.display = oui ? "" : "none";
    if (!oui && this.ouvert) this.fermer();
  }

  ouvrir(): void {
    ouvrirSeul("journal");
    this.ouvert = true;
    this.dejaOuvert = true;
    try { localStorage.setItem("dm_journal_vu", "1"); } catch { /* rien */ }
    this.autres = 0;
    this.majPastille();
    this.dessiner();
    this.panneau.classList.add("on");
  }

  fermer(): void {
    this.ouvert = false;
    this.panneau.classList.remove("on");
  }

  /** `sonner` : un danger vient d'apparaître, la cloche se balance. */
  private majPastille(sonner = false): void {
    const n = this.presents.length, c = this.bouton.classList;
    this.bouton.querySelector("b")!.textContent = n > 9 ? "9+" : String(n);
    if (sonner && c.contains("neuf")) { c.remove("neuf"); void this.bouton.offsetWidth; }
    c.toggle("neuf", n > 0);
    c.toggle("nouv", this.autres > 0);
  }

  private dessiner(): void {
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    // C140 puis C165 (Thomas, 2026-12-18) : chaque ligne s'efface, objectifs compris
    const ligne = (e: Entree, i: number): string =>
      `<li><i style="color:${COULEUR[e.genre]}" data-pi="${e.picto ?? ""}">${e.picto ? "" : PICTO[e.genre]}</i><div><b>${esc(e.titre)}${e.fois > 1 ? `<em>×${e.fois}</em>` : ""}</b>${e.texte ? htmlPictos(esc(e.texte)) : ""}</div><button class="ef" data-i="${i}" aria-label="${tr("Effacer")}">${CROIX}</button></li>`;
    let mois = "";
    const vus = this.presents.map((d) => d.cle);
    const reste: string[] = [];
    const danger = this.presents.map((d, i) => `<li class="vif">${d.cle in EMBLEME ? `<i class="dfac" style="color:${COUL[d.cle as Faction]}">${EMBLEME[d.cle as Faction]}</i>` : `<i data-pi="${d.picto}"></i>`}<div><b>${esc(d.titre)}</b>${esc(d.texte)}</div>${d.voir ? `<button class="vo" data-v="${i}">${tr("Voir")}</button>` : ""}</li>`);
    // une alerte dont le danger dure encore est déjà au-dessus
    const passes = this.liste.filter((e) => estDanger(e.genre) && !this.presents.some((d) => d.titre === e.titre));
    if (passes.length) {
      if (danger.length) danger.push(`<li class="tp">${tr("Passés")}</li>`);
      for (const e of passes) danger.push(`<li class="pa"><span>${esc(e.titre)}${e.fois > 1 ? ` ×${e.fois}` : ""}</span><span>${esc(this.date(e.jour))}</span>${e.texte ? `<p>${htmlPictos(esc(e.texte))}</p>` : ""}</li>`);
    }
    this.liste.forEach((e, i) => {
      if (estDanger(e.genre)) return;
      const m = this.mois(e.jour);
      if (m !== mois) reste.push(`<li class="ms">${esc(mois = m)}</li>`);
      reste.push(ligne(e, i));
    });
    const colonne = (cls: string, titre: string, l: string[], vide: string): string =>
      `<section class="${cls}"><h4>${titre}</h4>${l.length ? `<ul>${l.join("")}</ul>` : (vide ? `<div class="vide">${vide}</div>` : "")}</section>`;
    const haut = Array.from(this.panneau.querySelectorAll("ul")).map((u) => u.scrollTop);
    this.panneau.innerHTML = `<h3>${tr("Notifications")}</h3><button class="x" aria-label="${tr("Fermer")}">${CROIX}</button><div class="cols">${colonne("dg", tr(this.presents.length ? "Dangers en ce moment" : passes.length ? "Dangers passés" : "Dangers"), danger, "") /* D337 (Thomas, 30/12) : plus de « Aucun danger. », rien à la place */}${colonne("rs", tr("Nouvelles"), reste, tr("Rien pour l'instant."))}</div>`;
    hydrater(this.panneau);
    this.panneau.querySelectorAll("ul").forEach((u, i) => { u.scrollTop = haut[i] ?? 0; });
    for (const i of Array.from(this.panneau.querySelectorAll<HTMLElement>('i[data-pi]:not([data-pi=""])'))) i.appendChild(imagePicto(i.dataset.pi!, 26));
    for (const b of Array.from(this.panneau.querySelectorAll<HTMLButtonElement>(".ef"))) {
      b.onclick = (e: MouseEvent) => {
        e.stopPropagation();
        this.liste.splice(Number(b.dataset.i), 1);
        this.dessiner();
      };
    }
    for (const b of Array.from(this.panneau.querySelectorAll<HTMLButtonElement>(".vo"))) b.onclick = (e) => {
      e.stopPropagation();
      const cle = vus[Number(b.dataset.v)];
      this.fermer();
      this.presents.find((d) => d.cle === cle)?.voir?.();
    };
    // une ligne passée se déplie pour relire son texte
    for (const l of Array.from(this.panneau.querySelectorAll<HTMLElement>(".pa"))) l.onclick = (e) => { e.stopPropagation(); l.classList.toggle("ou"); };
    (this.panneau.querySelector(".x") as HTMLButtonElement).onclick = (e) => {
      e.stopPropagation();
      this.fermer();
    };
  }
}
