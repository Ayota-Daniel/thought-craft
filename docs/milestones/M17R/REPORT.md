# M17R — Finalisation des templates et recette native

**3 décembre 2026 · Branche `feat/m17r-template-acceptance` · Code produit testé `f15e039`.**

M17R intègre les correctifs P1 de la PR #1 et la revue M17C, qui est fusionnée avec son historique. Il traite les constats P2 et les P3 retenus, établit la cause de P2-2 et exécute toute la recette native disponible sur le build final. M18 n'est pas commencé.

**Verdict proposé : M17 peut être clôturé**, sous la seule réserve d'une recette humaine courte d'environ 25 minutes ([guide](MANUAL-ACCEPTANCE-GUIDE.md)). Toutes les vérifications automatisables sont vertes sur le build exact.

## Verdicts

| # | Sujet | Verdict | Preuve |
|---|---|---|---|
| 1 | Correction P1-1 et ses limites | **Validée.** Les types natifs sont exportés comme références. Un dossier de capture différent ne bloque plus l'installation, et le schéma natif d'arrivée n'est jamais écrasé. **Limite assumée** : les personnalisations natives ne voyagent pas. L'aperçu les nomme et ne promet plus d'installer « in any vault ». L'export facultatif est inscrit au [backlog](../../BACKLOG.md). | Natif : `portability`. Node : `tests/m17c-template-fixes.test.ts`. |
| 2 | Correction P1-2 | **Validée et renforcée.** Workspaces actifs nommés, sans prétendre à l'exhaustivité. La confirmation couvre le nom, le dossier, les propriétés et le retrait. Annuler n'écrit rien. Elle est invalidée si la définition ou la liste des Workspaces change. Le focus est sur Cancel et Entrée annule. | Natif dans les 4 modes. Interface (jsdom). |
| 3 | P2-2 | **Cause établie et corrigée.** Obsidian 1.15.1 n'attache aucune modale quand sa fenêtre n'a pas le focus, et le garde anti-doublon gardait la modale fantôme. Fréquence avant correction : 3 cas sur 20. Après : 0 sur 20, et la phase `modal-focus` est réussie. | [Recette](NATIVE-ACCEPTANCE.md#p2-2--mesures), ADR-056 |
| 4 | Ergonomie | **Améliorée, à confirmer humainement.** Installation simple par défaut, *Advanced options* replié, conflits affichés directement, **Open Workspace**, retrait du catalogue, variantes nommées, Entrée qui prévisualise sans jamais créer, brouillons de collections conservés. | [FIXES](FIXES.md) |
| 5 | Séparation standard/pilote | **Corrigée.** Marqueur d'édition compilé, packaging qui finit par l'édition standard, `install:dev` qui refuse un pilote. Testé sur la séquence réelle packaging → installation, en lisant le binaire installé. | `tests/m17r-build-separation.test.ts`, ADR-057 |
| 6 | Conformité M17A | **14 décisions sur 14.** Les décisions 3, 13 et 14, partielles en M17C, sont conformes : enregistrement, export, import et installation vérifiés entre deux coffres configurés différemment, et retrait du catalogue disponible. | [Conformité M17C](../M17C/M17A-COMPLIANCE.md), recette `portability` |
| 7 | Tests automatisés | **676 tests sur 34 fichiers**, build, typecheck et lint verts. Ajouts : non-régressions unitaires, 12 tests d'interface, séquence de build, garde-fou de lancement. Les 34 sondes M17C sont à jour. | `npm run check` |
| 8 | Validation native | **Tout vert sur le build final** : `templates` 20 sur 20, `modal-focus`, `portability` 2 sur 2, `priority` 2 sur 2, `matrix` 5 sur 5 (P0 et P1 compris), `yaml-guard`, `interop`, `volume`. | [NATIVE-ACCEPTANCE](NATIVE-ACCEPTANCE.md) |
| 9 | Import et export réels entre coffres | **Réussi.** Fichier téléchargé, puis importé dans un second coffre au dossier de capture différent. Aucun UUID, titre, position, identifiant de Workspace ni chemin dans l'export. Les vraies fenêtres de fichiers du système restent à observer par un humain. | [Fichier exporté](raw/exported-template-portable-game.json) |
| 10 | Suites historiques | **9 sur 9** : M6, M6-5, M6-6, M7, M8, M9, M10, M11 Fresh (Obsidian 1.14.5), M11 Upgrade. Archive v8 vérifiée (SHA-256 `dba0cace…1b35`). | [raw/historical](raw/historical/) |
| 11 | Budget M10 | **Respecté** : 595 créations en 5 265 ms pour un seuil de 8 000 ms (M16R : 4 915 ms, une mesure de chaque côté). | [PERFORMANCE](PERFORMANCE.md) |
| 12 | CI | **Workflow livré** (`.github/workflows/ci.yml`) : `npm ci`, typecheck, lint, tests, build standard et contrôle d'édition. Jeton en lecture seule, sans secret ni `pull_request_target`. Elle ne remplace pas la recette native. Les règles de protection de branche ne sont pas modifiées. | Exécution visible sur la PR M17R |
| 13 | Aptitude à clôturer M17 | **Oui, sous réserve de la recette humaine.** | — |
| 14 | Conditions avant M18 | 1. La recette humaine courte. 2. La décision de fusion de la PR M17R (qui rend la PR #1 sans objet). 3. Facultatif : exiger la CI avant fusion. | [HANDOFF](HANDOFF.md) |

## Points saillants

- **Sécurité des recettes.** Après l'incident M17C, les runners refusent tout lancement non isolé : profil personnel, coffre non marqué, dossier Syncthing, `--no-sandbox`. Le protocole est décrit dans `AGENTS.md`, et aucun coffre personnel n'a été ouvert dans M17R.
- **Un défaut trouvé par les nouveaux tests d'interface.** Le bouton Annuler de la confirmation de retrait apparaissait désactivé et ne recevait pas le focus. Il a été corrigé avant la recette.
- **Données.** L'installation ne modifie aucune note (vérifié à l'octet près dans tous les scénarios), et les protections P0, P1 et YAML restent vertes en natif.
- **Performances.** Elles restent dans les plages M16R et M17B. Aucune optimisation n'a été nécessaire.

## Décisions à signaler

- **L'ADR-058 formalise le mandat M17R** : protocole de lancement et garde-fous.
- **Choix techniques nouveaux** (ADR-056, ADR-057 et révision de l'ADR-054) :
  - une modale non affichée par l'hôte est signalée et oubliée, sans relance ;
  - l'édition est vérifiée dans le binaire ;
  - **Open Workspace** est une écriture distincte de l'installation ;
  - le retrait du catalogue passe par la corbeille.
- **Choix de prudence**, signalé comme tel :
  - Échap ferme toujours une fenêtre, selon la convention d'Obsidian, sans confirmation de brouillon ;
  - les classes CSS `tc-story-*` partagées sont conservées.

[FIXES](FIXES.md) · [NATIVE-ACCEPTANCE](NATIVE-ACCEPTANCE.md) · [PERFORMANCE](PERFORMANCE.md) · [OPEN-ISSUES](OPEN-ISSUES.md) · [MANUAL-ACCEPTANCE-GUIDE](MANUAL-ACCEPTANCE-GUIDE.md) · [HANDOFF](HANDOFF.md)
