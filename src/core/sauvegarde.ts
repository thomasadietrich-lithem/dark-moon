/**
 * Sauvegarde automatique de la partie dans le navigateur (Thomas, 2026-12-16 : « sauvegarde la partie entre chaque
 * mise à jour du jeu »). Les Map et Set sont écrits sous une forme marquée, puis relus tels quels.
 */
// v2 : départ déplacé par le scénario cimenté (2026-12-17) ; les anciennes parties repartent de zéro
const CLE = "darkmoon.partie.v2";

function encoder(_k: string, v: unknown): unknown {
  if (v instanceof Map) return { __map: [...v] };
  if (v instanceof Set) return { __set: [...v] };
  return v;
}
function decoder(_k: string, v: unknown): unknown {
  if (v && typeof v === "object") {
    const o = v as { __map?: [unknown, unknown][]; __set?: unknown[] };
    if (o.__map) return new Map(o.__map);
    if (o.__set) return new Set(o.__set);
  }
  return v;
}

export function ecrire(etat: unknown): void {
  try {
    localStorage.setItem(CLE, JSON.stringify(etat, encoder));
  } catch {
    /* stockage indisponible (navigation privée, iframe) : la partie n'est pas gardée */
  }
}

export function lire<T>(): T | null {
  try {
    const s = localStorage.getItem(CLE);
    return s ? (JSON.parse(s, decoder) as T) : null;
  } catch {
    return null;
  }
}

export function effacer(): void {
  try {
    localStorage.removeItem(CLE);
  } catch {
    /* rien */
  }
}
