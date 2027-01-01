/**
 * Bandes ennemies et mêlées sur la carte (fil troupes, validé par Thomas le 2026-12-16 : « implémente »).
 * Images : art/troupes/exporter.py (un homme par type : debout, en frappe, à terre ; le porteur en 6 images).
 * - Bande au repos : le porteur et ses membres en petit groupe désordonné, chacun tourné à sa façon, qui flânent.
 * - Mêlée : au contact, les hommes quittent leur groupe et se mêlent, chacun face à un adversaire ; plus il y a de
 *   renforts, plus la zone s'élargit et plus les duels changent vite. Les étendards restent derrière leurs hommes.
 * - Jauges de vie au-dessus des étendards, par à-coups ; étoile de grade à gauche et fine barre d'XP bleue dessous.
 * - Fin : rayons d'or autour du vainqueur, l'étendard du vaincu tombe dans la poussière, cercles dorés de grade.
 *   Pas de bandeau « Victoire » ni « Défaite » (Thomas).
 */
import type { Ctx } from "./pictos";
import { dessinerFeuBrasero } from "./brasero_fx";
import { tr } from "../i18n/i18n";
import { niveauBrigands } from "../data/brigands";

declare const __TROUPES__: {
  meta: { u: number; images: Record<string, { w: number; h: number; ax: number; ay: number; torches?: [number, number][] }> };
  images: Record<string, string>;
  /** D246 (fil TROUPES, 28/12) : une planche par type, 16 orientations × 3 poses (garde, coup, élan). */
  orient?: { meta: { u: number; orientations: number; poses: string[]; types: Record<string, { w: number; h: number; cases: (number | [number, number][])[][] }> }; images: Record<string, string> };
};

const U_CARTE = 6;
const META = __TROUPES__.meta;
const K = U_CARTE / META.u;
const IM: Record<string, HTMLImageElement> = {};
for (const [n, src] of Object.entries(__TROUPES__.images)) {
  const im = new Image();
  im.src = src;
  // décodée tout de suite, pas au premier affichage d'une bande (audit perf 2026-12-17)
  im.decode?.().catch(() => {});
  IM[n] = im;
}
export { typeAllie } from "../core/rangs";
import { cranActuel, cranDe, cranLisse, poseMarche, poseMelee } from "../core/orientation";
export { cranDe, cranLisse, poseMelee };

/** Planches d'orientation (D246), décodées au chargement comme les autres images. */
const PL: Record<string, HTMLImageElement> = {};
for (const [n, src] of Object.entries(__TROUPES__.orient?.images ?? {})) {
  const im = new Image();
  im.src = src;
  im.decode?.().catch(() => {});
  PL[n] = im;
}
const ORIENT = __TROUPES__.orient?.meta;

/**
 * D248 (Thomas, 28/12 17 h 32) : un squelette est équipé selon le niveau de sa bande, de mains nues au niveau 1 jusqu'à
 * l'armure au niveau 5 ; niveau = nombre de crânes. Les autres familles ne changent pas.
 */
export function typeBande(famille: string, cranes: number): string {
  const n = Math.min(5, Math.max(1, Math.round(cranes)));
  if (famille === "brigands") return TYPES_BRIGANDS[niveauBrigands(n) - 1];
  return famille === "morts" && META.images[`morts_n${n}_homme0`] ? `morts_n${n}` : famille;
}
/** D431 (Thomas, 31/12 : « Il faut plusieurs niveau de brigands, visuellement aussi ») : affamés, brigands, pillards. */
const TYPES_BRIGANDS = ["brigands_n1", "brigands", "brigands_n3"];
/** D431 : figures différentes dans une même bande (fourche, gourdin, torche…), selon la place de l'homme. */
const VARIANTES: Record<string, string[]> = {
  brigands_n1: ["brigands_n1", "brigands_n1b", "brigands_n1c"],
  brigands: ["brigands", "brigandsb"],
  brigands_n3: ["brigands_n3", "brigands_n3b", "brigands_n3c"],
};
const variante = (type: string, i: number): string => { const v = VARIANTES[type]; return v ? v[i % v.length] : type; };
/** Famille d'un type, sans son niveau. */
const familleDe = (type: string): string => type.replace(/_n\d$/, "");
/** Type de l'étendard : celui du niveau s'il existe (brigands), sinon celui de la famille (squelettes). */
const familleEtendard = (type: string): string => (META.images[`${type}_plante0`] ? type : familleDe(type));

/**
 * Une figure, pieds en (x, y) : la case de sa planche (pose, cran) s'il y en a une, sinon l'ancienne image en miroir.
 * Un seul drawImage ; le contour sombre est fait une fois par planche, pas par case.
 */
function figure(g: Ctx, type: string, pose: number, cran: number, x: number, y: number, alpha = 1, flip = false): void {
  const o = ORIENT?.types[type], im = PL[type];
  // D270 : une planche sans pas de marche (poses 3 et 4) montre la garde
  const c = o?.cases[pose * 16 + cran] ?? o?.cases[cran];
  if (!c || !im || !im.complete || !im.naturalWidth) { sprite(g, `${type}_homme${pose > 2 ? 0 : pose}`, x, y, flip, alpha); return; }
  const [cx, cy, cw, ch, ax, ay, torches] = c as [number, number, number, number, number, number, [number, number][]?];
  const h = avecHalo(im);
  const p = h === im ? 0 : HALO_PAD, M = 2;
  g.save();
  g.globalAlpha *= alpha;
  g.drawImage(h, cx + p - M, cy + p - M, cw + 2 * M, ch + 2 * M, x + (-ax - M) * K, y + (-ay - M) * K, (cw + 2 * M) * K, (ch + 2 * M) * K);
  if (torches) {
    const t = performance.now() / 1000;
    for (const [tx, ty] of torches) {
      g.save();
      g.translate(x + (tx - ax) * K, y + (ty - ay) * K);
      g.scale(TORCHE, TORCHE);
      dessinerFeuBrasero(g, 0, 0, t, Math.round(x * 7 + y * 13 + tx), 0);
      g.restore();
    }
  }
  g.restore();
}
/** Le type a-t-il une planche d'orientation (alors plus de rotation ni de miroir) ? */
const oriente = (type: string): boolean => !!ORIENT?.types[type] && !!PL[type];
/** D270 : nombre de poses de la planche d'un type (3 : garde, coup, élan ; 5 : avec les deux pas de marche). */
const posesDe = (type: string): number => Math.floor((ORIENT?.types[type]?.cases.length ?? 0) / 16);

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Liseré clair autour des troupes (Thomas, 2026-12-17 : « davantage contraster les troupes pour qu'on puisse
 * facilement les identifier, quelle que soit la météo ») : une copie de chaque image avec un halo, faite une fois.
 */
const HALO_PAD = 6;
const halos = new Map<HTMLImageElement, HTMLCanvasElement>();
export function avecHalo(im: HTMLImageElement): HTMLCanvasElement | HTMLImageElement {
  const deja = halos.get(im);
  if (deja) return deja;
  if (!im.complete || !im.naturalWidth) return im;
  const c = document.createElement("canvas");
  c.width = im.naturalWidth + 2 * HALO_PAD;
  c.height = im.naturalHeight + 2 * HALO_PAD;
  const x = c.getContext("2d")!;
  // C546 (Thomas, 2026-12-22, planche lisibilite_purifier_v1 : « les troupes se perdent dans la neige ») : contour
  // SOMBRE de 1,5 à 2 px qui suit la silhouette (jamais de rectangle), au lieu du liseré clair
  x.shadowColor = "rgba(14,9,16,.95)";
  x.shadowBlur = 2.5;
  for (let k = 0; k < 4; k++) x.drawImage(im, HALO_PAD, HALO_PAD);
  x.shadowColor = "transparent";
  x.globalCompositeOperation = "source-over";
  x.drawImage(im, HALO_PAD, HALO_PAD);
  halos.set(im, c);
  return c;
}

/** Une image de la feuille, pied en (x, y) ; flip = regarde à gauche. */
function sprite(g: Ctx, nom: string, x: number, y: number, flip = false, alpha = 1, rot = 0): void {
  const m = META.images[nom];
  const im = IM[nom];
  if (!m || !im || !im.complete || !im.naturalWidth) return;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  const h = avecHalo(im);
  const p = h === im ? 0 : (HALO_PAD * m.w) / im.naturalWidth;
  g.drawImage(h, (-m.ax - p) * K, (-m.ay - p) * K, (m.w + 2 * p) * K, (m.h + 2 * p) * K);
  // D199 (fil TROUPES, 2026-12-27) : le feu des braseros, en tout petit, au bout de chaque torche des brigands
  if (m.torches && !nom.endsWith("_mort")) {
    const t = performance.now() / 1000;
    for (const [tx, ty] of m.torches) {
      g.save();
      g.translate((tx - m.ax) * K, (ty - m.ay) * K);
      g.scale(TORCHE, TORCHE);
      dessinerFeuBrasero(g, 0, 0, t, Math.round(x * 7 + y * 13 + tx), 0);
      g.restore();
    }
  }
  g.restore();
}
/** Taille du feu d'une torche, par rapport à celui d'un brasero (fil TROUPES : « environ 0,16 »). */
const TORCHE = 0.16;

