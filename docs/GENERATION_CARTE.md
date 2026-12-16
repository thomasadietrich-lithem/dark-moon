# DARK MOON — règles de génération de la carte

> Révision 15 · 2026-12-16 · tenu par la conversation « build ». Une ligne par règle, avec les mots de Thomas.
> Script de référence : `art/carte_v12.py <découverte> <relief> <graine> <saison>` (il exporte un sol 2560 × 1440 par saison et les calques eau / glace / nuages / régions en 1280 × 720 pour la démo animée) du dépôt (les versions précédentes sont gardées).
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
| Pré | DÉCIDÉ | 21 % | Herbe, fleurs rares, quelques arbres isolés. Toujours de la nourriture. |
| Friche | PROPOSÉ (v11) | 34 % | **La case sans ressource, catégorie à part** (Thomas : « les tuiles qui ne proposent pas de ressources doivent être une catégorie de tuile à part »). v11 : un ancien champ laissé à l'abandon : sillons effacés (un sens par case), touffes d'herbe sèche, cailloux, quelques ronces et souches, rares arbres isolés. |
| Bois | DÉCIDÉ | 19 % | Une ou deux clairières par bois (v11). Couvert d'arbres variés : feuillus (parfois à deux lobes), conifères en étoile, bouleaux clairs ; teinte et taille au hasard pour chaque arbre (« diversifie un peu les arbres »). |
| Plateau rocheux | PROPOSÉ (relief par défaut) | 13 % | Sommet plat, falaise visible au sud, ombre portée, **plateau dans le plateau** quand la case est grande (sommet compact, jamais en ruban), falaises plus hautes (v11), roche de la même couleur à chaque saison (lisible en automne), **une ou deux rampes avec un sentier** pour monter depuis les cases voisines (Thomas : « les montagnes doivent rester accessibles à un ou plusieurs endroits … pour éviter un effet mur »), rares arbres sur le dessus. Thomas : « À la place des montagnes, que penses-tu de plateaux rocheux ». |
| Montagne | OPTION gardée | (20 %) | Pics plus grands que les arbres, plus hauts au cœur de la région. « Garde les options de côté » : `carte_v5.py <identité> montagnes`. |
| Lac | DÉCIDÉ | 9 % | Forme au hasard, rives arrondies, ne couvre pas toute la case (Thomas, 2026-12-16 : « lac à forme plus aléatoire qui ne couvre pas toute la case ») ; roseaux autour ; jamais au bord de l'île. |
| Landes maudites | DÉCIDÉ | 4 % | Bruyère violette, arbres morts, pierres levées. « Raréfie les zones maudites. » **Pas de ressource pour l'instant** (Thomas, 2026-12-16). |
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

