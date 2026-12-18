/**
 * Menu principal (v0.0.9, maquette) et panneau des paramètres.
 * Menu : titre, puis Reprendre, Recommencer (0.0.12), Partie libre / Campagne, Encyclopédie, Succès, Paramètres, En savoir plus.
 * La carte reste visible derrière, assombrie, et le temps est en pause tant que le menu est ouvert.
 */
import { enregistrerPanneau, ouvrirSeul } from "./panneaux";
import type { Horloge } from "../core/calendrier";
import { getLang, setLang, tr } from "../i18n/i18n";
import type { AnimatedMap } from "../render/carte";

declare const __VERSION__: string;

const CSS = `
  .mnu,.prm{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;font-family:Georgia,serif;color:#f2ecdc}
  .mnu.on,.prm.on{display:flex}
  .mnu{background:radial-gradient(ellipse at 50% 30%,#1e1832,#06050c)}
  .mnu .box{display:flex;flex-direction:column;align-items:center;gap:10px;min-width:280px}
  .mnu h1{font-weight:normal;font-size:46px;letter-spacing:.3em;margin:0 0 2px;text-shadow:0 0 18px rgba(255,214,120,.35)}
  .mnu .lune{width:74px;height:74px;border-radius:50%;background:radial-gradient(circle at 38% 36%,#fbf6e4,#d9cfae 60%,#a99f86);box-shadow:0 0 40px rgba(240,236,220,.45);margin-bottom:6px}
  .mnu .sous{font-size:12px;letter-spacing:.2em;opacity:.6;margin-bottom:14px;text-transform:uppercase}
  .mnu button,.prm button{font:inherit;font-size:17px;color:inherit;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;padding:10px 18px;cursor:pointer;min-width:260px}
  .mnu button:hover,.prm button:hover{background:rgba(255,214,120,.16)}
  .mnu button.prim{border-color:#ffd678;box-shadow:0 0 14px rgba(255,214,120,.25)}
  .mnu .duo{display:flex;gap:10px}
  .mnu .duo button{min-width:125px}
  .mnu .bas{display:flex;gap:10px;margin-top:6px}
  .mnu .bas button{min-width:125px;font-size:14px;padding:7px 12px}
  .mnu .note{min-height:18px;font-size:13px;opacity:.75}
  .prm{background:rgba(6,5,12,.6)}
  .prm .box{background:rgba(14,12,24,.94);border:1px solid rgba(255,214,120,.4);border-radius:10px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;min-width:300px}
  .prm h2{margin:0 0 4px;font-weight:normal;font-size:20px}
  .prm .row{display:flex;justify-content:space-between;align-items:center;gap:14px}
  .prm .row button{min-width:110px;font-size:14px;padding:6px 10px}
  .prm .row button.on{border-color:#ffd678;background:rgba(255,214,120,.22)}
  .prm .act{display:flex;gap:8px;margin-top:6px}
  .prm .act button{min-width:0;flex:1;font-size:14px}
  .prm .col{display:flex;flex-direction:column;gap:8px;min-width:220px}
  .prm .col button{font-size:16px;padding:9px 14px}
  .mnu,.prm{overflow:auto;padding:12px 0;box-sizing:border-box}
  .mnu .box,.prm .box{max-width:calc(100vw - 24px);margin:auto}
  .mnu button,.prm button{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .prm .def h2{font-size:34px;letter-spacing:.12em;color:#e2483a;text-align:center;margin-top:4px}
  .prm .def.vic h2{color:#ffd678}
  .prm .def .cause{font-size:16px;line-height:1.45;max-width:360px;text-align:center;color:#e8dcc4}
  .prm .def .etoiles{display:flex;gap:10px;justify-content:center;font-size:44px;line-height:1}
  .prm .def .etoiles span{color:rgba(242,236,220,.16)}
  .prm .def .etoiles span.on{opacity:0;transform:scale(.3);animation:etoile .5s cubic-bezier(.2,1.6,.4,1) forwards}
  .prm .def .etoiles.argent span.on{color:#dfe4ea;text-shadow:0 0 14px rgba(220,230,240,.6)}
  .prm .def .etoiles.or span.on{color:#ffd678;text-shadow:0 0 16px rgba(255,200,90,.75)}
  @keyframes etoile{to{opacity:1;transform:scale(1)}}
  .prm .def .tenu{font-size:13px;opacity:.7;text-align:center}
  .prm .camp{width:min(560px,calc(100vw - 40px))}
  .prm .camp .titre{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#ffd678;opacity:.85}
  .prm .camp h2{font-size:24px}
  .prm .camp .chap{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid rgba(255,214,120,.25);padding:6px 0 4px;font-size:15px}
  .prm .camp .chap.ferme{opacity:.45}
  .prm .camp .chap small{font-size:12px;opacity:.75}
  .prm .camp .mis{display:flex;gap:12px;align-items:center;padding:8px 10px;border:1px solid rgba(255,214,120,.18);border-radius:8px;background:rgba(255,255,255,.03)}
  .prm .camp .mis.ferme{opacity:.42;filter:grayscale(.6)}
  .prm .camp .mis .num{width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,214,120,.55);display:flex;align-items:center;justify-content:center;font-size:14px;flex:none}
  .prm .camp .mis .txt{flex:1;min-width:0}
  .prm .camp .mis .txt b{display:block;font-weight:normal;font-size:16px}
  .prm .camp .mis .txt span{display:block;font-size:12.5px;opacity:.75;white-space:normal;line-height:1.35}
  .prm .camp .mis button{min-width:0;font-size:14px;padding:6px 14px;flex:none}
  .prm .camp .mis .cad{font-size:16px;flex:none;opacity:.8}
  @media (max-height:520px){
    .mnu .box{gap:6px}
    .mnu h1{font-size:30px}
    .mnu .lune{width:40px;height:40px;margin-bottom:2px}
    .mnu .sous{margin-bottom:4px}
    .mnu button{font-size:15px;padding:6px 14px}
    .mnu .bas button{padding:5px 10px}
  }
  @media (max-width:420px){.mnu button{min-width:200px}.mnu .duo button,.mnu .bas button{min-width:95px}.mnu h1{font-size:30px}}
  /* refonte dans le style des widgets du jeu (Thomas, 2026-12-17 20 h 03) : fond sombre translucide, liseré doré fin,
     coins de 8 px, titres en petites capitales dorées, boutons clairs qui s'allument en doré */
  .prm .box{background:rgba(14,12,24,.86);border:1px solid rgba(255,214,120,.35);border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.6),0 12px 36px rgba(0,0,0,.55);padding:14px 16px 16px;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
  .prm h2{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#ffd678;text-align:center;padding-bottom:8px;margin:0 0 2px;border-bottom:1px solid rgba(255,214,120,.22);text-shadow:0 1px 3px rgba(0,0,0,.9)}
  .mnu button,.prm button{background:rgba(14,12,24,.55);border:1px solid rgba(255,214,120,.3);border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.45),inset 0 0 6px rgba(0,0,0,.25);text-shadow:0 1px 3px rgba(0,0,0,.9);transition:border-color .15s,color .15s,background .15s}
  .mnu button:hover,.prm button:hover{background:rgba(255,214,120,.1);border-color:rgba(255,214,120,.7);color:#ffe09a}
  .mnu button.prim,.prm button.prim{border-color:#ffd678;background:rgba(255,214,120,.14);color:#ffe09a;box-shadow:0 1px 4px rgba(0,0,0,.45),0 0 12px rgba(255,214,120,.22)}
  .prm .col{gap:7px}
  .prm .col button{font-size:15px;padding:9px 14px}`;

