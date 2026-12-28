/** Contrôle du rythme des objectifs d'une trame, d'après les réglages de src/data/rythme_trames.ts (D68). */
import type { Trame } from "../src/data/trames";
import { BRASEROS_MIN, DEPART_STOCKS_MAX, DEPART_STOCKS_MAX_AGE4, MEME_TACHE_MAX, PART_MAX_RYTHME, PART_MAX_TACHE, REMPLISSAGE, RYTHMES, TACHES_DE_BASE } from "../src/data/rythme_trames";

type Mesure = { type?: string; id?: string; but?: number | string; par_region?: number } | undefined;
const mesure = (o: Trame["objectifs"][number]): Mesure => o.mesure as Mesure;
/** Ce que le joueur fait : deux trames ne partagent jamais le même projet. */
const genre = (m: Mesure): string => [m?.type, ["construit", "batiment"].includes(m?.type ?? "") ? m!.id : m?.type === "age" ? m.but : ""].filter(Boolean).join(":");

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
  });
  // D243 : revendiquer deux fois, ou se battre deux fois de suite, c'est aussi la même tâche ; la fin compte
  const taches = [...l.map((o) => ({ id: o.id, g: genre(mesure(o)) })), { id: "final", g: genre(tr.objectif_final_mesure as Mesure) }];
  taches.forEach((x, i) => { if (i && x.g === taches[i - 1].g) out.push(`${x.id} : même tâche que l'objectif d'avant (${x.g})`); });
  for (const g of new Set(taches.map((x) => x.g))) {
    const n = taches.filter((x) => x.g === g).length;
    if (n > MEME_TACHE_MAX) out.push(`${n} fois la même tâche (${g})`);
  }
  const max = (tr.depart?.age?.[0] ?? 1) >= 4 ? DEPART_STOCKS_MAX_AGE4 : DEPART_STOCKS_MAX;
  for (const [k, v] of Object.entries(tr.depart?.stocks ?? {})) if (v > (max[k] ?? 0)) out.push(`départ : ${v} de ${k}, au plus ${max[k] ?? 0}`);
  if (!tr.depart?.stocks) out.push("départ : stocks non écrits");
  const visees = [...l.map(mesure), tr.objectif_final_mesure as Mesure].map((m) => (m as { attaque?: string } | undefined)?.attaque).filter(Boolean);
  const fermes = new Set((tr.roles ?? []).filter((x) => x.ferme_jusqu_a).map((x) => `@${x.id}`));
  for (const a of (tr.attaques ?? []) as unknown as { id: string; tuile: string; quand?: string; delai_jours?: number; prioritaire?: boolean }[]) {
    if (visees.includes(a.id) && !a.prioritaire) out.push(`${a.id} : un objectif demande de la battre, elle doit être « prioritaire »`);
    if (fermes.has(a.tuile) && a.quand === "objectif" && (a.delai_jours ?? 0) < 3) out.push(`${a.id} : sort avant que sa région s'ouvre`);
  }
  if (r.finEnCombat) {
    const apres = l.length - 1 - l.findIndex((o) => o.ampleur === "projet");
    if (apres < 2 || tr.objectif_final_action !== "combat") out.push("après le projet, il faut au moins deux objectifs, puis un combat final");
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
  const parTache = new Map<string, number>();
  for (const t of trames) for (const g of new Set(t.objectifs.map((o) => genre(mesure(o))))) parTache.set(g, (parTache.get(g) ?? 0) + 1);
  for (const [g, n] of parTache) if (!TACHES_DE_BASE.includes(g) && n > Math.max(1, Math.floor(trames.length * PART_MAX_TACHE))) out.push(`« ${g} » dans ${n} trames sur ${trames.length}`);
  return out;
}
