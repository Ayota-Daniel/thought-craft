# Reprise de M16R

Location et premier Workspace sont confirmés dans Obsidian 1.15.1. Les quatre configurations, le grand coffre, les écritures Brainstorm et le budget M10 ont des preuves natives. Le dernier lot cible le correctif YAML V1 sur une fixture neuve avec le ZIP corrigé et les suites M6 et M10.

```bash
cd /home/lordaction/Projects/thought-craft/.artifacts/M16R/code
node scripts/m16r-native.mjs run-1fGWce yaml-guard
bash scripts/m16r-historical.sh m6 m10
```

Les captures, journaux et `report.json` restent sous `../evidence/run-1fGWce/native-*`. Les empreintes après exécution restent dans `.artifacts/m16-recette/run-1fGWce/`. Le script historique archive ses rapports sous `../evidence/historical-*`. Le lanceur Obsidian et son sandbox habituel restent actifs.

Pour rejouer un scénario qui a consommé son état initial, créer une nouvelle série avec `node scripts/m16-recette.mjs prepare ../candidate` et le nouvel identifiant. Ajouter `--volume` pour le grand coffre. Les fixtures portables restent dans les chemins générés. Le dossier `../candidate` fournit les ZIP corrigés aux noms attendus par le préparateur.

Compléter l’interopérabilité et le transfert selon les [points ouverts](OPEN-ISSUES.md) et le [guide M16](../M16/NATIVE-TEST-GUIDE.md). Les preuves de l’interface, du graphe et de la conversion doivent rester distinguées des preuves API déjà acquises.
