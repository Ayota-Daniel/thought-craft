# Recette humaine sur un coffre jetable

Prévoir Obsidian Desktop 1.14.5 pour la comparaison historique. Le ZIP joint contient uniquement main.js, manifest.json et styles.css sous thought-craft/. Le défaut préexistant de nettoyage du board impose d’utiliser une copie jetable. Fermer le coffre source et éviter les dossiers synchronisés pour ces essais.

## Installer ou revenir à la copie précédente

Sous Linux, depuis le dossier contenant Thoughtcraft-M12C-test.zip, utiliser Bash. Les deux commandes mktemp créent de nouveaux dossiers ; aucun chemin de coffre existant n’est une destination.

```bash
vault=$(mktemp -d "$HOME/thoughtcraft-recette-XXXXXX")
backup=$(mktemp -d "$HOME/thoughtcraft-avant-recette-XXXXXX")
# Facultatif : copier le contenu d’un COFFRE DE TEST fermé avant de continuer.
# cp -a "/chemin/vers/coffre-de-test/." "$vault/"
cp -a "$vault/." "$backup/"
mkdir -p "$vault/.obsidian/plugins"
unzip -o Thoughtcraft-M12C-test.zip -d "$vault/.obsidian/plugins"
sha256sum "$vault/.obsidian/plugins/thought-craft/main.js"
printf 'Coffre de recette : %s\nCopie initiale : %s\n' "$vault" "$backup"
```

SHA-256 attendu du JS : 84260d44d3dcb01f75192b999b38e78ab6d3ce931c07a4d46334497d782e7196. Ouvrir le dossier de recette comme coffre dans Obsidian, puis activer Thought Craft dans Community plugins. La procédure utilise le nom standard .obsidian pour la configuration.

Pour revenir exactement à l’état initial, fermer le coffre de recette et **ouvrir le dossier affiché comme copie initiale** dans Obsidian. Cette méthode garde aussi les données de l’essai disponibles pour examiner un problème. Sur un coffre commencé vide, la copie initiale est vide.

Pour travailler sur le code livré à partir du bundle Git joint :

```bash
git clone --branch audit/m12c-post-redesign Thoughtcraft-M12C.bundle thoughtcraft-m12c-review
cd thoughtcraft-m12c-review
npm ci
npm run build
npm run lint
npm test
```

## Parcours et résultats attendus

| Action | À constater |
|---|---|
| Créer un workspace non narratif et capturer une idée multi-ligne. Essayer Shift+Enter, Enter, Escape et une soumission vide. | Aucune classification obligatoire, une seule note à la validation, rien après annulation. Story s’active explicitement. |
| Créer plusieurs pages de résultats. Trier par titre puis date, rechercher, combiner les filtres et sélectionner plusieurs notes. Passer à une autre page. | Ordre choisi conservé. Les titres A–Z ne sont pas regroupés par jour. La sélection masquée ne peut déclencher une suppression. Annuler une mise à la corbeille. |
| Ouvrir une Card, éditer propriété et relation, créer une idée reliée, ouvrir le Markdown, renommer puis revenir. | Bon fichier, direction correcte, corps et champs étrangers intacts. Titre long lisible. |
| Créer un groupe sur Brainstorm, déplacer plusieurs cartes et zoomer. Cliquer sur le titre du groupe près d’une relation, ouvrir/fermer le menu, utiliser Explore around. | Sélection et tracé corrects dans les deux thèmes. Après changement de workspace puis redémarrage, retrouver groupe, positions et zoom. |
| Activer Story, créer une section et deux scènes dont une Unplaced ; créer sept fils et associer une scène uniquement au septième. Sélectionner les sept, filtrer, déplacer la scène, remettre le Plot complet. | Six colonnes et compteur explicite, résultat du septième fil toujours visible en filtrage, aucun nœud inventé. Les positions Brainstorm restent identiques. |
| Afficher Inbox et Story côte à côte puis masquer Inbox sous un autre onglet. Modifier une note, revenir, tester Tab, Escape, les menus et une saisie non validée. | Les deux panneaux visibles se rafraîchissent. Au retour, les actions ciblent le bon workspace et la recherche, sélection encore visible et saisie restent cohérentes. |
| Comparer 1440×1000, 760×900 et une feuille de moins de 720 px avec explorateur ouvert. Essayer clair, sombre, accent personnel, réduction des animations et un thème communautaire déjà installé. | Police et accent du coffre, contrôles accessibles, aucune disparition des actions ni recouvrement des titres. Tester aussi une modale d’un autre plugin. |

Pour vérifier les écritures sur une copie fermée, conserver une seconde copie juste avant le parcours de consultation et comparer les notes et le fichier de configuration après fermeture. Exclure la configuration de session propre à Obsidian. Vérifier séparément les modifications volontaires après relance.

Sur le poste de validation natif, lancer m10 et m11-fresh avec le runtime 1.14.5 épinglé. Le scénario doit atteindre 500 scènes et 100 fils avec son seuil inchangé. Rejouer ensuite m6, m6-5 et l’upgrade avec le vrai coffre v8. Conserver le premier échec, le message, le chrono, la taille de feuille, le thème et la version. La décision de fusion vient après cette recette.
