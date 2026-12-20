# Lanceur LTH Studio : un seul bouton pour tous les jeux

À déposer à la racine de `LTH STUDIO` sur le PC de Thomas :

```
LTH STUDIO\TOUT_DEPLOYER_LTH.bat
LTH STUDIO\Outils LTH\TOUT_DEPLOYER_LTH.ps1
```

1. Un seul code du téléphone : la session dure 1 heure et reste en mémoire. Elle est passée aux outils de chaque jeu par la variable `LTH_SESSION_JSON` du processus, jamais écrite sur le disque.
2. L'outil de chaque jeu montre ce qui partirait (`LTH_MODE=apercu`, code de sortie 10 = il y a quelque chose à envoyer).
3. Un seul « O ».
4. Chaque jeu est envoyé par son propre outil (`LTH_MODE=envoi`), avec son propre rôle AWS (`lth-deploiement-stats` pour Cave Roller, `lth-deploiement-mooncrown` pour Moon Crown).

Les `TOUT_DEPLOYER.bat` de chaque jeu marchent toujours seuls. Pour ajouter un jeu, il suffit d'ajouter une ligne à `$Jeux`. Son `commun.ps1` doit connaître `LTH_SESSION_JSON` et `Confirmer`, comme Cave Roller (dépôt Leutenheim) et Moon Crown.
