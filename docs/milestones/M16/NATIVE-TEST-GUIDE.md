# Recette locale dans Obsidian

Utiliser l’installation Obsidian Desktop habituelle, en version 1.14.5 ou ultérieure, avec ses protections normales. Ouvrir uniquement les coffres générés pour M16. Désactiver leur synchronisation et garder le coffret de livraison à part. Consigner la version Obsidian, le système, le thème et les plugins activés.

## Préparer les coffres et relever les preuves

Mettre le bundle, le manifeste et les ZIP dans le même dossier de livraison. Depuis ce dossier, vérifier les empreintes et préparer une copie de test. Node 22 ou ultérieur, Git, `zip` et `unzip` sont nécessaires aux commandes de recette.

```bash
sha256sum -c M16-manifest.txt --ignore-missing
git clone -b feat/m16-story-finalization Thoughtcraft-M16.bundle thoughtcraft-m16
cd thoughtcraft-m16
npm ci
node scripts/m16-recette.mjs prepare .. --volume
```

`--volume` ajoute un huitième coffre de 25 000 notes, dont 500 scènes et 100 fils. Les sept autres sont rapides à préparer. Le runner affiche les chemins à ouvrir dans **Open folder as vault** et un identifiant `run-XXXXXX`. Pour chaque coffre reconnu, confirmer l’activation des plugins communautaires si Obsidian le demande. Garder le chemin généré, car le pilote portable vérifie le dossier de fixture.

Le dossier `.artifacts/m16-recette/run-XXXXXX` contient les empreintes initiales et un carnet `recette.md`. Reporter chaque geste, son résultat, la première erreur éventuelle et la capture correspondante. Après chaque étape importante puis après fermeture du coffre, relancer la collecte avec l’identifiant effectivement affiché. L’argument de cas est facultatif. Les JSON horodatés contiennent les différences Markdown et les empreintes de configuration, de projet, de journal et de restauration.

```bash
node scripts/m16-recette.mjs collect run-XXXXXX historical-mixed
node scripts/m16-recette.mjs collect run-XXXXXX
```

## Clavier, premier Workspace et Story

1. **`first-workspace`**. Ouvrir Inbox et Brainstorm côte à côte. Créer le premier Workspace via **Manage workspaces**, puis ouvrir aussitôt les deux sélecteurs. Le même libellé doit apparaître dans les deux. Répéter pour un deuxième Workspace. Renommer le premier depuis le gestionnaire, le sélectionner, capturer une idée, fermer puis rouvrir le coffre. Vérifier la préférence et l’absence de Story dans un Workspace non narratif.
2. **Chaque ligne de la [matrice Story](STORY-ACCEPTANCE.md)**. Ouvrir Story avec deux panneaux visibles. Créer un lieu avec Entrée sur le titre, puis un second avec le bouton. Chaque action doit donner exactement un fichier. Essayer un titre vide, Échap après saisie, une pression longue, la composition IME si disponible et Entrée dans le champ multiligne. Exercer aussi Character, Scene, Create From et le renommage de section Plot. Noter le chemin, le type, l’UUID, le moment de création et le contenu affiché dans la collection.
3. **Story et navigation**. Activer/désactiver Story dans Default et vérifier Research. Ouvrir Story Overview et les collections, rechercher, trier et tester la pagination après ajout d’entrées. Depuis Inbox, ouvrir Card, modifier une propriété locale et une propriété héritée, joindre une relation et vérifier ses deux sens. Passer par Brainstorm, revenir à Card, puis ouvrir Story. Vérifier sélection, recherche et état de panneau après changement de Workspace.
4. **Plot et Brainstorm**. Créer deux sections, déplacer et réordonner des scènes issues d’Unplaced, ajouter des associations à un Plot Thread, filtrer et réinitialiser. Replacer une carte ou un groupe, déplacer la vue et changer le zoom. Comparer les positions et le viewport après rechargement et vérifier que les rangs et fils ne changent que par les actions Plot.
5. **Conflits**. Dans un coffre jetable, dupliquer la note de scène sans changer l’UUID. Exécuter **Show conflicting note IDs**, essayer le renommage depuis Thoughtcraft, comparer les deux empreintes et retirer uniquement cette copie. Pour l’indisponibilité, conserver une copie du fichier et reproduire si l’OS ou le banc permet un vrai refus de lecture temporaire. Une suppression volontaire depuis Obsidian teste un autre parcours. La carte récupérée doit reprendre sa position et son groupe.

## Stockage portable

Dans `portable-migration`, utiliser **Prepare or resume portable configuration migration**, puis **Review plan**. Collecter avant confirmation pour contrôler l’absence de mutation. Confirmer, redémarrer, vérifier Story, Brainstorm et les empreintes Markdown. Utiliser une nouvelle fixture avant de tester **Restore the original portable migration configuration**. Une édition enregistrée après l’activation doit empêcher le retour sur place. Faire ces essais avec une copie disponible.

Tester l’attachement avec **Select or relocate a portable project** après avoir déplacé le document dans un dossier de la fixture en conservant le nom `project.json`. Conserver l’identifiant du projet. Essayer aussi une écriture externe visible en modifiant un viewport valide dans le JSON d’une copie, puis enregistrer depuis le premier panneau. Le code doit refuser l’écriture périmée et laisser la version externe intacte. Tester l’absence temporaire du document et sa remise au même chemin. Consigner si le plugin exige un rechargement, ainsi que la résolution manuelle choisie.