/**
 * Porte-étendard, pieds en (x, y). D270 (Thomas, 29/12 : « Le porte-étendard n'a pas d'orientation ») : avec sa planche
 * (16 crans × phases du drap), il se tourne comme ses hommes (`cran`) ; le drap ondule en phases fondues l'une dans l'autre.
 */
function porteur(g: Ctx, type: string, x: number, y: number, t: number, alpha = 1, rot = 0, cran?: number): void {
  const f = familleEtendard(type);
  const o = ORIENT?.types[`${f}_porteur`];
  if (o && !rot && PL[`${f}_porteur`]) {
    const NP = Math.floor(o.cases.length / 16), ph = ((t / 1.5) * NP) % NP, k = Math.floor(ph), c = cran ?? 0;
    caseDe(g, `${f}_porteur`, k * 16 + c, x, y, alpha);
    caseDe(g, `${f}_porteur`, ((k + 1) % NP) * 16 + c, x, y, alpha * (ph - k));
    return;
  }
  // sans planche : l'ancien porteur de face, en 16 (ou 6) images par tour de 1,5 s
  const NP = META.images[`${f}_porteur15`] ? 16 : 6;
  const ph = ((t / 1.5) * NP) % NP;
  const k = Math.floor(ph);
  sprite(g, `${f}_porteur${k}`, x, y, false, alpha, rot);
  sprite(g, `${f}_porteur${(k + 1) % NP}`, x, y, false, alpha * (ph - k), rot);
}
/** Une case d'une planche, pieds en (x, y) (porte-étendards orientés). */
function caseDe(g: Ctx, nom: string, idx: number, x: number, y: number, alpha: number): void {
  const o = ORIENT?.types[nom], im = PL[nom], c = o?.cases[idx];
  if (!c || !im || !im.complete || !im.naturalWidth || alpha <= 0.002) return;
  const [cx, cy, cw, ch, ax, ay] = c as number[];
  const h = avecHalo(im);
  const p = h === im ? 0 : HALO_PAD, M = 2;
  g.save();
  g.globalAlpha *= alpha;
  g.drawImage(h, cx + p - M, cy + p - M, cw + 2 * M, ch + 2 * M, x + (-ax - M) * K, y + (-ay - M) * K, (cw + 2 * M) * K, (ch + 2 * M) * K);
  g.restore();
}
/**
 * D270 (Thomas, 29/12 : « Le porte-étendard devrait se battre sans faire nécessairement bouger le drapeau ») : en mêlée,
 * l'étendard est planté (le drap ondule doucement) et son porteur se bat à côté comme les autres.
 */
function etendardPlante(g: Ctx, type: string, x: number, y: number, t: number, alpha = 1): boolean {
  const f = familleEtendard(type);
  if (!META.images[`${f}_plante0`]) return false;
  const NP = 6, ph = ((t / 2.2) * NP) % NP, k = Math.floor(ph);
  sprite(g, `${f}_plante${k}`, x, y, false, alpha);
  sprite(g, `${f}_plante${(k + 1) % NP}`, x, y, false, alpha * (ph - k));
  return true;
}

/**
 * Le vrai étendard d'une bande cachée qui dépasse du brouillard (Thomas, 2026-12-17) : seulement le haut du porteur,
 * au-dessus de `coupe` (en coordonnées de carte), avec une lueur rouge qui pulse derrière.
 */
export function etendardHorsBrume(g: Ctx, famille: string, x: number, y: number, t: number, graine: number, coupe: number): void {
  const p = 0.5 + 0.5 * Math.sin(t * 2.1 + graine);
  const cy = coupe - 10;
  const r = 24 + 8 * p;
  const lu = g.createRadialGradient(x + 4, cy, 0, x + 4, cy, r);
  lu.addColorStop(0, `rgba(255,70,40,${(0.42 + 0.25 * p).toFixed(3)})`);
  lu.addColorStop(1, "rgba(255,40,20,0)");
  g.fillStyle = lu;
  g.fillRect(x + 4 - r, cy - r, 2 * r, 2 * r);
  g.save();
  g.beginPath();
  g.rect(x - 60, coupe - 200, 120, 200);
  g.clip();
  porteur(g, famille, x, y, t + graine);
  g.restore();
}

/** Membres d'une bande selon ses crânes (rangées, comme les maquettes). */
const RANGEES: Record<number, number[]> = { 1: [2, 2], 2: [3, 3], 3: [3, 3, 3], 4: [4, 4, 4], 5: [4, 5, 5, 4] };

/** Bande au repos ou en marche ; x, y = pied du porteur. */
/** Direction de la tête du loup dans son image (vers le haut à droite). */
const ANGLE_LOUP = Math.atan2(-1.2, 1);

/**
 * C498 (Thomas, 2026-12-21 19 h 13 : « les Z sont gris et ne se voient pas à travers la brume ») : « z z z » blanc-bleu
 * clair avec un fin contour sombre, dessinés dans la passe au-dessus des nuages ; ils grossissent en dézoomant (C482).
 */
export function dessinerZzz(g: Ctx, x: number, y: number, t: number, px = 1): void {
  g.save();
  g.textAlign = "center";
  g.lineJoin = "round";
  const e = Math.max(1, px * 1.6);
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.35 + i / 3) % 1;
    const a = Math.sin(ph * Math.PI);
    g.font = `bold ${Math.round((8 + i * 2 + ph * 3) * e)}px Georgia, serif`;
    const zx = x + (16 + ph * 14 + i * 3) * e, zy = y - (14 + ph * 26 + i * 4) * e;
    g.globalAlpha = a * 0.85;
    g.strokeStyle = "rgba(14,16,30,0.9)";
    g.lineWidth = 2.2 * e;
    g.strokeText("z", zx, zy);
    g.globalAlpha = a;
    g.fillStyle = "rgb(220,232,255)";
    g.fillText("z", zx, zy);
  }
  g.restore();
}

/**
 * C546 : ombre douce au sol et halo de camp sous une troupe (doré pour nous, rouge pour l'ennemi), en ellipse aplatie,
 * pour la détacher de la neige et des forêts.
 */
export function socleTroupe(g: Ctx, cx: number, cy: number, r: number, allie: boolean, force = 1): void {
  g.save();
  g.translate(cx, cy);
  g.scale(1, 0.42);
  const o = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.8);
  o.addColorStop(0, "rgba(10,6,12,0.42)");
  o.addColorStop(1, "rgba(10,6,12,0)");
  g.fillStyle = o;
  g.fillRect(-r, -r, 2 * r, 2 * r);
  const h = g.createRadialGradient(0, 0, r * 0.25, 0, 0, r);
  const c = allie ? "242,196,80" : "222,46,34";
  h.addColorStop(0, `rgba(${c},${(0.38 * force).toFixed(3)})`);
  h.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = h;
  g.fillRect(-r, -r, 2 * r, 2 * r);
  g.restore();
}

