# DARK MOON — règles de génération de la carte

> Révision 3 · 2026-12-16 · tenu par la conversation « build ». Une ligne par règle, avec les mots de Thomas.
> Script de référence : `art/carte_v6.py` du dépôt (les versions précédentes sont gardées).
> Statuts : DÉCIDÉ · PROPOSÉ · REFUSÉ · À VALIDER.

## 1. Format et forme
| Règle | Statut | Détail |
|---|---|---|
| Paysage, 16/9 | DÉCIDÉ | « Passons en mode paysage » (2026-12-15). Planches à 1280 × 720. |
| Île presque rectangulaire | DÉCIDÉ | « Exploite mieux la surface, pour un rendu plus rectangulaire ». Super-ellipse aux côtes irrégulières. |
| Hors carte | À VALIDER | Trois propositions (2026-12-16) : mer de nuages, brume sombre (ténèbres), mer sombre avec bancs de brume. |
| Même graine, même carte | DÉCIDÉ (socle) | Tout le hasard part de la graine. |

## 2. Régions
| Règle | Statut | Détail |
|---|---|---|
| Nombre de régions | DÉCIDÉ | « Garde le même nombre environ de tuiles que sur la carte d'After » : environ 45. |
| Découpage | DÉCIDÉ | Cellules réparties uniformément (distance minimale), frontières ondulées. |
| Une région = un biome | DÉCIDÉ | « Chaque zone doit présenter son biome. » |
| Frontières | DÉCIDÉ | Trait clair et fin, interrompu par l'eau. |

## 3. Biomes
| Biome | Statut | Part visée | Rendu (le même partout) |
|---|---|---|---|
| Pré | DÉCIDÉ | 34 % | Herbe, fleurs rares, quelques arbres isolés. |
| Bois | DÉCIDÉ | 30 % | Couvert d'arbres. |
| Plateau rocheux | PROPOSÉ (relief par défaut) | 20 % | Sommet plat, falaise visible au sud, ombre portée, deux étages si la case est grande, rares arbres sur le dessus. Thomas : « À la place des montagnes, que penses-tu de plateaux rocheux ». |
| Montagne | OPTION gardée | (20 %) | Pics plus grands que les arbres, plus hauts au cœur de la région. « Garde les options de côté » : `carte_v5.py <identité> montagnes`. |
| Lac | DÉCIDÉ | 10 % | Forme au hasard, rives arrondies, ne couvre pas toute la case (Thomas, 2026-12-16 : « lac à forme plus aléatoire qui ne couvre pas toute la case ») ; roseaux autour ; jamais au bord de l'île. |
| Landes maudites | DÉCIDÉ | 6 % | Bruyère violette, arbres morts, pierres levées. « Raréfie les zones maudites. » |
| Marais | REFUSÉ | — | « Retire marécage. » |
| Répartition | DÉCIDÉ | — | Tirage au hasard selon les parts. « On peut avoir des zones identiques collées. » |

## 4. Transitions entre paires de biomes
| Paire | Statut | Transition |
|---|---|---|
| Pré ↔ Bois | DÉCIDÉ | Lisière : les arbres se raréfient dans le pré, sol plus sombre. |
| Pré ↔ Plateau / Montagne | DÉCIDÉ | Piémont : éboulis et rochers dans le pré. |
| Bois / Pré ↔ Montagne | DÉCIDÉ | « Des arbres au bas des montagnes. » |
| Tout ↔ Landes maudites | DÉCIDÉ | La souillure déborde : herbe flétrie, teinte violette sur une bande plus large. |
| Tout ↔ Lac | DÉCIDÉ | Rive plus sombre, roseaux, eau plus claire près du bord. |
| Prés | DÉCIDÉ | « Quelques-uns [arbres] sur les prés. » |

## 5. Eau
| Règle | Statut | Détail |
|---|---|---|
| Fleuves | DÉCIDÉ | Un fleuve d'est en ouest, un affluent du nord vers le sud. |
| Sur les frontières | DÉCIDÉ | « Les rivières doivent être à la frontière de plusieurs cases. » |
| Fleuves toujours visibles | DÉCIDÉ | « Les fleuves se retrouvent parfois absorbés par le design des tuiles » (2026-12-16) : l'eau est redessinée par-dessus le décor, avec un reflet clair au milieu. |
| Lacs et rivières | DÉCIDÉ | « Certains connectés aux rivières ». Une rivière peut traverser la case d'un lac en passant par le lac ; plus de chenal artificiel. |
| Ponts | DÉCIDÉ | Réguliers sur les fleuves, ni près de la côte, ni à moins de 40 px d'un lac, ni à moins de 60 px d'un autre pont. Thomas : « lac / ponts n'est pas logique ». |

## 6. Hors carte pour l'instant
| Élément | Statut | Détail |
|---|---|---|
| Bâtiments | REFUSÉ pour l'instant | « Pour l'instant retire les bâtiments. » |
| Lune sur la carte | REFUSÉ | « Retire la moon en haut à droite. » |

## 7. Identité visuelle
| Identité | Statut | Idée |
|---|---|---|
| Enluminure | PROPOSÉ | Couleurs franches de manuscrit, prés dorés, contours à l'encre, nuages blancs. |
| Crépuscule | DÉCIDÉ (2026-12-16, « La première PJ assez sombre est pas mal ») | La lumière de la lune noire : verts froids, ombres violettes, brume pâle. |
| Cendre | PROPOSÉ | Automne sombre : prés ocre, bois roux, montagnes bleu-gris. |

## 8. Pistes tirées de l'exemple After Inc. (PROPOSÉ, rien n'est repris tel quel)
- Brouillard sur les régions pas encore explorées (nuages ronds posés sur la carte).
- Contour coloré et léger voile sur une région selon son état (colonie, danger).
- Fleuve plus large et plus lumineux, qui structure la carte.
- Nuages plus épais et plus bouffants autour de l'île.
- Pastilles d'événements sur les régions.
