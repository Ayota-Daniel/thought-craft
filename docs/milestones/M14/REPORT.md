# Thoughtcraft — M14 Performance and Architecture

**Intégration technique terminée. Recette native en attente.**

La référence `feat/m13b-data-model-v2-integration` à `af23deb4edf3655791b490bbc2122af2d12f5af5` a été restaurée depuis son bundle et contrôlée contre le manifeste et les ancêtres M13A, M12D, M12C et les dix modifications historiques. Le build, le typecheck, le lint, les **552 tests sur 24 fichiers** et le packaging de référence ont été reproduits. La livraison se trouve sur `feat/m14-performance-architecture`. Le manifeste externe identifie le commit final. Le commit mesuré est `93e2890`.

À **25 000 notes mixtes**, le scan médian passe de **3,067 s à 0,613 s** avec **25 000 lectures** dans les deux versions, et de **5 001 à 1 notification**. La recherche des relations entrantes passe de **578 à 1,25 µs**. La projection des Plot Threads passe de **413 à 3,28 ms**. Les tables ID/chemin sont conservées. Le seul index principal ajouté relie les UUID cibles aux chemins sources et se reconstruit sans données supplémentaires sur disque. Les contrats V1/V2, Brainstorm, Story et la migration pilote restent applicables.

Le petit coffre reste dans le même ordre de grandeur, entre une baisse de 0,49 ms et une hausse de 0,74 ms sur le temps médian de reconstruction. À 25 000 notes, le tas retenu estimé passe de 15,05 à 15,50 Mio. Certaines micro-mesures sont moins favorables, notamment l’accès UUID et la projection Brainstorm. Le premier accès à l’instantané Inbox historique prend en charge le tri différé. Les rendus et les seuils natifs demandent une mesure séparée.

Les lectures directes restent la référence pour l’inventaire. MetadataCache demeure utilisé pour la résolution des WikiLinks. La publication de liens dérivés et l’activation V2 sur un coffre réel restent hors scope. Le registre initial conserve ses 40 identifiants et son import original. La vérification a ajouté des références, corrigé les affirmations trop larges et complété deux décisions historiques. Les ADR-043 à ADR-047 consignent les choix M14. `AGENTS.md` rend la tenue du registre permanente.

## Validation des protections

| Protection | Preuve |
|---|---|
| P0 · position, appartenance, groupe et viewport | Tests M12D/M13B conservés. Un scan interrompu ne déclenche pas de sauvegarde de nettoyage. |
| P1 · identité absente, dupliquée ou contradictoire | Tests mixtes V1/V2 et revendications multiples. Les recherches inverses écartent la source ambiguë et la récupération rétablit la projection. |
| Opérations concurrentes et fichiers illisibles | Tests de lecture retardée, de renommage pendant lecture et d’édition V2 sous concurrence. Gardes d’identité et vérification du YAML maintenues. |
| Intégrité de l’ordre et des relations | Rang conservé et appartenance bidirectionnelle dédupliquée. Cibles orphelines conservées sur la source. |
| Écriture et récupération | Scénarios existants de faute d’écriture et de sauvegarde. Le pilote M11 sur disque conserve l’application, le rejeu sans écriture et la restauration intégrale des empreintes. |

**557 tests sur 25 fichiers**, typecheck, build, lint et packaging. Le préflight Obsidian 1.14.5 s’arrête dans Electron avec `ProcessSingleton — socket() EPERM`. Aucune nouvelle mesure UI native. Le seuil M10 de huit secondes est conservé et les autres scénarios natifs n’ont pas été relancés dans le même environnement.

| Décision | Verdict |
|---|---|
| Poursuite fonctionnelle | Oui sur branche dédiée, à partir des contrats testés. |
| Fusion sur `main` | À différer jusqu’à une recette native et une décision du propriétaire. |
| Activation V2 sur coffre réel | À différer jusqu’à la validation native décrite en M13B. |
| Publication publique | À différer. |

[Comparaison et données brutes](PERFORMANCE.md) · [Cartographie et garanties](INDEX.md) · [Registre](../../architecture/ARCHITECTURE-DECISIONS.md) · [Vérification de référence](raw/m13b-check.txt) · [Vérification M14](raw/check.txt) · [Pilote M11](raw/pilot-lifecycle.txt) · [Préflight natif](raw/native-preflight.txt) · [Passation](HANDOFF.md)
