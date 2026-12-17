/**
 * Fenêtre d'événement (brief événements, maquette captures/evenement_v3.png ; Thomas, 2026-12-16) : le temps s'arrête,
 * un titre, un récit, puis les options. À gauche de chaque option, son coût chiffré en pictos ; à droite, ses effets en
 * flèches (influence des factions, Peur : monter est rouge). L'option gratuite est la dernière et la plus pénalisante.
 */
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";
import type { Evenement, Effets } from "../data/scenarios/s01";
import { dateRegistre, feuille, romain, sceau, VIGNETTE } from "./registre";

const CSS = `
.evt{position:fixed;inset:0;z-index:25;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.55)}
.evt.on{display:flex;animation:evf .3s ease-out}
@keyframes evf{from{background:rgba(6,5,12,0)}}
.evt .reg{width:min(840px,calc(100vw - 24px));max-height:calc(100vh - 34px);display:flex;flex-direction:column;animation:evb .35s cubic-bezier(.2,.9,.3,1.1)}
@keyframes evb{from{transform:translateY(14px) rotate(-.4deg);opacity:0}}
.evt .defile{overflow:auto;min-height:0;margin:0 -12px 0 -82px;padding:0 12px 0 82px;scrollbar-width:thin;scrollbar-color:#b39468 transparent}
.evt .sur{font-family:'IM Fell English SC',Georgia,serif;font-size:13px;letter-spacing:.08em;color:#9b2a1e}
.evt .rc{display:grid;grid-template-columns:1fr 176px;gap:24px;align-items:start}
.evt .rc p{margin:0;font-size:20px;line-height:1.5;color:#33271c}
.evt .rc img{width:176px;height:136px;object-fit:cover;filter:sepia(.8) contrast(1.05) brightness(.95);transform:rotate(1.6deg);box-shadow:0 2px 4px rgba(60,40,20,.35);border:5px solid #f4ead2;box-sizing:border-box}
.evt .rc img.sang{filter:sepia(.6) hue-rotate(-28deg) saturate(2.4) contrast(1.1) brightness(.8)}
.evt .lst{margin-top:16px;border-top:1px solid rgba(120,90,60,.55)}
.evt .opt{display:grid;grid-template-columns:minmax(0,1fr) 92px minmax(0,230px);align-items:center;column-gap:10px;width:100%;padding:10px 6px 10px 0;border:0;border-bottom:1px solid rgba(120,90,60,.35);background:none;font:inherit;font-size:20px;color:#2a1f16;text-align:left;cursor:pointer;position:relative}
.evt .opt:hover:not(:disabled){background:linear-gradient(90deg,rgba(170,120,50,.12),transparent)}
.evt .opt.choisie{background:linear-gradient(90deg,rgba(170,120,50,.22),transparent)}
.evt .opt.choisie::before{content:'';position:absolute;left:-78px;top:8px;width:24px;height:28px;background:#8e2219;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,22% 50%)}
.evt .opt:disabled{cursor:default;color:#9a8466}
.evt .opt:disabled .c{opacity:.6}
.evt .opt .c{font-size:19px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.evt .opt .c span{display:inline-flex;align-items:center;gap:3px}
.evt .opt .c span.non{color:#9b2a1e;text-decoration:line-through}
.evt .opt .e{font-size:16px;text-align:right}
.evt .fr{font-style:italic;color:#9b2a1e;font-size:16px}
.evt .pied{margin-top:10px;font-size:14px;font-style:italic;color:#7a6146;min-height:20px;padding-right:80px}
.evt .pied .conf{font:inherit;font-style:normal;font-size:17px;color:#f4ead2;background:#7d1b14;border:0;border-radius:3px;padding:7px 14px;cursor:pointer;box-shadow:0 2px 0 #4a0f0a;animation:confv .9s ease-in-out infinite alternate}
@keyframes confv{from{box-shadow:0 2px 0 #4a0f0a,0 0 0 rgba(160,40,30,0)}to{box-shadow:0 2px 0 #4a0f0a,0 0 12px rgba(160,40,30,.55)}}
.evt .bref .opt{grid-template-columns:1fr}
@media (max-height:520px),(max-width:700px){
  .evt .defile{margin-left:-56px;padding-left:56px}
  .evt .rc{grid-template-columns:1fr 112px;gap:14px}
  .evt .rc p{font-size:15px;line-height:1.4}
  .evt .rc img{width:112px;height:86px;border-width:3px}
  .evt .lst{margin-top:8px}
  .evt .opt{font-size:15px;padding:6px 4px 6px 0;grid-template-columns:minmax(0,1fr) 70px minmax(0,170px)}
  .evt .opt .c{font-size:15px}
  .evt .opt .e,.evt .fr{font-size:13px}
  .evt .opt.choisie::before{left:-53px;width:16px;height:20px;top:6px}
  .evt .pied{font-size:12px;margin-top:6px}
  .evt .pied .conf{font-size:14px;padding:5px 10px}
}
`;

