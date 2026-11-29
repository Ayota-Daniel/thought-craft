# Résultats M16R

| Type de preuve | Résultat |
|---|---|
| Dépôt | Clone depuis le bundle, base `727e5fa`, branche de recette `test/m16r-native-acceptance`. Statut et hash du diff du checkout propriétaire identiques. |
| Artefacts | Les cinq SHA-256 du manifeste M16 concordent. |
| Tests automatisés hors hôte | 588 tests sur 28 fichiers. Build, vérification TypeScript et lint réussis. |
| Coffres et empreintes | Huit cas générés par le runner M16, avec collectes initiales identiques. Les profils sont réservés aux fixtures. Aucun chemin Syncthing configuré ne recoupe le répertoire préparé. |
| Historique | Archive M10/v8 extraite, 604 notes, configuration v8. Source M7 recompilée pour la suite d’upgrade. |
| Préflight Linux/Obsidian | Lanceur installé, profil temporaire et protections normales. `AF_UNIX` refusé avec `EPERM`. Electron termine avec le code 133 avant le renderer. |
| Obsidian dans le terminal graphique | Ouverture d’Obsidian 1.15.1 et chargement réel de Thoughtcraft dans les deux profils prioritaires. |
| Premier Workspace | Réussi. Deux sélecteurs concordants immédiatement après les deux créations, changement d’espace, renommage puis sélection restaurée après redémarrage. Seule la configuration du coffre jetable est modifiée. |
| Location | Timeout après le premier clic sur `+ Location`, à la recherche du champ `Title`. Aucune frappe envoyée. Les huit notes et la configuration sont identiques aux empreintes initiales. |

## Couverture automatisée disponible sur l’hôte

| Groupe | Vérifications programmées | Résultat ici |
|---|---|---|
| `priority` | Location Entrée et clic, une note à chaque geste, validation, Échap, Entrée répétée, corps multiligne, Create From et Plot. Deux premiers Workspaces visibles dans Inbox et Brainstorm, choix narratif, renommage, sélection et rechargement. | Workspace réussi. Location à reprendre. |
| `matrix` | Quatre combinaisons de versions, sélection du Workspace Research, recherche Plot, filtre et progression de fil, P0 après lecture refusée, P1 en présence d’UUID dupliqué. Sur portable, contrôle d’une écriture externe. Migration pilote, panne injectée après journal, reprise et restauration. | En attente. |
| `interop` | API Obsidian de frontmatter, valeur zéro, valeur invalide, propriété retirée, commentaire et ancre YAML, déplacement d’une cible de WikiLink et divergence avec UUID conservé. Détection de Dataview. | En attente. |
| `volume` | Reconstruction 25 000 notes, affichage Plot, 500 scènes, 100 fils, recherche et filtre. Trois glissés et trois zooms en stockage historique et portable avec observation des fichiers. | En attente. |
| Suites M6 à M11 | M6, M6-5, M6-6, M7, M8, M9, M10, M11 fresh et upgrade avec le runtime local. | En attente. |

[Rapport natif prioritaire](raw/first-native-run/report.json) · [Deux sélecteurs](raw/first-native-run/workspace-selectors.png) · [Après redémarrage](raw/first-native-run/workspace-after-restart.png) · [Capture du timeout Location](raw/first-native-run/location-timeout.png)

Properties en interface, Bases, Dataview s’il est installé, graphe et rétroliens, transfert portable rouvert dans Obsidian et migration de notes V2 relue dans l’hôte restent à compléter après les rapports automatisés. Une erreur de lancement ou de sélecteur doit être distinguée d’un défaut du plugin. Les vérifications de M16 sur fichiers et en DOM simulé documentent la base technique.

[Checks](raw/check.txt) · [Préparation](raw/prepare.txt) · [Collecte initiale](raw/initial-collection.txt) · [Préflight](raw/native-preflight.txt) · [Compilation M7](raw/prepare-m11.txt)
