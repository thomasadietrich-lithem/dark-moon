// Thomas (23/12 18 h 06 : « 2 équipes qui viennent de se croiser sans s'engager », déjà signalé la veille) : contrôle des
// rencontres, lancé par `npm run controle` et bloquant. Des centaines de croisements entre une escouade et une bande, à
// pied et par les ponts, avec des départs décalés : face à face, escouade qui traverse une case tenue, bande qui arrive
// pendant que l'escouade traverse ou quitte la case. Dès que les deux troupes dessinées se touchent, un combat doit
// s'ouvrir. Exceptions : une escouade qui se replie d'un combat déjà engagé (C532), des brigands en plein recul (D426).
export const PARTIES_CROISEMENTS = ["1", "3", "5", "L2"];
const CAS = 110;

export async function controlerCroisements(nav, adresse) {
  const lots = await Promise.all(PARTIES_CROISEMENTS.map((q) => unePartie(nav, adresse, q)));
  const defauts = lots.flatMap((l) => l.defauts), cas = lots.reduce((s, l) => s + l.cas, 0), contacts = lots.reduce((s, l) => s + l.contacts, 0);
  // un essai où personne ne se rencontre ne prouverait rien
  if (contacts < cas / 4) defauts.push({ qui: "toutes", quoi: `essai sans valeur : ${contacts} contacts sur ${cas} cas` });
  return { cas, contacts, defauts };
}

