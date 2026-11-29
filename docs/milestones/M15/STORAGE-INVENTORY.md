# Inventaire des données persistantes

L’inventaire croise les fixtures historiques sous `tests/fixtures/m13a/`, les rapports M3–M11 et les lecteurs et writers au commit M14. La configuration historique v8 reste lisible. La migration du format des notes est indépendante.

| Champ ou famille | Apparition / lecture et écriture | Classement M15 | Conservation et dépendances |
|---|---|---|---|
| `entitiesFolder` | Capture historique. `settingsFromData`, réglages, `folderForEntity`, gestionnaire des types pour Idea. | **A · créatif** | Chemin relatif. Détermine aussi le parent des dossiers des autres types. Le modifier avec le nom du dossier Idea constitue une seule sauvegarde du projet portable. |
| `entityTypes[]` | Configuration v3. `EntityTypeRegistry` et gestionnaire de types. | **A · créatif** | IDs, libellés, dossiers, état natif ou retrait, propriétés ordonnées. Les notes réfèrent aux IDs. Les définitions illisibles restent enregistrées. Les types intégrés manquants sont renseignés selon les règles historiques. |
| `entityTypes[].properties[]` et `markdownKey` | Schémas v3 et correspondances natives M13B. | **A · créatif** | Clé et type stables, libellé, valeurs par défaut, options, limites et retraite. La correspondance Markdown suit la définition. Les valeurs explicites et `tc_schema_keys` restent dans les notes. |
| `workspaces[]` | v4. `migrateWorkspaces`, `WorkspaceRegistry`. | **A · créatif** | Identité, libellé, description, état, IDs de types activés et expériences. Story reste facultatif, avec défaut désactivé pour les anciens Workspaces sans expérience déclarée. |
| `workspaces[].relationTypes[]` | v4. `WorkspaceRegistry` et `RelationTypeRegistry`. | **A · créatif** | Identité dans le Workspace, libellé, retraite et contraintes de types. Le fait qu’une note source pointe vers un UUID reste porté par la note. |
| `boards[]` | v5, groupes en v6. `WorkspaceBoardStore`. | **A · créatif** | Workspace, positions par UUID, viewport, groupes et membres. Les positions d’UUID absents restent dormantes. Une suppression confirmée conserve le comportement P0. Les champs étrangers des objets conservés survivent aux sauvegardes. |
| `activeWorkspaceId` | v4. `WorkspaceRegistry`, sélecteurs. | **B · préférence** | Dernier contexte de l’installation. Si absent, retiré ou non reconnu, repli de sélection sur Default. Cette règle ne réattribue aucune note. |
| `defaultWorkspace` | Champ de capture pré-v4. `migrateWorkspaces` pour l’inférence historique, réglages pour compatibilité. | **D · historique** | Reste dans `data.json`. L’ancien choix est matérialisé dans les Workspaces et le contexte sélectionné selon le code de migration historique. La copie portable s’interprète sans ce champ. |
| `configVersion` | v3 à v8 et registre de compatibilité. | **B · technique** | v8 reste le format monofichier normalisé. v9 identifie une installation liée à un projet. Les versions inconnues sont bloquées. |
| `portableProject` | Ajout M15. | **B · technique** | Chemin et UUID du document actif. Aucun tableau, type ou Workspace n’est copié dans ce pointeur. |
| Champs étrangers au niveau racine | Exemples `user_setting` v7/v8 et `user_unknown` v8. | **D · inconnu** | Conservés dans `data.json` et dans la sauvegarde originale. Leur rôle et leur portabilité ne sont pas présumés. Les extensions imbriquées suivent leur définition ou géométrie existante. |
| Table d’index, revendications UUID, index inverse, caches de projections | `EntityIndex`, dépôt de notes, projections de vues. | **C · dérivé** | En mémoire, reconstruits. Aucun champ de configuration ajouté pour ces données. |
| Métadonnées et contenu des notes | V1 `bs_*`, V2 `tc_*` et champs natifs, Markdown. | **Hors data.json** | UUID, rangs, relations et valeurs restent inchangés pendant la migration de configuration. Les liens projetés restent dérivés. |

## Versions historiques

Avant v3, les réglages de capture sans version sont acceptés. v3 ajoute les types et schémas. v4 définit les Workspaces et vocabulaires, v5 les boards, v6 les groupes, v7 l’état Story, v8 les sections de Plot. L’intégration des notes V2 a conservé la configuration v8. Les parcours M15 testent les fichiers authentiques v3 et v7, les fixtures v8 M7/v8 et M11, ainsi qu’une configuration mixte V1/V2 avec correspondance native et champs étrangers.

Une liste illisible ou une propriété non sûre bloque la migration. Les définitions individuelles rejetées par les registres restent dans leur liste et dans la sauvegarde. Une valeur invalide n’est pas remplacée silencieusement pendant le basculement. Les transformations historiques comprises restent traçables dans le plan et dans l’original intégral.

[Rapports v3](../../m3-validation.md) · [v4](../../m4-validation.md) · [v5](../../m5-validation.md) · [v6](../../m6-validation.md) · [v7](../../m7-validation.md) · [v8](../../m8-validation.md) · [Contrat V2](../M13B/DATA-MODEL-V2.md)
