# M12B — Vérification des zones protégées

Référence : `ff23a7a` (baseline 16a577d + patch des 10 modifications locales,
commit 7f72c71, + rapports M12A). Toutes les commandes ci-dessous se lancent depuis
la racine du dépôt.

## 1. Zones protégées : aucun changement

```
$ git diff --stat ff23a7a -- src/domain src/application src/infrastructure \
    src/settings/workspace-migration.ts \
    manifest.json versions.json package.json package-lock.json \
    esbuild.config.mjs tsconfig.json
(sortie vide)
```

Vérification M12C sur les commits ff23a7a et b6230b6. settings.ts et shared/note-path.ts ont bien un diff. Pour chacun, appliquer Prettier au fichier de la baseline reproduit exactement le fichier du redesign. La commande ci-dessus couvre les fichiers restés identiques.

Aucun changement de : logique métier, cas d'usage, dépôts, écriture des notes,
UUID, formats de persistance, modèle de données, migrations, clés Markdown,
préfixes `bs_`, structure de `data.json`, indexation, relations dirigées,
sémantique des Workspaces, ordre narratif du Plot, garanties de suppression et
de récupération, validation des propriétés, contrôles d'identité.

Aucun identifiant de plugin, de commande ou de vue n'a changé
(`thought-craft`, `thought-craft-inbox`, etc.). Le nom du manifeste reste
« Thought Craft » (voir DEFERRED-FEATURES n° 18).

## 2. src/main.ts : trois lignes, justifiées

`src/main.ts` est classé « protégé » par REDESIGN-BOUNDARIES. Le diff complet :

```diff
diff --git a/src/main.ts b/src/main.ts
index 89aaa26..482e125 100644
--- a/src/main.ts
+++ b/src/main.ts
@@ -210,6 +210,7 @@ export default class ThoughtCraftPlugin extends Plugin {
             void this.showInbox();
           },
           manageWorkspaces: () => this.openWorkspaceManager(),
+          capture: () => this.openCapture(),
         },
       );
       this.register(() => view.disposeBoard());
@@ -234,6 +235,7 @@ export default class ThoughtCraftPlugin extends Plugin {
             void this.showBrainstorm();
           },
           manageWorkspaces: () => this.openWorkspaceManager(),
+          capture: () => this.openCapture(),
           manageTypes: (id) => this.openTypeManager(id),
           open: (id, origin) => {
             void this.openEntityFocus(id, origin);
@@ -325,7 +327,7 @@ export default class ThoughtCraftPlugin extends Plugin {
         void this.showInbox();
       },
     });
-    this.addRibbonIcon('inbox', 'Thought Craft inbox', () => {
+    this.addRibbonIcon('inbox', 'Thoughtcraft inbox', () => {
       void this.showInbox();
     });
     this.addSettingTab(new ThoughtCraftSettingsTab(this.app, this));
```

| Changement | Pourquoi c'est indispensable | Risque |
|---|---|---|
| `capture: () => this.openCapture()` dans les commandes Brainstorm | La barre commune doit offrir Capture dans chaque vue ; Brainstorm n'avait pas accès à la commande. | Aucun : appelle la commande existante, qui garde ses propres gardes (Idea activé, modale unique). |
| idem dans les commandes Story | même raison | aucun |
| libellé du ruban « Thoughtcraft inbox » | nom du produit côté interface | libellé seulement ; l'icône, l'action et l'ID ne changent pas |

Le nettoyage du board (`src/main.ts:90`, cause du P0) n'est pas touché.

## 3. Fichiers modifiés hors zones protégées

```
 scripts/redesign-screenshots.mjs         |  503 ++++++++++++++
 scripts/smoke-m6-5.mjs                   |    4 +-
 scripts/smoke-m6-6.mjs                   |    4 +-
 scripts/smoke-m6.mjs                     |    4 +-
 src/main.ts                              |    4 +-
 src/settings/settings-tab.ts             |   60 +-
 src/settings/settings.ts                 |   25 +-
 src/shared/note-path.ts                  |   30 +-
 src/styles.css                           | 1075 +++++++++++++++++++++++++++++-
 src/ui/brainstorm/board-services.ts      |    3 +
 src/ui/brainstorm/brainstorm-app.tsx     |   31 +-
 src/ui/brainstorm/brainstorm-context.tsx |    4 +-
 src/ui/brainstorm/brainstorm-toolbar.tsx |    4 +-
 src/ui/brainstorm/brainstorm-view.tsx    |    9 +-
 src/ui/brainstorm/entity-node.tsx        |    9 +-
 src/ui/capture/quick-capture-modal.ts    |   90 ++-
 src/ui/focus/focus-view.tsx              |   49 +-
 src/ui/focus/property-inspector.tsx      |   34 +-
 src/ui/focus/relationships.tsx           |   19 +-
 src/ui/guide/guide-content.ts            |    8 +-
 src/ui/inbox/inbox-groups.ts             |   86 +++
 src/ui/inbox/inbox-row.tsx               |   44 +-
 src/ui/inbox/inbox-view.tsx              |    2 +-
 src/ui/inbox/inbox.tsx                   |  299 ++++++---
 src/ui/plot/plot-board.tsx               |   50 ++
 src/ui/plot/plot-loom.ts                 |   99 +++
 src/ui/plot/plot-scene-card.tsx          |   47 +-
 src/ui/plot/plot-section.tsx             |   14 +-
 src/ui/plot/plot-thread-panel.tsx        |   25 +-
 src/ui/shared/design-tokens.css          |  103 +++
 src/ui/shared/icon.tsx                   |   22 +
 src/ui/shared/type-presentation.ts       |   80 +++
 src/ui/shared/type-tile.tsx              |   21 +
 src/ui/shared/view-bar.tsx               |   83 +++
 src/ui/shared/workspace-tabs.tsx         |   12 +-
 src/ui/story/story-app.tsx               |  185 ++---
 src/ui/story/story-card.tsx              |   84 +++
 src/ui/story/story-collection.tsx        |   19 +-
 src/ui/story/story-navigation.tsx        |    9 +
 src/ui/story/story-overview.tsx          |   27 +-
 src/ui/story/story-view.tsx              |    2 +-
 src/ui/workspaces/workspace-switcher.tsx |   42 +-
 styles.css                               |    2 +-
 tests/redesign-presentation.test.ts      |  128 ++++
 44 files changed, 3066 insertions(+), 388 deletions(-)
```

Classement :

- **Présentation** (`src/ui/**`, `src/styles.css`, `src/settings/settings-tab.ts`,
  `src/ui/shared/design-tokens.css`) : composants React, CSS, libellés.
- **Orchestration UI limitée** : `board-services.ts` et `brainstorm-view.tsx`
  ajoutent `showGuide` et `capture` aux commandes du board (pas d'écriture).
- **Généré** : `styles.css` à la racine (sortie esbuild, suivi par Git comme avant).
  `main.js` reste ignoré par Git.
- **Tests** : `tests/redesign-presentation.test.ts` (nouveau) ; trois scripts de
  recette mis à jour pour le libellé renommé (voir VALIDATION.md).
- **Outil** : `scripts/redesign-screenshots.mjs` (captures et preuve de non-écriture).

## 4. Défauts connus

| Défaut | Statut M12B |
|---|---|
| P0 perte de disposition Brainstorm | Non modifié, non masqué. Repro toujours active (voir VALIDATION.md §4). |
| P1 UUID dupliqués | Non modifié. Aucune régénération ni déduplication. |
| P2 performance d'index | Non optimisé. Le redesign ajoute un coût de rendu mesuré (VALIDATION.md §3). |
