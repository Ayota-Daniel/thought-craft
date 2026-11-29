# Reprise de M16R

## Première exécution dans le terminal Linux du propriétaire

Les coffres existent déjà. Le runner démarre le lanceur Obsidian habituel avec un profil créé pour chaque test. Il vérifie le chemin du coffre avant de lancer les actions et utilise un port de débogage éphémère sur la boucle locale. L’accès au socket Unix et à la session graphique est requis. Les résultats de la session Codex montrent un refus avant que le renderer n’apparaisse.

```bash
cd /home/lordaction/Projects/thought-craft/.artifacts/M16R/code
node scripts/m16r-native.mjs run-oNVCBo
```

Les captures, journaux d’Obsidian et `report.json` sont sous `../evidence/run-oNVCBo/native-*`. Les empreintes après exécution sont collectées dans `.artifacts/m16-recette/run-oNVCBo/`. Indiquer que la commande a terminé suffit pour poursuivre depuis cet espace de travail. Si elle échoue avant d’afficher `Rapport`, conserver la dernière ligne.

## Une fois la première phase lue

```bash
node scripts/m16r-native.mjs run-oNVCBo remaining
scripts/m16r-historical.sh
```

Le premier appel exécute la matrice, le volume et l’interopérabilité. Les phases `matrix`, `volume` et `interop` peuvent être rejouées séparément sur une nouvelle série. Le second appelle les suites historiques avec le lanceur installé. Son adaptateur retire uniquement l’option `--no-sandbox` héritée de certains scripts de test pour conserver le sandbox normal. Le cache local 1.15.1 est copié dans les profils jetables. M11 dispose également du cache 1.14.5 conservé par les essais historiques. La version effectivement affichée figure dans les rapports des suites.

En cas de répétition d’un scénario muté, générer une nouvelle série avec `node scripts/m16-recette.mjs prepare ../../M16 --volume`. Utiliser le nouvel identifiant. Les chemins des fixtures portables doivent rester exactement ceux que le script affiche.

Le premier groupe manuel éventuel est limité à Properties, Bases et WikiLinks dans le coffre `interop`, si ces vérifications restent ouvertes après collecte. Poursuivre avec le transfert portable et le pilote notes V2 selon les lacunes réellement constatées. Voir les [points ouverts](OPEN-ISSUES.md) et le [guide M16](../M16/NATIVE-TEST-GUIDE.md).
