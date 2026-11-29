# Passation M16

Récupérer `feat/m16-story-finalization` via le bundle et vérifier `M16-manifest.txt`. Partir du [rapport](REPORT.md), des [points ouverts](OPEN-ISSUES.md), puis exécuter la [recette](NATIVE-TEST-GUIDE.md) sur Obsidian. Joindre les JSON de collecte, les captures, le résultat de l’upgrade historique et le rapport chronométré M10. Consulter le [registre](../../architecture/ARCHITECTURE-DECISIONS.md), notamment ADR-024 à ADR-038 et ADR-048 à ADR-052. La décision de clôture reste au propriétaire.

| Périmètre | Éléments réutilisables |
|---|---|
| Moteur générique | Capture, Workspaces et types, schémas et propriétés, identité et relations, Inbox/Card, tableaux Brainstorm, stockage historique ou portable. Les révisions de Workspace servent à toute vue React. |
| Story | Activation facultative par Workspace, collections narratives, sections, ordre du Plot, projections et associations Plot Threads. Le moteur reste utilisable par Research sans ces parcours. |
| Configuration envisageable pour un futur template | Types activés, propriétés et valeurs héritées, vocabulaire des relations, choix de l’expérience et dispositions initiales. La sémantique du Plot demeure spécialisée. |
| Limites constatées | Les liaisons de propriétés restent contraintes par le catalogue de l’hôte et les collisions de clés. Le stockage portable suppose une coordination explicite en cas de versions divergentes. La recette ne justifie pas d’étendre Story à d’autres domaines. |

Le premier travail de l’intervenant suivant est la restitution de recette et la décision sur les activations V2 et portable. Les conditions du [rapport](REPORT.md#verdicts-de-clôture) s’appliquent à la fusion, à la publication et au démarrage de M17.
