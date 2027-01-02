import { regionDepart } from "./core/recolte";
import { noterGagneeC2 } from "./ui/menu_c2";
import { bilanDeparts, bilanMorts } from "./core/morts";
import { CADEAUX, type RegentId } from "./data/regents";
import { offresDe, regionOfferte } from "./core/depart";
import { volerPieces } from "./ui/pieces_or";
import { PEUR_VICTOIRE_CRANE, cranesBande, INFLUENCE_DECLIN, BANDES_CARTE } from "./data/seuils";
/**
 * Point d'entrée de la démo : logo du studio au démarrage, puis la carte animée (prototype visuel) avec le zoom,
 * la sélection d'une zone, le temps qui passe (saisons, frise des mois et des pleines lunes) et, hors version
 * publique, le ruban d'outils de l'atelier.
 * Format paysage, canevas plafonné à une densité de 2 (leçon de Cave Roller, socle §6).
 */
import { SAVE_VERSION, SAVE_VERSIONS_LUES } from "./data/version";
import { surOuverture } from "./ui/panneaux";
import { jourMeteo, meteoDu } from "./core/meteo";
import { ECART_LUNE } from "./data/meteo";
import { TELEPHONE } from "./data/interface";
import { modeTelephone, zonesSures } from "./ui/ecran";
import { installerHabillage } from "./ui/habillage";
import { dessinerFeu } from "./render/feu";
import { couperChemin, type EscorteDessinee } from "./render/escorte";
import { controleBarques, dessinerBarquesPeche, oublierBarques } from "./render/barques_peche";
import { BARQUES_PECHE, type SchemaBarques } from "./data/barques_peche";
import { dessinerBrulages, incendierRegion } from "./render/brulage";
import { Astuces } from "./ui/astuces";
import { Cibles, PERIODE } from "./ui/cibles";
import { fixerAgeCitadelle, picto, pictoSrc } from "./render/pictos";
import { rafraichirPrix } from "./ui/prixvivants";
import { BIOME_NOM, RESSOURCE_NOM, type Statut } from "./data/carte";
import { apercuChantier, apercuLigne } from "./core/apercu";
import { analyserDefaite } from "./core/conseil_defaite";
import { dangersEnCours } from "./core/dangers";
import { CHANCE_NIVEAU, EV_INFLUENCE, niveauInfluence } from "./data/scenarios/influence";
import { versionLibre } from "./data/scenarios/influence_libre";
/** Fiche d'influence à afficher : sans personnage de la campagne en partie libre (fil ÉVÉNEMENTS, 2026-12-22). */
function evInfluence(id: string) {
  const e = EV_INFLUENCE.find((x) => x.id === id);
  return e && jeu?.mode === "libre" ? versionLibre(e) : e;
}
import { EV_GATEE, GATEE_DES_MISSION, GATEE_EVENEMENT } from "./data/nourriture_gatee";
import { EV_GENERIQUES } from "./data/scenarios/generiques";
import { EV_PRODUCTION } from "./data/scenarios/production";
import { assautDu, bandesDe, sortieAssaut, type Assaut } from "./core/assauts_noire";
import { compteursDus } from "./core/compteurs";
import { choixForce, moralite, valeurMorale, type ChoixMoral } from "./core/moralite";
import { EV_RESERVES } from "./data/scenarios/reserves_hautes";
import { DUREE_HAUTE, choisirHaute, suivreHautes, perteHaute, ECART_ACCIDENT, REMEDES_GARDES } from "./core/reserves_hautes";
import { ACCIDENT_DEBUT, reparation, choisirAccident, type EffetProduction } from "./core/production_abimee";
import { ficheDesMorts } from "./sim/morts";
import { newGame, type Game } from "./core/game";
import { setLang } from "./i18n/i18n";
import { AnimatedMap } from "./render/carte";
import { Camera, GLISSE_VIVE } from "./ui/camera";
import { Atelier } from "./ui/atelier";
import { adminActif } from "./ui/admin";
import { Horloge, VITESSES, poids, nuitDeLune, ecartPleineLune, estLuneDeSang, CYCLE_LUNE, moisDu, MOIS, REGLAGES, saisonDu, prochaineLuneDeSang, SANG_DATE, pleineLuneDes, anneeDu, moisHiver, JOURS_AN, JOURS_MOIS, DEBUT_SAISON } from "./core/calendrier";
import { Ambiance } from "./render/nuit";
import { BordPeur } from "./ui/bord_peur";
import { EnvolAge } from "./ui/envol_age";
import { bulleAge } from "./render/age_pret";
import { Bandeau, SVG } from "./ui/bandeau";
import { ArbreTechno, dureeRecherche } from "./ui/arbre";
import { Son } from "./audio/son";
import { Paysage } from "./ui/paysage";
import { Journal } from "./ui/journal";
import { Menu, PREFS } from "./ui/menu";
import { suivreAppuis, vibrer } from "./ui/appui";
import { MenuCirculaire, type Choix } from "./ui/radial";
import { WidgetFactions, fiolesInfluence, EMBLEME, COUL } from "./ui/factions";
import { BarreRessources, type EtatEco } from "./ui/ressources";
import { Jeu, HIVER_DEHORS } from "./core/jeu";
import { couleurSable, etatSable, joursReference, tempsObjectif, pasEmballement, peurEmballement, seuilEmballement } from "./core/sablier";
import { IMPATIENCE_JOURS } from "./data/temps";
import { FETE, FIN_CHANTIER, OR_OBJECTIF } from "./data/recompenses";
import { etoilesFin, mortsInevitables } from "./core/jeu";
import { cleComparaison, place, score } from "./core/score";
import { chargerReperes, type Reperes } from "./telemetry/reperes";
import { courbe, relever } from "./core/releves";
import { decrocher, type ProfilSucces } from "./core/succes";
import { bilanDesFaits, noterFaits } from "./core/faits";
import { TRAMES } from "./data/trames";
import { FenetreEvenement, gravureUrl } from "./ui/evenement";
import { poserEcheanceFrise, poserLuneNoire, poserNoireEnCours } from "./render/frise";
import type { Effets, Evenement } from "./data/scenarios/s01";
import { S01, type ElementCarte, type Scenario } from "./data/scenarios/s01";
import { scenarioDe, MISSIONS, DEF, ageDepart, chapitreDe, missionSuivante, recherchesDepart } from "./data/missions";
import { Maladie } from "./ui/maladie";
import type { EffetMaladie } from "./core/maladie";
import type { ReglageMaladie } from "./core/maladie";
import { ILE_ACTIVE, ROUTES, ROUTES_PEINTES, activerIle, ileDe } from "./render/ile";
import { niveauDe } from "./world/generation";
import { PLUIES_MULT, VARIATEURS } from "./data/variateurs";
import { variateursHtml } from "./ui/variateurs";
import { rafraichirTrame } from "./world/trames";
import { secretDe } from "./world/secrets";
import { TOUCHER_SECRET, dessinerSecret, posSecret } from "./ui/pastille_secret";
import { regionEvenement, type RegionTenue } from "./core/lieu_evenement";
import { lieuxMission, lieuxPoses, lieuxSecrets, type CarteLieux } from "./core/lieux";
import { caseCible, gesteCampagne, maillonManquant, type CarteCible, type MesureCible } from "./core/cible";
import { guider, mesureDe, viserBande, type EtatGuide, type Guide, type MesureGuide } from "./core/guide";
import { variationDe } from "./data/cartes";
import { Devoilement } from "./ui/devoilement";
import { FINAL, OBJECTIFS, chargerObjectifs, type EtatObjectif } from "./data/objectifs";
import { ROUTES_RECIT } from "./data/routes_recit";
import { WidgetObjectif } from "./ui/objectif";
import type { GainFete } from "./ui/fete";
import { AlerteFamine } from "./ui/alerte";
import { ecrire, effacer, lire } from "./core/sauvegarde";
import { appliquerFactions, pointsPeur } from "./core/fleches";
import { campSur, campVide, changerCamp, etatVide, evasion, jourDesCamps, poserCamp, rendreCamp, sortiesAssaut } from "./core/brigands";
import { avancerEnvoi, escouadeEnvoyee, type EnvoiEcrit } from "./core/envoi";
import { lirePiste, trace, type EtatPiste } from "./core/piste";
import { dessinerPiste } from "./render/piste";
import { avancerFamilles, enFuite, famillesNeuves, poursuivre } from "./core/familles";
import { nuitNeuve, nuitTenue, sortiesNuit } from "./core/nuit_morts";
import { lireLandes, racineNeuve, toutVole, voleurs } from "./core/racine";
import { scenarioSelon } from "./core/fin_selon";
import { avancerPonts, pontsNeufs, pontsTenus, resteAuPont } from "./core/ponts_gardes";
import { dessinerFamilles } from "./render/familles";
import { dessinerMarche } from "./render/marche";
import { dessinerFeux } from "./render/feux";
import { dessinerPiste as dessinerEtiquettes } from "./render/piste";
import { avancerFeux, feuxFinis, feuxNeufs } from "./core/feux";
import { avancerMalade, maladeNeuf, type Cachette } from "./core/premier_malade";
import { avancerVisions, choisirDeparts, visionsNeuves, visionsVues } from "./core/visions";
import { avancerMarche, conseils, fuite, marcheNeuve, type ContexteMarche } from "./core/marche";
import { Racine, type MesureRacine } from "./ui/racine";
import { Village, type MesureVillage } from "./ui/village";
import { Lepreux, type MesureLepreux } from "./ui/lepreux";
import { Seigle, type MesureSeigle } from "./ui/seigle";
import { aVisiter, nuitFinie } from "./core/seigle";
import { BARRIERE, FEUX, HERBO_TIENT, MALADE, MARCHE, POURSUITE, VISIONS } from "./data/maladie";
import { RACINE } from "./data/brigands";
import { BRIGANDS, type CampEcrit } from "./data/brigands";
import { avancerEscorte, departEscorte, escortee, regionCharrette, regionDevant } from "./core/escorte";
import { ESCORTE } from "./data/escorte";
import { statsBande, ANNONCE_DEPART, ARMES_DEGATS, PROVOCATION_ATTENTE, Bataille, STATS_RANG, gradeDe, hommesDebout, MEMBRES_CRANES, multAnnee, type Famille, type Bande } from "./core/combat";
import { avancerPatrouilles, prixRemise, type MondePatrouille } from "./sim/patrouille";
import { chiffre, chiffreSpecial, cranesSous, dessinerBande, dessinerOeil, dessinerZzz, dessinerColonne, etendardHorsBrume, dessinerFin, dessinerMelee, fleche, fumeeCombat, habitants, typeAllie, typeBande } from "./render/troupes";
import { croixJauge, dessinerJauge } from "./render/jauges";
import { armesGardees } from "./core/armes";
import { DEPOTS, IMPOTS, DUREE_ESCOUADE, PRIX_ESCOUADE, FER_CHEVALIERS, ARMES_COMBAT, ENTRETIEN_ESCOUADE , ESCOUADES_PAR_AGE, MARCHE_PAR_JOUR, DEHORS_ESCOUADE } from "./data/batiments";
import { boiteEscouade, rangDe, rangDuPicto } from "./render/escouades";
import { quitteLac } from "./render/rive";
import { placesDeuxBandes, placesPlusieurs } from "./render/deux_bandes";
import { EntreesMelee, departCamp, eauSurLigne, type Chemin } from "./render/entree_melee";
import { rangRecherche } from "./core/rangs";
import { dureeReleve } from "./render/troupes";
import { cadrePeint, centrePeint, centrerGroupe, fumeesRuine, peintEn, peintureCase, peintureCitadelle, peintureRuine, viderCachesBatiments } from "./render/batiments";
import { controleLieux } from "./render/lieux";
import { REFUS_S, SURPRISE_BOITE, SURPRISE_S, dessinerRefusDit, dessinerSurprise } from "./render/signes";
import { dessinerFeuxPeur } from "./render/feux_peur";
import { FEUX_PEUR } from "./data/feux_peur";
import type { Chantier, Escouade } from "./core/jeu";
import { ACQUIS_DEPART, LIGNE_BATIMENT, LIGNES_ENTIERES, MAITRES_ARTISANS, TECHNOS, niveauLigne, prixLigneEntiere } from "./data/technologies";
import { REGARD } from "./data/regard";
import { orPrise, prixBaisseEncore } from "./core/escouade_prix";
import { PICTO_SOURCE, IMPOT_EXCEPTIONNEL, FEU_DUREE, SIEGE_PAR_NIVEAU, SIEGE_PERTE, BOIS_CITADELLE, BATIMENT_RESSOURCE, BATIMENTS_CITADELLE, CITADELLE, DUREE_DECOUVERTE, DUREE_PRISE, MAISONS, PRIX_DECOUVERTE, PRIX_PRISE, COEF_PRISE_FRICHE, CENDRES_JOURS, dureeNiveau, prixBatiment, AGE_STOCK, CASES_DE, NOM_STOCK, EXPEDITION, gainExpedition, gainExpeditionMin, PICTO_STOCK, STOCKS, type Batiment, type Stock } from "./data/batiments";
import { tr, getLang } from "./i18n/i18n";
import { TELEMETRY } from "./data/telemetry";
import { detectPlatform, Telemetry } from "./telemetry/telemetry";
import { MesurePerf, appareilPerf, batteriePerf } from "./telemetry/perf";
import { MW, MH } from "./ui/camera";
import { fermeturesActives, type FermetureJusqua } from "./sim/fermetures";
import { aInfester, choisirFront, foyersActifs, majFoyers, secteur, tirerFoyer, type CaseFront, type Foyer } from "./sim/foyers";
import { batirCalendrier, prochaine as prochaineMetteur, graineTexte, etiquette as etiquettePartie, reglagesDe, type Saison as SaisonMetteur } from "./sim/metteur";
import { CUEILLETTE } from "./data/maladie";

declare const __STUDIO__: string;
declare const __PUBLIC__: boolean;
declare const __ATELIER__: boolean;
declare const __VERSION__: string;

// statistiques de jeu (Thomas, 2026-12-20) : rien ne part sans l'accord du joueur ni sans adresse réglée
const stats = new Telemetry({ version: __VERSION__, platform: detectPlatform(), build: __ATELIER__ ? "demo" : "public", lang: getLang() });
stats.start();
stats.track("session", { lang: getLang(), ecran: Math.round(Math.max(innerWidth, innerHeight)), ...appareilPerf() });
/** Fluidité de la carte (Thomas, 2026-12-21) : résumée dans chaque relevé et en fin de partie. */
const mesurePerf = new MesurePerf();
/** Banc GPU du premier passage sur la carte (ms par passe plein écran), 0 tant qu'il n'a pas tourné. */
let bancMs = 0;
/** Dernier état de la batterie connu (relu à chaque relevé, pour le suivant). */
let batterie: Record<string, number | boolean> = {};
/** L'image en cours compte-t-elle pour la fluidité ? (carte visible, sans menu, jeu non en pause, onglet visible) */
let imageMesuree = false;
/** Partie en cours : numéro du dernier relevé de saison. */
let statsReleve = -1;
/** Résumé chiffré de la partie, joint aux événements de fin et aux relevés. */
/** C507 : étiquette de la partie (graine, version, révision du scénario, difficulté, aides reçues). */
function etiquetteJeu(): Record<string, string | number> {
  return etiquettePartie(jeu.graineMetteur ?? jeu.graine ?? 0, __VERSION__, (SC as { revision?: number }).revision, jeu.difficulte ?? "normale", jeu.aidesRecues ?? []);
}
/** Repères des autres joueurs, relus au plus tous les quarts d'heure ; vides sans l'accord du joueur. */
let reperes: Reperes = {}, reperesLus = 0;
function actualiserReperes(): void {
  if (!stats.compare()) { reperes = {}; reperesLus = 0; return; }
  if (Date.now() - reperesLus < 15 * 60000) return;
  reperesLus = Date.now();
  void chargerReperes(TELEMETRY.url).then((r) => { if (r) reperes = r; else reperesLus = 0; });
}
/** Note la partie qui finit ; rend les champs à envoyer, rien sans accord ou sans point de comparaison. */
function noterPartie(victoire: boolean): Record<string, unknown> {
  const mission = jeu.mode === "campagne" ? jeu.mission : 0;
  const cle = cleComparaison(mission, jeu.graine, jeu.regent);
  if (!cle) return {};
  const peurMax = Math.max(jeu.releves.peurMax, jeu.peur);
  jeu.note = { cle, score: score({
    victoire, reference: joursReference(jeu.mode, jeu.mission, OBJECTIFS.map((o) => o.id)), jours: horloge.jour - jeu.debutPartie, peur: jeu.peur, peurMax, morts: jeu.mortsMission ?? 0,
    factions: [jeu.influence.aristocrates, jeu.influence.miliciens, jeu.influence.clerge], remplis: jeu.objectif, objectifs: OBJECTIFS.length,
  }) };
  return stats.compare() ? { cle, score: jeu.note.score, peurMax: Math.round(peurMax) } : {};
}
function etatStats(): Record<string, unknown> {
  return { ...etiquetteJeu(), mode: jeu.mode, mission: jeu.mission, jour: Math.round(horloge.jour - jeu.debutPartie), age: jeu.age, peur: Math.round(jeu.peur), pop: Math.round(jeu.stocks.population), or: Math.round(jeu.stocks.or), cases: jeu.casesPossedees ?? 0, a: Math.round(jeu.influence.aristocrates), m: Math.round(jeu.influence.miliciens), c: Math.round(jeu.influence.clerge), morts: jeu.mortsMission ?? 0, minutes: stats.minutes(), ...perfStats() };
}
/** Fluidité depuis le dernier relevé, avec le réglage de qualité en cours (rien si trop peu d'images). */
function perfStats(): Record<string, unknown> {
  const r = mesurePerf.resume();
  void batteriePerf().then((b) => (batterie = b));
  return r ? { ...r, qual: qualite, eco: econome, banc: bancMs, px: canvas.width * canvas.height, ...batterie } : {};
}

const canvas = document.getElementById("screen") as HTMLCanvasElement;
// habillage des widgets « veines de pierre sur verre » (C2, Thomas, 2026-12-18)
installerHabillage();
const ctx = canvas.getContext("2d")!;
const studio = new Image();
studio.src = __STUDIO__;

let game: Game = newGame(Date.now());
let phase: "studio" | "carte" = "studio";
// D328 (30/12) : changer d'ile recharge la page ; un voile couvre le rechargement pour que le menu n'apparaisse pas entre les deux
/**
 * D328 : passage d'une carte à l'autre. Thomas (30/12) trouvait l'écran de chargement peu élégant : fondu vers la nuit,
 * croissant de lune qui respire, puis fondu vers la nouvelle carte.
 */
function voileChargement(fondu = false): HTMLElement {
  let v = document.getElementById("dm-voile");
  if (v) return v;
  if (!document.getElementById("dm-voile-css")) {
    const st = document.createElement("style");
    st.id = "dm-voile-css";
    st.textContent = `.dm-voile{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(ellipse at 50% 45%,#1a1622 0%,#0c0b10 55%,#060509 100%);color:#d8c8a0;transition:opacity .35s ease}
.dm-voile.entre{opacity:0}.dm-voile.sort{opacity:0;transition-duration:.5s;pointer-events:none}
.dm-voile svg{width:46px;height:46px;animation:dmVoileLune 2.4s ease-in-out infinite;filter:drop-shadow(0 0 10px rgba(216,200,160,.35))}
.dm-voile p{margin:0;font:15px 'IM Fell English SC',Georgia,serif;letter-spacing:.22em;padding-left:.22em;opacity:.75}
@keyframes dmVoileLune{0%,100%{opacity:.55;transform:scale(.96)}50%{opacity:1;transform:scale(1)}}`;
    document.head.appendChild(st);
  }
  v = document.createElement("div");
  v.id = "dm-voile";
  v.className = "dm-voile";
  const NS = "http://www.w3.org/2000/svg", lune = document.createElementNS(NS, "svg"), trace = document.createElementNS(NS, "path");
  lune.setAttribute("viewBox", "0 0 48 48");
  trace.setAttribute("d", "M30 6a18 18 0 1 0 12 30A15 15 0 0 1 30 6z");
  trace.setAttribute("fill", "#d8c8a0");
  lune.appendChild(trace);
  v.appendChild(lune);
  const t = document.createElement("p");
  t.textContent = tr("Chargement de la carte");
  v.appendChild(t);
  if (fondu) { v.classList.add("entre"); requestAnimationFrame(() => requestAnimationFrame(() => v!.classList.remove("entre"))); }
  document.body.appendChild(v);
  return v;
}
function retirerVoile(): void {
  const v = document.getElementById("dm-voile");
  if (!v || v.classList.contains("sort")) return;
  // D328 : on attend que la nouvelle carte ait ses sols (8 s au plus), sinon elle apparaît en noir
  const depuis = Number(v.dataset.attente ?? (v.dataset.attente = String(performance.now())));
  if (!map.solsCharges && performance.now() - depuis < 8000) { requestAnimationFrame(retirerVoile); return; }
  v.id = ""; // un nouveau voile peut déjà se poser
  v.classList.add("sort");
  setTimeout(() => v.remove(), 550);
}
if (localStorage.getItem("dm_lancer")) { voileChargement(); setTimeout(retirerVoile, 30000); }
const startedAt = performance.now();
if (navigator.language && !navigator.language.startsWith("fr")) setLang("en");

/* D328 : la carte se refait en place quand l ile change (plus de rechargement de page) */
let map = new AnimatedMap();
// C464 : « ?gl=0 » dans l'adresse = ancien dessin de la carte (comparaison, appareil récalcitrant)
if (typeof location !== "undefined" && /[?&]gl=0\b/.test(location.search)) map.options.webgl = false;
if (typeof location !== "undefined" && /[?&](gl=1|mesure=1)\b/.test(location.search)) map.forcerWebGL = true;
{
  // base du scénario 1 (carte de l'atelier en 1600 × 900, ×0,8 pour la carte du jeu)
  const b = S01.carte.find((e) => e.el === "base");
  if (b) map.departImpose = [b.x * 0.8, b.y * 0.8];
}
const horloge = new Horloge();
// C366 : voile rouge sur les bords de l'écran pendant la nuit de lune de sang (il bat doucement)
const vignetteSang = document.createElement("div");
{
  const st = document.createElement("style");
  st.textContent = `.vsang{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 52%,rgba(120,10,8,.55) 82%,rgba(70,0,0,.85) 100%);animation:vsang 2.4s ease-in-out infinite}@keyframes vsang{0%,100%{filter:brightness(.85)}50%{filter:brightness(1.25)}}`;
  document.head.appendChild(st);
  vignetteSang.className = "vsang";
  document.body.appendChild(vignetteSang);
}
/** D336 : ombre qui bat au bord de l'écran quand la Peur est haute. */
const bordPeur = new BordPeur();
const envolAge = new EnvolAge();
let bandeau: Bandeau | null = null;
let arbre: ArbreTechno | null = null;
let menu: Menu | null = null;
let jeu = new Jeu();
// sons (paquet SONS & MUSIQUE v1, Thomas 2026-12-18) : servis à côté de la page, chargés au premier toucher
const son = new Son();
window.addEventListener("dm-signature", () => son.jouer("signature"));
// C542 (Thomas, 2026-12-22) : pas de menu d'appui long (copier, enregistrer l'image) hors des champs de saisie et du code joueur
window.addEventListener("contextmenu", (e) => {
  const el = e.target as HTMLElement | null;
  if (el?.closest?.("input, textarea, [contenteditable], .code")) return;
  e.preventDefault();
});
/** Dernier son de mort pendant une attaque (au plus un tous les 5 jours). */
let sonMortRavage = -99;
let sonMaladie = -1e9;
// fil d'actualité (Thomas, 2026-12-18) : alertes, objectifs, astuces et messages, à relire
const journal = new Journal(() => horloge.jour, dateTexte, dateMois);
const paysage = new Paysage(); // C123 : paysage obligatoire
{
  // or dépensé : toute dépense voulue (payer) fait sonner la bourse
  const payer = Jeu.prototype.payer;
  Jeu.prototype.payer = function (this: Jeu, p, poste) {
    const ok = payer.call(this, p, poste);
    if (ok && (p.or ?? 0) > 0) son.jouer("or_depense", 0.8);
    return ok;
  };
}
// tout bouton : un clic ; une croix de fermeture : le son de fermeture
window.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement | null)?.closest?.("button");
  if (!b) return;
  const fermer = b.classList.contains("x") || b.classList.contains("dos") || b.dataset.a === "retour" || b.textContent?.trim() === "×";
  if (fermer) { son.jouer("ui_fermer", 0.7); return; }
  // le clic attend la fin du toucher : si un grand panneau s'ouvre, c'est « ouvrir » qui sonne à sa place
  panneauOuvert = false;
  // fil SONS (Thomas, 2026-12-20 18 h 19) : clic plus discret, et muet si le bouton a déjà joué son propre son
  setTimeout(() => { if (!son.autreRecent()) son.jouer(panneauOuvert ? "ui_ouvrir" : "ui_clic", panneauOuvert ? 0.7 : 0.3); }, 0);
}, true);
let panneauOuvert = false;
const finsSonnees = new WeakSet<object>();
surOuverture(() => { panneauOuvert = true; });
let sonEtat = { chantiers: 0, famine: false, palier: 0, influence: "", alerte: "", hiver: new Set<string>() as Set<string> };
let radial: MenuCirculaire | null = null;
let factions: WidgetFactions | null = null;
let ressources: BarreRessources | null = null;
/** Une alerte retenue par la mission (champ alertes.<id>.des) ne paraît qu'à partir de l'objectif nommé (s01 rév. 41 : sans-abri au début de maisons2). */
function alerteOuverte(id: string): boolean {
  const des = SC.alertes?.[id]?.des;
  if (!des) return true;
  const i = OBJECTIFS.findIndex((o) => o.id === des.objectif);
  if (i < 0) return true;
  return des.moment === "fin" ? jeu.objectif > i : jeu.objectif >= i;
}
/**
 * D42 (Thomas, 2026-12-24 8 h 57) : en octobre et novembre, une fois par an, la mission qui porte alertes.rappel_hiver
 * prévient qu'il reste des habitants dehors, tant qu'il est encore temps d'agrandir les Maisons.
 */
let rappelHiverAn = -1;
function rappelHiver(): void {
  const r = SC.alertes?.rappel_hiver;
  const an = Math.floor(horloge.jour / JOURS_AN);
  const j = horloge.jour % JOURS_AN;
  if (!r?.titre || !r.texte || rappelHiverAn === an || j < 270 || j >= DEBUT_SAISON.hiver) return;
  if (jeu.stocks.population <= jeu.logement()) return;
  rappelHiverAn = an;
  // les Maisons se bâtissent à la citadelle, sans recherche : rien ne gigote, le toucher montre la citadelle (audit D42)
  const f = map.fiches[map.citadelle];
  astuces.ajouterNotions([{ titre: tr(r.titre), texte: tr(r.texte), cibles: [], viser: f ? () => cam.focus(f.x, f.y, Math.max(cam.zoom, 2.2)) : undefined }]);
}
/** Bulles d'astuces (Thomas, 2026-12-17). Textes au vouvoiement, deux phrases au plus. */
const astuces = new Astuces([
  // astuce « journal » (C129) retirée à la demande de Thomas (2026-12-19 10 h 15)
  {
    // Thomas, 2026-12-17 20 h 58
    id: "faim",
    texte: "La nourriture va manquer : touchez la citadelle et prospectez avec la loupe pour trouver de la nourriture.",
    quand: () => jeu.famine(),
    delai: 4,
  },
  // alerte des gens dehors (fil événements, Thomas 2026-12-19 11 h 24) : sans Peur visible (mission 2), puis avec la Peur
  {
    id: "sans_logis",
    texte: "Des habitants dorment dehors, sans abri contre le froid et la pluie. Sans toit, ils ne paient pas l'impôt : bâtissez des Maisons.",
    quand: () => jeu.stocks.population > jeu.logement() && !dev.actif("peur") && alerteOuverte("sans_logis"),
    // C225 (Thomas, 2026-12-19 11 h 31) : une alerte qui revient de temps en temps, pas sans cesse
    premier: 4,
    delai: 90,
  },
  {
    id: "sans_logis_peur",
    // D41 (Thomas, 2026-12-23 : « Juste impot ») : les sans-logis ne font plus monter la Peur
    texte: "Des habitants dorment dehors, sans abri contre le froid et la pluie. Sans toit, ils ne paient pas l'impôt : bâtissez des Maisons.",
    quand: () => jeu.stocks.population > jeu.logement() && dev.actif("peur") && alerteOuverte("sans_logis"),
    // C225 (Thomas, 2026-12-19 11 h 31) : une alerte qui revient de temps en temps, pas sans cesse
    premier: 4,
    delai: 90,
  },
  // s03 rév. 10 (Thomas, 2026-12-19 14 h 46) : plus aucune escouade pendant un objectif militaire, après en avoir formé une
  {
    id: "escouade_perdue",
    texte: "Votre escouade est tombée. Formez-en une nouvelle à la citadelle.",
    quand: () => !!SC.alertes?.escouade_perdue && jeu.objFin.escouade !== undefined && jeu.escouadesPrevues() === 0
      && ["def", "mil"].includes(SC.objectifs[jeu.objectif]?.categorie ?? ""),
    premier: 2,
    delai: 60,
  },
  {
    id: "troupe",
    texte: "Postez une escouade sur une région de ressource : elle y récolte peu à peu, et la revendiquer vous coûtera moins d'or.",
    quand: () => jeu.escouades.length > 0,
    delai: 150,
  },
]);
let objectif: WidgetObjectif | null = null;
let alerte: AlerteFamine | null = null;
let dejaSang = false;
let dejaPleinePeur = false;
let dejaSansFeu = false;
/** C302 : compteurs d'actions relevés au début et à la fin de chaque objectif. */
type Releve = { combat: number; construction: number; exploration: number; choix: number; deplacement: number; impot: number; revendication: number };
let actionsDebut: Record<string, Releve> = {};
let actionsFin: Record<string, Releve> = {};
function releveActions(): Releve {
  // une escouade formée compte comme une construction (chantier de la citadelle)
  // le passage d'âge (recherche de la citadelle) compte aussi
  let construction = jeu.braseros.length + (jeu.prochaineEscouade ?? 0) + jeu.age;
  for (const b of jeu.batiments.values()) construction += b.niveau ?? 1;
  // C319 : les bâtiments de la citadelle (Maisons, réserves, enceintes) comptent aussi
  for (const v of Object.values(jeu.base)) construction += typeof v === "number" ? v : 0;
  let revendication = 0;
  for (const st of map.statuts.values()) if (st === "possede") revendication++;
  return { combat: jeu.bataille.combatsOuverts, construction, exploration: jeu.explorations, choix: jeu.evenementsFaits.length, deplacement: jeu.marches ?? 0, impot: jeu.impotsLeves ?? 0, revendication };
}
/**
 * C302 : objectifs validés sans l'action attendue entre leur début et leur fin (champ action_attendue du scénario ;
 * par défaut, une fin « lune » attend un combat). Liste vide = tout va bien.
 */
function controleActions(): string[] {
  const out: string[] = [];
  for (const o of SC.objectifs as { id: string; action_attendue?: string | string[]; mesure?: { type?: string } }[]) {
    const id = o.id;
    const att = o.action_attendue ?? (o.mesure?.type === "lune" ? "combat" : undefined);
    if (!att) continue;
    const d = actionsDebut[id], f = actionsFin[id];
    if (!d || !f) continue;
    for (const a of Array.isArray(att) ? att : [att]) {
      const k = a as keyof Releve;
      if (k in d && f[k] <= d[k]) out.push(`${id} : validé sans ${a}`);
    }
  }
  const sf = SC as { objectif_final_mesure?: { type?: string }; objectif_final_action?: string };
  const attF = sf.objectif_final_action ?? (sf.objectif_final_mesure?.type === "lune" ? "combat" : undefined);
  if (attF && actionsDebut.final && actionsFin.final && actionsFin.final[attF as keyof Releve] <= actionsDebut.final[attF as keyof Releve]) out.push(`final : validé sans ${attF}`);
  return out;
}
/** C328 : bandes déjà signalées sur nos terres (on les oublie quand elles en sortent). */
const bandesSurTerres = new Set<number>();
let sangEnAttente: { id: string; a: number } | null = null;
let dernierJour = horloge.jour;
/** Scénario de la partie en cours : mission de la campagne ou partie libre (prise en main, 2026-12-18). */
let SC: Scenario = S01;
chargerObjectifs(SC);
/** Éléments de l'écran cachés, grisés ou allumés selon la mission (claude/PRISE_EN_MAIN.md). */
const dev = new Devoilement(() => { toast(tr("Bientôt")); son.jouer("action_impossible"); });
let centreAuDepart = false;
const ambiance = new Ambiance();

/** Appui en mode jeu (et dans la version publique) : on explore une case voisine, on sélectionne une case visible. */
/** Picto d'un chantier (sur sa jauge). */
/** Escouade au repos : ressource ramassée par jour (chiffre d'exemple, environ 7 par mois). */
const RECOLTE_JOUR = 0.25;
/** « +1 » qui flottent au-dessus des escouades qui ramassent. */
// C150 (Thomas, 2026-12-18) : tant que l'influence n'est pas en jeu (scénario 1), elle ne bouge pas et ses jauges restent grises
let landesVues = false;
const briefingsVus = new Set<string>();
let finGains = 0;
let pvJeu: unknown = null;
let pvMaxAvant = 0;
let landesVuesJeu: unknown = null;
let infFigee: Record<string, number> | null = null;
let infJeu: unknown = null;
function majFactions(): void {
  if (!factions) return;
  const gele = !dev.actif("influence");
  if (infJeu !== jeu) { infJeu = jeu; infFigee = null; } // nouvelle partie : on repart des valeurs de départ
  if (gele) {
    if (!infFigee) infFigee = { ...jeu.influence };
    else Object.assign(jeu.influence, infFigee);
  } else infFigee = null;
  factions.gele = gele;
  factions.maj(jeu.influence);
}
/** D233 : le mal des ardents (campagne 2) ; sans champ « maladie » dans le scénario, rien ne se passe. */
/** Des habitants meurent du mal dans cette région. */
function mourirDuMal(n: number, region: number): void {
  const m = Math.min(n, Math.max(0, Math.floor(jeu.stocks.population) - 1));
  if (m <= 0) return;
  jeu.stocks.population -= m;
  jeu.mortsAlerte += m;
  jeu.mortsMission += m;
  jeu.compterMorts("maladie", m, horloge.jour);
  jeu.noter("Le mal des ardents", { population: m });
  ressources?.morts(m);
  // D309 : la perte se voit sur la région qui tue, pas seulement dans la cloche
  const f = map.fiches[region];
  map.gains.push({ picto: "tombe", quantite: -m, mort: true, t0: performance.now() / 1000, x: f.x, y: f.y });
  son.jouer("mort_villageois");
}
const maladie: Maladie = new Maladie({
  etiquette: (id) => lepreux.etiquette(id),
  jeu: () => jeu, reglage: () => SC.maladie as ReglageMaladie | undefined, get carte() { return map; }, jour: () => horloge.jour, ennemi: (id) => ennemiSur(id),
  recherche: (id) => !!arbre?.acquis.has(id),
  chercher: () => choixRecherche("herboristerie", 1, tr("Herboristerie")),
  hiver: () => moisHiver(Math.floor(horloge.jour / 30)),
  bande: (id) => jeu.bataille.bandes.some((b) => b.tuile === id || b.vers === id) || jeu.bataille.combats.some((c) => c.tuile === id),
  regarder: (id) => cam.focus(map.fiches[id].x, map.fiches[id].y, Math.max(cam.zoom, 2)),
  notifier: (genre, titre, texte) => journal.ajouter(genre, titre, texte),
  sonner: (nom) => {
    // D355 : la toux de la maladie se tait 30 s après avoir sonné, gain 0,8
    if (nom === "maladie_gagne") { const t = performance.now(); if (t - sonMaladie < 30000) return; sonMaladie = t; son.jouer(nom, 0.8); return; }
    son.jouer(nom);
  },
  reveiller: (lande) => {
    if (plafondAtteint()) return;
    const b = jeu.bataille.ajouterBande("morts", plafonner(1), lande, horloge.jour);
    b.dort = false;
    b.but = "territoire";
  },
  // D346 (Thomas, 30/12) : une récolte de remèdes se voit comme les autres productions, un picto avec un « + »
  gagner: (picto, n, region) => {
    const f = map.fiches[region];
    if (f && !map.hidden.has(region)) map.gains.push({ picto, quantite: n, t0: performance.now() / 1000, x: f.x, y: f.y });
  },
  mourir: mourirDuMal,
  rallier: (id, habitants) => {
    const f = map.fiches[id], bat = f.ressource ? BATIMENT_RESSOURCE[f.ressource] : undefined;
    map.setStatut(id, "possede");
    jeu.casesPossedees++;
    if (bat && f.ressource) {
      jeu.batiments.set(id, { id: bat.id, niveau: 1, produit: bat.produit as Stock | null });
      map.batiments.set(id, { picto: f.ressource, niveau: 1 });
    }
    jeu.stocks.population += habitants;
    if (habitants) map.gains.push({ picto: PICTO_STOCK.population, quantite: habitants, t0: performance.now() / 1000, x: f.x, y: f.y });
    son.jouer("revendication");
  },
});
const recoltes: { tuile: number; id?: number; picto: string; n: number; t: number; bas?: boolean; plein?: boolean }[] = [];

function pictoChantier(id: number, ch?: Chantier): string {
  const c = ch ?? jeu.chantierSur(id);
  if (!c) return "boussole";
  if (c.type === "decouverte") return "boussole";
  if (c.type === "prise") return "drapeau";
  if (c.type === "escouade") return "epees";
  if (c.type === "brasero") return "braseros";
  if (c.type === "purification") return "purifier";
  if (c.type === "reparation") return "reparer";
  if (c.type === "tour" || c.type === "etage") return "tour";
  if (c.batiment === "herboristerie" || c.batiment === "maison_soins") return c.batiment;
  if (c.batiment === MAISONS.id) return MAISONS.picto;
  if (c.batiment === CITADELLE.id) return CITADELLE.picto;
  // C265 (Thomas, 2026-12-19 15 h 43, rappel de C207) : chantier d'un stockage = le picto du Stockage (pastille de la roue),
  // pas la ressource ; avant, « caisse » tombait sur la caisse vide dessinée, faute d'image en style verre
  if (c.batiment?.startsWith("depot_")) return "caisse";
  return map.fiches[id].ressource ?? "maison";
}

const ROMAIN = ["", "I", "II", "III", "IV", "V"];

/**
 * D461 / D467 : les recherches de niveau II et III d'une ligne de production améliorent tous ses bâtiments d'un coup
 * (carte et jeu), et leur prix suit le nombre de bâtiments de la ligne.
 */
function lignesEntieres(acquis: Set<string>): void {
  const niveaux: Record<string, number> = {};
  const nb: Record<string, number> = {};
  for (const [l, b] of Object.entries(LIGNES_ENTIERES)) niveaux[b] = niveauLigne(acquis, l);
  for (const b of jeu.batiments.values()) if (b.niveau > 0) nb[b.id] = (nb[b.id] ?? 0) + 1;
  for (const t of TECHNOS) if (t.niveau > 1 && t.ligne in LIGNES_ENTIERES) t.prix = prixLigneEntiere(t.niveau, nb[LIGNES_ENTIERES[t.ligne]] ?? 0);
  for (const id of jeu.monterLignes(niveaux)) {
    const mb = map.batiments.get(id);
    if (mb) mb.niveau = jeu.batiments.get(id)!.niveau;
  }
}

/** Construire ou améliorer un bâtiment : son niveau suivant, s'il en reste. */
function construire(id: number, bat: Batiment, niv: number): Choix | null {
  if (niv >= bat.niveaux) return null;
  const n = niv + 1;
  // un niveau se construit seulement une fois débloqué dans l'arbre technologique (Thomas, 2026-12-16 soir) : grisé avant
  const ligne = LIGNE_BATIMENT[bat.id];
  // C538 : un niveau qui n'a pas de recherche dans l'arbre (Carrière III, Mine II et III retirées) ne se propose plus
  if (ligne && n > 1 && TECHNOS.some((x) => x.ligne === ligne) && !TECHNOS.some((x) => x.ligne === ligne && x.niveau === n)) return null;
  // ressource pas encore exploitable : on dit à quel âge (Thomas, 2026-12-17 : « débloqué à l'âge II »)
  let bloque: string | undefined;
  let age: number | undefined;
  let gris = false;
  // un niveau N attend l'âge N, et une ressource pas encore découverte bloque aussi (Thomas, 2026-12-18 : « on doit
  // comprendre que c'est une question d'âge » ; pas de briques avant l'âge II). Les réserves ne suivent que leur prix.
  const px = prixBatiment(bat, n);
  const ageRes = Math.max(1, ...(["argile", "pierre", "fer"] as const).filter((k) => (px[k] ?? 0) > 0).map((k) => CASES_DE[k].age));
  // audit D42 (Thomas, carte du 2026-12-24 8 h 57 : « Oui, on peut loger tout le monde ») : Maisons III dès l'âge I
  const ageRequis = Math.min(5, Math.max(bat.id.startsWith("depot_") ? 1 : bat.id === "maisons" ? (n === 3 ? 1 : n - 1) : n, ageRes));
  if (!jeu.infini && jeu.age < ageRequis) {
    age = ageRequis;
    bloque = tr("Âge {a} requis").replace("{a}", ROMAIN[ageRequis]);
  } else if (ligne && arbre && (niveauLigne(arbre.acquis, ligne) < n || (niv >= 1 && ligne in LIGNES_ENTIERES))) {
    const tech = TECHNOS.find((x) => x.ligne === ligne && x.niveau === n);
    gris = true;
    bloque = tech && tech.age > jeu.age
      ? tr("Débloqué à l'âge {a}").replace("{a}", ROMAIN[tech.age])
      : tr("À débloquer dans les recherches");
  }
  return {
    bloque,
    age,
    gris,
    picto: bat.picto,
    // C174 (Thomas, 2026-12-18 22 h 25) : le camp de départ = Maisons 0, la première construction = Maisons I (affichage niveau − 1)
    nom: `${tr(bat.nom)} ${ROMAIN[bat.id === "maisons" ? n - 1 : n]}`,
    detail: tr(bat.detail),
    // C197 : flèche verte vers le haut pour ce que le bâtiment apporte, rouge vers le bas pour ce qu'il coûte chaque mois
    fleches: bat.id === "maisons"
      ? [{ picto: "population", haut: true }, { picto: "or", haut: true }, { picto: "nourriture", haut: false }, { picto: "bois", haut: false }]
      : bat.produit ? [{ picto: PICTO_STOCK[bat.produit], haut: true }]
      : bat.id.startsWith("depot_") ? [{ picto: PICTO_STOCK[bat.id.slice(6) as Stock], haut: true }] : undefined,
    // D466, B : les vrais chiffres, au niveau que le bâtiment aura une fois fini (D461 : celui de la recherche)
    gains: bloque ? undefined : apercuChantier(jeu, id, bat, ligne && arbre && ligne in LIGNES_ENTIERES ? Math.max(n, niveauLigne(arbre.acquis, ligne)) : n),
    duree: dureeNiveau(n),
    prix: prixBatiment(bat, n),
    valider: () => {
      if (!(bat.id in jeu.base)) jeu.prevoir(id, bat.produit);
      jeu.lancer({ tuile: id, type: "construction", debut: horloge.jour, duree: dureeNiveau(n), batiment: bat.id, niveau: n }, prixBatiment(bat, n));
    },
  };
}

/**
 * Construire une escouade depuis la citadelle (Thomas, 2026-12-16) : une par une, toutes au même prix ; l'âge fixe le
 * nombre maximum (aucune à l'âge I, 1 à l'âge II, 2 à l'âge IV, 3 à l'âge V : C253). Le rang vient de la recherche Militaire et vaut pour toutes.
 */
/** D225 : prix d'une escouade au rang actuel (les Chevaliers demandent du fer, si une Mine en donne). */
function prixEscouade(): typeof PRIX_ESCOUADE {
  const mine = [...jeu.batiments.values()].some((b) => b.id === "mine");
  return jeu.rangMilitaire >= 2 && mine ? { ...PRIX_ESCOUADE, fer: FER_CHEVALIERS } : PRIX_ESCOUADE;
}

/** D381 (Thomas, 2026-12-31 16 h 43 : « Juste revoir le texte ») : titre court du ruban, l'escouade qu'on lève. */
const RANG_ESCOUADE = ["1re escouade", "2e escouade", "3e escouade", "4e escouade"];

function choixEscouade(id: number): Choix | null {
  if (!dev.actif("escouade")) return null;
  const n = jeu.escouadesPrevues();
  const max = jeu.maxEscouades();
  // C253 : pas d'escouade avant l'âge II ; la pastille reste visible avec son cadenas
  if (max === 0) return { picto: "epees", nom: tr("Escouade"), detail: "", duree: DUREE_ESCOUADE, prix: PRIX_ESCOUADE, age: 2, valider: () => undefined };
  if (n >= max) return null;
  rangDuPicto(rangDe(jeu.rangMilitaire));
  return {
    picto: "epees",
    // D277 puis D381 (Thomas, 29 et 31/12) : plus de « Recruter 2/2 » ; des points disent les escouades qu'on a, et le
    // ruban nomme celle qu'on lève (« 2e escouade »)
    nom: tr("Escouades"), titre: tr(RANG_ESCOUADE[n] ?? "Escouade"), points: { a: n, n: max }, action: tr("Recruter"),
    // C255 (Thomas, 2026-12-19 14 h 13) : l'entretien en pictos (or, nourriture, flèche rouge), le prix d'achat en pictos sur la 1re ligne
    detail: tr("{o} et {n} par mois").replace("{o}", String(ENTRETIEN_ESCOUADE[Math.min(2, jeu.rangMilitaire)].or)).replace("{n}", String(ENTRETIEN_ESCOUADE[Math.min(2, jeu.rangMilitaire)].nourriture)),
    fleches: [{ picto: "or", haut: false }, { picto: "nourriture", haut: false }],
    // D83 (Thomas, 2026-12-24 16 h 50 : « La deuxième escouade doit prendre plus de temps à se construire que la
    // première ») : 15 j pour la 1re, 30 j pour la 2e, 45 j pour la 3e
    duree: DUREE_ESCOUADE * (n + 1),
    prix: prixEscouade(),
    valider: () => jeu.lancer({ tuile: id, type: "escouade", debut: horloge.jour, duree: DUREE_ESCOUADE * (n + 1) }, prixEscouade()),
  };
}

/** C397 : toutes les escouades permises sont levées : la levée reste visible, grisée, avec l'âge qui en ouvre une de plus. */
function escouadesCompletes(): Choix | null {
  if (!dev.actif("escouade")) return null;
  const max = jeu.maxEscouades();
  if (max === 0 || jeu.escouadesPrevues() < max) return null;
  const ageSuiv = ESCOUADES_PAR_AGE.findIndex((v, a) => a > jeu.age && v > max);
  const verrou = ageSuiv > 0 ? `${tr("Âge")} ${["", "I", "II", "III", "IV", "V"][ageSuiv]}` : undefined;
  return { picto: "epees", nom: tr("Escouades"), titre: tr("Complet"), points: { a: max, n: max }, detail: "", duree: 0, sansDuree: true, sansPrix: true, prix: {}, bloque: " ", verrou, valider: () => undefined };
}

/**
 * C293 (Thomas, 2026-12-19 17 h 59) : dissoudre une escouade. On la ramène d'abord sur la citadelle ; la roue de la
 * citadelle propose alors « Dissoudre » : les soldats redeviennent habitants et l'entretien s'arrête.
 */
function choixDissoudre(id: number): Choix | null {
  // D27 : une escouade de morts relevée par la Fossoyeuse ne se dissout pas (sinon +4 habitants sans limite)
  if (!dev.actif("escouade") || !jeu.escouades.some((x) => !x.mort)) return null;
  const ici = jeu.escouades.filter((x) => !x.mort && x.tuile === id && x.vers === undefined);
  const n = PRIX_ESCOUADE.population ?? 0;
  const base = { picto: "epees", nom: tr("Dissoudre l'escouade"), duree: 0, sansDuree: true, prix: {}, action: tr("Dissoudre"),
    fleches: [{ picto: "population", haut: true }, { picto: "or", haut: true }, { picto: "nourriture", haut: true }] };
  if (ici.length === 0) return { ...base, detail: tr("Ramenez d'abord une escouade sur la citadelle."), bloque: tr("Ramenez d'abord une escouade sur la citadelle."), valider: () => undefined };
  return {
    ...base,
    detail: tr("Les soldats rentrent chez eux : +{n} habitants, plus d'entretien.").replace("{n}", String(n)),
    valider: () => {
      const e = ici[ici.length - 1];
      jeu.escouades = jeu.escouades.filter((x) => x !== e);
      jeu.stocks.population += n;
    },
  };
}

/** Longueur de marche : la part sur un lac compte 2,5 fois, la barque est lente (Thomas, 2026-12-17 20 h 23). */
function distanceMarche(x0: number, y0: number, x1: number, y1: number, a?: number, b?: number): number {
  // audit 23/12 (constat 15) : la durée suit le vrai chemin (ponts, détours), plus la ligne droite
  if (a !== undefined && b !== undefined && a !== b) {
    // un ordre a toujours droit à sa recherche : budget de l'image épuisé, un détour de 980 px se faisait au temps de la ligne droite (D444)
    map.budgetChemin = Math.max(map.budgetChemin, 2);
    const ch = map.chemin(x0, y0, x1, y1, a, b, true);
    let d = 0;
    for (let i = 1; i < ch.pts.length; i++) d += distanceDroite(ch.pts[i - 1][0], ch.pts[i - 1][1], ch.pts[i][0], ch.pts[i][1]);
    if (d > 0) return d;
  }
  return distanceDroite(x0, y0, x1, y1);
}
/** Une marche qui passe en barque ou sur un lac gelé, pour les succès « L'autre rive » et « Sur la glace ». */
function passageEau(x0: number, y0: number, x1: number, y1: number, a: number, b: number): Escouade["passage"] {
  const { pts } = map.chemin(x0, y0, x1, y1, a, b, true);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6));
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * (k + 0.5)) / n, y = ay + ((by - ay) * (k + 0.5)) / n, r = map.regionAt(x, y);
      if (r === null || r === undefined || !map.caseDEau(r)) continue;
      if (map.gele ? map.surEau(x, y) : map.enBarque(x, y)) return map.gele ? "glace" : "barques";
    }
  }
  return undefined;
}
function distanceDroite(x0: number, y0: number, x1: number, y1: number): number {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / 6));
  if (map.gele) return L; // lac gelé : on marche dessus (Thomas, 2026-12-17 22 h 16)
  let eau = 0;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n, y = y0 + ((y1 - y0) * (i + 0.5)) / n;
    const r = map.regionAt(x, y);
    if (r !== null && r !== undefined && map.caseDEau(r) && map.surEau(x, y)) eau += L / n;
  }
  return L + 1.5 * eau;
}

/** Où la tour de Malbuisson est peinte (coordonnées de carte) et sa case (C309). */
let tourPeinte: { x: number; y: number; region: number } | null = null;

/** Dernière place où chaque bande se tenait arrêtée (départ de sa prochaine marche, C296). */
const reposBandes = new Map<number, [number, number]>();
/** C562 : fondu (0 à 1) de chaque bande, heure du dernier calcul, et dernier point où elle était visible. */
const fonduBandes = new Map<number, number>(), fonduT = new Map<number, number>(), vueEn = new Map<number, [number, number]>();
const FONDU_BANDE = 0.6;
/** D446 : jours avant qu'un raid se montre dans son camp, le temps que la garde s'écarte (son départ s'annonce 4 jours). */
const RAID_SORT = 1.8;
const PLACES_PAIRE = new Map<string, ReturnType<typeof placesDeuxBandes>>();
const PLACES_GROUPE = new Map<string, ReturnType<typeof placesPlusieurs>>();

/** Escouade choisie (on l'a touchée) : la prochaine case touchée devient sa destination. */
let escouadeChoisie: number | null = null;

/** Place d'une escouade arrêtée sur sa case : à droite du picto, les suivantes en file. */
/** Case d'eau (lac) : la place d'arrivée est sur la rive tournée vers l'escouade, jamais de l'autre côté de l'eau. */
function poserRive(e: Escouade, vers: number, x: number, y: number): void {
  if (map.fiches[vers].biome === "lac") {
    // C285 (Thomas, 2026-12-19 17 h 46) : la barque s'arrête vers le milieu du lac, à côté du picto poisson (côté
    // d'où elle vient), sans le chevaucher ; la rive seulement si ce point n'est pas sur l'eau (lac gelé, lac étroit)
    const f = map.fiches[vers], d = map.largeurCase() * 0.26;
    const cote = x < f.x ? -1 : 1;
    for (const [dx, dy] of [[cote * d, 6], [-cote * d, 6], [0, d * 0.8], [0, -d * 0.8]]) {
      if (!map.gele && map.surEau(f.x + dx, f.y + dy) && map.regionAt(f.x + dx, f.y + dy) === vers) { e.sx = f.x + dx; e.sy = f.y + dy; e.st = vers; return; }
    }
    const [sx, sy] = map.terreVers(vers, x, y);
    e.sx = sx; e.sy = sy; e.st = vers;
  } else e.sx = e.sy = e.st = undefined;
}

function placeSur(tuile: number, rangSurCase: number): [number, number] {
  const f = map.fiches[tuile];
  const d = tuile === map.citadelle ? 30 : 22;
  const places: [number, number][] = [[d, 16], [-d - 40, 16], [-6, 52]];
  const [dx, dy] = places[rangSurCase % 3];
  return horsBrume(...map.terreProche(f.x + dx + Math.floor(rangSurCase / 3) * 20, f.y + dy, tuile), tuile);
}
/**
 * C251 (Thomas, 2026-12-19 14 h 07) : sur une case du bord, une troupe ne se met pas dans la brume du bord de la carte ;
 * on la ramène vers le centre de la carte, tant qu'elle reste sur sa case et sur la terre.
 */
function horsBrume(x: number, y: number, tuile: number): [number, number] {
  const M = 80, W = MW, H = MH;
  if (x > M && x < W - M && y > M && y < H - M) return [x, y];
  const tx = Math.min(W - M, Math.max(M, x)), ty = Math.min(H - M, Math.max(M, y));
  for (let k = 10; k >= 1; k--) {
    const px = x + ((tx - x) * k) / 10, py = y + ((ty - y) * k) / 10;
    if (map.regionAt(px, py) === tuile && !map.surEau(px, py)) return [px, py];
  }
  return [x, y];
}

/** Position de chaque escouade (pied du porte-étendard) : sur sa case, ou sur le chemin de sa marche. */
type PosEscouade = { x: number; y: number; vers?: [number, number]; trace?: [number, number][]; ch?: { pts: [number, number][]; cum: number[] }; L?: number };
function positions(): Map<number, PosEscouade> {
  const parCase = new Map<number, number>();
  const out = new Map<number, PosEscouade>();
  const rang = (tuile: number) => {
    const k = parCase.get(tuile) ?? 0;
    parCase.set(tuile, k + 1);
    return k;
  };
  for (const e of jeu.escouades) {
    const ici = (): [number, number] => {
      const k = rang(e.tuile);
      // arrêtée en route par une bande, de l'autre côté de l'eau : elle rejoint la mêlée par la terre, puis reste près
      // d'elle au lieu de sauter à la place qu'elle visait
      const c = e.vers === undefined ? jeu.bataille.combatSur(e.tuile) : undefined;
      if (c) {
        const m = entreeMelee(c);
        if (m.voieA) {
          if (e.st !== undefined && e.sx !== undefined && e.sy !== undefined && eauSurLigne(m.but, [e.sx, e.sy], surEauVive) > 6) e.sx = e.sy = e.st = undefined;
          if (m.entree < 1) { const u = m.entree; return m.voieA(u * u * (3 - 2 * u)); }
        }
      }
      // C285 : à l'arrêt sur un lac, la barque reste sur l'eau
      if (e.st === e.tuile && e.sx !== undefined && e.sy !== undefined && !map.gele && map.surEau(e.sx, e.sy)) return [e.sx, e.sy];
      // C425 (Thomas, 2026-12-20, choix A du fil TROUPES) : plusieurs escouades sur une case ne se superposent jamais ;
      // côte à côte comme des pions, à environ une largeur d'escouade l'une de l'autre autour du point choisi
      if (e.st === e.tuile && e.sx !== undefined && e.sy !== undefined) {
        const n = jeu.escouades.filter((x) => x.tuile === e.tuile && x.vers === undefined).length;
        const PL: [number, number][] = n <= 1 ? [[0, 0]] : n === 2 ? [[-30, 0], [30, 0]] : [[-34, -6], [34, -6], [0, 30], [-34, 54], [34, 54]];
        const [dx, dy] = PL[k % PL.length];
        // un seul centre pour toutes : la place choisie par la première escouade arrivée
        const c0 = jeu.escouades.find((x) => x.tuile === e.tuile && x.vers === undefined && x.st === x.tuile && x.sx !== undefined) ?? e;
        return map.terreProche((c0.sx ?? e.sx) + dx + Math.floor(k / PL.length) * 20, (c0.sy ?? e.sy) + dy, e.tuile);
      }
      return placeSur(e.tuile, k);
    };
    const [x0, y0] = e.ox !== undefined && e.oy !== undefined && e.vers !== undefined ? [e.ox, e.oy] : ici();
    if (e.vers === undefined || e.depart === undefined || e.arrivee === undefined) {
      out.set(e.id, { x: x0, y: y0 });
      continue;
    }
    // D218 : la marche finit là où l'escouade se posera ; si d'autres escouades se tiennent déjà sur la case, elles se
    // groupent autour de la place de la première (C425) : avant, celle qui arrivait finissait sur sa propre place puis
    // sautait d'un coup, parfois à travers un lac, jusqu'au groupe
    const c0 = e.st === e.vers && e.sx !== undefined ? jeu.escouades.find((x) => x !== e && x.tuile === e.vers && x.vers === undefined && x.st === x.tuile && x.sx !== undefined && x.sy !== undefined) : undefined;
    const [x1, y1] = c0 ? [c0.sx!, c0.sy!] : e.st === e.vers && e.sx !== undefined && e.sy !== undefined ? [e.sx, e.sy] : placeSur(e.vers, 0);
    const p = Math.min(1, Math.max(0, (horloge.jour - e.depart) / (e.arrivee - e.depart)));
    // part tout de suite, ralentit à l'arrivée
    const q = 1 - (1 - p) * (1 - p);
    // le long d'un vrai chemin : par les ponts, jamais à travers l'eau
    // le chemin est figé pour toute la marche tant que ses deux bouts ne bougent pas : une région découverte ou prise
    // en route changeait le tracé, et l'escouade sautait d'un coup sur le nouveau, parfois au-dessus de l'eau
    // (contrôle du 28/12, parties libres)
    const cleCh = `${e.id},${e.depart},${e.vers},${Math.round(x0)},${Math.round(y0)},${Math.round(x1)},${Math.round(y1)}`;
    let ch = CHEMINS_MARCHE.get(cleCh);
    if (!ch) {
      map.geleTrajet = geleMarche(e.depart, e.arrivee);
      ch = map.chemin(x0, y0, x1, y1, e.tuile, e.vers, true);
      map.geleTrajet = null;
      // pas de chemin calculé à cette image (budget épuisé : la troupe attend sur place) : rien à figer
      const bout = ch.pts[ch.pts.length - 1];
      if (Math.hypot(bout[0] - x1, bout[1] - y1) < 2 && ch.cum[ch.cum.length - 1] > 0) CHEMINS_MARCHE.set(cleCh, ch);
      if (CHEMINS_MARCHE.size > 400) CHEMINS_MARCHE.delete(CHEMINS_MARCHE.keys().next().value!);
    }
    const [x, y] = map.pointSur(ch, q);
    const L = ch.cum[ch.cum.length - 1] * q;
    out.set(e.id, { x, y, vers: [x1, y1], trace: ch.pts.filter((_, i) => ch.cum[i] > L), ch, L });
  }
  return out;
}

/** Entrée en mêlée d'un combat : d'où part chaque camp, son détour si l'eau coupe la ligne droite, avancement (0 à 1). */
const entreesMelee = new EntreesMelee();
const surEauVive = (x: number, y: number): boolean => !map.gele && map.surEau(x, y);
function entreeMelee(c: { tuile: number; debut: number }) {
  const f = map.fiches[c.tuile], but = map.terreProche(f.x, f.y + 6, c.tuile);
  const A = jeu.escouades.filter((e) => e.tuile === c.tuile && e.vers === undefined);
  const E = jeu.bataille.bandes.filter((b) => b.tuile === c.tuile && b.vers === undefined);
  const origA = departCamp(A.map((e) => derniereA.get(e.id)), surEauVive), origE = departCamp(E.map((b) => derniereE.get(b.id)), surEauVive);
  const detour = (o: [number, number] | undefined, camp: string): Chemin | null => o ? entreesMelee.detour(`${c.tuile},${c.debut},${camp}`, o, but, surEauVive,
    () => map.chemin(o[0], o[1], but[0], but[1], map.regionAt(o[0], o[1]) ?? c.tuile, c.tuile, true)) : null;
  const chA = detour(origA, "a"), chE = detour(origE, "e");
  // C535 (Thomas : « se téléportent immédiatement ») : les deux camps marchent jusqu'à la mêlée au lieu d'y sauter ;
  // 0,3 jour (C341) seulement s'ils sont déjà tout près
  const long = (o: [number, number] | undefined, ch: Chemin | null) => (ch ? ch.cum[ch.cum.length - 1] : o ? Math.hypot(o[0] - but[0], o[1] - but[1]) : 0);
  const duree = Math.min(3, Math.max(0.3, Math.max(long(origA, chA), long(origE, chE)) / 30));
  const voie = (ch: Chemin | null) => (ch ? (q: number) => map.pointSur(ch, q) : undefined);
  return { but, origA, origE, voieA: voie(chA), voieE: voie(chE), entree: Math.min(1, Math.max(0, (horloge.jour - c.debut) / duree)) };
}

/** Chemin de chaque marche en cours, figé à son premier calcul (clé : escouade, départ, case visée, deux bouts). */
const CHEMINS_MARCHE = new Map<string, ReturnType<typeof map.chemin>>();

/** C471 : une escouade peut-elle marcher de « de » à « vers » (terre, ponts, lac gelé l'hiver, barque avec la recherche) ? */
export function atteignable(de: number, vers: number): boolean {
  const vu = new Set([de]), file = [de];
  while (file.length) {
    const a = file.shift()!;
    if (a === vers) return true;
    for (const v of map.voisinsAPied(a)) if (!vu.has(v) && !map.hidden.has(v) && !map.fermees.has(v)) { vu.add(v); file.push(v); }
  }
  return false;
}

/** Boucle de promenade d'une escouade au repos (trois tours enchaînés, pour que la file ne bute jamais sur un bout). */
const boucles = new Map<string, { pts: [number, number][]; cum: number[] }>();
function boucleRepos(id: number, tuile: number, x: number, y: number): { pts: [number, number][]; cum: number[] } {
  const cle = `${id},${tuile},${Math.round(x)},${Math.round(y)}`;
  const deja = boucles.get(cle);
  if (deja) return deja;
  const un: [number, number][] = [];
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const r = 1 + 0.25 * Math.sin(a * 3 + id);
    // C295 (Thomas, 2026-12-19 18 h 07) : au repos, les hommes restent autour de leur place et bougent à peine
    un.push(map.terreProche(x + Math.cos(a) * 12 * r, y + 2 + Math.sin(a) * 7 * r, tuile));
  }
  const pts = [...un, ...un, ...un, un[0]];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const res = { pts, cum };
  if (boucles.size > 200) boucles.clear();
  boucles.set(cle, res);
  return res;
}

/** Escouade sous le doigt (coordonnées de carte), la plus au sud d'abord. */
/** Petit message en bas de l'écran, qui s'efface seul. */
const BULLES_TOAST = false;
let toastEl: HTMLDivElement | null = null;
let toastFin = 0;
/** D460, n° 1 (Thomas, 2027-01-02 : « Oui, les trois ») : la raison d'un refus s'écrit près du doigt, 2,5 secondes. */
let refusDit: { texte: string; x: number; y: number; t0: number } | null = null;
/** Dernier toucher sur la carte (coordonnées de carte). */
let doigt: [number, number] = [0, 0];
function montrerRefus(g: CanvasRenderingContext2D): void {
  if (!refusDit) return;
  const age = performance.now() / 1000 - refusDit.t0;
  if (age > REFUS_S) { refusDit = null; return; }
  dessinerRefusDit(g, refusDit.texte, ...versEcran(refusDit.x, refusDit.y), age, cam, sousUnEcu);
}
/** Un écu d'escouade couvre-t-il ce cadre (centre, demi-largeur, demi-hauteur, en pixels d'écran) ? */
function sousUnEcu(x: number, y: number, l: number, h: number): boolean {
  return jeu.escouades.some((e) => { const c = ecuEcran(e); return !!c && Math.abs(c[0] - x) < l + ECU_R && Math.abs(c[1] - y) < h + ECU_R; });
}
function toast(texte: string, refusSur?: number | null): void {
  // C458 (Thomas, 2026-12-21 15 h 01) : plus de message qui surgit à l'écran ; il va dans la cloche
  journal.ajouter("info", texte);
  // audit 23/12, constat 6 : un ordre refusé laisse un signe bref sur la case (sans bulle), la raison reste dans la cloche
  if (refusSur !== undefined && refusSur !== null) {
    map.signalerRefus(refusSur);
    refusDit = { texte, x: doigt[0], y: doigt[1], t0: performance.now() / 1000 };
  }
  if (!BULLES_TOAST) return;
  if (!toastEl) {
    toastEl = document.createElement("div");
    Object.assign(toastEl.style, {
      position: "fixed", left: "50%", bottom: "96px", transform: "translateX(-50%)", zIndex: "35", pointerEvents: "none",
      padding: "8px 16px", borderRadius: "8px", background: "rgba(14,12,24,.9)", border: "1px solid rgba(255,214,120,.45)",
      color: "#f2ecdc", font: "15px Georgia, serif", transition: "opacity .4s", opacity: "0", maxWidth: "80vw", textAlign: "center",
    });
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = texte;
  // C167 : les simples messages ne vont plus dans les notifications (alertes, objectifs et astuces seulement)
  toastEl.style.opacity = "1";
  const fin = (toastFin = performance.now() + 2600);
  setTimeout(() => {
    if (toastEl && toastFin === fin) toastEl.style.opacity = "0";
  }, 2600);
}

/** C502 : coordonnées de carte → écran. */
function versEcran(mx: number, my: number): [number, number] {
  return [cam.rx + cam.rw / 2 + (mx - cam.cx) * cam.k, cam.ry + cam.rh / 2 + (my - cam.cy) * cam.k];
}

/** D460, n° 3 (Thomas, 2027-01-02) : un écu posé en (x, y) cacherait-il un signe d'alerte ? */
function signeCache(x: number, y: number): boolean {
  const pris = (c: readonly (number | boolean)[], l: number, h: number) => Math.abs(x - +c[0]) < l + ECU_R && Math.abs(y - +c[1]) < h + ECU_R;
  for (const s of surprisesVues) {
    const f = map.fiches[s.tuile], c = f && versEcran(f.x, f.y);
    if (c && pris([c[0], c[1] - SURPRISE_BOITE.haut], SURPRISE_BOITE.l, SURPRISE_BOITE.h)) return true;
  }
  if (map.citadelle < 0) return false;
  return (!!jeu.alerteEvt && pris(posAlerte(), 26, 26)) || (jeu.mortsAlerte > 0 && pris(posDeuil(), 18, 18)) || (agePret() > 0 && pris(posAgePret(), 26, 30));
}

/** D293 : hauteur dont l'écu de chaque escouade est monté au-dessus de la pile de consommation (px d'écran). */
const ecuLeve = new Map<number, number>();
/** Rayon de l'écu, en pixels d'écran (≈ 48 px de diamètre, quel que soit le zoom). */
const ECU_R = 24;

/**
 * C502 (Thomas, 2026-12-21 19 h 20 : « essayons l'écu, mais attention aux bordures de carte ») : centre à l'écran de
 * l'écu qui flotte au-dessus de l'étendard ; s'il sortirait par le haut de l'écran, il passe sous l'escouade, et il est
 * toujours poussé dans le cadre (entièrement visible et touchable).
 */
function ecuEcran(e: Escouade): [number, number, boolean] | null {
  const p = positions().get(e.id);
  if (!p) return null;
  const b = boiteEscouade(rangDe(jeu.rangMilitaire), p.x, p.y);
  let [sx, sy] = versEcran(p.x, b.y0);
  sy -= ECU_R + 8;
  // D293 : quand des pictos de consommation s'empilent au-dessus du tissu, l'écu monte au-dessus d'eux, en douceur
  // (seulement si la pile touche l'écu : au zoom proche, elle est assez à droite pour qu'il reste en place)
  const n = map.consoEssai?.length ?? consoVue(e.id, performance.now() / 1000)?.length ?? 0;
  const [pxs, pys] = versEcran(p.x + 23.5, p.y - 41);
  const gene = Math.abs(pxs - sx) < ECU_R + 34;
  const vise = n && gene ? Math.max(0, sy + ECU_R + 4 - (pys - 15 - 25 * (n - 1) - 11)) : 0;
  const h = (ecuLeve.get(e.id) ?? 0) + (vise - (ecuLeve.get(e.id) ?? 0)) * 0.18;
  ecuLeve.set(e.id, Math.abs(h - vise) < 0.3 ? vise : h);
  sy -= h;
  const haut = cam.ry + ECU_R + 70, bas = cam.ry + cam.rh - ECU_R - 70;
  // D460, n° 3 : l'écu passe aussi sous l'escouade quand il cacherait une alerte
  const dessous = sy < haut || signeCache(sx, sy);
  if (dessous) sy = versEcran(p.x, b.y1)[1] + ECU_R + 10;
  sx = Math.min(cam.rx + cam.rw - ECU_R - 6, Math.max(cam.rx + ECU_R + 6, sx));
  sy = Math.min(bas, Math.max(haut, sy));
  return [sx, sy, dessous];
}

// D144 (Thomas, 2026-12-26 : « Enlève le bouton reculer pour les troupes. Elles doivent pouvoir être dirigées pour reculer
// manuellement ») : plus de bouton ; on touche l'escouade puis la région où elle doit reculer, même en plein combat
function dessinerEcus(g: CanvasRenderingContext2D): void {
  for (const e of jeu.escouades) {
    const c = ecuEcran(e);
    if (!c) continue;
    const [x, y] = c;
    const choisie = e.id === escouadeChoisie;
    g.save();
    // médaillon bleu nuit au liseré d'or, croissant d'or ; le rang en dessous
    g.shadowColor = "rgba(0,0,0,0.55)";
    g.shadowBlur = 6;
    g.fillStyle = "rgba(20,24,48,0.92)";
    g.beginPath(); g.arc(x, y, ECU_R - 4, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.lineWidth = choisie ? 4 : 2.5;
    g.strokeStyle = choisie ? "rgba(255,226,140,1)" : "rgba(222,184,92,0.95)";
    g.stroke();
    g.fillStyle = "rgba(236,200,110,1)";
    g.beginPath(); g.arc(x - 2, y, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(20,24,48,1)";
    g.beginPath(); g.arc(x + 3, y - 2, 8, 0, Math.PI * 2); g.fill();
    // rang : 1 à 3 chevrons entre le médaillon et l'escouade, pointés vers elle
    // C525 (Thomas, 2026-12-21 22 h 08) : quand l'écu passe sous l'escouade, les chevrons passent au-dessus et se retournent
    const n = Math.min(3, rangDe(jeu.rangMilitaire) + 1);
    const s0 = c[2] ? -1 : 1;
    g.strokeStyle = "rgba(236,200,110,1)";
    g.lineWidth = 2;
    for (let i = 0; i < n; i++) {
      const cy = y + s0 * (ECU_R - 1 + i * 4);
      g.beginPath(); g.moveTo(x - 6, cy); g.lineTo(x, cy + s0 * 3); g.lineTo(x + 6, cy); g.stroke();
    }
    g.restore();
  }
}

function escouadeA(mx: number, my: number): Escouade | null {
  // C502 : l'écu prend l'escouade en premier (≈ 48 px au doigt)
  {
    const [sx, sy] = versEcran(mx, my);
    for (const e of jeu.escouades) {
      const c = ecuEcran(e);
      if (c && Math.hypot(sx - c[0], sy - c[1]) <= ECU_R + 4) return e;
    }
  }
  const pos = positions();
  const r = rangDe(jeu.rangMilitaire);
  let best: Escouade | null = null;
  let by = -Infinity;
  for (const e of jeu.escouades) {
    const p = pos.get(e.id);
    if (!p) continue;
    const b = boiteEscouade(r, p.x, p.y);
    // zone de toucher carrée autour de l'escouade, comme la sélection (Thomas, 2026-12-17 : « un carré, pas un rond ») ;
    // au repos, les hommes se promènent : la zone couvre toute leur boucle (Thomas, 2026-12-17 20 h 49)
    // (Thomas, 21 h 01 : la case doit rester touchable partout : zone resserrée, et le picto de la case passe avant)
    // C473 (Thomas, 2026-12-21 17 h 01, Android : « j'arrive pas à sélectionner la case en dessous ») : zone ramenée à
    // l'étendard et aux soldats, sans marge autour ; le reste de la case se touche normalement
    const pad = 3 / cam.k;
    if (e.vers === undefined) {
      const f = map.fiches[e.tuile];
      if (f && Math.hypot(mx - f.x, my - f.y) < 22 / cam.k + 6) continue;
    }
    // C254 (Thomas, 2026-12-19 14 h 12) : le porte-étendard est toujours au centre de la zone de toucher
    const cx = p.x, cy = (b.y0 + p.y) / 2;
    const hw = 0.6 * Math.max(cx - b.x0, b.x1 - cx), hh = 0.8 * Math.max(cy - b.y0, b.y1 - cy);
    if (Math.abs(mx - cx) <= hw + pad && Math.abs(my - cy) <= hh + pad && p.y > by) {
      best = e;
      by = p.y;
    }
  }
  return best;
}

/** Explorer une case inconnue voisine. */
function choixExplorer(id: number): Choix {
  // pendant une autre exploration, on peut déjà acheter la suivante : elle attend son tour
  const nom = tr("Explorer");
  const prix = prixDecouverte(id);
  return { picto: "boussole", nom, detail: "", sansDuree: true, duree: DUREE_DECOUVERTE, prix, valider: () => jeu.lancer({ tuile: id, type: "decouverte", debut: horloge.jour, duree: DUREE_DECOUVERTE }, prix) };
}

/**
 * C169 (Thomas, 2026-12-18 22 h 18) : plus on s'éloigne de la citadelle, plus explorer et revendiquer coûtent cher,
 * en restant doux au départ. Anneau 1 (voisines) et 2 : prix de base ; ensuite +40 % par anneau.
 */
// C229 (Thomas, 2026-12-19 11 h 33) : « un tout petit peu plus vite » : anneau 2 +20 %, puis +55 % par anneau
// (avant : 1 / 1 / 1,4 / 1,8 ; maintenant : 1 / 1,2 / 1,75 / 2,3)
function coefDistance(id: number): number {
  const a = map.anneau(id);
  return 1 + 0.2 * Math.max(0, a - 1) + 0.35 * Math.max(0, a - 2);
}
function prixDecouverteBase(id: number): number {
  return Math.round((PRIX_DECOUVERTE.or ?? 0) * coefDistance(id));
}
function prixDecouverte(id: number): typeof PRIX_DECOUVERTE {
  // D11 : remise des patrouilles (−20 % par remise, 3 au plus) ; D76 : patrouille retirée, plus de remise
  const base = PATROUILLE_ACTIVE ? prixRemise(prixDecouverteBase(id), jeu.remises?.[id] ?? 0) : prixDecouverteBase(id);
  // D329 : 1 or de moins tous les REGARD.joursParOr jours de regard, jamais sous le plancher (D374 : 0) ni au-dessus de la base
  const vu = Math.floor((jeu.regards?.[id] ?? 0) / REGARD.joursParOr);
  return { ...PRIX_DECOUVERTE, or: Math.max(Math.min(base, REGARD.plancherOr), base - vu) };
}
/**
 * D329 : la région cachée que regarde une escouade au repos : voisine à pied, explorable, la plus proche de l'escouade ;
 * celle dont le prix baisse encore d'abord. Aucune pendant une marche, un combat, un soutien ou sur la citadelle.
 */
function cibleRegard(e: { tuile: number; vers?: number }): number | null {
  if (e.vers !== undefined || e.tuile === map.citadelle || escouadeEngagee(e)) return null;
  // D464 : d'abord le prix de sa région ; la longue-vue ensuite
  if (regionAPrix(e.tuile) && prixBaisseEncore(...basePrise(e.tuile))) return null;
  const f = map.fiches[e.tuile];
  if (!f) return null;
  // D340 (Thomas, 30/12 : « Quand une exploration est en cours, ça doit interrompre la lentille d'exploration automatique
  // […] des soldats ») : jamais une région dont l'exploration est lancée (ou en attente) : son prix est déjà payé
  const enCours = new Set(jeu.chantiers.filter((x) => x.type === "decouverte").map((x) => x.tuile));
  const c = map.voisinsAPied(e.tuile, false).filter((v) => map.explorable(v) && !map.caseDEau(v) && !enCours.has(v));
  if (!c.length) return null;
  const d = (v: number) => Math.hypot(map.fiches[v].x - f.x, map.fiches[v].y - f.y);
  const baisse = (v: number) => (prixDecouverte(v).or ?? 0) > Math.min(prixDecouverteBase(v), REGARD.plancherOr);
  // D375 (Thomas, 31/12 : « quand elle a fini d'explorer une zone, il faudrait qu'elle passe à la zone suivante, voire […]
  // diluer ses recherches entre plusieurs zones autour, de manière imprévisible ») : elle garde une région quelques jours
  // (tirés entre REGARD.joursParRegion), puis passe à une autre de celles dont le prix baisse encore ; une région finie
  // (gratuite) est quittée tout de suite. Tirage fixé par la région de l'escouade et le jour : la même partie rejouée
  // regarde les mêmes régions.
  const jour = horloge.jour;
  const avant = regardPrec.get(e.tuile);
  // D414 : d'abord les régions qui touchent nos terres (au hasard parmi elles), puis les autres
  const touche = (v: number) => map.voisinsAPied(v, false).some((x) => x === map.citadelle || map.statuts.get(x) === "possede");
  const toutes = c.filter(baisse), proches = toutes.filter(touche);
  const ouvertes = proches.length ? proches : toutes;
  if (avant && c.includes(avant.v) && baisse(avant.v) && (jour < avant.jusqu || ouvertes.length < 2)) return avant.v;
  if (!ouvertes.length) { regardPrec.delete(e.tuile); return null; }
  const h = (n: number) => { let x = (Math.imul(e.tuile + 1, 2654435761) ^ Math.imul(Math.floor(jour) + 7, 40503) ^ n) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; }; // « >>> 0 » : sans lui, le tirage était négatif une fois sur deux et l'escouade ne regardait rien
  const choix = ouvertes.length > 1 && avant ? ouvertes.filter((x) => x !== avant.v) : ouvertes;
  const v = choix.sort((a, b) => d(a) - d(b))[Math.floor(h(1) * choix.length)];
  const [mini, maxi] = REGARD.joursParRegion;
  regardPrec.set(e.tuile, { v, jusqu: jour + mini + h(2) * (maxi - mini) });
  return v;
}
const regardPrec = new Map<number, { v: number; jusqu: number }>();
/**
 * D76 (Thomas, 2026-12-24 16 h 41 : « On va retirer la loupe et les soldats pour l'instant […] Faut vraiment arracher tout
 * ça ») : la patrouille D11 est coupée, loupe, soldats, étiquette et remise compris. Le code reste pour plus tard.
 */
const PATROUILLE_ACTIVE = false;
const pointsPatrouille = new Map<string, [number, number, number, number]>();
/** D11 : où se tient la patrouille (à 30 % de la frontière vers le centre de la case voisine) et où va l'étiquette. */
function pointPatrouille(de: number, cible: number): [number, number, number, number] {
  const cle = `${de}-${cible}`;
  const c = pointsPatrouille.get(cle);
  if (c) return c;
  const A = map.fiches[de], C = map.fiches[cible];
  let bx = C.x, by = C.y;
  for (let i = 1; i <= 60; i++) {
    const x = A.x + ((C.x - A.x) * i) / 60, y = A.y + ((C.y - A.y) * i) / 60;
    if (map.regionAt(x, y) === cible) { bx = x; by = y; break; }
  }
  const r: [number, number, number, number] = [bx + (C.x - bx) * 0.3, by + (C.y - by) * 0.3, bx + (C.x - bx) * 0.85, by + (C.y - by) * 0.85 - 6];
  pointsPatrouille.set(cle, r);
  return r;
}
/** D11 : ce que voit la patrouille (règles dans sim/patrouille.ts). */
const mondePatrouille: MondePatrouille = {
  voisins: (id) => graphe.voisins(id),
  explorable: (id) => map.hidden.has(id) && map.explorable(id) && !map.fermees.has(id) && !map.grises.has(id) && !map.caseDEau(id)
    && !(jeu.mode === "campagne" && (SC as { eclaireur_seul?: { regions?: number[] } }).eclaireur_seul?.regions?.includes(id)),
  produit: (id) => id === map.citadelle || (jeu.batiments.get(id)?.niveau ?? 0) > 0,
  engagee: (e) => escouadeEngagee(e),
  distance: (a, b) => graphe.distance(a, b),
};

/**
 * Prix pour revendiquer : une escouade postée sur la case le fait baisser peu à peu (Thomas, 2026-12-17),
 * 1 or de moins tous les 3 jours de présence, jamais moins de 3 or (chiffres d'exemple).
 */
function prixPrise(id: number): typeof PRIX_PRISE {
  if (jeu.offert("prise")) return {}; // D454 : le Fondateur
  const or = orPrise(...basePrise(id));
  // C346 (Thomas, 2026-12-20 10 h 09) : reprendre une case perdue coûte 50 % de plus
  return { ...PRIX_PRISE, or: jeu.perdues?.includes(id) ? Math.round(or * 1.5) : or };
}
/** Prix de base d'une région à revendiquer, remise de l'Arpenteuse, jours de présence d'une escouade. */
function basePrise(id: number): [base: number, remise: number, presence: number] {
  const friche = map.fiches[id]?.biome === "friche" ? COEF_PRISE_FRICHE : 1;
  const base = Math.max(friche < 1 ? 2 : 0, Math.round((PRIX_PRISE.or ?? 0) * coefDistance(id) * friche));
  // D27 : avec l'Arpenteuse, 1 or de moins par région voisine déjà à soi, jamais moins de 3 or
  const vois = jeu.regent === "arpenteuse" ? map.voisins(id).filter((v) => map.statuts.get(v) === "possede").length : 0;
  return [base, vois, jeu.presence?.[id] ?? 0];
}
/** Une escouade au repos peut-elle agir sur le prix de cette région ? (D276 : jamais une lande maudite, ni une région déjà prise) */
const regionAPrix = (id: number): boolean => !map.statuts.get(id) && map.fiches[id]?.biome !== "landes";

/** D218 : le lac est-il gelé du départ à l'arrivée d'une marche ? (même règle que map.gele, au jour de chaque bout) */
function geleMarche(depart: number, arrivee: number): boolean {
  if (dev.etat("saisons") === "cache") return false;
  return poids(depart).hiver > 0.6 && poids(arrivee).hiver > 0.6;
}
/** D218 : décalage d'entrée d'une bande qui arrive, sans eau entre son point d'entrée et sa place (gardé par bande). */
const entrees = new Map<number, [number, number]>();
/** Essais du robot (D218) : dernière façon dont chaque bande a été placée à l'écran. */
const traceBandes = new Map<number, { x: number; y: number; visible: boolean; f1: number; ne?: number; annonce: boolean }>();
function entreeSurTerre(id: number, x: number, y: number, ux: number, uy: number): [number, number] {
  const deja = entrees.get(id);
  if (deja) return deja;
  if (entrees.size > 200) entrees.clear();
  const base = Math.atan2(uy, ux);
  let choix: [number, number] = [0, 0];
  essais: for (const L of [140, 100, 60]) {
    for (const da of [0, 20, -20, 40, -40, 60, -60, 90, -90, 120, -120, 150, -150, 180]) {
      const a = base + (da * Math.PI) / 180, ox = Math.cos(a) * L, oy = Math.sin(a) * L;
      let sec = true;
      for (let k = 0; k <= 20 && sec; k++) if (map.surEau(x + (ox * k) / 20, y + (oy * k) / 20)) sec = false;
      if (sec) { choix = [ox, oy]; break essais; }
    }
  }
  entrees.set(id, choix);
  return choix;
}

/**
 * D215 (Thomas, 2026-12-27 14 h 58 : « afficher le prix en fondu, une seconde avant la baisse puis faire
 * disparaître ») : pour chaque région où une escouade au repos fait baisser le prix, temps réel (s) avant la
 * prochaine baisse ; la carte affiche le prix en fondu une seconde avant. Même règle qu'avant : −1 or tous les
 * 3 jours de présence, jamais sous 3 or, rien pendant un combat.
 */
function majAnnoncesPrix(): void {
  map.prixAnnonce.clear();
  const jps = horloge.enPause ? 0 : horloge.vitesse * horloge.ralenti;
  for (const e of jeu.escouades) {
    if (e.vers !== undefined || e.tuile === map.citadelle || escouadeEngagee(e) || !regionAPrix(e.tuile)) continue;
    if (map.prixAnnonce.has(e.tuile)) continue;
    const p = jeu.presence?.[e.tuile] ?? 0;
    const or = prixPrise(e.tuile).or ?? 0;
    const pres = jeu.presence ?? (jeu.presence = {});
    pres[e.tuile] = p + 3 - (p % 3);
    const apres = prixPrise(e.tuile).or ?? 0;
    pres[e.tuile] = p;
    if (apres >= or) continue;
    map.prixAnnonce.set(e.tuile, { or, dans: jps > 0 ? (3 - (p % 3)) / jps : Infinity });
  }
  // D329 : même annonce pour l'exploration de la région regardée, et la lentille qui s'y promène
  map.regardes.clear();
  for (const e of jeu.escouades) {
    const v = cibleRegard(e);
    if (v === null || map.regardes.has(v)) continue;
    map.regardes.set(v, e.tuile);
    const or = prixDecouverte(v).or ?? 0;
    if (or <= Math.min(prixDecouverteBase(v), REGARD.plancherOr) || map.prixAnnonce.has(v)) continue;
    const p = jeu.regards?.[v] ?? 0, k = REGARD.joursParOr;
    map.prixAnnonce.set(v, { or, dans: jps > 0 ? (k - (p % k)) / jps : Infinity });
  }
}

/** Revendiquer une case voisine du territoire. */
/** Activité ennemie sur une case : une bande qui s'y tient ou y passe, un combat, ou de la corruption. */
function ennemiSur(id: number): boolean {
  const B = jeu.bataille;
  // D151 (Thomas, 2026-12-26 : la ferme aux six couverts demandait de purifier) : un sol seulement souillé (prise ennemie
  // interrompue) ne bloque plus rien ; la revendication le nettoie. Seule une région corrompue en entier se purifie.
  // Thomas, 31/12 : « on devrait toujours pouvoir revendiquer, même si ça peut provoquer l'escalade du combat » : une bande
  // qui s'avance vers la région n'empêche plus rien (elle combattra en arrivant) ; seule une bande qui s'y tient, ou un
  // combat sur la région même, l'empêche
  return B.bandes.some((b) => b.pv > 0 && b.tuile === id && (b.vers === undefined || b.vers === id)) || B.combats.some((c) => c.tuile === id) || (B.corruption[id] ?? 0) >= 100 || map.statuts.get(id) === "corrompu";
}

/** C547 : le foyer actif d'une case, s'il y en a un. */
/** D90 : un gardien de foyer encore en vie et encore de garde (D85 : après GARDIEN_JOURS, il rôde et ne garde plus). */
function gardienActif(id: number): boolean {
  return jeu.bataille.bandes.some((b) => b.id === id && b.pv > 0 && !!b.gardien);
}
function foyerSur(id: number): Foyer | undefined {
  return ((jeu.foyers ?? []) as Foyer[]).find((f) => f.tuile === id && !f.eteint);
}
/**
 * C547 (Thomas, 2026-12-22, planche lisibilite_purifier_v1 : « pas dans le vide comme ça ») : une de nos escouades au
 * repos sur la case d'un foyer : « Purifier » fait surgir autant de bandes gardiennes que la force du foyer, au niveau
 * du crescendo ; toutes tuées, le foyer s'éteint (majFoyers). Si l'escouade meurt ou part, les gardiens restent.
 */
function choixPurifier(id: number): Choix | null {
  const f = foyerSur(id);
  if (!jeu.escouades.some((e) => e.tuile === id && e.vers === undefined && (e.pv ?? 1) > 0)) return null;
  // D152 : une région corrompue sans foyer se purifie par le même bouton, sans gardiens (l'ennemi en est déjà chassé)
  if (!f && solCorrompu(id)) {
    const B = jeu.bataille, bande = B.bandes.some((b) => b.pv > 0 && (b.tuile === id || b.vers === id)) || B.combats.some((c) => c.tuile === id);
    return {
      picto: "purifier", nom: tr("Purifier"), detail: "", sansDuree: true, duree: 0, prix: {}, action: tr("Purifier"),
      bloque: bande ? tr("Ennemis sur la région") : undefined, gris: bande,
      detailHtml: `<span style="color:${COUL.clerge};display:inline-flex;align-items:center;gap:4px"><span style="width:18px;height:18px;display:inline-block">${EMBLEME.clerge}</span><b style="color:#ff7a66">↗</b></span>`,
      valider: () => purifierSol(id),
    };
  }
  if (!f || !foyersEnJeu()) return null;
  const enCours = !!f.gardiens?.some((g) => gardienActif(g));
  return {
    picto: "purifier", nom: tr("Purifier"), detail: "", sansDuree: true, duree: 0, prix: {}, action: tr("Purifier"),
    bloque: enCours ? tr("Gardiens à vaincre") : undefined, gris: enCours,
    // C558 : flèche d'influence du Clergé, sans chiffre
    detailHtml: `<span style="color:${COUL.clerge};display:inline-flex;align-items:center;gap:4px"><span style="width:18px;height:18px;display:inline-block">${EMBLEME.clerge}</span><b style="color:#ff7a66">↗</b></span>`,
    valider: () => purifier(id),
  };
}
/**
 * D14 (Thomas, 2026-12-24 10 h 37 : « elle doit s'activer en cliquant sur la cellule au sein de laquelle les symboles
 * sont placés… la même roue que d'habitude… un bouton dédié ») : attirer une bande voisine sur la case d'une escouade.
 */
function bandeProvocable(id: number): Bande | undefined {
  if (map.hidden.has(id) || map.statuts.get(id) === "possede") return undefined;
  // D154 : une bande en marche se provoque aussi (la case touchée est celle où elle se tient)
  // D383 (Thomas, 31/12 : « Il y a encore des fois où j'ai du mal à provoquer ») : une bande en marche se touche aussi sur
  // la région où elle entre
  return jeu.bataille.bandes.find((b) => b.tuile === id && b.pv > 0 && !b.gardien)
    ?? jeu.bataille.bandes.find((b) => b.vers === id && b.pv > 0 && !b.gardien);
}
function escouadeVoisine(id: number) {
  // D383 : l'escouade peut être voisine de la région de la bande ou de celle où la bande se rend ; celle qui est déjà la
  // cible de la bande passe en premier (pour la faire accourir, D399)
  const b = bandeProvocable(id);
  const autour = new Set([...graphe.voisins(id), ...(b ? graphe.voisins(b.tuile) : []), ...(b?.vers !== undefined ? graphe.voisins(b.vers) : []), ...(b?.vers !== undefined ? [b.vers] : [])]);
  const L = jeu.escouades.filter((e) => e.vers === undefined && (e.pv ?? 1) > 0 && e.tuile !== b?.tuile && autour.has(e.tuile));
  return L.find((e) => e.tuile === b?.vers) ?? L.find((e) => b && !jeu.bataille.refusProvocation(b, e.tuile, horloge.jour, graphe)) ?? L[0];
}
function choixProvoquer(id: number): Choix | null {
  const b = bandeProvocable(id);
  if (!b) return null;
  const e = escouadeVoisine(id);
  const refus = !e ? "Aucune escouade à côté" : jeu.bataille.refusProvocation(b, e.tuile, horloge.jour, graphe);
  const reste = Math.max(1, Math.ceil((b.provoqueA ?? 0) + PROVOCATION_ATTENTE - horloge.jour));
  return {
    picto: "porte_voix", style: "couleur", nom: tr("Provoquer"), detail: "", sansDuree: true, duree: 0, prix: {}, action: tr("Provoquer"),
    bloque: refus ? tr(refus).replace("{n}", String(reste)) : undefined, gris: !!refus,
    valider: () => provoquer(id),
  };
}
/** D14 : instant de la dernière provocation (l'alarme d'invasion se tait 10 s après). */
let provocationA = -1e9;
function provoquer(id: number): boolean {
  const b = bandeProvocable(id);
  const e = escouadeVoisine(id);
  if (!b || !e || !jeu.bataille.provoquer(b, e.tuile, horloge.jour, graphe, jeu.escouades)) { son.jouer("action_impossible"); return false; }
  // D14 : le cor de la provocation (choisi par Thomas le 24/12 à 13 h 16, fil SONS) ; pas d'alarme d'invasion juste après
  son.jouer("provocation", 0.8);
  provocationA = performance.now();
  map.select(null);
  return true;
}
/** D152 : région corrompue en entier (prise par l'ennemi), sans foyer. */
function solCorrompu(id: number): boolean {
  return (jeu.bataille.corruption[id] ?? 0) >= 100 || map.statuts.get(id) === "corrompu";
}
/**
 * D185 (Thomas, 2026-12-26 21 h 55 : « Quand je lance la purification, ça devrait pas être immédiat, on devrait avoir
 * une jauge, éventuellement un combat ») : purifier une région souillée prend PURIF_JOURS jours, avec la jauge des
 * chantiers ; des morts se relèvent aussitôt pour la défendre (une petite bande), et la jauge s'arrête tant qu'ils
 * tiennent la région. L'escouade doit rester : si elle part, la purification s'interrompt.
 */
const PURIF_JOURS = 10;
function purifierSol(id: number): boolean {
  const B = jeu.bataille;
  if (!solCorrompu(id) || B.bandes.some((b) => b.pv > 0 && (b.tuile === id || b.vers === id))) return false;
  if (jeu.chantiers.some((c) => c.type === "purification" && c.tuile === id)) return false;
  jeu.chantiers.push({ tuile: id, type: "purification", debut: horloge.jour, duree: PURIF_JOURS, prix: {} });
  const b = B.ajouterBande("morts", 1, id, horloge.jour);
  b.butFixe = true; b.corrompt = false; b.but = "cible"; b.cible = id; b.dort = false; b.gardien = true;
  b.gardienJusqu = horloge.jour + GARDIEN_JOURS;
  son.jouer("alarme");
  map.select(null);
  return true;
}
/** D185 : la jauge de purification attend la fin du combat ; elle s'arrête si l'escouade quitte la région. */
function suivrePurifications(dj: number): void {
  const B = jeu.bataille;
  for (const c of jeu.chantiers.filter((x) => x.type === "purification")) {
    const ici = jeu.escouades.some((e) => e.tuile === c.tuile && (e.pv ?? 1) > 0 && (e.vers === undefined || e.vers === c.tuile));
    if (!ici) {
      jeu.chantiers = jeu.chantiers.filter((x) => x !== c);
      journal.ajouter("alerte", tr("Purification interrompue"), tr("L'escouade a quitté la région."));
      continue;
    }
    if (B.combats.some((k) => k.tuile === c.tuile) || B.bandes.some((b) => b.pv > 0 && b.tuile === c.tuile)) c.debut += dj;
  }
}
/** D286 : chantiers qu'une attaque arrête (la purification a sa règle, l'exploration et la revendication ne sont pas des chantiers bâtis). */
const CHANTIER_ARRETABLE = new Set(["construction", "tour", "brasero", "reparation", "etage"]);
/** D286 : régions où se tient un combat ou une bande vivante. */
function regionsAttaquees(): Set<number> {
  const B = jeu.bataille;
  return new Set<number>([...B.combats.map((k) => k.tuile), ...B.bandes.filter((b) => b.pv > 0 && b.vers === undefined).map((b) => b.tuile)]);
}
function finirPurification(id: number): void {
  const B = jeu.bataille;
  delete B.corruption[id];
  if (map.statuts.get(id) === "corrompu") map.setStatut(id, null);
  jeu.influence.clerge = Math.min(100, jeu.influence.clerge + 1);
  journal.ajouter("info", tr("Région purifiée"), tr("Vous pouvez la revendiquer."));
  son.jouer("case_exploree");
}
/** D85 : force des gardiens (fraction d'une sortie ordinaire) et durée de leur garde avant de rôder (jours). */
const GARDIEN_FORCE = 0.5, GARDIEN_JOURS = 30;
function purifier(id: number): boolean {
  const f = foyerSur(id);
  if (!f || f.gardiens?.some((g) => gardienActif(g))) return false;
  const B = jeu.bataille;
  const an = anneeDu(horloge.jour) + 1;
  f.gardiens = [];
  // D136 (Thomas, 2026-12-26 : « La purification ne marche toujours pas ») : un foyer de force 3 sortait 3 gardiens,
  // qu'une escouade seule ne battait jamais (la purification échouait). Une seule bande gardienne maintenant.
  {
    // D85 (Thomas, 2026-12-24 16 h 53 : « très puissantes ») : le gardien a moitié moins de crânes qu'une sortie
    const b = B.ajouterBande("morts", plafonner(Math.ceil(cranesBande(an, f.force, false, B.hasard()) * GARDIEN_FORCE)), id, horloge.jour);
    b.gardienJusqu = horloge.jour + GARDIEN_JOURS;
    b.butFixe = true;
    b.corrompt = false;
    b.but = "cible";
    b.cible = id;
    b.dort = false;
    b.gardien = true;
    f.gardiens.push(b.id);
  }
  (f as Foyer & { par?: number }).par = jeu.escouades.find((e) => e.tuile === id && e.vers === undefined)?.id;
  son.jouer("alarme");
  return true;
}

/** Ce qu'il faut faire avant de revendiquer cette case : chasser une bande, éteindre un foyer, purifier le sol. */
function empechement(id: number): string | undefined {
  if (jeu.sacrifice?.region === id) return tr("Cette région appartient à la lande");
  const B = jeu.bataille;
  // âge I : aucune escouade possible (graine libre:64, « Purifiez d'abord » sans moyen de le faire) ; on dit le vrai pas suivant
  const sansTroupe = !jeu.escouades.length && !ESCOUADES_PAR_AGE[jeu.age];
  // D91 : une région d'eau hors gel n'a jamais de bande (horsDuLac) : rien à chasser
  const lacLibre = map.caseDEau(id) && !map.gele;
  // D407 (Thomas, 31/12 : « J'aime pas du tout le message "chasser l'ennemi" […] c'est pas clair ») : on dit quoi faire
  if (!lacLibre && (B.bandes.some((b) => b.pv > 0 && b.tuile === id && (b.vers === undefined || b.vers === id)) || B.combats.some((c) => c.tuile === id))) return tr(sansTroupe ? "Passez à l'âge II pour recruter une escouade" : "Battez d'abord la bande qui s'y tient");
  if (foyerSur(id)) return tr(sansTroupe ? "Passez à l'âge II pour recruter une escouade" : "Purifiez d'abord");
  const c = B.corruption[id] ?? 0;
  // D152 (Thomas, 2026-12-26 : « la purification est toujours la même action. On doit cliquer sur la tuile, puis sur le
  // bouton ») : plus de nettoyage par simple présence ; un sol souillé ne bloque pas, une région corrompue se purifie au bouton
  if (c < 100 && map.statuts.get(id) !== "corrompu") return undefined;
  if (sansTroupe) return tr("Passez à l'âge II pour recruter une escouade");
  return tr(jeu.escouades.some((e) => e.tuile === id && e.vers === undefined) ? "Purifiez d'abord" : "Postez une escouade pour purifier");
}
/**
 * Variateur « Dix terres, pas une de plus » : abandonner une terre pour pouvoir en revendiquer une autre. Ce qui y est
 * bâti est perdu. Proposé seulement dans une partie qui a cette règle.
 */
function choixAbandonner(id: number): Choix | null {
  if (!jeu.regle("dix_terres") || id === map.citadelle || map.statuts.get(id) !== "possede") return null;
  return {
    picto: "revendiquee", nom: tr("Abandonner"), detail: tr("Cette terre n'est plus à vous. Ce qui y est bâti est perdu."),
    duree: 0, sansDuree: true, prix: {}, action: tr("Abandonner"),
    valider: () => {
      jeu.abandonner(id);
      map.setStatut(id, null);
      map.batiments.delete(id);
      son.jouer("chantier_annule");
      journal.ajouter("info", tr("Terre abandonnée"), tr("Vous pouvez en revendiquer une autre."));
      radial?.fermer();
      map.select(null);
    },
  };
}
/**
 * D315 (Thomas, 2026-12-30 : « On ne devrait pas pouvoir posséder un plateau rocheux et avoir la ressource débloquée
 * alors qu'on ne peut pas l'exploiter ») : âge à partir duquel la ressource d'une région s'exploite, ou 0 si elle
 * s'exploite déjà (règle commune à toutes les parties).
 */
function ageManquant(id: number): number {
  const r = map.fiches[id]?.ressource, k = r ? BATIMENT_RESSOURCE[r]?.produit : undefined;
  const a = k ? AGE_STOCK[k as Stock] ?? 1 : 1;
  if (a <= jeu.age) return 0;
  // D315 : une partie enregistrée avant la règle peut viser une telle région ; l'objectif en cours reste faisable
  const m = mesureEnCours();
  if (m && (m.type === "possede" ? m.region === id : m.type === "possede_tous" && (m.regions ?? []).includes(id))) return 0;
  return a;
}
function tropTot(id: number): string | undefined {
  // C2 ch. 1 : Corvaux rejoint le royaume par son événement, on ne le revendique pas avant
  if (maladie.ferme(id)) return tr("Le village n'ouvre pas encore");
  // D444 : sortie se battre, une bande retranchée garde son pont. Le joueur le prenait, elle y revenait, et plus rien ne
  // permettait de l'attirer : la partie restait bloquée
  if (jeu.bataille.repaire(id)) return tr("Battez d'abord sa bande");
  const a = ageManquant(id);
  return a ? tr("Exploitable à l'âge {n}").replace("{n}", ROMAIN_AGE[a]) : undefined;
}
const ROMAIN_AGE = ["", "I", "II", "III", "IV", "V"];

function choixRevendiquer(id: number): Choix {
  const prix = prixPrise(id);
  return {
    // ce qui empêche de revendiquer se lit sur le bouton gris (Thomas, 2026-12-22 10 h 39 : « reprendre la ferme ne marche pas »)
    picto: "drapeau", nom: empechement(id) ?? (jeu.terresPleines() ? tr("Dix terres : abandonnez-en une") : tr("Revendiquer")), detail: "", sansDuree: true, duree: DUREE_PRISE, prix, prixOrange: !!jeu.perdues?.includes(id),
    // jamais sur une case où l'ennemi est actif (Thomas, 2026-12-17 18 h 48)
    // C554 (Thomas, 2026-12-22 10 h 11) : une case qui porte un foyer actif ne se revendique pas avant d'être purifiée
    bloque: ennemiSur(id) ? tr("Ennemis sur la région") : foyerSur(id) ? tr("Purifiez d'abord") : tropTot(id) ? tropTot(id) : !relieeSiAnnexee(id) ? tr("Non reliée à la citadelle") : jeu.terresPleines() ? tr("Dix terres : abandonnez-en une") : undefined,
    isole: !ennemiSur(id) && !foyerSur(id) && !relieeSiAnnexee(id),
    valider: () => {
      if (ennemiSur(id) || foyerSur(id) || tropTot(id) || !relieeSiAnnexee(id) || jeu.terresPleines()) return;
      // D151 : revendiquer un sol souillé le nettoie
      if (jeu.lancer({ tuile: id, type: "prise", debut: horloge.jour, duree: DUREE_PRISE }, prix)) { delete jeu.bataille.corruption[id]; map.setStatut(id, "conquete"); jeu.bataille.reveillerPourPrise(id, horloge.jour, graphe); }
    },
  };
}

/**
 * Les bâtiments possibles sur une case possédée : la citadelle accueille les Maisons (I à V), la caserne est retirée ;
 * une case de ressource n'accueille que le bâtiment de sa ressource (I à III) ; une friche, rien pour l'instant.
 */
/**
 * C313 (Thomas, 2026-12-19 19 h 35) : animation de la taxe d'urgence. Des pièces montent de la citadelle et volent
 * jusqu'au compteur d'or, qui tinte avec un « +N » ; la fiole des Aristocrates et le crâne de la Peur pulsent une fois.
 */
function animerTaxe(gain: number): void {
  if (!document.getElementById("css-taxe")) {
    const st = document.createElement("style");
    st.id = "css-taxe";
    st.textContent = `
      .piece-taxe{position:fixed;z-index:60;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;pointer-events:none;
        background:radial-gradient(circle at 35% 30%,#fff3c0 0 18%,#f5c84a 40%,#b9831c 100%);box-shadow:0 0 0 1px #7a5410,0 0 8px rgba(255,210,110,.8)}
      .tinte-taxe{animation:tinteTaxe .5s ease-out}
      @keyframes tinteTaxe{0%{transform:scale(1)}35%{transform:scale(1.18);filter:brightness(1.5)}100%{transform:scale(1)}}
      .plus-taxe{position:fixed;z-index:61;pointer-events:none;font:bold 17px Georgia,serif;color:#ffe08a;text-shadow:0 1px 3px #000;
        animation:plusTaxe 1.2s ease-out forwards}
      @keyframes plusTaxe{0%{opacity:0;transform:translate(-50%,0)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-34px)}}
      .pulse-taxe{animation:pulseTaxe .7s ease-in-out}
      @keyframes pulseTaxe{0%,100%{filter:none;transform:scale(1)}45%{filter:drop-shadow(0 0 8px rgba(255,120,90,.9)) brightness(1.3);transform:scale(1.08)}}`;
    document.head.appendChild(st);
  }
  const cible = document.querySelector<HTMLElement>('.res button[data-k="or"]');
  if (!cible) return;
  const [sx, sy] = map.centreEcran(map.citadelle, cam);
  const rc = cible.getBoundingClientRect();
  const tx = rc.left + rc.width * 0.3, ty = rc.top + rc.height / 2;
  const n = Math.max(5, Math.min(12, Math.round(gain / 2)));
  const pulse = (el: Element | null) => {
    if (!el) return;
    el.classList.remove("pulse-taxe");
    void (el as HTMLElement).offsetWidth;
    el.classList.add("pulse-taxe");
    setTimeout(() => el.classList.remove("pulse-taxe"), 800);
  };
  pulse(document.querySelector(".fac .col:nth-child(1)"));
  pulse(document.querySelector(".wid.peur"));
  // D211 : vraies pièces d'or qui tournent (sprite du fil PICTOS) au lieu de ronds qui glissent
  volerPieces(sx, sy, tx, ty, n, {
    fin: () => {
      cible.classList.remove("tinte-taxe");
      void cible.offsetWidth;
      cible.classList.add("tinte-taxe");
      const plus = document.createElement("div");
      plus.className = "plus-taxe";
      plus.textContent = `+${gain}`;
      plus.style.left = `${rc.left + rc.width / 2}px`;
      plus.style.top = `${rc.top - 8}px`;
      document.body.appendChild(plus);
      setTimeout(() => plus.remove(), 1300);
    },
  });
  son.jouer("or_depense");
}

/** Détail de l'impôt exceptionnel, ligne par ligne : le gain, la perte durable, les factions (Thomas, 2026-12-17). */
function impotDetail(gain: number): string {
  const X = IMPOT_EXCEPTIONNEL;
  const n = jeu.impotsLeves ?? 0;
  const apres = Math.round(Math.min(X.baisseMax, X.baisseRevenu * (n + 1)) * 100);
  const deja = Math.round(Math.min(X.baisseMax, X.baisseRevenu * n) * 100);
  const fl = (k: number): string => (k >= 6 ? "↗↗" : "↗");
  const l1 = `<span class="ie"><b class="bien">+${gain} ${tr("or")}</b> <em>${tr("tout de suite")}</em></span>`;
  const l2 =
    apres > deja
      ? `<span class="ie mal">${tr("La prochaine levée rapportera")} <b>−${apres} %</b></span>`
      : `<span class="ie mal">${tr("Levée déjà au plus bas")} <b>−${deja} %</b></span>`;
  const l3 = `<span class="ie">${tr("Aristocratie")} <b class="mal">${fl(X.aristocrates + X.aristocratesEnPlus * n)}</b> · ${tr("Peur")} <b class="mal">${fl(X.peur)}</b></span>`;
  return l1 + l2 + l3;
}

/** Pastille des escouades de la citadelle : lever la suivante et dissoudre (C397). */
function choixEscouades(id: number): Choix[] {
  const e = choixEscouade(id) ?? escouadesCompletes();
  const dis = choixDissoudre(id);
  if (e && dis && jeu.maxEscouades() > 0) {
    const n = jeu.escouadesPrevues(), max = jeu.maxEscouades();
    const grp: Choix = { picto: "epees", nom: tr("Escouades"), detail: "", points: { a: n, n: max }, duree: 0, sansDuree: true, prix: {}, valider: () => undefined, sous: [{ ...e, nom: tr("Soldats") }, { ...dis, nom: tr("Dissoudre"), picto: "population" }] };
    return [grp];
  }
  return [...(e ? [e] : []), ...(dis ? [dis] : [])];
}

/** Campagne 2, « La racine » (D441) : récolte de nuit, routes à fermer, région rendue à la lande. */
const racine = new Racine({
  jeu: () => jeu, jour: () => horloge.jour, carte: () => map, cam: () => cam, maladie,
  objectif: () => { const o = OBJECTIFS[jeu.objectif]; return o && { id: o.id, mesure: mesureEnCours() as MesureRacine | undefined }; },
  prise: () => fenetrePrise() || !!objectif?.bloque() || !!objectif?.annonceEnCours || !!radial?.ouvert,
  bloquer: (oui) => horloge.bloquer("recolte", oui),
  sortir: (r, cranes) => Object.assign(jeu.bataille.ajouterBande("morts", cranes, sortieLibre(r), horloge.jour), { butFixe: true, corrompt: false, dort: false, but: "territoire" }).id,
  assaillir: (r, cranes, famille) => {
    const landes = Object.keys(jeu.maladie?.landes ?? {}).map(Number).filter((l) => l !== r && !ennemiSur(l)).sort((a, b) => graphe.distance(b, r) - graphe.distance(a, r));
    return Object.assign(jeu.bataille.ajouterBande(famille, cranes, sortieLibre((famille === "morts" ? landes[0] : undefined) ?? caseApparition() ?? landes[0] ?? r), horloge.jour), { butFixe: true, corrompt: false, dort: false, but: "cible", cible: r }).id;
  },
  debout: (id) => jeu.bataille.bandes.some((b) => b.id === id && b.pv > 0), ennemi: (r) => ennemiSur(r),
  effrayer: (n) => jeu.effrayer(n, "Le mal des ardents"), mourir: () => mourirDuMal(1, map.citadelle),
  notifier: (genre, titre, texte) => journal.ajouter(genre, titre, texte), sonner: (nom) => son.jouer(nom),
});
/** Campagne 2, « La route du seigle » (D441) : le partage des sacs, puis la nuit des charrettes. */
const mesuresSeigle = (type: string): MesureSeigle => SC.objectifs.map((o) => o.mesure as MesureSeigle).find((m) => m?.type === type);
const seigle = new Seigle({
  jeu: () => jeu, jour: () => horloge.jour, cam: () => cam, centre: (r) => map.centreEcran(r, cam), fiche: (r) => map.fiches[r],
  objectif: () => { const o = OBJECTIFS[jeu.objectif]; return o && { id: o.id, mesure: mesureEnCours() as MesureSeigle }; },
  hameaux: () => mesuresSeigle("partage")?.hameaux ?? [],
  lune: () => !!map.sang || jeu.lunesSang > 0,
  prise: () => fenetrePrise() || !!objectif?.bloque() || !!objectif?.annonceEnCours || !!radial?.ouvert,
  bloquer: (oui) => horloge.bloquer("seigle", oui),
  degager: (l) => degagerVers(l), ennemi: (r) => ennemiSur(r),
  sortir: (de, cranes, famille, vise) => {
    const B = jeu.bataille, champ = vise === "champs" ? caseRessourceProche(de) : null;
    const b = B.ajouterBande(famille, cranes, sortieQuiMene(de, typeof vise === "number" ? vise : map.citadelle), horloge.jour);
    Object.assign(b, { butFixe: true, corrompt: false, dort: false, but: vise === "champs" && champ === null ? "territoire" : "cible", cible: vise === "charrette" ? regionCharrette(jeu.escorte!) : vise === "champs" ? champ ?? undefined : vise });
    if (vise === "charrette") b.suitCharrette = true;
    return b.id;
  },
  effrayer: (n) => jeu.effrayer(n, "Événements"), notifier: (genre, titre, texte) => journal.ajouter(genre, titre, texte), sonner: (nom) => son.jouer(nom),
});
/** Campagne 2 (D465) : le village à installer ailleurs, et la cloche de Colin. */
const village = new Village({
  jeu: () => jeu, jour: () => horloge.jour, citadelle: () => map.citadelle, centre: (r) => map.centreEcran(r, cam),
  objectif: () => { const o = OBJECTIFS[jeu.objectif]; return o && { id: o.id, mesure: mesureEnCours() as MesureVillage }; },
  possede: (r) => graphe.possede(r), ennemi: (r) => ennemiSur(r), infectee: (r) => maladie.infectee(r), ferme: (r) => map.fermees.has(r) || map.caseDEau(r),
  voisins: (r) => [...new Set([...map.voisinsTerre(r), ...map.voisinsEau(r)])],
  pont: (de, vers) => { const a = map.fiches[de], b = map.fiches[vers]; return !map.gele && map.passePont(map.chemin(a.x, a.y, b.x, b.y, de, vers, true).pts); },
  degager: (l) => degagerVers(l),
  sortir: (pres, cranes, famille, vise) => Object.assign(jeu.bataille.ajouterBande(famille, cranes, sortieLointaine(pres, 3), horloge.jour), { butFixe: true, corrompt: false, dort: false, but: "cible", cible: vise }).id,
  barques: () => { const neuves = !!arbre && !arbre.acquis.has("barques1"); arbre?.acquis.add("barques1"); return neuves; },
  effrayer: (n) => jeu.effrayer(n, "Événements"), notifier: (genre, titre, texte) => journal.ajouter(genre, titre, texte), sonner: (nom) => son.jouer(nom),
});
/** Campagne 2, « La maison à l'écart » (D441) : les lépreux soigneurs, et la foule à arrêter sans la combattre. */
const lepreux: Lepreux = new Lepreux({
  jeu: () => jeu, jour: () => horloge.jour, objectif: () => { const o = OBJECTIFS[jeu.objectif]; return o && { id: o.id, mesure: mesureEnCours() as MesureLepreux }; },
  mefiantes: () => SC.objectifs.map((o) => o.mesure as MesureLepreux).find((m) => m?.type === "lepreux")?.mefiantes ?? [],
  possede: (r) => graphe.possede(r), ennemi: (r) => ennemiSur(r), infectee: (r) => maladie.infectee(r), ferme: (r) => r === map.citadelle || map.fermees.has(r) || map.caseDEau(r),
  voisins: (r) => graphe.voisins(r), cachee: (r) => map.hidden.has(r), centre: (r) => map.centreEcran(r, cam), zoom: () => cam.zoom,
  route: (de, vers, part) => { const a = map.fiches[de], b = map.fiches[vers], [x, y] = map.pointSur(map.chemin(a.x, a.y, b.x, b.y, de, vers), part), [sx, sy] = map.centreEcran(de, cam); return [sx + (x - a.x) * cam.k, sy + (y - a.y) * cam.k]; },
  degager: (l) => degagerVers(l), infecter: (preferees, jusqua) => maladie.completer(preferees, jusqua), guerir: (r) => maladie.guerirRegion(r), abimer: () => { maladie.appliquer({ maison_abimee: true }); },
  effrayer: (n) => jeu.effrayer(n, "Événements"),
  mourir: (n) => { const m = Math.min(n, Math.max(0, Math.floor(jeu.stocks.population) - 1)); jeu.stocks.population -= m; jeu.mortsAlerte += m; jeu.mortsMission += m; jeu.compterMorts("foule", m, horloge.jour); jeu.noter("Événements", { population: m }); ressources?.morts(m); },
  notifier: (genre, titre, texte) => journal.ajouter(genre, titre, texte), sonner: (nom) => son.jouer(nom),
});
/** Une région libre à `pas` régions de marche de celle-ci (ou la plus loin possible), d'où une bande peut venir à pied. */
function sortieLointaine(vers: number, pas: number): number {
  const d = new Map([[vers, 0]]);
  for (const r of d.keys()) for (const v of map.voisinsTerre(r)) if (!d.has(v) && !map.caseDEau(v) && !map.fermees.has(v)) d.set(v, d.get(r)! + 1);
  const libres = [...d].filter(([r]) => r !== vers && !graphe.possede(r) && !jeu.bataille.bandes.some((b) => b.pv > 0 && (b.tuile === r || b.vers === r)) && !jeu.escouades.some((e) => e.tuile === r));
  return libres.sort((a, b) => Math.abs(a[1] - pas) - Math.abs(b[1] - pas) || a[0] - b[0])[0]?.[0] ?? sortieLibre(horsTerritoire(vers));
}
/** La région libre la plus proche de `de` d'où l'on rejoint `vers` à pied, sans lac ni glace : une bande sortie ailleurs attendrait l'hiver. */
function sortieQuiMene(de: number, vers: number): number {
  const relie = new Set([vers]);
  for (const r of relie) for (const v of map.voisinsTerre(r)) if (!map.caseDEau(v) && !map.fermees.has(v)) relie.add(v);
  const prise = (r: number): boolean => graphe.possede(r) || jeu.bataille.bandes.some((b) => b.pv > 0 && (b.tuile === r || b.vers === r)) || jeu.escouades.some((e) => e.tuile === r);
  const loin = (r: number): number => Math.hypot(map.fiches[r].x - map.fiches[de].x, map.fiches[r].y - map.fiches[de].y);
  return [...relie].filter((r) => r !== vers && !prise(r)).sort((a, b) => loin(a) - loin(b))[0] ?? sortieLibre(horsTerritoire(de));
}
/** Dissipe la brume sur ces régions et sur tout le chemin depuis la citadelle : une escouade ne marche pas dans le brouillard. */
function degagerVers(l: number[]): void {
  const venu = new Map<number, number>([[map.citadelle, map.citadelle]]);
  for (const r of venu.keys()) for (const v of graphe.voisins(r)) if (!venu.has(v)) venu.set(v, r);
  for (const but of l) for (let r = but; r !== map.citadelle; r = venu.get(r) ?? map.citadelle) if (!map.fermees.has(r)) map.setHidden(r, false);
}
function choixPour(id: number): Choix[] {
  // D233 : une région infectée ne propose que ses remèdes ; une lande à mandragore, son Herboristerie
  const mal = maladie.choixRegion(id);
  if (mal.length && maladie.infectee(id)) return [...mal, ...lepreux.choix(id)];
  if (maladie.estLande(id)) return maladie.choixLande(id);
  if (maladie.estMaison(id) && map.statuts.get(id) === "possede" && jeu.placesLibres(id) > 0) return [...maladie.choixMaison(id), ...choixRegion(id), ...mal];
  return [...choixRegion(id), ...racine.choix(id), ...village.choix(id), ...lepreux.choix(id), ...mal];
}
/** C116 : le passage à l'âge suivant, dans la roue de la citadelle. */
function choixAge(): Choix | null {
  const as = dev.actif("arbre") ? arbre?.ageSuivant() : null;
  return as ? {
    picto: as.t.picto, style: "couleur", nom: tr(as.t.nom), detail: tr(as.t.desc), duree: dureeRecherche(as.t), prix: as.t.prix, bloque: as.raison, cases: as.cases, action: tr("Rechercher"), passage: true,
    valider: () => { if (arbre?.lancer(as.t)) son.jouer("chantier_lance"); },
  } : null;
}
function choixRegion(id: number): Choix[] {
  if (map.statuts.get(id) !== "possede") return [];
  // audit D42 (Thomas, 24/12 8 h 51 : « Oui, tout avec tes conseils ») : pendant un chantier, la citadelle propose
  // encore les escouades ; une levée d'escouade n'occupe pas la place du chantier
  // D453 : et le passage d'âge, une recherche, qui n'occupe pas non plus la place du chantier
  if (jeu.placesLibres(id) <= 0) return id === map.citadelle ? [choixAge(), ...choixEscouades(id)].filter((c): c is Choix => !!c) : [];
  const f = map.fiches[id];
  if (id === map.citadelle) {
    // deux chantiers à la citadelle (Deuxième artisan) : un bâtiment déjà en chantier n'est pas proposé une seconde fois
    const enChantier = new Set(jeu.chantiers.filter((c) => c.tuile === id).map((c) => c.batiment));
    const libre = (b: Batiment): boolean => !enChantier.has(b.id);
    const ch = BATIMENTS_CITADELLE.filter(libre).map((b) => construire(id, b, jeu.base[b.id] ?? 0)).filter((c): c is Choix => !!c);
    // stockage : un bouton « caisse » qui ouvre un deuxième cercle, un dépôt par ressource débloquée
    const depots = Object.entries(DEPOTS)
      .filter(([k, b]) => AGE_STOCK[k as Stock] <= jeu.age && libre(b) && surLaCarte(k))
      .map(([, b]) => construire(id, b, jeu.base[b.id] ?? 0))
      .filter((c): c is Choix => !!c);
    if (depots.length) ch.push({ picto: "caisse", nom: tr("Stockage"), detail: "", duree: 0, prix: {}, valider: () => undefined, sous: depots });
    // prospection : une loupe qui ouvre un deuxième cercle, une ressource déjà accessible par bouton (Thomas, 2026-12-16)
    const cherche = Object.keys(CASES_DE)
      .filter((k) => CASES_DE[k].age <= jeu.age && surLaCarte(k))
      .map((k): Choix => {
        const X = EXPEDITION[k];
        const max = gainExpedition(k, jeu.age);
        const min = gainExpeditionMin(max);
        return {
          picto: k, nom: tr(NOM_STOCK[k as Stock]), detail: tr("Une expédition rapporte {a} à {b}").replace("{a}", String(min)).replace("{b}", String(max)), duree: X.jours, prix: { or: X.or }, action: tr("Lancer"),
          valider: () => {
            if (!jeu.payer({ or: X.or }, "Expéditions")) return;
            const { tuile, leurres } = choisirProspection(k as Stock);
            const gain = jeu.tirage(min, max);
            jeu.expeditions.push({ stock: k as Stock, gain, debut: horloge.jour, fin: horloge.jour + X.jours, tuile, leurres });
            // C326 (Thomas, 2026-12-19 21 h 21) : vitesse normale et vue large, pour voir la loupe chercher
            horloge.vitesse = VITESSES[0];
            const pts = [tuile, ...leurres].map((i) => map.fiches[i]).filter((f) => !!f);
            if (pts.length) {
              const mx = pts.reduce((s2, f) => s2 + f.x, 0) / pts.length, my = pts.reduce((s2, f) => s2 + f.y, 0) / pts.length;
              cam.focus(mx, my, Math.min(cam.zoom, 1.3));
            }
          },
        };
      });
    // impôt exceptionnel, d'un seul coup : de l'or tout de suite, l'Aristocratie et la Peur montent ; une fois par mois
    if (dev.actif("impot_exceptionnel")) {
      const X = IMPOT_EXCEPTIONNEL;
      const gain = Math.max(1, Math.floor(jeu.stocks.population * X.orParHabitant * jeu.facteurImpot));
      const reste = Math.ceil(jeu.impotExceptionnel + X.attente - horloge.jour);
      cherche.push({
        picto: "or", nom: tr("Taxe d'urgence"), detail: "", action: tr("Lever"),
        detailHtml: impotDetail(gain),
        duree: 0, sansDuree: true, prix: {},
        bloque: jeu.regle("pas_impot") ? tr("Fermée pendant toute la partie") : reste > 0 ? tr("De nouveau possible dans {n} j").replace("{n}", String(reste)) : undefined,
        valider: () => {
          if (horloge.jour < jeu.impotExceptionnel + X.attente || jeu.regle("pas_impot")) return;
          jeu.impotExceptionnel = horloge.jour;
          jeu.stocks.or += gain;
          jeu.faits.impots += gain;
          jeu.influence.aristocrates = Math.min(100, jeu.influence.aristocrates + X.aristocrates + X.aristocratesEnPlus * (jeu.impotsLeves ?? 0));
          jeu.impotsLeves = (jeu.impotsLeves ?? 0) + 1;
          jeu.effrayer(X.peur, "Impôts");
          // C344 (Thomas, 2026-12-20 10 h 02) : le montant va dans les notifications, plus en pop-up sur la carte
          astuces.ajouterNotions([{ titre: "Taxe d'urgence", texte: tr("Taxe d'urgence levée : +{n} or.").replace("{n}", String(gain)), cibles: [] }]);
          animerTaxe(gain);
        },
      });
    }
    // C164 (Thomas, 2026-12-18) : missions 1 et 2, impôt visible mais grisé avec cadenas, débloqué à la mission 3
    else if (dev.etat("impot_exceptionnel") === "grise") {
      cherche.push({
        // à partir de la mission 3, la taxe s'ouvre avec un objectif de la mission : pas « mission 3 » sur le cadenas
        picto: "or", nom: tr("Taxe d'urgence"), detail: jeu.mission >= 3 ? tr("Bientôt disponible.") : tr("Se débloque au chapitre 3."),
        duree: 0, sansDuree: true, prix: {}, verrou: jeu.mission >= 3 ? tr("Bientôt") : tr("Chapitre 3"),
        bloque: jeu.mission >= 3 ? tr("Bientôt disponible.") : tr("Se débloque au chapitre 3."), valider: () => {},
      });
    }
    // C116 : le passage à l'âge suivant se recherche aussi depuis la citadelle
    const age = choixAge();
    if (age) ch.push(age);
    // C381 (Thomas, 2026-12-20 18 h 16 et 18 h 22) : mission 1, Prospecter visible mais grisé, avec un cadenas
    const m1 = jeu.mode === "campagne" && jeu.mission === 1;
    const verrouM1 = (picto: string, nom: string): Choix => ({ picto, nom: tr(nom), detail: tr("Se débloque au chapitre 2."), duree: 0, sansDuree: true, prix: {}, verrou: tr("Chapitre 2"), bloque: tr("Se débloque au chapitre 2."), valider: () => {} });
    if (m1) ch.push(verrouM1("loupe", "Prospecter"));
    else ch.push({ picto: "loupe", nom: tr("Prospecter"), detail: "", duree: 0, prix: {}, valider: () => undefined, sous: cherche });
    // C405 (Thomas, 2026-12-20 19 h 19) : l'éclaireur cherche un type de terrain, pas une ressource
    const NOM_ECLAIREUR: Record<string, string> = { nourriture: "Terres fertiles", bois: "Forêt", argile: "Argilière", pierre: "Montagne", fer: "Gisement de fer" };
    // C137 (Thomas, 2026-12-18 14 h 47) : l'éclaireur va repérer la case la plus proche qui porte une ressource, et la
    // montre ; il refuse si la plus proche est déjà visible
    const reperer = Object.keys(CASES_DE)
      .filter((k) => CASES_DE[k].age <= jeu.age)
      .map((k): Choix => ({
        picto: k, nom: tr(NOM_ECLAIREUR[k] ?? NOM_STOCK[k as Stock]), detail: tr("Montre la région la plus proche"), duree: 0, sansDuree: true, prix: PRIX_ECLAIREUR, action: tr("Envoyer"),
        valider: () => envoyerEclaireur(k),
      }));
    // Thomas (18 h 22) : l'Éclaireur reste disponible en mission 1, seul le Prospecteur est grisé
    ch.push({ picto: "longuevue", nom: tr("Éclaireur"), detail: "", duree: 0, prix: {}, valider: () => undefined, sous: reperer });
    // C397 (Thomas, 2026-12-20 18 h 52) : une seule pastille « Escouades » ; dedans, lever la suivante et dissoudre.
    // Quand toutes sont levées, la pastille de levée reste visible, grisée, avec l'âge qui en ouvre une de plus.
    return [...ch, ...choixEscouades(id)];
  }
  const bat = f.ressource ? BATIMENT_RESSOURCE[f.ressource] : undefined;
  const niv = bat ? jeu.batiments.get(id)?.niveau ?? 0 : 0;
  const c = bat ? construire(id, bat, niv) : null;
  const br = choixBrasero(id);
  // C379 (Thomas, 2026-12-20 16 h 07) : la recherche qui manque se lance d'un clic, juste avant « Construire »
  const rc = bat && c?.gris ? choixRecherche(LIGNE_BATIMENT[bat.id], niv + 1, c.nom) : null;
  const rb = br?.gris ? choixRecherche("lumiere", 1, tr("Brasero")) : null;
  // C526 (Thomas, 2026-12-21 22 h 09 : « ça prête à confusion ») : sur la case de la tour de Malbuisson, ni recherche
  // ni tour de guet dans la roue
  if (caseTourMalbuisson(id)) return [c, br, choixRenover(id)].filter((x): x is Choix => !!x);
  // D186 (Thomas, 2026-12-26 21 h 57 : la tour « devrait s'ouvrir et apparaître dans les roues de construction qu'à
  // partir de l'âge associé à la production de pierre, pas avant ») : rien de la tour avant l'âge de Défenses II
  const ageTour = TECHNOS.find((x) => x.ligne === "lumiere" && x.niveau === 2)?.age ?? 3;
  const tourAcquise = !arbre || jeu.infini || niveauLigne(arbre.acquis, "lumiere") >= 2;
  const tg = tourAcquise || jeu.offert("tour") || jeu.age >= ageTour ? choixTour(id) : null; // D454 : celle du Guetteur ne demande pas de pierre
  // D181 (Thomas, 21 h 47 : « J'ai deux recherches de braseros, plutôt qu'une de brasero et une tour ») : sans le
  // Brasero, la recherche de la tour remontait à celle qui manque, le Brasero, et la roue le proposait deux fois
  const rt = tg?.gris && niveauLigne(arbre?.acquis ?? new Set<string>(), "lumiere") >= 1 ? choixRecherche("lumiere", 2, tr("Tour de guet"))
    // D256 (Thomas, 2026-12-28 13 h 29 : « la recherche pour la tour devrait être accessible directement dans la roue ») :
    // dès l'âge de la tour, sans le Brasero, la roue propose aussi la Tour de guet : le Brasero d'abord, la tour à la suite
    : tg?.gris && jeu.age >= ageTour ? choixTourApresBrasero() : null;
  // D200 : une région en ruine se répare avant de s'améliorer
  const ruine = jeu.abimees?.[id]?.etat === "ruine";
  return [choixReparer(id), choixEtage(id), ruine ? null : rc, ruine ? null : c, rb, br, rt, tg, choixRenover(id), choixAbandonner(id)].filter((x): x is Choix => !!x);
}

/** D256 : recherche de la Tour de guet quand le Brasero n'est pas encore trouvé : lance le Brasero (ou le garde s'il
 * tourne déjà) et met la tour en file derrière lui. */
function choixTourApresBrasero(): Choix | null {
  if (!RECHERCHE_ROUE || !arbre || !dev.actif("arbre")) return null;
  const tb = TECHNOS.find((x) => x.ligne === "lumiere" && x.niveau === 1);
  const tt = TECHNOS.find((x) => x.ligne === "lumiere" && x.niveau === 2);
  if (!tb || !tt || arbre.acquis.has(tt.id)) return null;
  const prevue = arbre.prevue(tt);
  const braseroLance = arbre.prevue(tb);
  if (!prevue && !braseroLance && !arbre.disponible(tb)) return null;
  if (!prevue && braseroLance && !arbre.apresFile(tt)) return null;
  return {
    picto: tt.picto, style: "couleur", recherche: true,
    nom: tr("Tour de guet"),
    detail: prevue ? tr("Déjà lancée.") : tr("Après le Brasero, qui se lance d'abord."),
    duree: dureeRecherche(tb) + dureeRecherche(tt), prix: arbre.prixDe(tt), prixPlusTard: true,
    bloque: prevue ? tr("Déjà lancée.") : undefined,
    action: tr("Rechercher"),
    valider: () => {
      if (!braseroLance && !(arbre!.enCours ? arbre!.mettreEnFile(tb) : arbre!.lancer(tb))) return;
      arbre!.mettreEnFile(tt);
    },
    progres: () => (arbre?.file.includes(tt.id) ? 0 : arbre?.enCours?.id === tt.id ? (horloge.jour - arbre.enCours.debut) / Math.max(1e-6, arbre.enCours.fin - arbre.enCours.debut) : null),
  };
}

/** C526 : case qui porte la tour de Malbuisson (objectif « tour » ou lieu à rénover du scénario). */
function caseTourMalbuisson(id: number): boolean {
  if (jeu.mode !== "campagne") return false;
  const rTour = (SC.objectifs.find((o) => o.id === "tour")?.mesure as { region?: number } | undefined)?.region;
  const fm = (SC as { objectif_final_mesure?: { type?: string; region?: number } }).objectif_final_mesure;
  return id === rTour || (fm?.type === "renover_lieu" && fm.region === id);
}

/** C379 : segment « Rechercher » de la roue : lance la recherche, ou la met en file si une autre tourne. */
/** C379 : validé par Thomas (2026-12-20 16 h 51). */
const RECHERCHE_ROUE = true;
function choixRecherche(ligne: string | undefined, n: number, quoi: string): Choix | null {
  if (!RECHERCHE_ROUE && !(window as unknown as { essaiRoue?: boolean }).essaiRoue) return null;
  const t0 = ligne ? TECHNOS.find((x) => x.ligne === ligne && x.niveau === n) : undefined;
  if (!t0 || !arbre || !dev.actif("arbre")) return null;
  let t = t0;
  // C411 (Thomas, 2026-12-20 21 h 14) : si la recherche attend une recherche d'avant (Carrière → Argilière I),
  // la roue propose celle qui manque, pour que la pierre et le fer aient aussi leur côté Recherche
  for (let k = 0; k < 6 && !arbre.prevue(t) && !arbre.disponible(t); k++) {
    const manque: string | undefined = t.requis.find((r: string) => !arbre!.acquis.has(r));
    const avant = manque ? TECHNOS.find((x) => x.id === manque) : undefined;
    if (!avant || avant.id.startsWith("age")) break;
    t = avant;
    quoi = tr(t.nom);
  }
  const prevue = arbre.prevue(t);
  if (!prevue && !arbre.disponible(t)) return null;
  const file = !!arbre.enCours;
  return {
    picto: t.picto, style: "couleur", recherche: true,
    nom: quoi,
    detail: prevue ? tr("Déjà lancée.") : file ? tr("Passe en file d'attente, payée à son démarrage.") : "",
    // C486 : en file, on montre quand même son prix (payé au démarrage), jamais « Gratuit »
    duree: dureeRecherche(t), prix: arbre.prixDe(t), prixPlusTard: file,
    bloque: prevue ? tr("Déjà lancée.") : undefined,
    action: file ? tr("Mettre en file") : tr("Rechercher"),
    valider: () => { if (file) arbre!.mettreEnFile(t); else arbre!.lancer(t); },
    progres: () => {
      const e = arbre?.enCours;
      if (e?.id === t.id) return (horloge.jour - e.debut) / Math.max(1e-6, e.fin - e.debut);
      return arbre?.file.includes(t.id) ? 0 : null;
    },
  };
}

/**
 * s04 rév. 26 (C350, Thomas, 2026-12-20 10 h 17) : objectif final « Rénover la tour » : un bouton sur la case du lieu,
 * payé d'un coup ; la tour peinte passe à sa version rénovée.
 */
function choixRenover(id: number): Choix | null {
  const fm = (SC as { objectif_final_mesure?: { type?: string; lieu?: string; region?: number; prix?: typeof PRIX_PRISE } }).objectif_final_mesure;
  if (fm?.type !== "renover_lieu" || fm.region !== id || !fm.lieu || (jeu.renoves ?? []).includes(fm.lieu)) return null;
  const ouvert = jeu.objectif >= SC.objectifs.length;
  const prix = fm.prix ?? {};
  return {
    picto: "tour", nom: tr("Rénover"), detail: tr("Rénover la tour de messire Aymeric"), duree: 0, sansDuree: true, prix, action: tr("Rénover"),
    bloque: ouvert ? undefined : tr("Bientôt disponible."),
    valider: () => {
      if (!ouvert || !jeu.payer(prix, "Rénovation")) return;
      (jeu.renoves ??= []).push(fm.lieu!);
      son.jouer("chantier_lance");
    },
  };
}

/** D97, « La tour de trop » : sur la case de la tour, un étage de plus, un à la fois ; chaque étage fini appelle son événement. */
const DUREE_ETAGE = 12;
function choixEtage(id: number): Choix | null {
  const o = SC.objectifs.find((x) => x.id === OBJECTIFS[jeu.objectif]?.id);
  const m = o?.mesure as { type?: string; region?: number; but?: number; prix?: typeof PRIX_PRISE[]; appelle?: string[] } | undefined;
  const n = jeu.etages ?? 0;
  if (m?.type !== "etages" || m.region !== id || n >= (m.but ?? 1)) return null;
  const prix = m.prix?.[Math.min(n, m.prix.length - 1)] ?? {};
  const enCours = jeu.chantiers.some((c) => c.type === "etage");
  return {
    picto: "tour", style: "couleur", nom: tr("Élever un étage"), detail: tr("Chaque étage fini demande un choix."),
    duree: DUREE_ETAGE, prix, bloque: enCours ? tr("Étage en construction") : undefined,
    valider: () => { if (!enCours) jeu.lancer({ tuile: id, type: "etage", debut: horloge.jour, duree: DUREE_ETAGE, appelle: m.appelle?.[n] }, prix); },
  };
}

/** D97, « La dette » : cède la région la plus éloignée de la citadelle, jamais un lieu de l'histoire ni la dernière. */
function cederRegion(): void {
  const c = map.fiches[map.citadelle], loin = (id: number) => Math.hypot(map.fiches[id].x - c.x, map.fiches[id].y - c.y);
  const id = [...map.statuts].filter(([k, s]) => s === "possede" && k !== map.citadelle && !(SC as { noms_lieux?: Record<number, string> }).noms_lieux?.[k] && !jeu.escouades.some((e) => e.tuile === k))
    .map(([k]) => k).sort((a, b) => loin(b) - loin(a))[0];
  if (id === undefined) return;
  jeu.abandonner(id);
  map.setStatut(id, null);
  map.batiments.delete(id);
  journal.ajouter("info", tr("Région cédée"), tr("Une de vos régions a changé de mains."));
  cam.focus(map.fiches[id].x, map.fiches[id].y, 2.5);
}

/** Prix et durée d'un brasero (proposés par le fil ÉVÉNEMENTS, s03 rév. 14 : 10 bois et 5 or ; en briques dès l'âge III, voir plus bas). */
const PRIX_BRASERO = { bois: 10, or: 5 };
const DUREE_BRASERO = 6;
/** Thomas, carte du 2026-12-24 10 h 10 : dès l'âge III, le brasero se paie aussi en briques (5 bois + 5 or + 4 briques). */
// … seulement si le joueur a une Briqueterie : sans elle (partie libre « Les bouches »), aucun brasero n'était possible
// D225 (Thomas, carte du 2026-12-28 11 h 35 : « Braseros et Chevaliers ») : le foyer se bâtit en briques, 8 briques
// et 5 bois, sans or (briques pleines 43 % → 1 % du temps au chapitre 5 sur le robot)
// D415 (Thomas, 2026-12-31 15 h 37, « Ok ») : un seul prix partout, 10 bois + 5 or (remplace les briques dès l'âge III de D225)
function prixBrasero(): Partial<typeof PRIX_BRASERO> {
  if (jeu.offert("brasero")) return {}; // D454 : le Guetteur
  return PRIX_BRASERO;
}

/** C421 : prix et durée d'une tour de guet (âge III, ligne Défenses niveau 2). */
// C444 (Thomas, 2026-12-21 10 h 29) : la tour de guet coûte 1 pierre et de l'or, dans toutes les missions
// C481 (Thomas, 2026-12-21 18 h 32) : 2 pierres
// D168 (Thomas, 2026-12-26 18 h 04 : « Passe la tour à 4 pierres »)
const PRIX_TOUR = { or: 15, pierre: 4 };
const DUREE_TOUR = 12;

/**
 * C421 (Thomas, 2026-12-20 21 h 27 : « je peux pas rechercher et construire la tour de guet… elle devrait être
 * disponible sur les tuiles comme le brasero ») : sur une case qui a son brasero, la roue propose la Tour de guet.
 * Elle montre les bandes jusqu'à deux cases de distance, même dans la brume.
 */
/** D284 : mois restants avant qu'une région abîmée guérisse seule. */
const moisAbimee = (fin: number): number => Math.max(1, Math.ceil((fin - horloge.jour) / 30));
/** D200 : réparer une région abîmée ou en ruine. */
function choixReparer(id: number): Choix | null {
  const x = jeu.abimees?.[id];
  if (!x || map.statuts.get(id) !== "possede") return null;
  const briques = jeu.stocks.argile >= 10 || [...jeu.batiments].some(([t, b]) => t !== id && b.produit === "argile" && b.niveau > 0 && map.statuts.get(t) === "possede");
  const { prix, jours } = reparation(x.etat, jeu.batiments.get(id), briques);
  return {
    picto: "reparer", style: "couleur", nom: tr("Réparer"), detail: x.etat === "ruine" ? tr("La région ne produit plus rien jusqu'à sa réparation.") : x.fin === undefined ? tr("La région produit moitié moins.") : tr("La région produit moitié moins. Sans réparation, elle guérit dans {n} mois.").replace("{n}", String(moisAbimee(x.fin))),
    duree: jours, prix, action: tr("Réparer"),
    valider: () => jeu.lancer({ tuile: id, type: "reparation", debut: horloge.jour, duree: jours }, prix),
  };
}
/** D283 : avec les Maîtres artisans, une région en ruine se relève seule, à moitié prix, dès que la réserve le permet. */
function reparerSeules(): void {
  for (const [k, x] of Object.entries(jeu.abimees ?? {})) {
    const id = Number(k);
    if (x.etat !== "ruine" || map.statuts.get(id) !== "possede" || jeu.chantiers.some((c) => c.tuile === id)) continue;
    const briques = jeu.stocks.argile >= 10 || [...jeu.batiments].some(([t, b]) => t !== id && b.produit === "argile" && b.niveau > 0 && map.statuts.get(t) === "possede");
    const { prix } = reparation("ruine", jeu.batiments.get(id), briques);
    const moitie = Object.fromEntries(Object.entries(prix).map(([r, v]) => [r, Math.ceil(v * MAITRES_ARTISANS.part)])) as Record<string, number>;
    if (jeu.peutPayer(moitie) && jeu.lancer({ tuile: id, type: "reparation", debut: horloge.jour, duree: MAITRES_ARTISANS.joursReparation }, moitie)) {
      journal.ajouter("info", tr("Maîtres artisans"), tr("Vos maîtres artisans réparent une région en ruine."));
    }
  }
}
/** D200 : l'accident peut-il venir maintenant ? Un seul par partie, dès le chapitre 3, jamais pendant le dernier objectif (Lune Noire comprise). */
function accidentPossible(): { id: string; region: number } | null {
  if (jeu.accident || jeu.sansProduction || noireEnCours() || horloge.jour < jeu.debutPartie + ACCIDENT_DEBUT) return null;
  if (jeu.hautes?.fait && horloge.jour < jeu.hautes.fait.jour + ECART_ACCIDENT) return null;
  if (jeu.mode === "campagne" && (jeu.mission < 3 || jeu.mission > 5)) return null;
  if (jeu.objectif >= OBJECTIFS.length - 1) return null;
  const mesure = (SC.objectifs.find((o) => o.id === OBJECTIFS[jeu.objectif]?.id)?.mesure ?? {}) as { region?: number; regions?: number[] };
  const cible = cibleDirection(), visee = cible ? map.regionAt(cible.x * 0.8, cible.y * 0.8) : null;
  const l = map.fiches.filter((f) => tenue(f.id) && f.id !== visee && f.id !== mesure.region && !mesure.regions?.includes(f.id)
    && !jeu.enPause(f.id) && !jeu.chantierSur(f.id) && (jeu.batiments.get(f.id)?.niveau ?? 0) > 0).map((f) => ({ id: f.id, batiment: jeu.batiments.get(f.id)?.id }));
  return choisirAccident(EV_PRODUCTION, l, saisonDu(horloge.jour), jeu.graineMetteur ?? jeu.graine ?? Math.round(jeu.debutPartie * 7919) + jeu.mission);
}
/** D357 : chaque jour, depuis quand une réserve est trop haute. */
function majHautes(): void {
  suivreHautes((jeu.hautes ??= { depuis: {} }), { or: jeu.stocks.or, argile: jeu.stocks.argile, pierre: jeu.stocks.pierre, remedes: jeu.maladie?.remedes ?? 0 },
    { argile: jeu.capacite("argile"), pierre: jeu.capacite("pierre"), ...(jeu.maladie ? { remedes: CUEILLETTE.reserve } : {}) }, horloge.jour);
}
/** D357 : l'ennui d'une réserve trop haute peut-il venir maintenant ? Un seul par partie, dès le chapitre 3, jamais pendant le dernier objectif ni la Lune Noire. */
function hautePossible(): string | null {
  if (!jeu.hautes || jeu.hautes.fait || jeu.sansProduction || noireEnCours() || jeu.objectif >= OBJECTIFS.length - 1) return null;
  if (jeu.mode === "campagne" && jeu.mission < 3) return null;
  if (jeu.accident && horloge.jour < (jeu.accident.jour ?? -1e9) + ECART_ACCIDENT) return null;
  const m = (SC.objectifs.find((o) => o.id === OBJECTIFS[jeu.objectif]?.id)?.mesure ?? {}) as { ressources?: Record<string, number> };
  return choisirHaute(EV_RESERVES, jeu.hautes, horloge.jour, jeu.graineMetteur ?? jeu.graine ?? Math.round(jeu.debutPartie * 7919) + jeu.mission, Object.keys(m.ressources ?? {}));
}
/** Remèdes à garder : de quoi soigner tant qu'une région est malade (D350). */
function perdreRemedes(pct: number): number {
  const m = jeu.maladie;
  if (!m) return 0;
  const n = perteHaute(m.remedes, pct, Object.keys(m.infectees).length ? REMEDES_GARDES : 0);
  if (n > 0) maladie.appliquer({ remedes: -n });
  return n;
}
/** Événement ordinaire, celui dont l'accident prend la place : le nombre de fenêtres de la partie ne change pas. */
function ordinaire(id: string): boolean {
  const fond = (SC as { evenements_fond?: { ids: string[] } }).evenements_fond?.ids;
  return !!fond?.includes(id) || !!evInfluence(id) || !!SC.metteur?.evenements.some((p) => p.id === id && p.reserve === "fond");
}
/** Effet de l'option choisie sur la région de l'accident. */
function abimerProduction(p: EffetProduction): void {
  const id = jeu.accident?.region;
  if (id === undefined || p.etat === "intacte" || map.statuts.get(id) !== "possede" || !(jeu.batiments.get(id)?.niveau ?? 0)) return;
  (jeu.abimees ??= {})[id] = { etat: p.etat, ...(p.mois ? { fin: horloge.jour + p.mois * 30 } : {}) };
  journal.ajouter("alerte", tr(p.etat === "ruine" ? "Région en ruine" : "Production abîmée"),
    p.etat === "ruine" ? tr("La région ne produit plus rien. Touchez-la, puis « Réparer ».") : tr("La région produit moitié moins. Touchez-la, puis « Réparer »."));
}
/** Chaque jour : une région guérit au bout de ses mois ; perdue ou sans bâtiment, elle n'est plus abîmée. */
function majAbimees(): void {
  for (const [k, x] of Object.entries(jeu.abimees ?? {})) {
    const id = Number(k), perdue = map.statuts.get(id) !== "possede" || !(jeu.batiments.get(id)?.niveau ?? 0);
    const guerie = x.fin !== undefined && horloge.jour >= x.fin;
    if (!perdue && !guerie) continue;
    delete jeu.abimees![id];
    const c = jeu.chantiers.find((y) => y.type === "reparation" && y.tuile === id);
    if (c) jeu.annuler(c, horloge.jour);
    if (guerie && !perdue) journal.ajouter("info", tr("Région rétablie"), tr("Elle produit de nouveau normalement."));
  }
}
/** Ressource abîmée (une flèche) ou en ruine (deux flèches), au-dessus de la région, tant que rien d'autre ne s'y passe. */
function dessinerAbimees(g: CanvasRenderingContext2D, t: number): void {
  for (const [k, x] of Object.entries(jeu.abimees ?? {})) {
    const id = Number(k), b = jeu.batiments.get(id);
    if (!b || map.hidden.has(id) || jeu.chantierSur(id) || jeu.enPause(id)) continue;
    const [sx, sy] = map.centreEcran(id, cam);
    // D281 (Thomas, 29/12 : « faire doucement clignoter les malus ») : une respiration lente, jamais éteinte
    // (déjà refusés : clignotements vifs, D255 et D257) ; chaque région à son rythme pour ne pas battre ensemble
    const s = 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 2.6 + id * 1.3);
    const y = sy - 34 * Math.min(1.6, Math.max(0.8, cam.zoom));
    g.save();
    const halo = g.createRadialGradient(sx, y, 0, sx, y, 24);
    halo.addColorStop(0, `rgba(255,96,70,${(0.32 * s).toFixed(3)})`);
    halo.addColorStop(1, "rgba(255,96,70,0)");
    g.fillStyle = halo;
    g.fillRect(sx - 24, y - 24, 48, 48);
    g.restore();
    picto(g, `${x.etat}_${PICTO_SOURCE[b.id] ?? "nourriture"}`, sx, y, 15 * (1 + 0.05 * s), 0.72 + 0.28 * s, "couleur");
  }
}

function choixTour(id: number): Choix | null {
  // D167 (Thomas, 2026-12-26 18 h 04 : « Non, retire la condition braseros ») : la tour se bâtit sur toute région à nous
  if (map.statuts.get(id) !== "possede" || (jeu.tours ?? []).includes(id) || id === map.citadelle || map.caseDEau(id)) return null;
  const acquis = jeu.infini || !arbre || jeu.offert("tour") || niveauLigne(arbre.acquis, "lumiere") >= 2;
  if (!acquis && (!dev.actif("arbre") || (arbre?.bloquees?.onglets ?? []).includes("militaire"))) return null;
  return {
    picto: "tour", style: "couleur", nom: tr("Tour de guet"), detail: tr("On voit venir l'ennemi à deux régions."),
    duree: DUREE_TOUR, prix: jeu.offert("tour") ? {} : PRIX_TOUR,
    bloque: acquis ? undefined : tr("À débloquer dans les recherches"),
    gris: !acquis,
    valider: () => jeu.lancer({ tuile: id, type: "tour", debut: horloge.jour, duree: DUREE_TOUR }, jeu.offert("tour") ? {} : PRIX_TOUR),
  };
}

/**
 * C271 / s03 rév. 14 (Thomas, 2026-12-19 16 h 10) : la défense d'une case = un brasero, posé à côté de son bâtiment.
 * Il se débloque avec la recherche Brasero (ligne Défenses de l'arbre militaire). Un seul par case.
 */
function choixBrasero(id: number): Choix | null {
  // D169 : jamais de brasero sur une région d'eau (lac, étang)
  if (jeu.braseros.includes(id) || jeu.braserosEteints.includes(id) || id === map.citadelle || map.caseDEau(id)) return null;
  const acquis = jeu.infini || !arbre || jeu.offert("brasero") || niveauLigne(arbre.acquis, "lumiere") >= 1;
  // C278 (Thomas, 2026-12-19 17 h 17) : pas de brasero tant qu'on ne peut pas le chercher (missions 1 et 2 :
  // arbre caché ou onglet militaire fermé) ; il n'apparaît dans la roue qu'une fois cherchable ou acquis
  if (!acquis && (!dev.actif("arbre") || (arbre?.bloquees?.onglets ?? []).includes("militaire"))) return null;
  return {
    picto: "braseros", style: "couleur", nom: tr("Brasero"), detail: tr("Fait baisser la Peur, une seule fois."),
    duree: DUREE_BRASERO, prix: prixBrasero(),
    bloque: acquis ? undefined : tr("À débloquer dans les recherches"),
    gris: !acquis,
    valider: () => jeu.lancer({ tuile: id, type: "brasero", debut: horloge.jour, duree: DUREE_BRASERO }, prixBrasero()),
  };
}

/**
 * Appui en mode jeu (et dans la version publique). Case inconnue voisine : on propose d'explorer ; case voisine du
 * territoire : de revendiquer ; case possédée : le menu circulaire. Les cases inconnues lointaines ne réagissent pas.
 */
/** C219 : une caisse revenue de prospection se pose sur une case connue près de la citadelle, jamais dans l'eau. */
/** C326 : la case où la caisse sera trouvée (tirée au départ, sans la montrer) et les cases que la loupe visite avant. */
function choisirProspection(stock: Stock): { tuile: number; leurres: number[] } {
  const cit = map.fiches[map.citadelle];
  const occupees = new Set(jeu.chantiers.filter((x) => x.type === "decouverte" || x.type === "prise").map((x) => x.tuile));
  const d = (f: { x: number; y: number }) => Math.hypot(f.x - cit.x, f.y - cit.y);
  const vues = map.fiches.filter((f) => !map.hidden.has(f.id) && f.biome !== "lac" && f.id !== map.citadelle && !occupees.has(f.id)).sort((a, b) => d(a) - d(b));
  if (!vues.length) return { tuile: map.citadelle, leurres: [] };
  const types = CASES_DE[stock]?.cases ?? [];
  const bonnes = vues.filter((f) => f.ressource && types.includes(f.ressource)).slice(0, 6);
  const pool = bonnes.length ? bonnes : vues.slice(0, 6);
  const tuile = pool[Math.floor(jeu.alea() * pool.length)].id;
  const leurres = vues.slice(0, 9).map((f) => f.id).filter((i) => i !== tuile).sort(() => jeu.alea() - 0.5).slice(0, 5);
  return { tuile, leurres };
}

let zonesUIt = -1;
function poserCaisses(): void {
  const cit = map.fiches[map.citadelle];
  if (!cit) return;
  for (const c of jeu.caisses) {
    if (Number.isFinite(c.x)) continue;
    // C246 : jamais sur une case en cours d'exploration ou de revendication
    const occupees = new Set(jeu.chantiers.filter((x) => x.type === "decouverte" || x.type === "prise").map((x) => x.tuile));
    const cases = map.fiches.filter((f) => !map.hidden.has(f.id) && f.biome !== "lac" && f.id !== map.citadelle && !occupees.has(f.id))
      .sort((a, b) => Math.hypot(a.x - cit.x, a.y - cit.y) - Math.hypot(b.x - cit.x, b.y - cit.y)).slice(0, 6);
    for (let essai = 0; essai < 30 && !Number.isFinite(c.x); essai++) {
      // C312 : la caisse d'une exploration se pose sur la case explorée, à côté de son picto
      const f = c.tuile !== undefined && map.fiches[c.tuile] ? map.fiches[c.tuile] : cases.length ? cases[Math.floor(jeu.alea() * cases.length)] : cit;
      const a = jeu.alea() * Math.PI * 2, r = map.largeurCase() * (c.tuile !== undefined ? 0.18 + jeu.alea() * 0.15 : 0.1 + jeu.alea() * 0.25);
      const x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r;
      if (map.regionAt(x, y) === f.id) { c.x = x; c.y = y; }
    }
    if (!Number.isFinite(c.x)) { c.x = cit.x + map.largeurCase() * 0.3; c.y = cit.y; }
    son.jouer("ressource_trouvee"); // une caisse posée (fil SONS, choix B de Thomas, 2026-12-19)
    // C235 (Thomas, 2026-12-19 10 h 55) : une notification annonce la trouvaille, avec un viseur qui y mène
    const cx = c.x, cy = c.y;
    astuces.ajouterNotions([{
      titre: c.butin ? "Butin" : c.explo ? "Exploration" : "Prospection",
      texte: (c.butin ? tr("Caisse à ramasser : {r}.") : c.explo ? tr("Caisse à ramasser : {r}.") : tr("Caisse à ramasser : {r}.")).replace("{r}", tr(NOM_STOCK[c.stock as Stock]).toLowerCase()),
      cibles: [],
      viser: () => cam.focus(cx, cy, Math.max(cam.zoom, 2.2)),
      encore: () => jeu.caisses.includes(c),
    }]);
  }
}

function jeuTap(mx: number, my: number): void {
  doigt = [mx, my];
  refusDit = null;
  // C219 : toucher une caisse de prospection la ramasse ; le gain monte au-dessus d'elle
  for (let i = 0; i < jeu.caisses.length; i++) {
    const c = jeu.caisses[i];
    if (Number.isFinite(c.x) && Math.hypot(mx - c.x, my - c.y) < Math.max(18 / cam.k, map.largeurCase() * 0.18)) {
      const r = jeu.ramasser(i);
      if (r) {
        map.gains.push({ picto: PICTO_STOCK[r.stock], quantite: r.gain, t0: performance.now() / 1000, x: c.x, y: c.y });
        son.jouer("case_exploree");
      }
      return;
    }
  }
  // C249 : losange des morts ; un toucher les règle toutes
  if (jeu.mortsAlerte > 0) {
    const [dx, dy] = cam.toMap(...posDeuil());
    if (Math.hypot(mx - dx, my - dy) < 30 / cam.k) { jeu.mortsAlerte = 0; son.jouer("ui_clic"); return; }
  }
  // D453 (Thomas, 2027-01-01, 17 h 52) : le blason de l'âge ouvre la roue de la citadelle sur le passage d'âge, ruban déplié
  if (agePret()) {
    const [ax, ay] = cam.toMap(...posAgePret());
    if (Math.hypot(mx - ax, my - ay) < 30 / cam.k) {
      son.jouer("ui_clic");
      return ouvrirRoueAge();
    }
  }
  // losange de l'événement critique au-dessus de la citadelle : le toucher ouvre l'événement
  if (jeu.alerteEvt) {
    const p = posAlerte(), [ax, ay] = cam.toMap(p[0], p[1]);
    if (Math.hypot(mx - ax, my - ay) < 30 / cam.k) {
      // D201 : hors de l'écran, le losange attend au bord ; le toucher mène à sa région
      const f = p[2] ? map.fiches[regionAlerte()!] : undefined;
      return f ? cam.focus(f.x, f.y, cam.zoom) : ouvrirAlerte();
    }
  }
  if (racine.toucher(mx, my, 24 / cam.k)) return;
  // D119 : la pastille violette d'un lieu secret ouvre son choix
  for (const s of secretsATrouver()) {
    const [ax, ay] = cam.toMap(...posSecret(map.centreEcran(s.region, cam), cam.zoom));
    if (Math.hypot(mx - ax, my - ay) < TOUCHER_SECRET / cam.k) return ouvrirSecret(s.id);
  }
  // petite croix sur la jauge : annule l'exploration, la revendication (Thomas, 2026-12-16), et aussi une construction
  // ou une escouade en cours, à la citadelle comme sur les cases (Thomas, 2026-12-17 20 h 09)
  for (const c of [...jeu.chantiers]) {
    const [sx, sy] = posJauge(c);
    const [cx, cy] = cam.toMap(...croixJauge(sx, sy));
    if (Math.hypot(mx - cx, my - cy) < 11 / cam.k) {
      jeu.annuler(c, horloge.jour, c.type === "decouverte" ? prixDecouverte(c.tuile) : prixPrise(c.tuile));
      son.jouer("chantier_annule");   // trois coups qui descendent vers le grave (Thomas, 2026-12-19 13 h 15)
      // C292 (Thomas, 2026-12-19 17 h 56) : une revendication annulée rend la case revendicable
      if (c.type === "prise" && map.statuts.get(c.tuile) === "conquete") map.setStatut(c.tuile, null);
      return map.select(null);
    }
  }
  // escouades (Thomas, 2026-12-16) : on touche l'escouade, puis une case découverte ; elle y marche
  const esc = escouadeA(mx, my);
  if (esc) {
    escouadeChoisie = escouadeChoisie === esc.id ? null : esc.id;
    radial?.fermer();
    return map.select(null);
  }
  const id = map.regionAt(mx, my);
  // toucher une case visée par l'objectif calme son halo (reprise après 30 s sans progrès)
  if (id !== null) {
    cibles.toucheCase(id);
  }
  // Thomas (23/12 17 h 44) : une case cachée au-delà de la frontière ne réagit à rien (ni contour, ni roue, ni signe de
  // refus, ni son) : sinon on devine sa forme. Les cases à explorer depuis la frontière restent touchables.
  if (id !== null && map.hidden.has(id) && !map.explorable(id) && map.hidden.size < map.fiches.length) {
    escouadeChoisie = null;
    return map.select(null);
  }
  if (escouadeChoisie !== null) {
    const e = jeu.escouades.find((x) => x.id === escouadeChoisie);
    escouadeChoisie = null;
    // D442 : partie pour un choix d'événement, elle n'obéit pas avant son retour
    if (e?.envoi) { toast(tr("Cette escouade n'est pas encore rentrée."), id); son.jouer("action_impossible"); return map.select(null); }
    // C365 : les escouades ne vont pas sur une contrée fermée
    if (e && id !== null && map.fermees.has(id)) { toast(tr("Contrée fermée dans ce chapitre."), id); son.jouer("action_impossible"); return map.select(null); }
    // C460 (Thomas, 2026-12-21, option 1 validée) : une seule de vos escouades par case ; les autres soutiennent d'à côté
    if (e && id !== null && id !== e.tuile && id !== map.citadelle && jeu.escouades.some((x) => x.id !== e.id && (x.vers ?? x.tuile) === id)) {
      toast(tr("Région déjà tenue : placez-la sur une voisine."), id);
      son.jouer("action_impossible");
      return map.select(null);
    }
    // C471 (Thomas, 2026-12-21 15 h 54, à l'essai) : sans barque, on marche par la terre et les ponts ; un lac gelé l'hiver
    if (e && id !== null && !map.hidden.has(id) && id !== e.tuile && !atteignable(e.tuile, id)) {
      toast(tr(map.caseDEau(id) ? "Lac infranchissable hors gel." : "Pas de passage : il faut un pont."), id);
      son.jouer("action_impossible");
      return map.select(null);
    }
    // contrôle du 28/12 (libre:5224 et 5245, « Hiver long ») : une marche partie sur la glace arrivait après le dégel, et
    // l'escouade finissait sur l'eau. La glace doit tenir jusqu'à l'arrivée, sinon on refuse avant le départ.
    if (e && id !== null && !map.hidden.has(id) && id !== e.tuile && map.gele) {
      const b = map.fiches[id], q = positions().get(e.id);
      const x0 = q?.x ?? map.fiches[e.tuile].x, y0 = q?.y ?? map.fiches[e.tuile].y;
      const arrivee = horloge.jour + Math.max(2, distanceMarche(x0, y0, b.x, b.y, e.tuile, id) / MARCHE_PAR_JOUR);
      if ((map.caseDEau(id) || passageEau(x0, y0, b.x, b.y, e.tuile, id) === "glace") && !geleMarche(horloge.jour, arrivee)) {
        toast(tr("La glace fondra avant l'arrivée."), id);
        son.jouer("action_impossible");
        return map.select(null);
      }
    }
    if (e && id !== null && !map.hidden.has(id)) {
      const b = map.fiches[id];
      const p = e.vers !== undefined ? positions().get(e.id) : undefined;
      // C296 (Thomas, 2026-12-19 18 h 07) : l'escouade va à l'endroit touché sur la case, pas au centre ; elle part
      // de là où elle est, sans repasser par le centre de sa case
      const q = p ?? positions().get(e.id);
      const x0 = q?.x ?? map.fiches[e.tuile].x, y0 = q?.y ?? map.fiches[e.tuile].y;
      if (p) e.tuile = map.regionAt(p.x, p.y) ?? e.tuile;
      e.ox = x0; e.oy = y0;
      poserRive(e, id, x0, y0);
      if (e.sx === undefined && map.regionAt(mx, my) === id && !map.surEau(mx, my)) {
        const [tx, ty] = horsBrume(...map.terreProche(mx, my, id), id);
        e.sx = tx; e.sy = ty; e.st = id;
      }
      const [dx, dy] = e.sx !== undefined && e.sy !== undefined ? [e.sx, e.sy] : [b.x, b.y];
      jeu.marches = (jeu.marches ?? 0) + 1;
      e.passage = id === e.tuile ? undefined : passageEau(x0, y0, dx, dy, e.tuile, id);
      if (id === e.tuile) {
        // déplacement sur sa propre case : une petite marche jusqu'au point touché
        e.vers = id; e.depart = horloge.jour; e.arrivee = horloge.jour + Math.max(0.6, Math.hypot(dx - x0, dy - y0) / 40);
      } else {
        // C502 : on retient la case quittée, pour le bouton « Reculer »
        if (id !== e.tuile) e.precedente = e.tuile;
        jeu.envoyer(e.id, id, horloge.jour, distanceMarche(x0, y0, dx, dy, e.tuile, id));
      }
    }
    return map.select(null);
  }
  if (id === null) return map.select(null);
  // s02 rév. 47 (Thomas, 2026-12-19 16 h 17) : ces cases ne se découvrent qu'avec l'éclaireur
  const es = (SC as { eclaireur_seul?: { regions?: number[]; refus?: string } }).eclaireur_seul;
  if (jeu.mode === "campagne" && es?.regions?.includes(id) && map.hidden.has(id)) {
    toast(tr(es.refus ?? "Envoyez l'éclaireur depuis la citadelle."), id);
    son.jouer("action_impossible");
    return map.select(null);
  }
  // s0x regions_fermees (Thomas, 2026-12-19 16 h) : une contrée fermée ne s'explore ni ne se revendique
  if (map.grises.has(id)) {
    toast(tr("Contrée fermée dans ce chapitre."), id);
    son.jouer("action_impossible");
    return map.select(null);
  }
  // Thomas (2026-12-23, D5) : case que le scénario ouvrira plus tard. Encore cachée, elle ne réagit pas au toucher
  // (D2 : on ne devine pas sa forme) ; déjà découverte, elle n'est « pas encore accessible »
  if (map.fermees.has(id)) {
    if (map.hidden.has(id)) return map.select(null);
    toast(tr("Pas encore accessible."), id);
    son.jouer("action_impossible");
    return map.select(null);
  }
  // toucher à nouveau la case choisie, le vide ou une case lointaine : rien n'est sélectionné (Thomas, 2026-12-16)
  if (map.hidden.has(id) && !map.explorable(id) && map.hidden.size < map.fiches.length) {
    // on n'explore que depuis une case déjà explorée : le dire, sinon on croit que l'exploration est cassée (Thomas, 2026-12-17)
    toast(tr("Trop loin : explorez une voisine d'abord."), id);
    son.jouer("action_impossible");
    return map.select(null);
  }
  if ((map.hidden.has(id) && !map.explorable(id)) || map.selected === id) return map.select(null);
  map.select(id);
  if (!radial) return;
  const fin = (c: Choix): Choix => ({ ...c, valider: () => c.valider() });
  const [sx, sy] = map.centreEcran(id, cam);
  // D14 (Thomas, 2026-12-24 10 h 37) : on touche la case d'une bande ennemie : la roue habituelle, avec « Provoquer »
  const prov = choixProvoquer(id);
  if (prov) { radial.source = () => (map.selected === id ? [choixProvoquer(id)].filter((c): c is Choix => !!c).map(fin) : []); return ouvrirRoue(id, sx, sy, [fin(prov)]); }
  // C547 : une escouade sur un foyer : la roue propose seulement « Purifier »
  const pur = choixPurifier(id);
  // C547 (Thomas, 2026-12-22 9 h 05 : « comme s'il y avait une roue de construction ») : vraie roue, un seul secteur
  if (pur) { radial.source = null; return ouvrirRoue(id, sx, sy, [fin(pur)]); }
  // C491 : une case isolée (D255 : avant le test des places, une région dont la place est prise par le chantier en pause
  // doit aussi dire pourquoi) de la citadelle est en stase : on n'y lance rien
  if ((jeu.isolees ?? []).includes(id)) {
    const ab = choixAbandonner(id);
    if (ab) { radial.source = null; return ouvrirRoue(id, sx, sy, [fin(ab)]); }
    // D255 : au toucher, ce qui la débloque
    toast(tr(jeu.chantiers.some((c) => c.tuile === id) ? "En pause : reliez cette région à la citadelle par vos terres pour reprendre le chantier." : "Région isolée : reliez-la à la citadelle par vos terres."), id);
    son.jouer("action_impossible");
    return map.select(null);
  }
  if (jeu.placesLibres(id) <= 0 && id !== map.citadelle) return;
  const f = map.fiches[id];
  if (map.hidden.has(id)) return radial.proposer(sx, sy, fin(choixExplorer(id)), { x: cam.rx, y: cam.ry, w: cam.rw, h: cam.rh });
  // D233 : lande à mandragore, et village infecté qui n'est pas encore à vous
  if (maladie.estLande(id) || (maladie.infectee(id) && map.statuts.get(id) !== "possede")) {
    // D335 (Thomas, 30/12) : la roue s'ouvre dès le début, même loin de nos terres ; ses boutons gris disent pourquoi
    const l = choixPour(id).map(fin);
    if (!l.length) return map.select(null);
    radial.source = () => (map.selected === id ? choixPour(id).map(fin) : []);
    return ouvrirRoue(id, sx, sy, l);
  }
  // une case souillée se touche aussi : son bouton gris dit comment la purifier
  // annexer derrière un fleuve (Thomas, 2026-12-22 10 h 28) : la bulle s'ouvre quand même, grisée, avec la chaîne brisée
  if ([undefined, "corruption", "corrompu"].includes(map.statuts.get(id) as string | undefined) && f.biome !== "landes" && (map.toucheTerritoire(id) || (!map.caseDEau(id) && map.toucheParEau(id)))) return radial.proposer(sx, sy, fin(choixRevendiquer(id)), { x: cam.rx, y: cam.ry, w: cam.rw, h: cam.rh });
  // C475 : une case en cendres ne se construit pas tant qu'elle n'a pas repoussé
  const cd = jeu.cendres?.[id];
  const ab = choixAbandonner(id);
  if (cd !== undefined && horloge.jour < cd + CENDRES_JOURS && map.statuts.get(id) === "possede") {
    if (ab) { radial.source = null; return ouvrirRoue(id, sx, sy, [fin(ab)]); }
    toast(tr("Région en cendres : attendez qu'elle repousse.").replace("{n}", String(Math.ceil(cd + CENDRES_JOURS - horloge.jour))), id);
    son.jouer("action_impossible");
    return map.select(null);
  }
  const ch = choixPour(id).map(fin);
  if (!ch.length) return;
  // roue en direct (Thomas, 2026-12-22 10 h 27) : elle se refait sur place quand ses choix changent
  radial.source = () => (map.selected === id ? choixPour(id).map(fin) : []);
  ouvrirRoue(id, sx, sy, ch);
}

/** D453 : la roue de la citadelle, le ruban du passage d'âge déjà déplié. */
function ouvrirRoueAge(): void {
  const id = map.citadelle;
  if (!radial || id < 0) return;
  escouadeChoisie = null;
  radial.fermer();
  map.select(id);
  const ch = choixPour(id);
  radial.source = () => (map.selected === id ? choixPour(id) : []);
  const [sx, sy] = map.centreEcran(id, cam);
  ouvrirRoue(id, sx, sy, ch.map((c) => (c.passage ? { ...c, deplie: true } : c)));
}

/** D466, B : ce qu'on lit au centre de la roue, le nom de la région et son état. */
function centreRoue(): { titre: string; etat: string } | null {
  const id = map.selected ?? -1, f = map.fiches[id];
  if (!f) return null;
  if (id === map.citadelle) return { titre: tr("Citadelle"), etat: `${tr("Âge")} ${ROMAIN[jeu.age]}` };
  const titre = tr(BIOME_NOM[f.biome] ?? "Région"), b = jeu.batiments.get(id), st = map.statuts.get(id);
  if (maladie.infectee(id)) return { titre, etat: tr("Infectée") };
  if (st === "corruption" || st === "corrompu") return { titre, etat: tr("Corrompue") };
  const bat = b && b.niveau > 0 ? Object.values(BATIMENT_RESSOURCE).find((x) => x.id === b.id) : undefined;
  if (bat) return { titre, etat: `${tr(bat.nom)} ${ROMAIN[b!.niveau]}` };
  const res = f.ressource ? RESSOURCE_NOM[f.ressource] : undefined;
  return { titre, etat: res && tr(res) !== titre ? tr("{r}, rien de bâti").replace("{r}", tr(res)) : tr("Rien de bâti") };
}

let rafraichirRoue = 0;
function ouvrirRoue(id: number, sx: number, sy: number, ch: Choix[]): void {
  if (!radial) return;
  // téléphone (Thomas, 2026-12-17 22 h 12 : la même intelligence que sur tablette) : la case glisse vers le centre de
  // l'écran, puis la roue s'ouvre en entier, chaque bouton à sa place habituelle
  const cxE = cam.rx + cam.rw / 2, cyE = cam.ry + cam.rh / 2;
  if (modeTelephone() && (Math.abs(sx - cxE) > cam.rw * 0.12 || Math.abs(sy - cyE) > cam.rh * 0.1)) {
    const [mx, my] = cam.toMap(sx, sy);
    cam.focus(mx, my, cam.zoom, GLISSE_VIVE);
    const t0 = performance.now();
    const attendre = (): void => {
      if (map.selected !== id || !radial) return;
      if (cam.enRoute && performance.now() - t0 < 700) return void requestAnimationFrame(attendre);
      const [x2, y2] = map.centreEcran(id, cam);
      radial.ouvrir(x2, y2, ch, cam.rx, cam.ry, cam.rw, cam.rh);
    };
    return void requestAnimationFrame(attendre);
  }
  radial.ouvrir(sx, sy, ch, cam.rx, cam.ry, cam.rw, cam.rh);
}

/** Fin des chantiers : découverte, prise d'une case, bâtiment construit. */
let purifJour = -1;
/**
 * D27 (Thomas, 2026-12-27 18 h 18 et 18 h 31) : ce que gagne le régent après un combat gagné.
 * Chasseur de primes : 3 or par crâne. Fossoyeuse : 1 chance sur 2 qu'une petite escouade de morts se relève à la
 * citadelle, ou sur une région voisine à soi si elle est occupée ; trois au plus en même temps, sans limite par partie.
 */
/** D237 : début (secondes, horloge de l'écran) de la relève de chaque escouade de morts encore en train de sortir de terre. */
const releves = new Map<number, number>();

function regentApresVictoire(cranes: number): void {
  if (jeu.regent === "chasseur" && cranes > 0) jeu.stocks.or += 3 * cranes;
  if (jeu.regent !== "fossoyeuse" || jeu.escouades.filter((e) => e.mort).length >= 3) return;
  if (jeu.alea() >= 0.5) return;
  const occupee = (t: number) => jeu.escouades.some((e) => (e.vers ?? e.tuile) === t);
  const ou = [map.citadelle, ...map.voisinsTerre(map.citadelle).filter((v) => map.statuts.get(v) === "possede")].find((t) => !occupee(t));
  if (ou === undefined) return;
  const id = jeu.prochaineEscouade++;
  jeu.escouades.push({ id, tuile: ou, mort: true });
  releves.set(id, performance.now() / 1000); // D237 : les morts sortent de terre avant de rejoindre la carte
  journal.ajouter("info", tr("Des morts se relèvent"), tr("Une petite escouade de morts attend vos ordres."));
}

function finirChantiers(): void {
  // D185 : la jauge de purification s'arrête pendant le combat
  if (purifJour >= 0 && horloge.jour > purifJour) suivrePurifications(horloge.jour - purifJour);
  if (jeu.abimees) majAbimees();
  majHautes();
  purifJour = horloge.jour;
  // recherches : elles prennent du temps (Thomas, 2026-12-17)
  const rFinie = arbre?.avancer(horloge.jour);
  if (rFinie) {
    // C277 (Thomas, 2026-12-19 16 h 35) : une recherche achevée s'annonce dans les notifications, pas en pop-up
    son.jouer("recherche_acquise");
    const tf = TECHNOS.find((t) => t.id === rFinie);
    astuces.ajouterNotions([{ titre: "Recherche achevée", texte: tr("Recherche achevée : {r}.").replace("{r}", tf ? tr(tf.nom) : rFinie), cibles: [] }]);
  }
  bandeau?.majRecherche(arbre?.progres(horloge.jour) ?? null);
  // C373 : les recherches en cours et en file, en carrés empilés à gauche du bouton Domaine
  {
    const bA = document.querySelector<HTMLElement>(".bdc button");
    const r = bA?.getBoundingClientRect();
    if (arbre && r && r.width > 0) {
      const c = Math.max(30, r.height * 0.72);
      (arbre as unknown as { placerPile?: (d: number, h: number, t: number) => void }).placerPile?.(r.left - 12, r.top + (r.height - c) / 2, c);
    }
  }
  // tribut des terres : la carte dit au jeu combien de cases sont à vous, et combien portent un bâtiment
  let nPos = 0;
  let nBat = 0;
  for (const [id, st] of map.statuts) {
    if (st !== "possede" || id === map.citadelle) continue;
    nPos++;
    if ((jeu.batiments.get(id)?.niveau ?? 0) > 0) nBat++;
  }
  // Deuxième artisan (âge III) : la citadelle mène deux chantiers en même temps
  jeu.tuileCitadelle = map.citadelle;
  jeu.artisans = 1 + (arbre ? Math.min(1, niveauLigne(arbre.acquis, "artisans")) : 0);
  if (arbre && niveauLigne(arbre.acquis, "artisans") >= 2) reparerSeules();
  jeu.pisteurs = 1 + (jeu.regent === "pisteuse" ? 1 : 0) + (arbre ? niveauLigne(arbre.acquis, "pisteurs") : 0); // D27 : la Pisteuse
  jeu.urbanisme = arbre ? niveauLigne(arbre.acquis, "urbanisme") : 0;
  if (arbre) lignesEntieres(arbre.acquis);
  if (jeu.feuxChanges) {
    const { eteints, rallumes } = jeu.feuxChanges;
    jeu.feuxChanges = null;
    if (eteints) { journal.ajouter("alerte", tr("Braseros éteints"), tr("Le bois manque : {n} brasero(s) sans feu.").replace("{n}", String(jeu.braserosEteints.length))); son.jouer("alarme"); }
    else if (rallumes && !jeu.braserosEteints.length) journal.ajouter("info", tr("Braseros rallumés"), tr("Le bois est revenu : vos braseros brûlent de nouveau."));
  }
  jeu.casesPossedees = nPos;
  jeu.casesBaties = nBat;
  // fil SONS (Thomas, 2026-12-20 18 h 20) : fin de combat : trois coups qui montent (gagné) ou qui descendent (perdu)
  for (const f of jeu.bataille.fins) {
    // audit 23/12 (constat 13) : une fin déjà traitée est marquée dans la sauvegarde ; recharger ne rejoue ni la baisse
    // de la Peur ni la caisse (avant, le Set ci-dessous repartait à vide au chargement)
    if (finsSonnees.has(f) || (f as { traitee?: boolean }).traitee) continue;
    finsSonnees.add(f);
    (f as { traitee?: boolean }).traitee = true;
    if (horloge.jour - f.jour < 2) son.jouer(f.vainqueur === "allie" ? "batiment_termine" : "chantier_annule", 0.7);
    // C476 : une victoire fait baisser la Peur (−1 par crâne de la bande vaincue)
    if (horloge.jour - f.jour < 2 && f.vainqueur === "allie") regentApresVictoire(f.cranes ?? 0);
    if (horloge.jour - f.jour < 2 && f.vainqueur === "allie" && f.cranes) jeu.effrayer(-PEUR_VICTOIRE_CRANE * f.cranes, "Victoires");
    // C539 (Thomas, 2026-12-21 22 h 29-31 : « certaines troupes ennemies lâchent des ressources », « des caisses de drop
    // normales ») : une bande vaincue laisse parfois une caisse sur sa case, plus souvent si elle était grosse
    if (horloge.jour - f.jour < 2 && f.vainqueur === "allie" && jeu.alea() < Math.min(0.6, 0.25 + 0.1 * (f.cranes ?? 1))) {
      const k = f.cranes ?? 1, or = jeu.alea() < 0.7;
      jeu.caisses.push({ stock: or ? "or" : "nourriture", gain: or ? 3 + 2 * k : 5 + 3 * k, x: NaN, y: NaN, tuile: f.tuile, butin: true, pose: horloge.jour, clignote: false });
    }
  }
  // ce que chaque région rapportait avant : le premier gain annoncé est ce que le chantier ajoute vraiment
  const fini = jeu.chantiers.some((c) => horloge.jour >= c.debut + c.duree);
  const avant = fini ? { prod: new Map(jeu.productionParCase().map((p) => [p.tuile, p.n])), logement: jeu.logement() } : null;
  for (const c of jeu.avance(horloge.jour)) {
    if (avant && (c.type === "construction" || c.type === "brasero" || c.type === "tour" || c.type === "reparation")) finVisible(c, avant);
    // fil SONS (Thomas, 2026-12-20 18 h 20) : une escouade levée sonne comme une revendication
    if (c.type === "escouade") { son.jouer("revendication", 0.8); rejoindreCombat(); }
    else if (c.type !== "decouverte" && c.type !== "prise") son.jouer("batiment_termine");
    if (c.type === "purification") { finirPurification(c.tuile); continue; }
    if (c.type === "decouverte") { map.setHidden(c.tuile, false); son.jouer("case_exploree"); }
    else if (c.type === "prise") {
      map.setStatut(c.tuile, "possede");
      jeu.casesPossedees++; // compté tout de suite : « Dix terres » ne laisse pas passer une terre de plus dans la même image
      son.jouer("revendication");
      accueillir(c.tuile);
      // s05 : une case perdue revendiquée à nouveau compte comme reprise
      if (jeu.perdues?.includes(c.tuile)) { jeu.perdues = jeu.perdues.filter((x) => x !== c.tuile); (jeu.reprises ??= []).push(horloge.jour); caseReprise(c.tuile); }
    }
    else if (c.type === "construction" && c.tuile !== map.citadelle && c.batiment !== "herboristerie") {
      map.batiments.set(c.tuile, { picto: c.batiment === "maison_soins" ? c.batiment : map.fiches[c.tuile].ressource ?? "maison", niveau: c.niveau ?? 1 });
    }
  }
}

/** Fin d'un chantier (lot 2 de l'audit joueur, Thomas, 2026-12-25) : poussière, reflet, puis ce qu'il rapporte. */
function finVisible(c: Chantier, avant: { prod: Map<number, number>; logement: number }): void {
  const f = map.fiches[c.tuile];
  if (!f || map.hidden.has(c.tuile) || c.batiment === "herboristerie") return;
  const t = performance.now() / 1000;
  const cit = c.tuile === map.citadelle;
  const nom = c.type !== "construction" ? null
    : cit ? peintureCitadelle(c.tuile, jeu.base.citadelle ?? 1, jeu.base.maisons ?? 0, centreCase(c.tuile)) : peintureCase(c.tuile, c.niveau ?? 1);
  map.fins.push({ nom, x: f.x, y: f.y, l: c.type === "construction" ? 60 : 34, t0: t });
  // après les autres nombres qui montent déjà de cette région, pour ne pas les recouvrir
  const pris = map.gains.filter((g) => Math.hypot((g.x ?? f.x) - f.x, (g.y ?? f.y) - f.y) < 20).map((g) => g.t0 + 1.1);
  const place = { t0: Math.max(t + FIN_CHANTIER * 0.55, ...pris), x: f.x, y: f.y };
  const p = jeu.productionParCase().find((x) => x.tuile === c.tuile);
  const plus = p ? p.n - (avant.prod.get(c.tuile) ?? 0) : 0;
  if (p && plus > 0) map.gains.push({ picto: PICTO_STOCK[p.stock], quantite: plus, suffixe: ` / ${tr("mois")}`, ...place });
  const lits = jeu.logement() - avant.logement;
  if (cit && lits > 0) map.gains.push({ picto: "maison", quantite: lits, ...place, x: f.x + 34 }); // à côté des nombres du mois
}

/** Gain d'un objectif atteint : celui du scénario, sinon un peu d'or selon l'âge ; le dernier objectif donne la victoire. */
function recompenserObjectif(): void {
  const o = OBJECTIFS[jeu.objectif];
  const ecrit = (SC.objectifs.find((x) => x.id === o.id) as { gain?: Partial<Record<Stock, number>> } | undefined)?.gain;
  const gain: Partial<Record<Stock, number>> = jeu.objectif >= OBJECTIFS.length - 1 ? {} : ecrit ?? { or: OR_OBJECTIF[Math.min(5, Math.max(1, jeu.age)) - 1] };
  const vus: GainFete[] = [];
  for (const [k, n] of Object.entries(gain) as [Stock, number][]) {
    jeu.stocks[k] += n; // D71 : un gain de quête passe la place de la réserve
    vus.push({ picto: PICTO_STOCK[k], quantite: n, cible: ressources?.caseDe(k) ?? null });
    ressources?.arrivee(k, n, FETE.arrivee * 1000);
  }
  if (vus.length) jeu.noter("Objectif atteint", gain);
  objectif?.celebrer(vus);
  son.jouer("recherche_acquise", 0.8);
}

interface MesureTous { type?: string; regions?: number[]; gain?: Partial<Record<Stock, number>> }
/** D68 : objectif « population » en cours : la région revendiquée amène ses habitants à la citadelle. */
function accueillir(tuile: number): void {
  const g = OBJECTIFS[jeu.objectif]?.guide, f = map.fiches[tuile];
  // D241 : un lieu de « possede_tous » rapporte son fer, une seule fois (jamais pour une région perdue puis reprise)
  const m = (SC.objectifs.find((x) => (x.mesure as MesureTous | undefined)?.type === "possede_tous")?.mesure) as MesureTous | undefined;
  if (m?.gain && m.regions?.includes(tuile) && !jeu.perdues?.includes(tuile)) for (const [k, n] of Object.entries(m.gain) as [Stock, number][]) {
    jeu.stocks[k] += n;
    jeu.noter("Événements", { [k]: n });
    map.gains.push({ picto: PICTO_STOCK[k], quantite: n, t0: performance.now() / 1000, x: f.x, y: f.y });
  }
  if (g?.type !== "population" || !g.par_region) return;
  jeu.stocks.population += g.par_region;
  jeu.noter("Réfugiés", { population: g.par_region });
  map.gains.push({ picto: PICTO_STOCK.population, quantite: g.par_region, t0: performance.now() / 1000, x: f.x, y: f.y });
}

/**
 * C491 (Thomas, 2026-12-21 18 h 45 : « prévois un scénario où le lien avec la citadelle est rompu. La tuile devient
 * Isolée, production s'arrête, frontière clignote, elle est en stase ») : depuis la citadelle, on suit les cases à vous
 * par la terre et les ponts ; une case perdue ou occupée par une bande coupe la chaîne (pas les cendres, C556) ; un lac annexé ne
 * sert pas de passage. Les cases à vous qu'on n'atteint pas sont isolées : rien n'y avance, tout reprend au retour.
 */
/** Cases à vous reliées à la citadelle à pied (terre et ponts), lacs reliés compris : la règle de « Isolée ». */
/** D447 : route dont parle le chapitre, entière une fois son objectif rempli (voir src/data/routes_recit.ts). */
type RouteAffichee = { regions: number[]; entiere: boolean; passages?: [number, number][] };
/** D447 : routes en pierre à dessiner (chapitre : trajet écrit ; partie libre : Hautecombe et la vieille route). */
function routeDuRecit(): RouteAffichee[] {
  if (jeu.mode === "libre") return routesLibres();
  const r = ROUTES_RECIT[SC.id];
  if (!r) return [];
  const i = OBJECTIFS.findIndex((o) => o.id === r.objectif);
  return [{ regions: r.regions, passages: r.passages, entiere: i >= 0 && jeu.objectif > i }];
}
/** Plus court chemin de régions (voisins à pied, sans lac), limité à `permis` s'il est donné. */
function cheminRegions(de: number, a: number, permis?: Set<number>): number[] | null {
  const prec = new Map<number, number>([[de, -1]]), file = [de];
  while (file.length) {
    const u = file.shift()!;
    if (u === a) break;
    for (const v of map.voisinsTerre(u)) {
      if (prec.has(v) || map.fiches[v]?.biome === "lac" || (permis && !permis.has(v))) continue;
      prec.set(v, u); file.push(v);
    }
  }
  if (!prec.has(a)) return null;
  const out: number[] = [];
  for (let v = a; v !== -1; v = prec.get(v)!) out.push(v);
  return out.reverse();
}
/** Mémoire des routes des parties libres, remise à zéro à chaque nouvelle partie (objet SC différent). */
let routeLibre: { sc: unknown; hautecombe?: number[]; relie?: boolean; village?: number[] } = { sc: null };
function routesLibres(): RouteAffichee[] {
  if (routeLibre.sc !== SC) routeLibre = { sc: SC };
  const region = (id: string): number | undefined => {
    const m = (SC.objectifs.find((o) => o.id === id)?.mesure ?? {}) as { region?: number; relier?: number };
    return typeof m.region === "number" ? m.region : typeof m.relier === "number" ? m.relier : undefined;
  };
  const cit = map.citadelle;
  // « Deux moitiés » : la route suit nos régions de la citadelle à Hautecombe ; entière tant qu'elles sont reliées
  const H = region("dm_route");
  if (H !== undefined && cit >= 0) {
    const reliees = relieesCitadelle();
    const garde = routeLibre.hautecombe;
    if (reliees.has(H)) {
      if (!routeLibre.relie || !garde || !garde.every((r) => reliees.has(r))) routeLibre.hautecombe = cheminRegions(cit, H, reliees) ?? garde;
      routeLibre.relie = true;
    } else if (routeLibre.relie) routeLibre.relie = false; // lien perdu : on garde le dernier chemin, abîmé
    if (routeLibre.hautecombe && routeLibre.hautecombe.length >= 2 && (routeLibre.relie || garde)) return [{ regions: routeLibre.hautecombe, entiere: !!routeLibre.relie }];
    // avant la première liaison : deux bouts abîmés, à la citadelle et à Hautecombe, jamais de tracé entre les deux
    const p = cheminRegions(cit, H);
    if (!p || p.length < 5) return [];
    return [{ regions: [p[0], p[1]], entiere: false }, { regions: [p[p.length - 1], p[p.length - 2]], entiere: false }];
  }
  // « Le village » : la vieille route citadelle, relais, Orsange, montrée jusqu'à la première région encore dans la brume,
  // abîmée jusqu'à ce qu'Orsange soit revendiqué
  const R = region("vi_relais"), O = region("vi_orsange");
  if (R !== undefined && O !== undefined && cit >= 0) {
    if (!routeLibre.village) {
      const a = cheminRegions(cit, R), b = cheminRegions(R, O);
      routeLibre.village = a && b ? [...a, ...b.slice(1)] : [];
    }
    const v = routeLibre.village;
    const k = v.findIndex((r) => map.hidden.has(r));
    const vus = k < 0 ? v : v.slice(0, k);
    // entière une fois Orsange revendiqué (objectif vi_retour), comme les routes des chapitres
    return vus.length >= 2 ? [{ regions: vus, entiere: map.statuts.get(O) === "possede" }] : [];
  }
  return [];
}
function relieesCitadelle(): Set<number> {
  const relais = (id: number): boolean => map.statuts.get(id) === "possede" && !(jeu.contestees ?? []).includes(id) && !map.caseDEau(id);
  const vu = new Set<number>([map.citadelle]);
  const file = [map.citadelle];
  while (file.length) {
    const a = file.pop()!;
    for (const v of map.voisinsTerre(a)) if (!vu.has(v) && relais(v)) { vu.add(v); file.push(v); }
  }
  return vu;
}
/**
 * Annexer derrière un fleuve (Thomas, 2026-12-22 10 h 28 : « je devrais avoir un pictogramme qui m'en empêche en me
 * disant non connecté à la citadelle ») : même règle que « Isolée ». Une case de terre doit toucher à pied (terre ou
 * pont) une case reliée ; un lac, une rive reliée. Un lac gelé ne compte pas : la case serait isolée au dégel.
 */
function relieeSiAnnexee(id: number): boolean {
  const vu = relieesCitadelle();
  return map.caseDEau(id) ? map.voisins(id).some((v) => vu.has(v)) : map.voisinsTerre(id).some((v) => vu.has(v));
}

function casesIsolees(): number[] {
  // C556 (Thomas, 2026-12-22 10 h 14 : « une case qui a cramé devrait pas être isolée… elle est isolée si elle est
  // isolée ») : une case en cendres encore à vous relie ses voisines comme une autre
  const relais = (id: number): boolean => map.statuts.get(id) === "possede" && !(jeu.contestees ?? []).includes(id) && !map.caseDEau(id);
  const vu = new Set<number>([map.citadelle]);
  const file = [map.citadelle];
  while (file.length) {
    const a = file.pop()!;
    for (const v of map.voisinsTerre(a)) if (!vu.has(v) && relais(v)) { vu.add(v); file.push(v); }
  }
  // un lac à vous touche une rive reliée : il reste relié (la pêche passe), mais il ne relie rien
  for (const [id, st] of map.statuts) if (st === "possede" && map.caseDEau(id) && map.voisins(id).some((v) => vu.has(v))) vu.add(id);
  return [...map.statuts].filter(([id, st]) => st === "possede" && id !== map.citadelle && !vu.has(id) && !(jeu.contestees ?? []).includes(id)).map(([id]) => id);
}

function majIsolees(pasJ: number): void {
  const avant = new Set(jeu.isolees ?? []);
  jeu.isolees = casesIsolees();
  for (const id of jeu.isolees) {
    if (avant.has(id)) continue;
    const nom = tr(BIOME_NOM[map.fiches[id]?.biome] ?? "Région");
    journal.ajouter("alerte", tr("Région isolée"), tr("{case} est coupée de la citadelle et ne produit plus.").replace("{case}", nom));
  }
  // stase : les chantiers d'une case isolée n'avancent plus (leur début recule d'autant)
  const iso = new Set(jeu.isolees);
  if (pasJ > 0) for (const c of jeu.chantiers) if (iso.has(c.tuile)) c.debut += pasJ;
  // D286 : un chantier s'arrête tant que sa région est attaquée, puis reprend où il en était
  const att = regionsAttaquees();
  if (pasJ > 0) for (const c of jeu.chantiers) if (!iso.has(c.tuile) && att.has(c.tuile) && CHANTIER_ARRETABLE.has(c.type)) c.debut += pasJ;
  map.isolees = jeu.isolees;
  map.isoleesEnChantier = new Set(jeu.chantiers.filter((c) => iso.has(c.tuile)).map((c) => c.tuile));
}

/**
 * C490 (Thomas, 2026-12-21 18 h 45 : « quand une troupe vient d'être créée, elle n'est pas automatiquement enrôlée
 * dans un combat à proximité ») : l'escouade qui vient d'être recrutée part d'elle-même vers le combat le plus proche,
 * sur sa case ou une case voisine, s'il n'y a pas déjà une de nos escouades.
 */
function rejoindreCombat(): void {
  const e = jeu.escouades[jeu.escouades.length - 1];
  if (!e || e.vers !== undefined) return;
  const proches = [e.tuile, ...map.voisinsAPied(e.tuile, true)];
  const f0 = map.fiches[e.tuile];
  const cible = jeu.bataille.combats
    .map((c) => c.tuile)
    .filter((t) => proches.includes(t) && !map.fermees.has(t) && !jeu.escouades.some((x) => x.id !== e.id && (x.vers ?? x.tuile) === t))
    .sort((a, b) => Math.hypot(map.fiches[a].x - f0.x, map.fiches[a].y - f0.y) - Math.hypot(map.fiches[b].x - f0.x, map.fiches[b].y - f0.y))[0];
  if (cible === undefined || cible === e.tuile) return;
  const fc = map.fiches[cible];
  jeu.envoyer(e.id, cible, horloge.jour, distanceMarche(f0.x, f0.y, fc.x, fc.y, e.tuile, cible));
}

/** D423 : une jauge de la carte presque effacée tant qu'elle passe sous la roue ouverte, pour laisser lire les noms. */
function jauge(...a: Parameters<typeof dessinerJauge> extends [unknown, ...infer R] ? R : never): void {
  ctx.save();
  if (radial?.couvre(a[2], a[3], 26)) ctx.globalAlpha = 1 - 0.88 * voileRoue;
  dessinerJauge(ctx, ...a);
  ctx.restore();
}

/**
 * Centre écran de la jauge d'un chantier. La citadelle peut en mener deux (Deuxième artisan, âge III) : les jauges
 * s'écartent alors de part et d'autre de son centre.
 */
function posJauge(c: Chantier): [number, number] {
  const [sx, sy] = map.centreEcran(c.tuile, cam);
  if (c.tuile !== map.citadelle) return [sx, sy];
  const ici = jeu.chantiers.filter((x) => x.tuile === c.tuile);
  if (ici.length < 2) return [sx, sy];
  return [sx + (ici.indexOf(c) === 0 ? -26 : 26), sy];
}

let atelier: Atelier | null = null;
const cam = new Camera(canvas, (mx, my) => {
  if (phase !== "carte" || menu?.ouvert || arbre?.ouvert || radial?.ouvert || ressources?.ouvert || bandeau?.grandOuvert) return;
  // lot 1 de l'audit joueur (Thomas, 2026-12-23) : pendant l'annonce d'un objectif, le toucher compte et l'annonce se range
  objectif?.ecourter();
  if (atelier && atelier.mode !== "jeu") atelier.tap(mx, my);
  else {
    jeuTap(mx, my);
    if (map.selected !== null) vibrer();
  }
});
let lastT = performance.now() / 1000;

/**
 * Résolution adaptative (Thomas, 2026-12-16 : chutes d'images) : si les images tardent, la carte est rendue
 * avec moins de pixels (jusqu'à 1 pixel par point), puis remonte quand tout redevient fluide.
 */
// téléphones (écran dense et tactile) : on démarre à une densité de 1,6 et on monte si ça tient, plutôt que de partir de 2
// et de descendre après des saccades (audit de fluidité, 2026-12-17)
// D184 (Thomas, 2026-12-26 21 h 54 : « sur mobile, on perd un peu de la finesse du dessin, malgré que je sois en qualité
// haute ») : en qualité Maximale, on part de la pleine densité de l'écran, même sur téléphone
let qualite = 0;
/**
 * D184 : densité la plus haute rendue. Elle était plafonnée à 2 pixels par point : sur un téléphone récent (3 pixels par
 * point), l'image était agrandie de moitié, donc floue. En Maximale, on suit l'écran jusqu'à 3.
 */
function dprMax(): number {
  return Math.min(window.devicePixelRatio || 1, econome ? 2 : 3);
}
/** D184 : densité imposée pour les essais (localStorage dm_densite), sinon null. */
function densiteImposee(): number | null {
  try {
    const v = Number(localStorage.getItem("dm_densite"));
    return v > 0 ? v : null;
  } catch { return null; }
}
let dernierPrix = 0;
let moisInfluence = -1;
let voileRoue = 0;
let perfT = 0, perfN = 0, perfLent = 0;
// réglages des menus (Paramètres, refonte validée par Thomas le 2026-12-18)
let econome = false, texteK = 1, derniereImage = 0, imageSousMenu = 0, menuDepuis = 0;
/**
 * Fil perf (2026-12-19, PC de Thomas, GPU intégré) : un banc de 30 ms au premier passage sur la carte. Si une passe
 * plein écran coûte plus de 1,2 ms, on démarre en densité 1 au lieu de 1,5 ou 2 (le jeu est limité par les pixels).
 */
let bancFait = false;
function bancGpu(): void {
  bancFait = true;
  try {
    const max = dprMax();
    if (max <= 1) return;
    const c = document.createElement("canvas");
    c.width = canvas.width; c.height = canvas.height;
    const g = c.getContext("2d");
    if (!g) return;
    const src = document.createElement("canvas");
    src.width = 256; src.height = 256;
    const sg = src.getContext("2d")!;
    sg.fillStyle = "#6a5a8a"; sg.fillRect(0, 0, 256, 256);
    g.globalAlpha = 0.5;
    g.drawImage(src, 0, 0, c.width, c.height);
    g.getImageData(0, 0, 1, 1);
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) g.drawImage(src, 0, 0, c.width, c.height);
    g.getImageData(0, 0, 1, 1);
    const passe = (performance.now() - t0) / 20;
    bancMs = Math.round(passe * 100) / 100;
    // D184 : en Maximale, plus de baisse d'office au premier passage ; seule une vraie lenteur mesurée la fait baisser
    if (econome && passe > 1.2) {
      qualite = Math.ceil(Math.log(1 / max) / Math.log(0.8));
      perfBaisse = true;
      resize();
    }
  } catch { /* pas de banc : on garde la densité de l'écran */ }
}
/** Une fois la densité baissée, elle ne remonte plus pendant la session (sinon un à-coup toutes les 8 à 10 s). */
let perfBaisse = false;

function suivrePerf(dt: number): void {
  if (econome || phase !== "carte" || dt <= 0 || dt > 0.25) return;
  if (!bancFait && map.ready) bancGpu();
  perfT += dt; perfN++;
  if (dt > 1 / 40) perfLent++;
  if (perfT < 2) return;
  const lent = perfLent / perfN;
  const max = dprMax();
  if (lent > 0.3 && max * Math.pow(0.8, qualite) > 1) { qualite++; perfBaisse = true; resize(); }
  else if (lent < 0.03 && qualite > 0 && perfT > 6 && !perfBaisse) { qualite--; resize(); }
  else if (lent >= 0.03 && perfT < 6) return;
  perfT = 0; perfN = 0; perfLent = 0;
}

function resize(): void {
  menuDepuis = 0; // redessiner la carte figée sous le menu après un changement de taille
  const dpr = densiteImposee() ?? Math.max(1, dprMax() * Math.pow(0.8, qualite));
  const r = canvas.getBoundingClientRect();
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function draw(): void {
  // qualité Économe : 30 images par seconde au plus
  const maintenant = performance.now() / 1000;
  if (econome && maintenant - derniereImage < 1 / 31) { requestAnimationFrame(draw); return; }
  derniereImage = maintenant;
  // D328 : nouvelle île en cours de chargement sous le voile ; rien de la partie d'avant ne se dessine sur la nouvelle
  // carte, puis la partie reprend comme au démarrage de la page
  if (rechargement) {
    if (!map.ready) { requestAnimationFrame(draw); return; }
    centreAuDepart = true;
    poserCitadelle();
    charger();
    menu?.rafraichirContinuer();
    centrer();
  }
  // D328 : la nouvelle carte se montre quand ses sols sont là (8 s au plus) ; le menu s'efface alors en fondu
  if (passage) {
    const attente = performance.now() - passage.depuis;
    if (map.solsCharges || attente > 8000) {
      passage = null;
      signePassage(false);
      // la carte figée sous le menu est d'abord redessinée (sinon le fondu montre l'ancienne île)
      menuDepuis = 0;
      if (menu?.garder) { const m = menu; setTimeout(() => m.fermerEnFondu(), 80); }
    } else {
      signePassage(attente > 1500);
      // sans menu devant (Recommencer depuis la fin…), la dernière image reste figée plutôt qu'une carte sans sols
      if (!menu?.garder) { requestAnimationFrame(draw); return; }
    }
  }
  const r = canvas.getBoundingClientRect();
  const w = r.width;
  const h = r.height;
  const t = performance.now() / 1000;
  // C182 (fil perf, 2026-12-18) : sous un menu, une image gelée ne doit pas être vidée en noir (clignotement)
  const gelee = !!menu?.affiche && menuDepuis > 0 && (t - menuDepuis > 1 || t - imageSousMenu < 0.25);
  if (!gelee) {
    ctx.fillStyle = "#07060b";
    ctx.fillRect(0, 0, w, h);
  }
  const dt = t - lastT;
  lastT = t;
  imageMesuree = phase === "carte" && !menu?.affiche && !horloge.enPause && document.visibilityState === "visible";
  if (imageMesuree) mesurePerf.image(dt);
  suivrePerf(dt);
  journal.visible(phase === "carte" && !menu?.affiche && !(atelier && atelier.mode !== "jeu"));
  bordPeur.maj(dev.actif("peur") ? jeu.peur : 0, phase === "carte" && !menu?.affiche && !(atelier && atelier.mode !== "jeu"), horloge.enPause);
  // C177 (Thomas, 2026-12-18 22 h 33) : menu ouvert = aucune fenêtre de la partie par-dessus ou à côté
  document.body.classList.toggle("menuOn", !!menu?.affiche);
  document.body.classList.toggle("menuon", !!menu?.affiche);
  horloge.bloquer("portrait", paysage.portrait); // C114 : objectif caché sous les menus
  // C142 (Thomas, 2026-12-18) : roue de construction ouverte = temps arrêté ; C353 (Thomas, 2026-12-20 10 h 25) : sauf
  // sur une case de ressource (le temps continue), seulement à la citadelle
  // roue en direct : une recherche en cours fait avancer le temps même sous la roue de la citadelle, sinon elle ne finirait
  // jamais roue ouverte (Thomas, 2026-12-22 10 h 27)
  horloge.bloquer("roue", !!radial?.ouvert && (map.selected === null || map.selected === map.citadelle) && !arbre?.enCours);
  if (radial?.ouvert && (rafraichirRoue += dt) > 0.3) { rafraichirRoue = 0; radial.maj(); }
  jeu.sansHiver = dev.etat("hiver") === "cache"; // C143 : pas d'hiver dans la mission = pas de jachère
  son.maj({
    nuit: map.nuit > 0.5 ? 0 : map.nuit > 0.15 ? 1 : 0,
    pleineLune: map.nuit > 0.5, sang: map.sang && map.nuit > 0.5,
    peur: dev.actif("peur") ? jeu.peur : 0,
    // faction à 70 % ou plus : musique angoissante (pas quand l'influence n'est pas encore en jeu)
    influence: factions && !factions.gele ? Math.max(...Object.values(jeu.influence)) : 0,
    // fil SONS (Thomas, 2026-12-19 17 h 50) : banque angoissante le mois qui précède une lune de sang et pendant celle-ci
    menaceSang: phase === "carte" && (map.sang || ((p) => p !== null && estLuneDeSang(p) && p - horloge.jour >= 0 && p - horloge.jour <= 30)(prochaineLuneDeSang(horloge.jour))),
    // fil SONS (2026-12-19 21 h 35) : tout combat sur une case découverte s'entend, pas seulement ceux au bord de la brume
    combat: phase === "carte" && jeu.bataille.combats.some((c) => !map.hidden.has(c.tuile)),
    combats: phase === "carte" ? jeu.bataille.combats.filter((c) => !map.hidden.has(c.tuile)).length : 0,
    marche: phase === "carte" && jeu.escouades.some((e) => e.vers !== undefined),
    actif: phase === "carte" && !menu?.ouvert && !horloge.enPause,
    menu: phase !== "carte" || !!menu?.ouvert,
  });
  // prix et boutons des menus ouverts : suivent les réserves (Thomas, 2026-12-17)
  if (t - dernierPrix > 0.25) {
    dernierPrix = t;
    rafraichirPrix(jeu.infini ? (Object.fromEntries(STOCKS.map((k) => [k, Infinity])) as Record<Stock, number>) : jeu.stocks);
  }
  if (phase === "studio") {
    ctx.imageSmoothingEnabled = false;
    const scale = Math.max(1, Math.floor(Math.min(w / 80, h / 64) * 0.6));
    if (studio.complete) ctx.drawImage(studio, (w - 80 * scale) / 2, (h - 64 * scale) / 2, 80 * scale, 64 * scale);
    // logo au moins 1 s, puis le menu dès que les polices sont là ; 2,5 s au plus (Thomas, 2026-12-23 21 h 09)
    const ecoule = performance.now() - startedAt;
    if (localStorage.getItem("dm_lancer") || ecoule > 2500 || (ecoule > 1000 && document.fonts.status === "loaded")) startMap();
  } else {
    // la carte remplit tout l'écran, quel que soit son format : plus de bandes noires (Thomas, 2026-12-16)
    cam.rx = 0;
    cam.ry = 0;
    cam.rw = w;
    cam.rh = h;
    cam.update(Math.min(dt, 0.1));
    horloge.avance(Math.min(dt, 0.1));
    majAnnoncesPrix();
    // D173 (Thomas, 2026-12-26 18 h 55 : même vitesse des troupes le jour, à la pleine lune et à la lune de sang ;
    // 19 h 03 : « Garder le ralenti, sauf les troupes ») : pendant le ralenti de la nuit de sang, les marches avancent
    // au rythme de l'écran, donc arrivent plus tôt dans le calendrier
    if (horloge.rattrape > 0) {
      const r = horloge.rattrape, j = horloge.jour;
      for (const e of jeu.escouades) if (e.arrivee !== undefined && e.arrivee > j) { e.arrivee -= r; if (e.depart !== undefined) e.depart -= r; }
      for (const b of jeu.bataille.bandes) if (b.arrivee !== undefined && b.arrivee > j) { b.arrivee -= r; if (b.depart !== undefined) b.depart -= r; }
    }
    // C427 (audit G2, 2026-12-20) : plus de nouvelle partie silencieuse quand le jour recule ; la campagne n'a pas de
    // fin de temps, la partie libre a sa défaite « temps » (fin de la 3e année, plus bas)
    if (horloge.jour < dernierJour - 1) dernierJour = horloge.jour;
    // D239 : la réserve demandée tient, le compte avance ; en dessous il attend
    const garde = OBJECTIFS[jeu.objectif];
    if (garde?.guide?.type === "garder" && horloge.jour > dernierJour && jeu.stocks[garde.guide.ressource as Stock] >= (garde.guide.but ?? 1))
      jeu.joursGardes = { ...jeu.joursGardes, [garde.id]: (jeu.joursGardes?.[garde.id] ?? 0) + horloge.jour - dernierJour };
    infesterObjectif();
    // jours d'hiver vécus (objectif « Passer l'hiver sans famine », mission 2)
    // une famine en hiver remet le compte à zéro (Thomas, 2026-12-18 : l'objectif échoue dès la première famine)
    // s02 rév. 28 : le compte tourne tout l'hiver, même si l'objectif n'est pas encore actif ; une famine le
    // rate pour tout cet hiver (« aucune famine depuis le 1er jour de l'hiver »), on repart à zéro l'hiver suivant
    if (horloge.jour > dernierJour && saisonDu(horloge.jour) === "hiver" && saisonDu(dernierJour) !== "hiver") { jeu.joursHiver = 0; jeu.hiverRate = false; }
    if (horloge.jour > dernierJour && saisonDu(horloge.jour) === "hiver") {
      if (jeu.famine()) jeu.hiverRate = true;
      jeu.joursHiver = jeu.hiverRate ? 0 : (jeu.joursHiver ?? 0) + (horloge.jour - dernierJour);
    }
    // C196 : l'hiver fait 90 jours tout juste, le compte finissait à 89,x ; au premier jour du printemps, un hiver passé
    // sans famine compte entier
    else if (horloge.jour > dernierJour && saisonDu(dernierJour) === "hiver" && (jeu.joursHiver ?? 0) > 0 && !jeu.hiverRate && !jeu.famine()) jeu.joursHiver = 90;
    // météo dynamique (fil MÉTÉO, 2026-12-19) : un tirage par jour entier ; aucun épisode en mission 1 (été figé)
    // ni à moins de 3 jours d'une pleine lune
    for (let d = Math.floor(dernierJour) + 1; d <= Math.floor(horloge.jour) && d - dernierJour < 400; d++) {
      jourMeteo(jeu.meteo, d, !REGLAGES.eteFige && ecartPleineLune(d) > ECART_LUNE, jeu.regle("pluies") ? PLUIES_MULT : 1);
      // C1 : un jour de forte pluie dans le mois gâte une part de la nourriture à la fin du mois
      if (meteoDu(jeu.meteo, d) === "forte") jeu.pluieForteMois = true;
    }
    {
      const ty = REGLAGES.eteFige ? "clair" : meteoDu(jeu.meteo, horloge.jour);
      // la nuit de pleine lune (et de lune de sang), la météo s'efface (validé par Thomas)
      const k = 1 - nuitDeLune(horloge.jour);
      map.meteo.cibles = { pluie: ty === "legere" || ty === "forte" ? k : 0, forte: ty === "forte" ? k : 0, brume: ty === "brume" ? k : 0 };
      map.meteo.djour = Math.max(0, horloge.jour - dernierJour);
    }
    // relevé de la partie toutes les saisons de jeu (statistiques, Thomas 2026-12-20)
    {
      const n = Math.floor((horloge.jour - jeu.debutPartie) / TELEMETRY.releveJours);
      if (statsReleve < 0) statsReleve = n;
      else if (n > statsReleve && !finDePartie) { statsReleve = n; stats.track("releve", etatStats()); }
    }
    dernierJour = horloge.jour;
    finirChantiers();
    if (map.ready && centreAuDepart && !finDePartie) maladie.maj();
    if (map.ready && !centreAuDepart) {
      centreAuDepart = true;
      poserCitadelle();
      charger();
      menu?.rafraichirContinuer();
      centrer();
    }
    // C198 (Thomas, 2026-12-19 10 h 19) : mission sans saisons (dévoilement « saisons » caché) = été figé, ni neige ni feuilles mortes
    // D58 : cases foyers (vrilles, mur magique, tas d'os ; brief troupes §17)
    map.foyersOs.clear();
    if (foyersEnJeu()) for (const f of (jeu.foyers ?? []) as Foyer[]) map.foyersOs.set(f.tuile, { force: f.force, eteint: !!f.eteint });
    // C475 : cases en cendres, avec leur repousse (0 à 1) et les jours restants
    map.cendres.clear();
    for (const [k, d0] of Object.entries(jeu.cendres ?? {})) {
      const r = (horloge.jour - d0) / CENDRES_JOURS;
      if (r >= 1 || map.caseDEau(Number(k))) { delete jeu.cendres![Number(k)]; continue; } // C543 : pas de cendres sur un lac
      map.cendres.set(Number(k), { k: Math.max(0, r), jours: Math.ceil(CENDRES_JOURS - (horloge.jour - d0)) });
    }
    // C471 : la barque revient avec la recherche « Barques » (âge V)
    map.barques = jeu.infini || (!!arbre && niveauLigne(arbre.acquis, "barques") >= 1);
    map.poids = dev.etat("saisons") === "cache" ? { printemps: 0, ete: 1, automne: 0, hiver: 0 } : poids(horloge.jour);
    // D149 (Thomas, 2026-12-26 : « le soleil devrait rester couché le temps de la Lune Noire ») : plus d'alternance jour et nuit
    // D174 (Thomas, 2026-12-26 19 h 03 : « La fin de la lune noire doit être progressive ») : le jour revient en fondu
    // (les règles gardent la vraie nuit ; le fondu ne sert qu'au dessin, plus bas)
    map.nuit = noireEnCours() ? 1 : nuitDeLune(horloge.jour);
    map.pause = horloge.enPause;
    fixerAgeCitadelle(jeu.age);
    // s03 rév. 18 (Thomas, 2026-12-19 17 h 49) : la lune de sang tombe N mois après la fin d'un objectif, pas au calendrier
    {
      const ld = jeu.mode === "campagne" ? SC.lune_sang_date : undefined;
      lunesEcrites = [];
      // C507 : lunes écrites du calendrier du metteur (jours tirés par la graine), à la pleine lune la plus proche
      if (jeu.calendrier?.lunes.length) {
        SANG_DATE.force = jeu.calendrier.lunes.map((d) => pleineLuneDes(jeu.debutPartie + d));
        const lc = (SC as { lunes_calendrier?: { continuer?: boolean; ecart_min_mois?: number } }).lunes_calendrier;
        SANG_DATE.ajout = !!lc?.continuer;
        SANG_DATE.ecartMin = (lc?.ecart_min_mois ?? 2) * 30;
      }
      else if (!ld) { SANG_DATE.force = null; poserLuneNoire(null); noireCourante = null; }
      else {
        // s05 rév. 4 : une liste (une date par rang) ; s03 garde un objet seul
        const liste = (Array.isArray(ld) ? ld : [ld]).slice().sort((a, b) => (a.rang ?? 1) - (b.rang ?? 1));
        const jours: number[] = [];
        // C465 : la Lune Noire = la lune écrite dont la fiche a le thème « lune » (s05 : « La Lune Noire »)
        // C515 (Thomas, 2026-12-21 21 h 53 : « j'ai des lunes noires dans le S3 ») : la lune écarlate de M3 a aussi le thème
        // « lune » ; la Lune Noire est la lune écrite marquée « noire: true », ou à défaut celle titrée « La Lune Noire »
        const rangNoire = ((SC as { lunes_sang?: { rang?: number; t?: string; noire?: boolean }[] }).lunes_sang ?? []).find((l) => l.noire ?? /lune noire/i.test(l.t ?? ""))?.rang;
        let noire: { jour: number; annonce: number } | null = null;
        for (const e of liste) {
          const f = (e.moment === "debut" ? jeu.objDebut : jeu.objFin)[e.objectif];
          if (f === undefined) break; // le rang suivant attend le précédent
          // s05 rév. 54 : « pas_avant » : la lune attend aussi un autre objectif (Lune Noire : 1 mois après le début de « tenir »)
          const pa = (e as { pas_avant?: { objectif: string; moment?: string; delai_mois?: number } }).pas_avant;
          const fpa = pa ? (pa.moment === "debut" ? jeu.objDebut : jeu.objFin)[pa.objectif] : undefined;
          if (pa && fpa === undefined) break;
          const vise = Math.max(f + e.delai_mois * 30, fpa !== undefined ? fpa + (pa!.delai_mois ?? 0) * 30 : 0);
          // D219 : « proche » = la pleine lune la plus proche de la date visée, au lieu de la suivante
          let d = pleineLuneDes((e as { proche?: boolean }).proche ? vise - CYCLE_LUNE / 2 : vise);
          const avant = jours[jours.length - 1];
          if (rangNoire !== undefined && jours.length + 1 === rangNoire) d = jourNoire(d);
          jours.push(avant !== undefined && d <= avant && d !== jeu.noireLevee ? pleineLuneDes(avant + 1) : d);
          if (rangNoire !== undefined && jours.length === rangNoire) noire = { jour: jours[jours.length - 1], annonce: f };
        }
        SANG_DATE.force = jours;
        lunesEcrites = jours;
        if (noire && horloge.jour >= noire.jour - 0.5) jeu.noireLevee ??= noire.jour;
        noireCourante = noire;
        poserLuneNoire(noire ? { ...noire, fin: finNoire() ?? undefined } : null);
        // C462 (s03 rév. 32, s05 rév. 34) : les lunes écrites s'ajoutent au calendrier, qui continue (écart minimal en mois)
        const lc = (SC as { lunes_calendrier?: { continuer?: boolean; ecart_min_mois?: number } }).lunes_calendrier;
        // C559 (fil TROUPES, M5 2026-12-22) : pendant « tenir » et la fin, plus de lune du calendrier : la Lune Noire seule
        SANG_DATE.ajout = !!lc?.continuer && !silenceFinal();
        SANG_DATE.ecartMin = (lc?.ecart_min_mois ?? 2) * 30;
      }
    }
    // D92 : la Lune Noire reste levée (ciel, champs sans blé) tant que l'objectif « tenir » n'est pas rempli
    const noireLongue = noireEnCours();
    if (noireLongue && !jeu.sansBle) journal.ajouter("alerte", tr("La Lune Noire"), tr("La lune ne se lève plus : tant que la Lune Noire dure, vos terres ne produisent plus rien. Repoussez les bandes de squelettes."));
    jeu.sansBle = noireLongue;
    jeu.sansProduction = noireLongue;
    poserNoireEnCours(noireLongue);
    // D174 (Thomas, 19 h 11 : « Passage semble abrupt ») : vraie aube de 9 s et crépuscule de 4 s, adoucis au départ et à
    // l'arrivée (lisse) ; l'écran de fin attend que l'aube soit finie
    fondNoire = noireLongue ? Math.min(1, fondNoire + Math.min(dt, 0.1) / 4) : Math.max(0, fondNoire - Math.min(dt, 0.1) / 9);
    map.sang = estLuneDeSang(horloge.jour) || noireLongue;
    // la nuit d'une lune de sang fait monter la peur, une fois ; une Lune Noire qui dure ne le refait pas chaque nuit
    const nuitSang = map.sang && map.nuit > 0.5 && !(noireLongue && noireCourante && horloge.jour > noireCourante.jour + 3);
    // C366 (Thomas, 2026-12-20 15 h 28) : la nuit de lune de sang, le temps ralentit et l'écran rougit sur les bords
    {
      const f = map.sang ? map.nuit : 0;
      horloge.ralenti = 1 - 0.6 * f;
      // D174 : les bords rouges de la Lune Noire s'effacent avec l'aube (avant : coupés net, vu image par image)
      vignetteSang.style.opacity = (0.5 * Math.max(f, map.sang ? 0 : lisse(fondNoire))).toFixed(3);
    }
    if (nuitSang && !dejaSang) {
      jeu.subir("luneDeSang", anneeDu(horloge.jour));
      // événement critique obligatoire (Thomas, 2026-12-17) : la nuit s'installe d'abord, puis il se déclenche ;
      // chaque lune de sang prend le suivant de la liste, de pire en pire
      // C428 (audit G3) : la fiche se choisit par son rang (1 = première lune de sang) ; sans rang, par l'ordre
      const ls = (SC.lunes_sang ?? []) as { id: string; rang?: number }[];
      // C462 : avec les lunes du calendrier en plus, seules les lunes ÉCRITES comptent pour le rang des fiches et des attaques ;
      // une lune du calendrier n'ouvre pas de fiche, elle fait sortir sa bande par défaut des landes
      const ecrite = !SANG_DATE.ajout || (SANG_DATE.force ?? []).some((d) => Math.abs(d - horloge.jour) < 4);
      if (SANG_DATE.ajout && ecrite) jeu.lunesEcrites = (jeu.lunesEcrites ?? 0) + 1;
      const rangL = SANG_DATE.ajout ? (ecrite ? jeu.lunesEcrites ?? 1 : 0) : jeu.lunesSang + 1;
      const ev = rangL === 0 ? undefined : ls.find((x) => x.rang === rangL)
        ?? (rangL === 0 ? undefined : ls.some((x) => x.rang !== undefined) ? [...ls].filter((x) => (x.rang ?? 0) <= rangL).sort((a, b) => (b.rang ?? 0) - (a.rang ?? 0))[0] : ls[Math.min(rangL - 1, ls.length - 1)]);
      jeu.lunesSang++;
      jeu.releves.lunes.push(Math.round(horloge.jour - jeu.debutPartie));
      banderLuneDeSang(SANG_DATE.ajout ? rangL : jeu.lunesSang);
      releverMorts();
      if (ev) sangEnAttente = { id: ev.id, a: performance.now() / 1000 + 2 };
    }
    if (sangEnAttente && performance.now() / 1000 >= sangEnAttente.a && !evenement?.ouvert) {
      lancerEvenement(sangEnAttente.id, tr("Lune de sang"));
      sangEnAttente = null;
    }
    dejaSang = nuitSang;
    // pleine lune ordinaire : un cran de Peur à partir de la 2e année (fiche d'équilibrage, 2026-12-20)
    const nuitPleine = !map.sang && map.nuit > 0.5;
    // C559 : ni la pleine lune ordinaire pendant « tenir » et la fin
    if (nuitPleine && !dejaPleinePeur && !silenceFinal()) jeu.subir("pleineLune", anneeDu(horloge.jour));
    if (nuitPleine && !dejaPleinePeur) releverMorts();
    dejaPleinePeur = nuitPleine;
    // bâtiments peints : un groupe par case construite ; la citadelle suit ses deux niveaux (enceintes, maisons)
    const peintures: string[] = [];
    map.tuilesPeintes.clear();
    map.jachere.clear();
    for (const [id, b] of jeu.batiments) {
      const nom = id === map.citadelle ? peintureCitadelle(id, jeu.base.citadelle ?? 1, jeu.base.maisons ?? 0, centreCase(id)) : b.niveau > 0 ? peintureCase(id, b.niveau) : null;
      if (nom) {
        peintures.push(nom);
        map.tuilesPeintes.add(id);
        if (b.id === "champs" && !jeu.sansHiver) map.jachere.add(nom);
      }
    }
    // C571 : ruines des bâtiments détruits, jusqu'au premier chantier ou bâtiment sur la case
    map.ruines.clear();
    for (const [k, niv] of Object.entries(jeu.ruines ?? {})) {
      const id = Number(k);
      if (jeu.batiments.has(id) || jeu.chantiers.some((c) => c.tuile === id && c.type === "construction")) { delete jeu.ruines![id]; continue; }
      const nom = peintureRuine(id, niv);
      if (!nom) continue;
      peintures.push(nom);
      map.tuilesPeintes.add(id);
      map.ruines.set(id, fumeesRuine(nom));
    }
    // tour de Malbuisson peinte à sa place (piste C du fil bâtiments, Thomas, 2026-12-18 : « pousse-la dans la campagne »)
    // M4 (Thomas, 2026-12-19 17 h 53 : « on sait pas où elle est ») : une mission qui demande la tour la montre aussi
    // C309 (Thomas, 2026-12-19 19 h 36) : la même tour dans les deux missions, posée à côté du picto de la case, jamais dessus
    const rTour = (SC.objectifs.find((o) => o.id === "tour")?.mesure as { region?: number } | undefined)?.region;
    const idTour = SC.lieu_final ? map.regionAt(SC.lieu_final.x * 0.8, SC.lieu_final.y * 0.8) : rTour;
    tourPeinte = null;
    if (idTour !== null && idTour !== undefined && map.fiches[idTour]) {
      const fT = map.fiches[idTour], W = map.largeurCase();
      // C383 (Thomas, 2026-12-20 18 h 17) : centrée sur sa case (elle sortait du cadre en M1), sous le picto de la case
      // C400 (Thomas, 2026-12-20 18 h 57) : le pied de la tour reste bien dans sa case, sinon le brouillard de la case
      // d'en dessous en mange la moitié : on descend le pied tant qu'une marge sous lui est encore dans la case
      let dy = 0.45;
      while (dy > 0 && map.regionAt(fT.x, fT.y + W * (dy + 0.16)) !== idTour) dy -= 0.05;
      const [tx, ty] = map.terreProche(fT.x, fT.y + W * Math.max(0, dy), idTour);
      // s04 rév. 26 (C350) : une fois rénovée, la tour neuve remplace l'ancienne
      const gT = (jeu.renoves ?? []).includes("malbuisson") ? "lieu_malbuisson_renovee" : "lieu_malbuisson";
      // D70 (Thomas, 2026-12-24 16 h 33 : « rétrécis la taille de la tour de Malbuisson ») : trois quarts de sa taille
      centrerGroupe(gT, tx, ty, 0.75);
      tourPeinte = { x: tx, y: ty, region: idTour };
      if (!map.hidden.has(idTour)) peintures.push(gT);
    }
    map.peintures = peintures;
    map.pistesDe = map.tuilesPeintes;
    map.routeRecit = routeDuRecit();
    // pleine lune sans bois : les feux de la citadelle s'éteignent, la peur monte, une fois par nuit (Thomas, 2026-12-17)
    const sansFeu = map.nuit > 0.5 && jeu.stocks.bois < 1;
    map.sansFeu = sansFeu && map.citadelle >= 0 ? peintureCitadelle(map.citadelle, jeu.base.citadelle ?? 1, jeu.base.maisons ?? 0, centreCase(map.citadelle)) : null;
    if (sansFeu && !dejaSansFeu) {
      jeu.effrayer(5, "Citadelle sans feu");
      toast(tr("Plus de bois : la Peur monte."));
    }
    dejaSansFeu = sansFeu;
    // chantiers : le niveau visé monte peu à peu sur la carte (Thomas, 2026-12-17)
    map.chantiersPeints.clear();
    for (const c of jeu.chantiers) {
      if (c.type !== "construction" || !c.batiment) continue;
      const n = c.niveau ?? 1;
      const nom =
        c.tuile === map.citadelle
          ? peintureCitadelle(c.tuile, c.batiment === "citadelle" ? n : jeu.base.citadelle ?? 1, c.batiment === "maisons" ? n : jeu.base.maisons ?? 0, centreCase(c.tuile))
          : peintureCase(c.tuile, n);
      if (nom && !peintures.includes(nom)) {
        map.chantiersPeints.set(nom, jeu.progres(c, horloge.jour));
      }
    }
    combats();
    // combat au bord de ce qu'on voit : le brouillard voisin s'écarte le temps du combat (Thomas, 2026-12-17)
    map.combatsVisibles = jeu.bataille.combats
      .filter((c) => !map.hidden.has(c.tuile) && map.voisins(c.tuile).some((v) => map.hidden.has(v)))
      .map((c) => {
        const [x, y] = map.terreProche(map.fiches[c.tuile].x, map.fiches[c.tuile].y + 6, c.tuile);
        return { cle: c.tuile, x, y };
      });
    scenario();
    const pos = positions();
    const rg = rangDe(jeu.rangMilitaire);
    // une escouade en combat se dessine dans la mêlée
    // expéditions : la loupe flâne vers les cases où la ressource pourrait être ; à leur retour, le gain monte
    // C321 : rectangles des widgets, pour effacer presque les cadenas qui passent dessous (deux fois par seconde)
    if (t - zonesUIt > 0.5) {
      zonesUIt = t;
      const cr = canvas.getBoundingClientRect();
      const kx = canvas.width / Math.max(1, cr.width), ky = canvas.height / Math.max(1, cr.height);
      map.zonesUI = Array.from(document.querySelectorAll(".wid, .fac, .res, button.ar, .obj, .tps"))
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.height > 0)
        .map((r) => ({ x0: (r.left - cr.left) * kx, y0: (r.top - cr.top) * ky, x1: (r.right - cr.left) * kx, y1: (r.bottom - cr.top) * ky }));
    }
    map.expeditions = jeu.expeditions.map((x) => {
      const types = CASES_DE[x.stock]?.cases ?? [];
      const c0 = map.fiches[map.citadelle];
      // jamais dans la brume (Thomas, 2026-12-17 20 h 59) : seulement les cases vues, les vôtres d'abord ;
      // sans case qui porte la ressource, la loupe reste sur vos terres
      const d = (f: { x: number; y: number }) => Math.hypot(f.x - c0.x, f.y - c0.y);
      // C246 (Thomas, 2026-12-19 13 h 50) : pas sur une case qu'on explore ou qu'on revendique
      const occupees = new Set(jeu.chantiers.filter((c) => c.type === "decouverte" || c.type === "prise").map((c) => c.tuile));
      const vues = map.fiches.filter((f) => !map.hidden.has(f.id) && !occupees.has(f.id));
      const a = (f: { id: number }) => (map.statuts.get(f.id) === "possede" ? 0 : 1);
      let cibles = vues
        .filter((f) => f.ressource && types.includes(f.ressource))
        .sort((p, q) => a(p) - a(q) || d(p) - d(q))
        .slice(0, 6)
        .map((f) => f.id);
      if (!cibles.length) cibles = vues.filter((f) => map.statuts.get(f.id) === "possede").sort((p, q) => d(p) - d(q)).slice(0, 4).map((f) => f.id);
      if (!cibles.length) cibles = [map.citadelle];
      // C326 : la loupe fouille d'abord des cases au hasard, puis s'arrête sur celle de la trouvaille
      const prog = x.fin > x.debut ? (horloge.jour - x.debut) / (x.fin - x.debut) : 1;
      if (x.tuile !== undefined && map.fiches[x.tuile] && !map.hidden.has(x.tuile)) {
        const leurres = (x.leurres ?? []).filter((i) => map.fiches[i] && !map.hidden.has(i));
        return { ressource: PICTO_STOCK[x.stock], t0: x.debut * 7, cibles: [...leurres, x.tuile], fin: true, prog };
      }
      return { ressource: PICTO_STOCK[x.stock], t0: x.debut * 7, cibles };
    });
    for (const r of jeu.retours.splice(0)) map.gains.push({ picto: PICTO_STOCK[r.stock], quantite: r.gain, t0: t });
    poserCaisses();
    map.caisses = jeu.caisses;
    map.escorte = escorteDessinee();
    // dernière place de chaque escouade hors combat : la mêlée part de là (Thomas, 2026-12-17 : pas de saut au contact)
    // D333 : le lien de la longue-vue part de l'escouade touchée, telle qu'elle est dessinée
    const touchee = escouadeChoisie === null ? undefined : jeu.escouades.find((x) => x.id === escouadeChoisie && x.vers === undefined);
    const pt = touchee && pos.get(touchee.id);
    map.lienRegard = touchee && pt ? { tuile: touchee.tuile, x: pt.x + MILIEU_ESCOUADE[0], y: pt.y + MILIEU_ESCOUADE[1] } : null;
    for (const e of jeu.escouades) if (!(e.vers === undefined && jeu.bataille.combatSur(e.tuile)) && pos.get(e.id)) derniereA.set(e.id, [pos.get(e.id)!.x, pos.get(e.id)!.y]);
    map.braseros = jeu.braseros;
    map.braserosEteints = jeu.braserosEteints;
    const carteLieux: CarteLieux = {
      cachee: (id) => map.hidden.has(id), isolee: (id) => (jeu.isolees ?? []).includes(id),
      possede: (id) => map.statuts.get(id) === "possede" && !(jeu.contestees ?? []).includes(id),
      tenue: (id) => jeu.bataille.bandes.some((b) => b.pv > 0 && b.tuile === id) || jeu.bataille.combats.some((c) => c.tuile === id),
      etages: jeu.etages ?? 0,
    };
    map.lieux = jeu.mode === "libre" ? [...lieuxSecrets(SC.secrets ?? [], (id) => secretDe(id)?.dessin, jeu.optionsChoisies ?? {}, carteLieux), ...lieuxPoses(SC as Parameters<typeof lieuxPoses>[0], TRAMES, carteLieux)] : lieuxMission(SC as Parameters<typeof lieuxMission>[0], carteLieux);
    for (const c of jeu.brigands?.camps ?? []) if (map.statuts.get(c.region) !== "possede" && !map.hidden.has(c.region)) map.lieux.push({ region: c.region, lieu: "camp_brigands", etat: c.etat === "debout" ? "tenu" : "ruine", lumieres: false });
    map.tours = jeu.tours ?? [];
    // C338 (Thomas, 2026-12-20 9 h 55) : une escouade au repos qui récolte sa case le montre : halo au sol sous les soldats
    // et « + » de la couleur de la production qui montent un peu partout sur la case
    map.boosts = jeu.escouades.flatMap((e) => {
      if (e.vers !== undefined || e.tuile === map.citadelle || escouadeEngagee(e)) return [];
      const r = map.fiches[e.tuile]?.ressource;
      const stock = r ? (Object.keys(CASES_DE) as Stock[]).find((k) => CASES_DE[k].cases.includes(r)) : undefined;
      const p = pos.get(e.id);
      if (!r || !stock || AGE_STOCK[stock] > jeu.age || !p || !((jeu.batiments.get(e.tuile)?.niveau ?? 0) > 0)) return [];
      // D141 (Thomas, 2026-12-26 : « L'animation + ne doit pas s'afficher sur les tuiles qui ne peuvent pas produire (hiver) ») :
      // ni en hiver pour les champs et les pêcheurs, ni à la Lune Noire, ni sur une case en pause, ni quand la réserve est pleine
      if (jeu.caseArretee(e.tuile) || jeu.stocks[stock] >= jeu.capacite(stock)) return [];
      if (e.pv !== undefined && e.pvMax !== undefined && e.pv < e.pvMax) return [];
      return [{ tuile: e.tuile, x: p.x, y: p.y, ressource: r }];
    });
    // C398 : escouade blessée au repos : petits « + » verts qui montent autour des soldats tant qu'elle se soigne
    map.soins = jeu.escouades.flatMap((e) => {
      const p = pos.get(e.id);
      if (!p || e.vers !== undefined || jeu.bataille.combatSur(e.tuile) || e.pv === undefined || e.pvMax === undefined || e.pv >= e.pvMax || e.pv <= 0) return [];
      // D77 (Thomas, 2026-12-24 16 h 41, déjà demandé C477) : pas de « + » hors de nos frontières, où l'on ne se soigne pas
      if (map.statuts.get(e.tuile) !== "possede" || (jeu.contestees ?? []).includes(e.tuile) || (jeu.isolees ?? []).includes(e.tuile)) return [];
      return [{ id: e.id, x: p.x, y: p.y }];
    });
    // D11 : patrouilles dans le tiers de la case voisine le plus proche, étiquette « Explorer » plus loin dans la case
    map.patrouilles = !PATROUILLE_ACTIVE ? [] : Object.entries(jeu.patrouilles ?? {}).flatMap(([k, P]) => {
      const e = jeu.escouades.find((x) => x.id === Number(k));
      if (!e || !map.hidden.has(P.cible)) return [];
      const q = pointPatrouille(e.tuile, P.cible);
      const n = jeu.remises?.[P.cible] ?? 0;
      return [{ id: e.id, cible: P.cible, x: q[0], y: q[1], lx: q[2], ly: q[3], rang: rg, n, avant: prixDecouverteBase(P.cible), prix: prixDecouverte(P.cible).or ?? 0 }];
    });
    // D237 : une escouade de morts qui sort de terre est dessinée par la relève, pas encore comme escouade
    const maintenant = performance.now() / 1000;
    map.releves = [];
    for (const [id, t0] of releves) {
      const e = jeu.escouades.find((x) => x.id === id);
      const n = Math.max(1, Math.round(STATS_RANG[rangRecherche(rg)].hommes / 3));
      if (!e || maintenant - t0 >= dureeReleve(n)) { releves.delete(id); continue; }
      const p = pos.get(e.id);
      if (p) map.releves.push({ x: p.x, y: p.y, n, age: maintenant - t0, graine: e.id });
    }
    consoEscouades(maintenant);
    map.troupes = jeu.escouades
      .filter((e) => !releves.has(e.id))
      .filter((e) => !(e.vers === undefined && jeu.bataille.combatSur(e.tuile)))
      .map((e) => {
        const p = pos.get(e.id)!;
        // en marche : une colonne lâche qui suit le chemin, homme par homme (Thomas, 2026-12-17)
        const hommes = hommesDebout(e.pv ?? e.pvMax ?? 1, STATS_RANG[rangRecherche(rg)].pvHomme) || STATS_RANG[rangRecherche(rg)].hommes;
        const h = Math.min(STATS_RANG[rangRecherche(rg)].hommes, hommes);
        // au repos : pas de rang serré figé, les hommes se promènent lentement sur la case (Thomas, 2026-12-17 20 h 21)
        let colonne = p.ch && p.L !== undefined ? { ch: p.ch, L: p.L, hommes: h } : undefined;
        // C285 : au repos sur un lac, pas de promenade : la barque reste posée (dessinée par la carte)
        if (!colonne && !map.gele && map.surEau(p.x, p.y)) return { x: p.x, y: p.y, vers: p.vers, trace: p.trace, colonne: undefined, rang: rg, mort: e.mort, choisie: e.id === escouadeChoisie, decalage: e.id * 1.7, hommes: h, pv: e.pvMax ? (e.pv ?? e.pvMax) / e.pvMax : undefined };
        if (!colonne) {
          const ch = boucleRepos(e.id, e.tuile, p.x, p.y);
          const tour = ch.cum[ch.cum.length - 1] / 3;
          colonne = { ch, L: tour + ((horloge.jour * 3 + e.id * 17) % tour), hommes: h };
        }
        return { x: p.x, y: p.y, vers: p.vers, trace: p.trace, colonne, rang: rg, mort: e.mort, choisie: e.id === escouadeChoisie, decalage: e.id * 1.7, pv: e.pvMax ? (e.pv ?? e.pvMax) / e.pvMax : undefined, froid: froidDehors(e), conso: consoVue(e.id, maintenant) };
      });
    // menu principal opaque par-dessus : la carte n'est pas redessinée (audit de fluidité, validé par Thomas le
    // 2026-12-17 20 h 31) ; la dernière image reste dessous
    // la carte se cale sur la citadelle dès qu'elle est prête, même sous le menu (fond flouté des menus)
    if (map.ready && !centreAuDepart) { centreAuDepart = true; poserCitadelle(); charger(); centrer(); }
    // sous les menus, la carte n'est redessinée que 4 fois par seconde : elle reste visible, floutée, sans coûter
    // C106 : sous un menu, la carte se fige après 1 s (les redessins sous le flou faisaient clignoter les tablettes)
    // C145 : « affiche » couvre aussi la pause et les paramètres (ouvert ne couvrait que le menu principal)
    if (menu?.affiche) {
      if (!menuDepuis) menuDepuis = t;
      if (t - menuDepuis > 1 || t - imageSousMenu < 0.25) { requestAnimationFrame(draw); return; }
      imageSousMenu = t;
    } else menuDepuis = 0;
    // D174 : la teinte de sang de la carte s'efface aussi avec l'aube ; seulement pour le dessin, pas pour les règles
    const sangVrai = map.sang, nuitVraie = map.nuit;
    if (!sangVrai && fondNoire > 0.01) map.sang = true;
    // la nuit de la carte ne s'éclaircit vraiment qu'en dessous de 0,7 : courbe au carré pour une aube régulière à l'œil
    const aube = lisse(fondNoire) ** 2;
    map.nuit = noireEnCours() ? Math.min(nuitVraie, Math.max(aube, nuitDeLune(horloge.jour))) : Math.max(nuitVraie, aube);
    if (racine.nuit()) map.nuit = Math.max(map.nuit, 0.85);
    if (nuitEssai !== null) map.nuit = nuitEssai;
    const nuitVue = map.nuit;
    map.draw(ctx, cam, t, dt);
    map.sang = sangVrai;
    map.nuit = nuitVraie;
    ambiance.draw(ctx, cam.rx, cam.ry, cam.rw, cam.rh, nuitVue, map.sang, t, Math.min(dt, 0.1), horloge.enPause, lisse(fondNoire));
    // cercle de sélection ouvert : la carte se voile pour ne pas surcharger (Thomas, 2026-12-16)
    voileRoue += ((radial?.ouvert ? 1 : 0) - voileRoue) * Math.min(1, dt * 8);
    map.sousRoue = !!radial?.ouvert;
    if (voileRoue > 0.01) {
      ctx.fillStyle = `rgba(7,6,11,${(0.55 * voileRoue).toFixed(3)})`;
      ctx.fillRect(cam.rx, cam.ry, cam.rw, cam.rh);
    }
    // bandeau : tient en largeur (lune 168 + 2 boutons + temps 52 + frise 300 + roue, et les écarts)
    let fs = Math.min(1.3, Math.max(0.5, (cam.rw - 20) / 980));
    // interface téléphone (proposition C, validée par Thomas le 2026-12-17) : une ligne fine en haut, les ressources en
    // colonne à gauche, l'arbre et l'influence fine à droite, l'objectif d'une ligne en bas ; rien dans l'encoche
    const tel = modeTelephone();
    const zs = tel ? zonesSures() : { l: 0, r: 0, t: 0, b: 0 };
    const mt = TELEPHONE.marge;
    const hb = tel ? Math.round(Math.min(TELEPHONE.bande.max, Math.max(TELEPHONE.bande.min, window.innerHeight * TELEPHONE.bande.part))) : Math.round(62 * fs);
    if (tel) fs = hb / 62;
    fs *= texteK;
    const gT = cam.rx + zs.l + mt, dT = cam.rx + cam.rw - zs.r - mt;
    const hautT = cam.ry + zs.t + mt + hb + TELEPHONE.ecart;
    const basT = cam.ry + cam.rh - zs.b - mt;
    if (bandeau) {
      if (tel) bandeau.place(gT - 10, cam.ry + zs.t + mt - 10, dT - gT + 20, fs, TELEPHONE.texte);
      else bandeau.place(cam.rx, cam.ry, cam.rw, fs);
      bandeau.draw(horloge.jour, map.nuit, envolAge.age(jeu, jeu.age));
      if (map.citadelle >= 0) {
        const [ex, ey] = map.centreEcran(map.citadelle, cam);
        envolAge.maj(jeu, phase === "carte" && !menu?.affiche, [ex, ey - 40], () => bandeau!.centreLune());
      }
      bandeau.majPeur(jeu.peur);
      bandeau.majDefense(jeu.escouades.length);
    }
    if (factions && tel) {
      // C545 : bouton de l'arbre d'environ 52 px sur téléphone
      const d = bandeau ? bandeau.placeCoteTel(dT, hautT, Math.max(52, hb + 2)) : hb + 2;
      const top = hautT + d + 12;
      factions.placeTel(dT, top, d, Math.min(window.innerHeight * TELEPHONE.influence, basT - top));
      majFactions();
    } else if (factions) {
      const haut = cam.ry + 10 + Math.round(62 * fs) + 14 + Math.round(22 * fs); // un peu plus bas (Thomas, 2026-12-16)
      const largeur = Math.round(100 * fs);
      const dh = bandeau ? bandeau.placeCote(cam.rx + cam.rw - 30 - largeur / 2, haut, fs) : 0;
      // C369 : la barre de ressources (placée à l'image d'avant) fixe le bas des jauges
      let rTop = 0;
      for (const el of Array.from(document.querySelectorAll<HTMLElement>(".res button"))) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > cam.rx + cam.rw - 160 * fs && (rTop === 0 || r.top < rTop)) rTop = r.top;
      }
      factions.place(cam.rx + cam.rw - 30, haut + dh + 6, fs, rTop > 0 ? rTop - 12 : Infinity);
      majFactions();
    }
    // famine : un « ! » et une bulle au-dessus de la citadelle (Thomas, 2026-12-16)
    if (alerte && map.citadelle >= 0) {
      // alerte secondaire en bleu ; à côté du losange rouge de l'événement critique quand les deux sont là (Thomas, 2026-12-17)
      const [ax, ay] = map.centreEcran(map.citadelle, cam);
      // C234 : des morts de froid ce mois-ci = la même alerte bleue, tant qu'il reste des gens dehors (30 jours au plus)
      // C281 : plus de rond bleu pour les morts de froid, la stèle des morts suffit (Thomas, 2026-12-19 17 h 28)
      const froidAlerte = false && horloge.jour < jeu.froidJusqua && jeu.stocks.population > jeu.logement();
      const froidN = froidAlerte ? jeu.froidMorts : 0;
      // C281 (Thomas, 2026-12-19 17 h 28) : quand la stèle des morts est là, pas de rond bleu en plus ;
      // il revient (famine, froid) une fois la stèle touchée, s'il y a toujours lieu
      if (jeu.mortsAlerte > 0) alerte.maj(false, ax, ay, false, 0, 0, 0);
      else if (jeu.alerteEvt && regionAlerte() === undefined) {
        const [lx, ly] = posAlerte();
        alerte.maj(jeu.famine() || froidAlerte, lx - 52, ly + 14, !menu?.ouvert, jeu.stocks.nourriture, jeu.consommation().nourriture, jeu.famine() ? 0 : froidN);
      } else alerte.maj(jeu.famine() || froidAlerte, ax, ay - 34 * Math.min(2, cam.zoom), !menu?.ouvert, jeu.stocks.nourriture, jeu.consommation().nourriture, jeu.famine() ? 0 : froidN);
    }
    // annexion : retour à la mécanique précédente (Thomas, 2026-12-16) ; la frontière change d'un coup à la fin
    if (ressources) {
      const kb = Math.min(1, fs);
      // l'objectif s'étire jusqu'à l'or : même écart (6) qu'entre l'or, la population et la nourriture (Thomas, 2026-12-17)
      const libre = (cam.rw - 20) / kb - ressources.largeurContenu() - 6;
      if (tel) {
        const bas = window.innerHeight - basT;
        // cloche dans le coin bas gauche, objectif collé à sa droite et centré sur sa hauteur (version A, Thomas, 2026-12-18)
        // C545 (fil MENUS, Thomas 2026-12-22 : « difficile à lire ») : le ruban s'étire jusqu'aux jauges d'influence
        const cl = TELEPHONE.cloche, lo = Math.max(Math.min(TELEPHONE.objectif, cam.rw * 0.5), dT - Math.max(52, hb + 2) - 14 - (gT + cl.l + cl.ecart));
        journal.place(gT, bas, cl.l, cl.h);
        objectif?.placeTel(gT + cl.l + cl.ecart + lo / 2, bas + (cl.h - 26) / 2, lo);
        astuces.place(gT, bas + 36, 1);
        ressources.placeTel(gT, hautT, basT - 40, cam.rx, cam.ry, cam.rw, cam.rh, TELEPHONE.ligne.min, TELEPHONE.ligne.max);
      } else {
        const basO = window.innerHeight - (cam.ry + cam.rh) + 10, cl = 64 * kb; // cloche des notifications à gauche de l'objectif (C104)
        journal.place(cam.rx + 10, basO, 58 * kb, 68 * kb);
        const ow = objectif ? objectif.place(cam.rx + cl, basO, kb, libre - 64) + 6 * kb + cl : 0;
        astuces.place(cam.rx + 10, window.innerHeight - (cam.ry + cam.rh) + 10 + 80 * kb, kb);
        ressources.place(cam.rx, cam.ry, cam.rw, cam.rh, fs, ow);
      }
      // délai réel, même en pause (Thomas, 2026-12-18) ; pas de nouvelle astuce pendant la pause
      // C146 (Thomas, 2026-12-18) : jamais une astuce en même temps qu'une annonce d'objectif ; on accompagne le regard,
      // d'abord l'objectif, puis l'astuce 1,5 s après que l'annonce s'est posée en bas à gauche
      if (objectif?.annonce()) finAnnonce = performance.now();
      const apresAnnonce = performance.now() - finAnnonce < 1500;
      rappelHiver();
      astuces.maj(Math.min(0.25, dt), !!objectif?.bloque() || !!radial?.ouvert || apresAnnonce, horloge.enPause);
      // objectifs successifs : on passe au suivant quand celui en cours est tenu ; le dernier fait gagner
      finSelonSort();
      const eo = etatObjectifs();
      const oc = OBJECTIFS[jeu.objectif];
      if (oc && jeu.objDebut[oc.id] === undefined) {
        jeu.objDebut[oc.id] = horloge.jour;
        compteursObjectif();
        // fil SONS (Thomas, 2026-12-20 18 h 20) : le son de réussite accompagne la fête (recompenserObjectif)
        // la vitesse choisie reste quand l'objectif change (Thomas, 2026-12-23, lot 1 de l'audit joueur ; remplace C173) ;
        // seule une nouvelle partie démarre à ×1
        if (jeu.objectif === 0) horloge.vitesse = VITESSES[0];
        // C183 (Thomas, 2026-12-18 22 h 49) : plus d'objectif dans les notifications, la liste des objectifs suffit
        // C165 (Thomas, 2026-12-18) : quand il faut faire des réserves, dire qu'on peut accélérer le temps
        if (oc.id === "stock30") astuces.ajouterNotions([{ titre: tr("Avance rapide"), texte: tr("Les réserves se remplissent avec le temps. Touchez le bouton de vitesse, sous la pause, pour passer à ×2 puis ×3."), cibles: ["temps"] }]);
      }
      objectif?.maj(eo, jeu.objectif);
      // un objectif à la fois : on voit d'abord sa jauge se remplir (Thomas, 2026-12-17)
      // s01 rév. 38 (Thomas, 2026-12-19 10 h 19) : un événement clé « obligatoire_avant » doit être réglé avant que cet objectif commence
      const suivant = OBJECTIFS[jeu.objectif + 1]?.id;
      const attend = suivant !== undefined && SC.evenements_cles.some((k) => k.obligatoire_avant !== undefined
        && (k.obligatoire_avant === "_fin" ? "final" : k.obligatoire_avant) === suivant && !jeu.evenementsFaits.includes(k.id))
        // s03 rév. 13 (Thomas, 2026-12-19 16 h 06) : attend_evenement = l'objectif ne s'ouvre qu'une fois cet événement réglé
        || ((): boolean => { const ae = (SC.objectifs.find((o) => o.id === suivant) as { attend_evenement?: string } | undefined)?.attend_evenement; return !!ae && !jeu.evenementsFaits.includes(ae); })()
        // s05 rév. 9 : attend {attaque, moment: case_perdue} = l'objectif ne s'ouvre qu'une fois une case perdue après la sortie de l'attaque
        || ((): boolean => {
          const at = (SC.objectifs.find((o) => o.id === suivant) as { attend?: { attaque?: string; moment?: string } } | undefined)?.attend;
          // C419 (Thomas, 2026-12-20 21 h 25 : « Ouvrir une mine de fer, je l'ai ouvert et ça ne marche pas ») : l'objectif
          // tenu restait affiché tant que la bande n'avait pas pris une case ; on passe tout de suite à l'objectif suivant
          if (at?.moment === "case_perdue") return false;
          if (!at || !at.attaque) return false;
          const g = jeu.garanties?.[at.attaque];
          return !g || (jeu.perdues ?? []).length + (jeu.reprises ?? []).length <= g.perdues;
        })();
      // C284 (mission 3, Thomas 2026-12-19 17 h 38) : un objectif tenu qui attend un événement note quand même sa fin,
      // sinon l'événement clé « à la fin » de cet objectif (le cairn) ne vient jamais et la partie reste bloquée
      if (attend && oc && jeu.objFin[oc.id] === undefined && oc.mesure(eo) >= oc.but) jeu.objFin[oc.id] = horloge.jour;
      // C435 (Thomas, 2026-12-21 9 h 07) : un objectif à délai (« delai_jours » depuis son début) qui n'est pas atteint à temps
      // est MANQUÉ, sans défaite : la Peur monte (« si_manque.peur »), une notification l'annonce, et l'objectif suivant commence
      const oDelai = jeu.objectif < OBJECTIFS.length ? (SC.objectifs.find((o) => o.id === OBJECTIFS[jeu.objectif].id) as { delai_jours?: number; delai_lune?: number; si_manque?: { peur?: number; titre?: string; texte?: string } } | undefined) : undefined;
      const limite = oDelai ? limiteObjectif(oDelai, OBJECTIFS[jeu.objectif].id) : null;
      if (!attend && oDelai && limite !== null && horloge.jour >= limite && OBJECTIFS[jeu.objectif].mesure(eo) < OBJECTIFS[jeu.objectif].but) {
        const id = OBJECTIFS[jeu.objectif].id;
        jeu.objFin[id] ??= horloge.jour;
        (jeu.objManques ??= []).push(id);
        const pe = oDelai.si_manque?.peur ?? 0;
        if (pe) jeu.effrayer(pe, "Objectif manqué");
        journal.ajouter("alerte", tr(oDelai.si_manque?.titre ?? "Objectif manqué"), tr(oDelai.si_manque?.texte ?? "Le délai est passé."));
        stats.track("objectif", { mode: jeu.mode, mission: jeu.mission, id, rang: jeu.objectif + 1, jour: Math.round(horloge.jour - jeu.debutPartie), manque: true });
        jeu.objectif++;
        if (jeu.mode === "libre") sauterRemplis();
        objectif?.maj(eo, jeu.objectif);
      } else if (!attend && jeu.objectif < OBJECTIFS.length && OBJECTIFS[jeu.objectif].mesure(eo) >= OBJECTIFS[jeu.objectif].but && (!objectif || objectif.peutPasser())) {
        jeu.objFin[OBJECTIFS[jeu.objectif].id] ??= horloge.jour;
        stats.track("objectif", { mode: jeu.mode, mission: jeu.mission, id: OBJECTIFS[jeu.objectif].id, rang: jeu.objectif + 1, jour: Math.round(horloge.jour - jeu.debutPartie) });
        recompenserObjectif();
        jeu.objectif++;
        compteursObjectif();
        if (jeu.mode === "libre") sauterRemplis();
        objectif?.maj(eo, jeu.objectif);
      }
      // C302 (Thomas, 2026-12-19 18 h 20) : relevé des actions au début et à la fin de chaque objectif (garde-fou des essais)
      for (const id of Object.keys(jeu.objDebut)) actionsDebut[id] ??= releveActions();
      for (const id of Object.keys(jeu.objFin)) actionsFin[id] ??= releveActions();
      dessinerCibles(eo, t);
      // dévoilement : une notion s'allume (début / fin d'objectif, affaire réglée, saison) ; elle gigote et s'annonce
      const pls = prochaineLuneDeSang(horloge.jour);
      for (const r of dev.verifier({ compteurs: compteursDus(jeu.age, jeu.stocks, map.fiches.map((f) => f.ressource)), objDebut: jeu.objDebut, objFin: jeu.objFin, evenementsFaits: jeu.evenementsFaits.filter((x) => !evtOuverts.has(x)), saison: saisonDu(horloge.jour), joursAvantLuneSang: pls === null ? null : pls - horloge.jour, attaquesApparues: Object.entries(jeu.attaquesEcrites ?? {}).filter(([, v]) => v === -1).map(([k]) => k) })) {
        if (!r.sans_allumage) cibles.pousser(r.cibles ?? [], 10);
        astuces.ajouterNotions((r.astuces ?? []).map((a) => ({ ...a, cibles: r.sans_allumage ? [] : r.cibles ?? [] })));
        // C191 : fenêtre d'explication critique (influence en mission 2), jeu en pause jusqu'à « Compris »
        if (r.fenetre) fenetresEnAttente.push(r.fenetre);
        reglerLunes();
      }
      // une fenêtre d'explication attend que l'annonce de l'objectif soit posée (l'objectif d'abord, puis la fenêtre)
      if (fenetresEnAttente.length && evenement && !evenement.ouvert && !objectif?.annonceEnCours && !objectif?.enFete()) { // D300 : après la fête
        const fe = fenetresEnAttente.shift()!;
        horloge.bloquer("explication", true);
        const schema = fe.schema === "peur_explication" ? schemaPeur((fe as { schema_contenu?: SchemaPeur }).schema_contenu) : fe.schema === "jauges_influence" ? fiolesInfluence(jeu.influence) : fe.schema === "influence_paliers" ? fiolesInfluence(jeu.influence, true) : fe.schema === "calendrier" ? schemaCalendrier() : "";
        evenement.explication({ sur: fe.sur, titre: tr(fe.titre), texte: tr(fe.texte), bouton: fe.bouton ? tr(fe.bouton) : undefined, illustration: fe.illustration }, schema, () => horloge.bloquer("explication", false));
        // C446 (maquette v4, Thomas 10 h 35 : « la partie droite est un peu chargée ») : la jauge passe à gauche, sous le
        // titre et au-dessus du texte ; la colonne de droite ne garde que les deux listes
        if (fe.schema === "peur_explication") {
          const jg = document.querySelector(".evt .expl .schema .jgpeur"), txt = document.querySelector(".evt .expl .txt");
          if (jg && txt) {
            const h = txt.querySelector("h1");
            if (h) h.after(jg);
            else txt.prepend(jg);
            (jg as HTMLElement).style.margin = "8px 0 10px";
          }
        }
      }
      dev.appliquer(dt);
      // C153 (Thomas, 2026-12-18) : la première case des landes maudites découverte s'explique
      if (landesVuesJeu !== jeu) { landesVuesJeu = jeu; landesVues = map.fiches.some((f) => f.biome === "landes" && !map.hidden.has(f.id)); }
      if (!landesVues && map.fiches.some((f) => f.biome === "landes" && !map.hidden.has(f.id))) {
        landesVues = true;
        astuces.ajouterNotions([{ titre: tr("Les landes maudites"), texte: tr("Rien n'y pousse et les morts y rôdent. Ne vous y aventurez pas sans raison."), cibles: [] }]);
      }
      // victoire : la caméra montre d'abord ce qu'on a trouvé (la tour de Malbuisson), puis la fenêtre arrive
      // (Thomas, 2026-12-18 14 h 48 : « le pop-up de victoire arrive assez vite »)
      if (jeu.objectif >= OBJECTIFS.length && !jeu.victoire && !finDePartie && victoireA === 0) {
        victoireA = performance.now() + 4000;
        const tour = SC.lieu_final ? caseElement({ el: "tour", x: SC.lieu_final.x, y: SC.lieu_final.y } as ElementCarte) : null;
        if (tour !== null && OBJECTIFS[OBJECTIFS.length - 1].id === "final" && !(SC.id in FINAL)) {
          const f = map.fiches[tour];
          // C176 : la case de la tour se découvre si elle était encore sous la brume
          if (map.hidden.has(tour)) map.setHidden(tour, false);
          cam.focus(f.x, f.y, 3);
        }
      }
      if (jeu.objectif >= OBJECTIFS.length && !jeu.victoire && !finDePartie && victoireA > 0 && performance.now() >= victoireA && fondNoire <= 0) {
        victoireA = 0;
        jeu.victoire = true;
        finDePartie = true;
        const suivante = jeu.mode === "campagne" ? missionSuivante(jeu.mission) : 0;
        // C242 (Thomas, 2026-12-19 13 h 44) : après une victoire, « Continuer » mène à la mission suivante, même après avoir quitté
        if (suivante) localStorage.setItem("dm_suite", String(suivante));
        if (jeu.mode === "campagne") {
          // la campagne 2 garde sa propre avancée, mission par mission (D326) : « dm_campagne » ouvre la première et les parties libres
          if (chapitreDe(jeu.mission).campagne === 2) noterGagneeC2(jeu.mission);
          else localStorage.setItem("dm_campagne", String(Math.max(Number(localStorage.getItem("dm_campagne") ?? 0), jeu.mission)));
        }
        son.muette = true;
        son.jouer("victoire", 0.5);
        const et = etoilesFin(horloge.jour - jeu.debutPartie, jeu.peur, jeu.mortsEtoiles, Object.keys(jeu.impatience ?? {}).length, joursReference(jeu.mode ?? "campagne", jeu.mission ?? 1, OBJECTIFS.map((o) => o.id)));
        stats.track("partie_fin", { ...etatStats(), ...noterPartie(true), issue: "victoire", etoiles: et });
        void stats.flush();
        const meilleures = (PREFS.lire("etoiles", {}) as Record<string, number>);
        const dejaGagne = SC.id in meilleures;
        meilleures[SC.id] = Math.max(meilleures[SC.id] ?? 0, et);
        PREFS.ecrire("etoiles", meilleures);
        compterSucces(true, null, dejaGagne, et);
        menu?.ouvrirVictoire(horloge.jour, et, {
          // fin en accroche, écrite par mission (champ fin_texte, Thomas, 2026-12-19 12 h 22)
          texte: SC.fin_texte ? tr(SC.fin_texte) : undefined,
          // gravure de fin (s02 rév. 33, s03 rév. 11) ; sans fichier, rien
          gravure: SC.fin_gravure ? gravureUrl(SC.fin_gravure) || undefined : undefined,
          suivante: suivante ? () => nouvellePartie("campagne", suivante) : undefined,
          morts: jeu.mortsMission,
          reference: joursReference(jeu.mode ?? "campagne", jeu.mission ?? 1, OBJECTIFS.map((o) => o.id)),
        });
      }
      if (!finDePartie) {
        relever(jeu.releves, jeu, horloge.jour - jeu.debutPartie, dt);
        noterFaits(jeu.faits, horloge.jour - jeu.debutPartie, horloge.jour, () => ({
          terres: [...map.statuts.values()].filter((x) => x === "possede").length,
          tombees: (jeu.perdues ?? []).length + (jeu.reprises ?? []).length,
          nourriture: jeu.stocks.nourriture, production: jeu.production().nourriture, consommation: jeu.consommation().nourriture,
        }));
      }
      // sons des changements d'état : chantier lancé, famine, paliers de Peur, influence
      {
        const n = jeu.chantiers.length;
        if (n > sonEtat.chantiers) son.jouer("chantier_lance");
        // C402 (Thomas, 2026-12-20 19 h 05) : le flocon vient avec une notification qui l'explique
        const froid = dev.etat("hiver") === "cache" ? new Set<string>() : jeu.manqueHiver();
        for (const r of froid) if (!sonEtat.hiver.has(r)) journal.ajouter("hiver", tr("L'hiver approche"), tr(r === "bois" ? "Pas assez de bois jusqu'à fin février." : "Pas assez de nourriture jusqu'à fin février."));
        sonEtat.hiver = froid;
        const fam = jeu.famine();
        if (fam && !sonEtat.famine) {
          son.jouer("alerte");
          journal.ajouter("alerte", tr(jeu.stocks.nourriture > 0 ? "Disette" : "Famine"), tr(jeu.stocks.nourriture > 0 ? "Nourriture insuffisante le mois prochain." : "Vos habitants meurent de faim."));
        }
        const palier = [50, 70, 90].filter((x) => jeu.peur >= x).length;
        if (dev.actif("peur") && palier !== sonEtat.palier) son.jouer(palier > sonEtat.palier ? "peur_monte" : "peur_descend");
        const inf = `${Math.round(jeu.influence.aristocrates)}/${Math.round(jeu.influence.miliciens)}/${Math.round(jeu.influence.clerge)}`;
        if (sonEtat.influence && inf !== sonEtat.influence && dev.actif("influence")) son.jouer("influence", 0.7);
        sonEtat = { ...sonEtat, chantiers: n, famine: fam, palier, influence: inf };
      }
      ressources.maj();
      majDangers();
      ressources.apercu(radial?.prixOuvert() ?? null);
      // morts de faim : animation sur la population
      // C378 (Thomas, 2026-12-20 16 h 07) : voir la Peur baisser : un crâne « −N » vert monte au-dessus de la case
      for (const r of (jeu.peurRecul ??= []).splice(0)) {
        const f = map.fiches[r.tuile];
        if (f && dev.actif("peur")) map.gains.push({ picto: "crane", quantite: -r.v, t0: performance.now() / 1000, x: f.x, y: f.y });
      }
      for (const n of (jeu.terresAnnonces ??= []).splice(0)) {
        journal.ajouter("info", tr("Terres ouvertes"), tr("La Peur recule.").replace("{n}", String(n)));
      }
      for (const b of jeu.bilans.splice(0)) {
        ressources.morts(b.morts);
        if (b.morts > 0) { jeu.mortsAlerte += b.morts; jeu.mortsMission += b.morts; jeu.compterMorts("froid", b.froid ?? 0, horloge.jour); jeu.compterMorts("faim", b.morts - (b.froid ?? 0), horloge.jour); son.jouer("mort_villageois"); }
        if (b.froid) { jeu.froidMorts = b.froid; jeu.froidJusqua = horloge.jour + 30; }
        // C363 (Thomas, 2026-12-20 10 h 45) : une notification à chaque arrivée d'habitants ; une seule quand les Maisons sont pleines
        // C370 (Thomas, 2026-12-20 15 h 35) : un petit pion, comme celui du widget, monte au-dessus de la citadelle
        if (b.arrivees && map.citadelle >= 0) {
          const fc = map.fiches[map.citadelle];
          if (fc) map.gains.push({ picto: PICTO_STOCK.population, quantite: b.arrivees, t0: performance.now() / 1000, x: fc.x, y: fc.y });
        }
        // C541 (Thomas, 2026-12-21 22 h 57 : « il y en a trop et des trop longues ») : plus de notification à chaque arrivée
        if (b.plein && !jeu.pleinSignale) { jeu.pleinSignale = true; journal.ajouter("info", tr("Maisons pleines"), tr(jeu.mode === "libre" || (jeu.mission ?? 1) > 1 ? "Les nouveaux venus dormiront dehors : bâtissez des Maisons." : "Bâtissez des Maisons pour accueillir du monde.")); }
        if (!b.plein) jeu.pleinSignale = false;
        if (b.departs) { jeu.compterDeparts("terreur", b.departs, horloge.jour); journal.ajouter("alerte", tr("Des familles fuient la citadelle"), tr("La Terreur fait fuir des habitants."), "fuite"); }
        // AUDIT (30/12) : les morts de faim s'écrivent aussi, comme celles du froid
        const faim = b.morts - (b.froid ?? 0);
        if (faim > 0) journal.ajouter("alerte", tr("Morts de faim"), tr(faim > 1 ? "{n} habitants morts de faim ce mois-ci." : "Un habitant est mort de faim ce mois-ci.").replace("{n}", String(faim)));
        if (b.froid) journal.ajouter("alerte", tr("Morts de froid"), tr("{n} sans-abri morts de froid.").replace("{n}", String(b.froid)));
        // audit D42 (Thomas, 2026-12-24) : une alerte nette quand une faction atteint 75 % (à 100 %, elle prend le pouvoir)
        if (dev.actif("influence")) for (const f of ["aristocrates", "miliciens", "clerge"] as const) {
          const v = jeu.influence[f], deja = (jeu.factionsAlertees ??= []).includes(f);
          if (v >= INFLUENCE_DECLIN.alerte && !deja) {
            jeu.factionsAlertees.push(f);
            son.jouer("alerte");
            journal.ajouter("alerte", tr(f === "aristocrates" ? "Les Aristocrates à 75 %" : f === "miliciens" ? "Les Miliciens à 75 %" : "Le Clergé à 75 %"), tr("À 100 %, la faction prend le pouvoir et la partie est perdue. Favorisez les deux autres pour la calmer."));
          } else if (v < INFLUENCE_DECLIN.alerte - 5 && deja) jeu.factionsAlertees = jeu.factionsAlertees.filter((x) => x !== f);
        }
      }
    }
    for (const c of jeu.chantiers) {
      if (c.type === "escouade") rangDuPicto(rangDe(jeu.rangMilitaire));
      const [sx, sy] = posJauge(c);
      // D255 : un chantier d'une région isolée n'avance plus (C491) : signe de pause fixe et la raison
      const isole = (jeu.isolees ?? []).includes(c.tuile);
      const attaque = !isole && CHANTIER_ARRETABLE.has(c.type) && regionsAttaquees().has(c.tuile);
      jauge(c, pictoChantier(c.tuile, c), sx, sy, jeu.progres(c, horloge.jour), horloge.jour, t, !isole && !attaque && (horloge.enPause || jeu.enAttente(c, horloge.jour)), isole ? tr("En pause : région isolée") : attaque ? tr("En pause : région attaquée") : undefined);
    }
    // cases attaquées : pause de production et compte à rebours avant la perte ; bâtiments en feu : jours avant destruction
    for (const id of jeu.contestees ?? []) {
      if (map.hidden.has(id)) continue;
      const [sx, sy] = map.centreEcran(id, cam);
      const niv = jeu.batiments.get(id)?.niveau ?? 0;
      const tot = SIEGE_PERTE + SIEGE_PAR_NIVEAU * niv, fait = jeu.siege?.[id] ?? 0;
      jauge({ type: "ennemi" } as unknown as Chantier, "epees", sx, sy, Math.min(1, fait / tot), horloge.jour, t, horloge.enPause || jeu.escouades.some((e) => e.tuile === id && e.vers === undefined));
    }
    dessinerEcus(ctx);
    for (const [k, f] of Object.entries(jeu.feux ?? {})) {
      const id = Number(k);
      if (map.hidden.has(id)) continue;
      const [sx, sy] = map.centreEcran(id, cam);
      // C489 (Thomas, 2026-12-21 18 h 45 : « le feu… j'ai le picto maison ») : la jauge du feu montre une torche
      jauge({ type: "feu" } as unknown as Chantier, "incendie", sx, sy, Math.min(1, (horloge.jour - f.debut) / f.duree), horloge.jour, t, horloge.enPause);
    }
    // corruption en cours : petit cadran violet de 0 à 100 sous la case (jamais sous les nuages)
    for (const [k, v] of Object.entries(jeu.bataille.corruption)) {
      const id = Number(k);
      // C580 : jamais sans la bande qui annexe
      if (v <= 0 || v >= 100 || map.hidden.has(id) || !jeu.bataille.enAnnexion(id)) continue;
      const [sx, sy] = map.centreEcran(id, cam);
      if ((jeu.contestees ?? []).includes(id)) continue;
      jauge({ type: "ennemi" } as unknown as Chantier, "epees", sx, sy, v / 100, horloge.jour, t, horloge.enPause);
    }
    dessinerAbimees(ctx, t);
    dessinerLieux(ctx);
    if (jeu.piste && OBJECTIFS[jeu.objectif]?.id === jeu.piste.objectif) dessinerPiste(ctx, Object.entries(jeu.piste.pas).map(([r, pas]) => { const [x, y] = map.centreEcran(Number(r), cam), q = trace(pas); return { x, y, texte: tr(TEXTES_PISTE[q][0]), fraiche: q === "fraiche" }; }));
    dessinerFuyards(t);
    dessinerAuxPonts(t);
    dessinerMalades(t);
    dessinerCorvaux(t);
    racine.dessiner(ctx, t);
    seigle.dessiner(ctx, t);
    village.dessiner(ctx);
    lepreux.dessiner(ctx, t);
    for (const s of secretsATrouver()) dessinerSecret(ctx, posSecret(map.centreEcran(s.region, cam), cam.zoom), t);
    dessinerAlerte(ctx, t);
    dessinerDeuil(ctx, t);
    dessinerAgePret(ctx, t);
    dessinerSurprises(ctx);
    montrerRefus(ctx);
  }
  if (imageMesuree) mesurePerf.dessin(performance.now() - t * 1000);
  requestAnimationFrame(draw);
}

/**
 * Bouton de centrage : la vue glisse sur le territoire possédé (la citadelle au départ), au zoom qui le montre en
 * entier sans trop sortir du cadre (au départ, on voit par exemple le coin inférieur gauche en gros plan).
 */
/** Éclaireur (C137) : la plus proche case de ce type ; déjà visible → refus et on la montre ; sinon il part la repérer. */
const PRIX_ECLAIREUR = { or: 3 };
/**
 * Un événement (gain « explore ») éclaire une case. Si une exploration y était lancée (éclaireur ou chantier
 * d'exploration, même en file d'attente), on l'annule et on rend son coût entier (Thomas, 2026-12-19 9 h 59,
 * règle générale pour tout gain « explore »).
 */
function revelerParGain(id: number): void {
  // Thomas (2026-12-23) : une case grisée est une limite du chapitre, aucun gain ne l'ouvre
  if (map.grises.has(id)) return;
  const c = jeu.chantiers.find((x) => x.tuile === id && x.type === "decouverte");
  if (c) {
    jeu.annuler(c, horloge.jour);
    son.jouer("chantier_annule");
    toast(tr("Exploration annulée, coût rendu."));
  }
  map.setHidden(id, false);
  // C275 : une contrée fermée que le scénario dévoile s'ouvre (tour de Malbuisson, région 6 fermée en mission 1)
  map.ouvrirFermee(id);
}

/** Région que l'Éclaireur montrerait pour cette ressource (le robot d'essai lit la même : jamais un deuxième calcul à côté). */
function cibleEclaireur(k: string): number | null {
  // D414 (Thomas, 31/12 : « la cellule la plus proche du territoire, pas de la citadelle ») : la distance se compte en
  // régions jusqu'à la plus proche de nos terres, puis à vol d'oiseau jusqu'à son centre
  const terres = [map.citadelle, ...[...map.statuts].filter(([, s]) => s === "possede").map(([id]) => id)];
  // nombre de régions à traverser depuis nos terres (à pied ou par un pont)
  const pas = new Map<number, number>(terres.map((t) => [t, 0]));
  for (let file = [...terres]; file.length; ) {
    const a = file.shift()!;
    for (const v of map.voisinsAPied(a, false)) if (!pas.has(v)) { pas.set(v, pas.get(a)! + 1); file.push(v); }
  }
  const distTerres = (f: { id: number; x: number; y: number }): number => {
    let vol = Infinity;
    for (const o of terres) { const fo = map.fiches[o]; if (fo) vol = Math.min(vol, Math.hypot(f.x - fo.x, f.y - fo.y)); }
    return (pas.get(f.id) ?? 99) * 1e5 + vol;
  };
  let meilleure: number | null = null, dMin = Infinity;
  for (const f of map.fiches) {
    if (!f.ressource || !CASES_DE[k].cases.includes(f.ressource) || jeu.batiments.has(f.id) || f.id === map.citadelle || map.fermees.has(f.id)) continue;
    const d = distTerres(f);
    if (d < dMin) { dMin = d; meilleure = f.id; }
  }
  return meilleure;
}

function envoyerEclaireur(k: string): void {
  const enRoute = new Set([...jeu.chantiers.filter((c) => c.type === "decouverte").map((c) => c.tuile), ...map.fouilles()]);
  const cit = map.fiches[map.citadelle];
  const meilleure = cibleEclaireur(k);
  // D261 : la ressource s'appelle « armes », mais la région cherchée est un gisement de fer
  const nom = tr(k === "fer" ? "Fer" : NOM_STOCK[k as Stock]).toLowerCase();
  if (meilleure === null) { toast(tr("Aucune région de {r} connue.").replace("{r}", nom)); return; }
  const f = map.fiches[meilleure];
  if (!map.hidden.has(meilleure) || enRoute.has(meilleure)) {
    toast(tr("Une région de {r} est déjà connue tout près.").replace("{r}", nom));
    // C352 (Thomas, 2026-12-20 10 h 25) : zoom sur la case, puis retour à la vue d'avant
    const avant = { x: cam.cx, y: cam.cy, z: cam.zoom };
    cam.focus(f.x, f.y, Math.max(cam.zoom, 2.2));
    setTimeout(() => cam.focus(avant.x, avant.y, avant.z), 2500);
    return;
  }
  // C215 (Thomas, 2026-12-19 11 h 07) : la longue-vue fouille d'abord la brume, le temps revient à ×1, puis la case
  // est découverte d'un coup, sans chantier ni jauge
  if (!jeu.payer(PRIX_ECLAIREUR, "Éclaireur")) return;
  horloge.vitesse = VITESSES[0];
  const cible = meilleure;
  // C352 (Thomas, 2026-12-20 10 h 25, rappel) : vue large pendant que la longue-vue fouille, zoom sur la case trouvée,
  // puis retour à la vue d'avant
  const avant = { x: cam.cx, y: cam.cy, z: cam.zoom };
  map.lancerLongueVue(cible, () => {
    revelerParGain(cible);
    cam.focus(f.x, f.y, Math.max(avant.z, 2.2));
    setTimeout(() => cam.focus(avant.x, avant.y, avant.z), 2800);
  });
  cam.focus((cit.x + f.x) / 2, (cit.y + f.y) / 2, Math.min(cam.zoom, 1.1));
}

/**
 * D135 (Thomas, 2026-12-26 : chapitre 3, « je n'arrive pas à retrouver la horde à tuer pour l'étape 7. Elle a
 * disparu ») : la bande qu'un objectif demande d'abattre, restée 12 jours immobile hors de vue, sort sur une région libre
 * qui touche nos terres, où le chevron la suit. Elle garde son but.
 */
const HORDE_CACHEE_JOURS = 12;
function hordeIntrouvable(): void {
  const m = mesureEnCours() as { type?: string; attaque?: string } | undefined;
  const att = m?.type === "attaque_detruite" ? m.attaque : undefined;
  const b = att ? jeu.bataille.bandes.find((x) => x.pv > 0 && x.id === jeu.bandesEcrites?.[att]) : undefined;
  if (!b || carteCible().bande(att!) !== undefined || (b.vers !== undefined && b.vers !== b.tuile)) { jeu.hordeCachee = undefined; return; }
  const h = jeu.hordeCachee;
  if (!h || h[0] !== b.id || h[1] !== b.tuile) { jeu.hordeCachee = [b.id, b.tuile, horloge.jour]; return; }
  if (horloge.jour - h[2] < HORDE_CACHEE_JOURS) return;
  const occupees = new Set(jeu.bataille.bandes.filter((x) => x.pv > 0 && x !== b).map((x) => x.tuile));
  const bord = [...map.statuts].filter(([, s]) => s === "possede").flatMap(([id]) => map.voisinsTerre(id))
    .filter((id) => map.statuts.get(id) !== "possede" && !map.fermees.has(id) && !map.caseDEau(id) && !occupees.has(id) && id !== map.citadelle);
  if (!bord.length) return;
  const f = map.fiches[b.tuile];
  const d = (id: number) => Math.hypot(map.fiches[id].x - f.x, map.fiches[id].y - f.y);
  b.tuile = bord.sort((x, y) => d(x) - d(y))[0];
  b.vers = undefined; b.depart = undefined; b.arrivee = undefined; b.dort = false;
  jeu.hordeCachee = undefined;
}
/** D138 : escouade hors de nos frontières pendant un mois d'hiver (elle coûte du bois et plus de nourriture). */
/**
 * D262 (Thomas, 28/12 : voir ce que consomment les troupes, un rythme par ressource, pile fixe à côté de l'étendard) :
 * le prélèvement reste fait le 1er du mois ; l'écran l'étale sur le mois, chaque escouade avec ses propres chiffres : or
 * le 1er, nourriture les 5, 15 et 25, bois les 10 et 20 (dehors l'hiver). Chiffre en rouge hors de nos frontières. Une
 * arme s'affiche à côté de la mêlée quand un combat en prend.
 */
const consoEsc = new Map<number, { r: string; n: number; rouge: boolean; t0: number }[]>();
let consoJour = -1;
const armesVues = new WeakSet<object>();
const consoMelee: { tuile: number; n: number; t0: number }[] = [];
function consoEscouades(maintenant: number): void {
  const j = Math.floor(horloge.jour);
  if (consoJour < 0 || j < consoJour || j - consoJour > 2) consoJour = j - 1;
  while (consoJour < j) {
    consoJour++;
    const d = (((consoJour % JOURS_MOIS) + JOURS_MOIS) % JOURS_MOIS) + 1;
    const u = ENTRETIEN_ESCOUADE[Math.min(2, Math.max(0, jeu.rangMilitaire))];
    for (const e of jeu.escouades) {
      if (e.mort) continue;
      const dehors = !!Jeu.horsFrontieres?.(e.vers ?? e.tuile);
      const hiver = dehors && !jeu.sansHiver && moisHiver(jeu.moisEnCours);
      const nour = (u.nourriture ?? 0) + (dehors ? DEHORS_ESCOUADE.nourriture : 0) + (hiver ? HIVER_DEHORS.nourriture : 0);
      const bois = hiver ? HIVER_DEHORS.bois : 0;
      const ev: [string, number][] = [];
      if (d === 1 && u.or) ev.push(["or", u.or]);
      const k = [5, 15, 25].indexOf(d);
      if (k >= 0) { const n = Math.floor(nour / 3) + (k < nour % 3 ? 1 : 0); if (n) ev.push(["nourriture", n]); }
      const m = [10, 20].indexOf(d);
      if (m >= 0) { const n = Math.floor(bois / 2) + (m < bois % 2 ? 1 : 0); if (n) ev.push(["bois", n]); }
      if (!ev.length) continue;
      const l = (consoEsc.get(e.id) ?? []).filter((c) => maintenant - c.t0 < 1.5);
      for (const [r, n] of ev) l.push({ r, n, rouge: dehors && r !== "or", t0: maintenant });
      consoEsc.set(e.id, l);
    }
  }
  for (const c of jeu.bataille.combats) if (c.armes && !armesVues.has(c)) { armesVues.add(c); consoMelee.push({ tuile: c.tuile, n: c.armes, t0: maintenant }); }
  while (consoMelee.length && maintenant - consoMelee[0].t0 > 1.5) consoMelee.shift();
  map.consoCombats = consoMelee.filter((c) => map.fiches[c.tuile]).map((c) => ({ x: map.fiches[c.tuile].x, y: map.fiches[c.tuile].y, n: c.n, age: maintenant - c.t0 }));
}
function consoVue(id: number, maintenant: number): { r: string; n: number; rouge: boolean; age: number }[] | undefined {
  const l = consoEsc.get(id);
  return l?.filter((c) => maintenant - c.t0 < 1.5).map((c) => ({ r: c.r, n: c.n, rouge: c.rouge, age: maintenant - c.t0 }));
}

function froidDehors(e: { tuile: number; vers?: number }): boolean {
  return !jeu.sansHiver && moisHiver(jeu.moisEnCours) && map.statuts.get(e.vers ?? e.tuile) !== "possede";
}
/** D91 : hors gel, aucune bande sur un lac ni en marche vers un lac. */
function horsDuLac(bandes: Bande[]): void {
  for (const b of bandes) {
    if (b.vers !== undefined && b.vers !== b.tuile && map.caseDEau(b.vers)) { b.vers = undefined; b.depart = undefined; b.arrivee = undefined; }
    if (!map.caseDEau(b.tuile)) continue;
    const f = map.fiches[b.tuile];
    const rives = map.voisinsAPied(b.tuile, false).filter((j) => !map.fermees.has(j) && !map.caseDEau(j));
    if (!rives.length) continue;
    const d = (j: number) => Math.hypot(map.fiches[j].x - f.x, map.fiches[j].y - f.y);
    b.tuile = rives.sort((x, y) => d(x) - d(y))[0];
    b.vers = undefined; b.depart = undefined; b.arrivee = undefined;
  }
}

function centrer(): void {
  const z = map.zonePossedee() ?? map.zoneDecouverte();
  if (!z) return cam.reset();
  const w = z.x1 - z.x0 + 1;
  const h = z.y1 - z.y0 + 1;
  const zoom = Math.min(3, MW / (w * 2.2), MH / (h * 2.4));
  cam.focus((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2 - (h * 0.1), zoom);
}

/** État de l'économie pour la barre du bas et le menu économique. */
function etatEco(): EtatEco {
  // D463 : sur téléphone, une case « non débloquée » disparaît ; l'âge suffit, sans attendre la première région de cette ressource
  const debloque = new Set<Stock>([...STOCKS.filter((k) => AGE_STOCK[k] <= 1), ...compteursDus(jeu.age, jeu.stocks, map.fiches.map((f) => f.ressource))]);
  const batiments = Object.fromEntries(STOCKS.map((k) => [k, [] as { nom: string; niveaux: number[] }[]])) as EtatEco["batiments"];
  const ajoute = (k: Stock, nom: string, n: number) => {
    let b = batiments[k].find((x) => x.nom === nom);
    if (!b) batiments[k].push((b = { nom, niveaux: [0, 0, 0, 0, 0, 0] }));
    if (n > 0) b.niveaux[n]++;
  };
  for (const [id, st] of map.statuts) {
    if (st !== "possede") continue;
    const r = map.fiches[id].ressource;
    const b = r ? BATIMENT_RESSOURCE[r] : undefined;
    if (!b?.produit) continue;
    debloque.add(b.produit);
    ajoute(b.produit, tr(b.nom), jeu.batiments.get(id)?.niveau ?? 0);
  }
  // Campagne 2 : une réserve reçue au départ se voit, même sans son bâtiment (les briques de la maison de soins)
  // D241 : une partie libre qui commence à l'Âge IV montre toutes ses réserves, même vides (le fer vient des champs de bataille)
  const avancee = jeu.mode === "libre" && ((SC as { age_depart?: number }).age_depart ?? 1) >= 4;
  if (jeu.mission > MISSIONS.length || jeu.mode === "libre") for (const k of STOCKS) if ((avancee || (jeu.stocks[k] ?? 0) >= 1) && AGE_STOCK[k] <= jeu.age) debloque.add(k);
  if (jeu.base.maisons) {
    ajoute("population", tr(MAISONS.nom), jeu.base.maisons);
    // les maisons rapportent aussi de l'or (loyers et impôt des habitants)
    ajoute("or", tr(MAISONS.nom), jeu.base.maisons);
  }
  const capacite = Object.fromEntries(STOCKS.map((k) => [k, jeu.capacite(k)])) as Record<Stock, number>;
  // ce qui consomme chaque mois (prévu), puis tout ce qui est sorti sur 12 mois
  const conso = jeu.consommation();
  const chaqueMois = Object.fromEntries(STOCKS.map((k) => [k, [] as { poste: string; v: number }[]])) as EtatEco["chaqueMois"];
  // C591 : la nourriture des escouades et leur solde à part
  const ent = jeu.entretien();
  const repas = conso.nourriture - (ent.nourriture ?? 0);
  if (repas > 0) chaqueMois.nourriture.push({ poste: "Repas des habitants", v: repas });
  if (ent.nourriture) chaqueMois.nourriture.push({ poste: "Nourriture des escouades", v: ent.nourriture });
  if (ent.or) chaqueMois.or.push({ poste: "Solde des escouades", v: ent.or });
  chaqueMois.bois.push({ poste: "Feux de la citadelle", v: BOIS_CITADELLE });
  if (conso.bois > BOIS_CITADELLE) chaqueMois.bois.push({ poste: "Feux des maisons", v: conso.bois - BOIS_CITADELLE });
  const nomBat = (id: string) => Object.values(BATIMENT_RESSOURCE).find((b) => b.id === id)?.nom ?? id;
  const pb = jeu.productionParBatiment();
  const parBatiment = Object.fromEntries(STOCKS.map((k) => [k, pb[k].map((x) => ({ ...x, nom: nomBat(x.id) }))])) as NonNullable<EtatEco["parBatiment"]>;
  // D402 (Thomas, 31/12) : jeu.bilans est vidé à chaque image, ces chiffres restaient donc à zéro ; on lit les morts datés
  const sante = { malades: jeu.maladie ? maladie.malades() : 0, morts: bilanMorts(jeu.mortsRecentes ?? [], jeu.causesMorts ?? {}, horloge.jour), departs: bilanDeparts(jeu.departsRecents ?? [], jeu.departsTotal ?? 0, horloge.jour) };
  // Thomas (2026-12-23, mission 3 : « trop de ressources en bas à droite », après C512) : en campagne, une ressource
  // absente de la carte et sans stock ne prend pas de place dans la barre
  // D315 : une ressource que l'âge ne permet pas encore d'exploiter reste masquée tant qu'on n'en a aucune
  const absentes = new Set(STOCKS.filter((k) => AGE_STOCK[k] > jeu.age || ((jeu.stocks[k] ?? 0) < 1 && !surLaCarte(k) && !debloque.has(k))));
  return { malus: jeu.malusProduction(), alertes: alertesReserves(), absentes, stocks: jeu.stocks, hiver: dev.etat("hiver") === "cache" ? new Set() : jeu.manqueHiver(), logement: jeu.logement(), sources: jeu.sources(), capacite, historique: jeu.historique, debloque, production: jeu.production(), consommation: conso, batiments, moisActuel: moisDu(horloge.jour), chaqueMois, depenses: jeu.depensesAn(), maisons: jeu.base.maisons, sante, parBatiment };
}

/** La citadelle est posée dès le début de la partie (niveau 1, elle rapporte de l'or). */
/** Défense d'une case colonisée selon le niveau de son bâtiment (chiffres d'exemple ; la citadelle a ses murs, bien plus forts). */
function defenseCase(niveau: number): number {
  return 30 + 40 * niveau;
}

// ---------------------------------------------------------------- combat (fil troupes, 2026-12-16)
let dejaPleine = false;
let moisApparition = -1;
const fantomes = new Map<string, number>();
/** C535 : part du chemin d'une marche (centre à centre) où il passe sur la case d'arrivée. */
const entreesCache = new Map<string, number>();
function fractionEntree(de: number, vers: number): number {
  const k = de + "-" + vers + (map.gele ? "g" : "");
  const c = entreesCache.get(k);
  if (c !== undefined) return c;
  const [x0, y0] = map.terreProche(map.fiches[de].x, map.fiches[de].y + 6, de);
  const [x1, y1] = map.terreProche(map.fiches[vers].x, map.fiches[vers].y + 6, vers);
  const ch = map.chemin(x0, y0, x1, y1, de, vers);
  let u = 0.5;
  for (let t = 0; t <= 1; t += 0.02) {
    const [x, y] = map.pointSur(ch, t);
    if (map.regionAt(x, y) === vers) { u = t; break; }
  }
  u = Math.min(0.9, Math.max(0.1, u));
  if (ch.pts.length > 2) entreesCache.set(k, u); // un chemin pas encore calculé (budget) se redemande plus tard
  return u;
}
const graphe = {
  // les ennemis ne traversent pas les lacs (Thomas, 2026-12-17 20 h 23 : seuls nos soldats ont des barques)
  // C365 : ni sur les contrées fermées de la mission
  // C471 : l'hiver, les lacs gelés se traversent à pied, pour eux comme pour nous (jamais les fleuves)
  voisins: (id: number) => map.voisinsAPied(id, false).filter((j) => !map.fermees.has(j)),
  possede: (id: number) => map.statuts.get(id) === "possede",
  isolee: (id: number) => (jeu.isolees ?? []).includes(id),
  distance: (a: number, b: number) => Math.hypot(map.fiches[a].x - map.fiches[b].x, map.fiches[a].y - map.fiches[b].y),
  entree: (de: number, vers: number) => fractionEntree(de, vers),
  eau: (id: number) => map.caseDEau(id),
  get citadelle() {
    return map.citadelle;
  },
  // Défenses (palissade) : la corruption avance deux fois moins vite sur tes cases (note troupes §1)
  get remparts() {
    return arbre?.acquis.has("remparts1") ? 0.5 : 1;
  },
  // toute case colonisée résiste à un siège, d'autant plus que son bâtiment est haut (Thomas, 2026-12-17)
  defenseMax: (id: number) => defenseCase(jeu.batiments.get(id)?.niveau ?? 0),
  cachee: (id: number) => map.hidden.has(id),
  // l'escouade en marche touche-t-elle la bande, telles qu'elles sont dessinées ? Rend la case du combat : celle où se
  // trouve l'escouade, sinon celle de la bande
  contact: (e: { id: number }, b: Bande): number | null => {
    const q = derniereE.get(b.id);
    if (!q) return null;
    const p = positions().get(e.id);
    if (!p || Math.hypot(p.x - q[0], p.y - q[1]) > CONTACT_TROUPES) return null;
    const ici = map.regionAt(p.x, p.y);
    // D166 (Thomas, 2026-12-26 17 h 54 : « nos troupes se sont croisées et pourtant le combat s'est téléporté sur la case
    // du dessous ») : la mêlée se fait là où l'on voit les deux troupes se toucher, dans une région de l'une ou de l'autre ;
    // avant, un contact dans la région de l'escouade renvoyait le combat sur la case de la bande, même dessinée ailleurs
    const es = jeu.escouades.find((x) => x.id === e.id);
    const siennes = [b.tuile, b.vers, es?.tuile, es?.vers];
    if (ici !== null && ici !== undefined && !map.caseDEau(ici) && siennes.includes(ici)) return ici;
    // région traversée qui n'est ni un départ ni une arrivée : la mêlée se fait quand même là où ils se touchent
    if (ici !== null && ici !== undefined && !map.caseDEau(ici) && !map.fermees.has(ici)) return ici;
    const sienne = map.regionAt(q[0], q[1]);
    if (sienne !== null && sienne !== undefined && !map.caseDEau(sienne)) return sienne;
    return es && !map.caseDEau(es.tuile) ? es.tuile : b.tuile;
  },
};
/** Distance (unités de carte) sous laquelle une escouade en marche et une bande se battent. */
const CONTACT_TROUPES = 45;

/** Une case d'où surgit une bande : à 2 ou 3 cases du territoire, de préférence dans la brume. */
/** Distance par la terre (et les ponts) de chaque case à nos terres (0 = à nous). */
function distanceANous(): Map<number, number> {
  const dist = new Map<number, number>();
  const file: number[] = [];
  for (const [id, s] of map.statuts) if (s === "possede") { dist.set(id, 0); file.push(id); }
  while (file.length) {
    const a = file.shift()!;
    for (const v of map.voisinsTerre(a)) if (!dist.has(v) && map.fiches[v]?.biome !== "lac") { dist.set(v, dist.get(a)! + 1); file.push(v); }
  }
  return dist;
}
/**
 * C564 : une bande qui compte dans la limite des sorties au hasard : éveillée, pas coincée (C549) et à 4 cases au plus
 * de nos terres. Une bande endormie ou perdue au loin ne bloque plus la place unique.
 */
function bandeMenace(b: Bande): boolean {
  if (b.dort || (b.bloqueDepuis !== undefined && horloge.jour - b.bloqueDepuis >= 3)) return false;
  const d = distanceANous();
  return Math.min(d.get(b.tuile) ?? 99, b.vers !== undefined ? d.get(b.vers) ?? 99 : 99) <= 4;
}
/** C564 : jours sans contact au-delà desquels une petite bande sort près de nos terres (hors paix et « tenir »). */
const CONTACT_MAX = 45;
/**
 * D147 (Thomas, 2026-12-26 14 h 43 : « un peu plus de troupes ennemis avant la lune noir dans le scénario 5 ») : champ
 * de scénario « contact_jours ». La petite bande de garantirContact annexait des régions en chemin et n'arrivait
 * presque jamais. Avec ce champ, elle marche droit sur nos terres, après ce nombre de jours sans ennemi.
 */
function contactJours(): number | null {
  const n = (SC as { contact_jours?: number }).contact_jours;
  return typeof n === "number" ? n : null;
}
/** D330 : une petite bande de contact reste à un crâne la première année d'une partie libre. */
function paix1An(): boolean {
  return (SC as { contact_des?: number }).contact_des !== undefined && horloge.jour < 360;
}
function garantirContact(paix: boolean): void {
  const B = jeu.bataille, d = distanceANous();
  const contact = B.bandes.some((b) => b.pv > 0 && !b.gardien && (d.get(b.tuile) ?? 99) <= 1);
  if (contact || paix) { jeu.dernierContact = horloge.jour; return; }
  jeu.dernierContact ??= horloge.jour;
  const ecoule = horloge.jour - jeu.dernierContact, direct = contactJours(), max = direct ?? CONTACT_MAX;
  if (!dev.actif("attaques") || silenceFinal() || ecoule < max / 2) return;
  if (jeu.mode === "campagne" && (jeu.mission ?? 1) <= 2) return;
  { const n = plafondBandes(); if (n !== null && B.bandes.filter((b) => b.pv > 0 && !b.gardien && bandeMenace(b)).length >= n) return; }
  // D95 : la petite bande sort d'une région corrompue, la plus proche de nos terres ; plus elle est loin, plus elle part
  // tôt (6 jours de marche par région), pour arriver vers CONTACT_MAX jours sans contact
  if (carteSaturee()) return;
  const avant = derniereApparition;
  const tuile = caseApparition();
  if (tuile === null) return;
  if (ecoule < max - 6 * Math.max(0, (d.get(tuile) ?? 1) - 1)) { derniereApparition = avant; return; }
  const nb = B.ajouterBande("morts", paix1An() ? 1 : plafonner(1 + (B.hasard() < 0.5 ? 1 : 0)), tuile, horloge.jour);
  nb.dort = false;
  // D95 : elle part d'une région corrompue parfois loin : elle marche vers nos terres
  nb.but = "territoire";
  if (direct !== null) { nb.butFixe = true; nb.hasard = true; nb.corrompt = false; }
  jeu.dernierContact = horloge.jour;
  jeu.attaques = (jeu.attaques ?? 0) + 1;
  jeu.premiereAttaque = true;
}
/**
 * Variateur « Les morts se relèvent » : à la pleine lune (ou à la lune de sang), chaque habitant mort depuis la dernière
 * revient en squelette, sur l'une de vos terres sans escouade ni ennemi. Une bande compte 18 squelettes au plus : le
 * reste attend la lune suivante.
 */
function releverMorts(): void {
  if (!jeu.regle("morts_relevent")) return;
  const n = Math.min(Math.floor(jeu.mortsMission - jeu.mortsReleves), MEMBRES_CRANES[5]);
  if (n <= 0 || carteSaturee()) return;
  const prises = new Set([...jeu.escouades.map((e) => e.tuile), ...jeu.bataille.bandes.map((b) => b.tuile)]);
  const l = [...map.statuts].filter(([id, s]) => s === "possede" && id !== map.citadelle && !map.caseDEau(id) && !prises.has(id)).map(([id]) => id).sort((a, b) => a - b);
  if (!l.length) return;
  const tuile = l[Math.floor(jeu.bataille.hasard() * l.length)];
  const cranes = Math.max(1, MEMBRES_CRANES.findIndex((m) => m >= n));
  const b = jeu.bataille.ajouterBande("morts", cranes, tuile, horloge.jour);
  // autant de squelettes que de morts, pas un de plus
  b.pv = b.pvMax = Math.max(1, Math.round((b.pvMax * n) / MEMBRES_CRANES[cranes]));
  b.but = "territoire";
  jeu.mortsReleves += n;
  jeu.attaques = (jeu.attaques ?? 0) + 1;
  jeu.premiereAttaque = true;
  const f = map.fiches[tuile];
  journal.ajouter("alerte", tr("Les morts se relèvent"), (n > 1 ? tr("{n} habitants perdus reviennent en squelettes sur vos terres.") : tr("Un habitant perdu revient en squelette sur vos terres.")).replace("{n}", String(n)));
  cam.focus(f.x, f.y, Math.max(cam.zoom, 1.6));
  son.jouer("alarme");
}
/**
 * D95 (Thomas, 2026-12-25 11 h 40 : « Retire la possibilité des monstres d'apparaître hors carte sauf si scénarisé. Ils
 * apparaissent dans les tuiles corrompues. ») : régions d'où une bande non écrite peut sortir : un foyer allumé, une
 * lande maudite, ou une région que la corruption a gagnée ; jamais une région à nous, fermée, d'eau ou déjà occupée.
 */
function casesCorrompues(): number[] {
  const B = jeu.bataille;
  const occupees = new Set(B.bandes.filter((b) => b.pv > 0).map((b) => b.tuile));
  const foyers = new Set(((jeu.foyers ?? []) as Foyer[]).filter((f) => !f.eteint).map((f) => f.tuile));
  return map.fiches.map((f) => f.id).filter((id) => id !== map.citadelle && map.statuts.get(id) !== "possede" && !map.fermees.has(id)
    && !map.caseDEau(id) && !occupees.has(id) && (foyers.has(id) || map.fiches[id].biome === "landes" || (B.corruption[id] ?? 0) > 0));
}
/** D446 : une bande ne sort pas d'une région où une autre se tient encore ; elle prend la plus proche, hors de vos terres. */
function sortieLibre(depart: number): number { return chercherSortie(depart) ?? depart; }
function chercherSortie(depart: number): number | undefined {
  const prise = (r: number): boolean => jeu.bataille.bandes.some((b) => b.pv > 0 && (b.tuile === r || b.vers === r));
  if (!prise(depart)) return depart;
  const vus = new Set([depart]);
  for (const r of vus) {
    if (vus.size > 14) break;
    for (const v of graphe.voisins(r)) if (!graphe.possede(v)) vus.add(v);
    if (r !== depart && !prise(r) && !jeu.escouades.some((e) => e.tuile === r)) return r;
  }
  return undefined;
}
function caseApparition(): number | null {
  const dist = new Map<number, number>();
  const file: number[] = [];
  for (const [id, s] of map.statuts) if (s === "possede") { dist.set(id, 0); file.push(id); }
  while (file.length) {
    const a = file.shift()!;
    // les ennemis ne traversent pas l'eau : on compte la distance par la terre et les ponts
    for (const v of map.voisinsTerre(a)) if (!dist.has(v) && map.fiches[v]?.biome !== "lac") { dist.set(v, dist.get(a)! + 1); file.push(v); }
  }
  // D95 : seulement depuis une région corrompue, la plus proche de nos terres d'abord ; aucune : pas de bande
  // C415 (Thomas, 2026-12-20 21 h 28 : « les monstres pop systématiquement sur la même tuile ») : jamais deux fois de suite au
  // même endroit quand il y a le choix
  let choix = casesCorrompues().filter((id) => dist.has(id));
  // une région corrompue déjà tenue par une bande : la nouvelle sort juste à côté, sur une région libre qui n'est pas à nous
  if (!choix.length) {
    const occupees = new Set(jeu.bataille.bandes.filter((x) => x.pv > 0).map((x) => x.tuile));
    const foyers = new Set(((jeu.foyers ?? []) as Foyer[]).filter((f) => !f.eteint).map((f) => f.tuile));
    const sources = map.fiches.map((f) => f.id).filter((id) => map.statuts.get(id) !== "possede" && !map.fermees.has(id)
      && (foyers.has(id) || map.fiches[id].biome === "landes" || (jeu.bataille.corruption[id] ?? 0) > 0));
    choix = [...new Set(sources.flatMap((id) => map.voisinsTerre(id)))].filter((id) => dist.has(id) && id !== map.citadelle
      && map.statuts.get(id) !== "possede" && !map.fermees.has(id) && !map.caseDEau(id) && !occupees.has(id));
  }
  if (choix.length > 1 && derniereApparition !== null) choix = choix.filter((id) => id !== derniereApparition);
  if (!choix.length) return null;
  const dMin = Math.min(...choix.map((id) => dist.get(id)!));
  const proches = choix.filter((id) => dist.get(id)! <= Math.max(3, dMin));
  derniereApparition = proches[Math.floor(jeu.bataille.hasard() * proches.length)];
  return derniereApparition;
}
let derniereApparition: number | null = null;
/** C416 : bandes déjà vues (la vitesse ne repasse à ×1 qu'à la première apparition de chacune). */
const bandesVues = new Set<number>();

/** C362 : la lande maudite la plus proche de la citadelle (null s'il n'y en a pas). */
/**
 * C415 (Thomas, 2026-12-20 21 h 25 : « sauf événement spécial, les monstres devraient venir de l'extérieur du camp ») :
 * une bande écrite qui devrait sortir sur une case à vous sort sur la case libre la plus proche (sauf « interieur »).
 */
function horsTerritoire(t: number, interieur?: boolean): number {
  if (interieur || map.statuts.get(t) !== "possede") return t;
  const vus = new Set([t]);
  const file = [t];
  while (file.length) {
    const a = file.shift()!;
    for (const v of map.voisinsTerre(a)) {
      if (vus.has(v)) continue;
      vus.add(v);
      if (map.statuts.get(v) !== "possede" && !map.fermees.has(v) && map.fiches[v]?.biome !== "lac") return v;
      file.push(v);
    }
  }
  return caseApparition() ?? t;
}

/** Jamais une lande purifiée (D263) : on vient de dire au joueur que plus aucun mort n'en sortira. */
function landeProche(): number | null {
  const cit = map.fiches[map.citadelle];
  // D135 (Thomas, 2026-12-26 : chapitre 3, « la horde à tuer […] a disparu ») : la lande la plus proche à vol d'oiseau
  // pouvait être de l'autre côté de l'eau : la horde n'atteignait jamais la citadelle et restait dans la brume. Seules
  // les landes qu'on rejoint à pied depuis la citadelle (terre et ponts).
  const aPied = new Set([map.citadelle]);
  const file = [map.citadelle];
  while (file.length) {
    const a = file.shift()!;
    for (const v of map.voisinsTerre(a)) if (!aPied.has(v) && map.fiches[v]?.biome !== "lac" && !map.fermees.has(v)) { aPied.add(v); file.push(v); }
  }
  const l = map.fiches.filter((f) => f.biome === "landes" && f.id !== map.citadelle && aPied.has(f.id) && map.statuts.get(f.id) !== "possede" && !(jeu.purifiees ?? []).includes(f.id)).sort((p, q) => Math.hypot(p.x - cit.x, p.y - cit.y) - Math.hypot(q.x - cit.x, q.y - cit.y));
  return l[0]?.id ?? null;
}

/**
 * C349 (Thomas, 2026-12-20 10 h 19 : des lunes de sang « avec aucun ennemi ») : à partir de la mission 3, chaque lune de
 * sang que le scénario ne peuple pas fait sortir une bande, à 2 ou 3 cases du territoire, qui marche sur la citadelle.
 */
/** Nombre de foyers actifs (hors cases reprises). */
function nbFoyersActifs(): number {
  majFoyersJeu();
  return foyersActifs((jeu.foyers ?? []) as Foyer[], (id) => map.statuts.get(id) === "possede").length;
}
/** Partage `total` crânes en `k` groupes d'au moins 1 (3 en 2 = [2, 1]). */
function partager(total: number, k: number): number[] {
  const n = Math.max(1, Math.min(k, total));
  return Array.from({ length: n }, (_, j) => Math.floor(total / n) + (j < total % n ? 1 : 0));
}

function banderLuneDeSang(rang: number): void {
  if (jeu.mode !== "campagne" || jeu.mission < 3 || !dev.actif("attaques") || silenceFinal() || seigle.calme()) return;
  if ((SC.attaques ?? []).some((a) => a.quand === "lune_sang" && ((a as { rang?: number }).rang ?? 1) === rang)) return;
  const annee = anneeDu(horloge.jour);
  // C540 : la lune de sang sort de 2 ou 3 foyers à la fois, sur des fronts différents
  // audit 0.0.345 : les 2 ou 3 groupes se partagent la force d'une lune d'avant (une bande de 2 à 4 crânes), au lieu
  // d'en valoir chacun une entière
  // C544 : chaque groupe suit le crescendo de l'année, +1 en lune de sang (+1 si son foyer a la force 3)
  // C555 bis : avec des paliers, une lune de sang sort en 2 groupes au plus, et 1 seul pendant le premier palier
  let k = Math.min(paliersCranes().length ? (palierCalme() ? 1 : 2) : 3, nbFoyersActifs()) || 1;
  // C570 : sous le plafond de bandes du scénario (une lune garde au moins un groupe)
  const pb = plafondBandes();
  if (pb !== null) k = Math.max(1, Math.min(k, pb - bandesPourPlafond()));
  if (vagueFoyers("morts", (force) => plafonner(cranesBande(annee + 1, force, true, jeu.bataille.hasard())), k, true).length) {
    jeu.attaques = (jeu.attaques ?? 0) + 1;
    jeu.premiereAttaque = true;
    return;
  }
  // C362 : de préférence sur la lande maudite la plus proche de la citadelle
  if (carteSaturee()) { renforcerPlusFaible(plafonner(cranesBande(annee + 1, 1, true, jeu.bataille.hasard()))); return; }
  const tuile = landeProche() ?? caseApparition();
  if (tuile === null) return;
  const b = jeu.bataille.ajouterBande("morts", plafonner(cranesBande(annee + 1, 1, true, jeu.bataille.hasard())), tuile, horloge.jour);
  b.butFixe = true;
  b.lune = true;
  b.corrompt = false;
  b.but = "citadelle";
  jeu.attaques = (jeu.attaques ?? 0) + 1;
  jeu.premiereAttaque = true;
}

/**
 * Scénario 1 : une ou deux attaques en tout, pas plus (Thomas, 2026-12-17 18 h 47 : « je suis complètement harcelé…
 * réduire significativement la difficulté pour un premier scénario, une attaque ou 2 attaques maximum »).
 */
const ATTAQUES_MAX_S01 = 2;
/** C443 : dès la mission 3 et en partie libre, au plus 2 bandes au hasard en même temps sur la carte. */
const BANDES_HASARD_MAX = 2;
/** Audit 0.0.347 : au plus 8 bandes vivantes sur la carte ; au-delà, les sorties des foyers renforcent les bandes là. */
const BANDES_MAX = BANDES_CARTE.max;
/** D421 : la carte a déjà son plein de bandes vivantes. */
function carteSaturee(): boolean {
  return jeu.bataille.bandes.filter((b) => b.pv > 0).length >= BANDES_MAX;
}
/** D421 : au lieu d'une nouvelle bande, la plus faible (ni écrite, ni gardienne, ni en combat) grossit. */
function renforcerPlusFaible(cranes: number): boolean {
  const B = jeu.bataille, ecrites = new Set(Object.values(jeu.bandesEcrites ?? {}));
  const f = B.bandes.filter((b) => b.pv > 0 && !b.gardien && !ecrites.has(b.id) && !B.combatSur(b.tuile) && b.cranes < plafondCranes()).sort((a, b) => a.cranes - b.cranes)[0];
  if (!f) return false;
  B.renforcer(f, Math.max(1, Math.min(cranes, plafondCranes() - f.cranes)), horloge.jour);
  return true;
}
/** D421 : rotation : les vieilles bandes faibles au repos grossissent jusqu'au niveau du moment (année ou rang + 1). */
function rotationBandes(): void {
  if (jeu.mode === "campagne" && (jeu.mission ?? 1) <= 2) return;
  const niveau = Math.max(cranesBande(anneeDu(horloge.jour) + 1, 1, false, 0), jeu.rangMilitaire + 1);
  jeu.bataille.rajeunir(horloge.jour, niveau, BANDES_CARTE.jours, new Set(Object.values(jeu.bandesEcrites ?? {})));
}
/**
 * C514 : cases fermées pendant la mission (regions_fermees) et cases fermées jusqu'au début d'un objectif
 * (fermees_jusqu_a), sans jamais couper la route vers une case dont un objectif d'avant a besoin.
 */
let cleFermees = "\u0000";
/** Audit 23/12 (constat 17) : jours au moins entre deux « Les morts de la citadelle » (sans réglage du metteur). */
const CORPS_REPOS = 90;
/** s05 rév. 54 : jours des lunes de sang écrites (lune_sang_date), par rang ; vide sans lunes écrites. */
let lunesEcrites: number[] = [];
/** D92 : la Lune Noire posée par le calendrier (jour de la pleine lune). */
let noireCourante: { jour: number; annonce: number } | null = null;
/**
 * D92 (Thomas, 2026-12-24 17 h 10 : « on va la faire durer tant que l'objectif n'a pas été réalisé. Production de blé
 * devient impossible. ») : passée sa nuit, la Lune Noire reste levée jusqu'à ce que le dernier objectif du chapitre
 * (« Abattre 5 bandes de squelettes pour faire revenir la lune ») soit rempli.
 */
/** Essais (window.darkmoon.noireEssai) : force la Lune Noire qui dure, pour la voir sans jouer jusqu'au chapitre 5. */
let noireEssai = false;
/** D174 : 0 à 1, l'ambiance de la Lune Noire à l'écran (fondu à son lever et à son coucher). */
let fondNoire = 0;
/** Essais (window.darkmoon.nuitEssai) : force la nuit dessinée, pour mesurer l'aube image par image. */
let nuitEssai: number | null = null;
/** D366 : le « port » des barques : l'eau de la région la plus proche de la citadelle (là où le hameau se bâtit, D364). */
const portsPecheurs = new Map<string, [number, number] | undefined>();
function portPecheurs(id: number): [number, number] | undefined {
  const cle = `${id}:${map.citadelle}`;
  if (portsPecheurs.has(cle)) return portsPecheurs.get(cle);
  const f = map.fiches[id], c = map.fiches[map.citadelle], R = map.largeurCase();
  let best: [number, number] | undefined, bd = Infinity;
  if (f && c) for (let y = f.y - R; y <= f.y + R; y += 3) for (let x = f.x - R; x <= f.x + R; x += 3) {
    if (map.regionAt(x, y) !== id || !map.surEau(x, y) || !map.surEau(x + 4, y) || !map.surEau(x - 4, y) || !map.surEau(x, y + 4) || !map.surEau(x, y - 4)) continue;
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  portsPecheurs.set(cle, best);
  return best;
}
/** D174 : départ et arrivée doux (0 → 1). */
function lisse(x: number): number {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
}
/**
 * D219 (Thomas, 2026-12-27 15 h 11) : la Lune Noire se lève un mois après l'objectif d'avant. Une fois levée, sa date est
 * gardée dans la partie ; une partie commencée avant ce réglage garde la sienne, ou la voit à la pleine lune suivante.
 */
function jourNoire(d: number): number {
  if (jeu.noireLevee === undefined && jeu.vagueFin) jeu.noireLevee = pleineLuneDes(Math.max((jeu.objDebut.reprendre ?? 0) + 120, (jeu.objDebut.tenir ?? 0) + 60));
  if (jeu.noireLevee !== undefined) return jeu.noireLevee;
  return d < horloge.jour ? pleineLuneDes(horloge.jour) : d;
}
/** Peur d'une région perdue ; davantage sous la Lune Noire, pour qu'on ne la passe pas sans se battre (D219). */
function peurRegionPerdue(): number {
  const vf = (SC as { vagues_finales?: { peur_region_perdue?: number } }).vagues_finales;
  return 4 + (noireEnCours() ? vf?.peur_region_perdue ?? 0 : 0);
}
function noireEnCours(): boolean {
  if (noireEssai) return true;
  if (!noireCourante || jeu.mode !== "campagne" || !(SC as { vagues_finales?: unknown }).vagues_finales) return false;
  const fin = OBJECTIFS[OBJECTIFS.length - 1]?.id;
  return !!fin && horloge.jour >= noireCourante.jour - 0.5 && jeu.objFin[fin] === undefined;
}
/** D178 : jour où la Lune Noire a assez duré (mesure « survivre_lune » de la fin), ou null. */
function finNoire(): number | null {
  const m = SC.objectif_final_mesure as { type?: string; jours?: number } | undefined;
  return m?.type === "survivre_lune" && noireCourante ? noireCourante.jour + (m.jours ?? 120) : null;
}
/** D468 : lance l'assaut de la Lune Noire dont le jour est venu, une bande par côté. */
function lancerAssaut(plan: readonly Assaut[], v: NonNullable<Jeu["vagueFin"]>, jourLune: number): void {
  const B = jeu.bataille, i = assautDu(plan, v.assauts ?? 0, jourLune);
  if (i < 0) return;
  v.assauts = i + 1;
  const faites: number[] = [];
  const dist = (a: number, b: number): number => Math.hypot(map.fiches[a].x - map.fiches[b].x, map.fiches[a].y - map.fiches[b].y);
  const gardes = (t: number): number => jeu.escouades.filter((e) => e.tuile === t || map.voisinsTerre(t).includes(e.tuile)).length;
  const nos = new Set([...map.statuts].filter(([id, st]) => st === "possede" && !map.caseDEau(id)).map(([id]) => id));
  for (const d of bandesDe(plan[i], jeu.escouades.length, B.bandes.filter((x) => x.assaut && x.pv > 0).length)) {
    const libre = (id: number): boolean => !map.fermees.has(id) && !map.caseDEau(id) && !B.bandes.some((x) => x.pv > 0 && (x.tuile === id || x.vers === id));
    let cands = map.fiches.map((f) => f.id).filter((id) => !map.statuts.get(id) && libre(id) && map.voisinsTerre(id).some((u) => nos.has(u)));
    // plus aucune région libre autour : la bande surgit sur l'une des nôtres, sans escouade, jamais sur la citadelle (D148)
    if (!cands.length) cands = [...nos].filter((id) => id !== map.citadelle && libre(id) && !jeu.escouades.some((e) => e.tuile === id));
    const t = sortieAssaut(cands, faites, v.sorties.slice(-3), dist, gardes);
    if (t === undefined) continue;
    const b = B.ajouterBande((d.famille ?? "morts") as Famille, d.cranes, t, horloge.jour);
    b.butFixe = b.assaut = b.presse = true;
    b.corrompt = false;
    b.but = d.but ?? "territoire";
    faites.push(t);
    v.sorties.push(t);
    (v.bandes ??= []).push(b.id);
  }
  if (!faites.length) return;
  v.sortie = horloge.jour;
  jeu.premiereAttaque = true;
  const a = plan[i].alerte;
  if (a) journal.ajouter("alerte", tr(a.titre), tr(a.texte));
}
/** Bandes sur une région du joueur, ou sur une région qu'elles lui ont prise ; aussi en marche, et même si la région tombée est redevenue libre : sinon la partie se gagnait sans se battre (D438). */
function bandesSurNosTerres(): Bande[] {
  return jeu.bataille.bandes.filter((b) => b.pv > 0 && !b.gardien && (["possede", "corruption", "corrompu", "isolee"].includes(map.statuts.get(b.tuile) as string) || !!jeu.perdues?.includes(b.tuile)));
}
/** Jour où l'objectif est manqué : « delai_jours » depuis son début, ou lever de la lune écrite de rang « delai_lune » (D178). */
function limiteObjectif(o: { delai_jours?: number; delai_lune?: number }, id: string): number | null {
  if (o.delai_lune !== undefined) return lunesEcrites[o.delai_lune - 1] ?? null;
  const d = jeu.objDebut[id];
  return o.delai_jours && d !== undefined ? d + o.delai_jours : null;
}
function majFermees(ecrit = jeu.mode === "campagne" || !!jeu.graine): void {
  const base = ecrit ? (SC as { regions_fermees?: number[] }).regions_fermees ?? [] : [];
  const jusqua = ecrit ? (SC as { fermees_jusqu_a?: FermetureJusqua[] }).fermees_jusqu_a ?? [] : [];
  const ordre = SC.objectifs.map((o) => o.id);
  const r = jusqua.length && map.citadelle >= 0 ? fermeturesActives(base, jusqua, ordre, (id) => jeu.objDebut[id] !== undefined,
    (i) => {
      const o = SC.objectifs[i] as { mesure?: unknown; cible_region?: number };
      const m = (typeof o.mesure === "object" ? o.mesure : null) as { region?: number } | null;
      return [m?.region, o.cible_region].filter((x): x is number => typeof x === "number");
    },
    (id) => map.statuts.get(id) === "possede", { voisins: (id) => map.voisinsAPied(id, false), citadelle: map.citadelle },
  ) : { fermees: base, refusees: [] };
  if (map.citadelle >= 0) for (const f of jusqua) if (f.montre && jeu.objDebut[f.objectif] !== undefined) for (const i of f.regions) if (map.hidden.has(i)) map.setHidden(i, false);
  const cle = r.fermees.join(",") + (jusqua.length && map.citadelle < 0 ? "?" : "");
  if (cle === cleFermees) return;
  cleFermees = cle;
  for (const f of r.refusees) console.warn(`C514 : fermeture refusée (elle couperait une route nécessaire) : ${f.regions.join(", ")} jusqu'à ${f.objectif}`);
  // C528 (Thomas, 2026-12-21 22 h 12 : verrous apparus en mission 5) : une liste vide écrite = aucune case fermée ;
  // « undefined » remet les fermetures par défaut de la carte
  // Thomas (2026-12-23, mission 3) : seules les fermetures de toute la mission sont grisées ; une case que le
  // scénario ouvrira plus tard reste dans la brume, sans rayures ni cadenas, et ne s'explore pas avant
  map.setFermees(ecrit ? r.fermees : undefined, ecrit ? base : undefined);
}

/** C512 (Thomas, 2026-12-21 : « S3 faudrait retirer fer ») : en campagne, une ressource absente de la carte
 *  de la mission (aucune case qui la porte) n'a ni expédition ni dépôt. En partie libre, tout reste ouvert. */
function surLaCarte(stock: string): boolean {
  if (jeu.mode !== "campagne") return true;
  const cases = CASES_DE[stock]?.cases;
  if (!cases) return true;
  return map.fiches.some((f) => !!f.ressource && cases.includes(f.ressource));
}

// ---------------------------------------------------------------- C540 : foyers et fronts (brief troupes §14)
/** Les foyers vivent à partir de la mission 3 et en partie libre. */
function foyersEnJeu(): boolean {
  return jeu.mode !== "campagne" || (jeu.mission ?? 1) >= 3;
}
/** Cases-foyers possibles, par priorité : scénario, cases perdues, cases corrompues, puis les 2 landes les plus proches. */
function sourcesFoyers(): number[] {
  // C554 : jamais de foyer sur une case du joueur, même en cours de revendication
  const libre = (id: number) => map.fiches[id] && !map.fermees.has(id) && map.fiches[id].biome !== "lac" && !map.statuts.get(id) && !campSur(jeu.brigands, id) // D427 : aucun mort ne sort d'un camp debout
    && !((SC as { camps?: CampEcrit[] }).camps ?? []).some((c) => c.region === id); // D425 : ni d'un camp du chapitre, même vidé
  const ecrits = ((SC as { foyers?: number[] }).foyers ?? []).filter(libre);
  const perdues = (jeu.perdues ?? []).filter((id) => libre(id) && !jeu.brigands?.prises.includes(id)); // D427
  const B = jeu.bataille;
  const corrompues = Object.keys(B.corruption).map(Number).filter((id) => (B.corruption[id] ?? 0) >= 100 && libre(id));
  const cit = map.fiches[map.citadelle];
  const landes = map.fiches.filter((f) => f.biome === "landes" && f.id !== map.citadelle && libre(f.id))
    .sort((p, q) => Math.hypot(p.x - cit.x, p.y - cit.y) - Math.hypot(q.x - cit.x, q.y - cit.y)).slice(0, 2).map((f) => f.id);
  return [...new Set([...ecrits, ...perdues, ...corrompues, ...landes])];
}
/** Reculs des brigands avant la fuite, dans cette partie si le scénario les fixe (`replis_brigands`) ; sinon selon le niveau de la bande (D431). */
const replisBrigands = (): number | undefined => (SC as { replis_brigands?: number }).replis_brigands;
/** D426, D427 : caisses lâchées, camps battus, raids chassés ou rentrés, nouveaux raids. */
function brigandsDuJour(): void {
  const B = jeu.bataille, nouvelles = B.nouvelles.splice(0);
  sacsDeRacine(nouvelles);
  for (const n of nouvelles) {
    if (n.racine !== undefined) continue;
    if (n.quoi === "fuite") journal.ajouter("info", tr("Brigands en fuite"), tr("Ils lâchent une caisse de nourriture."));
    if (n.quoi === "fuite" || (n.quoi === "battue" && n.butin > 0)) jeu.caisses.push({ stock: "nourriture", gain: Math.max(BRIGANDS.caisse.base + BRIGANDS.caisse.parCrane * n.cranes, Math.round(n.butin)), x: NaN, y: NaN, tuile: n.tuile, butin: true, pose: horloge.jour, clignote: false });
  }
  for (const b of B.bandes) if (b.famille === "brigands") b.replisMax ??= replisBrigands();
  poserCampsEcrits();
  if (!jeu.brigands) return;
  const r = jourDesCamps(jeu.brigands, B, horloge.jour, nouvelles, caseRessourceProche, replisBrigands(), multAnnee(horloge.jour), graphe, !dev.actif("attaques") || silenceFinal());
  if (r.partis.length) journal.ajouter("alerte", tr("Raid de brigands"), tr("Une bande quitte son camp pour voler votre nourriture."));
  if (r.rentres.length) journal.ajouter("alerte", tr("Raid réussi"), tr("Les brigands rentrent au camp avec votre nourriture."));
  if (r.detruits.length) journal.ajouter("info", tr("Camp détruit"), tr("Plus aucun raid ne partira de cette région."));
  const libre = (id: number): boolean => !map.fermees.has(id) && !map.caseDEau(id) && !jeu.escouades.some((e) => (e.vers ?? e.tuile) === id);
  if (r.detruits.some((c) => evasion(B, c, horloge.jour, caseRessourceProche, libre, graphe))) {
    son.jouer("alarme");
    journal.ajouter("alerte", tr("Le chef s'échappe"), tr("Il part piller vos champs avec sa dernière bande. Il faut la battre."));
  }
  const sorties = sortiesAssaut(jeu.brigands, B, horloge.jour, caseRessourceProche, libre, graphe);
  if (sorties.length) {
    son.jouer("alarme");
    journal.ajouter("alerte", tr("Le chef envoie ses bandes"), tr("Elles contournent le combat et vont piller vos champs."));
  }
  pisteDuJour();
}
/** D441 : les camps du chapitre se posent au départ, ou au début d'un objectif (`des`), dans une région tirée (`regions`). */
function poserCampsEcrits(): void {
  const ecrits = (SC as { camps?: CampEcrit[] }).camps ?? [];
  if (!ecrits.length) return;
  const E = (jeu.brigands ??= etatVide());
  const poses = (E.poses ??= E.camps.map((c) => c.id));
  for (const c of ecrits) {
    if (poses.includes(c.id) || (c.des !== undefined && jeu.objDebut[c.des] === undefined)) continue;
    const region = c.regions?.length ? c.regions[Math.floor(jeu.alea() * c.regions.length)] : c.region;
    const plus = c.force_si && c.force_si.options.includes((jeu.optionsChoisies ?? {})[c.force_si.evenement] ?? -1) ? c.force_si.plus : 0;
    poserCamp(E, jeu.bataille, horloge.jour, { ...c, region, force: c.force + plus, force_max: Math.max(c.force_max ?? c.force, c.force + plus) });
    poses.push(c.id);
  }
}
/** Camps écrits vidés : détruits ou rendus, et plus une seule de leurs bandes. */
const campsVides = (): string[] => (jeu.brigands?.poses ?? jeu.brigands?.camps.map((c) => c.id) ?? []).filter((id) => !jeu.brigands!.camps.some((c) => c.id === id) || campVide(jeu.brigands, jeu.bataille, id));
/** D441, « La piste » : chaque région explorée dit si le camp caché est tout près, plus loin, ou sans trace. */
function pisteDuJour(): void {
  const m = mesureEnCours() as { type?: string; camp?: string; regions?: number[] } | undefined, id = OBJECTIFS[jeu.objectif]?.id;
  if (m?.type !== "piste" || !m.regions) return;
  const c = jeu.brigands?.camps.find((x) => x.id === m.camp);
  if (!c) return;
  if (jeu.piste?.objectif !== id) jeu.piste = { objectif: id, camp: c.region, pas: {} } satisfies EtatPiste;
  for (const r of lirePiste(jeu.piste, m.regions, (x) => !map.hidden.has(x), graphe.voisins)) journal.ajouter("info", tr("La piste"), tr(TEXTES_PISTE[trace(jeu.piste.pas[r])][1]));
}
/** Étiquette sur la région, puis ligne de la cloche. */
const TEXTES_PISTE = {
  fraiche: ["Traces fraîches", "Des traces fraîches de charrettes : le camp est dans une région voisine."],
  ancienne: ["Vieilles traces", "De vieilles traces de charrettes : le camp est plus loin."],
  aucune: ["Aucune trace", "Aucune trace de charrette : le camp est loin d'ici."],
} as const;

/** Campagne 2, « Le dernier village » : le sort du village choisit la fin du chapitre, une fois pour toutes. */
function finSelonSort(): void {
  if (!SC.fin_selon) return;
  const s = (jeu.sortFin ??= jeu.maladie?.sorts[SC.fin_selon.region]), sc = scenarioSelon(SC, () => s);
  if (sc === SC) return;
  SC = sc;
  chargerObjectifs(SC);
  for (const it of jeu.objAjoutes ?? []) insererObjectif(it);
}
const escouadePosee = (id: number): boolean => jeu.escouades.some((e) => e.vers === undefined && e.tuile === id);
/** Campagne 2 : squelettes devant la barrière, familles enfuies, voleurs de racine. */
function campagne2DuJour(): void {
  const B = jeu.bataille, jour = horloge.jour, m = mesureEnCours() as { type?: string; departs?: number[]; attaques?: string[]; but?: number; sorties?: number[]; regions?: number[]; poursuivie?: number } | undefined;
  if (m?.type === "familles" && !jeu.familles) {
    jeu.familles = famillesNeuves(m.departs ?? [], jour);
    const f = jeu.familles.liste.find((x) => x.region === m.poursuivie);
    // des squelettes sur les traces de l'une d'elles, deux régions derrière
    const libre = (r: number): boolean => map.statuts.get(r) !== "possede" && !map.fermees.has(r) && !map.caseDEau(r) && !ennemiSur(r);
    const d = f && graphe.voisins(f.region).filter(libre).flatMap((v) => graphe.voisins(v)).filter((r) => r !== f.region && libre(r) && !graphe.voisins(f.region).includes(r)).sort((a, b) => graphe.distance(b, map.citadelle) - graphe.distance(a, map.citadelle) || a - b)[0];
    if (f && d !== undefined) {
      const b = B.ajouterBande("morts", POURSUITE.cranes, d, jour);
      Object.assign(b, { butFixe: true, but: "cible", cible: f.region, corrompt: false });
      f.poursuite = b.id;
    }
    journal.ajouter("alerte", tr("Trois familles en fuite"), tr("Envoyez l'escouade dans leur région. Là où une famille reste longtemps, la région tombe malade."));
  }
  if (jeu.familles && enFuite(jeu.familles).length) {
    const terres = [...map.statuts].filter(([id, st]) => st === "possede" && id !== map.citadelle).map(([id]) => id);
    for (const f of avancerFamilles(jeu.familles, jour, {
      voisins: graphe.voisins, distance: graphe.distance, terres, gardee: escouadePosee, aNous: graphe.possede, alea: () => jeu.alea(),
      evitee: (id) => id === map.citadelle || map.caseDEau(id) || ennemiSur(id) || maladie.infectee(id) || jeu.cendres?.[id] !== undefined || escouadePosee(id),
    })) {
      if (f.type === "malade") maladie.infecterRegion(f.region);
      else { son.jouer("revendication", 0.8); journal.ajouter("info", tr("Famille rattrapée"), tr("Vos soldats la ramènent aux soins de la guérisseuse Hersende.")); }
    }
  }
  for (const f of jeu.familles?.liste ?? []) if (f.poursuite !== undefined) {
    const b = B.bandes.find((x) => x.id === f.poursuite && x.pv > 0), p = poursuivre(f, b && { tuile: b.tuile, marche: b.vers !== undefined }, !!b && !!B.combatSur(b.tuile), jour);
    if (p.cible !== undefined) { b!.cible = p.cible; continue; }
    f.poursuite = undefined;
    if (b) { b.but = "territoire"; b.cible = undefined; }
    if (p.morte) { jeu.effrayer(POURSUITE.peur, "Événements"); son.jouer("alarme"); journal.ajouter("alerte", tr("Famille perdue"), tr("Les squelettes l'ont rejointe avant votre escouade.")); }
  }
  racineDuJour(m, B, jour);
  pontsDuJour(m as { type?: string; ponts?: { region: number; dehors: number }[] } | undefined, jour);
  visionsDuJour(m as MesureVisions, B, jour);
  marcheDuJour(m as { type?: string; depart?: number; vers?: number } | undefined, jour);
  feuxDuJour(m as MesureFeux, B, jour);
  premierMaladeDuJour(m as MesureMalade, B, jour);
  racine.jourJour();
  seigle.jourJour();
  village.jourJour();
  lepreux.jourJour();
  nuitDesMorts(m, B, jour);
  herboristeriesPrises(B, jour);
}
/** Deux ponts à tenir : des malades attendent de l'autre côté ; un pont vide trop longtemps, et ils passent. */
function pontsDuJour(m: { type?: string; ponts?: { region: number; dehors: number }[] } | undefined, jour: number): void {
  if (m?.type !== "tenir_ponts" || !m.ponts) return;
  const id = OBJECTIFS[jeu.objectif]?.id;
  if (jeu.ponts?.objectif !== id) {
    jeu.ponts = pontsNeufs(id, m.ponts, jour);
    for (const p of m.ponts) for (const r of [p.region, p.dehors]) if (!map.fermees.has(r)) map.setHidden(r, false);
    journal.ajouter("alerte", tr("Des malades aux deux ponts"), tr("Postez une escouade à chaque pont. Ils passent si un pont reste vide trop longtemps."));
  }
  for (const p of avancerPonts(jeu.ponts, jour, escouadePosee)) {
    son.jouer("alarme");
    journal.ajouter("alerte", tr("Ils ont passé le pont"), tr("Une de vos régions tombe malade avant les autres."));
    // la plus proche de ce pont ; jamais plus de malades à la fois que dans une vague
    const nous = [...map.statuts].filter(([r, st]) => st === "possede" && r !== map.citadelle).map(([r]) => r);
    if (nous.filter((r) => maladie.infectee(r)).length >= maladie.limiteMalades()) continue;
    for (const r of nous.sort((a, b) => graphe.distance(a, p.region) - graphe.distance(b, p.region) || a - b)) {
      if (maladie.infectee(r)) continue;
      maladie.infecterRegion(r);
      if (maladie.infectee(r)) break;
    }
  }
}
/** Les malades qui attendent à chaque pont, et les jours qui restent quand personne ne le garde. */
function dessinerAuxPonts(t: number): void {
  const e = jeu.ponts;
  if (!e || e.reprend !== undefined || pontsTenus(e) || OBJECTIFS[jeu.objectif]?.id !== e.objectif) return;
  dessinerFamilles(ctx, e.ponts.filter((p) => !p.passe).map((p) => {
    const a = map.centreEcran(p.dehors, cam), b = map.centreEcran(p.region, cam), garde = escouadePosee(p.region), n = resteAuPont(p);
    return { x: a[0] + (b[0] - a[0]) * 0.32, y: a[1] + (b[1] - a[1]) * 0.32, cachee: false, gauche: b[0] < a[0], marche: false, texte: garde ? tr("Malades retenus") : tr("Pont vide : {n} j").replace("{n}", String(n)) };
  }), t, cam.zoom);
}
type MesureFeux = { type?: string; but?: number; region?: number; cotes?: number[] } | undefined;
/** Les feux du garde disent de quel côté les squelettes arriveront cette nuit. */
function feuxDuJour(m: MesureFeux, B: typeof jeu.bataille, jour: number): void {
  if (m?.type !== "feux" || !m.cotes || m.region === undefined) return;
  const id = OBJECTIFS[jeu.objectif]?.id, village = m.region;
  if (jeu.feux_corvaux?.objectif !== id) {
    jeu.feux_corvaux = feuxNeufs(id, m.cotes.length, jour, () => jeu.alea());
    for (const r of m.cotes) if (!map.fermees.has(r)) map.setHidden(r, false);
  }
  const faits = avancerFeux(jeu.feux_corvaux, jour, m.but ?? 2, {
    cotes: m.cotes, gardee: (r) => escouadePosee(r), alea: () => jeu.alea(),
    sortir: (r) => Object.assign(B.ajouterBande("morts", FEUX.cranes, r, jour), { butFixe: true, corrompt: false, but: "cible", cible: village }).id,
    bande: (b) => { const x = B.bandes.find((y) => y.id === b && y.pv > 0); return !x ? "battue" : x.tuile === village && x.vers === undefined && !B.combatSur(village) ? "barriere" : "debout"; },
  });
  for (const f of faits) {
    if (f.type === "sortie") { son.jouer("alarme"); journal.ajouter("alerte", tr("Ils sortent de la brume"), tr("Votre escouade les attendait du bon côté.")); continue; }
    if (f.type === "arretee") { son.jouer("revendication"); journal.ajouter("info", tr("Squelettes arrêtés"), tr("Corvaux a passé la nuit sans perdre personne.")); continue; }
    for (const b of B.bandes) if (b.cible === village && b.but === "cible") { b.but = "territoire"; b.cible = undefined; }
    if (jeu.maladie) { const p = (jeu.maladie.pertes ??= {}); p[village] = Math.min(BARRIERE.morts, (p[village] ?? 0) + 1); }
    son.jouer("alarme");
    journal.ajouter("alerte", tr("Barrière passée"), tr("Un malade du village est mort. Le village ouvrira plus tard."));
  }
}
type MesureMalade = { type?: string; temoins?: number[]; cachettes?: Cachette[] } | undefined;
/** Trois témoins, un indice chacun, et une seule région qui convient. */
function premierMaladeDuJour(m: MesureMalade, B: typeof jeu.bataille, jour: number): void {
  if (m?.type !== "premier_malade" || !m.temoins || !m.cachettes) return;
  const id = OBJECTIFS[jeu.objectif]?.id;
  if (jeu.premierMalade?.objectif !== id) {
    jeu.premierMalade = maladeNeuf(id, m.cachettes, (r) => map.statuts.get(r) !== "possede" && !ennemiSur(r) && !jeu.escouades.some((e) => e.tuile === r), () => jeu.alea());
    degagerVers([...m.temoins, ...m.cachettes.map((c) => c.region)]);
    journal.ajouter("info", tr("Le premier malade"), tr("Trois témoins savent où il se cache. Envoyez une escouade les écouter."));
  }
  const e = jeu.premierMalade;
  const postees = jeu.escouades.filter((x) => x.vers === undefined && !ennemiSur(x.tuile)).map((x) => x.tuile);
  for (const f of avancerMalade(e, jour, { temoins: m.temoins, postees, sure: (r) => map.statuts.get(r) === "possede" || r === map.citadelle })) {
    if (f.type === "indice") { son.jouer("revendication", 0.8); journal.ajouter("info", tr("Un témoin a parlé"), tr(f.indice!)); }
    else if (f.type === "trouve") { son.jouer("revendication"); journal.ajouter("info", tr("Premier malade retrouvé"), tr("Il est vivant. Il dit qu'aucun voyageur n'était passé à Corvaux avant sa maladie.")); }
    else if (e.fouillees.length <= MALADE.reveils) {
      Object.assign(B.ajouterBande("morts", MALADE.cranes, f.region, jour), { butFixe: true, corrompt: false, but: "territoire" });
      son.jouer("alarme");
      journal.ajouter("alerte", tr("Ce n'est pas ici"), tr("Votre escouade a réveillé des squelettes."));
    }
  }
}
/** Les feux de Corvaux et ce que chaque nombre annonce ; les témoins et ce qu'ils ont dit. */
function dessinerCorvaux(t: number): void {
  const o = OBJECTIFS[jeu.objectif], m = mesureEnCours() as (MesureFeux & MesureMalade) | undefined;
  const F = jeu.feux_corvaux, P = jeu.premierMalade;
  if (F && m?.type === "feux" && F.objectif === o?.id && !feuxFinis(F, m.but ?? 2)) {
    const [x, y] = map.centreEcran(m.region!, cam), n = F.cote + 1, j = Math.max(0, Math.ceil(F.nuit - horloge.jour));
    dessinerFeux(ctx, x, y, n, t, F.bande !== undefined ? tr("Ils attaquent") : tr("Nuit dans {n} j").replace("{n}", String(j)),
      m.cotes!.map((r, i) => { const [a, b] = map.centreEcran(r, cam); return { x: a, y: b, texte: tr(["1 feu : ici", "2 feux : ici", "3 feux : ici"][i]) }; }));
  }
  if (P && m?.type === "premier_malade" && P.objectif === o?.id && !P.trouve) dessinerEtiquettes(ctx, m.temoins!.map((r, i) => { const [x, y] = map.centreEcran(r, cam), su = P.entendus.includes(i); return { x, y, texte: su ? `${i + 1}. ${tr(P.indices[i])}` : `${tr("Témoin")} ${i + 1}`, fraiche: !su }; }));
}
/** Où mener l'escouade : chez un témoin pas encore entendu ; quand tout est dit depuis longtemps, à la cachette. */
function temoinsGuide(): number[] {
  const m = mesureEnCours() as MesureMalade, P = jeu.premierMalade;
  if (m?.type !== "premier_malade" || !P || P.trouve) return [];
  const l = m.temoins!.filter((_, i) => !P.entendus.includes(i));
  return l.length ? l : P.tousA !== undefined && horloge.jour - P.tousA >= MALADE.aide ? [P.cachette] : [];
}
type MesureVisions = { type?: string; vraies?: number[][]; visions?: { region: number; vers: number }[][] } | undefined;
/** Les guetteurs voient quatre bandes ; deux seulement existent, et elles passent par les ponts. */
function visionsDuJour(m: MesureVisions, B: typeof jeu.bataille, jour: number): void {
  const id = OBJECTIFS[jeu.objectif]?.id;
  if (m?.type === "visions" && jeu.visions?.objectif !== id) {
    const libre = (r: number): boolean => map.statuts.get(r) !== "possede" && !map.fermees.has(r) && !ennemiSur(r) && !jeu.escouades.some((e) => (e.vers ?? e.tuile) === r);
    // la première région libre de chaque groupe, toujours de l'autre côté d'un pont
    const vraies = (m.vraies ?? []).map((g) => g.find(libre) ?? horsTerritoire(g[0])).map((depart) => {
      const b = B.ajouterBande("morts", VISIONS.cranes, depart, jour), vise = caseRessourceProche(depart);
      map.setHidden(depart, false);
      return Object.assign(b, { butFixe: true, corrompt: false, incendie: vise !== null, but: vise !== null ? "cible" : "citadelle", cible: vise ?? undefined, repos: jour }).id;
    });
    const departs = choisirDeparts(m.visions ?? [], (x) => libre(x.region), () => jeu.alea());
    for (const d of departs) for (const r of [d.region, d.vers]) if (!map.fermees.has(r)) map.setHidden(r, false);
    jeu.visions = visionsNeuves(id, departs, vraies, jour);
    son.jouer("alarme");
    journal.ajouter("alerte", tr("Des bandes de tous les côtés"), tr("Certaines n'existent pas. Les vraies passent par les ponts, et elles viennent brûler vos champs."));
  }
  if (!jeu.visions) return;
  for (const v of avancerVisions(jeu.visions, jour, { autour: (r) => map.voisins(r).concat(map.voisinsEau(r)).filter((x) => !map.caseDEau(x)), distance: graphe.distance, aNous: graphe.possede, gardee: escouadePosee, citadelle: map.citadelle })) {
    if (v.finie === "dissipee") { son.jouer("revendication", 0.8); journal.ajouter("info", tr("C'était une vision"), tr("Vos soldats n'ont trouvé personne. Une vraie bande serait passée par un pont.")); }
    else { jeu.effrayer(VISIONS.peur, "Événements"); journal.ajouter("info", tr("La vision s'efface"), tr("Elle n'a rien touché, mais vos gens ont eu peur.")); }
  }
}
const vraiesBattues = (): number => (jeu.visions?.vraies ?? []).filter((id) => !jeu.bataille.bandes.some((b) => b.id === id && b.pv > 0)).length;
/** Les visions, sous la forme de bandes : elles se dessinent exactement comme les vraies. */
const visionsEnBandes = (): Bande[] => visionsVues(jeu.visions).map((v, i) => ({ id: VISION_ID + i + 10 * v.region, famille: "morts", cranes: VISIONS.cranes, tuile: v.region, vers: v.vers, depart: v.depart, arrivee: v.arrivee, ne: jeu.objDebut[jeu.visions!.objectif], pv: 1, pvMax: 1, but: "territoire", repos: 0 }) as Bande);
const VISION_ID = 1e6;

const contexteMarche = (): ContexteMarche => ({
  voisins: graphe.voisins, position: (id) => [map.fiches[id].x, map.fiches[id].y],
  evitee: (id) => id === map.citadelle || map.fermees.has(id) || map.caseDEau(id) || ennemiSur(id) || !!jeu.marche?.evite?.includes(id),
});
const postesSoldats = (): number[] => jeu.escouades.filter((e) => e.vers === undefined).map((e) => e.tuile);
/** La marche des malades : ils s'éloignent des soldats ; là où ils restent, la région tombe malade. */
function marcheDuJour(m: { type?: string; depart?: number; vers?: number; evite?: number[] } | undefined, jour: number): void {
  const id = OBJECTIFS[jeu.objectif]?.id;
  if (m?.type === "marche" && jeu.marche?.objectif !== id) {
    jeu.marche = marcheNeuve(id, m.depart!, m.vers!, jour, m.evite);
    for (const r of [m.depart!, m.vers!]) if (!map.fermees.has(r)) map.setHidden(r, false);
    journal.ajouter("alerte", tr("Les malades partent en dansant"), tr("Ils s'éloignent de vos soldats. Placez une escouade d'un côté, et ils partent de l'autre."));
  }
  const e = jeu.marche;
  if (!e || e.finie) return;
  for (const f of avancerMarche(e, jour, postesSoldats(), contexteMarche())) {
    if (f === "arrivee") { const n = Math.min(MARCHE.remedes, Math.floor(jeu.maladie?.remedes ?? 0)); maladie.appliquer({ remedes: -n }); son.jouer("revendication"); journal.ajouter("info", tr("Les malades sont arrivés"), tr("La guérisseuse Hersende leur donne {n} remèdes. Ils ne dansent plus.").replace("{n}", String(n))); }
    else if (f === "malade" && graphe.possede(e.region) && !maladie.infectee(e.region)) { maladie.infecterRegion(e.region); journal.ajouter("alerte", tr("Une région tombe malade"), tr("Les malades y dansent depuis trop longtemps.")); }
  }
  if (e.vers !== undefined && map.hidden.has(e.vers)) map.setHidden(e.vers, false);
}
function dessinerMalades(t: number): void {
  const e = jeu.marche;
  if (!e || e.finie) return;
  const a = map.centreEcran(e.region, cam);
  if (e.vers !== undefined) {
    const de = map.fiches[e.region], vers = map.fiches[e.vers], ch = map.chemin(de.x, de.y, vers.x, vers.y, e.region, e.vers);
    const [x, y] = map.pointSur(ch, Math.min(1, Math.max(0, (horloge.jour - e.depart!) / (e.arrivee! - e.depart!)))), b = map.centreEcran(e.vers, cam);
    const [sx, sy] = [a[0] + (x - de.x) * cam.k, a[1] + (y - de.y) * cam.k];
    dessinerMarche(ctx, sx, sy, t, cam.zoom, tr("Ils s'éloignent des soldats"), b);
    return;
  }
  // la flèche montre où ils vont, avec les soldats déjà en place
  const v = fuite(e.region, postesSoldats(), contexteMarche());
  const reste = Math.ceil(MARCHE.sejour - (horloge.jour - e.depuis));
  dessinerMarche(ctx, a[0], a[1], t, cam.zoom, v === undefined && !e.malade && graphe.possede(e.region) ? tr("Région malade dans {n} j").replace("{n}", String(Math.max(0, reste))) : tr("Malades qui dansent"), v === undefined ? undefined : map.centreEcran(v, cam));
}
/** La nuit des morts : annoncée, puis une bande par région encore malade, et une venue de chaque lande. */
function nuitDesMorts(m: { type?: string; regions?: number[] } | undefined, B: typeof jeu.bataille, jour: number): void {
  if (m?.type !== "nuit_morts") return;
  if (!jeu.nuitMorts) {
    jeu.nuitMorts = nuitNeuve(jour, jeu.maladie?.jourRechute);
    journal.ajouter("alerte", tr("La nuit des morts approche"), tr("Les morts du mal vont se relever dans chaque région encore malade. Soignez-les, ou placez-y vos escouades."));
  }
  const N = jeu.nuitMorts;
  if (!N.bandes) {
    if (jour < N.jour) return;
    const malades = Object.keys(jeu.maladie?.infectees ?? {}).map(Number).filter((r) => r !== map.citadelle && graphe.possede(r) && !ennemiSur(r));
    const regles = [0, 1].includes((jeu.optionsChoisies ?? {}).c2_mort_grange ?? -1) && malades.length > 0;
    N.bandes = sortiesNuit(malades, regles, (r) => graphe.distance(r, map.citadelle), (m.regions ?? []).map((r) => horsTerritoire(r))).map(({ region, cranes }) => {
      // une bande s'y tient déjà (gardien qu'on purifie, rôdeurs) : elle grossit, au lieu d'une seconde dessinée par-dessus
      const la = B.bandes.find((x) => x.pv > 0 && x.tuile === region && (x.vers === undefined || x.vers === region)), ici = graphe.possede(region);
      if (la) B.renforcer(la, Math.max(1, cranes - la.cranes), jour);
      if (la?.gardien) return la.id;
      const b = la ?? B.ajouterBande("morts", cranes, region, jour);
      return Object.assign(b, { butFixe: true, but: ici ? "cible" : "citadelle", cible: ici ? region : undefined, corrompt: false }).id;
    });
    son.jouer("alarme");
    journal.ajouter("alerte", tr("Les morts se relèvent"), tr(regles ? "Ceux dont vous avez réglé le sort restent en terre. Les autres marchent." : "Ils sortent des régions malades et des landes."));
  }
  // leur région tombée, ils marchent sur la citadelle
  for (const b of B.bandes) if (N.bandes.includes(b.id) && b.but === "cible" && b.cible === b.tuile && !graphe.possede(b.tuile)) { b.but = "citadelle"; b.cible = undefined; }
}
/** Des squelettes installés sur une Herboristerie finissent par la détruire. */
function herboristeriesPrises(B: typeof jeu.bataille, jour: number): void {
  const a = (SC.attaques ?? []).filter((x) => x.but === "herboristerie");
  if (!a.length || !jeu.maladie) return;
  const H = (jeu.herboPrise ??= {});
  for (const x of a) {
    const r = x.vise!, la = B.bandes.some((b) => b.pv > 0 && b.id === jeu.bandesEcrites?.[x.id] && b.tuile === r && b.vers === undefined);
    if (!la || B.combatSur(r) || !jeu.maladie.cueillettes[r]) { delete H[r]; continue; }
    if (jour - (H[r] ??= jour) < HERBO_TIENT) continue;
    delete H[r];
    delete jeu.maladie.cueillettes[r];
    son.jouer("alarme");
    journal.ajouter("alerte", tr("Herboristerie détruite"), tr("Les squelettes y sont restés trop longtemps."));
  }
}
function racineDuJour(m: { type?: string; attaques?: string[]; but?: number; departs?: number[]; sorties?: number[] } | undefined, B: typeof jeu.bataille, jour: number): void {
  if (m?.type === "garder_landes" && m.attaques) {
    const R = (jeu.racine ??= racineNeuve());
    for (const x of lireLandes(R, m.attaques, (a) => jeu.bandesEcrites?.[a], B.bandes)) {
      if (x.issue === "volee") { son.jouer("alarme"); journal.ajouter("alerte", tr("Racine volée"), tr("Un voleur s'enfuit avec un sac. Battez-le avant qu'il quitte la plaine.")); }
      else journal.ajouter("info", tr("Lande gardée"), tr("Les hommes payés n'ont rien pris ici."));
    }
    // tout est perdu : ils reviennent, des deux côtés
    if (toutVole(R, m.attaques) && !voleurs(B.bandes).length) {
      R.vide ??= jour;
      if (jour - R.vide >= RACINE.retour) {
        R.vide = undefined;
        R.issues = {};
        for (const a of m.attaques) { delete jeu.bandesEcrites?.[a]; (jeu.attaquesEcrites ??= {})[a] = jour; }
      }
    }
  }
  if (m?.type === "reprendre_racine") {
    const R = (jeu.racine ??= racineNeuve());
    R.reprisDebut ??= R.repris;
    const reste = (m.but ?? 1) - (R.repris - R.reprisDebut), sorties = m.sorties ?? [];
    if (voleurs(B.bandes).length || reste <= 0) R.vide = undefined;
    else if (jour - (R.vide ??= jour) >= RACINE.depart) {
      const libre = (r: number): boolean => map.statuts.get(r) !== "possede" && !map.fermees.has(r) && !map.caseDEau(r) && !ennemiSur(r) && !jeu.escouades.some((e) => (e.vers ?? e.tuile) === r);
      let partis = 0;
      for (const [k, d] of (m.departs ?? []).entries()) {
        const depart = partis < reste ? [d, ...graphe.voisins(d)].find((r) => r !== sorties[k] && libre(r)) : undefined;
        if (depart === undefined) continue;
        partis++;
        const b = B.ajouterBande("brigands", RACINE.cranes, depart, jour);
        Object.assign(b, { butFixe: true, but: "cible", cible: depart, corrompt: false, camp: "racine", racine: 1, rentre: true, origine: sorties[k], retour: sorties[k], retourA: jour + RACINE.depart, replisMax: 0 });
      }
      if (partis) {
        son.jouer("alarme");
        journal.ajouter("alerte", tr("Voleurs de racine"), tr("Chacun emporte un sac, par un chemin différent. Battez-les avant qu'ils quittent la plaine."));
      }
    }
  }
  // un sac se suit à la trace : la région où passe le voleur se découvre
  for (const b of B.bandes) if (b.racine !== undefined && b.pv > 0 && map.hidden.has(b.tuile) && !map.fermees.has(b.tuile)) map.setHidden(b.tuile, false);
}
/** Sac de racine repris (bande battue ou en fuite), ou perdu (sortie de la plaine). */
function sacsDeRacine(l: { quoi: string; racine?: 0 | 1 }[]): void {
  for (const n of l) {
    if (n.racine !== 1) continue;
    if (n.quoi === "rentree") { journal.ajouter("alerte", tr("Voleur échappé"), tr("Il a quitté la plaine avec son sac.")); continue; }
    (jeu.racine ??= racineNeuve()).repris++;
    if (jeu.maladie) jeu.maladie.remedes += RACINE.remedes;
    journal.ajouter("info", tr("Sac de racine repris"), tr("La guérisseuse Hersende en tire un remède."));
  }
}
function dessinerFuyards(t: number): void {
  const l = enFuite(jeu.familles);
  if (!l.length || OBJECTIFS[jeu.objectif]?.id !== "final") return;
  dessinerFamilles(ctx, l.map((f) => {
    const a = map.centreEcran(f.region, cam), b = f.vers === undefined ? a : map.centreEcran(f.vers, cam);
    const u = f.vers === undefined ? 0 : Math.min(1, Math.max(0, (horloge.jour - f.depart!) / (f.arrivee! - f.depart!)));
    const cachee = map.hidden.has(f.region);
    return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, cachee, gauche: b[0] < a[0], marche: f.vers !== undefined, texte: tr(cachee ? "Traces d'une famille" : "Famille malade") };
  }), t, cam.zoom);
}

/** D442 : une escouade libre peut-elle partir pour ce choix ? */
function escouadePourEnvoi(v: EnvoiEcrit) {
  const joint = (a: number, b: number): boolean => a === b || atteignable(a, b) || map.voisinsAPied(b).some((x) => x === a || atteignable(a, x));
  return escouadeEnvoyee(jeu.escouades, v.region, graphe.distance, (t) => !!jeu.bataille.combatSur(t), joint);
}
function marcherEnvoi(e: Escouade, id: number): void {
  const garde = e.envoi, q = positions().get(e.id), f = map.fiches[id];
  const x0 = q?.x ?? map.fiches[e.tuile].x, y0 = q?.y ?? map.fiches[e.tuile].y;
  e.ox = x0; e.oy = y0; e.sx = e.sy = e.st = undefined;
  e.envoi = undefined;
  jeu.envoyer(e.id, id, horloge.jour, distanceMarche(x0, y0, f.x, f.y, e.tuile, id));
  e.envoi = garde;
}
/** D442 : le choix est pris, l'escouade part. */
function envoyerEscouade(v: EnvoiEcrit): void {
  const e = escouadePourEnvoi(v);
  if (!e) return;
  if (map.hidden.has(v.region)) map.setHidden(v.region, false);
  e.envoi = { ...v, retour: map.statuts.get(e.tuile) === "possede" ? e.tuile : map.citadelle };
  marcherEnvoi(e, v.region);
  journal.ajouter("info", tr("L'escouade est partie"), tr("Elle ne défend plus vos terres jusqu'à son retour."));
}
function envoisDuJour(): void {
  for (const e of jeu.escouades) {
    const quoi = jeu.bataille.combatSur(e.tuile) ? "rien" : avancerEnvoi(e, horloge.jour);
    if (quoi === "marcher") marcherEnvoi(e, e.envoi!.region);
    if (quoi !== "rentrer") continue;
    const retour = e.envoi!.retour;
    e.envoi = undefined;
    marcherEnvoi(e, map.statuts.get(retour) === "possede" && !jeu.escouades.some((x) => x !== e && (x.vers ?? x.tuile) === retour) ? retour : map.citadelle);
    journal.ajouter("info", tr("L'escouade rentre"), tr("Elle obéit de nouveau à vos ordres."));
  }
}
/** D432 : la charrette de l'objectif en cours part, roule, s'arrête ou se fait piller. */
function escorteDuJour(): void {
  const m = mesureEnCours() as { type?: string; regions?: number[] } | undefined, id = OBJECTIFS[jeu.objectif]?.id;
  if (m?.type === "escorte" && m.regions && jeu.escorte?.objectif !== id) {
    jeu.escorte = departEscorte(id, m.regions, horloge.jour);
    journal.ajouter("info", tr("La charrette part"), tr("Gardez l'escouade avec elle, ou une région devant."));
  }
  const e = jeu.escorte;
  if (!e || e.finie) return;
  const avant = e.arret;
  for (const n of avancerEscorte(e, horloge.jour, { escouades: jeu.escouades, bandes: jeu.bataille.bandes })) {
    if (n === "sac") journal.ajouter("alerte", tr("Un sac volé"), e.sacs > 1 ? tr("Il reste {n} sacs dans la charrette.").replace("{n}", String(e.sacs)) : tr("Il reste un seul sac dans la charrette."));
    if (n === "perdue") journal.ajouter("alerte", tr("Charrette perdue"), tr("Tous les sacs sont volés. Une autre charrette partira du grenier."));
    if (n === "repart") journal.ajouter("info", tr("La charrette part"), tr("Gardez l'escouade avec elle, ou une région devant."));
    if (n === "arrivee") journal.ajouter("info", tr("Charrette arrivée"), tr("Le seigle du duc est au bout de la route."));
  }
  if (e.arret === "pillage" && avant !== "pillage") journal.ajouter("alerte", tr("Charrette attaquée"), tr("Une bande pille la charrette. Envoyez l'escouade."));
  // une bande écrite « escorte » suit la charrette
  for (const b of jeu.bataille.bandes) if (b.suitCharrette && b.pv > 0) {
    if (e.finie || e.repart !== undefined) { b.suitCharrette = undefined; b.but = "territoire"; b.cible = undefined; }
    else { b.but = "cible"; b.cible = regionCharrette(e); }
  }
}
/** Ce que la carte dessine : le chemin passe par les ponts, et la charrette glisse entre deux calculs. */
let cheminEscorte: { cle: string; pts: [number, number][][] } = { cle: "", pts: [] };
function escorteDessinee(): EscorteDessinee | null {
  const e = jeu.escorte;
  if (!e || e.finie) return null;
  const cle = `${jeu.graine}:${e.route.join()}:${map.hidden.size}`;
  if (cheminEscorte.cle !== cle) {
    let complet = true;
    const pts = e.route.slice(1).map((b, i): [number, number][] => {
      const A = map.fiches[e.route[i]], B = map.fiches[b], [ax, ay] = map.terreProche(A.x, A.y + 14, A.id), [bx, by] = map.terreProche(B.x, B.y + 14, B.id);
      const ch = map.chemin(ax, ay, bx, by, A.id, B.id).pts, bout = ch[ch.length - 1];
      // trop de chemins cherchés à cette image : tout droit, et on recommence à la suivante
      if (ch.length > 1 && Math.hypot(bout[0] - bx, bout[1] - by) < 3) return ch;
      complet = false;
      return [[ax, ay], [bx, by]];
    });
    cheminEscorte = { cle: complet ? cle : "", pts };
  }
  const long = cheminEscorte.pts.map((p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)), tout = long.reduce((a, b) => a + b, 0) || 1;
  const roule = !e.arret && e.repart === undefined;
  const part = Math.min(1, e.part + (roule ? (horloge.jour - e.vu) / ESCORTE.joursParRegion : 0));
  return { pts: cheminEscorte.pts.flat(), part: (long.slice(0, e.rang).reduce((a, b) => a + b, 0) + part * (long[e.rang] ?? 0)) / tout, sacs: e.sacs, sacsMax: ESCORTE.sacs, roule: roule && !horloge.enPause, absente: e.repart !== undefined };
}
function verifierPurifications(): void {
  const B = jeu.bataille;
  // C567 (Thomas, 2026-12-22 11 h 21) : une escouade qui quitte la case ou tombe avant le dernier gardien fait échouer la
  // purification : un message, une fois ; les gardiens rentrent dans le foyer, qu'on peut purifier de nouveau
  for (const f of (jeu.foyers ?? []) as (Foyer & { par?: number })[]) {
    if (f.eteint || !f.gardiens?.some((g) => gardienActif(g))) continue;
    if (jeu.escouades.some((e) => e.tuile === f.tuile && e.vers === undefined && (e.pv ?? 1) > 0)) continue;
    const vaincue = f.par !== undefined && !jeu.escouades.some((e) => e.id === f.par);
    B.bandes = B.bandes.filter((b) => !f.gardiens!.includes(b.id));
    f.gardiens = [];
    f.par = undefined;
    journal.ajouter("alerte", tr("La purification a échoué"), tr(vaincue ? "L'escouade a été vaincue." : "L'escouade a quitté la région."));
  }
}
/**
 * D136 (Thomas, 2026-12-26 : « La purification ne marche toujours pas ») : le foyer ne s'éteignait qu'au changement de
 * mois (majFoyersJeu), jusqu'à 30 jours après le dernier gardien tombé, avec « Purifiez d'abord » entre-temps. Réglé
 * chaque jour maintenant.
 */
function purificationsDuJour(): void {
  if (!foyersEnJeu()) return;
  const B = jeu.bataille;
  // D134 (Thomas, 2026-12-26 : « arriver sur une tuile corrompue déclenche un combat. Et purifier déclenche un second
  // combat ») : un combat gagné par notre escouade sur la région du foyer vaut purification, sans second combat
  for (const f of (jeu.foyers ?? []) as Foyer[]) {
    if (f.eteint || f.gardiens?.length) continue;
    const ici = jeu.escouades.some((e) => e.tuile === f.tuile && e.vers === undefined && (e.pv ?? 1) > 0);
    if (ici && B.combats.some((c) => c.tuile === f.tuile)) f.bataille = true;
    else if (!ici) f.bataille = undefined;
    else if (f.bataille && !B.bandes.some((b) => b.pv > 0 && (b.tuile === f.tuile || b.vers === f.tuile))) f.gardiens = [-1];
  }
  for (const f of (jeu.foyers ?? []) as Foyer[]) {
    if (f.eteint || !f.gardiens?.length || f.gardiens.some((g) => gardienActif(g))) continue;
    f.eteint = true;
    f.gardiens = undefined;
    f.bataille = undefined;
    jeu.influence.clerge = Math.min(100, jeu.influence.clerge + CLERGE_PURIFIER);
    journal.ajouter("info", tr("Foyer purifié"), tr("Plus aucun mort ne sortira de cette région."));
  }
}
/**
 * D279 (Thomas, 2026-12-29 13 h 07 : « Comme règle ») : une escouade qui reste sur une lande maudite ou une région infestée
 * fait se relever les morts, même sans « Purifier ». Ce sont les mêmes gardiens : les battre purifie la région.
 * Une escouade blessée ne réveille rien : elle garde le temps de partir. Les régions fermées ou à nous ne comptent pas.
 */
const CAMPE_JOURS = 10;
function reveillerTerresMaudites(): void {
  // une fois par jour de jeu (combats() tourne plus souvent)
  const auj = Math.floor(horloge.jour);
  if (!foyersEnJeu() || jeu.campeJour === auj) return;
  jeu.campeJour = auj;
  const B = jeu.bataille, campe: Record<string, number> = {};
  for (const e of jeu.escouades) {
    const id = e.tuile, f = foyerSur(id);
    if (e.vers !== undefined || (e.pv ?? 1) < (e.pvMax ?? 1) * 0.5 || id === map.citadelle || map.fermees.has(id) || map.statuts.get(id)) continue;
    if (!f && (map.fiches[id]?.biome !== "landes" || (jeu.purifiees ?? []).includes(id) || ((jeu.foyers ?? []) as Foyer[]).some((x) => x.tuile === id))) continue;
    if (f?.gardiens?.length || B.combats.some((c) => c.tuile === id) || B.bandes.some((b) => b.pv > 0 && (b.tuile === id || b.vers === id))) continue;
    campe[id] = Math.max(campe[id] ?? 0, (jeu.campe?.[id] ?? 0) + 1);
    if (campe[id] < CAMPE_JOURS) continue;
    delete campe[id];
    if (!f) (jeu.foyers ??= []).push({ tuile: id, force: 1, depuis: horloge.jour });
    if (!purifier(id)) continue;
    const c = map.fiches[id], viser = () => cam.focus(c.x, c.y, Math.max(cam.zoom, 2));
    journal.ajouter("alerte", tr("Les morts se relèvent"), tr("Votre escouade est restée sur une terre maudite."));
    if (!jeu.campeVu) {
      jeu.campeVu = true;
      astuces.ajouterNotions([{ titre: tr("Les morts se relèvent"), texte: tr("Une escouade qui reste sur une lande maudite ou une région infestée réveille des squelettes. Battez-les pour purifier la région."), cibles: [], viser }]);
    }
  }
  jeu.campe = campe;
}
/** D263 : une escouade ne traverse pas la brume : elle se lève aussi sur le chemin le plus court vers la région, sans l'éclairer. */
function ouvrirChemin(r: number): void {
  const avant = new Map<number, number>([[map.citadelle, -1]]), file = [map.citadelle];
  while (file.length && !avant.has(r)) {
    const a = file.shift()!;
    for (const v of map.voisinsAPied(a, false)) if (!avant.has(v) && !map.fermees.has(v)) { avant.set(v, a); file.push(v); }
  }
  for (let i = avant.get(r); i !== undefined && i >= 0; i = avant.get(i)) if (map.hidden.has(i)) map.setHidden(i, false);
}
/**
 * D263 : objectif « purifier ». À son ouverture, ses régions sortent de la brume et sont infestées si elles ne le sont pas
 * déjà. Une région à nous à ce moment, ou déjà purifiée, compte comme faite ; une région encore fermée attend de s'ouvrir.
 */
function infesterObjectif(): void {
  const faites = new Set(jeu.purifiees ?? []), foyers = (jeu.foyers ??= []) as Foyer[], avant = faites.size;
  for (const f of foyers) if (f.eteint) faites.add(f.tuile);
  const m = OBJECTIFS[jeu.objectif]?.guide;
  if (m?.type === "purifier" && foyersEnJeu()) for (const r of m.regions ?? []) {
    if (map.fermees.has(r)) continue;
    const quoi = aInfester(faites.has(r), map.statuts.get(r), foyerSur(r));
    if (quoi === "infester") ouvrirChemin(r);
    if (map.hidden.has(r)) map.setHidden(r, false);
    if (quoi === "infester") foyers.push({ tuile: r, force: 1, depuis: horloge.jour });
    else if (quoi === "faite") { faites.add(r); const f = foyerSur(r); if (f) { f.eteint = true; f.gardiens = undefined; } }
  }
  if (faites.size !== avant) jeu.purifiees = [...faites];
}
function majFoyersJeu(): void {
  if (!foyersEnJeu() || !map.fiches[map.citadelle]) return;
  const B = jeu.bataille;
  verifierPurifications();
  const purifies = ((jeu.foyers ?? []) as Foyer[]).filter((f) => !f.eteint && f.gardiens?.length).map((f) => f.tuile);
  jeu.foyers = majFoyers((jeu.foyers ?? []) as Foyer[], {
    sources: sourcesFoyers(),
    possede: (id) => map.statuts.get(id) === "possede",
    // D90 : un gardien parti rôder (D85, après sa garde) ne retient plus le foyer : il s'éteint
    vivante: (id) => gardienActif(id),
    touche: (id) => jeu.escouades.some((e) => e.tuile === id) || B.combats.some((c) => c.tuile === id),
  }, horloge.jour);
  // C558 (Thomas, 2026-12-22 10 h 23 : « ça augmente l'influence du clergé ») : un foyer purifié (dernier gardien
  // tombé) donne +5 au Clergé, une fois, sans multiplier par l'année
  for (const f of jeu.foyers as Foyer[]) if (f.eteint && purifies.includes(f.tuile)) jeu.influence.clerge = Math.min(100, jeu.influence.clerge + CLERGE_PURIFIER);
}
const CLERGE_PURIFIER = 3;
/** Nos cases du bord, avec leur secteur et le nombre de cases à traverser depuis `depart`. */
function casesFront(depart: number): CaseFront[] {
  const pas = new Map<number, number>([[depart, 0]]);
  const file = [depart];
  while (file.length) {
    const a = file.shift()!;
    if (map.statuts.get(a) === "possede" && a !== depart) continue; // on s'arrête à la première de nos cases
    for (const v of graphe.voisins(a)) if (!pas.has(v)) { pas.set(v, pas.get(a)! + 1); file.push(v); }
  }
  const cit = map.fiches[map.citadelle];
  return map.fiches.filter((f) => f.id !== map.citadelle && map.statuts.get(f.id) === "possede" && !map.caseDEau(f.id) && map.voisinsTerre(f.id).some((v) => map.statuts.get(v) !== "possede"))
    .map((f) => ({ id: f.id, secteur: secteur(cit.x, cit.y, f.x, f.y), pas: pas.get(f.id) ?? Infinity, sansEscouade: !jeu.escouades.some((e) => e.tuile === f.id), batiment: jeu.batiments.has(f.id) }));
}
/**
 * Une vague depuis les foyers : `n` bandes de foyers différents, chacune sur un front différent (jamais le secteur de
 * l'attaque d'avant). Rend les bandes créées ; [] s'il n'y a aucun foyer actif.
 */
function vagueFoyers(famille: Famille, cranes: (force: number) => number, n: number, lune = false): Bande[] {
  if (!foyersEnJeu() || seigle.calme()) return [];
  majFoyersJeu();
  const B = jeu.bataille;
  const actifs = foyersActifs((jeu.foyers ?? []) as Foyer[], (id) => map.statuts.get(id) === "possede");
  if (!actifs.length) return [];
  const res: Bande[] = [];
  const exclus: number[] = [];
  // le front tourne : ni le secteur de la dernière attaque, ni (si possible) celui d'avant
  const interdits = [...(jeu.secteursRecents ?? (jeu.dernierSecteur !== undefined ? [jeu.dernierSecteur] : []))];
  for (let k = 0; k < Math.min(n, actifs.length); k++) {
    // un foyer qui ne mène qu'au front d'hier referait la même attaque : on tire d'abord parmi ceux qui ouvrent un
    // autre secteur (aucun des deux derniers, sinon pas le dernier), et seulement à défaut parmi tous
    const ouvre = (interdit: number[]) => actifs.filter((x) => !exclus.includes(x.tuile)
      && casesFront(x.tuile).some((c) => Number.isFinite(c.pas) && !interdit.includes(c.secteur)));
    const pool = [interdits, interdits.slice(0, 1)].map(ouvre).find((l) => l.length) ?? actifs;
    const f = tirerFoyer(pool, B.hasard(), exclus);
    if (!f) break;
    exclus.push(f.tuile);
    // audit 0.0.347 (41 bandes en M5 après 480 jours, joueur passif) : au-delà de BANDES_MAX bandes sur la carte, la
    // sortie renforce la bande la plus faible au lieu d'en ajouter une
    const vivantes = B.bandes.filter((x) => x.pv > 0);
    if (vivantes.length >= BANDES_MAX) {
      const faible = vivantes.filter((x) => x.cranes < plafondCranes() && !res.includes(x)).sort((x, y) => x.cranes - y.cranes)[0];
      if (faible) {
        B.renforcer(faible, Math.min(cranes(f.force), plafondCranes() - faible.cranes), horloge.jour);
        res.push(faible);
      }
      continue;
    }
    const occupe = B.bandes.some((b) => b.tuile === f.tuile);
    const depart = occupe ? sortiesAutour(f.tuile, 1)[0] : f.tuile;
    if (depart === undefined) continue;
    const b = B.ajouterBande(famille, cranes(f.force), depart, horloge.jour);
    const front = choisirFront(casesFront(depart), interdits, () => B.hasard());
    b.butFixe = true;
    b.corrompt = false;
    if (lune) b.lune = true;
    else b.hasard = true;
    if (front) {
      b.but = "cible";
      b.cible = front.id;
      interdits.unshift(front.secteur);
      jeu.dernierSecteur = front.secteur;
      jeu.secteursRecents = [front.secteur, ...(jeu.secteursRecents ?? []).filter((s) => s !== front.secteur)].slice(0, 2);
    } else b.but = "territoire";
    res.push(b);
  }
  return res;
}

/**
 * C555 (Thomas, 2026-12-22 10 h 12 : mission 5 trop dure) : champ de scénario "plafond_cranes": [[objectif, max], …] ;
 * à partir de l'objectif N (compté depuis 0 = nombre d'objectifs remplis), une bande au hasard ou de foyer a au plus
 * `max` crânes. Sans le champ : 5, rien ne change.
 */
function paliersCranes(): [number, number][] {
  const p = (SC as { plafond_cranes?: [number, number][] }).plafond_cranes;
  return jeu.mode === "campagne" && Array.isArray(p) ? [...p].sort((a, b) => a[0] - b[0]) : [];
}
function plafondCranes(): number {
  let m = 5;
  for (const [o, max] of paliersCranes()) if (jeu.objectif >= o) m = max;
  return m;
}
function plafonner(n: number): number { return Math.max(1, Math.min(n, plafondCranes())); }
/** C555 : tant que le premier palier tient, la pression est réduite (attaques écrites plafonnées, sorties espacées). */
function palierCalme(): boolean {
  const p = paliersCranes();
  return p.length > 1 && jeu.objectif >= p[0][0] && jeu.objectif < p[1][0];
}
function cranesEcrits(n: number): number { return palierCalme() ? plafonner(n) : n; }
/**
 * C555 bis (Thomas, 2026-12-22 10 h 21 : « ça reste la campagne tutoriel et elle est vraiment hardcore ») : avec des
 * paliers de crânes, au plus 1 bande au hasard ou de foyer en vie pendant le premier palier, 2 ensuite ; les sorties au
 * hasard sont deux fois plus espacées ; une lune de sang sort en 2 groupes au plus.
 */
/** C560 : bandes ennemies en vie, toutes origines, sauf les gardiens d'un foyer qu'on purifie. */
function bandesEnVie(): number {
  return jeu.bataille.bandes.filter((b) => b.pv > 0 && !b.gardien).length;
}
const BANDES_TOTAL_APRES = 3;
/**
 * C570 (fil TROUPES, 2026-12-22) : plafond de bandes du scénario. Champ « bandes_max » [[objectif, n], …] : au plus n
 * bandes MENAÇANTES (C564) en vie, écrites comprises, gardiens exclus ; une attaque écrite attend sa place. Sans ce
 * champ : s05 garde sa règle (3 bandes en vie après le premier palier de crânes).
 */
function plafondBandes(): number | null {
  const t = (SC as { bandes_max?: [number, number][] }).bandes_max;
  if (Array.isArray(t) && t.length) {
    let n: number | null = null;
    for (const [o, m] of [...t].sort((a, b) => a[0] - b[0])) if (jeu.objectif >= o) n = m;
    return n;
  }
  return paliersCranes().length && !palierCalme() ? BANDES_TOTAL_APRES : null;
}
function bandesPourPlafond(): number {
  if (!Array.isArray((SC as { bandes_max?: unknown }).bandes_max)) return bandesEnVie();
  return jeu.bataille.bandes.filter((b) => b.pv > 0 && !b.gardien && bandeMenace(b)).length;
}
function plafondAtteint(): boolean {
  const n = plafondBandes();
  return n !== null && bandesPourPlafond() >= n;
}
function bandesHasardMax(): number {
  if (!paliersCranes().length) return BANDES_HASARD_MAX;
  return palierCalme() ? 1 : 2;
}
/**
 * s05 rév. 54 : pendant « tenir jusqu'à la lune » et pendant les vagues finales, seules les bandes écrites sortent :
 * plus de sortie au hasard, de foyer ni de lune de sang par défaut.
 */
function silenceFinal(): boolean {
  if (jeu.mode !== "campagne" || !(SC as { vagues_finales?: unknown }).vagues_finales) return false;
  const o = OBJECTIFS[jeu.objectif];
  if (!o) return false;
  if (o.id === "final") return true;
  const sc = SC.objectifs.find((x) => x.id === o.id) as { mesure?: { type?: string }; delai_lune?: number } | undefined;
  // D219 : l'objectif dont la fin appelle la Lune Noire se prépare au calme
  const ld = SC.lune_sang_date as { objectif: string; noire?: boolean }[] | undefined;
  return sc?.mesure?.type === "tenir_lune" || sc?.delai_lune !== undefined || (Array.isArray(ld) && ld.some((l) => l.noire && l.objectif === o.id));
}

function apparition(famille: Famille): void {
  jeu.bataille.plafondCranes = plafondCranes();
  if (!dev.actif("attaques") || silenceFinal()) return;
  rotationBandes();
  // C555 bis, puis C564 (Thomas, 2026-12-22 10 h 55 : « année 3 février, pas vu un ennemi ») : sorties au hasard
  // 1,5 fois plus espacées (au lieu de 2) quand la mission a des paliers de crânes
  if (paliersCranes().length && jeu.bataille.hasard() < 1 / 3) return;
  // C518 (Thomas, 2026-12-21 21 h 56 : « je ne sais pas laquelle est celle à abattre, autant n'en mettre qu'une seule ») :
  // pendant un objectif « détruire telle attaque », aucune bande au hasard ne sort : la seule bande nouvelle est la cible
  const fmC = OBJECTIFS[jeu.objectif]?.id === "final" ? (SC.objectif_final_mesure as { type?: string } | undefined) : undefined;
  if (fmC?.type === "attaque_detruite") return;
  if (jeu.mode === "campagne" && (jeu.mission ?? 1) <= 2) {
    // les attaques écrites dans l'atelier gardent leur place dans le plafond de 2 (fil des événements, révision 10)
    const reservees = (SC.attaques ?? []).filter((a) => (jeu.attaquesEcrites ??= {})[a.id] !== -1).length;
    if ((jeu.attaques ?? 0) + reservees >= ATTAQUES_MAX_S01) return;
  } else if (plafondAtteint()) return;
  else if (jeu.bataille.bandes.filter((b) => b.pv > 0 && (paliersCranes().length ? !b.gardien && !Object.values(jeu.bandesEcrites ?? {}).includes(b.id) && bandeMenace(b) : !b.butFixe || b.hasard)).length >= bandesHasardMax()) return;
  // C443 (Thomas, 2026-12-21 10 h 29 : « j'arrive à l'année 3, j'ai toujours pas d'attaque » en mission 5) : dès la
  // mission 3 et en partie libre, le plafond ne compte que les bandes au hasard présentes sur la carte, pas les attaques
  // écrites à venir (s05 en a 3, ce qui bloquait toute bande au hasard pendant la mission)
  const annee = anneeDu(horloge.jour);
  // la première attaque de la partie est une petite bande : l'escouade de base doit la gagner (Thomas, 2026-12-17)
  // C544 : crescendo par année (réglages CRESCENDO, src/data/seuils.ts)
  const an = annee + 1;
  const cranesDe = (force: number, lune: boolean) => plafonner(cranesBande(an, force, lune, jeu.bataille.hasard()));
  // C540 : depuis les foyers (2 ou 3 à la fois sous la lune de sang), chacun sur son front ; sinon comme avant
  // audit 0.0.347 : dès la mission 3 de campagne, la lune de sang a sa propre vague ; une sortie du mois qui tombe
  // cette nuit-là reste une sortie ordinaire (une bande, comptée dans le plafond)
  const sangIci = map.sang && !(jeu.mode === "campagne" && (jeu.mission ?? 1) >= 3);
  const vague = vagueFoyers(famille, (force) => cranesDe(force, sangIci), sangIci ? 3 : 1, sangIci);
  if (vague.length) {
    jeu.premiereAttaque = true;
    jeu.attaques = (jeu.attaques ?? 0) + 1;
    return;
  }
  if (carteSaturee()) { renforcerPlusFaible(cranesDe(1, false)); return; }
  const tuile = caseApparition();
  if (tuile === null) return;
  jeu.premiereAttaque = true;
  jeu.attaques = (jeu.attaques ?? 0) + 1;
  jeu.bataille.ajouterBande(famille, cranesDe(1, false), tuile, horloge.jour);
}

/** recherches_bloquees : objet { onglets, ids } ou simple liste d'ids (s05 rév. 1 : ["age5"]). */
function blocagesScenario(): { onglets?: string[]; ids?: string[] } {
  const rb = SC.recherches_bloquees as unknown;
  return Array.isArray(rb) ? { ids: rb as string[] } : ((rb as { onglets?: string[]; ids?: string[] }) ?? {});
}

type AttaqueIncendie = NonNullable<typeof SC.attaques>[number] & { bandes?: number; mise_en_scene?: { annonce?: { titre?: string; texte?: string } } };

/**
 * C449 (s05 rév. 32) : la case à incendier : une case à vous, avec un bâtiment, à la frontière (une voisine n'est pas à
 * vous), jamais la citadelle ; de préférence au contact de la brume ou d'une lande, puis la plus proche de `pres`.
 */
function cibleIncendie(pres: number): number | null {
  const fp = map.fiches[pres];
  const cand = map.fiches.filter((f) => f.id !== map.citadelle && map.statuts.get(f.id) === "possede" && !map.caseDEau(f.id) && jeu.batiments.has(f.id) && map.voisinsTerre(f.id).some((v) => map.statuts.get(v) !== "possede"));
  if (!cand.length) return caseRessourceProche(pres);
  const note = (id: number): number => (map.voisinsTerre(id).some((v) => map.hidden.has(v) || map.fiches[v]?.biome === "landes") ? 0 : 1);
  const d = (f: { x: number; y: number }): number => (fp ? Math.hypot(f.x - fp.x, f.y - fp.y) : 0);
  cand.sort((p, q) => note(p.id) - note(q.id) || d(p) - d(q));
  return cand[0].id;
}

/** C449 : n cases de sortie différentes hors du territoire, les plus proches de la case visée (par la terre). */
function sortiesAutour(cible: number, n: number): number[] {
  const vus = new Set([cible]);
  const file = [cible];
  const res: number[] = [];
  while (file.length && res.length < n) {
    const a = file.shift()!;
    for (const v of map.voisinsTerre(a)) {
      if (vus.has(v)) continue;
      vus.add(v);
      file.push(v);
      if (map.statuts.get(v) !== "possede" && !map.fermees.has(v) && map.fiches[v]?.biome !== "lac" && !jeu.bataille.bandes.some((b) => b.tuile === v) && res.length < n) res.push(v);
    }
  }
  return res;
}

/**
 * C449 (Thomas, 2026-12-21 10 h 40 : « choisir une case à la frontière, faire converger plusieurs ennemis dessus et lui
 * foutre le feu ; sinon on ne comprend pas ») : annonce, caméra sur la case visée, trois bandes à torches qui sortent de
 * trois cases différentes et arrivent à quelques jours d'écart.
 */
function lancerIncendie(a: AttaqueIncendie): void {
  const B = jeu.bataille;
  const vise = cibleIncendie(a.tuile);
  const n = Math.max(1, a.bandes ?? 1);
  if (vise === null) {
    const b = B.ajouterBande(a.famille as Famille, cranesEcrits(a.cranes), horsTerritoire(a.tuile), horloge.jour);
    (jeu.bandesEcrites ??= {})[a.id] = b.id;
    b.butFixe = true;
    b.corrompt = false;
    b.incendie = true;
    b.but = "territoire";
    return;
  }
  jeu.incendieVise = vise;
  jeu.feuLimite = (a as { feu_limite?: { cases?: number } }).feu_limite ? vise : undefined;
  // s05 rév. 40 (Thomas, 2026-12-21 17 h 03) : apparition « sur_cible » : par exception, les bandes surgissent sur la
  // case visée, sans marcher, et le feu prend aussitôt
  const surCible = (a as { apparition?: string }).apparition === "sur_cible";
  const sorties = surCible ? Array.from({ length: n }, () => vise) : sortiesAutour(vise, n);
  while (sorties.length < n) sorties.push(sorties[sorties.length - 1] ?? horsTerritoire(a.tuile));
  sorties.forEach((t, i) => {
    const b = B.ajouterBande(a.famille as Famille, cranesEcrits(a.cranes), t, horloge.jour);
    if (i === 0) (jeu.bandesEcrites ??= {})[a.id] = b.id;
    b.butFixe = true;
    b.corrompt = false;
    b.incendie = true;
    b.but = "cible";
    b.cible = vise;
    // quelques jours d'écart entre les bandes (la bande attend avant de partir)
    b.repos = surCible ? horloge.jour : horloge.jour + 3 * i;
  });
  const an = a.mise_en_scene?.annonce;
  if (an?.titre) fenetresEnAttente.push({ titre: an.titre, texte: an.texte ?? "" } as NonNullable<(typeof fenetresEnAttente)[number]>);
  const f = map.fiches[vise];
  if (f) cam.focus(f.x, f.y, 2.2);
}

/** s05 : la case possédée avec un bâtiment (hors citadelle) la plus proche d'une case, en nombre de pas. */
function caseRessourceProche(depart: number): number | null {
  const vu = new Set([depart]);
  let front = [depart];
  while (front.length) {
    // s05 rév. 9 : de préférence une case sans escouade (non défendue)
    const ok0 = front.filter((i) => i !== map.citadelle && map.statuts.get(i) === "possede" && !map.caseDEau(i) && jeu.batiments.has(i));
    const ok = ok0.filter((i) => !jeu.escouades.some((e) => e.tuile === i)).concat(ok0.filter((i) => jeu.escouades.some((e) => e.tuile === i)));
    if (ok.length) return ok[0];
    const suiv: number[] = [];
    for (const i of front) for (const j of map.voisins(i)) if (!vu.has(j)) { vu.add(j); suiv.push(j); }
    front = suiv;
  }
  return null;
}

/** C494 : cases à vous dont la perte isolerait au moins une autre case (la préférée du scénario d'abord). */
function casesPassage(prefere?: number): number[] {
  const avant = new Set(casesIsolees());
  const res: number[] = [];
  for (const [id, st] of [...map.statuts]) {
    if (st !== "possede" || id === map.citadelle || map.caseDEau(id) || (jeu.contestees ?? []).includes(id)) continue;
    jeu.contestees.push(id);
    const apres = casesIsolees().filter((x) => !avant.has(x) && x !== id);
    jeu.contestees.pop();
    if (apres.length) res.push(id);
  }
  return res.sort((a, b) => (a === prefere ? -1 : b === prefere ? 1 : 0));
}

function lancerCoupeRoute(a: NonNullable<typeof SC.attaques>[number]): void {
  const B = jeu.bataille;
  const prefere = (a as { tuile?: number }).tuile ?? 29;
  const pass = casesPassage(prefere)[0];
  const ax = a as { annonce?: { titre?: string; texte?: string } };
  // D131 (« La route d'Hautecombe ») : rien à couper parce que la région est isolée dès le départ ; la bande barre alors
  // la case du chemin (« @relais ») au lieu d'aller prendre la région isolée, que le joueur ne peut pas encore défendre
  const barre = pass === undefined && casesIsolees().length > 0 && map.statuts.get(prefere) !== "possede" && !map.fermees.has(prefere);
  if (barre) {
    const g = B.ajouterBande(a.famille as Famille, cranesEcrits(a.cranes), prefere, horloge.jour);
    (jeu.bandesEcrites ??= {})[a.id] = g.id;
    g.butFixe = true;
    g.corrompt = false;
    g.but = "annexer";
    g.cible = prefere;
    if (ax.annonce?.titre) journal.ajouter("alerte", tr(ax.annonce.titre), tr(ax.annonce.texte ?? ""));
    son.jouer("alarme");
    return;
  }
  // sans point de passage : la bande sort quand même ; l'objectif se valide dès qu'elle est détruite
  const vise = pass ?? caseRessourceProche(a.tuile ?? map.citadelle);
  const dehors = vise !== null && vise !== undefined ? map.voisinsAPied(vise, false).filter((v) => map.statuts.get(v) !== "possede" && !map.fermees.has(v) && !map.caseDEau(v)) : [];
  const sortie = dehors[0] ?? caseApparition() ?? horsTerritoire(a.tuile ?? map.citadelle);
  const b = B.ajouterBande(a.famille as Famille, cranesEcrits(a.cranes), sortie, horloge.jour);
  (jeu.bandesEcrites ??= {})[a.id] = b.id;
  b.butFixe = true;
  b.corrompt = false;
  if (vise !== null && vise !== undefined) { b.but = "cible"; b.cible = vise; } else b.but = "territoire";
  if (ax.annonce?.titre) journal.ajouter("alerte", tr(ax.annonce.titre), tr(ax.annonce.texte ?? ""));
  son.jouer("alarme");
}

/** Apparitions, combats, ravages ; une escouade vaincue meurt. */
function combats(): void {
  if (!map.ready || !centreAuDepart) return;
  const B = jeu.bataille;
  // scénario 1 : seulement des squelettes, plus de loups ni de brigands pour l'instant (Thomas, 2026-12-17)
  // pleine lune : les morts se lèvent (l'engeance de la brume les nuits de lune de sang) ; chaque mois, brigands ou bêtes
  const pleine = map.nuit > 0.5;
  // la première année, on laisse le joueur en paix (Thomas, 2026-12-16) : rien n'apparaît avant l'an 2
  // D233 : un scénario peut raccourcir cette paix (jours depuis le début du chapitre)
  const pj = (SC as { paix_jours?: number }).paix_jours;
  // D441 : pendant les nuits de Corvaux, seules viennent les bandes que les feux annoncent
  const nuitsCorvaux = !!jeu.feux_corvaux && (mesureEnCours() as MesureFeux)?.type === "feux";
  const paix = nuitsCorvaux || racine.calme() || seigle.calme() || (pj === undefined ? horloge.jour < 360 : horloge.jour < jeu.debutPartie + pj);
  // corruption v3 : bandes de morts rares, vers les mois 1-2, 3-4 et 9 de chaque année ; l'engeance aux lunes de sang
  const moisAn = Math.floor((((horloge.jour - jeu.debutPartie) % 360) + 360) % 360 / 30);
  // audit 0.0.345 : dès la mission 3 de campagne, la lune de sang a sa propre vague (banderLuneDeSang ou l'attaque
  // écrite) ; elle n'en lance pas une seconde ici
  const sangACoté = map.sang && jeu.mode === "campagne" && (jeu.mission ?? 1) >= 3;
  if (pleine && !dejaPleine && !paix && !sangACoté && (map.sang || [1, 3, 8].includes(moisAn))) apparition("morts");
  dejaPleine = pleine;
  // D330 : en partie libre, seules les petites bandes de contact viennent avant la fin de la première année ; les sorties au hasard attendent toujours l'an 2
  const cd = (SC as { contact_des?: number }).contact_des;
  garantirContact(paix && (cd === undefined || horloge.jour < jeu.debutPartie + cd));
  verifierPurifications();
  reveillerTerresMaudites();
  purificationsDuJour();
  const mois = Math.floor(horloge.jour / 30);
  if (mois !== moisApparition) {
    // C540 : des foyers forts font sortir des bandes plus souvent
    majFoyersJeu();
    const surplus = foyersActifs((jeu.foyers ?? []) as Foyer[], (id) => map.statuts.get(id) === "possede").reduce((s, f) => s + f.force - 1, 0);
    if (moisApparition >= 0 && !paix && B.hasard() < Math.min(0.6, 0.3 + 0.05 * surplus)) apparition("morts");
    moisApparition = mois;
  }
  // attaques écrites dans l'atelier (Thomas, 2026-12-17 : « fais venir un groupe d'ennemis par le sud autour de
  // l'objectif 6 ») : le compte à rebours part à l'ouverture de l'objectif, puis la bande sort de sa case de départ
  jeu.attaquesEcrites ??= {};
  for (const a of SC.attaques ?? []) {
    const etat = jeu.attaquesEcrites[a.id];
    if (etat === -1) continue;
    if (etat === undefined) {
      // C507 : une attaque du calendrier du metteur sort au jour tiré par la graine, quel que soit le jeu du joueur
      const jc = jeu.calendrier?.attaques[a.id];
      if (jc !== undefined) {
        if (horloge.jour >= jeu.debutPartie + jc) jeu.attaquesEcrites[a.id] = horloge.jour - (a.delai_jours ?? 0);
        continue;
      }
      if (a.quand === "objectif" && OBJECTIFS[jeu.objectif]?.id === a.objectif) jeu.attaquesEcrites[a.id] = horloge.jour;
      // s05 rév. 9 : l'objectif visé attend la perte d'une case (champ attend) : l'attaque part dès que l'objectif d'avant est tenu
      const oc0 = OBJECTIFS[jeu.objectif];
      if (a.quand === "objectif" && OBJECTIFS[jeu.objectif + 1]?.id === a.objectif && oc0 && jeu.objFin[oc0.id] !== undefined) jeu.attaquesEcrites[a.id] = horloge.jour;
      // s03 rév. 9 : la bande sort dès que l'événement nommé est réglé (le cairn de la lande), quelle que soit l'option
      const ev = (a as { evenement?: string }).evenement;
      // D326 : `si_choix`, l'attaque ne vient que si l'une de ces options a été prise (la charrette dans la neige)
      if (a.quand === "apres_evenement" && ev && jeu.evenementsFaits.includes(ev)) jeu.attaquesEcrites[a.id] = a.si_choix && !a.si_choix.options.includes((jeu.optionsChoisies ?? {})[a.si_choix.evenement] ?? -1) ? -1 : horloge.jour;
      // s03 rév. 10 (Thomas, 2026-12-19 14 h 46) : la nuit de la lune de sang n° rang, même pendant la paix de l'an 1
      const rang = (a as { rang?: number }).rang ?? 1;
      if (a.quand === "lune_sang" && (SANG_DATE.ajout ? jeu.lunesEcrites ?? 0 : jeu.lunesSang) >= rang && map.sang && map.nuit > 0.5) jeu.attaquesEcrites[a.id] = horloge.jour;
      continue;
    }
    if (a.si_sort && a.si_sort !== jeu.sortFin) { jeu.attaquesEcrites[a.id] = -1; continue; }
    if (horloge.jour < etat + (a.delai_jours ?? 0)) continue;
    // D97 (« Avant eux ») : le joueur est arrivé le premier, la bande renonce
    if ((a as { si_libre?: boolean }).si_libre && map.statuts.get(a.tuile) === "possede") { jeu.attaquesEcrites[a.id] = -1; continue; }
    // C560 (s05) : après l'objectif 3, 3 bandes en vie au plus, écrites comprises (gardiens exclus) : l'attaque attend
    // D148 : une attaque « prioritaire » n'attend pas sa place. Des bandes endormies au loin tenaient les 3 places :
    // « garde_cote » ne sortait jamais, et « tenir » restait bloqué sous une Lune Noire sans un seul assaut.
    if (a.but !== "incendier" && !(a as { prioritaire?: boolean }).prioritaire && plafondAtteint()) continue;
    // la région de sortie et ses voisines sont prises : l'attaque attend que la place se libère
    // (« coupe_route » n'a pas de région écrite, lancerCoupeRoute la choisit : l'attendre ici bloquait le chapitre 4, D444)
    const sortie = (a.origine === "sacrifice" ? jeu.sacrifice?.region : undefined) ?? (a.tuile as number | undefined);
    if (a.but !== "incendier" && (a.but as string) !== "garder" && sortie !== undefined && chercherSortie(sortie) === undefined) continue;
    jeu.attaquesEcrites[a.id] = -1;
    jeu.attaques = (jeu.attaques ?? 0) + 1;
    jeu.premiereAttaque = true;
    if (a.but === "incendier") {
      lancerIncendie(a as AttaqueIncendie);
      continue;
    }
    // C494 (s04 rév. 37) : cible « passage » = une case à vous dont la perte isole une autre case ; la bande sort d'une
    // case voisine hors du territoire et vient s'y installer pour couper la route
    if ((a as { cible?: string }).cible === "passage") {
      lancerCoupeRoute(a);
      continue;
    }
    // s03 rév. 26 / s04 rév. 29 / s05 rév. 13 (C362, Thomas, 2026-12-20 10 h 41) : origine_biome « lande » = la lande
    // maudite la plus proche de la citadelle ; sinon la case du scénario
    // C540 (brief troupes §14) : une attaque de lune de sang qui marche sur la citadelle sort des foyers, en 2 ou 3
    // groupes sur des fronts différents (sauf si l'objectif final suit cette bande-là)
    const fmA = SC.objectif_final_mesure as { type?: string } | undefined;
    if (a.quand === "lune_sang" && a.but === "citadelle" && fmA?.type !== "attaque_detruite") {
      // audit 0.0.347 : les groupes se partagent les crânes écrits (3 crânes = 2 + 1), sans bonus de force du foyer
      const k = Math.min(cranesEcrits(a.cranes) >= 4 && !paliersCranes().length ? 3 : 2, nbFoyersActifs()) || 1;
      const parts = partager(cranesEcrits(a.cranes), k);
      let i = 0;
      const vague = vagueFoyers(a.famille as Famille, () => parts[i++] ?? 1, parts.length, true);
      if (vague.length) {
        (jeu.bandesEcrites ??= {})[a.id] = vague[0].id;
        continue;
      }
    }
    const rendue = a.origine === "sacrifice" ? jeu.sacrifice?.region : undefined;
    let depart = regionDepart(a.tuile, rendue, (a as { origine_biome?: string }).origine_biome === "lande", landeProche());
    // D432 : l'embuscade sort d'une région voisine de la charrette, ou de celle d'après, pas encore à vous ; sinon de sa lande
    if ((a.but as string) === "escorte" && jeu.escorte) {
      const libre = (r: number): boolean => !map.statuts.get(r) && !map.fermees.has(r) && map.fiches[r].biome !== "lac" && !B.bandes.some((b) => b.pv > 0 && b.tuile === r);
      depart = [regionCharrette(jeu.escorte), regionDevant(jeu.escorte)].flatMap((r) => map.voisinsTerre(r)).find(libre) ?? depart;
    }
    // D441 : la bande retranchée tient SA région, même encore fermée au joueur
    if ((a.but as string) !== "garder") {
      if (map.fermees.has(depart)) depart = landeProche() ?? caseApparition() ?? depart;
      depart = horsTerritoire(depart, rendue !== undefined || (a as { interieur?: boolean }).interieur);
      depart = sortieLibre(depart);
    }
    // D444 : `cranes_tard`, la même bande un an plus tard. Les bandes gagnent 30 % par an : un joueur lent, avec sa seule
    // escouade, ne pouvait plus battre celle du pont
    const tard = (a as { cranes_tard?: number }).cranes_tard;
    const b = B.ajouterBande(a.famille as Famille, cranesEcrits(tard !== undefined && multAnnee(horloge.jour) > 1 ? tard : (a as { moins_par_soutien?: boolean }).moins_par_soutien ? lepreux.cranes(a.cranes) : a.cranes), depart, horloge.jour);
    (jeu.bandesEcrites ??= {})[a.id] = b.id;
    if (a.but) {
      b.butFixe = true;
      b.corrompt = false;
      b.but = a.but as typeof b.but;
      if (a.but === "annexer") b.cible = depart;
      // D432 : la bande vise la charrette escortée, où qu'elle soit
      if ((a.but as string) === "escorte") { b.but = "cible"; b.suitCharrette = true; b.cible = jeu.escorte ? regionCharrette(jeu.escorte) : depart; }
      // s05 rév. 1 : « case_ressource » = la case à vous, avec un bâtiment, la plus proche de la sortie de la bande
      if (a.but === "case_ressource") {
        const vise = caseRessourceProche(a.tuile);
        if (vise !== null) { b.but = "cible"; b.cible = vise; } else b.but = "territoire";
      }
      if (a.vise !== undefined) { b.but = "cible"; b.cible = a.vise; }
      if (a.but === "herboristerie") journal.ajouter("alerte", tr("Squelettes vers l'Herboristerie"), tr("S'ils y restent, ils la détruiront. Envoyez l'escouade."));
      // campagne 2 : deux bandes de voleurs, une par lande ; chacune repart par `sortie` avec son sac
      if ((a.but as string) === "racine") {
        Object.assign(b, { but: "cible", cible: a.vise, camp: "racine", racine: 0, origine: a.sortie, replisMax: 0 });
        journal.ajouter("alerte", tr("Les hommes payés reviennent"), tr("Ils marchent sur une Herboristerie pour arracher la racine."));
      }
      // D441 : retranchée sur sa région, qu'elle regagne toujours ; seule « Provoquer » l'en fait sortir
      if ((a.but as string) === "garder") { b.but = "cible"; b.cible = b.retranchee = depart; journal.ajouter("alerte", tr("Bande retranchée"), tr("Trop forte sur son pont. Placez l'escouade en face, puis touchez la bande et « Provoquer ».")); }
      // campagne 2, chapitre 4 : la maison de soins, si elle est à nous
      if (a.but === "maison_soins") {
        const vise = SC.maladie?.maison_soins?.region;
        if (vise !== undefined && map.statuts.get(vise) === "possede") { b.but = "cible"; b.cible = vise; } else b.but = "territoire";
      }
    }
    // C252 (Thomas, 2026-12-19 14 h 07) : comme pour les quêtes, la caméra zoome sur la bande qui sort, puis dézoome
    // C566 (Thomas, 2026-12-22 11 h 21 : « encore un zoom sur l'ancienne tuile de l'incendie ») : la caméra va là où la
    // bande sort vraiment (depart), et seulement si la règle de la brume (C562) permet de l'y voir ; sinon aucun zoom
    const fb = map.fiches[depart];
    const voitSortie = !map.hidden.has(depart) || map.statuts.get(depart) === "possede" || map.voisins(depart).some((v) => map.statuts.get(v) === "possede");
    if (fb && voitSortie) {
      // C294 (Thomas, 2026-12-19 17 h 59) : au dézoom, on revient où était la caméra, pas au centre de la carte
      const avant = { x: cam.cx, y: cam.cy, z: cam.zoom };
      cam.focus(fb.x, fb.y, 2.5);
      setTimeout(() => cam.focus(avant.x, avant.y, avant.z), 3500);
    }
  }
  // s05 rév. 9 (audit) : garantie « jusqu_a case_perdue » : tant qu'aucune case n'est perdue depuis la sortie de la bande,
  // une nouvelle bande sort tous les 20 jours si la précédente n'est plus là
  for (const a of SC.attaques ?? []) {
    const ga = (a as { garantie?: { jusqu_a?: string } }).garantie;
    if (!ga || ga.jusqu_a !== "case_perdue" || jeu.attaquesEcrites[a.id] !== -1) continue;
    const g = ((jeu.garanties ??= {})[a.id] ??= { jour: horloge.jour, perdues: (jeu.perdues ?? []).length + (jeu.reprises ?? []).length });
    if ((jeu.perdues ?? []).length + (jeu.reprises ?? []).length > g.perdues) continue;
    if (horloge.jour < g.jour + 20 || B.bandes.some((b) => b.id === jeu.bandesEcrites?.[a.id])) continue;
    g.jour = horloge.jour;
    // C415 : la relance sort d'une case au hasard hors du territoire, jamais la même que la fois d'avant
    const sortie = caseApparition() ?? horsTerritoire(a.tuile);
    const b = B.ajouterBande(a.famille as Famille, cranesEcrits(a.cranes), sortie, horloge.jour);
    (jeu.bandesEcrites ??= {})[a.id] = b.id;
    b.butFixe = true;
    b.corrompt = false;
    // C449 : la relance d'un incendie vise la même case (ou une autre case de frontière), torches comprises
    const vise = a.but === "incendier" ? (jeu.incendieVise !== undefined && map.statuts.get(jeu.incendieVise) === "possede" && jeu.batiments.has(jeu.incendieVise) ? jeu.incendieVise : cibleIncendie(sortie)) : caseRessourceProche(sortie);
    if (a.but === "incendier") { b.incendie = true; if (vise !== null) jeu.incendieVise = vise; }
    if (vise !== null) { b.but = "cible"; b.cible = vise; } else b.but = "territoire";
  }
  // choix durs : un « retour » arrive une seule fois, à son jour, dans la cloche ou dans la fenêtre « Conséquence » (D114)
  if (jeu.echos?.length) majConsequences();
  // s05 rév. 54 (Thomas, 2026-12-22 10 h 21) : vagues finales : pendant la fin, une bande à la fois, la première dès
  // l'ouverture ; D468 : remplacées par des assauts à dates fixes (src/core/assauts_noire.ts)
  {
    const vf = (SC as { vagues_finales?: { reveil_jours?: number; butin?: Record<string, number>; assauts?: Assaut[] } }).vagues_finales;
    // D148 (Thomas, 2026-12-26 14 h 48 : « il n'y a aucun assaut, aucune attaque ») : les assauts commencent dès que la
    // Lune Noire se lève, même si l'objectif d'avant n'est pas rempli
    // audit 23/12 (constat 13) : partie gagnée = plus de vagues ni de Peur rendue (recharger rejouait le −4)
    if (vf && jeu.mode === "campagne" && !jeu.victoire && noireEnCours() && dev.actif("attaques")) {
      const v = (jeu.vagueFin ??= { sorties: [] });
      const enCours = B.bandes.find((x) => x.id === v.bande && x.pv > 0);
      const vivante = !!enCours;
      // D172 : une partie commencée avant la correction garde sa bande en cours : elle passe elle aussi à l'assaut
      if (enCours && !enCours.assaut) {
        enCours.assaut = true;
        enCours.dort = false;
        if (enCours.vers === undefined) enCours.presse = true;
      }
      // D468 : les bandes des assauts abattues depuis la dernière fois
      const abattues = (v.bandes ?? []).filter((id) => !B.bandes.some((x) => x.id === id && x.pv > 0));
      if (abattues.length) v.bandes = v.bandes!.filter((id) => !abattues.includes(id));
      if (!vivante && v.bande !== undefined) abattues.push(v.bande);
      for (const _ of abattues) {
        // C559 : chaque bande finale abattue fait redescendre la Peur de 4 de plus que le barème des victoires
        jeu.effrayer(-4, "Victoires");
        v.bande = undefined; v.mort = horloge.jour;
        // D150 : plus rien ne pousse sous la Lune Noire : chaque bande abattue rend le grain qu'elle avait volé
        if (vf.butin && noireEnCours()) {
          for (const [k, n] of Object.entries(vf.butin)) {
            const s = k as Stock;
            jeu.stocks[s] = Math.max(jeu.stocks[s], Math.min(jeu.capacite(s), jeu.stocks[s] + n));
          }
          if (!v.grain) journal.ajouter("alerte", tr("Grain repris"), tr("La bande abattue traînait des sacs volés : {n} /f reviennent dans vos réserves.").replace("{n}", String(vf.butin.nourriture ?? 0)));
          v.grain = true;
        }
      }
      const finN = finNoire();
      // D178 : la durée passée, plus aucun nouvel assaut : il reste à chasser les bandes encore sur nos terres
      const assezDure = finN !== null && horloge.jour >= finN;
      if (assezDure && !v.dite) {
        v.dite = true;
        // D468 : la lune s'en va, les bandes qui restent perdent la moitié de leur vie : la fin ne traîne pas
        for (const b of B.bandes) if (b.assaut && b.pv > 0) b.pv = Math.min(b.pv, Math.ceil(b.pvMax / 2));
        if (bandesSurNosTerres().length) journal.ajouter("alerte", tr("La Lune Noire faiblit"), tr("Les dernières bandes perdent leurs forces. Chassez-les de vos terres, et la lune reviendra."));
      }
      if (vf.assauts && !assezDure && noireCourante) lancerAssaut(vf.assauts, v, horloge.jour - noireCourante.jour);
      // D172 : sous la Lune Noire, les bandes endormies se relèvent une à une et marchent sur nos terres, la plus proche
      // d'abord ; jamais plus de deux bandes d'assaut à la fois
      if (vf.reveil_jours && !assezDure && horloge.jour >= (v.reveil ??= horloge.jour + vf.reveil_jours) && B.bandes.filter((x) => x.assaut && x.pv > 0).length < 2) {
        const terres = [...map.statuts].filter(([id, st]) => st === "possede" && !map.caseDEau(id)).map(([id]) => map.fiches[id]);
        const loinDe = (t: number) => Math.min(...terres.map((f) => Math.hypot(f.x - map.fiches[t].x, f.y - map.fiches[t].y)));
        const b = B.bandes.filter((x) => x.dort && !x.gardien && x.pv > 0 && x.vers === undefined && !map.fermees.has(x.tuile)).sort((p, q) => loinDe(p.tuile) - loinDe(q.tuile))[0];
        if (b) {
          b.dort = false;
          b.eveilA = horloge.jour;
          b.dortSur = undefined;
          b.butFixe = b.assaut = b.presse = true;
          b.corrompt = false;
          b.but = "territoire";
          b.cible = undefined;
          v.reveil = horloge.jour + vf.reveil_jours;
        }
      }
    }
  }
  // C439 (Thomas, 2026-12-21 10 h 14 : « ça spoil ») : plus d'alerte quand une bande se met en marche ; c'est la carte
  // qui montre le danger (flèche rouge à la frontière, C414). L'alerte d'invasion ci-dessous reste.
  // C328 (Thomas, 2026-12-19 21 h 32) : des monstres entrent sur nos terres → alerte (notification avec viseur), temps à ×1,
  // et la case envahie pulse en rouge tant qu'ils y sont
  const envahies = new Set<number>();
  for (const b of B.bandes) {
    if (map.statuts.get(b.tuile) !== "possede" || b.tuile === undefined) { bandesSurTerres.delete(b.id); continue; }
    envahies.add(b.tuile);
    if (bandesSurTerres.has(b.id)) continue;
    bandesSurTerres.add(b.id);
    const f = map.fiches[b.tuile];
    const [vx, vy] = f ? map.terreProche(f.x, f.y + 6, b.tuile) : [0, 0];
    astuces.ajouterNotions([{ titre: tr("Alerte"), texte: tr("Des monstres entrent sur vos terres."), cibles: [], viser: () => cam.focus(vx, vy, Math.max(cam.zoom, 2)) }]);
    horloge.vitesse = VITESSES[0];
    // C375 (Thomas, 2026-12-20 15 h 52) : une corne d'alarme au loin, une fois par bande qui entre sur nos terres
    if (performance.now() - provocationA > 10000) son.jouer("alarme");
  }
  map.invasions = [...envahies];
  B.plafondCranes = plafondCranes();
  B.surprisesMax = jeu.mode === "campagne" ? (SC as { surprises_max?: number }).surprises_max : undefined;
  B.armes = ARMES_DEGATS[Math.min(3, arbre ? niveauLigne(arbre.acquis, "armes") : 0)];
  // D261 : au début d'un combat, les escouades prennent leurs armes dans la réserve
  B.renfortArmes = ARMES_COMBAT.renfort;
  B.prendreArmes ??= (n: number) => {
    const k = Math.max(0, Math.min(Math.floor(jeu.stocks.fer) - armesGardees(SC.objectifs, jeu.age), n * ARMES_COMBAT.parEscouade));
    if (k > 0) jeu.payer({ fer: k }, "Armes des escouades");
    return k;
  };
  // D91 (Thomas, 2026-12-24 17 h 08 : « Il ne devrait pas y avoir la possibilité pour un ennemi d'aller sur un lac en
  // été ») : hors gel, une bande restée sur un lac regagne tout de suite la rive la plus proche, et aucune ne marche vers un lac
  if (!map.gele) horsDuLac(B.bandes);
  B.sansExtension = jeu.mode === "campagne" && (jeu.mission ?? 1) <= 3;
  hordeIntrouvable();
  const morts = B.avance(horloge.jour, jeu.escouades, jeu.rangMilitaire, graphe);
  brigandsDuJour();
  escorteDuJour();
  envoisDuJour();
  campagne2DuJour();
  // C590 : une escouade croisée par une bande revient sur sa case en marchant, depuis l'endroit où elle est
  if (jeu.escouades.some((e) => e.demiTour)) {
    const pos = positions();
    for (const e of jeu.escouades) {
      if (!e.demiTour) continue;
      e.demiTour = undefined;
      e.passage = undefined;
      const p = pos.get(e.id);
      const fait = e.depart !== undefined ? Math.max(0.15, horloge.jour - e.depart) : 0.15;
      if (p) { e.ox = p.x; e.oy = p.y; }
      e.vers = e.tuile;
      e.st = undefined;
      e.depart = horloge.jour;
      e.arrivee = horloge.jour + fait;
    }
  }
  // C549 : une bande écrite qui en rejoint une autre lui passe son attaque (sinon l'attaque compterait comme détruite)
  for (const [de, vers] of B.fusions.splice(0)) {
    for (const k of Object.keys(jeu.bandesEcrites ?? {})) if (jeu.bandesEcrites[k] === de) jeu.bandesEcrites[k] = vers;
  }
  if (morts.length) {
    // D27 : des morts relevés par la Fossoyeuse qui retombent ne comptent ni comme morts ni pour la Peur
    const tombees = jeu.escouades.filter((e) => morts.includes(e.id) && !e.mort), vivants = morts.filter((m) => !jeu.escouades.some((e) => e.id === m && e.mort)).length;
    // les morts d'une escouade se voient là où elle est tombée, comme ceux d'une région perdue (C505)
    for (const e of tombees) map.gains.push({ picto: "tombe", quantite: -(PRIX_ESCOUADE.population ?? 0), mort: true, t0: performance.now() / 1000, x: map.fiches[e.tuile].x, y: map.fiches[e.tuile].y });
    jeu.escouades = jeu.escouades.filter((e) => !morts.includes(e.id));
    // C364 (Thomas, 2026-12-20 10 h 48) : une escouade tombée fait monter la Peur, et une notification le dit
    if (vivants) jeu.effrayer(5 * vivants, "Escouade perdue");
    // C408 (Thomas, 2026-12-20 21 h 11) : les hommes d'une escouade tombée comptent parmi les villageois morts
    // (fantôme et stèle sur la citadelle) ; la place se libère, on peut recruter de nouveau (compteur n/max)
    const tombes = vivants * (PRIX_ESCOUADE.population ?? 0);
    if (tombes > 0) {
      jeu.mortsAlerte += tombes;
      jeu.mortsMission += tombes;
      jeu.compterMorts("escouade", tombes, horloge.jour);
      ressources?.morts(tombes);
      son.jouer("mort_villageois");
    }
    journal.ajouter("alerte", tr("Escouade perdue"), (morts.length > 1 ? tr("{n} escouades sont tombées.") : tr("Une escouade est tombée.")).replace("{n}", String(morts.length)));
    if (escouadeChoisie !== null && morts.includes(escouadeChoisie)) escouadeChoisie = null;
  }
  // cases à vous attaquées (Thomas, 2026-12-17) : une bande s'y tient → production en pause, frontière qui clignote ;
  // C505 (Thomas, 2026-12-21 19 h 25 : « si une case tombe on a un mort ») : chaque case qui tombe tue un habitant
  // (compté parmi les villageois morts : fantôme, stèle, étoiles de fin), avec une ligne dans la cloche
  const caseTombee = (t: number): void => {
    if (jeu.stocks.population > 0) jeu.stocks.population -= 1;
    jeu.mortsAlerte += 1;
    jeu.mortsMission += 1;
    jeu.compterMorts("region_tombee", 1, horloge.jour);
    // D321 : la mort se voit sur la région tombée
    map.gains.push({ picto: "tombe", quantite: -1, mort: true, t0: performance.now() / 1000, x: map.fiches[t].x, y: map.fiches[t].y });
    ressources?.morts(1);
    son.jouer("mort_villageois");
  };
  // sans défense, la case est perdue au bout d'un temps (plus long si le bâtiment est d'un haut niveau), puis ses
  // bâtiments brûlent et finissent détruits, sauf si une escouade chasse l'ennemi avant
  {
    const pasJ = B.pasJours;
    const occupees = new Set(B.bandes.filter((b) => b.vers === undefined).map((b) => b.tuile));
    const gardees = new Set(jeu.escouades.filter((e) => e.vers === undefined).map((e) => e.tuile));
    jeu.siege ??= {};
    jeu.feux ??= {};
    jeu.contestees = [...map.statuts].filter(([id, s]) => s === "possede" && id !== map.citadelle && occupees.has(id) && !map.caseDEau(id)).map(([id]) => id);
    // C449 (Thomas, 2026-12-21 10 h 40 : « faire converger plusieurs ennemis dessus et lui foutre le feu ») : une bande
    // à torches qui arrive sur une case à vous avec un bâtiment y met le feu tout de suite, même si une escouade la garde ;
    // la case est perdue et brûle ; chasser les bandes l'éteint et la rend (objectif « reprendre »)
    for (const id of [...jeu.contestees]) {
      if (!jeu.batiments.has(id) || jeu.feux[id] || !B.bandes.some((b) => b.incendie && b.tuile === id && b.vers === undefined)) continue;
      // s05 rév. 40 feu_limite : le feu de cette attaque ne prend que sur sa case visée, jamais ailleurs
      if (jeu.feuLimite !== undefined && id !== jeu.feuLimite) continue;
      const niv = jeu.batiments.get(id)?.niveau ?? 0;
      delete jeu.siege[id];
      map.setStatut(id, null);
      if (!(jeu.perdues ??= []).includes(id)) jeu.perdues.push(id);
      jeu.chantiers = jeu.chantiers.filter((c) => c.tuile !== id);
      jeu.feux[id] = { debut: horloge.jour, duree: FEU_DUREE + 5 * niv };
      if (B.bandes.some((b) => b.incendie && b.famille === "brigands" && b.tuile === id)) (jeu.brigands ??= etatVide()).prises.push(id);
      jeu.effrayer(peurRegionPerdue(), "Régions perdues");
      const avant = jeu.mortsMission;
      caseTombee(id);
      // D131 : le feu d'une attaque écrite (feu_limite) prend même sous garde ; son mort est imposé, il ne coûte ni étoile ni succès
      if (jeu.feuLimite !== undefined) jeu.mortsImposes = (jeu.mortsImposes ?? 0) + Math.max(0, jeu.mortsMission - avant);
      jeu.contestees = jeu.contestees.filter((x) => x !== id);
      journal.ajouter("alerte", tr("Incendie"), tr("Une région brûle, un habitant est mort."));
      son.jouer("alarme");
    }
    for (const id of jeu.contestees) {
      if (gardees.has(id)) continue;
      jeu.siege[id] = (jeu.siege[id] ?? 0) + pasJ;
      const niv = jeu.batiments.get(id)?.niveau ?? 0;
      if (jeu.siege[id] >= SIEGE_PERTE + SIEGE_PAR_NIVEAU * niv) {
        delete jeu.siege[id];
        map.setStatut(id, null);
        if (!(jeu.perdues ??= []).includes(id)) jeu.perdues.push(id);
        jeu.chantiers = jeu.chantiers.filter((c) => c.tuile !== id);
        jeu.effrayer(peurRegionPerdue(), "Régions perdues");
        caseTombee(id);
        // D426, D427 : seuls les brigands brûlent ce qu'ils prennent, puis y restent ; les squelettes laissent le bâtiment debout
        // et arrêté, jusqu'à ce que la région soit entièrement corrompue
        // D441 : la bande retranchée ne s'installe pas, elle retourne sur son pont
        const pillards = B.bandes.find((b) => b.famille === "brigands" && b.tuile === id && b.vers === undefined && b.retranchee === undefined);
        if (pillards) {
          (jeu.brigands ??= etatVide()).prises.push(id);
          if (jeu.batiments.has(id)) pillards.gardien = pillards.butFixe = true;
          else if (!pillards.incendie) poserCamp(jeu.brigands, B, horloge.jour, { id: `region${id}`, region: id, force: pillards.cranes }, pillards);
        }
        if (pillards && jeu.batiments.has(id)) {
          jeu.feux[id] = { debut: horloge.jour, duree: FEU_DUREE + 5 * niv };
          journal.ajouter("alerte", tr("Région tombée"), tr("Un habitant est mort, les bâtiments brûlent."));
        } else journal.ajouter("alerte", tr("Région tombée"), jeu.batiments.has(id) ? tr("Un habitant est mort, le bâtiment ne produit plus.") : tr("Un habitant est mort."));
      }
    }
    for (const k of Object.keys(jeu.siege)) if (!jeu.contestees.includes(Number(k))) delete jeu.siege[Number(k)];
    for (const k of Object.keys(jeu.feux)) {
      const id = Number(k), f = jeu.feux[id];
      if (gardees.has(id) && !occupees.has(id) && !foyerSur(id)) {
        // une escouade a chassé l'ennemi : l'incendie est éteint, la case vous revient
        delete jeu.feux[id];
        map.setStatut(id, "possede");
        jeu.casesPossedees++;
        jeu.perdues = (jeu.perdues ?? []).filter((x) => x !== id);
        (jeu.reprises ??= []).push(horloge.jour);
        caseReprise(id, tr("Incendie éteint."));
      } else if (horloge.jour >= f.debut + f.duree) {
        delete jeu.feux[id];
        const bt = jeu.batiments.get(id);
        const nomBt = bt ? Object.values(BATIMENT_RESSOURCE).find((x) => x.id === bt.id)?.nom ?? BATIMENTS_CITADELLE.find((x) => x.id === bt.id)?.nom : undefined;
        jeu.batiments.delete(id);
        map.batiments.delete(id);
        // C475 (Thomas, 2026-12-21 18 h 10) : la case reste en cendres 90 jours, puis repousse ; notification dans la cloche
        // C543 : un lac ne brûle pas ; une pêcherie incendiée est seulement détruite, sans cendres ni repousse
        // D427 : les brigands restés sur place y plantent leur camp, au lieu des cendres
        const garde = B.bandes.find((b) => b.famille === "brigands" && b.gardien && !b.incendie && b.tuile === id && b.vers === undefined);
        if (garde) poserCamp(jeu.brigands ??= etatVide(), B, horloge.jour, { id: `region${id}`, region: id, force: garde.cranes }, garde);
        else if (!map.caseDEau(id)) (jeu.cendres ??= {})[id] = horloge.jour;
        // C571 : la ruine du bâtiment reste dessinée jusqu'au début de la reconstruction
        if (!garde && !map.caseDEau(id) && bt && bt.niveau > 0 && id !== map.citadelle) (jeu.ruines ??= {})[id] = bt.niveau;
        const nomCase = tr(BIOME_NOM[map.fiches[id]?.biome] ?? "Région");
        if (garde) journal.ajouter("alerte", tr("Camp de brigands"), tr("Ils ont tout brûlé et plantent leurs tentes. Battez-les pour reprendre la région."));
        else journal.ajouter("alerte", tr("{case} en cendres").replace("{case}", nomCase),
          (nomBt ? tr("Le feu a détruit : {bat}.").replace("{bat}", tr(nomBt)) + " " : "") + (map.caseDEau(id) ? "" : tr("Elle repousse en 3 mois.")));
      }
    }
    // C424 (Thomas, 2026-12-20 21 h 55 : « j'ai tué les soldats avant, l'incendie s'est terminé et j'ai pas réussi à
    // boucler l'objectif ») : une case perdue où votre escouade se tient, sans ennemi, vous revient, feu éteint ou non
    for (const id of [...(jeu.perdues ?? [])]) {
      // C554 : un foyer actif sur la case perdue : il faut le purifier avant qu'elle revienne
      if (!gardees.has(id) || occupees.has(id) || jeu.feux[id] || foyerSur(id)) continue;
      // « Dix terres » : si une autre terre a pris sa place, elle ne revient pas d'elle-même
      if (jeu.terresPleines()) continue;
      jeu.casesPossedees++;
      jeu.perdues = (jeu.perdues ?? []).filter((x) => x !== id);
      delete B.corruption[id];
      map.setStatut(id, "possede");
      (jeu.reprises ??= []).push(horloge.jour);
      caseReprise(id);
    }
    if (jeu.brigands) jeu.brigands.prises = jeu.brigands.prises.filter((id) => map.statuts.get(id) !== "possede");
    map.contestees = jeu.contestees;
    majIsolees(pasJ);
    revelerChenaux();
    map.feux = new Map(Object.entries(jeu.feux).map(([k, f]) => [Number(k), Math.min(1, (horloge.jour - f.debut) / f.duree)]));
  }
  // cases tombées à 100 : perdues pour le joueur (bâtiment compris), corrompues sur la carte
  // purifiée sous 100 : la case n'est plus « corrompue » (elle reste à reprendre)
  for (const [id, st] of map.statuts) if (st === "corrompu" && (B.corruption[id] ?? 0) < 100) map.setStatut(id, null);
  // C292 : une case « en conquête » sans revendication en cours (partie sauvée avant le correctif) redevient libre
  for (const [id, st] of [...map.statuts]) if (st === "conquete" && !jeu.chantiers.some((c) => c.type === "prise" && c.tuile === id)) map.setStatut(id, null);
  // C551 (Thomas, 2026-12-22 10 h 08 : « je devrais avoir une attaque surprise qui apparaît ») : bannière sur la carte
  // à l'endroit de l'attaque, avec le bonus ennemi, et une ligne dans la cloche ; plus de bulle (les bulles sont coupées)
  for (const id of B.surprises.splice(0)) {
    if (surprisesVues.some((s) => s.tuile === id && performance.now() - s.t0 < 4000)) continue;
    surprisesVues.push({ tuile: id, t0: performance.now() });
    journal.ajouter("alerte", tr("Attaque surprise !"), tr("Sortis de la brume, ils frappent plus fort pendant 3 jours."));
    son.jouer("alarme");
  }
  for (const id of B.tombees.splice(0)) {
    if (id === map.citadelle) continue;
    if (map.statuts.get(id) === "possede") {
      jeu.batiments.delete(id);
      map.batiments.delete(id);
      jeu.effrayer(peurRegionPerdue(), "Régions perdues");
      if (!(jeu.perdues ??= []).includes(id)) jeu.perdues.push(id);
    } else if (jeu.perdues?.includes(id)) {
      // D426 : le bâtiment laissé debout par les squelettes disparaît quand la région est entièrement corrompue
      jeu.batiments.delete(id);
      map.batiments.delete(id);
    }
    jeu.chantiers = jeu.chantiers.filter((c) => c.tuile !== id);
    map.setStatut(id, "corrompu");
  }
  // case qui se corrompt (pas encore à toi) : liseré violet ; nettoyée : le statut s'efface
  // C580 : seulement pendant qu'une bande vivante l'annexe ; une annexion interrompue redescend sans liseré
  for (const [id, st] of [...map.statuts]) if (st === "corruption" && !(B.corruption[id] > 0 && B.enAnnexion(id))) map.setStatut(id, null);
  for (const k of Object.keys(B.corruption)) {
    const id = Number(k);
    const st = map.statuts.get(id);
    if (B.corruption[id] < 100 && !st && B.enAnnexion(id) && !B.bandes.some((b) => b.famille === "brigands" && b.tuile === id)) map.setStatut(id, "corruption");
  }
  const r = B.ravages(horloge.jour, graphe.possede, map.citadelle);
  const dj = B.pasJours;
  const pille = Math.min(jeu.stocks.nourriture, r.nourriture * dj);
  if (pille > 0) jeu.noter("Pillages", { nourriture: pille });
  jeu.stocks.nourriture -= pille;
  const tues = Math.min(jeu.stocks.population, r.population * dj);
  jeu.stocks.population = Math.max(0, jeu.stocks.population - tues);
  // C249 : un habitant entier tué par les ravages = fantôme + stèle sur la citadelle (groupés)
  jeu.mortsFrac += tues;
  if (jeu.mortsFrac >= 1) {
    const n = Math.floor(jeu.mortsFrac);
    jeu.mortsFrac -= n;
    jeu.mortsAlerte += n;
    jeu.mortsMission += n;
    jeu.compterMorts("ravages", n, horloge.jour);
    ressources?.morts(n);
    if (horloge.jour - sonMortRavage >= 5) { sonMortRavage = horloge.jour; son.jouer("mort_villageois"); }
  }
  jeu.effrayer(r.peur * dj, "Morts-vivants sur vos terres");
  // D87 (Thomas, 2026-12-24 16 h 59 : « Quand des troupes ennemies apparaissent +1 peur avec picto ») : +1 par bande
  // nouvelle, avec un crâne « +1 » sur sa case si on la voit ; seulement là où la Peur existe
  {
    const maxId = B.bandes.reduce((m, b) => Math.max(m, b.id), jeu.derniereBande ?? -1);
    if (jeu.derniereBande === undefined) jeu.derniereBande = maxId; // partie commencée avant : rien de rétroactif
    else if (maxId > jeu.derniereBande) {
      for (const b of B.bandes) {
        if (b.id <= jeu.derniereBande || b.pv <= 0) continue;
        if (!dev.actif("peur")) continue;
        jeu.effrayer(1, "Bandes apparues");
        const f = map.fiches[b.tuile];
        if (f && !map.hidden.has(b.tuile)) map.gains.push({ picto: "crane", quantite: 1, t0: performance.now() / 1000, x: f.x, y: f.y });
      }
      jeu.derniereBande = maxId;
    }
  }
  // siège : les assiégeants frappent les murs, la garnison tire des flèches ; hors siège, les murs se réparent
  const ass = B.assiegeants(map.citadelle);
  const pvMax = jeu.citadellePvMax();
  // C155 (Thomas, 2026-12-18) : murs neufs ou agrandis = murs pleins ; la jauge de vie n'apparaît qu'après des coups
  if (pvJeu !== jeu) { pvJeu = jeu; pvMaxAvant = pvMax; if (jeu.citadellePv >= 250 - 0.5 && !ass.length) jeu.citadellePv = pvMax; }
  if (pvMax > pvMaxAvant) jeu.citadellePv += pvMax - pvMaxAvant;
  pvMaxAvant = pvMax;
  if (ass.length) {
    const coups = ass.reduce((s, b) => s + statsBande(b).degats * MEMBRES_CRANES[b.cranes] * 0.3, 0);
    jeu.citadellePv = Math.max(0, jeu.citadellePv - coups * dj);
    B.siege(horloge.jour, map.citadelle, 6 + 2 * (jeu.base.maisons ?? 0) + 1.5 * ((jeu.base.citadelle ?? 1) - 1));
  } else {
    jeu.citadellePv = Math.min(pvMax, jeu.citadellePv + 3 * dj);
  }
  // récolte du mois : chaque case qui produit montre ce qu'elle ramasse, l'une après l'autre (Thomas, 2026-12-17)
  if (jeu.recoltesCases.length) {
    const t0 = performance.now() / 1000;
    // D292 : un seul « Réserve pleine » par région (deux récoltes perdues sur la même région se superposaient)
    const pleines = new Set<number>();
    jeu.recoltesCases.splice(0).filter((r) => !r.plein || (!pleines.has(r.tuile) && !!pleines.add(r.tuile))).forEach((r, i) => {
      // D290 : la Forge a l'enclume pour picto, mais ce qu'elle produit vole avec le picto des armes
      const pb = Object.values(BATIMENT_RESSOURCE).find((x) => x.id === r.batiment)?.picto;
      const picto = pb && pb !== "forge" ? pb : PICTO_STOCK[r.stock];
      recoltes.push({ tuile: r.tuile, picto, n: r.n, t: t0 + i * 0.55, plein: r.plein }); // D288 : sur la citadelle, tout l'or du mois (jeu.ts) // C156 : plus espacés (Thomas, 2026-12-18 17 h 29)
      finGains = t0 + i * 0.55;
    });
  }
  // C151 (Thomas, 2026-12-18) : la consommation du mois descend au-dessus de la citadelle, un picto après l'autre
  if (jeu.consoCitadelle.length) {
    const t0 = Math.max(performance.now() / 1000 + 0.9, finGains + 1.2);
    if (map.citadelle >= 0) jeu.consoCitadelle.forEach((c, i) => recoltes.push({ tuile: map.citadelle, picto: PICTO_STOCK[c.stock], n: c.n, t: t0 + i * 2.2, bas: true }));
    jeu.consoCitadelle.length = 0;
  }
  // D11 : patrouilles des escouades au repos ; chaque remise fait clignoter la case et voler une pièce
  jeu.remises ??= {};
  jeu.patrouilles ??= {};
  if (PATROUILLE_ACTIVE) for (const c of avancerPatrouilles(jeu.patrouilles, jeu.remises, jeu.escouades, dj, mondePatrouille)) map.remisesFx.set(c, performance.now() / 1000);
  else { jeu.patrouilles = {}; jeu.remises = {}; }
  // escouade au repos sur une case : elle y ramasse doucement la ressource (Thomas, 2026-12-17)
  for (const e of jeu.escouades) {
    // C552 (Thomas, 2026-12-22 10 h 10) : une escouade qui combat ou soutient un combat voisin ne fait rien produire
    if (e.vers !== undefined || e.tuile === map.citadelle || escouadeEngagee(e)) continue;
    // D276 (Thomas, 29/12) : pas de baisse du prix sur une lande maudite, qui ne se revendique jamais
    if (regionAPrix(e.tuile)) {
      jeu.presence ??= {};
      const avant = prixPrise(e.tuile).or ?? 0;
      jeu.presence[e.tuile] = (jeu.presence[e.tuile] ?? 0) + dj;
      const apres = prixPrise(e.tuile).or ?? 0;
      // D215 : le prix baisse, une pièce saute par or perdu (dessin dans la carte)
      if (apres < avant) map.baisses.set(e.tuile, [performance.now() / 1000, avant - apres, apres]);
    }
    // D329 : sinon (D464) elle regarde la région cachée voisine ; son exploration coûte de moins en moins
    const vue = cibleRegard(e);
    if (vue !== null) {
      jeu.regards ??= {};
      const avant = prixDecouverte(vue).or ?? 0;
      jeu.regards[vue] = (jeu.regards[vue] ?? 0) + dj;
      const apres = prixDecouverte(vue).or ?? 0;
      if (apres < avant) map.baisses.set(vue, [performance.now() / 1000, avant - apres, apres]);
    }
    const r = map.fiches[e.tuile]?.ressource;
    const stock = r ? (Object.keys(CASES_DE) as Stock[]).find((k) => CASES_DE[k].cases.includes(r)) : undefined;
    // C343 (Thomas, 2026-12-20 10 h 01) : l'escouade ne fait produire sa case que si un bâtiment de production y est construit
    if (!stock || AGE_STOCK[stock] > jeu.age || !((jeu.batiments.get(e.tuile)?.niveau ?? 0) > 0)) continue;
    // D141 : une case qui ne produit pas (hiver, Lune Noire, pause) ne récolte pas non plus avec l'escouade
    if (jeu.caseArretee(e.tuile)) continue;
    // C398 (Thomas, 2026-12-20 18 h 53) : une escouade blessée se soigne et ne fait pas produire sa case
    if (e.pv !== undefined && e.pvMax !== undefined && e.pv < e.pvMax) continue;
    e.recolte = (e.recolte ?? 0) + RECOLTE_JOUR * dj;
    if (e.recolte >= 1) {
      const n = Math.floor(e.recolte);
      e.recolte -= n;
      // D71 : la récolte est une production : rien au-delà de la place (et une réserve déjà au-dessus n'est pas rognée)
      jeu.stocks[stock] = Math.max(jeu.stocks[stock], Math.min(jeu.capacite(stock), jeu.stocks[stock] + n));
      // C293 (Thomas, 2026-12-19 17 h 59) : plus de pictos de gain au-dessus des soldats ; on doit sentir ce qu'ils coûtent
    }
  }
  // défaites : citadelle tombée, Peur pleine, plus un habitant (Thomas, 2026-12-16)
  const faction = (["aristocrates", "miliciens", "clerge"] as const).find((f) => jeu.influence[f] >= 100);
  const cause0 = jeu.citadellePv <= 0 ? "citadelle" : jeu.peur >= 100 ? "peur" : jeu.stocks.population < 1 ? "population" : faction ? "faction" : null;
  // prise en main : seulement les défaites de la mission (mission 1 : aucune ; mission 2 : famine totale)
  // C190 (Thomas, 2026-12-18 23 h 39) : un objectif « echoue_si: hiver » encore en cours au premier jour de l'hiver = défaite
  const oEnCours = SC.objectifs.find((o) => o.id === OBJECTIFS[jeu.objectif]?.id);
  let rate: "hiver" | "echeance" | null = oEnCours?.echoue_si === "hiver" && dev.etat("hiver") !== "cache" && saisonDu(horloge.jour) === "hiver" ? "hiver" : null;
  // C263 (Thomas, 2026-12-19 15 h 23) : objectif à atteindre avant le 1er d'un mois ; marqué sur la frise, défaite s'il est encore en cours
  const ech = oEnCours?.echeance ? (oEnCours.echeance.mois - 1) * 30 : oEnCours?.echoue_si === "hiver" && dev.etat("hiver") !== "cache" ? 330 : null;
  // C437 (Thomas, 2026-12-21 9 h 11) : un objectif à délai pose aussi son « ! » sur la frise, au jour où le délai tombe
  const debutO = oEnCours ? jeu.objDebut[oEnCours.id] : undefined;
  const limO = oEnCours ? limiteObjectif(oEnCours as { delai_jours?: number; delai_lune?: number }, oEnCours.id) : null;
  const delaiO = limO !== null && debutO !== undefined ? limO - debutO : undefined;
  poserEcheanceFrise(limO !== null ? ((Math.floor(limO) % 360) + 360) % 360 : ech);
  // C323 : jours restants sur la barre d'objectif
  // sablier d'objectif (Thomas, 2026-12-22, fiche EQUILIBRAGE « Temps attendu par objectif ») : il remplace les jours
  // restants ; sur un objectif à délai, le sable compte ce délai (jours restants dans la bulle)
  const tS = oEnCours && !finDePartie ? tempsObjectif(jeu.mode ?? "campagne", jeu.mission ?? 1, oEnCours.id, OBJECTIFS.map((o) => o.id)) : null;
  const debS = oEnCours ? jeu.objDebut[oEnCours.id] : undefined;
  const finN = OBJECTIFS[jeu.objectif]?.id === "final" && !finDePartie ? finNoire() : null;
  if (finN !== null && noireCourante) {
    // D178 : temps restant de la Lune Noire, dans le sablier de l'objectif ; toujours doré (D418) : la fin approche, on gagne
    const r = Math.max(0, Math.min(1, (finN - horloge.jour) / (finN - noireCourante.jour)));
    objectif?.reste(null);
    objectif?.sablier({ etat: 1, r, delai: Math.max(0, finN - horloge.jour) });
  } else if (delaiO && debutO !== undefined && !finDePartie) {
    const f = Math.max(0, Math.min(1, (horloge.jour - debutO) / delaiO));
    objectif?.reste(null);
    objectif?.sablier({ etat: couleurSable(1 - f), r: 1 - f, delai: debutO + delaiO - horloge.jour });
  } else if (tS && debS !== undefined && ech === null && oEnCours) {
    objectif?.reste(null);
    const ec = horloge.jour - debS;
    const st = etatSable(tS, ec);
    objectif?.sablier({ ...st, delai: null });
    // un objectif qui demande de faire baisser la Peur ne la fait jamais monter lui-même : le retard le rendrait impossible
    const contrePeur = jeu.mode === "libre" && (SC.objectifs.find((x) => x.id === oEnCours.id)?.mesure as { type?: string } | undefined)?.type === "peur_sous";
    if (st.etat === 4 && !contrePeur) {
      jeu.impatience ??= {};
      if (jeu.impatience[oEnCours.id] === undefined) {
        jeu.impatience[oEnCours.id] = 0;
        journal.ajouter("alerte", tr("Le peuple s'impatiente"), tr("Objectif en retard : la Peur monte."));
      }
      const n = Math.floor((ec - tS[2]) / IMPATIENCE_JOURS);
      if (n > jeu.impatience[oEnCours.id]) {
        jeu.effrayer(n - jeu.impatience[oEnCours.id], "Impatience");
        jeu.impatience[oEnCours.id] = n;
      }
    }
  } else objectif?.sablier(null);
  // Peur qui s'emballe (Thomas, 2026-12-23) : remplace la défaite par le temps
  const seuilE = !finDePartie && !jeu.victoire ? seuilEmballement(jeu.mode ?? "campagne", jeu.mission ?? 1, OBJECTIFS.map((o) => o.id)) : null;
  if (seuilE !== null) {
    const pasE = pasEmballement(horloge.jour - jeu.debutPartie, seuilE);
    if (pasE > 0) {
      if (jeu.emballement === undefined) {
        // une partie chargée déjà au-delà du seuil commence ici, sans saut de Peur
        jeu.emballement = pasE - 1;
        journal.ajouter("alerte", tr("La Peur s'emballe"), tr("Vous tardez trop : la Peur ne s'arrête plus de monter."));
      }
      if (pasE > jeu.emballement) {
        jeu.effrayer(peurEmballement(pasE) - peurEmballement(jeu.emballement), "Emballement");
        jeu.emballement = pasE;
      }
    }
  }
  if (finN !== null || (delaiO && debutO !== undefined && !finDePartie)) { /* le sablier montre le délai */ }
  else if (tS && debS !== undefined && ech === null) { /* le sablier remplace les jours restants */ }
  else if (ech !== null && !finDePartie) {
    const d = ((horloge.jour % 360) + 360) % 360;
    objectif?.reste(d < ech ? ech - d : 360 - d + ech);
  } else objectif?.reste(null);
  if (!rate && oEnCours?.echeance && ech !== null) {
    const d = ((horloge.jour % 360) + 360) % 360;
    if (d >= ech && d < ech + 30) rate = "echeance";
  }
  // audit 2026-12-23 (0.0.428, chapitre 2 perdu avec « Préparer l'hiver » à 55 / 55) : un objectif déjà rempli, qui attend la fin
  // de l'animation de sa jauge pour passer, n'est jamais perdu par l'hiver ni par son échéance
  if (rate && OBJECTIFS[jeu.objectif] && OBJECTIFS[jeu.objectif].mesure(etatObjectifs()) >= OBJECTIFS[jeu.objectif].but) rate = null;
  const cause = rate ?? (cause0 && (!SC.defaites || SC.defaites.includes(DEF[cause0])) ? cause0 : null);
  // C548 (robot, M5 graine 15 : 8 objectifs sur 8 puis défaite par la Peur) : tous les objectifs remplis, plus de
  // défaite pendant l'attente de la fenêtre de victoire
  const toutRempli = OBJECTIFS.length > 0 && jeu.objectif >= OBJECTIFS.length;
  if (!finDePartie && cause && !toutRempli) {
    finDePartie = true;
    compterSucces(false, cause);
    stats.track("partie_fin", { ...etatStats(), ...noterPartie(false), issue: "defaite", cause });
    // C376 (Thomas, 2026-12-20 15 h 53) : un glas, une cloche de beffroi seule et lente, à la défaite
    son.muette = true;
    son.jouer("defaite", 0.5);
    void stats.flush();
    if (cause === "peur") {
      // chaos : la jauge se remplit, la citadelle prend feu, puis la défaite (Thomas, 2026-12-17)
      chaosDepuis = performance.now() / 1000;
      centrer();
      const jour = horloge.jour, partie = numeroPartie;
      setTimeout(() => { if (partie === numeroPartie) menu?.ouvrirDefaite(cause, jour); }, 4200);
    } else menu?.ouvrirDefaite(cause, horloge.jour, false, 0, (cause === "echeance" || cause === "hiver") && oEnCours?.echec ? tr(oEnCours.echec) : cause === "hiver" && (oEnCours as { defaite_si_echec?: boolean } | undefined)?.defaite_si_echec ? tr("L'hiver est arrivé et le grenier n'était pas prêt.") : undefined);
  }
}
let finDePartie = false;
/** Heure réelle (ms) où la fenêtre de victoire s'ouvre, après que la caméra a montré la trouvaille ; 0 = rien en attente. */
let victoireA = 0;
/** Dernier instant (ms) où une annonce d'objectif était à l'écran (C146). */
let finAnnonce = 0;
/** Chaos de fin par la Peur : la citadelle brûle (secondes, horloge de l'écran). */
let chaosDepuis: number | null = null;
/** Change à chaque nouvelle partie ou reprise : un chaos de la partie d'avant ne déborde pas (Thomas, 2026-12-17 20 h 53). */
let numeroPartie = 0;
function oublierChaos(): void {
  chaosDepuis = null;
  numeroPartie++;
  map.feux = new Map();
}
let briefingFait = false;
let evenement: FenetreEvenement | null = null;
let luneSangEnCours = false;
let possedeesAvantLune = 0;

/** Case de la carte sous un élément du scénario (coordonnées 1600 × 900 → carte 1280 × 720). */
function caseElement(el: ElementCarte): number | null {
  return map.regionAt(el.x * 0.8, el.y * 0.8);
}

/**
 * Événements ouverts mais pas encore réglés (ils sont déjà dans evenementsFaits pour ne pas se relancer). Le dévoilement
 * « moment: regle » les ignore : sinon la fenêtre d'explication remplaçait l'événement encore ouvert, dont le choix ne
 * revenait jamais et le temps restait arrêté (essai de la mission 4, 2026-12-19).
 */
const evtOuverts = new Set<string>();
const fenetresOuvertes: { jour: number; id: string; lune: boolean }[] = [];
/** Lance un événement du scénario : pause, fenêtre, puis coûts, effets et suite de l'option choisie. */
/** D300 : événements qui attendent la fin de la fête d'un objectif. */
const evtDiffere = new Set<string>();
const evtTard = new Set<string>(); // D300 : attente de 4 s écoulée, la fenêtre s'ouvre même si l'annonce dure
/**
 * Une fenêtre différée ne s'ouvre ni pendant la fête, ni par-dessus une autre fenêtre : celle du dessous disparaissait, son
 * choix ne revenait jamais et le temps restait arrêté (C2 ch. 1, graine 66, jour 158 : « La barrière » et « Le grain des réserves »).
 */
const fenetrePrise = (): boolean => !!objectif?.enFete() || !!evenement?.ouvert || racine.nuit() || seigle.ouverte();
/** D300 : une fenêtre attend la fête de l'objectif, mais jamais plus de 4 s (une annonce retenue ne doit rien bloquer). */
const ATTENTE_FETE_MS = 4000;
function lancerEvenement(id: string, sur: string, alerte?: { debut: number; duree: number }, force = false): void {
  const e = SC.evenements.find((x) => x.id === id) ?? SC.lunes_sang?.find((x) => x.id === id) ?? evInfluence(id) ?? (id === EV_GATEE.id ? EV_GATEE : undefined) ?? evCommun(id) ?? secretDe(id)?.evenement;
  if (!e || jeu.evenementsFaits.includes(id) || !evenement) return;
  // D300 (AUDIT, 30/12 : une fenêtre cachait la fête de l'objectif dans 8 parties sur 10) : elle attend la fin de la fête
  if (objectif?.enFete() && !evtTard.delete(id)) {
    if (!evtDiffere.has(id)) {
      evtDiffere.add(id);
      const partie = numeroPartie, t0 = performance.now();
      const reessayer = () => {
        if (partie !== numeroPartie) { evtDiffere.delete(id); return; }
        const tard = performance.now() - t0 > ATTENTE_FETE_MS;
        if (fenetrePrise() && !(tard && !evenement?.ouvert)) { window.setTimeout(reessayer, 250); return; }
        if (tard) evtTard.add(id);
        evtDiffere.delete(id);
        lancerEvenement(id, sur, alerte, force);
      };
      window.setTimeout(reessayer, 250);
    }
    return;
  }
  if ((e.ty !== "L" || SC.metteur?.reglages) && !secretDe(id)) jeu.derniereFenetre = horloge.jour;
  // C507 : journal des fenêtres ouvertes (essais du robot : jour depuis le début de la partie, id)
  if (!evtOuverts.has(id)) fenetresOuvertes.push({ jour: Math.round(horloge.jour - jeu.debutPartie), id, lune: e.ty === "L" });
  // la fenêtre d'événement passe devant tout : on referme les panneaux ouverts (économie, arbre, cercle, influence)
  // pour qu'elle ne s'ouvre pas par-dessus (Thomas, 2026-12-17 20 h 11 : « ouverte par-dessus un menu économique »)
  radial?.fermer();
  arbre?.fermer();
  ressources?.fermer();
  document.querySelectorAll(".facg.on").forEach((el) => el.classList.remove("on"));
  // lune de sang : obligatoire, le temps s'arrête et on ne peut pas refermer la fenêtre
  // et aussi un événement dont le losange est arrivé au bout : il force sa propre ouverture, jamais réglé seul (Thomas, 2026-12-17)
  if (e.ty === "L" || force || (jeu.alerteEvt && !secretDe(id))) {
    jeu.evenementsFaits.push(id);
    // audit 23/12 (constat 8) : gardé dans la sauvegarde tant que le choix n'est pas fait ; au chargement, la fenêtre revient
    jeu.evtEnCours = { id, sur };
    evtOuverts.add(id);
    horloge.bloquer("evt:" + id, true);
    evenement.ouvrir(e, sur, (i) => {
      evtOuverts.delete(id);
      jeu.evtEnCours = undefined;
      stats.track("evenement", { mode: jeu.mode, mission: jeu.mission, id, choix: i, jour: Math.round(horloge.jour - jeu.debutPartie) });
      appliquerOption(e, i);
      horloge.bloquer("evt:" + id, false);
      reagir(e, i, sur);
    });
    return;
  }
  // les autres : le temps s'arrête tant que la fenêtre est ouverte, et l'on peut revenir à la carte (attendre une ressource
  // pour payer, par exemple) ; le temps reprend, et l'événement reste dans le losange avec le temps qu'il lui restait (Thomas, 2026-12-17)
  const a: { debut: number; duree: number; region?: number } = alerte ?? { debut: horloge.jour, duree: ALERTE_DUREE };
  horloge.bloquer("evt:" + id, true);
  evenement.ouvrir(
    e,
    sur,
    (i) => {
      jeu.evenementsFaits.push(id);
      stats.track("evenement", { mode: jeu.mode, mission: jeu.mission, id, choix: i, jour: Math.round(horloge.jour - jeu.debutPartie) });
      appliquerOption(e, i);
      horloge.bloquer("evt:" + id, false);
      reagir(e, i, sur);
    },
    () => {
      // un lieu secret refermé garde sa pastille sur la carte (D119)
      if (!secretDe(id)) jeu.alerteEvt = { id, sur, debut: a.debut, duree: a.duree, region: a.region };
      horloge.bloquer("evt:" + id, false);
    },
  );
}

/**
 * Réaction (fil événements, 2026-12-18) : juste après l'option, une courte fiche sans décision s'ouvre, un seul bouton ;
 * ses effets s'appliquent à la fermeture, seulement sur ce qui est déjà en jeu (Peur, factions).
 */
function reagir(e: Evenement, i: number, sur: string): void {
  const rid = e.o[i][3]?.reaction;
  const r = rid ? SC.reactions?.find((x) => x.id === rid) : null;
  if (!r || !evenement) return;
  const cle = "reac:" + r.id;
  horloge.bloquer(cle, true);
  const t0r = performance.now();
  const montrer = (): void => {
    // D300 : après la fête de l'objectif (4 s au plus), et jamais par-dessus une autre fenêtre
    if (evenement?.ouvert || (objectif?.enFete() && performance.now() - t0r < ATTENTE_FETE_MS)) { window.setTimeout(montrer, 250); return; }
    const ev: Evenement = { id: "r_" + r.id, t: r.t, th: r.th, ty: "R", tx: r.tx, o: [[r.bouton, {}, {}]], usure: r.usure, gravure: r.gravure };
    evenement!.ouvrir(ev, sur, () => {
      const eff = r.effets ?? {};
      if (dev.actif("influence")) appliquerFactions(jeu.influence, eff, horloge.jour);
      if (eff.p && dev.actif("peur")) jeu.effrayer(pointsPeur(eff.p, horloge.jour), "Événements");
      horloge.bloquer(cle, false);
    });
  };
  window.setTimeout(montrer, 900);
}

/** Coûts et effets de l'option prise. */
function appliquerOption(e: Evenement, i: number): void {
  // C493 : l'événement des corps réglé ferme la vague ; il pourra revenir après de nouveaux morts
  const gen = EV_GENERIQUES.find((x) => x.id === e.id);
  if (gen?.declencheur?.une_fois_par_vague) {
    jeu.corpsBase = jeu.mortsMission;
    jeu.corpsDepuis = undefined;
    (jeu.corpsVues ??= []).push(e.id);
    setTimeout(() => { jeu.evenementsFaits = jeu.evenementsFaits.filter((x) => x !== e.id); }, 0);
  }
  // C258 (Thomas, 2026-12-19 15 h 12) : ce qu'un choix rapporte (ou fait perdre) va aussi dans les notifications
  const recus: string[] = [];
  // D339 : le choix est gardé pour la fin de la partie
  const vMorale = evenement && choixForce(e, i, evenement.fermees) ? 0 : valeurMorale(e, i); // D456 : un choix forcé ne compte pas
  const gardeMorale: ChoixMoral | null = vMorale ? { ev: e.id, o: i, jour: horloge.jour, v: vMorale, morts: (e.o[i][3] as { morts?: number } | undefined)?.morts, titre: e.t, option: e.o[i][0] } : null;
  if (gardeMorale) (jeu.choixMoraux ??= []).push(gardeMorale);
  // C569 (Thomas, 2026-12-22 11 h 13, « Oui, les deux ») : choix « ? » = une petite fenêtre dit ce qui est arrivé, avec
  // les effets réels (stocks vraiment gagnés ou perdus, factions, Peur) ; temps arrêté jusqu'à « Continuer »
  const stocksAvant = { ...jeu.stocks };
  let issueTiree: { texte: string; effets: Effets } | null = null;
  {
    const [, cout, eff0, suite0] = e.o[i];
    const STOCK: Record<string, Stock> = { or: "or", nou: "nourriture", bois: "bois", pop: "population", pie: "pierre", bri: "argile" };
    let eff = eff0, suite = suite0;
    // C493 (Thomas, 2026-12-21 18 h 45 : « on avait prévu de mettre quelques ? en impact ») : option « ? » = une des
    // issues tirée au hasard (chance égale), puis une notification dit ce qui s'est passé
    type Issue = { effets?: typeof eff0; gain?: Record<string, number>; perte_pct?: Record<string, number>; texte?: string; morts?: number; camp?: number | "rend"; maladie?: EffetMaladie; retour?: RetourChoix };
    const mys = (suite0 as { mystere?: { jours?: [number, number]; issues?: (Issue & { jours?: [number, number] })[] } } | undefined)?.mystere;
    if (mys?.issues?.length) {
      // tirée par l'aléa de la partie : une même graine redonne la même issue
      const iss = mys.issues[Math.floor(jeu.alea() * mys.issues.length)];
      const delai = iss.jours ?? mys.jours;
      if (delai && delai[1] > 0 && iss.texte) {
        // D343 (Thomas, 2026-12-30 18 h 00) : « Attendre quelques jours » : tirée maintenant, l'issue arrive et compte
        // seulement quand le récit le demande, dans la fenêtre « Conséquence »
        const [a, b] = delai;
        const gain = iss.gain && Object.fromEntries(Object.entries(iss.gain).map(([k, v]) => [STOCK[k] ?? k, v]));
        (jeu.echos ??= []).push({ jour: horloge.jour + a + Math.floor(jeu.alea() * (b - a + 1)), titre: e.t, texte: iss.texte, ev: e.id, o: i, ecran: true, tiree: true, proche: b <= SUITE_PROCHE, effets: iss.effets, gain, perte_pct: iss.perte_pct, morts: iss.morts, camp: iss.camp, maladie: iss.maladie });
      } else {
      eff = { ...eff0, ...(iss.effets ?? {}) };
      suite = { ...(suite0 ?? {}), gain: iss.gain, perte_pct: iss.perte_pct, morts: iss.morts, ...(iss.maladie ? { maladie: iss.maladie } : {}), ...(iss.retour ? { retour: iss.retour } : {}) } as typeof suite0;
      issueTiree = { texte: iss.texte ? tr(iss.texte) : "", effets: eff };
      if (gardeMorale) gardeMorale.texte = iss.texte;
      }
    }
    for (const [k, v] of Object.entries(cout)) {
      const s = STOCK[k] ?? (k as Stock);
      const pris = Math.min(jeu.stocks[s], v);
      jeu.stocks[s] -= pris;
      if (pris > 0) jeu.noter("Événements", { [s]: pris });
    }
    // D332 : ce que vaut une flèche est dans src/data/fleches.ts
    appliquerFactions(jeu.influence, eff, horloge.jour);
    if (eff.p) jeu.effrayer(pointsPeur(eff.p, horloge.jour), "Événements");
    const envoi = (suite0 as { envoi?: EnvoiEcrit } | undefined)?.envoi;
    if (envoi) envoyerEscouade(envoi);
    if (suite?.suite) jeu.suites.push({ id: suite.suite[0], jour: horloge.jour + suite.suite[1] * 30 });
    // s02 rév. 24 : l'option ajoute un objectif juste après celui en cours (« Loger les voyageurs »)
    if (suite?.objectif_ajoute && !(jeu.objAjoutes ??= []).some((x) => x.id === suite.objectif_ajoute)) {
      const it = { id: suite.objectif_ajoute, place: Math.min(jeu.objectif + 1, OBJECTIFS.length - 1), base: jeu.base.maisons ?? 0 };
      jeu.objAjoutes.push(it);
      insererObjectif(it);
    }
    // s02 rév. 25 : l'option fait apparaître une notification (« Nouveau : les sans-abri »)
    if (suite?.notification) astuces.ajouterNotions([{ titre: tr(suite.notification.titre), texte: tr(suite.notification.texte), cibles: ["res_pop"] }]);
    // mission 1 (fil événements, 2026-12-18) : l'option payante rapporte quelque chose
    // s05 rév. 44 : « perte » = un gain négatif (le poisson perdu faute de sel)
    const pertes = Object.fromEntries(Object.entries((suite as { perte?: Record<string, number> } | undefined)?.perte ?? {}).map(([k, v]) => [k, -Math.abs(v)]));
    // C485 : perte_pct = un pourcentage du stock au moment du choix, arrondi au supérieur
    for (const [k, v] of Object.entries((suite as { perte_pct?: Record<string, number> } | undefined)?.perte_pct ?? {})) {
      if (k === "remedes") { const n = perdreRemedes(v); if (n > 0) recus.push(`−${n} ${tr("remèdes")}`); continue; }
      const st = STOCK[k] ?? (k as Stock);
      const n = Math.ceil(((jeu.stocks[st] ?? 0) * Math.abs(v)) / 100);
      if (n > 0) pertes[k] = (pertes[k] ?? 0) - n;
    }
    // choix durs (FORMAT_SCENARIO, 2026-12-22) : « morts » : n habitants meurent (jamais le dernier), comptés parmi les
    // morts de la mission ; « retour » : une ligne dans la cloche plus tard, sans effet
    const dur = suite as { morts?: number; retour?: RetourChoix } | undefined;
    const mortsPlusTard = !!dur?.retour?.avec_morts && !!dur.retour.jours?.[1];
    if (dur?.morts && !mortsPlusTard) {
      const n = Math.max(0, Math.min(dur.morts, Math.floor(jeu.stocks.population) - 1));
      if (n > 0) {
        jeu.stocks.population -= n;
        jeu.mortsMission += n;
        const inevitables = mortsInevitables(e.o, i, n);
        jeu.mortsImposes = (jeu.mortsImposes ?? 0) + inevitables;
        jeu.mortsChoisies = (jeu.mortsChoisies ?? 0) + n - inevitables;
        jeu.compterMorts("evenement:" + e.id, n, horloge.jour);
        jeu.noter("Événements", { population: n });
        // l'événement des corps ne se relance pas sur ses propres morts (« Murer la rue »)
        if (gen?.declencheur?.une_fois_par_vague) jeu.corpsBase = jeu.mortsMission;
      }
    }
    if (suite?.production) abimerProduction(suite.production);
    const mal = (suite as { maladie?: EffetMaladie } | undefined)?.maladie;
    if (mal) recus.push(...maladie.appliquer(mal));
    // D97, « La dette » : l'option rend des sacs, ou cède une région
    const dette = suite as { paie?: number; cede_region?: boolean } | undefined;
    if (dette?.paie) jeu.dettePayee = (jeu.dettePayee ?? 0) + dette.paie;
    if (dette?.cede_region) cederRegion();
    if (dur?.retour?.texte) {
      const { jours, texte, ecran, effets, gain, perte_pct, morts, camp, maladie: malR } = dur.retour;
      const [a, b] = jours ?? [30, 45];
      // D114 : [0, 0] avec « ecran » = la fenêtre « Conséquence » s'ouvre juste après le choix
      if (ecran && b === 0) { issueTiree = { texte: tr(texte), effets: eff }; if (gardeMorale) gardeMorale.texte = texte; }
      else (jeu.echos ??= []).push({ jour: horloge.jour + a + Math.floor(jeu.alea() * (b - a + 1)), titre: e.t, texte, ev: e.id, o: i, ecran, proche: b <= SUITE_PROCHE, effets, gain, perte_pct, morts: mortsPlusTard ? dur.morts : morts, camp, maladie: malR });
    }
    for (const [g, v] of Object.entries({ ...(suite?.gain ?? {}), ...pertes })) {
      // gain « explore » = numéro de région (s01 rév. 34, le gué) : on la découvre ; si elle l'est déjà, une voisine
      // encore cachée, jamais la case de la tour (Thomas : le passeur ne doit pas montrer la tour)
      if (g === "explore" && typeof v === "number") {
        const tourId = SC.lieu_final ? map.regionAt(SC.lieu_final.x * 0.8, SC.lieu_final.y * 0.8) : null;
        let id: number | null = v >= 0 && v < map.fiches.length && map.hidden.has(v) && v !== tourId && !map.grises.has(v) ? v : null;
        if (id === null) {
          const base = tourId ?? v;
          // D377, D380 : partie libre, une région que l'histoire ouvrira plus tard ne s'offre pas en cadeau
          const ok = (j: number) => map.hidden.has(j) && j !== tourId && !map.grises.has(j) && !(jeu.mode === "libre" && map.fermees.has(j));
          id = map.voisins(base).find(ok) ?? map.voisins(v).find(ok) ?? null;
        }
        if (id !== null) {
          revelerParGain(id);
          jeu.explorations++;
          son.jouer("case_exploree");
          cam.focus(map.fiches[id].x, map.fiches[id].y, 2.5);
        }
        continue;
      }
      if (g === "explore" && v === "lieu_final" && SC.lieu_final) {
        const id = map.regionAt(SC.lieu_final.x * 0.8, SC.lieu_final.y * 0.8);
        if (id !== null && id >= 0 && map.hidden.has(id)) {
          revelerParGain(id);
          jeu.explorations++;
          son.jouer("case_exploree");
          cam.focus(map.fiches[id].x, map.fiches[id].y, 2.5);
        }
      } else if (typeof v === "number") {
        const st = STOCK[g] ?? (g as Stock);
        const avant = jeu.stocks[st];
        // D71 (Thomas, 2026-12-24 16 h 33 : « on peut dépasser l'excédent ») : un gain de quête ou d'événement passe la place
        jeu.stocks[st] = Math.max(0, avant + v);
        if (jeu.stocks[st] > avant) { recus.push(`+${Math.round(jeu.stocks[st] - avant)} ${tr(NOM_STOCK[st])}`); }
        // s02 rév. 33 : un gain négatif est une perte (les rats du grenier)
        else if (jeu.stocks[st] < avant) { recus.push(`−${Math.round(avant - jeu.stocks[st])} ${tr(NOM_STOCK[st])}`); jeu.noter("Événements", { [st]: avant - jeu.stocks[st] }); if (st === "population") jeu.compterDeparts("evenement", avant - jeu.stocks[st], horloge.jour); }
      }
    }
    // s01 rév. 44 (Thomas, 2026-12-19 14 h 46) : gain de plus si une option précise a été prise plus tôt
    const bonus = suite?.bonus_si_choix;
    if (bonus && (jeu.optionsChoisies ??= {})[bonus.evenement] === bonus.option) {
      for (const [g, v] of Object.entries(bonus.gain)) {
        const st = STOCK[g] ?? (g as Stock);
        if (!(st in jeu.stocks)) continue;
        const avant = jeu.stocks[st];
        jeu.stocks[st] = avant + v; // D71
        if (jeu.stocks[st] > avant) { recus.push(`+${Math.round(jeu.stocks[st] - avant)} ${tr(NOM_STOCK[st])}`); }
      }
    }
    (jeu.optionsChoisies ??= {})[e.id] = i;
    (jeu.jourFait ??= {})[e.id] = horloge.jour;
    // s04 rév. 25 (C350) : l'audience d'une faction coche sa ligne si l'option la fait baisser et qu'elle passe sous le seuil
    const FAC: Record<string, "aristocrates" | "miliciens" | "clerge"> = { a: "aristocrates", m: "miliciens", c: "clerge" };
    for (const ob of SC.objectifs) {
      for (const pa of (ob.mesure as { parties?: { faction: string; seuil?: number; audience: string }[] } | undefined)?.parties ?? []) {
        const cle = `${ob.id}:${pa.faction}`;
        if (pa.audience !== e.id || (jeu.partiesCochees ??= []).includes(cle)) continue;
        const baisse = ((e.o[i][2] as Record<string, number | undefined>)[pa.faction] ?? 0) < 0;
        if (baisse && jeu.influence[FAC[pa.faction]] < (pa.seuil ?? 50)) jeu.partiesCochees.push(cle);
      }
    }
    if (issueTiree) {
      // C569 : fenêtre de suite à la place de la notification ; les stocks montrés sont ceux réellement changés
      const it = issueTiree as { texte: string; effets: Effets };
      const delta: Record<string, number> = {};
      for (const k of Object.keys(jeu.stocks) as Stock[]) {
        const d = Math.round(jeu.stocks[k] - stocksAvant[k]);
        if (d) delta[k] = d;
      }
      horloge.bloquer("suite_choix", true);
      // D300 : la suite attend la fin de la fête d'un objectif que ce choix vient de remplir
      const t0s = performance.now();
      const suite = (): void => { if (evenement?.ouvert || (objectif?.enFete() && performance.now() - t0s < ATTENTE_FETE_MS)) { setTimeout(suite, 250); return; } evenement?.consequence(e, i, it.texte, { effets: it.effets, stocks: delta }, () => horloge.bloquer("suite_choix", false)); };
      setTimeout(suite, 450);
      return;
    }
    if (recus.length) journal.ajouter("info", tr(e.t), `${tr("Ce choix vous a rapporté :")} ${recus.join(", ")}`);
  }
}

/** Durée du losange au-dessus de la citadelle avant que l'événement ne se règle seul (jours, chiffre d'exemple). */
// le losange reste un mois au moins (Thomas, 2026-12-17 20 h 05 : le temps d'ouvrir, lire, ressortir)
const ALERTE_DUREE = 30;

/**
 * Événement critique (choix C de Thomas, 2026-12-17, relayé par les assets) : un losange rouge s'agite au-dessus de la
 * citadelle sans arrêter le temps ; sa bordure raccourcit. Le toucher ouvre l'événement ; à zéro, l'option gratuite
 * est prise d'office.
 */
/**
 * C452 (Thomas, 2026-12-21 10 h 46 : « des cascades d'événements, c'est assez insupportable ») : au moins 15 jours de jeu
 * entre deux fenêtres d'événement, dans toutes les missions ; les suivants attendent leur tour. Seules les lunes de sang,
 * les fiches « Nouveau » et l'annonce d'objectif passent devant.
 */
/** D114 : suite d'un choix, dans la cloche ou dans la fenêtre « Conséquence » (« ecran »), avec ou sans effet réel. */
interface RetourChoix { jours?: [number, number]; texte: string; perte_pct?: Record<string, number>; ecran?: boolean; /** D343 : les morts annoncées par le choix arrivent avec la suite, pas au moment du choix. */ avec_morts?: boolean; effets?: Effets; gain?: Record<string, number>; morts?: number; camp?: number | "rend"; maladie?: EffetMaladie }
/** Une fenêtre « Conséquence » qui ne trouve pas sa place en 30 jours finit dans la cloche ; son effet vaut quand même. */
const CONSEQUENCE_ATTENTE_MAX = 30;
/** D343 : une suite prévue dans ce délai (jours) arrive à l'heure, même si un autre losange attend. */
const SUITE_PROCHE = 16;
function majConsequences(): void {
  const dus = (jeu.echos ?? []).filter((x) => horloge.jour >= x.jour);
  for (const r of dus) {
    const garde = jeu.choixMoraux?.filter((x) => x.ev === r.ev && x.o === r.o).pop();
    if (garde) garde.texte = r.texte;
    const origine = r.ev !== undefined ? evenementParId(r.ev) : undefined;
    // D121 : en partie libre, la fenêtre est réservée aux trois choix critiques ; les autres suites vont dans la cloche
    const e = r.ecran && (r.tiree || jeu.mode !== "libre" || (origine as { critique?: boolean } | undefined)?.critique) ? origine : undefined;
    if (e && r.o !== undefined && horloge.jour < r.jour + CONSEQUENCE_ATTENTE_MAX) {
      // D343 : une suite attendue sous quinze jours n'attend ni le losange d'un autre événement, ni l'écart de quinze jours entre deux fenêtres
      if (evenement?.ouvert || (!r.proche && (jeu.alerteEvt || fenetreAttend())) || agitation()) continue;
      // D300 rouvert (AUDIT, 30/12 : 5 parties sur 63, la « Conséquence » couvrait la fête) : elle attend la fête des gains
      // de l'objectif, 4 s au plus ; pas l'annonce de l'objectif suivant (attendre celle-ci faisait perdre « Insomnie »)
      const fete = objectif?.feteDepuis() ?? null;
      if (fete !== null && fete < ATTENTE_FETE_MS) continue;
      jeu.echos = jeu.echos!.filter((x) => x !== r);
      const stocks = appliquerRetour(r);
      jeu.derniereFenetre = horloge.jour;
      horloge.bloquer("suite_choix", true);
      evenement?.consequence(e, r.o, tr(r.texte), { effets: r.effets ?? {}, stocks, sansLigne: true }, () => horloge.bloquer("suite_choix", false));
      return;
    }
    jeu.echos = jeu.echos!.filter((x) => x !== r);
    const effets = texteEffets(r.effets ?? {}, appliquerRetour(r));
    journal.ajouter("info", tr(r.titre), effets ? `${tr(r.texte)} ${effets}` : tr(r.texte));
  }
}
/** Effets d'une suite écrits dans la cloche : stocks avec leur picto, puis le sens des jauges. */
function texteEffets(effets: Effets, stocks: Record<string, number>): string {
  const CODE: Record<string, string> = { nourriture: "/f", bois: "/w", or: "/g", pierre: "/s", argile: "/b", fer: "/i", population: "/p" };
  const l = Object.entries(stocks).map(([k, v]) => `${v > 0 ? "+" : "−"}${Math.abs(v)} ${CODE[k] ?? tr(k)}`);
  const sens = (v: number | undefined, plus: string, moins: string): void => { if (v) l.push(v > 0 ? plus : moins); };
  sens(effets.p, tr("Peur en hausse"), tr("Peur en baisse"));
  sens(effets.a, tr("Aristocrates en hausse"), tr("Aristocrates en baisse"));
  sens(effets.m, tr("Miliciens en hausse"), tr("Miliciens en baisse"));
  sens(effets.c, tr("Clergé en hausse"), tr("Clergé en baisse"));
  return l.length ? `(${l.join(", ")})` : "";
}
/** D425 : un choix grossit, affaiblit ou vide le camp de brigands du chapitre (règle D426). */
function effetCamp(v: number | "rend"): void {
  const id = (SC as { camps?: CampEcrit[] }).camps?.[0]?.id;
  if (!jeu.brigands || id === undefined) return;
  const region = jeu.brigands.camps.find((c) => c.id === id)?.region ?? map.citadelle;
  if (v === "rend") rendreCamp(jeu.brigands, jeu.bataille, id, horloge.jour, caseRessourceProche(region), replisBrigands(), graphe);
  else changerCamp(jeu.brigands, jeu.bataille, id, v, multAnnee(horloge.jour));
}
/** Effets réels d'une suite ; rend les stocks vraiment changés (une perte ne dépasse jamais le stock). */
function appliquerRetour(r: { effets?: Effets; gain?: Record<string, number>; perte_pct?: Record<string, number>; morts?: number; camp?: number | "rend"; maladie?: EffetMaladie }): Record<string, number> {
  const delta: Record<string, number> = {};
  if (r.camp !== undefined) effetCamp(r.camp);
  if (r.maladie) maladie.appliquer(r.maladie);
  if (r.morts) {
    const n = Math.max(0, Math.min(r.morts, Math.floor(jeu.stocks.population) - 1));
    jeu.stocks.population -= n;
    jeu.mortsMission += n;
    jeu.mortsChoisies = (jeu.mortsChoisies ?? 0) + n; // D229 : suite d'un choix, sans étoile perdue
    jeu.compterMorts("evenement", n, horloge.jour);
    if (n) delta.population = -n;
  }
  appliquerFactions(jeu.influence, r.effets ?? {}, horloge.jour);
  if (r.effets?.p) jeu.effrayer(pointsPeur(r.effets.p, horloge.jour), "Événements");
  const rem = r.perte_pct?.remedes ? perdreRemedes(r.perte_pct.remedes) : 0;
  if (rem) delta["remèdes"] = -rem;
  const pertes = Object.entries(r.perte_pct ?? {}).filter(([g]) => g !== "remedes").map(([g, v]) => [g, -Math.ceil(((jeu.stocks[g as Stock] ?? 0) * Math.abs(v)) / 100)] as const);
  for (const [g, v] of [...Object.entries(r.gain ?? {}), ...pertes]) {
    const s = g as Stock, avant = jeu.stocks[s];
    jeu.stocks[s] = Math.max(0, avant + v);
    const d = Math.round(jeu.stocks[s] - avant);
    if (d) delta[s] = d;
    if (d < 0) jeu.noter("Événements", { [s]: -d });
    if (s === "population" && d < 0) jeu.compterDeparts("evenement", -d, horloge.jour);
  }
  return delta;
}
function evCommun(id: string): Evenement | undefined {
  return EV_GENERIQUES.find((x) => x.id === id) ?? EV_PRODUCTION.find((x) => x.id === id) ?? EV_RESERVES.find((x) => x.id === id);
}
function evenementParId(id: string): Evenement | undefined {
  return SC.evenements.find((x) => x.id === id) ?? SC.lunes_sang?.find((x) => x.id === id) ?? evInfluence(id) ?? (id === EV_GATEE.id ? EV_GATEE : undefined) ?? evCommun(id) ?? (secretDe(id)?.evenement as Evenement | undefined);
}
const ESPACE_FENETRES = 15;
function fenetreAttend(): boolean {
  return horloge.jour < (jeu.derniereFenetre ?? -1e9) + (SC.metteur?.reglages?.ecartMin ?? ESPACE_FENETRES);
}
/**
 * C522 (Thomas, 2026-12-21 22 h 01 : « on nous demande immédiatement à qui on veut donner la clé, alors qu'il y a des
 * soldats en plein milieu ») : tant qu'un combat a lieu sur vos terres ou à leur bord, ou qu'une bande occupe une de vos
 * cases, les événements d'histoire attendent, et un losange déjà posé ne s'ouvre pas de lui-même. Au plus 20 jours.
 */
const CALME_ATTENTE_MAX = 20;
let agiteDepuis: number | null = null;
function agitation(): boolean {
  const chezVous = (t: number) => map.statuts.get(t) === "possede" || map.voisins(t).some((v) => map.statuts.get(v) === "possede");
  const agite = jeu.bataille.combats.some((c) => chezVous(c.tuile)) || (jeu.contestees ?? []).length > 0;
  if (!agite) { agiteDepuis = null; return false; }
  agiteDepuis ??= horloge.jour;
  return horloge.jour < agiteDepuis + CALME_ATTENTE_MAX;
}
function alerterEvenement(id: string, sur: string, duree = ALERTE_DUREE): void {
  if (jeu.evenementsFaits.includes(id) || jeu.alerteEvt || fenetreAttend() || agitation()) return;
  // D200 : l'accident grave prend la place d'un événement ordinaire, qui viendra plus tard
  const acc = ordinaire(id) ? accidentPossible() : null;
  const haute = !acc && ordinaire(id) ? hautePossible() : null;
  if (haute) { jeu.hautes!.fait = { id: haute, jour: horloge.jour }; id = haute; sur = `${tr("Événement")} · ${dateTexte(horloge.jour)}`; }
  if (acc) { jeu.accident = { ...acc, jour: horloge.jour }; id = acc.id; sur = `${tr("Événement")} · ${dateTexte(horloge.jour)}`; }
  const region = acc ? acc.region : regionEvenement(id, regionsTenues(), jeu.graine ?? Math.round(jeu.debutPartie * 7919) + jeu.mission, jeu.derniereRegionEvt);
  if (region !== undefined) jeu.derniereRegionEvt = region;
  jeu.alerteEvt = { id, sur, debut: horloge.jour, duree, region };
  son.jouer("alerte");
  const e = SC.evenements.find((x) => x.id === id) ?? SC.lunes_sang?.find((x) => x.id === id) ?? evInfluence(id) ?? (id === EV_GATEE.id ? EV_GATEE : undefined) ?? evCommun(id) ?? secretDe(id)?.evenement;
  journal.ajouter("evenement", e ? tr(e.t) : tr("Événement"), tr("Touchez le losange rouge."));
}
/** C222 (Thomas, 2026-12-19 11 h 23) : l'événement est touché, la notification qui disait de le toucher s'en va. */
function retirerNotifAlerte(id: string): void {
  const e = SC.evenements.find((x) => x.id === id) ?? SC.lunes_sang?.find((x) => x.id === id) ?? evInfluence(id) ?? (id === EV_GATEE.id ? EV_GATEE : undefined) ?? evCommun(id) ?? secretDe(id)?.evenement;
  journal.retirer(e ? tr(e.t) : tr("Événement"), tr("Touchez le losange rouge."));
}
function ouvrirAlerte(): void {
  const a = jeu.alerteEvt;
  if (!a) return;
  jeu.alerteEvt = null;
  retirerNotifAlerte(a.id);
  lancerEvenement(a.id, a.sur, a);
}
function majAlerte(): void {
  const a = jeu.alerteEvt;
  if (!a || horloge.jour < a.debut + a.duree) return;
  if (evenement?.ouvert) return;
  if (agitation()) return; // C522 : le losange attend la fin du combat (20 jours au plus)
  // au bout du temps, l'événement ne se règle jamais seul : sa fenêtre s'ouvre, temps arrêté, et il faut choisir (Thomas, 2026-12-17)
  jeu.alerteEvt = null;
  lancerEvenement(a.id, a.sur, undefined, true);
}

/** D119 : lieux secrets découverts dont le choix reste à faire. */
function secretsATrouver(): { region: number; id: string }[] {
  if (jeu.mode !== "libre") return [];
  return (SC.secrets ?? []).filter((x) => !map.hidden.has(x.region) && !jeu.evenementsFaits.includes(x.id) && jeu.alerteEvt?.id !== x.id);
}
function ouvrirSecret(id: string): void {
  if (evenement?.ouvert) return;
  journal.retirer(tr("Lieu secret"), tr("Touchez la pastille violette, sur la carte."));
  lancerEvenement(id, `${tr("Lieu secret")} · ${dateTexte(horloge.jour)}`);
}

/** D201 : régions à vous, reliées et sans ennemi, où un événement peut se poser (jamais la citadelle). */
function tenue(id: number): boolean {
  return map.statuts.get(id) === "possede" && id !== map.citadelle && !map.hidden.has(id) && !(jeu.contestees ?? []).includes(id) && !(jeu.isolees ?? []).includes(id);
}
function regionsTenues(): RegionTenue[] {
  const cible = cibleDirection(), secrets = secretsATrouver();
  const viseeObj = cible ? map.regionAt(cible.x * 0.8, cible.y * 0.8) : null;
  return map.fiches.filter((f) => tenue(f.id)).map((f) => ({
    id: f.id, biome: f.biome, batiment: jeu.batiments.get(f.id)?.id,
    occupee: f.id === viseeObj || !!jeu.chantierSur(f.id) || jeu.escouades.some((e) => e.tuile === f.id) || secrets.some((s) => s.region === f.id),
  }));
}
/** Région du losange, tant qu'elle est à vous ; perdue ou coupée, le losange revient sur la citadelle. */
function regionAlerte(): number | undefined {
  const r = jeu.alerteEvt?.region;
  return r !== undefined && tenue(r) ? r : undefined;
}

/** Position du losange à l'écran : sur sa région, au bord du cadre si elle est hors de vue (3e valeur vraie), sinon au-dessus de la citadelle. */
function posAlerte(): [number, number, boolean] {
  const r = regionAlerte();
  if (r === undefined) return [...posCitadelle(), false];
  const [x, y] = posSecret(map.centreEcran(r, cam), cam.zoom);
  // mêmes marges que le repère de l'objectif : à l'écart des jauges de droite et des bandeaux
  const px = Math.max(cam.rx + 70, Math.min(cam.rx + cam.rw - 170, x)), py = Math.max(cam.ry + 120, Math.min(cam.ry + cam.rh - 110, y));
  const dehors = x < cam.rx + 26 || y < cam.ry + 60 || x > cam.rx + cam.rw - 100 || y > cam.ry + cam.rh - 60;
  return dehors ? [px, py, true] : [x, y, false];
}
function posCitadelle(): [number, number] {
  const [x, y] = map.centreEcran(map.citadelle, cam);
  // décalé à droite quand l'alerte de famine (bleue) est à côté
  return [x + (jeu.famine() || (horloge.jour < jeu.froidJusqua && jeu.stocks.population > jeu.logement()) ? 22 : 0), y - 58 * Math.min(1.6, Math.max(0.8, cam.zoom))];
}

/**
 * D143 (Thomas, 2026-12-26 : « Quand toutes les conditions sont réunies / stocks or et tuiles, fait apparaître un picto
 * age sur la citadelle avec les chiffres romains ») : le passage à l'âge suivant peut se lancer (régions, recherches,
 * réserves et or réunis, aucune recherche en cours) : blason (D384), à gauche des losanges.
 */
function agePret(): number {
  if (!dev.actif("arbre") || !arbre || map.citadelle < 0) return 0;
  const as = arbre.ageSuivant();
  return as && !as.raison && jeu.peutPayer(as.t.prix) ? as.t.age : 0;
}
function posAgePret(): [number, number] {
  const [x, y] = posCitadelle();
  return [x - ((jeu.alerteEvt && regionAlerte() === undefined) || jeu.famine() ? 46 : 0), y];
}
/** Depuis quand la bulle est là (elle grandit en arrivant). */
let bulleAgeDepuis = -1;
function dessinerAgePret(g: CanvasRenderingContext2D, t: number): void {
  const a = envolAge.enCours ? 0 : agePret();
  if (!a) { bulleAgeDepuis = -1; return; }
  if (bulleAgeDepuis < 0) bulleAgeDepuis = t;
  const [x, y] = posAgePret();
  bulleAge(g, x, y, ROMAIN[a], t, Math.min(1, 0.2 + (t - bulleAgeDepuis) / 0.35));
}

/** D460, n° 3 : taille de la stèle par rapport au losange de l'événement. */
const DEUIL_K = 0.66;
/** C249 : losange des morts, à droite du losange de l'événement quand les deux sont là. */
function posDeuil(): [number, number] {
  const [x, y] = posCitadelle();
  // D460, n° 3 : plus petite, et rangée contre le losange de l'événement
  return [x + (jeu.alerteEvt && regionAlerte() === undefined ? 42 : 0), y + 8];
}
/**
 * C249 (M3 validé par Thomas, 2026-12-19, fil PICTOS) : même losange rouge que l'événement, la stèle ronde à la place
 * du « ! », sans compte à rebours. Les morts sont groupés : une seule stèle, « ×N » s'il y en a plusieurs.
 */
function dessinerDeuil(g: CanvasRenderingContext2D, t: number): void {
  const n = jeu.mortsAlerte;
  if (!(n > 0) || map.citadelle < 0) return;
  const [x0, y0] = posDeuil();
  const ang = (5 * Math.PI / 180) * Math.sin(t * 2.4);
  const y = y0 + 3 * Math.sin(t * 1.7);
  const R = 26;
  g.save();
  g.translate(x0, y);
  g.scale(DEUIL_K, DEUIL_K);
  g.rotate(ang);
  const losange = (r: number) => { g.beginPath(); g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); };
  g.shadowColor = "rgba(0,0,0,.55)";
  g.shadowBlur = 8;
  losange(R);
  g.fillStyle = "#281418";
  g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 2;
  g.strokeStyle = "#16141E";
  g.stroke();
  losange(R - 4);
  g.fillStyle = "#C42E28";
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = "#6E1416";
  g.stroke();
  // stèle d'environ 30 px dans un losange de 26 px (44 px pour 38 px dans la maquette)
  picto(g, "tombe", 0, 1, 30 / 2.7, 1, "couleur");
  g.rotate(-ang);
  g.scale(1 / DEUIL_K, 1 / DEUIL_K); // le nombre garde sa taille, lisible
  if (n > 1) {
    const bx = R * DEUIL_K - 7, by = R * DEUIL_K * 0.3;
    const s = `×${n}`;
    g.font = "bold 12px Georgia, serif";
    const w = g.measureText(s).width + 10;
    g.fillStyle = "#16141E";
    g.strokeStyle = "rgba(255,214,120,.6)";
    g.lineWidth = 1;
    g.beginPath();
    g.roundRect(bx, by, w, 17, 8);
    g.fill();
    g.stroke();
    g.fillStyle = "#F4ECD6";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(s, bx + w / 2, by + 9);
  }
  g.restore();
}

/** Le losange : fond sombre, losange rouge, « ! » crème, et le temps restant en trait rouge vif sur la bordure. */
function dessinerAlerte(g: CanvasRenderingContext2D, t: number): void {
  const a = jeu.alerteEvt;
  if (!a) return;
  const reste = Math.max(0, 1 - (horloge.jour - a.debut) / a.duree);
  const dernier = (a.debut + a.duree - horloge.jour) <= 1;
  const [x0, y0, dehors] = posAlerte();
  // D201 : sa région est hors de vue, une petite pointe dit de quel côté
  if (dehors) {
    const [cx, cy] = map.centreEcran(regionAlerte()!, cam);
    g.save();
    g.translate(x0, y0);
    g.rotate(Math.atan2(cy - y0, cx - x0));
    g.beginPath();
    g.moveTo(46, 0); g.lineTo(33, -9); g.lineTo(33, 9); g.closePath();
    g.fillStyle = "#F05A46"; g.strokeStyle = "#16141E"; g.lineWidth = 2;
    g.fill(); g.stroke();
    g.restore();
  }
  const v = dernier ? 9 : 3.2;
  const ang = (6 * Math.PI / 180) * Math.sin(t * v);
  const y = y0 + 4 * Math.sin(t * v * 0.7);
  const R = 26;
  g.save();
  g.translate(x0, y);
  g.rotate(ang);
  const losange = (r: number) => {
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r, 0);
    g.lineTo(0, r);
    g.lineTo(-r, 0);
    g.closePath();
  };
  g.shadowColor = "rgba(0,0,0,.55)";
  g.shadowBlur = 8;
  losange(R);
  g.fillStyle = "#281418";
  g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 2;
  g.strokeStyle = "#16141E";
  g.stroke();
  losange(R - 7);
  g.fillStyle = "#C42E28";
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = "#6E1416";
  g.stroke();
  // temps restant : depuis le haut, dans le sens des aiguilles, sur les 4 côtés
  const rr = R - 3.2;
  const pts: [number, number][] = [[0, -rr], [rr, 0], [0, rr], [-rr, 0], [0, -rr]];
  let L = reste * 4;
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let k = 0; k < 4 && L > 0; k++) {
    const f = Math.min(1, L);
    const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
    g.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f);
    L -= f;
  }
  g.lineWidth = 4.5;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = dernier ? `rgba(240,90,70,${0.6 + 0.4 * Math.abs(Math.sin(t * 9))})` : "#F05A46";
  g.stroke();
  g.fillStyle = "#F4ECD6";
  g.font = "bold 22px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("!", 0, 1);
  g.restore();
}

/** Date sans le jour, pour la Pause et « Continuer » (Thomas, 2026-12-22 10 h 37 : « An 2 · janvier »). */
function dateMois(j: number): string {
  return `${tr("An")} ${anneeDu(j) + 1} · ${tr(MOIS[moisDu(j)])}`;
}
/** Date lisible pour l'en-tête des événements. */
function dateTexte(j: number): string {
  const an = anneeDu(j) + 1;
  const jm = Math.floor(((j % 360) + 360) % 360 % 30) + 1;
  return `${tr("An")} ${an} · ${jm} ${tr(MOIS[moisDu(j)])}`;
}

/**
 * Scénario 1 (Thomas, 2026-12-16 : « implémente le s01 ») : événements clés datés, suites, éléments de la carte
 * (caverne à l'exploration, tour quand la frontière la touche), objectifs successifs, victoire et fin du temps.
 */
function scenario(): void {
  if (!map.ready || !centreAuDepart || finDePartie || evenement?.ouvert || menu?.ouvert) return;
  majFermees();
  const jour = horloge.jour;
  const possede = (id: number) => map.statuts.get(id) === "possede";
  majAlerte();
  // récit de la mission, une fois au début de la partie
  // C160 (Thomas, 2026-12-18) : au redémarrage d'une mission déjà présentée, le récit ne revient pas
  if (!briefingFait && briefingsVus.has(SC.id)) briefingFait = true;
  if (!briefingFait && !jeu.evenementsFaits.length && evenement) {
    briefingFait = true;
    briefingsVus.add(SC.id);
    horloge.bloquer("briefing", true);
    evenement.briefing(SC.mission ? `${tr("Campagne")} ${chapitreDe(SC.mission).campagne} · ${tr("Chapitre")} ${chapitreDe(SC.mission).chapitre}` : tr(SC.campagne), tr(SC.titre), tr(SC.recit), () => horloge.bloquer("briefing", false), undefined, variateursHtml(jeu.variateurs, tr)); // plus d'annonce « Ne tardez pas… » au départ (Thomas, 24/12 8 h 52)
    // la règle reste lisible dans la cloche pendant toute la partie
    for (const v of VARIATEURS) if (jeu.regle(v.id)) journal.ajouter("objectif", tr(v.nom), tr(v.effet));
    return;
  }
  // D108, D119 : un lieu secret vient d'être découvert ; sa pastille violette attend sur la région, sans arrêter l'histoire
  for (const s of secretsATrouver()) {
    if (jeu.secretsAnnonces?.includes(s.id)) continue;
    (jeu.secretsAnnonces ??= []).push(s.id);
    son.jouer("alerte");
    journal.ajouter("alerte", tr("Lieu secret"), tr("Touchez la pastille violette, sur la carte."));
  }
  // événements clés : le mois N de la partie (le mois 1 commence à l'arrivée)
  // ou au début / à la fin d'un objectif, avec un délai (prise en main, fil événements révision 16)
  // s04 rév. 21 : priorite (1 avant 2) départage deux événements dus le même jour ; sans priorite, ordre du scénario
  // C507 : le metteur en scène choisit la prochaine fenêtre (ouverture, suite, histoire, aide, fond) selon son calendrier
  if (SC.metteur && jeu.calendrier && !jeu.alerteEvt) {
    const d0 = jeu.debutPartie;
    const obj = OBJECTIFS[jeu.objectif];
    const p = prochaineMetteur(jeu.calendrier, SC.metteur, {
      jour: jour - d0, saison: saisonDu(jour) as SaisonMetteur,
      derniere: jeu.derniereFenetre !== undefined ? jeu.derniereFenetre - d0 : undefined,
      derniereReserve: jeu.metteurReserve as never,
      faits: new Set(jeu.evenementsFaits),
      jourFait: Object.fromEntries(Object.entries(jeu.jourFait ?? {}).map(([k, v]) => [k, v - d0])),
      options: jeu.optionsChoisies ?? {},
      objectif: obj?.id, objectifsPasses: new Set(OBJECTIFS.slice(0, jeu.objectif).map((o) => o.id)), objectifFinal: jeu.objectif >= OBJECTIFS.length - 1,
      possede: (id) => map.statuts.get(id) === "possede",
      peur: jeu.peur, aides: jeu.aidesRecues ?? [], classee: !!jeu.classee, difficulte: jeu.difficulte ?? "normale",
    }, reglagesDe(SC.metteur));
    if (p) {
      alerterEvenement(p.id, `${tr(p.reserve === "suite" ? "Suite" : "Événement")} · ${dateTexte(jour)}`);
      const posee = (jeu.alerteEvt as unknown as { id: string } | null)?.id;
      if (posee === p.id || (posee !== undefined && posee === jeu.accident?.id)) {
        jeu.metteurReserve = p.reserve;
        if (p.reserve === "aide") (jeu.aidesRecues ??= []).push(p.id);
      }
      return;
    }
  }
  const cles = [...SC.evenements_cles].sort((x, y) => ((x as { priorite?: number }).priorite ?? 99) - ((y as { priorite?: number }).priorite ?? 99));
  for (const k of cles) {
    if (jeu.evenementsFaits.includes(k.id)) continue;
    // s01 rév. 36 (passeur) : jamais si la région sauf_si_explore est déjà explorée ; sinon dès que si_explore l'est
    if (k.sauf_si_explore !== undefined && !map.hidden.has(k.sauf_si_explore)) continue;
    if (k.si_explore !== undefined && map.hidden.has(k.si_explore)) continue;
    // s02 rév. 33 : seulement si le joueur a pris l'une de ces options à un événement précédent
    if (k.si_choix && !k.si_choix.options.includes((jeu.optionsChoisies ?? {})[k.si_choix.evenement] ?? -1)) continue;
    if ((k as { si_camp?: string }).si_camp && !jeu.brigands?.camps.some((c) => c.id === (k as { si_camp?: string }).si_camp && c.etat === "debout")) continue; // D425 : le camp parle tant qu'il existe
    let j: number | undefined;
    if (k.mois !== undefined) j = jeu.debutPartie + (k.mois - 1) * 30 + 1;
    // s04 rév. 25 (C350) : moment « apres_evenement » = N jours après le règlement de l'événement nommé
    else if (k.moment === "apres_evenement" && (k as { evenement?: string }).evenement) {
      const t = (jeu.jourFait ?? {})[(k as { evenement?: string }).evenement!];
      if (t !== undefined) j = t + (k.delai_jours ?? 0);
    }
    else if (k.objectif) {
      const t = (k.moment === "fin" ? jeu.objFin : jeu.objDebut)[k.objectif === "_fin" ? "final" : k.objectif];
      if (t !== undefined) j = t + (k.delai_jours ?? 0);
      // le village fermé a perdu un malade : il ouvre plus tard
      const v = (k as { retard_si_perte?: number }).retard_si_perte;
      if (j !== undefined && v !== undefined && jeu.maladie?.pertes?.[v]) j += BARRIERE.retard;
    }
    if (j !== undefined && jour >= j) return alerterEvenement(k.id, `${tr("Événement")} · ${dateTexte(jour)}`);
  }
  // s05 rév. 45 (Thomas, 2026-12-21 18 h 26 : « rajoute-en un ou 2 si on peine à atteindre les 30 de peur ») : pendant
  // l'objectif nommé, si la Peur reste au-dessus du seuil N jours après son début, une veillée, puis un conteur plus tard
  const aide = (SC as { evenements_aide_peur?: { ids: string[]; objectif: string; si_peur_au_dessus: number; apres_jours: number; ecart_jours: number } }).evenements_aide_peur;
  if (aide && !SC.metteur && !jeu.alerteEvt && !evenement?.ouvert && OBJECTIFS[jeu.objectif]?.id === aide.objectif && jeu.peur > aide.si_peur_au_dessus) {
    const d0 = jeu.objDebut[aide.objectif];
    if (d0 !== undefined) for (let i = 0; i < aide.ids.length; i++) {
      const id = aide.ids[i];
      if (jeu.evenementsFaits.includes(id)) continue;
      const quand = i === 0 ? d0 + aide.apres_jours : ((jeu.jourFait ?? {})[aide.ids[i - 1]] ?? d0 + aide.apres_jours) + aide.ecart_jours;
      if (jour >= quand)
        return alerterEvenement(id, `${tr("Événement")} · ${dateTexte(jour)}`);
      break;
    }
  }
  // s05 rév. 44 (Thomas, 2026-12-21 18 h 23 : « peu d'événements, vérifie les règles de fréquence ») : événements de fond,
  // tirés au hasard quand aucune fenêtre ne s'est ouverte depuis N jours, une fois chacun, jamais une nuit de lune de sang
  const fond = (SC as { evenements_fond?: { ids: string[]; si_aucune_fenetre_depuis_jours?: number; une_fois_chacun?: boolean; pas_pendant?: string[] } }).evenements_fond;
  if (fond?.ids?.length && !SC.metteur && !jeu.alerteEvt && !evenement?.ouvert && !(fond.pas_pendant?.includes("lune_de_sang") && map.sang && map.nuit > 0.2)) {
    const n = fond.si_aucune_fenetre_depuis_jours ?? 40;
    const depuis = jeu.derniereFenetre ?? jeu.debutPartie;
    if (jour >= depuis + n) {
      const restent = fond.ids.filter((id) => !jeu.evenementsFaits.includes(id) && SC.evenements.some((e) => e.id === id));
      // audit 23/12 (constat 10) : le tirage suit la graine de la partie, plus Math.random
      const k = graineTexte(`${jeu.graineMetteur ?? 0}:fond:${jeu.evenementsFaits.length}`) % restent.length;
      if (restent.length) return alerterEvenement(restent[k], `${tr("Événement")} · ${dateTexte(jour)}`);
    }
  }
  // s04 rév. 19 (Thomas, 2026-12-19 21 h 45) : tant que l'objectif n'est pas atteint, une audience revient tous les N jours,
  // à tour de rôle, après la première série (champ repetable des événements)
  const rep = (SC.evenements as { id: string; repetable?: { tant_que_objectif: string; tous_les_jours: number; tour_de_role: string[]; sauter_si_partie_cochee?: boolean } }[]).find((e) => e.repetable)?.repetable;
  if (rep && !jeu.alerteEvt && !evenement?.ouvert) {
    const ob = rep.tant_que_objectif;
    const actif = jeu.objDebut[ob] !== undefined && jeu.objFin[ob] === undefined;
    if (actif && rep.tour_de_role.every((id) => jeu.evenementsFaits.includes(id))) {
      if (jeu.repetJour === undefined) jeu.repetJour = jour;
      else if (jour >= jeu.repetJour + rep.tous_les_jours && !fenetreAttend() && !jeu.alerteEvt) {
        // s04 rév. 29 (C361) : on ne repropose que les audiences dont la partie n'est pas encore cochée
        const pa = (SC.objectifs.find((o) => o.id === ob)?.mesure as { parties?: { faction: string; audience: string }[] } | undefined)?.parties ?? [];
        const restent = rep.sauter_si_partie_cochee
          ? rep.tour_de_role.filter((x) => { const p = pa.find((y) => y.audience === x); return !p || !(jeu.partiesCochees ?? []).includes(`${ob}:${p.faction}`); })
          : rep.tour_de_role;
        const tour = restent.length ? restent : rep.tour_de_role;
        const id = tour[jeu.repetIndex % tour.length];
        jeu.repetIndex++;
        jeu.repetJour = jour;
        jeu.evenementsFaits = jeu.evenementsFaits.filter((x) => x !== id);
        return alerterEvenement(id, `${tr("Événement")} · ${dateTexte(jour)}`);
      }
    }
  }
  for (const s of jeu.suites) {
    if (jour >= s.jour && !jeu.evenementsFaits.includes(s.id)) return alerterEvenement(s.id, `${tr("Suite")} · ${dateTexte(jour)}`);
  }
  // C493 (Thomas, 2026-12-21 18 h 45 : « quand il y a des corps : événement > 15 jours ») : après des morts, l'événement
  // « corps » se lève N jours plus tard, une fois par vague (une vague = les morts depuis la dernière fois qu'il a été réglé)
  // D74 (Thomas, 2026-12-24) : six fiches à tour de rôle au lieu d'une ; le repos CORPS_REPOS (audit 23/12, constat 17) vaut pour toutes
  // D114 : `cadence.corps_max` borne le nombre de ces fiches dans la partie
  if (jeu.mission !== 1 && (jeu.corpsVues?.length ?? 0) < (SC.cadence?.corps_max ?? Infinity)) {
    const vues = (jeu.corpsVues ??= []);
    const fiches = EV_GENERIQUES.filter((g) => g.declencheur);
    const g = ficheDesMorts(fiches, vues, jeu.graine ? jeu.graine : jeu.mission - 2, saisonDu(jour));
    const dc = g?.declencheur;
    if (g && dc) {
      const base = (jeu.corpsBase ??= 0);
      if (jeu.mortsMission - base >= (dc.morts_min ?? 1) && jeu.corpsDepuis === undefined) jeu.corpsDepuis = jour;
      const dernier = Math.max(-1e9, ...fiches.map((f) => (jeu.jourFait ?? {})[f.id] ?? -1e9));
      if (jeu.corpsDepuis !== undefined && jour >= jeu.corpsDepuis + (dc.apres_jours ?? 15) && !fenetreAttend() && jour >= dernier + (SC.metteur?.reglages?.corpsRepos ?? CORPS_REPOS) && !jeu.alerteEvt && !fiches.some((f) => jeu.evenementsFaits.includes(f.id))) {
        return alerterEvenement(g.id, `${tr("Événement")} · ${dateTexte(jour)}`);
      }
    }
  }
  // C2 (fil santé) : assez de nourriture gâtée, « Le grain des réserves » se lève, une fois par partie
  // D121 : pas dans les parties libres, où elle revenait presque à chaque fois
  if (jeu.mode !== "libre" && jeu.gateeActive && !jeu.alerteEvt && jeu.gateeTotal >= GATEE_EVENEMENT && !jeu.evenementsFaits.includes(EV_GATEE.id)) return alerterEvenement(EV_GATEE.id, `${tr("Événement")} · ${dateTexte(jour)}`);
  // événements d'influence : une fois par mois, chaque faction critique peut en déclencher un (fil événements)
  const moisJ = Math.floor(jour / 30);
  if (moisInfluence < 0) moisInfluence = moisJ;
  // D357 : sans événement ordinaire à remplacer (campagne 2), l'ennui d'une réserve vient seul, un mois plus tard
  const seule = hautePossible();
  if (seule && !jeu.alerteEvt && !fenetreAttend() && !agitation()) {
    const src = EV_RESERVES.find((x) => x.id === seule)!.source;
    if (jour >= jeu.hautes!.depuis[src]! + 2 * DUREE_HAUTE) { jeu.hautes!.fait = { id: seule, jour }; return alerterEvenement(seule, `${tr("Événement")} · ${dateTexte(jour)}`); }
  }
  if (moisJ !== moisInfluence && !jeu.alerteEvt && !fenetreAttend() && dev.actif("evenements_influence")) {
    moisInfluence = moisJ;
    const FAC: ["a" | "m" | "c", "aristocrates" | "miliciens" | "clerge"][] = [["a", "aristocrates"], ["m", "miliciens"], ["c", "clerge"]];
    for (const [c, f] of FAC) {
      const niv = niveauInfluence(jeu.influence[f]);
      // D114 : `cadence.influence_des` tait les premiers paliers ; l'abandon (niveau 0) reste raconté
      if (niv === null || (niv > 0 && niv < (SC.cadence?.influence_des ?? 1)) || jeu.alea() >= CHANCE_NIVEAU[niv]) continue;
      // C448 (Thomas, 2026-12-21 10 h 39 : « La question de Gautier ne doit arriver qu'en hiver ») : une fiche à saisons n'est
      // tirée que pendant ses saisons ; hors saison elle reste pour plus tard (en été figé, mission 1, jamais)
      const saison = saisonDu(jour);
      const libres = EV_INFLUENCE.filter((e) => e.fac === c && e.niv === niv && !jeu.evenementsFaits.includes(e.id) && (!e.saisons || e.saisons.includes(saison)));
      if (libres.length) return alerterEvenement(libres[Math.floor(jeu.alea() * libres.length)].id, `${tr("Événement")} · ${dateTexte(jour)}`);
    }
  }
  // éléments de la carte : explorer la case, ou que la frontière la touche
  for (const el of SC.carte) {
    if (!el.l?.startsWith("e:")) continue;
    const id = el.l.slice(2);
    const c = caseElement(el);
    if (c === null || jeu.evenementsFaits.includes(id)) continue;
    const ok = el.d === "explo" ? !map.hidden.has(c) : el.d === "bord" ? possede(c) || map.voisins(c).some(possede) : false;
    if (ok && !fenetreAttend()) return lancerEvenement(id, `${tr("Découverte")} · ${dateTexte(jour)}`);
  }
  // première lune de sang : passée sans perdre de case
  const sang = map.sang && map.nuit > 0.5;
  const nb = [...map.statuts.values()].filter((x) => x === "possede").length;
  if (sang && !luneSangEnCours) {
    luneSangEnCours = true;
    possedeesAvantLune = nb;
  } else if (!sang && luneSangEnCours) {
    luneSangEnCours = false;
    if (nb >= possedeesAvantLune) jeu.luneSang = 1;
  }
}

/**
 * Éléments du scénario sur la carte, visibles à travers la brume (atelier des événements) : « ? » vert qui gigote
 * (objectif), « ! » rouge qui palpite (événement daté), caverne, tour du nord (le but final, dorée quand il est actif).
 */
/** C552 : escouade au combat, ou qui soutient un combat voisin (C460). */
function escouadeEngagee(e: { tuile: number; vers?: number }): boolean {
  const B = jeu.bataille;
  return !!B.combatSur(e.tuile) || B.soutiens.some((s) => s.camp === "allie" && !s.citadelle && s.de === e.tuile);
}

/**
 * D198 (Thomas, 2026-12-27 : « Les alertes ne doivent commencer qu'au scénario 2 et 3. Là, c'est trop tôt, scénario 1 ») :
 * alertes de réserve (bord, caisse) dès le chapitre 2, de logement dès le chapitre 3 (les sans-logis
 * comptent à partir de là) ; les parties libres gardent les deux.
 */
function alertesReserves(): { reserves: boolean; logis: boolean } {
  const n = SC.mission;
  // D269 (Thomas, 29/12 : 19 habitants pour 10 places au chapitre 2, sans alerte) : logement dès le chapitre 2 aussi
  return { reserves: !n || n >= 2, logis: !n || n >= 2 };
}

/** D460, n° 5 : la cloche ne compte que les dangers du moment ; « Voir » mène à la région, ou à la page de la réserve. */
function majDangers(): void {
  const aNous = (id: number) => map.statuts.get(id) === "possede";
  const B = jeu.bataille, gardes = (jeu.brigands?.camps ?? []).map((c) => c.garde);
  journal.enCours(dangersEnCours({
    citadelle: map.citadelle, famine: jeu.famine(), nourriture: jeu.stocks.nourriture,
    hiver: dev.etat("hiver") === "cache" ? new Set<Stock>() : jeu.manqueHiver(),
    sansAbri: alertesReserves().logis ? jeu.stocks.population - jeu.logement() : 0,
    bandes: B.bandes.filter((b) => b.pv > 0 && !map.hidden.has(b.tuile)).map((b) => ({
      region: b.tuile, cranes: b.cranes, chezVous: aNous(b.tuile),
      // celles qui gardent leur place (gardien, camp, pont, sommeil) ne menacent personne tant qu'elles n'en bougent pas
      menace: b.vers !== undefined ? aNous(b.vers) : !b.fuite && !b.dort && !b.gardien && !gardes.includes(b.id) && b.retranchee === undefined && map.voisins(b.tuile).some(aNous),
    })),
    feux: Object.keys(jeu.feux ?? {}).map(Number).filter(aNous),
    infectees: Object.entries(jeu.maladie?.infectees ?? {}).filter(([id, m]) => aNous(Number(id)) && !m.cachee).map(([id]) => Number(id)),
    isolees: (jeu.isolees ?? []).filter(aNous),
    influence: dev.actif("influence") ? jeu.influence : null,
    enRetard: jeu.impatience?.[OBJECTIFS[jeu.objectif]?.id ?? ""] !== undefined,
  }).map((d) => {
    const mots = (t: string) => tr(t).replace("{n}", String(d.n ?? "")).replace("{c}", String(d.c ?? ""));
    const f = d.region === undefined ? undefined : map.fiches[d.region];
    return {
      cle: d.cle, titre: mots(d.titre), texte: mots(d.texte), picto: d.picto,
      voir: f ? () => cam.focus(f.x, f.y, Math.max(cam.zoom, 2.2)) : d.reserve ? () => ressources?.ouvrir(d.reserve) : undefined,
    };
  }));
}

/** C551 : bannières « Attaque surprise » posées sur la carte (4 s). */
const surprisesVues: { tuile: number; t0: number }[] = [];
function dessinerSurprises(g: CanvasRenderingContext2D): void {
  const now = performance.now();
  for (let i = surprisesVues.length - 1; i >= 0; i--) if (now - surprisesVues[i].t0 > SURPRISE_S * 1000) surprisesVues.splice(i, 1);
  for (const s of surprisesVues) {
    const f = map.fiches[s.tuile];
    if (f) dessinerSurprise(g, ...versEcran(f.x, f.y), (now - s.t0) / 1000);
  }
}

function dessinerElementsScenario(g: CanvasRenderingContext2D, px: number, t: number): void {
  for (const el of SC.carte) {
    // C184 (Thomas, 2026-12-18 22 h 49) : la tour reste un repère de l'atelier, jamais montrée sur la carte (pas de spoiler)
    if (el.el === "base" || el.el === "tour") continue;
    const x = el.x * 0.8, y = el.y * 0.8;
    const lien = el.l ?? "";
    const fait = lien.startsWith("e:") && jeu.evenementsFaits.includes(lien.slice(2));
    if (el.el === "obj") {
      if (OBJECTIFS[jeu.objectif]?.id !== lien.slice(2)) continue;
      pastille(g, x + Math.sin(t * 5) * 1.5 * px, y - Math.abs(Math.sin(t * 3)) * 3 * px, 11 * px, "#5fc46a", "?", px, 1);
    } else if (el.el === "men") {
      if (fait) continue;
      const k = 1 + 0.12 * Math.sin(t * 4);
      pastille(g, x, y, 11 * px * k, "#d8473c", "!", px, 1);
    } else if (el.el === "caverne") {
      if (fait) continue;
      g.save();
      g.translate(x, y);
      g.scale(px, px);
      g.fillStyle = "rgba(14,12,24,.85)";
      g.strokeStyle = "rgba(220,200,160,.9)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-13, 7);
      g.quadraticCurveTo(-12, -12, 0, -13);
      g.quadraticCurveTo(12, -12, 13, 7);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = "#000";
      g.beginPath();
      g.moveTo(-6, 7);
      g.quadraticCurveTo(-5, -5, 0, -6);
      g.quadraticCurveTo(5, -5, 6, 7);
      g.fill();
      g.restore();
    } else if (el.el === "tour") {
      const actif = OBJECTIFS[jeu.objectif]?.id === "final";
      g.save();
      g.translate(x, y);
      g.scale(px, px);
      if (actif) {
        const gr = g.createRadialGradient(0, -8, 0, 0, -8, 30);
        gr.addColorStop(0, `rgba(255,214,120,${(0.45 + 0.15 * Math.sin(t * 3)).toFixed(3)})`);
        gr.addColorStop(1, "rgba(255,214,120,0)");
        g.fillStyle = gr;
        g.fillRect(-30, -38, 60, 60);
      }
      g.fillStyle = "rgba(14,12,24,.85)";
      g.strokeStyle = actif ? "#ffd678" : "rgba(220,200,160,.9)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-6, 9);
      g.lineTo(-5, -12);
      g.lineTo(-8, -12);
      g.lineTo(-8, -18);
      g.lineTo(8, -18);
      g.lineTo(8, -12);
      g.lineTo(5, -12);
      g.lineTo(6, 9);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = actif ? "#ffd678" : "#e8dcc4";
      g.fillRect(-1.2, -8, 2.4, 4);
      g.restore();
    }
  }
}

function pastille(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, s: string, px: number, a: number): void {
  g.save();
  g.globalAlpha = a;
  g.fillStyle = "rgba(14,12,24,.9)";
  g.strokeStyle = c;
  g.lineWidth = 2 * px;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = c;
  g.font = `bold ${Math.round(r * 1.4 * 10) / 10}px Georgia, serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y + r * 0.08);
  g.restore();
}

/** État mesuré pour les objectifs. */
/** Widgets animés par l'objectif en cours (Thomas, 2026-12-17) : interface qui gigote, halos sur les cases, flèche. */
const cibles = new Cibles();

astuces.quandToucheNotion = (c) => cibles.pousser(c, 10);
astuces.quandMontre = (titre, texte) => journal.ajouter("astuce", titre, texte);
astuces.quandSupprime = (titre, texte) => journal.retirer(titre, texte);
// pigeon voyageur pour les notifications ordinaires ; la clochette reste aux alertes (Thomas, 2026-12-18 22 h 33)
let dernierPigeon = 0;
journal.quandAjoute = (g) => {
  if (g === "alerte" || g === "evenement" || performance.now() - dernierPigeon < 1500) return;
  dernierPigeon = performance.now();
  son.jouer("notification");
};

/** Objectif conditionnel (s02 rév. 24) : inséré à sa place ; « maisons_… » = un niveau de Maisons de plus qu'au choix. */
function insererObjectif(it: { id: string; place: number; base: number }): void {
  const c = SC.objectifs_conditionnels?.find((x) => x.id === it.id);
  if (!c || OBJECTIFS.some((o) => o.id === it.id)) return;
  OBJECTIFS.splice(Math.min(it.place, OBJECTIFS.length - 1), 0, { id: c.id, titre: c.texte, but: 1, mesure: (e) => ((e.base?.maisons ?? 0) > it.base ? 1 : 0) });
}

/** Règle le jeu sur le scénario de la partie (mission ou partie libre) : objectifs, widgets, dévoilement, calendrier. */
function appliquerMission(): void {
  oublierBandesVues();
  SC = (jeu.mode === "libre" ? jeu.scenarioLibre : undefined) ?? scenarioDe(jeu.mode ?? "campagne", jeu.mission ?? 1, jeu.graine);
  // C457 (Thomas, 2026-12-21 15 h 01 : « on retire la boussole qui est dessus ») : les cases de l'éclaireur seul ne sont
  // plus explorables à la main (aucune boussole, aucun bouton qui mène au refus)
  map.introuvables = new Set(jeu.mode === "campagne" ? ((SC as { eclaireur_seul?: { regions?: number[] } }).eclaireur_seul?.regions ?? []) : []);
  // variation de la carte pour cette mission (fil CARTE, Thomas 2026-12-19 : pas de pierre ni de fer en missions 1 et 2) ;
  // partie libre tirée par une graine : la carte peinte choisie par le moteur (fil MODE LIBRE)
  map.choisirVariation(variationDe(jeu.mode ?? "campagne", jeu.mission ?? 1, SC.terrain as string | undefined).cle);
  // une partie libre déjà commencée reprend les objectifs corrigés de son intrigue, sur ses propres cases
  if (jeu.mode === "libre") rafraichirTrame(SC as unknown as Parameters<typeof rafraichirTrame>[0], TRAMES);
  chargerObjectifs(SC);
  for (const it of jeu.objAjoutes ?? []) insererObjectif(it);
  if (objectif) objectif.titreMission = SC.titre;
  jeu.allumes ??= [];
  jeu.objDebut ??= {};
  jeu.objFin ??= {};
  dev.charger(SC.devoilement, jeu.mode === "libre", jeu.allumes);
  REGLAGES.eteFige = SC.saisons?.mode === "ete_fige";
  // C1 (fil santé, Thomas 2026-12-20) : la nourriture se gâte à partir de la mission 3, et toujours en partie libre
  jeu.gateeActive = jeu.mode === "libre" || (jeu.mission ?? 1) >= GATEE_DES_MISSION;
  // variateurs de la partie libre (D12) ; la campagne n'en a jamais
  jeu.variateurs = SC.variateurs ?? [];
  REGLAGES.hiverLong = jeu.regle("hiver_long");
  REGLAGES.sangEnPlus = jeu.regle("lunes_rapprochees") ? 1 : 0;
  if (arbre) arbre.bloquees = jeu.mode === "libre" ? {} : blocagesScenario();
  reglerLunes();  // la citadelle suit la base du scénario en cours (carte de l'atelier ×0,8), sinon celle de la mission 1
  const b = (SC.carte ?? []).find((e) => e.el === "base") ?? S01.carte.find((e) => e.el === "base");
  if (b && map.ready) map.placerCitadelle([b.x * 0.8, b.y * 0.8]);
}
/**
 * Schéma de la fiche « La lune de sang » (s03, validé par Thomas le 2026-12-19 10 h 45) : le widget officiel du
 * calendrier recopié tel quel, pour que le joueur ne soit pas dépaysé, et « lune de sang ↑ » en rouge dessous.
 */
function schemaCalendrier(): string {
  reglerLunes();
  const id = `cal${Date.now()}`;
  const copier = () => {
    const c = document.querySelector<HTMLCanvasElement>("canvas.frise");
    const im = document.getElementById(id) as HTMLImageElement | null;
    if (c && im && c.width) im.src = c.toDataURL();
  };
  setTimeout(copier, 120);
  setTimeout(copier, 600);
  return `<div class="schema"><div class="tit">${tr("Calendrier")}</div><img id="${id}" alt="" style="width:300px;max-width:34vw;display:block;background:linear-gradient(#3a3844,#2a2833);border-radius:10px;padding:6px 8px;box-shadow:0 2px 6px rgba(40,25,15,.45)"><div style="align-self:flex-end;font-style:italic;color:#9b2a1e;font-size:16px">${tr("lune de sang")} ↑</div></div>`;
}

type SchemaPeur = { baisser_titre?: string; baisser?: [string, string][]; monter_titre?: string; monter?: [string, string][] };
/**
 * C446 (Thomas, 2026-12-21 10 h 35, maquette explication_peur_v4) : fiche « Nouveau : La Peur » : la vraie jauge du crâne
 * en petit, puis ce qui la fait baisser et monter, avec les pictos du jeu et sans aucun chiffre.
 */
function schemaPeur(sc?: SchemaPeur): string {
  if (!sc) return "";
  const PIC: Record<string, string> = { brasero: "braseros", loupe: "loupe", revendiquee: "revendiquee", nourriture: "nourriture", tombe: "tombe" };
  const icone = (k: string): string =>
    k.split("+").map((x) => {
      // D164 (Thomas, 2026-12-26 17 h 52 : « Non le losange ») : le losange rouge des événements, comme sur la citadelle
      if (x === "coche") return `<svg viewBox="0 0 36 36" width="36" height="36"><path d="M18 3 33 18 18 33 3 18z" fill="#c8281e" stroke="#4a0d08" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 7.5 28.5 18 18 28.5 7.5 18z" fill="none" stroke="#ff8a70" stroke-width="1.2" opacity=".7"/><rect x="16.4" y="10" width="3.2" height="10.5" rx="1.6" fill="#fff4e0"/><circle cx="18" cy="24.6" r="1.9" fill="#fff4e0"/></svg>`;
      // D165 (Thomas, 2026-12-26 17 h 45 : « Met plutôt une petite lune pleine ») : pleine lune pâle au léger halo rouge
      if (x === "lune") return `<svg viewBox="0 0 36 36" width="36" height="36"><defs><radialGradient id="lpH" r=".5"><stop offset=".55" stop-color="#d23a2a" stop-opacity=".55"/><stop offset="1" stop-color="#d23a2a" stop-opacity="0"/></radialGradient><radialGradient id="lpL" cx=".4" cy=".38" r=".65"><stop offset="0" stop-color="#fbf1dc"/><stop offset="1" stop-color="#c9b48e"/></radialGradient></defs><circle cx="18" cy="18" r="17" fill="url(#lpH)"/><circle cx="18" cy="18" r="10" fill="url(#lpL)" stroke="#5a4630" stroke-width="1.2"/><circle cx="14.5" cy="15.5" r="2" fill="#b39c76" opacity=".6"/><circle cx="21" cy="21" r="1.4" fill="#b39c76" opacity=".55"/></svg>`;
      const src = pictoSrc(PIC[x] ?? x);
      return src ? `<img src="${src}" alt="" style="width:36px;height:36px;object-fit:contain">` : "";
    }).join("");
  const liste = (titre: string | undefined, l: [string, string][] | undefined, coul: string): string =>
    l?.length ? `<div style="font-family:'IM Fell English SC',Georgia,serif;font-size:17px;letter-spacing:.06em;color:${coul};margin:6px 0 4px">${tr(titre ?? "")}</div>` +
      l.map(([k, t]) => `<div style="display:flex;align-items:center;gap:10px;margin:3px 0;font-size:17px;color:#2a1f16"><span style="display:flex;gap:2px;min-width:74px">${icone(k)}</span>${tr(t)}</div>`).join("") : "";
  // la jauge du bandeau, en petit : crâne et barre (même dégradé, paliers en pointillés), sans chiffre
  const traits = [50, 70, 90].map((v) => `<i style="position:absolute;top:0;bottom:0;left:${v}%;border-left:1px dashed ${v === 90 ? "rgba(255,90,70,.95)" : "rgba(255,255,255,.55)"}"></i>`).join("");
  const jauge = `<div class="jgpeur" style="display:flex;align-items:center;gap:12px;width:280px;padding:9px 14px;margin-bottom:8px;border-radius:6px;background:linear-gradient(#3c3a44,#2b2a31);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),0 2px 6px rgba(40,25,15,.45)"><span style="width:30px;height:30px;color:#f07a5e;display:block">${SVG.cri}</span><div style="flex:1;height:12px;border-radius:6px;background:rgba(242,236,220,.12);border:1px solid rgba(242,236,220,.3);overflow:hidden;position:relative"><b style="position:absolute;left:0;top:0;bottom:0;width:32%;background:linear-gradient(90deg,#6b4fa0,#c0392b)"></b>${traits}</div></div>`;
  return `<div class="schema" style="align-items:flex-start;gap:2px">${jauge}${liste(sc.baisser_titre, sc.baisser, "#2f5a2a")}${liste(sc.monter_titre, sc.monter, "#8a2418")}</div>`;
}

/** Fenêtres d'explication à ouvrir dès que l'annonce d'objectif est finie. */
const fenetresEnAttente: NonNullable<Scenario["devoilement"]>[number]["fenetre"][] = [];

/** Pleine lune et lunes de sang : seulement quand la mission les a allumées (jamais en été figé). */
function reglerLunes(): void {
  REGLAGES.lunes = !REGLAGES.eteFige && dev.actif("pleine_lune");
  REGLAGES.sang = REGLAGES.lunes && dev.actif("lune_sang");
}
let flecheDbg: [number, number] = [0, 0];
let cartesDbg: { cle: string; bloque: boolean; ids: number[]; guide: Guide } | null = null;

/** Mesure de l'objectif en cours, la fin comprise (la fin sans mesure : découvrir le lieu final). */
function mesureEnCours(): MesureGuide | undefined {
  return viserBande(mesureEcrite(), (a) => {
    const id = jeu.bandesEcrites?.[a];
    return id !== undefined && !jeu.bataille.bandes.some((b) => b.id === id);
  });
}
function mesureEcrite(): MesureGuide | undefined {
  const o = OBJECTIFS[jeu.objectif];
  if (!o) return undefined;
  if (o.id === "final") {
    const fm = SC.objectif_final_mesure as (MesureGuide & { type?: string }) | undefined;
    return fm?.type === "objectif" ? mesureDe({ id: fm.id ?? "" }) : fm ?? { type: "lieu", region: regionLieuFinal() };
  }
  const sc = SC.objectifs.find((x) => x.id === o.id);
  // objectif ajouté par un choix : un niveau de Maisons de plus
  return sc ? mesureDe(sc) : (jeu.objAjoutes ?? []).filter((x) => x.id === o.id).map((x) => ({ type: "batiment", id: "maisons", niveau: x.base + 1 }))[0];
}
function regionLieuFinal(): number | undefined {
  const l = SC.lieu_final as { x: number; y: number; region?: number } | null | undefined;
  return l ? l.region ?? map.regionAt(l.x * 0.8, l.y * 0.8) ?? undefined : undefined;
}

/** Partie libre : région d'où sort une attaque pas encore partie (« la bande arrivée la première aux Trois-Routes »). */
function lieuDAttaque(a: string): number | undefined {
  const t = jeu.mode === "libre" && jeu.bandesEcrites?.[a] === undefined ? (SC.attaques ?? []).find((x) => x.id === a)?.tuile : undefined;
  return typeof t === "number" ? t : undefined;
}
/**
 * D405 (Thomas, 2026-12-31 : « on n'arrive pas à comprendre quelle est la bande qu'il faut viser ») : partie libre, région de
 * la bande que l'objectif demande d'abattre, même sous la brume. Le chevron la suit partout.
 */
function bandeVisee(a: string): number | undefined {
  return jeu.mode === "libre" ? jeu.bataille.bandes.find((b) => b.pv > 0 && b.id === jeu.bandesEcrites?.[a])?.tuile : undefined;
}

/** D432 : la charrette, pour le guide de l'objectif. */
const seigleHameaux = (): NonNullable<NonNullable<MesureSeigle>["hameaux"]> => mesuresSeigle("partage")?.hameaux ?? [];
/** La nuit des charrettes, pour l'objectif final du chapitre 2 de la campagne 2. */
function nuitCharrettes(): { finie: boolean; venue: boolean; perdu: boolean; pille: boolean } | undefined {
  const e = jeu.camp, m = mesureEnCours() as MesureSeigle;
  if (!e) return undefined;
  const n = m?.camps?.find((c) => c.region === e.region)?.bandes.length ?? 0;
  return { finie: nuitFinie(e, n, (id) => jeu.bataille.bandes.some((b) => b.id === id && b.pv > 0)), venue: e.sorties > 0, perdu: e.repart !== undefined, pille: e.pillage > 0 };
}
function escorteGuide(): EtatGuide["escorte"] {
  const e = jeu.escorte;
  if (!e || e.finie || e.repart !== undefined) return undefined;
  const ici = regionCharrette(e), devant = regionDevant(e), la = (r: number): boolean => jeu.bataille.bandes.some((b) => b.pv > 0 && b.tuile === r && b.vers === undefined);
  return { ici, devant, seule: !escortee(e, { escouades: jeu.escouades, bandes: [] }), bande: la(ici) ? ici : la(devant) ? devant : undefined };
}

/** Ce que le guide de l'objectif a besoin de savoir (src/core/guide.ts). */
function etatGuide(): EtatGuide {
  const cc = carteCible();
  const enCours = (id: number): boolean => jeu.chantiers.some((c) => c.tuile === id);
  const vues = jeu.bataille.bandes.filter((b) => b.pv > 0 && (!map.hidden.has(b.tuile) || map.voisins(b.tuile).some((v) => map.statuts.get(v) === "possede"))).map((b) => b.tuile);
  const ii = jeu.incendieVise;
  return {
    pontsVides: (jeu.ponts && !pontsTenus(jeu.ponts) ? jeu.ponts.ponts : []).filter((p) => !p.passe && !jeu.escouades.some((e) => (e.vers ?? e.tuile) === p.region)).map((p) => p.region),
    escorte: escorteGuide(),
    tetesMal: jeu.routesMal?.finie ? [] : (jeu.routesMal?.tetes ?? []).map((t) => t.region), aRendre: jeu.sacrifice ? [] : racine.eligibles(), rendue: jeu.sacrifice?.finie ? jeu.sacrifice.region : undefined,
    places: village.eligibles(), aGarder: village.aGarder(), aEcouter: village.aEcouter(),
    aSoigner: lepreux.aSoigner(), aAccompagner: lepreux.aAccompagner(), aBarrer: lepreux.aBarrer(),
    hameaux: aVisiter(jeu.partage, seigleHameaux()).map((h) => h.region), camp: jeu.camp && { region: jeu.camp.repart === undefined ? jeu.camp.region : undefined, bandes: jeu.bataille.bandes.filter((b) => b.pv > 0 && jeu.camp!.bandes.includes(b.id)).map((b) => b.tuile) },
    temoins: temoinsGuide(), cotes: (mesureEnCours() as MesureFeux)?.cotes ?? [],
    apparitions: [...(jeu.visions && jeu.visions.objectif === OBJECTIFS[jeu.objectif]?.id ? [...jeu.bataille.bandes.filter((b) => b.pv > 0 && jeu.visions!.vraies.includes(b.id)), ...visionsVues(jeu.visions).map((v) => ({ tuile: v.region, vers: v.vers }))] : [])].map((b) => b.vers ?? b.tuile).filter((r) => !map.hidden.has(r)),
    pousser: jeu.marche && !jeu.marche.finie ? conseils(jeu.marche, contexteMarche()).slice(0, 1) : [],
    familles: enFuite(jeu.familles).map((f) => f.vers ?? f.region), nuitMorts: jeu.nuitMorts?.bandes && jeu.bataille.bandes.filter((b) => b.pv > 0 && jeu.nuitMorts!.bandes!.includes(b.id)).map((b) => b.tuile), voleurs: voleurs(jeu.bataille.bandes).map((b) => b.tuile),
    camps: (jeu.brigands?.camps ?? []).filter((c) => c.etat === "debout").map((c) => c.region),
    regionCamp: (id) => jeu.brigands?.camps.find((c) => c.id === id && c.etat === "debout")?.region,
    citadelle: map.citadelle, cases: map.fiches,
    possede: (id) => map.statuts.get(id) === "possede", cachee: (id) => map.hidden.has(id), fermee: (id) => map.fermees.has(id),
    explorable: (id) => map.explorable(id) && !enCours(id),
    prenable: (id) => !map.hidden.has(id) && !map.fermees.has(id) && !map.statuts.get(id) && map.fiches[id].biome !== "landes" && map.toucheTerritoire(id) && !enCours(id) && !ennemiSur(id) && !maladie.infectee(id),
    acces: (id) => map.accesVers(id),
    occupee: (id) => jeu.batiments.has(id) || enCours(id),
    batis: (id) => id === "etage" ? jeu.chantiers.filter((c) => c.type === "etage").length : id === "brasero" ? jeu.braseros.length + jeu.braserosEteints.length + jeu.chantiers.filter((c) => c.type === "brasero").length
      : [...jeu.batiments.values()].filter((b) => b.id === id).length + jeu.chantiers.filter((c) => c.type === "construction" && c.batiment === id && !jeu.batiments.has(c.tuile)).length,
    brasero: (id) => jeu.braseros.includes(id) || jeu.braserosEteints.includes(id) || enCours(id),
    base: (id) => jeu.base[id] ?? 0, enChantier: (id) => jeu.chantiers.some((c) => c.tuile === map.citadelle && c.batiment === id),
    ageBase: (id) => { const b = id === "maisons" ? MAISONS : DEPOTS[id.slice(6) as keyof typeof DEPOTS]; return (b && construire(map.citadelle, b, jeu.base[id] ?? 0)?.age) || 1; },
    age: jeu.age, acquis: (t) => !arbre || arbre.acquis.has(t), prevue: (t) => { const x = TECHNOS.find((y) => y.id === t); return !!x && !!arbre?.prevue(x); },
    assezDeCases: (a) => !arbre || [...map.statuts].filter(([id, st]) => st === "possede" && id !== map.citadelle).length >= arbre.casesPour(a),
    stock: (r) => (jeu.stocks as Record<string, number>)[r] ?? 0,
    escouades: jeu.escouades.map((x) => ({ id: x.id, tuile: x.tuile, enMarche: x.vers !== undefined })),
    escouadesPrevues: jeu.escouadesPrevues(), escouadesMax: jeu.maxEscouades(), choisie: escouadeChoisie,
    bande: cc.bande, lieuAttaque: (a) => { const t = lieuDAttaque(a); return t !== undefined && (SC as { noms_lieux?: Record<number, string> }).noms_lieux?.[t] ? t : undefined; }, bandes: vues, attaqueDeLune: (a) => (SC.attaques ?? []).find((x) => x.id === a)?.quand === "lune_sang",
    incendie: ii !== undefined && (jeu.feux?.[ii] || (jeu.perdues ?? []).includes(ii)) ? ii : undefined,
    mal: jeu.maladie && maladie.pourGuide(),
    purifiee: cc.purifiee,
    enPurification: (id) => jeu.chantiers.some((c) => c.type === "purification" && c.tuile === id) || !!foyerSur(id)?.gardiens?.length,
    maillon: maillonManquant(cc), eclaireurEnRoute: map.longueVueActive(),
    taxePrete: dev.actif("impot_exceptionnel") && !jeu.regle("pas_impot") && horloge.jour >= jeu.impotExceptionnel + IMPOT_EXCEPTIONNEL.attente,
  };
}

/** Le guide se refait cinq fois par seconde, et tout de suite si l'objectif ou l'escouade choisie change. */
let guideFait: { cle: string; t: number; guide: Guide } = { cle: "", t: 0, guide: { ui: [], chemin: [], cases: [] } };
function dessinerCibles(eo: EtatObjectif, t: number): void {
  const o = OBJECTIFS[jeu.objectif];
  const cle = !o ? "" : o.id === "final" ? "_fin" : o.id;
  const bloque = !!objectif?.bloque() || !!radial?.ouvert;
  // objectif rempli (il attend son passage) ou partie finie : plus rien à montrer
  const now = performance.now(), cleGuide = `${jeu.objectif}|${escouadeChoisie}|${!!o && o.mesure(eo) < o.but}`;
  if (cleGuide !== guideFait.cle || now - guideFait.t > 200) guideFait = { cle: cleGuide, t: now, guide: cleGuide.endsWith("true") ? guider(mesureEnCours(), etatGuide()) : { ui: [], chemin: [], cases: [] } };
  const guide = guideFait.guide;
  const ids = [...cibles.maj(cle, JSON.stringify(eo), bloque, guide)];
  cartesDbg = { cle, bloque, ids, guide };
  if (bloque) return;
  const g = ctx;
  // halo pulsé toutes les 2,4 s, au rythme des widgets
  const ph = (t % PERIODE) / PERIODE;
  const a = ph > 0.7 ? Math.sin(((ph - 0.7) / 0.3) * Math.PI) : 0;
  const k = Math.min(2, cam.zoom);
  // C152 : les cases à toucher ne s'allument qu'une fois l'objectif posé dans son encadré
  if (!(objectif?.pose() ?? true)) ids.length = 0;
  g.save();
  for (const id of new Set(ids)) {
    const [sx, sy] = map.centreEcran(id, cam);
    if (sx < cam.rx - 40 || sy < cam.ry - 40 || sx > cam.rx + cam.rw + 40 || sy > cam.ry + cam.rh + 40) continue;
    const r = (22 + 10 * a) * k;
    const gr = g.createRadialGradient(sx, sy, r * 0.3, sx, sy, r);
    gr.addColorStop(0, "rgba(255,214,120,0)");
    gr.addColorStop(0.75, `rgba(255,214,120,${0.12 + 0.3 * a})`);
    gr.addColorStop(1, "rgba(255,214,120,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = `rgba(255,214,120,${0.25 + 0.55 * a})`;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(sx, sy, r * 0.82, 0, Math.PI * 2);
    g.stroke();
  }
  // flèche au bord de l'écran vers le lieu final (la tour de Malbuisson), qui respire avec le halo
  const lf = o ? cibleDirection(guide.fleche) : undefined;
  let etiquette: [number, number, number] | null = null;
  if (lf && (objectif?.pose() ?? true)) {
    // coordonnées du scénario (atelier) → carte : × 0,8 ; le repère se pose au centre de la case (Thomas, 2026-12-18)
    const ctf = (lf as { region?: number }).region ?? map.regionAt(lf.x * 0.8, lf.y * 0.8);
    // C259 (Thomas, 2026-12-19 15 h 13) : un lieu précis (la tour de Malbuisson) = le chevron pile sur lui ;
    // une case seule = son centre, et le chevron monte au-dessus de la jauge de chantier s'il y en a une
    const surCase = (lf as { case?: boolean }).case === true && ctf !== null;
    let [sx, sy] = surCase ? map.centreEcran(ctf!, cam) : [cam.rx + cam.rw / 2 + (lf.x * 0.8 - cam.cx) * cam.k, cam.ry + cam.rh / 2 + (lf.y * 0.8 - cam.cy) * cam.k];
    // D267 : le robot lit la case visée, avant que le chevron monte au-dessus d'une jauge (sinon il lit la case du dessus)
    flecheDbg = [sx, sy];
    if (ctf !== null && jeu.chantierSur(ctf)) sy -= 44;
    const m = 70;
    // à l'écart de la colonne Royaume / Influence à droite et des bandeaux du haut et du bas
    const x0 = cam.rx + m, x1 = cam.rx + cam.rw - 170, y0 = cam.ry + 120, y1 = cam.ry + cam.rh - 110;
    const dedans = sx > x0 && sx < x1 && sy > y0 && sy < y1;
    const cxE = cam.rx + cam.rw / 2, cyE = cam.ry + cam.rh / 2;
    const ang = Math.atan2(sy - cyE, sx - cxE);
    let px = sx, py = sy;
    if (!dedans) {
      const tx = Math.cos(ang) > 0 ? (x1 - cxE) / Math.cos(ang) : (x0 - cxE) / Math.cos(ang);
      const ty = Math.sin(ang) > 0 ? (y1 - cyE) / Math.sin(ang) : (y0 - cyE) / Math.sin(ang);
      const d = Math.min(Math.abs(tx), Math.abs(ty));
      px = cxE + Math.cos(ang) * d;
      py = cyE + Math.sin(ang) * d;
    }
    // C3 (Thomas, 2026-12-18) : à l'écran, le chevron flotte au-dessus de la case avec son ombre au sol ; hors du cadre,
    // la flèche au bord de l'écran, orientée vers l'objectif
    let s = 1.5 * (1 + 0.15 * a);
    if (dedans && (lf as { discret?: boolean }).discret) s = 0;
    else if (dedans) {
      const c = Math.sin(((t % 1.4) / 1.4) * Math.PI * 2); // −1 → 1, cycle de 1,4 s
      const q = 0.5 + 0.5 * c;                            // 0 en bas, 1 en haut
      // au sol : ombre ovale qui rétrécit quand le chevron monte, et fine ellipse or qui respire
      g.save();
      g.fillStyle = "rgba(10,10,20,.47)";
      g.beginPath();
      g.ellipse(sx, sy, 16 * (1 - 0.18 * q), 5 * (1 - 0.18 * q), 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = `rgba(255,214,120,${0.3 + 0.4 * q})`;
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(sx, sy, 26, 9, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
      py = sy - 17 - 6 * c; // centre du chevron ≈ 38 px au-dessus de la case
      s = 1.6;
      g.shadowColor = "rgba(255,214,120,.55)";
      g.shadowBlur = 10;
    }
    g.translate(px, py);
    g.rotate(dedans ? Math.PI / 2 : ang);
    g.scale(s, s);
    if (dedans) g.translate(-16, 0); // la pointe (vers le bas) touche le point de flottaison
    g.fillStyle = "rgba(14,12,24,.75)";
    g.strokeStyle = `rgba(255,214,120,${0.7 + 0.3 * a})`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(16, 0);
    g.lineTo(-10, -12);
    g.lineTo(-4, 0);
    g.lineTo(-10, 12);
    g.closePath();
    g.fill();
    g.stroke();
    // hors du cadre aussi : la flèche du bord dit quel lieu elle montre
    etiquette = ctf !== null && map.selected !== ctf ? [ctf, dedans ? sx : px, dedans ? sy : py + 12] : null;
  }
  g.restore();
  if (etiquette) etiquetteCible(g, ...etiquette);
}

/** Ce qu'il reste à faire tout de suite sur la case de l'objectif, écrit sous le chevron avec son nom (campagne aussi, D460). */
function etapeCible(id: number): string {
  const o = SC.objectifs[jeu.objectif];
  const type = ((o ? o.mesure : SC.objectif_final_mesure) as MesureCible | undefined)?.type;
  if (type === "attaque_detruite" && jeu.mode === "libre") {
    const a = ((o ? o.mesure : SC.objectif_final_mesure) as { attaque?: string }).attaque;
    if (a && bandeVisee(a) === undefined) return tr("L'ennemi arrivera par ici");
    return tr(map.hidden.has(id) ? "La bande à détruire est ici, dans la brume" : "La bande à détruire est ici");
  }
  if (jeu.mode === "campagne") {
    const geste = gesteCampagne(type, { cachee: map.hidden.has(id), escouade: jeu.escouades.some((e) => e.tuile === id && e.vers === undefined) });
    if (geste !== null) return geste && tr(geste);
  }
  if (map.hidden.has(id)) return map.explorable(id) ? tr("Explorez cette région") : tr("Explorez jusqu'ici");
  if (map.statuts.get(id) === "possede") return (jeu.contestees ?? []).includes(id) ? tr("Battez la bande sur votre région") : "";
  if (type === "lieu") return "";
  if (map.statuts.get(id) === "conquete") return tr("Revendication en cours");
  return empechement(id) ?? (map.toucheTerritoire(id) && relieeSiAnnexee(id) ? tr("Revendiquez cette région") : tr("Revendiquez d'abord une région voisine"));
}
/**
 * D180 (Thomas, 2026-12-26 21 h 46 : « La persistance des messages "la ferme aux six couverts, chassez…" est pénible sur
 * mobile ») : l'étiquette du lieu visé restait affichée tout le temps. Elle se montre maintenant ETIQUETTE_CIBLE_S
 * secondes quand l'objectif ou ce qu'il demande change, puis s'efface ; le chevron, lui, reste.
 */
const ETIQUETTE_CIBLE_S = 6;
// suite de D180 (Thomas, 21 h 04 : « de manière générale, les pop-up persistants sur l'écran sont très pénibles ») :
// chaque étiquette ne se montre qu'UNE fois (même si plusieurs lieux visés se relaient, comme les villages de « Avant
// eux ») ; elle revient seulement quand le joueur touche la région.
const etiquettesVues = new Map<string, number>();
let etiquetteSel: number | null = null;
function etiquetteCible(g: CanvasRenderingContext2D, id: number, sx: number, sy: number): void {
  const nom = (SC as { noms_lieux?: Record<number, string> }).noms_lieux?.[id];
  const lignes = [nom ? tr(nom) : "", etapeCible(id)].filter(Boolean);
  if (!lignes.length) return;
  const cle = `${jeu.objectif}:${id}:${lignes.join("|")}`, t = performance.now() / 1000;
  if (map.selected !== etiquetteSel) { etiquetteSel = map.selected; if (map.selected === id) etiquettesVues.set(cle, t); }
  if (!etiquettesVues.has(cle)) etiquettesVues.set(cle, t);
  const age = t - (etiquettesVues.get(cle) ?? t);
  if (age > ETIQUETTE_CIBLE_S) return;
  g.save();
  g.globalAlpha = Math.min(1, age / 0.3, (ETIQUETTE_CIBLE_S - age) / 0.8);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const polices = lignes.map((_, i) => (nom && i === 0 ? "bold 15px Georgia, serif" : "14px Georgia, serif"));
  const l = Math.max(...lignes.map((t, i) => { g.font = polices[i]; return g.measureText(t).width; })) + 20;
  const h = 19 * lignes.length + 8, bas = cam.ry + cam.rh - 74 - h; // au-dessus du bandeau du bas
  // un lieu dessiné sur sa case reste visible : l'étiquette passe au-dessus du chevron
  const dessine = map.lieux.some((l) => l.region === id) && sy - 72 - h > cam.ry + 70;
  let y0 = dessine ? sy - 72 - h : sy + 14 <= bas ? sy + 14 : sy - 6 > bas ? sy - 40 - h : bas;
  const borner = (x: number) => Math.max(cam.rx + l / 2 + 8, Math.min(cam.rx + cam.rw - l / 2 - 8, x)); // jamais coupée par le bord
  sx = borner(sx);
  // D460, n° 3 : ni sous un écu d'escouade ; la première place libre, du plus près au plus loin
  const places = [[sx, y0], [sx, y0 + ECU_R * 2], [borner(sx - l / 2 - ECU_R), y0], [borner(sx + l / 2 + ECU_R), y0], [sx, sy - 40 - h], [sx, sy - 72 - h]];
  const libre = places.find(([x, y]) => y > cam.ry + 60 && y <= bas && !sousUnEcu(x, y + h / 2, l / 2, h / 2));
  if (libre) [sx, y0] = libre;
  g.fillStyle = "rgba(14,12,24,.82)";
  g.beginPath();
  g.roundRect(sx - l / 2, y0, l, h, 7);
  g.fill();
  lignes.forEach((t, i) => {
    g.font = polices[i];
    g.fillStyle = nom && i === 0 ? "#ffd678" : "#f2ecdc";
    g.fillText(t, sx, y0 + 4 + 19 * (i + 0.5));
  });
  g.restore();
}

/** Ce que le chevron a besoin de savoir de la carte (parties libres). */
function carteCible(): CarteCible {
  const relier = (mesureEnCours() as MesureCible | undefined)?.relier;
  return {
    citadelle: map.citadelle, isolees: jeu.isolees ?? [],
    aRelier: relier !== undefined && !((jeu.contestees ?? []).includes(relier) || !relieesCitadelle().has(relier)) ? undefined : relier,
    possede: (id) => map.statuts.get(id) === "possede" && !(jeu.contestees ?? []).includes(id),
    purifiee: (id) => (jeu.purifiees ?? []).includes(id),
    fermee: (id) => map.fermees.has(id) || (map.statuts.get(id) !== "possede" && !!ageManquant(id)), biome: (id) => map.fiches[id]?.biome ?? "", voisins: (id) => map.voisinsTerre(id),
    // C550 : une bande ne se montre que sur une case découverte ou qui touche le territoire
    bande: (a) => {
      const b = jeu.bataille.bandes.find((x) => x.pv > 0 && x.id === jeu.bandesEcrites?.[a]);
      return b && (!map.hidden.has(b.tuile) || map.voisins(b.tuile).some((v) => map.statuts.get(v) === "possede")) ? b.tuile : undefined;
    },
  };
}

/** La flèche montre le lieu de l'objectif en cours s'il en a un (s03 rév. 6 : le cairn), sinon le lieu final. */
function cibleDirection(fleche?: number): { x: number; y: number } | undefined {
  // par id : un objectif ajouté par un choix décale les rangs
  const oid = OBJECTIFS[jeu.objectif]?.id;
  const o = SC.objectifs.find((x) => x.id === oid);
  const m = mesureEnCours() as (NonNullable<typeof o>["mesure"] & { attaque?: string }) | undefined;
  const surCase = (r: number | undefined) => { const f = map.fiches[r ?? -1]; return f ? { x: f.x / 0.8, y: f.y / 0.8, case: true, region: f.id } as { x: number; y: number } : undefined; };
  const bandeProche = (): number | undefined => {
    if (m?.type !== "bandes_detruites" && m?.type !== "ennemis_elimines" && m?.type !== "tenir_lune" && m?.type !== "raids_chasses" && m?.type !== "camp_vide") return undefined;
    const c = map.fiches[map.citadelle], d = (id: number) => Math.hypot(map.fiches[id].x - c.x, map.fiches[id].y - c.y);
    const eg = etatGuide();
    return eg.bandes.filter((b) => m.type !== "raids_chasses" || !eg.camps?.includes(b)).sort((p, q) => d(p) - d(q))[0];
  };
  // parties libres : la case de l'objectif, même sous la brume (src/core/cible.ts)
  if (jeu.mode === "libre") {
    const r = caseCible(m as MesureCible | undefined, carteCible());
    const inc = m?.type === "reprendre" && jeu.incendieVise !== undefined && (jeu.feux?.[jeu.incendieVise] || (jeu.perdues ?? []).includes(jeu.incendieVise)) ? jeu.incendieVise : undefined;
    const lieu = m?.type === "attaque_detruite" && m.attaque ? bandeVisee(m.attaque) ?? lieuDAttaque(m.attaque) : undefined;
    return surCase(r ?? inc ?? bandeProche() ?? lieu ?? fleche);
  }
  // M4 rév. 9 : toute mesure qui nomme une région (lieu, possede, explore…) donne la direction vers son centre
  // C309 : la tour de Malbuisson est à côté du picto de sa case : le chevron pointe sur son toit
  const surTour = (r: number | undefined) => tourPeinte && r === tourPeinte.region ? { x: tourPeinte.x / 0.8, y: (tourPeinte.y - 22) / 0.8 } : undefined;
  // fin sans mesure : le lieu final (la tour) ; aucun autre objectif ne montre la tour
  if (oid === "final" && !SC.objectif_final_mesure) return SC.lieu_final && tourPeinte ? surTour(tourPeinte.region) : SC.lieu_final ?? undefined;
  // C351 : s04 rév. 27 (cible_region : la montagne 32) et s02 rév. 55 (cible ressource : l'argilière explorée la plus
  // proche de la citadelle, sinon la région par défaut)
  const oc = o as { cible_region?: number; cible?: { type?: string; ressource?: string; defaut_region?: number } } | undefined;
  let rc = oc?.cible_region;
  if (rc === undefined && oc?.cible?.type === "ressource" && oc.cible.ressource) {
    const cit = map.fiches[map.citadelle];
    const vues = map.fiches.filter((f) => f.ressource === oc.cible!.ressource && !map.hidden.has(f.id));
    vues.sort((p, q) => Math.hypot(p.x - cit.x, p.y - cit.y) - Math.hypot(q.x - cit.x, q.y - cit.y));
    rc = vues[0]?.id ?? oc.cible.defaut_region;
  }
  // objectifs « chasser la bande » (s03 retour, s04 garde_carriere, 2026-12-22) : le chevron suit la bande dès qu'on a le
  // droit de la voir (règle de la brume) ; avant, il montre un lieu fixe qui ne dévoile rien : cible_region si le scénario
  // en donne une, sinon notre bâtiment à garder (« garde_<bâtiment> »), sinon la case d'où la bande sort
  const att = (m as { attaque?: string } | undefined)?.attaque;
  if ((m?.type === "attaque_detruite" || m?.type === "piege") && att) {
    const vue = carteCible().bande(att);
    if (vue !== undefined) rc = vue;
    else if (rc === undefined) {
      const bat = o?.id?.startsWith("garde_") ? o.id.slice(6) : undefined;
      const garde = bat ? [...jeu.batiments.entries()].find(([t, b]) => b.id === bat && map.statuts.get(t) === "possede")?.[0] : undefined;
      // la horde de la lune de sang ne dit pas d'avance d'où elle sortira : la lune du calendrier pulse à la place
      const ecrite = (SC.attaques ?? []).find((x) => x.id === att);
      rc = garde ?? (ecrite?.quand === "lune_sang" ? undefined : ecrite?.tuile);
    }
  }
  // D432 : la charrette se voit déjà (ses sacs, son chemin) : la flèche ne la montre qu'au bord de l'écran
  if (m?.type === "escorte" && map.escorte) {
    const p = couperChemin(map.escorte.pts, map.escorte.absente ? 0 : map.escorte.part).apres[0];
    return { x: p[0] / 0.8, y: p[1] / 0.8, discret: true } as { x: number; y: number };
  }
  // C449 : l'objectif « reprendre » montre la case qui brûle (flèche et chevron)
  if (rc === undefined && m?.type === "reprendre" && jeu.incendieVise !== undefined && (jeu.feux?.[jeu.incendieVise] || (jeu.perdues ?? []).includes(jeu.incendieVise))) rc = jeu.incendieVise;
  // s04 « Rouvrir la route » : la bande qui la coupe, sinon la case à reprendre (jamais montrée avant le 2026-12-23)
  if (rc === undefined && (m?.type === "aucune_case_isolee" || m?.type === "purifier")) rc = caseCible(m as MesureCible, carteCible());
  // D441 : le camp visé par son nom
  if (rc === undefined && m?.type === "camp_vide" && m.camp) rc = jeu.brigands?.camps.find((c) => c.id === m.camp && c.etat === "debout")?.region;
  rc ??= bandeProche();
  if (rc !== undefined && map.fiches[rc]) return { x: map.fiches[rc].x / 0.8, y: map.fiches[rc].y / 0.8, case: true } as { x: number; y: number };
  if (m?.region !== undefined && surTour(m.region)) return surTour(m.region);
  if (m?.region !== undefined && map.fiches[m.region]) {
    const f = map.fiches[m.region];
    return { x: f.x / 0.8, y: f.y / 0.8, case: true } as { x: number; y: number };
  }
  if (m?.type === "lieu" && m.x !== undefined && m.y !== undefined) return { x: m.x, y: m.y };
  return surCase(fleche);
}
/**
 * Repères de la mission (s03 rév. 6). C272 (Thomas, 2026-12-19 16 h 20, rappel) : plus aucune trace de pas, seulement la
 * flèche et le chevron de l'objectif ; le cairn sera dessiné comme un lieu de la carte.
 */
function dessinerLieux(_g: CanvasRenderingContext2D): void {}

/** C200 (Thomas, 2026-12-19 10 h 28) : un bâtiment ne compte pour un objectif qu'une fois fini (niveau 1 atteint, pas en chantier). */
function bati(id: string): number {
  return [...jeu.batiments.entries()].filter(([t, b]) => b.id === id && b.niveau >= 1 && !(b.niveau === 1 && jeu.chantierSur(t))).length;
}

/**
 * Parties libres (Thomas, 2026-12-22 : « le scénario m'a demandé de passer à l'âge IV alors que j'y étais déjà ») : un
 * objectif déjà rempli quand vient son tour est compté comme fait sans être annoncé, et on montre le suivant.
 */
function sauterRemplis(): void {
  for (let o = OBJECTIFS[jeu.objectif]; o; o = OBJECTIFS[jeu.objectif]) {
    compteursObjectif();
    if (o.mesure(etatObjectifs()) < o.but) return; // celui-ci s'ouvre normalement (objDebut) à l'image suivante
    jeu.objDebut[o.id] ??= horloge.jour;
    jeu.objFin[o.id] ??= horloge.jour;
    stats.track("objectif", { mode: jeu.mode, mission: jeu.mission, id: o.id, rang: jeu.objectif + 1, jour: Math.round(horloge.jour - jeu.debutPartie), deja: true });
    jeu.objectif++;
  }
}
/** Ce qui se compte depuis le début de l'objectif repart de zéro. */
function compteursObjectif(): void {
  jeu.cranesAuDebut = jeu.bataille.cranesTues;
  jeu.impotsAuDebut = jeu.impotsLeves ?? 0;
  if (jeu.maladie) jeu.maladie.produitsAvant = jeu.maladie.produits;
  jeu.detruitesAuDebut = { total: jeu.bataille.bandesDetruites ?? 0, fam: { ...(jeu.bataille.detruitesFamille ?? {}) } };
}

/**
 * Chenal sous un pont (coordinateur, 2026-12-22, après C576 : « nos soldats y passent sous le brouillard ») : la case
 * d'eau sous un pont se découvre dès que ses deux rives sont découvertes. Découverte d'affichage seulement : elle ne
 * compte ni comme exploration (objectifs, Terres ouvertes), ni comme lieu ou ressource vus.
 */
function revelerChenaux(): void {
  for (const [A, C, B] of map.axesDesPonts()) {
    const ra = map.regionAt(A[0], A[1]), rb = map.regionAt(B[0], B[1]);
    if (ra === null || rb === null || map.hidden.has(ra) || map.hidden.has(rb)) continue;
    // cases d'eau traversées par le tablier, d'une rive à l'autre
    for (let i = 0; i <= 20; i++) {
      const [P, Q, u] = i <= 10 ? [A, C, i / 10] : [C, B, (i - 10) / 10];
      const r = map.regionAt(P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u);
      if (r === null || r === ra || r === rb || !map.hidden.has(r) || !map.caseDEau(r)) continue;
      map.setHidden(r, false);
      if (!(jeu.chenaux ??= []).includes(r)) jeu.chenaux.push(r);
    }
  }
}

function etatObjectifs(): EtatObjectif {
  // la tour de Malbuisson : un lieu final sans picto (scénario cimenté), sinon l'ancien élément « tour »
  const tour = SC.lieu_final ? { el: "tour", x: SC.lieu_final.x, y: SC.lieu_final.y } : SC.carte.find((e) => e.el === "tour");
  const ct = tour ? caseElement(tour) : null;
  const ocId = OBJECTIFS[jeu.objectif]?.id;
  const debutOc = ocId ? jeu.objDebut[ocId] ?? horloge.jour : horloge.jour;
  return {
    explorations: jeu.explorations,
    peur: jeu.peur,
    reprisesObjectif: (jeu.reprises ?? []).filter((d) => d >= debutOc).length,
    cranesTuesObjectif: jeu.bataille.cranesTues - (jeu.cranesAuDebut ?? 0),
    detruitesObjectif: (jeu.bataille.bandesDetruites ?? 0) - (jeu.detruitesAuDebut?.total ?? jeu.bataille.bandesDetruites ?? 0),
    detruitesFamilleObjectif: Object.fromEntries(Object.entries(jeu.bataille.detruitesFamille ?? {}).map(([k, v]) => [k, (v ?? 0) - (jeu.detruitesAuDebut?.fam[k] ?? (jeu.detruitesAuDebut ? 0 : v ?? 0))])),
    terresOccupees: noireEnCours() && bandesSurNosTerres().length > 0,
    joursNoire: noireCourante ? Math.max(0, horloge.jour - noireCourante.jour) : 0,
    luneEcriteLevee: (rang: number) => lunesEcrites[rang - 1] !== undefined && horloge.jour >= lunesEcrites[rang - 1],
    attaquesDetruites: Object.entries(jeu.bandesEcrites ?? {}).filter(([, bid]) => !jeu.bataille.bandes.some((b) => b.id === bid)).map(([k]) => k),
    raidsChasses: jeu.brigands?.raidsChasses ?? 0,
    butinEnRoute: jeu.bataille.bandes.some((b) => b.pv > 0 && b.camp !== undefined && !!b.rentre && (b.butin ?? 0) > 0),
    escorte: jeu.escorte && { rang: jeu.escorte.rang, arret: jeu.escorte.arret, perdue: jeu.escorte.repart !== undefined },
    campsVides: campsVides(),
    famillesPrises: (jeu.familles?.liste ?? []).filter((f) => f.prise || f.morte).length, nuitMorts: jeu.nuitMorts && { venue: !!jeu.nuitMorts.bandes, tenue: nuitTenue(jeu.nuitMorts, (id) => jeu.bataille.bandes.some((b) => b.id === id && b.pv > 0)) }, racine: jeu.racine, ponts: jeu.ponts, visionsBattues: vraiesBattues(), marche: jeu.marche, feux: jeu.feux_corvaux, malade: jeu.premierMalade, racine4: racine.etat(), village: jeu.demenagement, lepreux: jeu.lepreux && { soignees: jeu.lepreux.soignees.length, aEnvoyer: lepreux.aSoigner().length > 0, menaces: lepreux.aAccompagner().length > 0 }, foule: jeu.foule, famillesTrouvees: (jeu.cloche?.familles ?? []).filter((f) => f.trouvee).length, hameauxVus: Object.keys(jeu.partage?.dons ?? {}).length, nuitCharrettes: nuitCharrettes(), voleurs: voleurs(jeu.bataille.bandes).length,
    campDecouvert: (id: string) => { const c = jeu.brigands?.camps.find((x) => x.id === id); return c ? !map.hidden.has(c.region) : campsVides().includes(id); },
    piste: jeu.piste?.derniere !== undefined ? trace(jeu.piste.pas[jeu.piste.derniere]) : undefined,
    lunesSangPassees: jeu.lunesSang - (map.sang ? 1 : 0),
    partiesCochees: (id: string) => {
      const pa = (SC.objectifs.find((o) => o.id === id)?.mesure as { parties?: { faction: string }[] } | undefined)?.parties ?? [];
      return pa.map((x) => (jeu.partiesCochees ?? []).includes(`${id}:${x.faction}`));
    },
    mal: jeu.maladie && maladie.mesures(),
    etages: jeu.etages ?? 0,
    dettePayee: jeu.dettePayee ?? 0,
    renove: (l: string) => (jeu.renoves ?? []).includes(l),
    possede: (r: number) => map.statuts.get(r) === "possede",
    impotsLeves: jeu.impotsLeves ?? 0,
    impotsObjectif: (jeu.impotsLeves ?? 0) - (jeu.impotsAuDebut ?? 0),
    // C494 : la bande de l'attaque coupe_route est sortie puis détruite, et plus aucune case n'est isolée
    reliee: (r) => map.statuts.get(r) === "possede" && !(jeu.contestees ?? []).includes(r) && relieesCitadelle().has(r),
    routeRouverte: !(jeu.isolees ?? []).length && Object.entries(jeu.bandesEcrites ?? {}).some(([k, bid]) => k === "coupe_route" && !jeu.bataille.bandes.some((b) => b.id === bid)),
    influenceMax: Math.max(jeu.influence.aristocrates, jeu.influence.miliciens, jeu.influence.clerge),
    construit: (id: string) => id === "brasero" ? jeu.braseros.length + jeu.braserosEteints.length : [...jeu.batiments.values()].filter((b) => b.id === id).length,
    stock: (r: string) => (jeu.stocks as Record<string, number>)[r === "vivres" ? "nourriture" : r] ?? 0,
    // la région du scénario fait foi (ses x, y d'atelier ne tombent pas toujours dans la même case sur la carte 1280)
    ressourceVue: (r) => map.fiches.some((f) => f.ressource === r && !map.hidden.has(f.id) && !(jeu.chenaux ?? []).includes(f.id)),
    lieuVu: (x, y, region) => { const id = region ?? map.regionAt(x * 0.8, y * 0.8); return id !== null && !map.hidden.has(id) && !(jeu.chenaux ?? []).includes(id); },
    possedees: [...map.statuts.values()].filter((x) => x === "possede").length,
    champs: bati("champs"),
    scieries: bati("scierie"),
    escouades: jeu.escouades.length,
    escouadesPostees: jeu.escouades.filter((e) => e.vers === undefined && e.tuile !== map.citadelle && map.statuts.get(e.tuile) === "possede" && !!map.fiches[e.tuile]?.ressource && map.fiches[e.tuile].ressource !== "friche").length,
    niveauRecherche: (ligne) => (arbre ? niveauLigne(arbre.acquis, ligne) : 0),
    age: jeu.age,
    luneSang: jeu.luneSang,
    bandesDetruites: jeu.bataille.bandesDetruites ?? 0,
    detruitesFamille: jeu.bataille.detruitesFamille ?? {},
    // mission 1 : il suffit de découvrir la tour, sans y mettre de troupes (Thomas, 2026-12-17 20 h 49)
    tour: ct !== null && !map.hidden.has(ct) ? 1 : 0,
    population: Math.floor(jeu.stocks.population),
    maisons: jeu.base.maisons ?? 0,
    affaires: jeu.evenementsFaits.length,
    faits: jeu.evenementsFaits,
    depotVivres: jeu.base.depot_nourriture ?? 0,
    base: { ...jeu.base },
    vivres: Math.floor(jeu.stocks.nourriture),
    bois: Math.floor(jeu.stocks.bois),
    purifiee: (r) => (jeu.purifiees ?? []).includes(r),
    joursGardes: jeu.joursGardes, tenu: (id) => jeu.objFin[id] !== undefined,
    joursHiver: Math.min(90, Math.floor(jeu.joursHiver ?? 0)),
    recherches: (arbre ? [...arbre.acquis].filter((x) => !ACQUIS_DEPART.includes(x)).length : 0) + (arbre?.enCours ? 1 : 0),
    briqueteries: bati("briqueterie"),
    briques: Math.floor(jeu.stocks.argile),
  };
}
let habitantsAlpha = 1;

/** Bandes, mêlées, chiffres de dégâts et fins de combat (coordonnées de carte). */

/** Jours de jeu pendant lesquels une nouvelle bande approche de loin. */
const ARRIVEE_BANDE = 3;
/** D253 : apparition sur place d'une bande née sur une région visible (secondes réelles), et les bandes déjà classées. */
const NAIT_BRUME = 0.4, NAIT_FONDU = 1;
const naitSurPlace = new Map<number, number>();
const naitLoin = new Set<number>();

/**
 * C414 (Thomas, 2026-12-20, flèche v3 validée « mais 50 % plus grande ») : une seule flèche rouge par bande ennemie,
 * à cheval sur la frontière au point de passage, qui se remplit de la queue vers la pointe pendant l'annonce ;
 * pleine = départ. La case visée est teintée de rouge. Jamais pour nos escouades.
 */
const annonceFront = new Map<string, [number, number, number, number]>();
/**
 * C470 (Thomas, 2026-12-21 15 h 50 : « une flèche qui a atterri au milieu d'une tuile ») : point de la flèche d'une bande,
 * à cheval sur la frontière entre sa case et la case visée. On parcourt le chemin par pas de 2 px ; si le premier point
 * hors de la case de départ n'est pas dans la case visée, on prend le point de leur frontière commune le plus proche.
 */
function frontiereAnnonce(de: number, vers: number, ch: { pts: [number, number][]; cum: number[] }): [number, number, number, number] {
  const L = ch.cum[ch.cum.length - 1] || 1;
  const pas = Math.min(0.5, 2 / L);
  let prev = map.pointSur(ch, 0);
  for (let u = pas; u <= 1 + 1e-9; u += pas) {
    const q = map.pointSur(ch, Math.min(1, u));
    const r = map.regionAt(q[0], q[1]);
    if (r !== de && r !== null) {
      if (r === vers) {
        const dx = q[0] - prev[0], dy = q[1] - prev[1], n = Math.hypot(dx, dy) || 1;
        return [(q[0] + prev[0]) / 2, (q[1] + prev[1]) / 2, dx / n, dy / n];
      }
      break;
    }
    prev = q;
  }
  // frontière commune : un point du contour de la case visée qui touche la case de départ, le plus près du départ
  const cx = map.fiches[de].x, cy = map.fiches[de].y, vx = map.fiches[vers].x, vy = map.fiches[vers].y;
  let best: [number, number] | null = null, bd = Infinity;
  for (const [x, y] of map.contourCase(vers)) {
    let touche = false;
    for (let a = 0; a < 8 && !touche; a++) touche = map.regionAt(x + 4 * Math.cos(a * Math.PI / 4), y + 4 * Math.sin(a * Math.PI / 4)) === de;
    if (!touche) continue;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  const dx = vx - cx, dy = vy - cy, n = Math.hypot(dx, dy) || 1;
  if (best) return [best[0], best[1], dx / n, dy / n];
  return [(cx + vx) / 2, (cy + vy) / 2, dx / n, dy / n];
}

/** C469 (Thomas, 2026-12-21, §9) : case reprise à l'ennemi : animation sur la carte et mot dans la cloche, sans fenêtre. */
function caseReprise(id: number, avant = ""): void {
  map.animerReprise(id);
  const f = map.fiches[id];
  const nom = f ? tr(BIOME_NOM[f.biome] ?? "Région") : tr("Région");
  toast(`${avant ? avant + " " : ""}${tr("Région reprise · {nom} est à nous.").replace("{nom}", nom)}`);
  son.jouer("revendication");
}

function dessinerAnnonce(g: CanvasRenderingContext2D, b: Bande, ch: { pts: [number, number][]; cum: number[] }, jour: number): void {
  if (b.vers === undefined || b.depart === undefined) return;
  const k = Math.min(1, Math.max(0, 1 - (b.depart - jour) / ANNONCE_DEPART));
  const cle = `${b.id}:${b.tuile}:${b.vers}`;
  let f = annonceFront.get(cle);
  if (!f) {
    f = frontiereAnnonce(b.tuile, b.vers, ch);
    if (annonceFront.size > 200) annonceFront.clear();
    annonceFront.set(cle, f);
  }
  const [fx, fy, dx, dy] = f, nx = -dy, ny = dx;
  g.save();
  // case visée teintée de rouge
  const poly = map.contourCase(b.vers);
  if (poly.length > 2) {
    g.beginPath();
    g.moveTo(poly[0][0], poly[0][1]);
    for (const [x, y] of poly) g.lineTo(x, y);
    g.closePath();
    g.fillStyle = `rgba(214,52,44,${(0.55 * Math.min(1, k * 3)).toFixed(3)})`;
    g.globalCompositeOperation = "multiply";
    g.fill();
    g.globalCompositeOperation = "source-over";
  }
  const L = 68, w = 7.2, tete = 2.4, hl = L * 0.42;
  const ox = fx - dx * L * 0.45, oy = fy - dy * L * 0.45;
  const P = (a: number, c: number): [number, number] => [ox + dx * a + nx * c, oy + dy * a + ny * c];
  const pts = [P(0, w), P(L - hl, w), P(L - hl, w * tete), P(L, 0), P(L - hl, -w * tete), P(L - hl, -w), P(0, -w)];
  const trace = () => {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts) g.lineTo(x, y);
    g.closePath();
  };
  g.shadowColor = "rgba(214,52,44,.8)";
  g.shadowBlur = 10;
  trace();
  g.fillStyle = "rgba(60,10,10,.6)";
  g.fill();
  g.shadowBlur = 0;
  // remplissage de la queue vers la pointe
  g.save();
  trace();
  g.clip();
  const [ex, ey] = P(L * k, 0);
  g.beginPath();
  g.moveTo(ox - dx * 3 + nx * 30, oy - dy * 3 + ny * 30);
  g.lineTo(ex + nx * 30, ey + ny * 30);
  g.lineTo(ex - nx * 30, ey - ny * 30);
  g.lineTo(ox - dx * 3 - nx * 30, oy - dy * 3 - ny * 30);
  g.closePath();
  g.fillStyle = "rgba(214,52,44,.95)";
  g.fill();
  g.restore();
  trace();
  g.strokeStyle = "rgba(255,170,130,.9)";
  g.lineWidth = 1.6;
  g.stroke();
  g.restore();
}
/** D400 : dernière place dessinée de chaque bande (pour savoir si elle se déplace à l'écran). */
const posBandeVue = new Map<number, [number, number]>();
const glisseVue = new Map<number, { dir: [number, number]; t: number }>();
type DispoBande = { b: Bande; x: number; y: number; dir?: [number, number]; /** D400 : se déplace à l'écran hors colonne */ glisse?: boolean; ombre: boolean; nuage?: boolean; a?: number; /** D253 : taille (apparition sur place) */ s?: number; /** D253 : brume noire d'apparition (0 à 1) */ brumeNoire?: number; colonne?: { ch: { pts: [number, number][]; cum: number[] }; L: number } };
type AnnonceBande = { b: Bande; ch: { pts: [number, number][]; cum: number[] } };
let dispoBandes: { t: number; liste: DispoBande[]; annonces: AnnonceBande[] } = { t: -1, liste: [], annonces: [] };
const tampOmbre = document.createElement("canvas");
const gOmbre = tampOmbre.getContext("2d")!;
/**
 * Ombres des bandes dans la brume, sans g.filter (trop lent, audit 2026-12-17) : la bande est dessinée
 * dans un petit tampon, noircie par « source-atop », puis posée en transparence.
 */
function ombresBandes(g: CanvasRenderingContext2D, liste: DispoBande[], t: number): void {
  const m = g.getTransform();
  const s = Math.hypot(m.a, m.b);
  const L = 170, H = 150; // boîte de la bande en unités de carte, autour du porteur
  const w = Math.ceil(L * s), h = Math.ceil(H * s);
  if (w < 2 || h < 2) return;
  if (tampOmbre.width < w || tampOmbre.height < h) {
    tampOmbre.width = Math.max(tampOmbre.width, w);
    tampOmbre.height = Math.max(tampOmbre.height, h);
  }
  for (const d of liste) {
    if (!d.ombre) continue;
    const x0 = d.x - L / 2, y0 = d.y - H * 0.62;
    gOmbre.setTransform(1, 0, 0, 1, 0, 0);
    gOmbre.globalCompositeOperation = "source-over";
    gOmbre.clearRect(0, 0, w, h);
    gOmbre.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
    dessinerBande(gOmbre, d.b.famille, d.b.cranes, d.x, d.y, t, d.b.id, d.b.vers !== undefined || !!d.glisse, d.dir);
    gOmbre.setTransform(1, 0, 0, 1, 0, 0);
    gOmbre.globalCompositeOperation = "source-atop";
    gOmbre.fillStyle = "#4b4658";
    gOmbre.fillRect(0, 0, w, h);
    g.save();
    g.globalAlpha = (0.5 + 0.08 * Math.sin(t * 1.3 + d.b.id)) * (d.a ?? 1);
    g.drawImage(tampOmbre, 0, 0, w, h, x0, y0, L, H);
    g.globalAlpha = d.a ?? 1;
    etendardHorsBrume(g, typeBande(d.b.famille, d.b.cranes), d.x, d.y, t, d.b.id, d.y - 18);
    g.restore();
  }
}

/** Dernières places hors mêlée (escouades, bandes), en coordonnées de carte. */
const derniereA = new Map<number, [number, number]>();
const derniereE = new Map<number, [number, number]>();
/**
 * Point d'où une bande glisse vers sa place, SANS le décalage d'arrivée (ARRIVEE_BANDE). Rangé avec ce décalage, il s'y
 * ajoutait à chaque image : à 60 images par seconde, la bande était dessinée à 6 500 px de sa case, hors de la carte
 * (Thomas, 2026-12-22 et 23 : « les squelettes n'apparaissent pas »).
 */
const glisseE = new Map<number, [number, number]>();
/** D285 : dernière route vue de chaque bande (case, destination, départ), pour repartir d'où elle était. */
const routeVue = new Map<number, string | undefined>();
/** Les numéros de bande repartent de 1 à chaque partie : rien de l'affichage d'une partie ne doit rester pour la suivante. */
function oublierBandesVues(): void {
  for (const m of [reposBandes, fonduBandes, fonduT, vueEn, derniereA, derniereE, glisseE, annonceFront, routeVue]) m.clear();
  entreesMelee.vider(); PLACES_PAIRE.clear(); PLACES_GROUPE.clear();
  bandesVues.clear();
}
let tGlisse = 0, jGlisse = 0;
/** Distance (px de carte) au-delà de laquelle une bande ne glisse plus jusqu'à sa place : elle y apparaît. */
const GLISSE_MAX = 120;
/** Passe « brume » des bandes : ombres qui rôdent, bandes visibles sous les nuages (C521) et leurs flèches, « z z z ». */
function bandesSurBrume(g: CanvasRenderingContext2D, liste: DispoBande[], annonces: AnnonceBande[], t: number, px: number, jour: number): void {
  dessinerElementsScenario(g, px, t);
  ombresBandes(g, liste, t);
  for (const an of annonces) if (liste.some((d) => d.b === an.b && (d.ombre || d.nuage))) dessinerAnnonce(g, an.b, an.ch, jour);
  // C562 bis : une bande en marche dont le porteur est déjà sur une case découverte reste en couleur
  for (const d of liste) if (!d.ombre && d.nuage) dessinerUneBande(g, d, t, px, jour);
  // C534 : l'œil d'agression (et le « ! » du réveil) des bandes visibles, au-dessus de la brume
  // D285 (Thomas, 29/12 : « Une bande qui est attirée garde son œil jusqu'au moment où elle est en combat ») : aussi en
  // marche, au-dessus de son porte-étendard
  for (const d of liste) {
    if (d.b.dort || (d.a ?? 1) < 1) continue;
    if (d.colonne && !d.b.attiree) continue;
    const ev = d.b.eveilA !== undefined ? jour - d.b.eveilA : 99;
    if ((d.b.eveilJusqu ?? -1) > jour || ev < 2.5 || d.b.attiree) dessinerOeil(g, d.x, d.y, ev < 2.5 ? ev / 2.5 : undefined);
  }
  // C498 : les « z z z » des bandes endormies visibles, au-dessus des nuages
  for (const d of liste) if (d.b.dort && d.b.vers === undefined && !d.colonne && (d.a ?? 1) >= 1) dessinerZzz(g, d.x, d.y, t, px);
}

/**
 * D156 (Thomas, 2026-12-26, choix E) : la ou les bandes que l'objectif en cours demande d'abattre portent une aura
 * rouge qui pulse ; cachées dans la brume, une lueur ronde pulse sur leur région (la bande reste invisible).
 */
function bandesVisees(): Set<number> {
  // D178 : à la fin de la Lune Noire, les bandes à chasser pour que la lune revienne
  const finN = OBJECTIFS[jeu.objectif]?.id === "final" ? finNoire() : null;
  if (finN !== null && horloge.jour >= finN) return new Set(bandesSurNosTerres().map((b) => b.id));
  const m = mesureEnCours() as { type?: string; attaque?: string } | undefined;
  const id = m?.type === "attaque_detruite" && m.attaque ? jeu.bandesEcrites?.[m.attaque] : undefined;
  return new Set(id !== undefined && jeu.bataille.bandes.some((b) => b.id === id && b.pv > 0) ? [id] : []);
}
const pulseVisee = (t: number): number => 0.6 + 0.4 * (0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 1.3));
let auraToile: HTMLCanvasElement | null = null;
function auraVisee(g: CanvasRenderingContext2D, d: DispoBande, t: number, px: number): void {
  const T = Math.ceil(170 * px), c = (auraToile ??= document.createElement("canvas"));
  if (c.width !== T) { c.width = T; c.height = T; }
  const a = c.getContext("2d")!;
  a.setTransform(1, 0, 0, 1, 0, 0);
  a.clearRect(0, 0, T, T);
  a.save();
  a.translate(T / 2 - d.x, T * 0.6 - d.y);
  dessinerBande(a, d.b.famille, d.b.cranes, d.x, d.y, t, d.b.id, d.b.vers !== undefined, d.dir, { dort: !!d.b.dort, px, sansOeil: true });
  a.restore();
  a.globalCompositeOperation = "source-in";
  a.fillStyle = "#dc2828";
  a.fillRect(0, 0, T, T);
  a.globalCompositeOperation = "source-over";
  g.save();
  g.globalAlpha = pulseVisee(t);
  g.filter = `blur(${9 * px}px)`;
  for (let k = 0; k < 2; k++) g.drawImage(c, d.x - T / 2, d.y - T * 0.6);
  g.restore();
}
function lueurVisee(g: CanvasRenderingContext2D, id: number, t: number, px: number): void {
  const f = map.fiches[id];
  if (!f) return;
  const R = 46 * px, gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
  const a = 0.47 * pulseVisee(t);
  gr.addColorStop(0, `rgba(220,40,40,${a})`);
  gr.addColorStop(0.55, `rgba(220,40,40,${a * 0.55})`);
  gr.addColorStop(1, "rgba(220,40,40,0)");
  g.fillStyle = gr;
  g.beginPath();
  g.arc(f.x, f.y, R, 0, Math.PI * 2);
  g.fill();
}

/** D289 : hauteur du milieu des hommes au-dessus de leurs pieds (unités de carte), pour viser le centre des troupes. */
const MILIEU_HOMMES = 7;
/** D289 : milieu des troupes qui soutiennent : l'escouade (ou la bande) posée sur la région, sinon le centre de la région. */
function milieuSoutien(so: { de: number; camp: "allie" | "ennemi" }, posE: Map<number, { x: number; y: number }>): [number, number] {
  if (so.camp === "allie") {
    const e = jeu.escouades.find((x) => x.tuile === so.de && x.vers === undefined && (x.pv ?? 1) > 0);
    const p = e && posE.get(e.id);
    if (p) return [p.x + MILIEU_ESCOUADE[0], p.y + MILIEU_ESCOUADE[1]];
  } else {
    const b = jeu.bataille.bandes.find((x) => x.tuile === so.de && x.vers === undefined && x.pv > 0);
    const p = b && derniereE.get(b.id);
    // les hommes d'une bande se tiennent devant et à droite de leur porteur (dessinerBande)
    if (p) return [p[0] + 6, p[1] + 10 - MILIEU_HOMMES];
  }
  const [x, y] = map.terreProche(map.fiches[so.de].x, map.fiches[so.de].y + 6, so.de);
  return [x, y - MILIEU_HOMMES];
}
/** D361 : point de départ du soutien de la citadelle : le donjon peint, un peu au-dessus de son pied. */
function centreSoutienCitadelle(): [number, number] {
  const nom = peintureCitadelle(map.citadelle, jeu.base.citadelle ?? 1, jeu.base.maisons ?? 0, centreCase(map.citadelle));
  const c = nom ? centrePeint(nom) : null;
  if (c) return [c[0], c[1] - DONJON_MILIEU];
  const [x, y] = map.terreProche(map.fiches[map.citadelle].x, map.fiches[map.citadelle].y + 6, map.citadelle);
  return [x, y - 30];
}
/** D361 : hauteur du milieu du donjon au-dessus du centre de ses braseros (unités de carte). */
const DONJON_MILIEU = 10;
/** D289 : milieu d'une escouade au repos par rapport à son point d'ancrage (porte-étendard), en unités de carte. */
const MILIEU_ESCOUADE: [number, number] = [5, 2];

/** Une bande visible (au repos ou en colonne). */
function dessinerUneBande(g: CanvasRenderingContext2D, d: DispoBande, t: number, px: number, jour: number): void {
  if (d.colonne) {
    // en marche : en colonne lâche sur son chemin, jamais sur l'eau (Thomas, 2026-12-17)
    const c = d.colonne;
    if (bandesVisees().has(d.b.id)) {
      const R = 34 * px, a = pulseVisee(t), gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, R);
      gr.addColorStop(0, `rgba(220,40,40,${0.55 * a})`); gr.addColorStop(1, "rgba(220,40,40,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(d.x, d.y, R, 0, Math.PI * 2); g.fill();
    }
    // D248 : en marche aussi, les squelettes sont équipés selon leur niveau (avant : l'ancienne image, sans orientation)
    dessinerColonne(g, typeBande(d.b.famille, d.b.cranes), MEMBRES_CRANES[Math.min(5, d.b.cranes)], (r) => map.pointRecul(c.ch, c.L, r), t, d.b.id, (x, y) => !map.surEau(x, y));
    cranesSous(g, d.b.cranes, d.x, d.y + 14, px);
    return;
  }
  if (bandesVisees().has(d.b.id)) auraVisee(g, d, t, px);
  if (d.brumeNoire) brumeApparition(g, d.x, d.y - 6, px, d.brumeNoire);
  if ((d.a ?? 1) <= 0.01) return;
  const sT = d.s ?? 1;
  if (sT !== 1) { g.save(); g.translate(d.x, d.y); g.scale(sT, sT); g.translate(-d.x, -d.y); }
  g.globalAlpha = d.a ?? 1;
  // C453 : endormie (bannière couchée, brume bleue, z z z), réveil (anneaux rouges et « ! »), active (œil rouge)
  const depuisEveil = d.b.eveilA !== undefined ? jour - d.b.eveilA : 99;
  dessinerBande(g, d.b.famille, d.b.cranes, d.x, d.y, t, d.b.id, d.b.vers !== undefined || (d.a ?? 1) < 1 || !!d.glisse, d.dir,
    { dort: !!d.b.dort, eveil: depuisEveil < 2.5 ? depuisEveil / 2.5 : undefined, actif: !d.b.dort && (d.b.eveilJusqu ?? -1) > jour, px, sansOeil: true });
  cranesSous(g, d.b.cranes, d.x, d.y + 30, px);
  g.globalAlpha = 1;
  if (sT !== 1) g.restore();
}

/** D253 : petite brume noire où une bande apparaît (force 0 à 1). */
function brumeApparition(g: CanvasRenderingContext2D, x: number, y: number, px: number, f: number): void {
  const R = 30 * px, gr = g.createRadialGradient(x, y, 0, x, y, R);
  gr.addColorStop(0, `rgba(10,6,14,${0.75 * f})`);
  gr.addColorStop(0.6, `rgba(20,10,24,${0.4 * f})`);
  gr.addColorStop(1, "rgba(20,10,24,0)");
  g.save();
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(x, y, R, R * 0.62, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

const chiffresSpeciaux: [number, number, number, "crit" | "rate", boolean, number][] = [];
let signatureBarques = "";
function dessinerTroupes(g: CanvasRenderingContext2D, px: number, t: number, couche: "sol" | "brume"): void {
  // C504 : pas de temps du glissement des bandes, compté une fois par image (passe « sol »)
  const dtGlisse = couche === "sol" ? Math.min(0.1, Math.max(0, t - tGlisse)) : 0;
  const djGlisse = couche === "sol" ? Math.min(1, Math.max(0, horloge.jour - jGlisse)) : 0;
  if (couche === "sol") { tGlisse = t; jGlisse = horloge.jour; }
  const B = jeu.bataille;
  const jour = horloge.jour;
  // C421 : une tour de guet montre les bandes jusqu'à deux cases autour d'elle, même dans la brume
  const guet = new Set<number>();
  for (const tr0 of jeu.tours ?? []) for (const v of map.voisins(tr0)) { guet.add(v); for (const w of map.voisins(v)) guet.add(w); }
  const vu = (id: number) => !map.hidden.has(id) || guet.has(id);
  // D156 : bande visée cachée dans la brume : lueur ronde sur sa région, au-dessus de la brume
  if (couche === "brume") for (const id of bandesVisees()) { const b = B.bandes.find((x) => x.id === id); if (b && !vu(b.tuile) && (b.vers === undefined || !vu(b.vers))) lueurVisee(g, b.tuile, t, px); }
  // D210 (Thomas, 2026-12-27 13 h 53 : « Retire le picto de stock sur la tuile biome ») : la pastille « stock plein »
  // des régions (D188) n'est plus dessinée ; les alertes restent sur la barre des ressources
  // récolte des escouades au repos : un petit « +1 » et le picto de la ressource qui montent doucement
  if (couche === "brume" && recoltes.length) {
    const now = performance.now() / 1000;
    for (let i = recoltes.length - 1; i >= 0; i--) if (now - recoltes[i].t > 2.8) recoltes.splice(i, 1);
    const pos = positions();
    for (const r of recoltes) {
      if (now < r.t || !vu(r.tuile)) continue;
      const p = r.id !== undefined ? pos.get(r.id) : r.tuile === map.citadelle ? { x: map.fiches[r.tuile].x, y: map.fiches[r.tuile].y } : (() => { const f = map.fiches[r.tuile]; const c = map.terreProche(f.x, f.y + 6, r.tuile); return { x: c[0], y: c[1] + 10 }; })(); // C157 : sur la citadelle même
      if (!p) continue;
      // plus visible (Thomas, 2026-12-17) : picto en couleur plus grand, halo clair derrière, chiffre en gras
      const a = (now - r.t) / 2.8;
      const y = r.bas ? p.y - 60 * px + 30 * px * a : p.y - 38 * px - 22 * px * a;
      const al = a < 0.12 ? a / 0.12 : 1 - Math.max(0, (a - 0.65) / 0.35);
      if (al <= 0) continue;
      g.save();
      g.globalAlpha = al * 0.55;
      const hx = p.x - 4 * px;
      const hg = g.createRadialGradient(hx, y, 0, hx, y, 26 * px);
      hg.addColorStop(0, r.bas ? "rgba(255,200,180,.8)" : "rgba(255,240,190,.9)");
      hg.addColorStop(1, r.bas ? "rgba(255,200,180,0)" : "rgba(255,240,190,0)");
      g.fillStyle = hg;
      g.fillRect(hx - 26 * px, y - 26 * px, 52 * px, 52 * px);
      g.restore();
      picto(g, r.picto, p.x - 11 * px, y, 15 * px, al, "couleur");
      // D292 : réserve pleine, la récolte est perdue : croix rouge sur le picto et « Réserve pleine » au lieu du « +N »
      if (r.plein) {
        g.save();
        g.globalAlpha = al;
        g.lineCap = "round";
        for (const [w, c] of [[6.5, "rgba(10,8,16,.9)"], [3.2, "#ff5b4d"]] as const) {
          g.lineWidth = w * px;
          g.strokeStyle = c;
          g.beginPath();
          g.moveTo(p.x - 21 * px, y - 10 * px); g.lineTo(p.x - 1 * px, y + 10 * px);
          g.moveTo(p.x - 1 * px, y - 10 * px); g.lineTo(p.x - 21 * px, y + 10 * px);
          g.stroke();
        }
        g.font = `bold ${Math.round(14 * px)}px Georgia, serif`;
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.lineWidth = 4 * px;
        g.strokeStyle = "rgba(10,8,16,.9)";
        const pl = tr("Réserve pleine");
        g.strokeText(pl, p.x + 6 * px, y);
        g.fillStyle = "#ffb4a0";
        g.fillText(pl, p.x + 6 * px, y);
        g.restore();
        continue;
      }
      g.save();
      g.globalAlpha = al;
      g.font = `bold ${Math.round(17 * px)}px Georgia, serif`;
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.lineWidth = 4 * px;
      g.strokeStyle = "rgba(10,8,16,.9)";
      const txt = r.bas ? `−${r.n}` : `+${r.n}`;
      g.strokeText(txt, p.x + 6 * px, y);
      g.fillStyle = r.bas ? "#ffb4a0" : "#e4f7b8";
      g.fillText(txt, p.x + 6 * px, y);
      g.restore();
    }
  }
  const centre = (id: number): [number, number] => map.terreProche(map.fiches[id].x, map.fiches[id].y + 6, id);
  // cases qui se battent : poussière et fumée (et le feu d'un siège sur la citadelle)
  const assieges = B.assiegeants(map.citadelle);
  // D150 (Thomas, 2026-12-26 : « toutes les productions devraient s'arrêter avec des ZZZZ ») : Lune Noire, chaque bâtiment
  // de production dort : quatre grands « Z » violets (les bandes endormies gardent leurs petits « z » blancs)
  if (couche === "brume" && fondNoire > 0.01) {
    for (const [tid, b] of jeu.batiments) {
      if (!b.produit || b.niveau <= 0 || map.hidden.has(tid)) continue;
      const [cx, cy] = centre(tid);
      g.save();
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let k = 0; k < 4; k++) {
        const ph = (t * 0.3 + k / 4 + tid * 0.13) % 1;
        // D174 : les « Z » s'effacent région par région pendant l'aube (chacune à son tour, d'ouest en est)
        const reveil = lisse(Math.min(1, fondNoire * 1.6 - (cx / MW) * 0.6));
        g.globalAlpha = Math.sin(ph * Math.PI) * 0.95 * reveil;
        g.font = `italic bold ${(14 + 12 * ph) * px}px Georgia, serif`;
        g.fillStyle = "#d9c6ff";
        g.strokeStyle = "rgba(14,8,26,.85)";
        g.lineWidth = 3 * px;
        const x = cx + (6 + 18 * ph + 5 * Math.sin(ph * 6)) * px;
        const y = cy - (12 + 44 * ph) * px;
        g.strokeText("Z", x, y);
        g.fillText("Z", x, y);
      }
      g.restore();
    }
  } else if (couche === "brume" && !jeu.sansHiver && moisHiver(jeu.moisEnCours)) {
  // hiver : les champs dorment (Thomas, 2026-12-16 soir) : des « z » montent doucement au-dessus de chaque champ
    for (const [tid, b] of jeu.batiments) {
      if (b.id !== "champs" || map.hidden.has(tid)) continue;
      const [cx, cy] = centre(tid);
      g.save();
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let k = 0; k < 3; k++) {
        const ph = (t * 0.35 + k / 3 + tid * 0.17) % 1;
        g.globalAlpha = Math.sin(ph * Math.PI) * 0.85;
        g.font = `italic bold ${(13 + 9 * ph) * px}px Georgia, serif`;
        g.fillStyle = "#eef4ff";
        g.strokeStyle = "rgba(20,24,40,.7)";
        g.lineWidth = 2.2 * px;
        const x = cx + (8 + 14 * ph + 4 * Math.sin(ph * 6)) * px;
        const y = cy - (14 + 36 * ph) * px;
        g.strokeText("z", x, y);
        g.fillText("z", x, y);
      }
      g.restore();
    }
  }
  for (const c of B.combats) {
    if (!vu(c.tuile) || couche !== "sol") continue;
    const [x, y] = centre(c.tuile);
    fumeeCombat(g, x, y, 10 + 6 * Math.max(2, c.groupes), t, false, c.tuile);
  }
  // bâtiments en feu : flammes et fumée noire sur la case (Thomas, 2026-12-17)
  if (couche === "sol") {
    const feux = new Map(map.feux);
    if (chaosDepuis !== null) feux.set(map.citadelle, 0);
    for (const [id, p] of feux) {
      if (!vu(id)) continue;
      const [fx, fy] = centre(id);
      // la citadelle dans le chaos brûle plus fort, et de plus en plus
      const z = chaosDepuis !== null && id === map.citadelle ? 1.6 + Math.min(1.2, performance.now() / 1000 - chaosDepuis) * 0.6 : 1;
      dessinerFeu(g, fx, fy, z, t, id, 1 - p * 0.6);
      // C449 (Thomas, 2026-12-21 10 h 40 : « il n'y a même pas l'animation, on ne sait pas quelle case c'est ») : la case
      // incendiée par les bandes à torches brûle en grand : trois foyers et une colonne de fumée
      if (id === jeu.incendieVise) {
        for (const [dx, dy] of [[-30, 10], [28, 6], [2, -18]] as const) {
          const [ex, ey] = map.terreProche(fx + dx, fy + dy, id);
          dessinerFeu(g, ex, ey, 1.35, t, id * 7 + dx, 1 - p * 0.5);
        }
        fumeeCombat(g, fx, fy - 20, 46, t, true, id);
      }
    }
  }
  // D308 : régions brûlées par le joueur (maladie), qui flambent puis retombent en cendres
  // D352 : les barques des Pêcheurs vont et viennent sur leur lac
  if (couche === "sol") {
    const lacs: { id: number; niveau: number; x: number; y: number; port?: [number, number]; repos?: boolean }[] = [];
    for (const [id, b] of jeu.batiments) if (b.id === "pecheurs" && b.niveau > 0 && !map.hidden.has(id)) { const f = map.fiches[id]; lacs.push({ id, niveau: b.niveau, x: f.x, y: f.y, port: portPecheurs(id), repos: jeu.caseArretee(id) }); }
    // D366 (Thomas, 31/12 : « attention aux collisions avec les autres barques et bâtiment ») : jamais sur un bâtiment
    // peint (maisons sur pilotis, pontons, cabanes de la rive) ; on attend que leurs dessins soient chargés
    const peints = map.peintures;
    // un bâtiment construit ou agrandi change l'eau libre : trajets à refaire
    const sig = peints.join(",");
    if (sig !== signatureBarques) { signatureBarques = sig; oublierBarques(); }
    const surPeint = (x: number, y: number): boolean | undefined => { let pret = true; for (const nom of peints) { const v = peintEn(nom, x, y); if (v) return true; if (v === undefined) pret = false; } return pret ? false : undefined; };
    const prets = lacs.every((l) => surPeint(l.x, l.y) !== undefined);
    if (lacs.length && prets) dessinerBarquesPeche(g, t, lacs, (id, x, y) => map.surEau(x, y) && (id < 0 || map.regionAt(x, y) === id) && !map.sousPont(x, y) && !surPeint(x, y), map.largeurCase(), map.nuit, undefined, px,
      map.gele ? [] : [...positions().values()].filter((q) => map.surEau(q.x, q.y)).map((q): [number, number] => [q.x, q.y]));
  }
  if (couche === "sol") dessinerBrulages(g, t, centre, (id, x, y) => map.regionAt(x, y) === id, map.largeurCase());
  // D382 : petits feux sur les toits de la citadelle quand la Peur est très haute
  // (couche « brume » : après le voile de nuit, pour que les flammes éclairent la nuit)
  if (couche === "brume" && FEUX_PEUR.actif && !map.hidden.has(map.citadelle)) {
    const nomCit = peintureCitadelle(map.citadelle, jeu.base.citadelle ?? 1, jeu.base.maisons ?? 0, centreCase(map.citadelle));
    const cadre = nomCit ? cadrePeint(nomCit) : null;
    if (nomCit && cadre) dessinerFeuxPeur(g, t, jeu.peur, cadre, (x, y) => peintEn(nomCit, x, y));
  }
  const [cxC, cyC] = centre(map.citadelle);
  if (couche === "sol" && assieges.length) fumeeCombat(g, cxC, cyC - 4, 40, t, true, map.citadelle);
  // vie de la citadelle : des habitants vont et viennent, et rentrent la nuit ou pendant un siège
  if (couche === "sol") habitantsAlpha += ((assieges.length || map.nuit > 0.5 ? 0 : 1) - habitantsAlpha) * 0.05;
  if (couche === "sol") habitants(g, cxC, cyC - 6, t, Math.min(14, 4 + Math.floor(jeu.stocks.population / 8)), habitantsAlpha);
  // bandes : réparties sur leur case (jamais toutes au même endroit) ; autour des murs pendant un siège
  // perf (audit 2026-12-17) : la disposition se calcule une fois par image, la passe « brume » la réutilise
  if (couche === "brume" && dispoBandes.t === t) {
    bandesSurBrume(g, dispoBandes.liste, dispoBandes.annonces, t, px, jour);
    for (const c of chiffresSpeciaux) chiffreSpecial(g, c[0], c[1], c[2], c[3], c[4], c[5], px);
    return;
  }
  const libres = [...B.bandes.filter((b) => !(B.combatSur(b.tuile) && b.vers === undefined)), ...visionsEnBandes()];
  const parCase = new Map<number, number[]>();
  for (const b of libres) {
    const c = b.vers ?? b.tuile;
    if (!parCase.has(c)) parCase.set(c, []);
    parCase.get(c)!.push(b.id);
  }
  // D446 (Thomas, 1/1/2027 : « J'ai encore des collisions de troupes ennemies ») : un raid qui annonce son départ se tient
  // encore dans son camp, à côté de la garde : les deux se partagent la région, et le raid se met du côté où il part (ou
  // d'où il revient)
  const passage = new Map<number, { id: number; autre: number }>();
  const faite = (b: Bande) => (b.depart === undefined || b.arrivee === undefined ? 0 : (jour - b.depart) / Math.max(0.01, b.arrivee - b.depart));
  const part = (b: Bande) => b.vers !== undefined && b.vers !== b.tuile;
  for (const b of libres) {
    if (!part(b)) continue;
    // encore là : elle y reste, ou n'en est pas sortie (plusieurs peuvent partir à la fois, contrôle 0.0.476)
    if (faite(b) < 0.6 && libres.some((o) => o !== b && o.tuile === b.tuile && (!part(o) || faite(o) < 0.6))) {
      if (!parCase.has(b.tuile)) parCase.set(b.tuile, []);
      parCase.get(b.tuile)!.push(b.id);
      passage.set(b.tuile, { id: b.id, autre: b.vers! });
    } else if (libres.some((o) => o !== b && o.tuile === b.vers && !part(o))) passage.set(b.vers!, { id: b.id, autre: b.tuile });
  }
  const place = (b: { id: number }, tuile: number): [number, number] => {
    const ids = (parCase.get(tuile) ?? [b.id]).slice().sort((u, v) => u - v);
    const n = ids.length, i = Math.max(0, ids.indexOf(b.id));
    const [x, y] = centre(tuile);
    if (tuile === map.citadelle) {
      // tout autour des murs, sans recouvrir la citadelle : le porteur se place pour que ses hommes tombent sur l'anneau
      const a = Math.PI * 0.95 + (i + 0.5) * ((Math.PI * 2) / Math.max(n, 3));
      const [rx_, ry_] = map.terreProche(x + Math.cos(a) * 58, y + Math.sin(a) * 34, tuile);
      return [rx_, ry_ - 18];
    }
    if (n === 1) return horsBrume(...map.terreProche(x + 22, y, tuile), tuile);
    const m = passage.get(tuile);
    if (m && n === 2) {
      const f = map.fiches[m.autre], cle = `${tuile},${m.autre},${map.gele ? 1 : 0}`;
      let L = PLACES_PAIRE.get(cle);
      if (!L) PLACES_PAIRE.set(cle, L = placesDeuxBandes([x, y], [f.x, f.y], (u, v) => map.regionAt(u, v) === tuile && !map.surEau(u, v)));
      return horsBrume(...map.terreProche(...(b.id === m.id ? L.passe : L.reste), tuile), tuile);
    }
    if (n > 2) {
      const ou = ids.map((id) => { const o = libres.find((q) => q.id === id)!; return !part(o) ? undefined : o.vers === tuile ? o.tuile : o.vers; });
      const cle = `${tuile},${ids.map((id, k) => `${id}>${ou[k] ?? ""}`).join()},${map.gele ? 1 : 0}`;
      let L = PLACES_GROUPE.get(cle);
      if (!L) PLACES_GROUPE.set(cle, L = placesPlusieurs([x, y], ou.map((t) => (t === undefined ? undefined : [map.fiches[t].x, map.fiches[t].y])), (u, v) => map.regionAt(u, v) === tuile && !map.surEau(u, v)));
      return horsBrume(...map.terreProche(...L[i], tuile), tuile);
    }
    const a = (tuile % 7) * 0.9 + (i * Math.PI * 2) / n;
    return horsBrume(...map.terreProche(x + Math.cos(a) * 30, y + Math.sin(a) * 20, tuile), tuile);
  };
  const contigu = (id: number) => map.statuts.get(id) === "possede" || map.voisins(id).some((v) => map.statuts.get(v) === "possede");
  const positionsBandes = new Map<number, [number, number]>();
  const aDessiner: DispoBande[] = [];
  const annonces: AnnonceBande[] = [];
  for (const b of libres) {
    // C296 (Thomas, 2026-12-19 18 h 07 : « les ennemis, c'est pareil ») : une bande qui se met en marche part de
    // l'endroit où elle se tenait, pas d'une autre place de sa case
    // D285, D272 : une bande qui change de route en marche (provoquée, ou pas suivant enchaîné) repart de là où on la
    // voyait, sans revenir d'un coup à sa place de départ
    const route = b.vers === undefined ? undefined : `${b.tuile},${b.vers},${b.depart}`;
    const avantRoute = routeVue.get(b.id);
    if (route !== undefined && avantRoute !== undefined && avantRoute !== route && derniereE.has(b.id)) {
      // une bande qui vient de naître est dessinée avec son décalage d'entrée : la faire repartir de là l'ajoutait à
      // chaque départ repoussé, et une bande de lune de sang glissait jusque hors de la carte (robot, 31/12)
      const entre = b.ne !== undefined && jour - b.ne < ARRIVEE_BANDE;
      reposBandes.set(b.id, (entre && glisseE.get(b.id)) || derniereE.get(b.id)!);
    }
    routeVue.set(b.id, route);
    // D446 (contrôle 0.0.475, mission 8) : deux bandes dans une même région, l'une annonce son départ : elle aussi se met
    // de côté, à allure de marche, au lieu de garder la place où l'autre vient se ranger
    let pose = reposBandes.get(b.id);
    // D469 : au dégel, une bande qui annonce son départ depuis la glace reparaît sur la rive ; l'hiver, elle la rejoint à pied
    if (pose && b.vers !== undefined && faite(b) < 0.1 && quitteLac(pose, pose, map.gele, (u, v) => map.surEau(u, v))) {
      reposBandes.set(b.id, pose = place(b, b.tuile));
      fonduBandes.set(b.id, 0); fonduT.set(b.id, t);
    }
    if (pose && b.vers !== undefined && b.depart !== undefined && jour < b.depart && (map.surEau(pose[0], pose[1]) || (passage.has(b.tuile) && (parCase.get(b.tuile)?.length ?? 0) > 1))) {
      const but = place(b, b.tuile), dist = Math.hypot(but[0] - pose[0], but[1] - pose[1]);
      if (dist > 0.5 && dist <= GLISSE_MAX) {
        const k = Math.min(1, (djGlisse * 25 + dtGlisse * 6) / dist);
        reposBandes.set(b.id, [pose[0] + (but[0] - pose[0]) * k, pose[1] + (but[1] - pose[1]) * k]);
      }
    }
    let [x, y] = b.vers !== undefined ? reposBandes.get(b.id) ?? place(b, b.tuile) : place(b, b.tuile);
    // C504 (Thomas : « ils pop ailleurs ») : une bande qui s'arrête (arrivée, marche interrompue, place changée sur
    // sa case) glisse jusqu'à sa place au lieu d'y sauter
    if (b.vers === undefined) {
      const avant = glisseE.get(b.id);
      // contrôle de la 0.0.467 (« troupe_loin », chapitre 4, graine 1) : une bande de lune née au bord de la carte marchait
      // cachée jusqu'à une région visible ; à l'arrivée, elle glissait depuis sa dernière place vue, à 800 px, pendant plus
      // d'un mois. Le glissement ne sert qu'à changer de place dans la région : au-delà, elle apparaît sur place en fondu.
      if (avant && Math.hypot(avant[0] - x, avant[1] - y) > GLISSE_MAX) glisseE.delete(b.id);
      else if (avant && quitteLac(avant, [x, y], map.gele, (u, v) => map.surEau(u, v))) { fonduBandes.set(b.id, 0); fonduT.set(b.id, t); } // D469
      else if (avant && Math.hypot(avant[0] - x, avant[1] - y) > 0.5) {
        // C535 : à allure de marche (25 px par jour de jeu), plus jamais un saut en 0,2 s
        const dist = Math.hypot(x - avant[0], y - avant[1]);
        const k = Math.min(1, (djGlisse * 25 + dtGlisse * 6) / dist);
        x = avant[0] + (x - avant[0]) * k;
        y = avant[1] + (y - avant[1]) * k;
      }
      reposBandes.set(b.id, [x, y]);
    }
    let dir: [number, number] | undefined;
    let colonne: DispoBande["colonne"];
    // C533 (Thomas, 2026-12-21 22 h 22, carte « Cachée jusqu'au combat », remplace C440 et C521) : rien sous la brume ;
    // seule la flèche d'annonce se voit quand la bande part vers une de vos cases ou leur bord ; elle sort de la brume
    // en marchant vers une case découverte
    // C550 (Thomas, 2026-12-22 10 h 06 et 10 h 07, « 10 fois que je te demande », remplace C533) : une bande se voit
    // sur une case découverte OU sur une case cachée qui touche votre territoire, à l'arrêt comme en marche, au-dessus
    // de la brume, sans découvrir le terrain. Plus loin, rien. Une flèche ne se montre qu'avec sa bande : jamais entre
    // deux cases cachées loin de chez vous, jamais sans troupe au bout.
    // C562 (Thomas, 2026-12-22 10 h 50 : « combien de fois… 15 fois ? », remplace C550) : EN MARCHE ou en annonce,
    // rien ne se montre (soldats, colonne, flèche, teinte) si la case de départ ET la case d'arrivée sont cachées. À
    // L'ARRÊT, une bande posée sur une case cachée qui touche votre territoire se voit au-dessus de la brume, en fondu
    // à l'arrivée et au départ (elle s'efface sur place, sans marcher dans la brume). Plus loin : rien.
    const montre = (id: number) => vu(id) || contigu(id);
    const enMarche = b.vers !== undefined && b.depart !== undefined && jour >= b.depart;
    const annonce = b.vers !== undefined && b.depart !== undefined && jour < b.depart;
    let visible = enMarche ? vu(b.tuile) || vu(b.vers!) : montre(b.tuile) || (annonce && vu(b.vers!));
    // D446 : un raid sort des tentes une fois que la garde lui a fait place
    if (b.camp !== undefined && !b.rentre && b.ne !== undefined && jour - b.ne < RAID_SORT && !B.combatSur(b.tuile)) visible = false;
    if (b.vers !== undefined && b.depart !== undefined && b.arrivee !== undefined) {
      const [x1, y1] = place(b, b.vers);
      const p = Math.min(1, Math.max(0, (jour - b.depart) / (b.arrivee - b.depart)));
      map.geleTrajet = geleMarche(b.depart, b.arrivee);
      // une vision va tout droit, même sur le fleuve : c'est le seul indice
      const ch = b.id >= VISION_ID ? { pts: [[x, y], [x1, y1]] as [number, number][], cum: [0, Math.hypot(x1 - x, y1 - y)] } : map.chemin(x, y, x1, y1, b.tuile, b.vers);
      map.geleTrajet = null;
      const [nx, ny] = map.pointSur(ch, Math.min(1, p + 0.03));
      [x, y] = map.pointSur(ch, p);
      dir = [nx - x, ny - y];
      // C414 : pendant l'annonce, la bande reste groupée sur sa case, tournée vers sa destination
      colonne = jour < b.depart ? undefined : { ch, L: ch.cum[ch.cum.length - 1] * p };
      // D441 : pas de flèche tant que la bande qui naît sur place est encore dans sa brume noire
      const nait = t - (naitSurPlace.get(b.id) ?? -9) < NAIT_BRUME + NAIT_FONDU / 2;
      if (jour < b.depart && visible && !nait && (vu(b.tuile) || vu(b.vers))) annonces.push({ b, ch });
      if (Math.hypot(dir[0], dir[1]) < 1e-3) dir = undefined;
    }
    // arrivée : la bande vient de loin, à l'opposé de la citadelle, et sort peu à peu de la brume (3 jours de jeu)
    glisseE.set(b.id, [x, y]);
    let a = 1, sTaille = 1, brumeNoire = 0;
    // D253 (Thomas, 2026-12-28 13 h 25 : « les faire apparaître sur la tuile … elles viennent d'une zone que j'ai déjà
    // explorée ») : une bande qui naît sur une région qu'on voit apparaît sur place : brume noire 0,4 s, puis fondu et
    // taille de 60 à 100 % en 1 s ; elle ne glisse plus depuis une région voisine
    if (b.ne !== undefined && jour - b.ne < ARRIVEE_BANDE && b.vers === undefined && (naitSurPlace.has(b.id) || (!naitLoin.has(b.id) && vu(b.tuile)))) {
      if (!naitSurPlace.has(b.id)) naitSurPlace.set(b.id, t);
    } else if (b.ne !== undefined && jour - b.ne < ARRIVEE_BANDE) naitLoin.add(b.id);
    const t0Nait = naitSurPlace.get(b.id);
    if (t0Nait !== undefined && t - t0Nait < NAIT_BRUME + NAIT_FONDU) {
      const u = t - t0Nait;
      brumeNoire = u < NAIT_BRUME ? u / NAIT_BRUME : Math.max(0, 1 - (u - NAIT_BRUME) / NAIT_FONDU);
      const k = Math.max(0, Math.min(1, (u - NAIT_BRUME) / NAIT_FONDU)), e = k * k * (3 - 2 * k);
      a = e;
      sTaille = 0.6 + 0.4 * e;
    } else if (t0Nait === undefined && b.ne !== undefined && jour - b.ne < ARRIVEE_BANDE) {
      const k = Math.max(0, (jour - b.ne) / ARRIVEE_BANDE);
      const e = 1 - (1 - k) * (1 - k);
      const [cx0, cy0] = centre(map.citadelle);
      const dx = x - cx0, dy = y - cy0, n = Math.hypot(dx, dy) || 1;
      // D218 (Thomas, 2026-12-27 15 h 09 : « J'ai encore des troupes qui sont passées à travers l'eau ») : la bande
      // qui arrive glissait en ligne droite sur 140 px, à travers un lac ou une rivière ; la direction et la longueur
      // de cette entrée sont maintenant choisies pour rester sur la terre (sinon elle apparaît sur place en fondu)
      const [ux, uy] = entreeSurTerre(b.id, x, y, dx / n, dy / n);
      x += ux * (1 - e);
      y += uy * (1 - e);
      // D400 (Thomas, 31/12 : « les troupes qui apparaissent en venant d'une zone […] en dehors de la carte ou sur une tuile
      // qu'on ne connaît pas, ils arrivent statiques et mal orientées ») : elles regardent où elles vont vraiment (l'entrée
      // choisie sur la terre, pas l'axe de la citadelle) ; le pas de marche est donné plus bas
      if (Math.hypot(ux, uy) > 1e-3) dir = [-ux, -uy];
      else dir ??= [-dx / n, -dy / n];
      a = Math.min(1, k * 1.4);
    }
    // C562 : fondu d'apparition et de disparition ; une bande qui disparaît s'efface là où on l'a vue en dernier
    const f0 = fonduBandes.get(b.id) ?? (visible ? 0 : 0);
    const f1 = Math.max(0, Math.min(1, f0 + (visible ? 1 : -1) * Math.max(0, t - (fonduT.get(b.id) ?? t)) / FONDU_BANDE));
    fonduBandes.set(b.id, f1);
    fonduT.set(b.id, t);
    if (visible) vueEn.set(b.id, [x, y]);
    else if (f1 > 0.01 && vueEn.has(b.id)) {
      [x, y] = vueEn.get(b.id)!;
      colonne = undefined;
      dir = undefined;
    }
    const peint = visible || (f1 > 0.01 && vueEn.has(b.id));
    traceBandes.set(b.id, { x: Math.round(x), y: Math.round(y), visible, f1: Math.round(f1 * 100) / 100, ne: b.ne, annonce });
    a *= f1;
    if (peint) positionsBandes.set(b.id, [x, y]);
    derniereE.set(b.id, [x, y]);
    // dans la brume : seulement des ombres qui rôdent, sur les cases au bord de ce qu'on voit (Thomas, 2026-12-16)
    // C521 (Thomas, 2026-12-21 22 h 01 : « on les voit pas apparaître dans la brume », signalé plusieurs fois) :
    // une bande visible sur une case encore sous les nuages se dessine AU-DESSUS des nuages (passe « brume »)
    // sur une case cachée (ou en route vers elle) : dessinée dans la passe « brume », au-dessus des nuages
    const sousNuages = !vu(b.tuile) || (b.vers !== undefined && jour >= (b.depart ?? 0) && !vu(b.vers));
    // C562 bis (Thomas, 2026-12-22 10 h 58, dessin convenu au départ) : là où la bande passe sous la brume, ses soldats ne
    // sont que des ombres grises SOUS le brouillard, avec le vrai étendard visible à travers ; jamais en couleur dessus
    const rg = map.regionAt(x, y);
    const dansBrume = rg !== null && rg !== undefined ? map.hidden.has(rg) : sousNuages;
    // D400, D404 (Thomas, 31/12 : « des squelettes, quand ils se déplacent, ils font du moonwalk ») : une bande qui se
    // déplace à l'écran sans être en colonne (entrée depuis la brume, glissement jusqu'à sa place, fondu) marche : elle
    // regarde dans le sens où elle avance et fait ses pas ; avant, elle glissait figée, tournée ailleurs
    // (mesuré une fois par image, à la passe « sol » ; la passe « brume » reprend le même résultat)
    let glisse = false;
    if (couche === "sol") {
      const pp = posBandeVue.get(b.id);
      posBandeVue.set(b.id, [x, y]);
      const mx = pp ? x - pp[0] : 0, my = pp ? y - pp[1] : 0, m = Math.hypot(mx, my);
      // un petit délai évite que le pas ne clignote d'une image à l'autre
      const g0 = glisseVue.get(b.id);
      if (pp && !colonne && m > 0.04 && m < GLISSE_MAX) glisseVue.set(b.id, { dir: [mx, my], t });
      else if (g0 && t - g0.t > 0.25) glisseVue.delete(b.id);
    }
    const gv = glisseVue.get(b.id);
    if (gv && !colonne) { dir = gv.dir; glisse = true; }
    if (peint && (a > 0.01 || brumeNoire > 0.01)) aDessiner.push({ b, x, y, dir, ombre: dansBrume || !visible, nuage: sousNuages, colonne: a < 1 || dansBrume ? undefined : colonne, a, s: sTaille, brumeNoire, glisse });
  }
  aDessiner.sort((u, v) => u.y - v.y);
  dispoBandes = { t, liste: aDessiner, annonces };
  if (couche === "brume") {
    bandesSurBrume(g, aDessiner, annonces, t, px, jour);
    // D411 : coups critiques et ratés au-dessus des nuages, pour qu'on les lise
    for (const c of chiffresSpeciaux) chiffreSpecial(g, c[0], c[1], c[2], c[3], c[4], c[5], px);
    return;
  }
  chiffresSpeciaux.length = 0;
  // C416 (Thomas, 2026-12-20 21 h 25) : dès qu'une bande ennemie devient visible, le jeu repasse à ×1
  for (const d of aDessiner) {
    if (bandesVues.has(d.b.id)) continue;
    bandesVues.add(d.b.id);
    if (horloge.vitesse !== VITESSES[0]) horloge.vitesse = VITESSES[0];
  }
  for (const an of annonces) if (aDessiner.some((d) => d.b === an.b && !d.ombre && !d.nuage)) dessinerAnnonce(g, an.b, an.ch, jour);
  // C460 : liens de soutien, en pointillé courbe qui défile, doré pour vous (citadelle comprise), rouge pour l'ennemi
  // D289 (Thomas, 29/12 : « Les pointillés de soutien ne vont pas du centre des troupes jusqu'aux troupes soutenues ») :
  // du milieu de l'escouade (ou de la bande) qui soutient jusqu'au milieu de la mêlée, plus du centre des régions
  const posE = B.soutiens.length ? positions() : null;
  for (const so of B.soutiens) {
    if (!vu(so.combat) || !vu(so.de)) continue;
    // D361 (Thomas, 30/12 : « Le trait de soutien de la citadelle n'est pas au centre de la citadelle ») : du donjon peint,
    // à chaque niveau et sur chaque carte (D289 visait le centre de la région, décalé de 30 vers le haut, au jugé)
    const [x0, y0] = so.citadelle ? centreSoutienCitadelle() : milieuSoutien(so, posE!);
    const [mx1, my1] = centre(so.combat);
    const [x1, y1] = [mx1, my1 - MILIEU_HOMMES];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.hypot(x1 - x0, y1 - y0) * 0.22;
    g.save();
    g.setLineDash([5 * px, 6 * px]);
    g.lineDashOffset = -t * 22 * px;
    g.lineCap = "round";
    g.lineWidth = 4.5 * px;
    g.strokeStyle = "rgba(14,10,18,0.55)";
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
    g.lineWidth = 2.4 * px;
    g.strokeStyle = so.camp === "allie" ? "rgba(255,214,120,0.95)" : "rgba(236,64,48,0.95)";
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
    g.restore();
  }
  for (const d of aDessiner) {
    // les ombres dans la brume et les bandes sous les nuages ne se dessinent que dans la passe « brume »
    if (d.ombre || d.nuage) continue;
    dessinerUneBande(g, d, t, px, jour);
  }
  // siège : jauge des murs, flèches de la garnison, chiffres sur les assiégeants
  const pvMax = jeu.citadellePvMax();
  if (assieges.length || jeu.citadellePv < pvMax - 0.5) {
    const w = 64 * px, h = 6 * px, x0 = cxC - w / 2, y0 = cyC - 46 - 14 * px;
    g.save();
    g.fillStyle = "rgba(16,12,22,.88)";
    g.strokeStyle = "rgba(222,184,92,.95)";
    g.lineWidth = 1.2 * px;
    g.beginPath();
    g.roundRect(x0 - 1.6 * px, y0 - 1.6 * px, w + 3.2 * px, h + 3.2 * px, h);
    g.fill();
    g.stroke();
    const f = Math.max(0, jeu.citadellePv / pvMax);
    g.fillStyle = f < 0.3 ? "#e84842" : f < 0.6 ? "#f0be46" : "#d8d2c4";
    g.beginPath();
    g.roundRect(x0, y0, Math.max(h, w * f), h, h / 2);
    g.fill();
    g.restore();
  }
  // C540 : le médaillon du foyer (crâne et points de force) est remplacé par le tas d'os peint sur la carte (D58,
  // src/render/foyer_os.ts) : sa taille dit la force, gris et petit une fois purifié.
  // défense des cases colonisées assiégées : petite jauge de murs
  for (const [k, v] of Object.entries(B.defenses)) {
    const id = Number(k);
    if (!vu(id)) continue;
    const m = defenseCase(jeu.batiments.get(id)?.niveau ?? 0);
    const [x, y] = centre(id);
    const w = 40 * px, h = 5 * px, x0 = x - w / 2, y0 = y - 40 - 10 * px;
    g.save();
    g.fillStyle = "rgba(16,12,22,.88)";
    g.strokeStyle = "rgba(222,184,92,.9)";
    g.lineWidth = 1 * px;
    g.beginPath();
    g.roundRect(x0 - 1.4 * px, y0 - 1.4 * px, w + 2.8 * px, h + 2.8 * px, h);
    g.fill();
    g.stroke();
    const f = Math.max(0, Math.min(1, v / m));
    g.fillStyle = f < 0.3 ? "#e84842" : f < 0.6 ? "#f0be46" : "#d8d2c4";
    g.beginPath();
    g.roundRect(x0, y0, Math.max(h, w * f), h, h / 2);
    g.fill();
    g.restore();
  }
  for (const k of B.coups) {
    if (k.bande === undefined || jour < k.jour) continue;
    const age = (jour - k.jour) / 0.5;
    const cible = positionsBandes.get(k.bande);
    if (!cible) continue;
    // les flèches partent de trois tours, pas d'un seul point
    const tour = Math.floor(k.jour * 7.3) % 3, ox = [-22, 0, 22][tour], oy = [-20, -34, -20][tour];
    if (age < 1) fleche(g, cxC + ox, cyC + oy, cible[0], cible[1] - 8, age);
    else if (jour - k.jour < 1.6) chiffre(g, cible[0], cible[1] - 46, k.degats, k.six, (jour - k.jour - 0.5) / 1.1, px);
  }
  const rang = jeu.rangMilitaire;
  const sR = STATS_RANG[Math.min(2, rang)];
  for (const c of B.combats) {
    const A = jeu.escouades.filter((e) => e.tuile === c.tuile && e.vers === undefined);
    const E = B.bandes.filter((b) => b.tuile === c.tuile && b.vers === undefined);
    if (!A.length || !E.length) continue;
    const [x, y] = centre(c.tuile);
    const mult = multAnnee(jour);
    const pvA = A.reduce((s, e) => s + (e.pv ?? 0), 0), maxA = A.reduce((s, e) => s + (e.pvMax ?? 1), 0);
    const pvE = E.reduce((s, b) => s + b.pv, 0), maxE = E.reduce((s, b) => s + b.pvMax, 0);
    const xp = Math.max(...A.map((e) => e.xp ?? 0));
    const { origA, origE, voieA, voieE, entree } = entreeMelee(c);
    dessinerMelee(g, {
      origA, origE, voieA, voieE, entree,
      tuile: c.tuile, x, y, typeA: typeAllie(rang), typeE: typeBande(E[0].famille, Math.max(...E.map((b) => b.cranes))),
      hommesA: A.reduce((s, e) => s + hommesDebout(e.pv ?? 0, sR.pvHomme), 0),
      hommesE: E.reduce((s, b) => s + hommesDebout(b.pv, statsBande(b).pvMembre * mult), 0),
      totalA: A.length * sR.hommes, totalE: E.reduce((s, b) => s + Math.round(b.pvMax / (statsBande(b).pvMembre * mult)), 0),
      pvA: pvA / maxA, pvE: pvE / maxE, groupes: c.groupes, grade: gradeDe(xp), xp,
    }, t, px, fantomes, (mx, my) => map.regionAt(mx, my) === c.tuile && !map.surEau(mx, my));
    // chiffres : au-dessus de la jauge du camp touché ; un 6 s'affiche plus gros
    const R = 10 + 6 * Math.max(2, c.groupes);
    for (const k of B.coups) {
      if (k.tuile !== c.tuile || jour - k.jour > 1.6 || jour < k.jour) continue;
      const bx = k.camp === "allie" ? x - R - 10 : x + R + 10;
      const kk = k as typeof k & { crit?: boolean; rate?: boolean };
      if (kk.crit || kk.rate) chiffresSpeciaux.push([bx + (k.camp === "allie" ? -34 : 34), y - 30, k.degats, kk.crit ? "crit" : "rate", k.camp === "ennemi", (jour - k.jour) / 1.6]);
      else chiffre(g, bx, y - 70, k.degats, k.six, (jour - k.jour) / 1.6, px);
    }
  }
  for (const f of B.fins) {
    const age = (jour - f.jour) * 0.9;
    if (age < 0 || age > 3.2) continue;
    const [x, y] = centre(f.tuile);
    dessinerFin(g, x, y, f.vainqueur === "allie", typeAllie(f.rang), typeBande(f.famille, f.cranes ?? 2), age, f.grade !== undefined, t, px);
  }
}

interface Sauvegarde {
  v: number;
  jour: number;
  jeu: Record<string, unknown>;
  cachees: Set<number>;
  statuts: Map<number, Statut>;
  batiments: Map<number, { picto: string; niveau: number }>;
  acquis: Set<string>;
  recherche?: { id: string; debut: number; fin: number } | null;
}

/** Écrit la partie en cours (toutes les quelques secondes et quand la page se ferme). */
function sauver(): void {
  if (phase !== "carte" || !map.ready || !centreAuDepart || rechargement) return;
  // C186 (Thomas, 2026-12-18 22 h 55) : partie finie = plus de sauvegarde à reprendre
  if (finDePartie || jeu.victoire) { effacer(); return; }
  ecrire({ v: SAVE_VERSION, jour: horloge.jour, jeu: { ...jeu }, cachees: map.hidden, statuts: map.statuts, batiments: map.batiments, acquis: arbre?.acquis ?? new Set(), recherche: arbre?.enCours ?? null, file: arbre?.file ?? [] } as Sauvegarde);
}

/** Reprend la partie sauvegardée, s'il y en a une (après une mise à jour de la démo, Thomas 2026-12-16). */
function charger(): void {
  rechargement = false; // D328 : la carte de la nouvelle île est prête
  retirerVoile();
  const s = lire<Sauvegarde>();
  // D233 : partie demandée juste avant de changer d'île (la page vient de se recharger)
  const demande = localStorage.getItem("dm_lancer");
  if (demande) {
    localStorage.removeItem("dm_lancer");
    const d = JSON.parse(demande) as { mode: "campagne" | "libre"; mission: number; graine?: number; regent?: RegentId };
    effacer();
    nouvellePartie(d.mode, d.mission, d.graine, d.regent);
    menu?.fermer();
    retirerVoile();
    return;
  }
  const suite = Number(localStorage.getItem("dm_suite") ?? 0) || 0;
  const lisible = !!s && SAVE_VERSIONS_LUES.includes(s.v);
  if (suite && (!lisible || s!.jeu?.victoire)) { effacer(); nouvellePartie("campagne", suite); return; }
  if (!s) return;
  // C431 (audit M6) : une sauvegarde d'une version inconnue est effacée avec un mot, jamais lue à moitié
  if (!lisible) { effacer(); toast(tr("Votre partie vient d'une ancienne version du jeu : une nouvelle partie commence.")); return; }
  if (s.jeu?.victoire) { effacer(); return; }
  if (changerIle((s.jeu.mode as Jeu["mode"] | undefined) ?? "campagne", (s.jeu.mission as number | undefined) ?? 1, false, s.jeu.graine as number | undefined, undefined, s.jeu.scenarioLibre as { ile?: string } | undefined)) return;
  try {
    jeu = Object.assign(new Jeu(), s.jeu);
    jeu.bataille = Object.assign(new Bataille(), s.jeu.bataille ?? {});
    Bataille.regent = jeu.regent ?? "gouverneur"; // D27
    appliquerMission();
    // C467 (2026-12-21) : objectifs du scénario changés depuis le début de la partie (ex. M5 rév. 35-37) :
    // la mission repart proprement au lieu de rester bloquée sur un objectif qui n'existe plus
    const idsNeufs = OBJECTIFS.map((o) => o.id).join(",");
    // s01 rév. 64 (Thomas, 23/12) : mêmes objectifs dans un autre ordre, ou certains retirés = on reprend la partie au premier objectif
    // pas encore fini, sans repartir du début (un objectif déjà rempli se valide aussitôt)
    if (jeu.mode === "campagne" && jeu.idsObjectifs && jeu.idsObjectifs !== idsNeufs
      && (OBJECTIFS.every((o) => jeu.idsObjectifs!.split(",").includes(o.id))
        // D239 : objectif AJOUTÉ (ch. 4, « Garder 15 de nourriture ») = même reprise au premier objectif pas encore fini
        || jeu.idsObjectifs.split(",").every((id) => OBJECTIFS.some((o) => o.id === id)))) {
      // D21 (Thomas, 23/12) : objectifs retirés (chapitres 2 et 3) = même reprise, les objectifs restants gardent leur état
      const i = OBJECTIFS.findIndex((o) => jeu.objFin[o.id] === undefined);
      jeu.objectif = i < 0 ? OBJECTIFS.length - 1 : i;
      jeu.objDebut[OBJECTIFS[jeu.objectif].id] ??= horloge.jour;
      jeu.idsObjectifs = idsNeufs;
    }
    if (jeu.mode === "campagne" && jeu.idsObjectifs !== idsNeufs) {
      effacer(); nouvellePartie("campagne", jeu.mission);
      toast(tr("Ce chapitre a changé depuis votre dernière partie : il recommence au début."));
      return;
    }
    // partie libre d'avant la bibliothèque de trames (0.0.358) : sa graine ne redonne plus ni la même carte ni les mêmes
    // objectifs, et la sauvegarde ne gardait pas le scénario
    if (jeu.mode === "libre" && jeu.graine && !jeu.scenarioLibre) {
      const g = jeu.graine;
      effacer(); nouvellePartie("libre", undefined, g);
      toast(tr("Les parties libres ont changé depuis votre dernière partie : elle recommence au début."));
      return;
    }
    finDePartie = false;
    victoireA = 0;
    oublierChaos();
    horloge.jour = s.jour;
    // reprise pendant une nuit de lune de sang : son événement a déjà eu lieu, ne pas le relancer
    // (Thomas, 2026-12-17 : « la partie semble démarrer sur une lune rouge »)
    dejaSang = estLuneDeSang(s.jour) && nuitDeLune(s.jour) > 0.5;
    dejaPleinePeur = !dejaSang && nuitDeLune(s.jour) > 0.5;
    sangEnAttente = null;
    dernierJour = s.jour;
    map.restaurer(s.cachees, s.statuts as never, s.batiments);
    // anciennes sauvegardes (arbre d'avant 0.0.22) : on repart des acquis de départ
    if (arbre) arbre.acquis = new Set([...s.acquis].some((x) => x === "charte") ? ACQUIS_DEPART : s.acquis);
    if (arbre) arbre.enCours = s.recherche ?? null;
    if (arbre) arbre.file = (s as { file?: string[] }).file ?? [];
    objectif?.dejaAnnonce(jeu.objectif);
    // audit 23/12 (constat 8) : un événement obligatoire ouvert sans réponse au moment de quitter se rouvre
    const ec = jeu.evtEnCours;
    if (ec) {
      jeu.evtEnCours = undefined;
      jeu.evenementsFaits = jeu.evenementsFaits.filter((x) => x !== ec.id);
      setTimeout(() => lancerEvenement(ec.id, ec.sur, undefined, true), 1200);
    }
  } catch {
    nouvellePartie();
  }
}
setInterval(sauver, 4000);
window.addEventListener("pagehide", sauver);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    // D296 (Thomas, 29/12 : « La mise en veille devrait mettre le jeu sur pause ») : veille ou appli en arrière-plan =
    // pause du joueur ; elle reste au retour, jusqu'à ce qu'il relance (le son se coupe dans son.ts, et une image ne
    // fait jamais avancer le temps de plus de 0,1 s : rien n'est rattrapé)
    horloge.enPause = true;
    horloge.vitesse = VITESSES[0];
    sauver();
    void stats.flush();
  }
});

/**
 * État de départ : cases déjà à vous, avec le bâtiment de leur ressource (atelier, bloc « État de départ », 2026-12-20 ;
 * départ déjà développé du mode libre). Ressource et bâtiment : ceux donnés, sinon ceux de la case ; niveau I par défaut.
 * Les recherches déjà faites passent par recherchesDepart (src/data/missions.ts).
 */
function poserCasesDepart(): void {
  for (const c of SC.cases_depart ?? []) {
    const f = map.fiches[c.region];
    if (!f || c.region === map.citadelle) continue;
    map.setHidden(c.region, false);
    map.setStatut(c.region, "possede");
    const res = c.ressource ?? f.ressource ?? undefined;
    const bat = res ? BATIMENT_RESSOURCE[res] : undefined;
    const n = Math.min(bat?.niveaux ?? 0, Math.max(0, c.niveau ?? 1));
    if (!bat || !res || n < 1) continue;
    jeu.batiments.set(c.region, { id: c.batiment ?? bat.id, niveau: n, produit: bat.produit as Stock | null });
    map.batiments.set(c.region, { picto: res, niveau: n });
    // C411 : un bâtiment posé au départ vient avec sa recherche de niveau I (sinon la suite de la ligne reste fermée)
    const ligne = LIGNE_BATIMENT[c.batiment ?? bat.id];
    if (ligne) arbre?.acquis.add(`${ligne}1`);
  }
  maladie.poserMaison();
}

/** Centre d'une case (carte 1280 × 720), pour peindre la citadelle d'une partie tirée par une graine. */
function centreCase(id: number): [number, number] | undefined {
  const f = map.fiches[id];
  return f ? [f.x, f.y] : undefined;
}

/** D454 : ce que le régent apporte au premier jour (gestes offerts, escouade, régions bâties). */
function poserAvantageDepart(): void {
  jeu.offres = offresDe(jeu.regent, jeu.age);
  if (jeu.regent === "capitaine") {
    jeu.escouades.push({ id: jeu.prochaineEscouade++, tuile: map.citadelle, offerte: true });
    jeu.soldeOfferteJusqua = Math.floor(horloge.jour / 30) + CADEAUX.moisSansSolde;
  }
  if (jeu.regent !== "batisseur") return;
  const niveau = jeu.age >= CADEAUX.ageAvance ? 2 : 1;
  const malades = ((SC as { maladie?: { infectees?: { region: number }[] } }).maladie?.infectees ?? []).map((x) => x.region);
  const evitees = new Set([...((SC as { foyers?: number[] }).foyers ?? []), ...malades]);
  const monde = {
    citadelle: map.citadelle,
    voisins: (id: number) => map.voisins(id),
    possede: (id: number) => map.statuts.get(id) === "possede",
    libre: (id: number) => !evitees.has(id) && !map.grises.has(id) && !map.fermees.has(id) && !map.caseDEau(id) && !ennemiSur(id) && !foyerSur(id),
    ressource: (id: number) => map.fiches[id]?.ressource ?? undefined,
  };
  for (const ressources of [["nourriture", "elevage"], ["bois"]]) {
    const id = regionOfferte(monde, ressources) ?? regionOfferte(monde, ["nourriture", "elevage", "bois"]);
    if (id !== undefined) { poserCase(id, map.fiches[id]!.ressource!, niveau); continue; }
    // aucune région voisine ne convient : un bâtiment déjà à nous gagne un niveau
    const b = [...jeu.batiments].filter(([k, x]) => k !== map.citadelle && x.niveau >= 1 && x.niveau <= niveau && x.produit !== "or").sort((x, y) => x[1].niveau - y[1].niveau)[0];
    if (b) { b[1].niveau++; const m = map.batiments.get(b[0]); if (m) m.niveau = b[1].niveau; }
  }
}

/** Une région à nous, avec le bâtiment de sa ressource et sa recherche de niveau I. */
function poserCase(id: number, res: string, niveau: number): void {
  const bat = BATIMENT_RESSOURCE[res];
  if (!bat) return;
  map.setHidden(id, false);
  map.setStatut(id, "possede");
  jeu.batiments.set(id, { id: bat.id, niveau, produit: bat.produit as Stock | null });
  map.batiments.set(id, { picto: res, niveau });
  const ligne = LIGNE_BATIMENT[bat.id];
  if (ligne) for (let n = 1; n <= niveau; n++) arbre?.acquis.add(`${ligne}${n}`);
}

function poserCitadelle(): void {
  if (map.citadelle >= 0) jeu.batiments.set(map.citadelle, { id: CITADELLE.id, niveau: 1, produit: "or" });
}

/**
 * Nouvelle partie : jour 165 de l'année 1, citadelle et deux cases découvertes, centrage sur la citadelle. Sans mode
 * donné (Recommencer), on garde celui de la partie en cours. Partie libre : or et bois de départ variables (graine).
 */
// C464 (2026-12-21) : mesure de la carte, sans et avec WebGL, sur l'appareil lui-même (« ?mesure=1 » l'affiche)
// C468 (fil perf) : jamais de getImageData sur le canevas du jeu (Chrome le passerait en rendu logiciel pour la
// session) ; on attend la fin du dessin en recopiant le canevas dans un petit canevas à part
const synchroMesure = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
function attendreDessin(): void {
  synchroMesure.drawImage(ctx.canvas, 0, 0, 1, 1);
  synchroMesure.getImageData(0, 0, 1, 1);
}
function mesureCarte(n: number): { d2: number; gl: number | null; gpu: string } {
  const avant = map.options.webgl;
  const t0 = performance.now() / 1000;
  const un = (webgl: boolean): number => {
    map.options.webgl = webgl;
    for (let i = 0; i < 3; i++) { map.draw(ctx, cam, t0 + i / 60, 1 / 60); attendreDessin(); }
    const d = performance.now();
    for (let i = 0; i < n; i++) { map.draw(ctx, cam, t0 + i / 60, 1 / 60); attendreDessin(); }
    return (performance.now() - d) / n;
  };
  const d2 = un(false);
  const gl = un(true);
  const dispo = map.enWebGL;
  map.options.webgl = avant;
  let gpu = "?";
  try {
    const c = document.createElement("canvas").getContext("webgl");
    const e = c?.getExtension("WEBGL_debug_renderer_info");
    gpu = c ? String(e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)) : "pas de WebGL";
  } catch { /* rien */ }
  return { d2: Math.round(d2 * 10) / 10, gl: dispo ? Math.round(gl * 10) / 10 : null, gpu };
}
if (typeof location !== "undefined" && /[?&]mesure=1\b/.test(location.search)) {
  const boite = document.createElement("div");
  boite.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;background:rgba(14,12,24,.92);color:#f3ead6;font:14px/1.4 Georgia,serif;padding:10px 14px;border-radius:8px;max-width:360px;pointer-events:none";
  boite.textContent = "Mesure de la carte dans 8 s…";
  document.body.appendChild(boite);
  setTimeout(() => {
    const r = [1, 2, 3].map(() => mesureCarte(30));
    const med = (k: "d2" | "gl") => { const v = r.map((x) => x[k] ?? 0).sort((a, b) => a - b); return v[1]; };
    const d2 = med("d2"), gl = med("gl");
    boite.innerHTML = `<b>Carte, temps par image</b><br>Ancien dessin : ${d2} ms<br>WebGL : ${r[0].gl === null ? "indisponible" : gl + " ms"}${r[0].gl === null || !gl ? "" : ` (×${(d2 / gl).toFixed(1)})`}<br><small>${r[0].gpu} · ${ctx.canvas.width}×${ctx.canvas.height}</small>`;
  }, 8000);
}

/** Fin de partie : l'ajoute aux comptes du joueur et retient les succès gagnés. La sauvegarde est effacée aussitôt : recharger la page ne la recompte pas. */
function compterSucces(victoire: boolean, cause: string | null, dejaGagne = false, etoilesPartie = 0): void {
  if (jeu.succesGagnes) return;
  const profil = PREFS.lire<ProfilSucces>("succes", { compteurs: {}, obtenus: {} });
  const etoiles = PREFS.lire<Record<string, number>>("etoiles", {}), { lunes } = jeu.releves;
  jeu.succesGagnes = decrocher(profil, bilanDesFaits({
    victoire, cause, dejaGagne, mode: jeu.mode ?? "campagne", mission: jeu.mission ?? 1, faits: jeu.faits,
    debut: jeu.debutPartie, jour: horloge.jour - jeu.debutPartie,
    // une lune de sang encore levée à la défaite n'est pas traversée
    lunes: !victoire && luneSangEnCours ? lunes.slice(0, -1) : lunes,
    influence: [jeu.influence.aristocrates, jeu.influence.miliciens, jeu.influence.clerge],
    peurMax: jeu.releves.peurMax, popMax: jeu.releves.popMax, nourriture: jeu.releves.produit.nourriture ?? 0,
    // les morts imposées par un événement ne comptent pas, comme pour les étoiles
    morts: jeu.mortsMission - (jeu.mortsImposes ?? 0), taxes: jeu.impotsLeves ?? 0, combats: jeu.bataille.bandesDetruites, monstres: jeu.bataille.monstresTues ?? 0,
    explorations: jeu.explorations, batiments: jeu.construits, evenements: jeu.evenementsFaits,
    options: jeu.mode === "campagne" ? jeu.optionsChoisies ?? {} : {},
    // D131 : seules les régions fermées ou grisées du chapitre sont hors de portée (les landes cachées au départ comptent)
    regions: map.fiches.filter((f) => !map.fermees.has(f.id) && !map.grises.has(f.id)).map((f) => ({ biome: f.biome, exploree: !map.hidden.has(f.id) })),
    etoiles: MISSIONS.map((m) => etoiles[m.id] ?? 0),
    etoilesPartie, morale: moralite(jeu.choixMoraux),
  }));
  PREFS.ecrire("succes", profil);
  sauver();
}

/** D328 : ce que le jeu branche sur la carte (au démarrage, puis à chaque nouvelle île). */
function brancherCarte(): void {
  map.dessinerTroupes = dessinerTroupes;
  map.placesTroupes = (id) => [0, 1, 2].map((k) => placeSur(id, k));
  map.dessinerMaladie = (g, px, couche) => maladie.dessiner(g, px, couche);
  map.sansNom = (id) => maladie.infectee(id);
  map.ressourceConnue = (r) => {
    const bat = BATIMENT_RESSOURCE[r];
    const ligne = bat && LIGNE_BATIMENT[bat.id];
    return !ligne || !arbre || niveauLigne(arbre.acquis, ligne) >= 1;
  };
}

/**
 * Île d'une partie (campagne 2) : si ce n'est pas celle de la page, on la choisit et la carte se refait en place.
 * D328 (Thomas, 30/12 : le rechargement faisait sauter le plein écran) : plus de location.reload ; la nouvelle carte se
 * charge sous le voile, puis la boucle d'image rappelle charger() dès qu'elle est prête, comme au démarrage.
 */
function changerIle(mode: "campagne" | "libre", mission: number, lancer = false, graine?: number, regent?: RegentId, garde?: { ile?: string }): boolean {
  // D379 : une partie libre peut se jouer sur une île de la campagne 2 ; une partie reprise garde la sienne
  const ile = ileDe(((mode === "libre" ? garde : undefined) ?? scenarioDe(mode, mission, graine) as { ile?: string }).ile);
  if (ile === ILE_ACTIVE) return false;
  if (lancer) {
    effacer();
    localStorage.setItem("dm_lancer", JSON.stringify({ mode, mission, graine, regent }));
  }
  rechargement = true;
  // D328 (Thomas, 30/12 : « C'est absolument nécessaire l'écran de chargement ? ») : plus d'écran ; le menu (ou la
  // dernière image) reste là pendant que la carte se prépare, puis s'efface en fondu ; un petit croissant seulement
  // si l'attente dépasse 1,5 s
  passage = { depuis: performance.now() };
  if (menu?.affiche) menu.garder = true;
  activerIle(ile);
  viderCachesBatiments();
  const ancienne = map;
  map = new AnimatedMap();
  Object.assign(map.options, ancienne.options); // météo, profondeur, WebGL… choisis par le joueur
  map.forcerWebGL = ancienne.forcerWebGL;
  map.reprendreGL(ancienne);
  ancienne.liberer();
  brancherCarte();
  menu?.changerCarte(map);
  atelier?.changerCarte(map);
  centreAuDepart = false;
  jeu = new Jeu(); // comme après un rechargement : rien de l'ancienne partie ne touche la nouvelle carte
  // rechargement reste vrai jusqu'à ce que charger() reprenne la partie sur la nouvelle île
  return true;
}
let rechargement = false;
/** D328 : passage vers la carte d'une autre île en cours (depuis quand, en ms). */
let passage: { depuis: number } | null = null;
/** D328 : petit croissant dans un coin, seulement si la nouvelle carte tarde. */
function signePassage(montrer: boolean): void {
  let el = document.getElementById("dm-passage");
  if (!montrer) { el?.remove(); return; }
  if (el) return;
  el = voileChargement();
  el.id = "dm-passage";
  el.style.cssText = "inset:auto 18px 16px auto;background:none;gap:0;pointer-events:none";
  el.querySelector("p")?.remove();
}

function nouvellePartie(mode?: "campagne" | "libre", mission?: number, graine?: number, regent?: RegentId): void {
  son.muette = false;
  // D118 (Thomas, 2026-12-25 13 h 46 : « cimenter le démarrage et fin de game ») : rien de la fin d'avant ne reste
  menu?.oublierFin();
  // D190 : ni la fenêtre de la partie d'avant (parchemin de lancement, événement), qui cachait la nouvelle
  if (evenement?.ouvert) evenement.fermer();
  localStorage.removeItem("dm_suite");
  fenetresEnAttente.length = 0;
  evtOuverts.clear();
  fenetresOuvertes.length = 0;
  const m = mode ?? jeu.mode ?? "campagne";
  const mis = mission ?? jeu.mission ?? 1;
  // fil MODE LIBRE (2026-12-20) : « Recommencer » rejoue la même graine
  const gr = m === "libre" ? (graine ?? (mode ? undefined : jeu.graine)) : undefined;
  if (changerIle(m, mis, true, gr, regent)) return;
  // D232 : le régent choisi au départ ; « Recommencer » garde celui de la partie d'avant
  const reg: RegentId = regent ?? (mode ? "gouverneur" : jeu.regent ?? "gouverneur");
  jeu = new Jeu();
  jeu.graine = gr;
  jeu.regent = reg;
  Bataille.regent = reg;
  actionsDebut = {}; actionsFin = {};
  journal.vider();
  jeu.mode = m;
  jeu.mission = m === "campagne" ? mis : 1;
  appliquerMission();
  jeu.commencer(m, Date.now() >>> 0, SC.depart);
  jeu.idsObjectifs = OBJECTIFS.map((o) => o.id).join(",");
  if (m === "libre" && jeu.graine) jeu.scenarioLibre = SC;
  // C507 : le metteur en scène bâtit son calendrier une fois, avec la graine de la partie libre, ou celle du scénario de
  // campagne et de sa révision (une mission rejouée garde le même calendrier)
  jeu.graineMetteur = jeu.graine ?? graineTexte(`${SC.id}:${(SC as { revision?: number }).revision ?? 0}`);
  // partie libre : la difficulté vient de la graine (1 + graine % 3 : douce, normale, rude ; fil MODE LIBRE, 2026-12-21)
  jeu.difficulte = m === "libre" && jeu.graine ? ((["douce", "normale", "rude"] as const)[niveauDe(jeu.graine) - 1] ?? "normale") : "normale";
  jeu.classee = false;
  jeu.aidesRecues = [];
  if (SC.metteur) jeu.calendrier = batirCalendrier(jeu.graineMetteur, SC.metteur, reglagesDe(SC.metteur));
  stats.newRun(__ATELIER__ || adminActif()); // D40 : les parties lancées en mode admin comptent comme des essais, pas comme des joueurs
  actualiserReperes();
  statsReleve = -1;
  stats.track("partie_debut", { mode: m, mission: jeu.mission, ...(gr ? { graine: gr } : {}), ...etiquetteJeu() });
  // une partie libre tirée par une graine suit son scénario comme une mission (départ, influence, cases visibles)
  const ecrit = jeu.mode === "campagne" || !!jeu.graine;
  // C335 : la carte dit au jeu ce que contient une case ; le scénario peut couper ou limiter les caisses (champ caisses)
  jeu.infoCase = (t) => ({ ressource: map.fiches[t]?.ressource ?? undefined, biome: map.fiches[t]?.biome });
  jeu.reglageCaisses = m === "campagne" ? (SC as { caisses?: boolean | { ressources?: string[] } }).caisses : undefined;
  astuces.viderNotions();
  rappelHiverAn = -1;
  finDePartie = false;
  victoireA = 0;
  oublierChaos();
  briefingFait = false;
  escouadeChoisie = null;
  dejaSang = false;
  dejaPleinePeur = false;
  sangEnAttente = null;
  horloge.debloquerTout();
  // état de départ (atelier, 2026-12-20) : acquis de base, âges et recherches du scénario (src/data/missions.ts)
  if (arbre) arbre.acquis = new Set(recherchesDepart(SC, jeu.mode, jeu.mission));
  // C342 (Thomas, 2026-12-20 9 h 56) : la recherche en cours et la file ne passent pas d'une partie à l'autre
  if (arbre) { arbre.enCours = null; arbre.file = []; }
  // C315 : cases demandées par âge, réglables par mission (ex. { "3": 5 })
  if (arbre) {
    const ca = (SC as { cases_age?: Record<string, unknown> }).cases_age ?? {};
    arbre.casesAge = Object.fromEntries(Object.entries(ca).filter(([k, v]) => /^\d$/.test(k) && typeof v === "number").map(([k, v]) => [Number(k), v as number]));
    if (jeu.mode !== "campagne") arbre.casesAge = {};
  }
  // C253 : la mission 3 et les suivantes reprennent à l'âge II (la mission 2 s'y termine), sauf si le scénario dit autre chose
  // ÉVÉNEMENTS (2026-12-20) : le Brasero des missions 4 et 5 est désormais dans leur champ recherches_depart
  const ageDep = ageDepart(SC, jeu.mode, jeu.mission);
  jeu.age = Math.max(jeu.age, ageDep);
  // s04 rév. 1 : mission avancée = niveaux de départ des bâtiments de la citadelle, et influence de départ (%)
  const bd = (SC as { base_depart?: Record<string, number> }).base_depart;
  if (ecrit && bd) for (const [k, v] of Object.entries(bd)) if (typeof v === "number" && k in jeu.base) jeu.base[k] = v;
  const idp = (SC as { influence_depart?: { a?: number; m?: number; c?: number } }).influence_depart;
  if (ecrit && idp) {
    if (typeof idp.a === "number") jeu.influence.aristocrates = idp.a;
    if (typeof idp.m === "number") jeu.influence.miliciens = idp.m;
    if (typeof idp.c === "number") jeu.influence.clerge = idp.c;
  }
  // s05 rév. 1 : Peur de départ (la côte a peur)
  const pd = (SC as { peur_depart?: number }).peur_depart;
  if (ecrit && typeof pd === "number") jeu.peur = pd;
  horloge.jour = SC.saisons?.debut_jour ?? 165;
  jeu.debutPartie = horloge.jour;
  dernierJour = horloge.jour;
  maladie.commencer();
  map.reinitialiser(ecrit ? SC.regions_visibles : undefined);
  cleFermees = "\u0000"; // C528 : forcer le premier setFermees, même vide (sinon les verrous de la mission d'avant restent)
  entreesCache.clear();
  majFermees(ecrit);
  poserCitadelle();
  poserCasesDepart();
  poserAvantageDepart();
  radial?.fermer();
  objectif?.reinitialiser();
  centrer();
}

function startMap(): void {
  if (phase === "carte") return;
  phase = "carte";
  arbre = new ArbreTechno(horloge, {
    stocks: () => (jeu.infini ? (Object.fromEntries(STOCKS.map((k) => [k, 9999])) as Record<Stock, number>) : jeu.stocks),
    payer: (p, t) => {
      if (jeu.offert("recherche") && t.ligne !== "age") { jeu.offres!.recherche!--; return true; } // D454 : la Savante
      return jeu.payer(p, "Recherches");
    },
    offerte: (t) => t.ligne !== "age" && jeu.offert("recherche"),
    cases: () => (jeu.infini ? 999 : jeu.casesPossedees),
    maladie: () => !!jeu.maladie,
    gainLigne: (t) => {
      const bat = t.niveau > 1 ? Object.values(BATIMENT_RESSOURCE).find((b) => b.id === LIGNES_ENTIERES[t.ligne]) : undefined;
      return bat ? apercuLigne(jeu, bat, t.niveau) : null;
    },
  });
  arbre.bloquees = jeu.mode === "libre" ? {} : blocagesScenario();
  // l'arbre règle le jeu : passages d'âge (nombre d'escouades, ressources), rang des escouades (Troupes I à III), moulin
  arbre.quandAcquis = (id) => {
    const age = { age2: 2, age3: 3, age4: 4, age5: 5 }[id];
    if (age && age > jeu.age) stats.track("age", { mode: jeu.mode, mission: jeu.mission, age, jour: Math.round(horloge.jour - jeu.debutPartie) });
    if (age && age > jeu.age) envolAge.lancer(jeu, jeu.age, ROMAIN[age]);
    if (age) jeu.age = Math.max(jeu.age, age);
    const rang = { troupes2: 1, troupes3: 2 }[id];
    if (rang) jeu.rangMilitaire = Math.max(jeu.rangMilitaire, rang);
    const moulin = { moulin1: 1, moulin2: 2 }[id];
    if (moulin) jeu.moulin = Math.max(jeu.moulin, moulin);
  };
  menu = new Menu(horloge, map, {
    nouvellePartie,
    // C186 : une partie gagnée ou perdue ne se continue pas
    resume: () => ({ mode: jeu.mode, mission: jeu.mission, date: dateMois(horloge.jour), finie: finDePartie || !!jeu.victoire, suivante: jeu.victoire && jeu.mode === "campagne" ? missionSuivante(jeu.mission) : 0 }),
    sauver,
    statistiques: {
      configure: () => stats.configured(),
      accord: () => stats.consent(),
      aDemander: () => stats.aDemander(),
      choisir: (v: "yes" | "no", texteLu = false) => {
        stats.setConsent(v, texteLu);
        actualiserReperes();
        if (v === "yes") stats.track("accord", {});
      },
      code: () => stats.code(),
    },
    // Bug signalé et avis sur un scénario (Thomas, 2026-12-20 19 h 47) : partent même sans accord pour les statistiques,
    // puisque le joueur les écrit et les envoie lui-même ; la partie (mission, graine, jour) est jointe pour Thomas.
    signaler: {
      possible: () => stats.configured(),
      bug: (texte: string, ou: string) => stats.message("bug", { ...etiquetteJeu(), texte, ou, mode: jeu.mode, mission: jeu.mission, graine: jeu.graine, jour: Math.round(horloge.jour - jeu.debutPartie), age: jeu.age, ecran: Math.round(Math.max(innerWidth, innerHeight)), lang: getLang() }),
      avis: (note: number, texte: string) => stats.message("avis", { ...etiquetteJeu(), note, texte, mode: jeu.mode, mission: jeu.mission, graine: jeu.graine, issue: jeu.victoire ? "victoire" : "defaite" }),
    },
    defaite: (cause) => analyserDefaite(cause, dev.actif("peur") ? jeu.causesPeur() : [], jeu.causesMorts),
    stats: () => ({
      succes: jeu.succesGagnes ?? [],
      place: place(jeu.note, !!jeu.victoire, stats.compare() ? reperes : {}),
      partie: {
        points: courbe(jeu.releves, jeu, horloge.jour - jeu.debutPartie), lunes: jeu.releves.lunes, secondes: jeu.releves.secondes,
        produit: jeu.releves.produit, jours: Math.round(horloge.jour - jeu.debutPartie), terres: jeu.casesPossedees,
        combats: jeu.bataille.combatsOuverts, bandes: jeu.bataille.bandesDetruites, morts: jeu.mortsMission,
        peurMax: Math.max(jeu.releves.peurMax, jeu.peur),
        morale: moralite(jeu.choixMoraux),
        peurActive: dev.actif("peur"), influenceActive: dev.actif("influence"),
        peur: jeu.peur, factions: [jeu.influence.aristocrates, jeu.influence.miliciens, jeu.influence.clerge],
      },
    }),
    qualite: (e) => {
      econome = e;
      Object.assign(map.options, { brouillardVivant: !e, voiles: !e, eclaircies: !e });
      qualite = e ? 9 : 0; perfT = 0; perfN = 0; perfLent = 0;
      resize();
    },
    texte: (k) => { texteK = k; },
    astuces: (oui) => { astuces.actives = oui; },
    toast,
    volumes: () => son.reglerVolumes(),
  });
  radial = new MenuCirculaire(() => (jeu.infini ? (Object.fromEntries(STOCKS.map((k) => [k, 9999])) as Record<Stock, number>) : jeu.stocks));
  radial.centre = centreRoue;
  radial.surFond = (x, y) => {
    if (phase !== "carte" || (atelier && atelier.mode !== "jeu")) return;
    const r = canvas.getBoundingClientRect();
    const [mx, my] = cam.toMap(x - r.left, y - r.top);
    const esc = escouadeA(mx, my);
    if (esc) {
      escouadeChoisie = esc.id;
      map.select(null);
    }
  };
  radial.quandFerme = () => map.select(null);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      map.select(null);
      escouadeChoisie = null;
    }
  });
  factions = new WidgetFactions();
  factions.impots = { cran: () => jeu.impot, changer: (n) => { jeu.impot = n; }, or: (n) => Math.floor((jeu.stocks.population / 5) * IMPOTS[n].or) };
  ressources = new BarreRessources(horloge, etatEco);
  Jeu.quandDepense = (p) => ressources?.depense(p);
  Jeu.horsFrontieres = (t) => map.statuts.get(t) !== "possede";
  suivreAppuis();
  objectif = new WidgetObjectif();
  objectif.titreMission = SC.titre;
  // l'annonce attend que tous les panneaux soient fermés, pas seulement les événements (Thomas, 2026-12-17)
  objectif.bloque = () =>
    !!evenement?.ouvert || !!menu?.ouvert || !!radial?.ouvert ||
    [".evt", ".mnu", ".prm", ".facg", ".arb", ".eco", ".grand", ".objg"].some((q) =>
      Array.from(document.querySelectorAll<HTMLElement>(q)).some((el) => getComputedStyle(el).display !== "none"));
  brancherCarte();
  alerte = new AlerteFamine();
  evenement = new FenetreEvenement(() => jeu.stocks, () => horloge.jour, () => jeu.evenementsFaits.length + 1);
  evenement.envoiPossible = (v) => !!escouadePourEnvoi(v);
  evenement.remedes = () => jeu.maladie?.remedes ?? 0;
  bandeau = new Bandeau(horloge, {
    centrer: centrer,
    arbre: () => arbre?.basculer(cam.rx, cam.ry, cam.rw, cam.rh),
    parametres: () => menu?.ouvrirMenuPartie(),
    defense: () => bandeau?.ouvrirDefense(jeu.age, jeu.rangMilitaire, jeu.escouades.length),
  });
  bandeau.causesPeur = () => {
    const menaces: string[] = [];
    const prod = jeu.production(), conso = jeu.consommation();
    const MANQUE: [Stock, string, string][] = [
      ["nourriture", "Nourriture : réserve vide, la famine fait monter la Peur chaque mois.", "Nourriture : il en manque {n} par mois, réserve vide dans {m} mois."],
      ["bois", "Bois : réserve vide, le froid fait monter la Peur chaque mois.", "Bois : il en manque {n} par mois, réserve vide dans {m} mois."],
    ];
    for (const [k, vide, bientot] of MANQUE) {
      const solde = prod[k] - conso[k];
      if (solde >= 0) continue;
      const mois = Math.max(1, Math.floor(jeu.stocks[k] / -solde));
      menaces.push(jeu.stocks[k] <= 0 ? tr(vide) : tr(bientot).replace("{n}", String(Math.round(-solde))).replace("{m}", String(mois)));
    }
    const im = IMPOTS[jeu.impot];
    if (im.peur > 0) menaces.push(tr("Impôts « {x} » : la Peur monte un peu chaque mois.").replace("{x}", tr(im.nom)));
    const sur = jeu.bataille.bandes.filter((b) => map.statuts.get(b.tuile) === "possede").length;
    if (sur) menaces.push(tr("Bandes ennemies sur vos terres : {n}.").replace("{n}", String(sur)));
    return { menaces, causes: jeu.causesPeur() };
  };
  if (__ATELIER__) atelier = new Atelier(map, cam, horloge, () => jeu, (svg) => bandeau?.choisirPeur(svg));
  menu.ouvrir();
  if (!localStorage.getItem("dm_lancer")) menu.introOuverture(); // C205 : animation d'ouverture, seulement au lancement
}

canvas.addEventListener("pointerdown", () => {
  if (phase === "studio") startMap();
});
window.addEventListener("resize", resize);
resize();
requestAnimationFrame(draw);

/** Accès pour les navigateurs automatisés (socle §4). */
(window as unknown as { darkmoon: object }).darkmoon = {
  /** Fil MODE LIBRE : voisines de chaque case pour le joueur, sans barque (contrôle de src/data/terrains.json). */
  voisinsJoueur: () => map.fiches.map((_, i) => map.voisins(i).sort((x, y) => x - y)),
  /** D211 : rejouer l'animation de l'impôt (essais à l'écran). */
  animerTaxe: (gain: number) => animerTaxe(gain),
  /** D218 : dernière place dessinée d'une bande (essais du robot). */
  traceBande: (id: number) => traceBandes.get(id),
  /** D329 : région regardée par une escouade et prix d'exploration (essais). */
  regard: (tuile: number) => cibleRegard({ tuile }),
  prixDecouverte: (id: number) => prixDecouverte(id),
  /** D211 : rejouer la fête d'un objectif avec un gain d'or (essais à l'écran). */
  feteOr: (n: number) => objectif?.celebrer([{ picto: "or", quantite: n, cible: ressources?.caseDe("or") ?? null }]),
  /**
   * C540 : essai des fronts sans faire tourner le temps : `n` attaques espacées de `pas` jours (foyers mis à jour à
   * chaque fois) ; rend, pour chacune, les foyers de sortie et les secteurs visés. Les bandes créées sont retirées.
   */
  /** C547 : la roue de la case propose-t-elle « Purifier » ? Et purifier (essai). */
  /** C552-C556 : contrôles du lot du 22 décembre. */
  lot552: () => ({
    isolees: casesIsolees(), plafond: plafondCranes(), calme: palierCalme(),
    boosts: map.boosts.map((b) => b.tuile), engagees: jeu.escouades.filter((e) => escouadeEngagee(e)).map((e) => e.id),
    soutiens: jeu.bataille.soutiens.map((x) => ({ ...x })),
    revendiquer: (id: number) => choixRevendiquer(id).bloque ?? null,
    sources: sourcesFoyers(),
  }),
  peutPurifier: (id: number) => !!choixPurifier(id),
  purifier: (id: number) => purifier(id),
  purifierSol: (id: number) => purifierSol(id),
  foyers: () => jeu.foyers,
  /** C540 : cases du bord qu'une bande née sur `depart` peut atteindre à pied (essai des foyers candidats). */
  frontsDepuis: (depart: number) => casesFront(depart).filter((c) => Number.isFinite(c.pas)).map((c) => [c.id, c.secteur, c.pas]),
  essaiFoyers: (n = 15, pas = 40) => {
    const B = jeu.bataille, j0 = horloge.jour, res: { jour: number; sorties: number[]; cibles: number[]; secteurs: number[] }[] = [];
    for (let i = 0; i < n; i++) {
      horloge.jour = j0 + i * pas;
      const lune = i % 5 === 4;
      const v = vagueFoyers("morts", () => 2, lune ? 3 : 1, lune);
      const cit = map.fiches[map.citadelle];
      res.push({ jour: horloge.jour, sorties: v.map((b) => b.tuile), cibles: v.map((b) => b.cible ?? -1), secteurs: v.map((b) => (b.cible !== undefined ? secteur(cit.x, cit.y, map.fiches[b.cible].x, map.fiches[b.cible].y) : -1)) });
      B.bandes = B.bandes.filter((b) => !v.includes(b));
    }
    horloge.jour = j0;
    return { foyers: jeu.foyers, res, fronts: (jeu.foyers ?? []).map((f) => casesFront(f.tuile).map((c) => [c.id, c.secteur, c.pas])) };
  },
  bandes: () => jeu.bataille,
  revelerParGain: (id: number) => revelerParGain(id),
  son: () => son,
  tap: (x: number, y: number) => jeuTap(x, y),
  choisirEscouade: (id: number) => { escouadeChoisie = id; },
  /** D460 : régions qui montrent « Attaque surprise ! » (captures). */
  surprises: () => surprisesVues,
  // essais : ouvrir une fenêtre d'explication du scénario (C446)
  /** C464 : temps moyen d'un dessin complet de la carte, en ms, sans et avec WebGL (même image, carte graphique attendue). */
  mesureCarte: (n = 30) => mesureCarte(n),
  /** C507 : calendrier du metteur et fenêtres ouvertes depuis le chargement de la page. */
  calendrier: () => jeu.calendrier,
  fenetres: () => fenetresOuvertes.slice(),
  /** C504 : état de chaque bande pour le débogage (atelier, essais) : repos, annonce, marche, combat, sommeil. */
  /** D156 : bandes que l'objectif en cours demande d'abattre. */
  visees: () => [...bandesVisees()],
  mesureEnCours: () => mesureEnCours(),
  dispoBandes: () => dispoBandes.liste.map((d) => ({ id: d.b.id, x: Math.round(d.x), y: Math.round(d.y), ombre: d.ombre, nuage: d.nuage })),
  /** C550 : bandes dont la flèche d'annonce est dessinée. */
  annoncesBandes: () => dispoBandes.annonces.map((a) => ({ id: a.b.id, de: a.b.tuile, vers: a.b.vers })),
  etatBandes: () => jeu.bataille.bandes.map((b) => ({
    id: b.id, famille: b.famille, tuile: b.tuile, vers: b.vers, ordre: b.ordre, but: b.but,
    etat: jeu.bataille.combatSur(b.tuile) && b.vers === undefined ? "combat" : b.dort ? "sommeil" : b.vers === undefined ? (b.corrompt ? "annexion" : "repos") : horloge.jour < (b.depart ?? 0) ? "annonce" : "marche",
    joursRestants: b.vers === undefined ? 0 : Math.max(0, Math.round(((b.arrivee ?? horloge.jour) - horloge.jour) * 10) / 10),
  })),
  /** C474 : lance tout de suite une attaque à torches écrite du scénario (essai de la mission 5). */
  /** D308 : jouer l'animation d'une région qu'on brûle (essais à l'écran ; le jeu l'appelle depuis la maladie). */
  brulerEssai: (id: number) => incendierRegion(id),
  /** D318 : routes du réseau de la carte et présence de routes peintes dans le sol (contrôle des routes). */
  routesCarte: () => ({ routes: ROUTES, peintes: ROUTES_PEINTES }),
  lancerIncendie: (id: string) => {
    const a = (SC.attaques ?? []).find((x) => x.id === id);
    if (a) { jeu.attaquesEcrites[a.id] = -1; lancerIncendie(a as unknown as AttaqueIncendie); }
    return jeu.incendieVise ?? null;
  },
  /** C473 : escouade sous un point de la carte (essais de la zone de toucher). */
  escouadeA: (x: number, y: number) => escouadeA(x, y)?.id ?? null,
  /** C471 : cases qu'on ne peut plus atteindre (explorer ou revendiquer) depuis la citadelle, sans barque puis avec. */
  coupees: () => {
    const tour = (b: boolean) => {
      const av = map.barques; map.barques = b;
      const vu = new Set([map.citadelle]), file = [map.citadelle];
      while (file.length) { const a = file.shift()!; for (const f of map.fiches) if (!vu.has(f.id) && !map.fermees.has(f.id) && map.accesVers(f.id).includes(a)) { vu.add(f.id); if (!map.caseDEau(f.id)) file.push(f.id); } }
      map.barques = av;
      return map.fiches.filter((f) => !vu.has(f.id) && !map.fermees.has(f.id)).map((f) => f.id);
    };
    return { sans: tour(false), avec: tour(true) };
  },
  /** C470 : point de la flèche d'une bande entre deux cases (essai). */
  frontiere: (a: number, b: number) => {
    const [x0, y0] = map.terreProche(map.fiches[a].x + 22, map.fiches[a].y, a), [x1, y1] = map.terreProche(map.fiches[b].x + 22, map.fiches[b].y, b);
    return frontiereAnnonce(a, b, map.chemin(x0, y0, x1, y1, a, b));
  },
  fenetre: (f: (typeof fenetresEnAttente)[number]) => { fenetresEnAttente.push(f); },
  /** C467 : robot d'essai, lance (ou met en file) une recherche par son id (ex. « troupes2 »). */
  rechercher: (id: string) => { const t = TECHNOS.find((x) => x.id === id); return !!t && !!arbre && (arbre.lancer(t) || arbre.mettreEnFile(t)); },
  controleActions: () => controleActions(),
  releves: () => ({ debut: actionsDebut, fin: actionsFin }),
  positionsEscouades: () => [...positions().entries()],
  game: () => game,
  reset: (seed: number) => {
    game = newGame(seed);
  },
  map: () => map,
  camera: () => cam,
  horloge: () => horloge,
  eclaireur: (k: string) => envoyerEclaireur(k),
  cibleEclaireur: (k: string) => cibleEclaireur(k),
  cam: () => cam,
  menu: () => menu,
  arbre: () => arbre,
  noireEssai: (v: boolean) => { noireEssai = v; },
  nuitEssai: (v: number | null) => { nuitEssai = v; },
  /** D366 : essai des façons de naviguer des barques (va_et_vient, ponton, filet_a_deux, mouillage). */
  barques: (s: SchemaBarques) => { BARQUES_PECHE.schema = s; },
  /** D366 : contrôle des barques (schéma ponton) sur toutes les régions de pêche de la carte, au niveau n. */
  // bâtiments : ceux des lacs au niveau n, et ceux des régions voisines au niveau III (le plus grand), dessins chargés d'abord
  controleBarques: (n: number) => {
    const lacs = map.fiches.filter((f) => f.ressource === "peche");
    const noms = [...new Set(lacs.flatMap((f) => [peintureCase(f.id, n), ...map.voisins(f.id).map((v) => peintureCase(v, 3))]).filter((x): x is string => !!x))];
    const surPeint = (x: number, y: number) => noms.some((nom) => peintEn(nom, x, y));
    if (lacs.some((f) => noms.some((nom) => peintEn(nom, f.x, f.y) === undefined))) return [{ id: -1, t: 0, quoi: "info : dessins pas encore chargés, relancer" }, ...noms.filter((nom) => lacs.some((f) => peintEn(nom, f.x, f.y) === undefined)).map((nom) => ({ id: -1, t: 0, quoi: nom }))];
    oublierBarques(); signatureBarques = ""; // le contrôle a ses propres bâtiments : le jeu refera ses trajets
    return controleBarques(lacs.map((f) => ({ id: f.id, niveau: n, x: f.x, y: f.y, port: portPecheurs(f.id) })),
      (id, x, y) => map.surEau(x, y) && (id < 0 || map.regionAt(x, y) === id) && !map.sousPont(x, y) && !surPeint(x, y), map.largeurCase(), (x, y) => map.sousPont(x, y) || surPeint(x, y));
  },
  /** D382 : allume l'essai des petits feux de Peur (vidéo pour Thomas). */
  feuxPeur: (oui: boolean) => { FEUX_PEUR.actif = oui; },
  /** D397 : régions dont aucune place de lieu n'évite les trois niveaux du bâtiment peint (contrôle). */
  controleLieux: () => controleLieux(map, map.fiches.map((_, i) => i).filter((i) => !!peintureCase(i, 1))),
  fleche: () => [flecheDbg, cartesDbg],
  centrer,
  jeu: () => jeu,
  escouadeChoisie: () => escouadeChoisie,
  /** Ouvre une fiche pour vérifier sa mise en page (tests). */
  fiche: (id: string) => {
    const e = [...SC.evenements, ...(SC.lunes_sang ?? []), ...EV_INFLUENCE.map((x) => evInfluence(x.id)!), EV_GATEE].find((x) => x.id === id);
    if (e) evenement?.ouvrir(e, e.ty === "L" ? `${tr("Lune de sang")}` : "", () => undefined);
  },
  astuces: () => astuces,
  /** Audit 23/12 : ouvre un événement obligatoire comme le jeu (tests du rechargement). */
  evenementForce: (id: string) => lancerEvenement(id, "", undefined, true),
  /** Applique une option d'événement (tests). */
  option: (id: string, i: number) => {
    const e = SC.evenements.find((x) => x.id === id);
    if (e) appliquerOption(e, i);
  },
  objectifs: () => OBJECTIFS.map((o) => o.titre),
  /** Ouvre la roue d'une case au centre de l'écran (tests). */
  roue: (id: number) => {
    map.selected = id;
    if (radial) radial.source = () => (map.selected === id ? choixPour(id) : []);
    radial?.ouvrir(cam.rx + cam.rw / 2, cam.ry + cam.rh / 2, choixPour(id), cam.rx, cam.ry, cam.rw, cam.rh);
  },
  /** Prise en main (tests) : lancer une mission, lire l'état d'un élément. */
  mission: (mode: "campagne" | "libre", n: number, graine?: number, regent?: RegentId) => nouvellePartie(mode, n, graine, regent),
  /** D237 (essai) : la Fossoyeuse relève une escouade de morts tout de suite ; rend son id, ou null. */
  releverMorts: (): number | null => {
    jeu.regent = "fossoyeuse";
    const avant = jeu.escouades.length;
    for (let i = 0; i < 60 && jeu.escouades.length === avant; i++) regentApresVictoire(0);
    return jeu.escouades.length > avant ? jeu.escouades[jeu.escouades.length - 1].id : null;
  },
  relevesMorts: () => [...releves.keys()],
  dev: (el: string) => dev.etat(el),
  sc: () => SC.id,
  /** D233 : le mal des ardents (essais et robot). */
  maladie: () => maladie,
  scenarioComplet: () => SC,
  evenement: () => evenement,
};