Sur disque, fermer Obsidian avant de rejouer les commandes M15 ci-dessous. Remplacer `fixture-ID` par l’identifiant généré dans la partie `m15-fixtures` du chemin. `restore-copy`, `transfer full` et `transfer config-only` renvoient chacune une copie générée. Les copier dans un autre dossier ferait perdre le chemin attendu par le pilote. Installer ses trois fichiers dans `.obsidian/plugins/thought-craft` dans la nouvelle copie, puis attacher le projet et ouvrir le coffre. Vérifier le contenu de la copie complète et les références dormantes de la copie de configuration seule.

```bash
node scripts/m15-pilot.mjs plan fixture-ID
node scripts/m15-pilot.mjs apply fixture-ID --confirm SHA_DU_PLAN
node scripts/m15-pilot.mjs state fixture-ID
node scripts/m15-pilot.mjs transfer fixture-ID full
node scripts/m15-pilot.mjs transfer fixture-ID config-only
node scripts/m15-pilot.mjs restore-copy fixture-ID --confirm SHA_DU_PLAN
node scripts/m15-pilot.mjs restore fixture-ID --confirm SHA_DU_PLAN
```

Utiliser une fixture neuve et le scénario de [pannes aux points de reprise M15](../M15/PORTABILITY-TESTS.md) pour les interruptions. Conserver le journal et les empreintes avant reprise. Pendant une recette d’interruption native, noter le point d’arrêt et les écritures observées. Un arrêt trop tardif est un scénario de redémarrage normal. Reprendre via le plan existant et contrôler les journaux. Une reprise qui détecte une modification externe doit suspendre l’écriture.

## Notes V2, YAML et liens

- Dans **`interop`**, modifier `story_pace` via Properties, saisir un nombre, zéro, une valeur incompatible via l’éditeur externe, puis retirer la clé pour retrouver la valeur héritée. Vérifier Card, diagnostics, corps Markdown et propriété étrangère. Tester booléen, Select, Rating, champs vides et collision de propriétés dans une copie. Ouvrir une Base construite sur `story_pace` et une requête Dataview si ce plugin est installé. Noter la disponibilité du catalogue de types et les choix bloqués lorsque le type natif est inconnu.
- `Source.md` a une relation vers `West/Shared.md` et un WikiLink dérivé préexistant. Tester navigation, rétroliens et graphe. Renommer et déplacer la cible, puis vérifier le lien natif et la projection Thoughtcraft. Diriger ensuite manuellement le lien vers `East/Shared.md`. Thoughtcraft doit signaler la divergence et garder `tc_relations` intact. Consigner le comportement de mise à jour d’Obsidian. La publication de `tc_related_notes` demeure désactivée. [ADR-033 et ADR-034](../../architecture/ARCHITECTURE-DECISIONS.md#adr-033)
- Tenter l’ajout d’une relation dans `Annotated Location.md`. La mutation V2 doit être refusée avant écriture et l’empreinte doit rester stable. Tester séparément un commentaire et une ancre dans une copie V1, avec une édition lancée d’Obsidian et une depuis Thoughtcraft. Comparer le fichier brut, y compris BOM, fins de ligne et annotations. Ce contrôle est requis pour caractériser `processFrontMatter` sur historique.
- **Preview Data Model V2 migration** fait une analyse sans écriture. Pour une vraie conversion d’essai, générer une fixture indépendante `node scripts/m13b-pilot.mjs seed m11 --create-v2`. Mettre la distribution pilote dans sa configuration Obsidian, faire le relevé initial, fermer le coffre, puis poursuivre avec `plan`, `apply ... --confirm SHA_DU_PLAN`, `restore-copy` ou `restore`. Rouvrir chaque copie dans Obsidian et contrôler notes, rangs et relations. Le mode `unlock-interrupted ... --confirm owner-stopped` est prévu pour un runner interrompu dont le processus a réellement cessé. [Procédure M13B](../M13B/VALIDATION.md)

## Suites historiques et performance

Voici les suites prioritaires pour un hôte Linux autorisé disposant d’une session graphique et d’un runtime de test approuvé. Les lanceurs M6, M6-5, M7, M10 et M11 n’imposent plus la désactivation du sandbox. Si le préflight échoue, garder la trace et poursuivre la recette dans l’installation locale habituelle lorsqu’elle démarre. M11-fresh exécute le parcours M10 sur la distribution emballée. Utiliser l’archive historique livrée, qui contient les 604 notes et le `data.json` authentique du coffre de test M10. Les tests d’upgrade copient les fichiers dans leurs propres coffres.

```bash
unzip -q ../Thoughtcraft-M16-historical-v8.zip -d .artifacts/m16r-historical-v8
export THOUGHTCRAFT_V8_FIXTURE="$PWD/.artifacts/m16r-historical-v8"
export THOUGHTCRAFT_TEST_RUNTIME_ASAR=/chemin/vers/obsidian-1.14.5.asar
npm run prepare:m11:historical
npm run test:obsidian:m6
npm run test:obsidian:m6-5
npm run test:obsidian:m7
npm run test:obsidian:m10
npm run test:obsidian:m11:fresh
npm run test:obsidian:m11:upgrade
```

Conserver les rapports et `syntheticFileCreationMs`. Le budget du scénario historique est **8 000 ms pour 595 créations**. Un dépassement fait échouer le runner. Dans le coffre `volume`, relever séparément le délai d’indexation, le premier affichage Plot, la recherche et le changement de filtre. Pour compter les écritures Brainstorm en natif, observer les changements du fichier de configuration ou les évènements de fermeture après écriture et de renommage du fichier sur l’hôte. Isoler une séquence par geste puis attendre la stabilisation. Noter la durée, le nombre de gestes, le nombre d’écritures et les empreintes. Faire au moins trois mesures à configuration constante.
