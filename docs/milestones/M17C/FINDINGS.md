# M17C — Constats

Commit examiné : `f129371494fef294c80236d4c7c1ba2ab4417ca8` (`feat/m17b-template-foundations`), base `148052c`.
Les numéros de ligne renvoient à ce commit. Les sondes citées se trouvent dans [experiments/m17c-probes.test.ts](experiments/m17c-probes.test.ts).

Légende de nature : **Défaut confirmé** (reproduit), **Risque potentiel** (lecture du code, non reproduit), **Limitation acceptée** (documentée par M17B), **Suggestion**.
Origine de la preuve : *code*, *sonde Node*, *Obsidian natif*.

Aucun constat P0 : aucune corruption, perte de note ou vulnérabilité grave n'a été trouvée.

---

## P1-1 — Un template enregistré depuis un Workspace n'est pas portable dès que le type Idea diffère

- **Nature.** Défaut confirmé. Preuve par sonde Node, sur le vrai code d'installation.
- **Fichiers.** [`src/application/template-export.ts:33-55`](../../../src/application/template-export.ts) ; [`src/application/template-installation.ts:149-186`](../../../src/application/template-installation.ts).
- **Comportement observé.** *Save as template* exporte **tous** les types, y compris les types natifs (`idea`, `scene`…), comme des définitions complètes (`label`, `folderName`, `properties`). Il n'utilise jamais `{ "id": "idea", "useBuiltin": true }`, que les templates officiels utilisent pourtant. À l'installation dans un autre coffre :
  - « Reuse » exige un dossier et un schéma identiques (`sameDefinition`). Il échoue si le dossier d'Idea diffère ou si Idea a une propriété en plus ou en moins.
  - « Create independent variant » est refusé, parce que `idea` est protégé (ligne 176) et que tout ID natif est réservé (ligne 181).
  - Il n'existe donc **aucun chemin** pour installer le template.
- **Pourquoi c'est fréquent.** Le dossier d'Idea suit le dernier segment du dossier de capture (`src/main.ts:535-548`). Un utilisateur qui a choisi `Notes/Inbox` comme dossier de capture a donc une Idea rangée dans `Inbox`. Ajouter une propriété à Idea via *Manage entity types* produit le même blocage.
- **Comportement attendu.** Les décisions M17A 3, 13 et 14 prévoient d'enregistrer un Workspace, de l'exporter et de l'importer ailleurs. Un Workspace ordinaire doit pouvoir être réinstallé dans un coffre dont la capture est configurée différemment.
- **Reproduction minimale.** Sondes `DEFECT an exported template cannot be installed where the Idea folder differs` et `DEFECT adding one property to Idea in the source vault…`. Le même template officiel s'installe sans problème dans ce coffre (`GUARD … uses useBuiltin`), ce qui isole la cause dans l'exporteur.
- **Conséquences.** Le partage échoue pour une partie importante des utilisateurs, avec le message « the existing definition cannot be reused » et aucune issue. Aucune donnée n'est perdue. Les Workspaces Story exportés sont aussi concernés, car ils contiennent six types natifs.
- **Écart avec M17B.** [OPEN-ISSUES M17B](../M17B/OPEN-ISSUES.md) mentionne seulement les types natifs *personnalisés*. Le cas d'une Idea non modifiée, mais rangée dans un autre dossier, n'est pas identifié. Aucun test ne le couvre : le test d'export réinstalle dans un coffre aux réglages par défaut (`tests/m17b-templates.test.ts:411-440`).
- **Correction proposée (petite et locale).** Dans `templateFromWorkspace`, exporter chaque type natif sous la forme `{ id, useBuiltin: true }`. Si le schéma natif de la source a été personnalisé, afficher un avertissement dans l'aperçu (« les propriétés ajoutées à Idea ne sont pas incluses »). Ajouter un test d'aller-retour vers un coffre dont le dossier d'Idea diffère. Le format JSON v1 ne change pas.
- **Confiance.** Élevée.

## P1-2 — Une modification d'un type partagé n'indique jamais les autres Workspaces touchés

