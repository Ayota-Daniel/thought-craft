# M17C — Conformité aux décisions M17A

> **État après M17R.** Les décisions 3, 13 et 14 sont conformes : P1-1 est corrigé, l'aller-retour entre deux coffres est vérifié en natif et le retrait du catalogue est disponible. Voir le [rapport M17R](../M17R/REPORT.md).

Commit `f129371`. Preuves : C = code, S = sonde Node M17C, T = test M17B existant, N = Obsidian natif (passages M17C).

| # | Décision validée | Verdict | Preuve et remarque |
|---|---|---|---|
| 1 | Templates facultatifs | **Conforme** | C : le gestionnaire de Workspaces garde **+ Create workspace**. Les templates passent par un bouton séparé. |
| 2 | Workspace vide toujours possible | **Conforme** | C, T (`keeps empty Workspaces…`). La capture sans configuration reste intacte : Inbox, Idea et Workspace par défaut. |
| 3 | Créer et partager sans programmation | **Partiellement conforme** | S : la création et le partage ne demandent pas de code. En revanche, un template enregistré depuis un Workspace ne s'installe pas dans un coffre dont le type Idea diffère ([P1-1](FINDINGS.md#p1-1--un-template-enregistré-depuis-un-workspace-nest-pas-portable-dès-que-le-type-idea-diffère)). |
| 4 | Types globaux partagés ou variantes indépendantes | **Conforme sur le moteur, insuffisant pour l'utilisateur** | S, T : la réutilisation et les variantes fonctionnent, avec remappage des relations et des collections. Le partage n'est pas rendu visible ([P1-2](FINDINGS.md#p1-2--une-modification-dun-type-partagé-nindique-jamais-les-autres-workspaces-touchés)). Une variante peut garder le même libellé que l'original (P2-6). |
| 5 | Résolution explicite des conflits | **Conforme** | C : `template-installation.ts:171-174`. Aucun choix par défaut n'est appliqué quand l'ID existe déjà. |
| 6 | Aucun écrasement automatique des schémas | **Conforme** | C : l'installation ajoute des définitions et ne modifie jamais une définition existante (`[...previousTypes, ...additions]`). |
| 7 | Workspaces autonomes après création | **Conforme** | C : le Workspace reçoit une copie effective. Seul `template: {id, version}` reste comme provenance. |
| 8 | Pas de mise à jour automatique depuis le template | **Conforme** | T (`requires version advancement and leaves installed Workspaces unchanged`). |
| 9 | JSON déclaratif, portable, versionné | **Conforme** | C : `formatVersion` et `version` sont distincts, avec un ID stable et une provenance facultative. La limite de portabilité réelle est décrite au n° 3. |
| 10 | Aucune exécution de code arbitraire | **Conforme** | S : 19 entrées hostiles rejetées. C : aucun `eval`, `Function` ni `innerHTML`. La capacité `story` est une liste blanche qui appelle du code déjà livré. |
| 11 | Collections génériques configurables | **Conforme** | S : sixième template « Worldbuilding » sans modification du code. N : collection Items, création par Entrée, recherche et pagination dans les 4 modes. Une collection ne peut porter qu'un seul type (ADR-055, limitation acceptée). |
| 12 | Story et Workspaces existants préservés | **Conforme dans le périmètre testé** | T : 591 tests historiques verts, 626 au total. Les suites natives historiques et M10 **n'ont pas été rejouées** (fixture absente, voir [NATIVE-READINESS](NATIVE-READINESS.md)). |
| 13 | Enregistrer un Workspace comme template | **Partiellement conforme** | Fonctionnel, mais l'export des types natifs casse la réinstallation (P1-1). |
| 14 | Import et export de templates | **Partiellement conforme** | L'import, la validation et l'export JSON fonctionnent en Node. Le téléchargement n'a pas été vérifié en natif. Il n'existe pas de suppression d'un template depuis le plugin (P2-5). |

**Synthèse.** Onze décisions sont conformes. Trois sont partiellement conformes (3, 13, 14), et pour une même cause : l'exporteur écrit les types natifs comme des définitions complètes. La correction est locale et ne touche pas le format.
