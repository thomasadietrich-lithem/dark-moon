# Plateforme de pilotage commune LTH Studio (AWS)

Demande de Thomas (2026-12-20) : une seule plateforme pour Cave Roller et Moon Crown, le même processus de mise à
jour, le même tableau de bord, et le moins de manipulations possible. Choix de Thomas (carte du 2026-12-20) :
**GitHub met AWS à jour à chaque fusion sur main**.

```
                      UNE fois                                    ensuite, à chaque fusion validée par Thomas
CloudShell ── installer.sh ──▶ pile lth-socle                     main de dark-moon ──▶ mooncrown-stats ──▶ lth-pilotage
              (accès GitHub sans clé,                             main de Leutenheim ─▶ caveroller-stats
               rôles par jeu, budget,                             (même workflow aws-jeu.yml, même deployer-jeu.sh)
               anomalies, réglages chiffrés)
```

## Fichiers

- `socle.yaml` : pile **lth-socle**. Fournisseur OIDC GitHub ; rôles `lth-github-caveroller`, `lth-github-mooncrown`,
  `lth-github-pilotage`, chacun limité aux ressources de son jeu (mêmes droits que les anciens rôles du PC) et pris
  **seulement** par la branche `main` de son dépôt ; plafond `mooncrown-limite-fonctions` ; budget `lth-compte-mensuel`
  avant crédits (10 %, 50 %, 100 %, prévision 100 %) ; détection d'anomalies (courriel quotidien dès 1 $).
- `installer.sh` : à lancer **une fois** dans CloudShell. Vérifie le compte (utilisateur `lth-deployer` présent),
  lit l'existant (fournisseur GitHub, moniteur d'anomalies), demande le mot de passe du tableau de bord et le courriel
  des alertes, les garde **chiffrés** dans Parameter Store (`/lth/pilotage/mot-de-passe`, `/lth/alertes/courriel`),
  installe le socle puis relit ce qu'il a créé. Relançable sans risque ; `LTH_CHANGER=1` pour changer les réglages.
- `deployer-jeu.sh` : la mise à jour d'UN jeu, identique pour tous (reprend TOUT_DEPLOYER.ps1) : empreinte du modèle,
  fichiers de la page qui ont changé, réouverture si le coupe-circuit a fermé, recalcul, vérifications en ligne.
  Chaque jeu le décrit dans son `aws/jeu.json`.
- `pilotage.yaml` + `deployer-pilotage.sh` + `portail/` : pile **lth-pilotage**, le tableau de bord commun. Une
  adresse, un mot de passe (utilisateur `lth`), un onglet par jeu. `/mooncrown/` et `/caveroller/` lisent directement
  les seaux privés des tableaux de bord des jeux et leurs fonctions d'étiquettes (rien n'est copié).
- `../../.github/workflows/aws-jeu.yml` : le workflow commun, appelé par `aws.yml` de chaque dépôt de jeu
  (Leutenheim l'appelle par `thomasadietrich-lithem/dark-moon/.github/workflows/aws-jeu.yml@main`).

## Ajouter un jeu

1. Dans son dépôt : `aws/jeu.json` et `.github/workflows/aws.yml` (copier ceux de Leutenheim).
2. Dans `socle.yaml` : un rôle `lth-github-<jeu>` ; relancer `installer.sh`.
3. Dans `pilotage.yaml` et `portail/index.html` : un onglet de plus.

## Sécurité (méthode d'audit de Thomas)

- Claude n'a aucun accès au compte. GitHub n'a aucune clé : il présente un jeton signé, valable une heure, accepté
  seulement pour la branche `main` du bon dépôt. Seules les fusions validées par Thomas arrivent sur `main`.
- Les dépôts sont publics, donc les journaux de GitHub aussi : le numéro de compte et les réglages sont masqués
  (`::add-mask::`), le mot de passe et le courriel ne sont jamais écrits ni affichés.
- Chaque rôle de jeu ne touche qu'à ses ressources ; CloudFront interdit par étiquette (`projet`) de toucher aux
  distributions des autres (non vérifié en vrai au 2026-12-20).
- Concession acceptée : les seaux des tableaux de bord des jeux et leurs fonctions d'étiquettes acceptent toute
  distribution CloudFront **de ce compte** (pour le tableau commun), toujours derrière un mot de passe.
- Forfait CloudFront Free : son API (`pricing-plan-manager create-subscription`) exige un pare-feu WAF fourni à part ;
  par prudence (leçon du pare-feu à 29 $/mois de NeuroVision), l'abonnement reste un geste guidé dans la console.

## État au 2026-12-20

Socle installé par Thomas le 2026-12-20 (première fois dans la région de CloudShell, gardé là : il ne contient que des choses globales). Jeton GitHub au format à numéros fixes (dépôts créés après juillet 2026) : les deux formats sont acceptés. Vérifié ici : `cfn-lint` des trois modèles, syntaxe des scripts, essai
de `deployer-jeu.sh` avec un faux AWS, maquette du tableau commun (capture) avec les données d'exemple des deux jeux.

## Utilitaire du bureau (2027-01-01)

Demande de Thomas : retrouver le mot de passe du tableau de bord et récupérer les chiffres sans ouvrir AWS.
`bureau/TABLEAU_DE_BORD.bat` + `.ps1`, à poser dans `LTH STUDIO\Outils LTH\`. Code du téléphone (utilisateur
`lth-deployer`, profil `lth-deploy` du PC), puis rôle `lth-deploiement-pilotage` (socle) qui ne sait que lire
`/lth/pilotage/mot-de-passe` et l'adresse de `lth-pilotage`. Menu : télécharger `data.json` et `tags.json` des deux jeux
dans `LTH STUDIO\Donnees tableau de bord\<date>\`, copier le mot de passe (effacé du presse-papiers après 60 s, jamais
affiché), ouvrir le tableau. Jetons en mémoire seulement. Essayé avec un faux AWS et un faux tableau (pwsh Linux).
