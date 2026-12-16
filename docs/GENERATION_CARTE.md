# DARK MOON — règles de génération de la carte

> Révision 6 · 2026-12-16 · tenu par la conversation « build ». Une ligne par règle, avec les mots de Thomas.
> Script de référence : `art/carte_v9.py` (il exporte aussi les calques sol / nuages / eau pour la démo animée) du dépôt (les versions précédentes sont gardées).
> Statuts : DÉCIDÉ · PROPOSÉ · REFUSÉ · À VALIDER.

## 1. Format et forme
| Règle | Statut | Détail |
|---|---|---|
| Paysage, 16/9 | DÉCIDÉ | « Passons en mode paysage » (2026-12-15). Planches à 1280 × 720. |
| Île presque rectangulaire | DÉCIDÉ | « Exploite mieux la surface, pour un rendu plus rectangulaire ». Super-ellipse aux côtes irrégulières. |
| Hors carte | DÉCIDÉ | Nuages fins et réalistes (bruit déformé, bords effilochés, éclairés du nord-ouest, ombre portée au sol). Thomas, 2026-12-16 : « Les nuages sont trop épais, pas assez réalistes. Ils seront communs aux tuiles pas encore découvertes. » |
| Cases non découvertes | DÉCIDÉ | Un seul champ de nuages avec le hors-carte, sans bord entre les deux ; aussi opaque qu'au large : on ne distingue pas la ressource (Thomas, 2026-12-16). Calculé en direct dans le jeu quand on explore ou cache une case. |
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
| Bois | DÉCIDÉ | 30 % | Couvert d'arbres variés : feuillus (parfois à deux lobes), conifères en étoile, bouleaux clairs ; teinte et taille au hasard pour chaque arbre (« diversifie un peu les arbres »). |
| Plateau rocheux | PROPOSÉ (relief par défaut) | 20 % | Sommet plat, falaise visible au sud, ombre portée, deux étages si la case est grande, rares arbres sur le dessus. Thomas : « À la place des montagnes, que penses-tu de plateaux rocheux ». |
| Montagne | OPTION gardée | (20 %) | Pics plus grands que les arbres, plus hauts au cœur de la région. « Garde les options de côté » : `carte_v5.py <identité> montagnes`. |
| Lac | DÉCIDÉ | 10 % | Forme au hasard, rives arrondies, ne couvre pas toute la case (Thomas, 2026-12-16 : « lac à forme plus aléatoire qui ne couvre pas toute la case ») ; roseaux autour ; jamais au bord de l'île. |
| Landes maudites | DÉCIDÉ | 6 % | Bruyère violette, arbres morts, pierres levées. « Raréfie les zones maudites. » |
| Marais | REFUSÉ | — | « Retire marécage. » |
| Répartition | DÉCIDÉ | — | Tirage au hasard selon les parts. « On peut avoir des zones identiques collées. » |

## 4. Transitions entre paires de biomes
| Paire | Statut | Transition |
|---|---|---|
| Pré ↔ Bois | DÉCIDÉ | Lisière : les arbres se raréfient dans le pré, buissons, sol plus sombre. |
| Pré ↔ Plateau / Montagne | DÉCIDÉ | Piémont : petits rochers ombrés dans le pré, parfois en groupes, et éboulis au pied des falaises (« petits rochers dans les plaines à proximité des montagnes »). |
| Bois / Pré ↔ Montagne | DÉCIDÉ | « Des arbres au bas des montagnes. » |
| Tout ↔ Landes maudites | DÉCIDÉ | La souillure déborde : herbe sèche, quelques arbres morts, teinte violette sur une bande plus large. |
| Tout ↔ Lac | DÉCIDÉ | Rive plus sombre, roseaux, eau plus claire près du bord. |
| Prés | DÉCIDÉ | « Quelques-uns [arbres] sur les prés. » |

## 5. Eau
| Règle | Statut | Détail |
|---|---|---|
| Fleuves | DÉCIDÉ | Un fleuve d'est en ouest, un affluent du nord vers le sud. |
| Sur les frontières | DÉCIDÉ | « Les rivières doivent être à la frontière de plusieurs cases. » |
| Fleuves toujours visibles | DÉCIDÉ | « Les fleuves se retrouvent parfois absorbés par le design des tuiles » (2026-12-16) : l'eau est redessinée par-dessus le décor, avec un reflet clair au milieu. |
| Lacs et rivières | DÉCIDÉ | « Certains connectés aux rivières ». Une rivière entre dans la case d'un lac et s'arrête à sa rive ; elle n'est jamais dessinée à travers le lac (Thomas : « Les fleuves traversent les lacs »). |
| Ponts | DÉCIDÉ | En pierre : tablier pavé, parapets à bornes, culées sur les rives, ombre sur l'eau (« Améliore un peu les ponts »). Réguliers sur les fleuves, ni près de la côte, ni à moins de 40 px d'un lac, ni à moins de 60 px d'un autre pont. Thomas : « lac / ponts n'est pas logique ». |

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

## 9. Animation (démo 0.0.3)
| Élément | Statut | Détail |
|---|---|---|
| Eau | DÉCIDÉ | Reflets qui scintillent et glissent sur les fleuves et les lacs (« commencer à animer un peu l'eau »). |
| Voiles de nuages | DÉCIDÉ | Nuages très fins qui passent lentement, avec leur ombre au sol. |
| Oiseaux | DÉCIDÉ | Seuls ou en V de 3 à 7, avec leur ombre, toutes les 5 à 12 secondes. |
| Performance | À MESURER | Jamais mesurée sur téléphone. |

## 10. Contenu des cases (PROPOSÉ)
| Règle | Statut | Détail |
|---|---|---|
| Cases vides | DÉCIDÉ à 40 % | Thomas : « Case vide, 40 % ». Un pré vide est une friche (herbe pauvre, ronces, pierres) ; les autres cases vides n'ont simplement pas le signe de leur ressource. Avant : environ la moitié des cases ne contient rien d'utile (paysage seulement). Thomas : « Il faut des tuiles très fréquentes qui ne servent à rien. » Repère : sur la capture d'After Inc. fournie, environ la moitié des cases n'a ni marque ni contour (estimation à l'œil sur une seule image). |
| Cases à ressource | PROPOSÉ | Une seule ressource par case : pré → nourriture, bois → bois, lac → pêche, argilière → argile, plateau → pierre ou fer, landes → reliques. **Pas de poisson dans les rivières** (Thomas). |
| Cases spéciales | PROPOSÉ | Environ 15 % : danger, ruines, reliques (surtout dans les landes maudites). |
| Argilière | DÉCIDÉ | « Implémente argile. » Biome à part (au plus 3), toujours un pré voisin d'un lac ; fosses d'extraction avec flaque. |
| Filons de fer | DÉCIDÉ | « OK fer. Ça doit être lisible (veine ?) » Environ un plateau sur trois : veine rouille qui serpente sur le dessus, avec des éclats. |
| Lumière | DÉCIDÉ | « Ajoute de la lumière intelligente » : occlusion au pied des bois et des falaises, clair de lune du nord-ouest, éclaircies qui glissent (démo). |
| Ordre des calques | DÉCIDÉ | Sol, eau, éclaircies, ombres, voiles fins, oiseaux, puis brouillard : voiles et oiseaux passent sous les nuages de brouillard. |
| Pictos | PROPOSÉ | Un picto fin au trait par ressource (pas par biome), plus net dans un médaillon quand la case est sélectionnée. |