## 9. Animation (démo 0.0.5)
| Élément | Statut | Détail |
|---|---|---|
| Eau | DÉCIDÉ | Reflets qui scintillent et glissent sur les fleuves et les lacs (« commencer à animer un peu l'eau »). |
| Voiles de nuages | DÉCIDÉ | Nuages très fins qui passent lentement, avec leur ombre au sol. |
| Oiseaux | DÉCIDÉ | Seuls ou en V de 3 à 7, avec leur ombre, toutes les 5 à 12 secondes. |
| Saisons | PROPOSÉ (v10) | Quatre sols dessinés avec le même décor au même endroit, fondus l'un dans l'autre sur 30 jours autour de chaque changement de saison ; la neige arrive et fond par plaques (v11). Été = palette de base, la plus lumineuse. Automne : feuillus or et roux, quelques rouges, peu de couleurs (v11), écran plus rouge-orangé, feuilles qui tombent. Hiver : neige au sol, feuillus et bouleaux nus, conifères poudrés, lacs gelés sauf une bande d'eau le long des rives et quelques trous d'eau libre pour la pêche, plus de voiles, grisaille, neige qui tombe, pas d'oiseaux. Printemps : prés plus verts et fleuris, feuillages tendres, quelques arbres en fleurs, pétales. |
| Pleine lune | PROPOSÉ (v12) | Autour de chaque pleine lune (environ deux jours), le temps ralentit (jusqu'à quatre fois), la carte passe au bleu nuit, lumière d'argent venue du haut à gauche, reflets argentés ; ambiance inquiétante : lueur rougeoyante qui respire en bas de l'écran et feux follets qui montent en vacillant ; ni éclaircies ni oiseaux. |
| Lune de sang | PROPOSÉ (0.0.9) | « Année 1, une lune de sang à la fin de l'année ; année 2, 2 ; année 3, 3 ; année 4, 4. » Réparties dans l'année, la dernière étant la dernière pleine lune. Nuit rouge sombre, lune rouge, lueur plus haute, feux follets rouges. Pleines lunes blanches : lueur froide et feux follets pâles (« les pleines lunes blanches n'ont pas les billes / effet en bas »). |
| Grande lune | PROPOSÉ (0.0.9) | Dans le bandeau du haut, à gauche : année et date, la phase du jour, son halo la nuit, « Pleine lune » (ou « Lune de sang ») et le nombre de jours. |
| Routes | PROPOSÉ (v13) | « Il doit y avoir davantage de logique dans le tracé, voire en faire moins. Ils doivent quitter la carte à plusieurs endroits. » Deux grands axes d'une côte à l'autre (ouest-est et nord-sud), prolongés sous les nuages hors de la carte ; puis un embranchement court vers chaque carrière, plateau et un pré sur deux, s'il n'y a pas déjà une route à moins de 30 px. Ils évitent bois et landes maudites, montent sur les plateaux par les rampes. Un pont de bois là où une route croise une rivière. |
| Brouillard | PROPOSÉ (v11) | Le nuage déborde d'environ 8 pixels sur les cases visibles ; sur les cases voisines il vit et s'éclaircit très discrètement par endroits (« laisser passer très discrètement ce qu'il y a dessous ») ; les cases lointaines restent un nuage uni ; à la découverte, il recule depuis le centre de la case. Frontières des voisines en pointillé doux. |
| Calendrier | DÉCIDÉ (0.0.9) | 4 années en 20 minutes : ×1 = 1,5 jour par seconde, ×2, ×3. 12 mois de 30 jours ; printemps mars-mai, été juin-août, automne septembre-novembre, hiver décembre-février ; pleine lune tous les 29,5 jours (12 par an). Frise : mois, picto de saison, pleines lunes de l'année en cours, curseur. Départ le 15 juin de l'année 1. |
| Profondeur | PROPOSÉ (v10) | Au déplacement, le sol traîne un peu, les nuages, les voiles et les oiseaux filent davantage, selon la vitesse de la caméra ; tout revient en place à l'arrêt. |
| Zoom | DÉCIDÉ | Amorti (glisse vers sa cible), élan au lâcher du glisser. Sol en 2560 × 1440 (v11) : net jusqu'à environ ×2, encore correct à ×4. On peut reculer à ×0,85 et dépasser le cadre d'environ 14 %. |
| Performance | À MESURER | Jamais mesurée sur téléphone. |

## 10. Contenu des cases (PROPOSÉ)
| Règle | Statut | Détail |
|---|---|---|
| Cases vides | DÉCIDÉ à 40 % | Thomas : « Case vide, 40 % ». v10 : ce sont les friches (environ 34 %) et les landes maudites (environ 4 %). Avant : environ la moitié des cases ne contient rien d'utile (paysage seulement). Thomas : « Il faut des tuiles très fréquentes qui ne servent à rien. » Repère : sur la capture d'After Inc. fournie, environ la moitié des cases n'a ni marque ni contour (estimation à l'œil sur une seule image). |
| Cases à ressource | PROPOSÉ | Une seule ressource par case, toujours présente : pré → nourriture, bois → bois, lac → pêche, argilière → argile, plateau → pierre (70 %) ou fer (30 %). **Pas de poisson dans les rivières** (Thomas). |
| Cases spéciales | PROPOSÉ | Environ 15 % : danger, ruines, reliques (surtout dans les landes maudites). |
| Argilière | DÉCIDÉ | « Implémente argile. » Biome à part (au plus 3), toujours un pré voisin d'un lac ; v11 : **à l'état sauvage**, seulement des trous d'eau boueuse aux berges d'argile rouge (« elle a juste les trous de flotte avant aménagement »). **Une fois la carrière construite** : gradins, strates, déblais, chemin (dessin de la v10 gardé pour plus tard). |
| Fer | PROPOSÉ (v10) | « Propose autre chose pour le design des veines. » Affleurement : amas de roches de minerai sombres aux reflets rouille au centre du plateau, sol taché de rouille autour, coulures rouille sur la falaise. Environ un plateau sur trois. |
| Lumière | DÉCIDÉ | « Ajoute de la lumière intelligente » : occlusion au pied des bois et des falaises, clair de lune du nord-ouest, éclaircies qui glissent (démo). |
| Ordre des calques | DÉCIDÉ | Sol, eau, éclaircies, ombres, voiles fins, oiseaux, puis brouillard : voiles et oiseaux passent sous les nuages de brouillard. |
| Pictos | PROPOSÉ (v0.0.8) | « Quelque chose de 3D, toujours en blanc / transparent. » Faces de différentes opacités, liseré sombre fin. Pierre = cube, fer = chariot de mine, bois = rondin, argile = briques, pêche = poisson et filet, nourriture = gerbe de blé. Cases cachées qu'on peut explorer = boussole. « Un picto non sélectionné doit être légèrement transparent, et blanc plus ferme si sélectionné » : 62 % au repos, 100 % sélectionné, plus grand dans un cercle clair. Une case cachée sélectionnée affiche « Terre inconnue ». |
| Exploration | DÉCIDÉ | « On ne doit pouvoir explorer que les zones qui touchent une zone actuellement découverte. » Les frontières de ces voisines se voient sous le nuage ; les cases lointaines restent un nuage uni. |
| Élevage | PROPOSÉ (v14) | « Certains champs doivent être des tuiles élevage (bétail / vaches). » 40 % des prés à nourriture : un enclos de piquets avec une ouverture, décalé du picto, et 6 à 9 vaches (pie noire ou rousses), dedans et autour. Picto : une vache en 3D. |
| Routes sinueuses | PROPOSÉ (v14) | « Des routes plus sinueuses, pas des lignes droites. » Grandes ondulations dans le coût du tracé, puis une ondulation de part et d'autre (4 à 5 px), nulle aux deux bouts. |
| Prés autour des lacs | PROPOSÉ (v14) | « Les zones vertes à proximité de l'eau moins franches, plus adoucies. » Couleur fondue avec les alentours et un peu moins saturée. |
| Statuts de case | PROPOSÉ (0.0.9) | Possédée : bord vert pulsant ; conquête en cours : pointillés vert-jaune qui tournent ; corruption en cours : pointillés pourpres qui tournent ; corrompue : bord rouge pulsant et voile rouge léger. La colonie de départ est possédée. |
| Sélection | PROPOSÉ (0.0.9) | Sans cercle : frontière épaisse dorée, picto agrandi en blanc plein. Friche : sac barré, pas de texte « Rien à exploiter ». |
| Neige sur les arbres | PROPOSÉ (v15) | « Applique de la neige sur le dessus de certains arbres. » En hiver, environ 45 % des feuillus gardent une couronne sombre coiffée de neige ; les conifères ont un chapeau de neige. Bouleaux adoucis, moins de fleurs au printemps. |
| Territoire | PROPOSÉ (0.0.11) | Une seule frontière autour de toutes les cases possédées, lissée, sans angles brusques ; épaissie encore en 0.0.11 (« Épaissis les frontières »), comme la sélection, les statuts et les voisines explorables. Une case cachée sélectionnée affiche « Explorer », plus « Terre inconnue ». |
| Citadelle et départ | PROPOSÉ (0.0.10) | Citadelle sur la case visible la plus centrale (ni lac ni landes), plus ses 2 voisines les plus proches : 3 cases découvertes au départ. |
| Révélation | PROPOSÉ (0.0.10) | « Au moment de découvrir une tuile, le picto ressource apparaît à la fin » : fondu 0,6 s après le recul du brouillard. |
| Liaisons par la terre | DÉCIDÉ (0.0.12) | Deux cases voisines sont reliées si au moins 4 points de leur frontière sont hors de l'eau, ou si un pont de route les relie (`art/export/ponts.json`, sorti par `carte_v15.py`). On n'explore et ne revendique que par ces liaisons. |
| Recul du brouillard | DÉCIDÉ (0.0.12) | « Le brouillard se retire en direction de l'inconnu » : le cercle part du côté des cases connues. |
| Annexion | DÉCIDÉ (0.0.13) | Retour à la mécanique précédente (Thomas) : la frontière change d'un coup à la fin de l'annexion. Le code de l'avancée progressive reste dans `carte.ts` (non utilisé). |
| Pictos de ressources | DÉCIDÉ (0.0.13) | Style « Contour » (fil assets, `art/export/pictos/`, scripts dans `art/pictos_contour/`) ; l'or, la population et la Peur ne sont pas encore faits dans ce style. |