export function dessinerBande(g: Ctx, famille: string, cranes: number, x: number, y: number, t: number, graine: number, marche: boolean, dir?: [number, number], etat?: { dort?: boolean; eveil?: number; actif?: boolean; px?: number; sansOeil?: boolean }): void {
  const dort = !!etat?.dort && !marche;
  // C546 : ombre et halo rouge sous toute bande éveillée (l'endormie garde sa brume bleue)
  if (!dort) socleTroupe(g, x + 4, y + 11, 34, false, etat?.actif ? 1.15 : 0.8);
  if (dort) {
    // brume bleue au sol
    const r = 34;
    const gr = g.createRadialGradient(x + 4, y + 10, 0, x + 4, y + 10, r);
    gr.addColorStop(0, "rgba(120,150,230,0.42)");
    gr.addColorStop(1, "rgba(120,150,230,0)");
    g.save();
    g.translate(x + 4, y + 10);
    g.scale(1, 0.55);
    g.translate(-(x + 4), -(y + 10));
    g.fillStyle = gr;
    g.fillRect(x + 4 - r, y + 10 - r, 2 * r, 2 * r);
    g.restore();
  } else if (false) {
    // C546 : remplacé par socleTroupe
    const r = 30;
    const gr = g.createRadialGradient(x + 4, y + 10, 0, x + 4, y + 10, r);
    gr.addColorStop(0, "rgba(220,50,36,0.35)");
    gr.addColorStop(1, "rgba(220,50,36,0)");
    g.save();
    g.translate(x + 4, y + 10);
    g.scale(1, 0.55);
    g.translate(-(x + 4), -(y + 10));
    g.fillStyle = gr;
    g.fillRect(x + 4 - r, y + 10 - r, 2 * r, 2 * r);
    g.restore();
  }
  if (etat?.eveil !== undefined) {
    // réveil : trois anneaux rouges qui s'élargissent, une seule fois
    const k = etat.eveil;
    g.save();
    g.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const q = Math.min(1, Math.max(0, k * 1.4 - i * 0.18));
      if (q <= 0) continue;
      g.strokeStyle = `rgba(236,60,44,${(0.9 * (1 - q)).toFixed(3)})`;
      g.beginPath();
      g.ellipse(x + 4, y + 12, 10 + 34 * q, (10 + 34 * q) * 0.42, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }
  const rangees = RANGEES[Math.min(5, Math.max(1, cranes))];
  const pos: [number, number, number][] = [];
  // D270 (Thomas, 29/12 : « toujours un peu trop de collisions, ils sont un peu trop les uns sur les autres ») : rangs
  // plus espacés, d'après la largeur réelle de la figure, et moins de désordre
  const type = typeBande(famille, cranes);
  const largB = (META.images[`${type}_homme0`]?.w ?? 40) * K;
  const ec = Math.max(famille === "betes" ? 2.3 : 2.0, (largB * 1.05) / U_CARTE);
  let i = 0;
  rangees.forEach((n, k) => {
    for (let j = 0; j < n; j++, i++) {
      const h = hash(graine * 31 + i);
      const px = (j - (n - 1) / 2) * ec + (k % 2) * 0.5 + 0.3 + (h - 0.5) * 0.4;
      const py = 1.8 + k * 1.8 + (hash(graine * 17 + i) - 0.5) * 0.4;
      pos.push([px, py, i]);
    }
  });
  // chacun flâne autour de sa place ; en marche, tout le monde regarde dans le même sens
  const items = pos.map(([px, py, i]) => {
    const w = marche ? 0.15 : 0.35;
    const dx = Math.sin(t * (0.7 + hash(i + graine) * 0.6) + i * 2.1) * w;
    const dy = Math.cos(t * (0.6 + hash(i * 3 + graine) * 0.5) + i) * w * 0.6;
    // en marche, chacun regarde où il va (Thomas, 2026-12-16 : « vérifie l'orientation des loups ») ; au repos, au hasard.
    // Les loups, vus de dessus, tournent vers leur direction ; les autres se retournent seulement à gauche ou à droite.
    const versGauche = dir ? dir[0] < 0 : hash(graine * 7 + i) < 0.5;
    let rot = 0;
    if (famille === "betes") {
      const cap = dir && marche ? Math.atan2(dir[1], dir[0]) + (hash(i * 5 + graine) - 0.5) * 0.35 : hash(graine * 11 + i) * Math.PI * 2 + Math.sin(t * 0.3 + i) * 0.4;
      rot = cap - ANGLE_LOUP;
    }
    // D246 : avec une planche d'orientation, chacun se tourne vers où il marche (un cran par image au plus) ; au repos,
    // chacun regarde de son côté, à gauche ou à droite, un peu de biais
    // D272 : un seul cap par figure (le même en colonne) ; à l'arrêt, elle garde celui qu'elle avait
    const repos = (hash(graine * 7 + i) < 0.5 ? 4 : 12) + Math.round((hash(graine * 19 + i) - 0.5) * 4);
    const cle = `${famille}:${graine},${i}`;
    const cran = cranLisse(cle, dir && marche ? cranDe(dir[0], dir[1]) : cranActuel(cle) === undefined ? (repos + 16) % 16 : undefined, t);
    return { x: x + (px + dx) * U_CARTE, y: y + (py + dy) * U_CARTE, flip: famille === "betes" ? false : marche ? versGauche : hash(graine * 7 + i) < 0.5, rot, i, cran };
  });
  const planche = oriente(type);
  // C499 (Thomas, 2026-12-21 19 h 13 : « l'étendard ne devrait pas être couché, sauf si mort ») : la bannière reste
  // debout ; le sommeil se voit aux « z » et à la brume bleue au sol
  const cleP = `${famille}:${graine},p`;
  const cranP = cranLisse(cleP, dir && marche ? cranDe(dir[0], dir[1]) : cranActuel(cleP) === undefined ? 0 : undefined, t);
  porteur(g, type, x, y, dort ? 0 : t + graine, 1, 0, cranP);
  for (const m of items.sort((a, b) => Math.round(a.y / 4) - Math.round(b.y / 4))) {
    // D400 : en marche hors colonne (entrée, glissement), elle fait aussi ses pas
    if (planche) figure(g, variante(type, m.i), marche && dir ? poseMarche(t, hash(graine * 37 + m.i) * 1.28, posesDe(type)) : 0, m.cran, m.x, m.y, dort ? 0.85 : 1);
    else sprite(g, `${type}_homme0`, m.x, m.y, m.flip, dort ? 0.85 : 1, m.rot);
  }
  // C498 : les « z z z » se dessinent à part, au-dessus des nuages (dessinerZzz)
  if (dort) {
    // rien ici
  } else if ((etat?.actif || etat?.eveil !== undefined) && !etat?.sansOeil) {
    dessinerOeil(g, x, y, etat?.eveil);
  }
}

/**
 * Œil rouge d'agression au-dessus de la bannière, « ! » au réveil. C534 (Thomas, 2026-12-21 22 h 21 : « l'œil
 * d'agression est invisible dans la brume ») : la carte le dessine aussi à part, au-dessus de la brume.
 */
export function dessinerOeil(g: Ctx, x: number, y: number, eveil?: number): void {
  const ey = y - 66, ex = x + 4;
  g.save();
  g.fillStyle = "rgba(14,10,18,0.85)";
  g.beginPath();
  g.ellipse(ex, ey, 9, 5.5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#e8402e";
  g.beginPath();
  g.moveTo(ex - 8, ey);
  g.quadraticCurveTo(ex, ey - 6, ex + 8, ey);
  g.quadraticCurveTo(ex, ey + 6, ex - 8, ey);
  g.fill();
  g.fillStyle = "#14080a";
  g.beginPath();
  g.arc(ex, ey, 2.4, 0, Math.PI * 2);
  g.fill();
  if (eveil !== undefined) {
    g.globalAlpha = Math.min(1, (1 - eveil) * 3);
    g.fillStyle = "#ff7a4a";
    g.strokeStyle = "rgba(14,10,18,0.9)";
    g.lineWidth = 2.5;
    g.font = "bold 16px Georgia, serif";
    g.textAlign = "center";
    g.strokeText("!", ex, ey - 12);
    g.fillText("!", ex, ey - 12);
  }
  g.restore();
}

/**
 * Troupe en marche, en colonne lâche le long de son chemin (Thomas, 2026-12-17 : « chaque troupe se met en vrac dans
 * la bonne direction », « des escouades qui marchent sur l'eau, c'est pas normal ») : l'étendard ouvre la marche,
 * chaque homme suit le même chemin avec son propre retard et un léger écart sur le côté, jamais sur l'eau.
 * `pos(recul)` rend le point du chemin `recul` unités de carte derrière la tête, et la direction locale.
 */
export function dessinerColonne(
  g: Ctx, type: string, n: number, pos: (recul: number) => [number, number, number, number], t: number, graine: number,
  terre: (x: number, y: number) => boolean, avecPorteur = true, visible?: (x: number, y: number) => boolean,
): void {
  const items: { x: number; y: number; flip: boolean; rot: number; nom: string; cran: number; pose: number; i: number }[] = [];
  const planche = oriente(type);
  // D242 (fil TROUPES, 28/12 : « elles se tapent un peu les uns contre les autres ») : places fixes en quinconce sur deux
  // files, espacées d'après la largeur réelle de la figure ; peu de désordre et plus de balancement d'avant en arrière
  // D270 (Thomas, 29/12 : « toujours un peu trop de collisions ») : 40 % plus d'écart dans la file, et sur les côtés
  const larg = (META.images[`${type}_homme0`]?.w ?? 8 / K) * K * 0.55;
  const pas = (type === "betes" ? 5.5 : Math.max(4.6, larg * 0.95) * 0.62) * 1.4;
  const nPoses = posesDe(type);
  for (let i = 0; i < n; i++) {
    const recul = 8 + i * pas + (hash(graine * 13 + i) - 0.5) * 0.4;
    const [x, y, dx, dy] = pos(recul);
    const l = Math.hypot(dx, dy) || 1;
    const cote = (i % 2 ? -1 : 1) * larg * 0.75 + (hash(graine * 29 + i) - 0.5) * 0.5;
    let hx = x - (dy / l) * cote, hy = y + (dx / l) * cote * 0.6;
    if (!terre(hx, hy)) [hx, hy] = [x, y];
    // en barque : l'homme est dans le bateau, pas debout sur l'eau
    if (visible && !visible(hx, hy)) continue;
    const rot = type === "betes" ? Math.atan2(dy, dx) - ANGLE_LOUP : 0;
    // D272 : même cap que la figure au repos (clé commune), qui tourne vers la route à vitesse fixe
    const cran = cranLisse(`${familleDe(type)}:${graine},${i}`, cranDe(dx, dy), t);
    // D270 : un pas toutes les 0,32 s, chacun à son rythme
    const pose = poseMarche(t, hash(graine * 37 + i) * 1.28, nPoses);
    items.push({ x: hx, y: hy + Math.abs(Math.sin(t * 9 + i * 1.9)) * -0.3, flip: type === "betes" ? false : dx < 0, rot, nom: `${type}_homme0`, cran, pose, i });
  }
  // D199 v3 (fil TROUPES, 28/12) : les figurines v3 n'ont plus d'ombre peinte aux pieds ; une ombre ovale douce sous
  // chaque homme garde le contraste au sol d'avant (jamais rectangulaire)
  const [px0, py0] = pos(0);
  const porteurVu = avecPorteur && (!visible || visible(px0, py0));
  // une seule ombre pour le groupe : sous les pieds du rang de devant, aussi large que le groupe
  const pieds = porteurVu ? [...items, { x: px0, y: py0 }] : items;
  if (pieds.length) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const m of pieds) { x0 = Math.min(x0, m.x); x1 = Math.max(x1, m.x); y0 = Math.min(y0, m.y); y1 = Math.max(y1, m.y); }
    // D242 (figurines v4 réduites) : marge de l'ombre réduite d'autant
    ombreGroupe(g, (x0 + x1) / 2, y1 - (y1 - y0) * 0.25 + 1.2, (x1 - x0) / 2 + 8, (y1 - y0) / 2 + 6);
  }
  if (porteurVu) {
    const [, , pdx, pdy] = pos(0);
    porteur(g, type, px0, py0, t + graine, 1, 0, cranLisse(`${familleDe(type)}:${graine},p`, cranDe(pdx, pdy), t));
  }
  // ordre par paliers de 4 px (tri stable) : deux hommes proches ne se doublent plus en clignotant (Thomas, 2026-12-17 20 h 35)
  for (const m of items.sort((a, b) => Math.round(a.y / 4) - Math.round(b.y / 4))) {
    if (planche) figure(g, variante(type, m.i), m.pose, m.cran, m.x, m.y);
    else sprite(g, m.nom, m.x, m.y, m.flip, 1, m.rot);
  }
}

