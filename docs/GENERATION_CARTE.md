# DARK MOON — règles de génération de la carte

> Révision 1 · 2026-12-15 · tenu par la conversation « build ». Une ligne par règle, avec les mots de Thomas.
> Script de référence : `art/carte_v4.py` du dépôt (les versions précédentes sont gardées).
> Statuts : DÉCIDÉ · PROPOSÉ · REFUSÉ · À VALIDER.

## 1. Format et forme
| Règle | Statut | Détail |
|---|---|---|
| Paysage, 16/9 | DÉCIDÉ | « Passons en mode paysage » (2026-12-15). Planches à 1280 × 720. |
| Île presque rectangulaire | DÉCIDÉ | « Exploite mieux la surface, pour un rendu plus rectangulaire ». Super-ellipse aux côtes irrégulières. |
| Brume / nuages autour | DÉCIDÉ | Nuages bouffants sur les bords, pas de mer visible au large. |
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
| Montagne | DÉCIDÉ | 20 % | Pics nettement plus grands que les arbres, plus hauts au cœur de la région, neige sur les grands ; pas gigantesques. |
| Lac | DÉCIDÉ | 10 % | Un lac au milieu d'un sol de pré, roseaux sur la rive ; jamais au bord de l'île. |
| Landes maudites | DÉCIDÉ | 6 % | Bruyère violette, arbres morts, pierres levées. « Raréfie les zones maudites. » |
| Marais | REFUSÉ | — | « Retire marécage. » |
| Répartition | DÉCIDÉ | — | Tirage au hasard selon les parts. « On peut avoir des zones identiques collées. » |

## 4. Transitions entre paires de biomes
| Paire | Statut | Transition |
|---|---|---|
| Pré ↔ Bois | DÉCIDÉ | Lisière : les arbres se raréfient dans le pré, sol plus sombre. |
| Pré ↔ Montagne | DÉCIDÉ | Piémont : éboulis et rochers dans le pré. |
| Bois / Pré ↔ Montagne | DÉCIDÉ | « Des arbres au bas des montagnes. » |
| Tout ↔ Landes maudites | DÉCIDÉ | La souillure déborde : herbe flétrie, teinte violette sur une bande plus large. |
| Tout ↔ Lac | DÉCIDÉ | Rive plus sombre, roseaux, eau plus claire près du bord. |
| Prés | DÉCIDÉ | « Quelques-uns [arbres] sur les prés. » |

## 5. Eau
| Règle | Statut | Détail |
|---|---|---|
| Fleuves | DÉCIDÉ | Un fleuve d'est en ouest, un affluent du nord vers le sud. |
| Sur les frontières | DÉCIDÉ | « Les rivières doivent être à la frontière de plusieurs cases. » |
| Lacs reliés | DÉCIDÉ | « Certains connectés aux rivières » : un chenal si la rivière passe à moins de 90 px. |
| Ponts | DÉCIDÉ | Réguliers sur les fleuves, pas près de la côte. |

## 6. Hors carte pour l'instant
| Élément | Statut | Détail |
|---|---|---|
| Bâtiments | REFUSÉ pour l'instant | « Pour l'instant retire les bâtiments. » |
| Lune sur la carte | REFUSÉ | « Retire la moon en haut à droite. » |

## 7. Identité visuelle
| Identité | Statut | Idée |
|---|---|---|
| Enluminure | PROPOSÉ | Couleurs franches de manuscrit, prés dorés, contours à l'encre, nuages blancs. |
| Crépuscule | PROPOSÉ | La lumière de la lune noire : verts froids, ombres violettes, brume pâle. |
| Cendre | PROPOSÉ | Automne sombre : prés ocre, bois roux, montagnes bleu-gris. |

## 8. Pistes tirées de l'exemple After Inc. (PROPOSÉ, rien n'est repris tel quel)
- Brouillard sur les régions pas encore explorées (nuages ronds posés sur la carte).
- Contour coloré et léger voile sur une région selon son état (colonie, danger).
- Fleuve plus large et plus lumineux, qui structure la carte.
- Nuages plus épais et plus bouffants autour de l'île.
- Pastilles d'événements sur les régions.
