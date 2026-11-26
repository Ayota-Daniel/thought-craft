# M12B — Fonctionnalités différées (catégorie C)

Ces éléments apparaissent dans la maquette V2 ou dans les pistes du redesign, mais
demanderaient une capacité qui n'existe pas aujourd'hui (nouvel état persistant,
nouveau calcul, nouveau réglage, nouveau format). Ils ne sont **pas** implémentés
dans M12B. Aucun bouton factice ne les représente dans l'interface.

| # | Élément de la maquette | Pourquoi c'est une nouvelle fonctionnalité | Ce qu'il faudrait trancher avant |
|---|---|---|---|
| 1 | Capture : choix du type par puces | La capture crée toujours une Idée dans le Workspace actif ; offrir un choix change le parcours « sans choix forcé ». | Faut-il un type par défaut configurable, ou garder la capture mono-type ? |
| 2 | Capture : mentions `@` et suggestions de liens | Moteur de recherche/suggestion + écriture de relations au moment de la capture. | Règles de création de relation implicite, annulation. |
| 3 | Undo après capture, suppression ou changement de type | Aucun mécanisme d'annulation réel n'existe ; un « Undo » temporisé serait faux. | Conception d'une pile d'annulation fiable (fichier + frontmatter). |
| 4 | Inbox : état « À trier » persistant, archivage, tri forcé | Nouvel état ou nouvelle clé de données. | Le filtre « sans relation + hors Brainstorm » existe déjà via Filters ; un raccourci « À trier » pourrait être un simple préréglage (catégorie B) si Daniel le souhaite. |
| 5 | Inbox : suggestions de liens | Moteur de suggestion. | Source des suggestions, coût d'indexation (P2). |
| 6 | Story Overview : objectifs de mots, progression, « dernier écrit » | Comptage de mots et objectifs = nouveaux calculs et nouveaux réglages. | Où stocker un objectif sans second « source of truth ». |
| 7 | Story Overview : fils abandonnés, alertes d'absence d'un personnage | Détection heuristique, risque de faux positifs présentés comme erreurs. | Définition d'« abandonné », opt-in explicite. |
| 8 | Collections : matrice de présence personnage × scène | Fiable seulement si dérivée de relations explicites ; le rendu reste à concevoir et à tester à grande échelle. | Accepter une matrice limitée aux relations `related-to` explicites. |
| 9 | Card : « Appears in » par scan du coffre | Le scan de mentions dans le texte est interdit ; seules les relations explicites sont montrées (déjà le cas avec « Incoming »). | — |
| 10 | Workspaces : couleur, archivage, « dossier = workspace », objectifs | Nouveau modèle ou nouvelles clés dans data.json. | Décision produit + migration. |
| 11 | Types : renommage en masse, undo temporisé, aperçus de notes réelles à grande échelle | Écritures en masse et annulation. | Garanties de récupération. |
| 12 | Onboarding : templates, import automatique, données d'exemple dans le coffre | Écriture de notes dans le coffre réel de l'utilisateur. | L'écran d'accueil actuel est une aide non persistante, sans écriture. |
| 13 | Réglages : suggestions, objectifs, fils inactifs, « À trier », Undo, animations avancées, localisation complète | Nouveaux réglages sans capacité derrière. | — |
| 14 | Plot : renommer « Unplaced » en « Loose scenes » | Vocabulaire autorisé, mais il touche le menu, le guide, les annonces accessibles et 3 scripts de recette ; reporté pour ne pas mélanger deux libellés pendant M12B. | Valider le terme, puis le changer partout en une fois. |
| 15 | Plot : couleur persistée par fil, réordonnancement des fils | La couleur reste dérivée de l'identifiant ; aucun ordre propre aux fils n'existe. | — |
| 16 | Brainstorm : barre de sélection flottante au-dessus du canevas | Elle masquerait des cartes et changerait la zone cliquable du canevas ; M12B garde les actions dans la barre d'outils, mises en évidence. | Tester l'occlusion avec des boards denses. |
| 17 | Police Inter | Non présente localement dans Obsidian ; aucun chargement externe autorisé. La police d'interface de l'utilisateur est conservée. | Embarquer la police (licence, poids du paquet). |
| 18 | Nom du plugin dans manifest.json (« Thought Craft » → « Thoughtcraft ») | manifest.json est une zone protégée et le préfixe des commandes en dépend. | À faire avec la release, pas dans M12B. |
| 19 | Point de vue narratif | Nouvelle propriété ou relation spécialisée Story. | Générique ou propre à Story ? |
| 20 | Import de dossiers | Écriture en masse dans le coffre. | Garanties d'identité (P1) d'abord. |
| 21 | Traduction complète | Hors périmètre ; l'interface reste en anglais comme avant. | Infrastructure i18n. |
| 22 | Templates partageables | Moteur de modèles. | Format, stockage, sécurité. |

Ces propositions ne sont pas rejetées : elles sont à réexaminer dans des milestones
ultérieurs selon leur pertinence et leur caractère générique ou spécialisé.
