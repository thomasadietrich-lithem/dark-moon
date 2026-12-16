/**
 * Menu principal (v0.0.9, maquette) et panneau des paramètres.
 * Menu : titre, puis Reprendre, Recommencer (0.0.12), Partie libre / Campagne, Encyclopédie, Succès, Paramètres, En savoir plus.
 * La carte reste visible derrière, assombrie, et le temps est en pause tant que le menu est ouvert.
 */
import type { Horloge } from "../core/calendrier";
import { getLang, setLang, tr } from "../i18n/i18n";
import type { AnimatedMap } from "../render/carte";

declare const __VERSION__: string;

const CSS = `
  .mnu,.prm{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;font-family:Georgia,serif;color:#f2ecdc}
  .mnu.on,.prm.on{display:flex}
  .mnu{background:radial-gradient(ellipse at 50% 30%,rgba(30,24,50,.55),rgba(6,5,12,.88))}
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
  @media (max-height:520px){
    .mnu .box{gap:6px}
    .mnu h1{font-size:30px}
    .mnu .lune{width:40px;height:40px;margin-bottom:2px}
    .mnu .sous{margin-bottom:4px}
    .mnu button{font-size:15px;padding:6px 14px}
    .mnu .bas button{padding:5px 10px}
  }
  @media (max-width:420px){.mnu button{min-width:200px}.mnu .duo button,.mnu .bas button{min-width:95px}.mnu h1{font-size:30px}}`;

export class Menu {
  private root = document.createElement("div");
  private prm = document.createElement("div");
  private note = document.createElement("div");
  private pauseAvant = false;
  ouvert = false;

  constructor(private horloge: Horloge, private map: AnimatedMap, private actions: { nouvellePartie(): void }) {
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
        this.actions.nouvellePartie();
        this.fermer();
      }),
      b("Campagne", bientot("Campagne")),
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
    this.pauseAvant = this.horloge.enPause;
    this.horloge.enPause = true;
    this.ouvert = true;
    this.note.textContent = "";
    this.root.classList.add("on");
  }

  fermer(): void {
    this.ouvert = false;
    this.root.classList.remove("on");
    this.horloge.enPause = this.pauseAvant;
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
    h2.textContent = tr("Partie");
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
