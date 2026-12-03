# M17C — Revue indépendante de M17B

> **Suite donnée (M17R, 3 décembre 2026).** Le rapport ci-dessous est conservé tel que remis. P1-1 et P1-2 sont corrigés (PR #1), P2-1 à P2-8 et les P3 retenus sont traités, et P2-2 a une cause établie. Voir le [rapport M17R](../M17R/REPORT.md).

**3 décembre 2026 · Revue réalisée par Claude (Opus 5.5) sur demande du propriétaire.**

| | |
|---|---|
| Commit examiné | `f129371494fef294c80236d4c7c1ba2ab4417ca8`, branche `feat/m17b-template-foundations` |
| Base de comparaison | `148052cc5e6dd1921805d9e6f727a1ac8a8a7b6f` (61 fichiers, +3 441 / −221) |
| Branche de revue | `audit/m17c-independent-review`, partie de `f129371`. Seul `docs/milestones/M17C/` est ajouté : **aucun code produit modifié**. |

**Verdict général : favorable sous conditions.**

- Le moteur de templates est réellement générique.
- Les données sont protégées et le protocole de persistance est sain.
- Deux défauts P1, de correction locale, doivent être corrigés avant M18 :
  - la portabilité de *Save as template* ;
  - la visibilité des types partagés.
- La recette native a commencé (phase `templates` réussie dans les 4 modes). Les suites historiques et le budget M10 restent bloqués par l'absence de la fixture historique.

## 1. Méthode

1. **Lecture.** `AGENTS.md`, README, registre ADR (ADR-020 et ADR-048 à ADR-055), rapports M16R et ensemble de `docs/milestones/M17B/`.
2. **Revue ligne à ligne.** Domaine, application, catalogue, `main.ts` et interface des templates et collections.
3. **Rejeu.** `npm run check`, packaging et banc Node, dans un worktree propre. Le checkout `main` du propriétaire et ses modifications locales n'ont pas été touchés.
4. **Sondes.** 34 sondes Node isolées ([experiments/](experiments/)). Elles couvrent un sixième template inédit, 19 entrées hostiles, la portabilité, les types partagés et la concurrence.
5. **Recette native.** Trois passages de la phase `templates` dans Obsidian 1.15.1, sur fixtures neuves et isolées.

Chaque constat indique si sa preuve vient du code, d'une sonde ou d'Obsidian natif.

## 2. Verdicts par domaine

| # | Domaine | Verdict | Justification courte |
|---|---|---|---|
| 1 | Conformité M17A | **11 décisions sur 14 conformes, 3 partiellement** | Les décisions 3, 13 et 14 échouent pour une seule cause : l'exporteur (P1-1). [Détail](M17A-COMPLIANCE.md) |
| 2 | Qualité technique | **Bonne** | 626 sur 626 tests rejoués. Les tests vérifient de vrais protocoles, pas des façades. Un angle mort : l'aller-retour vers un coffre configuré différemment. |
| 3 | Généricité | **Réelle** | Le sixième template « Worldbuilding » fonctionne sans modifier le code. `story` est la seule capacité, en liste blanche. Collections indépendantes de Story au niveau des données. Le vocabulaire Story reste visible dans l'interface (P2-8). |
| 4 | Sécurité des données | **Favorable** | Aucun P0. L'installation ne touche aucune note : octets identiques en Node et en natif. 19 entrées hostiles rejetées. Aucune exécution de code. Les protections P0 et P1 M16R ne sont pas contournées. |
| 5 | Persistance | **Favorable, avec des limites documentées exactes** | File commune aux deux registres, plan recalculé à la confirmation, une seule écriture créative, publication après relecture. Pas de transaction multi-appareils, ce que M17B reconnaît. |
| 6 | Portabilité des templates | **À corriger** | L'export ne contient aucune donnée personnelle. En revanche, un template enregistré ne s'installe plus dès que l'Idea du coffre d'arrivée diffère (P1-1). |
| 7 | Maintenabilité | **Correcte, en deçà d'AGENTS.md par endroits** | Assistants nommés `id`, `text`, `list`, conditions composées non extraites, dialogue Story réutilisé pour le Core (P2-8). |
| 8 | Ergonomie | **À améliorer, non validée humainement** | Formulaire très technique, partage des types invisible, pas d'ouverture du Workspace créé, pas de suppression d'un template. Constats tirés du code et des passages natifs, sans test humain. |
| 9 | Validation native | **Partielle** | Phase `templates` réussie dans les 4 modes (passage 3). Script livré défectueux (P2-1). Un échec intermittent (P2-2). Historique et M10 non rejoués. |
| 10 | Corrections avant M18 | **P1-1, P1-2, P2-1, P2-7 et achèvement de M17R** | Voir [RECOMMENDATIONS](RECOMMENDATIONS.md). |

## 3. Constats principaux

Le détail se trouve dans [FINDINGS.md](FINDINGS.md).

- **P1-1 · Save as template n'est pas portable** (défaut confirmé par sonde).
  - L'exporteur écrit les types natifs comme des définitions complètes, alors que les templates officiels utilisent `useBuiltin`.
  - Dans un coffre dont le dossier de capture se termine autrement que par `Ideas`, ou dont l'Idea a une propriété en plus ou en moins, « Reuse » échoue et « Variant » est interdit. L'installation n'a plus aucune issue.
  - Correctif : exporter `{ id, useBuiltin: true }` pour les types natifs, et ajouter un test.
- **P1-2 · Les modifications d'un type partagé ne sont jamais signalées.** *Manage entity types* n'indique pas les autres Workspaces concernés. L'aperçu se contente d'écrire « Reuse ». C'est précisément le risque soulevé par le propriétaire.
- **P2 :**
  - sélecteur ambigu dans le script natif livré (4 échecs sur 4 tel quel) ;
  - échec intermittent de l'ouverture du gestionnaire (1 sur 8) ;
  - assistant trop technique ;
  - Workspace non ouvert après la création ;
  - pas de suppression d'un template local ;
  - variante au même libellé que l'original ;
  - build pilote laissé par le packaging ;
  - lisibilité.
- **P3 :** caractères bidi acceptés, dossier du catalogue utilisable comme dossier de type, Entrée et Échap, absence de tests d'interface, incohérences de nommage des fixtures.

## 4. Persistance : garanties réelles et non garanties

| Garanti, vérifié | Non garanti, et M17B le dit |
|---|---|
| Une seule écriture du fichier créatif (`data.json`, ou `project.json` en portable) pour les types et le Workspace | Atomicité entre appareils synchronisés |
| Plan recalculé dans la file commune. Toute modification entre l'aperçu et la confirmation bloque l'installation. | Si la relecture échoue, le disque peut être en avance sur l'interface. Il faut alors recharger le plugin. |
| Publication des instantanés seulement après la relecture vérifiée des octets | Durabilité du remplacement de fichier par l'hôte en cas d'arrêt brutal |
| Double clic et aperçus concurrents : une seule écriture | Verrou entre plusieurs fenêtres Obsidian sur le même coffre (seul le contrôle des octets existe) |
| Installation bloquée si l'index n'est pas prêt, si des notes sont illisibles ou si des définitions sont illisibles | — |
| Aucun type orphelin possible : les ajouts et le Workspace sont écrits ensemble | — |

Les quatre combinaisons historique/portable × V1/mixte sont couvertes en Node, sur de vrais fichiers, par M17B. M17C les couvre aussi nativement pour le parcours de création.

## 5. Portabilité : contenu de l'export

Sonde `GUARD exports structure only`, relecture de `template-export.ts` et du JSON produit. L'export contient seulement les éléments suivants :

- identité, nom, version ;
- description et introduction ;
- types : libellé, dossier, schéma ;
- relations et collections ;
- capacités.

Il ne contient **aucun** des éléments suivants :

- texte ou UUID de note ;
- position ou groupe Brainstorm, viewport ;
- préférence locale ou `activeWorkspaceId` ;
- chemin absolu ;
- journal de migration ;
- secret.

Un template est donc bien une structure de départ, et non une sauvegarde de projet. Le seul problème est l'export des types natifs (P1-1).

## 6. Préservation de l'existant

- Le diff touche Story à trois endroits seulement :
  - `queryStory` délègue à `queryCollection`, avec un comportement identique ;
  - la liste de cartes a été déplacée vers `ui/collections` ;
  - `StoryCreateDialog` est paramétré.
- Plot, les sections, les Plot Threads, les rangs et Brainstorm ne sont pas modifiés, hors l'ajout d'un onglet de navigation.
- Les 591 tests historiques passent.
- Aucune migration automatique n'a été ajoutée. Les champs Workspace ajoutés (`collections`, `template`, `introduction`) sont facultatifs. Les configurations v8 historique et v1 portable sont inchangées.
- Non rejoué nativement : les suites historiques M6 à M11 et le budget M10. Voir [NATIVE-READINESS](NATIVE-READINESS.md).

## 7. Incident pendant la revue

Pendant le préflight, une commande `obsidian --version` a démarré Obsidian avec le profil normal du propriétaire, pendant environ 2,5 minutes. Le coffre ouvert était une ancienne fixture, `~/thoughtcraft-recette-A9tca1`, dont les fichiers `.obsidian/*` ont été réécrits par Obsidian. **Le coffre personnel synchronisé n'a aucun fichier modifié.** Détail dans [NATIVE-READINESS §1](NATIVE-READINESS.md#incident-à-signaler).

## 8. Livrables

[FINDINGS](FINDINGS.md) · [M17A-COMPLIANCE](M17A-COMPLIANCE.md) · [TEST-RESULTS](TEST-RESULTS.md) · [NATIVE-READINESS](NATIVE-READINESS.md) · [RECOMMENDATIONS](RECOMMENDATIONS.md) · [HANDOFF](HANDOFF.md) · [sondes](experiments/m17c-probes.test.ts) · [preuves brutes](raw/)
