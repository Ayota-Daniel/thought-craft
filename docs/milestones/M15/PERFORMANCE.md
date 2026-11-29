# Performance M15

Banc Node sur disque, Ryzen 5 5600G et Node 26.13.0. Cinq répétitions sur chaque version et chaque configuration. Les minima et maxima sont indiqués entre crochets. Les tests ne mesurent pas le renderer, le Cache Obsidian, le réseau ou un hôte synchronisé.

## Contrôle du banc M14

M14 et M15 sont rejoués dans la même session avec le même générateur et les mêmes notes. Les cas 100, 1 000, 5 000, 10 000 et 25 000 figurent dans les fichiers bruts. Le scan est celui du dépôt de notes directement, hors démarrage du plugin et lecture de ses réglages.

| 25 000 notes mixtes | M14 publié | M14 rejoué | M15 |
|---|---:|---:|---:|
| Reconstruction, ms | 613,45 | 570.13 [554.81–596.80] | 608.53 [527.74–661.40] |
| Relations entrantes, µs | 1,251 | 1.219 [1.207–1.721] | 1.300 [1.254–2.258] |
| Plot Threads, ms | 3,280 | 2.744 [2.479–3.584] | 2.907 [2.673–17.177] |
| Tas retenu, Mio | 15,498 | 15.473 [15.440–15.593] | 15.484 [15.402–15.563] |
| Lectures | 25 000 | 25 000 | 25 000 |
| Notifications de reconstruction | 1 | 1 | 1 |

Le dépôt conserve une reconstruction et une notification à 25 000 notes. Aucun scan supplémentaire de Markdown n’est lancé pour ouvrir un projet. Le temps Plot Threads est supérieur à celui du rejeu M14 et proche du chiffre historique. Le code de la projection reste identique, et ces mesures séparées ne départagent pas les effets de l’ordonnancement et de l’échauffement.

## Chargement et sauvegarde de grands tableaux

Le banc génère un tableau de 100, 1 000 ou 10 000 nœuds. Pour chaque répétition, il relit les octets et construit le store Brainstorm. Puis il modifie le viewport via le store, avec vérification et écriture durable dans la fixture. Le premier passage chauffe le banc et n’est pas utilisé. Les modes ci-dessous utilisent tous deux le writer M15 afin de comparer historique et portable. À chaque changement de viewport, ils réécrivent un seul document. Les chemins, types et Workspaces intégrés explicitement renseignés augmentent la taille du document portable. Les durées n’incluent pas la première migration ni une écriture de note.

| Positions | Stockage | Chargement, ms | Sauvegarde, ms | Octets écrits par opération |
|---:|---|---:|---:|---:|
| 100 | Historique | 1.12 [0.82–1.52] | 1.12 [0.76–1.43] | 10360 [10360–10360] |
| 100 | Portable | 1.07 [0.63–1.13] | 1.09 [0.85–1.28] | 12969 [12969–12969] |
| 1000 | Historique | 7.21 [4.87–11.59] | 2.92 [2.59–6.72] | 103060 [103060–103060] |
| 1000 | Portable | 4.36 [4.15–6.00] | 2.63 [2.49–3.05] | 112869 [112869–112869] |
| 10000 | Historique | 46.34 [42.55–63.51] | 27.63 [23.54–43.13] | 1048060 [1048060–1048060] |
| 10000 | Portable | 42.64 [41.01–44.00] | 29.45 [22.60–30.77] | 1129869 [1129869–1129869] |

Une préférence locale ne réécrit pas le tableau. Une mutation de tableau réécrit son fichier JSON en entier. Le benchmark situe ce coût autour de 29 ms à 10 000 positions. Une granularité par tableau mérite une nouvelle mesure si cette taille devient courante, avec un budget pour les conflits et la cohérence des sauvegardes. Les écritures de notes en mode portable relisent deux fichiers de configuration aux points sensibles, sans relecture du Markdown de l’ensemble du coffre. Cette garde ne figure pas dans la mesure de reconstruction.

```bash
node --expose-gc docs/milestones/M14/benchmarks/vault.mjs /chemin/checkout-M14 5
node --expose-gc docs/milestones/M14/benchmarks/vault.mjs . 5
node scripts/m15-pilot.mjs benchmark
```

[Scan M14](raw/m14-scan.jsonl) · [Scan M15](raw/m15-scan.jsonl) · [Écritures de configuration](raw/config-performance.jsonl)
