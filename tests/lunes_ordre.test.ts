import { test } from "node:test";
import assert from "node:assert/strict";
import { S01 } from "../src/data/scenarios/s01";
import { S02 } from "../src/data/scenarios/s02";
import { S03 } from "../src/data/scenarios/s03";
import { S04 } from "../src/data/scenarios/s04";
import { S05 } from "../src/data/scenarios/s05";

/**
 * D20 (Thomas, 2026-12-23 18 h 10 : « Les braseros pour la lune de sang arrivent après la lune de sang ») : une lune que des
 * objectifs préparent ou combattent doit attendre le joueur, quelle que soit sa vitesse.
 */
type Lune = { rang?: number; objectif: string; moment?: string; pas_avant?: { objectif: string } };
type Mesure = { type?: string; attaque?: string } | string;
interface Sc {
  id: string;
  objectifs: { id: string; texte: string; mesure?: Mesure }[];
  objectif_final_mesure?: Mesure;
  attaques?: { id: string; quand?: string; rang?: number }[];
  lune_sang_date?: Lune | Lune[];
  lunes_calendrier?: { continuer?: boolean };
}

for (const sc of [S01, S02, S03, S04, S05] as unknown as Sc[]) {
  const d = sc.lune_sang_date;
  const lunes = (Array.isArray(d) ? d : d ? [d] : []).map((l) => ({ ...l, rang: l.rang ?? 1 }));
  const place = (id: string): number => sc.objectifs.findIndex((o) => o.id === id);

  test(`lunes ${sc.id} : chaque lune écrite dépend d'objectifs qui existent`, () => {
    for (const l of lunes) for (const id of [l.objectif, l.pas_avant?.objectif]) if (id) assert.ok(place(id) >= 0, `objectif inconnu : ${id}`);
  });

  test(`lunes ${sc.id} : la lune à combattre attend tous les objectifs qui la précèdent`, () => {
    const etapes = [...sc.objectifs.map((o) => o.mesure), sc.objectif_final_mesure];
    etapes.forEach((m, i) => {
      const a = typeof m === "object" && m.type === "attaque_detruite" ? sc.attaques?.find((x) => x.id === m.attaque) : undefined;
      if (a?.quand !== "lune_sang") return;
      const l = lunes.find((x) => x.rang === (a.rang ?? 1));
      assert.ok(l, `${a.id} suit une lune du calendrier : elle peut passer avant l'objectif`);
      assert.ok(l.moment === "fin" && place(l.objectif) === i - 1, `la lune doit suivre la fin de « ${sc.objectifs[i - 1]?.id} », pas « ${l.objectif} »`);
      assert.ok(!sc.lunes_calendrier?.continuer, "une lune du calendrier peut passer avant celle de l'objectif");
    });
  });

  test(`lunes ${sc.id} : un objectif qui cite une lune de sang ou la Lune Noire a sa lune écrite`, () => {
    for (const o of sc.objectifs) {
      if (!/lune (de sang|noire)/i.test(o.texte)) continue;
      // D295 : ou bien l'objectif s'arrête au lever de cette lune (« delai_lune »)
      const dl = (o as { delai_lune?: number }).delai_lune;
      assert.ok(lunes.some((l) => l.objectif === o.id || l.pas_avant?.objectif === o.id || (dl !== undefined && l.rang === dl)), `« ${o.texte} » : aucune lune ne l'attend`);
    }
  });
}
