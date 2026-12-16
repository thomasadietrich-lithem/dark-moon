// Construit le jeu. Sans option : demo/index.html (un seul fichier). Avec --tests : dist/tests.cjs.
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

if (process.argv.includes("--tests")) {
  await build({ entryPoints: ["tests/sim.test.ts"], bundle: true, platform: "node", format: "cjs", outfile: "dist/tests.cjs", logLevel: "warning" });
} else {
  const studio = `data:image/png;base64,${readFileSync("art/logo_studio.png").toString("base64")}`;
  const result = await build({
    entryPoints: ["src/main.ts"],
    bundle: true,
    format: "iife",
    target: "es2020",
    write: false,
    minify: true,
    define: {
      __STUDIO__: JSON.stringify(studio),
      // Calques de la carte (art/carte_v8.py) : sol, nuages, masque de l'eau.
      __SOL__: JSON.stringify(`data:image/webp;base64,${readFileSync("art/export/carte_sol.webp").toString("base64")}`),
      __NUAGES__: JSON.stringify(`data:image/webp;base64,${readFileSync("art/export/carte_nuages.webp").toString("base64")}`),
      __EAU__: JSON.stringify(`data:image/png;base64,${readFileSync("art/export/carte_eau.png").toString("base64")}`),
    },
    logLevel: "warning",
  });
  const js = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
  const html = readFileSync("scripts/template.html", "utf8").replace("/*__BUNDLE__*/", () => js);
  mkdirSync("demo", { recursive: true });
  writeFileSync("demo/index.html", html);
  console.log(`demo/index.html : ${(html.length / 1024).toFixed(1)} Ko`);
}