- **Nature.** Défaut confirmé d'ergonomie et de garde-fou. Preuve par le code, et par sonde pour la propagation. Non observé dans Obsidian.
- **Fichiers.** [`src/ui/types/type-manager-modal.tsx`](../../../src/ui/types/type-manager-modal.tsx) (500 lignes, aucune référence aux Workspaces) ; [`src/ui/templates/template-manager.tsx:414`](../../../src/ui/templates/template-manager.tsx).
- **Comportement observé.** Après « Reuse », deux Workspaces partagent la même définition globale. *Manage entity types* modifie le libellé, le dossier et les propriétés sans indiquer combien de Workspaces utilisent le type, ni lesquels. L'aperçu d'installation affiche seulement « Reuse: Item (item) ». Seule la documentation ([TEMPLATE-LIFECYCLE](../M17B/TEMPLATE-LIFECYCLE.md)) l'explique.
- **Comportement attendu.** C'est le risque explicitement désigné par le propriétaire : une modification partagée ne doit pas pouvoir être confondue avec une modification locale.
- **Reproduction.** Sonde `OBSERVATION a reused type edited for one Workspace changes the other one`.
- **Conséquences.** Changer le dossier ou une propriété d'un type partagé modifie silencieusement le comportement d'un autre projet. Le changement de dossier concerne les nouvelles notes. Les propriétés changent l'affichage et les valeurs par défaut. Aucune note existante n'est réécrite.
- **Correction proposée.**
  1. Dans *Manage entity types*, afficher « Utilisé par : A, B ».
  2. Quand le type est actif dans plus d'un Workspace, demander une confirmation avant d'enregistrer, en nommant ces Workspaces.
  3. Dans l'aperçu d'installation, remplacer « Reuse » par « Shared with: … ».

  Le calcul se fait à partir de `WorkspaceRegistry.getAll()` et ne demande aucun nouveau modèle.
- **Confiance.** Élevée.

---

## P2-1 — Le scénario natif automatisé livré ne pouvait pas réussir

