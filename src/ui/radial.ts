/**
 * Menu circulaire autour d'une case (v0.0.10) : les choix s'ouvrent en arc, du côté où il y a de la place
 * (vers le centre de l'écran : au-dessus, en dessous, à droite ou à gauche de la case). Toucher un choix montre
 * la fiche : illustration du bâtiment, durée, prix (en gris si on n'a pas les moyens), puis Valider.
 */
import { marquerBouton, marquerPrix } from "./prixvivants";
import { TELEPHONE } from "../data/interface";
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";
import { NOM_STOCK, PICTO_STOCK, STOCKS, type Prix, type Stock } from "../data/batiments";

/**
 * Emplacements préférés par type (Thomas, 2026-12-17 20 h 41) : la roue reste dynamique, mais quand elle a le choix,
 * chaque bouton revient à la même place (le stockage toujours au même endroit). Six places, de 60° en 60°, à partir du
 * haut et dans le sens des aiguilles d'une montre.
 */
const PLACE_PREFEREE: Record<string, number> = { maison: 0, boussole: 0, drapeau: 0, epees: 5, caisse: 1, loupe: 2, citadelle: 4 };
/** Places de la roue : six au moins, davantage s'il y a plus de choix (C144 : sept choix se chevauchaient). */
function places(n: number): number[] {
  const N = Math.max(6, n);
  return Array.from({ length: N }, (_, k) => -Math.PI / 2 + (k * 2 * Math.PI) / N);
}

function placerAngles(choix: Choix[], sx: number, sy: number, R: number, rx: number, ry: number, rw: number, rh: number): number[] | null {
  const SIX = places(choix.length);
  const N = SIX.length;
  // une place est permise si le bouton reste dans l'écran utile (sous le bandeau, avant les jauges d'influence)
  const ok = SIX.map((a) => {
    const x = sx + Math.cos(a) * R, y = sy + Math.sin(a) * R;
    return x > rx + 40 && x < rx + rw - 120 && y > ry + 90 && y < ry + rh - 70;
  });
  if (ok.filter(Boolean).length < choix.length) return null;
  const pris = new Array(N).fill(false);
  const out: number[] = new Array(choix.length);
  // d'abord ceux qui ont une place préférée, puis les autres (bâtiment de case : en haut par défaut)
  const ordre = choix.map((c, i) => i).sort((i, j) => (PLACE_PREFEREE[choix[i].picto] === undefined ? 1 : 0) - (PLACE_PREFEREE[choix[j].picto] === undefined ? 1 : 0));
  for (const i of ordre) {
    // place préférée (en sixièmes de tour) ramenée à la plus proche des N places
    const pref = Math.round(((PLACE_PREFEREE[choix[i].picto] ?? 0) * N) / 6) % N;
    // la place libre et permise la plus proche de la préférée (à égalité, sens des aiguilles d'une montre)
    let best = -1;
    for (let e = 0; e < 2 * N; e++) {
      const d = e % 2 ? -Math.ceil(e / 2) : e / 2;
      const k = (((pref + d) % N) + N) % N;
      if (ok[k] && !pris[k]) { best = k; break; }
    }
    if (best < 0) return null;
    pris[best] = true;
    out[i] = SIX[best];
  }
  return out;
}

export interface Choix { picto: string; nom: string; detail: string; duree: number; prix: Prix; valider(): void; sansDuree?: boolean; sous?: Choix[]; bloque?: string; /** Âge qu'il faut atteindre (cadenas et « Âge II » sur la roue). */ age?: number; /** Cadenas avec ce texte (ex. « Mission 3 ») : règle grisée par la prise en main. */ verrou?: string; /** Détail en lignes mises en forme (remplace detail). */ detailHtml?: string; /** Style du picto (« couleur » pour les âges). */ style?: string }

function dessin(p: string, d: number, alpha = 1, style?: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(d * dpr);
  c.style.width = c.style.height = `${d}px`;
  const g = c.getContext("2d")!;
  const trace = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, d, d);
    picto(g, p, d / 2, d / 2, d * 0.34, alpha, style);
  };
  trace();
  if (style) quandPicto(p, style, trace);
  return c;
}

