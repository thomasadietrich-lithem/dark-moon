/**
 * Menu Succès (maquette ecran_fin/menu_succes_v4, Thomas, 2026-12-25) : les catégories à gauche avec leur jauge ; à droite,
 * un encart bleu par succès avec son nom, sa description et sa jauge, en gris tant qu'il reste à gagner. Le toucher l'ouvre
 * en grand.
 */
import { etatSucces, type ProfilSucces, type SuccesVu } from "../core/succes";
import { SUCCES, type Famille } from "../data/succes";
import { tr } from "../i18n/i18n";
import { condDe, de, FILTRE_JETON, jeton, lireSucces, nb, nomDe } from "./succes";

export const CSS_MENU_SUCCES = `
.m5 .jgs{height:5px;border-radius:3px;background:rgba(240,230,207,.18);overflow:hidden}
.m5 .jgs i{display:block;height:100%;border-radius:3px;background:#ffd678}
.m5 .cptsuc{position:absolute;right:26px;top:17px;font:17px 'IM Fell English',Georgia,serif;color:#ffd678}
.m5 .catsuc{position:absolute;left:20px;width:222px;top:62px;bottom:0;box-sizing:border-box;padding-bottom:26px;scroll-padding-bottom:26px;-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent);overflow-y:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:4px}
.m5 .catsuc button{flex:none;height:44px;box-sizing:border-box;padding:5px 12px 7px;border-radius:7px;border:1px solid transparent;background:none;color:#f0e6cf;font:16px/1.1 'IM Fell English',Georgia,serif;text-align:left;display:grid;grid-template-columns:1fr auto;align-content:center;gap:5px 8px;cursor:pointer}
.m5 .catsuc button.on{background:rgba(8,12,30,.55);border-color:rgba(255,214,120,.6)}
.m5 .catsuc small{font-size:14px;opacity:.75}
.m5 .catsuc .jgs{grid-column:1/3}
.m5 .grsuc{position:absolute;left:262px;right:20px;top:62px;bottom:0;overflow-y:auto;scrollbar-width:none;display:grid;grid-template-columns:1fr 1fr;gap:7px 10px;padding:0 0 6px;align-content:start}
.m5 .catsuc::-webkit-scrollbar,.m5 .grsuc::-webkit-scrollbar{display:none}
.m5 .grsuc .s{display:grid;grid-template-columns:96px 1fr;align-items:center;gap:9px;background:rgba(8,12,30,.55);border:1px solid rgba(255,214,120,.42);border-radius:9px;padding:2px 10px 2px 3px;font:17px/1.1 'IM Fell English',Georgia,serif;color:#f0e6cf;text-align:left;cursor:pointer}
.m5 .grsuc .c{margin-top:4px;font-size:15px;opacity:.8}
.m5 .grsuc .gris .sj{filter:grayscale(1) brightness(.78) contrast(.9);opacity:.62}
.m5 .grsuc .gris .n{opacity:.75}
.m5 .grsuc .p{display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px;margin-top:8px;font-size:14px}.m5 .grsuc .p span{opacity:.8}
.m5 .voilesuc{position:absolute;inset:0;z-index:10}
.m5 .voilesuc::before{content:"";position:absolute;inset:-100vmax;background:rgba(5,8,20,.72)}
`;

const jauge = (fait: number, but: number): string => `<div class="jgs"><i style="width:${(100 * Math.min(fait, but)) / but}%"></i></div>`;

function succesHtml(s: SuccesVu, i: number): string {
  const seuils = de(s).seuils;
  let progres = "";
  if (seuils && s.fait !== undefined) {
    const but = seuils[Math.min(s.couronnes, seuils.length - 1)];
    progres = `<div class="p">${jauge(s.fait, but)}<span>${nb(Math.min(s.fait, but))} / ${nb(but)}</span></div>`;
  }
  return `<button class="s${s.couronnes ? "" : " gris"}" data-succes="${i}">${jeton(s, 96)}<div><div class="n">${nomDe(s)}</div><div class="c">${condDe(s)}</div>${progres}</div></button>`;
}

const ouverte = (profil: ProfilSucces, vue: Famille) => { const l = etatSucces(profil); return l.find((f) => f.id === vue) ?? l[0]; };

export function menuSuccesHtml(profil: ProfilSucces, vue: Famille): string {
  const familles = etatSucces(profil), f = ouverte(profil, vue);
  const somme = (cle: "couronnes" | "total") => familles.reduce((n, x) => n + x[cle], 0);
  return `${FILTRE_JETON}<div class="titrecamp"><button class="dos" data-a="retour" aria-label="${tr("Retour")}">‹</button><div class="t1">${tr("Succès")}</div></div><div class="cptsuc">${somme("couronnes")} / ${somme("total")}</div>`
    + `<div class="catsuc">${familles.map((x) => `<button data-famille="${x.id}"${x.id === f.id ? ' class="on"' : ""}><span>${tr(x.nom)}</span><small>${x.couronnes} / ${x.total}</small>${jauge(x.couronnes, x.total)}</button>`).join("")}</div>`
    + `<div class="grsuc">${f.succes.map(succesHtml).join("")}</div>`;
}

export function brancherMenuSucces(ecran: HTMLElement, profil: ProfilSucces, vue: Famille, choisir: (f: Famille) => void): void {
  ecran.querySelectorAll<HTMLElement>("[data-famille]").forEach((b) => (b.onclick = () => choisir(b.dataset.famille as Famille)));
  // l'écran est refait à chaque choix : la catégorie ouverte reste visible dans la colonne
  ecran.querySelector<HTMLElement>(".catsuc .on")?.scrollIntoView({ block: "nearest" });
  const { succes } = ouverte(profil, vue);
  ecran.querySelectorAll<HTMLElement>("[data-succes]").forEach((b) => (b.onclick = () => ouvrirLecture(ecran, succes, Number(b.dataset.succes))));
}

function ouvrirLecture(ecran: HTMLElement, succes: SuccesVu[], i: number): void {
  const voile = document.createElement("div");
  voile.className = "voilesuc";
  voile.innerHTML = '<div class="fin parch"></div>';
  ecran.append(voile);
  lireSucces(voile.firstElementChild as HTMLElement, succes, i, () => voile.remove());
}

export const succesVu = (profil: ProfilSucces, id: string): SuccesVu => etatSucces(profil).flatMap((f) => f.succes).find((s) => s.id === id)!;

/** D455 : ouvre un succès par-dessus l'écran en cours (la page des régents) ; « Retour » y ramène. */
export function ouvrirSucces(ecran: HTMLElement, profil: ProfilSucces, id: string): void {
  const famille = etatSucces(profil).find((f) => f.succes.some((s) => s.id === id))!.succes;
  ouvrirLecture(ecran, famille, famille.findIndex((s) => s.id === id));
}

/** Première catégorie à montrer. */
export const FAMILLE_DEPART: Famille = SUCCES[0].famille;
