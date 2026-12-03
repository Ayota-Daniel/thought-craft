# M17R — Corrections

Branche `feat/m17r-template-acceptance`. Elle part du correctif P1 `834659d` (PR #1) et intègre la revue M17C `8f4ad8c` par une fusion qui conserve son historique. Le code produit testé est le commit `f15e039`. Les commits suivants ne touchent que la documentation et les scripts de recette.

## P1-1 — Types natifs exportés comme références (conservé et précisé)

- **Comportement conservé.** Les types natifs sont exportés en `{ "id": "idea", "useBuiltin": true }`. Le format JSON v1 ne change pas, et les anciens templates exportés avec des définitions complètes restent lisibles.
- **Formulation.** La promesse « installs in any vault » est retirée. L'aperçu de *Save as template* dit maintenant que les types natifs sont des références, et que le coffre d'arrivée garde ses propres définitions. Il nomme les personnalisations exclues, par exemple « Your changes to Idea (names and properties) are not included ». Il rappelle aussi qu'une installation ailleurs peut demander de résoudre des types existants.
- **Vérifié.**
  - Un dossier de capture différent ne bloque plus l'installation (Node et natif).
  - Le schéma Idea du coffre d'arrivée n'est jamais écrasé : la propriété `mood` de la source n'y apparaît pas (natif).
  - Les collections et relations gardent leurs références, y compris la relation ajoutée `crafted-from` (natif).
  - Un Workspace Story enregistré se réinstalle avec sa capacité (Node).
- **Backlog.** L'export facultatif des personnalisations natives est décrit dans [docs/BACKLOG.md](../../BACKLOG.md), mais n'est pas implémenté.

## P1-2 — Confirmation des modifications de types partagés (renforcée)

- **Couverture.** La confirmation porte sur le nom, le dossier, les propriétés (ajout et modification) et le retrait.
- **Formulation non exhaustive.** Le message nomme les Workspaces *actifs* et précise que les notes de ce type rangées dans des Workspaces retirés suivent aussi la modification.
- **Confirmation périmée.** `sharedChangeIsCurrent` compare la définition (identité de l'objet figé) et la liste des Workspaces au moment de l'ouverture. Si l'une change, le message l'explique, **Apply** est désactivé, et un nouveau contrôle a lieu au clic.
- **Changement de type sélectionné.** Il annule la confirmation en cours.
- **Focus sûr.** **Cancel** a le focus initial : **Entrée** annule (vérifié en natif).
- **Double clic.** La confirmation est retirée avant l'écriture et `save` ignore un second appel en cours.
- **Code.** `src/application/shared-type-change.ts` et `src/ui/types/type-manager-modal.tsx`.

## P2-2 — Gestionnaire de templates qui ne s'ouvre pas : cause établie et corrigée

- **Mesure.** 5 passages, soit 20 scénarios instrumentés sur l'archive du correctif P1 : 17 réussis, 3 échecs.
  - Dans les 3 échecs, la commande a été exécutée, le champ `templateManager` du plugin était défini, mais aucune `.modal-container` n'a été insérée.
  - La fenêtre n'avait pas la classe `is-focused` à ce moment-là, alors que les 17 réussites l'avaient toutes.
- **Expérience contrôlée.** Après un `blur` simulé, la commande ne montre rien et le champ reste défini. Une deuxième commande reste sans effet : la commande est bloquée jusqu'au rechargement du plugin.
- **Cause.**
  1. **Hôte.** Obsidian 1.15.1 n'attache pas une modale tant que sa fenêtre n'a pas le focus, et n'appelle jamais `onClose`.
  2. **Thoughtcraft.** Le garde anti-doublon gardait la modale fantôme en mémoire.
- **Correction minimale.** `openModal()` (`src/ui/shared/open-modal.ts`) vérifie que la modale est attachée. Sinon, `main.ts` l'oublie et affiche « Bring Obsidian to the front and try again ». La règle s'applique aux huit ouvertures de modales singletons et au dialogue portable.
- **Non-régression.** Test unitaire, et phase native `modal-focus` : `Modal.prototype.open` est neutralisé pour un appel, puis la commande suivante doit ouvrir le gestionnaire.
- **Scénario de recette.** Il attend explicitement le focus de la fenêtre et classe un échec `HOST:` comme une condition de l'hôte, sans relance silencieuse.
- **Risque utilisateur résiduel.** Faible. Un utilisateur qui invoque une commande a normalement la fenêtre au premier plan. Dans le cas contraire, il reçoit désormais un message clair, et une nouvelle tentative fonctionne.

## P2-3 — Installation simple par défaut

Le formulaire est découpé en trois fichiers : `install-form.tsx`, `template-summary.tsx` et `template-manager.tsx`.

- **Sans conflit.**
  - Visibles : le nom et la description du template, le résumé (types, relations, collections, capacités), le nom du Workspace, **Preview Workspace** et **Export JSON**.
  - Repliés par défaut : *Advanced options* (identifiant, dossier, clés Markdown) et *Template JSON*.
- **Avec conflit.** La section *Types that already exist* s'affiche directement, avec son choix et, pour une variante, son nom, son identifiant et son dossier. Les clés Markdown restent dans un repli.
- **Clavier.** **Entrée** dans le nom affiche l'aperçu et ne crée jamais. **Create Workspace** est un bouton distinct.
- Aucune possibilité de personnalisation n'a été retirée.

## P2-4 — Open Workspace

- Après la création, un encadré *Workspace created* propose **Open Workspace**.
- `openCreatedWorkspace` sélectionne le Workspace par une écriture distincte de l'installation (ADR-054), ferme la fenêtre, puis ouvre Collections, Story ou Inbox.
- Un échec de sélection affiche « The Workspace was created, but could not be opened… » et laisse la création visible (test d'interface).

## P2-5 — Retrait d'un template du catalogue

- **Remove from catalogue…** n'apparaît que pour les entrées personnelles et communautaires.
- La confirmation s'affiche avec le focus sur **Cancel**.
- `TemplateCatalog.prepareRemoval` relit le fichier et le compare au texte listé. Toute modification externe bloque le retrait.
- Le fichier passe par `fileManager.trashFile`, qui respecte le réglage de corbeille d'Obsidian. Une relecture vérifie ensuite sa disparition.
- Les Workspaces et les notes ne sont pas touchés (vérifié en natif).

## P2-6 — Variantes identifiables

- Une variante a par défaut le nom « Type — Template ».
- `EntityTypeRegistry.distinctLabel` ajoute l'identifiant quand deux types actifs portent le même libellé. Il est utilisé dans *Manage entity types*, le gestionnaire de Workspaces, l'éditeur de collections et le filtre de types d'Inbox.
- Aucun type existant n'est renommé et aucune note n'est réécrite.

## P2-7 — Séparation stricte des builds

- `src/build-edition.ts` compile le marqueur `thoughtcraft-edition:v2-pilot=…;portable-pilot=…` à partir des mêmes constantes que les verrous.
- `scripts/package-editions.mjs <milestone>` construit le pilote d'abord et l'édition standard en dernier. Il contrôle le marqueur dans chaque ZIP et dans le `main.js` laissé dans l'arbre.
- `install:dev` refuse un pilote sans `--allow-pilot`.
- `tests/m17r-build-separation.test.ts` rejoue « packaging M17R → installation standard » et lit les options dans le binaire installé.

## P2-8 — Maintenabilité ciblée

- `template-validation.ts` : assistants nommés (`requireKnownFields`, `requireText`, `requireIdentifier`, `requireList`, `validatePropertySchema`, `validateTemplateType`…) et listes de champs explicites.
- `template-installation.ts` : `canReuse`, `isFreeTypeId` et `bindingOverride` remplacent les conditions composées.
- `CollectionDefinition` passe dans `domain/workspace.ts` : le modèle durable ne dépend plus du format d'échange.
- `StoryCreateDialog` devient `EntityCreateDialog` (`ui/shared/`), avec l'option `storyWording`.
- Les classes CSS `tc-story-*` réutilisées par les collections sont conservées, pour ne pas risquer de régression visuelle dans les thèmes. C'est un choix assumé, sans redesign.

## P3 retenus

| # | Correction |
|---|---|
| P3-1 | Les libellés refusent les caractères de contrôle C0 et C1 ainsi que les contrôles bidirectionnels U+202A–U+202E et U+2066–U+2069. Les marques LRM et RLM, l'arabe, l'hébreu et le japonais restent acceptés. Les descriptions et introductions gardent retours à la ligne et tabulations. |
| P3-2 | `Thoughtcraft/templates` est réservé. Il est refusé dans les templates et pour un dossier de type créé ou modifié. Un dossier déjà enregistré reste lisible et n'est pas déplacé. |
| P3-3 | Formulaires avec Entrée vers l'aperçu (installation, *Save as template*). Les confirmations partagées et destructives ont le focus sur Annuler. L'éditeur de collections garde son brouillon après une erreur et lors d'une mise à jour externe, avec un avertissement et un bouton « Discard draft and reload ». Il ne se ferme qu'après une sauvegarde réussie. Échap ferme toujours la fenêtre, selon la convention d'Obsidian. Les brouillons concernés sont courts. |
| P3-4 | Ajout de 12 tests d'interface (jsdom et Testing Library) : sans conflit, avec conflit, variante, aperçu périmé, erreur de sauvegarde, échec d'ouverture, catalogue, avertissement natif, confirmation partagée, propriétés, confirmation périmée. |
| P3-5 | Le dossier de fixture historique est harmonisé en `.artifacts/m16r-historical-v8`. |
| P3-6 | Le SHA du code et l'empreinte des ZIP sont consignés dans [PERFORMANCE](PERFORMANCE.md) et [NATIVE-ACCEPTANCE](NATIVE-ACCEPTANCE.md). |

## Outillage et sécurité des recettes

- `scripts/obsidian-launch-guard.mjs` est appelé par le runner avant chaque lancement (ADR-058). `m16r-historical.sh` refuse de tourner dans un dossier Syncthing.
- `scripts/m17r-native.mjs` remplace le scénario M17B et ajoute les phases `modal-focus` et `portability`.
- `scripts/open-fixture.mjs` ouvre une fixture préparée avec un profil privé, pour la recette humaine.
- Le protocole de lancement est documenté dans `AGENTS.md`.
- La CI se trouve dans `.github/workflows/ci.yml`.