export class Menu {
  private root = document.createElement("div");
  private prm = document.createElement("div");
  private note = document.createElement("div");
  ouvert = false;

  constructor(private horloge: Horloge, private map: AnimatedMap, private actions: { nouvellePartie(mode?: "campagne" | "libre", mission?: number): void }) {
    enregistrerPanneau("menu", () => { if (this.ouvert) this.fermer(); });
    const css = document.createElement("style");
    css.textContent = CSS;
    document.head.appendChild(css);
    this.root.className = "mnu";
    this.prm.className = "prm";
    document.body.append(this.root, this.prm);
    this.prm.addEventListener("click", (e) => {
      if (e.target === this.prm) this.fermerParametres();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (this.prm.classList.contains("on")) this.fermerParametres();
    });
    this.build();
  }

  private build(): void {
    const r = this.root;
    r.innerHTML = "";
    const box = document.createElement("div");
    box.className = "box";
    const lune = document.createElement("div");
    lune.className = "lune";
    const h1 = document.createElement("h1");
    h1.textContent = "DARK MOON";
    const sous = document.createElement("div");
    sous.className = "sous";
    sous.textContent = "LTH Studio";
    const b = (txt: string, f: () => void, cls = "") => {
      const x = document.createElement("button");
      x.textContent = tr(txt);
      x.className = cls;
      x.onclick = f;
      return x;
    };
    const bientot = (nom: string) => () => {
      this.note.textContent = `${tr(nom)} : ${tr("bientôt")}`;
    };
    const duo = document.createElement("div");
    duo.className = "duo";
    duo.append(
      b("Partie libre", () => {
        this.actions.nouvellePartie("libre");
        this.fermer();
      }),
      b("Campagne", () => this.ouvrirCampagne()),
    );
    const bas = document.createElement("div");
    bas.className = "bas";
    bas.append(b("Paramètres", () => ((this.depuisPartie = false), this.ouvrirParametres())), b("En savoir plus", () => {
      this.note.textContent = `Dark Moon · ${tr("prototype")} ${__VERSION__} · LTH Studio`;
    }));
    this.note.className = "note";
    box.append(lune, h1, sous, b("Reprendre", () => this.fermer(), "prim"), b("Recommencer", () => (this.actions.nouvellePartie(), this.fermer())), duo, b("Encyclopédie", bientot("Encyclopédie")), b("Succès", bientot("Succès")), bas, this.note);
    r.appendChild(box);
  }

