# Performance M16R

| Mesure | Résultat natif M16R | Référence M16 hors hôte |
|---|---|---|
| M10, 595 créations | En attente. Budget maintenu à **8 000 ms**. | 120,56 ms médiane sur disque en historique V1, 155,44 ms en portable mixte. Méthode différente du scénario M10. |
| Reconstruction de 25 000 notes | En attente. Trois reconstructions prévues dans le renderer Obsidian. | 573,36 ms médiane sur le banc fichiers. |
| Plot avec 500 scènes et 100 fils | En attente. Délai jusqu’au prochain rendu après ouverture de Plot et des fils, recherche et filtres. | Projections mémoire Plot 0,249 ms, fils 0,530 ms en médiane. |
| Brainstorm, déplacement et zoom | En attente. Trois mesures de chaque geste en historique et en portable. | Sur le banc fichiers, une position modifiée ou un viewport effectivement changé déclenche une écriture de configuration. |

Le runner `volume` vérifie les comptes dans Obsidian, chronomètre les reconstructions et relève le prochain rendu visible pour les commandes Plot. Le lancement jusqu’à l’index prêt est consigné à part et inclut l’ouverture de l’application, sa préparation et, le cas échéant, la confirmation du coffre. Le test Brainstorm compte les événements Linux `CLOSE_WRITE` et `MOVED_TO` sur le nom de fichier exact, en gardant les événements bruts et sans assimiler deux événements à deux réécritures distinctes. Le JSON et les horodatages de M10 font foi pour le budget.

[Méthodes et chiffres M16](../M16/PERFORMANCE.md) · [Blocage de démarrage](raw/native-preflight.txt)
