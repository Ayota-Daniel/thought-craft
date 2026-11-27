# Passation M14

Vérifier le manifeste, cloner le bundle M14 et utiliser `feat/m14-performance-architecture`. La distribution standard s’installe dans `.obsidian/plugins/thought-craft/` d’un coffre jetable. La création reste en V1. Le ZIP pilote conserve le marqueur et les restrictions de coffre jetable du contrat M13B.

## Retour à la recette native

- Tester un coffre V1/V2 mixte, le démarrage avec plusieurs panneaux Thoughtcraft visibles, et une lecture retardée sur chaque format. Comparer le YAML et `data.json` avant/après. Vérifier la géométrie Brainstorm, la présence des groupes et du viewport, les conflits d’UUID et l’ordre du Plot.
- Rejouer Location avec Entrée, le premier Workspace, m6 et m6-5, m10 avec son seuil historique de huit secondes, m11-fresh et m11-upgrade. Suivre la préparation du runtime et des fixtures dans la [validation M13B](../M13B/VALIDATION.md). Exécuter la recette V2, Properties, Bases, Dataview s’il est installé, rétroliens et graphe, migration, interruption et restauration sur des coffres dédiés.
- Garder les mesures natives séparées des [benchmarks Node sur disque](PERFORMANCE.md) et de l’ancien banc DOM. En cas de blocage persistant du préflight, documenter le résultat. Le préflight M14 a utilisé la commande ci-dessous avec le runtime Obsidian épinglé.

```bash
THOUGHTCRAFT_TEST_RUNTIME_ASAR=/chemin/obsidian-1.14.5.asar node scripts/smoke-m7.mjs
```

## Implications pour M15

Prendre l’ADR-019 comme direction, l’ADR-041 comme garantie actuelle et le pilote M13B comme preuve de conservation des octets. Cartographier d’abord les charges existantes de `data.json`, les versions, les inconnues et les sauvegardes. La portabilité future devra préserver les chemins d’origine, les références UUID, les positions dormantes, les Workspaces, les groupes, les viewports et la séquence Story. Vérifier les écritures partielles et les chevauchements de versions sur des copies avant de proposer un format d’installation. Les décisions sur la granularité et la récupération des fichiers de configuration relèvent de M15. Les changements d’hôte, la publication de `tc_related_notes` et l’activation V2 suivent leurs propres critères de validation.

Consulter le [registre](../../architecture/ARCHITECTURE-DECISIONS.md) à chaque milestone et garder le [backlog visuel](../../design/VISUAL-BACKLOG.md) à part.
