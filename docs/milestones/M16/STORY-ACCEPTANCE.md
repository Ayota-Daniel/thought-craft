# Acceptation Story V1

Les quatre cas utilisent les notes historiques M11 avec une propriété de scène, des métadonnées étrangères, un groupe Brainstorm, une référence dormante et un Workspace Research où Story est désactivé. Les cas mixtes préparent une scène V2 dans la fixture. Chaque test compare l’état du coffre avant et après ouverture, effectue les écritures métier et relit les données après fermeture.

| Configuration | Notes présentes | Résultat disque | Distribution pour la recette |
|---|---|---|---|
| Historique | V1 | Réussi | Standard |
| Historique | V1/V2 | Réussi | Standard |
| Portable | V1 | Réussi | Pilote |
| Portable | V1/V2 | Réussi | Pilote |

## Parcours vérifiés

- Registre de types et Workspaces. Story s’active et se désactive dans le Workspace Default. Research accepte la capture d’une idée et refuse la création de scènes Story.
- Création de lieux et personnages, Create From, changement du titre, propriété locale et valeur de schéma. La recherche, le tri et la page utilisent les projections métier. Dans un coffre mixte, la scène V2 et ses liens avec scènes et fils V1 survivent aux modifications. Corps Markdown et valeur étrangère contrôlés.
- Plot. Une scène Unplaced est déplacée dans une section, l’ordre est contrôlé, une section est réordonnée, et l’association au fil est conservée après recharge. Le banc DOM exerce filtres, sélection Inbox et contrôle de l’intégrité de l’index.
- Brainstorm. Position, groupe, appartenance et viewport sont vérifiés avec une note temporairement indisponible, une note qui revient et une référence dormante. L’écriture spatiale laisse le fichier de scène et ses rangs intacts.
- Identité. Une copie à UUID identique provoque le refus du renommage, et les deux fichiers sont comparés octet pour octet. La suite historique continue de vérifier les suppressions confirmées et la récupération des conflits.

## Acceptation en interface

Rejouer chaque ligne de la matrice selon le [guide](NATIVE-TEST-GUIDE.md). Conserver une capture du Workspace non narratif, une capture du Plot avec le filtre actif, une du tableau avant et après rechargement, et les JSON de collecte. L’acceptation inclut les modes clavier, le focus sur un seul panneau et les panneaux simultanément visibles. Tester l’édition dans Card, la navigation par liens, les tris et la pagination dans Obsidian complète la couverture du banc métier.
