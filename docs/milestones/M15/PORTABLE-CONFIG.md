# Contrat du projet portable

`Thoughtcraft/project.json` est un document JSON UTF-8 versionné. Le fichier contient `kind: "thoughtcraft-project"`, `version: 1`, un UUID `id` propre au projet et l’objet `creative` contenant `entitiesFolder`, `entityTypes`, `workspaces` et `boards`. Cet UUID ne remplace aucun UUID de note ou ID de Workspace. `version` de projet, `configVersion` de l’installation, `tc_data_version` des notes et version du plugin sont indépendants.

Un seul document garde les définitions et les dispositions cohérentes, offre une copie portable simple et limite chaque opération ordinaire à une écriture. Des fichiers par catégorie ou Workspace limiteraient les octets d’une petite modification et faciliteraient certaines fusions. Ils multiplieraient les cas de synchronisation partielle et nécessiteraient une coordination supplémentaire pour restaurer un état cohérent. Les chiffres de M15 permettent de réexaminer cette décision si des tableaux beaucoup plus volumineux l’exigent.

## Source de vérité

| État constaté | Source active / comportement |
|---|---|
| Aucune indication de projet portable et historique valide | `data.json`. Les migrations historiques de contenu vers v8 restent prises en charge. |
| Journal présent et pointeur absent | Étape interrompue. Les fichiers sont conservés et le plugin n’ouvre pas les writers. |
| `data.json` v9 et pointeur valide | `project.json` pour le créatif, `data.json` pour le local. Le pilote vérifie identité et version avant d’ouvrir. |
| Pointeur v9 et fichier absent, non lisible, non supporté ou ID différent | Diagnostics et blocage. L’historique n’est pas réactivé. |
| Projet reconnu dans un coffre sans pointeur | Sélection explicite, y compris quand l’installation d’origine a été perdue. Plusieurs projets peuvent être présents. Deux candidats partageant le même ID bloquent l’attachement. |
| Projet déplacé manuellement | L’attachement existant doit correspondre au même UUID et son ancien chemin doit être absent. Le nouvel emplacement est confirmé explicitement. |
| v9 avec anciens champs créatifs encore actifs ou format inconnu | Blocage de la configuration contradictoire. |

La migration crée son fichier au chemin par défaut. La sélection prend un chemin de coffre visible et relatif terminé par `project.json`. Elle refuse les chemins ambigus, absolus ou cachés. Aucun déplacement automatique de dossiers existants. Une destination réservée déjà occupée arrête la conversion. Les autres fichiers d’un dossier existant restent en place.

Le pilote de bureau exige le build expérimental et le marqueur d’un coffre généré sous `.artifacts/m15-fixtures/<id>/vault`. Le noyau, les types métier et les projections restent partagés avec la distribution standard. La distribution standard conserve les coffres historiques et signale la présence d’un projet portable actif. Les commandes de migration et d’attachement demeurent réservées au pilote.

## Durabilité et modifications externes

`ConfigurationStore` sérialise les modifications. Les snapshots acceptés restent la référence des registres d’une session. Avant de sauvegarder, les fragments actifs sont relus et comparés. Le writer vérifie le contenu attendu dans le callback de l’API hôte, relit le remplacement et vérifie l’autre fragment avant publication. L’intention est routée vers un seul fichier. Un changement de définition de Workspace conserve la préférence locale existante. Si elle est devenue invalide, la sélection se replie sur Default. Un changement du dossier de capture et du nom de dossier Idea s’effectue dans le même document.

Une modification externe détectée, une indisponibilité, une lecture partielle ou une divergence bloque les écritures. Les opérations de notes sensibles revérifient la configuration portable avant de toucher au coffre. Recharger après inspection donne une nouvelle session et un nouveau snapshot. Une réversion externe à des octets rigoureusement identiques est indiscernable. Un historique ou une causalité entre plusieurs appareils reste du ressort du synchroniseur. Les données affichées pendant une indisponibilité en cours de session peuvent rester celles du dernier chargement. Le plugin ne fusionne pas de variantes externes.

Le contrat de remplacement est celui de l’API par fichier. Le pilote Node emploie des créations exclusives, des écritures synchronisées et le remplacement vérifié de M13B sur fichiers réels. Le build Obsidian utilise `DataAdapter.process` pour comparer le texte du fichier au moment du remplacement. L’API publique n’expose pas une création exclusive du fichier technique caché, une transaction à travers les deux fichiers, ni une coordination avec les éditeurs externes. Le pilote Obsidian revalide ses préconditions et relit après basculement. Cette limite impose une recette isolée, avec une seule instance et synchronisation arrêtée. [API Obsidian](https://github.com/obsidianmd/obsidian-api/blob/master/obsidian.d.ts) · [Vault.process](https://docs.obsidian.md/Plugins/Vault)
