/**
 * Point d'entrée de la démo : logo du studio au démarrage, puis la carte animée (prototype visuel) avec le zoom,
 * la sélection d'une zone, le temps qui passe (saisons, frise des mois et des pleines lunes) et, hors version
 * publique, le ruban d'outils de l'atelier.
 * Format paysage, canevas plafonné à une densité de 2 (leçon de Cave Roller, socle §6).
 */
import { newGame, type Game } from "./core/game";
import { setLang } from "./i18n/i18n";
import { AnimatedMap } from "./render/carte";
import { Camera } from "./ui/camera";
import { Atelier } from "./ui/atelier";
import { Horloge, poids, nuitDeLune, estLuneDeSang } from "./core/calendrier";
import { Ambiance } from "./render/nuit";
import { Bandeau } from "./ui/bandeau";
import { ArbreTechno } from "./ui/arbre";
import { Menu } from "./ui/menu";
import { MenuCirculaire, type Choix } from "./ui/radial";
import { WidgetFactions } from "./ui/factions";
import { Jeu } from "./core/jeu";
import { dessinerJauge } from "./render/jauges";
import { BATIMENT_RESSOURCE, CITADELLE, DUREE_DECOUVERTE, DUREE_PRISE, MAISONS, PRIX_DECOUVERTE, PRIX_PRISE, TOUR, dureeNiveau, prixNiveau } from "./data/batiments";
import { tr } from "./i18n/i18n";
import { MW, MH } from "./ui/camera";

declare const __STUDIO__: string;
declare const __PUBLIC__: boolean;

const canvas = document.getElementById("screen") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const studio = new Image();
studio.src = __STUDIO__;

let game: Game = newGame(Date.now());
let phase: "studio" | "carte" = "studio";
const startedAt = performance.now();
if (navigator.language && !navigator.language.startsWith("fr")) setLang("en");

const map = new AnimatedMap();
const horloge = new Horloge();
let bandeau: Bandeau | null = null;
let arbre: ArbreTechno | null = null;
let menu: Menu | null = null;
let jeu = new Jeu();
let radial: MenuCirculaire | null = null;
let factions: WidgetFactions | null = null;
let dernierJour = horloge.jour;
let centreAuDepart = false;
const ambiance = new Ambiance();

/** Appui en mode jeu (et dans la version publique) : on explore une case voisine, on sélectionne une case visible. */
/** Picto d'un chantier (sur sa jauge). */
function pictoChantier(id: number): string {
  const c = jeu.chantierSur(id);
  if (!c) return "boussole";
  if (c.type === "decouverte") return "boussole";
  if (c.type === "prise") return "drapeau";
  const f = map.fiches[id];
  if (c.batiment === CITADELLE.id) return "citadelle";
  if (c.batiment === MAISONS.id) return "maison";
  if (c.batiment === TOUR.id) return "tour";
  return f.ressource ?? "maison";
}

