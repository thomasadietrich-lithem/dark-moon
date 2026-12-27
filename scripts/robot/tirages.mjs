// D190 (Thomas, 26/12 : « quelle que soit la partie que je lance, je tombe sur le même scénario ») : contrôle bloquant de
// `npm run controle`. Depuis l'écran admin et l'écran des parties du jour, on lance des parties l'une après l'autre, sans
// fermer le parchemin de la précédente : la partie ouverte et le parchemin affiché doivent être ceux qu'on a choisis.
export async function controlerTirages(nav, adresse) {
  const page = await nav.newPage({ viewport: { width: 844, height: 390 }, locale: "fr-FR" });
  await page.route((u) => !u.href.startsWith(adresse), (x) => x.abort());
  const defauts = [];
  let lancements = 0;
  try {
    await page.goto(adresse);
    await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
    const montrer = (ecran) => page.evaluate((e) => { const m = window.darkmoon.menu(); m.ouvrir(); m.vueAdmin = ""; m.montrer(e); }, ecran);
    const titres = new Set();
    const verifier = async (quoi, attendu) => {
      lancements++;
      // D232 : la page « Choisir son régent » s'ouvre avant la partie libre ; on garde le Gouverneur
      await page.locator('.rc [data-a="regentjouer"]').click({ timeout: 3000 }).catch(() => {});
      const vu = () => page.evaluate(() => ({ partie: window.darkmoon.jeu().scenarioLibre?.titre, parchemin: document.querySelector(".evt.on .let h1")?.textContent }));
      await page.waitForFunction((x) => document.querySelector(".evt.on .let h1")?.textContent === x, attendu, { polling: 100, timeout: 8000 }).catch(() => {});
      const v = await vu();
      titres.add(v.partie);
      if (v.partie !== attendu || v.parchemin !== attendu) defauts.push({ quoi: `${quoi} : « ${attendu} » choisi, partie « ${v.partie} », parchemin « ${v.parchemin} »` });
    };
    await montrer("admin");
    const vues = await page.evaluate(() => [...document.querySelectorAll("[data-vue]")].map((b) => [b.dataset.vue, b.querySelector("span").textContent]).filter(([id]) => id));
    // chaque intrigue, tour à tour par un exemple et par le bouton Jouer
    for (const [i, [id, nom]] of vues.entries()) {
      await montrer("admin");
      await page.locator(`[data-vue="${id}"]`).click();
      if (i % 2) await page.locator(".adg [data-graine]").first().click();
      else await page.locator('.adp [data-a="libre"]').click();
      await verifier(i % 2 ? "exemple du mode admin" : "bouton Jouer du mode admin", nom);
    }
    for (let i = 0; i < 3; i++) {
      await montrer("admin");
      // les suivantes, pas celles en ligne : une graine relancée ne remontre pas son parchemin
      const c = page.locator(".adg [data-graine]").nth(3 + i);
      const nom = await c.locator("b").textContent();
      await c.click();
      await verifier("calendrier du mode admin", nom);
    }
    // les parties du jour, comme un joueur
    for (let i = 0; i < 3; i++) {
      await montrer("libre");
      await page.locator(".pj").nth(i).click();
      const nom = await page.locator(".pj").nth(i).locator(".nom").textContent();
      await page.locator('[data-a="jourjouer"]').click();
      await verifier("partie du jour", nom);
    }
    // un essai qui n'ouvrirait qu'une intrigue ne prouverait rien
    if (titres.size < vues.length) defauts.push({ quoi: `${titres.size} intrigues ouvertes sur ${vues.length}` });
  } catch (e) {
    defauts.push({ quoi: `essai interrompu : ${String(e.message ?? e).slice(0, 200)}` });
  } finally {
    await page.close();
  }
  return { lancements, defauts };
}
