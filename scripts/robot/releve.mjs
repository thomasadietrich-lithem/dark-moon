// D237 (fil TROUPES, 28/12) : la relève des morts de la Fossoyeuse s'arrête et rend l'escouade. Lancé par
// `npm run controle`, bloquant : pendant la relève, l'escouade n'est pas dessinée comme escouade ; après environ 4 s,
// la relève est finie et l'escouade de morts est sur la carte.
export async function controlerReleve(nav, adresse) {
  const defauts = [];
  const page = await nav.newPage({ viewport: { width: 1000, height: 500 }, locale: "fr-FR" });
  await page.route((u) => !u.href.startsWith(adresse), (x) => x.abort());
  try {
    await page.goto(adresse);
    await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
    await page.evaluate(() => { window.darkmoon.mission("campagne", 3); window.darkmoon.menu().fermer(); });
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => window.darkmoon.map().ready, null, { polling: 200, timeout: 60000 });
    const id = await page.evaluate(() => window.darkmoon.releverMorts());
    if (id === null) defauts.push({ quoi: "aucune escouade de morts ne s'est relevée" });
    else {
      await page.waitForTimeout(800);
      const pendant = await page.evaluate(() => ({ releves: window.darkmoon.map().releves.length, morts: window.darkmoon.map().troupes.filter((t) => t.mort).length }));
      if (pendant.releves !== 1 || pendant.morts !== 0) defauts.push({ quoi: `pendant la relève : ${pendant.releves} relève(s) dessinée(s), ${pendant.morts} escouade(s) de morts déjà sur la carte` });
      await page.waitForTimeout(5000);
      const apres = await page.evaluate((i) => ({ releves: window.darkmoon.map().releves.length, en: window.darkmoon.relevesMorts().length, morts: window.darkmoon.map().troupes.filter((t) => t.mort).length, la: window.darkmoon.jeu().escouades.some((e) => e.id === i && e.mort) }), id);
      if (apres.releves || apres.en || apres.morts !== 1 || !apres.la) defauts.push({ quoi: `après la relève : ${apres.releves} relève(s) encore dessinée(s), ${apres.morts} escouade(s) de morts sur la carte` });
    }
  } catch (e) {
    defauts.push({ quoi: `essai interrompu : ${String(e.message ?? e).slice(0, 200)}` });
  } finally {
    await page.close();
  }
  return { defauts };
}
