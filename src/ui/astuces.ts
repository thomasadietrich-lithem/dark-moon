/**
 * Bulles d'astuces (Thomas, 2026-12-17) : une petite bulle en bas à gauche, au-dessus de l'objectif, qui apparaît
 * selon les circonstances, avec une croix pour la fermer. Une seule à la fois ; elle s'efface seule au bout de
 * quelques secondes. Chaque astuce revient de temps en temps, de plus en plus rarement si on la ferme.
 */
import { tr } from "../i18n/i18n";
import { poserTexte } from "./pictostexte";

/** C458 : les bulles d'astuce et de notion ne s'affichent plus (tout passe par la cloche). */
const BULLES = false;

export interface Astuce {
  id: string;
  texte: string;
  /** Vrai quand la situation s'y prête. */
  quand: () => boolean;
  /** Secondes de jeu avant la première apparition, puis entre deux apparitions. */
  delai: number;
  /** Secondes avant la toute première apparition (sinon `delai`). */
  premier?: number;
}

const DUREE = 14;

/** Astuce de notion ; viser (C235) : un bouton viseur qui centre la carte sur l'endroit concerné. */
export interface Notion { titre: string; texte: string; cibles: string[]; viser?: () => void; /** C386 : tant que vrai, la notion reste utile ; fausse (caisse ramassée), elle s'efface seule, cloche comprise. */ encore?: () => boolean }

export class Astuces {
  /** Chaque astuce montrée part aussi dans le fil d'actualité. */
  quandMontre: ((titre: string, texte: string) => void) | null = null;
  /** La bulle est supprimée : elle part aussi de la cloche. */
  quandSupprime: ((titre: string, texte: string) => void) | null = null;
  private affiche: { titre: string; texte: string } | null = null;
  /** Bulles d'astuces ordinaires (réglage Jeu > Astuces) ; les « Nouveau » restent. */
  actives = true;
  private root = document.createElement("div");
  private txt = document.createElement("p");
  private active: string | null = null;
  private finAffichage = 0;
  /** Prochaine apparition possible (secondes de jeu) et nombre de fermetures, par astuce. */
  private prochaine = new Map<string, number>();
  private fermetures = new Map<string, number>();
  private temps = 0;
  private etiquette = document.createElement("small");
  /**
   * Astuces de notion de la prise en main (« Nouveau : … », Thomas, 2026-12-18) : passent avant les autres, ne
   * s'effacent pas seules, se ferment à la main l'une après l'autre ; les toucher fait gigoter le widget concerné.
   */
  private notions: Notion[] = [];
  private notion: Notion | null = null;
  private vise = document.createElement("button");
  quandToucheNotion: ((cibles: string[]) => void) | null = null;

  constructor(private liste: Astuce[]) {
    const css = document.createElement("style");
    css.textContent = `
      .ast{position:fixed;z-index:12;display:flex;gap:10px;align-items:flex-start;box-sizing:border-box;max-width:340px;padding:10px 34px 10px 12px;background:rgba(14,12,24,.9);border:1px solid rgba(255,214,120,.5);border-radius:10px;font-family:Georgia,serif;color:#f2ecdc;box-shadow:0 6px 24px rgba(0,0,0,.45);opacity:0;transform:translateY(8px);transition:opacity .4s,transform .4s;pointer-events:none;transform-origin:0 100%}
      .ast.on{opacity:1;transform:none;pointer-events:auto}
      .ast svg{flex:none;width:22px;height:22px;margin-top:1px}
      .ast small{display:block;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#ffd678;opacity:.85;margin-bottom:2px}
      .ast p{margin:0;font-size:14px;line-height:1.35}
      .ast{padding-right:62px!important}
      .ast button{position:absolute;top:5px;width:26px;height:26px;border:1px solid rgba(255,214,120,.3);background:none;color:#f2ecdc;opacity:.75;cursor:pointer;border-radius:50%;padding:0;display:flex;align-items:center;justify-content:center}
      .ast button svg{width:13px;height:13px;margin:0}
      .ast button.rg{right:34px}
      .ast button.su{right:5px}
      .ast button.vs{right:63px;color:#ffd678;opacity:.95;border-color:rgba(255,214,120,.7)}
      .ast.avs{padding-right:92px!important}
      .ast button:hover{opacity:1;background:rgba(255,214,120,.14)}
    `;
    document.head.appendChild(css);
    this.root.className = "ast";
    this.root.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="#ffd678" stroke-width="1.6" stroke-linecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>';
    const corps = document.createElement("div");
    const s = this.etiquette;
    s.textContent = tr("Astuce");
    corps.append(s, this.txt);
    corps.onclick = () => { if (this.notion) this.quandToucheNotion?.(this.notion.cibles); };
    // C168 (Thomas, 2026-12-18 22 h 17) : deux boutons, ranger (reste dans la cloche) ou supprimer (part de la cloche)
    const x = document.createElement("button");
    x.className = "rg";
    x.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v7M5 6.8 8 9.8l3-3"/><path d="M2.5 10v3h11v-3"/></svg>`;
    x.title = tr("Ranger dans les notifications");
    x.setAttribute("aria-label", x.title);
    x.onclick = () => this.fermer(true);
    const sup = document.createElement("button");
    sup.className = "su";
    sup.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>`;
    sup.title = tr("Supprimer");
    sup.setAttribute("aria-label", sup.title);
    sup.onclick = () => {
      const t = this.affiche;
      this.fermer(true);
      if (t) this.quandSupprime?.(t.titre, t.texte);
    };
    // C235 (Thomas, 2026-12-19) : viseur, comme le bouton de recentrage, qui mène à l'endroit
    const v = this.vise;
    v.className = "vs";
    v.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="4.5"/><circle cx="8" cy="8" r="1" fill="currentColor"/><path d="M8 1v2.5M8 12.5V15M1 8h2.5M12.5 8H15"/></svg>`;
    v.title = tr("Voir sur la carte");
    v.setAttribute("aria-label", v.title);
    v.onclick = (e) => { e.stopPropagation(); this.notion?.viser?.(); };
    v.style.display = "none";
    this.root.append(corps, v, x, sup);
    document.body.appendChild(this.root);
    for (const a of liste) this.prochaine.set(a.id, a.premier ?? a.delai);
  }

