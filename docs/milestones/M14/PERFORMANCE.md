# Performance avant/après

Le banc exécute le vrai dépôt de notes et les projections Thoughtcraft dans Node sur des fichiers générés et un adaptateur de Vault minimal. L’hôte est Linux, Ryzen 5 5600G, Node 26.13.0. Les deux versions emploient le même banc et les mêmes tailles, formats, chemins, propriétés, relations, Workspaces et placements. Les mesures enregistrées comprennent les lectures système et le parsing. Elles excluent le renderer, le layout, l’IPC natif Obsidian et les lectures de son cache.

Chaque cas comporte cinq reconstructions avec une nouvelle instance du dépôt et de l’index. Les notes sont régénérées par version puis relues dans l’ordre prévu, sans purge du cache système. Les projections et accès répètent des requêtes après dix appels d’échauffement. Les écritures sont des opérations complètes dans le dépôt, mesurées une fois par répétition. Le démarrage est mesuré avec un abonné compteur, sans processus Obsidian. Les workloads sont échantillonnés par version dans l’ordre M13B puis M14. Les faibles écarts peuvent refléter le cache, le JIT ou l’ordonnancement. Les valeurs ci-dessous sont des médianes et les bornes observées [min–max]. Les fichiers bruts conservent toutes les mesures, sans p95 extrapolé.

Chaque coffre contient 20 % d’entités. Une entité contient une propriété et trois relations, dont une cible orpheline. Les scènes sont réparties sur plusieurs sections. Les tailles mixtes partagent leurs entités entre V1 et V2. La création du banc suit le format V1 par défaut et l’édition native s’exerce sur une note V2 existante. Les projections Brainstorm portent sur un plateau de 200 positions au plus. Les projections Inbox/Plot et leurs micro-mesures restent distinctes des résultats historiques M12A et M12C.

## Reconstruction


| Notes / format / entités | Temps M13B, ms | Temps M14, ms | Lectures par version | Notifications M13B → M14 |
|---|---:|---:|---:|---:|
| 100 / v1 / 20 | 5.71 [4.90–16.38] | 6.23 [5.37–15.39] | 100 | 21 → 1 |
| 100 / v2 / 20 | 7.63 [7.37–8.43] | 8.37 [7.83–9.58] | 100 | 21 → 1 |
| 100 / mixed / 20 | 7.28 [5.84–7.43] | 6.79 [5.86–8.06] | 100 | 21 → 1 |
| 1 000 / mixed / 200 | 49.44 [42.75–52.86] | 45.66 [40.18–49.95] | 1000 | 201 → 1 |
| 5 000 / mixed / 1000 | 241.60 [238.02–262.76] | 168.94 [150.12–182.59] | 5000 | 1001 → 1 |
| 10 000 / mixed / 2000 | 645.16 [635.10–678.48] | 288.46 [277.62–303.24] | 10000 | 2001 → 1 |
| 25 000 / mixed / 5000 | 3067.44 [2967.30–3082.65] | 613.45 [570.56–691.21] | 25000 | 5001 → 1 |

## Recherches, projections et mutations

Les tableaux ci-dessous montrent le coffre mixte de 100 notes et celui de 25 000 notes. Les cinq tailles mixtes et les contrôles entièrement V1 ou V2 restent consultables dans les données brutes.

