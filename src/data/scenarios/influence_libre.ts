/**
 * D230 (Thomas, 2026-12-27) : en partie libre, les suites des événements d'influence ne nomment pas non plus les
 * personnages de la campagne. Le champ « libre » d'influence.ts ne couvrait que le titre, le texte et les choix.
 * Texte de la campagne : texte de la partie libre. Anglais dans src/i18n/en.ts.
 */
import { versionLibre as ficheLibre, type EvenementInfluence } from "./influence";

export const SUITES_LIBRES: Record<string, string> = {
  "Dame Ysolde ne paie plus d'impôt. Deux autres familles nobles demandent la même faveur.":
    "La dame du manoir ne paie plus d'impôt. Deux autres familles nobles demandent la même faveur.",
  "Vous avez donné du bois à dame Ysolde. Elle l'a revendu au marché, deux fois plus cher.":
    "Vous avez donné du bois à la dame du manoir. Elle l'a revendu au marché, deux fois plus cher.",
  "Vous aviez promis de réfléchir aux doléances de dame Ysolde. Elle répète votre promesse à chaque dîner, et les nobles en rient.":
    "Vous aviez promis de réfléchir aux doléances de la dame du manoir. Elle répète votre promesse à chaque dîner, et les nobles en rient.",
  "Vous avez fait arrêter dame Ysolde, puis vous avez dû la libérer. Les nobles baissent les yeux quand vous passez.":
    "Vous avez fait arrêter la dame du manoir, puis vous avez dû la libérer. Les nobles baissent les yeux quand vous passez.",
  "Le capitaine Gautier a ramené les trois familles nobles. Elles sont rentrées à pied, derrière leurs chevaux.":
    "Le capitaine a ramené les trois familles nobles. Elles sont rentrées à pied, derrière leurs chevaux.",
  "La garde a mangé la part des nobles. Dame Ysolde a fait compter les couverts d'argent, et il en manque six.":
    "La garde a mangé la part des nobles. La dame du manoir a fait compter les couverts d'argent, et il en manque six.",
  "Vous n'avez pas répondu au capitaine Gautier. Deux gardes ont quitté leur poste, et on a volé dans le trésor.":
    "Vous n'avez pas répondu au capitaine. Deux gardes ont quitté leur poste, et on a volé dans le trésor.",
  "Vous avez payé la troupe un an d'avance. Le capitaine Gautier vous a rendu les clés de la ville, sauf une.":
    "Vous avez payé la troupe un an d'avance. Le capitaine vous a rendu les clés de la ville, sauf une.",
  "Les hommes du duc gardent la ville avec les vôtres. Ils posent beaucoup de questions sur messire Aymeric.":
    "Les hommes du duc gardent la ville avec les vôtres. Ils posent beaucoup de questions sur vous.",
  "Vous avez donné votre sceau au capitaine Gautier. Il a signé en votre nom la condamnation de deux hommes.":
    "Vous avez donné votre sceau au capitaine. Il a signé en votre nom la condamnation de deux hommes.",
  "Vous avez payé la nouvelle cloche du temple. Le prêtre Odon ne cite plus votre nom dans ses sermons.":
    "Vous avez payé la nouvelle cloche du temple. Le prêtre ne cite plus votre nom dans ses sermons.",
  "Le prêtre Odon a mangé à votre table. Son sermon suivant parlait du pain, et plus de l'impôt.":
    "Le prêtre a mangé à votre table. Son sermon suivant parlait du pain, et plus de l'impôt.",
  "Vous avez laissé le prêtre Odon prêcher contre l'impôt. Des familles cachent maintenant leur or au collecteur.":
    "Vous avez laissé le prêtre prêcher contre l'impôt. Des familles cachent maintenant leur or au collecteur.",
  "Vous avez interdit les processions. Le prêtre Odon garde les ossements sacrés chez lui, et ses fidèles viennent en secret.":
    "Vous avez interdit les processions. Le prêtre garde les ossements sacrés chez lui, et ses fidèles viennent en secret.",
  "Vous avez suivi la procession du prêtre Odon. Les fidèles racontent que vous lui obéissez.":
    "Vous avez suivi la procession du prêtre. Les fidèles racontent que vous lui obéissez.",
  "Le juge du temple est parti avec votre or. Le prêtre Odon a gardé la plaque à votre nom.":
    "Le juge du temple est parti avec votre or. Le prêtre a gardé la plaque à votre nom.",
  "Vous avez fait repeindre le temple. Quelques familles sont revenues écouter le prêtre Odon.":
    "Vous avez fait repeindre le temple. Quelques familles sont revenues écouter le prêtre.",
  "Vous avez rendu les offices obligatoires. Le temple est plein, et personne n'écoute le prêtre Odon.":
    "Vous avez rendu les offices obligatoires. Le temple est plein, et personne n'écoute le prêtre.",
  "Vous avez laissé le temple fermer. Le prêtre Odon prêche maintenant sur la place, sous la pluie.":
    "Vous avez laissé le temple fermer. Le prêtre prêche maintenant sur la place, sous la pluie.",
};

/** Remplace ces suites partout dans un morceau de fiche, sans toucher à l'original. */
function suites<T>(v: T): T {
  if (typeof v === "string") return (SUITES_LIBRES[v] ?? v) as unknown as T;
  if (Array.isArray(v)) return v.map(suites) as unknown as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, suites(x)])) as T;
  return v;
}

/** La fiche d'influence telle qu'elle s'affiche en partie libre, suites comprises. */
export function versionLibre<T extends EvenementInfluence>(e: T): T {
  const f = ficheLibre(e);
  return { ...f, o: suites(f.o) };
}