/** Pictos des coûts (clés de l'événement vers les stocks du jeu). */
const STOCK_DE: Record<string, string> = { or: "or", nou: "nourriture", bois: "bois", pop: "population", argile: "argile", pierre: "pierre", fer: "fer" };

export class FenetreEvenement {
  readonly root = document.createElement("div");
  ouvert = false;

  constructor(private stocks: () => Record<string, number>, private jour: () => number = () => 165, private folio: () => number = () => 1) {
    const css = document.createElement("style");
    css.textContent = CSS;
    document.head.appendChild(css);
    this.root.className = "evt";
    document.body.appendChild(this.root);
  }

  /** Ouvre l'événement ; `choisir(i)` reçoit l'option prise. */
  ouvrir(e: Evenement, sur: string, choisir: (i: number) => void): void {
    this.ouvert = true;
    const r = this.root;
    r.innerHTML = "";
    const box = feuille("");
    // en-tête du registre : folio et date ; le titre en italique ; le récit avec sa vignette sépia
    const hd = document.createElement("div");
    hd.className = "hd";
    const g = document.createElement("span");
    g.textContent = `${tr("Registre de la citadelle")} · ${tr("folio")} ${romain(Math.max(1, this.folio())).toUpperCase()}`;
    const d = document.createElement("span");
    d.textContent = dateRegistre(this.jour());
    hd.append(g, d);
    const defile = document.createElement("div");
    defile.className = "defile";
    const s = document.createElement("div");
    s.className = "sur";
    s.textContent = sur;
    // la date est déjà dans l'en-tête : la ligne du dessus ne sert qu'aux lunes de sang et au récit de mission
    if (e.ty !== "L" && e.ty !== "B") s.style.display = "none";
    const h = document.createElement("h1");
    h.textContent = tr(e.t);
    const rc = document.createElement("div");
    rc.className = "rc";
    const p = document.createElement("p");
    p.textContent = tr(e.tx);
    rc.appendChild(p);
    if (VIGNETTE) {
      const im = document.createElement("img");
      im.src = VIGNETTE;
      im.alt = "";
      // fiche de lune de sang (ty « L ») : la vignette rougit (fil événements, 2026-12-17)
      if (e.ty === "L") im.className = "sang";
      rc.appendChild(im);
    }
    const cor = document.createElement("div");
    cor.className = "lst";
    defile.append(s, h, rc, cor);
    const st = this.stocks();
    // l'option gratuite en dernier
    const ordre = e.o.map((o, i) => ({ o, i })).sort((a, b) => Number(Object.keys(a.o[1]).length === 0) - Number(Object.keys(b.o[1]).length === 0));
    let rang = 0;
    for (const { o, i } of ordre) {
      const [nom, cout, eff] = o;
      const b = document.createElement("button");
      b.className = "opt";
      const num = document.createElement("span");
      num.className = "n";
      num.textContent = `${romain(++rang)}.`;
      const n = document.createElement("span");
      n.className = "nom";
      n.textContent = tr(nom);
      const c = document.createElement("span");
      c.className = "c";
      let ok = true;
      const cles = Object.keys(cout);
      if (!cles.length) c.innerHTML = `<span class="fr">${tr("sans frais")}</span>`;
      for (const k of cles) {
        const stock = STOCK_DE[k] ?? k;
        const assez = (st[stock] ?? 0) >= cout[k];
        ok &&= assez;
        const sp = document.createElement("span");
        if (!assez) sp.className = "non";
        sp.append(icone(stock), `\u202f${cout[k]}`);
        c.appendChild(sp);
      }
      const ef = document.createElement("span");
      ef.className = "e";
      ef.innerHTML = effets(eff);
      b.append(num, n, c, ef);
      b.disabled = !ok;
      // deux temps (Thomas, 2026-12-17) : un premier clic choisit l'option, un second (ou « Confirmer ») la valide
      b.onclick = () => {
        if (this.direct || choisie === i) {
          this.fermer();
          choisir(i);
          return;
        }
        choisie = i;
        cor.querySelectorAll(".opt").forEach((x) => x.classList.toggle("choisie", x === b));
        pied.innerHTML = "";
        const conf = document.createElement("button");
        conf.className = "conf";
        conf.textContent = `${tr("Confirmer")} : ${tr(nom)}`;
        conf.onclick = () => {
          this.fermer();
          choisir(i);
        };
        pied.appendChild(conf);
      };
      cor.appendChild(b);
    }
    let choisie = -1;
    const pied = document.createElement("div");
    pied.className = "pied";
    pied.textContent = tr("Le temps est suspendu jusqu'à votre décision.");
    defile.appendChild(pied);
    box.append(hd, defile, sceau("D"));
    r.appendChild(box);
    r.classList.add("on");
    // les jauges d'influence restent visibles à droite pour décider en connaissance de cause (Thomas, 2026-12-17)
    const fac = document.querySelector<HTMLElement>(".fac");
    const q = fac?.getBoundingClientRect();
    if (fac && q && q.width > 0) {
      const droite = Math.max(12, window.innerWidth - q.left + 12);
      r.style.paddingRight = `${droite}px`;
      r.style.paddingLeft = "12px";
      box.style.width = `min(840px, calc(100vw - ${droite + 24}px))`;
      fac.classList.add("audessus");
    }
  }

