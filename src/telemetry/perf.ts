/**
 * Fluidité pour les statistiques (Thomas, 2026-12-21 : « intégrer un lecteur de framerate et de performance dans les
 * données qu'on sort des parties »). Compte les images de la carte (pas des menus) dans des cases de 1 ms, puis rend
 * un résumé court à chaque relevé et en fin de partie, et repart de zéro. Aucun lien avec la logique du jeu.
 */
const CASES = 250; // 0 à 249 ms ; au-delà, dans la dernière case

export interface ResumePerf {
  /** Images par seconde médianes. */
  ips: number;
  /** Temps d'image au 95e centile (ms) : les moments lourds. */
  ms95: number;
  /** Part des images de plus de 33 ms (sous 30 i/s), en %. */
  lent: number;
  /** Part des images de plus de 50 ms (sous 20 i/s), en %. */
  lent50: number;
  /** Temps de dessin seul, médian et 95e centile (ms) : la part du jeu dans chaque image. */
  dessin: number;
  dessin95: number;
  /** Saccades : images de plus de 100 ms. */
  sacc: number;
  /** Pire image (ms). */
  pire: number;
  /** Images mesurées. */
  images: number;
}

export class MesurePerf {
  private cases = new Uint32Array(CASES);
  private n = 0;
  /** Temps de dessin, par cases de 0,5 ms (0 à 125 ms). */
  private casesD = new Uint32Array(CASES);
  private nD = 0;
  private sacc = 0;
  private pire = 0;

  /** Une image de la carte, durée en secondes (les pauses de plus de 1 s sont ignorées : onglet caché, menu). */
  image(dt: number): void {
    const ms = dt * 1000;
    if (!(ms > 0) || ms > 1000) return;
    this.cases[Math.min(CASES - 1, Math.floor(ms))]++;
    this.n++;
    if (ms > 100) this.sacc++;
    if (ms > this.pire) this.pire = ms;
  }

  /** Temps passé à dessiner une image de la carte (ms), sans l'attente de l'écran. */
  dessin(ms: number): void {
    if (!(ms >= 0) || ms > 1000) return;
    this.casesD[Math.min(CASES - 1, Math.floor(ms * 2))]++;
    this.nD++;
  }

  /** Résumé depuis le dernier appel, puis remise à zéro ; null s'il y a trop peu d'images pour dire quelque chose. */
  resume(): ResumePerf | null {
    if (this.n < 60) return null;
    const rang = (cases: Uint32Array, n: number, p: number): number => {
      const cible = p * n;
      let cumul = 0;
      for (let i = 0; i < CASES; i++) {
        cumul += cases[i];
        if (cumul >= cible) return i + 0.5;
      }
      return CASES;
    };
    let lents = 0;
    let lents50 = 0;
    for (let i = 34; i < CASES; i++) lents += this.cases[i]; // 34 ms et plus : le mode Économique (30 i/s) n'y tombe pas
    for (let i = 50; i < CASES; i++) lents50 += this.cases[i];
    const pct = (k: number): number => Math.round((1000 * k) / this.n) / 10;
    const d = (p: number): number => (this.nD ? Math.round(rang(this.casesD, this.nD, p) * 5) / 10 : 0);
    const r: ResumePerf = {
      ips: Math.round(1000 / rang(this.cases, this.n, 0.5)),
      ms95: Math.round(rang(this.cases, this.n, 0.95)),
      lent: pct(lents),
      lent50: pct(lents50),
      dessin: d(0.5),
      dessin95: d(0.95),
      sacc: this.sacc,
      pire: Math.round(this.pire),
      images: this.n,
    };
    this.cases.fill(0);
    this.n = 0;
    this.casesD.fill(0);
    this.nD = 0;
    this.sacc = 0;
    this.pire = 0;
    return r;
  }
}

/** Ce que l'appareil annonce de lui-même (une fois par lancement) : densité de pixels, cœurs, mémoire. */
export function appareilPerf(): Record<string, number> {
  const nav = (globalThis as { navigator?: { hardwareConcurrency?: number; deviceMemory?: number } }).navigator;
  const out: Record<string, number> = { dpr: Math.round(((globalThis as { devicePixelRatio?: number }).devicePixelRatio ?? 1) * 100) / 100 };
  if (nav?.hardwareConcurrency) out.coeurs = nav.hardwareConcurrency;
  if (nav?.deviceMemory) out.memoire = nav.deviceMemory;
  return out;
}

/** Batterie, si le navigateur la donne (Chrome, Android) : niveau en % et branchement. Rien ailleurs. */
export async function batteriePerf(): Promise<Record<string, number | boolean>> {
  try {
    const nav = (globalThis as { navigator?: { getBattery?: () => Promise<{ level: number; charging: boolean }> } }).navigator;
    if (!nav?.getBattery) return {};
    const b = await nav.getBattery();
    return { batt: Math.round(b.level * 100), secteur: b.charging };
  } catch {
    return {};
  }
}