/** Les choix du menu circulaire pour une case, selon qu'on la possède, qu'elle touche le territoire, ou qu'elle est cachée. */
function choixPour(id: number): Choix[] {
  if (jeu.chantierSur(id)) return [];
  const f = map.fiches[id];
  const jour = horloge.jour;
  if (map.hidden.has(id)) {
    if (!map.explorable(id)) return [];
    return [{ picto: "boussole", nom: tr("Explorer"), detail: tr("Case voisine"), sansDuree: true, duree: DUREE_DECOUVERTE, prix: PRIX_DECOUVERTE, valider: () => jeu.lancer({ tuile: id, type: "decouverte", debut: jour, duree: DUREE_DECOUVERTE }, PRIX_DECOUVERTE) }];
  }
  const st = map.statuts.get(id);
  if (st === "possede") {
    const b = jeu.batiments.get(id);
    const niv = id === map.citadelle ? (map.batiments.get(id)?.niveau ?? 1) : (b?.niveau ?? 0);
    if (niv >= 3) return [];
    const n = niv + 1;
    const construire = (bat: { id: string; nom: string; picto: string; produit: import("./data/batiments").Stock | null }): Choix => ({
      picto: bat.picto,
      nom: bat.id === CITADELLE.id ? tr("Améliorer la citadelle") : n > 1 ? `${tr("Améliorer")} : ${tr(bat.nom)}` : tr(bat.nom),
      detail: `${tr("Niveau")} ${n}`,
      duree: dureeNiveau(n),
      prix: prixNiveau(n),
      valider: () => {
        jeu.prevoir(id, bat.produit);
        jeu.lancer({ tuile: id, type: "construction", debut: jour, duree: dureeNiveau(n), batiment: bat.id, niveau: n }, prixNiveau(n));
      },
    });
    if (id === map.citadelle) return [construire(CITADELLE)];
    const courant = b && b.niveau > 0 ? [BATIMENT_RESSOURCE[f.ressource ?? ""], MAISONS, TOUR].find((x) => x && x.id === b.id) : undefined;
    if (courant) return [construire(courant)];
    const l = [f.ressource ? BATIMENT_RESSOURCE[f.ressource] : MAISONS, TOUR];
    if (f.ressource) l.push(MAISONS);
    return l.filter((x) => x).map(construire);
  }
  if (!st && f.biome !== "landes" && map.toucheTerritoire(id)) {
    return [{
      picto: "drapeau",
      nom: tr("Revendiquer"),
      detail: tr(f.biome === "friche" ? "Friche" : "Case voisine"),
      duree: DUREE_PRISE,
      prix: PRIX_PRISE,
      valider: () => {
        if (jeu.lancer({ tuile: id, type: "prise", debut: jour, duree: DUREE_PRISE }, PRIX_PRISE)) map.setStatut(id, "conquete");
      },
    }];
  }
  return [];
}

/** Appui en mode jeu (et dans la version publique) : menu circulaire sur la case, sinon simple sélection. */
function jeuTap(mx: number, my: number): void {
  const id = map.regionAt(mx, my);
  if (id === null) return map.select(null);
  map.select(id);
  // une fois validé, la case est désélectionnée : seule sa jauge reste visible
  const ch = choixPour(id).map((c) => ({ ...c, valider: () => (c.valider(), map.select(null)) }));
  if (ch.length && radial) {
    const [sx, sy] = map.centreEcran(id, cam);
    radial.ouvrir(sx, sy, ch, cam.rx, cam.ry, cam.rw, cam.rh);
  }
}

/** Fin des chantiers : découverte, prise d'une case, bâtiment construit. */
function finirChantiers(): void {
  for (const c of jeu.avance(horloge.jour)) {
    if (c.type === "decouverte") map.setHidden(c.tuile, false);
    else if (c.type === "prise") map.setStatut(c.tuile, "possede");
    else if (c.type === "construction") {
      const pict = c.batiment === CITADELLE.id ? "citadelle" : c.batiment === MAISONS.id ? "maison" : c.batiment === TOUR.id ? "tour" : (map.fiches[c.tuile].ressource ?? "maison");
      map.batiments.set(c.tuile, { picto: pict, niveau: c.niveau ?? 1 });
    }
  }
}