  /** Récit de début de mission : une seule option, « Commencer ». */
  briefing(sur: string, titre: string, texte: string, fin: () => void): void {
    this.direct = true;
    this.ouvrir({ id: "briefing", t: titre, th: "lune", ty: "B", an: [], tx: texte, o: [[tr("Commencer"), {}, {}]] }, sur, () => fin());
    this.root.querySelector(".pied")?.remove();
    this.root.querySelector(".reg")?.classList.add("bref");
    this.root.querySelectorAll(".opt .c, .opt .e").forEach((x) => x.remove());
  }

  /** Une seule option (récit de mission) : pas de confirmation. */
  private direct = false;

  fermer(): void {
    this.direct = false;
    this.ouvert = false;
    this.root.classList.remove("on");
    document.querySelector(".fac")?.classList.remove("audessus");
  }
}

function icone(stock: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(22 * dpr);
  c.style.width = c.style.height = "22px";
  const g = c.getContext("2d")!;
  const trace = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, 22, 22);
    picto(g, stock, 11, 11, 22 * 0.4, 1, "couleur");
  };
  trace();
  quandPicto(stock, "couleur", trace);
  return c;
}

/** Effets en texte d'encre : « Aristocrates ↗ · Peur ↘ », vert si c'est bon pour le royaume (la Peur qui monte est rouge). */
function effets(e: Effets): string {
  const F: [keyof Effets, string][] = [["a", "Aristocrates"], ["m", "Miliciens"], ["c", "Clergé"]];
  const out = F.filter(([k]) => e[k]).map(([k, nom]) => mot(tr(nom), e[k]!, e[k]! > 0));
  if (e.p) out.push(mot(tr("Peur"), e.p, e.p < 0));
  return out.join(" · ");
}
function mot(nom: string, n: number, bon: boolean): string {
  const f = (n > 0 ? "↗" : "↘").repeat(Math.min(3, Math.abs(n)));
  return `<span class="${bon ? "bien" : "mal"}">${nom}\u202f${f}</span>`;
}
