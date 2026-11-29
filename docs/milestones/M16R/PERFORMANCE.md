# Performance M16R

| Mesure | Résultat natif M16R | Référence M16 hors hôte |
|---|---|---|
| M10, 595 créations | **4 915 ms** après correctif, soit **3 085 ms** sous le budget de **8 000 ms**. Avant correctif, 4 997 ms. | 120,56 ms médiane sur disque en historique V1, 155,44 ms en portable mixte. Méthode différente du scénario M10. |
| Reconstruction de 25 000 notes | **2 443 ms** en médiane. Mesures de 2 443, 2 451 et 2 382 ms. | 573,36 ms médiane sur le banc fichiers. |
| Plot avec 500 scènes et 100 fils | M10 sur 500 scènes et 100 fils mesure **48 ms** pour la recherche et **38 ms** pour le filtre et sa progression. Réinitialisation **80 ms**, redémarrage jusqu’à Story visible **1 271 ms**. Après correctif, ces quatre mesures M10 sont respectivement 47, 39, 84 et 1 295 ms. Dans le coffre 25 000 notes, Plot ouvre en **92 ms**, les fils en **83 ms**, recherche médiane **61 ms** et filtre médian **110 ms**. | Projections mémoire Plot 0,249 ms, fils 0,530 ms en médiane. |
| Brainstorm, déplacement et zoom | Un événement `CLOSE_WRITE` par geste sur chacun des douze essais. Les notes sont inchangées. Un rejeu supplémentaire du coffre portable déjà utilisé a expiré en attendant la carte avant Fit. | Sur le banc fichiers, une position modifiée ou un viewport effectivement changé déclenche une écriture de configuration. |

Le runner `volume` vérifie les comptes dans Obsidian, chronomètre les reconstructions et relève le prochain rendu visible pour les commandes Plot. Le lancement jusqu’à l’index prêt est consigné à part et inclut l’ouverture de l’application, sa préparation et, le cas échéant, la confirmation du coffre. Le test Brainstorm compte les événements Linux `CLOSE_WRITE` et `MOVED_TO` sur le nom de fichier exact, en gardant les événements bruts et sans assimiler deux événements à deux réécritures distinctes. Le JSON et les horodatages de M10 font foi pour le budget.

[Grand coffre](raw/verify/volume-checkpoints.json) · [Écritures historiques](raw/verify/brainstorm-historical.json) · [Écritures portables](raw/verify/brainstorm-portable.json) · [M10 après correctif](raw/final/m10.json) · [M10 avant correctif](raw/historical/m10.json) · [Méthodes et chiffres M16](../M16/PERFORMANCE.md) · [Blocage de démarrage](raw/native-preflight.txt)
