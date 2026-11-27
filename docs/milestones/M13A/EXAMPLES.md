# Exemples et provenance

## Mira, Character, jeu natif M3

Extrait de la note historique, avec son schéma associé. Le corps contient un paragraphe Markdown dont la dernière ligne se termine par deux espaces.

```yaml
bs_id: 615bd072-2c7e-4693-be72-3e15deaedaf3
bs_type: character
bs_workspace: novel
bs_properties:
  note:
    label: Local note
    type: text
    value: Personal
bs_schema_values:
  motivation: Find her brother
  role: supporting
  cost: -2.5
  secret: true
user_flag: keep
bs_future: keep
```

Extrait de l’aperçu V2. L’UUID, les dates, les relations, le corps, la clé étrangère `user_flag` et la clé inconnue `bs_future` sont conservés. Le schéma contient aussi `importance`, Rating de maximum et défaut 3. Ce défaut reste calculé, car aucune valeur explicite n’existe pour Mira.

```yaml
tc_data_version: 2
tc_id: 615bd072-2c7e-4693-be72-3e15deaedaf3
tc_type: character
tc_workspace: novel
note: Personal
motivation: Find her brother
role: supporting
cost: -2.5
secret: true
tc_properties:
  note:
    label: Local note
    type: text
    markdown_key: note
tc_schema_keys:
  motivation: motivation
  role: role
  cost: cost
  secret: secret
user_flag: keep
bs_future: keep
```

## La scène et son fil

L’extrait V2 d’« A promise at the orchard » garde le rang zéro, l’UUID de sa section et l’association réelle au fil. Une projection facultative en Obsidian pourrait produire `[[Brainstorm/Plot Threads/The stolen memory.md]]` à partir de l’UUID. Les positions du tableau ne participent pas au calcul.

```yaml
tc_story:
  section_id: 4047900b-2425-4580-b00a-3fd90650af6e
  order: 0
tc_relations:
  - id: f388affb-0107-4d38-acd9-978f67f35222
    type: related-to
    target_entity_id: ff3af2d1-2dee-4deb-bb76-b1a937085059
    created_at: 2026-10-30T22:43:34.896Z
```

## Collisions et personnalisation

Si `role` existe déjà à la racine de Mira, l’aperçu est bloqué. Choisir explicitement `character_role` pour la clé `role` du schéma `character` permet de conserver le champ étranger intact. Le champ `tc_schema_keys.role` vaut alors `character_role`, et le libellé visible continue à venir du schéma. Dans une autre note, une définition locale de Rating « Échelle ★ » peut utiliser `echelle`, avec une valeur numérique de zéro et un maximum de cinq stocké dans sa définition. Un renommage du libellé ne modifie pas la clé native.

## Coffres archivés et cas conceptuels

Les notes archivées sont des données fictives des anciens smokes. Les textes et les fichiers de configuration ont été copiés octet pour octet. Les ensembles copiés servent de coffres autonomes dans les tests, avec des relations dont la cible peut volontairement manquer dans le sous-ensemble.

| Dossier | Source | Données exercées |
|---|---|---|
| `config-v3` | `m3-1793220176867/vault` | Configuration v3 et premiers types, schéma et provenance. |
| `config-v7` | `m7-1793310254404/vault` | Configuration v7, Scene et Plot Thread. |
| `m3` | `m3-1793385775927/vault` | Parcours M3 rejoué sur config v8. Propriété locale, schéma et champs étrangers. |
| `m66` | `m6-6-1793385689347/vault` | 23 cartes liées à la disposition du coffre archivé, avec deux groupes et leur viewport. |
| `m7-upgrade` | `m11-upgrade-historical-m7-1793385607201/vault` | Notes produites dans le parcours M7 historique, puis réutilisées après le passage en v8. Type Memory et relation Echoes. |
| `m11` | `m11-fresh-1793400208880/vault` | Character, Scene, Location, Plot Thread, sections ordonnées et type Motif. |
| `conceptual` | Construit sur les formats V1 observés | Item, Skill, Mechanic, Quest, Research question, Hypothesis, Experiment, Result, Objective, Requirement, Decision et Task. Même champ numérique et trois types de relations personnalisés. Ces définitions existent uniquement dans la fixture. |

[Fixtures](../../../tests/fixtures/m13a/) · [Tests de conversion](../../../tests/data-model-v2.test.ts)
