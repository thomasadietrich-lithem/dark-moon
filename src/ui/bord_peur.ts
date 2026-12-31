/**
 * D336 : l'ombre qui bat au bord de l'écran quand la Peur est haute (réglages : src/data/bord_peur.ts).
 * Au-dessus de la carte, sous les cases de l'interface, et transparente au toucher. Les trois voiles sont peints une
 * seule fois, en petit ; ensuite seules leur opacité et leur échelle bougent, donc rien n'est redessiné à chaque image.
 */
import { BORD_PEUR as R, niveauBord } from "../data/bord_peur";

const CSS = `.bpeur{position:fixed;inset:0;z-index:4;overflow:hidden;pointer-events:none;visibility:hidden;transition:visibility 0s 1.4s}
.bpeur.n1,.bpeur.n2{visibility:visible;transition:none}
.bpeur canvas,.bpeur div{position:absolute;inset:0;width:100%;height:100%}
.bpeur>*{opacity:0;transition:opacity 1.4s ease-in-out}
.bpeur .v1{transform:scale(1.07)}
.bpeur .v2{transform:scale(1.045)}
.bpeur.n1 .v1{opacity:1}
.bpeur.n2 .v1{opacity:.65}
.bpeur.n2 .v2{opacity:1}
.bpeur.n1 .bat{opacity:${R.poulsDoux}}
.bpeur.n2 .bat{opacity:1}
.bpeur .bat canvas{opacity:0;animation:bpeur ${R.battement}s linear infinite paused}
.bpeur.n1 .bat canvas{animation-play-state:running}
.bpeur.n2 .bat canvas{animation-duration:${R.battementFort}s;animation-play-state:running}
.bpeur.fige .bat canvas{animation:none}
@keyframes bpeur{0%,30%,56%,100%{opacity:0;transform:scale(1.05)}16%{opacity:1;transform:scale(1);animation-timing-function:ease-in}28%{opacity:.08;transform:scale(1.045)}40%{opacity:.6;transform:scale(1.02);animation-timing-function:ease-in}}`;

export class BordPeur {
  private el = document.createElement("div");
  private etat = "";
  private peint = "";

  constructor() {
    const st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
    this.el.className = "bpeur";
    document.body.appendChild(this.el);
  }

  /** À chaque image : `visible` = carte à l'écran, sans menu ; en pause, l'ombre reste mais ne bat plus. */
  maj(peur: number, visible: boolean, pause: boolean): void {
    const n = visible ? niveauBord(peur) : 0;
    if (n) this.peindre();
    const etat = `bpeur${n ? ` n${n}` : ""}${pause ? " fige" : ""}`;
    if (etat === this.etat) return;
    this.etat = etat;
    this.el.className = etat;
  }

  private peindre(): void {
    const H = 104, W = Math.max(H, Math.round((H * window.innerWidth) / Math.max(1, window.innerHeight)));
    const cle = `${W}`;
    if (cle === this.peint) return;
    this.peint = cle;
    const bat = document.createElement("div");
    bat.className = "bat";
    bat.append(voile(W, H, R.pouls.largeur, R.pouls.force, ""));
    this.el.replaceChildren(voile(W, H, R.voile.largeur, R.voile.force, "v1"), voile(W, H, R.voileFort.largeur, R.voileFort.force, "v2"), bat);
  }
}

/** Voile noir, plein au bord et nul à `largeur`, avec des coins arrondis. */
function voile(W: number, H: number, largeur: number, force: number, classe: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.className = classe;
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!, im = g.createImageData(W, H), l = largeur * H, r = 0.223 * H;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = Math.min(x + 0.5, W - x - 0.5), dy = Math.min(y + 0.5, H - y - 0.5);
      const d = dx < r && dy < r ? Math.max(0, r - Math.hypot(r - dx, r - dy)) : Math.min(dx, dy), i = (y * W + x) * 4;
      im.data[i] = 6;
      im.data[i + 1] = 4;
      im.data[i + 2] = 8;
      im.data[i + 3] = 255 * force * Math.pow(1 - Math.min(1, d / l), 1.9);
    }
  g.putImageData(im, 0, 0);
  return c;
}
