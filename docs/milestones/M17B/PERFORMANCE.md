# Mesures M17B

Node 26.13.0 et Ryzen 5 5600G. Scan M14 sur fichiers de test, trois répétitions de chaque côté. La colonne M17B a été mesurée sur l'arbre de travail avant le commit documentaire. Le nom de révision en tête du JSONL correspond donc au parent Git.

| 25 000 notes mixtes, 5 000 entités | Base | M17B |
| --- | ---: | ---: |
| Reconstruction médiane | 568,1 ms | 607,8 ms |
| Min–max | 537,5–653,8 ms | 575,4–612,5 ms |
| Lectures | 25 000 | 25 000 |
| Notifications de scan | 1 | 1 |

La médiane mesurée monte de 7 %. Les séries courtes se recouvrent et demanderaient plus de répétitions pour conclure. La lecture et la notification du scan conservent le même volume.

Sept mesures après échauffement pour le banc templates. La mémoire sert de stockage dans ce banc et React produit du HTML sans navigateur.

| Mesure | Médiane | Min–max |
| --- | ---: | ---: |
| Catalogue officiel | 0,55 ms | 0,47–0,74 ms |
| Aller-retour JSON et validation | 0,33 ms | 0,30–0,41 ms |
| Aperçu et installation, 25 000 références | 0,92 ms | 0,77–1,15 ms |
| Comptage, recherche et pagination, 25 000 entités | 1,14 ms | 1,12–1,94 ms |
| HTML React d'une page de collection | 10,97 ms | 10,79–14,41 ms |

Sur fichiers de test, 595 créations donnent une médiane de 103,5 ms en historique V1 et 157,9 ms en portable mixte. Le budget natif M10 de **8 000 ms** reste à vérifier. Les mesures des sélecteurs dans plusieurs panneaux et du rendu interactif restent natives.

```bash
node --expose-gc docs/milestones/M14/benchmarks/vault.mjs /chemin/checkout-base 3
node --expose-gc docs/milestones/M14/benchmarks/vault.mjs . 3
node scripts/m16-benchmark.mjs
node scripts/measure-story.mjs
NODE_ENV=production node scripts/m17b-benchmark.mjs
```

[Séries de scan base](raw/base-vault.jsonl) · [scan M17B](raw/m17b-vault.jsonl) · [stockage](raw/storage.jsonl) · [templates](raw/templates.json)
