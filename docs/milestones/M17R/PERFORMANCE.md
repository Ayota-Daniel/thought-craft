# M17R — Performances

Code mesuré : `f15e0398ac34208d18a0fdf629b69653418ab04b`. Archive standard : `8624b9e9…a6`. Machine : AMD Ryzen 5 5600G, Linux, Node 26.13.0, Obsidian 1.15.1. Les mesures natives et les mesures Node ne sont pas comparées entre elles.

## Natif (Obsidian)

| Mesure | M16R | M17R | Remarque |
|---|---:|---:|---|
| 595 créations, scénario M10 | 4 915 ms | **5 265 ms** | Budget **8 000 ms** respecté, marge de 2 735 ms. Une seule mesure : l'écart de +7 % ne suffit pas à établir une régression. |
| Redémarrage jusqu'à Story visible | 1 295 ms | 1 359 ms | Une mesure |
| Recherche de titre et rendu (M10) | 47 ms | 47 ms | |
| Reconstruction de 25 000 notes, 500 scènes, 100 fils | 2 443 ms (médiane) | **2 522 ms** (médiane de 2 536, 2 472, 2 522) | Même protocole |
| Grand coffre : ouverture de Plot et des fils | 92 / 83 ms | 124 / 79 ms | Une mesure chacune |
| Grand coffre : recherche, médiane | 61 ms | 59 ms | |
| Grand coffre : filtrage, médiane | 110 ms | 93 ms | |
| Écritures Brainstorm | 1 `CLOSE_WRITE` par geste (12 gestes) | 1 `CLOSE_WRITE` par geste (12 gestes) | Inchangé |
| Démarrage jusqu'à l'état prêt, phases M17R | — | 1,09 à 1,74 s | Inclut le chargement des fixtures |

Les chronos natifs de l'installation, de l'ouverture des collections et de la mise à jour des panneaux n'ont pas été mesurés isolément. Les 20 scénarios `templates` les exercent sans délai d'attente dépassé (8 s par étape).

## Node (bancs de fichiers et rendu sans navigateur)

| Banc, 7 échantillons | M17B | M17R |
|---|---:|---:|
| Catalogue officiel | 0,55 ms | 0,60 ms |
| Aller-retour JSON et validation | 0,33 ms | 0,32 ms |
| Aperçu et installation, 25 000 références | 0,92 ms | 0,81 ms |
| Comptage, recherche et pagination, 25 000 entités | 1,14 ms | 1,27 ms |
| HTML React d'une page de collection | 10,97 ms | 11,70 ms |
| Reconstruction M14, 25 000 notes mixtes, médiane de 3 | 607,8 ms | 594 ms (636, 594, 593) |

Les écarts restent dans les plages observées. Aucune optimisation n'a été introduite, faute de problème mesuré.

## Commandes

```bash
NODE_ENV=production node scripts/m17b-benchmark.mjs
```

```bash
node --expose-gc docs/milestones/M14/benchmarks/vault.mjs . 3
```

Le banc natif `volume` s'obtient avec `node scripts/m16r-native.mjs <run> volume`, après `prepare --volume`. Le scénario M10 s'obtient avec `bash scripts/m16r-historical.sh m10`.

Preuves : [templates](raw/templates-benchmark.json) · [scan M14](raw/m14-vault-f15e039.jsonl) · [volume natif](raw/native/) · [M10](raw/historical/)