/** Ombre ovale douce sous un groupe d'hommes (D199 v3), demi-axes rx et ry en unités de carte. */
function ombreGroupe(g: Ctx, x: number, y: number, rx: number, ry: number): void {
  g.save();
  g.translate(x, y);
  g.scale(1, Math.max(0.3, Math.min(1, ry / rx)));
  const o = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  o.addColorStop(0, "rgba(8,5,12,0.86)");
  o.addColorStop(0.7, "rgba(8,5,12,0.65)");
  o.addColorStop(1, "rgba(8,5,12,0)");
  g.fillStyle = o;
  g.beginPath();
  g.arc(0, 0, rx, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** Crânes de force sous la bande. */
export function cranesSous(g: Ctx, n: number, x: number, y: number, px: number): void {
  // C546 (Thomas, 2026-12-22 : « 3 petits points, illisibles ») : écusson bordeaux à bord clair, crâne blanc et chiffre,
  // ~22 px d'écran quel que soit le zoom
  const h = 22 * px, w = 40 * px, r = h / 2;
  g.save();
  g.shadowColor = "rgba(0,0,0,.55)";
  g.shadowBlur = 4 * px;
  g.shadowOffsetY = 1.5 * px;
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, r);
  g.fillStyle = "#5c1420";
  g.fill();
  g.shadowColor = "transparent";
  g.lineWidth = 1.8 * px;
  g.strokeStyle = "#f1dcc4";
  g.stroke();
  // crâne
  const sx = x - w / 2 + 12 * px, sy = y - 0.5 * px;
  g.fillStyle = "#f6efe4";
  g.beginPath();
  g.arc(sx, sy - 1.2 * px, 5.6 * px, Math.PI * 0.85, Math.PI * 2.15);
  g.lineTo(sx + 3.6 * px, sy + 4.6 * px);
  g.lineTo(sx - 3.6 * px, sy + 4.6 * px);
  g.closePath();
  g.fill();
  g.fillStyle = "#5c1420";
  g.beginPath();
  g.arc(sx - 2.2 * px, sy - 0.6 * px, 1.6 * px, 0, Math.PI * 2);
  g.arc(sx + 2.2 * px, sy - 0.6 * px, 1.6 * px, 0, Math.PI * 2);
  g.fill();
  g.fillRect(sx - 0.5 * px, sy + 1.6 * px, 1 * px, 1.6 * px);
  // chiffre
  g.fillStyle = "#fff6ea";
  g.font = `700 ${(15 * px).toFixed(2)}px Georgia, serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(n), x + 7 * px, y + 1 * px);
  g.restore();
}

const COULEUR_GRADE = ["", "#c98a4a", "#d8dde6", "#f2c94c"];

/** Jauge de vie (centre haut x, y) ; fantôme = PV d'avant le dernier coup, qui rattrape. */
export function jauge(g: Ctx, x: number, y: number, w: number, pv: number, fantome: number, allie: boolean, px: number, grade = 0, xp = 0): void {
  const h = 6 * px;
  const x0 = x - w / 2;
  g.save();
  g.fillStyle = "rgba(16,12,22,.88)";
  g.strokeStyle = allie ? "rgba(222,184,92,.95)" : "rgba(150,50,70,.95)";
  g.lineWidth = 1.2 * px;
  g.beginPath();
  g.roundRect(x0 - 1.6 * px, y - 1.6 * px, w + 3.2 * px, h + 3.2 * px, h);
  g.fill();
  g.stroke();
  if (fantome > pv) {
    g.fillStyle = "#ffecc8";
    g.beginPath();
    g.roundRect(x0, y, w * fantome, h, h / 2);
    g.fill();
  }
  if (pv > 0) {
    g.fillStyle = allie ? (pv < 0.3 ? "#f0be46" : "#78de78") : "#e84842";
    g.beginPath();
    g.roundRect(x0, y, Math.max(h, w * pv), h, h / 2);
    g.fill();
  }
  if (allie) {
    // barre d'XP bleue et étoile de grade à gauche
    const GR = [0, 30, 80, 160, 160];
    const a = GR[grade], b = GR[grade + 1];
    const f = b > a ? Math.min(1, (xp - a) / (b - a)) : 1;
    g.fillStyle = "rgba(20,24,40,.9)";
    g.fillRect(x0, y + h + 2.4 * px, w, 1.6 * px);
    g.fillStyle = "#6fb4ff";
    g.fillRect(x0, y + h + 2.4 * px, w * f, 1.6 * px);
    if (grade > 0) etoile(g, x0 - 6 * px, y + h / 2, 4.2 * px, COULEUR_GRADE[grade]);
  }
  g.restore();
}

function etoile(g: Ctx, x: number, y: number, r: number, c: string): void {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fillStyle = c;
  g.fill();
  g.strokeStyle = "rgba(20,14,10,.8)";
  g.lineWidth = r * 0.18;
  g.stroke();
}

export interface Melee {
  tuile: number;
  x: number;
  y: number;
  typeA: string;
  typeE: string;
  hommesA: number;
  hommesE: number;
  totalA: number;
  totalE: number;
  pvA: number;
  pvE: number;
  groupes: number;
  grade: number;
  xp: number;
  /** Où se tenait chaque camp juste avant le contact, et avancement de l'entrée en mêlée (0 à 1). */
  origA?: [number, number];
  origE?: [number, number];
  entree?: number;
  /** L'eau coupe la ligne droite : point du détour à l'avancement donné (0 à 1). */
  voieA?: (q: number) => [number, number];
  voieE?: (q: number) => [number, number];
}

/** Mêlée éclatée au centre d'une case. */
/** D242 « duels semés » (fil TROUPES, 28/12) : places fixes des duels, semées dans toute la mêlée, centre compris, assez
 * loin les unes des autres pour que les paires ne se cognent pas ; calculées une fois par mêlée. */
const PLACES_DUELS = new Map<string, [number, number][]>();
function placesDuels(tuile: number, duels: number, R: number, larg: number): [number, number][] {
  const cle = `${tuile}:${duels}:${Math.round(R)}:${Math.round(larg * 10)}`;
  const deja = PLACES_DUELS.get(cle);
  if (deja) return deja;
  let Rx = Math.max(R, 1.9 * larg * Math.sqrt(duels));
  const out: [number, number][] = [];
  for (let k = 1; out.length < duels && k < 2000; k++) {
    const a = hash(tuile * 7 + k * 13) * Math.PI * 2, r = Math.sqrt(hash(tuile * 11 + k * 29)) * Rx;
    const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.65;
    // D270 (Thomas, 29/12 : « un peu trop les uns sur les autres ») : paires plus écartées
    if (out.every(([u, v]) => ((x - u) / (3.0 * larg)) ** 2 + ((y - v) / (1.5 * larg)) ** 2 >= 1)) out.push([x, y]);
    if (k % 40 === 0) Rx *= 1.08;
  }
  while (out.length < duels) out.push([0, 0]);
  if (PLACES_DUELS.size > 200) PLACES_DUELS.clear();
  PLACES_DUELS.set(cle, out);
  return out;
}

export function dessinerMelee(g: Ctx, m: Melee, t: number, px: number, fantomes: Map<string, number>, dansCase: (x: number, y: number) => boolean): void {
  const chaos = Math.max(2, m.groupes);
  const R = 10 + 6 * chaos;
  const periode = 4.5 / chaos;
  const items: { x: number; y: number; nom: string; flip: boolean; a: number; rot?: number; type?: string; pose?: number; cran?: number }[] = [];
  const plA = oriente(m.typeA), plE = oriente(m.typeE);
  const point = (i: number, ep: number): [number, number] => {
    const a = hash(i * 13 + ep * 7 + m.tuile) * Math.PI * 2;
    const r = Math.sqrt(hash(i * 29 + ep * 3 + m.tuile)) * R;
    let x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r * 0.65;
    // jamais dans l'eau ni hors de la case : on rapproche du centre jusqu'à trouver la terre
    for (let k = 0; k < 4 && !dansCase(x, y); k++) {
      x = m.x + (x - m.x) * 0.55;
      y = m.y + (y - m.y) * 0.55;
    }
    return [x, y];
  };
  const duels = Math.max(m.hommesA, m.hommesE);
  // D242 (fil TROUPES, 28/12) : chaque duel garde sa place, semée dans la mêlée et espacée d'après la largeur réelle des
  // figures (plus de saut d'un point à l'autre, qui faisait se cogner les paires) ; il ne fait que bouger un peu sur place
  const largM = Math.max(META.images[`${m.typeA}_homme0`]?.w ?? 0, META.images[`${m.typeE}_homme0`]?.w ?? 0) * K * 0.55 || 4;
  void periode;
  const places = placesDuels(m.tuile, duels, R, largM);
  for (let i = 0; i < duels; i++) {
    let cx = m.x + places[i][0] + Math.sin(t * 0.7 + i * 2.1) * 0.5, cy = m.y + places[i][1] + Math.cos(t * 0.6 + i * 1.3) * 0.3;
    for (let k = 0; k < 4 && !dansCase(cx, cy); k++) { cx = m.x + (cx - m.x) * 0.55; cy = m.y + (cy - m.y) * 0.55; }
    const ecart = largM * 0.66 + Math.sin(t * 6 + i) * 0.4;
    // entrée en mêlée (Thomas, 2026-12-17) : chaque homme part de la place de son camp et court vers son duel,
    // en vrac (départ et trajet propres à chacun), au lieu d'apparaître d'un coup au centre
    const venue = (o: [number, number] | undefined, k: number, gx: number, gy: number): [number, number, number] => {
      const en = m.entree ?? 1;
      if (!o || en >= 1) return [gx, gy, 1];
      const d = hash(i * 17 + k) * 0.45;
      const u = Math.min(1, Math.max(0, (en - d) / (1 - d)));
      const e2 = u * u * (3 - 2 * u);
      const sx = o[0] + (hash(i * 5 + k) - 0.5) * 26, sy = o[1] + (hash(i * 11 + k) - 0.5) * 14;
      const bx = (sx + gx) / 2 + (hash(i * 23 + k) - 0.5) * 18, by = (sy + gy) / 2 + (hash(i * 31 + k) - 0.5) * 10;
      const voie = k === 1 ? m.voieA : m.voieE;
      if (voie) {   // en file serrée le long du détour : les ponts sont étroits
        const [vx, vy] = voie(e2), serre = Math.abs(2 * e2 - 1) ** 3;
        return [vx + ((sx - o[0]) * (1 - e2) + (gx - m.x) * e2) * serre, vy + ((sy - o[1]) * (1 - e2) + (gy - m.y) * e2) * serre, e2];
      }
      const a = (1 - e2) * (1 - e2), b2 = 2 * (1 - e2) * e2, c2 = e2 * e2;
      let x = a * sx + b2 * bx + c2 * gx, y = a * sy + b2 * by + c2 * gy;
      if (!dansCase(x, y) && !dansCase(gx, gy)) [x, y] = [gx, gy];
      return [x, y, e2];
    };
    const frappeA = Math.sin(t * 7 + i * 1.7) > 0.55;
    const frappeE = Math.sin(t * 6.3 + i * 2.3 + 1) > 0.55;
    if (i < m.hommesA) {
      const gx = cx - ecart, gy = cy + Math.sin(t * 3 + i) * 0.8;
      const [ax, ay, ua] = venue(m.origA, 1, gx, gy);
      // D246, D258 : face à son adversaire (à droite), ou vers son duel tant qu'il y court ; élan, coup, garde
      const crA = cranLisse(`m${m.tuile},${i},a`, ua < 1 && Math.hypot(gx - ax, gy - ay) > 0.5 ? cranDe(gx - ax, gy - ay) : 12, t);
      items.push({ x: ax, y: ay, nom: `${m.typeA}_homme${ua >= 1 ? (frappeA ? 1 : 0) : Math.floor(t * 6 + i) % 2}`, flip: ua < 1 && !!m.origA && m.origA[0] > cx, a: 1, type: plA ? m.typeA : undefined, pose: ua >= 1 ? poseMelee(t, hash(i * 41 + m.tuile) * 1.1) : 0, cran: crA });
    }
    // un loup ne se retourne pas en miroir : il tourne la tête vers son adversaire, à gauche
    const loup = m.typeE === "betes";
    if (i < m.hommesE) {
      const gx = cx + ecart, gy = cy + Math.cos(t * 3 + i) * 0.8;
      const [ex, ey, ue] = venue(m.origE, 2, gx, gy);
      const flipE = ue < 1 && m.origE ? m.origE[0] > cx : true;
      const crE = cranLisse(`m${m.tuile},${i},e`, ue < 1 && Math.hypot(gx - ex, gy - ey) > 0.5 ? cranDe(gx - ex, gy - ey) : 4, t);
      items.push({ x: ex, y: ey, nom: `${m.typeE}_homme${frappeE ? 1 : 0}`, flip: loup ? false : flipE, a: 1, rot: loup ? Math.PI + Math.sin(t * 2 + i) * 0.25 - ANGLE_LOUP : 0, type: plE ? variante(m.typeE, i) : undefined, pose: ue >= 1 ? poseMelee(t, hash(i * 43 + m.tuile + 7) * 1.1) : 0, cran: crE });
    }
    // un homme seul (l'autre camp a moins d'hommes) rejoint un duel voisin
  }
  // morts à terre, éparpillés
  const mortsA = Math.max(0, m.totalA - m.hommesA), mortsE = Math.max(0, m.totalE - m.hommesE);
  for (let k = 0; k < mortsA + mortsE; k++) {
    const [x, y] = point(100 + k, 0);
    const nom = k < mortsA ? `${m.typeA}_mort` : `${variante(m.typeE, k - mortsA)}_mort`;
    sprite(g, nom, x, y, hash(k) < 0.5, 0.85);
  }
  // étendards derrière leurs hommes
  const bxA = m.x - R - 10, bxE = m.x + R + 10;
  // les étendards glissent de leur place d'avant vers les flancs de la mêlée
  const en = m.entree ?? 1, ue = en * en * (3 - 2 * en);
  const enFlanc = ([x, y]: [number, number], bx: number): [number, number] => [x + (bx - m.x) * ue ** 4, y];
  const pA: [number, number] = m.voieA && en < 1 ? enFlanc(m.voieA(ue), bxA) : m.origA && en < 1 ? [m.origA[0] + (bxA - m.origA[0]) * ue, m.origA[1] + (m.y - m.origA[1]) * ue] : [bxA, m.y];
  const pE: [number, number] = m.voieE && en < 1 ? enFlanc(m.voieE(ue), bxE) : m.origE && en < 1 ? [m.origE[0] + (bxE - m.origE[0]) * ue, m.origE[1] + (m.y - m.origE[1]) * ue] : [bxE, m.y];
  // D270 : l'étendard est planté sur le flanc et son porteur se bat juste devant, face à l'ennemi ; sans image
  // d'étendard planté, l'ancien porteur (de face, drap qui flotte)
  const enPlace = en >= 1;
  for (const [cote, typ, [qx, qy], cr, dec] of [["a", m.typeA, pA, 12, 0], ["e", m.typeE, pE, 4, 1.3]] as [string, string, [number, number], number, number][]) {
    const pl = enPlace && etendardPlante(g, typ, qx, qy, t + dec);
    if (!pl) { porteur(g, typ, qx, qy, t + dec, 1, 0, cranLisse(`m${m.tuile},p${cote}`, cr, t)); continue; }
    if (typ === "betes") continue;     // l'étendard de la meute n'a pas de porteur : deux chouettes le tiennent
    const fx = qx + (cote === "a" ? 7 : -7), fy = qy + 3;
    if (oriente(typ)) items.push({ x: fx, y: fy, nom: `${typ}_homme0`, flip: false, a: 1, type: typ, pose: poseMelee(t, dec + 0.4), cran: cr });
    else items.push({ x: fx, y: fy, nom: `${typ}_homme${poseMelee(t, dec + 0.4) === 1 ? 1 : 0}`, flip: cote === "e", a: 1 });
  }
  for (const it of items.sort((a, b) => Math.round(a.y / 4) - Math.round(b.y / 4))) {
    // D258 : la figure ne penche plus, c'est l'arme qui frappe
    if (it.type) figure(g, it.type, it.pose ?? 0, it.cran ?? 0, it.x, it.y, it.a);
    else sprite(g, it.nom, it.x, it.y, it.flip, it.a, it.rot ?? 0);
  }
  // jauges : la partie blanche (dégâts récents) rattrape doucement
  const top = (type: string) => (META.images[`${type}_porteur0`]?.ay ?? 60) * K + 6 * px;
  const fa = Math.max(m.pvA, (fantomes.get(`${m.tuile}a`) ?? m.pvA) - 0.012);
  const fe = Math.max(m.pvE, (fantomes.get(`${m.tuile}e`) ?? m.pvE) - 0.012);
  fantomes.set(`${m.tuile}a`, fa);
  fantomes.set(`${m.tuile}e`, fe);
  jauge(g, bxA, m.y - top(m.typeA), 48 * px, m.pvA, fa, true, px, m.grade, m.xp);
  jauge(g, bxE, m.y - top(m.typeE), 48 * px, m.pvE, fe, false, px);
}

/** D411 : coup critique (gros chiffre, éclat d'étoile, « Critique ! ») ou échec critique (« Raté ! »).
 *  nous = c'est notre escouade qui frappe. */
export function chiffreSpecial(g: Ctx, x: number, y: number, n: number, genre: "crit" | "rate", nous: boolean, age: number, px: number): void {
  g.save();
  const a = Math.max(0, 1 - age);
  g.textAlign = "center";
  const yy = y - age * 16 * px;
  if (genre === "crit") {
    const pop = age < 0.12 ? 0.6 + 0.4 * (age / 0.12) * 1.25 : 1 + 0.25 * Math.max(0, 1 - (age - 0.12) / 0.2);
    const coul = nous ? "255,214,90" : "236,70,60";
    // éclat d'étoile derrière le chiffre, bref
    if (age < 0.5) {
      const e = 1 - age / 0.5;
      g.globalCompositeOperation = "lighter";
      g.strokeStyle = `rgba(${coul},${(0.85 * e).toFixed(3)})`;
      g.lineWidth = 2.4 * px;
      for (let k = 0; k < 10; k++) {
        const an = (k / 10) * Math.PI * 2, r0 = 9 * px, r1 = (16 + 14 * (1 - e) + (k % 2) * 7) * px;
        g.beginPath(); g.moveTo(x + Math.cos(an) * r0, yy - 7 * px + Math.sin(an) * r0); g.lineTo(x + Math.cos(an) * r1, yy - 7 * px + Math.sin(an) * r1); g.stroke();
      }
      g.globalCompositeOperation = "source-over";
    }
    g.globalAlpha = a;
    g.lineWidth = 3.6 * px;
    g.strokeStyle = "rgba(16,10,20,.92)";
    g.font = `bold ${Math.round(26 * pop * px * 10) / 10}px Georgia, serif`;
    g.fillStyle = `rgb(${coul})`;
    g.strokeText(`-${n}`, x, yy); g.fillText(`-${n}`, x, yy);
    g.font = `bold ${Math.round(11 * px * 10) / 10}px Georgia, serif`;
    g.lineWidth = 3 * px;
    g.strokeText(tr("Critique !"), x, yy - 22 * px); g.fillText(tr("Critique !"), x, yy - 22 * px);
  } else {
    g.globalAlpha = a;
    g.font = `italic bold ${Math.round(14 * px * 10) / 10}px Georgia, serif`;
    g.lineWidth = 3.2 * px;
    g.strokeStyle = "rgba(16,10,20,.9)";
    g.fillStyle = "#b9b4c4";
    g.strokeText(tr("Raté !"), x, yy); g.fillText(tr("Raté !"), x, yy);
  }
  g.restore();
}

/** Chiffre de dégâts qui s'envole (âge 0 à 1). */
export function chiffre(g: Ctx, x: number, y: number, n: number, six: boolean, age: number, px: number): void {
  g.save();
  g.globalAlpha = Math.max(0, 1 - age);
  g.font = `bold ${Math.round((six ? 19 : 13) * px * 10) / 10}px Georgia, serif`;
  g.textAlign = "center";
  g.lineWidth = 3.2 * px;
  g.strokeStyle = "rgba(16,10,20,.9)";
  g.fillStyle = six ? "#ffd45a" : "#fff2dc";
  const yy = y - age * 14 * px;
  g.strokeText(`-${n}`, x, yy);
  g.fillText(`-${n}`, x, yy);
  g.restore();
}

/** Fin de combat : rayons d'or autour du vainqueur, étendard du vaincu qui tombe, cercles dorés de grade. */
export function dessinerFin(g: Ctx, x: number, y: number, vainqueurAllie: boolean, typeA: string, typeE: string, age: number, grade: boolean, t: number, px: number): void {
  const bxA = x - 32, bxE = x + 32;
  const [vx, perdant, px0] = vainqueurAllie ? [bxA, typeE, bxE] : [bxE, typeA, bxA];
  // C410 (Thomas, 2026-12-20 21 h 11) : les rayons d'or tombaient à côté de la vraie troupe et ne se comprenaient
  // pas : retirés. Il reste l'étendard du vaincu qui tombe (et le son de fin de combat).
  if (false && age < 2.5) {
    const a = Math.min(1, age * 3) * Math.max(0, 1 - age / 2.5);
    g.save();
    g.globalCompositeOperation = "lighter";
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * Math.PI * 2 + t * 0.4;
      const L = (26 + 10 * Math.sin(k * 1.7 + t * 3)) * px;
      const gr = g.createLinearGradient(vx, y - 30, vx + Math.cos(ang) * L, y - 30 + Math.sin(ang) * L);
      gr.addColorStop(0, `rgba(255,214,120,${(0.55 * a).toFixed(3)})`);
      gr.addColorStop(1, "rgba(255,214,120,0)");
      g.strokeStyle = gr;
      g.lineWidth = 3 * px;
      g.beginPath();
      g.moveTo(vx, y - 30);
      g.lineTo(vx + Math.cos(ang) * L, y - 30 + Math.sin(ang) * L);
      g.stroke();
    }
    g.restore();
    // C374 (Thomas, 2026-12-20 15 h 50) : plus de second porte-étendard du vainqueur ; la vraie troupe est déjà là
    void typeA; void typeE;
  }
  // l'étendard du vaincu tombe dans la poussière (ou la fumée violette pour les ennemis)
  if (age < 3) {
    const chute = Math.min(1, age / 0.8);
    porteur(g, perdant, px0, y, t, Math.max(0, 1 - age / 3), chute * (vainqueurAllie ? 1.35 : -1.35));
    for (let k = 0; k < 7; k++) {
      const r = (4 + age * 10 + k * 2) * px;
      g.beginPath();
      g.arc(px0 + Math.cos(k * 2.3) * r, y - 2 + Math.sin(k * 1.9) * r * 0.4 - age * 4, r * 0.6, 0, Math.PI * 2);
      g.fillStyle = vainqueurAllie ? `rgba(120,80,140,${(0.25 * (1 - age / 3)).toFixed(3)})` : `rgba(170,150,120,${(0.3 * (1 - age / 3)).toFixed(3)})`;
      g.fill();
    }
  }
  // passage de grade : cercles dorés qui s'élargissent
  if (grade && age < 3) {
    for (let k = 0; k < 3; k++) {
      const u = (age - k * 0.35) / 1.6;
      if (u < 0 || u > 1) continue;
      g.beginPath();
      g.ellipse(vx, y, (8 + u * 40) * px, (4 + u * 20) * px, 0, 0, Math.PI * 2);
      g.strokeStyle = `rgba(255,214,120,${(0.9 * (1 - u)).toFixed(3)})`;
      g.lineWidth = 2.2 * px;
      g.stroke();
    }
  }
}

/**
 * Case qui se bat (Thomas, 2026-12-16 : « on doit sentir quand une tuile est en train de se battre ») : poussière au sol,
 * fumée qui monte ; `feu` ajoute des braises et une lueur orangée (siège de la citadelle).
 */
export function fumeeCombat(g: Ctx, x: number, y: number, R: number, t: number, feu: boolean, graine: number): void {
  g.save();
  // voile de poussière au sol
  const gr = g.createRadialGradient(x, y, 0, x, y, R * 1.5);
  gr.addColorStop(0, "rgba(120,104,84,.30)");
  gr.addColorStop(1, "rgba(120,104,84,0)");
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(x, y, R * 1.5, R * 1.05, 0, 0, Math.PI * 2);
  g.fill();
  if (feu) {
    const lu = g.createRadialGradient(x, y - 6, 0, x, y - 6, R * 1.3);
    lu.addColorStop(0, `rgba(255,128,40,${0.18 + 0.06 * Math.sin(t * 5)})`);
    lu.addColorStop(1, "rgba(255,128,40,0)");
    g.fillStyle = lu;
    g.fillRect(x - R * 1.4, y - R * 1.4, R * 2.8, R * 2.8);
  }
  // panaches qui montent et s'élargissent
  const N = feu ? 14 : 10;
  for (let k = 0; k < N; k++) {
    const per = 3.2 + hash(k + graine) * 1.6;
    const u = ((t + hash(k * 7 + graine) * per) % per) / per;
    const ox = (hash(k * 3 + graine) - 0.5) * R * 1.6 + Math.sin(t * 0.7 + k) * 3;
    const oy = (hash(k * 5 + graine) - 0.5) * R * 0.9;
    const px_ = x + ox + u * 6;
    const py_ = y + oy - u * 26;
    const r = 4 + u * 9;
    const a = (feu ? 0.34 : 0.26) * Math.sin(u * Math.PI);
    const sg = g.createRadialGradient(px_, py_, 0, px_, py_, r);
    const c = feu ? "52,44,46" : "96,88,84";
    sg.addColorStop(0, `rgba(${c},${a.toFixed(3)})`);
    sg.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = sg;
    g.fillRect(px_ - r, py_ - r, r * 2, r * 2);
  }
  if (feu) {
    for (let k = 0; k < 10; k++) {
      const per = 1.6 + hash(k * 13 + graine) * 1.2;
      const u = ((t + hash(k * 17) * per) % per) / per;
      const ex = x + (hash(k * 19 + graine) - 0.5) * R * 1.2 + Math.sin(t * 3 + k) * 2;
      const ey = y - 4 - u * 30;
      g.fillStyle = `rgba(255,${150 + Math.round(80 * (1 - u))},70,${(0.9 * (1 - u)).toFixed(3)})`;
      g.fillRect(ex, ey, 1.1, 1.1);
    }
  }
  g.restore();
}

/** Flèche de la garnison (0 à 1 le long d'un arc). */
export function fleche(g: Ctx, x0: number, y0: number, x1: number, y1: number, f: number): void {
  const h = 16 + Math.hypot(x1 - x0, y1 - y0) * 0.25;
  const pt = (u: number): [number, number] => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * h];
  const [ax, ay] = pt(Math.max(0, f - 0.06));
  const [bx, by] = pt(f);
  g.save();
  g.strokeStyle = "rgba(40,30,24,.9)";
  g.lineWidth = 0.7;
  g.beginPath();
  g.moveTo(ax, ay);
  g.lineTo(bx, by);
  g.stroke();
  g.fillStyle = "#e8dcc4";
  g.fillRect(bx - 0.5, by - 0.5, 1, 1);
  g.restore();
}

/**
 * Vie de la citadelle (Thomas, 2026-12-16) : quelques habitants vont et viennent sur les chemins autour des murs.
 * `n` grandit avec la population ; la nuit et pendant un siège, ils rentrent.
 */
export function habitants(g: Ctx, x: number, y: number, t: number, n: number, alpha: number): void {
  if (alpha <= 0.01) return;
  const HABITS = ["#7a5a3a", "#5d6b4a", "#8a3e34", "#4a5a78", "#a08a5a", "#6a4a6a"];
  g.save();
  g.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) {
    const r0 = 20 + hash(i * 3) * 22;
    const v = (0.05 + hash(i * 5) * 0.08) * (hash(i * 7) < 0.5 ? 1 : -1);
    const a = hash(i * 11) * Math.PI * 2 + t * v;
    // de temps en temps, un habitant fait halte
    const halte = Math.sin(t * 0.4 + i * 2.1) > 0.75;
    const aa = halte ? hash(i * 11) * Math.PI * 2 + Math.floor(t * v) : a;
    const r = r0 + Math.sin(t * 0.3 + i) * 4;
    const hx = x + Math.cos(aa) * r, hy = y + 4 + Math.sin(aa) * r * 0.62;
    const pas = halte ? 0 : Math.sin(t * 9 + i) * 0.45;
    g.fillStyle = "rgba(20,14,10,.28)";
    g.beginPath();
    g.ellipse(hx + 0.6, hy + 0.3, 1.5, 0.6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#2a2018";
    g.fillRect(hx - 0.7 + pas * 0.3, hy - 0.8, 0.5, 1);
    g.fillRect(hx + 0.2 - pas * 0.3, hy - 0.8, 0.5, 1);
    g.fillStyle = HABITS[i % HABITS.length];
    g.beginPath();
    g.ellipse(hx, hy - 1.9, 1.05, 1.35, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#e6c7a0";
    g.beginPath();
    g.arc(hx, hy - 3.6, 0.72, 0, Math.PI * 2);
    g.fill();
    // un fagot ou un panier pour certains
    if (i % 3 === 0) {
      g.fillStyle = "#9a7a4a";
      g.fillRect(hx + 0.8, hy - 2.6, 1, 1.2);
    }
  }
  g.restore();
}

/** Barque d'escouade sur un lac (Thomas, 2026-12-17 20 h 23) : coque de bois, trois hommes assis, rames qui battent. */
export function barque(g: Ctx, x: number, y: number, dx: number, dy: number, t: number, graine: number, places = 4): void {
  const a = Math.atan2(dy, dx);
  // modèle D « Barque à proue » (Thomas, 2026-12-19, fil BÂTIMENTS, bateaux.py D_proue) ; unités du modèle × K.
  // La coque s'allonge avec le nombre d'hommes (Thomas, 2026-12-17 22 h 16) : 17 unités pour 6 hommes.
  // C285 (Thomas, 2026-12-19 17 h 46) : barque plus petite (2,1 → 1,5)
  const K = 1.2, rangs = Math.max(1, Math.ceil(places / 2));
  const L = 8 + 3 * rangs, l = 5.2;
  const Lh = L * K;
  const poupe = -Lh / 2;
  g.save();
  g.translate(x, y + Math.sin(t * 2.2 + graine) * 0.5);
  g.rotate(a);
  g.scale(1.4 * K, 1.4 * K);
  g.lineCap = "round";
  g.lineJoin = "round";
  // contour en fuseau, proue plus pointue
  const fuseau = (LL: number, ll: number, av = 1.4): void => {
    g.beginPath();
    const n = 28;
    for (let k = 0; k <= 2 * n; k++) {
      const haut = k <= n;
      const tt = haut ? -1 + (2 * k) / n : 1 - (2 * (k - n)) / n;
      const p = tt > 0 ? av : 1;
      const w = (ll / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(tt), 2.2 / Math.max(0.3, 1.4 - 0.6 * p))), 0.55);
      const px = (tt * LL) / 2, py = haut ? -w : w;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  };
  // sillage doux en V, flou : arcs qui s'écartent de la poupe et s'effacent, remous à la proue
  g.save();
  g.filter = "blur(0.6px)";
  for (let k = 0; k < 6; k++) {
    const u = ((t * 0.7 + k / 6) % 1 + 1) % 1;
    const d = -L / 2 - u * 10, ec = (l / 2) * 0.7 + u * 5;
    g.strokeStyle = `rgba(232,240,246,${(0.6 * Math.pow(1 - u, 1.3)).toFixed(3)})`;
    g.lineWidth = 0.35;
    g.beginPath();
    for (const sg of [-1, 1]) { g.moveTo(d + 2.5, (sg * l) / 2 * 0.55); g.quadraticCurveTo(d + 0.8, sg * ec * 0.85, d - 0.4, sg * ec); }
    g.stroke();
  }
  g.strokeStyle = "rgba(232,240,246,.45)";
  g.lineWidth = 0.3;
  g.beginPath();
  for (const sg of [-1, 1]) { g.moveTo(L / 2 + 0.3, 0); g.quadraticCurveTo(L / 2 - 1, sg * (l / 2 + 0.25), L / 2 - 3.5, sg * (l / 2 + 0.45)); g.lineTo(-L / 2 + 2, sg * (l / 2 + 0.3)); }
  g.stroke();
  g.restore();
  // rames qui battent en cadence ; la pale fait des ronds dans l'eau
  const r = Math.sin(t * 3.4 + graine + 1);
  for (let k = 0; k < rangs; k++) {
    const ox = -L / 2 + (L * (k + 1)) / (rangs + 1), bx = ox - 1.3 * r, lg = 3.4;
    for (const sg of [-1, 1]) {
      g.strokeStyle = "#4a382a";
      g.lineWidth = 0.22;
      g.beginPath(); g.moveTo(ox, sg * (l / 2 - 0.3)); g.lineTo(bx, sg * (l / 2 + lg)); g.stroke();
      g.fillStyle = "#604834";
      g.fillRect(bx - 0.55, sg > 0 ? l / 2 + lg - 0.3 : -(l / 2 + lg + 0.9), 1.1, 1.2);
      if (r < -0.3) {
        const R = 0.8 + (-r - 0.3) * 1.5;
        g.strokeStyle = "rgba(230,240,248,.47)";
        g.lineWidth = 0.12;
        g.beginPath(); g.ellipse(bx, sg * (l / 2 + lg + 0.3), R, R * 0.55, 0, 0, Math.PI * 2); g.stroke();
      }
    }
  }
  // coque à clin : ombre, flanc, dessus, fond intérieur, bordages, plat-bord clair
  const bois = [98, 70, 50];
  const sh = (f: number) => `rgb(${bois.map((v) => Math.min(255, Math.round(v * f))).join(",")})`;
  g.save(); g.translate(0.5, 0.6); fuseau(L, l); g.fillStyle = "rgba(20,30,40,.35)"; g.fill(); g.restore();
  fuseau(L, l); g.fillStyle = sh(0.82); g.fill();
  fuseau(L - 1, l - 1); g.fillStyle = sh(0.62); g.fill();
  g.strokeStyle = sh(0.5);
  g.lineWidth = 0.08;
  for (let k = 1; k < 4; k++) { fuseau(L - 1, (l - 1) * (k / 4)); g.stroke(); }
  fuseau(L, l); g.strokeStyle = sh(1.25); g.lineWidth = 0.28; g.stroke();
  // boucliers bleu nuit à ombilic d'or le long des flancs
  for (const sg of [-1, 1]) for (let k = 0; k <= rangs; k++) {
    const u = -L / 2 + 2.5 + ((L - 5) * k) / Math.max(1, rangs);
    g.fillStyle = "#30406a"; g.beginPath(); g.arc(u, sg * (l / 2 - 0.1), 0.78, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#d6b054"; g.beginPath(); g.arc(u, sg * (l / 2 - 0.1), 0.28, 0, Math.PI * 2); g.fill();
  }
  // hommes deux par deux : tunique bleu nuit, casque
  for (let k = 0; k < places; k++) {
    const u = -L / 2 + (L * (Math.floor(k / 2) + 1)) / (rangs + 1) - 0.4, v = places > 1 ? (k % 2 ? 0.9 : -0.9) : 0;
    g.fillStyle = "rgba(30,26,30,.35)"; g.beginPath(); g.arc(u - 0.15, v + 0.3, 0.62, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2c3860"; g.beginPath(); g.arc(u, v, 0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#96989f"; g.beginPath(); g.arc(u + 0.05, v - 0.14, 0.42, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#d2d4dc"; g.beginPath(); g.arc(u + 0.14, v - 0.24, 0.16, 0, Math.PI * 2); g.fill();
  }
  // lanterne à l'avant
  g.fillStyle = "rgba(255,200,110,.35)"; g.beginPath(); g.arc(L / 2 - 1.6, 0.9, 1.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ffc86e"; g.beginPath(); g.arc(L / 2 - 1.6, 0.9, 0.5, 0, Math.PI * 2); g.fill();
  // proue en col de cygne qui se relève, croissant d'or au bout
  g.strokeStyle = sh(1.1);
  g.lineWidth = 0.5;
  g.beginPath(); g.moveTo(L / 2 - 0.6, -0.5); g.quadraticCurveTo(L / 2 + 0.6, -1.4, L / 2 + 0.2, -2.3); g.stroke();
  g.fillStyle = "#d6b054"; g.beginPath(); g.arc(L / 2 + 0.2, -2.6, 0.8, 0, Math.PI * 2); g.fill();
  g.fillStyle = sh(1.1); g.beginPath(); g.arc(L / 2 + 0.6, -2.75, 0.62, 0, Math.PI * 2); g.fill();
  g.restore();
  // le gonfanon se dessine debout (pas tourné avec la barque)
  const c = Math.cos(a) * 1.4, sn = Math.sin(a) * 1.4;
  const mx = x + c * (poupe + 2), my = y + sn * (poupe + 2) + Math.sin(t * 2.2 + graine) * 0.5;
  g.save();
  g.strokeStyle = "#2a1a10";
  g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(mx, my); g.lineTo(mx, my - 22); g.stroke();
  const fl = Math.sin(t * 4 + graine) * 1.5;
  g.fillStyle = "#1e2a52";
  g.strokeStyle = "#0e1430";
  g.lineWidth = 0.7;
  g.beginPath();
  g.moveTo(mx, my - 22); g.lineTo(mx + 11, my - 21 + fl * 0.4); g.lineTo(mx + 9, my - 16 + fl * 0.6); g.lineTo(mx + 11, my - 12 + fl);
  g.lineTo(mx, my - 13); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = "#e2b64a";
  g.beginPath(); g.arc(mx + 4.6, my - 17.5, 2.2, Math.PI * 0.3, Math.PI * 1.7); g.arc(mx + 5.6, my - 17.5, 1.7, Math.PI * 1.6, Math.PI * 0.4, true); g.fill();
  g.restore();
}

/**
 * D237 (fil TROUPES, accord de Thomas le 2026-12-28 : « Ok ») : relève des morts de la Fossoyeuse, environ 4 s.
 * Les corps pâlissent et une lueur bleu pâle s'allume au sol ; chaque squelette sort de terre à la place d'un corps,
 * toutes les 0,22 s, avec quelques mottes ; puis l'étendard se dresse et flotte ; la lueur s'éteint et l'escouade
 * reprend sa place. `age` en secondes depuis le début ; x, y = pied du porte-étendard.
 */
export const RELEVE = { lueur: 0.5, pas: 0.22, sortie: 0.55, etendard: 0.6, flotte: 1.2, extinction: 0.5 };

/** Durée totale de la relève pour n hommes. */
export function dureeReleve(n: number): number {
  const R = RELEVE;
  return R.lueur + R.pas * Math.max(0, n - 1) + R.sortie + R.etendard + R.flotte + R.extinction;
}

/** Place du i-ème homme autour du porte-étendard (petit groupe serré, toujours le même pour une graine). */
function placeReleve(i: number, graine: number): [number, number] {
  const a = i * 2.39996 + graine;
  const r = 5 + 3.2 * Math.sqrt(i + 1);
  return [Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.55 + 1.5];
}

/** Dessine `nom` qui sort de terre : seul le haut de l'image, qui grandit (p de 0 à 1), coupé au niveau du sol. */
function sortDeTerre(g: Ctx, nom: string, x: number, y: number, p: number, flip = false): void {
  const m = META.images[nom];
  if (!m) return;
  const h = m.ay * K;
  g.save();
  g.beginPath();
  g.rect(x - 60, y - h - 60, 120, h + 60 + 0.5);
  g.clip();
  sprite(g, nom, x, y + (1 - p) * h, flip);
  g.restore();
}

export function dessinerReleve(g: Ctx, x: number, y: number, n: number, age: number, graine: number): void {
  const R = RELEVE;
  const fin = dureeReleve(n);
  if (age < 0 || age >= fin) return;
  // lueur ovale au sol : s'allume en 0,5 s, s'éteint sur la fin
  const on = Math.min(1, age / R.lueur) * Math.min(1, Math.max(0, (fin - age) / R.extinction));
  if (on > 0) {
    g.save();
    g.translate(x, y + 1);
    g.scale(1, 0.38);
    const r = 34 + 4 * Math.sin(age * 5);
    const lu = g.createRadialGradient(0, 0, 0, 0, 0, r);
    lu.addColorStop(0, `rgba(170,215,255,${(0.55 * on).toFixed(3)})`);
    lu.addColorStop(1, "rgba(120,170,255,0)");
    g.fillStyle = lu;
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
  }
  const pale = 1 - 0.5 * Math.min(1, age / R.lueur);
  for (let i = 0; i < n; i++) {
    const [dx, dy] = placeReleve(i, graine);
    const t0 = R.lueur + R.pas * i;
    const flip = hash(graine * 31 + i) < 0.5;
    if (age < t0) { sprite(g, "soldats_mort", x + dx, y + dy, flip, pale); continue; }
    const p = Math.min(1, (age - t0) / R.sortie);
    if (p < 1) {
      // mottes brunes projetées pendant la sortie (7 au plus)
      g.save();
      g.fillStyle = "#5a3f26";
      for (let k = 0; k < 7; k++) {
        const s = hash(graine * 97 + i * 13 + k);
        const vx = (s - 0.5) * 18, vy = -10 - 12 * hash(s * 71 + k);
        const q = p * 1.2;
        g.globalAlpha = (1 - p) * 0.9;
        g.beginPath();
        g.arc(x + dx + vx * q, y + dy + vy * q + 22 * q * q, 0.9 + hash(k + s) * 0.8, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
    sortDeTerre(g, "fideles_homme0", x + dx, y + dy, p, flip);
  }
  const tb = R.lueur + R.pas * Math.max(0, n - 1) + R.sortie;
  if (age >= tb) {
    const p = Math.min(1, (age - tb) / R.etendard);
    if (p < 1) sortDeTerre(g, "fideles_porteur0", x, y, p);
    else porteur(g, "fideles", x, y, age);
  }
}
