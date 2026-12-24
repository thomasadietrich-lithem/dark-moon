/** Contrôle du rythme des objectifs d'une trame, d'après les réglages de src/data/rythme_trames.ts (D68). */
import type { Trame } from "../src/data/trames";
import { BRASEROS_MIN, PART_MAX_RYTHME, REMPLISSAGE, RYTHMES } from "../src/data/rythme_trames";

type Mesure = { type?: string; id?: string; but?: number | string; par_region?: number } | undefined;
const mesure = (o: Trame["objectifs"][number]): Mesure => o.mesure as Mesure;
/** Ce que le joueur fait : deux trames ne partagent jamais le même projet. */
const genre = (m: Mesure): string => [m?.type, m?.type === "construit" ? m.id : ""].filter(Boolean).join(":");

/** Écarts d'une trame aux règles du rythme (vide : tout va bien). */
export function defautsRythme(tr: Trame): string[] {
  const r = RYTHMES[tr.rythme ?? ""];
  if (!r) return [`rythme « ${tr.rythme} » inconnu (${Object.keys(RYTHMES).join(", ")})`];
  const out: string[] = [];
  const l = tr.objectifs, projets = l.filter((o) => o.ampleur === "projet");
  if (l.length < r.objectifs[0] || l.length > r.objectifs[1]) out.push(`${l.length} objectifs, le rythme « ${tr.rythme} » en veut ${r.objectifs.join(" à ")}`);
  if (projets.length !== r.projets) out.push(`${projets.length} projet(s), le rythme « ${tr.rythme} » en veut ${r.projets}`);
  l.forEach((o, i) => {
    const m = mesure(o);
    if (!o.ampleur) out.push(`${o.id} : ampleur absente`);
    if (REMPLISSAGE.includes(m?.type ?? "")) out.push(`${o.id} : « ${m?.type} » est du remplissage`);
    if (m?.type === "construit" && m.id === "brasero" && Number(m.but) < BRASEROS_MIN) out.push(`${o.id} : ${m.but} braseros, trop peu pour un objectif`);
    // la population monte toute seule chaque mois : il faut un geste du joueur qui l'accélère
    if (m?.type === "population" && !m.par_region) out.push(`${o.id} : sans « par_region », il suffit d'attendre`);
    if (i && genre(m) === genre(mesure(l[i - 1])) && m?.type !== "possede" && m?.type !== "attaque_detruite") out.push(`${o.id} : même tâche que l'objectif d'avant`);
  });
  if (r.combatsApresProjet) {
    const apres = l.slice(l.findIndex((o) => o.ampleur === "projet") + 1);
    if (!apres.length || apres.some((o) => o.categorie !== "mil") || tr.objectif_final_action !== "combat") out.push("après le projet, il ne faut que des combats");
  }
  return out;
}

/** Écarts de la bibliothèque entière : rythmes trop répétés, ou même grand projet dans deux trames. */
export function defautsBibliotheque(trames: Trame[]): string[] {
  const out: string[] = [];
  for (const r of Object.keys(RYTHMES)) {
    const l = trames.filter((t) => t.rythme === r);
    if (l.length > Math.max(1, Math.floor(trames.length * PART_MAX_RYTHME))) out.push(`rythme « ${r} » dans ${l.length} trames sur ${trames.length}`);
  }
  const vus = new Map<string, string>();
  for (const t of trames) for (const o of t.objectifs.filter((x) => x.ampleur === "projet")) {
    const g = genre(mesure(o));
    if (vus.has(g)) out.push(`${t.id} et ${vus.get(g)} ont le même projet (${g})`);
    vus.set(g, t.id);
  }
  return out;
}