- **Nature.** Défaut confirmé d'**outillage** (pas du produit). Preuve dans Obsidian natif.
- **Fichier.** [`scripts/m17b-native.mjs:81,84`](https://github.com/Ayota-Daniel/thought-craft/blob/f129371494fef294c80236d4c7c1ba2ab4417ca8/scripts/m17b-native.mjs).
- **Observé.** `getByRole('button', { name: /M17B Test Item/ })` correspond à la fois à la carte et au bouton « Actions for M17B Test Item ». Playwright échoue en mode strict, dans les 4 modes (premier passage, `raw/native/run1-Hjw6DO-report.json`). Les étapes précédentes, création du Workspace comprise, ont réussi.
- **Correction.** Ancrer l'expression : `/^M17B Test Item/`. Correctif appliqué **temporairement et localement** pour les passages 2 et 3, puis retiré. Le patch est consigné dans [experiments/m17b-native-locator.patch](experiments/m17b-native-locator.patch). Il n'est pas committé dans le script de Codex.
- **Confiance.** Élevée.

## P2-2 — Le gestionnaire de templates ne s'est pas ouvert une fois en natif

- **Nature.** Risque potentiel (intermittent). Preuve dans Obsidian natif.
- **Observé.** Au passage 2, en historique V1, `Choose template` est resté introuvable pendant 8 s après `executeCommandById('thought-craft:manage-templates')`. La capture d'écran ne montre aucune fenêtre modale (`raw/native/run2-historical-v1-failed.png`). Le même mode a réussi cette étape aux passages 1 et 3. Bilan : 7 réussites sur 8 ouvertures.
- **Hypothèses non tranchées.** La commande est peut-être exécutée pendant que les feuilles Inbox et Brainstorm se montent. Il peut aussi s'agir d'une course dans le script, qui n'attend pas la fenêtre. Rien dans `openTemplates` (`src/main.ts:566`) n'explique un refus silencieux, hors un `templateManager` resté défini.
- **Suite proposée.** Relancer la phase `templates` au moins cinq fois. Si l'échec se reproduit, journaliser l'appel à `openTemplates`.
- **Confiance.** Moyenne.

## P2-3 — Le parcours d'installation expose trop de champs techniques

- **Nature.** Suggestion étayée (code). Pas de test humain.
- **Fichier.** `src/ui/templates/template-manager.tsx:319-406, 425-429`.
- **Observé.** Pour un template sans aucun conflit, le formulaire affiche pour chaque nouveau type un champ ID, un champ Folder et un champ « Markdown key » par propriété. Pour Game Design, cela fait une quinzaine de champs. L'aperçu propose aussi le JSON brut. Ces champs ne sont nécessaires qu'en cas de conflit.
- **Proposition.** Afficher seulement le nom du Workspace et l'aperçu. Regrouper ID, dossier et clés sous « Options avancées » ou sous les types en conflit. Conserver le JSON brut dans un `<details>` fermé.

## P2-4 — Après la création, l'utilisateur doit trouver seul son Workspace

- **Nature.** Suggestion (code, et observation lors du passage natif).
- **Observé.** `create()` affiche une notification et laisse la fenêtre ouverte. Le nouveau Workspace n'est pas sélectionné, ce qui est un choix volontaire pour n'écrire qu'un seul fichier. L'utilisateur doit fermer la fenêtre, ouvrir un sélecteur et choisir le Workspace.
- **Proposition.** Ajouter un bouton « Open workspace » après la réussite. Il déclenche ensuite `setActive`, comme action séparée, ce qui respecte l'ADR-054.

## P2-5 — Impossible de retirer un template local depuis le plugin

- **Nature.** Limitation acceptée, avec un coût sous-estimé (code).
- **Observé.** La documentation dit que « les fichiers locaux peuvent être retirés hors du plugin ». Or l'explorateur d'Obsidian masque les `.json` par défaut. Il faut un gestionnaire de fichiers externe.
- **Proposition.** Ajouter « Remove from catalogue » avec confirmation, en passant par la corbeille du coffre.

## P2-6 — Une variante peut porter le même libellé que l'original

- **Nature.** Défaut confirmé de faible gravité (sonde `OBSERVATION a variant may carry the same label…`).
- **Observé.** Une variante `v2-item` reste libellée « Item ». Les sélecteurs de type et les collections affichent alors deux « Item » impossibles à distinguer.
- **Proposition.** Proposer par défaut « Item (Nom du template) », ou avertir quand un libellé est déjà utilisé.

## P2-7 — Le packaging laisse un build pilote que `install:dev` peut copier

- **Nature.** Risque potentiel (lecture de scripts).
- **Fichiers.** `scripts/package-m17b.mjs:12-27` construit en dernier l'édition *pilot* (`THOUGHTCRAFT_M13B_PILOT=1`, `THOUGHTCRAFT_M15_PILOT=1`). `scripts/install-dev.mjs:17-19` copie `main.js` sans reconstruire.
- **Scénario.** Lancer `node scripts/package-m17b.mjs`, puis `npm run install:dev -- <coffre>`. Le coffre reçoit les pilotes V2 et portable activés, ce qui contredit la restriction de ne pas activer ces fonctions en usage ordinaire. Le scénario reste improbable si l'on suit le README, car `npm run check` reconstruit d'abord le build standard.
- **Proposition.** Reconstruire l'édition standard à la fin de `package-m17b.mjs`, ou faire construire `install:dev` lui-même.

## P2-8 — Lisibilité en deçà des règles AGENTS.md dans le cœur des templates

- **Nature.** Suggestion de maintenabilité ciblée.
- **Constats.**
  - `template-validation.ts:17-47` : les assistants s'appellent `id`, `text`, `list`, `fields` et `schema`. Les champs autorisés sont passés sous forme de chaîne séparée par des espaces (`'key label type retired …'`). Les noms ne disent pas ce qui est vérifié.
  - `template-installation.ts:159-186` : deux conditions composées de 4 à 6 termes ne sont pas extraites dans des fonctions nommées, par exemple `canReuse(existing, source)` et `isFreeNewTypeId(id)`.
  - Le chemin générique de création des collections réutilise `StoryCreateDialog` avec un drapeau `narrative=false` (`story-create-dialog.ts:18`). Les collections réutilisent aussi 12 classes CSS `tc-story-*`. Le vocabulaire Story fuit ainsi dans le Core.
  - `domain/workspace.ts` importe `CollectionDefinition` depuis `domain/template` : le modèle durable dépend du format d'échange.
- **Proposition.** Faire ces renommages locaux et ces extractions lors du correctif P1-1. Par exemple, renommer `StoryCreateDialog` en `EntityCreateDialog`. Aucun refactoring global.

---

## P3 — Suggestions facultatives

| # | Constat | Fichier | Proposition |
|---|---|---|---|
| P3-1 | Les caractères de contrôle bidirectionnels (U+202E…) sont acceptés dans les noms et libellés. Un template partagé peut ainsi afficher un nom trompeur. Sonde `OBSERVATION accepts bidirectional…`. | `template-validation.ts:25-31` | Refuser les caractères de contrôle et les surcharges bidi dans `text()`. |
| P3-2 | Un dossier de type peut pointer vers `Thoughtcraft/templates/community`. C'est sans danger, car le catalogue ne lit que `template-*.json`, mais c'est déroutant. | `templateFolder` | Réserver le préfixe `Thoughtcraft/templates`. |
| P3-3 | Les fenêtres des templates n'ont pas de `<form>`. Entrée ne valide ni l'aperçu ni l'enregistrement, et Échap ferme la fenêtre en perdant le brouillon. Dans l'éditeur de collections, `key={JSON.stringify(workspace)}` efface le brouillon à chaque modification du Workspace venue d'ailleurs. | `template-manager.tsx`, `workspace-manager-modal.tsx` | Utiliser un `<form>` avec `bindFormEnter`, comme les autres dialogues. |
| P3-4 | Aucun test ne rend `TemplateManager`, `CollectionEditor` ni `CollectionsApp`. Seul un rendu SSR de `EntityCollection` est mesuré par le banc. | `tests/` | Ajouter un test de rendu minimal : aperçu sans conflit, et conflit non résolu. |
| P3-5 | Le nom du dossier de fixture n'est pas le même partout : `.artifacts/m16r-historical-v8` (guide M17B et script) contre `.artifacts/m16-historical-v8` (guide M16). | docs | Harmoniser. |
| P3-6 | Le JSONL du banc M17B porte la révision parente en en-tête. C'est documenté, mais trompeur hors contexte. | `M17B/raw/m17b-vault.jsonl` | Enregistrer le SHA du binaire mesuré. |

## Garanties vérifiées (aucune action requise)

Ces protections ont été vérifiées par sonde ou par lecture du code. Elles tiennent.

- **Rejet avant toute écriture.**
  - JSON malformé, clé dupliquée, `formatVersion` inconnu, champ inattendu.
  - `__proto__` à la racine ou dans une propriété, `constructor` comme ID. Aucune pollution de prototype n'a été observée.
  - Capacité indisponible, ID de relation universelle, référence manquante.
  - Clés Markdown réservées (`tc_*`, `tags`).
  - Chemins absolus, `..`, `.obsidian`, lecteur Windows.
  - Fichier de plus de 256 Kio, définition personnalisée d'un ID natif.
- **Aucune exécution de code.** Les libellés restent du texte : rendu React ou `setText`, et aucun `innerHTML` ni `eval` dans `src/`.
- **Confirmation d'installation.**
  - Un double clic ne produit qu'une seule écriture.
  - Deux aperçus concurrents ne peuvent pas aboutir tous les deux.
  - L'aperçu est détaché de l'objet source.
  - Rien n'est publié avant la sauvegarde. Une relecture divergente laisse les deux instantanés inchangés (test M17B).
- **Catalogue.**
  - Il est séparé de l'installation.
  - Les ID officiels ne peuvent pas être masqués.
  - Une mise à jour exige une version supérieure.
  - Un fichier modifié entre l'aperçu et la confirmation bloque l'écriture.
- **Installation et notes.**
  - L'installation ne lit ni ne modifie aucune note : octets identiques dans les 4 modes en Node, et en natif aux passages 2 et 3.
  - Les ID de Workspace ou de type déjà revendiqués par des notes bloquent l'installation.
  - Les UUID ambigus restent exclus des collections (`EntityIndex.getAll`).
  - L'installation attend la fin de l'indexation et l'absence d'échec de lecture (`main.ts:142-146`).
