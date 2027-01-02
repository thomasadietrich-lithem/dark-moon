/**
 * Campagne 2, « La route du seigle » (D441) : la fenêtre où l'on donne des sacs à un hameau, puis celle où l'on choisit
 * où les charrettes passent la nuit. Les règles sont dans src/core/seigle.ts.
 */
import { tr } from "../i18n/i18n";
import { NUIT_CHARRETTES, PARTAGE, type Camp, type Hameau } from "../data/seigle";
import { accueil, affamesQuiSortent, avancerCamp, bandesDuCamp, campNeuf, coincees, hameauAtteint, harceler, nourri, oublier, partageNeuf, passee, peutDonner, sacsRestants } from "../core/seigle";
import { dessinerCharrettes } from "../render/escorte";
import { dessinerPiste } from "../render/piste";
import type { Jeu } from "../core/jeu";
import type { Camera } from "./camera";
import { poserStylePanneau } from "./racine";

export type MesureSeigle = { type?: string; hameaux?: Hameau[]; camps?: Camp[] } | undefined;
export interface OutilsSeigle {
  jeu: () => Jeu;
  jour: () => number;
  objectif: () => { id: string; mesure?: MesureSeigle } | undefined;
  /** Hameaux du chapitre, même une fois leur objectif fini. */
  hameaux: () => Hameau[];
  centre: (region: number) => [number, number];
  fiche: (region: number) => { x: number; y: number };
  cam: () => Camera;
  lune: () => boolean;
  prise: () => boolean;
  bloquer: (oui: boolean) => void;
  /** Dissipe la brume jusqu'à ces régions. */
  degager: (regions: number[]) => void;
  ennemi: (region: number) => boolean;
  /** Une bande qui vise une région, la charrette escortée, ou vos champs ; rend son identifiant. */
  sortir: (de: number, cranes: number, famille: "morts" | "brigands", vise: number | "charrette" | "champs") => number;
  effrayer: (n: number) => void;
  notifier: (genre: "alerte" | "info", titre: string, texte: string) => void;
  sonner: (nom: "alarme" | "revendication" | "ui_clic") => void;
}
interface Option { titre: string; note: string; bloque?: boolean; prendre: () => void }

export class Seigle {
  private panneau: HTMLDivElement | null = null;
  constructor(private o: OutilsSeigle) {}

  private mesure(type: string): { id: string; m: NonNullable<MesureSeigle> } | undefined {
    const ob = this.o.objectif();
    return ob?.mesure?.type === type ? { id: ob.id, m: ob.mesure } : undefined;
  }
  /** L'escorte et la nuit des charrettes ont leurs propres bandes : aucune autre ne vient, même à la lune rouge. */
  calme(): boolean { return !!this.mesure("camp_nuit") || (!!this.mesure("escorte") && !!this.o.jeu().partage); }
  ouverte(): boolean { return !!this.panneau; }

  jourJour(): void {
    if (this.panneau) return;
    this.partage();
    this.route();
    this.camp();
  }

  private ouvrir(titre: string, droite: string, note: string, options: Option[], region?: number): void {
    poserStylePanneau();
    const p = (this.panneau = document.createElement("div")), el = (tag: string, texte: string, classe = ""): HTMLElement => { const d = document.createElement(tag); d.textContent = texte; d.className = classe; return d; };
    p.className = "rec sgl";
    const ti = el("div", "", "ti"), bo = el("div", "", "bo");
    ti.append(el("span", titre), el("span", droite));
    for (const x of options) {
      const b = el("button", "") as HTMLButtonElement;
      b.append(el("b", x.titre), el("span", x.note));
      b.disabled = !!x.bloque;
      b.onclick = () => { this.panneau?.remove(); this.panneau = null; this.o.bloquer(false); x.prendre(); };
      bo.append(b);
    }
    p.append(ti, el("div", note, "no"), bo);
    document.body.append(p);
    this.o.bloquer(true);
    if (region !== undefined) { const f = this.o.fiche(region), cam = this.o.cam(), zoom = Math.min(cam.zoom, options[0]?.bloque === undefined ? 1.3 : 9); /* au-dessus du panneau */ cam.focus(f.x, f.y + 70 / zoom, zoom); }
  }

