/**
 * Menus (refonte validée par Thomas le 2026-12-18, fil REFONTE DES MENUS, maquettes /mnt/project-files/menus/maquettes_v5) :
 * charte des widgets (ardoise grise, liseré beige fin, sans halo), lignes façon mission de campagne, menu principal sur la
 * carte floutée. Écrans : menu principal, nouvelle partie, boutique (sans achat réel), carte de la campagne, en savoir
 * plus, pause, paramètres en trois onglets (Son, Affichage, Jeu), effacement en deux temps, fin de partie.
 * Les écrans sont dessinés à la taille de la maquette (844 × 390) puis agrandis par « zoom » (net, pas étiré).
 */
declare const __ATELIER__: boolean;
import { peutVibrer, reglerVibration } from "./appui";
import { enregistrerPanneau, ouvrirSeul } from "./panneaux";
import { poserRegistre } from "./registre";
import type { Horloge } from "../core/calendrier";
import { getLang, setLang, tr } from "../i18n/i18n";
import type { AnimatedMap } from "../render/carte";
import { CARTES, PARTICULARITE, variationDe } from "../data/cartes";
import { srcPicto } from "../render/pictos";
import { vignetteVariation } from "../render/variation";
import { illustrationGoutte } from "./evenement";
import { CSS_BUG, ICONE_BUG, bugHtml, brancherBug } from "./bug";
import { normaliserGraine } from "../world/generation";
import { partiesDuJour } from "../world/jour";
import { CSS_LIBRE, libreHtml, rafraichirRestes } from "./libre";
import { brancherStats, CSS_FIN_STATS, chiffresHtml, choixFinHtml, jaugeFinHtml, ongletsHtml, statsFinHtml, type StatsPartie } from "./statistiques";
import { analyseHtml, CSS_PAGE_FIN, milieuHtml } from "./page_fin";
import { brancherSucces, CSS_SUCCES, placesHtml } from "./succes";
import { brancherMenuSucces, CSS_MENU_SUCCES, FAMILLE_DEPART, menuSuccesHtml, ouvrirSucces } from "./menusucces";
import type { ProfilSucces } from "../core/succes";
import { verrouDe } from "../core/verrous";
import type { Place } from "../core/score";
import type { SuccesGagne } from "../core/succes";
import { hydrater } from "./pictostexte";
import { actionsCampagne2, campagne2Html, CSS_C2, ligneCampagne2, voirChapitre2 } from "./menu_c2";
import { chapitreDe } from "../data/missions";
import { ILES_PRESENTES } from "../render/ile";
import { DecorMenu } from "./decor";
import { CSS_REGENTS, choixRegentHtml, ouvrirFicheRegent } from "./regents";
import { PACK_REGENTS, type RegentId } from "../data/regents";
import { PICTO_ARCHERS, PICTO_CARTES, PICTO_CHAPITRES, PICTO_DECOR, PICTO_MANDRAGORE } from "../render/sprites/boutique_pictos";
import type { AnalyseDefaite } from "../core/conseil_defaite";
import { adminActif, adminHtml, autreGraine, brancherEntreeAdmin, CSS_ADMIN, reglerAdmin, titreGraine } from "./admin";

declare const __VERSION__: string;
declare const __CAMPAGNE__: string[];
declare const __GRAVURES__: { ix: Record<string, string>; im: Record<string, string> };
const CAMPAGNE = typeof __CAMPAGNE__ === "object" ? __CAMPAGNE__ : [];
declare const __CAMPAGNE_ZONES__: string[];
/** Contour de la région de chaque mission sur la carte de la Campagne (repère 560 × 322 de l'image). */
const ZONES = typeof __CAMPAGNE_ZONES__ === "object" ? __CAMPAGNE_ZONES__ : [];
const GRAV = typeof __GRAVURES__ === "object" ? __GRAVURES__ : { ix: {}, im: {} };
const gravure = (id: string): string => GRAV.im[GRAV.ix[id] ?? ""] ?? "";

/** Données de la fin de partie. */
export interface StatsFin {
  /** Succès décrochés pendant la partie. */
  succes: SuccesGagne[];
  /** Place de la partie, « Top X % », ou null tant que rien ne permet de la dire. */
  place: Place | null;
  /** Onglet Statistiques. */
  partie: StatsPartie;
}

export interface ActionsMenu {
  nouvellePartie(mode?: "campagne" | "libre", mission?: number, graine?: number, regent?: RegentId): void;
  /** Partie en cours, pour « Continuer » et la date de la Pause. */
  resume(): { mode: "campagne" | "libre"; mission: number; date: string; finie?: boolean; suivante?: number };
  sauver(): void;
  stats(): StatsFin;
  /** D460, n° 6 : ce qui a causé la défaite, et un conseil. */
  defaite(cause: string): AnalyseDefaite;
  /** Qualité visuelle Économe (densité 1, brouillard vivant, voiles et éclaircies coupés, 30 i/s) ou Maximale. */
  qualite(econome: boolean): void;
  /** Taille du texte : coefficient lu par les widgets (1 ou 1,15). */
  texte(k: number): void;
  /** Bulles d'astuces oui / non. */
  astuces(oui: boolean): void;
  /** Statistiques de jeu (Thomas, 2026-12-20) : accord du joueur et code joueur. Absent ou sans adresse : rien n'est montré. */
  statistiques?: { configure(): boolean; accord(): "yes" | "no" | "unset"; aDemander(): boolean; choisir(v: "yes" | "no", texteLu?: boolean): void; code(): string };
  /** Bug signalé et avis sur un scénario : envoyés à LTH Studio quand le joueur touche « Envoyer ». */
  signaler?: { possible(): boolean; bug(texte: string, ou: string): void; avis(note: number, texte: string): void };
  toast(t: string): void;
  /** Curseurs de Paramètres > Son déplacés : relire les volumes. */
  volumes?(): void;
}

/** Réglages gardés entre les parties. */
export const PREFS = {
  lire<T>(cle: string, def: T): T {
    try {
      const v = localStorage.getItem("dm_" + cle);
      return v === null ? def : (JSON.parse(v) as T);
    } catch {
      return def;
    }
  },
  ecrire(cle: string, v: unknown): void {
    try {
      localStorage.setItem("dm_" + cle, JSON.stringify(v));
    } catch {
      /* stockage plein ou interdit */
    }
  },
};

