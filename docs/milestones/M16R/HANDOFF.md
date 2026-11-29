# Reprise de M16R

## Reprendre après la première phase

Le premier Workspace est confirmé avec l’installation locale 1.15.1. Le test Location s’est arrêté à l’ouverture du dialogue, avant la frappe. Le coffre est resté identique à la collecte initiale. Le runner reprend Location avec un journal des ouvertures, puis exécute la matrice, le volume et l’interopérabilité.

```bash
cd /home/lordaction/Projects/thought-craft/.artifacts/M16R/code
node scripts/m16r-native.mjs run-oNVCBo resume
bash scripts/m16r-historical.sh
```

Les captures, journaux d’Obsidian et `report.json` sont sous `../evidence/run-oNVCBo/native-*`. Les empreintes après exécution sont collectées dans `.artifacts/m16-recette/run-oNVCBo/`. Le premier rapport et ses captures figurent dans [les preuves initiales](raw/first-native-run/report.json).

Les phases `location`, `matrix`, `volume` et `interop` peuvent être rejouées séparément sur une nouvelle série. La commande Bash appelle les suites historiques avec le lanceur installé. Son adaptateur retire uniquement l’option `--no-sandbox` héritée de certains scripts de test pour conserver le sandbox normal. Le cache local 1.15.1 est copié dans les profils jetables. M11 dispose également du cache 1.14.5 conservé par les essais historiques. La version effectivement affichée figure dans les rapports des suites.

En cas de répétition d’un scénario muté, générer une nouvelle série avec `node scripts/m16-recette.mjs prepare ../../M16 --volume`. Utiliser le nouvel identifiant. Les chemins des fixtures portables doivent rester exactement ceux que le script affiche.

Le premier groupe manuel éventuel est limité à Properties, Bases et WikiLinks dans le coffre `interop`, si ces vérifications restent ouvertes après collecte. Poursuivre avec le transfert portable et le pilote notes V2 selon les lacunes réellement constatées. Voir les [points ouverts](OPEN-ISSUES.md) et le [guide M16](../M16/NATIVE-TEST-GUIDE.md).