  ouvrir(): void {
    if (this.ouvert) return;
    ouvrirSeul("menu");
    this.horloge.bloquer("menu", true);
    this.ouvert = true;
    this.note.textContent = "";
    this.root.classList.add("on");
  }

  fermer(): void {
    this.ouvert = false;
    this.root.classList.remove("on");
    this.horloge.bloquer("menu", false);
  }

  private depuisPartie = false;

  /**
   * Menu de la partie (roue crantée du bandeau, Thomas 2026-12-16) : Reprendre, Paramètres (langue, météo),
   * Recommencer, Quitter la partie (retour au menu principal).
   */
  ouvrirMenuPartie(): void {
    const p = this.prm;
    p.innerHTML = "";
    const box = document.createElement("div");
    box.className = "box";
    const h2 = document.createElement("h2");
    // le menu s'appelle « Pause » (Thomas, 2026-12-17 20 h 03)
    h2.textContent = tr("Pause");
    const col = document.createElement("div");
    col.className = "col";
    const bt = (t: string, f: () => void, cls = ""): HTMLButtonElement => {
      const x = document.createElement("button");
      x.textContent = tr(t);
      if (cls) x.className = cls;
      x.onclick = f;
      return x;
    };
    col.append(
      bt("Reprendre", () => this.fermerParametres(), "prim"),
      bt("Paramètres", () => {
        this.depuisPartie = true;
        this.ouvrirParametres();
      }),
      bt("Recommencer", () => {
        this.actions.nouvellePartie();
        this.fermerParametres();
      }),
      bt("Quitter la partie", () => {
        this.fermerParametres();
        this.ouvrir();
      }),
    );
    box.append(h2, col);
    p.appendChild(box);
    p.classList.add("on");
  }

