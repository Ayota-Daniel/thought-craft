# Contrat JSON v1

Un template est un objet avec `kind: "thoughtcraft-template"`, `formatVersion: 1`, un `id` stable, une `version` entière positive de contenu, `name`, `description` et éventuellement `provenance: { "author": "…" }` et `introduction`.

| Champ | Contenu |
| --- | --- |
| `types` | Liste de `{ id, label, folderName, properties }` ou, pour un type natif seulement, `{ id, useBuiltin: true }` |
| `properties` | Schémas Core avec `key`, `label`, `type`, `retired` et selon le type `defaultValue`, `markdownKey`, `max` ou `options` |
| `relations` | `id`, `label`, `retired`, `sourceEntityTypeIds`, `targetEntityTypeIds`. Une liste vide accepte tout type activé. Les relations universelles sont héritées du Core. |
| `collections` | `id`, `label`, `typeId` et `hint` facultatif. L'ordre de la liste fixe celui des entrées de navigation. |
| `capabilities` | Liste vide ou `["story"]`, qui exige les identités natives de Story. |

Les deux versions jouent des rôles distincts. Une version de format inconnue est refusée. Une mise à jour du contenu augmente la version de contenu de la même identité. Le lecteur limite le fichier à 256 Kio et refuse le JSON ambigu, les champs inconnus, les références manquantes, les types invalides et les chemins non portables. Les libellés et les aides sont affichés comme texte. La capacité Story appelle le code existant du plugin.

Le format contient la configuration de départ. Les identités des notes, les articles Markdown, les propriétés locales des notes, les dispositions, préférences, journaux et clés techniques restent dans leurs supports existants. [Définitions officielles](../../../src/templates/official.json) · [Validation](../../../src/application/template-validation.ts)
