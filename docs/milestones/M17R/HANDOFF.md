# M17R — Passation

## Branches et PR

| Référence | Rôle |
|---|---|
| `feat/m17b-template-foundations` (`f129371`) | Livraison M17B, inchangée |
| `audit/m17c-independent-review` (`8f4ad8c`) | Revue M17C, inchangée, fusionnée avec son historique dans M17R |
| `fix/m17c-template-p1` (`834659d`) | Correctifs P1, PR #1, inchangée |
| `feat/m17r-template-acceptance` | Intégration M17R : P1, revue, corrections et recette |

La PR M17R vise `feat/m17b-template-foundations`. Elle **contient** les commits de la PR #1. Fusionner la PR M17R rend la PR #1 sans objet : la fermer à ce moment-là, ou fusionner la PR #1 d'abord. Les deux ordres donnent le même résultat. Rien n'a été fusionné et `main` n'a pas été touché.

## Ce que le propriétaire doit faire

1. La recette humaine courte du [guide](MANUAL-ACCEPTANCE-GUIDE.md), environ 25 minutes.
2. Décider de la fusion de la PR M17R et de la fermeture de la PR #1.
3. Facultatif : exiger le workflow CI avant fusion dans les règles de protection de branche. Ce réglage n'a pas été modifié.

## Pour l'agent suivant

- Lire `AGENTS.md`, section *Launching Obsidian safely*, avant tout lancement d'Obsidian.
- Recette native : `THOUGHTCRAFT_RECIPE_ARCHIVES=Thoughtcraft-M17R node scripts/m16-recette.mjs prepare .artifacts/M17R`, puis `node scripts/m16r-native.mjs <run> <phase>`. Phases M17R : `templates`, `portability`, `modal-focus`. Utiliser une fixture neuve par phase.
- Suites historiques : extraire `Thoughtcraft-M16-historical-v8.zip` (SHA-256 `dba0cace…1b35`) sous `.artifacts/m16r-historical-v8`, puis `bash scripts/m16r-historical.sh`. Pour M11 Fresh, fournir `THOUGHTCRAFT_TEST_RUNTIME_ASAR` vers un ASAR 1.14.5 retenu : sans cette variable, le script balaie tout le dossier personnel.
- Archives : `node scripts/package-editions.mjs M17R .artifacts/M17R`.
- Ne pas commencer M18 sans décision du propriétaire.