const sv = (p: string): string => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I: Record<string, string> = {
  lune: sv('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor" fill-opacity=".25"/>'),
  livre: sv('<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>'),
  coupe: sv('<path d="M7 4h10v4a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 21h8M9 17h6"/>'),
  roue: sv('<path d="M18.74,9.46 L21.41,10.09 L21.41,13.91 L18.74,14.54 L18.56,14.97 L20.00,17.30 L17.30,20.00 L14.97,18.56 L14.54,18.74 L13.91,21.41 L10.09,21.41 L9.46,18.74 L9.03,18.56 L6.70,20.00 L4.00,17.30 L5.44,14.97 L5.26,14.54 L2.59,13.91 L2.59,10.09 L5.26,9.46 L5.44,9.03 L4.00,6.70 L6.70,4.00 L9.03,5.44 L9.46,5.26 L10.09,2.59 L13.91,2.59 L14.54,5.26 L14.97,5.44 L17.30,4.00 L20.00,6.70 L18.56,9.03Z"/><circle cx="12" cy="12" r="3.2"/>'),
  info: sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  coeur: sv('<path d="M12 20.5C5 15.5 3 12 3 8.8a4.3 4.3 0 0 1 9-2.2 4.3 4.3 0 0 1 9 2.2c0 3.2-2 6.7-9 11.7z" fill="currentColor" fill-opacity=".25"/>'),
  tour: sv('<path d="M6 21V9.5L5 6h3v2h2.2V6h3.6v2H16V6h3l-1 3.5V21z" fill="currentColor" fill-opacity=".15"/><path d="M10 21v-3.5a2 2 0 0 1 4 0V21M4 21h16"/>'),
  refaire: sv('<path d="M20 11a8 8 0 0 0-14.3-4.9M4 13a8 8 0 0 0 14.3 4.9"/><path d="M5.2 2.8v3.6h3.6M18.8 21.2v-3.6h-3.6"/>'),
  diamant: sv('<path d="M7 4h10l4 5-9 11L3 9z" fill="currentColor" fill-opacity=".2"/><path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5"/>'),
  bourse: sv('<path d="M9 4h6l-1.5 3h-3z" fill="currentColor" fill-opacity=".2"/><path d="M10.5 7C6 9 4 13 4 16a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4c0-3-2-7-6.5-9"/><path d="M12 11v6M10.3 12.4c0-.8.8-1.2 1.7-1.2s1.7.4 1.7 1.1c0 1.7-3.4.8-3.4 2.6 0 .7.8 1.1 1.7 1.1s1.7-.4 1.7-1.2"/>'),
  porte: sv('<path d="M13 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7"/><path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5"/>'),
  carte: sv('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  drapeau: sv('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  hp: sv('<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" fill-opacity=".25"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>'),
  note: sv('<path d="M9 17V5l11-2v12"/><circle cx="6.5" cy="17.5" r="2.5" fill="currentColor"/><circle cx="17.5" cy="15.5" r="2.5" fill="currentColor"/>'),
  cloche: sv('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" fill="currentColor" fill-opacity=".2"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  globe: sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.6 3.2 14.4 0 18M12 3c-3.2 3.6-3.2 14.4 0 18"/>'),
  oeil: sv('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  manette: sv('<path d="M8.2 7.5h7.6c2.6 0 4.6 1.9 5 4.4l.8 4.6c.3 1.8-1 3.3-2.7 3.3-.9 0-1.7-.4-2.2-1.1L15.4 17H8.6l-1.3 1.7c-.5.7-1.3 1.1-2.2 1.1-1.7 0-3-1.5-2.7-3.3l.8-4.6c.4-2.5 2.4-4.4 5-4.4z" fill="currentColor" fill-opacity=".18"/><path d="M7.5 10.6v3.4M5.8 12.3h3.4" stroke-linecap="round"/><circle cx="15.6" cy="11.2" r="1" fill="currentColor" stroke="none"/><circle cx="17.6" cy="13.2" r="1" fill="currentColor" stroke="none"/><path d="M10.8 9.6h2.4" stroke-linecap="round" opacity=".6"/>'),
  crane: sv('<path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.5 1.2 4.2 3 5.3V19h9v-3.2c1.8-1.1 3-2.8 3-5.3A7.5 7.5 0 0 0 12 3z" fill="currentColor" fill-opacity=".35"/><circle cx="9" cy="11" r="1.8" fill="#0e0c18"/><circle cx="15" cy="11" r="1.8" fill="#0e0c18"/>'),
  gens: sv('<circle cx="8" cy="7" r="3"/><circle cx="16.5" cy="8" r="2.5"/><path d="M2.5 20c0-4 2.5-6.5 5.5-6.5s5.5 2.5 5.5 6.5M14 14c3.5-.5 7 1.5 7 6"/>'),
  etoile: sv('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor" fill-opacity=".2"/>'),
};
const CAD = '<path d="M-4.5 -0.5h9v7h-9z" fill="#a8a196"/><path d="M-2.8 -0.5v-2.5a2.8 2.8 0 0 1 5.6 0v2.5" fill="none" stroke="#a8a196" stroke-width="1.6"/>';

/** Missions du chapitre I (claude/PRISE_EN_MAIN.md) : nom, phrase, gravure ; position sur la carte des missions. */
/**
 * Carte de la mission dans sa fiche (fil CARTE, Thomas 2026-12-19) : vignette, « Carte · Avalune » et trois pictos de
 * particularités, blancs comme sur la carte, sans couleur ni flèche. Le mot « variation » n'apparaît jamais.
 */
function ficheCarte(mission: number, t: (s: string) => string): string {
  const v = variationDe("campagne", mission);
  const pts = v.v.particularites.map((k) => PARTICULARITE[k]).filter(Boolean)
    .map((p) => `<span><img src="${srcPicto(p.picto)}" alt="">${t(p.nom)}</span>`).join("");
  return `<div class="mcarte"><img class="mm" src="${vignetteVariation(v.cle)}" alt=""><div class="nm"><small>${t("Carte")}</small>${t(CARTES[v.carte].nom)}</div></div><div class="mpts">${pts}</div>`;
}

const MISSIONS: { nom: string; txt: string; grav: string; x: number; y: number; ny: number }[] = [
  { nom: "Les premières terres", txt: "Un seigneur vous envoie gouverner une citadelle au bord du monde connu. Votre prédécesseur a disparu.", grav: "arrivee", x: 134, y: 290, ny: 324 },
  { nom: "Le premier hiver", txt: "Une seconde vallée, plus au sud, et un hiver pour la tenir. Il va falloir garder un œil sur les stocks de nourriture et de bois.", grav: "premierhiver", x: 264, y: 296, ny: 330 },
  { nom: "Les os de la lande", txt: "Des squelettes sortent de la lande. Il vous faut des hommes en armes.", grav: "guetteur", x: 219, y: 186, ny: 157 },
  { nom: "Les trois voix", txt: "La tour de Malbuisson, et trois voix qui la veulent. Vous devez tenir les factions.", grav: "chambre", x: 349, y: 160, ny: 132 },
  { nom: "La Lune Noire", txt: "La date de messire Aymeric approche : la lune cessera de se lever, et le blé ne poussera plus. Il vous faudra des armes et des réserves.", grav: "ecarlate", x: 434, y: 248, ny: 282 },
];
/** Missions écrites et jouables (prise en main : 1 et 2 pour l'instant). */
const ECRITES = 5;

/** Question des statistiques et code joueur (Thomas, 2026-12-20). */
/** C399 : petite lune pleine pour noter le scénario (distincte des étoiles du résultat) */
/** C391 : plume d'écriture (avis du joueur en fin de mission) */
/** C517 : petit cadenas du bouton « Mode sans fin » (à débloquer plus tard). */
const CADENAS = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" stroke="none"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>`;
const PLUME = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 3c-7 1-12 6-14 14l-2 4"/><path d="M20 3c0 7-5 12-13 13"/><path d="M9 14l5-5"/></svg>`;
const CSS_STATS = `
.m5 .conf.accord{border-color:rgba(225,210,175,.45);width:420px}
.m5 .conf.accord h2{color:#efe3c4}
.m5 .conf.accord .peu{font-size:11px;opacity:.6}
.m5 .code{font:600 17px/1 Georgia,serif;letter-spacing:.18em;color:#efe3c4}`;
const CSS = `
body.menuOn .evt,body.menuOn .objg,body.menuOn .obj,body.menuOn .ast,body.menuOn .afam,body.menuOn .rad,body.menuOn .jnp{visibility:hidden!important}
.m5{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;font-family:Georgia,serif;color:#f2ecdc;overflow:hidden}
.m5.on{display:flex}
/* C145 : plus de flou d'arrière-plan (backdrop-filter), il clignotait sur tablette ; un voile sombre fixe à la place */
.m5 .fond{position:absolute;inset:0;background:rgba(12,11,18,.86)}
/* menu principal : nuit bleue, halo derrière la lune, étoiles fines (icône D1, 2026-12-18) */
.m5:not(.jeu) .fond{background:radial-gradient(circle at 24% 38%,rgba(120,150,215,.30),rgba(60,85,150,.10) 22%,transparent 40%),linear-gradient(170deg,#0c1430,#1e2a4a)}
/* D327 : ciel vert maladif des écrans de la Campagne 2, en fondu sur la nuit bleue */
.m5 .fond{isolation:isolate}
.m5 .fond .ciel{position:absolute;inset:0;z-index:-1;opacity:0;transition:opacity .9s;background:radial-gradient(circle at 24% 38%,rgba(205,215,110,.22),rgba(130,145,60,.10) 22%,transparent 40%),linear-gradient(170deg,#191f0e,#454f26)}
.m5.vert:not(.jeu) .fond .ciel{opacity:1}
.m5:not(.jeu) .fond:before{content:"";position:absolute;inset:0;opacity:.7;background-image:radial-gradient(1px 1px at 8% 12%,#fff,transparent),radial-gradient(1px 1px at 33% 6%,#fff,transparent),radial-gradient(1px 1px at 4% 45%,#dfe6ff,transparent),radial-gradient(1px 1px at 40% 30%,#fff,transparent),radial-gradient(1px 1px at 90% 9%,#fff,transparent),radial-gradient(1px 1px at 12% 74%,#dfe6ff,transparent),radial-gradient(1px 1px at 47% 82%,#fff,transparent),radial-gradient(1px 1px at 72% 88%,#dfe6ff,transparent),radial-gradient(1px 1px at 60% 4%,#fff,transparent),radial-gradient(1px 1px at 97% 52%,#fff,transparent),radial-gradient(1px 1px at 26% 92%,#fff,transparent),radial-gradient(1px 1px at 82% 30%,#dfe6ff,transparent)}
.m5 .lunec{width:134px;height:134px;margin-bottom:14px;filter:drop-shadow(0 0 22px rgba(170,195,255,.35))}
.m5.jeu .fond{background:rgba(12,11,18,.62)}
.m5 .sc{position:relative;width:844px;height:390px;flex:none}
.m5 *{box-sizing:border-box}
.m5 svg{display:block}
.m5 button{font:inherit;cursor:pointer}
.m5 .panel{background:linear-gradient(180deg,rgba(84,81,94,.97),rgba(62,59,72,.97));border:1px solid rgba(225,210,175,.38);border-radius:8px;box-shadow:inset 0 1px 0 rgba(255,255,255,.10),0 4px 14px rgba(0,0,0,.45)}
.m5 .kick{font-size:14px;letter-spacing:.16em;text-transform:uppercase;color:#e8dcc4;opacity:.7}
.m5 .titreor{font-weight:normal;letter-spacing:.14em;color:#f2ecdc;margin:0;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.m5 .mis{display:flex;gap:11px;align-items:center;padding:7px 12px;border-radius:8px;cursor:pointer;color:inherit;text-align:left;width:100%;
  background:linear-gradient(180deg,rgba(92,89,103,.95),rgba(74,71,85,.95));border:1px solid rgba(225,210,175,.30);box-shadow:inset 0 1px 0 rgba(255,255,255,.10),0 2px 5px rgba(0,0,0,.35)}
.m5 .mis:hover{border-color:rgba(255,214,120,.6)}
.m5 .mis.prim{border-color:rgba(255,214,120,.75);background:linear-gradient(180deg,rgba(104,98,100,.97),rgba(82,77,82,.97));box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 2px 5px rgba(0,0,0,.35)}
.m5 .mis.ferme{opacity:.55;filter:grayscale(.6);cursor:default}
.m5 .voie.ferme{opacity:.45;filter:grayscale(.8);pointer-events:none}
.m5 .num{width:34px;height:34px;border-radius:50%;border:1px solid rgba(225,210,175,.45);background:rgba(40,38,48,.35);display:flex;align-items:center;justify-content:center;flex:none;color:#f2ecdc}
.m5 .num svg{width:20px;height:20px}
.m5 .mis.prim .num{color:#ffd678;border-color:rgba(255,214,120,.7)}
.m5 .mis .txt{flex:1;min-width:0}
.m5 .mis .txt b{display:block;font-weight:normal;font-size:16.5px}
.m5 .mis .txt span{display:block;font-size:14px;opacity:.72;line-height:1.3}
.m5 .chev{font-size:20px;opacity:.7;color:#e8dcc4}
.m5 .soon{font-size:14px;font-style:italic;opacity:.7}
.m5 .btn{color:#2a2620;background:linear-gradient(180deg,#efe3c4,#d8c79f);border:1px solid #8c7a55;border-radius:8px;padding:6px 16px;font-size:15px;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 2px 4px rgba(0,0,0,.35)}
.m5 .btn:hover{filter:brightness(1.06)}
.m5 .btn.sec{color:#f2ecdc;background:linear-gradient(180deg,rgba(92,89,103,.95),rgba(74,71,85,.95));border-color:rgba(225,210,175,.35)}
.m5 .btn.danger{color:#f3b2a8;background:rgba(120,40,34,.35);border-color:rgba(226,72,58,.6);box-shadow:none}
.m5 .btn.dangerfort{color:#fff;background:linear-gradient(180deg,#b0392e,#8a2a22);border-color:#5e1a14}
.m5 .retour{position:absolute;left:18px;top:30px;font-size:14px;color:#f2ecdc;opacity:.85;background:none;border:0;padding:4px 6px}
.m5 .retour.bas{position:static;align-self:flex-start;margin-top:2px;cursor:pointer}
.m5 .haut{position:absolute;top:30px;left:0;right:0;text-align:center;pointer-events:none}
/* menu principal */
.m5 .gauche{position:absolute;left:24px;top:0;bottom:0;right:464px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.m5 .lune{width:90px;height:90px;border-radius:50%;background:radial-gradient(circle at 38% 36%,#fbf6e4,#d9cfae 60%,#a99f86);box-shadow:0 0 30px rgba(240,236,220,.3);margin-bottom:14px;position:relative;overflow:hidden}
.m5 .lune:after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 78% 40%,rgba(6,5,12,.92) 46%,transparent 47%)}
.m5 h1{font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:33px;letter-spacing:.26em;padding-left:.26em;margin:0;text-shadow:0 2px 6px rgba(0,0,0,.6);white-space:nowrap}
.m5 .st{font-family:'IM Fell English SC',Georgia,serif;font-size:14px;letter-spacing:.22em;opacity:.6;margin-top:6px}
.m5 .droite{position:absolute;right:40px;top:0;bottom:0;width:400px;display:flex;flex-direction:column;justify-content:flex-start;padding-top:52px;gap:8px}
.m5 .droite .mis{height:52px}
.m5 .deux{display:flex;gap:8px}.m5 .deux .mis{flex:1}
.m5 .pied{display:flex;gap:8px;margin-top:2px}
/* habillage C « encre et liseré or » du menu principal (Thomas, 2026-12-18 17 h 45) */
.m5.principal .mis:not(.boutique){background:rgba(8,12,30,.55);border:1px solid rgba(255,214,120,.42);box-shadow:none} /* pas de backdrop-filter : il fait clignoter les menus sur tablette (C145, C166) */
.m5.principal .mis:not(.boutique) .num{background:transparent;border-color:rgba(255,214,120,.55);color:#ffd678}
.m5 .pied .mis{flex:1;padding:6px 12px;justify-content:flex-start;gap:18px;font-size:14px;white-space:nowrap;height:42px}
.m5 .pied .num{width:30px;height:30px}.m5 .pied .num svg{width:18px;height:18px}
/* D25 (Thomas, 2026-12-23 20 h 57) : Boutique active, encre et or, lueur et reflet toutes les 2,4 s (noms d'animation propres à ce bouton) */
.m5 .mis.boutique{position:relative;overflow:hidden;cursor:pointer;background:linear-gradient(100deg,rgba(110,82,32,.62),rgba(8,12,30,.55) 62%);border:1px solid #ffd678;animation:mcBoutiqueLueur 2.4s ease-in-out infinite}
.m5 .mis.boutique .num{color:#ffd678;border-color:rgba(255,214,120,.7);background:transparent}
.m5 .mis.boutique:after{content:"";position:absolute;top:-20%;bottom:-20%;left:0;width:38%;background:linear-gradient(100deg,transparent,rgba(255,240,200,0) 20%,rgba(255,240,200,.55) 50%,rgba(255,240,200,0) 80%,transparent);transform:translateX(-120%) skewX(-18deg);animation:mcBoutiqueReflet 2.4s ease-in-out infinite;pointer-events:none}
@keyframes mcBoutiqueReflet{0%{transform:translateX(-120%) skewX(-18deg)}55%,100%{transform:translateX(320%) skewX(-18deg)}}
@keyframes mcBoutiqueLueur{0%,100%{box-shadow:0 0 0 1px rgba(255,214,120,.2),0 0 6px rgba(255,200,90,.12)}50%{box-shadow:0 0 0 1px rgba(255,214,120,.6),0 0 26px rgba(255,200,90,.55)}}
.m5.jeu .fond canvas{display:none}
.m5 .sc.entre{animation:mcEcranEntre .45s ease-out both}
@keyframes mcEcranEntre{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
.m5 .ruban{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#2a2620;background:linear-gradient(180deg,#f3dc9a,#d9b45a);padding:3px 9px;border-radius:10px;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.m5 .ver{position:absolute;right:12px;bottom:8px;font-size:14px;opacity:.4}
/* C185 : version et « Signaler un bug » centrés sous Paramètres | En savoir plus (Thomas, 2026-12-18 22 h 50) */
.m5.principal .ver{right:auto;left:604px;transform:translateX(-50%);bottom:9px;white-space:nowrap}
.m5 .bug{position:absolute;left:604px;transform:translateX(-50%);white-space:nowrap;bottom:25px;display:flex;align-items:center;gap:5px;font-size:14px;color:#e8dcc4;opacity:.55;text-decoration:none}
.m5 .bug:hover{opacity:.9}
.m5.jeu .bug{display:none}
/* nouvelle partie */
.m5 .choixjeu{position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);display:flex;gap:18px}
.m5 .voie .graine{display:flex;align-items:center;gap:6px;color:#e6dcc4;font-size:14px}
.m5 .voie .graine input{width:92px;font:16px/1.2 inherit;text-align:center;letter-spacing:.08em;background:rgba(20,18,26,.55);color:#f2ecdc;border:1px solid rgba(225,210,175,.5);border-radius:6px;padding:4px 6px}
.m5 .voie .graine .de{width:34px;height:34px;font-size:22px;line-height:1;background:rgba(40,38,48,.35);color:#f2ecdc;border:1px solid rgba(225,210,175,.5);border-radius:6px;cursor:pointer}
.m5 .voie{width:300px;height:262px;padding:16px 18px 18px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;border-radius:12px}
.m5 .voie .mgrand{width:64px;height:64px;flex:none;border-radius:50%;border:1px solid rgba(225,210,175,.5);background:rgba(40,38,48,.35);display:flex;align-items:center;justify-content:center;color:#f2ecdc;margin-bottom:4px}
.m5 .voie .mgrand svg{width:40px;height:40px}
.m5 .voie h2{font-weight:normal;font-size:24px;letter-spacing:.12em;color:#f2ecdc;margin:0;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.m5 .voie .bas{margin-top:auto}
.m5 .prog{font-size:14px;opacity:.7}
/* listes (en savoir plus) */
.m5 .liste{position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);width:440px;padding:12px 16px;display:flex;flex-direction:column;gap:8px}
/* pause */
.m5 .pz{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:340px;padding:14px 18px;display:flex;flex-direction:column;gap:7px}
.m5 .pz h2{text-align:center;font-size:20px;letter-spacing:.22em}
.m5 .date{text-align:center;font-size:12px;opacity:.6;border-bottom:1px solid rgba(225,210,175,.22);padding-bottom:7px;margin-bottom:2px}
/* paramètres */
.m5 .prm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:620px;height:340px;display:flex;overflow:hidden}
.m5 .onglets{width:156px;border-right:1px solid rgba(225,210,175,.2);padding:14px 10px;display:flex;flex-direction:column;gap:6px;background:rgba(0,0,0,.12)}
.m5 .onglets .kick{margin:2px 4px 8px}
.m5 .og{display:flex;align-items:center;gap:9px;padding:6px 8px;font-size:15px;border:1px solid transparent;border-radius:8px;background:none;color:inherit;text-align:left}
.m5 .og .num{width:30px;height:30px}.m5 .og .num svg{width:18px;height:18px}
.m5 .og.on{border-color:rgba(255,214,120,.65);background:rgba(255,255,255,.07);color:#f6e7c0}
.m5 .contenu{flex:1;min-width:0;padding:16px 22px;display:flex;flex-direction:column;gap:14px;position:relative}
.m5 .contenu h3{margin:0;font-weight:normal;font-size:20px;letter-spacing:.12em;color:#f2ecdc;border-bottom:1px solid rgba(225,210,175,.22);padding-bottom:8px;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.m5 .ligne{display:flex;align-items:center;gap:12px;min-height:36px}
.m5 .ligne .nom{width:140px;font-size:16.5px}
.m5 .ligne .nom small{display:block;font-size:13px;opacity:.6;line-height:1.25}
.m5 .ligne .nom.ic{display:flex;gap:8px;align-items:center}.m5 .ligne .nom.ic svg{width:18px;height:18px}
.m5 .vol{flex:1;display:flex;align-items:center;gap:8px}
.m5 .vol .cb{flex:none;width:24px;height:24px;border-radius:6px;border:1.5px solid rgba(232,220,196,.6);background:rgba(20,18,26,.35);color:#2a2418;font:bold 15px/21px system-ui,sans-serif;text-align:center;cursor:pointer;padding:0}
.m5 .vol .cb.on{background:linear-gradient(180deg,#f6ecd2,#d8c79f);border-color:#8c7a55}
.m5 .vol .pm{flex:none;width:30px;height:30px;border-radius:50%;border:1px solid rgba(232,220,196,.45);background:rgba(20,18,26,.3);color:#efe3c4;font:20px/26px Georgia,serif;text-align:center;cursor:pointer;padding:0}
.m5 .vol .pm:active{background:rgba(232,220,196,.2)}
.m5 .vol.off .cur,.m5 .vol.off .pm{opacity:.35;pointer-events:none}
.m5 .cur{flex:1;height:34px;position:relative;cursor:pointer;touch-action:none;display:flex;align-items:center;gap:4px}
.m5 .cur i{flex:1;height:12px;background:#cdbf9e;border-radius:3px;transition:background .15s}
.m5 .cur i.o{background:#cdbf9e33}
.m5 .cran{position:absolute;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;background:rgba(232,220,196,.45);border-radius:50%}
.m5 .cur .rail{position:absolute;left:0;right:0;top:50%;margin-top:-5px;height:10px;border-radius:5px;background:rgba(14,12,20,.55);box-shadow:inset 0 1px 3px rgba(0,0,0,.6);border:1px solid rgba(232,220,196,.12)}
.m5 .cur .rempli{position:absolute;left:0;top:50%;margin-top:-5px;height:10px;border-radius:5px;background:linear-gradient(180deg,#f1e2b6,#c9ad6e);box-shadow:0 0 6px rgba(240,215,150,.25)}
.m5 .cur .bt{position:absolute;top:50%;width:22px;height:22px;margin-top:-11px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff6de,#d8c79f 70%);border:1.5px solid #8c7a55;box-shadow:0 2px 4px rgba(0,0,0,.55);transform:translateX(-50%)}
.m5 .choix{display:flex;gap:6px;flex:0 0 270px}
.m5 .choix .ch{flex:1 1 0;min-width:0;height:44px;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
.m5 .ch{flex:1;text-align:center;padding:6px 8px;font-size:16px;border:1px solid rgba(225,210,175,.3);border-radius:8px;color:#f2ecdc;background:linear-gradient(180deg,rgba(92,89,103,.95),rgba(74,71,85,.95))}
.m5 .ch.on{background:linear-gradient(180deg,#efe3c4,#d8c79f);color:#2a2620;border-color:#8c7a55}
.m5 .ch small{display:block;font-size:12px;opacity:.65}
.m5 .fermer{position:absolute;right:12px;top:10px;width:32px;height:32px;border-radius:50%;border:1px solid rgba(225,210,175,.4);display:flex;align-items:center;justify-content:center;font-size:16px;background:none;color:#f2ecdc}
.m5 .voile{position:absolute;inset:0;background:rgba(0,0,0,.55);border-radius:8px}
.m5 .conf{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:380px;padding:16px 18px;border-color:rgba(226,72,58,.6);display:flex;flex-direction:column;gap:10px;text-align:center}
.m5 .conf h2{font-weight:normal;font-size:18px;color:#f0a59c;letter-spacing:.06em;margin:0}
.m5 .conf p{margin:0;font-size:13px;opacity:.8;line-height:1.4}
.m5 .etapes{display:flex;gap:8px;justify-content:center;font-size:11px;opacity:.75}
.m5 .etapes span{padding:2px 8px;border-radius:10px;border:1px solid rgba(225,210,175,.3)}
.m5 .etapes span.on{border-color:#e2483a;color:#f0a59c}
.m5 .rang{display:flex;gap:10px;justify-content:center}
/* fin de partie */
.m5 .fin{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:600px;padding:12px 22px 14px;display:flex;flex-direction:column;gap:7px;align-items:stretch}
.m5 .fin h2{text-align:center;font-size:32px;letter-spacing:.16em;font-weight:normal;color:#f2ecdc;margin:0;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.m5 .fin.def h2{color:#e2483a}
.m5 .etoiles{display:flex;gap:10px;justify-content:center;font-size:34px;line-height:1}
.m5 .perte-et{text-align:center;font-size:13px;color:#e8a09a;margin:4px 0 2px;opacity:0;animation:m5ap .4s ease 2.2s forwards}
@keyframes m5ap{to{opacity:1}}
.m5 .etoiles span{color:rgba(20,18,26,.45)}
.m5 .etoiles span.on{color:#ffd678;text-shadow:0 1px 3px rgba(0,0,0,.6);opacity:0;transform:scale(.3);animation:m5etoile .5s cubic-bezier(.2,1.6,.4,1) forwards}
.m5 .etoiles.arg span.on{color:#dfe4ea}
@keyframes m5etoile{to{opacity:1;transform:scale(1)}}
.m5 .etoiles span.vide{opacity:0;animation:m5vide .6s ease-out forwards}
@keyframes m5vide{to{opacity:1}}
.m5 .cause{text-align:center;font-size:13.5px;opacity:.85}
.m5 .recit{display:flex;gap:12px;align-items:center}
.m5 .recit .cause{text-align:left;flex:1}
.m5 .recit div.grav{flex:0 0 118px;height:88px;border-radius:6px;background:#e8dcc1;box-shadow:inset 0 0 12px rgba(90,60,30,.35);overflow:hidden;display:flex;align-items:center;justify-content:center}
.m5 .recit .grav img{width:100%;height:100%;object-fit:cover;mix-blend-mode:multiply}
.m5 .act{display:flex;gap:10px;justify-content:center;margin-top:3px;flex-wrap:wrap}
.m5 .act .verrou{opacity:.55;cursor:default;display:inline-flex;align-items:center;gap:6px}
.m5 .act .verrou svg{width:13px;height:13px}
/* D386 (Thomas, 2026-12-31) : carte regardée après la fin : widgets un peu transparents, bouton posé au-dessus d'eux */
body.regarde :is(.bdo,.bdc,.res,.fac,.obj,.jnb){opacity:.6;transition:opacity .3s}
.bilanfin{position:fixed;left:50%;bottom:var(--bas,16px);transform:translateX(-50%);z-index:31;font:600 15px Georgia,serif;color:#f0e2be;background:rgba(20,24,48,.94);border:1.5px solid rgba(222,184,92,.95);border-radius:20px;padding:9px 20px;box-shadow:0 4px 14px rgba(0,0,0,.5)}
/* C391 (Thomas, 2026-12-20 18 h 28) : écran de fin sur parchemin, avis du joueur (étoiles + plume), places des succès */
.m5 .fin.parch{width:720px;padding:12px 30px 12px;gap:6px;font-family:'IM Fell English',Georgia,serif;color:#2a1f16;border:0;border-radius:0;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .175 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>"),radial-gradient(ellipse at 40% 40%,#f0e5ca,#e6d6b2 60%,#d3bb90);background-blend-mode:multiply;box-shadow:none;filter:drop-shadow(0 12px 24px rgba(0,0,0,.4))}
.m5 .fin.parch h2{font-size:28px;line-height:1;color:#3a2a1a;text-shadow:none;font-family:'IM Fell English SC',Georgia,serif}
.m5 .fin.parch.def h2{color:#8e2219}
.m5 .fin.parch .etoiles{font-size:26px}
.m5 .fin.parch .etoiles span{color:rgba(90,60,30,.25)}
.m5 .fin.parch .etoiles span.on{color:#c8962c;text-shadow:0 1px 0 #6a4a18}
.m5 .fin.parch .etoiles.arg span.on{color:#8f8a80;text-shadow:0 1px 0 #4a463e}
.m5 .fin.parch .cause{opacity:1;font-size:15px;line-height:1.3}
.m5 .fin.parch .recit div.grav{flex:0 0 130px;height:112px;background:none;box-shadow:none;border-radius:0}
/* C511 (Thomas, 2026-12-21 21 h 53 : « illustration écrasée ») : la gravure garde sa forme carrée dans le cadre */
.m5 .fin.parch .recit .grav canvas.grav{flex:none;width:112px;height:112px}
.m5 .fin.parch .recit .grav img{-webkit-mask-image:radial-gradient(ellipse at center,#000 55%,transparent 78%);mask-image:radial-gradient(ellipse at center,#000 55%,transparent 78%)}
.m5 .avis .sepv{width:1px;height:22px;background:rgba(90,60,30,.35)}
.m5 .avis{display:flex;align-items:center;justify-content:center;gap:10px;border-top:1px solid rgba(90,60,30,.3);padding-top:5px;font-size:13px}
.m5 .avis .lab{font-family:'IM Fell English SC',Georgia,serif;letter-spacing:.05em;color:#5a4128;text-transform:none;opacity:1;font-size:14px}
.m5 .avis .note{display:flex;gap:2px}
.m5 .avis .note button{background:none;border:0;padding:0 2px;font-size:22px;line-height:1;color:rgba(90,60,30,.3);cursor:pointer}
.m5 .avis .note button.on{color:#3f6fb0;text-shadow:0 1px 0 #1f3a66}
.m5 .avis .plume{display:flex;align-items:center;gap:5px;background:none;border:0;border-bottom:1px solid #5a4128;color:#3a2a1a;font:inherit;font-size:14px;padding:2px 1px;cursor:pointer}
.m5 .avis .plume svg{width:18px;height:18px}
.m5 .fin .fb{display:none;flex-direction:column;gap:6px;border:1px solid rgba(90,60,30,.35);background:rgba(255,248,230,.35);padding:8px 10px}
.m5 .fin.ecrit .fb{display:flex}
.m5 .fin.ecrit .avis{display:none}
.m5 .fb .fbh{display:flex;align-items:center;justify-content:center;gap:12px}
.m5 .fb .lab{font-family:'IM Fell English SC',Georgia,serif;color:#5a4128;font-size:15px}
.m5 .fb .note{display:flex;gap:4px}
.m5 .fb .note button{background:none;border:0;padding:0 3px;font-size:26px;line-height:1;color:rgba(90,60,30,.25);cursor:pointer}
.m5 .fb .note button.on{color:#3f6fb0;text-shadow:0 1px 0 #1f3a66}
.m5 .fb .fbb{display:flex;gap:10px;justify-content:center}
.m5 .fb .btn:disabled{opacity:.45;cursor:default}
.m5 .fin.ecrit .act{display:none}
.m5 .avis .plume.fait{color:#3d6a2e;border-bottom-color:#3d6a2e}
.m5 .fin .com{display:block;box-sizing:border-box;width:100%;height:66px;resize:none;background:rgba(255,250,236,.55);border:1px solid rgba(90,60,30,.35);font:inherit;font-size:14px;color:#2a1f16;padding:6px 8px}
.m5 .fin .com:focus{outline:none;border-color:#8a6c48;box-shadow:0 0 0 1px #8a6c48}
.m5 .fin.parch .btn.sec{color:#3a2a1a;border-color:rgba(90,60,30,.5);background:rgba(255,248,230,.35)}
/* campagne */
.m5 .titrecamp{position:absolute;left:16px;top:10px;display:flex;align-items:center;gap:12px;z-index:5}
.m5 .titrecamp .dos{width:34px;height:34px;border-radius:50%;border:1px solid rgba(225,210,175,.45);background:linear-gradient(180deg,rgba(92,89,103,.95),rgba(74,71,85,.95));display:flex;align-items:center;justify-content:center;font-size:22px;line-height:1;padding:0 0 3px;box-sizing:border-box;color:#f2ecdc;cursor:pointer;font-family:Georgia,serif}
.m5 .titrecamp .t1{font-family:Corm,"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:28px;letter-spacing:.08em;line-height:1;text-shadow:0 2px 4px rgba(0,0,0,.5)}
.m5 .titrecamp .t2{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;opacity:.75;margin-top:4px}
.m5 .camp svg.carte{position:absolute;left:0;top:0}
.m5 .noeud{cursor:pointer}
.m5 .noeud circle{fill:#1a2550;stroke:rgba(255,214,120,.6);stroke-width:1.5}
/* C163 (Thomas, 2026-12-18) : poinçons bleu nuit pour les numéros de mission */
.m5 .noeud.ok circle{fill:#1a2550;stroke:#c9a65a}
.m5 .noeud.ok text{fill:#ffd678}
.m5 .noeud.cours circle{fill:#22306a;stroke:#ffd678;stroke-width:2.6}
.m5 .noeud.verr circle{fill:#101836;stroke:rgba(225,210,175,.35)}
.m5 .noeud.sel circle{stroke:#ffd678;stroke-width:3}
.m5 .zone{fill:transparent;stroke:none;cursor:pointer}
.m5 .zone.zsel{fill:rgba(255,214,120,.06);stroke:#ffd678;stroke-width:2.6;stroke-linejoin:round;filter:drop-shadow(0 0 4px rgba(255,214,120,.8));animation:m5zone 1.8s ease-in-out infinite}
@keyframes m5zone{50%{stroke-opacity:.55;filter:drop-shadow(0 0 9px rgba(255,214,120,.95))}}
.m5 .noeud text{fill:#f2ecdc;font:600 17px 'Cormorant Garamond',Georgia,serif;font-variant-numeric:lining-nums;font-feature-settings:"lnum";text-anchor:middle}
.m5 .chemin{stroke:#e8dcc4;stroke-width:2.4;stroke-dasharray:7 6;fill:none;stroke-linecap:round}
.m5 .chemin.ferme{stroke:rgba(225,210,175,.38);stroke-dasharray:3 6}
.m5 .nomz{fill:#f2ecdc;font:12.5px Georgia;text-anchor:middle;paint-order:stroke;stroke:rgba(30,28,36,.75);stroke-width:3.5}
.m5 .nomz.sombre{opacity:.6}
.m5 .fiche{position:absolute;left:590px;top:46px;width:236px;padding:0;overflow:hidden;display:flex;flex-direction:column}
.m5 .fiche .illu{height:112px;background:#e8dcbe;display:flex;align-items:center;justify-content:center;border-bottom:1px solid rgba(140,122,85,.6)}
.m5 .fiche .illu img{height:104px}
.m5 .fiche .illu canvas.grav{width:132px;height:132px;margin:-10px 0;mix-blend-mode:multiply}
.m5 .recit .grav canvas.grav{width:118px;height:118px;flex:none;mix-blend-mode:multiply}
.m5 .fiche .fc{padding:10px 13px 13px;display:flex;flex-direction:column;gap:6px}
.m5 .fiche b{font-weight:normal;font-size:18px}
.m5 .fiche .desc{font-size:12.5px;opacity:.82;line-height:1.35}
.m5 .mcarte{display:flex;align-items:center;gap:8px;padding:4px 0 5px;border-top:1px solid rgba(225,210,175,.18);border-bottom:1px solid rgba(225,210,175,.18)}
.m5 .mcarte .mm{width:46px;height:26px;border-radius:3px;border:1px solid rgba(225,210,175,.5);object-fit:cover}
.m5 .mcarte .nm{font-size:13px;line-height:1.1}.m5 .mcarte .nm small{display:block;font-size:11px;opacity:.6;letter-spacing:.08em;text-transform:uppercase}
.m5 .mpts{display:flex;gap:9px}.m5 .mpts span{display:flex;align-items:center;gap:3px;font-size:11px;opacity:.9}.m5 .mpts img{width:18px;height:18px}
.m5 .fiche .mres{font-size:11.5px;opacity:.75}
.m5 .fiche .mres .pas{font-style:italic;opacity:.8}
.m5 .fiche .mres .et{color:#ffd678;letter-spacing:2px}
.m5 .fiche .btn{margin-top:4px;width:100%;font-size:16px}
.m5 .fiche .verrou{margin-top:6px;display:flex;align-items:center;justify-content:center;gap:8px;padding:9px 10px;border-top:1px solid rgba(232,220,196,.25);color:#cfc6b4;font-size:14px;font-style:italic;letter-spacing:.02em}
.m5 .fiche .verrou svg{flex:none;opacity:.85}
/* boutique */
.m5 .shop{position:absolute;left:50%;top:55%;transform:translate(-50%,-50%);display:flex;gap:14px}
.m5 .offre{width:236px;height:296px;display:flex;flex-direction:column;overflow:hidden;position:relative;padding:0}
.m5 .offre .img{height:124px;background:#e8dcbe;display:flex;align-items:center;justify-content:center;border-bottom:1px solid rgba(140,122,85,.6)}
.m5 .offre .img img{height:116px}
.m5 .offre .corps{padding:10px 12px 12px;display:flex;flex-direction:column;gap:5px;flex:1}
.m5 .offre .corps b{font-weight:normal;font-size:17.5px}
.m5 .offre .corps span{font-size:12px;opacity:.75;line-height:1.35}
.m5 .offre .corps .q{font-size:11px;opacity:.6}
.m5 .offre .btn{margin-top:auto;width:100%;font-size:16px}
.m5 .offre.vedette{border-color:#ffd678;box-shadow:0 0 0 1px rgba(255,214,120,.35),0 6px 18px rgba(0,0,0,.5)}
.m5 .badge{position:absolute;z-index:3;top:8px;right:-30px;transform:rotate(35deg);background:#9e2f26;color:#fff;font-size:11px;letter-spacing:.1em;padding:3px 34px;text-transform:uppercase;box-shadow:0 1px 3px rgba(0,0,0,.4)}
/* D34, D35, D39 : écran Nouvelle partie (maquette boutique_v4/jouer.cjs) ; .ligne reste sous .jj (Paramètres) */
.m5 .bq.jj{left:60px;right:60px;top:76px;bottom:26px;gap:16px}
.m5 .bq.jj .c{flex:1}.m5 .bq.jj .c .ill{height:170px}.m5 .bq.jj .c b{font-size:20px}.m5 .bq.jj .c span{font-size:12.5px}
.m5 .bq.jj .c .px{font-size:16px;background:linear-gradient(180deg,#ffe9aa,#dcae4a);color:#2a1e08;border-color:#8c6a25}
.m5 .bq.jj .c .px.off{background:none;color:#d8cfbb;border-color:rgba(232,220,196,.35);font-size:13px;font-style:italic}
.m5 .jj .col{display:flex;flex-direction:column;gap:6px;min-width:0;min-height:0}.m5 .jj .col.l{flex:1}.m5 .jj .col.s{flex:1.25}.m5 .jj .col .split,.m5 .jj .col>.c{flex:1}
.m5 .jj .col>h4{margin:0;font-weight:normal;text-align:center;font-size:12.5px;letter-spacing:.28em;text-transform:uppercase;color:#ffd678;display:flex;align-items:center;gap:10px}
.m5 .jj .col>h4:before,.m5 .jj .col>h4:after{content:'';flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(255,214,120,.6),transparent)}
.m5 .jj .split{display:flex;flex-direction:column;gap:8px;min-height:0}
.m5 .jj .ligne{flex:1;min-height:0;display:flex;border-radius:10px;overflow:hidden;border:1px solid rgba(255,214,120,.45);background:rgba(8,11,26,.82);align-items:center;gap:10px;padding-right:10px}
.m5 .jj .ligne .im{width:110px;align-self:stretch;position:relative;background:#e8dcbe}
.m5 .jj .ligne .im img{width:100%;height:100%;object-fit:cover;display:block}
.m5 .jj .ligne .im:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 55%,rgba(8,11,26,.95))}
.m5 .jj .ligne .t{flex:1;min-width:0}.m5 .jj .ligne .t small{display:block;white-space:nowrap;font-size:10px;letter-spacing:.14em;text-transform:uppercase;opacity:.65}
.m5 .jj .ligne .t b{display:block;font-weight:normal;font-size:16px}.m5 .jj .ligne .t i{display:block;font-style:normal;font-size:11.5px;color:#ffd678;opacity:.85}
.m5 .jj .ligne .go{font-size:14px;padding:6px 14px;border-radius:7px;background:linear-gradient(180deg,#ffe9aa,#dcae4a);color:#2a1e08;border:1px solid #8c6a25;white-space:nowrap}
.m5 .jj .ligne.lock .im{filter:grayscale(1) brightness(.55)}.m5 .jj .ligne.lock .t b{opacity:.75}
.m5 .jj .bq2{display:flex;align-items:center;gap:6px;font-size:13px;padding:6px 10px;border-radius:7px;border:1px solid #ffd678;color:#ffd678;background:rgba(255,214,120,.08);white-space:nowrap}
.m5 .jj .bq2.off{border-color:rgba(232,220,196,.35);color:#d8cfbb;background:none;font-style:italic}
.m5 .jj .cad{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:30px;height:30px;border-radius:50%;background:rgba(8,11,26,.85);border:1px solid rgba(255,214,120,.7);display:flex;align-items:center;justify-content:center;z-index:2}
.m5 .jj .cad.big{width:44px;height:44px;top:48%}.m5 .jj .cad.big svg{width:20px;height:20px}
.m5 .jj .lockc .ill img{filter:grayscale(1) brightness(.55)}.m5 .jj .lockc b{opacity:.7}
/* D26/D32 (Thomas, 2026-12-23 20 h 57) : Boutique en grandes cartes verticales (maquette boutique_v3/shop.cjs) */
.m5 .bq{position:absolute;left:22px;right:22px;top:60px;bottom:30px;display:flex;gap:10px}
.m5 .bq .pass{width:250px;flex:none;position:relative;border-radius:10px;overflow:hidden;display:flex;flex-direction:column;align-items:center;text-align:center;padding:16px 16px 12px;border:1px solid rgba(255,214,120,.9);background:radial-gradient(120% 70% at 50% 18%,rgba(120,150,215,.28),transparent 60%),linear-gradient(180deg,rgba(18,22,44,.92),rgba(6,8,20,.96));box-shadow:inset 0 0 0 4px rgba(6,8,20,.9),inset 0 0 0 5px rgba(255,214,120,.35),0 0 24px rgba(255,200,90,.18)}
.m5 .bq .pass .lune{width:56px;height:56px;flex:none;object-fit:contain;margin:10px 0 2px;filter:drop-shadow(0 0 14px rgba(230,225,200,.35))}
.m5 .bq .tag{position:absolute;top:0;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,#ffe7a3,#d9a943);color:#2a1e08;font-size:10px;letter-spacing:.16em;text-transform:uppercase;padding:3px 14px 4px;border-radius:0 0 6px 6px;font-weight:bold;white-space:nowrap}
.m5 .bq .pass b{display:block;margin-bottom:8px;font-weight:normal;font-size:18px;color:#ffd678;letter-spacing:.05em}
.m5 .bq .orn{width:120px;height:9px;margin:5px 0 7px;background:linear-gradient(90deg,transparent,rgba(255,214,120,.7) 40%,transparent 40.5%,transparent 59.5%,rgba(255,214,120,.7) 60%,transparent);position:relative}
.m5 .bq .orn:after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;background:#ffd678;transform:translate(-50%,-50%) rotate(45deg)}
.m5 .bq ul{margin:0 0 10px;padding:0;list-style:none;text-align:left;font-size:12.5px;line-height:1.6;opacity:.92}
.m5 .bq ul li:before{content:"◆ ";color:#ffd678;font-size:9px;vertical-align:2px}
.m5 .bq .btnor{flex:none;margin-top:auto;margin-bottom:2px;width:100%;font-size:18px;color:#2a1e08;background:linear-gradient(180deg,#ffe9aa,#dcae4a);border:1px solid #8c6a25;border-radius:7px;padding:9px 18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 2px 8px rgba(0,0,0,.45);position:relative;overflow:hidden}
.m5 .bq .btnor:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.55) 48%,transparent 60%);background-size:250% 100%;animation:mcBoutiqueBtn 2.4s ease-in-out infinite}
@keyframes mcBoutiqueBtn{0%{background-position:150% 0}55%,100%{background-position:-50% 0}}
.m5 .bq .note{font-size:11px;opacity:.6;margin-top:5px}
.m5 .bq .c{flex:1;min-width:0;position:relative;border-radius:10px;overflow:hidden;display:flex;flex-direction:column;border:1px solid rgba(255,214,120,.45);background:rgba(8,11,26,.82)}
.m5 .bq .c .ill{height:128px;position:relative;background:#e8dcbe}
.m5 .bq .c .ill img{width:100%;height:100%;object-fit:cover;display:block}
.m5 .bq .c .ill:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(8,11,26,.95))}
.m5 .bq .c .cat{position:absolute;top:7px;left:7px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;background:rgba(8,11,26,.78);border:1px solid rgba(255,214,120,.35);color:#f2ead6;padding:2px 6px;border-radius:4px;z-index:1}
.m5 .bq .c .txt{padding:0 10px;margin-top:-20px;position:relative;z-index:1;flex:1;display:flex;flex-direction:column;align-items:center;text-align:center}
.m5 .bq .c b{font-weight:normal;font-size:15.5px;line-height:1.15;color:#f6eedb}
.m5 .bq .c .orn{width:70px;margin:5px 0}
.m5 .bq .c span{font-size:12px;opacity:.72;line-height:1.3}
.m5 .bq .c .px{margin:auto 10px 10px;font-size:14px;text-align:center;padding:5px;border-radius:7px;border:1px solid #ffd678;color:#ffd678;background:rgba(255,214,120,.08)}
.m5 .bq .c .inc{font-size:11px;color:#ffd678;opacity:.75;text-align:center;margin:-4px 0 8px}
.m5 .bq .c.bientot{opacity:.85}.m5 .bq .c .ill.regs{background:radial-gradient(circle at 50% 45%,rgba(60,70,110,.5),rgba(8,11,26,.9));display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:4px 6px;padding:22px 14px 26px}.m5 .bq .c .ill.regs:after{display:none}.m5 .regs i{width:32px;height:32px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#f3e7c6,#d9c69a 70%,#b9a371);border:1px solid #ffd678;box-shadow:0 2px 5px rgba(0,0,0,.5);overflow:hidden;display:block}.m5 .regs i svg{width:100%;height:100%;display:block;opacity:.85}
.m5 .bq .c.bientot .px{border-color:rgba(232,220,196,.35);color:#d8cfbb;background:none;font-style:italic;font-size:13px}
.m5 .bqpied{position:absolute;left:0;right:0;bottom:-22px;text-align:center;font-size:11px;opacity:.55;letter-spacing:.04em}
.m5 .restaurer{position:absolute;right:20px;top:34px;font-size:12px;opacity:.7;text-decoration:underline;background:none;border:0;color:inherit}
.m5 .credits{font-size:12.5px;line-height:1.5;opacity:.85;max-height:250px;overflow:auto}
/* D34 (Thomas, 23/12 22 h 09) : Paramètres, En savoir plus, Crédits, Pause, boutons de fin */
.m5.jeu .fond{background:rgba(7,10,26,.74)!important}
.m5 .panel{background:rgba(8,11,26,.84)!important;border:1px solid rgba(255,214,120,.45)!important;border-radius:10px!important;box-shadow:0 6px 20px rgba(0,0,0,.45)!important}
.m5 .num{background:transparent!important;border-color:rgba(255,214,120,.55)!important;color:#ffd678!important}
.m5 .btn{background:linear-gradient(180deg,#ffe9aa,#dcae4a);color:#2a1e08;border-color:#8c6a25;border-radius:7px}
.m5 .btn.sec{background:rgba(255,214,120,.08);color:#ffd678;border-color:#ffd678;box-shadow:none}
/* parametres */
.m5 .prm{left:60px!important;right:60px!important;top:70px!important;bottom:24px;width:auto!important;height:auto!important;transform:none!important;background:none!important;border:0!important;box-shadow:none!important;overflow:visible!important;gap:12px}
.m5 .prm .onglets{width:176px;background:none;border:0;padding:0;gap:8px}
.m5 .prm .onglets .kick,.m5 .prm h3,.m5 .prm .fermer{display:none}
.m5 .prm .og{flex:1;gap:12px;padding:6px 14px;font-size:16.5px;border:1px solid rgba(255,214,120,.3);border-radius:10px;background:rgba(8,11,26,.7);color:#e9e0cc}
.m5 .prm .og .num{width:34px;height:34px}.m5 .prm .og:not(.on) .num{border-color:rgba(255,214,120,.35)!important;color:#d9c48f!important}
.m5 .prm .og.on{background:linear-gradient(100deg,rgba(110,82,32,.75),rgba(20,20,34,.88) 75%);border-color:#ffd678;color:#ffe7a3}
.m5 .prm .contenu{border:1px solid rgba(255,214,120,.45);border-radius:10px;background:rgba(8,11,26,.84);padding:14px 26px;gap:0}
.m5 .prm .contenu .ligne{flex:1;max-height:72px;border-bottom:1px solid rgba(255,214,120,.13)}
.m5 .prm .contenu .ligne:last-child{border-bottom:0!important}
.m5 .prm .contenu .ligne[style]{border-top:1px solid rgba(255,214,120,.3)!important;padding-top:0!important}
.m5 .prm .ligne .nom{width:170px;font-size:17px}.m5 .prm .ligne .nom.ic svg{color:#ffd678}
.m5 .prm .choix{margin-left:auto;gap:8px}
.m5 .ch{background:rgba(255,214,120,.05)!important;border-color:rgba(255,214,120,.35)!important;color:#e9e0cc!important;border-radius:7px!important}
.m5 .ch.on{background:linear-gradient(180deg,#ffe9aa,#dcae4a)!important;color:#2a1e08!important;border-color:#8c6a25!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.5)}
.m5 .prm .choix .ch{height:40px}
.m5 .vol .cb.on{background:linear-gradient(180deg,#ffe9aa,#dcae4a)}
.m5 .vol .cb{border-color:rgba(255,214,120,.6)}
.m5 .vol .pm{border-color:rgba(255,214,120,.55);color:#ffd678;background:transparent}
.m5 .cur i{background:linear-gradient(180deg,#ffe3a0,#d3a748)}.m5 .cur i.o{background:rgba(255,214,120,.14)}
.m5 .voile{background:rgba(4,6,16,.7)!important;inset:-400px!important;border-radius:0!important}.m5 .prm .contenu .ligne:nth-last-child(2){border-bottom-color:transparent}.m5 .prm .contenu:not(:has(.ligne[style])) .ligne:nth-last-child(2){border-bottom-color:rgba(255,214,120,.13)}.m5.jeu.plein .fond{background:rgba(9,14,34,.95)!important}.m5.jeu .haut{opacity:.9}
.m5 .conf.panel{background:rgba(10,12,28,.97)!important;border-color:rgba(226,72,58,.7)!important}
.m5 .conf.panel.accord,.m5 .conf.panel.bugf{border-color:rgba(255,214,120,.45)!important}
.m5 .btn:disabled{opacity:.45;cursor:default;filter:none}
/* fiche du chapitre : tient dans l'écran (bouton Jouer entier), l'illustration rétrécit si besoin, jamais le texte */
.m5 .fiche{bottom:10px}.m5 .fiche .illu{height:auto;flex:0 1 112px;min-height:56px;overflow:hidden}.m5 .fiche .illu img{height:calc(100% - 8px)}.m5 .fiche .illu canvas.grav{height:calc(100% + 20px);width:auto;aspect-ratio:1/1}
.m5 .fiche .fc{flex:none}
/* pause */
.m5 .pz{width:350px!important;padding:16px 20px 12px!important;gap:8px!important}
.m5 .pz h2{display:flex;align-items:center;gap:12px;color:#ffd678;font-size:21px}
.m5 .pz h2:before,.m5 .pz h2:after{content:'';flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(255,214,120,.6),transparent)}
.m5 .pz .date{border:0;padding:0;margin:-4px 0 3px;font-size:13px;opacity:.75}
.m5 .pz .mis{background:rgba(255,214,120,.05);border:1px solid rgba(255,214,120,.35);box-shadow:none;height:50px}
.m5 .pz .mis .chev{color:#ffd678}
.m5 .pz .mis.prim{background:linear-gradient(180deg,#ffe9aa,#dcae4a);border-color:#8c6a25;color:#2a1e08;box-shadow:inset 0 1px 0 rgba(255,255,255,.55)}
.m5 .pz .mis.prim .num{color:#2a1e08!important;border-color:rgba(42,30,8,.55)!important}
.m5 .pz .mis.prim .txt b{font-size:18px}
.m5 .pz .bugp{font-size:12.5px;opacity:.7}
/* en savoir plus */
.m5 .sp{position:absolute;left:60px;right:60px;top:70px;bottom:24px;display:flex;gap:16px}
.m5 .sp .g{flex:1;border:1px solid rgba(255,214,120,.45);border-radius:10px;background:radial-gradient(110% 70% at 50% 24%,rgba(120,150,215,.26),transparent 62%),rgba(8,11,26,.84);display:flex;flex-direction:column;align-items:center;padding:14px 16px 14px;text-align:center}
.m5 .sp .g img{width:124px;height:124px;margin-top:4px;filter:drop-shadow(0 0 18px rgba(170,195,255,.35))}
.m5 .sp .g b{font:600 25px 'Cormorant Garamond',Georgia,serif;letter-spacing:.2em;padding-left:.2em;margin-top:4px;white-space:nowrap}
.m5 .sp .g .vadmin{font-size:13px;opacity:.7;margin-top:0;padding:10px 26px}
.m5 .sp .g .btn{margin-top:auto;width:100%;font-size:17px;padding:8px}.m5 .sp .g .btn+.btn{margin-top:8px}
.m5 .sp .d{flex:1.35;display:flex;flex-direction:column;gap:9px}
.m5 .sp .l{flex:1;display:flex;align-items:center;gap:16px;padding:0 16px;border:1px solid rgba(255,214,120,.45);border-radius:10px;background:rgba(8,11,26,.84);color:inherit;text-align:left}
.m5 .sp .l .num{width:46px;height:46px}.m5 .sp .l .num svg{width:26px;height:26px}
.m5 .sp .l div.t{flex:1}.m5 .sp .l b{display:block;font-weight:normal;font-size:18px}.m5 .sp .l small{font-size:13px;opacity:.7}
.m5 .sp .l u{text-decoration:none;font-size:14px;padding:6px 14px;border-radius:7px;border:1px solid #ffd678;color:#ffd678;background:rgba(255,214,120,.08)}
.m5 .sp .l.off{border-color:rgba(255,214,120,.25)}.m5 .sp .l.off .num,.m5 .sp .l.off b{opacity:.6}.m5 .sp .l.off u{border-color:rgba(232,220,196,.35);color:#d8cfbb;background:none;font-style:italic}
.m5 .cr{position:absolute;left:60px;right:60px;top:70px;bottom:24px;padding:6px 26px;display:flex;flex-direction:column}
.m5 .cr div{flex:1 1 auto;display:flex;align-items:center;gap:18px;border-bottom:1px solid rgba(255,214,120,.13);font-size:14px;line-height:1.35}
.m5 .cr div:last-child{border:0}.m5 .cr em{font-style:normal;flex:0 0 116px;color:#ffd678;letter-spacing:.12em;text-transform:uppercase;font-size:12px}
/* fin : parchemin valide inchange, seuls les boutons changent */
.m5 .fin.parch .act{gap:9px}
.m5 .fin.parch .act .btn,.m5 .avis .plume,.m5 .avis .note button{position:relative}
.m5 .fin.parch .act .btn::after,.m5 .avis .plume::after,.m5 .avis .note button::after{content:'';position:absolute;inset:-8px -4px}
.m5 .fin.parch .act .btn{font-family:inherit;border-radius:7px;background:linear-gradient(180deg,#ffe9aa,#dcae4a);color:#2a1e08;border-color:#8c6a25;box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 2px 5px rgba(60,40,10,.4)}
.m5 .fin.parch .act .btn.sec{background:linear-gradient(180deg,#1b2140,#0c1024);color:#ffd678;border-color:#b08a3c;box-shadow:0 2px 5px rgba(60,40,10,.4)}
.m5 .fin.parch .act .btn.sec.verrou{opacity:.6;color:#d8cfbb}
`;

type Ecran = "menu" | "jouer" | "boutique" | "campagne2" | "campagne" | "savoir" | "credits" | "pause" | "prm" | "conf" | "fin" | "accord" | "bug" | "libre" | "succes" | "admin" | "regent";

declare const __LUNE_COURONNE__: string;
declare const __DECORS_PACKS__: Record<string, string>;

const profilSucces = (): ProfilSucces => PREFS.lire<ProfilSucces>("succes", { compteurs: {}, obtenus: {} });

export class Menu {
  private root = document.createElement("div");
  /** Catégorie ouverte dans le menu Succès. */
  private familleVue = FAMILLE_DEPART;
  private sc = document.createElement("div");
  /** Menu principal (et ses sous-écrans) ouvert : la carte n'est plus redessinée dessous. */
  ouvert = false;
  private ecran: Ecran = "menu";
  /** Écran à rouvrir en fermant les paramètres. */
  private retourPrm: Ecran = "menu";
  /** Écran à rouvrir en quittant « Signaler un bug » (menu principal ou Pause), et message déjà parti. */
  private retourBug: Ecran = "menu";
  private bugEnvoye = false;
  private decor!: DecorMenu;
  private ongletPrm = 0;
  private missionVue = -1;
  /** D232 : partie à lancer une fois le régent choisi, écran d'où l'on vient, régent montré. */
  private depart: { mode: "campagne" | "libre"; mission: number; graine?: number; retour: Ecran } | null = null;
  private regentVu: RegentId = "gouverneur";
  /** Partie du jour choisie sur l'écran « Terres sauvages » (0 à 2). */
  private jourVue = -1;
  private minuteurJour = 0;
  /** Intrigue montrée dans le mode admin (« » : calendrier des prochains jours). */
  private vueAdmin = "";
  private fin: { cause: string; jour: number; victoire: boolean; etoiles: number; texte?: string; gravure?: string; suivante?: () => void; morts?: number; reference?: number } | null = null;
  private victoireOpts: { texte?: string; gravure?: string; suivante?: () => void; morts?: number; reference?: number } = {};

  /** D328 : nouvelle carte quand l'île change sans recharger la page. */
  changerCarte(m: AnimatedMap): void { this.map = m; }
  constructor(private horloge: Horloge, private map: AnimatedMap, private actions: ActionsMenu) {
    enregistrerPanneau("menu", () => { if (this.ouvert) this.fermer(); });
    poserRegistre();
    const css = document.createElement("style");
    css.textContent = CSS + CSS_STATS + CSS_FIN_STATS + CSS_SUCCES + CSS_PAGE_FIN + CSS_MENU_SUCCES + CSS_BUG + CSS_LIBRE + CSS_ADMIN + CSS_REGENTS + CSS_C2;
    document.head.appendChild(css);
    this.root.className = "m5";
    const fond = document.createElement("div");
    fond.className = "fond";
    this.sc.className = "sc";
    this.root.append(fond, this.sc);
    fond.appendChild(document.createElement("div")).className = "ciel";
    this.decor = new DecorMenu(fond);
    document.body.append(this.root);
    window.addEventListener("resize", () => this.echelle());
    window.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !this.root.classList.contains("on")) return;
      this.retour();
    });
    // réglages gardés : qualité, texte, astuces
    this.actions.qualite(PREFS.lire("econome", false));
    this.actions.texte(PREFS.lire("texte", 1));
    this.actions.astuces(PREFS.lire("astuces", true));
    reglerVibration(PREFS.lire("vibration", true));
  }

  /** Échelle de la scène (maquette 844 × 390) : elle remplit l'écran sans déborder. */
  private echelle(): void {
    const k = Math.min(window.innerWidth / 844, window.innerHeight / 390);
    this.sc.style.setProperty("zoom", String(Math.max(0.5, k)));
  }

  /** Sous-écran précédent (Échap, « Retour »). */
  private retour(): void {
    const e = this.ecran;
    if (e === "jouer" || e === "boutique" || e === "savoir" || e === "succes" || e === "admin") this.montrer("menu");
    else if (e === "campagne" || e === "campagne2" || e === "libre") this.montrer("jouer");
    else if (e === "regent") this.montrer(this.depart?.retour ?? "menu");
    else if (e === "credits") this.montrer("savoir");
    else if (e === "prm") this.montrer(this.retourPrm);
    else if (e === "conf") this.montrer("prm");
    else if (e === "accord") this.montrer("menu");
    else if (e === "bug") this.montrer(this.retourBug);
    else if (e === "pause") this.fermerParametres();
    else if (e === "menu") this.fermer();
  }

  // ----- ouverture -----

  ouvrir(): void {
    ouvrirSeul("menu");
    this.horloge.bloquer("menu", true);
    this.ouvert = true;
    this.montrer("menu");
    // statistiques : la question est posée une fois, au premier passage par le menu, dès qu'une adresse est réglée
    const st = this.actions.statistiques;
    if (st?.configure() && st.aDemander()) this.montrer("accord");
  }

  /**
   * Animation d'ouverture « éclipse douce » (Thomas, 2026-12-19 10 h 45, fil IDENTITÉ, réf. animation_ouverture_v4/seq2.js) :
   * logo centré ×1,12, une ombre bleu nuit glisse sur la lune (découpée au disque), MOON CROWN se révèle au même rythme,
   * puis le logo glisse à sa place et les boutons arrivent un par un. 6,6 s, seulement au lancement ; un toucher passe à la fin.
   */
  introOuverture(): void {
    const r = this.root;
    const g = r.querySelector<HTMLElement>(".gauche"), d = r.querySelector<HTMLElement>(".droite"), fond = r.querySelector<HTMLElement>(".fond");
    const img = g?.querySelector<HTMLElement>(".lunec"), h1 = g?.querySelector<HTMLElement>("h1"), st = g?.querySelector<HTMLElement>(".st");
    if (!g || !d || !fond || !img || !h1 || !st || !img.offsetWidth) return;
    this.decor.arrivee(); // D24 : les plans arrivent avec le menu, pas derrière le logo du studio
    const bas = Array.from(r.querySelectorAll<HTMLElement>(".ver, .bug"));
    const cl = (x: number) => Math.max(0, Math.min(1, x)), seg = (t: number, a: number, b: number) => cl((t - a) / (b - a));
    const eo = (x: number) => 1 - Math.pow(1 - x, 3), eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    // coordonnées locales (l'écran du menu peut être mis à l'échelle)
    const gr = g.getBoundingClientRect(), ech = gr.width / g.offsetWidth || 1;
    const iw = img.offsetWidth, ih = img.offsetHeight;
    const ix = img.offsetLeft, iy = img.offsetTop;
    const ov = document.createElement("div");
    const M = 4; // marge : couvre aussi le filet d'or au bord de la lune
    Object.assign(ov.style, { position: "absolute", left: `${ix - M}px`, top: `${iy - M}px`, width: `${iw + 2 * M}px`, height: `${ih + 2 * M}px`, borderRadius: "50%", overflow: "hidden", pointerEvents: "none" });
    const DD = iw * 1.22 * 1.8; // cœur plein plus grand que la lune : rien ne se devine à t = 0 (fil IDENTITÉ)
    const sh = document.createElement("div");
    Object.assign(sh.style, { position: "absolute", width: `${DD}px`, height: `${DD}px`, left: `${(iw + 2 * M) / 2 - DD / 2}px`, top: `${(ih + 2 * M) / 2 - DD / 2}px`, borderRadius: "50%", background: "linear-gradient(180deg,#111a38,#151f3e)" });
    sh.style.setProperty("mask-image", "radial-gradient(circle,#000 0,#000 56%,transparent 71%)");
    sh.style.setProperty("-webkit-mask-image", "radial-gradient(circle,#000 0,#000 56%,transparent 71%)");
    ov.appendChild(sh);
    g.appendChild(ov);
    const btns = Array.from(d.children) as HTMLElement[];
    const dx = (innerWidth / 2 - (gr.left + gr.width / 2)) / ech;
    const reveal = (el: HTMLElement, p: number, soft = 28) => {
      const a = p * (100 + soft) - soft;
      const m = `linear-gradient(90deg,#000 ${a}%,transparent ${a + soft}%)`;
      el.style.setProperty("mask-image", m);
      el.style.setProperty("-webkit-mask-image", m);
    };
    const A = 0.4, B = 2.8, FIN = 6.6;
    const dist = (DD + iw) / 2 + DD * 0.1;
    const rendu = (t: number) => {
      const e = eio(seg(t, A, B));
      sh.style.transform = `translateX(${e * dist * 1.05}px)`;
      img.style.filter = `drop-shadow(0 0 ${6 + 16 * e}px rgba(170,195,255,${0.35 * e}))`;
      reveal(h1, e);
      reveal(st, eio(seg(t, A + 0.25, B + 0.25)));
      const m = eio(seg(t, 4.3, 5.3));
      const hx = 50 - 26 * m;
      fond.style.background = `radial-gradient(circle at ${hx}% 38%,rgba(120,150,215,${0.3 * e}),rgba(60,85,150,${0.1 * e}) 22%,transparent 40%),linear-gradient(170deg,#0c1430,#1e2a4a)`;
      g.style.transform = `translateX(${dx * (1 - m)}px) scale(${1.12 - 0.12 * m})`;
      btns.forEach((b, i) => {
        const q = eo(seg(t, 4.9 + i * 0.07, 5.5 + i * 0.07));
        b.style.opacity = String(q);
        b.style.transform = `translateX(${(1 - q) * 14}px)`;
      });
      for (const b of bas) b.style.opacity = String(seg(t, 5.5, 6.0));
    };
    const finir = () => {
      fini = true;
      ov.remove();
      img.style.removeProperty("filter");
      for (const el of [g, fond, h1, st, ...btns, ...bas]) {
        el.style.removeProperty("transform");
        el.style.removeProperty("opacity");
        el.style.removeProperty("mask-image");
        el.style.removeProperty("-webkit-mask-image");
        el.style.removeProperty("background");
      }
      r.removeEventListener("pointerdown", toucher, true);
    };
    const toucher = (ev: Event) => { if (!fini) { ev.stopPropagation(); ev.preventDefault(); finir(); } };
    let fini = false;
    r.addEventListener("pointerdown", toucher, true);
    const t0 = performance.now();
    const pas = () => {
      if (fini) return;
      const t = (performance.now() - t0) / 1000;
      if (t >= FIN || !this.affiche || this.ecran !== "menu") return finir();
      rendu(t);
      requestAnimationFrame(pas);
    };
    rendu(0);
    requestAnimationFrame(pas);
  }

  /** Un écran du menu est affiché (menu principal, pause ou paramètres). */
  /** Bouton « Continuer » du menu principal (C242 : après une victoire, il mène à la mission suivante). */
  private continuerHtml(): string {
    const t = tr;
    const r = this.actions.resume();
    const chap = (m: number): string => { const c = chapitreDe(m); return `${t("Campagne")} ${c.campagne} · ${t("Chapitre")} ${c.chapitre}`; };
    const mis = (titre: string, sous: string, act: string, cls = "", chev = true) =>
      `<button class="mis ${cls}" data-a="${act}"><div class="num">${I.lune}</div><div class="txt"><b>${t(titre)}</b>${sous ? `<span>${sous}</span>` : ""}</div>${chev ? '<div class="chev">›</div>' : ""}</button>`;
    // C401 (Thomas, 2026-12-20 19 h 05) : une campagne contient des chapitres : « Campagne 1 · Chapitre 4 »
    if (r.finie && r.suivante) return mis("Continuer", chap(r.suivante), "suite");
    if (r.finie) return mis("Continuer", t("Partie terminée"), "", "ferme", false);
    return mis("Continuer", `${r.mode === "campagne" ? chap(r.mission) : t("Partie libre")} · ${esc(r.date)}`, "continuer");
  }

  /** Remet à jour « Continuer » quand la partie change derrière le menu (sauvegarde chargée après coup). */
  rafraichirContinuer(): void {
    if (!this.affiche || this.ecran !== "menu") return;
    const b = this.sc.querySelector<HTMLButtonElement>('.droite .mis[data-a="continuer"],.droite .mis[data-a="suite"],.droite .mis.ferme:first-child');
    if (!b) return;
    const d = document.createElement("div");
    d.innerHTML = this.continuerHtml();
    const nb = d.firstElementChild as HTMLButtonElement;
    // on garde le même bouton : l'animation d'ouverture du menu continue de l'afficher (sinon il restait invisible)
    b.className = nb.className;
    b.innerHTML = nb.innerHTML;
    b.dataset.a = nb.dataset.a ?? "";
    b.disabled = false;
    if (b.dataset.a === "continuer") b.onclick = () => this.fermer();
    else if (b.dataset.a === "suite") b.onclick = () => {
      const n = this.actions.resume().suivante;
      if (n) this.actions.nouvellePartie("campagne", n);
      this.fermer();
    };
  }

  get affiche(): boolean { return this.root.classList.contains("on"); }

  /**
   * D117 (Thomas, 2026-12-25 13 h 46 : le bouton « Revenir au bilan » restait affiché en retournant dans une partie) :
   * un seul bouton, montré seulement sur la carte d'une partie finie ; caché dès qu'un écran du menu s'ouvre.
   */
  private bilanBtn: HTMLButtonElement | null = null;
  private boutonBilan(voir: boolean): void {
    document.querySelectorAll(".bilanfin").forEach((x) => { if (x !== this.bilanBtn) x.remove(); });
    document.body.classList.toggle("regarde", voir && !!this.fin);
    if (!voir || !this.fin) { this.bilanBtn?.remove(); this.bilanBtn = null; return; }
    if (!this.bilanBtn) {
      const b = document.createElement("button");
      b.className = "bilanfin";
      b.textContent = tr("Revenir au bilan");
      b.onclick = () => { this.boutonBilan(false); this.root.classList.add("on"); this.montrer("fin"); };
      this.bilanBtn = b;
    }
    if (!this.bilanBtn.isConnected) document.body.appendChild(this.bilanBtn);
    // au-dessus de la barre d'objectif, qui occupe le bas de l'écran au téléphone
    const h = document.querySelector(".obj")?.getBoundingClientRect();
    this.bilanBtn.style.setProperty("--bas", `${h && h.height > 0 ? Math.round(innerHeight - h.top + 10) : 16}px`);
  }

  /** D118 : une nouvelle partie oublie tout de la fin de la précédente (bilan, bouton, options de victoire). */
  oublierFin(): void {
    this.fin = null;
    this.victoireOpts = {};
    this.boutonBilan(false);
  }

  /** D328 : le menu reste à l'écran pendant que la carte d'une autre île se prépare (plus d'écran de chargement). */
  garder = false;
  /** D328 : la nouvelle carte est prête : le menu s'efface en fondu. */
  fermerEnFondu(): void {
    this.garder = false;
    if (!this.affiche) return;
    this.root.style.transition = "opacity .45s ease";
    this.root.style.opacity = "0";
    setTimeout(() => { this.fermer(); this.root.style.opacity = ""; this.root.style.transition = ""; }, 460);
  }
  fermer(): void {
    if (this.garder) return;
    // D117 : de retour sur la carte d'une partie finie, le bouton du bilan revient ; sinon il n'existe pas
    this.boutonBilan(!!this.fin);
    this.ouvert = false;
    this.root.classList.remove("on");
    this.decor.montrer(false);
    this.horloge.bloquer("menu", false);
    this.horloge.bloquer("pause", false);
  }

  /** Pause (roue crantée du bandeau) : par-dessus la partie, le temps arrêté. */
  ouvrirMenuPartie(): void {
    ouvrirSeul("menu");
    this.horloge.bloquer("pause", true);
    this.montrer("pause");
  }

  ouvrirParametres(): void {
    this.retourPrm = this.ecran === "pause" ? "pause" : "menu";
    this.montrer("prm");
  }

  ouvrirCampagne(): void {
    this.montrer("campagne");
  }

  fermerParametres(): void {
    if (this.ouvert) return this.montrer("menu");
    this.root.classList.remove("on");
    this.horloge.bloquer("pause", false);
  }

  ouvrirDefaite(cause: "citadelle" | "peur" | "population" | "temps" | "faction" | "hiver" | "echeance", jour: number, victoire = false, etoiles = 0, texte?: string): void {
    this.horloge.bloquer("defaite", true);
    this.fin = { cause, jour, victoire, etoiles, ...(victoire ? this.victoireOpts : texte ? { texte } : {}) };
    this.victoireOpts = {};
    this.montrer("fin");
  }

  /** Victoire : texte propre à la mission, et bouton « Mission suivante » quand la campagne continue. */
  ouvrirVictoire(jour: number, etoiles = 0, o: { texte?: string; gravure?: string; suivante?: () => void; morts?: number; reference?: number } = {}): void {
    this.victoireOpts = o;
    this.ouvrirDefaite("temps", jour, true, etoiles);
  }

  // ----- dessin des écrans -----

  /** Paramètres > Jeu : statistiques oui / non, et le code joueur à donner à LTH Studio. */
  private statsHtml(choix: (cle: string, opts: [string, string, boolean, string?][]) => string): string {
    const st = this.actions.statistiques;
    if (!st?.configure()) return "";
    const oui = st.accord() === "yes";
    const t = (x: string) => esc(tr(x));
    let h = `<div class="ligne"><div class="nom">${t("Partager mes parties")}<small>${t("des chiffres anonymes pour améliorer le jeu")}</small></div>${choix("stats", [["1", "Oui", oui], ["0", "Non", !oui]])}</div>`;
    if (oui) h += `<div class="ligne"><div class="nom">${t("Votre code joueur")}</div><span class="code">${esc(st.code())}</span></div>`;
    return h;
  }

  private montrer(e: Ecran): void {
    this.boutonBilan(false);
    const avant = this.root.classList.contains("on") && !this.root.classList.contains("jeu") ? this.ecran : null;
    this.ecran = e;
    const jeu = e === "pause" || e === "fin" || ((e === "prm" || e === "conf") && this.retourPrm === "pause") || (e === "bug" && this.retourBug === "pause");
    this.root.classList.toggle("jeu", jeu);
    // D327 : le fond vert ne sert qu'à la Campagne 2 (sa carte, et le choix du régent ouvert depuis elle)
    const vert = e === "campagne2" || (e === "regent" && this.depart?.retour === "campagne2");
    this.root.classList.toggle("vert", vert);
    this.decor.teindre(vert ? "vert" : "nuit");
    // D24/D31 : le décor arrive plan par plan à l'ouverture, puis glisse d'un écran à l'autre (fondu, 18 px, 0,9 s)
    if (!jeu) {
      this.root.classList.add("on");
      this.decor.montrer(true);
      if (avant === null) this.decor.arrivee();
      else if (avant !== e) {
        this.decor.glisser(e === "menu" ? 0 : 0.08);
        this.sc.classList.remove("entre");
        void this.sc.offsetWidth;
        this.sc.classList.add("entre");
      }
    } else this.decor.montrer(false);
    this.root.classList.toggle("principal", e === "menu");
    this.root.classList.toggle("plein", e === "prm" || e === "conf");
    this.root.classList.add("on");
    this.echelle();
    this.sc.innerHTML = this.html(e);
    this.brancher(e);
    // illustrations en papier découpé qui apparaissent en goutte d'encre (fiche de mission, écran de victoire ; Thomas, 2026-12-19 15 h 25)
    this.sc.querySelectorAll<HTMLImageElement>(".fiche .illu img, .recit .grav img").forEach((im) => im.replaceWith(illustrationGoutte(im.src)));
    // pictos recentrés sur leur pastille (boîte réelle du dessin, comme la maquette)
    this.sc.querySelectorAll<SVGSVGElement>(".num svg,.mgrand svg,.og svg").forEach((v) => {
      try {
        const b = v.getBBox();
        if (!b.width) return;
        const m = Math.max(b.width, b.height) * 1.08;
        v.setAttribute("viewBox", `${b.x + b.width / 2 - m / 2} ${b.y + b.height / 2 - m / 2} ${m} ${m}`);
      } catch {
        /* svg pas encore dessiné */
      }
    });
  }

  /** Chapitres gagnés de la campagne 1. */
  private gagnees(): number {
    return PREFS.lire("campagne_gagnees", Number(localStorage.getItem("dm_campagne") ?? 0) || 0);
  }

  /** Partie libre : après les cinq chapitres de La Lune Noire (D40) ; toujours ouverte dans l'atelier et en mode admin. */
  private libreOuverte(): boolean {
    return __ATELIER__ || adminActif() || this.gagnees() >= MISSIONS.length;
  }

  /**
   * D232 (Thomas, 2026-12-27 18 h 18) : choix du régent au départ d'une partie libre, et d'un chapitre dès le deuxième
   * essai. Thomas, 18 h 23 : « Pour l'instant mets les régents en jeu, on verra comment les gagner plus tard. » :
   * page ouverte à tous, les cinq régents ouverts, sans condition.
   */
  private lancer(mode: "campagne" | "libre", mission: number, graine?: number): void {
    const essais = PREFS.lire<number[]>("essais_chapitres", []);
    const deja = mode === "campagne" && essais.includes(mission);
    if (mode === "campagne" && !deja) PREFS.ecrire("essais_chapitres", [...essais, mission]);
    if (mode === "libre" || deja) {
      this.depart = { mode, mission, graine, retour: this.ecran };
      this.regentVu = "gouverneur";
      this.montrer("regent");
      return;
    }
    this.actions.nouvellePartie(mode, mission, graine);
    this.fermer();
  }

  /** Boutique fermée aux joueurs tant qu'elle ne vend rien (D40). */
  private boutiqueOuverte(): boolean {
    return __ATELIER__ || adminActif();
  }

  private html(e: Ecran): string {
    const t = (s: string) => esc(tr(s));
    // C161 (Thomas, 2026-12-18) : un seul retour pour les écrans plein écran, le bouton rond de la carte de campagne,
    // en haut à gauche ; dans les cadres, « ‹ Retour » en bas à gauche ; les paramètres gardent leur croix
    const retour = `<div class="titrecamp"><button class="dos" data-a="retour" aria-label="${t("Retour")}">‹</button></div>`;
    const mis = (ic: string, titre: string, sous: string, act: string, cls = "", chev = true) =>
      `<button class="mis ${cls}" data-a="${act}"><div class="num">${ic}</div><div class="txt"><b>${t(titre)}</b>${sous ? `<span>${sous}</span>` : ""}</div>${chev ? '<div class="chev">›</div>' : ""}</button>`;
    const gagnees = this.gagnees();
    if (e === "accord") {
      return `<div class="conf panel accord"><h2>${t("Aider à améliorer le jeu ?")}</h2>
<p>${t("Moon Crown peut envoyer à LTH Studio quelques chiffres sur vos parties : chapitres joués, victoires, défaites et choix des événements.")} ${t("Ils servent aussi à situer votre niveau parmi les joueurs, sans dire qui vous êtes.")}</p>
<p>${t("Un numéro tiré au hasard remplace votre nom. Aucune adresse, aucun contact, aucune publicité.")}</p>
<p class="peu">${t("Vous pourrez changer d'avis à tout moment dans Paramètres > Jeu.")}</p>
<div class="rang"><button class="btn sec" data-a="accordnon">${t("Non merci")}</button><button class="btn" data-a="accordoui">${t("Oui, j'accepte")}</button></div></div>`;
    }
    if (e === "bug") return bugHtml(this.bugEnvoye);
    if (e === "menu") {
      return `<div class="gauche"><img class="lunec" alt="" src="${__LUNE_COURONNE__}"><h1>MOON CROWN</h1><div class="st">LTH Studio</div></div>
<div class="droite">
 ${this.continuerHtml()}
 ${mis(I.tour, "Nouvelle partie", "", "jouer")}
 ${this.boutiqueOuverte() ? `<button class="mis boutique" data-a="boutique"><div class="num">${I.diamant}</div><div class="txt"><b>${t("Boutique")}</b></div></button>` : `<button class="mis avenir" disabled><div class="num">${I.diamant}</div><div class="txt"><b>${t("Boutique")}</b></div><div class="av">${t("à venir")}</div></button>`}
 <div class="deux">${mis(I.livre, "Encyclopédie", `<i class="soon">${t("bientôt")}</i>`, "", "ferme", false)}${mis(I.coupe, "Succès", "", "succes", "", false)}</div>
 <div class="pied"><button class="mis" data-a="prm"><div class="num">${I.roue}</div>${t("Paramètres")}</button><button class="mis" data-a="savoir"><div class="num">${I.info}</div>${t("En savoir plus")}</button></div>
</div>${this.actions.signaler?.possible() ? `<button class="bug" data-a="bug">${ICONE_BUG}${t("Signaler un bug")}</button>` : `<a class="bug" target="_blank" rel="noopener" href="https://github.com/thomasadietrich-lithem/dark-moon/issues/new?title=${encodeURIComponent("Bug " + __VERSION__)}&body=${encodeURIComponent("Version " + __VERSION__ + "\n\nCe qui s'est passé :\n\nCe que j'attendais :\n")}">${ICONE_BUG}${t("Signaler un bug")}</a>`}<div class="ver">${t("version")} ${esc(__VERSION__)}</div>${adminActif() ? `<button class="badmin" data-a="admin">${t("Mode admin")}</button>` : ""}`;
    }
    if (e === "admin") return adminHtml(this.vueAdmin, Date.now(), t, getLang());
    if (e === "jouer") {
      // Thomas (2026-12-20 18 h 51) : la partie libre s'ouvre une fois la campagne La Lune Noire finie (5 missions) ;
      // l'atelier la garde ouverte pour essayer les graines
      // D40 (Thomas, 2026-12-23 21 h 18) : verrou remis ; le mode admin passe outre
      const libreOuverte = this.libreOuverte();
      // D34, D35, D39 (Thomas, 2026-12-23 21 h 31, version B « avec les titres ») : campagne coupée en 3 lignes, partie libre en grande carte
      const boutique = this.boutiqueOuverte();
      const DIA = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffd678" stroke-width="2"><path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M12 20 9 9l3-5 3 5z"/></svg>`;
      const CAD = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffd678" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
      const fermee = (n: number, g: string) =>
        `<div class="ligne lock"><div class="im"><img src="${gravure(g)}" alt=""><div class="cad">${CAD}</div></div><div class="t"><small>${t("Campagne")} ${n}</small><b>${t("Bientôt")}</b></div>${boutique ? `<button class="bq2" data-a="boutique">${DIA} ${t("Boutique")}</button>` : `<div class="bq2 off">${t("Bientôt")}</div>`}</div>`;
      const libre = libreOuverte
        ? `<div class="c"><div class="ill"><img src="${gravure("arrivee")}" alt=""></div><div class="txt"><b>${t("Terres sauvages")}</b><div class="orn"></div><span>${t("Trois nouvelles parties chaque jour.")}</span></div><button class="px" data-a="jour">${t("Jouer")}</button></div>`
        : `<div class="c lockc"><div class="ill"><img src="${gravure("arrivee")}" alt=""><div class="cad big">${CAD}</div></div><div class="txt"><b>${t("Terres sauvages")}</b><div class="orn"></div></div><div class="px off">${t("Se débloque à la fin de la campagne 1")}</div></div>`;
      return `${retour}<div class="haut kick">${t("Nouvelle partie")}</div>
<div class="bq jj"><div class="col s"><h4>${t("Campagne")}</h4><div class="split">
<div class="ligne"><div class="im"><img src="${gravure("amb_pleinelune")}" alt=""></div><div class="t"><small>${t("Campagne")} 1</small><b>${t("La Lune Noire")}</b><i>${Math.min(5, gagnees)} / 5 ${t("chapitres")}</i></div><button class="go" data-a="campagne">${t("Jouer")}</button></div>
${ILES_PRESENTES && (__ATELIER__ || adminActif()) ? ligneCampagne2(gravure) : fermee(2, "guetteur")}${fermee(3, "ecarlate")}
</div></div><div class="col l"><h4>${t("Partie libre")}</h4>${libre}</div></div>`;
    }
    if (e === "regent") return choixRegentHtml(this.regentVu, tr, profilSucces());
    if (e === "boutique") {
      // D26/D32 (Thomas, 2026-12-23 20 h 57) : Pass à 5 puces ; campagnes 2 et 3 sans titre de campagne ni description pour l'instant ;
      // régents « Bientôt » ; le mode Infini ne se vend plus seul. Aucun achat réel.
      // D38 : en attendant les portraits, 5 pastilles de parchemin avec une tête en silhouette (3 puis 2).
      const tete = (id: string) => `<i data-r="${id}" role="button"><svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7" fill="#2a2433"/><path d="M6 40c1-10 7-15 14-15s13 5 14 15z" fill="#2a2433"/></svg></i>`;
      // D223 (Thomas, 2026-12-27 17 h 48, maquette menus/packs_v1/packs_v8.cjs) : Season Pass de cette saison, packs à
      // titre court et quatre lignes à picto (jamais « nouveau biome » : ce n'est que du décor), « 5 nouveaux régents. »
      // D231 : toucher une tête du pack de régents ouvre leur fiche (ouvrirFicheRegent).
      const ligne = (picto: string, haut: string, bas = "") =>
        `<div class="nv">${picto}<div>${bas ? `<em>${t(haut)}</em>${bas}` : t(haut)}</div></div>`;
      const pack = (cat: string, g: string, titre: string, decors: string[], nouveau: string, quoi: string, picto: string) =>
        `<div class="c"><div class="ill pk"><div class="cat">${t(cat)}</div><img src="${gravure(g)}" alt=""></div><div class="txt"><b>${t(titre)}</b>` +
        ligne(PICTO_CHAPITRES, "10 chapitres") +
        ligne(PICTO_CARTES, `${t("2 cartes")} · ${t("8 variantes")}`) +
        ligne(PICTO_DECOR, "Nouveau décor", `<div class="pal">${decors.map((d) => `<i style="background-image:url(${__DECORS_PACKS__[d]})"></i>`).join("")}</div>`) +
        ligne(picto, nouveau, t(quoi)) +
        `</div><button class="px" data-a="acheter">1,99 €</button></div>`;
      return `${retour}<div class="haut kick">${t("Boutique")}</div><button class="restaurer" data-a="restaurer">${t("Restaurer mes achats")}</button>
<div class="bq"><div class="pass"><div class="tag">${t("Meilleure offre")}</div><img class="lune" alt="" src="${__LUNE_COURONNE__}"><b>Season Pass</b>
<ul><li>${t("Campagne 2")}</li><li>${t("Campagne 3")}</li><li>${t("Régents, dès leur sortie")}</li><li>${t("Mode Infini")}</li></ul>
<button class="btnor" data-a="acheter">4,99 €</button><div class="note">${t("Achat unique · sans abonnement")}</div></div>
${pack("Campagne 2", "guetteur", "Le mal des ardents", ["cendre", "tourbe"], "Nouvelle ressource", "Mandragore", PICTO_MANDRAGORE)}${pack("Campagne 3", "ecarlate", "L’armée du duc", ["bruyere", "marais"], "Nouvelle unité", "Archers", PICTO_ARCHERS)}<div class="c bientot"><div class="ill regs">${PACK_REGENTS.slice(0, 3).map((r) => tete(r.id)).join("")}<span style="flex-basis:100%;height:0"></span>${PACK_REGENTS.slice(3).map((r) => tete(r.id)).join("")}<div class="cat">${t("Régents")}</div></div><div class="txt"><b>${t("Pack de régents")}</b><span>${t("5 nouveaux régents.")}</span></div><div class="inc">${t("à essayer dans les parties du jour")}</div><button class="px" data-a="acheter">${t("Bientôt")} · 1,99 €</button></div>
<div class="bqpied">${t("Tout est compris dans le Season Pass · le mode Infini n'existe que dans le Season Pass · sans publicité")}</div></div>`;
    }
    if (e === "succes") return menuSuccesHtml(profilSucces(), this.familleVue);
    if (e === "libre") return libreHtml(partiesDuJour(Date.now()), this.jourVue, Date.now(), t, gravure, PREFS.lire<Record<string, number>>("etoiles", {}), __ATELIER__);
    if (e === "campagne2") return campagne2Html(gravure, CAD, adminActif());
    if (e === "campagne") {
      const cours = Math.min(gagnees, MISSIONS.length - 1);
      if (this.missionVue < 0) this.missionVue = Math.min(cours, ECRITES - 1);
      const v = this.missionVue;
      const etoiles = PREFS.lire<Record<string, number>>("etoiles", {});
      let svg = `<image href="${CAMPAGNE[Math.min(gagnees, 5)] ?? ""}" x="14" y="58" width="560" height="322"/>`;
      // la région de chaque mission se touche aussi ; celle de la mission choisie s'entoure d'un liseré doré qui brille
      ZONES.forEach((d, i) => { if (i < MISSIONS.length) svg += `<path class="zone${i === v ? " zsel" : ""}" data-m="${i}" transform="translate(14 58)" d="${d}"/>`; });
      for (let i = 1; i < MISSIONS.length; i++) {
        const a = MISSIONS[i - 1], b = MISSIONS[i];
        const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.25, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.25;
        svg += `<path class="chemin${i > gagnees ? " ferme" : ""}" d="M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}"/>`;
      }
      MISSIONS.forEach((m, i) => {
        const ouverte = i < ECRITES && i <= gagnees;
        const cls = i < gagnees ? "ok" : ouverte ? "cours" : "verr";
        const contenu = ouverte || i < gagnees ? `<text y="5.3">${i + 1}</text>` : CAD; // chiffres centrés dans leur rond (Thomas, 2026-12-20)
        svg += `<g class="noeud ${cls}${i === v ? " sel" : ""}" data-m="${i}" transform="translate(${m.x} ${m.y})"><circle r="${cls === "cours" ? 19 : cls === "ok" ? 17 : 15}"/>${contenu}</g><text class="nomz${ouverte || i < gagnees ? "" : " sombre"}" x="${m.x}" y="${m.ny}">${t(m.nom)}</text>`;
      });
      const m = MISSIONS[v];
      const ouverte = v < ECRITES && v <= gagnees;
      const n = etoiles[`s0${v + 1}`] ?? 0;
      const res = n > 0 ? `<span class="et">${"★".repeat(n)}${"☆".repeat(5 - n)}</span>` : `<span class="pas">${t(ouverte ? "pas encore joué" : "verrouillé")}</span>`;
      return `<div class="titrecamp"><button class="dos" data-a="retour">‹</button><div><div class="t1">${t("La Lune Noire")}</div><div class="t2">${t("Campagne")} 1 · ${t("Les Marches de brume")}</div></div></div>
<div class="camp"><svg class="carte" width="844" height="390" viewBox="0 0 844 390">${svg}</svg></div>
<div class="fiche panel"><div class="illu"><img src="${gravure(m.grav)}" alt=""></div><div class="fc"><div class="kick">${t("Chapitre")} ${v + 1}</div><b>${t(m.nom)}</b><div class="desc">${t(m.txt)}</div>${ficheCarte(v + 1, t)}<div class="mres">${t("Votre meilleur résultat :")} ${res}</div>${ouverte ? `<button class="btn" data-a="mission">${t("Jouer")}</button>` : `<div class="verrou"><svg width="18" height="20" viewBox="-6 -6 12 14">${CAD}</svg><span>${v < ECRITES ? t("Terminez d'abord le chapitre {n}").replace("{n}", String(v)) : t("Bientôt disponible")}</span></div>`}</div></div>`;
    }
    if (e === "savoir") {
      // D34 : grande carte du jeu à gauche, liens à droite ; D157 (Thomas, 26/12) : bouton « Mode admin » ; À RETIRER avant Google Play (visible par tous sur la page publique)
      const l = (ic: string, b: string, sous: string, u: string, act: string, off = false) =>
        `<button class="l${off ? " off" : ""}"${act ? ` data-a="${act}"` : " disabled"}><div class="num">${ic}</div><div class="t"><b>${t(b)}</b>${sous ? `<small>${sous}</small>` : ""}</div><u>${t(u)}</u></button>`;
      return `${retour}<div class="haut kick">${t("En savoir plus")}</div><div class="sp"><div class="g"><img src="${__LUNE_COURONNE__}" alt=""><b>MOON CROWN</b><div class="vadmin">LTH Studio · ${t("version")} ${esc(__VERSION__)}</div><button class="btn" data-a="partager">${t("Partager le jeu")}</button><button class="btn" data-a="adminon">${t("Mode admin")}</button></div><div class="d">
${l(I.livre, "Crédits", t("équipe, polices, sons et musiques libres"), "Voir", "credits")}
${l(I.coeur, "Devenir mécène", "", "Bientôt", "", true)}
${l(I.etoile, "Laisser un avis", "", "Bientôt", "", true)}</div></div>`;
    }
    if (e === "credits") {
      // D34 : mêmes textes, rangés en 5 lignes (le nom à gauche, le détail à droite)
      const corps = (x: string, maj = false) => { const v = tr(x); const k = v.indexOf(":"); const r = (k < 0 ? v : v.slice(k + 1)).trim(); return esc(maj ? r.charAt(0).toUpperCase() + r.slice(1) : r); };
      const lignes: [string, string][] = [
        [t("Jeu"), `Moon Crown, LTH Studio. ${t("Conception : Thomas. Code, cartes et textes : Thomas avec Claude.")}`],
        [t("Illustrations"), corps("Illustrations des événements : images créées avec une IA (Gemini), retravaillées pour le jeu.", true)],
        [t("Polices"), corps("Polices : IM Fell English (Igino Marini) et Cormorant Garamond, licence SIL OFL.")],
        [t("Musiques"), corps("Musiques : OB-LIX (Island of the Lost) et KonstantinPazuzuStudio (Horror Piano), Pixabay.")],
        [t("Sons"), corps("Sons : enregistrements libres CC0 (OpenGameArt, Kenney, BigSoundBank) ; cor « Horn 2 », Pixabay.", true)],
      ];
      return `${retour}<div class="haut kick">${t("Crédits")}</div><div class="cr panel">${lignes.map(([a, b]) => `<div><em>${a}</em><span>${b}</span></div>`).join("")}</div>`;
    }
    if (e === "pause") {
      const r = this.actions.resume();
      return `<div class="pz panel"><h2 class="titreor">${t("PAUSE")}</h2><div class="date">${esc(r.date)}</div>
${mis(I.lune, "Reprendre", "", "reprendre", "prim", false)}
${mis(I.refaire, "Recommencer", "", "recommencer", "", false)}
${mis(I.roue, "Paramètres", "", "prm")}
${mis(I.porte, "Sauvegarder et quitter", "", "quitter", "", false)}${this.actions.signaler?.possible() ? `<button class="bugp" data-a="bug">${ICONE_BUG}${t("Signaler un bug")}</button>` : ""}</div>`;
    }
    if (e === "prm" || e === "conf") {
      const og = (i: number, ic: string, nom: string) => `<button class="og${this.ongletPrm === i ? " on" : ""}" data-og="${i}"><div class="num">${ic}</div>${t(nom)}</button>`;
      const choix = (cle: string, opts: [string, string, boolean, string?][]) =>
        `<div class="choix">${opts.map(([v, lib, on, s]) => `<button class="ch${on ? " on" : ""}" data-ch="${cle}" data-v="${v}">${t(lib)}${s ? `<small>${t(s)}</small>` : ""}</button>`).join("")}</div>`;
      const cur = (cle: string, nom: string, ic: string) => {
        const pos = PREFS.lire<number>(cle, cle === "son_musique" ? 3 : 10) * 10;
        // C162 (Thomas, 2026-12-18) : curseur à « petits picots », 10 crans pleins jusqu'au niveau
        let c = "";
        for (let i = 1; i <= 10; i++) c += `<i${i * 10 > pos ? ' class="o"' : ""}></i>`;
        const on = PREFS.lire<boolean>(cle + "_on", true);
        return `<div class="ligne"><div class="nom ic">${ic}${t(nom)}</div><div class="vol${on ? "" : " off"}" data-vol="${cle}"><button class="cb${on ? " on" : ""}" data-cb="${cle}" aria-label="${t("Activer")}">${on ? "✓" : ""}</button><button class="pm" data-pm="-1">−</button><div class="cur" data-cur="${cle}">${c}</div><button class="pm" data-pm="1">+</button></div></div>`;
      };
      let c = "";
      if (this.ongletPrm === 0)
        c = `<h3>${t("Son")}</h3>${cur("son_general", "Général", I.hp)}${cur("son_musique", "Musique", I.note)}${cur("son_bruitages", "Bruitages", I.cloche)}${peutVibrer() ? `<div class="ligne"><div class="nom">${t("Vibration")}<small>${t("au toucher")}</small></div>${choix("vibration", [["1", "Oui", PREFS.lire("vibration", true)], ["0", "Non", !PREFS.lire("vibration", true)]])}</div>` : ""}`;
      else if (this.ongletPrm === 1) {
        const eco = PREFS.lire("econome", false);
        const grand = PREFS.lire("texte", 1) > 1;
        c = `<h3>${t("Affichage")}</h3>
<div class="ligne"><div class="nom">${t("Météo")}<small>${t("pluie, neige, brouillard")}</small></div>${choix("meteo", [["1", "Oui", this.map.options.meteo], ["0", "Non", !this.map.options.meteo]])}</div>
<div class="ligne"><div class="nom">${t("Qualité visuelle")}</div>${choix("econome", [["0", "Maximale", !eco], ["1", "Économique", eco]])}</div>
<div class="ligne"><div class="nom">${t("Taille du texte")}</div>${choix("texte", [["1", "Normale", !grand], ["1.15", "Grande", grand]])}</div>`;
      } else if (this.ongletPrm === 3)
        // C438 (Thomas, 2026-12-21 9 h 12) : la langue a son propre onglet
        c = `<h3>${t("Langue")}</h3>
<div class="ligne"><div class="nom">${t("Langue du jeu")}</div>${choix("langue", [["fr", "Français", getLang() === "fr"], ["en", "English", getLang() === "en"]])}</div>`;
      else
        c = `<h3>${t("Jeu")}</h3>
<div class="ligne"><div class="nom">${t("Astuces")}<small>${t("bulles d'aide")}</small></div>${choix("astuces", [["1", "Oui", PREFS.lire("astuces", true)], ["0", "Non", !PREFS.lire("astuces", true)]])}</div>${this.statsHtml(choix)}
<div class="ligne" style="margin-top:auto;border-top:1px solid rgba(225,210,175,.15);padding-top:12px"><div class="nom" style="flex:1;width:auto">${t("Effacer la progression")}<small>${t("campagne, étoiles et succès")}</small></div><button class="btn danger" data-a="effacer">${t("Effacer…")}</button></div>`;
      const prm = `${retour}<div class="haut kick">${t("Paramètres")}</div><div class="prm panel"><div class="onglets">${og(0, I.hp, "Son")}${og(1, I.oeil, "Affichage")}${og(3, I.globe, "Langue")}${og(2, I.manette, "Jeu")}</div><div class="contenu">${c}</div>${e === "conf" ? '<div class="voile"></div>' : ""}</div>`;
      if (e === "prm") return prm;
      return `${prm}<div class="conf panel"><div class="etapes"><span>1 · ${t("Effacer…")}</span><span class="on">2 · ${t("Confirmer")}</span></div><h2>${t("Effacer toute la progression ?")}</h2>
<p>${t("Chapitres, étoiles et succès seront perdus. On ne pourra pas revenir en arrière.")}</p>
<div class="rang"><button class="btn sec" data-a="retour">${t("Annuler")}</button><button class="btn dangerfort" data-a="effacerok">${t("Oui, tout effacer")}</button></div></div>`;
    }
    // fin de partie
    const f = this.fin!;
    const s = this.actions.stats();
    const CAUSES: Record<string, string> = {
      citadelle: "La citadelle est tombée. Les ennemis ont abattu ses murs, et le royaume s'est éteint avec elle.",
      peur: "La peur a submergé le royaume.",
      population: "Le dernier habitant est mort. La citadelle n'est plus qu'une ruine vide.",
      faction: "Une faction a pris tout le pouvoir. Elle vous a chassé de la citadelle.",
      echeance: "L'objectif n'a pas été rempli à temps.",
      hiver: "L'hiver est arrivé sur des greniers vides. Vous n'aviez pas rentré assez de nourriture, et le duc vous a rappelé.",
    };
    const cause = f.victoire ? f.texte ?? "Chapitre accompli." : f.texte ?? CAUSES[f.cause] ?? CAUSES.echeance;
    let et = "";
    if (f.victoire && f.etoiles > 0) {
      et = `<div class="etoiles${f.etoiles >= 3 ? "" : " arg"}">`;
      // C210 (Thomas, 2026-12-19 10 h 58) : les étoiles vides n'apparaissent qu'après la dernière étoile pleine (pas de spoil)
      const apres = 0.35 + f.etoiles * 0.28 + 0.25;
      for (let i = 0; i < 5; i++) et += i < f.etoiles
        ? `<span class="on" style="animation-delay:${(0.35 + i * 0.28).toFixed(2)}s">★</span>`
        : `<span class="vide" style="animation-delay:${apres.toFixed(2)}s">★</span>`;
      et += "</div>";
      // C283, D412 : cinq villageois morts coûtent une étoile ; C306 (Thomas, 2026-12-19 19 h 24) : sans phrase d'explication
    }
    const avis = `<div class="avis"><span class="lab">${t("Votre avis")}</span><span class="note n1">${[1, 2, 3, 4, 5].map((n) => `<button data-n="${n}" aria-label="${n}">★</button>`).join("")}</span><span class="sepv"></span><button class="plume" data-plume>${PLUME}<span>${t("Écrire un commentaire")}</span></button></div>`;
    return `<div class="fin parch pf${f.victoire ? "" : " def"}">${ongletsHtml(!!s.partie.morale)}<div class="tet"><h2>${t(f.victoire ? "VICTOIRE" : "DÉFAITE")}</h2>${et}</div>${f.victoire && f.gravure ? `<div class="recit"><div class="grav"><img src="${f.gravure}" alt=""></div><div class="cause">${t(cause)}</div></div>` : `<div class="cause">${t(cause)}</div>${f.victoire ? "" : analyseHtml(this.actions.defaite(f.cause))}`}
<div class="fb"><div class="fbh"><span class="lab">${t("Votre avis sur ce scénario")}</span><span class="note">${[1, 2, 3, 4, 5].map((n) => `<button data-n="${n}" aria-label="${n}">★</button>`).join("")}</span></div><textarea class="com" maxlength="500" placeholder="${t("Écrire ici")}"></textarea><div class="fbb"><button class="btn sec" data-fbretour>${t("Retour")}</button><button class="btn" data-fbenvoi>${t("Envoyer mon avis")}</button></div></div>
${milieuHtml(chiffresHtml(s.partie), jaugeFinHtml(s.partie.morale), placesHtml(s.succes), avis)}
${choixFinHtml(s.partie.morale)}
${statsFinHtml(s.partie, f.victoire ? null : f.cause)}
<div class="act">${f.suivante ? `<button class="btn" data-a="suivante">${t("Chapitre suivant")}</button>` : ""}<button class="btn${f.suivante ? " sec" : ""}" data-a="rejouer">${t("Rejouer")}</button><button class="btn sec" data-a="voircarte">${t("Voir la carte")}</button><button class="btn sec verrou" disabled title="${t("Bientôt")}">${CADENAS}${t("Mode sans fin")}</button><button class="btn sec" data-a="principal">${t("Menu principal")}</button></div></div>`;
  }

  /** Actions des boutons de l'écran affiché. */
  private brancher(e: Ecran): void {
    const sc = this.sc;
    const finDePartie = () => {
      this.horloge.bloquer("defaite", false);
      this.horloge.enPause = false;
    };
    const A: Record<string, () => void> = {
      retour: () => this.retour(),
      continuer: () => this.fermer(),
      bug: () => ((this.retourBug = this.ecran), (this.bugEnvoye = false), this.montrer("bug")),
      // C242 : mission gagnée, « Continuer » lance la suivante
      suite: () => {
        const n = this.actions.resume().suivante;
        if (n) this.actions.nouvellePartie("campagne", n);
        this.fermer();
      },
      jouer: () => this.montrer("jouer"),
      boutique: () => this.montrer("boutique"),
      savoir: () => this.montrer("savoir"),
      succes: () => this.montrer("succes"),
      credits: () => this.montrer("credits"),
      admin: () => ((this.vueAdmin = ""), this.montrer("admin")),
      adminon: () => (reglerAdmin(true), (this.vueAdmin = ""), this.montrer("admin")),
      adminquitter: () => (reglerAdmin(false), this.montrer("menu")),
      prm: () => this.ouvrirParametres(),
      campagne2: () => this.montrer("campagne2"),
      ...actionsCampagne2((m) => this.lancer("campagne", m)),
      campagne: () => ((this.missionVue = -1), this.montrer("campagne")),
      // fil MODE LIBRE (Thomas, 2026-12-20) : la partie libre se lance par sa graine (même graine, même partie)
      libre: () => {
        const g = normaliserGraine(Number(this.sc.querySelector<HTMLInputElement>("#m5graine")?.value));
        PREFS.ecrire("graine", g);
        this.lancer("libre", 1, g);
      },
      // parties du jour (Thomas, 2026-12-21) : l'écran « Terres sauvages », puis la partie choisie
      jour: () => ((this.jourVue = -1), this.montrer("libre")),
      jourjouer: () => {
        const p = partiesDuJour(Date.now())[this.jourVue];
        if (!p) return;
        this.lancer("libre", 1, p.graine);
      },
      graine: () => {
        const i = this.sc.querySelector<HTMLInputElement>("#m5graine");
        if (!i) return;
        i.value = String(autreGraine(this.vueAdmin, Date.now(), Number(i.value)));
        i.dispatchEvent(new Event("input"));
      },
      mission: () => this.lancer("campagne", this.missionVue + 1),
      regentjouer: () => {
        const d = this.depart;
        if (!d || verrouDe(this.regentVu, profilSucces())) return;
        this.depart = null;
        this.actions.nouvellePartie(d.mode, d.mission, d.graine, this.regentVu);
        this.fermer();
      },
      regentsucces: () => {
        const v = verrouDe(this.regentVu, profilSucces());
        if (v) ouvrirSucces(sc, profilSucces(), v.succes);
      },
      acheter: () => this.actions.toast(tr("La boutique ouvrira bientôt : aucun achat pour l'instant.")),
      restaurer: () => this.actions.toast(tr("La boutique ouvrira bientôt : aucun achat pour l'instant.")),
      bientot: () => this.actions.toast(tr("Bientôt")),
      partager: () => {
        const url = location.href.split("#")[0];
        const nav = navigator as Navigator & { share?: (d: { title: string; url: string }) => Promise<void> };
        if (nav.share) nav.share({ title: "Moon Crown", url }).catch(() => undefined);
        else navigator.clipboard?.writeText(url).then(() => this.actions.toast(tr("Lien copié."))).catch(() => undefined);
      },
      reprendre: () => this.fermerParametres(),
      recommencer: () => {
        // avec confirmation (maquette 06)
        if (!confirmerDeuxFois(sc.querySelector<HTMLElement>('[data-a="recommencer"] b'), tr("Toucher encore pour recommencer"))) return;
        this.actions.nouvellePartie();
        this.fermerParametres();
      },
      quitter: () => {
        this.actions.sauver();
        this.horloge.bloquer("pause", false);
        this.ouvrir();
      },
      effacer: () => this.montrer("conf"),
      accordoui: () => (this.actions.statistiques?.choisir("yes", true), this.montrer("menu")),
      accordnon: () => (this.actions.statistiques?.choisir("no", true), this.montrer("menu")),
      effacerok: () => {
        for (const k of ["dm_campagne", "dm_campagne2", "dm_c2_gagnees", "dm_campagne_gagnees", "dm_etoiles"]) localStorage.removeItem(k);
        this.actions.toast(tr("Progression effacée."));
        this.montrer("prm");
      },
      suivante: () => {
        const f = this.fin?.suivante;
        this.fin = null;
        finDePartie();
        this.root.classList.remove("on");
        f?.();
      },
      rejouer: () => {
        this.fin = null;
        finDePartie();
        this.actions.nouvellePartie();
        this.root.classList.remove("on");
      },
      // C517 (Thomas, 2026-12-21 21 h 56) : « Voir la carte » cache le bilan, le temps reste arrêté ; un bouton le rouvre
      voircarte: () => {
        this.root.classList.remove("on");
        this.boutonBilan(true);
      },
      principal: () => {
        this.fin = null;
        finDePartie();
        this.actions.nouvellePartie();
        this.ouvrir();
      },
    };
    sc.querySelectorAll<HTMLElement>("[data-a]").forEach((b) => {
      const f = A[b.dataset.a ?? ""];
      if (f) b.onclick = f;
    });
    if (e === "regent")
      sc.querySelectorAll<HTMLElement>(".rc [data-r]").forEach((b) => (b.onclick = () => { this.regentVu = (b.dataset.r ?? "gouverneur") as RegentId; this.montrer("regent"); }));
    sc.querySelector<HTMLElement>(".rc.plus .r.s")?.scrollIntoView({ block: "nearest" });
    if (e === "boutique")
      sc.querySelectorAll<HTMLElement>(".regs [data-r]").forEach((b) => (b.onclick = () => ouvrirFicheRegent(sc, b.dataset.r ?? "", A.acheter)));
    if (e === "bug")
      brancherBug(sc, (texte) => {
        this.actions.signaler?.bug(texte, this.retourBug === "pause" ? "partie" : "menu");
        this.bugEnvoye = true;
        this.montrer("bug");
      });
    if (e === "fin") {
      // C391 / C399 (Thomas, 2026-12-20 18 h 55) : l'avis s'ouvre dans un encart à la place des chiffres, avec « Retour »
      // et « Envoyer mon avis » ; une fois envoyé, la ligne du bas le dit. Gardé sur l'appareil (clé dm_avis).
      const r = this.actions.resume();
      const cle = `${r.mode}_${r.mission}`;
      const lire = (): Record<string, { note?: number; com?: string; envoye?: boolean }> => { try { return JSON.parse(localStorage.getItem("dm_avis") ?? "{}"); } catch { return {}; } };
      const ecrire = (v: { note?: number; com?: string; envoye?: boolean }) => { const a = lire(); a[cle] = { ...a[cle], ...v }; try { localStorage.setItem("dm_avis", JSON.stringify(a)); } catch { /* stockage plein */ } };
      const fin = sc.querySelector<HTMLElement>(".fin");
      if (fin) {
        hydrater(fin);
        brancherStats(fin, this.actions.stats().partie, this.fin!.victoire ? null : this.fin!.cause);
        brancherSucces(fin, this.actions.stats().succes);
      }
      // C406 (Thomas, 2026-12-20 19 h 32) : les étoiles d'avis dès l'écran de fin ; la plume ouvre le commentaire, étoiles rappelées
      const et = Array.from(sc.querySelectorAll<HTMLButtonElement>(".fb .note button"));
      const et1 = Array.from(sc.querySelectorAll<HTMLButtonElement>(".avis .note button"));
      const envoi = sc.querySelector<HTMLButtonElement>("[data-fbenvoi]");
      const plume = sc.querySelector<HTMLElement>("[data-plume]");
      let note = lire()[cle]?.note ?? 0;
      const peindre = () => { [et, et1].forEach((l) => l.forEach((b, i) => b.classList.toggle("on", i < note))); if (envoi) envoi.disabled = note === 0; };
      const etat = () => {
        const fait = !!lire()[cle]?.envoye;
        plume?.classList.toggle("fait", fait);
        const sp = plume?.querySelector("span");
        if (sp) sp.textContent = lire()[cle]?.com ? tr("Merci ! Le modifier") : fait ? tr("Merci ! Commenter") : tr("Écrire un commentaire");
      };
      peindre(); etat();
      et.forEach((b) => (b.onclick = () => { note = Number(b.dataset.n); peindre(); }));
      // un toucher sur une étoile de l'écran de fin suffit : l'avis est gardé tout de suite
      et1.forEach((b) => (b.onclick = () => { note = Number(b.dataset.n); peindre(); ecrire({ note, envoye: true }); etat(); this.actions.signaler?.avis(note, lire()[cle]?.com ?? ""); }));
      const com = sc.querySelector<HTMLTextAreaElement>(".fin .com");
      if (com) com.value = lire()[cle]?.com ?? "";
      if (plume) plume.onclick = () => fin?.classList.add("ecrit");
      sc.querySelector<HTMLElement>("[data-fbretour]")!.onclick = () => fin?.classList.remove("ecrit");
      if (envoi) envoi.onclick = () => {
        ecrire({ note, com: com?.value ?? "", envoye: true });
        this.actions.signaler?.avis(note, com?.value ?? "");
        fin?.classList.remove("ecrit");
        etat();
      };
    }
    if (e === "savoir") brancherEntreeAdmin(sc.querySelector<HTMLElement>(".vadmin"), () => ((this.vueAdmin = ""), this.montrer("admin")));
    if (e === "admin") {
      sc.querySelectorAll<HTMLElement>("[data-vue]").forEach((b) => (b.onclick = () => {
        const haut = sc.querySelector(".adl")?.scrollTop ?? 0;
        this.vueAdmin = b.dataset.vue ?? "";
        this.montrer("admin");
        const l = sc.querySelector(".adl");
        if (l) l.scrollTop = haut;
      }));
      // le nom de l'intrigue suit la graine écrite
      const champ = sc.querySelector<HTMLInputElement>("#m5graine"), nom = sc.querySelector<HTMLElement>(".adn");
      if (champ && nom) champ.oninput = () => { nom.textContent = titreGraine(normaliserGraine(Number(champ.value)), tr); };
      sc.querySelectorAll<HTMLElement>("[data-graine]").forEach((b) => (b.onclick = () => this.lancer("libre", 1, Number(b.dataset.graine))));
    }
    if (e === "succes") brancherMenuSucces(sc, profilSucces(), this.familleVue, (f) => { this.familleVue = f; this.montrer("succes"); });
    window.clearInterval(this.minuteurJour);
    if (e === "libre") {
      sc.querySelectorAll<HTMLElement>(".pj").forEach((b) => (b.onclick = () => ((this.jourVue = Number(b.dataset.p)), this.montrer("libre"))));
      const debut = partiesDuJour(Date.now()).map((p) => p.graine).join();
      this.minuteurJour = window.setInterval(() => {
        if (this.ecran !== "libre" || !this.affiche) return window.clearInterval(this.minuteurJour);
        // une place vient de se renouveler : l'écran se redessine avec la nouvelle partie
        if (partiesDuJour(Date.now()).map((p) => p.graine).join() !== debut) return this.montrer("libre");
        rafraichirRestes(sc, Date.now(), (x) => tr(x));
      }, 20_000);
    }
    if (e === "campagne2")
      sc.querySelectorAll<SVGElement>("[data-c2]").forEach((g) => g.addEventListener("click", () => (voirChapitre2(Number(g.dataset.c2)), this.montrer("campagne2"))));
    if (e === "campagne")
      sc.querySelectorAll<SVGElement>(".noeud, .zone").forEach((g) => {
        g.addEventListener("click", () => {
          this.missionVue = Number(g.dataset.m);
          this.montrer("campagne");
        });
      });
    if (e === "prm" || e === "conf") {
      sc.querySelectorAll<HTMLElement>("[data-og]").forEach((b) => (b.onclick = () => ((this.ongletPrm = Number(b.dataset.og)), this.montrer("prm"))));
      sc.querySelectorAll<HTMLElement>("[data-ch]").forEach((b) => {
        b.onclick = () => {
          const v = b.dataset.v!;
          switch (b.dataset.ch) {
            case "meteo":
              this.map.options.meteo = v === "1";
              break;
            case "econome":
              PREFS.ecrire("econome", v === "1");
              this.actions.qualite(v === "1");
              break;
            case "texte":
              PREFS.ecrire("texte", Number(v));
              this.actions.texte(Number(v));
              break;
            case "vibration":
              PREFS.ecrire("vibration", v === "1");
              reglerVibration(v === "1");
              break;
            case "langue":
              setLang(v as "fr" | "en");
              break;
            case "astuces":
              PREFS.ecrire("astuces", v === "1");
              this.actions.astuces(v === "1");
              break;
            case "stats":
              this.actions.statistiques?.choisir(v === "1" ? "yes" : "no");
              break;
          }
          this.montrer("prm");
        };
      });
      // curseurs de volume : 10 crans, sans chiffres (les sons arrivent avec le fil SONS & MUSIQUE)
      sc.querySelectorAll<HTMLElement>("[data-cur]").forEach((c) => {
        const regler = (n: number) => {
          n = Math.max(0, Math.min(10, n));
          PREFS.ecrire(c.dataset.cur!, n);
          this.actions.volumes?.();
          c.querySelectorAll("i").forEach((x, k) => x.classList.toggle("o", k + 1 > n));
        };
        const poser = (ev: PointerEvent) => {
          const r = c.getBoundingClientRect();
          regler(Math.ceil(((ev.clientX - r.left) / r.width) * 10));
        };
        // C115 : − et + d'un cran, case pour couper ou rallumer
        const v = c.parentElement!;
        v.querySelectorAll<HTMLElement>("[data-pm]").forEach((b) => (b.onclick = () => regler(PREFS.lire<number>(c.dataset.cur!, c.dataset.cur === "son_musique" ? 3 : 10) + Number(b.dataset.pm))));
        const cb = v.querySelector<HTMLElement>("[data-cb]")!;
        cb.onclick = () => {
          const on = !PREFS.lire<boolean>(c.dataset.cur + "_on", true);
          PREFS.ecrire(c.dataset.cur + "_on", on);
          // C291 (Thomas, 2026-12-19 17 h 56) : rallumer la musique ou les bruitages rallume aussi le son général, sans
          // toucher à l'autre canal ; rallumer le général quand tout est coupé rallume les deux
          if (on && c.dataset.cur !== "son_general") PREFS.ecrire("son_general_on", true);
          if (on && c.dataset.cur === "son_general" && !PREFS.lire<boolean>("son_musique_on", true) && !PREFS.lire<boolean>("son_bruitages_on", true)) {
            PREFS.ecrire("son_musique_on", true);
            PREFS.ecrire("son_bruitages_on", true);
          }
          this.actions.volumes?.();
          this.montrer("prm");
        };
        c.onpointerdown = (ev) => {
          c.setPointerCapture(ev.pointerId);
          poser(ev);
          c.onpointermove = poser;
        };
        c.onpointerup = () => (c.onpointermove = null);
      });
    }
  }
}

/** Premier toucher : le libellé demande confirmation ; second toucher dans les 3 s : on y va. */
function confirmerDeuxFois(el: HTMLElement | null, msg: string): boolean {
  if (!el) return true;
  if (el.dataset.arme === "1") return true;
  el.dataset.arme = "1";
  const avant = el.textContent ?? "";
  el.textContent = msg;
  setTimeout(() => {
    el.dataset.arme = "";
    el.textContent = avant;
  }, 3000);
  return false;
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// D163 (Thomas, 2026-12-26 17 h 45 : « Retire la ligne min / jours / visé sur le menu final ») : ligne retirée ;
// la durée reste mesurée pour les statistiques et le robot.