  /** Place la bulle : coin bas gauche à (x, bas) en pixels d'écran. */
  private cle = "";
  place(x: number, bas: number, k: number): void {
    const c = `${x}|${bas}|${k}`;
    if (c === this.cle) return;
    this.cle = c;
    const s = this.root.style;
    s.left = `${x}px`;
    s.bottom = `${bas}px`;
    s.scale = `${Math.min(1, k)}`;
  }

  /** dt : secondes de jeu écoulées (0 en pause) ; bloque : une fenêtre est ouverte. */
  ajouterNotions(liste: Notion[]): void {
    this.notions.push(...liste);
  }

  /** Nouvelle partie : plus d'astuce de notion en attente. */
  viderNotions(): void {
    this.notions = [];
    if (this.notion) {
      this.notion = null;
      this.root.classList.remove("on");
    }
  }

  maj(dt: number, bloque: boolean, pause = false): void {
    this.temps += dt;
    // C386 (Thomas, 2026-12-20 18 h 19) : une trouvaille déjà ramassée ne s'annonce plus, et sa bulle s'efface seule
    this.notions = this.notions.filter((n) => !n.encore || n.encore());
    if (this.notion?.encore && !this.notion.encore()) {
      this.quandSupprime?.(tr(this.notion.titre), tr(this.notion.texte));
      this.notion = null;
      this.root.classList.remove("on");
    }
    // astuce de notion : reste jusqu'à ce qu'on la ferme ; cachée le temps d'une fenêtre
    if (!this.notion && this.notions.length && !bloque) {
      if (this.active) this.fermer(false);
      this.notion = this.notions.shift()!;
      this.vise.style.display = this.notion.viser ? "" : "none";
      this.root.classList.toggle("avs", !!this.notion.viser);
      this.etiquette.textContent = tr(this.notion.titre);
      poserTexte(this.txt, tr(this.notion.texte));
      this.affiche = { titre: tr(this.notion.titre), texte: tr(this.notion.texte) };
      this.quandMontre?.(this.affiche.titre, this.affiche.texte);
      // C172 : le widget concerné gigote dès que l'astuce apparaît (ex. avance rapide)
      if (this.notion.cibles.length) this.quandToucheNotion?.(this.notion.cibles);
      this.finAffichage = this.temps + DUREE;
      // C458 (Thomas, 2026-12-21 15 h 01 : « un doublé entre les notifications par le canal normal et des pop-up… ça vient
      // gêner ») : plus de bulle à l'écran ; la notification va seulement dans la cloche
      if (!BULLES) { this.notion = null; return; }
    }
    if (this.notion) {
      // C134 (Thomas, 2026-12-18 14 h 43) : elle s'efface aussi seule, en temps réel ; la cloche la garde à relire
      if (bloque) this.finAffichage += dt;
      else if (this.temps >= this.finAffichage) { this.fermer(false); return; }
      this.root.classList.toggle("on", !bloque);
      return;
    }
    if (this.active) {
      if (bloque || this.temps >= this.finAffichage) this.fermer(false);
      return;
    }
    if (bloque || pause || dt <= 0 || !this.actives) return;
    const a = this.liste.find((x) => this.temps >= (this.prochaine.get(x.id) ?? 0) && x.quand());
    if (!a) return;
    this.active = a.id;
    this.vise.style.display = "none";
    this.root.classList.remove("avs");
    this.etiquette.textContent = tr("Astuce");
    poserTexte(this.txt, tr(a.texte));
    this.affiche = { titre: tr("Astuce"), texte: tr(a.texte) };
    this.quandMontre?.(this.affiche.titre, this.affiche.texte);
    this.finAffichage = this.temps + DUREE;
    if (!BULLES) { this.fermer(false); return; }
    this.root.classList.add("on");
  }

  private fermer(parLeJoueur: boolean): void {
    if (this.notion) {
      this.notion = null;
      this.root.classList.remove("on");
      return;
    }
    const id = this.active;
    this.root.classList.remove("on");
    this.active = null;
    if (!id) return;
    const a = this.liste.find((x) => x.id === id)!;
    const n = (this.fermetures.get(id) ?? 0) + (parLeJoueur ? 1 : 0);
    this.fermetures.set(id, n);
    // revient de temps en temps, deux fois plus tard chaque fois qu'on l'a fermée
    this.prochaine.set(id, this.temps + a.delai * 2 ** n);
  }
}
