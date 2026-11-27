# Planifier, reprendre et vérifier

## Ce qui est exécutable en M13A

1. Le banc fournit un inventaire en lecture seule, des textes Markdown, la configuration brute et éventuellement le catalogue natif.
2. `inspectNote` reconnaît la version, conserve chaque revendication UUID lisible, reconstitue l’entité V1 ou V2 et contrôle les définitions et les valeurs.
3. `planMigration` détecte collisions, types incompatibles et raisons de blocage. Un aperçu est disponible uniquement pour une note convertible sans conflit local. En présence d’un blocage global, la prévisualisation peut être consultée, mais aucune opération n’est éligible.
4. `backupFromPlan` produit le manifeste expérimental des textes originaux et des octets de configuration. `checkResume` compare cette sauvegarde et l’inventaire courant avant de retourner les chemins encore éligibles et ceux déjà convertis. Ces API n’ouvrent aucun fichier en écriture.
5. Les tests simulent l’écriture interrompue en substituant l’octet final d’une note dans l’inventaire. Un texte égal à la sortie du plan est considéré appliqué. Un texte égal à l’original reste éligible. Un troisième état, un chemin déplacé, un nouveau fichier, une configuration modifiée ou une sauvegarde incorrecte bloque la reprise.

Le corps, le BOM et les retours de ligne qui le délimitent sont préservés. L’aperçu normalise la présentation du YAML et compare toutes ses valeurs après relecture. Le parseur bloque les clés dupliquées, les alias d’objets, les compositions YAML non interprétables, les nombres hors plage sûre et les mappages inconnus. Une vérification conservatrice retient les sources susceptibles de contenir des commentaires ou des ancres, y compris certains textes entre guillemets. Une conversion avec préservation de syntaxe devra remplacer ou compléter cette règle avant application native à ces notes.

## Préconditions de future application M13B

| Risque | Condition préalable |
|---|---|
| Note temporairement indisponible ou inventaire incomplet | Reporter les écritures. Les notes illisibles peuvent revendiquer un UUID jusque-là inconnu. Aucun changement de board, d’UUID, de groupe ou de lien. |
| Deux à plusieurs notes revendiquent le même UUID | Aucune opération sur ces chemins. Exposer le conflit et laisser l’utilisateur le résoudre. Préserver les relations orphelines avec leur UUID. |
| Modification externe après préparation | Capturer l’inventaire de chemins et d’identités, la révision ou l’empreinte du contenu et l’état de configuration. Revalider avant chaque écriture. Suspendre l’exécution sur création, déplacement, modification ou suppression externe. |
| Écriture dans le mauvais fichier | Travailler avec le chemin validé et la référence `TFile`. Vérifier identité et préconditions de métadonnées dans la transaction d’écriture. Vérifier la capacité de préserver le corps et détecter les changements de contenu avec le mécanisme hôte. |
| Interruption entre deux notes ou après sauvegarde | Persister la sauvegarde vérifiée et un journal avant la première écriture. Journaliser chemins, empreintes initiales et attendues, UUID et version. Relire pour reconnaître l’opération réussie même si sa confirmation a été interrompue. |
| Activation ou index mixte | Installer d’abord un lecteur à deux formats derrière un seul modèle métier. Suspendre toute déduction de suppression pendant le scan ou la migration. Ajouter la prise en charge des revendications mixtes dans le parcours d’index M12D et vérifier les gardes des writers. |
| Concurrence externe à l’hôte | Tester la sérialisation supportée par Obsidian et exercer les modifications hors application en natif. Le prototype compare des snapshots et ne garantit aucune transaction atomique couvrant tout le coffre. |

`FileManager.processFrontMatter` est l’API employée actuellement pour modifier le frontmatter. Sa sérialisation réelle, les collisions avec l’éditeur et la solution de conservation de syntaxe doivent être validées sur copies de coffres avant d’arrêter l’adaptateur d’écriture. Restaurer V1 revient à remettre la sauvegarde complète correspondant au point d’avant migration et la version de plugin associée. Les écritures V2 intervenues ensuite demandent un export, une fusion manuelle ou la restauration dans une copie séparée avant de conclure. Une rétroconversion générale ne fait pas partie du contrat.

Le pilote doit utiliser une sauvegarde distincte du coffre de test, vérifier au moins une interruption réelle et comparer les octets du corps, les valeurs étrangères, les UUID, les relations, les rangs et le SHA de `data.json` après relecture.
