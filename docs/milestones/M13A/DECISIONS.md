# Décisions et choix à confirmer

## Propriétés

| Approche | Conséquence |
|---|---|
| Réutiliser la clé V1 quand elle est libre | Propriétés lisibles dans Obsidian. Le même type de stockage peut être partagé entre plusieurs domaines. |
| Demander une clé différente lors d’un conflit | Choix retenu pour le prototype. Une collision ne s’approprie aucune valeur officielle ou étrangère. |
| Préfixer systématiquement toutes les clés utilisateur | Évite certaines collisions au prix de noms externes moins naturels. Les clés de définitions partagées auraient toujours besoin de cohérence. |
| Adopter une propriété native déjà présente | Possible plus tard avec confirmation explicite et vérification d’identité, de type et de valeur. Une égalité ponctuelle ne prouve pas la propriété de la clé. |
| Registre global persistant | Peut aider si les changements de schéma deviennent fréquents. Les liaisons explicites de la note et le relevé des types suffisent à l’expérience de conversion. |

La configuration de type continue d’interpréter les défauts et règles. Le prototype accepte en entrée une table optionnelle des types Obsidian. Le passage en production devra vérifier comment obtenir cette table dans les versions prises en charge. Les valeurs YAML seules ne distinguent pas, par exemple, toutes les chaînes interprétées comme dates par l’hôte.

## Relations invariables et liens dérivés

Les relations `tc_relations` restent la source de vérité. Le prototype calcule un lien par relation résolue, puis déduplique les liens par destination pour la proposition `tc_related_notes`. Le chemin complet distingue deux titres identiques. Un chemin équivoque depuis la racine ou contenant de la syntaxe WikiLink réservée produit un diagnostic. Aucun UUID, rang ou type de relation n’est dérivé du lien.

| Stratégie | Navigation et graphe | Coût |
|---|---|---|
| UUID uniquement | Navigation dans Thoughtcraft. Aucun nouveau lien natif. | Aucun état dérivé écrit. |
| Projection affichée sans écriture | Lien cliquable dans Thoughtcraft. | Mécanisme simple. Les rétroliens et le graphe natif continuent de reposer sur les liens déjà stockés. |
| Liste gérée `tc_related_notes` à la racine | Les WikiLinks en propriétés sont documentés. Vérifier leur visibilité réelle dans le graphe et les rétroliens des versions ciblées. | Ajoute une écriture dérivée et nécessite une règle sur les changements externes, une preuve de propriété et une vérification du lien. |
| WikiLink enregistré dans chaque relation | Garde la proximité du lien et du type. | Propriété imbriquée peu intégrée et risque de faire diverger les deux valeurs. |
| Bloc dans le corps Markdown | S’appuie sur les liens Markdown ordinaires. | Modifie le texte utilisateur et complique la propriété du bloc. |

Pour une liste gérée, proposer une mise à jour lors d’un renommage ou déplacement uniquement si le même UUID reste résolu de façon unique et que la liste courante correspond à la dernière projection reconnue. Les remplacements manuels, suppressions de listes et listes préexistantes sans provenance restent en attente de validation. Une cible supprimée, illisible, indisponible, ambiguë ou introuvable conserve la relation et la liste publiée. Une vue peut signaler le lien périmé. Le statut de suppression explicite peut servir à proposer ultérieurement un nettoyage choisi, avec conservation du modèle métier.

Les types installés d’Obsidian exposent `MetadataCache.fileToLinktext()`, `getFirstLinkpathDest()`, `frontmatterLinks`, `getFrontMatterInfo()` et `FileManager.processFrontMatter()`. Lors de l’intégration, résoudre le lien depuis le chemin de la source et vérifier l’identité du fichier renvoyé. Obsidian peut réécrire les liens lors d’un renommage selon les réglages du coffre. Ce comportement peut aussi modifier une liste gérée et doit être traité comme un changement externe tant que la provenance n’a pas été établie. [Liens natifs](https://obsidian.md/help/links) · [API Obsidian installée](../../../package-lock.json)

**Décisions humaines avant intégration.** Valider la projection affichée sans écriture comme premier palier, ou autoriser la liste native si la recette confirme son intérêt. Si la liste est retenue, choisir entre une régénération explicitement confirmée après chaque conflit et une republication automatique limitée aux listes dont la provenance est vérifiable. Valider aussi le nom des clés contestées signalées par le plan. Les deux options de liste préservent les relations UUID.
