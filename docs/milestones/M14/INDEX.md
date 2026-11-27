# Structures, optimisations et protections

| Structure | M13B | M14 |
|---|---|---|
| `notesByPath` | Chemin → revendications UUID et entité facultative | Conservée. Un chemin contradictoire peut revendiquer plusieurs UUID. |
| `pathsById` | UUID → ensemble de chemins | Conservée. Seul un UUID revendiqué par un seul chemin disponible peut résoudre une entité métier. |
| `deletedIds` et `unreadable` | Suppressions confirmées et chemins dont la lecture a échoué | Conservées. Une lecture invalide conserve les revendications connues. Un changement de chemin ne constitue pas un signal de suppression. |
| Relations entrantes | Parcours de toutes les entités disponibles et de leurs relations | `sourcesByTarget` contient les chemins source par UUID cible. La requête consulte l’entité actuelle, vérifie l’unicité de la source et lit ses relations originales. |
| Instantané Inbox historique | Reconstruit et trié à chaque signal, même sans lecteur | Invalidé au changement et recalculé au premier accès. L’Inbox visible conserve sa requête et ses filtres existants. |
| Révisions de lecture | Dernier numéro pour tous les chemins déjà lus | Uniquement les lectures en vol. L’horloge globale utilisée pour les écritures V2 reste monotone. |

## Invariants et événements

- Les deux tables d’identité continuent d’assurer les accès directs par UUID et par chemin. Le registre inverse ne contient pas de copies d’objets Relation. Attach et detach, communs aux modifications et renommages, actualisent les chemins candidats. Une source en conflit est exclue des résultats jusqu’à résolution du conflit. Une cible orpheline ou ambiguë conserve les relations entrantes des sources disponibles.
- Le scan opère sur les mêmes lectures directes par lots de 20. Les revendications, conflits et échecs sont traités à mesure que les résultats arrivent. Les abonnés de vues reçoivent le signal de l’inventaire terminé. Les mutations visant une identité existante restent bloquées par `requireEntity` durant le scan. Une interruption ne publie pas l’état prêt. Les abonnés reçoivent les changements synchrones habituels après le scan, même lorsque plusieurs panneaux sont ouverts.
- Un fichier renommé est résolu directement dans le Vault. Les dossiers conservent le parcours par préfixe, y compris les dossiers dont le nom se termine par `.md`. La suppression d’un fichier connue par l’événement natif ou la corbeille utilise le chemin exact. Un résultat plus ancien dont la révision ou le handle ne correspond plus reste rejeté.
- Plot repère les sections par UUID. Plot Threads calcule les appartenances depuis les relations pertinentes dans les deux directions puis distribue les scènes dans l’ordre narratif existant. Les doubles associations n’ajoutent pas de lignes. Inbox ignore le graphe si le filtre des relations est inactif. Les dispositions Brainstorm, les notes YAML, la configuration et la logique d’écriture Story ne sont pas déplacées par ces projections.

## MetadataCache et limites d’hôte

`getFileCache` peut fournir une présélection de propriétés. Son contenu n’apporte pas de preuve de lecture des octets au moment du scan, et ne suffit pas pour distinguer une note ordinaire d’une note dont la syntaxe ou les identités exigent une vérification. `changed` donne le texte au moment de l’indexation par Obsidian et son contrat exclut les renommages. `resolved` décrit la résolution des liens. Ces mécanismes demanderaient une preuve native de fraîcheur, de complétude et de couverture des événements avant de réduire les lectures. Les cas d’UUID dupliqué, d’enveloppe contradictoire, de lecture échouée, de YAML annoté et d’inventaire de migration restent servis par les lectures directes. L’usage déjà établi du cache pour la résolution des WikiLinks demeure. [Contrats publics MetadataCache](https://github.com/obsidianmd/obsidian-api/blob/master/obsidian.d.ts)

Le plugin assemble les services, les réglages, les fenêtres et les événements dans `main.ts`. M14 y limite le changement à la transmission du type de l’événement de suppression. Les décisions de sécurité et de projection restent dans le dépôt de notes, l’index et les fonctions métier. `TFile`, l’ordre des notifications du Vault, `processFrontMatter` et `Vault.process` demeurent des contraintes de l’adaptateur Obsidian. L’index inverse et les projections se reconstruisent hors de l’hôte. Aucun système global de notifications, cache persistant ou nouvel index par Workspace.

[Tests M14](../../../tests/m14-performance-safety.test.ts) · [Récupération M12D](../../../tests/note-identity-recovery.test.ts) · [Écritures et récupération V1/V2](../../../tests/m13b-integration.test.ts) · [Décisions](../../architecture/ARCHITECTURE-DECISIONS.md)
