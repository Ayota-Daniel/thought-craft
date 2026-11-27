# Intégration V1/V2 et décisions

## Format et coexistence

| Données | V1 | V2 |
|---|---|---|
| Version | Absence de marqueur V2 | `tc_data_version: 2` |
| Identité et contexte | `bs_id`, `bs_type`, `bs_workspace`, `bs_status`, `bs_created`, `bs_updated` | `tc_id`, `tc_type`, `tc_workspace`, `tc_status`, `tc_created`, `tc_updated` |
| Propriété locale | Définition et valeur dans `bs_properties` | Définition et `markdown_key` dans `tc_properties`, valeur à la racine |
| Schéma | Valeur explicite dans `bs_schema_values` | Correspondance définition → clé dans `tc_schema_keys`, valeur à la racine |
| Relations dirigées et typées | `bs_relations` | `tc_relations`, mêmes UUID et champs métier |
| Placement narratif | `bs_story` | `tc_story`, mêmes rangs et références |
| Projection native éventuelle | — | `tc_related_notes`, liste indépendante de la relation métier |

La [spécification M13A](../M13A/DATA-MODEL-V2.md) reste la référence pour les exemples et les métadonnées étrangères. Les clés réellement réservées sont mappées explicitement. Le corps, les tags, les alias, le YAML étranger et la représentation persistante des UUID survivent à la conversion. L’identité métier, comme en V1, compare les UUID sans tenir compte de la casse. Les identifiants des commandes, vues et plugin sont conservés.

Le dépôt Obsidian adapte les deux enveloppes au modèle `Entity`. L’index garde toutes les revendications UUID identifiables. Une note mixte cohérente peut être ouverte pour examen et ses mutations sont bloquées. Une enveloppe contradictoire ou de version inconnue reste indisponible à Thoughtcraft et ses revendications lisibles participent au contrôle des doublons. Une erreur de lecture conserve les dernières revendications connues. Les fichiers ordinaires restent en dehors de l’index et entrent dans l’inventaire des collisions.

## Chemins d’écriture

| Parcours | Comportement |
|---|---|
| Capture, Create From, Story et création de sections/scènes | V1 par défaut. Le build pilote exige son marqueur de fixture et `createV2: true` pour créer du V2. |
| Propriétés locales et schémas | Les writers historiques restent utilisés en V1. Les writers V2 agissent sur les valeurs natives et leurs liaisons. |
| Relations, ordre du Plot, associations aux Plot Threads | Mêmes commandes métier. Le dépôt traduit le résultat vers les champs de la version existante. |
| Renommage et corbeille | Identité, format et fichier revérifiés après lecture et avant l’action. Les chemins utilisent les API Obsidian. |
| Déplacement et changements de type ou de Workspace dans une note | Les événements Obsidian réindexent la note dans son format. Le plugin ne possédait pas de commande de réaffectation du type ou du Workspace d’une note. |
| Positions, groupes et viewport Brainstorm | Stockés dans la configuration existante. Une conversion n’écrit pas les dispositions. Seul un événement de suppression du coffre peut confirmer une suppression après vérification de la dernière revendication. |

Les writers V2 utilisent `Vault.process` après lecture stricte des octets. Le callback revalide le fichier, l’identité, le contenu, la révision d’index et le résultat de l’opération. Les writers V1 gardent `processFrontMatter` avec une vérification d’identité et de format dans le callback. Les API d’ouverture ou de mutation vérifient l’état d’index disponible, qui dépend des événements reçus d’Obsidian. L’application du pilote recompte et relit tous les chemins entre écritures. [API Vault](https://docs.obsidian.md/Plugins/Vault) · [Recommandations Obsidian sur le frontmatter](https://docs.obsidian.md/oo/plugin)

## Propriétés et collisions

| Type Thoughtcraft | Type Markdown/Obsidian | Contraintes Thoughtcraft |
|---|---|---|
| Text | Chaîne / Text | La chaîne vide reste une valeur explicite. |
| Number | Nombre / Number | Nombre fini, y compris zéro. |
| Rating | Nombre / Number | Entier compris entre zéro et le maximum configuré. |
| Boolean | Booléen / Checkbox | `false` se distingue d’une absence. |
| Select | Chaîne / Text | Option du schéma ou état vide autorisé par la définition. |

Pour un schéma, la clé persistante est `markdownKey` dans la définition ou, par défaut, sa clé technique existante. Une définition conserve son identité, ses contraintes et son libellé séparément. Une valeur héritée demeure calculée, même après retrait de la valeur native. Un renommage externe de clé locale produit un diagnostic. Une définition retirée conserve les données existantes. Les champs ambigus ou invalides se corrigent en Markdown, ou dans Card lorsque le champ de schéma reste identifiable.

Un champ étranger du même nom, une collision de casse, plusieurs liaisons vers la même clé dans une note ou des types incompatibles à l’échelle du coffre imposent une autre clé. Une proposition telle que `role_2` reste indicative jusqu’à vérification et confirmation. Les choix locaux sont liés à l’UUID. Un choix de schéma s’applique à toutes les notes du type et doit correspondre à une définition persistante confirmée avant application. Aucun registre global supplémentaire.

Obsidian associe un type à un nom de propriété à l’échelle du coffre. Les déclarations publiques installées exposent les propriétés de Bases, sans catalogue documenté des types configurés du coffre utilisable par cette intégration. Pour créer une liaison, le pilote exige son catalogue déclaré et vérifie les valeurs réellement présentes. La distribution de recette permet de lire et d’éditer des valeurs déjà liées et bloque la création d’une liaison dont le type n’est pas vérifié. [Obsidian Properties](https://obsidian.md/help/properties) · [Obsidian Bases](https://obsidian.md/help/bases)

## YAML et lien dérivé

Le codec `js-yaml` 4.3.2 déjà verrouillé devient une dépendance directe parce que le plugin l’utilise. Le codec CORE préserve le corps, le BOM et les séparateurs de lignes pris en charge. Il compare l’arbre YAML après rendu. La présentation du frontmatter admissible peut être normalisée. Les commentaires ou ancres possibles, alias partagés, clés de fusion, données YAML non sûres et texte UTF-8 invalide bloquent la réécriture V2 ou la conversion. Le comportement d’Obsidian pour les annotations via Properties ou `processFrontMatter` reste à mesurer.

`tc_relations` reste la source de vérité. La projection demande à Obsidian de calculer un chemin depuis la note source, puis vérifie que ce chemin résout le fichier identifié par l’UUID unique. Un lien introuvable, ambigu, ou dépendant d’un inventaire de lecture incomplet est retiré de l’aperçu seul. Si une liste persistante présente diverge, la Card le signale, sans la modifier. Une écriture manuelle n’affecte jamais le graphe métier. Aucun bloc de liens n’est ajouté au corps. Le pilote natif examine la liste déjà présente dans ses fixtures. La publication et toute régénération restent soumises à une décision humaine après recette.
