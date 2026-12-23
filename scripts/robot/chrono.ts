/**
 * Le chronomètre : combien de minutes réelles dure la partie pour un joueur, et non combien de jours de jeu. Le robot
 * lit et décide en un instant ; on ajoute donc le temps qu'un joueur y passe. TOUTES les hypothèses sont ici, à corriger
 * dès qu'on a de vraies durées de joueurs.
 */
import type { Prises } from "./prises";
import { VITESSES } from "../../src/core/calendrier";

export interface Allure {
  /** Vitesse du jeu (1, 2 ou 3) quand tout est calme, puis pendant un combat ou quand une troupe marche sur nos terres. */
  calme: 1 | 2 | 3; menace: 1 | 2 | 3;
  /** Mots lus par minute dans les fenêtres, et secondes de réflexion par réponse possible. */
  mots: number; reponse: number;
  /** Secondes passées, temps arrêté, dans la roue de la citadelle et dans l'arbre des recherches, par achat. */
  roue: number; arbre: number;
  /** Secondes de pause pour réfléchir à chaque nouvel objectif. */
  objectif: number;
}

export const ALLURES: Record<string, Allure> = {
  debutant: { calme: 1, menace: 1, mots: 180, reponse: 3, roue: 6, arbre: 12, objectif: 10 },
  moyen: { calme: 2, menace: 1, mots: 220, reponse: 2, roue: 4, arbre: 8, objectif: 5 },
  habile: { calme: 3, menace: 1, mots: 260, reponse: 1.5, roue: 3, arbre: 5, objectif: 2 },
};

/** Achats faits temps arrêté : la roue de la citadelle, puis l'arbre. Le reste se fait pendant que le temps passe. */
const ROUE = /^(Maisons|Réserve|prospecter|lever|taxe)/, ARBRE = /^recherche/;

/** Part du temps de fenêtre qui reste à un joueur qui rejoue et connaît déjà les textes. */
const RELECTURE = 0.2;

/** `rejouee` : la même partie pour quelqu'un qui connaît déjà les textes. */
export interface Durees { total: number; rejouee: number; jeu: number; fenetres: number; gestes: number; objectifs: Record<string, number> }

export class Chrono {
  private a: Allure;
  private avant: number | null = null;
  private lue: string | null = null;
  private objectif = "";
  private s = { jeu: 0, fenetres: 0, gestes: 0 };
  private par = new Map<string, number>();

  constructor(private p: Prises, profil: string) {
    this.a = ALLURES[profil] ?? ALLURES.habile;
  }

  private plus(quoi: "jeu" | "fenetres" | "gestes", s: number): void {
    this.s[quoi] += s;
    this.par.set(this.objectif, (this.par.get(this.objectif) ?? 0) + s);
  }

  /** À chaque image, avant que le robot ne ferme la fenêtre. */
  image(menace: boolean): void {
    const h = this.p.horloge(), jeu = this.p.jeu();
    const id = this.p.objectifs()[jeu.objectif]?.id ?? "final";
    if (id !== this.objectif) {
      this.objectif = id;
      this.plus("gestes", this.a.objectif);
    }
    if (this.avant !== null && h.jour > this.avant) this.plus("jeu", (h.jour - this.avant) / (VITESSES[(menace ? this.a.menace : this.a.calme) - 1] * h.ralenti));
    this.avant = h.jour;
    if (!this.p.evenement()?.ouvert) { this.lue = null; return; }
    const texte = document.querySelector(".evt")?.textContent ?? "";
    if (!texte || texte === this.lue) return;
    this.lue = texte;
    const reponses = document.querySelectorAll(".evt .bil").length;
    this.plus("fenetres", (texte.split(/\s+/).length / this.a.mots) * 60 + (reponses > 1 ? reponses * this.a.reponse : 1));
  }

  geste(nom: string): void {
    if (ARBRE.test(nom)) this.plus("gestes", this.a.arbre);
    else if (ROUE.test(nom)) this.plus("gestes", this.a.roue);
  }

  /** En minutes. */
  bilan(): Durees {
    const m = (x: number): number => Math.round((x / 60) * 100) / 100;
    return { total: m(this.s.jeu + this.s.fenetres + this.s.gestes), rejouee: m(this.s.jeu + this.s.fenetres * RELECTURE + this.s.gestes), jeu: m(this.s.jeu), fenetres: m(this.s.fenetres), gestes: m(this.s.gestes), objectifs: Object.fromEntries([...this.par].map(([k, v]) => [k, m(v)])) };
  }
}
