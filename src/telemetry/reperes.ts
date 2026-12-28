/**
 * Repères de « Top X % des joueurs » : un petit fichier public écrit par le bilan AWS (`aws/telemetry/`), avec
 * 99 seuils de score par mission ou partie libre, sans nom ni nombre de joueurs. Lu seulement avec l'accord du joueur.
 * Seuls des nombres en sont gardés ; sans réseau ou mal formé, il est ignoré.
 */
export type Reperes = Record<string, number[]>;

export function lireReperes(brut: unknown): Reperes {
  const out: Reperes = {};
  if (!brut || typeof brut !== "object") return out;
  for (const [k, v] of Object.entries(brut)) {
    if (/^[cl]\d{1,6}b\d{1,3}(r[a-z]{1,20})?$/.test(k) && Array.isArray(v) && v.length === 99 && v.every((n) => typeof n === "number" && Number.isFinite(n))) out[k] = v;
  }
  return out;
}

/** Adresse du fichier, à côté de celle des envois ; vide si rien n'est réglé. */
export const adresseReperes = (envois: string): string => (envois.endsWith("/events") ? `${envois.slice(0, -"events".length)}reperes.json` : "");

export async function chargerReperes(envois: string): Promise<Reperes | null> {
  const url = adresseReperes(envois);
  if (!url) return null;
  try {
    const r = await fetch(url, { credentials: "omit" });
    return r.ok ? lireReperes(await r.json()) : null;
  } catch {
    return null;
  }
}
