// D183 (Thomas, 2026-12-27 : « Oui, tout corriger ») : la licence Pixabay interdit de distribuer ses musiques seules.
// Elles ne sont plus rangées en MP3 lisibles : chaque morceau est brouillé dans un fichier .dmz que seul le jeu relit
// (src/audio/son.ts, PAQUET). Usage : node scripts/sons/emballer.mjs sons/<nom>.mp3 … (écrit sons/<nom>.dmz).
import { readFileSync, writeFileSync } from "node:fs";
export const CLE = "MoonCrown-LTH-paquet-sons-2026";
export function brouiller(buf) {
  const out = Buffer.from(buf);
  let s = 0x9e3779b9;
  for (let i = 0; i < out.length; i++) {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + CLE.charCodeAt(i % CLE.length)) >>> 0;
    out[i] ^= s & 0xff;
  }
  return out;
}
for (const f of process.argv.slice(2)) {
  writeFileSync(f.replace(/\.mp3$/, ".dmz"), brouiller(readFileSync(f)));
  console.log("emballé :", f);
}
