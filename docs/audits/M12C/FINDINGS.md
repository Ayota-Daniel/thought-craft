# Défauts et risques restants

| Constat | Origine et preuve | État |
|---|---|---|
| Perte de la position Brainstorm sur lecture initiale impossible, P0 | Scénario de récupération sur B et C, note relue après le nettoyage | Reproduit ; bloque la bêta. |
| UUID dupliqué, P1 | Même scénario sur l’index réel ; le dernier chemin l’emporte | Reproduit. Les clés utilisées par les composants UI supposent toujours l’unicité de l’ID. |
| Scan complet et invalidations globales, P2 | Aucun diff des modules responsables ; 595 notifications pour 595 insertions isolées | Réservé à M14. |
| Rendu de l’Inbox plus coûteux | Comparaison A/B sur même banc DOM. Les composants montés réagissent à l’index même si une feuille est masquée. | Coût d’Inbox réduit sur C. Part exacte dans les écritures et la peinture natives non attribuée. |
| Jour précédent classé dans Previous 7 days, date future classée Today | Reproduit sur B en Europe/Bucharest autour du 26 octobre 2026 | Corrigé et testé. |
| Sélecteur de modales trop large | Une div.modal.tc-thirdparty correspond au sélecteur B | Corrigé sur C. Aucune incompatibilité réelle avec un thème tiers identifiée lors de cette session. |
| Échec m6 / m6-5 | Arrondis sur coordonnées ; dates absolues d’octobre | Scripts corrigés. La géométrie visuelle reste à mesurer. |
| Détachement m11-fresh lors de l’interaction de m10 autour de la ligne 495 | Signalement M12B. Aucun accès au renderer pour isoler la course | Ouvert. Conserver la trace lors d’une récidive ; aucune relance automatique ajoutée. |
| Poignées Brainstorm, changement de workspace en panneaux multiples, non-écriture des 20 fichiers | Preuves historiques M12B pour une partie de ces scénarios | Recette C nécessaire. Voir le guide humain. |
