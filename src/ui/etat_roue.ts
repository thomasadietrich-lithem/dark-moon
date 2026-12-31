import type { Choix } from "./radial";

/** Une pastille qui dit seulement pourquoi on ne peut rien faire (« Malades cachés ») : rien à payer, rien à construire. */
export const etatSeul = (c: Pick<Choix, "bloque" | "action" | "prix" | "remedes" | "sansDuree" | "verrou" | "age">): boolean =>
  !!c.bloque && !c.action && !!c.sansDuree && !c.verrou && !c.age && !c.remedes && !Object.keys(c.prix).length;
