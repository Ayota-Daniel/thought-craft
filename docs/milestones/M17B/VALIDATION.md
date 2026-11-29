# Validation

| Contrôle | Résultat |
| --- | --- |
| Base M16R `148052c` | Build, lint et 591 tests dans 28 fichiers |
| `npm run check` | Build, typecheck, lint et 626 tests dans 29 fichiers |
| Tests templates | 35 cas, dont quatre combinaisons sur fichiers réels |
| Packaging | ZIP standard et pilote distincts, avec trois fichiers par distribution |
| Obsidian | Lancement avec profil isolé, arrêté avant ouverture sur `ProcessSingleton — socket() EPERM` |
| Recette ergonomique | À faire sur Obsidian |

Les tests couvrent les documents invalides, les ID dupliqués, les dossiers dangereux, le réemploi, les variantes, la protection Story, les aperçus périmés, la publication après sauvegarde vérifiée, une relecture divergente et l'export suivi d'une réinstallation. Les quatre tests sur fichiers comparent les notes existantes à l'octet près, contrôlent la configuration après rechargement et injectent une modification externe. Les suites historiques restent dans le même jeu de tests. Le test du Guide inclut le nouveau thème Templates.

Le [préflight](raw/native-preflight.txt) a échoué avant l'exécution du plugin. Une nouvelle tentative avec les mêmes restrictions n'aurait pas atteint les scénarios. Le [guide de recette](NATIVE-TEST-GUIDE.md) décrit la commande et les preuves attendues.
