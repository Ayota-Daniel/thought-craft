# Performances M16

Ryzen 5 5600G, Linux, Node 26.13.0. Médianes avec minimum et maximum entre crochets. Les mesures locales couvrent le moteur, les fichiers et un DOM simulé. Les temps natifs et la fréquence des écritures pendant un geste restent à mesurer.

| Mesure | M15 publié | M16 |
|---|---:|---:|
| Index, 25 000 notes mixtes, ms | 608,53 [527,74–661,40] | 573,36 [536,94–595,96] |
| Relations entrantes, µs | 1,300 [1,254–2,258] | 1,248 [1,222–1,317] |
| Projection Plot Threads sur le coffre de 25 000, ms | 2,907 [2,673–17,177] | 2,587 [2,499–3,582] |
| Mémoire retenue après scan, Mio | 15,484 [15,402–15,563] | 15,464 [15,409–15,588] |
| Lectures Markdown et notifications initiales | 25 000 et 1 | 25 000 et 1 |

Cinq répétitions par cas avec l’adaptateur fichiers du banc M14. Les séries M15 et M16 ont été réalisées à des moments différents. Les plages se recoupent et les écarts ne sont pas attribués aux corrections UI M16.

| Banc | Mesure M16 |
|---|---|
| 595 créations sur disque, configuration historique V1, trois essais | 120,56 ms [111,97–125,38] |
| 595 créations sur disque, configuration portable et notes mixtes, trois essais | 155,44 ms [152,68–172,10] |
| 500 scènes et 100 fils en mémoire, 50 essais | Plot 0,249 ms (p95 0,292), fils 0,530 ms (p95 0,740), ensemble de requêtes du rendu 2,803 ms (p95 3,115). |
| 595 insertions d’index dans un DOM Happy DOM, cinq essais | Inbox 566,43 ms [521,35–649,56], Plot 451,25 ms [433,24–514,18]. |

L’essai de créations sur disque appelle le dépôt avec un hôte de test, écrit 497 scènes et 98 fils et termine à 500 scènes et 100 fils. Il mesure le chemin générique de création et la vérification de configuration. Le budget de **8 000 ms** s’applique au scénario natif historique. Le runner natif retourne désormais un échec si le budget est dépassé et conserve le rapport chronométré. Le DOM simulé ne contient pas les écritures Markdown ou le renderer Obsidian.

## Brainstorm

| 10 000 positions | Chargement | Sauvegarde du viewport | Octets écrits par opération |
|---|---:|---:|---:|
| Historique | 43,15 [41,52–49,53] ms | 27,83 [23,51–31,47] ms | 1 048 060 |
| Portable | 41,54 [40,29–42,12] ms | 26,61 [22,59–28,51] ms | 1 129 869 |

Sur les quatre cas Story, une sélection déplacée et validée produit une écriture de configuration. Deux demandes successives du même viewport produisent une écriture au total. Elles ne touchent pas le fichier de la scène. La fréquence native des écritures doit être observée pendant les glissés, déplacements et zooms dans le [guide](NATIVE-TEST-GUIDE.md). La granularité de `project.json` est conservée.

```bash
node --expose-gc docs/milestones/M14/benchmarks/vault.mjs . 5
node scripts/measure-story.mjs
node scripts/m16-benchmark.mjs
node scripts/m15-pilot.mjs benchmark
HAPPY_DOM_MODULE=/chemin/happy-dom/lib/index.js node docs/audits/M12C/render-benchmark.mjs
```

[Scan](raw/scan.jsonl) · [Créations](raw/create-595.jsonl) · [Projections](raw/story-projections.txt) · [Stockage](raw/portable-benchmark.jsonl) · [DOM](raw/render.jsonl)
