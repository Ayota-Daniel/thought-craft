# Résultats M16R

| Type de preuve | Résultat |
|---|---|
| Dépôt | Clone depuis le bundle, base `727e5fa`, branche de recette `test/m16r-native-acceptance`. Statut et hash du diff du checkout propriétaire identiques. |
| Artefacts | Les cinq SHA-256 du manifeste M16 concordent. |
| Tests automatisés hors hôte | 588 tests sur 28 fichiers avant le correctif, **591 sur 28** avec le correctif. Build, vérification TypeScript et lint réussis. |
| Coffres et empreintes | Huit cas générés par le runner M16, avec collectes initiales identiques. Les profils sont réservés aux fixtures. Aucun chemin Syncthing configuré ne recoupe le répertoire préparé. |
| Historique | Archive M10/v8 extraite, 604 notes, configuration v8. Source M7 recompilée pour la suite d’upgrade. |
| Préflight Linux/Obsidian | Lanceur installé, profil temporaire et protections normales. `AF_UNIX` refusé avec `EPERM`. Electron termine avec le code 133 avant le renderer. |
| Obsidian dans le terminal graphique | Ouverture d’Obsidian 1.15.1 et chargement réel de Thoughtcraft dans les deux profils prioritaires. |
| Premier Workspace | Réussi. Deux sélecteurs concordants immédiatement après les deux créations, changement d’espace, renommage puis sélection restaurée après redémarrage. Seule la configuration du coffre jetable est modifiée. |
| Location | Timeout après le premier clic sur `+ Location`, à la recherche du champ `Title`. Le premier essai s’arrête avant la frappe et laisse les huit notes intactes. À la reprise, trois ouvertures au clic natif, création unique Entrée et clic, Create From, validation, Échap, saisie multiligne et renommage Plot réussis. |

## Couverture automatisée disponible sur l’hôte

| Groupe | Vérifications programmées | Résultat ici |
|---|---|---|
| `priority` | Location Entrée et clic, une note à chaque geste, validation, Échap, Entrée répétée, corps multiligne, Create From et Plot. Deux premiers Workspaces visibles dans Inbox et Brainstorm, choix narratif, renommage, sélection et rechargement. | Workspace et Location réussis. |
| `matrix` | Quatre combinaisons de versions, sélection du Workspace Research, recherche Plot, filtre et progression de fil, P0 après lecture refusée, P1 en présence d’UUID dupliqué. Sur portable, contrôle d’une écriture externe. Migration pilote, panne injectée après journal, reprise et restauration. | Quatre variantes réussies. Pilote interrompu après journal, repris puis restauré. |
| `interop` | API Obsidian de frontmatter, valeur zéro, valeur invalide, propriété retirée, commentaire et ancre YAML, déplacement d’une cible de WikiLink et divergence avec UUID conservé. Détection de Dataview. | Valeurs V2 et liens vérifiés. Annotation V2 protégée. Perte du commentaire et de l’ancre confirmée avec le réécriveur hôte sur la sonde V1. Dataview absent dans le coffre. |
| `volume` | Reconstruction 25 000 notes, affichage Plot, 500 scènes, 100 fils, recherche et filtre. Trois glissés et trois zooms en stockage historique et portable avec observation des fichiers. | Réussi. Reconstruction, recherche et filtres mesurés. Une fermeture après écriture par geste dans les deux modes. |
| Suites M6 à M11 | M6, M6-5, M6-6, M7, M8, M9, M10, M11 fresh et upgrade avec le runtime local. | M6-6, M7, M8, M9, M10 et M11 upgrade réussis au premier lot. M6-5 et M11 Fresh réussissent au rejeu. M6 a ensuite réussi, comme M10, sur le build corrigé. Les neuf suites prévues ont un résultat positif, réparti sur les deux révisions produit. |

[Rapport natif prioritaire](raw/first-native-run/report.json) · [Deux sélecteurs](raw/first-native-run/workspace-selectors.png) · [Après redémarrage](raw/first-native-run/workspace-after-restart.png) · [Capture du timeout Location](raw/first-native-run/location-timeout.png)

[Reprise native](raw/resume/report.json) · [Ouverture Location](raw/resume/location-openings.json) · [M10](raw/historical/m10.json) · [Statut historique](raw/historical/status.tsv) · [Sonde YAML avant](raw/resume/yaml-before.md) et [après](raw/resume/yaml-after.md)

Le test de suivi a ajouté une relation via le dépôt Thoughtcraft sur une vraie note V1 annotée. La relation a été enregistrée et les valeurs étrangères restent lisibles, tandis que le commentaire, l’ancre et l’alias ont disparu. Le correctif cible l’écriture de notes existantes et ajoute trois cas de non-régression. Le ZIP standard corrigé, testé dans Obsidian 1.15.1, refuse l’opération et préserve les octets exacts du fichier annoté. [Résultat final](raw/final/yaml-guard.json) · [Empreintes](raw/final/yaml-sha256.txt) · [M6 corrigé](raw/final/m6.json) · [M10 corrigé](raw/final/m10.json) [Avant](raw/verify/yaml-before.md) · [Après](raw/verify/yaml-after.md) · [Rejeu ciblé](raw/verify/report.json) · [M6-5](raw/verify/m6-5.json) · [M11 Fresh](raw/verify/m11-fresh.json)

Un passage supplémentaire, sur une fixture portable déjà modifiée, a retrouvé le nœud Brainstorm masqué avant le clic sur Fit. Le passage complet sur les deux modes reste valide. La stabilité de l’automatisation sur une fixture rejouée reste à qualifier. [Rejeu supplémentaire](raw/verify/repeated-run.json)

Properties en interface, Bases, graphe et rétroliens, transfert portable rouvert dans Obsidian et migration de notes V2 relue dans l’hôte restent à compléter après les rapports automatisés. Une erreur de lancement ou de sélecteur doit être distinguée d’un défaut du plugin. Les vérifications de M16 sur fichiers et en DOM simulé documentent la base technique.

[Checks](raw/check.txt) · [Préparation](raw/prepare.txt) · [Collecte initiale](raw/initial-collection.txt) · [Préflight](raw/native-preflight.txt) · [Compilation M7](raw/prepare-m11.txt)