  // --- le partage ---------------------------------------------------------------------------------------------------

  private partage(): void {
    const x = this.mesure("partage"), j = this.o.jeu(), jour = this.o.jour(), l = x?.m.hameaux;
    if (!x || !l) return;
    if (j.partage?.objectif !== x.id) { j.partage = partageNeuf(x.id, jour); this.o.degager(l.map((h) => h.region)); }
    const e = j.partage;
    for (const h of oublier(e, l, jour)) this.o.notifier("alerte", tr("Hameau oublié"), tr("Personne n'est venu à temps : {h} n'a rien reçu.").replace("{h}", tr(h.nom)));
    this.payer(l.length);
    if (this.o.prise()) return;
    const ici = j.escouades.filter((q) => q.vers === undefined && (q.pv ?? 1) > 0).map((q) => q.tuile), h = hameauAtteint(e, l, ici, this.o.ennemi);
    if (!h) return;
    const reste = sacsRestants(e), donner = (n: number): void => { e.dons[h.region] = n; this.o.sonner(n ? "revendication" : "ui_clic"); this.payer(l.length); };
    const option = (n: number, titre: string, note: string): Option => ({ titre, note: peutDonner(e, n) ? note : tr("Corvaux n'aurait plus ses {n} sacs").replace("{n}", String(PARTAGE.corvaux)), bloque: !peutDonner(e, n), prendre: () => donner(n) });
    this.ouvrir(tr(h.nom), `${reste} ${tr("sacs de seigle")}`, tr("Ce hameau a faim et demande {n} sacs. Corvaux en attend au moins {c}.").replace("{n}", String(PARTAGE.plein)).replace("{c}", String(PARTAGE.corvaux)), [
      option(PARTAGE.plein, tr("Donner {n} sacs").replace("{n}", String(PARTAGE.plein)), tr("Il affaiblira les squelettes sur sa route")),
      option(PARTAGE.moitie, tr("Donner {n} sacs").replace("{n}", String(PARTAGE.moitie)), tr("Il laissera passer la charrette")),
      option(0, tr("Ne rien donner"), tr("Ses affamés attaqueront la charrette")),
    ], h.region);
  }
  private payer(n: number): void {
    const j = this.o.jeu(), e = j.partage;
    if (!e || e.paye || Object.keys(e.dons).length < n) return;
    e.paye = true;
    const or = (sacsRestants(e) - PARTAGE.corvaux) * PARTAGE.orParSac;
    if (or > 0) { j.stocks.or += or; this.o.notifier("info", tr("Le duc est content"), tr("Il reste des sacs pour Corvaux. Le duc vous donne {n} pièces d'or.").replace("{n}", String(or))); }
  }
  /** Pendant l'escorte : les hameaux nourris affaiblissent les bandes, les oubliés attaquent la charrette. */
  private route(): void {
    const j = this.o.jeu(), e = j.partage, jour = this.o.jour();
    if (!e) return;
    const dt = Math.max(0, jour - (e.vu ?? jour)), l = this.o.hameaux();
    e.vu = jour;
    for (const h of l) if (nourri(e, h.region)) for (const b of j.bataille.bandes) if (b.pv > 0 && !b.gardien && h.garde.includes(b.tuile)) b.pv = harceler(b.pv, b.pvMax, dt);
    if (!j.escorte || j.escorte.finie || j.escorte.repart !== undefined) return;
    for (const h of affamesQuiSortent(e, l, j.escorte.rang)) {
      this.o.sortir(h.region, PARTAGE.cranes, "brigands", "charrette");
      this.o.sonner("alarme");
      this.o.notifier("alerte", tr("Les affamés attaquent"), tr("{h} n'a rien reçu. Ses hommes viennent prendre les sacs.").replace("{h}", tr(h.nom)));
    }
  }

  // --- la nuit des charrettes ---------------------------------------------------------------------------------------

