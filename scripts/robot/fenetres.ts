/** Fenêtres : le robot lit les options d'un événement, les note, et touche les boutons comme un joueur. */
import type { Prises } from "./prises";
import type { Evenement, Option } from "../../src/data/scenarios/s01";
import { multAnnee } from "../../src/core/combat";
import { pointsFaction } from "../../src/core/fleches";

/** Raccourcis des coûts d'événement vers les réserves du jeu. */
const STOCK_DE: Record<string, string> = { or: "or", nou: "nourriture", bois: "bois", pop: "population", pie: "pierre", bri: "argile" };
/** Valeur d'une unité de chaque ressource, en or. */
const VALEUR: Record<string, number> = { or: 1, nourriture: 0.8, bois: 0.9, argile: 2, pierre: 3, fer: 5, population: 2.5, explore: 5 };

type Effets = { a?: number; m?: number; c?: number; p?: number };
interface Issue { effets?: Effets; gain?: Record<string, number>; perte_pct?: Record<string, number> }
interface Suite extends Issue { mystere?: { issues?: Issue[] }; perte?: Record<string, number> }

export const coutDe = (o: Option): Record<string, number> =>
  Object.fromEntries(Object.entries(o[1] as Record<string, number>).map(([k, v]) => [STOCK_DE[k] ?? k, v]));

export class Fenetres {
  private derniereSuite = "";
  constructor(private p: Prises, private noter: (s: string) => void, private neutre = false, private mentir: (id: string, detail: string) => void = () => {}) {}

  /** Note d'une option : ce qu'elle rapporte moins ce qu'elle coûte, Peur et factions comprises. */
  note(e: Evenement, i: number): number {
    const jeu = this.p.jeu(), dev = this.p.dev();
    const o = e.o[i];
    const k = 3.5 * multAnnee(this.p.horloge().jour);
    let n = 0;
    for (const [r, v] of Object.entries(coutDe(o))) {
      const reste = ((jeu.stocks as Record<string, number>)[r] ?? 0) - v;
      n -= v * (VALEUR[r] ?? 1) * (r === "nourriture" && reste < 8 ? 2 : 1);
    }
    const FAC = { a: "aristocrates", m: "miliciens", c: "clerge" } as const;
    const issue = (x: Issue): number => {
      let s = 0;
      for (const [g, v] of Object.entries(x.gain ?? {})) if (typeof v === "number") s += (g === "explore" ? 1 : v) * (VALEUR[STOCK_DE[g] ?? g] ?? 1);
      for (const [g, v] of Object.entries(x.perte_pct ?? {})) s -= ((((jeu.stocks as Record<string, number>)[STOCK_DE[g] ?? g] ?? 0) * Math.abs(v)) / 100) * (VALEUR[STOCK_DE[g] ?? g] ?? 1);
      const eff = x.effets ?? {};
      if (eff.p && dev.actif("peur")) s -= eff.p * k * (1 + jeu.peur / 25);
      if (dev.actif("influence")) for (const f of ["a", "m", "c"] as const) {
        const v = eff[f];
        if (!v) continue;
        const inf = jeu.influence[FAC[f]];
        // trop haute, une faction finit par prendre le pouvoir ; trop basse, elle s'en va
        // au-delà de 100, la faction prend le pouvoir : la partie est perdue
        if (inf + v >= 97) s -= 1000;
        s -= pointsFaction(v, this.p.horloge().jour) * (inf > 80 ? 4 : inf > 60 ? 1.5 : inf > 40 ? 0.7 : inf < 20 ? -0.8 : 0.1);
      }
      return s;
    };
    const suite = (o[3] ?? {}) as Suite;
    n += issue({ effets: o[2] as Effets, gain: suite.gain, perte_pct: suite.perte_pct });
    const iss = suite.mystere?.issues ?? [];
    if (iss.length) n += iss.reduce((s, x) => s + issue(x), 0) / iss.length;
    return n + this.audience(e, i) + this.dette(o);
  }

  /** Une audience d'objectif se coche seulement avec une option qui calme la faction et la ramène sous le seuil. */
  private audience(e: Evenement, i: number): number {
    const jeu = this.p.jeu();
    const ob = this.p.sc().objectifs.find((x) => (x.mesure as { type?: string } | undefined)?.type === "factions_sous");
    const pa = (ob?.mesure as { parties?: { faction: "a" | "m" | "c"; audience: string; seuil: number }[] } | undefined)?.parties?.find((x) => x.audience === e.id);
    if (!pa || !ob || jeu.partiesCochees.includes(`${ob.id}:${pa.faction}`)) return 0;
    const v = (e.o[i][2] as Effets)[pa.faction] ?? 0;
    return v < 0 ? 60 : 0;
  }

  /** « La dette » : chaque sac rendu fait avancer l'objectif. */
  private dette(o: Option): number {
    const m = this.p.sc().objectifs.find((x) => (x.mesure as { type?: string } | undefined)?.type === "dette")?.mesure as { but?: number } | undefined;
    if (!m || (this.p.jeu().dettePayee ?? 0) >= (m.but ?? 1)) return 0;
    return 15 * ((o[3] as { paie?: number } | undefined)?.paie ?? 0);
  }

  payable(o: Option): boolean {
    return Object.entries(coutDe(o)).every(([k, v]) => ((this.p.jeu().stocks as Record<string, number>)[k] ?? 0) >= v);
  }

