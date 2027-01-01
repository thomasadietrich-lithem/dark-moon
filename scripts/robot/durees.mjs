// D444 (Thomas, 2027-01-01 : « Comment une partie à 2 min a passé les tests ? ») : un chapitre trop court bloque la mise en
// ligne. On juge la durée « textes déjà connus » (chrono.ts, `rejouee`), médiane des parties gagnées : Thomas lit les textes
// dans l'atelier avant de jouer, la durée lecture comprise cachait un chapitre de 3 minutes. Aucun accès au jeu ici : ces
// fonctions sont vérifiées par tests/durees_chapitres.test.ts.

/** Part de la cible sous laquelle un chapitre est trop court (une partie seule varie de 10 à 15 %). */
export const PLANCHER = 0.85;
/** Victoires qu'il faut pour juger une médiane. */
export const VICTOIRES_MIN = 3;
/** Un joueur moyen ou habile ne perd pas un chapitre une fois sur trois ; à la première défaite, on rejoue jusqu'à ce nombre de parties. */
export const PERDUES_MAX = 1 / 3, PARTIES_SI_DEFAITE = 9;
/** Trois parties ne tranchent pas un chapitre si près du plancher : il passait à 9,0 min sur trois parties, 8,4 sur neuf. */
const TOUT_PRES = 1.07;
/** Une dérogation ne couvre pas un chapitre devenu plus court encore que sa mesure, à 10 % près. */
const GLISSEMENT = 0.9;

export const mediane = (l) => {
  const t = [...l].sort((a, b) => a - b), n = t.length;
  return n % 2 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2;
};
const rang = (v) => v.split(".").reduce((s, x) => s * 10000 + Number(x), 0);

/**
 * Une ligne par chapitre joué : { mission, minutes, cible, plancher, etat, detail }.
 * etat : « bon », « court » (bloque), « dérogation » (ne bloque pas, toujours écrit), « trop perdu » (bloque), « pas mesuré » (bloque).
 */
export function jugerDurees(bilans, missions, profil, cibles, version) {
  return missions.map((mission) => {
    const l = bilans.filter((b) => b.mission === mission), v = l.filter((b) => b.issue === "victoire");
    const cible = cibles.connus?.[mission]?.[profil];
    if (!cible) return { mission, etat: "pas mesuré", detail: `aucune cible « ${profil} » pour ce chapitre dans cibles.json` };
    const plancher = Math.round(cible * PLANCHER * 10) / 10;
    const perdues = l.filter((b) => b.issue === "défaite");
    if (perdues.length && perdues.length / l.length >= PERDUES_MAX) return { mission, cible, plancher, etat: "trop perdu", detail: `perdu ${perdues.length} fois sur ${l.length} (${[...new Set(perdues.map((b) => `${b.cause} à « ${b.bloque} »`))].join(", ")} ; graines ${perdues.map((b) => b.graine).join(", ")})` };
    if (v.length < VICTOIRES_MIN) return { mission, cible, plancher, etat: "pas mesuré", detail: `${v.length} partie(s) gagnée(s) sur ${l.length}, il en faut ${VICTOIRES_MIN}` };
    const minutes = mediane(v.map((b) => b.minutes.rejouee)), suite = { mission, minutes, cible, plancher };
    const dit = `${perdues.length ? `perdu ${perdues.length} fois sur ${l.length} ; ` : ""}${minutes.toFixed(1)} min textes connus, pour ${cible} visées (au moins ${plancher.toFixed(1)})`;
    if (minutes >= cible * PLANCHER) return { ...suite, etat: "bon", detail: dit };
    const d = cibles.derogations?.[mission];
    if (!d) return { ...suite, etat: "court", detail: dit };
    if (rang(version) > rang(d.jusqua)) return { ...suite, etat: "court", detail: `${dit} ; la dérogation s'arrêtait à la ${d.jusqua}` };
    if (minutes < d[profil] * GLISSEMENT) return { ...suite, etat: "court", detail: `${dit} ; encore plus court que les ${d[profil]} min de la dérogation` };
    return { ...suite, etat: "dérogation", detail: `${dit} ; toléré jusqu'à la ${d.jusqua} : ${d.raison}` };
  });
}

/** Chapitres à jouer jusqu'à PARTIES_SI_DEFAITE parties avant de juger : ceux qui bloqueraient, et ceux qui passent de justesse. */
export const aRejouer = (lignes) => lignes.filter((x) => bloque([x]) || (x.etat === "bon" && x.minutes < x.cible * PLANCHER * TOUT_PRES)).map((x) => x.mission);

/**
 * Règle 7 (D444, accord de Thomas) : un objectif dure 200 jours au plus, médiane des parties gagnées du joueur moyen.
 * `sauf` : la Lune Noire, 90 jours voulus par Thomas, reste à part. Tant que le seuil « attend », c'est écrit sans bloquer.
 */
export function objectifsLongs(bilans, missions, { max, sauf = [], attend }) {
  return missions.flatMap((mission) => {
    const v = bilans.filter((b) => b.mission === mission && b.issue === "victoire");
    return [...new Set(v.flatMap((b) => Object.keys(b.menace ?? {})))].filter((id) => id !== "?" && !sauf.includes(`${mission}:${id}`)).flatMap((id) => {
      const jours = mediane(v.filter((b) => b.menace[id]).map((b) => b.menace[id].jours));
      return jours > max ? [{ mission, id, jours, bloque: !attend }] : [];
    });
  });
}

/**
 * Règle 5 (D444, accord de Thomas) : trois nouveautés au plus dans les dix premiers jours d'un chapitre. Est nouveau ce
 * qu'aucune partie des chapitres plus tôt n'a montré. Une partie seule peut tomber sur une rencontre rare : on garde ce que
 * voit au moins la moitié des parties. `juge: false` : un chapitre plus tôt n'a pas été joué, on ne peut pas savoir.
 */
export function nouveautesDebut(bilans, missions, ordre, { max, jours }) {
  const connues = new Set(), out = [];
  let complet = true;
  for (const mission of ordre) {
    const l = bilans.filter((b) => b.mission === mission).map((b) => b.frustration?.vus ?? {});
    if (missions.includes(mission)) {
      const noms = [...new Set(l.flatMap((v) => Object.keys(v)))].filter((n) => !connues.has(n) && l.filter((v) => v[n] <= jours).length * 2 >= l.length);
      out.push({ mission, noms, juge: complet && l.length > 0, bloque: complet && noms.length > max });
    }
    if (!l.length) complet = false;
    for (const v of l) for (const n of Object.keys(v)) connues.add(n);
  }
  return out;
}

export const bloque = (lignes) => lignes.some((x) => ["court", "trop perdu", "pas mesuré"].includes(x.etat));

export function rapportDurees(lignes, profil, nom) {
  const t = { court: "TROP COURT, BLOQUE", "trop perdu": "TROP SOUVENT PERDU, BLOQUE", "pas mesuré": "PAS MESURÉ, BLOQUE", "dérogation": "trop court, dérogation", bon: "bon" };
  const n = lignes.filter((x) => x.etat === "dérogation").length;
  return [`# Durée des chapitres, joueur ${profil}, textes connus`, "", ...(n ? [`**${n} chapitre(s) trop court(s) passent par dérogation : à dire à Thomas dans la demande de mise en ligne.**`, ""] : []),
    "| Chapitre | Avis | Détail |", "|---|---|---|", ...lignes.map((x) => `| ${nom(x.mission)} | ${t[x.etat]} | ${x.detail} |`)].join("\n");
}
