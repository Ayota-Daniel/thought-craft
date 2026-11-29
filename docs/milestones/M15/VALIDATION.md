# Validation M15

| Contrôle | Résultat |
|---|---|
| M14 restauré depuis le bundle vérifié | **557 tests sur 25 fichiers**, build, typecheck, lint et ZIP standard reproduit avec l’empreinte annoncée. |
| M15 | **579 tests sur 26 fichiers**, dont **22 nouveaux cas**, build, typecheck, lint. Typecheck explicite du runner M15. |
| Modes historiques | Fixtures v3, v7 et v8, chargement sans basculement, captures historiques, champs étrangers conservés. |
| Migration | Plan sans modification du coffre, créations et basculement contrôlés, rejeu, vérification de journal, interruption et restauration avec UTF-8, BOM et CRLF. |
| Concurrence | Sauvegardes types, Workspaces, tableau et préférence en parallèle, refus d’une session périmée, changement externe et fichier momentanément absent. |
| Fonctionnalités | Capture, Inbox, propriétés utilisées par Card, Workspaces narratif et non narratif, relations, Brainstorm, Plot et fils sur une copie mixte. Les suites existantes couvrent les autres formes de ces parcours. |
| Packaging | ZIP standard et ZIP pilote, avec manifeste d’empreintes et vérification par clonage. |
| Obsidian 1.14.5 | Préflight effectué avec le runner M7 et un coffre isolé. Electron échoue avant le renderer dans ProcessSingleton, `socket() EPERM`. |

[Journal M14](raw/m14-check.txt) · [Journal M15](raw/check.txt) · [Préflight natif](raw/native-preflight.txt) · [Parcours sur disque](raw/portability-smoke.txt)

## Recette sur hôte autorisé

- Refaire la migration d’un coffre historique et l’ouverture d’une fixture vide, puis le transfert complet et la copie sans notes. Vérifier le redémarrage, l’attachement après déplacement manuel, l’édition d’un fichier en dehors d’Obsidian, le refus de sauvegarde et la relecture après retour du fichier. Conserver des empreintes avant et après chaque étape.
- Exercer les interruptions et récupérations en vérifiant le comportement public de `DataAdapter.process`, le fichier caché de configuration et la création du document visible. Tester avec deux panneaux ouverts. Comparer l’état affiché à ce qui est enregistré. Recetter Location avec Entrée et le premier Workspace.
- Rejouer locaux m6, m6-5, m10, m11-fresh et m11-upgrade sur les coffres historiques habituels. Le seuil M10 demeure **huit secondes**. Refaire la géométrie Brainstorm et la recette M13B de Properties, Bases, Dataview si installé, rétroliens, graphe, migration V2, interruption, reprise et restauration dans des fixtures dédiées.

La validation sur disque et les projections Node restent indépendantes des conclusions en natif. L’essai Obsidian disponible s’est arrêté avant les interactions. Les recettes historiques et interopérables restent ouvertes. [Préparation du runtime](../M13B/VALIDATION.md)
