// Construit le jeu. Sans option : demo/index.html (un seul fichier). Avec --tests : dist/tests.cjs.
// Avec --robot : dist/robot/, le même jeu avec le robot d'essai branché dedans (scripts/robot/, jamais publié).
import { build } from "esbuild";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { brancherRobot } from "./robot/brancher.mjs";

/** C571 : métadonnées des bâtiments peints, avec les ruines (ruines.json → « <image>_ruine », sans lumières, avec fumées). */
function metaBatiments(dossier) {
  const meta = JSON.parse(readFileSync(dossier + "batiments.json", "utf8"));
  if (existsSync(dossier + "ruines.json")) {
    for (const [k, r] of Object.entries(JSON.parse(readFileSync(dossier + "ruines.json", "utf8")))) {
      if (existsSync(`${dossier}${k}_ruine.webp`)) meta.images[`${k}_ruine`] = { x: r.x, y: r.y, w: r.w, h: r.h, lumieres: [], fumees: r.fumees ?? [] };
    }
  }
  return meta;
}

const ROBOT = process.argv.includes("--robot");
const SORTIE = ROBOT ? "dist/robot" : "demo";

if (process.argv.includes("--tests")) {
  await build({ entryPoints: ["tests/sim.test.ts"], bundle: true, platform: "node", format: "cjs", outfile: "dist/tests.cjs", logLevel: "warning" });
} else {
  // C426 (audit G1, Thomas 2026-12-20 22 h 40 : « sortir les images de la page ») : chaque image est écrite dans
  // demo/img/, sous un nom qui porte son empreinte (jamais deux versions sous le même nom : l'appli peut la garder en
  // cache sans risque), et la page ne garde que son adresse. Les très petites images restent collées dans la page.
  rmSync(`${SORTIE}/img`, { recursive: true, force: true });
  mkdirSync(`${SORTIE}/img`, { recursive: true });
  const images = new Map();
  const uri = (f, mime) => {
    const b = readFileSync(f);
    if (b.length < 6000) return `data:${mime};base64,${b.toString("base64")}`;
    const deja = images.get(f);
    if (deja) return deja;
    const ext = f.slice(f.lastIndexOf("."));
    const nom = `${f.replace(/^art\//, "").replace(/\.[a-z0-9]+$/i, "").replace(/[^a-zA-Z0-9_-]+/g, "_")}.${createHash("sha1").update(b).digest("hex").slice(0, 8)}${ext}`;
    writeFileSync(`${SORTIE}/img/${nom}`, b);
    images.set(f, `img/${nom}`);
    return `img/${nom}`;
  };
  const studio = uri("art/logo_studio.png", "image/png");
  const variationsCarte = () => {
    const cartes = JSON.parse(readFileSync("src/data/cartes.json", "utf8"));
    const base = JSON.parse(readFileSync("art/export/regions.json", "utf8"));
    const out = {};
    for (const [carte, c] of Object.entries(cartes)) {
      if (carte.startsWith("_")) continue;
      for (const [num, v] of Object.entries(c.variations)) {
        const d = `art/export/cartes/${carte}_${num}/`;
        if (!v.missions.some((m) => existsSync(`src/data/scenarios/s${String(m).padStart(2, "0")}.ts`)) || !existsSync(d + "regions.json")) continue;
        const fiches = JSON.parse(readFileSync(d + "regions.json", "utf8"));
        const meta = existsSync(d + "batiments/batiments.json") ? metaBatiments(d + "batiments/") : { images: {} };
        out[`${carte}_${num}`] = {
          fiches,
          sols: Object.fromEntries(["printemps", "ete", "automne", "hiver"].map((k) => [k, uri(`${d}carte_sol_${k}.webp`, "image/webp")])),
          canopee: uri(d + "canopee.png", "image/png"),
          changees: fiches.filter((f, i) => f.ressource !== base[i].ressource).map((f) => f.id),
          batiments: { meta: { images: meta.images }, images: Object.fromEntries(Object.keys(meta.images).map((k) => [k, uri(`${d}batiments/${k}.webp`, "image/webp")])) },
          routesGroupes: existsSync(d + "routes_groupes.json") ? JSON.parse(readFileSync(d + "routes_groupes.json", "utf8")) : {},
          ...(existsSync(d + "carte_eau.png") ? { eau: uri(d + "carte_eau.png", "image/png") } : {}),
          ...(existsSync(d + "carte_glace.png") ? { glace: uri(d + "carte_glace.png", "image/png") } : {}),
          ...(existsSync(d + "ponts.json") ? { ponts: JSON.parse(readFileSync(d + "ponts.json", "utf8")) } : {}),
        };
      }
    }
    return out;
  };
  // îles de la campagne 2 (D233) : embarquées partout, sauf dans la démo Claude en paquets (DM_PAQUETS), où il faut --c2.
  // Ce que l'île n'a pas encore reprend ce qu'elle a : sol d'été pour les autres saisons, eau pour la glace.
  const iles = () => {
    const racine = "art/export/iles/";
    if ((process.env.DM_PAQUETS && !process.argv.includes("--c2")) || !existsSync(racine)) return {};
    const lire = (f, defaut) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : defaut);
    const vide = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    return Object.fromEntries(readdirSync(racine).filter((k) => existsSync(`${racine}${k}/regions.json`)).map((k) => {
      const d = `${racine}${k}/`;
      const meta = existsSync(d + "batiments/batiments.json") ? metaBatiments(d + "batiments/") : null, bat = meta?.images;
      return [k, {
        fiches: lire(d + "regions.json"), regions: uri(d + "regions.png", "image/png"), eau: uri(d + "carte_eau.png", "image/png"),
        glace: uri(existsSync(d + "carte_glace.png") ? d + "carte_glace.png" : d + "carte_eau.png", "image/png"),
        sols: Object.fromEntries(["printemps", "ete", "automne", "hiver"].map((s) => [s, uri(existsSync(`${d}carte_sol_${s}.webp`) ? `${d}carte_sol_${s}.webp` : `${d}carte_sol_ete.webp`, "image/webp")])),
        canopee: existsSync(d + "canopee.png") ? uri(d + "canopee.png", "image/png") : vide,
        ponts: lire(d + "ponts.json", []), routes: ((r) => r.routes ?? r)(lire(d + "routes.json", [])), routesGroupes: lire(d + "routes_groupes.json", {}),
        // D318 : une carte sans routes peintes dans ses sols (pas de routes_peintes.json) laisse le jeu dessiner toutes les routes
        routesPeintes: existsSync(d + "routes_peintes.json"),
        ...(bat ? { batiments: { citadelle: meta.citadelle, images: bat, src: Object.fromEntries(Object.keys(bat).map((n) => [n, uri(`${d}batiments/${n}.webp`, "image/webp")])) } } : {}),
      }];
    }));
  };
  const result = await build({
    entryPoints: ["src/main.ts"],
    plugins: ROBOT ? [brancherRobot] : [],
    bundle: true,
    format: "iife",
    target: "es2020",
    write: false,
    minify: process.env.NOMIN ? false : true,
    define: {
      __STUDIO__: JSON.stringify(studio),
      __PUBLIC__: process.argv.includes("--public") ? "true" : "false",
      // atelier retiré de la démo (Thomas, 2026-12-18, C148) : seulement avec --atelier
      __ATELIER__: process.argv.includes("--atelier") && !process.argv.includes("--public") ? "true" : "false",
      // lune couronnée du menu principal (icône D1, fil REFONTE DES MENUS, 2026-12-18)
      __PIERRE_VEINES__: JSON.stringify(`data:image/webp;base64,${readFileSync("art/export/habillage/pierre_veines.webp").toString("base64")}`),
      __LUNE_COURONNE__: JSON.stringify(uri("art/export/menu/lune_couronne.webp", "image/webp")),
      __DECORS_PACKS__: JSON.stringify(Object.fromEntries(["cendre", "tourbe", "bruyere", "marais"].map((n) => [n, uri(`art/export/menu/boutique/decor_${n}.jpg`, "image/jpeg")]))),
      // D211 : pièce d'or qui tourne (16 images d'un tour, fil PICTOS)
      __PIECE_OR__: JSON.stringify(uri("art/export/outils/piece_or_tour.webp", "image/webp")),
      __VERSION__: JSON.stringify(JSON.parse(readFileSync("package.json", "utf8")).version),
      // Calques de la carte (art/carte_v15.py) : un sol par saison, eau, glace, régions, nuages, fiches des régions.
      __SOLS__: JSON.stringify(Object.fromEntries(["printemps", "ete", "automne", "hiver"].map((k) => [k, uri(`art/export/carte_sol_${k}.webp`, "image/webp")]))),
      __GLACE__: JSON.stringify(uri("art/export/carte_glace.png", "image/png")),
      __EAU__: JSON.stringify(uri("art/export/carte_eau.png", "image/png")),
      __REGIONS__: JSON.stringify(uri("art/export/regions.png", "image/png")),
      __NUAGES_TEX__: JSON.stringify(uri("art/export/nuages_texture.webp", "image/webp")),
      __NUAGES_BRUIT__: JSON.stringify(uri("art/export/nuages_bruit.png", "image/png")),
      __FICHES__: readFileSync("art/export/regions.json", "utf8"),
      __PONTS__: readFileSync("art/export/ponts.json", "utf8"),
      __ROUTES__: readFileSync("art/export/routes.json", "utf8"),
      __ROUTES_GROUPES__: readFileSync("art/export/routes_groupes.json", "utf8"),
      __CANOPEE__: JSON.stringify(uri("art/export/canopee.png", "image/png")),
      // variations de carte (fil CARTE) : seulement celles d'une mission qui existe dans le jeu (src/data/scenarios/s0N.ts)
      __CARTES__: JSON.stringify(variationsCarte()),
      __ILES__: JSON.stringify(iles()),
      // menus « Registre du greffier » (choix de Thomas, 2026-12-17) : polices embarquées (OFL, art/polices) et vignette sépia
      // carte des missions de la campagne (refonte des menus, maquettes v5 validées par Thomas le 2026-12-18) : une image
      // par avancement (k missions gagnées), art/menus/carte_camp.py
      __CAMPAGNE__: JSON.stringify([0, 1, 2, 3, 4, 5].map((k) => uri(`art/menus/camp_${k}.webp`, "image/webp"))),
      // campagne 2 (D297) : carte dessinée et zones des dix chapitres, art/menus/carte_menu_c2.py
      __CAMPAGNE2__: JSON.stringify({ image: uri("art/menus/camp2.webp", "image/webp"), zones: JSON.parse(readFileSync("art/menus/camp2_zones.json", "utf8")) }),
      // contours des régions de mission (fil CARTE) : le liseré doré suit la mission choisie
      __CAMPAGNE_ZONES__: readFileSync("art/menus/camp_zones.json", "utf8"),
      // carte de la région des parties du jour du mode libre (maquette v8, Thomas, 2026-12-21 ; art/menus/libre_region.py)
      // succès : une image par succès (fil « Concevoir les succès du jeu »)
      __SUCCES__: JSON.stringify(Object.fromEntries(readdirSync("art/succes").filter((f) => f.endsWith(".webp")).map((f) => [f.slice(0, -5), uri(`art/succes/${f}`, "image/webp")]))),
      // variateurs des parties libres (D12) : un picto par règle, id → image
      __CHARRETTE__: JSON.stringify(uri("art/export/escorte/charrette.webp", "image/webp")),
      __VARIATEURS__: JSON.stringify(Object.fromEntries(readdirSync("art/export/variateurs").filter((f) => f.endsWith(".webp")).map((f) => [f.slice(0, -5), uri(`art/export/variateurs/${f}`, "image/webp")]))),
      __LIBRE_REGION__: JSON.stringify(uri("art/menus/libre_region.webp", "image/webp")),
      __POLICES__: JSON.stringify(Object.fromEntries(["fell", "fell_it", "fell_sc", "cormorant_600"].map((k) => [k, uri(`art/polices/${k}.woff2`, "font/woff2")]))),
      // gravures à l'encre des parchemins d'événement (fil événements, révision 8 ; art/gravures/index.json : id → image)
      // illustrations des 24 fiches du scénario 1 validées par Thomas (2026-12-17 20 h 29), encre seule en multiply
      __GRAVURES__: JSON.stringify({ ix: JSON.parse(readFileSync("art/gravures/index.json", "utf8")), im: Object.fromEntries([...new Set(Object.values(JSON.parse(readFileSync("art/gravures/index.json", "utf8"))))].map((k) => [k, uri(`art/gravures/${k}.webp`, "image/webp")])) }),
      // pictos « Contour » des ressources (fil assets, choisis par Thomas le 2026-12-16), 64 et 128 px
      // bâtiments peints (art/batiments/exporter.py, orientation A validée par Thomas le 2026-12-16)
      // C571 : ruines des bâtiments détruits (fil BÂTIMENTS, validées par Thomas le 2026-12-22 11 h 53) : caseR_N_ruine
      __BATIMENTS__: JSON.stringify((() => { const meta = metaBatiments("art/export/batiments/"); return { meta, images: Object.fromEntries(Object.keys(meta.images).map((k) => [k, uri(`art/export/batiments/${k}.webp`, "image/webp")])) }; })()),
      // escouades sur la carte (art/escouades/escouades.py, dessin validé par Thomas le 2026-12-16) : 3 rangs × 6 images
      __ESCOUADES__: JSON.stringify({ meta: JSON.parse(readFileSync("art/export/escouades/escouades.json", "utf8")), images: Object.fromEntries([1, 2, 3].map((r) => [r, [0, 1, 2, 3, 4, 5].map((k) => uri(`art/export/escouades/rang${r}_${k}.webp`, "image/webp"))])), morts: Object.fromEntries([1, 2, 3].map((r) => [r, [0, 1, 2, 3, 4, 5].map((k) => uri(`art/export/escouades/morts_${r}_${k}.webp`, "image/webp"))])) }),
      // combat : un homme par type et les porteurs (fil troupes, art/troupes/exporter.py)
      __TROUPES__: (() => { const meta = JSON.parse(readFileSync("art/export/troupes/troupes.json", "utf8")); const om = JSON.parse(readFileSync("art/export/troupes/orient/orient.json", "utf8")); const orient = { meta: om, images: Object.fromEntries(Object.keys(om.types).map((n) => [n, uri(`art/export/troupes/orient/${n}.webp`, "image/webp")])) }; return JSON.stringify({ meta, images: Object.fromEntries(Object.keys(meta.images).map((n) => [n, uri(`art/export/troupes/${n}.webp`, "image/webp")])), orient }); })(),
      // brasero des cases (fil BÂTIMENTS, s03 rév. 14) : 4 saisons + flamme en 12 images
      __HERBORISTERIE__: JSON.stringify({ meta: JSON.parse(readFileSync("art/export/herboristerie/herboristerie.json", "utf8")), images: Object.fromEntries(["ete", "automne", "hiver", "printemps", "lueur"].map((k) => [k, uri(`art/export/herboristerie/herboristerie_${k}.webp`, "image/webp")])) }),
      __BRASERO__: JSON.stringify({ meta: JSON.parse(readFileSync("art/export/brasero/brasero.json", "utf8")), saisons: Object.fromEntries(["ete", "automne", "hiver", "printemps"].map((k) => [k, uri(`art/export/brasero/brasero_${k}.webp`, "image/webp")])), poste: Object.fromEntries(["ete", "automne", "hiver", "printemps", "fenetres"].map((k) => [k, uri(`art/export/brasero/poste_${k}.webp`, "image/webp")])) }),
      // lieux des parties libres (fil BÂTIMENTS, 2026-12-22) : un dessin par lieu et par état, lumières de nuit à part
      __LIEUX_LIBRES__: JSON.stringify(Object.fromEntries(readdirSync("art/export/lieux_libres").filter((f) => f.endsWith(".webp")).map((f) => [f.slice(0, -5), uri(`art/export/lieux_libres/${f}`, "image/webp")]))),
      __PICTOS_VERRE__: JSON.stringify({
        ...Object.fromEntries(["nourriture", "elevage", "peche", "bois", "briques", "pierre", "fer", "forge", "population", "or", "friche"].map((k) => [k, { 64: uri(`art/export/pictos_verre/${k}_64.webp`, "image/webp"), 128: uri(`art/export/pictos_verre/${k}_128.webp`, "image/webp") }])),
        loupe: { 64: uri("art/export/outils/loupe_64.webp", "image/webp"), 128: uri("art/export/outils/loupe_128.webp", "image/webp") },
        longuevue: { 64: uri("art/export/outils/longuevue_verre_64.webp", "image/webp"), 128: uri("art/export/outils/longuevue_verre_128.webp", "image/webp") },
        // case revendiquée R2 et pile de caisses K4 (Thomas, 2026-12-19 12 h 01, fil PICTOS)
        revendiquee: { 64: uri("art/export/outils/revendiquee_verre_64.webp", "image/webp"), 128: uri("art/export/outils/revendiquee_verre_128.webp", "image/webp") },
        caisses3: { 64: uri("art/export/outils/caisses3_64.webp", "image/webp"), 128: uri("art/export/outils/caisses3_128.webp", "image/webp") },
        // marteau et ciseau croisés, techno Deuxième artisan (Thomas, 2026-12-19 17 h 22, fil PICTOS)
        artisan: { 64: uri("art/export/outils/artisan_verre_64.webp", "image/webp"), 128: uri("art/export/outils/artisan_verre_128.webp", "image/webp") },
        // D283 : Maîtres artisans, picto M2 choisi par Thomas (2026-12-29 15 h 40, fil PICTOS)
        maitres_artisans: { 64: uri("art/export/outils/maitres_artisans_verre_64.webp", "image/webp"), 128: uri("art/export/outils/maitres_artisans_verre_128.webp", "image/webp") },
        pisteur: { 64: uri("art/export/outils/pisteur_verre_64.webp", "image/webp"), 128: uri("art/export/outils/pisteur_verre_128.webp", "image/webp") },
        // feu de broussailles (I3) et mains jointes de Purifier (Thomas, 2026-12-22 10 h 23 et 10 h 35, fil PICTOS)
        incendie: { 64: uri("art/export/outils/incendie_verre_64.webp", "image/webp"), 128: uri("art/export/outils/incendie_verre_128.webp", "image/webp") },
        // D313 : flacon carré à étiquette (R4, Thomas, 2026-12-30, fil PICTOS)
        remede: { 64: uri("art/export/remede/remede_verre_64.webp", "image/webp"), 128: uri("art/export/remede/remede_verre_128.webp", "image/webp") },
        reparer: { 64: uri("art/export/outils/reparer_verre_64.webp", "image/webp"), 128: uri("art/export/outils/reparer_verre_128.webp", "image/webp") },
        purifier: { 64: uri("art/export/outils/purifier_verre_64.webp", "image/webp"), 128: uri("art/export/outils/purifier_verre_128.webp", "image/webp") },
        // D14 : porte-voix de « Provoquer » (Thomas, 2026-12-24 12 h 02, fil PICTOS)
        porte_voix: { 64: uri("art/export/outils/porte_voix_verre_64.webp", "image/webp"), 128: uri("art/export/outils/porte_voix_verre_128.webp", "image/webp") },
      }),
      // pictos de l'onglet Militaire de l'arbre (fil assets, validés par Thomas le 2026-12-16)
      __PICTOS_TECHNOS__: JSON.stringify(Object.fromEntries(["milice", "soldats", "chevaliers", "armes1", "armes2", "armes3", "torches", "braseros", "palissade", "remparts", "barques", "incendie", "purifier", "tour", ...["age1", "age2", "age3", "age4", "age5", "moulin", "champs", "elevage", "peche", "bucheron", "argiliere", "taille", "mine"].map((k) => `t_${k}`)].map((k) => [k, { 64: uri(`art/export/technos/${k}_64.webp`, "image/webp"), 128: uri(`art/export/technos/${k}_128.webp`, "image/webp") }]))),
      __PICTOS_COULEUR__: JSON.stringify({
        ...Object.fromEntries(["nourriture", "elevage", "peche", "bois", "briques", "pierre", "fer", "forge", "population", "population_g", "population_s", "or", "friche"].map((k) => [k, { 64: uri(`art/export/pictos_couleur/${k}_64.webp`, "image/webp"), 128: uri(`art/export/pictos_couleur/${k}_128.webp`, "image/webp") }])),
        // pastilles de la roue choisies par Thomas le 2026-12-18 (Stockage s2, Maisons m1)
        ...Object.fromEntries(["caisse", "maison"].map((k) => [k, { 64: uri(`art/export/pastilles/${k}_64.webp`, "image/webp"), 128: uri(`art/export/pastilles/${k}_128.webp`, "image/webp") }])),
        // loupe O7 et longue-vue LV1 validées par Thomas le 2026-12-18 à 22 h 12 (fil PICTOS)
        loupe: { 64: uri("art/export/outils/loupe_64.webp", "image/webp"), 128: uri("art/export/outils/loupe_128.webp", "image/webp") },
        longuevue: { 64: uri("art/export/outils/longuevue_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/longuevue_couleur_128.webp", "image/webp") },
        // case revendiquée R2 et pile de caisses K4 (Thomas, 2026-12-19 12 h 01, fil PICTOS)
        revendiquee: { 64: uri("art/export/outils/revendiquee_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/revendiquee_couleur_128.webp", "image/webp") },
        caisses3: { 64: uri("art/export/outils/caisses3_64.webp", "image/webp"), 128: uri("art/export/outils/caisses3_128.webp", "image/webp") },
        // stèle ronde M3 dans le losange des morts (Thomas, 2026-12-19 14 h, fil PICTOS)
        tombe: { 64: uri("art/export/outils/tombe_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/tombe_couleur_128.webp", "image/webp") },
        malade: { 64: uri("art/export/outils/malade_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/malade_couleur_128.webp", "image/webp") },
        // D372 : flocon 3D des widgets quand une réserve ne tiendra pas l'hiver (A, Thomas, 2026-12-31, fil PICTOS)
        flocon_hiver: { 64: uri("art/export/outils/flocon_hiver_64.webp", "image/webp"), 128: uri("art/export/outils/flocon_hiver_128.webp", "image/webp") },
        // D373 : charrette à bras des habitants qui fuient (G1, Thomas, 2026-12-31, fil PICTOS)
        fuite: { 64: uri("art/export/outils/fuite_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/fuite_couleur_128.webp", "image/webp") },
        // D200 : marteau de « Réparer », et ressources abîmées (une flèche) ou en ruine (deux flèches), choisis par Thomas le 2026-12-27
        // D313 : flacon carré à étiquette (R4, Thomas, 2026-12-30, fil PICTOS)
        remede: { 64: uri("art/export/remede/remede_couleur_64.webp", "image/webp"), 128: uri("art/export/remede/remede_couleur_128.webp", "image/webp") },
        reparer: { 64: uri("art/export/outils/reparer_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/reparer_couleur_128.webp", "image/webp") },
        ...Object.fromEntries(["abimee", "ruine"].flatMap((e) => ["nourriture", "elevage", "peche", "bois", "briques", "pierre", "fer"].map((r) => [`${e}_${r}`, { 64: uri(`art/export/production/${e}_${r}_64.webp`, "image/webp"), 128: uri(`art/export/production/${e}_${r}_128.webp`, "image/webp") }]))),
        artisan: { 64: uri("art/export/outils/artisan_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/artisan_couleur_128.webp", "image/webp") },
        maitres_artisans: { 64: uri("art/export/outils/maitres_artisans_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/maitres_artisans_couleur_128.webp", "image/webp") },
        pisteur: { 64: uri("art/export/outils/pisteur_couleur_64.webp", "image/webp"), 128: uri("art/export/outils/pisteur_couleur_128.webp", "image/webp") },
      }),
      __PICTOS_CONTOUR__: JSON.stringify(Object.fromEntries(["nourriture", "elevage", "peche", "bois", "briques", "pierre", "fer", "forge"].map((k) => [k, { 64: uri(`art/export/pictos/${k}_64.webp`, "image/webp"), 128: uri(`art/export/pictos/${k}_128.webp`, "image/webp") }]))),
    },
    logLevel: "warning",
  });
  const js = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
  // Version publique (--public) : appli installable (pwa/ : manifeste, icônes, copie hors ligne), publiée sur GitHub Pages.
  const versionPublique = JSON.parse(readFileSync("package.json", "utf8")).version;
  const pwa = process.argv.includes("--public")
    ? `<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icone_192.png">
<link rel="apple-touch-icon" href="icone_apple_180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<script>if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
// C434 (fil perf) : hors ligne dès la première visite. Les images img/ chargées avant que le service worker contrôle
// la page lui sont envoyées pour qu'il les garde, puis chaque nouvelle image (carte d'une mission) au fil de l'eau.
if ("serviceWorker" in navigator) navigator.serviceWorker.ready.then((reg) => {
  const envoyer = (urls) => { urls = urls.filter((u) => u.includes("/img/")); if (urls.length && reg.active) reg.active.postMessage({ type: "dm-img", urls }); };
  envoyer(performance.getEntriesByType("resource").map((r) => r.name));
  try { new PerformanceObserver((l) => envoyer(l.getEntries().map((r) => r.name))).observe({ type: "resource", buffered: false }); } catch {}
}).catch(() => {});
// nouvelle version publiée : l'appli installée se recharge d'elle-même à l'ouverture ou au retour (Thomas, 2026-12-17 :
// « mon app ne retrouve pas la dernière version ») ; une seule tentative par version et par session
(function () {
  const V = ${JSON.stringify(versionPublique)};
  const voir = () => fetch("version.json?t=" + Date.now(), { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j || !j.version || j.version === V || sessionStorage.getItem("dm-maj") === j.version) return;
    sessionStorage.setItem("dm-maj", j.version);
    location.replace("./?v=" + encodeURIComponent(j.version));
  }).catch(() => {});
  addEventListener("load", voir);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") voir(); });
})();</script>`
    : "";
  const html = readFileSync("scripts/template.html", "utf8").replace("<!--__PWA__-->", () => pwa).replace("/*__BUNDLE__*/", () => js);
  mkdirSync(SORTIE, { recursive: true });
  writeFileSync(`${SORTIE}/index.html`, html);
  if (ROBOT) {
    console.log(`${SORTIE}/index.html : jeu avec le robot d'essai`);
    process.exit(0);
  }
  // sons (paquet SONS & MUSIQUE) : servis à côté de la page, dans demo/sons/, chargés au premier toucher
  if (existsSync("sons")) cpSync("sons", "demo/sons", { recursive: true });
  // version publiée, lue par l'appli installée pour savoir qu'elle doit se recharger
  if (process.argv.includes("--public")) writeFileSync("demo/version.json", JSON.stringify({ version: versionPublique }) + "\n");
  console.log(`demo/index.html : ${(html.length / 1024).toFixed(1)} Ko, ${images.size} images dans demo/img/`);
  // C426 bis (audit G1) : démo Claude en quelques fichiers. Les images sont regroupées en paquets d'environ 9 Mo
  // (paquets/pN.js), chargés avant le jeu ; une image dont l'adresse commence par img/ est servie depuis le paquet.
  if (process.env.DM_PAQUETS) {
    rmSync("demo-claude", { recursive: true, force: true });
    mkdirSync("demo-claude/paquets", { recursive: true });
    // les images d'une île de la campagne 2 vont dans ses propres paquets, chargés seulement quand on y joue
    const parIle = {};
    const ranger = (liste) => {
      const paquets = [];
      let cur = {}, taille = 0;
      for (const [f, nom] of liste) {
        const mime = f.endsWith(".png") ? "image/png" : f.endsWith(".jpg") ? "image/jpeg" : "image/webp";
        const d = `data:${mime};base64,${readFileSync(f).toString("base64")}`;
        if (taille + d.length > 9e6 && taille > 0) { paquets.push(cur); cur = {}; taille = 0; }
        cur[nom] = d; taille += d.length;
      }
      if (taille) paquets.push(cur);
      return paquets;
    };
    const ileDe = (f) => /^art\/export\/iles\/([^/]+)\//.exec(f)?.[1];
    const paquets = ranger([...images].filter(([f]) => !ileDe(f)));
    for (const k of new Set([...images.keys()].map(ileDe).filter(Boolean))) {
      parIle[k] = ranger([...images].filter(([f]) => ileDe(f) === k)).map((p, i) => {
        writeFileSync(`demo-claude/paquets/${k}_${i + 1}.js`, `Object.assign(window.__DMIMG,${JSON.stringify(p)});\n`);
        return `paquets/${k}_${i + 1}.js`;
      });
    }
    paquets.forEach((p, i) => writeFileSync(`demo-claude/paquets/p${i + 1}.js`, `Object.assign(window.__DMIMG,${JSON.stringify(p)});\n`));
    const tete = `<script>window.__DMIMG={};(function(){const P=HTMLImageElement.prototype,d=Object.getOwnPropertyDescriptor(P,"src");Object.defineProperty(P,"src",{configurable:true,get(){return d.get.call(this)},set(v){d.set.call(this,(typeof v==="string"&&window.__DMIMG[v])||v)}});})();</script>\n` +
      paquets.map((_, i) => `<script src="paquets/p${i + 1}.js"></script>`).join("\n") + "\n" +
      (Object.keys(parIle).length ? `<script>(${JSON.stringify(parIle)}[localStorage.getItem("dm_ile")]||[]).forEach(function(f){document.write('<script src="'+f+'"><\\/script>')});</script>\n` : "");
    const i0 = html.indexOf("<script");
    writeFileSync("demo-claude/index.html", html.slice(0, i0) + tete + html.slice(i0));
    console.log(`demo-claude/ : ${paquets.length} paquets d'images`);
  }
}
