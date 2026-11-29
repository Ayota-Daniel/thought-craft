# Points ouverts M16R

| Priorité | Point | Reprise |
|---|---|---|
| Environnement | Création d’un socket Unix refusée dans la session Codex. Le lancement par le terminal graphique fonctionne. | Exécuter les essais natifs dans ce terminal avec les protections habituelles. |
| Première phase | Location Entrée/clic. Un premier clic a laissé le test sans champ `Title`. | Exécuter `resume`, puis lire les diagnostics d’ouverture. Le premier Workspace a déjà passé ses assertions dans les deux panneaux et après rechargement. |
| Intégrité en native | P0/P1, coexistence historique/portable et V1/V2. | Exécuter `matrix` et comparer les octets des notes et l’état du tableau. |
| Portabilité | Modifications externes, interruption durable, réouverture et rattachement des transferts. | Reprendre les événements et le journal des tests instrumentés. Compléter le transfert complet et configuration seule avec le [guide M16](../M16/NATIVE-TEST-GUIDE.md#stockage-portable). |
| Interopérabilité | Properties, Bases, Dataview s’il est installé, graphe, rétroliens, annotations et conversion V2. | Utiliser `interop` pour les cas automatisés. Rejouer les interfaces et la conversion séparée après lecture du rapport. |
| Performances | M10, 25 000 notes, 500 scènes, 100 fils et écritures Brainstorm. | Lire les résultats du groupe volume et le `syntheticFileCreationMs` natif avant toute décision. |
| Livrable produit | Disponibilité réelle, fusion et démarrage de M17. | Terminer la recette native et obtenir l’accord du propriétaire. |

Le premier essai Location documente un timeout avant la saisie. La cause reste à établir dans le renderer.