  /** Meilleure option ; `payables` : seulement parmi celles qu'on peut payer tout de suite. */
  meilleure(e: Evenement, payables: boolean): number {
    let best = -1, n = -Infinity;
    e.o.forEach((o, i) => {
      if (payables && !this.payable(o)) return;
      const v = this.note(e, i);
      if (v > n) [best, n] = [i, v];
    });
    return best;
  }

  /** Profil « neutre » : la 2e des trois options d'un événement de la partie libre (cruelle, sortie neutre, laisser faire). */
  private sortieNeutre(e: Evenement): number | undefined {
    if (!this.neutre || this.p.jeu().mode !== "libre" || e.o.length !== 3) return undefined;
    const sc = this.p.sc();
    if (![...sc.evenements, ...(sc.lunes_sang ?? [])].some((x) => x.id === e.id)) return undefined;
    if (this.payable(e.o[1])) return 1;
    this.noter(`sortie neutre trop chère : ${e.t}`);
    return undefined;
  }

  /** L'affaire qui attend sur le losange, s'il y en a une. */
  enAttente(): Evenement | undefined {
    const a = this.p.jeu().alerteEvt;
    return a ? this.p.evenements().find((x) => x.id === a.id) : undefined;
  }

  /** D332 (Thomas, 30/12 : « des évènements à 2 flèches baissent peu ») : la jauge baisse d'au moins ce que l'écran promet. */
  private verifierFleches(e: Evenement, promis: number[], avant: Record<"aristocrates" | "miliciens" | "clerge", number>): void {
    const MINIMUM = [0, 5, 12, 20];
    (["aristocrates", "miliciens", "clerge"] as const).forEach((f, i) => {
      const n = promis[i] ?? 0, baisse = avant[f] - this.p.jeu().influence[f];
      if (n && baisse < Math.min(MINIMUM[Math.min(3, n)], avant[f]) - 0.01) this.mentir(e.id, `« ${e.t} » : ${n} flèche(s) vers le bas, mais ${f} ne perd que ${baisse.toFixed(1)}.`);
    });
  }

  /** D441 : la récolte de nuit. Il arrache tant que la racine d'après ne réveille pas plus de deux crânes (un seul pour un débutant). */
  private recolter(): boolean {
    const sgl = Array.from(document.querySelectorAll<HTMLButtonElement>(".sgl button"));
    if (sgl.length) {
      // D441, « La route du seigle » : il donne le plus possible ; le lieu de la nuit change avec la partie, pour essayer les trois
      const b = document.querySelector(".sgl .ti span:last-child")?.textContent ? sgl.find((x) => !x.disabled)! : sgl[Math.floor(this.p.horloge().jour) % 3];
      this.noter(`seigle : ${document.querySelector(".sgl .ti")?.textContent}, ${b.textContent}`);
      b.click();
      return true;
    }
    const bs = document.querySelectorAll<HTMLButtonElement>(".rec button");
    if (bs.length < 2) return false;
    const d = document.querySelector(".rec .ici"), suivante = (d ? d.nextElementSibling : document.querySelector(".rec .ca div"))?.textContent ?? "";
    const cranes = Number(/(\d+) cr/.exec(suivante.slice(1))?.[1] ?? 0);
    if (!bs[0].disabled && (bs[1].disabled || cranes <= 1)) { bs[0].click(); return true; }
    this.noter(`récolte de nuit : ${document.querySelector(".rec .ti")?.textContent}, ${d?.textContent}`);
    bs[1].click();
    return true;
  }

  /** Règle la fenêtre ouverte. Rend vrai tant qu'il y en a une. */
  regler(courant: Evenement | null): boolean {
    if (this.recolter()) return true;
    const f = this.p.evenement();
    if (!f?.ouvert) return false;
    const bs = Array.from(document.querySelectorAll<HTMLButtonElement>(".evt .bil"));
    if (!bs.length) return true;
    const suite = document.querySelector(".evt .csq p")?.textContent ?? "";
    if (suite && suite !== this.derniereSuite) this.noter(`conséquence : ${suite}`);
    if (suite) this.derniereSuite = suite;
    if (!courant || courant.o.length === 1 || bs.length === 1) {
      bs[0].click();
      return true;
    }
    // la fiche montre les options payantes d'abord, les gratuites ensuite
    const gratuite = (i: number) => Number(Object.keys(courant.o[i][1]).length === 0);
    const ordre = courant.o.map((_, i) => i).sort((a, b) => gratuite(a) - gratuite(b));
    // D350 : --option N prend toujours ce choix quand il est payable, pour vérifier qu'aucun ne ferme la fin du chapitre
    const force = (window as unknown as { __option?: number }).__option;
    const i = force !== undefined && courant.o[force] && this.payable(courant.o[force]) ? force : this.sortieNeutre(courant) ?? this.meilleure(courant, true);
    const b = bs[ordre.indexOf(i)];
    if (!b || b.disabled) {
      bs.find((x) => !x.disabled)?.click();
      return true;
    }
    this.noter(`événement « ${courant.t} » : ${courant.o[i][0]}`);
    const inf = this.p.jeu().influence, avant = { ...inf };
    const promis = Array.from(b.querySelectorAll(".fx")).slice(0, 3).map((x) => (x.textContent ?? "").split("↘").length - 1);
    b.click();
    if (f.ouvert && b.isConnected) b.click();
    if (this.p.dev().actif("influence")) this.verifierFleches(courant, promis, avant);
    return true;
  }
}
