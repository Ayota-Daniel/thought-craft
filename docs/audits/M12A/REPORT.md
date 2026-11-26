# Thoughtcraft · Audit M12A avant redesign

**26 novembre 2026 · Prêt sous conditions pour M12B sur coffres jetables. M12A partiellement terminé.** Le parcours créatif généraliste et Story V1 RC disposent d’une base testée. Un défaut de conservation du board interdit de considérer les données créatives comme entièrement protégées. Les preuves actuelles couvrent le moteur et les fichiers ; la couverture visuelle combine des captures natives de distribution identique et des captures plus anciennes.

## Référence à transmettre

| Élément | État constaté |
|---|---|
| Branche et HEAD | main, 16a577d76ffa504b3d5288f79d7e9eb316e21663 (« M11 : Story V1 Release Candidate »), alignée sur la référence locale origin/main à l’ouverture. Aucun tag local. |
| État exécuté | HEAD **plus dix modifications locales préexistantes**, aucune initialement indexée. Trois documents, deux scripts smoke, trois composants Story/Plot, CSS source et distribué. Diff exact SHA-256 d760f9fbe308556a105de5711e209aa03113eaa5ee1915e8cca518e1452eeb50e. Appliqué à une archive propre de HEAD, il restitue les 185 fichiers suivis octet pour octet. [Patch](evidence/preexisting.patch). |
| Plugin et compatibilité | thought-craft 0.1.0, affiché « Thought Craft », minimum Obsidian 1.14.5, desktop uniquement. Artefacts réels historiques Linux 1.14.4 pour des états antérieurs et 1.14.5 pour le candidat. Aucune validation de cette distribution sous Windows, macOS ou mobile. |
| Dépendances installées | React et React DOM 19.3.1, XYFlow 12.12.0, TypeScript 5.9.3, esbuild 0.25.12, Vitest 3.2.7, déclarations npm obsidian 1.14.4 distinctes du runtime hôte. [Liste exacte](evidence/dependencies.txt). |
| Milestones | Commits M7, M8/M9, M10, M11 et scripts, code, tests et distribution cohérents avec un candidat Story V1 local. Polish post-commit intégré dans l’état testé. |
| Publication | Candidat ZIP local ; aucune release/tag/publication créée pendant l’audit. Aucun LICENSE projet à la racine, MPL-2.0 décidée. État distant des releases non vérifiable, appel GitHub indisponible. Aucune preuve de référencement public. |
| Chiffres historiques vérifiés | 458 tests dans 20 suites ; 699 lignes dans src/main.ts ; README 58 607 octets (57,23 Kio) ; 1 806 lignes de CSS source. |
| Gestion Git | Le dossier docs/audits/M12A est la seule création dans le dépôt. Le checkout et les dix modifications sont préservés. Métadonnées Git en lecture seule dans cet environnement : aucun commit d’audit. |

## Résultats décisifs

- **P0 — disposition Brainstorm.** Une lecture temporairement impossible au démarrage est absorbée. Le board sauvegarde alors une disposition sans la carte ; rendre la note lisible ne restaure pas la position. Reproduit avec le repository, l’index et le store de production sur adaptateur synthétique. Aucune perte de corps Markdown observée.
- **P1 — UUID dupliqué.** Si deux notes partagent leur ID, un seul chemin reste résolu. Protéger les modifications ambiguës. La sauvegarde de la configuration créative et l’acceptation externe sont aussi des sujets prioritaires avant diffusion.
- **P2 — scan et recalculs.** Chaque fichier Markdown est lu, y compris les notes ordinaires. À 25 000 notes dont 2 500 idées, le scan sur tmpfs prend 5,44 s médian et émet 2 501 notifications. À 1 000 notes, passer de 20 % à 100 % d’idées fait passer la médiane de 38,8 à 743,4 ms. Le coût dépend de la composition du coffre.
- **13 observations externes : 10 confirmées, 3 partiellement confirmées (1, 10, 12), 0 rejetée, déjà résolue ou entièrement invérifiable.** Le P0 est une découverte supplémentaire. Voir le registre pour nature, gravité et coût des solutions.
- **Forces à préserver.** Markdown fait autorité pour l’entité ; la validation et l’écriture passent par les API de l’hôte. Le moteur peut être exercé sans Obsidian. Le placement narratif et la position spatiale sont indépendants. Les erreurs de relecture et de retrait partiel disposent déjà de scénarios de reprise.

## Couverture et décision

Build, typecheck, lint, les 458 tests et les deux familles de benchmarks ont réussi. Les 13 lanceurs natifs M0–M10 échouent avant démarrage sur l’écoute loopback. Les deux lanceurs M11 échouent au packaging, comme la commande de création du candidat. Les rapports détaillent tous les codes et la vérification indépendante de l’archive. 32 captures natives sont livrées, dont 15 de distribution identique. Aucun test humain ajouté. Les scénarios natifs manquants ne doivent pas être marqués validés en M12C par simple comparaison aux tests Node.

Claude peut travailler sur la présentation en conservant les protections indiquées, sur coffre synthétique et à partir de la bonne référence. Avant de juger les régressions d’une surface dont la capture est ancienne, la reprendre sur la baseline exacte dans un hôte autorisant le lanceur natif. Traiter séparément le P0 avant bêta. Le redesign et les milestones ultérieurs restent à venir.

| Document | Usage |
|---|---|
| [HANDOFF](HANDOFF.md) | Entrée pour Claude et pour l’audit post-redesign |
| [ARCHITECTURE](ARCHITECTURE.md) · [DATA-MODEL](DATA-MODEL.md) | Dépendances, vérité des données, migrations et options |
| [PERFORMANCE-BASELINE](PERFORMANCE-BASELINE.md) | Méthodes, mesures, limites et arbitrages d’index |
| [FUNCTIONAL-BASELINE](FUNCTIONAL-BASELINE.md) | Fonctionnalités, résultats actuels et archives natives |
| [UI-BASELINE](UI-BASELINE.md) · [Galerie](screenshots/INDEX.md) | Scénarios, provenance et limites visuelles |
| [REDESIGN-BOUNDARIES](REDESIGN-BOUNDARIES.md) | Cartographie des fichiers sensibles et contrats |
| [FINDINGS](FINDINGS.md) · [RECOMMENDATIONS](RECOMMENDATIONS.md) | Problèmes et trajectoire vers bêta, mobile et templates |
| [Inventaire des fichiers](FILES.md) | Liste exacte des créations M12A |
