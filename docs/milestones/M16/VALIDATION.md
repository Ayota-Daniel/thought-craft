# Validation M16

| Contrôle | Résultat |
|---|---|
| Provenance M15 | Bundle SHA-256 `19593fe278582a80744421f04f4b02dcf6604477e50e6f39d97bfc8689f0cf78`. Le contrôle des ancêtres et le manifeste concordent. |
| Baseline | **579 tests sur 26 fichiers**. Build, typecheck, lint et distribution standard reproduits. |
| M16 | **588 tests sur 28 fichiers**. Build, typecheck, lint, empaquetage standard et pilote. Typecheck explicite des outils de recette. |
| Nouveaux tests | Six cas Story et sûreté sur disque, deux cas pour la soumission clavier et un cas de révision après persistance. |
| Navigation simulée | Capture et vue existent dans les suites historiques. Le banc M16 vérifie deux sélecteurs pendant la création, le renommage, le changement de Workspace et le rechargement. Le banc M12C rejoue sélection Inbox et sept filtres Plot Threads. |
| Recette locale préparée | Sept petits coffres, plus un coffre facultatif de 25 000 notes avec 500 scènes et 100 fils. Collecte initiale identique aux empreintes de préparation. |
| Portabilité sur disque | Huit notes M11 intactes après activation et rejeu. Transferts complet et configuration seule, attachement après déplacement de `project.json`, restauration séparée et sur place. Configuration historique restaurée octet pour octet. |
| V2 sur disque | Huit notes converties depuis leur fixture M11 puis zéro écriture au rejeu. Notes et configuration retrouvées octet pour octet après restauration. |
| Interruption et accès concurrents | Les tests M13B et M15 de points d’arrêt et d’écritures partielles passent. M16 ajoute un conflit de viewport entre deux sessions, un refus de mutation de note et un projet momentanément absent qui échoue sans réécriture. |
| Obsidian natif | Bloqué avant le renderer sur Obsidian 1.14.5 et Electron 43.8.3, UID 1000. Le lanceur d’un profil temporaire a reçu `socket() EPERM` dans `ProcessSingleton`, puis le code de sortie 133. Le sandbox est resté actif. |

La compatibilité de l’adaptateur de fichiers et le banc DOM fournissent des preuves indépendantes. Les tests historiques natifs, les interactions sur une installation Obsidian et le seuil M10 restent ouverts.

```bash
npm run check
node_modules/.bin/tsc --noEmit --target ES2022 --module ESNext \
  --moduleResolution Bundler --skipLibCheck --strict --types node \
  src/shared/js-yaml.d.ts experiments/m16-recette/cli.ts experiments/m16-recette/benchmark.ts
HAPPY_DOM_MODULE=/chemin/happy-dom/lib/index.js node docs/milestones/M16/interaction-probe.mjs
node scripts/m16-recette.mjs prepare /chemin/livraison --volume
node scripts/m16-recette.mjs collect run-ID
```

Les instructions de reproduction de l’interception et du changement entre lecture et abonnement sont dans le banc. Le mode `--baseline` s’exécute sur une copie M15 avec le banc M16 et les dépendances installées. Le probe M12D couvre les cas de formulaire et de persistance habituels sans injecter ces deux conditions. Les adaptations des stubs M12C et M12D fournissent le `Scope` ou la révision demandés par le code M16.

[Baseline](raw/m15-check.txt) · [Contrôles M16](raw/check.txt) · [Banc avant](raw/interaction-m15.txt) · [Banc après](raw/interaction-m16.txt) · [Migration disque](raw/disk-migrations.txt) · [Collecte](raw/fixture-collection.txt) · [Préflight natif](raw/native-preflight.txt)