  /**
   * Écran de défaite (Thomas, 2026-12-16 : « la destruction de la citadelle devient une condition de défaite ») :
   * la cause, la date tenue, puis Recommencer ou Menu principal. Le temps est arrêté.
   */
  ouvrirDefaite(cause: "citadelle" | "peur" | "population" | "temps" | "faction", jour: number, victoire = false, etoiles = 0): void {
    this.horloge.bloquer("defaite", true);
    const p = this.prm;
    p.innerHTML = "";
    const box = document.createElement("div");
    box.className = "box def";
    const h2 = document.createElement("h2");
    h2.textContent = tr("DÉFAITE");
    const c = document.createElement("div");
    c.className = "cause";
    c.textContent = cause === "citadelle"
      ? tr("La citadelle est tombée. Les ennemis ont abattu ses murs, et le royaume s'est éteint avec elle.")
      : cause === "peur"
        ? tr("La peur a submergé le royaume.")
        : cause === "population"
          ? tr("Le dernier habitant est mort. La citadelle n'est plus qu'une ruine vide.")
          : cause === "faction"
          ? tr("Une faction a pris tout le pouvoir. Elle vous a chassé de la citadelle.")
          : tr("Trois années ont passé sans que vous atteigniez la tour de Malbuisson. Le duc vous a rappelé.");
    if (victoire) {
      box.classList.add("vic");
      h2.textContent = tr("VICTOIRE");
      c.textContent = tr(this.victoireOpts.texte ?? "Vous avez atteint la tour de Malbuisson. Ce qu'Aymeric y a laissé vous attend dans la mission suivante.");
    }
    const tenu = document.createElement("div");
    tenu.className = "tenu";
    const an = Math.floor(jour / 360) + 1;
    tenu.textContent = `${tr("Tenu jusqu'à l'année")} ${an}, ${tr("jour")} ${Math.floor(jour % 360) + 1}`;
    const col = document.createElement("div");
    col.className = "col";
    const bt = (t: string, f: () => void, cls = ""): HTMLButtonElement => {
      const x = document.createElement("button");
      x.textContent = tr(t);
      if (cls) x.className = cls;
      x.onclick = f;
      return x;
    };
    const suite = victoire ? this.victoireOpts.suivante : undefined;
    this.victoireOpts = {};
    if (suite)
      col.append(
        bt("Mission suivante", () => {
          suite();
          this.fermerParametres();
          this.horloge.bloquer("defaite", false);
          this.horloge.enPause = false;
        }, "prim"),
      );
    col.append(
      bt("Recommencer", () => {
        this.actions.nouvellePartie();
        this.fermerParametres();
        this.horloge.bloquer("defaite", false);
        this.horloge.enPause = false;
      }, suite ? "" : "prim"),
      bt("Menu principal", () => {
        this.actions.nouvellePartie();
        this.fermerParametres();
        this.horloge.bloquer("defaite", false);
        this.horloge.enPause = false;
        this.ouvrir();
      }),
    );
    box.append(h2);
    if (victoire && etoiles > 0) {
      // 1 à 5 étoiles, d'argent puis d'or ; elles s'allument l'une après l'autre
      const st = document.createElement("div");
      st.className = "etoiles " + (etoiles >= 3 ? "or" : "argent");
      for (let i = 0; i < 5; i++) {
        const e = document.createElement("span");
        e.textContent = "★";
        if (i < etoiles) {
          e.className = "on";
          e.style.animationDelay = `${0.35 + i * 0.28}s`;
        }
        st.appendChild(e);
      }
      box.append(st);
    }
    box.append(c, tenu, col);
    p.appendChild(box);
    p.classList.add("on");
  }

  /** Victoire de la mission : même écran que la défaite, en or. */
  /** Victoire : texte propre à la mission, et bouton « Mission suivante » quand la campagne continue. */
  ouvrirVictoire(jour: number, etoiles = 0, o: { texte?: string; suivante?: () => void } = {}): void {
    this.victoireOpts = o;
    this.ouvrirDefaite("temps", jour, true, etoiles);
  }
  private victoireOpts: { texte?: string; suivante?: () => void } = {};

