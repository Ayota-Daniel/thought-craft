# Thoughtcraft · Contrat des notes V2

Le Markdown reste maître du contenu, de l’identité et des valeurs explicites. Le moteur lit les formats V1 et V2 via des adaptateurs vers les mêmes entités, schémas et relations. Story conserve son extension facultative dans la note.

## Métadonnées de note

| V1 observé | V2 proposé | Règle de conservation |
|---|---|---|
| Aucun marqueur par note | `tc_data_version: 2` | Entier. Indépendant de `configVersion`. |
| `bs_id` | `tc_id` | Même UUID stocké, casse incluse. Comparaison d’identités insensible à la casse. |
| `bs_type` | `tc_type` | Même ID, standard, spécialisé ou personnalisé. |
| `bs_workspace` | `tc_workspace` | Même ID. La définition du Workspace reste dans la configuration. |
| `bs_status` | `tc_status` | `inbox`, `exploring` ou `archived`. |
| `bs_created`, `bs_updated` | `tc_created`, `tc_updated` | Chaînes ISO existantes. La conversion conserve les dates utilisateur. |
| `bs_properties` | `tc_properties` et valeurs à la racine | Une entrée par clé locale existante. Retirer `value` de la définition, ajouter `markdown_key` et déplacer la valeur à cette clé native. Garder libellé, type, contraintes et champs supplémentaires de la définition. |
| `bs_schema_values` | `tc_schema_keys` et valeurs à la racine | Mapping clé de schéma → clé Markdown pour chaque valeur déjà explicite. Une valeur absente reste absente. Le défaut reste dans le schéma. |
| `bs_relations` | `tc_relations` | Liste ordonnée. Relation dirigée où la note porte la source, et chaque entrée garde `id`, `type`, `target_entity_id`, `created_at` et tout champ supplémentaire. |
| `bs_story` | `tc_story` | Mapping intact, dont `section_id`, `order` et extensions. Aucune renumérotation. |
| — | `tc_related_notes` | Réservé pour la projection facultative des liens natifs. Absent de la sortie du convertisseur M13A. |

Plot Threads sont des entités, y compris les types historiques personnalisés compatibles. Les associations scène–fil restent les relations existantes. Les positions, zooms, groupes, appartenances et références dormantes de Brainstorm restent dans `data.json`. Les types globaux et schémas viennent de `entityTypes`, le vocabulaire relationnel personnalisé et les expériences activées des Workspaces viennent de `workspaces`. Les versions historiques sont indépendantes du format de note. La création des Workspaces historiques par l’adaptateur existant et la séparation future des configurations restent deux sujets distincts. [Inventaire V1](../../audits/M12A/DATA-MODEL.md)

La liste ci-dessus est exhaustive pour le préfixage des clés V1 réservées. Les occurrences dans le corps, les autres clés `bs_*` et `tc_*`, les textes utilisateur, les valeurs de plugins, les tags, aliases et WikiLinks ordinaires gardent leur valeur. Le convertisseur supprime uniquement les anciennes clés répertoriées après transfert. Les noms du plugin, des commandes, des vues et les identifiants métier existants continuent d’être utilisés.

## Définitions et valeurs natives

| Type Thoughtcraft | Type de propriété Obsidian visé | Contrat |
|---|---|---|
| Text | Text | Chaîne, y compris chaîne vide. |
| Number | Number | Nombre fini, éventuellement négatif ou décimal. |
| Rating | Number | Entier entre zéro et le maximum entier de sa définition. |
| Boolean | Checkbox | Booléen `true` ou `false`. |
| Select | Text | Chaîne identique à une option autorisée. La liste reste dans la définition. |

L’identité d’une propriété locale est le couple UUID de la note et ancienne clé. Celle d’une propriété de schéma est le couple ID de type et ancienne clé de définition. Le libellé reste modifiable, y compris avec des caractères non latins. Le nom YAML, explicitement lié depuis la note, est stable et peut être choisi indépendamment. Les candidats sont des clés snake_case selon les règles V1, hors préfixes réservés et propriétés intégrées `tags`, `aliases`, `cssclasses` et variantes historiques. Une retraite conserve les valeurs. Une définition réellement absente laisse les anciennes valeurs en attente de décision, avec les octets originaux disponibles.

Le contrôle de collision s’effectue dans la note puis à l’échelle de l’inventaire. Une clé déjà possédée par la note est un conflit, même si elle contient la valeur attendue. Deux définitions locales et de schéma peuvent avoir le même libellé avec des clés différentes. Des notes distinctes peuvent partager une même clé native si son type de stockage est compatible. Les valeurs existantes et, quand il est fourni, le catalogue de types Obsidian participent à la vérification. Un type inconnu, vide ou non pris en charge peut exiger une décision. Les décisions explicites de remappage suivent la définition de schéma pour toutes ses notes, ou l’identité locale pour une seule note.

Obsidian associe le type de propriété au nom dans tout le coffre. Les propriétés imbriquées se consultent en mode Source. Les scalaires de note sont accessibles à Bases, par exemple `note.effort`, et Dataview expose les champs du frontmatter à ses requêtes. L’expérience d’édition, la configuration des types et les différences d’inférence sont à vérifier dans Obsidian. [Properties](https://obsidian.md/help/properties) · [Bases](https://obsidian.md/help/bases/syntax) · [Dataview](https://blacksmithgu.github.io/obsidian-dataview/annotation/add-metadata/)

## Lecture et coexistence

| Note | Traitement du prototype |
|---|---|
| Ordinaire | Sans clé réservée reconnue. Aucun plan de modification ou d’adoption. |
| V1 valide | Conversion vers un aperçu V2, puis relecture et contrôle des valeurs. |
| V2 valide | Adaptation vers le modèle métier existant. Aucun aperçu d’écriture. |
| Mixte | Les clés simples peuvent être rapprochées si leurs valeurs concordent et que les liaisons de propriétés restent au format V1. Une conversion déjà partiellement aplatie exige une décision. |
| Ambiguë | Deux valeurs pour une clé, UUID partagé, liaison native manquante ou incompatibilité. Aucun aperçu d’écriture pour cette note. |
| Invalide ou indisponible | La syntaxe illisible ou le fichier illisible bloque le plan global d’application. Les données lisibles mais invalides restent des diagnostics par note. Un UUID lisible peut toujours signaler un conflit. |

Une note ordinaire reste une destination de lien Markdown ordinaire. Son adoption future demanderait une action explicite et une résolution des collisions de propriétés. Les liens ne sont pas importés comme des relations Thoughtcraft par la conversion.