let atelier: Atelier | null = null;
const cam = new Camera(canvas, (mx, my) => {
  if (phase !== "carte" || menu?.ouvert || arbre?.ouvert || radial?.ouvert) return;
  if (atelier && atelier.mode !== "jeu") atelier.tap(mx, my);
  else jeuTap(mx, my);
});
let lastT = performance.now() / 1000;

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function draw(): void {
  const r = canvas.getBoundingClientRect();
  const w = r.width;
  const h = r.height;
  ctx.fillStyle = "#07060b";
  ctx.fillRect(0, 0, w, h);
  const t = performance.now() / 1000;
  const dt = t - lastT;
  lastT = t;
  if (phase === "studio") {
    ctx.imageSmoothingEnabled = false;
    const scale = Math.max(1, Math.floor(Math.min(w / 80, h / 64) * 0.6));
    if (studio.complete) ctx.drawImage(studio, (w - 80 * scale) / 2, (h - 64 * scale) / 2, 80 * scale, 64 * scale);
    if (performance.now() - startedAt > 2500) startMap();
  } else {
    let mw = w;
    let mh = (w * 9) / 16;
    if (mh > h) {
      mh = h;
      mw = (h * 16) / 9;
    }
    cam.rx = (w - mw) / 2;
    cam.ry = (h - mh) / 2;
    cam.rw = mw;
    cam.rh = mh;
    cam.update(Math.min(dt, 0.1));
    horloge.avance(Math.min(dt, 0.1));
    // fin des 3 années : la démo repart sur une nouvelle partie
    if (horloge.jour < dernierJour - 1) nouvellePartie();
    dernierJour = horloge.jour;
    finirChantiers();
    if (map.ready && !centreAuDepart) {
      centreAuDepart = true;
      poserCitadelle();
      centrer();
    }
    map.poids = poids(horloge.jour);
    map.nuit = nuitDeLune(horloge.jour);
    map.sang = estLuneDeSang(horloge.jour);
    map.draw(ctx, cam, t, dt);
    ambiance.draw(ctx, cam.rx, cam.ry, cam.rw, cam.rh, map.nuit, map.sang, t, Math.min(dt, 0.1));
    // bandeau : tient en largeur (lune 168 + 2 boutons + temps 52 + frise 300 + roue, et les écarts)
    const fs = Math.min(1.3, Math.max(0.5, (cam.rw - 20) / 1150));
    if (bandeau) {
      bandeau.place(cam.rx, cam.ry, cam.rw, fs);
      bandeau.draw(horloge.jour, map.nuit);
      bandeau.majPeur(jeu.peur);
    }
    if (factions) {
      factions.place(cam.rx + cam.rw - 10, cam.ry + 10 + Math.round(62 * fs) + 8, fs);
      factions.maj(jeu.influence);
    }
    for (const c of jeu.chantiers) {
      const [sx, sy] = map.centreEcran(c.tuile, cam);
      dessinerJauge(ctx, c, pictoChantier(c.tuile), sx, sy, jeu.progres(c, horloge.jour), horloge.jour, t);
    }
  }
  requestAnimationFrame(draw);
}

/**
 * Bouton de centrage : la vue glisse sur le territoire possédé (la citadelle au départ), au zoom qui le montre en
 * entier sans trop sortir du cadre (au départ, on voit par exemple le coin inférieur gauche en gros plan).
 */
function centrer(): void {
  const z = map.zonePossedee() ?? map.zoneDecouverte();
  if (!z) return cam.reset();
  const w = z.x1 - z.x0 + 1;
  const h = z.y1 - z.y0 + 1;
  const zoom = Math.min(3, MW / (w * 2.2), MH / (h * 2.4));
  cam.focus((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2 - (h * 0.1), zoom);
}

/** La citadelle est posée dès le début de la partie (niveau 1, elle rapporte de l'or). */
function poserCitadelle(): void {
  if (map.citadelle >= 0) jeu.batiments.set(map.citadelle, { id: CITADELLE.id, niveau: 1, produit: "or" });
}

/** Nouvelle partie : jour 165 de l'année 1, citadelle et deux cases découvertes, centrage sur la citadelle. */
function nouvellePartie(): void {
  jeu = new Jeu();
  horloge.jour = 165;
  dernierJour = horloge.jour;
  map.reinitialiser();
  poserCitadelle();
  radial?.fermer();
  centrer();
}

function startMap(): void {
  if (phase === "carte") return;
  phase = "carte";
  arbre = new ArbreTechno(horloge);
  menu = new Menu(horloge, map, { nouvellePartie });
  radial = new MenuCirculaire(() => jeu.stocks);
  factions = new WidgetFactions();
  bandeau = new Bandeau(horloge, {
    centrer: centrer,
    arbre: () => arbre?.basculer(cam.rx, cam.ry, cam.rw, cam.rh),
    parametres: () => menu?.ouvrirParametres(),
  });
  if (!__PUBLIC__) atelier = new Atelier(map, cam, horloge);
  menu.ouvrir();
}

canvas.addEventListener("pointerdown", () => {
  if (phase === "studio") startMap();
});
window.addEventListener("resize", resize);
resize();
requestAnimationFrame(draw);

/** Accès pour les navigateurs automatisés (socle §4). */
(window as unknown as { darkmoon: object }).darkmoon = {
  game: () => game,
  reset: (seed: number) => {
    game = newGame(seed);
  },
  map: () => map,
  camera: () => cam,
  horloge: () => horloge,
  menu: () => menu,
  arbre: () => arbre,
  centrer,
  jeu: () => jeu,
};
