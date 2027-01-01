// Fabrique des DONNÉES D'EXEMPLE pour travailler la page du tableau de bord (aucun vrai joueur) : de faux événements
// passent par le vrai calcul (fonction « mooncrown-stats-bilan », lue dans cloudformation.yaml), puis data.json est
// écrit à côté, marqué « exemple ». Jamais envoyé sur AWS (TOUT_DEPLOYER n'envoie pas data.json).
//   node aws/telemetry/dashboard/exemple.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const yaml = readFileSync(join(ici, "../cloudformation.yaml"), "utf8");
const start = yaml.indexOf("ZipFile: |", yaml.indexOf("FunctionName: mooncrown-stats-bilan\n"));
const lines = yaml.slice(start).split("\n").slice(1), code = [];
for (const line of lines) { if (line.trim() && !line.startsWith("          ")) break; code.push(line.slice(10)); }
const mod = { exports: {} };
new Function("require", "exports", "module", "process", code.join("\n"))(() => ({}), mod.exports, mod, { env: {} });
const noms = JSON.parse(readFileSync(join(ici, "noms.json"), "utf8"));

// Hasard à graine fixe : la maquette ne change pas d'un passage à l'autre.
let seed = 20261220;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (list) => list[Math.floor(rnd() * list.length)];
const CAUSES = [["peur", 5], ["citadelle", 3], ["faction", 2], ["population", 2], ["echeance", 1]];
const cause = () => { let r = rnd() * 13; for (const [c, w] of CAUSES) { r -= w; if (r <= 0) return c; } return "peur"; };
const evts = (m) => Object.entries(noms.evenements).filter(([k]) => k.startsWith(m + ":")).map(([k, v]) => [k.split(":")[1], v.o.length]);
const objs = (m) => Object.keys(noms.objectifs).filter((k) => k.startsWith(m + ":")).map((k) => k.split(":")[1]);

