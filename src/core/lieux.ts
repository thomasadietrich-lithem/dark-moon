/**
 * Lieux des parties libres et de la campagne dessinés sur la carte (dessins du fil BÂTIMENTS, 2026-12-22) : quel dessin sur quelle case,
 * et dans quel état. Les cases viennent de scenario.noms_lieux ({ case : nom }), tirées par la graine. Code pur.
 */
import DONNEES from "../data/lieux_libres.json";
import type { Trame } from "../data/trames";

export type EtatLieu = "occupe" | "souille" | "abandon" | "trouve" | "coupe" | "repris" | "e0" | "e1" | "e2" | "e3" | "e4" | "tenu" | "ruine";
export interface LieuPose { region: number; lieu: string; etat: EtatLieu; lumieres: boolean; /** D108 : lieu secret, dessiné plus petit. */ secret?: boolean }
export interface CarteLieux {
  cachee: (id: number) => boolean;
  /** À vous et pas disputée. */
  possede: (id: number) => boolean;
  isolee: (id: number) => boolean;
  /** Une bande ennemie tient la case ou s'y bat. */
  tenue: (id: number) => boolean;
  /** Étages déjà bâtis de « La tour de trop ». */
  etages?: number;
}

const LIEUX = DONNEES.lieux as Record<string, { role: string; aussi?: string[]; etats: Partial<Record<EtatLieu, boolean>> }>;

/** État d'un lieu selon la case : ses états possibles changent d'un lieu à l'autre (libres.json du fil BÂTIMENTS). */
function etatLieu(etats: Partial<Record<EtatLieu, boolean>>, id: number, c: CarteLieux): EtatLieu {
  // la tour monte étage par étage ; ce qui est bâti reste debout même si la région est disputée
  if ("e0" in etats) { const n = c.etages ?? 0; return n >= 5 ? "repris" : n > 0 || c.possede(id) ? (`e${n}` as EtatLieu) : "abandon"; }
  if (c.possede(id)) return "coupe" in etats && c.isolee(id) ? "coupe" : "repris";
  if ("occupe" in etats) return c.tenue(id) ? "occupe" : "souille";
  return (["trouve", "abandon", "coupe"] as const).find((e) => e in etats) ?? "repris";
}

export function lieuxPoses(sc: { trame?: string; noms_lieux?: Record<number, string> }, trames: Trame[], c: CarteLieux): LieuPose[] {
  const tr = trames.find((x) => x.id === sc.trame);
  if (!tr || !sc.noms_lieux) return [];
  const out: LieuPose[] = [];
  for (const [reg, nom] of Object.entries(sc.noms_lieux)) {
    const region = Number(reg);
    const role = tr.roles?.find((r) => r.nom === nom)?.id;
    const l = role && Object.entries(LIEUX).find(([, x]) => x.role === `${tr.id}.${role}` || x.aussi?.includes(`${tr.id}.${role}`));
    if (!l || c.cachee(region)) continue;
    const etat = etatLieu(l[1].etats, region, c);
    out.push({ region, lieu: l[0], etat, lumieres: !!l[1].etats[etat] });
  }
  return out;
}

/**
 * D108 : lieux secrets déjà trouvés. Avant le choix, le lieu est tel qu'on l'a découvert ; soigné (première option), il
 * reprend vie et s'éclaire la nuit ; vidé, il reste à l'abandon.
 */
export function lieuxSecrets(secrets: { region: number; id: string }[], dessinDe: (id: string) => string | undefined, choix: Record<string, number>, c: Pick<CarteLieux, "cachee">): LieuPose[] {
  const libre: CarteLieux = { ...c, possede: () => false, isolee: () => false, tenue: () => false };
  return secrets.flatMap(({ region, id }) => {
    const lieu = dessinDe(id);
    if (!lieu || !(lieu in LIEUX) || c.cachee(region)) return [];
    const etat: EtatLieu = choix[id] === 0 ? "repris" : etatLieu(LIEUX[lieu].etats, region, libre);
    return [{ region, lieu, etat, lumieres: !!LIEUX[lieu].etats[etat], secret: true }];
  });
}

/** Lieu dessiné d'une mission de campagne (FORMAT_SCENARIO.md, « Lieu dessiné sur sa case ») : l'état une fois la case explorée, puis à nous. */
export interface LieuMission { region: number; dessin?: string; etats?: { explore: string; possede: string } }

/** Lieux dessinés d'une mission : le relais de chasse de la mission 1, et toute entrée de « lieux » qui porte un dessin. */
export function lieuxMission(sc: { lieux_m1_relais?: LieuMission; lieux?: unknown }, c: Pick<CarteLieux, "cachee" | "possede">): LieuPose[] {
  // D73 : toute clé « lieux_m<N>_… » du scénario pose un lieu (le relais du chapitre 1, le village du chapitre 2…)
  const cles = Object.keys(sc).filter((k) => /^lieux_m\d+_/.test(k)).map((k) => (sc as Record<string, unknown>)[k] as LieuMission);
  const tous = [...cles, ...(Array.isArray(sc.lieux) ? (sc.lieux as LieuMission[]) : [])];
  const out: LieuPose[] = [];
  for (const l of tous) {
    if (!l?.dessin || !l.etats || !(l.dessin in LIEUX) || c.cachee(l.region)) continue;
    const etat = (c.possede(l.region) ? l.etats.possede : l.etats.explore) as EtatLieu;
    if (etat in LIEUX[l.dessin].etats) out.push({ region: l.region, lieu: l.dessin, etat, lumieres: !!LIEUX[l.dessin].etats[etat] });
  }
  return out;
}
