# M17C — Résultats des vérifications

Environnement : Omarchy Linux, Node 26.13.0, worktree propre de `f129371`, `npm ci` sur `package-lock.json`. Date : 3 décembre 2026.

## Vérifications rejouées

| Contrôle | Annoncé par M17B | Rejoué par M17C | Preuve |
|---|---|---|---|
| `npm run check` (build, typecheck, lint, tests) | 626 tests, 29 fichiers | **626 réussis, 29 fichiers, code 0** | [raw/check-f129371.txt](raw/check-f129371.txt) |
| Packaging `package-m17b.mjs` | ZIP standard et pilote distincts | **Reproduit.** Deux ZIP de 3 fichiers chacun, empreintes différentes | [raw/package-sha256.txt](raw/package-sha256.txt) |
| Sondes M17C (nouvelles, hors suite) | — | **34 sur 34**, dont 2 défauts reproduits | [raw/probes-results.txt](raw/probes-results.txt) |
| Banc Node templates | voir PERFORMANCE M17B | Médianes équivalentes (tableau ci-dessous) | [raw/m17b-benchmark-rerun.json](raw/m17b-benchmark-rerun.json) |
| Recette native `templates` | bloquée (`EPERM`) | **Exécutée.** 4 sur 4 au passage 3 (détail dans NATIVE-READINESS) | [raw/native/](raw/native/) |

Empreintes SHA-256 des ZIP produits par M17C :

- `Thoughtcraft-M17B-test.zip` : `1b0a28ab…316c`
- `Thoughtcraft-M17B-pilot.zip` : `e009eefc…3a01`

Elles diffèrent des empreintes que M17B n'a pas publiées. Le packaging n'est pas reproductible octet pour octet d'une machine à l'autre, ce qui n'a pas été étudié. Comparer le SHA du commit, pas celui des ZIP.

## Lecture critique des tests M17B (`tests/m17b-templates.test.ts`, 35 cas)

**Points solides.**

- Le protocole de confirmation est vérifié avec de vrais registres et une vraie file d'écriture. Le test des quatre modes utilise le vrai `ConfigurationStore` sur des fichiers temporaires.
- Les notes V1 et V2 annotées sont comparées octet par octet.
- Un changement externe est injecté entre l'aperçu et la confirmation.
- L'échec de relecture est couvert.

Ce ne sont pas des tests de façade.

**Limites relevées.**

1. Le seul aller-retour d'export (`exports only structure…`) réinstalle dans un coffre aux réglages par défaut. C'est pourquoi le défaut P1-1 n'a pas été détecté.
2. Le `persist` des registres dans le harnais (`setup`) n'écrit que `{ workspaces }`. Il ne reproduit pas la séparation historique/portable de `main.ts:118-133`. La séparation reste couverte par le test sur fichiers, mais seulement pour l'installation.
3. Aucun rendu de `TemplateManager`, `CollectionEditor` ni `CollectionsApp`. Le clavier, la conservation des brouillons et les messages ne sont pas testés.
4. Les cas hostiles sont bien couverts. Les sondes M17C n'ont trouvé aucune entrée dangereuse acceptée.

Aucun test historique n'a été modifié.

## Performances

Seules des mesures **Node** ont été prises. Elles ne se comparent pas aux mesures natives M16R.

| Banc templates, 25 000 entités, 7 échantillons | M17B (Codex) | M17C (rejeu) |
|---|---:|---:|
| Catalogue officiel | 0,55 ms | 0,57 ms |
| Aller-retour JSON et validation | 0,33 ms | 0,33 ms |
| Aperçu et installation | 0,92 ms | 0,88 ms |
| Comptage, recherche et pagination | 1,14 ms | 1,14 ms |
| Rendu SSR d'une page de collection | 10,97 ms | 11,41 ms |

**Protocole.** La reconstruction M14 de 25 000 notes, rapportée à +7 % (568 → 608 ms, 3 répétitions), n'a pas été rejouée. Les plages se recouvrent et trois répétitions ne suffisent pas à conclure à une régression. M17B le reconnaît.

Le budget natif M10 (8 000 ms pour 595 créations) **n'a pas été mesuré** : la fixture historique est absente. Aucune variation ne peut être attribuée à M17B à ce stade.

## Hygiène

- Le worktree d'audit était propre avant la revue.
- Le script `m17b-native.mjs` a été patché localement le temps des passages 2 et 3, puis restauré (`git checkout`).
- Le checkout principal du propriétaire (`main`, avec ses modifications locales) n'a pas été touché.
