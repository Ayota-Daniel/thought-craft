# M17R — Points ouverts

| Sujet | État | Condition de clôture |
|---|---|---|
| Recette humaine | Non faite. Aucun résultat humain n'est simulé. | Les 10 points du [guide court](MANUAL-ACCEPTANCE-GUIDE.md) : compréhension, thèmes, IME, vraies fenêtres de téléchargement et d'import. |
| Comportement de **Export JSON** dans un Obsidian ordinaire | En recette, le téléchargement passe par `Browser.setDownloadBehavior` (CDP) vers le dossier de preuves. Sans ce réglage, Electron peut afficher une boîte d'enregistrement ou enregistrer directement : non observé. | Point 7 du guide humain. |
| Personnalisations natives dans un template | Limitation acceptée : les types natifs sont des références. | Décision future, voir le [backlog](../../BACKLOG.md). |
| Hôte sans focus (P2-2) | Corrigé côté Thoughtcraft. Le comportement d'Obsidian 1.15.1 (aucune modale sans focus) demeure. | Aucune. Réévaluer si une version d'Obsidian change ce comportement. |
| Classes CSS `tc-story-*` réutilisées par les collections | Conservées volontairement. | À traiter seulement avec un lot visuel validé. |
| Garde-fou de synchronisation | Il ne détecte que Syncthing. | À étendre si un autre outil de synchronisation est utilisé. |
| CI GitHub | Le workflow est livré sur la branche. Il s'exécute sur les PR qui le contiennent. Les règles de protection de branche ne sont pas modifiées. | Accord du propriétaire pour exiger le contrôle avant fusion, si souhaité. |
| Portable et V2 | Restent pilotes. Les restrictions M16R sont inchangées. | Décisions séparées, hors M17. |