  private camp(): void {
    const x = this.mesure("camp_nuit"), j = this.o.jeu(), jour = this.o.jour(), l = x?.m.camps;
    if (!x || !l) return;
    if (j.camp?.objectif !== x.id) { j.camp = campNeuf(x.id, jour); this.o.degager(l.map((c) => c.region)); }
    const e = j.camp;
    if (e.region === undefined && e.repart === undefined) {
      if (this.o.prise()) return;
      const faim = (c: Camp): string => (nourri(j.partage, c.hameau) ? ` ${tr("Un hameau vous aide.")}` : "");
      this.ouvrir(tr("Où ranger les charrettes pour la nuit ?"), "", tr("La lune se lèvera rouge. Les squelettes viendront là où les charrettes dorment."), l.map((c) => ({
        titre: tr(c.nom), note: `${c.bandes.length} ${tr(c.bandes.length > 1 ? "bandes" : "bande")}, ${tr(c.note)}.${faim(c)}`,
        prendre: () => { e.region = c.region; e.vu = this.o.jour(); this.o.sonner("revendication"); this.o.notifier("info", tr("Charrettes rangées"), tr("Placez une escouade avec elles avant la lune rouge.")); },
      })), l[1]?.region);
      return;
    }
    const c = l.find((q) => q.region === e.region);
    const pille = c !== undefined && j.bataille.bandes.some((b) => b.pv > 0 && b.tuile === c.region && b.vers === undefined) && !j.escouades.some((q) => q.tuile === c.region && q.vers === undefined && (q.pv ?? 1) > 0);
    const r = avancerCamp(e, jour, c ? bandesDuCamp(c, j.partage) : [], { lune: this.o.lune(), pille });
    for (const b of r.sortir) e.bandes.push(this.o.sortir(b.de, b.cranes, "morts", b.vise === "camp" ? c!.region : "champs"));
    const libre = passee(e, j.bataille.bandes), ancienne = j.bataille.bandes.find((q) => q.id === libre);
    if (ancienne) ancienne.assaut = undefined;
    for (const id of coincees(e, jour, j.bataille.bandes, (q) => !!j.bataille.combatSur(q))) { const b = j.bataille.bandes.find((q) => q.id === id)!; b.assaut = true; }
    if (r.sortir.length) { this.o.sonner("alarme"); this.o.notifier("alerte", tr("Ils viennent pour le seigle"), tr(r.sortir.some((b) => b.vise === "camp") ? "Une bande marche vers les charrettes." : "Une bande marche vers vos champs.")); }
    if (r.nouvelle === "charrette") this.o.notifier("alerte", tr("Une charrette perdue"), tr("Il en reste {n}. Chassez la bande qui les pille.").replace("{n}", String(e.charrettes)));
    if (r.nouvelle === "perdu") { this.o.effrayer(NUIT_CHARRETTES.peur); this.o.sonner("alarme"); this.o.notifier("alerte", tr("Toutes les charrettes sont perdues"), tr("Le duc en enverra d'autres. Vous choisirez de nouveau où les ranger.")); }
  }

  dessiner(g: CanvasRenderingContext2D, t: number): void {
    const j = this.o.jeu(), x = this.mesure("partage"), c = this.mesure("camp_nuit"), z = this.o.cam().zoom;
    if (x?.m.hameaux && j.partage) dessinerPiste(g, x.m.hameaux.map((h) => {
      const [X, Y] = this.o.centre(h.region), n = j.partage!.dons[h.region], jours = String(Math.max(0, Math.ceil(PARTAGE.attente - (this.o.jour() - j.partage!.debut))));
      const a = n === undefined ? undefined : accueil(n);
      return { x: X, y: Y, fraiche: a === undefined, texte: a === undefined ? tr("{h} : attend encore {n} j").replace("{h}", tr(h.nom)).replace("{n}", jours) : a === "nourri" ? tr("Hameau nourri") : a === "calme" ? tr("Hameau calmé") : tr("Hameau affamé") };
    }));
    if (!c?.m.camps || !j.camp) return;
    if (j.camp.region === undefined) return dessinerPiste(g, c.m.camps.map((q) => { const [X, Y] = this.o.centre(q.region); return { x: X, y: Y, fraiche: true, texte: tr(q.nom) }; }));
    if (j.camp.repart !== undefined) return;
    const [X, Y] = this.o.centre(j.camp.region);
    dessinerCharrettes(g, X, Y, j.camp.charrettes, t, z);
  }
}