| Opération | 100 M13B | 100 M14 | 25 000 M13B | 25 000 M14 |
|---|---:|---:|---:|---:|
| Accès UUID, µs | 0.044 [0.043–0.048] | 0.054 [0.052–0.068] | 0.118 [0.104–0.122] | 0.152 [0.114–0.162] |
| Accès chemin, µs | 0.026 [0.024–0.027] | 0.024 [0.024–0.025] | 0.035 [0.034–0.039] | 0.033 [0.033–0.035] |
| Relations entrantes, µs | 2.292 [1.550–5.054] | 0.723 [0.701–1.217] | 577.605 [547.830–758.656] | 1.251 [0.823–1.460] |
| Inbox filtrée par Workspace, ms | 0.017 [0.017–0.019] | 0.020 [0.014–0.023] | 5.654 [4.828–6.472] | 3.161 [2.638–4.493] |
| Premier accès à l’instantané Inbox historique, ms | 0.006 [0.005–0.010] | 0.040 [0.031–0.054] | 0.007 [0.007–0.008] | 2.406 [2.124–3.265] |
| Brainstorm, ms | 0.009 [0.009–0.009] | 0.010 [0.009–0.015] | 0.064 [0.061–0.068] | 0.118 [0.100–0.134] |
| Plot, ms | 0.006 [0.006–0.006] | 0.007 [0.007–0.012] | 4.442 [4.222–4.911] | 1.215 [1.004–1.257] |
| Plot Threads, ms | 0.023 [0.023–0.026] | 0.015 [0.013–0.017] | 413.337 [402.421–426.971] | 3.280 [2.779–3.586] |
| Création V1, ms | 0.893 [0.799–0.957] | 0.857 [0.823–0.957] | 6.848 [6.374–8.830] | 1.146 [0.928–1.342] |
| Propriété V1, ms | 0.500 [0.394–0.551] | 0.473 [0.402–0.536] | 4.605 [2.485–7.492] | 0.483 [0.465–0.578] |
| Propriété V2 native, ms | 1.503 [1.226–1.641] | 1.461 [1.186–1.539] | 3.228 [2.860–5.333] | 1.488 [1.471–1.576] |
| Renommage, ms | 0.345 [0.326–0.360] | 0.336 [0.289–0.340] | 5.968 [4.789–7.308] | 0.361 [0.299–0.542] |
| Déplacement externe, ms | 0.222 [0.201–0.273] | 0.185 [0.180–0.205] | 7.453 [5.451–12.359] | 0.227 [0.173–0.305] |
| Corbeille, ms | 0.310 [0.272–0.325] | 0.268 [0.264–0.272] | 2.926 [2.646–3.621] | 0.297 [0.263–0.453] |

Le chemin des écritures a effectué 11 lectures, 9 notifications et 7 écritures dans chaque passage mixte des deux versions. Les gains mesurés viennent du travail évité autour des écritures. Le banc ne force pas le débordement d’une vue ou la gestion réelle des événements par Obsidian.

La reconstruction des coffres de 100 notes évolue entre −7 % et +10 % en médiane, avec des écarts absolus inférieurs à 0,75 ms. Les accès UUID et la projection Brainstorm sont moins rapides dans plusieurs micro-mesures, malgré des chemins de calcul inchangés. À 25 000 notes, les écarts valent environ +0,034 µs et +0,054 ms. Le banc séquentiel ne permet pas d’attribuer ces écarts à une cause unique. L’instantané Inbox historique reporte volontairement le coût à son premier accès, qui atteint 2,41 ms dans le plus grand cas. L’Inbox visible exécute sa requête propre.

## Mémoire et décisions de conservation

| Taille mixte | Tas retenu M13B, Mio | Tas retenu M14, Mio |
|---|---:|---:|
| 100 | 0.074 [0.046–0.078] | 0.072 [0.046–0.082] |
| 1000 | 0.648 [0.566–0.684] | 0.645 [0.582–0.733] |
| 5000 | 3.069 [3.022–3.107] | 3.087 [3.061–3.121] |
| 10000 | 6.118 [4.578–6.123] | 6.106 [4.587–6.113] |
| 25000 | 15.045 [15.005–15.054] | 15.498 [15.398–15.580] |

Le tas retenu est la différence `heapUsed` avant/après scan dans le processus Node après GC forcée, hors rendu. À 25 000 notes il augmente de 0,45 Mio environ. La référence inverse consomme de la mémoire par cible et chemin source. Les révisions en vol limitent la rétention de chemins déjà lus. Les valeurs à petits volumes sont bruitées et quelques différences entre collectes sont négatives. Le banc ne mesure pas un pic de mémoire ou un RSS Electron.

Les résultats justifient la notification de fin de scan, la recherche inverse, le traitement ciblé des chemins et les projections locales. Un second index d’identité, une file globale de notifications et des caches de vues persistants n’apportaient pas de bénéfice démontré. L’optimisation par MetadataCache reste reportée faute de preuve native de fraîcheur et de complétude.

## Reproduction

Depuis le clone M14 avec les dépendances verrouillées installées. Le premier argument désigne le checkout de code à mesurer, et le deuxième le nombre de répétitions.

```bash
node --expose-gc docs/milestones/M14/benchmarks/vault.mjs /chemin/vers/checkout-M13B 5
node --expose-gc docs/milestones/M14/benchmarks/vault.mjs . 5
```

Les révisions mesurées sont `af23deb4edf3655791b490bbc2122af2d12f5af5` et `93e289083ee7c364b0118f4918e774b78bbd392c`. Les commits de documentation et validation ultérieurs préservent le code mesuré.

[Mesures brutes M13B](raw/m13b.jsonl) · [Mesures brutes M14](raw/m14.jsonl) · [Historique M12A](../../audits/M12A/PERFORMANCE-BASELINE.md) · [Historique DOM simulé M12C](../../audits/M12C/PERFORMANCE-COMPARISON.md)