/** Durée en mois et jours, lisible. */
export function duree(j: number): string {
  const m = Math.floor(j / 30);
  const r = Math.round(j - m * 30);
  if (m && r) return `${m} ${tr("mois")} ${r} ${tr("j")}`;
  return m ? `${m} ${tr("mois")}` : `${r} ${tr("j")}`;
}

/** Cadenas de fer forgé (C141) : anse et corps, à la place de l'emoji. */
const CADENAS = `<svg viewBox="0 0 10 12"><path d="M2.6 5.2V3.6a2.4 2.4 0 0 1 4.8 0v1.6" fill="none" stroke="#c9b37a" stroke-width="1.4"/><rect x="1" y="5" width="8" height="6.4" rx="1.2" fill="#c9a24e" stroke="#5a4320" stroke-width=".8"/><circle cx="5" cy="7.6" r=".9" fill="#3a2a14"/><path d="M5 8.2v1.6" stroke="#3a2a14" stroke-width=".8"/></svg>`;

export class MenuCirculaire {
  private root = document.createElement("div");
  ouvert = false;
  /** Appelé quand le menu se ferme (pour désélectionner la case). */
  quandFerme: () => void = () => {};

  constructor(private stocks: () => Record<Stock, number>) {
    const css = document.createElement("style");
    css.textContent = `
      .rad .fi.gris button,.rad .fi.gris .px{opacity:.4!important;filter:grayscale(1)}
      .rad{position:fixed;inset:0;z-index:15;display:none;font-family:Georgia,serif;color:#f2ecdc}
      .rad.on{display:block}
      .rad .roue{position:absolute;box-sizing:border-box;border-radius:50%;pointer-events:none;border-style:solid;border-color:rgba(18,14,30,.42);box-shadow:0 0 0 1px rgba(255,214,120,.28),inset 0 0 0 1px rgba(255,214,120,.28),0 4px 18px rgba(0,0,0,.35);transform:translate(-50%,-50%) scale(.55) rotate(-40deg);opacity:0;transition:transform .32s cubic-bezier(.2,1.3,.4,1),opacity .25s}
      .rad .roue.on{transform:translate(-50%,-50%) scale(1) rotate(0);opacity:1}
      .rad .it{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;background:none;border:0;padding:0;cursor:pointer;color:inherit;font:inherit;font-size:11px;text-shadow:0 1px 2px #000;opacity:0;transition:opacity .18s, transform .18s}
      .rad.on .it{opacity:1}
      .rad .it.verr canvas{filter:grayscale(.8) brightness(.7);border-color:rgba(200,190,170,.35)}
      .rad .it em{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:3px;white-space:nowrap;font-style:normal;font-size:10px;line-height:14px;padding:1px 6px 1px 4px;border-radius:8px;background:linear-gradient(#4a4540,#2c2824);color:#f2dca4;border:1px solid rgba(214,190,140,.55);box-shadow:0 1px 3px rgba(0,0,0,.6)}
      .rad .it em svg{width:10px;height:12px;flex:none}
      .rad .it canvas{border-radius:50%;background:rgba(14,12,24,.86);border:2px solid rgba(255,214,120,.55);box-shadow:0 2px 8px rgba(0,0,0,.5)}
      .rad .it.sel canvas{border-color:#ffd678;box-shadow:0 0 0 3px rgba(255,214,120,.45)}
      .rad .fi{position:absolute;width:210px;box-sizing:border-box;background:rgba(14,12,24,.94);border:1px solid rgba(255,214,120,.45);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;font-size:13px}
      .rad .fi h3{margin:0;font-weight:normal;font-size:16px}
      .rad .fi small{opacity:.7}
  .rad .fi small.dh{opacity:1;display:flex;flex-direction:column;gap:3px;margin:4px 0 2px;font-size:13px;line-height:1.3;color:#d8cfbd}
  .rad .fi small.dh .ie{display:block}
  .rad .fi small.dh em{opacity:.7}
  .rad .fi small.dh b{font-weight:600}
  .rad .fi small.dh .bien{color:#8fd16a}
  .rad .fi small.dh .mal{color:#f08a74}
  .rad .fi small.dh .ie.mal b{color:#f08a74}
      .rad .px{display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:center}
      .rad .fi{position:absolute}
      .rad .fi>button.x.x{position:absolute;top:2px;right:4px;width:22px;height:22px;min-width:0;padding:0;border:none;background:none;color:#f2ecdc;opacity:.7;font-size:18px;line-height:20px;cursor:pointer;pointer-events:auto}
      .rad .fi>button.x.x:hover{opacity:1}
      .rad .px span.pp{display:inline-flex;align-items:center;gap:3px;font-weight:bold}
      .rad .px span.pp b{font-weight:bold}
      .rad .px span.non{color:#8a8494;filter:grayscale(1);opacity:.55}
      .rad .fi button{font:inherit;color:inherit;background:rgba(255,214,120,.2);border:1px solid #ffd678;border-radius:6px;padding:6px 16px;cursor:pointer}
      .rad .fi button:disabled{opacity:.4;cursor:default;border-color:#777;background:none}
      .rad .fi.court{width:auto;min-width:128px;padding:0;gap:0;transform:translate(-50%,-100%);background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;overflow:visible;box-shadow:0 2px 8px rgba(0,0,0,.5)}
      .rad .fi.court>button.x.x{top:-12px;right:-12px;width:24px;height:24px;border-radius:50%!important;padding:0!important;background:#1c1830;border:1px solid rgba(255,214,120,.55);opacity:1;font-size:14px;line-height:22px;box-shadow:0 1px 4px rgba(0,0,0,.5)}
      .rad .fi.court button{width:100%;border-radius:7px 7px 0 0!important;background:none;border:0;border-radius:0;padding:8px 18px 4px;font-size:15px;letter-spacing:.04em;color:#f2ecdc}
      .rad .fi.court button:hover:not(:disabled){background:rgba(255,214,120,.14)}
      .rad .fi.court button:disabled{background:none;opacity:.45}
      .rad .fi.court .px{padding:0 12px 7px;font-size:12px;opacity:.75}
      .rad .fi.court.libre::after{display:none}
      .rad .fi.court::after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:rgba(255,214,120,.45)}`;
    document.head.appendChild(css);
    this.root.className = "rad";
    this.root.addEventListener("pointerdown", (e) => {
      if (e.target !== this.root) return;
      this.fermer();
      // le toucher qui ferme le menu peut aussi choisir une escouade sous le doigt (Thomas, 2026-12-17)
      this.surFond?.(e.clientX, e.clientY);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.ouvert) this.fermer();
    });
    document.body.appendChild(this.root);
  }

  /** Ouvre le menu autour du point (sx, sy) ; le cadre (rx, ry, rw, rh) sert à choisir le côté. */
  ouvrir(sx: number, sy: number, choix: Choix[], rx: number, ry: number, rw: number, rh: number): void {
    this.root.innerHTML = "";
    if (!choix.length) return this.fermer();
    // côté franc où il y a le plus de place : au-dessus (sous le bandeau), en dessous, à droite (avant les factions) ou à gauche
    const place: [number, number][] = [
      [-Math.PI / 2, (sy - ry - 90) * 1.15],
      [Math.PI / 2, (ry + rh - sy) * 1.15],
      [0, rx + rw - 120 - sx],
      [Math.PI, sx - rx],
    ];
    const dir = place.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    // téléphone (Thomas, 2026-12-17 22 h 12 : « contre-intuitives sur mobile ») : la case vient d'abord au centre de
    // l'écran, puis la roue s'ouvre un peu plus petite pour tenir en entier, chaque bouton à sa place préférée
    const k = Math.min(window.innerWidth, window.innerHeight) < TELEPHONE.petitCote ? Math.max(0.75, Math.min(1, rh / 490)) : 1;
    // au-delà de six choix, le cercle s'élargit pour que pastilles et noms ne se touchent pas (C144)
    const R = Math.round(Math.max(84, 86 / (2 * Math.sin(Math.PI / Math.max(6, choix.length)))) * k);
    const pas = Math.min(0.95, (2 * Math.PI) / Math.max(6, choix.length));
    const items: HTMLButtonElement[] = [];
    // roue de sélection translucide qui s'ouvre sous les choix (Thomas, 2026-12-16)
    const roue = (rayon: number, epais: number) => {
      const o = document.createElement("div");
      o.className = "roue";
      const d = 2 * (rayon + epais / 2);
      o.style.cssText = `left:${sx}px;top:${sy}px;width:${d}px;height:${d}px;border-width:${epais}px`;
      this.root.prepend(o);          // sous tous les choix
      requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("on")));
      return o;
    };
    roue(R, Math.round(66 * k));
    const angles = placerAngles(choix, sx, sy, R, rx, ry, rw, rh) ?? choix.map((_, i) => dir + (i - (choix.length - 1) / 2) * pas);
    choix.forEach((c, i) => {
      const a = angles[i];
      const b = document.createElement("button");
      b.className = "it";
      b.dataset.picto = c.picto;
      b.style.left = `${sx + Math.cos(a) * R}px`;
      b.style.top = `${sy + Math.sin(a) * R}px`;
      const n = document.createElement("span");
      n.textContent = c.nom;
      // Stockage et Maisons : pastilles peintes en couleur (Thomas, 2026-12-18 : s2 et m1)
      b.append(dessin(c.picto, Math.round(50 * Math.max(0.88, k)), 1, c.style ?? (c.picto === "caisse" || c.picto === "maison" ? "couleur" : undefined)), n);
      if (c.age || c.verrou) {
        b.classList.add("verr");
        const g = document.createElement("em");
        g.innerHTML = `${CADENAS}${c.verrou ?? `${tr("Âge")} ${["", "I", "II", "III", "IV", "V"][c.age ?? 0]}`}`;
        // posé sur le bas de la pastille, pas en dessous (Thomas, 2026-12-18, C141)
        g.style.top = `${Math.round(50 * Math.max(0.88, k)) - 16}px`;
        b.append(g);
      }
      b.onclick = () => {
        // retoucher un choix déjà ouvert le referme (deuxième roue ou bulle ; Thomas, 2026-12-16)
        const ouvert = b.classList.contains("sel");
        this.root.querySelectorAll(".it.sous, .fi, .roue.deux").forEach((x) => x.remove());
        items.forEach((x) => x.classList.toggle("sel", !ouvert && x === b));
        if (ouvert) return;
        if (c.sous) {
          // deuxième cercle (Thomas, 2026-12-16 : « au clic, ça ouvre une deuxième rangée de bâtiments ») : les dépôts
          const R2 = R + Math.round(78 * k);
          const pas2 = Math.min(0.5, 2.4 / Math.max(1, c.sous.length));
          // C120 : un tronçon d'anneau sous les seuls choix, pas un cercle entier qui recouvre la carte
          const o2 = roue(R2, Math.round(58 * k));
          o2.classList.add("deux");
          const demi = ((c.sous.length - 1) / 2) * pas2 + 0.42;
          const deb = ((a - demi) * 180) / Math.PI + 90, ouv = (2 * demi * 180) / Math.PI;
          const m = `conic-gradient(from ${deb.toFixed(1)}deg, #000 0deg ${ouv.toFixed(1)}deg, transparent ${(ouv + 0.5).toFixed(1)}deg)`;
          o2.style.setProperty("-webkit-mask-image", m);
          o2.style.setProperty("mask-image", m);
          const sousItems: HTMLButtonElement[] = [];
          c.sous.forEach((s, j) => {
            // j (et non k, l'échelle) : l'indice écrasait l'échelle et grossissait les pictos (C119)
            const a2 = a + (j - (c.sous!.length - 1) / 2) * pas2;
            const b2 = document.createElement("button");
            b2.className = "it sous";
            b2.style.left = `${sx + Math.cos(a2) * R2}px`;
            b2.style.top = `${sy + Math.sin(a2) * R2}px`;
            const n2 = document.createElement("span");
            n2.textContent = s.nom;
            b2.append(dessin(s.picto, Math.round(44 * Math.max(0.88, k))), n2);
            if (s.age || s.verrou) {
              b2.classList.add("verr");
              const g = document.createElement("em");
              g.innerHTML = `${CADENAS}${s.verrou ?? `${tr("Âge")} ${["", "I", "II", "III", "IV", "V"][s.age ?? 0]}`}`;
              g.style.top = `${Math.round(44 * Math.max(0.88, k)) - 16}px`;
              b2.append(g);
            }
            b2.onclick = () => {
              const ouvert2 = b2.classList.contains("sel");
              this.root.querySelectorAll(".fi").forEach((x) => x.remove());
              sousItems.forEach((x) => x.classList.toggle("sel", !ouvert2 && x === b2));
              if (ouvert2) return;
              this.fiche(s, sx + Math.cos(a2) * (R2 + 64 * k), sy + Math.sin(a2) * (R2 + 64 * k), a2, rx, ry, rw, rh);
            };
            sousItems.push(b2);
            this.root.appendChild(b2);
          });
          return;
        }
        this.fiche(c, sx + Math.cos(a) * (R + 70 * k), sy + Math.sin(a) * (R + 70 * k), a, rx, ry, rw, rh);
      };
      items.push(b);
      this.root.appendChild(b);
    });
    this.ouvert = true;
    this.root.classList.remove("on");
    void this.root.offsetWidth;
    this.root.classList.add("on");
    if (choix.length === 1) items[0].click();
  }

  /**
   * Proposition simple, sans menu circulaire (Thomas, 2026-12-16) : pour explorer une case inconnue ou revendiquer
   * une case voisine. Une bulle au-dessus de la case : le bouton, puis le prix.
   */
  proposer(sx: number, sy: number, c: Choix, cadre?: { x: number; y: number; w: number; h: number }): void {
    this.root.innerHTML = "";
    const f = document.createElement("div");
    f.className = "fi court";
    const croix = document.createElement("button");
    croix.className = "x";
    croix.textContent = "×";
    croix.title = tr("Fermer");
    croix.onclick = (ev) => {
      ev.stopPropagation();
      this.fermer();
    };
    f.append(croix);
    const px = this.prix(c);
    const b = document.createElement("button");
    b.textContent = c.nom;
    b.disabled = !px.ok || !!c.bloque;
    marquerBouton(b, c.prix, !!c.bloque);
    b.onclick = () => {
      c.valider();
      this.fermer();
    };
    f.append(b, px.el);
    // bloqué (ex. une seule exploration à la fois) : titre et prix grisés, sans phrase (Thomas, 2026-12-16)
    if (c.bloque) {
      f.classList.add("gris");
      f.title = c.bloque;
    }
    f.style.left = `${sx}px`;
    f.style.top = `${sy - 26}px`;
    this.root.appendChild(f);
    this.ouvert = true;
    this.root.classList.add("on");
    this.caser(f, sx, sy, cadre);
  }

  /**
   * Garde la bulle dans le cadre de la carte et hors des widgets (Thomas, 2026-12-16) : au-dessus de la case si la
   * place est libre, sinon en dessous, puis décalée sur le côté.
   */
  private caser(f: HTMLElement, sx: number, sy: number, cadre?: { x: number; y: number; w: number; h: number }): void {
    const vw = window.innerWidth, vh = window.innerHeight;
    const c = cadre ?? { x: 0, y: 0, w: vw, h: vh };
    const obs = Array.from(document.querySelectorAll<HTMLElement>(".bdo .wid, .bdc, .fac, .res"))
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
    const r0 = f.getBoundingClientRect();
    const w = r0.width, h = r0.height, m = 6;
    const gene = (x: number, y: number) => obs.filter((o) => x < o.right + m && x + w > o.left - m && y < o.bottom + m && y + h > o.top - m);
    const dedans = (x: number, y: number) => x >= c.x + m && y >= c.y + m && x + w <= c.x + c.w - m && y + h <= c.y + c.h - m;
    const cand: [number, number][] = [];
    for (const y of [sy - 26 - h, sy + 26]) for (const dx of [0, -0.5, 0.5, -1, 1, -1.5, 1.5]) cand.push([sx - w / 2 + dx * w, y]);
    let best = cand[0], score = Infinity;
    for (const [x0, y0] of cand) {
      const x = Math.min(Math.max(x0, c.x + m), c.x + c.w - w - m);
      const y = Math.min(Math.max(y0, c.y + m), c.y + c.h - h - m);
      const s = gene(x, y).length * 1000 + (dedans(x0, y0) ? 0 : 100) + Math.hypot(x + w / 2 - sx, y + h / 2 - sy) / 10;
      if (s < score) [score, best] = [s, [x, y]];
    }
    f.style.transform = "none";
    f.classList.add("libre");
    f.style.left = `${Math.round(best[0])}px`;
    f.style.top = `${Math.round(best[1])}px`;
  }

  private prix(c: Choix): { el: HTMLDivElement; ok: boolean } {
    const px = document.createElement("div");
    px.className = "px";
    const st = this.stocks();
    let ok = true;
    for (const k of STOCKS) {
      const v = c.prix[k];
      if (!v) continue;
      const s = document.createElement("span");
      const assez = st[k] >= v;
      ok &&= assez;
      // prix en pictos colorés, sans nom (Thomas, 2026-12-16) ; gris quand la ressource manque, sans barre
      s.className = assez ? "pp" : "pp non";
      marquerPrix(s, k, v);
      s.title = tr(NOM_STOCK[k]);
      const ic = document.createElement("canvas");
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ic.width = ic.height = Math.round(20 * dpr);
      ic.style.width = ic.style.height = "20px";
      const gi = ic.getContext("2d")!;
      const trace = () => {
        gi.setTransform(dpr, 0, 0, dpr, 0, 0);
        gi.clearRect(0, 0, 20, 20);
        picto(gi, PICTO_STOCK[k], 10, 10, 20 * 0.4, 1, "couleur");
      };
      trace();
      quandPicto(PICTO_STOCK[k], "couleur", trace);
      const nb = document.createElement("b");
      nb.textContent = String(v);
      s.append(ic, nb);
      px.appendChild(s);
    }
    if (!px.childElementCount) px.textContent = tr("Gratuit");
    return { el: px, ok };
  }

  private fiche(c: Choix, x: number, y: number, dir: number, rx: number, ry: number, rw: number, rh: number): void {
    this.root.querySelector(".fi")?.remove();
    const f = document.createElement("div");
    f.className = "fi";
    // une croix pour fermer chaque bulle (Thomas, 2026-12-16)
    const croix = document.createElement("button");
    croix.className = "x";
    croix.textContent = "×";
    croix.title = tr("Fermer");
    croix.onclick = (ev) => {
      ev.stopPropagation();
      f.remove();
      this.root.querySelectorAll(".it.sel").forEach((x) => x.classList.remove("sel"));
    };
    f.append(croix);
    const h = document.createElement("h3");
    h.textContent = c.nom;
    const d = document.createElement("small");
    if (c.detailHtml) {
      d.className = "dh";
      d.innerHTML = c.detailHtml;
    } else d.textContent = c.sansDuree ? c.detail : `${c.detail} · ${duree(c.duree)}`;
    const { el: px, ok } = this.prix(c);
    const b = document.createElement("button");
    b.textContent = tr("Valider");
    b.disabled = !ok;
    marquerBouton(b, c.prix, !!c.bloque);
    b.onclick = () => {
      c.valider();
      this.fermer();
    };
    // bulle de validation : pictos en couleur plutôt que translucides (Thomas, 2026-12-17)
    if (c.bloque) {
      b.disabled = true;
      b.textContent = c.bloque;
    }
    f.append(dessin(c.picto, 84, 1, "couleur"), h, d, px, b);
    this.root.appendChild(f);
    const w = 210, hh = f.offsetHeight || 220;
    let left = x - w / 2 + Math.cos(dir) * (w / 2 - 20);
    let top = y - hh / 2 + Math.sin(dir) * (hh / 2 - 20);
    left = Math.min(rx + rw - w - 8, Math.max(rx + 8, left));
    top = Math.min(ry + rh - hh - 8, Math.max(ry + 80, top));
    f.style.left = `${left}px`;
    f.style.top = `${top}px`;
  }

  /** Appelé quand on touche hors des bulles (coordonnées écran), après la fermeture. */
  surFond?: (x: number, y: number) => void;

  fermer(): void {
    if (this.ouvert) this.quandFerme();
    this.ouvert = false;
    this.root.classList.remove("on");
    this.root.innerHTML = "";
  }
}
