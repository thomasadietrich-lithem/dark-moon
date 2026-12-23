/**
 * Tirage des épisodes de météo, jour par jour, dans la logique (sauvegardé avec la partie). Le rendu
 * (src/render/meteo.ts) ne fait que suivre les intensités cibles.
 */
import { Rng } from "./rng";
import { saisonDu } from "./calendrier";
import { PLUIES_POIDS } from "../data/variateurs";
import { REGLES_METEO, ECART_MIN, DEBUT_CALME, MAX_FORTE_SAISON, BORD_FORTE, type TypeMeteo } from "../data/meteo";

export interface EtatMeteo {
  /** Jours écoulés depuis le début de la mission. */
  jours: number;
  /** Jours de ciel dégagé d'affilée. */
  calme: number;
  /** Fortes pluies déjà tombées, par saison (clé saison + année). */
  fortes: Record<string, number>;
  /** Épisode en cours : jour de début et suite des types jour par jour. */
  ep: { debut: number; seq: TypeMeteo[] } | null;
  /** État du générateur aléatoire de la météo. */
  rng: number;
}

export function etatMeteoNeuf(graine: number): EtatMeteo {
  return { jours: 0, calme: ECART_MIN, fortes: {}, ep: null, rng: graine >>> 0 };
}

/** Type de météo du jour j selon l'épisode en cours. */
export function meteoDu(m: EtatMeteo, j: number): TypeMeteo {
  if (!m.ep) return "clair";
  const k = Math.floor(j) - m.ep.debut;
  return k >= 0 && k < m.ep.seq.length ? m.ep.seq[k] : "clair";
}

/**
 * Un jour de plus (j = numéro du jour entier qui commence). permis : un épisode peut-il commencer
 * (pas en mission 1, pas autour d'une pleine lune). pluies : fois plus de fortes pluies (variateur « Saison des pluies »).
 */
export function jourMeteo(m: EtatMeteo, j: number, permis: boolean, pluies = 1): void {
  m.jours++;
  if (m.ep && j < m.ep.debut + m.ep.seq.length) return;
  if (m.ep) { m.ep = null; m.calme = 0; }
  m.calme++;
  if (!permis || m.jours < DEBUT_CALME || m.calme < ECART_MIN) return;
  const rng = Rng.fromState(m.rng);
  const s = saisonDu(j);
  const r = REGLES_METEO[s];
  if (rng.next() < r.chance) {
    const an = s === "hiver" ? Math.floor((j + 30) / 360) : Math.floor(j / 360);
    const cle = `${s}${an}`;
    const choix = r.types.filter((t) => !(t[0] === "forte" && (m.fortes[cle] ?? 0) >= MAX_FORTE_SAISON * pluies))
      .map((t): typeof t => (t[0] === "forte" ? [t[0], t[1] * (pluies > 1 ? PLUIES_POIDS : 1), t[2], t[3]] : t));
    const tot = choix.reduce((a, t) => a + t[1], 0);
    let x = rng.next() * tot;
    let t = choix[choix.length - 1];
    for (const c of choix) { x -= c[1]; if (x <= 0) { t = c; break; } }
    const n = rng.int(t[2], t[3]);
    let seq: TypeMeteo[];
    if (t[0] === "forte") {
      seq = [...Array(BORD_FORTE).fill("legere"), ...Array(n).fill("forte"), ...Array(BORD_FORTE).fill("legere")];
      m.fortes[cle] = (m.fortes[cle] ?? 0) + 1;
    } else seq = Array(n).fill(t[0]);
    m.ep = { debut: j, seq };
  }
  m.rng = rng.getState();
}
