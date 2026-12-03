# M17C — Passation

## État

- Branche `audit/m17c-independent-review`, partie de `f129371`. Elle ajoute seulement `docs/milestones/M17C/`, sans aucun code produit.
- `feat/m17b-template-foundations` n'est pas modifiée. Rien n'a été fusionné ni publié.
- Les sondes sont hors de `tests/` : `npm test` compte toujours 626 tests. Pour les lancer :
  ```bash
  npx vitest run --config docs/milestones/M17C/experiments/vitest.config.ts
  ```
  Après la correction de P1-1, les deux sondes `DEFECT` doivent **échouer**. Il faut alors les inverser ou les déplacer dans `tests/` en tant que tests de non-régression.

## Décisions attendues du propriétaire

1. Autoriser le correctif P1-1 (export des types natifs en `useBuiltin`) et P1-2 (visibilité des types partagés) sur `feat/m17b-template-foundations`, ou sur une branche de correctif.
2. Fournir l'archive `Thoughtcraft-M16-historical-v8.zip` pour rejouer les suites historiques et le budget M10.
3. Dire si l'avertissement sur la fixture `~/thoughtcraft-recette-A9tca1` demande une action. Obsidian a réécrit ses fichiers `.obsidian` pendant l'incident de préflight.
4. Facultatif : faire de la variante le choix par défaut à l'installation, plutôt que la réutilisation ([avis](RECOMMENDATIONS.md#2-avis-sur-le-produit)).

## Pour la personne suivante

- Lire d'abord [REPORT](REPORT.md), puis [FINDINGS](FINDINGS.md).
- La recette native fonctionne depuis cet environnement, sans le terminal graphique du propriétaire. Commandes et limites dans [NATIVE-READINESS](NATIVE-READINESS.md).
- Ne pas commencer M18 avant l'arbitrage des P1.
