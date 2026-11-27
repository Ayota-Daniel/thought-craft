# Thoughtcraft · M13A Foundations

**M13A terminé pour la spécification et le prototype. L’activation en production demande une recette native et une décision sur la publication des WikiLinks dérivés.**

« Donner forme aux idées, quelles qu’elles soient, en toute liberté. »

| Référence | État |
|---|---|
| Départ | Bundle M12D vérifié par SHA-256. Branche d’origine `fix/m12d-data-safety` et commit `1ce95bc1a8dbb00a604cec622c6f653ffe7f6c8a`. |
| Ancêtres vérifiés | `297fc8e`, `69a173c`, `b6230b6`, `ff23a7a`, `7f72c71` et `16a577d`. |
| Livraison | `feat/m13a-data-model-v2`, SHA final consigné dans le manifeste de livraison. Bundle clonable avec historique complet. |
| Production | Entrées et distribution M12D byte pour byte, sans chemin d’activation. |

Le format V2 utilise `tc_data_version: 2`, conserve les UUID et types, et rend les valeurs personnalisées accessibles comme propriétés scalaires. Les liaisons conservent les définitions, les contraintes et les clés existantes. Un défaut hérité reste hérité. Les relations dirigées et typées conservent leurs UUID. L’expérience de WikiLinks fournit une proposition, sans publication. Le plan de migration sauvegarde les textes d’origine et vérifie l’inventaire avant reprise. Un UUID dupliqué bloque tous ses chemins et une note illisible bloque l’application. Les positions, groupes et rangs de Story sont conservés.

**524 tests passés dans 23 fichiers**, avec comparaison directe des 39 notes natives archivées et 12 notes conceptuelles. Le lanceur Obsidian reste bloqué par la socket Unix d’Electron. Les résultats YAML et de reprise sont reproductibles avec les fixtures. Le rendu Properties, les rétroliens, la concurrence réelle et l’écriture/restauration dans Obsidian restent des conditions d’intégration.

Les décisions à prendre avant M13B concernent l’acquisition des types natifs, les clés bloquées nécessitant un choix, le mode de projection des liens et les autorisations de republication. Le rapport de livraison M12D et le backlog visuel restent dans l’historique. Aucun changement sur le coffre utilisateur.

| Document | Contenu |
|---|---|
| [DATA-MODEL-V2](DATA-MODEL-V2.md) | Clés, structures, types et coexistence |
| [DECISIONS](DECISIONS.md) | Alternatives, liens et arbitrages humains |
| [MIGRATION-PLAN](MIGRATION-PLAN.md) | Prévisualisation, sauvegarde, reprise et transaction future |
| [EXAMPLES](EXAMPLES.md) | Comparaison V1/V2 et provenance des fixtures |
| [VALIDATION](VALIDATION.md) | Commandes, résultats et limites natives |
| [HANDOFF](HANDOFF.md) | Séquence d’intégration M13B |