  /**
   * Menu de campagne (Thomas, 2026-12-16 : simple pour l'instant, les 5 premières missions d'un premier chapitre).
   * Proposition : campagne « La Lune Noire », chapitre I « Les Marches de brume » ; seule la mission 1 est ouverte.
   */
  ouvrirCampagne(): void {
    const p = this.prm;
    p.innerHTML = "";
    const box = document.createElement("div");
    box.className = "box camp";
    const t = document.createElement("div");
    t.className = "titre";
    t.textContent = tr("Campagne");
    const h2 = document.createElement("h2");
    h2.textContent = tr("La Lune Noire");
    box.append(t, h2);
    const chap = (n: string, nom: string, etat: string, ouvert: boolean) => {
      const d = document.createElement("div");
      d.className = "chap" + (ouvert ? "" : " ferme");
      d.innerHTML = `<span>${n} · ${tr(nom)}</span><small>${tr(etat)}</small>`;
      return d;
    };
    // missions gagnées (prise en main, 2026-12-18) : chacune ouvre la suivante, tant qu'elle est écrite
    const gagnees = Number(localStorage.getItem("dm_campagne") ?? 0) || 0;
    const ECRITES = 2;
    box.append(chap(tr("Chapitre") + " I", "Les Marches de brume", `${Math.min(5, gagnees)} / 5`, true));
    // noms alignés sur claude/PRISE_EN_MAIN.md (validée par Thomas le 2026-12-18)
    const MISSIONS: [string, string][] = [
      ["Les premières terres", "Un seigneur vous envoie gouverner une citadelle au bord du monde connu. Votre prédécesseur a disparu."],
      ["Le premier hiver", "Une seconde vallée, plus au nord, et un hiver pour la tenir. Le grenier y est vide."],
      ["Les os de la lande", "Des squelettes sortent de la lande. Il vous faut des hommes en armes."],
      ["Les trois voix", "Nobles, miliciens et clergé réclament chacun leur part."],
      ["La Lune Noire", "Tout ce qui rôde dans la brume marche sur la citadelle."],
    ];
    MISSIONS.forEach(([nom, txt], i) => {
      const ouverte = i < ECRITES && i <= gagnees;
      const m = document.createElement("div");
      m.className = "mis" + (ouverte ? "" : " ferme");
      const num = document.createElement("div");
      num.className = "num";
      num.textContent = String(i + 1);
      const tx = document.createElement("div");
      tx.className = "txt";
      const b = document.createElement("b");
      b.textContent = tr(nom);
      const s = document.createElement("span");
      s.textContent = tr(txt);
      tx.append(b, s);
      m.append(num, tx);
      if (ouverte) {
        const go = document.createElement("button");
        go.className = "prim";
        go.textContent = tr("Jouer");
        go.onclick = () => {
          this.actions.nouvellePartie("campagne", i + 1);
          this.fermerParametres();
          this.fermer();
        };
        m.append(go);
      } else {
        const c = document.createElement("div");
        c.className = "cad";
        c.textContent = "🔒";
        m.append(c);
      }
      box.append(m);
    });
    box.append(chap(tr("Chapitre") + " II", "Les Lacs gelés", "Verrouillé", false), chap(tr("Chapitre") + " III", "La Lune de sang", "Verrouillé", false));
    const act = document.createElement("div");
    act.className = "act";
    const r = document.createElement("button");
    r.textContent = tr("Retour");
    r.onclick = () => this.fermerParametres();
    act.append(r);
    box.append(act);
    p.appendChild(box);
    p.classList.add("on");
  }

  /** Panneau des paramètres : langue et météo (depuis le menu de la partie ou le menu principal). */
  ouvrirParametres(): void {
    const p = this.prm;
    p.innerHTML = "";
    const box = document.createElement("div");
    box.className = "box";
    const h2 = document.createElement("h2");
    h2.textContent = tr("Paramètres");
    box.appendChild(h2);
    const ligne = (nom: string, choix: [string, boolean, () => void][]) => {
      const row = document.createElement("div");
      row.className = "row";
      const l = document.createElement("span");
      l.textContent = tr(nom);
      const bs = document.createElement("div");
      bs.style.display = "flex";
      bs.style.gap = "6px";
      for (const [t, on, f] of choix) {
        const x = document.createElement("button");
        x.textContent = tr(t);
        x.classList.toggle("on", on);
        x.onclick = () => {
          f();
          this.ouvrirParametres();
        };
        bs.appendChild(x);
      }
      row.append(l, bs);
      box.appendChild(row);
    };
    const o = this.map.options;
    ligne("Langue", [["Français", getLang() === "fr", () => this.langue("fr")], ["English", getLang() === "en", () => this.langue("en")]]);
    ligne("Météo", [[o.meteo ? "Oui" : "Non", o.meteo, () => (o.meteo = !o.meteo)]]);
    // v0.0.10 (Thomas) : liste vidée, on ne garde que la langue et la météo
    const act = document.createElement("div");
    act.className = "act";
    const ok = document.createElement("button");
    ok.textContent = tr(this.depuisPartie ? "Retour" : "Fermer");
    ok.onclick = () => (this.depuisPartie ? this.ouvrirMenuPartie() : this.fermerParametres());
    act.append(ok);
    box.appendChild(act);
    p.appendChild(box);
    p.classList.add("on");
  }

  fermerParametres(): void {
    this.prm.classList.remove("on");
  }

  private langue(l: "fr" | "en"): void {
    setLang(l);
    this.build();
  }
}
