# M17C — Correctifs P1

Branche `fix/m17c-template-p1`, partie de `f129371`. Elle corrige les deux constats P1 de la [revue M17C](REPORT.md), publiée sur la branche `audit/m17c-independent-review`.

## P1-1 — Save as template référence les types natifs

**Problème corrigé.** `templateFromWorkspace` (`src/application/template-export.ts`) exportait les types natifs en entier. Il les exporte désormais sous la forme `{ "id": "idea", "useBuiltin": true }`.

**Effet.** Un template enregistré s'installe maintenant dans un coffre dont le dossier de capture, le dossier d'une scène ou le schéma d'Idea diffèrent. Le coffre d'arrivée garde sa propre définition.

**Contrepartie.** Les noms et propriétés personnalisés d'un type natif ne voyagent pas avec le template. `customizedBuiltinTypes` les détecte, et l'aperçu de *Save as template* les nomme.

Le format JSON v1 ne change pas, et les templates déjà exportés restent lisibles.

## P1-2 — Les types partagés sont visibles et leur modification est confirmée

- `WorkspaceRegistry.usingType(typeId)` liste les Workspaces actifs qui utilisent une définition globale.
- *Manage entity types* affiche les Workspaces qui utilisent le type. Quand il y en a plusieurs, il affiche un avis « Shared definition » qui les nomme.
- Dans ce cas, toute modification passe par une confirmation « Apply to N Workspaces » ou « Cancel ». C'est vrai pour le nom, le dossier, le retrait et les propriétés. Rien n'est écrit avant l'approbation.
- L'aperçu d'installation indique, pour chaque type réutilisé, avec quels Workspaces il est partagé, et rappelle qu'une variante le garde indépendant.

## Validation

| Contrôle | Résultat |
|---|---|
| `npm run check` | Build, typecheck et lint réussis. **634 tests sur 30 fichiers**, dont 8 nouveaux dans `tests/m17c-template-fixes.test.ts`. |
| Les sondes `DEFECT` de la revue | Les deux scénarios sont maintenant couverts par des tests qui passent. |
| Natif, Obsidian 1.15.1, ZIP de ce correctif, passage `run-COvJhB` | **4 modes sur 4 réussis.** Le scénario étendu réinstalle Game Design en réutilisant tous les types. Il vérifie l'avis « shared with », l'avis « Shared definition … 2 Workspaces », le fait que l'annulation n'écrit rien, puis l'application de la modification. Aucune note existante n'est modifiée. ([rapport](raw/fix/native-run-COvJhB.json)) |
| Natif, passage `run-JJqcjH` | 3 modes sur 4. Le mode historique mixte a échoué sur l'échec intermittent connu [P2-2](FINDINGS.md) : la **première** ouverture du gestionnaire de templates. La seconde ouverture, propre au nouveau scénario, a réussi 8 fois sur 8. ([rapport](raw/fix/native-run-JJqcjH.json)) |

`scripts/m17b-native.mjs` corrige aussi le sélecteur ambigu (P2-1), sans quoi la recette ne pouvait pas réussir, et ajoute le parcours du type partagé.

**Non vérifié en natif.** L'export, le téléchargement et l'import du JSON dans un second coffre passent par des dialogues de fichiers natifs. Ils sont couverts par les tests Node et restent à faire à la main.
