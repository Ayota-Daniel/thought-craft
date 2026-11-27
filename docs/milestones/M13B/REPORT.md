# Thoughtcraft — M13B

**Intégration technique livrée sous conditions. Activation générale suspendue.**

M13B intègre la lecture V1/V2 au plugin et conserve un seul modèle métier. Capture, Inbox, Card, Workspaces, Brainstorm et les vues Story utilisent ce modèle commun. Les écritures du plugin gardent le format des notes existantes. La distribution de recette crée toujours des notes V1. La distribution pilote peut créer des V2 avec un marqueur généré pour un coffre de fixtures.

| Référence vérifiée | Valeur |
|---|---|
| Départ | `feat/m13a-data-model-v2` à `0e7a5445ca23339e24efb100c0d5ef2da9a507da` |
| Ancêtre M12D | `1ce95bc1a8dbb00a604cec622c6f653ffe7f6c8a` |
| Empreinte du bundle M13A | `8bc98449d5ef1883ddc93780798e04182f99b1348a2ad7815b6dfe840c74019f` |
| Livraison | `feat/m13b-data-model-v2-integration`. Le manifeste externe identifie le commit exact et les empreintes. |

Les propriétés locales et les valeurs de schéma explicites sont lues à la racine du YAML. Une valeur de schéma supprimée rétablit l’héritage. Une valeur invalide est signalée et le Markdown reste accessible tant que l’identité est unique. Les nouvelles liaisons nécessitent un catalogue de types vérifié, disponible uniquement dans le pilote. Les clés restent stables si seul le libellé change.

Les relations gardent leurs UUID et leur type. Card peut afficher le WikiLink résolu depuis la source et les divergences d’une liste présente. Thoughtcraft ne publie aucune liste de liens. Le coffre de recette `links` contient une projection préremplie pour comparer Properties, rétroliens et graphe dans Obsidian.

La commande **Preview Data Model V2 migration** présente les fichiers et les propositions sans écrire. Le pilote indépendant applique le plan uniquement dans un coffre de fixtures qu’il a créé. Il relit la sauvegarde et le journal, détecte les modifications concurrentes observables, reprend à partir des états exacts avant/après et restaure les originaux dans le coffre intact ou dans une copie séparée. Sur la fixture M11, huit notes ont été converties, le rejeu a écrit zéro note et la restauration a retrouvé les SHA-256 de tous les fichiers originaux.

P0 conserve positions, groupes, appartenances et viewport pendant les échecs de lecture et les conflits. La disparition d’une identité dans l’index ne déclenche aucune purge. P1 bloque les mutations et la résolution métier pour les revendications dupliquées V1/V2, y compris celles d’une note contradictoire. La commande **Show conflicting note IDs** donne les chemins à examiner.

**552 tests sur 24 fichiers** couvrent les 524 cas de référence et 28 ajouts. Build, typecheck, lint et packaging ont réussi. Electron a échoué avant le renderer avec `ProcessSingleton — socket() EPERM`. La recette Obsidian, l’édition dans Properties et l’interopérabilité native restent à vérifier.

| Décision | Verdict |
|---|---|
| Poursuite du développement fonctionnel | Oui sur la branche dédiée et avec des fixtures isolées. |
| Fusion sur main | À différer jusqu’à la recette native et l’acceptation humaine. |
| Activation V2 sur un coffre réel | À différer. La création V2 et l’application sont réservées au pilote. |
| Publication publique | À différer. Aucune release. |

[Contrat et décisions](DATA-MODEL-V2.md) · [Migration et récupération](MIGRATION.md) · [Validation et recette](VALIDATION.md) · [Transmission](HANDOFF.md) · [Backlog visuel](../../design/VISUAL-BACKLOG.md)