async function unePartie(nav, adresse, qui) {
  const page = await nav.newPage({ viewport: { width: 1000, height: 500 }, locale: "fr-FR" });
  await page.route((u) => !u.href.startsWith(adresse), (x) => x.abort());
  await page.addInitScript({ path: "scripts/robot/horloge.js" });
  try {
    await page.goto(adresse);
    await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
    await page.evaluate((q) => { window.horlogeRobot.semer(7); window.darkmoon.mission(q.startsWith("L") ? "libre" : "campagne", q.startsWith("L") ? 1 : Number(q), q.startsWith("L") ? Number(q.slice(1)) : undefined); window.darkmoon.menu().fermer(); }, qui);
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => window.darkmoon.map().ready, null, { polling: 200, timeout: 60000 });
    return await page.evaluate(([partie, CAS]) => {
      const H = window.horlogeRobot, d = window.darkmoon, m = d.map(), j = d.jeu(), h = d.horloge();
      H.prendreLaMain(); H.mettreALHeure(); H.sansDessin();
      // le robot ferme les fenêtres du début, puis ne touche plus à rien
      window.robot.preparer("honnete", 7);
      const lance = h.jour;
      for (let i = 0; i < 1200 && h.jour < lance + 3; i++) { H.avancer(100); window.robot.image(); }
      let g = 12345;
      const hasard = () => ((g = (g * 1103515245 + 12345) % 2147483648) / 2147483648);
      const un = (l) => l[Math.floor(hasard() * l.length)];
      const objectif = j.objectif;
      const file = [m.citadelle], vu = new Set(file);
      while (file.length && vu.size < 24) { const a = file.shift(); for (const v of m.voisinsAPied(a, false)) if (!vu.has(v) && !m.fermees.has(v)) { vu.add(v); file.push(v); } }
      for (const id of vu) m.setHidden(id, false);
      const terre = [...vu].filter((id) => id !== m.citadelle && !m.caseDEau(id));
      const vois = (a) => m.voisinsAPied(a, false).filter((v) => terre.includes(v));
      const place = (id) => m.terreProche(m.fiches[id].x, m.fiches[id].y + 6, id);
      const out = { cas: 0, contacts: 0, defauts: [] };
      const TYPES = ["face à face", "traverse une case tenue", "bande qui vient en sens inverse", "bande qui entre pendant le départ", "marche lointaine, bande arrêtée sur le trajet"];
      // audit D175 (26/12) : marche de 3 régions ; la bande attend sur la région du milieu du trajet
      const loin = (a0) => {
        const prec = new Map([[a0, null]]), f = [a0];
        while (f.length) { const x = f.shift(); for (const v of vois(x)) if (!prec.has(v)) { prec.set(v, x); f.push(v); } }
        const bouts = [...prec.keys()].filter((x) => { let k = 0, y = x; while (prec.get(y) !== null) { y = prec.get(y); k++; } return k === 3; });
        if (!bouts.length) return null;
        const fin = un(bouts), che = [fin]; let y = fin;
        while (prec.get(y) !== null) { y = prec.get(y); che.unshift(y); }
        return che;
      };
      for (let n = 0; n < CAS; n++) {
        const type = n % TYPES.length;
        // un événement du scénario s'est ouvert : le robot le ferme entre deux cas
        // la partie d'essai ne se gagne ni ne se perd
        j.peur = 5; j.stocks.population = 12; j.stocks.nourriture = 20; j.objectif = objectif; j.citadellePv = j.citadellePvMax();
        for (let i = 0, j0 = h.jour; i < 600 && h.jour < j0 + 0.3; i++) { H.avancer(100); window.robot.image(); }
        let b = un(terre.filter((x) => vois(x).length >= 2)), a = un(vois(b)), c = un(vois(b).filter((x) => x !== a));
        if (type === 4) {
          let che = null;
          for (let t = 0; t < 12 && !che; t++) { a = un(terre); che = loin(a); }
          if (!che) continue;
          b = che[1 + Math.floor(hasard() * 2)]; c = che[3];
        }
        const B = j.bataille;
        j.attaquesEcrites = Object.fromEntries(Object.keys(j.attaquesEcrites ?? {}).map((k) => [k, -1]));
        j.escouades.length = 0; B.bandes.length = 0; B.combats.length = 0; B.corruption = {};
        for (const id of [a, b, c]) if (hasard() < 0.5) m.setStatut(id, "possede");
        const jour = h.jour, dec = hasard() * 4;
        const [vers, de, but] = [[b, b, a], [c, b, undefined], [c, un([b, c]), undefined], [un([b, c]), b, a], [c, b, undefined]][type];
        const e = { id: 77, tuile: a, pv: 9e5, pvMax: 9e5 };
        j.escouades.push(e);
        // D426 : une bande sur deux est de brigands ; à pleine vie, ils ne reculent pas et le contact vaut comme pour les morts
        const bd = B.ajouterBande(n % 2 ? "brigands" : "morts", 1, de, jour - 30);
        bd.pv = bd.pvMax = 9e5; bd.dort = false; bd.butFixe = true; bd.corrompt = false; bd.but = "cible"; bd.cible = de; bd.ne = undefined;
        const suite = but ?? (type === 2 ? (de === c ? b : a) : undefined);
        // la bande part après sa flèche d'annonce, l'escouade à n'importe quel moment
        if (suite !== undefined) { bd.cible = suite; bd.vers = suite; bd.depart = jour + dec; bd.arrivee = bd.depart + 4; }
        const part = type === 3 ? jour + dec + 1.6 + hasard() * 1.6 : jour + hasard() * 4;
        const [x0, y0] = place(a), [x1, y1] = place(vers);
        let parti = false, touche = null, combat = false, repli = false, autre = false, min = Infinity, vuP = null, vuQ = null;
        for (let k = 0; k < 170; k++) {
          h.vitesse = 2; h.enPause = false;
          if (!parti && h.jour >= part) {
            parti = true;
            if (B.combats.length) repli = true;
            else { const p = d.positionsEscouades().find(([id]) => id === 77)?.[1]; e.ox = p?.x ?? x0; e.oy = p?.y ?? y0; j.envoyer(77, vers, h.jour, Math.hypot(x1 - e.ox, y1 - e.oy) / (m.longueur ?? 1)); }
          }
          // fil DÉMO (0.0.468) : une bande née pendant l'essai (D330 : parties libres moins calmes au début) attendait
          // sur la région d'arrivée et le combat contre ELLE passait pour un combat ouvert ailleurs ; seule la bande de
          // l'essai reste sur la carte, et un combat qui ne la concerne pas annule le cas
          for (let i = B.bandes.length - 1; i >= 0; i--) if (B.bandes[i] !== bd) B.bandes.splice(i, 1);
          H.avancer(50);
          if (B.combats.length && B.bandes.some((x) => x !== bd && B.combats.some((c) => c.tuile === x.tuile)) && !B.combats.some((c) => c.tuile === bd.tuile)) { autre = true; break; }
          if (B.combats.length) {
            combat = true;
            // D166 (Thomas, 26/12 : « le combat s'est téléporté sur la case du dessous ») : la mêlée s'ouvre dans la
            // région où l'on voyait l'une des deux troupes juste avant, jamais dans une troisième
            // les places vues datent du pas d'avant (50 ms) : une troupe qui passe la frontière pendant ce pas compte dans la
            // région où elle entre, à 6 unités au plus
            const frole = (v, id) => !!v && [0, 1, 2, 3, 4, 5, 6, 7].some((k) => m.regionAt(v.x + 6 * Math.cos((k * Math.PI) / 4), v.y + 6 * Math.sin((k * Math.PI) / 4)) === id);
            const t = B.combats[0].tuile, ou = [vuP, vuQ].filter((v) => v).map((v) => m.regionAt(v.x, v.y));
            if (ou.length && !ou.includes(t) && !frole(vuP, t) && !frole(vuQ, t)) out.defauts.push({ qui: partie, quoi: `${TYPES[type]} : escouade ${a} vers ${vers}, bande ${de}${suite === undefined ? "" : ` vers ${suite}`}, vues sur ${ou.join(" et ")}, combat ouvert sur ${t}` });
            break;
          }
          const p = d.positionsEscouades().find(([id]) => id === 77)?.[1], q = d.dispoBandes().find((x) => x.id === bd.id);
          if (p) vuP = { x: p.x, y: p.y };
          if (q) vuQ = { x: q.x, y: q.y };
          if (p && q) { const l = Math.hypot(p.x - q.x, p.y - q.y); min = Math.min(min, l); if (l < 26 && touche === null) touche = h.jour; }
          if (touche !== null && h.jour - touche > 1) break;
          if (h.jour - jour > 16) break;
        }
        if (repli || autre || h.jour - jour < 0.2) continue;
        out.cas++;
        if (combat || touche !== null) out.contacts++;
        if (!combat && touche !== null) out.defauts.push({ qui: partie, quoi: `${TYPES[type]} : escouade ${a} vers ${vers}, bande ${de}${suite === undefined ? " à l'arrêt" : ` vers ${suite}`}, se touchent (${Math.round(min)} px) sans combat` });
      }
      return out;
    }, [qui, CAS]);
  } finally {
    await page.close();
  }
}
