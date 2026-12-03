# M17C — Préparation de la recette native M17R

## 1. Le blocage `EPERM` ne s'applique pas à l'environnement M17C

Le terminal Codex recevait `ProcessSingleton — socket() EPERM`. Ici, la création d'un socket Unix réussit et Electron démarre normalement. La recette automatisée a donc pu s'exécuter **sans intervention humaine**, avec :

- Obsidian 1.15.1 (`~/.config/obsidian/obsidian-1.15.1.asar`) ;
- un profil isolé par fixture sous `.artifacts/` ;
- les protections normales d'Electron : pas de `--no-sandbox`. Le pilotage passe par `--remote-debugging-port=0` sur 127.0.0.1, comme en M16R.

Les fixtures ont été générées dans `.artifacts/m15-fixtures/` du worktree d'audit, qui n'est pas synchronisé. Syncthing ne partage que `~/Documents/sync`. Les preuves brutes sont dans `../evidence/run-*` : c'est l'emplacement imposé par le script, dans `~/Projects/evidence`, qui n'est pas synchronisé non plus.

### Incident à signaler

Lors du préflight, j'ai lancé `obsidian --version` pour lire la version. Cette option n'existe pas : la commande a démarré Obsidian **avec le profil normal du propriétaire**. Le processus a été arrêté au bout d'environ 2,5 minutes.

Selon `obsidian.json`, le coffre rouvert était `~/thoughtcraft-recette-A9tca1`, une fixture de recette datée du 26 novembre. Obsidian y a réécrit `.obsidian/{app,appearance,core-plugins,community-plugins,workspace}.json` et `.obsidian/plugins/thought-craft/data.json`, vers 22:05 (heure locale).

Une recherche par date de modification ne trouve **aucun fichier modifié** dans le coffre personnel `~/Documents/sync/Obsidian_notes` ni dans `~/Documents/obsidian/test_vault`. Rien n'a été restauré, faute de copie antérieure. Si cette fixture du 26 novembre sert encore de référence, la considérer comme altérée.

## 2. Résultats natifs de la phase `templates`

Commande : `node scripts/m16r-native.mjs <run> templates`, sur les ZIP M17B construits depuis `f129371`. Une fixture neuve a été préparée pour chaque passage.

| Passage | Script | historique V1 | historique mixte | portable V1 | portable mixte |
|---|---|---|---|---|---|
| 1 · `run-Hjw6DO` | tel que livré | échec* | échec* | échec* | échec* |
| 2 · `run-cZovrY` | sélecteur corrigé localement | **échec**† | réussi | réussi | réussi |
| 3 · `run-0gFfR1` | sélecteur corrigé localement | réussi | réussi | réussi | réussi |

\* Défaut du script ([P2-1](FINDINGS.md#p2-1--le-scénario-natif-automatisé-livré-ne-pouvait-pas-réussir)). Les étapes déjà franchies ont réussi : annulation sans écriture, création du Workspace, sélecteurs Inbox et Brainstorm, ouverture de Collections, création par Entrée.
† La fenêtre des templates ne s'est pas ouverte ([P2-2](FINDINGS.md#p2-2--le-gestionnaire-de-templates-ne-sest-pas-ouvert-une-fois-en-natif)).

**Ce que prouve un passage réussi, dans Obsidian 1.15.1 :**

- l'annulation de l'aperçu n'écrit rien ;
- la création d'un Workspace Game Design ;
- sa présence dans les sélecteurs de deux panneaux ouverts ;
- l'ouverture de la vue Collections ;
- la création d'un Item par Entrée dans le bon dossier (`Brainstorm/Items/M17B Test Item.md`, `bs_type: item`) ;
- la recherche vide puis effacée ;
- l'ouverture de la carte ;
- un seul fichier ajouté et les 8 notes existantes identiques à l'octet près ([diffs](raw/native/run3-0gFfR1-file-changes.txt)).

Le délai de démarrage jusqu'à l'état prêt est d'environ 1,03 à 1,10 s.

## 3. Ce qui reste à faire pour M17R

### Automatisable depuis cet environnement

1. **Corriger le sélecteur** de `scripts/m17b-native.mjs`, puis relancer la phase `templates` au moins 5 fois pour qualifier P2-2 :
   ```bash
   THOUGHTCRAFT_RECIPE_ARCHIVES=Thoughtcraft-M17B node scripts/m16-recette.mjs prepare .artifacts/M17B-delivery
   node scripts/m16r-native.mjs run-XXXXXX templates
   ```
2. Rejouer les phases M16R `priority`, `matrix`, `yaml-guard`, `interop` et `volume` sur les ZIP M17B. C'est faisable avec la même méthode, mais ce n'est pas fait.
3. Ajouter au script, si l'on veut l'automatiser : un conflit de type (réinstallation de Game Design avec « Reuse » et « Variant »), *Save as template*, puis un import dans une seconde fixture.

### Bloqué : action du propriétaire requise

4. **Suites historiques M6 à M11 et budget M10 de 8 s.** `scripts/m16r-historical.sh` exige l'archive `Thoughtcraft-M16-historical-v8.zip` (604 notes et `data.json` authentique), extraite sous `.artifacts/m16r-historical-v8`. Elle n'existe nulle part sur cette machine, ni dans le dépôt. Le propriétaire doit la fournir. Ensuite :
   ```bash
   unzip -q /chemin/Thoughtcraft-M16-historical-v8.zip -d .artifacts/m16r-historical-v8
   bash scripts/m16r-historical.sh
   ```

### Exige un humain

5. **Ergonomie.**
   - Lisibilité de l'aperçu et des messages de conflit pour un non-technicien.
   - Enchaînement Entrée et Échap.
   - Rendu avec deux ou trois thèmes Obsidian.
   - Clarté de la notion de « type partagé ».
6. **Téléchargement JSON.** Le bouton *Export JSON* (`<a download>` sur un `blob:`) doit être vérifié : dialogue Electron ou enregistrement direct dans `~/Downloads`. Il faut ensuite importer ce fichier dans un second coffre via le sélecteur de fichiers. Ce sélecteur est natif et ne peut pas être piloté par CDP sans contournement.
7. Le parcours du Guide (thème Templates) et la création d'un Workspace vide.

## 4. Règles conservées

- Aucun coffre personnel n'a été ouvert volontairement. L'incident ci-dessus est accidentel et circonscrit.
- Syncthing n'a pas été modifié.
- Aucun résultat natif n'a été inventé : les trois rapports bruts sont dans `raw/native/`.