const COMS = ["Très bonne mission, la lune de sang m'a surpris.", "Trop dur au début, je manquais de bois.", "J'ai pas compris comment traverser le fleuve.", "Les squelettes arrivent trop vite.", "Super ambiance, la musique est belle."];
const BUGS = ["La barque est restée bloquée au milieu du lac.", "L'écran de fin s'est affiché deux fois.", "Le texte de l'événement dépasse de la fenêtre sur mon téléphone.", "La recherche s'est arrêtée toute seule."];
const events = [], debut = Date.UTC(2026, 11, 1, 18), H = 3600000;
const amis = 9;
for (let a = 0; a < amis; a++) {
  const device = "ami-" + a, platform = a < 6 ? "web" : "android", assidu = 0.3 + rnd() * 0.7;
  const vif = [1, 0.95, 0.5, 0.9, 0.8, 1, 0.35, 0.7, 0.6][a]; // fausse puissance de l'appareil
  const machine = { dpr: platform === "web" ? 1 : 2.75, coeurs: vif > 0.8 ? 8 : 4, memoire: vif > 0.8 ? 8 : 4, ecran: platform === "web" ? 1920 : 2400 };
  const perf = () => { const ips = Math.min(60, Math.round(60 * vif - rnd() * 6)), lent = Math.max(0, Math.round((1 - vif) * 40 + rnd() * 3) / 1), images = 4000 + Math.floor(rnd() * 8000); return { images, ips, lent, lent50: Math.round(lent * 0.35 * 10) / 10, dessin: Math.round((4 + (1 - vif) * 18) * 10) / 10, dessin95: Math.round(9 + (1 - vif) * 40), ms95: Math.round(1000 / ips * 1.6), sacc: Math.floor(rnd() * 6 * (1.2 - vif)), pire: Math.round(60 + rnd() * 300 * (1.2 - vif)), qual: vif < 0.5 ? 2 : vif < 0.75 ? 1 : 0, eco: vif < 0.4, px: platform === "web" ? 2073600 : 2400 * 1080, ...(platform === "android" ? { batt: Math.round(20 + rnd() * 75), secteur: rnd() < 0.3 } : {}) }; };
  let missionCourante = 1, run = 0;
  for (let d = Math.floor(rnd() * 5); d < 20; d++) {
    if (rnd() > assidu) continue;
    const t0 = debut + d * 24 * H + rnd() * 5 * H, version = d < 10 ? "0.0.260" : "0.0.271";
    const base = { device, platform, version };
    events.push({ ...base, e: "session", run: "s" + a + d, t: t0, ...machine });
    const parties = 1 + Math.floor(rnd() * 2);
    for (let p = 0; p < parties; p++) {
      const id = `r${a}-${run++}`, libre = missionCourante > 3 && rnd() < 0.25, mission = libre ? 1 : missionCourante, mode = libre ? "libre" : "campagne";
      const m = libre ? "libre" : String(mission);
      let t = t0 + p * 0.6 * H;
      const graine = libre ? pick([48213, 90577, 31002]) : 0;
      events.push({ ...base, e: "partie_debut", run: id, t, mode, mission, graine, ...(a === 0 && d > 15 ? { test: true } : {}) }); // ami-0 passe en mode admin à la fin
      const os = objs(m), es = evts(m);
      const reussite = 0.75 - mission * 0.09 + assidu * 0.2;
      let rang = 0, jour = 0, minutes = 0, fini = false;
      for (const o of os) {
        jour += 20 + rnd() * 40; minutes += 1.5 + rnd() * 3; t += 3 * 60000;
        if (es.length && rnd() < 0.7) { const [eid, no] = pick(es); events.push({ ...base, e: "evenement", run: id, t, mode, mission, id: eid, choix: Math.floor(Math.pow(rnd(), 1.6) * no), jour: Math.round(jour) }); }
        if (rnd() > reussite + 0.18) { fini = true; break; }
        rang++;
        events.push({ ...base, e: "objectif", run: id, t, mode, mission, id: o, rang, jour: Math.round(jour) });
      }
      const etat = { mode, mission, jour: Math.round(jour), age: 1 + Math.min(3, Math.floor(rang / 3)), peur: Math.round(20 + rnd() * 50), pop: Math.round(10 + rnd() * 40), minutes: Math.round(minutes * 10) / 10, ...perf() };
      if (rnd() < 0.1) { events.push({ ...base, e: "releve", run: id, t, ...etat }); continue; } // abandonnée
      if (rnd() < 0.45) { const ok = !fini && rang === os.length; events.push({ ...base, e: "avis", run: id, t: t + 60000, mode, mission, graine, issue: ok ? "victoire" : "defaite", note: Math.max(1, Math.min(5, Math.round((ok ? 4 : 2.6) + (rnd() - 0.5) * 2.4))), texte: rnd() < 0.4 ? pick(COMS) : "" }); }
      if (rnd() < 0.05) events.push({ ...base, e: "bug", run: id, t: t + 30000, mode, mission, graine, jour: etat.jour, ou: "partie", texte: pick(BUGS) });
      if (!fini && rang === os.length) { events.push({ ...base, e: "partie_fin", run: id, t, ...etat, issue: "victoire", etoiles: 2 + Math.floor(rnd() * 4) }); if (!libre) missionCourante = Math.min(5, missionCourante + 1); }
      else events.push({ ...base, e: "partie_fin", run: id, t, ...etat, peur: etat.peur + 30, issue: "defaite", cause: cause() });
    }
  }
}
events.push({ device: "ami-2", platform: "android", version: "0.0.271", e: "bug", run: "m1", t: Date.UTC(2026, 11, 19, 21), ou: "menu", texte: "Le bouton Continuer ne fait rien après une mise à jour." });
const out = { exemple: true, ...mod.exports.build(events, Date.UTC(2026, 11, 20, 12)) };
writeFileSync(join(ici, "data.json"), JSON.stringify(out));
writeFileSync(join(ici, "tags.json"), JSON.stringify({ [mod.exports.code("ami-0")]: "Exemple 1", [mod.exports.code("ami-3")]: "Exemple 2" }));
console.log(out.runs.length, "parties d'exemple,", out.choix.length, "choix,", out.sessions.length, "lancements,", out.avis.length, "avis,", out.bugs.length, "bugs");
