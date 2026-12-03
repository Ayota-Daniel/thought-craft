# Recette Obsidian M17B

> **Remplacé par M17R.** Utiliser le [guide de recette M17R](../M17R/MANUAL-ACCEPTANCE-GUIDE.md) et la [recette native M17R](../M17R/NATIVE-ACCEPTANCE.md). `scripts/m17b-native.mjs` a été remplacé par `scripts/m17r-native.mjs`, et `package-m17b.mjs` délègue à `package-editions.mjs`.

Depuis le clone M17B dans un terminal graphique autorisé, utiliser les ZIP validés par le manifeste. Les scripts réutilisent les profils isolés M16R. Les coffres générés ne doivent être ni déplacés ni synchronisés.

```bash
node scripts/package-m17b.mjs ../delivery
THOUGHTCRAFT_RECIPE_ARCHIVES=Thoughtcraft-M17B node scripts/m16-recette.mjs prepare ../delivery --volume
node scripts/m16r-native.mjs run-XXXXXX templates
```

Remplacer `run-XXXXXX` par l'ID affiché. Le scénario teste annulation, création de Workspace, sélecteurs Inbox et Brainstorm, projection des collections, création d'une note via Entrée, recherche et ouverture dans Card. Il compare les fichiers Markdown avant et après. Les résultats vont dans `../evidence/`. Chaque mode historique/portable est exercé en notes V1 et mixtes V1/V2.

Pour les parcours précédents, utiliser des fixtures neuves et les phases `priority`, `matrix`, `yaml-guard`, `interop` et `volume`. Lancer les suites historiques via `bash scripts/m16r-historical.sh` avec les runtimes autorisés et la [fixture historique M16](../M16/NATIVE-TEST-GUIDE.md#suites-historiques-et-performance) extraite sous `.artifacts/m16r-historical-v8`. Le seuil M10 est maintenu. [Méthode M16R](../M16R/HANDOFF.md)

Compléter à la main le téléchargement et l'import du JSON dans un deuxième coffre, les transitions clavier de l'assistant, les variantes et messages de collision, les actions de cartes et la préservation visuelle des panneaux. Vérifier le Guide et le parcours de création sans template. Consigner les observations et le SHA testé.
