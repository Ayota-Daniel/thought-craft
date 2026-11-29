# Thoughtcraft — M15 Portable Creative Data

**Intégration technique livrée sous conditions. Activation générale suspendue.**

M15 part du bundle vérifié de `feat/m14-performance-architecture`, commit `68f1e75072ae0524260bdd8c6d37a89811a07efd`. Sont notamment ancêtres M13B `af23deb4`, la mesure M14 `93e2890`, M12D et les dix modifications historiques. La branche de livraison est `feat/m15-data-portability`. Le manifeste donne son commit exact et ses empreintes.

Les définitions de types et leurs schémas, le dossier de capture, les Workspaces et leurs vocabulaires et expériences, ainsi que les tableaux Brainstorm, passent dans `Thoughtcraft/project.json` v1. Les préférences locales, les champs inconnus de la racine et le pointeur restent dans `data.json`. Un document unique évite de coordonner plusieurs fichiers créatifs pour chaque sauvegarde. Les notes, leurs UUID, leur format V1/V2, leurs relations et leurs rangs restent à leur emplacement.

Le basculement se fait sur confirmation, après sauvegarde vérifiée et comparaison de la destination. La file de sauvegarde sérialise les writers. L’adaptateur compare les octets, vérifie après remplacement et retient les publications incertaines. Un pointeur indisponible ou un fichier modifié bloque les opérations sensibles. Les interruptions et les retours arrière sont couverts sur fichiers réels. La restauration sur place exige l’accord exact des fichiers. La copie séparée conserve le projet actif et restaure les octets sauvegardés dans un nouveau coffre.

La migration, le rejeu et la restauration M11 ont été vérifiés sur disque. Le transfert complet vers une installation neuve retrouve huit notes et le même fichier portable. Le transfert de la configuration seule en charge zéro et conserve les références dormantes. Le scénario mixte automatisé vérifie une édition V2, une capture V1, l’ordre Story, les appartenances, le viewport et le rejet d’un UUID dupliqué. Aucun coffre utilisateur n’a été ouvert.

**579 tests sur 26 fichiers**, dont les 557 tests M14 et 22 nouveaux. Build, typecheck, lint et packaging vérifiés. Le préflight Obsidian échoue toujours avant l’interface avec `ProcessSingleton — socket() EPERM`. Sur 25 000 notes, la reconstruction médiane du rejeu M14 est de 570 ms et celle de M15 de 609 ms, avec une notification et le même nombre de lectures. À 10 000 positions, sauvegarder le viewport portable prend environ 29 ms sur le banc Node.

Le registre conserve ses 47 ADR historiques et ajoute quatre décisions M15. Elles précisent l’ADR-019 (données portables) et l’ADR-041 (sérialisation). La politique multi-appareils, l’activation et les garanties natives restent à valider. La passation vers la future recette Story décrit les essais concernés. M16 reste à démarrer.

| Décision | Verdict |
|---|---|
| Poursuite fonctionnelle | **Oui**, sur la branche dédiée et avec les fixtures de recette. |
| Fusion sur `main` | **À différer** jusqu’à la recette native et à l’accord du propriétaire. |
| Activer le stockage portable sur un coffre réel | **À différer** jusqu’à validation native de la migration, de la concurrence et de la récupération. |
| Activer les notes V2 sur un coffre réel | **À différer**, avec les conditions M13B. |
| Publication publique | **À différer.** |

[Inventaire](STORAGE-INVENTORY.md) · [Contrat](PORTABLE-CONFIG.md) · [Migration et récupération](MIGRATION.md) · [Portabilité](PORTABILITY-TESTS.md) · [Validation](VALIDATION.md) · [Performances](PERFORMANCE.md) · [Passation](HANDOFF.md)
